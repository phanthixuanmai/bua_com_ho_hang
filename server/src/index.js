import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { Question, Relative, Move, Cosmetic, BadWord, Settings, GameSession, AdEvent, AdConfig, AdminUser } from './models.js';
import { questionInput, sessionInput, eventInput, containsRestrictedContent, questionDuplicateKey } from './validation.js';

const required = ['MONGODB_URI', 'JWT_SECRET', 'CUSTOMER_ORIGIN', 'ADMIN_ORIGIN'];
for (const key of required) if (!process.env[key]) throw new Error(`Thiếu biến môi trường ${key}`);
if (process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET phải dài tối thiểu 32 ký tự.');
const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin(origin, cb) { if (!origin || [process.env.CUSTOMER_ORIGIN, process.env.ADMIN_ORIGIN].includes(origin)) return cb(null, true); return cb(new Error('Origin không được phép')); }, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Authorization'] }));
app.use(express.json({ limit: '64kb' }));
const publicLimit = rateLimit({ windowMs: 15 * 60_000, limit: 300, standardHeaders: 'draft-7', legacyHeaders: false });
const adminLimit = rateLimit({ windowMs: 15 * 60_000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false });
app.use('/api', publicLimit);
const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const validate = (schema, source = 'body') => (req, res, next) => { const result = schema.safeParse(req[source]); if (!result.success) return res.status(400).json({ error: 'Dữ liệu không hợp lệ.' }); req.validated = result.data; next(); };
const validateContent = (req, res, next) => {
  const strings = [];
  const visit = value => { if (typeof value === 'string') strings.push(value); else if (Array.isArray(value)) value.forEach(visit); else if (value && typeof value === 'object') Object.values(value).forEach(visit); };
  visit(req.validated);
  if (strings.some(containsRestrictedContent)) return res.status(400).json({ error: 'Nội dung thuộc chủ đề không được phép.' });
  next();
};
const auth = asyncRoute(async (req, res, next) => {
  const token = req.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return res.status(401).json({ error: 'Vui lòng đăng nhập.' });
  try { const claims = jwt.verify(token, process.env.JWT_SECRET); const user = await AdminUser.findById(claims.sub).select('email role'); if (!user) return res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ.' }); req.user = user; next(); } catch { return res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ.' }); }
});
const role = (...roles) => (req, res, next) => roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Bạn không có quyền thực hiện thao tác này.' });
const safe = doc => doc?.toObject ? doc.toObject() : doc;

app.get('/api/health', (_req, res) => res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }));
app.get('/api/config', asyncRoute(async (_req, res) => {
  const [settings, moves, relatives, cosmetics, badWords, advertisement] = await Promise.all([Settings.findOne().lean(), Move.find().lean(), Relative.find({ active: true }).lean(), Cosmetic.find({ active: true }).lean(), BadWord.find().select('word -_id').lean(), AdConfig.findOne({ key: 'default' }).lean()]);
  res.json({ settings, moves, relatives, cosmetics, badWords: badWords.map(x => x.word), advertisement: advertisement && { title: advertisement.title, message: advertisement.message, durationSeconds: advertisement.durationSeconds } });
}));
app.get('/api/questions', asyncRoute(async (req, res) => {
  const tier = Number(req.query.tier); const limit = Math.min(30, Math.max(1, Number(req.query.limit) || 8));
  if (!Number.isInteger(tier) || tier < 1 || tier > 5 || (req.query.lang && req.query.lang !== 'vi')) return res.status(400).json({ error: 'Tham số không hợp lệ.' });
  const exclude = String(req.query.exclude ?? '').split(',').filter(x => /^[a-f\d]{24}$/i.test(x)).slice(0, 200);
  const questions = await Question.aggregate([{ $match: { tier, lang: 'vi', active: true, ...(exclude.length ? { _id: { $nin: exclude.map(x => new mongoose.Types.ObjectId(x)) } } : {}) } }, { $sample: { size: limit } }, { $project: { tier: 1, askers: 1, text: 1, options: 1, lang: 1 } }]);
  if (questions.length) await Question.updateMany({ _id: { $in: questions.map(q => q._id) } }, { $inc: { 'stats.shown': 1 } });
  res.json({ questions });
}));
app.post('/api/sessions', validate(sessionInput), asyncRoute(async (req, res) => {
  const data = req.validated; // Nickname is a non-identifying earned title, never the player's custom name.
  if (data.nickname) {
    const words = await BadWord.find().select('word -_id').lean();
    const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const nickname = normalize(data.nickname);
    if (words.some(({ word }) => nickname.includes(normalize(word)))) return res.status(400).json({ error: 'Biệt danh không phù hợp.' });
  }
  const session = await GameSession.findOneAndUpdate({ sessionId: data.sessionId }, { $set: data }, { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true });
  res.status(200).json({ id: session.id });
}));
app.post('/api/events', validate(eventInput), asyncRoute(async (req, res) => {
  const { sessionId, questionId, outcome, type } = req.validated;
  if (questionId) {
    if (!mongoose.isValidObjectId(questionId)) return res.status(400).json({ error: 'Dữ liệu không hợp lệ.' });
    const statKey = ({ tot: 'outcomeTot', on: 'outcomeOn', do: 'outcomeDo', timeout: 'timeouts' })[outcome];
    const changed = await Question.updateOne({ _id: questionId }, { $inc: { [`stats.${statKey}`]: 1 } });
    if (!changed.matchedCount) return res.status(404).json({ error: 'Không tìm thấy câu hỏi.' });
  } else await AdEvent.create({ sessionId, type });
  res.status(202).json({ accepted: true });
}));

