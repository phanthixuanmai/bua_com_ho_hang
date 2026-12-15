import { applyCosmetics, avatarSvg, cosmetics, hairStyles, randomLook } from './avatar.js';
import { fallbackConfig, fallbackQuestions } from './questions.js';

const API = (import.meta.env?.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');
const root = document.querySelector('#app');
const toast = document.querySelector('#toast');
const PROFILE_KEY = 'songsot-player-v1';
const SEEN_KEY = 'songsot-seen-v1';
const PLAYED_KEY = 'songsot-played-v1';
const ROUND_COUNTS = [5, 5, 6, 6, 8];
const MOVE_ICONS = { gapThucAn: '🥢', hoiNguoc: '💬', doiChuDe: '🪁', cuoiTru: '😊', ngheDienThoai: '📱', diVeSinh: '🚪' };
const NAME_SUGGESTIONS = ['Tèo', 'Bống', 'Na', 'Mít', 'Sún', 'Cún'];
const ICONS = { bacCa: '🧔🏻', coBa: '👩🏻', chuTu: '🧓🏻', diHai: '👩🏻‍🦳', emHo: '🧒🏻', caBan: '👨‍👩‍👧‍👦' };
const TITLES = { hoiNguoc: 'Thánh Hỏi Ngược', gapThucAn: 'Người Hùng Gắp Thức Ăn', doiChuDe: 'Thánh Đổi Chủ Đề', cuoiTru: 'Cao Thủ Cười Trừ', ngheDienThoai: 'Bậc Thầy Điện Thoại Reo' };
const nap = value => { try { return JSON.parse(localStorage.getItem(value) || 'null'); } catch { return null; } };
const profileSaved = nap(PROFILE_KEY);
const state = {
  screen: 'creator', profile: profileSaved || { name: 'Bống', look: { hair: 0, skin: 1, shirt: 0, accessory: 0 } },
  config: fallbackConfig, pools: Array.from({ length: 5 }, (_, tier) => fallbackQuestions.filter(q => q.tier === tier + 1)),
  online: false, apiConfigured: false, playerName: profileSaved?.name || 'Bống', tier: 1, tierIndex: 0, totalAnswered: 0,
  score: 0, hearts: 3, combo: 0, atmosphere: 72, grandma: 0, moveCounts: {}, moveStreak: 0,
  previousMove: null, lastQuestionId: null, current: null, chain: [], chainIndex: 0, secondsLeft: 5,
  timer: null, timerEnd: 0, busy: false, gameStartedAt: 0, runSeen: new Set(),
  seen: nap(SEEN_KEY) || {}, sessionId: '', reviveUsed: false, doubleUsed: false, replayed: false,
  pendingNext: false, ad: null, audioOn: localStorage.getItem('songsot-audio') !== 'off', grandmaOverlay: false,
  result: null, sceneText: '', lastOutcome: '', shareLock: false
};

function esc(value = '') { return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
function norm(value = '') { return String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function badName(name) {
  const words = [...new Set([...(state.config.badWords || []), ...fallbackConfig.badWords])];
  const normalized = norm(name).replace(/[^a-z0-9]/g, '');
  return words.some(word => normalized.includes(norm(word).replace(/[^a-z0-9]/g, '')));
}
function toastMessage(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toast._hide);
  toast._hide = setTimeout(() => toast.classList.remove('visible'), 2600);
}
function apiFetch(path, options = {}, timeoutMs = 3000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(`${API}${path}`, { ...options, signal: controller.signal, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } }).finally(() => clearTimeout(timeout));
}
function fireEvent(event) {
  if (!state.sessionId) return;
  apiFetch('/api/events', { method: 'POST', body: JSON.stringify({ sessionId: state.sessionId, ...event }) }, 1200).catch(() => {});
}
function loadConfig() {
  return apiFetch('/api/config').then(async response => {
    if (!response.ok) throw new Error('config');
    const data = await response.json();
    state.config = { ...fallbackConfig, ...data, advertisement: { ...fallbackConfig.advertisement, ...(data.advertisement || {}) }, settings: data.settings || fallbackConfig.settings, relatives: data.relatives?.length ? data.relatives : fallbackConfig.relatives, moves: data.moves?.length ? data.moves : fallbackConfig.moves, badWords: data.badWords?.length ? data.badWords : fallbackConfig.badWords };
    applyCosmetics(state.config.cosmetics || []);
    state.apiConfigured = true;
  }).catch(() => { state.config = fallbackConfig; state.apiConfigured = false; });
}
async function loadTier(tier, forceNoExclude = false) {
  const oldSeen = state.seen[tier] || [];
  const exclude = forceNoExclude ? [] : oldSeen;
  const params = new URLSearchParams({ lang: 'vi', tier: String(tier), limit: '30' });
  if (exclude.length) params.set('exclude', exclude.join(','));
  try {
    const response = await apiFetch(`/api/questions?${params}`);
    if (!response.ok) throw new Error('questions');
    const payload = await response.json();
    if (Array.isArray(payload.questions) && payload.questions.length) {
      state.online = true;
      state.pools[tier - 1] = payload.questions;
      return;
    }
    if (!forceNoExclude && oldSeen.length) {
      state.seen[tier] = [];
      localStorage.setItem(SEEN_KEY, JSON.stringify(state.seen));
      return loadTier(tier, true);
    }
  } catch { /* Offline play uses the included question deck. */ }
  state.pools[tier - 1] = fallbackQuestions.filter(question => question.tier === tier);
}
async function warmGameData() {
  state.online = false;
  await loadConfig();
  await Promise.all([1, 2, 3, 4, 5].map(tier => loadTier(tier)));
  const limits = state.config.settings?.tiers;
  if (Array.isArray(limits)) state.config.settings.tiers = fallbackConfig.settings.tiers.map(base => ({ ...base, ...(limits.find(item => item.tier === base.tier) || {}) }));
  if (!state.online) toastMessage('Mâm cơm vẫn sẵn sàng — mình chơi với bộ câu hỏi dự phòng nhé!');
}

function optionControls(key, current, type) {
  const value = current ?? 0;
  const list = cosmetics[type];
  return `<div class="choice-row">${list.map((item, index) => { const label = type === 'accessory' ? ['Không phụ kiện', 'Kính', 'Mũ', 'Khẩu trang', 'Kẹp tóc'][index] : `${key} ${index + 1}`; return `<button type="button" class="choice-chip ${index === value ? 'selected' : ''}" data-action="look" data-key="${key}" data-value="${index}" aria-label="${label}" title="${label}">${type === 'skin' ? `<span class="swatch" style="--swatch:${item}"></span>` : type === 'hair' ? `<span class="swatch hair-swatch" style="--swatch:${item}"></span>` : type === 'shirt' ? `<span class="swatch shirt-swatch" style="--swatch:${item}"></span>` : `<span class="accessory-mark">${['○','◉','⌂','▱','✿'][index]}</span>`}</button>`; }).join('')}</div>`;
}
function hairstyleControls(current) {
  const selected = current ?? 0;
  return `<div class="hairstyle-options">${hairStyles.map((label, index) => `<button type="button" class="hairstyle-choice ${index === selected ? 'selected' : ''}" data-action="look" data-key="hairStyle" data-value="${index}" aria-label="Kiểu tóc: ${label}"><span class="hairstyle-sample style-${index}"></span><small>${label}</small></button>`).join('')}</div>`;
}
function renderCreator() {
  root.innerHTML = `<main class="creator-page">
    <header class="brandbar"><div class="brand-mark">🍊</div><div><strong>Bữa cơm nhà mình</strong><small>Một trò chơi thân thương</small></div><span class="offline-pill"><i></i> chơi ngoại tuyến được</span></header>
    <section class="creator-card">
      <div class="creator-copy"><p class="eyebrow">MỜI BẠN VÀO MÂM</p><h1>HÔM NAY ĂN CƠM CÓ<br /><span>YÊN KHÔNG?</span></h1><p class="intro">Vào mâm rồi thì đừng mong được ăn trong bình yên. Chọn diện mạo, giữ chắc đôi đũa!</p>
        <form id="creator-form">
          <label class="field-label" for="player-name">Tên cúng cơm <small>(tối đa 12 ký tự)</small></label>
          <div class="name-field"><input id="player-name" name="playerName" maxlength="12" autocomplete="off" value="${esc(state.playerName)}" placeholder="Ví dụ: Bống"/><button type="button" class="shuffle-name" data-action="name-suggest" aria-label="Gợi ý tên">🎲</button></div>
          <div class="suggestions">${NAME_SUGGESTIONS.map(name => `<button type="button" class="suggestion" data-action="suggest" data-name="${name}">${name}</button>`).join('')}</div>
          <button class="primary-button enter-button" type="submit">VÀO MÂM! <span>→</span></button>
          <p class="privacy-note">Tên và nhân vật chỉ lưu trên thiết bị của bạn.</p>
        </form>
      </div>
      <div class="avatar-customizer"><div class="preview-halo"><div id="creator-avatar">${avatarSvg(state.profile.look, 235)}</div><span class="preview-spark spark-a">✦</span><span class="preview-spark spark-b">✧</span></div><div class="name-caption">${esc(state.playerName || 'Bống')} <span>• khách quý</span></div>
        <button class="random-button" type="button" data-action="random-look">✦ Ngẫu nhiên</button>
        <div class="custom-options"><label>Màu tóc ${optionControls('hair', state.profile.look.hair, 'hair')}</label><label>Màu da ${optionControls('skin', state.profile.look.skin, 'skin')}</label><label>Áo ${optionControls('shirt', state.profile.look.shirt, 'shirt')}</label><label>Phụ kiện ${optionControls('accessory', state.profile.look.accessory, 'accessory')}</label><label class="hairstyle-label">Kiểu tóc ${hairstyleControls(state.profile.look.hairStyle)}</label></div>
      </div>
    </section>
    <footer class="creator-footer"><span>🍚 Món ngon, câu hỏi khó — nhưng nhà vẫn là nhà.</span><button class="sound-toggle" type="button" data-action="sound">${state.audioOn ? '♪ Âm thanh bật' : '♪ Âm thanh tắt'}</button></footer>
  </main>`;
}
function renderLoading() {
  root.innerHTML = `<main class="loading-screen"><div class="loading-bowl">🍜</div><p>Đang dọn mâm…</p><small>Chọn món chơi nào!</small></main>`;
}
function askerName(key) { return state.config.relatives?.find(person => person.key === key)?.name || (key === 'caBan' ? 'Cả bàn' : 'Họ hàng'); }
function relativeCards() {
  const askKey = state.chain[state.chainIndex]?.asker;
  const isCrowd = askKey === 'caBan' || (state.current?.askers?.length || 0) >= 5;
  const people = (state.current?.askers || ['bacCa']).slice(0, isCrowd ? 5 : 3);
  return people.map((key, index) => {
    const asking = key === askKey || (askKey === 'caBan' && index === Math.floor((people.length - 1) / 2));
    const look = { hair: (index + 1) % 6, hairStyle: key === 'chuTu' ? 2 : index % hairStyles.length, skin: (index + 2) % 5, shirt: (index + 2) % 8, accessory: key === 'coBa' ? 4 : 0, age: ['bacCa', 'chuTu', 'diHai'].includes(key), facialHair: key === 'chuTu' };
    const person = avatarSvg(look, 128, 'relative-character');
    const stepNote = state.chain.length > 1 ? '<span class="step-note">Lượt ' + (state.chainIndex + 1) + '/' + state.chain.length + '</span>' : '';
    const speech = asking ? '<div class="speech-bubble"><div class="bubble-speaker">' + esc(askerName(askKey || key)) + ' hỏi ' + esc(state.playerName) + stepNote + '</div><p>' + esc(formatPrompt()) + '</p><span class="bubble-tail"></span></div>' : '';
    return '<div class="relative guest-' + (index + 1) + (asking ? ' asking' : '') + (isCrowd ? ' joining-in' : '') + '">' + speech + '<span class="relative-avatar">' + person + '</span><span class="relative-name">' + esc(askerName(key)) + '</span>' + (asking ? '<i class="ask-dot"></i>' : '') + '</div>';
  }).join('');
}
function formatPrompt() {
  const person = state.chain[state.chainIndex];
  return (person?.text || state.current?.text || '').replaceAll('{ten}', state.playerName);
}
function renderHearts() { return Array.from({ length: 3 }, (_, i) => `<span class="heart ${i < state.hearts ? 'alive' : ''}">♥</span>`).join(''); }
function bar(label, value, icon, color) { return `<div class="meter ${color === '#d96763' && value >= 80 ? 'meter-ready' : ''}"><div class="meter-top"><span>${icon} ${label}</span><b>${Math.round(value)}%</b></div><div class="meter-track"><i style="width:${value}%;--meter:${color}"></i></div></div>`; }
function renderGame() {
  const current = state.current;
  if (!current) return renderLoading();
  const step = state.chain[state.chainIndex];
  const player = state.playerName;
  const prompt = formatPrompt();
  const seconds = state.config.settings?.tiers?.find(item => item.tier === state.tier)?.seconds || fallbackConfig.settings.tiers[state.tier - 1].seconds;
  const asksInChain = state.chain.length > 1 ? `<span class="step-note">Lượt ${state.chainIndex + 1}/${state.chain.length}</span>` : '';
  root.innerHTML = `<main class="game-page ${state.lastOutcome === 'do' ? 'shake' : ''}">
    <header class="game-header"><button class="mini-brand" type="button" data-action="home" aria-label="Về màn hình tạo nhân vật">🍊</button><div class="level-tag">TẦNG ${state.tier}<small>${['Khởi động','Ấm dần','Rộn ràng','Đông vui','Cả bàn vào cuộc'][state.tier - 1]}</small></div><div class="header-actions"><span class="network-status ${state.online ? 'is-online' : ''}" title="${state.online ? 'Đã kết nối máy chủ' : 'Đang dùng câu hỏi dự phòng'}"><i></i>${state.online ? 'Đã kết nối' : 'Chơi ngoại tuyến'}</span><button class="sound-toggle compact" type="button" data-action="sound" aria-label="Bật/tắt âm thanh">${state.audioOn ? '♪' : '♪̸'}</button></div></header>
    <section class="hud"><div class="heart-panel"><span class="hud-label">KIÊN NHẪN</span><div>${renderHearts()}</div></div><div class="meters">${bar('Không khí bàn tiệc', state.atmosphere, '🥢', '#e49a52')}${bar('Bà nội cứu nguy', state.grandma, '🧡', '#d96763')}<button type="button" class="grandma-skill ${state.grandma >= 100 && state.tier <= 4 ? 'skill-ready' : ''}" data-action="grandma" ${state.grandma < 100 || state.tier > 4 || state.grandmaOverlay || state.busy ? 'disabled' : ''}>${state.tier > 4 ? '🔒 Bị khóa từ tầng 5' : state.grandma >= 100 ? '👵 Bà nội cứu nguy · Dùng ngay' : '👵 Bà nội cứu nguy · Chưa sẵn sàng'}</button></div><div class="score-panel"><span class="hud-label">ĐIỂM SỐ</span><strong>${state.score.toLocaleString('vi-VN')}</strong><span class="combo ${state.combo > 1 ? 'combo-hot' : ''}">${state.combo > 1 ? `🔥 COMBO ×${state.combo}` : 'GIỮ NHỊP NÀO'}</span></div></section>
    <section class="dinner-scene"><div class="scene-lights"></div><div class="scene-window"><span>✦</span><span>☾</span><span>✦</span></div><div class="scene-guests">${relativeCards()}</div>
      ${state.sceneText ? `<div class="scene-reaction">${esc(state.sceneText)}</div>` : ''}
      <div class="tabletop"><div class="table-dishes"><span class="dish dish-left">🥬</span><span class="dish dish-main">🍲</span><span class="dish dish-right">🥟</span></div><div class="player-seat"><div class="player-status ${state.secondsLeft < 1 ? 'sweaty' : ''}">${avatarSvg(state.profile.look, 126)}<span class="sweat ${state.secondsLeft < 1 ? 'visible' : ''}">💦</span></div><div class="seat-name">${esc(player)}</div></div><div class="table-front"></div></div>
    </section>
    <section class="answer-area"><div class="answer-heading"><span>CHỌN CÁCH TRẢ LỜI</span><div class="timer-row"><span class="timer-hint">${state.secondsLeft < 1 ? 'Ôi, nhanh nào!' : 'Đồng hồ đang chạy'}</span><div class="timer-ring" style="--timer-progress:${Math.max(0, Math.min(1, state.secondsLeft / seconds))}"><b class="timer-number">${state.secondsLeft.toFixed(1)}</b></div></div></div><div class="answer-grid">${current.options.map((option, index) => `<button type="button" class="answer-button answer-${esc(option.level)}" data-action="answer" data-index="${index}" ${state.busy ? 'disabled' : ''}><span class="answer-index">${['A','B','C','D'][index]}</span><span class="answer-illustration" aria-hidden="true">${MOVE_ICONS[option.move] || '🥢'}</span><span class="answer-copy"><b>${esc(option.label)}</b><small>${esc(state.config.moves?.find(move => move.key === option.move)?.label || 'Cách ứng xử')}</small></span><span class="answer-arrow">↗</span></button>`).join('')}</div><p class="move-warning">${state.moveStreak >= 2 ? '👀 Họ hàng bắt đầu để ý chiêu quen rồi đó!' : 'Đổi chiêu khéo léo để giữ nhịp bàn tiệc nhé.'}</p></section>
    <footer class="game-footer"><span>Câu ${state.totalAnswered + 1} / 30</span><span>🍚 Một bữa cơm vui là bữa cơm có đủ mọi người</span></footer>
    ${state.grandmaOverlay ? `<div class="grandma-overlay"><div class="grandma-card"><div class="grandma-avatar">${avatarSvg({ hair: 5, hairStyle: 1, skin: 1, shirt: 7, accessory: 2, age: true }, 88, "grandma-avatar-art")}</div><span class="eyebrow">CẠCH!</span><h2>Bà nội cứu nguy</h2><p>“Ăn miếng này đã con, cả nhà chờ được mà.”</p><div class="pause-count">Bàn tiệc nghỉ một nhịp…</div><div class="grandma-progress"><i></i></div></div></div>` : ''}
    ${state.ad ? renderAdOverlay() : ''}
  </main>`;
}
function renderAdOverlay() {
  const advertisement = state.config.advertisement || fallbackConfig.advertisement;
  return `<div class="ad-overlay"><div class="ad-card"><span class="ad-icon">📺</span><p class="eyebrow">QUẢNG CÁO GIẢ LẬP</p><h2>${esc(advertisement.title)}</h2><p>${esc(advertisement.message)}</p><div class="ad-countdown">${state.ad.seconds}</div><small>Sẽ tiếp tục sau ${state.ad.seconds} giây</small></div></div>`;
}
function renderIntermission() {
  const nextTier = state.tier + 1;
  root.innerHTML = `<main class="intermission-page"><div class="confetti confetti-a">✦</div><div class="confetti confetti-b">✧</div><div class="intermission-card"><div class="grandma-avatar">${avatarSvg({ hair: 5, skin: 1, shirt: 7, accessory: 2, age: true }, 88, "grandma-avatar-art")}</div><p class="eyebrow">TẠM NGHỈ MỘT NHỊP</p><h1>Qua tầng ${state.tier} rồi!</h1><p class="intermission-line">Bà nội rót thêm trà. Mọi người đang gắp món ngon cho nhau.</p><div class="round-summary"><span>🥢 ${state.totalAnswered} câu đã xử lý</span><span>✨ ${state.score.toLocaleString('vi-VN')} điểm</span><span>♥ ${state.hearts} tim còn lại</span></div><button class="primary-button" type="button" data-action="next-tier">Mời cả nhà tiếp tục <span>→</span></button></div></main>`;
}
function getTitle() {
  const ranked = Object.entries(state.moveCounts).sort((a, b) => b[1] - a[1]);
  const title = TITLES[ranked[0]?.[0]] || 'Cao Thủ Cười Trừ';
  return state.tier >= 5 && state.totalAnswered >= 30 ? `${title} — Sống Sót Qua Boss` : title;
}
function renderGameOver() {
  const result = state.result;
  if (!result) return;
  root.innerHTML = `<main class="result-page"><div class="result-glow"></div><header class="brandbar result-brand"><div class="brand-mark">🍊</div><strong>Bữa cơm nhà mình</strong></header><section class="result-card ${result.won ? 'won' : ''}"><div class="result-ribbon">${result.won ? '🎉' : '🌼'}</div><div class="result-avatar">${avatarSvg(state.profile.look, 170)}</div><p class="eyebrow">${result.won ? 'CẢ NHÀ VỖ TAY!' : 'BỮA CƠM KHÉP LẠI'}</p><h1>${result.won ? 'Sống sót qua boss!' : 'Bạn đã cố gắng hết mình!'}</h1><p class="result-intro">${result.won ? 'Cả nhà cười vang. Bà nội gắp cho bạn miếng ngon nhất.' : 'Bà nội bảo: nghỉ một chút rồi mình ăn tiếp nha con.'}</p><div class="title-badge">🏅 ${esc(result.title)}</div>
      <div class="result-name">${esc(state.playerName)} <span>• khách quý của bàn tiệc</span></div><div class="result-stats"><div><b>${result.questions}</b><span>CÂU ĐÃ NÉ</span></div><div><b>Tầng ${result.tier}</b><span>CAO NHẤT</span></div><div><b>${result.score.toLocaleString('vi-VN')}</b><span>TỔNG ĐIỂM</span></div></div>
      ${!state.reviveUsed && !result.won ? '<button class="ad-action" type="button" data-action="revive">👵 Xem quảng cáo để Bà nội cứu nguy</button>' : ''}
      <div class="result-actions"><button class="primary-button" type="button" data-action="replay">Chơi lại <span>↻</span></button><button class="secondary-button" type="button" data-action="share">Chia sẻ ảnh <span>↗</span></button></div>
      ${!state.doubleUsed ? '<button class="double-action" type="button" data-action="double">✨ Xem quảng cáo để nhân đôi điểm</button>' : ''}
      <p class="privacy-note">Tên và nhân vật chỉ được giữ trên thiết bị này.</p></section>${state.ad ? renderAdOverlay() : ''}</main>`;
}

function saveProfile() {
  state.profile.name = state.playerName;
  localStorage.setItem(PROFILE_KEY, JSON.stringify(state.profile));
}
function saveSeen() { localStorage.setItem(SEEN_KEY, JSON.stringify(state.seen)); }
function makeSessionId() {
  return globalThis.crypto?.randomUUID?.() || 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, char => { const r = Math.random() * 16 | 0; return (char === 'x' ? r : (r & 3 | 8)).toString(16); });
}
function playClick() {
  if (!state.audioOn) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const context = new AudioContext();
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = 'triangle'; osc.frequency.setValueAtTime(870, context.currentTime); osc.frequency.exponentialRampToValueAtTime(360, context.currentTime + 0.09);
    gain.gain.setValueAtTime(0.0001, context.currentTime); gain.gain.exponentialRampToValueAtTime(0.1, context.currentTime + 0.01); gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.12);
    osc.connect(gain); gain.connect(context.destination); osc.start(); osc.stop(context.currentTime + 0.13); osc.onended = () => context.close();
  } catch { /* Audio is an enhancement; the game stays playable without it. */ }
}
function haptic() { try { navigator.vibrate?.(90); } catch { /* Optional device feedback. */ } }
function warmUpAudio() { if (state.audioOn) playClick(); }

