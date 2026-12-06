import { z } from 'zod';

const option = z.object({ label: z.string().trim().min(1).max(240), move: z.string().min(1).max(60), level: z.enum(['tot', 'on', 'do']), reaction: z.string().trim().min(1).max(500) });
export const questionDuplicateKey = value => String(value ?? '').normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('vi').replace(/đ/g, 'd').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
const restricted = ['ngoại hình', 'cân nặng', 'mập', 'béo', 'gầy', 'lùn', 'xấu xí', 'sinh sản', 'vô sinh', 'hiếm muộn', 'mang thai', 'có bầu', 'con cái', 'có con', 'sinh con', 'đẻ con', 'ung thư', 'bệnh', 'ốm đau', 'qua đời', 'mất người thân', 'đám tang', 'tôn giáo', 'tín ngưỡng', 'chùa chiền', 'chính trị', 'bầu cử', 'đảng phái', 'vùng miền', 'miền bắc', 'miền nam', 'miền trung', 'bắc kỳ', 'nam kỳ', 'giới tính', 'con trai', 'con gái', 'đồng tính', 'chuyển giới', 'khuyết tật', 'xe lăn', 'hoàn cảnh khó khăn', 'khó khăn về tiền bạc', 'nghèo khó', 'nợ nần', 'thất nghiệp', 'ly hôn'];
export function containsRestrictedContent(value) {
  const text = String(value ?? '').normalize('NFC').toLocaleLowerCase('vi');
  return restricted.find(term => {
    const escaped = term.normalize('NFC').toLocaleLowerCase('vi').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}(?=$|[^\\p{L}\\p{N}])`, 'u').test(text);
  });
}
export const questionInput = z.object({ tier: z.number().int().min(1).max(5), askers: z.array(z.string().trim().min(1).max(50)).min(1).max(2), text: z.string().trim().min(5).max(600), options: z.array(option).length(4), lang: z.string().default('vi'), active: z.boolean().default(true), contentReviewed: z.boolean().default(false) }).superRefine((q, ctx) => {
  if (!q.options.some(o => o.level === 'tot') || !q.options.some(o => o.level === 'do')) ctx.addIssue({ code: 'custom', message: 'Câu hỏi phải có lựa chọn tot và do.' });
  if (q.active && !q.contentReviewed) ctx.addIssue({ code: 'custom', message: 'Cần xác nhận câu hỏi đã qua phép thử nội dung trước khi bật.' });
  const restrictedText = containsRestrictedContent(`${q.text} ${q.options.map(o => `${o.label} ${o.reaction}`).join(' ')}`);
  if (restrictedText) ctx.addIssue({ code: 'custom', message: 'Nội dung thuộc chủ đề không được phép.' });
});
const earnedTitles = ['Thánh Hỏi Ngược', 'Người Hùng Gắp Thức Ăn', 'Thánh Đổi Chủ Đề', 'Cao Thủ Cười Trừ', 'Bậc Thầy Điện Thoại Reo'];
export const sessionInput = z.object({ sessionId: z.string().uuid(), lang: z.literal('vi').default('vi'), tierReached: z.number().int().min(1).max(5), questionsAnswered: z.number().int().min(0).max(1000), score: z.number().int().min(0).max(10000000), durationSeconds: z.number().min(0).max(86400), endedBy: z.enum(['hetTim', 'thoat']), nickname: z.string().trim().max(80).refine(value => earnedTitles.some(title => value === title || value === `${title} — Sống Sót Qua Boss`), 'Biệt danh phải là danh hiệu do game cấp.').optional(), replayed: z.boolean().default(false) }).strict();
export const eventInput = z.object({ sessionId: z.string().uuid(), type: z.enum(['reviveRequested', 'reviveCompleted', 'doubleRequested', 'doubleCompleted', 'cosmeticUnlockRequested', 'cosmeticUnlockCompleted']).optional(), questionId: z.string().max(80).optional(), outcome: z.enum(['tot', 'on', 'do', 'timeout']).optional() }).strict().refine(v => Boolean(v.type) !== Boolean(v.questionId), 'Chỉ gửi một loại sự kiện mỗi lần.').refine(v => !v.questionId || Boolean(v.outcome), 'Thiếu kết quả câu hỏi.');