app.post('/api/admin/login', adminLimit, validate(z.object({ email: z.string().email().max(254), password: z.string().min(1).max(200) }).strict()), asyncRoute(async (req, res) => {
  const user = await AdminUser.findOne({ email: req.validated.email.toLowerCase() });
  if (!user || !(await bcrypt.compare(req.validated.password, user.passwordHash))) return res.status(401).json({ error: 'Email hoặc mật khẩu không đúng.' });
  const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '8h' }); res.json({ token, expiresIn: 28800, user: { email: user.email, role: user.role } });
}));
app.use('/api/admin', adminLimit, auth);
app.get('/api/admin/me', (req, res) => res.json({ user: { email: req.user.email, role: req.user.role } }));

const qFilter = req => ({ ...(req.query.tier ? { tier: Number(req.query.tier) } : {}), ...(req.query.active !== undefined ? { active: req.query.active === 'true' } : {}), ...(req.query.search ? { text: { $regex: String(req.query.search).slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } } : {}) });
async function findDuplicateQuestions(texts, exceptId) {
  const keys = [...new Set(texts.map(questionDuplicateKey).filter(Boolean))];
  if (!keys.length) return new Set();
  const candidates = await Question.find({ ...(exceptId ? { _id: { $ne: exceptId } } : {}), $or: [{ duplicateKey: { $in: keys } }, { duplicateKey: { $exists: false } }] }).select('+duplicateKey text').lean();
  return new Set(candidates.map(question => questionDuplicateKey(question.text)).filter(key => keys.includes(key)));
}
app.get('/api/admin/questions', role('admin', 'editor'), asyncRoute(async (req, res) => res.json({ questions: await Question.find(qFilter(req)).limit(500).lean() })));
app.post('/api/admin/questions', role('admin', 'editor'), validate(questionInput), validateContent, asyncRoute(async (req, res) => {
  const duplicateKey = questionDuplicateKey(req.validated.text);
  if ((await findDuplicateQuestions([req.validated.text])).has(duplicateKey)) return res.status(409).json({ error: 'Câu hỏi này đã tồn tại (không phân biệt dấu, chữ hoa/thường hoặc dấu câu).' });
  res.status(201).json({ question: await Question.create({ ...req.validated, duplicateKey }) });
}));
app.post('/api/admin/questions/import', role('admin', 'editor'), validate(z.object({ questions: z.array(questionInput).min(1).max(100) }).strict()), validateContent, asyncRoute(async (req, res) => {
  const input = req.validated.questions;
  const existingKeys = await findDuplicateQuestions(input.map(question => question.text));
  const batchKeys = new Set(); const insert = []; const duplicates = [];
  for (const question of input) {
    const key = questionDuplicateKey(question.text);
    if (existingKeys.has(key) || batchKeys.has(key)) { duplicates.push(question.text); continue; }
    batchKeys.add(key); insert.push({ ...question, duplicateKey: key });
  }
  if (insert.length) await Question.insertMany(insert, { ordered: true });
  res.status(201).json({ imported: insert.length, skippedDuplicates: duplicates.length, duplicates });
}));
app.get('/api/admin/questions/export', role('admin', 'editor'), asyncRoute(async (_req, res) => { res.type('json').attachment('questions.json').send(JSON.stringify(await Question.find().lean(), null, 2)); }));
app.put('/api/admin/questions/:id', role('admin', 'editor'), validate(questionInput), validateContent, asyncRoute(async (req, res) => {
  const duplicateKey = questionDuplicateKey(req.validated.text);
  if ((await findDuplicateQuestions([req.validated.text], req.params.id)).has(duplicateKey)) return res.status(409).json({ error: 'Đã có câu hỏi khác trùng nội dung này.' });
  const question = await Question.findByIdAndUpdate(req.params.id, { ...req.validated, duplicateKey }, { new: true, runValidators: true });
  if (!question) return res.status(404).json({ error: 'Không tìm thấy dữ liệu.' });
  res.json({ question });
}));
app.delete('/api/admin/questions/:id', role('admin', 'editor'), asyncRoute(async (req, res) => { const r = await Question.findByIdAndDelete(req.params.id); res.status(r ? 204 : 404).end(); }));