function showCreator() { clearInterval(state.timer); state.screen = 'creator'; state.ad = null; renderCreator(); }
async function beginGame(replay = false) {
  if (state.busy) return;
  const input = document.querySelector('#player-name');
  const name = String(input?.value ?? state.playerName).trim().slice(0, 12);
  if (!name) return toastMessage('Cho mình xin một cái tên cúng cơm nha!');
  if (badName(name)) return toastMessage('Tên này hơi nghịch rồi, mình chọn tên khác nhé.');
  state.playerName = name;
  state.profile.name = name;
  saveProfile();
  state.busy = true;
  if (!replay && !state.pools.some(pool => pool?.length)) { renderLoading(); await warmGameData(); }
  else if (!state.apiConfigured && !replay) { renderLoading(); await warmGameData(); }
  state.busy = false;
  state.screen = 'play'; state.tier = 1; state.tierIndex = 0; state.totalAnswered = 0;
  state.score = 0; state.hearts = state.config.settings?.hearts || 3; state.combo = 0; state.atmosphere = 72; state.grandma = 0;
  state.moveCounts = {}; state.moveStreak = 0; state.previousMove = null; state.lastQuestionId = null;
  state.runSeen = new Set(); state.current = null; state.chain = []; state.chainIndex = 0;
  state.reviveUsed = false; state.doubleUsed = false; state.pendingNext = false; state.result = null;
  state.replayed = replay || Number(localStorage.getItem(PLAYED_KEY) || 0) > 0;
  state.sessionId = makeSessionId(); state.gameStartedAt = Date.now();
  localStorage.setItem(PLAYED_KEY, String(Number(localStorage.getItem(PLAYED_KEY) || 0) + 1));
  warmUpAudio();
  showNextQuestion();
}
function pickQuestion() {
  const pool = state.pools[state.tier - 1] || [];
  let available = pool.filter(question => !state.runSeen.has(String(question._id)));
  if (!available.length && pool.length) {
    state.seen[state.tier] = [];
    saveSeen();
    available = pool.filter(question => String(question._id) !== state.lastQuestionId);
    if (!available.length) available = pool;
  }
  if (!available.length) return fallbackQuestions.find(question => question.tier === state.tier && !state.runSeen.has(question._id));
  return available[Math.floor(Math.random() * available.length)];
}
function showNextQuestion() {
  clearInterval(state.timer);
  state.sceneText = '';
  const question = pickQuestion();
  if (!question) return finishGame(true);
  state.current = question;
  state.lastQuestionId = String(question._id);
  state.runSeen.add(state.lastQuestionId);
  const seenForTier = new Set(state.seen[state.tier] || []);
  seenForTier.add(state.lastQuestionId);
  state.seen[state.tier] = [...seenForTier];
  saveSeen();
  const steps = state.tier === 4 ? 2 : state.tier === 5 && state.tierIndex === ROUND_COUNTS[4] - 1 ? 3 : 1;
  const askers = question.askers?.length ? question.askers : ['bacCa'];
  const raw = state.tier >= 3 && askers.length > 1 ? String(question.text || '').split(/\s*\/\s*/).filter(Boolean) : [String(question.text || '')];
  state.chain = Array.from({ length: steps }, (_, index) => ({
    asker: askers[Math.min(index, askers.length - 1)],
    text: raw[index] || (index === 1 && state.tier === 4 ? 'Dì Hai cũng đang chờ con chia sẻ một câu chuyện vui đó!' : `${raw[0] || question.text} — ${['bác Cả', 'dì Hai', 'cô Ba'][index % 3]} hỏi thêm một ý nữa nhé.`)
  }));
  state.chainIndex = 0;
  state.secondsLeft = getSeconds();
  state.busy = false;
  state.lastOutcome = '';
  renderGame();
  startTimer();
}
function getSeconds() { return Number(state.config.settings?.tiers?.find(item => item.tier === state.tier)?.seconds || [7, 6, 5.5, 5, 4][state.tier - 1]); }
function startTimer() {
  clearInterval(state.timer);
  const started = performance.now();
  const duration = state.secondsLeft;
  state.timerEnd = started + duration * 1000;
  state.timer = setInterval(() => {
    if (state.busy || state.grandmaOverlay || state.screen !== 'play') return;
    state.secondsLeft = Math.max(0, (state.timerEnd - performance.now()) / 1000);
    const number = document.querySelector('.timer-number');
    const ring = document.querySelector('.timer-ring');
    const player = document.querySelector('.player-status');
    const sweat = document.querySelector('.sweat');
    const hint = document.querySelector('.timer-hint');
    if (number) number.textContent = state.secondsLeft.toFixed(1);
    if (ring) ring.style.setProperty('--timer-progress', Math.max(0, Math.min(1, state.secondsLeft / duration)));
    if (ring) ring.classList.toggle('timer-warning', state.secondsLeft < 1.5);
    player?.classList.toggle('sweaty', state.secondsLeft < 1);
    sweat?.classList.toggle('visible', state.secondsLeft < 1);
    if (state.secondsLeft < 1 && hint) hint.textContent = 'Ôi, nhanh nào!';
    if (state.secondsLeft <= 0) resolveStep(null);
  }, 50);
}
function logQuestionOutcome(outcome) {
  const id = String(state.current?._id || '');
  if (!/^[a-f\d]{24}$/i.test(id)) return;
  fireEvent({ questionId: id, outcome });
}
function updateStats(level, move) {
  if (move) {
    state.moveCounts[move] = (state.moveCounts[move] || 0) + 1;
    if (state.previousMove === move) state.moveStreak += 1;
    else state.moveStreak = 1;
    state.previousMove = move;
  }
  if (level === 'tot') {
    state.score += 10 * Math.max(1, state.combo);
    state.combo += 1;
    state.atmosphere = Math.min(100, state.atmosphere + 15);
    state.grandma = Math.min(100, state.grandma + 20);
    state.sceneText = 'Cả nhà vui vẻ gắp món cho nhau!';
  } else if (level === 'on') {
    state.combo = 0;
    state.sceneText = 'Mọi người gật gù rồi tiếp tục bữa cơm.';
  } else if (level === 'do') {
    state.combo = 0;
    state.atmosphere = Math.max(0, state.atmosphere - 15);
    state.hearts = Math.max(0, state.hearts - 1);
    state.sceneText = 'Người hỏi chờ bạn trả lời tiếp…';
    state.lastOutcome = 'do';
    haptic();
  } else {
    state.combo = 0;
    state.hearts = Math.max(0, state.hearts - 1);
    state.sceneText = '…ơ… dạ… — “Sao không trả lời?”';
    state.lastOutcome = 'do';
    haptic();
  }
}
async function activateGrandma() {
  if (state.grandma < 100 || state.grandmaOverlay || state.busy || state.screen !== 'play' || state.tier > 4) return;
  clearInterval(state.timer);
  state.grandma = 0;
  state.grandmaOverlay = true;
  playClick();
  renderGame();
  await new Promise(resolve => setTimeout(resolve, Number(state.config.settings?.grandmaSeconds || 5) * 1000));
  state.grandmaOverlay = false;
  if (state.screen === 'play') { renderGame(); startTimer(); }
}
async function resolveStep(option) {
  if (state.busy || state.grandmaOverlay || state.screen !== 'play') return;
  state.busy = true;
  clearInterval(state.timer);
  const timedOut = !option;
  let level = timedOut ? 'timeout' : option.level;
  const move = timedOut ? null : option.move;
  if (move && state.previousMove === move && state.moveStreak >= 2) {
    level = level === 'tot' ? 'on' : level === 'on' ? 'do' : level;
    toastMessage('Chiêu quen quá rồi! Họ hàng bắt đầu nhận ra đó 😄');
  }
  updateStats(level, move);
  logQuestionOutcome(timedOut ? 'timeout' : level);
  if (level === 'tot') state.sceneText = option?.reaction || state.sceneText;
  if (level === 'on') state.sceneText = option?.reaction || state.sceneText;
  if (level === 'do' && option) state.sceneText = option.reaction || state.sceneText;
  if (state.hearts <= 0) {
    state.busy = false;
    state.pendingNext = true;
    finishGame(false);
    return;
  }
  renderGame();
  if (state.screen !== 'play') return;
  state.chainIndex += 1;
  if (state.chainIndex < state.chain.length) {
    state.secondsLeft = getSeconds();
    state.sceneText = '';
    state.busy = false;
    renderGame();
    startTimer();
    return;
  }
  state.totalAnswered += 1;
  state.tierIndex += 1;
  state.busy = false;
  if (state.totalAnswered >= 30) return finishGame(true);
  if (state.tierIndex >= ROUND_COUNTS[state.tier - 1]) {
    clearInterval(state.timer);
    if (state.tier >= 5) return finishGame(true);
    state.screen = 'intermission';
    renderIntermission();
    return;
  }
  showNextQuestion();
}
function finishGame(won) {
  clearInterval(state.timer);
  state.screen = 'gameover';
  state.ad = null;
  state.result = { won, title: getTitle(), questions: state.totalAnswered, tier: Math.max(1, state.tier), score: state.score };
  renderGameOver();
  const endedBy = won ? 'thoat' : 'hetTim';
  const sessionData = { sessionId: state.sessionId, lang: 'vi', tierReached: state.result.tier, questionsAnswered: state.totalAnswered, score: state.score, durationSeconds: Math.max(0, Math.round((Date.now() - state.gameStartedAt) / 1000)), endedBy, nickname: state.result.title, replayed: state.replayed };
  apiFetch('/api/sessions', { method: 'POST', body: JSON.stringify(sessionData) }, 1500).catch(() => {});
}
function goNextTier() {
  if (state.busy || state.tier >= 5) return;
  state.tier += 1;
  state.tierIndex = 0;
  state.screen = 'play';
  showNextQuestion();
}
function showRewardedAd(onReward, type) {
  if (state.ad || state.busy) return;
  const duration = Math.min(60, Math.max(1, Number(state.config.advertisement?.durationSeconds) || 3));
  state.ad = { seconds: duration, type, onReward };
  state.busy = true;
  fireEvent({ type: `${type}Requested` });
  render();
  state.ad.interval = setInterval(() => {
    if (!state.ad) return;
    state.ad.seconds -= 1;
    if (state.ad.seconds <= 0) {
      clearInterval(state.ad.interval);
      const reward = state.ad.onReward;
      const finishedType = state.ad.type;
      state.ad = null;
      state.busy = false;
      fireEvent({ type: `${finishedType}Completed` });
      reward?.();
      return;
    }
    render();
  }, 1000);
  // Replace this simulated countdown with the rewarded-ad SDK callback when a real provider is chosen.
}
function offerRevive() {
  if (state.reviveUsed || state.ad || state.busy) return;
  showRewardedAd(() => {
    state.reviveUsed = true;
    state.hearts = 1;
    state.result = null;
    state.screen = 'play';
    toastMessage('Bà nội tiếp sức rồi! Mình chơi tiếp nha.');
    showNextQuestion();
  }, 'revive');
}
function offerDouble() {
  if (state.doubleUsed || state.ad || state.busy) return;
  showRewardedAd(() => {
    state.doubleUsed = true;
    state.score *= 2;
    state.result.score = state.score;
    apiFetch('/api/sessions', { method: 'POST', body: JSON.stringify({ sessionId: state.sessionId, lang: 'vi', tierReached: state.result.tier, questionsAnswered: state.totalAnswered, score: state.score, durationSeconds: Math.max(0, Math.round((Date.now() - state.gameStartedAt) / 1000)), endedBy: state.result.won ? 'thoat' : 'hetTim', nickname: state.result.title, replayed: state.replayed }) }, 1500).catch(() => {});
    renderGameOver();
    toastMessage('Điểm số đã được nhân đôi!');
  }, 'double');
}
function render() {
  if (state.screen === 'creator') renderCreator();
  else if (state.screen === 'play') renderGame();
  else if (state.screen === 'intermission') renderIntermission();
  else if (state.screen === 'gameover') renderGameOver();
}