const resourceSchemas = {
  relatives: { Model: Relative, schema: z.object({ key: z.string().min(1).max(50), name: z.string().min(1).max(80), personality: z.string().min(1).max(160), goodMove: z.string().min(1).max(60), badMove: z.string().min(1).max(60), addressStyle: z.string().min(1).max(80), active: z.boolean().default(true) }).strict(), editor: false },
  moves: { Model: Move, schema: z.object({ key: z.string().min(1).max(50), label: z.string().min(1).max(100), cooldownSeconds: z.number().min(0).max(3600), nhonMessage: z.string().max(240) }).strict(), editor: false },
  cosmetics: { Model: Cosmetic, schema: z.object({ category: z.enum(['toc', 'da', 'ao', 'phukien']), key: z.string().min(1).max(80), name: z.string().min(1).max(100), svg: z.string().max(12000).refine(s => !/<script|on\w+\s*=|javascript:/i.test(s), 'SVG không an toàn.'), unlock: z.enum(['free', 'ad']), active: z.boolean().default(true) }).strict(), editor: true },
  badwords: { Model: BadWord, schema: z.object({ word: z.string().trim().min(1).max(60), lang: z.literal('vi').default('vi') }).strict(), editor: false }
};
for (const [path, { Model, schema, editor }] of Object.entries(resourceSchemas)) {
  const permit = editor ? role('admin', 'editor') : role('admin');
  app.get(`/api/admin/${path}`, permit, asyncRoute(async (_req, res) => res.json({ [path]: await Model.find().lean() })));
  app.post(`/api/admin/${path}`, permit, validate(schema), ...(path === 'badwords' ? [] : [validateContent]), asyncRoute(async (req, res) => res.status(201).json({ item: await Model.create(req.validated) })));
  app.put(`/api/admin/${path}/:id`, permit, validate(schema), ...(path === 'badwords' ? [] : [validateContent]), asyncRoute(async (req, res) => { const item = await Model.findByIdAndUpdate(req.params.id, req.validated, { new: true, runValidators: true }); if (!item) return res.status(404).json({ error: 'Không tìm thấy dữ liệu.' }); res.json({ item }); }));
  app.delete(`/api/admin/${path}/:id`, permit, asyncRoute(async (req, res) => { const result = await Model.findByIdAndDelete(req.params.id); res.status(result ? 204 : 404).end(); }));
}
app.get('/api/admin/settings', role('admin'), asyncRoute(async (_req, res) => res.json({ settings: await Settings.findOne().lean() })));
const settingsInput = z.object({ tiers: z.array(z.object({ tier: z.number().int().min(1).max(5), seconds: z.number().min(1).max(60), askersMin: z.number().int().min(1).max(6), askersMax: z.number().int().min(1).max(6), questionsCount: z.number().int().min(1).max(100) })).length(5), hearts: z.number().int().min(1).max(10), grandmaSeconds: z.number().min(1).max(30), version: z.number().int().min(1) }).strict().superRefine((settings, ctx) => {
  const tiers = new Set(settings.tiers.map(item => item.tier));
  if ([1, 2, 3, 4, 5].some(tier => !tiers.has(tier))) ctx.addIssue({ code: 'custom', message: 'Cần có đủ cấu hình cho 5 tầng.' });
  settings.tiers.forEach((tier, index) => { if (tier.askersMin > tier.askersMax) ctx.addIssue({ code: 'custom', path: ['tiers', index, 'askersMax'], message: 'Số người hỏi tối đa phải lớn hơn hoặc bằng tối thiểu.' }); });
});
app.put('/api/admin/settings', role('admin'), validate(settingsInput), asyncRoute(async (req, res) => res.json({ settings: await Settings.findOneAndUpdate({}, req.validated, { upsert: true, new: true, runValidators: true }) })));
app.get('/api/admin/stats', role('admin', 'editor'), asyncRoute(async (_req, res) => {
  const since = new Date(Date.now() - 30 * 86400000); const [daily, aggregate, ads, questionStats] = await Promise.all([
    GameSession.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, games: { $sum: 1 }, replays: { $sum: { $cond: ['$replayed', 1, 0] } } } },
      { $sort: { _id: 1 } }
    ]),
    GameSession.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: null, avgTier: { $avg: '$tierReached' }, maxTier: { $max: '$tierReached' }, games: { $sum: 1 }, avgAnswered: { $avg: '$questionsAnswered' } } }]),
    AdEvent.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, type: '$type' }, count: { $sum: 1 } } }]),
    Question.aggregate([
      { $project: { text: 1, shown: '$stats.shown', tot: '$stats.outcomeTot', on: '$stats.outcomeOn', do: '$stats.outcomeDo', timeout: '$stats.timeouts' } },
      { $addFields: { totRate: { $cond: [{ $gt: ['$shown', 0] }, { $divide: ['$tot', '$shown'] }, 0] }, onRate: { $cond: [{ $gt: ['$shown', 0] }, { $divide: ['$on', '$shown'] }, 0] }, doRate: { $cond: [{ $gt: ['$shown', 0] }, { $divide: ['$do', '$shown'] }, 0] }, timeoutRate: { $cond: [{ $gt: ['$shown', 0] }, { $divide: ['$timeout', '$shown'] }, 0] } } }
    ])
  ]);
  const games = aggregate[0]?.games ?? 0; const replayGames = daily.reduce((s, d) => s + d.replays, 0);
  const adCounts = ads.reduce((acc, row) => { acc[row._id.type] = (acc[row._id.type] ?? 0) + row.count; return acc; }, {});
  const adRequested = (adCounts.reviveRequested ?? 0) + (adCounts.doubleRequested ?? 0) + (adCounts.cosmeticUnlockRequested ?? 0);
  const adCompleted = (adCounts.reviveCompleted ?? 0) + (adCounts.doubleCompleted ?? 0) + (adCounts.cosmeticUnlockCompleted ?? 0);
  res.json({ dailyGames: daily, averageTier: aggregate[0]?.avgTier ?? 0, highestTier: aggregate[0]?.maxTier ?? 0, replayRate: games ? replayGames / games : 0, adEventsByDay: ads, adCompletionRate: adRequested ? adCompleted / adRequested : 0, questions: questionStats });
}));
app.get('/api/admin/ads', role('admin'), asyncRoute(async (_req, res) => {
  const since = new Date(Date.now() - 30 * 86400000);
  const [config, totals, daily, recent] = await Promise.all([
    AdConfig.findOne({ key: 'default' }).lean(),
    AdEvent.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: '$type', count: { $sum: 1 } } }]),
    AdEvent.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, type: '$type' }, count: { $sum: 1 } } }, { $sort: { '_id.day': 1 } }]),
    AdEvent.find().sort({ createdAt: -1 }).limit(100).select('type sessionId createdAt -_id').lean()
  ]);
  const counts = Object.fromEntries(totals.map(item => [item._id, item.count]));
  res.json({
    config: config ? { title: config.title, message: config.message, durationSeconds: config.durationSeconds } : { title: 'Một nhịp nghỉ vui vẻ', message: 'Quảng cáo minh họa — chưa có nội dung thương mại.', durationSeconds: 3 },
    summary: ['revive', 'double', 'cosmeticUnlock'].map(slot => ({ slot, requested: counts[`${slot}Requested`] || 0, completed: counts[`${slot}Completed`] || 0 })),
    daily,
    recent
  });
}));
const adConfigInput = z.object({ title: z.string().trim().min(1).max(100), message: z.string().trim().min(1).max(240), durationSeconds: z.number().int().min(1).max(60) }).strict();
app.put('/api/admin/ads/config', role('admin'), validate(adConfigInput), asyncRoute(async (req, res) => {
  const config = await AdConfig.findOneAndUpdate({ key: 'default' }, { $set: req.validated, $setOnInsert: { key: 'default' } }, { upsert: true, new: true, runValidators: true }).lean();
  res.json({ config: { title: config.title, message: config.message, durationSeconds: config.durationSeconds } });
}));
app.get('/api/admin/users', role('admin'), asyncRoute(async (_req, res) => res.json({ users: await AdminUser.find().select('email role createdAt').lean() })));
app.post('/api/admin/users', role('admin'), validate(z.object({ email: z.string().email().max(254), password: z.string().min(12).max(200), role: z.enum(['admin', 'editor']) }).strict()), asyncRoute(async (req, res) => { const user = await AdminUser.create({ email: req.validated.email, role: req.validated.role, passwordHash: await bcrypt.hash(req.validated.password, 12) }); res.status(201).json({ user: { id: user.id, email: user.email, role: user.role } }); }));
app.put('/api/admin/users', role('admin'), validate(z.object({ id: z.string(), email: z.string().email().max(254).optional(), password: z.string().min(12).max(200).optional(), role: z.enum(['admin', 'editor']).optional() }).strict()), asyncRoute(async (req, res) => { const { id, password, ...fields } = req.validated; const update = { ...fields, ...(password ? { passwordHash: await bcrypt.hash(password, 12) } : {}) }; const user = await AdminUser.findByIdAndUpdate(id, update, { new: true, runValidators: true }).select('email role'); if (!user) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' }); res.json({ user }); }));
app.delete('/api/admin/users', role('admin'), validate(z.object({ id: z.string() }).strict()), asyncRoute(async (req, res) => { if (req.validated.id === req.user.id) return res.status(400).json({ error: 'Không thể xóa tài khoản đang đăng nhập.' }); await AdminUser.findByIdAndDelete(req.validated.id); res.status(204).end(); }));

app.use((err, _req, res, _next) => { if (err?.code === 11000) return res.status(409).json({ error: 'Dữ liệu đã tồn tại.' }); if (err instanceof mongoose.Error.ValidationError || err instanceof z.ZodError) return res.status(400).json({ error: 'Dữ liệu không hợp lệ.' }); console.error(err); res.status(err?.message === 'Origin không được phép' ? 403 : 500).json({ error: 'Đã xảy ra lỗi. Vui lòng thử lại.' }); });
const port = Number(process.env.PORT) || 3000;
await mongoose.connect(process.env.MONGODB_URI);
const existingQuestions = await Question.find().select('+duplicateKey text active').sort({ active: -1, createdAt: 1, _id: 1 }).lean();
const knownQuestionKeys = new Set(); const duplicateCleanup = [];
for (const question of existingQuestions) {
  const key = questionDuplicateKey(question.text);
  if (knownQuestionKeys.has(key)) duplicateCleanup.push({ deleteOne: { filter: { _id: question._id } } });
  else { knownQuestionKeys.add(key); if (question.duplicateKey !== key) duplicateCleanup.push({ updateOne: { filter: { _id: question._id }, update: { $set: { duplicateKey: key } } } }); }
}
for (let offset = 0; offset < duplicateCleanup.length; offset += 500) await Question.bulkWrite(duplicateCleanup.slice(offset, offset + 500));
await Question.createIndexes();
app.listen(port, () => console.log(`API đang chạy tại http://localhost:${port}`));