function shareCanvas() {
  if (state.shareLock) return;
  state.shareLock = true;
  const canvas = document.createElement('canvas');
  canvas.width = 1080; canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 1080, 1350);
  gradient.addColorStop(0, '#fff7ec'); gradient.addColorStop(1, '#f5d8b8');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = '#eb9a5d'; ctx.beginPath(); ctx.arc(920, 135, 170, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.arc(120, 1120, 230, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  ctx.textAlign = 'center'; ctx.fillStyle = '#8f4f38'; ctx.font = '800 38px "Be Vietnam Pro", sans-serif'; ctx.fillText('BỮA CƠM NHÀ MÌNH', 540, 128);
  ctx.fillStyle = '#33251e'; ctx.font = '800 64px "Baloo 2", sans-serif'; ctx.fillText(state.result?.won ? 'Sống sót qua boss!' : 'Một bữa cơm đáng nhớ', 540, 236);
  ctx.fillStyle = '#836c5c'; ctx.font = '500 30px "Be Vietnam Pro", sans-serif'; ctx.fillText('Họ hàng hỏi han, mình bình tĩnh trả lời.', 540, 294);
  ctx.fillStyle = '#fffdf9'; ctx.beginPath(); ctx.roundRect(130, 355, 820, 810, 48); ctx.fill();
  ctx.fillStyle = '#f8ead8'; ctx.beginPath(); ctx.arc(540, 615, 210, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a06044'; ctx.font = '800 50px "Baloo 2", sans-serif'; ctx.fillText(state.playerName, 540, 870);
  ctx.fillStyle = '#6b5344'; ctx.font = '700 30px "Be Vietnam Pro", sans-serif'; ctx.fillText(state.result?.title || '', 540, 925);
  ctx.fillStyle = '#d76854'; ctx.font = '800 58px "Baloo 2", sans-serif'; ctx.fillText(`${(state.result?.score || 0).toLocaleString('vi-VN')} điểm`, 540, 1032);
  ctx.fillStyle = '#8b7767'; ctx.font = '500 24px "Be Vietnam Pro", sans-serif'; ctx.fillText(`${state.result?.questions || 0} câu đã né  ·  Tầng ${state.result?.tier || 1}`, 540, 1092);
  const svg = avatarSvg(state.profile.look, 430);
  const image = new Image();
  image.onload = () => {
    ctx.drawImage(image, 325, 400, 430, 430);
    canvas.toBlob(async blob => {
      state.shareLock = false;
      if (!blob) return toastMessage('Chưa tạo được ảnh, bạn thử lại nhé.');
      const file = new File([blob], 'bua-com-nha-minh.png', { type: 'image/png' });
      try {
        if (navigator.canShare?.({ files: [file] }) && navigator.share) await navigator.share({ title: 'Bữa cơm nhà mình', text: `Mình vừa chơi Sống Sót Bữa Cơm với ${state.result?.score || 0} điểm!`, files: [file] });
        else {
          const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'bua-com-nha-minh.png'; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000);
          toastMessage('Ảnh đã tải về máy rồi nha!');
        }
      } catch (error) { if (error.name !== 'AbortError') toastMessage('Chia sẻ chưa được, bạn thử tải ảnh lại nhé.'); }
    }, 'image/png');
  };
  image.onerror = () => { state.shareLock = false; toastMessage('Chưa tạo được ảnh, bạn thử lại nhé.'); };
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

root.addEventListener('input', event => {
  if (event.target.id === 'player-name') {
    state.playerName = Array.from(event.target.value).slice(0, 12).join('');
    const caption = document.querySelector('.name-caption');
    if (caption) caption.innerHTML = `${esc(state.playerName || 'Bống')} <span>• khách quý</span>`;
  }
});
root.addEventListener('submit', event => {
  if (event.target.id !== 'creator-form') return;
  event.preventDefault(); warmUpAudio(); beginGame();
});
root.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  const { action, key, value, name, index } = button.dataset;
  if (action === 'look') { state.profile.look[key] = Number(value); renderCreator(); }
  else if (action === 'random-look') { state.profile.look = randomLook(); renderCreator(); }
  else if (action === 'name-suggest') { state.playerName = NAME_SUGGESTIONS[Math.floor(Math.random() * NAME_SUGGESTIONS.length)]; const input = document.querySelector('#player-name'); input.value = state.playerName; input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
  else if (action === 'suggest') { state.playerName = name; const input = document.querySelector('#player-name'); input.value = name; input.focus(); }
  else if (action === 'sound') { state.audioOn = !state.audioOn; localStorage.setItem('songsot-audio', state.audioOn ? 'on' : 'off'); if (state.audioOn) warmUpAudio(); render(); }
  else if (action === 'home') { if (state.screen === 'play' && state.totalAnswered > 0) { toastMessage('Mình cứ chơi hết ván rồi nghỉ nhé!'); return; } showCreator(); }
  else if (action === 'answer') resolveStep(state.current?.options?.[Number(index)]);
  else if (action === 'grandma') activateGrandma();
  else if (action === 'next-tier') goNextTier();
  else if (action === 'replay') beginGame(true);
  else if (action === 'revive') offerRevive();
  else if (action === 'double') offerDouble();
  else if (action === 'share') shareCanvas();
});

renderCreator();
