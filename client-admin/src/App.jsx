import React, { useCallback, useEffect, useMemo, useState } from 'react';

const API = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');
const resourcePages = {
  relatives: { title: 'Họ hàng', endpoint: 'relatives', columns: [['name', 'Tên'], ['key', 'Mã'], ['personality', 'Tính cách']], fields: [
    { key: 'key', label: 'Mã định danh', required: true }, { key: 'name', label: 'Tên hiển thị', required: true }, { key: 'personality', label: 'Tính cách', type: 'textarea', required: true },
    { key: 'goodMove', label: 'Chiêu phù hợp', type: 'move', required: true }, { key: 'badMove', label: 'Chiêu phản ứng', type: 'move', required: true }, { key: 'addressStyle', label: 'Cách xưng hô', required: true }, { key: 'active', label: 'Đang hoạt động', type: 'checkbox' }
  ], defaults: { key: '', name: '', personality: '', goodMove: 'hoiNguoc', badMove: 'doiChuDe', addressStyle: 'con', active: true } },
  moves: { title: 'Chiêu né', endpoint: 'moves', columns: [['label', 'Tên chiêu'], ['key', 'Mã'], ['cooldownSeconds', 'Hồi chiêu (giây)']], fields: [
    { key: 'key', label: 'Mã định danh', required: true }, { key: 'label', label: 'Tên chiêu', required: true }, { key: 'cooldownSeconds', label: 'Hồi chiêu (giây)', type: 'number', min: 0, required: true }, { key: 'nhonMessage', label: 'Câu thoại minh họa', type: 'textarea' }
  ], defaults: { key: '', label: '', cooldownSeconds: 10, nhonMessage: '' } },
  cosmetics: { title: 'Trang phục', endpoint: 'cosmetics', columns: [['name', 'Tên'], ['category', 'Danh mục'], ['key', 'Mã'], ['unlock', 'Mở khóa']], fields: [
    { key: 'category', label: 'Danh mục', type: 'select', options: [['toc', 'Tóc'], ['da', 'Tông da'], ['ao', 'Áo'], ['phukien', 'Phụ kiện']], required: true }, { key: 'key', label: 'Mã định danh', required: true }, { key: 'name', label: 'Tên hiển thị', required: true },
    { key: 'svg', label: 'SVG', type: 'textarea', required: true }, { key: 'unlock', label: 'Cách mở khóa', type: 'select', options: [['free', 'Miễn phí'], ['ad', 'Quảng cáo']], required: true }, { key: 'active', label: 'Đang hoạt động', type: 'checkbox' }
  ], defaults: { category: 'toc', key: '', name: '', svg: '', unlock: 'free', active: true } },
  badwords: { title: 'Từ khóa cấm', endpoint: 'badwords', columns: [['word', 'Từ khóa'], ['lang', 'Ngôn ngữ']], fields: [
    { key: 'word', label: 'Từ khóa', required: true }, { key: 'lang', label: 'Ngôn ngữ', type: 'select', options: [['vi', 'Tiếng Việt']], required: true }
  ], defaults: { word: '', lang: 'vi' } }
};
const moveSeed = [
  ['doiChuDe', 'Đổi chủ đề'], ['gapThucAn', 'Gắp thức ăn'], ['ngheDienThoai', 'Nghe điện thoại'],
  ['hoiNguoc', 'Hỏi ngược'], ['cuoiTru', 'Cười trừ'], ['diVeSinh', 'Đi vệ sinh']
].map(([key, label]) => ({ key, label }));
const restricted = ['ngoại hình', 'cân nặng', 'mập', 'béo', 'gầy', 'lùn', 'xấu xí', 'sinh sản', 'vô sinh', 'hiếm muộn', 'mang thai', 'có bầu', 'con cái', 'có con', 'sinh con', 'đẻ con', 'ung thư', 'bệnh', 'ốm đau', 'qua đời', 'mất người thân', 'đám tang', 'tôn giáo', 'tín ngưỡng', 'chùa chiền', 'chính trị', 'bầu cử', 'đảng phái', 'vùng miền', 'miền bắc', 'miền nam', 'miền trung', 'bắc kỳ', 'nam kỳ', 'giới tính', 'con trai', 'con gái', 'đồng tính', 'chuyển giới', 'khuyết tật', 'xe lăn', 'hoàn cảnh khó khăn', 'khó khăn về tiền bạc', 'nghèo khó', 'nợ nần', 'thất nghiệp', 'ly hôn'];
const normalize = value => String(value ?? '').normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('vi').replace(/đ/g, 'd').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const blankQuestion = () => ({ tier: 1, askers: ['diHai'], text: '', options: [0, 1, 2, 3].map(i => ({ label: '', move: moveSeed[i % moveSeed.length].key, level: i === 0 ? 'tot' : i === 1 ? 'on' : 'do', reaction: '' })), lang: 'vi', active: false, contentReviewed: false });
const blankSettings = () => ({ hearts: 3, grandmaSeconds: 5, version: 1, tiers: [7, 6, 5.5, 5, 4].map((seconds, i) => ({ tier: i + 1, seconds, askersMin: i < 2 ? 1 : i === 3 ? 2 : i === 4 ? 6 : 1, askersMax: i < 2 ? 1 : i === 3 ? 2 : i === 4 ? 6 : 2, questionsCount: 9 })) });

async function fetchJson(path, token, options = {}) {
  const response = await fetch(`${API}/api${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) } });
  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) { const error = new Error(data.error || `Không thể hoàn tất yêu cầu (${response.status}).`); error.status = response.status; throw error; }
  return data;
}

function App() {
  const [token, setToken] = useState(() => sessionStorage.getItem('songsot-admin-token') || '');
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('overview');
  const [data, setData] = useState([]);
  const [config, setConfig] = useState({ relatives: [], moves: moveSeed });
  const [settings, setSettings] = useState(blankSettings());
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [adReport, setAdReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [noticeKind, setNoticeKind] = useState('success');
  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState('all');
  const [activeFilter, setActiveFilter] = useState('all');
  const [modal, setModal] = useState(null);
  const [chartDays, setChartDays] = useState(14);
  const [lossSort, setLossSort] = useState('desc');

  const say = (message, kind = 'success') => { setNotice(message); setNoticeKind(kind); window.setTimeout(() => setNotice(''), 5000); };
  const signOut = useCallback(() => { sessionStorage.removeItem('songsot-admin-token'); setToken(''); setUser(null); setStats(null); setData([]); setPage('overview'); }, []);
  const api = useCallback((path, options) => fetchJson(path, token, options).catch(error => { if (error.status === 401) signOut(); throw error; }), [token, signOut]);

  useEffect(() => {
    if (!token) { setUser(null); return; }
    let ignore = false;
    fetchJson('/admin/me', token).then(({ user: current }) => { if (!ignore) setUser(current); }).catch(() => { if (!ignore) signOut(); });
    return () => { ignore = true; };
  }, [token, signOut]);

  const loadPage = useCallback(async () => {
    if (!token || !user) return;
    setLoading(true);
    try {
      if (page === 'overview' || page === 'questionStats') setStats(await api('/admin/stats'));
      if (page === 'questions') {
        const result = await api('/admin/questions');
        setData(result.questions || []);
      } else if (resourcePages[page]) {
        const result = await api(`/admin/${resourcePages[page].endpoint}`);
        setData(result[resourcePages[page].endpoint] || []);
      } else if (page === 'settings') {
        const result = await api('/admin/settings');
        setSettings(result.settings || blankSettings());
      } else if (page === 'ads' && user.role === 'admin') {
        setAdReport(await api('/admin/ads'));
      } else if (page === 'users' && user.role === 'admin') {
        const result = await api('/admin/users');
        setUsers(result.users || []);
      }
    } catch (error) { say(error.message, 'error'); }
    finally { setLoading(false); }
  }, [token, user, page, api]);

  useEffect(() => {
    if (!user) return;
    let ignore = false;
    api('/config').then(result => { if (!ignore) setConfig({ relatives: result.relatives || [], moves: result.moves?.length ? result.moves : moveSeed }); }).catch(() => {});
    return () => { ignore = true; };
  }, [api, user]);

  useEffect(() => { loadPage(); }, [loadPage]);

  async function login(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setLoading(true);
    try {
      const result = await fetchJson('/admin/login', '', { method: 'POST', body: JSON.stringify({ email: form.get('email'), password: form.get('password') }) });
      sessionStorage.setItem('songsot-admin-token', result.token);
      setToken(result.token); setUser(result.user); setPage('overview'); say('Đăng nhập thành công.');
    } catch (error) { say(error.message, 'error'); }
    finally { setLoading(false); }
  }

  async function mutate(path, method, payload) {
    await api(path, { method, ...(payload ? { body: JSON.stringify(payload) } : {}) });
    await loadPage();
  }

  const navigation = [
    { id: 'overview', label: 'Tổng quan', icon: '▦' }, { id: 'questions', label: 'Câu hỏi', icon: '❞' },
    { id: 'questionStats', label: 'Thống kê câu hỏi', icon: '⌁' }, { id: 'relatives', label: 'Họ hàng', icon: '♧', adminOnly: true },
    { id: 'moves', label: 'Chiêu né', icon: '↗', adminOnly: true }, { id: 'cosmetics', label: 'Trang phục', icon: '✦' },
    { id: 'badwords', label: 'Từ cấm', icon: '⌑', adminOnly: true }, { id: 'settings', label: 'Độ khó', icon: '⚙', adminOnly: true },
    { id: 'ads', label: 'Quảng cáo', icon: '▶', adminOnly: true },
    { id: 'users', label: 'Tài khoản', icon: '♙', adminOnly: true }
  ].filter(item => !item.adminOnly || user?.role === 'admin');

  if (!user) return <Login onSubmit={login} loading={loading} notice={notice} noticeKind={noticeKind} />;

  return <div className="admin-shell">
    <aside className="sidebar"><a className="brand" href="#" onClick={event => { event.preventDefault(); setPage('overview'); }}><span className="brand-mark">🍊</span><span>Sống Sót<small>TRANG QUẢN TRỊ</small></span></a><div className="sidebar-label">WORKSPACE</div><nav>{navigation.map(item => <button key={item.id} className={`nav-item ${page === item.id ? 'selected' : ''}`} onClick={() => { setPage(item.id); setQuery(''); setTierFilter('all'); setActiveFilter('all'); }}><span>{item.icon}</span>{item.label}</button>)}</nav><div className="sidebar-bottom"><span className="online-dot" /> API {API.replace(/^https?:\/\//, '')}</div></aside>
    <main className="main-area"><header className="topbar"><div className="mobile-brand">🍊 <b>Quản trị</b></div><div className="topbar-right"><span className="role-tag">{user.role === 'admin' ? 'ADMIN' : 'EDITOR'}</span><span className="user-email">{user.email}</span><button className="logout-button" onClick={signOut}>Đăng xuất</button></div></header>
      <div className="page-content"><div className="page-title"><div><p className="eyebrow">GIAI ĐOẠN 3 · QUẢN TRỊ</p><h1>{navigation.find(item => item.id === page)?.label || 'Tổng quan'}</h1></div>{loading && <span className="loading-indicator">Đang tải…</span>}</div>
        {notice && <div className={`notice ${noticeKind}`} role="status">{notice}</div>}
        {page === 'overview' && <Overview stats={stats} chartDays={chartDays} setChartDays={setChartDays} />}
        {page === 'questions' && <QuestionsPage rows={data} config={config} query={query} setQuery={setQuery} tierFilter={tierFilter} setTierFilter={setTierFilter} activeFilter={activeFilter} setActiveFilter={setActiveFilter} onCreate={() => setModal({ type: 'question', item: null })} onEdit={item => setModal({ type: 'question', item })} onDelete={item => deleteRecord(item, 'question')} onToggle={toggleQuestion} onImport={importQuestionBatch} />}
        {page === 'questionStats' && <QuestionStats stats={stats} sort={lossSort} setSort={setLossSort} />}
        {resourcePages[page] && <ResourcePage type={page} rows={data} config={config} onCreate={() => setModal({ type: page, item: null })} onEdit={item => setModal({ type: page, item })} onDelete={item => deleteRecord(item, page)} />}
        {page === 'settings' && <SettingsPage settings={settings} setSettings={setSettings} onSave={saveSettings} />}
        {page === 'ads' && user.role === 'admin' && <AdsPage report={adReport} onSave={saveAdConfig} />}
        {page === 'users' && user.role === 'admin' && <UsersPage users={users} onCreate={() => setModal({ type: 'user', item: null })} onEdit={item => setModal({ type: 'user', item })} onDelete={deleteUser} />}
      </div>
    </main>
    {modal?.type === 'question' && <QuestionEditor item={modal.item} questions={data} config={config} onClose={() => setModal(null)} onSave={saveQuestion} />}
    {modal && resourcePages[modal.type] && <ResourceEditor type={modal.type} item={modal.item} config={config} onClose={() => setModal(null)} onSave={saveResource} />}
    {modal?.type === 'user' && <UserEditor item={modal.item} onClose={() => setModal(null)} onSave={saveUser} />}
  </div>;

  async function saveQuestion(question, id) {
    await mutate(`/admin/questions${id ? `/${encodeURIComponent(id)}` : ''}`, id ? 'PUT' : 'POST', question);
    setModal(null); say(id ? 'Đã cập nhật câu hỏi.' : 'Đã thêm câu hỏi.');
  }
  async function deleteRecord(item, type) {
    if (!window.confirm(`Xóa ${type === 'question' ? 'câu hỏi này' : `“${item.name || item.label || item.word || item.key}”`}?`)) return;
    try { await mutate(`/admin/${type === 'question' ? 'questions' : resourcePages[type].endpoint}/${encodeURIComponent(item._id)}`, 'DELETE'); say('Đã xóa dữ liệu.'); }
    catch (error) { say(error.message, 'error'); }
  }
  async function toggleQuestion(question) {
    if (!question.active) { setModal({ type: 'question', item: { ...question, active: true, contentReviewed: false } }); return; }
    try { await saveQuestion({ ...questionPayload(question), active: false, contentReviewed: question.contentReviewed ?? true }, question._id); }
    catch (error) { say(error.message, 'error'); }
  }
  async function importQuestionBatch(questions) {
    try {
      const result = await api('/admin/questions/import', { method: 'POST', body: JSON.stringify({ questions }) });
      await loadPage();
      say(`Đã thêm ${result.imported} câu; bỏ qua ${result.skippedDuplicates} câu trùng.`);
      return result;
    } catch (error) { say(error.message, 'error'); throw error; }
  }
  async function saveResource(type, value, id) {
    try { await mutate(`/admin/${resourcePages[type].endpoint}${id ? `/${encodeURIComponent(id)}` : ''}`, id ? 'PUT' : 'POST', value); setModal(null); say('Đã lưu thay đổi.'); }
    catch (error) { say(error.message, 'error'); throw error; }
  }
  async function saveSettings(value) {
    if (value.tiers.some(tier => tier.askersMin > tier.askersMax)) { say('Mỗi tầng cần có số người hỏi tối đa lớn hơn hoặc bằng tối thiểu.', 'error'); return; }
    // Settings GET includes Mongo metadata; send only fields accepted by the strict API schema.
    const payload = {
      hearts: Number(value.hearts),
      grandmaSeconds: Number(value.grandmaSeconds),
      version: Number(value.version),
      tiers: value.tiers.map(({ tier, seconds, askersMin, askersMax, questionsCount }) => ({
        tier: Number(tier), seconds: Number(seconds), askersMin: Number(askersMin),
        askersMax: Number(askersMax), questionsCount: Number(questionsCount),
      })),
    };
    try { await api('/admin/settings', { method: 'PUT', body: JSON.stringify(payload) }); setSettings(payload); say('Đã lưu cấu hình độ khó.'); }
    catch (error) { say(error.message, 'error'); }
  }
  async function saveAdConfig(value) {
    const payload = { title: value.title.trim(), message: value.message.trim(), durationSeconds: Number(value.durationSeconds) };
    try {
      const result = await api('/admin/ads/config', { method: 'PUT', body: JSON.stringify(payload) });
      setAdReport(current => ({ ...(current || {}), config: result.config }));
      say('Đã cập nhật quảng cáo giả lập. Game sẽ nhận nội dung mới khi tải cấu hình.');
    } catch (error) { say(error.message, 'error'); }
  }
  async function saveUser(value, id) {
    try {
      if (id) await api('/admin/users', { method: 'PUT', body: JSON.stringify({ id, ...value }) });
      else await api('/admin/users', { method: 'POST', body: JSON.stringify(value) });
      setModal(null); await loadPage(); say('Đã lưu tài khoản.');
    } catch (error) { say(error.message, 'error'); throw error; }
  }
  async function deleteUser(userRow) {
    if (!window.confirm(`Xóa tài khoản ${userRow.email}?`)) return;
    try { await api('/admin/users', { method: 'DELETE', body: JSON.stringify({ id: userRow._id }) }); await loadPage(); say('Đã xóa tài khoản.'); }
    catch (error) { say(error.message, 'error'); }
  }
}

function questionPayload(question) {
  return { tier: question.tier, askers: question.askers, text: question.text, options: question.options, lang: question.lang || 'vi', active: question.active, contentReviewed: question.contentReviewed ?? false };
}

function Login({ onSubmit, loading, notice, noticeKind }) {
  return <main className="login-page"><div className="login-ornament ornament-one" /><div className="login-ornament ornament-two" /><section className="login-card"><div className="login-logo">🍊</div><p className="eyebrow">BỮA CƠM NHÀ MÌNH</p><h1>Chào mừng trở lại</h1><p className="subtle">Đăng nhập để quản lý trò chơi và ngân hàng câu hỏi.</p>{notice && <div className={`notice ${noticeKind}`}>{notice}</div>}<form onSubmit={onSubmit} className="login-form"><label>Email<input name="email" type="email" autoComplete="username" placeholder="admin@example.com" required /></label><label>Mật khẩu<input name="password" type="password" autoComplete="current-password" placeholder="Nhập mật khẩu" required /></label><button className="primary-button" disabled={loading}>{loading ? 'Đang đăng nhập…' : 'Đăng nhập'} <span>→</span></button></form><p className="login-foot">Phiên đăng nhập được giữ trong tab hiện tại.</p></section></main>;
}

function Overview({ stats, chartDays, setChartDays }) {
  const days = (stats?.dailyGames || []).slice(-chartDays);
  const maximum = Math.max(1, ...days.map(day => day.games || 0));
  const today = new Date().toISOString().slice(0, 10);
  const todayGames = (stats?.dailyGames || []).find(day => day._id === today)?.games || 0;
  const completedAds = (stats?.adEventsByDay || []).filter(row => /Completed$/.test(row._id.type)).reduce((sum, row) => sum + row.count, 0);
  return <>
    <div className="metric-grid"><Metric icon="♧" label="Ván chơi hôm nay" value={todayGames} note="Theo ngày hiện tại" /><Metric icon="⌁" label="Tầng trung bình" value={(stats?.averageTier || 0).toFixed(1)} note="30 ngày gần nhất" /><Metric icon="▶" label="Quảng cáo xem trọn" value={completedAds} note="30 ngày gần nhất" /><Metric icon="❞" label="Câu hỏi theo dõi" value={stats?.questions?.length || 0} note="Đang có trong ngân hàng" /></div>
    <section className="card chart-card"><div className="card-heading"><div><p className="eyebrow">HOẠT ĐỘNG</p><h2>Số ván theo ngày</h2></div><select value={chartDays} onChange={event => setChartDays(Number(event.target.value))}><option value={7}>7 ngày</option><option value={14}>14 ngày</option><option value={30}>30 ngày</option></select></div>{days.length ? <div className="bar-chart" role="img" aria-label="Biểu đồ số ván theo ngày">{days.map(day => <div className="bar-column" key={day._id} title={`${day._id}: ${day.games} ván`}><span className="bar-value">{day.games}</span><div className="bar-track"><i style={{ height: `${Math.max(4, (day.games / maximum) * 100)}%` }} /></div><small>{day._id.slice(5)}</small></div>)}</div> : <EmptyState title="Chưa có dữ liệu ván chơi" body="Biểu đồ sẽ hiện khi game ghi nhận các phiên chơi." />}</section>
    <section className="card split-card"><div><p className="eyebrow">VẬN HÀNH</p><h2>Tình hình ngân hàng</h2><p className="subtle">Thống kê giúp bạn nhận ra câu hỏi cần xem lại và điều chỉnh độ khó cho phù hợp.</p></div><div className="mini-stat"><strong>{stats?.highestTier || 0}</strong><span>Tầng cao nhất đạt được</span></div><div className="mini-stat"><strong>{Math.round((stats?.replayRate || 0) * 100)}%</strong><span>Tỷ lệ chơi lại</span></div></section>
  </>;
}
function Metric({ icon, label, value, note }) { return <section className="metric-card"><span className="metric-icon">{icon}</span><span className="metric-label">{label}</span><strong>{value}</strong><small>{note}</small></section>; }

function QuestionsPage({ rows, config, query, setQuery, tierFilter, setTierFilter, activeFilter, setActiveFilter, onCreate, onEdit, onDelete, onToggle, onImport }) {
  const [bulkOpen, setBulkOpen] = useState(false);
  const visible = rows.filter(row => (tierFilter === 'all' || row.tier === Number(tierFilter)) && (activeFilter === 'all' || row.active === (activeFilter === 'true')) && (!query.trim() || normalize(row.text).includes(normalize(query))));
  return <><section className="card table-card"><div className="toolbar"><div className="filter-fields"><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Tìm nội dung câu hỏi…" aria-label="Tìm câu hỏi" /><select value={tierFilter} onChange={event => setTierFilter(event.target.value)}><option value="all">Tất cả tầng</option>{[1,2,3,4,5].map(tier => <option key={tier} value={tier}>Tầng {tier}</option>)}</select><select value={activeFilter} onChange={event => setActiveFilter(event.target.value)}><option value="all">Mọi trạng thái</option><option value="true">Đang bật</option><option value="false">Đang tắt</option></select></div><div className="button-group"><button className="secondary-button" onClick={() => setBulkOpen(value => !value)}>{bulkOpen ? 'Đóng nhập nhiều' : 'Nhập nhiều câu'}</button><button className="primary-button compact-button" onClick={onCreate}>＋ Thêm câu hỏi</button></div></div>{bulkOpen && <BulkImport rows={rows} onImport={onImport} />}<div className="table-wrap"><table><thead><tr><th>Tầng</th><th>Câu hỏi</th><th>Người hỏi</th><th>Lựa chọn</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{visible.map(row => <tr key={row._id}><td><span className="tier-pill">{row.tier}</span></td><td className="question-cell">{row.text}</td><td>{(row.askers || []).map(key => config.relatives.find(relative => relative.key === key)?.name || (key === 'caBan' ? 'Cả bàn' : key)).join(' · ')}</td><td>{row.options?.length || 0}</td><td><button className={`status-toggle ${row.active ? 'on' : ''}`} onClick={() => onToggle(row)} aria-label={row.active ? 'Tắt câu hỏi' : 'Bật câu hỏi'}>{row.active ? 'Đang bật' : 'Đang tắt'}</button></td><td><div className="row-actions"><button className="icon-button" onClick={() => onEdit(row)} aria-label="Sửa câu hỏi" title="Sửa">✎</button><button className="icon-button danger" onClick={() => onDelete(row)} aria-label="Xóa câu hỏi" title="Xóa">×</button></div></td></tr>)}{!visible.length && <tr><td colSpan="6"><EmptyState title="Chưa có câu hỏi phù hợp" body="Thêm mới hoặc đổi bộ lọc để xem danh sách." /></td></tr>}</tbody></table></div><div className="table-footer">Đang hiển thị {visible.length}/{rows.length} câu hỏi · câu trùng được chặn ở server</div></section></>;
}

function BulkImport({ rows, onImport }) {
  const [text, setText] = useState(''); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false);
  async function submit() {
    try {
      const questions = JSON.parse(text);
      if (!Array.isArray(questions) || !questions.length || questions.length > 100) throw new Error('Cần nhập mảng JSON từ 1 đến 100 câu hỏi.');
      if (new Blob([JSON.stringify({ questions })]).size > 60 * 1024) throw new Error('Lô dữ liệu vượt 60 KB; hãy chia nhỏ.');
      const seen = new Set(); const duplicates = [];
      questions.forEach((question, index) => { const key = normalize(question.text); if (!key || seen.has(key) || rows.some(row => normalize(row.text) === key)) duplicates.push(index + 1); seen.add(key); });
      setMessage(duplicates.length ? `Có câu trùng ở vị trí ${duplicates.join(', ')}; server sẽ tự bỏ qua.` : 'Chưa phát hiện câu trùng trong ngân hàng đang tải. Server sẽ kiểm tra lại toàn bộ dữ liệu.');
      setBusy(true); const result = await onImport(questions); setMessage(`Đã thêm ${result.imported}, bỏ qua ${result.skippedDuplicates} câu trùng.`);
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  const template = [{ tier: 1, askers: ['diHai'], text: 'Dạo này con thường làm gì vào cuối tuần?', options: [
    { label: 'Dạ con thường nghỉ ngơi, còn dì thích làm gì ạ?', move: 'hoiNguoc', level: 'tot', reaction: 'Dì vui vẻ kể chuyện của mình.' },
    { label: 'Dạ con ở nhà nghỉ ngơi ạ.', move: 'cuoiTru', level: 'on', reaction: 'Câu chuyện tiếp tục nhẹ nhàng.' },
    { label: 'Hỏi dì về chuyến đi gần nhất.', move: 'hoiNguoc', level: 'do', reaction: 'Dì bắt đầu kể dài hơn.' },
    { label: 'Đổi chủ đề sang món ăn.', move: 'doiChuDe', level: 'do', reaction: 'Mọi người nhìn sang món ăn.' }
  ], lang: 'vi', active: true, contentReviewed: true }];
  return <section className="bulk-import"><div className="bulk-heading"><div><strong>Nhập hàng loạt qua JSON</strong><p>Dán mảng câu hỏi hoặc chọn tệp. Tối đa 100 câu mỗi lượt; câu trùng sẽ bị bỏ qua.</p></div><div className="button-group"><button type="button" className="secondary-button" onClick={() => setText(JSON.stringify(template, null, 2))}>Chèn mẫu</button><label className="file-select secondary-button">Mở tệp<input type="file" accept=".json,application/json" onChange={async event => { if (event.target.files?.[0]) setText(await event.target.files[0].text()); }} /></label></div></div><textarea value={text} onChange={event => setText(event.target.value)} placeholder="[ { tier, askers, text, options, ... } ]" spellCheck="false" />{message && <p className="bulk-message">{message}</p>}<button type="button" className="primary-button" onClick={submit} disabled={busy || !text.trim()}>{busy ? 'Đang kiểm tra và nhập…' : 'Kiểm tra rồi nhập'}</button></section>;
}

function QuestionStats({ stats, sort, setSort }) {
  const rows = [...(stats?.questions || [])].sort((a, b) => (b.doRate + b.timeoutRate - a.doRate - a.timeoutRate) * (sort === 'desc' ? 1 : -1));
  return <section className="card table-card"><div className="card-heading"><div><p className="eyebrow">CHẤT LƯỢNG NỘI DUNG</p><h2>Hiệu quả từng câu hỏi</h2><p className="subtle">Tỷ lệ thua = lựa chọn “do” + hết giờ. Nhấn tiêu đề để đổi thứ tự.</p></div><button className="secondary-button" onClick={() => setSort(sort === 'desc' ? 'asc' : 'desc')}>Sắp xếp: {sort === 'desc' ? 'Khó nhất trước' : 'Dễ nhất trước'} ↕</button></div><div className="table-wrap"><table><thead><tr><th>Câu hỏi</th><th>Lượt hiện</th><th>Tốt</th><th>Ổn</th><th>Do</th><th>Hết giờ</th><th><button className="table-sort" onClick={() => setSort(sort === 'desc' ? 'asc' : 'desc')}>Tỷ lệ thua ↕</button></th></tr></thead><tbody>{rows.map(row => <tr key={row._id}><td className="question-cell">{row.text}</td><td>{row.shown || 0}</td><td>{percent(row.totRate)}</td><td>{percent(row.onRate)}</td><td>{percent(row.doRate)}</td><td>{percent(row.timeoutRate)}</td><td><span className={`loss-rate ${(row.doRate + row.timeoutRate) > .5 ? 'high' : ''}`}>{percent(row.doRate + row.timeoutRate)}</span></td></tr>)}{!rows.length && <tr><td colSpan="7"><EmptyState title="Chưa có dữ liệu" body="Số lượt và tỷ lệ sẽ có sau khi game được chơi." /></td></tr>}</tbody></table></div></section>;
}
const percent = value => `${Math.round((value || 0) * 100)}%`;

const adSlotNames = { revive: 'Bà nội cứu nguy', double: 'Nhân đôi điểm', cosmeticUnlock: 'Mở khóa trang phục' };
const adEventName = type => ({ reviveRequested: 'Yêu cầu xem · cứu nguy', reviveCompleted: 'Xem hoàn tất · cứu nguy', doubleRequested: 'Yêu cầu xem · nhân đôi', doubleCompleted: 'Xem hoàn tất · nhân đôi', cosmeticUnlockRequested: 'Yêu cầu xem · trang phục', cosmeticUnlockCompleted: 'Xem hoàn tất · trang phục' })[type] || type;
function AdsPage({ report, onSave }) {
  const [draft, setDraft] = useState(report?.config || { title: '', message: '', durationSeconds: 3 });
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (report?.config) setDraft(report.config); }, [report?.config]);
  const summary = report?.summary || [];
  const daily = [...(report?.daily || [])].reduce((groups, row) => {
    const day = row._id.day;
    groups[day] ||= { requested: 0, completed: 0 };
    if (row._id.type.endsWith('Requested')) groups[day].requested += row.count;
    else groups[day].completed += row.count;
    return groups;
  }, {});
  const submit = async () => { setSaving(true); try { await onSave(draft); } finally { setSaving(false); } };
  return <>
    <div className="metric-grid">{[
      { label: 'Lượt yêu cầu xem', value: summary.reduce((sum, row) => sum + row.requested, 0) },
      { label: 'Quảng cáo xem hoàn tất', value: summary.reduce((sum, row) => sum + row.completed, 0) },
      { label: 'Tỷ lệ xem hoàn tất', value: percent(summary.reduce((sum, row) => sum + row.completed, 0) / Math.max(1, summary.reduce((sum, row) => sum + row.requested, 0))) },
      { label: 'Lịch sử gần đây', value: report?.recent?.length || 0 }
    ].map(item => <Metric key={item.label} icon="▶" label={item.label} value={item.value} note="30 ngày gần nhất" />)}</div>
    <section className="card settings-card"><div className="card-heading"><div><p className="eyebrow">NỘI DUNG GAME</p><h2>Quảng cáo giả lập</h2><p className="subtle">Thay tiêu đề, nội dung và thời lượng quảng cáo hiển thị trong game. Cấu hình mới được tải khi người chơi mở/tải lại game.</p></div><span className="admin-only-tag">Chỉ admin</span></div>
      <div className="settings-global"><label>Tiêu đề quảng cáo<input maxLength="100" value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })} /></label><label>Thời lượng (giây)<input type="number" min="1" max="60" value={draft.durationSeconds} onChange={event => setDraft({ ...draft, durationSeconds: Number(event.target.value) })} /></label></div>
      <label className="field-label ad-message-field">Nội dung<textarea maxLength="240" rows="3" value={draft.message} onChange={event => setDraft({ ...draft, message: event.target.value })} /></label>
      <div className="settings-footer"><span className="subtle">Hiện là quảng cáo giả lập; chưa kết nối SDK hoặc chiến dịch thương mại.</span><button className="primary-button" onClick={submit} disabled={saving || !draft.title.trim() || !draft.message.trim()}>{saving ? 'Đang lưu…' : 'Lưu quảng cáo'}</button></div>
    </section>
    <section className="card table-card"><div className="card-heading"><div><p className="eyebrow">HIỆU QUẢ</p><h2>Lượt xem theo loại</h2><p className="subtle">Đếm lượt xem hoàn tất từ sự kiện game gửi về server.</p></div></div><div className="table-wrap"><table><thead><tr><th>Vị trí quảng cáo</th><th>Lượt yêu cầu</th><th>Xem hoàn tất</th><th>Tỷ lệ hoàn tất</th></tr></thead><tbody>{summary.map(row => <tr key={row.slot}><td>{adSlotNames[row.slot] || row.slot}</td><td>{row.requested}</td><td>{row.completed}</td><td>{percent(row.completed / Math.max(1, row.requested))}</td></tr>)}</tbody></table></div></section>
    <section className="card table-card"><div className="card-heading"><div><p className="eyebrow">30 NGÀY GẦN NHẤT</p><h2>Hoạt động theo ngày</h2></div></div><div className="table-wrap"><table><thead><tr><th>Ngày</th><th>Yêu cầu</th><th>Xem hoàn tất</th></tr></thead><tbody>{Object.entries(daily).sort(([a], [b]) => b.localeCompare(a)).map(([day, totals]) => <tr key={day}><td>{day}</td><td>{totals.requested}</td><td>{totals.completed}</td></tr>)}{!Object.keys(daily).length && <tr><td colSpan="3"><EmptyState title="Chưa có lượt xem quảng cáo" body="Dữ liệu sẽ xuất hiện khi game gửi sự kiện quảng cáo." /></td></tr>}</tbody></table></div></section>
    <section className="card table-card"><div className="card-heading"><div><p className="eyebrow">TỐI ĐA 100 SỰ KIỆN</p><h2>Lịch sử gần đây</h2></div></div><div className="table-wrap"><table><thead><tr><th>Thời gian</th><th>Sự kiện</th><th>Phiên chơi</th></tr></thead><tbody>{(report?.recent || []).map((event, index) => <tr key={`${event.sessionId}-${event.createdAt}-${index}`}><td>{new Date(event.createdAt).toLocaleString('vi-VN')}</td><td>{adEventName(event.type)}</td><td>{event.sessionId.slice(0, 8)}…</td></tr>)}{!report?.recent?.length && <tr><td colSpan="3"><EmptyState title="Chưa có lịch sử quảng cáo" body="Lượt yêu cầu và hoàn tất sẽ được ghi từ game." /></td></tr>}</tbody></table></div></section>
  </>;
}

function ResourcePage({ type, rows, config, onCreate, onEdit, onDelete }) {
  const schema = resourcePages[type];
  return <section className="card table-card"><div className="toolbar"><div><p className="subtle">Quản lý dữ liệu {schema.title.toLocaleLowerCase('vi')} đang dùng trong game.</p></div><button className="primary-button compact-button" onClick={onCreate}>＋ Thêm {schema.title.toLocaleLowerCase('vi')}</button></div><div className="table-wrap"><table><thead><tr>{schema.columns.map(([key, label]) => <th key={key}>{label}</th>)}<th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{rows.map(row => <tr key={row._id}>{schema.columns.map(([key]) => <td key={key} className={key === 'personality' || key === 'svg' ? 'question-cell' : ''}>{key === 'active' ? (row[key] ? 'Đang bật' : 'Đang tắt') : key === 'goodMove' || key === 'badMove' ? config.moves.find(move => move.key === row[key])?.label || row[key] : String(row[key] ?? '—')}</td>)}<td><span className={`state-dot ${row.active === false ? 'inactive' : ''}`}>{row.active === false ? 'Tắt' : 'Hoạt động'}</span></td><td><div className="row-actions"><button className="icon-button" onClick={() => onEdit(row)} aria-label="Sửa">✎</button><button className="icon-button danger" onClick={() => onDelete(row)} aria-label="Xóa">×</button></div></td></tr>)}{!rows.length && <tr><td colSpan={schema.columns.length + 2}><EmptyState title={`Chưa có ${schema.title.toLocaleLowerCase('vi')}`} body="Thêm một mục để quản lý dữ liệu trong game." /></td></tr>}</tbody></table></div></section>;
}

function SettingsPage({ settings, setSettings, onSave }) {
  const [draft, setDraft] = useState(settings);
  useEffect(() => setDraft(settings), [settings]);
  const updateTier = (index, key, value) => setDraft(current => ({ ...current, tiers: current.tiers.map((tier, i) => i === index ? { ...tier, [key]: Number(value) } : tier) }));
  return <section className="card settings-card"><div className="card-heading"><div><p className="eyebrow">LUẬT CHƠI</p><h2>Điều chỉnh độ khó</h2></div><span className="admin-only-tag">Chỉ admin</span></div><div className="settings-global"><label>Số tim<input type="number" min="1" max="10" value={draft.hearts} onChange={event => setDraft({ ...draft, hearts: Number(event.target.value) })} /></label><label>Thời gian Bà nội cứu nguy (giây)<input type="number" min="1" max="30" value={draft.grandmaSeconds} onChange={event => setDraft({ ...draft, grandmaSeconds: Number(event.target.value) })} /></label></div><div className="table-wrap"><table><thead><tr><th>Tầng</th><th>Thời gian / câu (giây)</th><th>Người hỏi tối thiểu</th><th>Người hỏi tối đa</th><th>Số câu cần qua</th></tr></thead><tbody>{draft.tiers.map((tier, index) => <tr key={tier.tier}><td><span className="tier-pill">Tầng {tier.tier}</span></td>{['seconds','askersMin','askersMax','questionsCount'].map(key => <td key={key}><input className="number-cell" type="number" min={key === 'seconds' ? 1 : 1} max={key === 'seconds' ? 60 : key === 'questionsCount' ? 100 : 6} step={key === 'seconds' ? .5 : 1} value={tier[key]} onChange={event => updateTier(index, key, event.target.value)} /></td>)}</tr>)}</tbody></table></div><div className="settings-footer"><span className="subtle">Người hỏi tối đa phải lớn hơn hoặc bằng tối thiểu.</span><button className="primary-button" onClick={() => onSave(draft)}>Lưu cấu hình</button></div></section>;
}

function UsersPage({ users, onCreate, onEdit, onDelete }) {
  return <section className="card table-card"><div className="toolbar"><p className="subtle">Chỉ role admin mới xem và quản lý tài khoản.</p><button className="primary-button compact-button" onClick={onCreate}>＋ Tạo tài khoản</button></div><div className="table-wrap"><table><thead><tr><th>Email</th><th>Vai trò</th><th>Ngày tạo</th><th>Thao tác</th></tr></thead><tbody>{users.map(user => <tr key={user._id}><td>{user.email}</td><td><span className="role-tag">{user.role}</span></td><td>{user.createdAt ? new Date(user.createdAt).toLocaleDateString('vi-VN') : '—'}</td><td><div className="row-actions"><button className="icon-button" onClick={() => onEdit(user)} aria-label="Sửa tài khoản">✎</button><button className="icon-button danger" onClick={() => onDelete(user)} aria-label="Xóa tài khoản">×</button></div></td></tr>)}</tbody></table></div></section>;
}

function QuestionEditor({ item, questions, config, onClose, onSave }) {
  const [form, setForm] = useState(() => item ? { ...questionPayload(item), askers: [...(item.askers || [])], options: item.options.map(option => ({ ...option })), active: Boolean(item.active), contentReviewed: false } : blankQuestion());
  const [error, setError] = useState(''); const [saving, setSaving] = useState(false);
  const resetReview = patch => setForm(current => ({ ...current, ...patch, contentReviewed: false }));
  const changeOption = (index, key, value) => setForm(current => ({ ...current, contentReviewed: false, options: current.options.map((option, i) => i === index ? { ...option, [key]: value } : option) }));
  const content = [form.text, ...form.options.flatMap(option => [option.label, option.reaction])].join(' ');
  const unsafe = restricted.filter(term => new RegExp(`(^|[^\\p{L}\\p{N}])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^\\p{L}\\p{N}])`, 'iu').test(content.normalize('NFC')));
  const similar = useMemo(() => questions.filter(question => question._id !== item?._id).map(question => ({ question, score: textSimilarity(form.text, question.text) })).filter(item => item.score >= .58).sort((a, b) => b.score - a.score).slice(0, 4), [questions, form.text, item?._id]);
  const exactDuplicate = questions.some(question => question._id !== item?._id && normalize(question.text) === normalize(form.text) && normalize(form.text));
  const optionCounts = form.options.reduce((count, option) => ({ ...count, [option.level]: (count[option.level] || 0) + 1 }), {});
  const askerOptions = [...new Map([...(config.relatives || []), { key: 'baNoi', name: 'Bà nội' }, { key: 'caBan', name: 'Cả bàn' }].map(relative => [relative.key, relative])).values()];
  const update = patch => setForm(current => ({ ...current, ...patch, contentReviewed: false }));
  async function submit(event) {
    event.preventDefault(); setError('');
    if (form.options.length !== 4) return setError('Câu hỏi phải có đúng 4 lựa chọn trước khi lưu.');
    if (!optionCounts.tot || !optionCounts.do) return setError('Cần ít nhất một lựa chọn “tot” và một lựa chọn “do”.');
    if (!form.askers.length || form.askers.length > 2) return setError('Chọn từ 1 đến 2 người hỏi.');
    if (unsafe.length) return setError(`Nội dung chứa chủ đề cần tránh: ${unsafe.join(', ')}.`);
    if (exactDuplicate) return setError('Câu hỏi này trùng với câu đã có trong ngân hàng.');
    if (form.active && !form.contentReviewed) return setError('Hãy xác nhận đã qua phép thử nội dung trước khi bật active.');
    setSaving(true);
    try { await onSave({ ...form, text: form.text.trim(), options: form.options.map(option => ({ ...option, label: option.label.trim(), reaction: option.reaction.trim() })) }, item?._id); }
    catch (saveError) { setError(saveError.message); }
    finally { setSaving(false); }
  }
  const preview = (form.text || 'Nội dung câu hỏi sẽ hiện tại đây.').replaceAll('{ten}', 'Bống');
  return <Modal title={item ? 'Sửa câu hỏi' : 'Soạn câu hỏi'} onClose={onClose} wide><form onSubmit={submit} className="question-editor">
    <div className="editor-grid"><label>Tầng<select value={form.tier} onChange={event => update({ tier: Number(event.target.value) })}>{[1,2,3,4,5].map(tier => <option key={tier} value={tier}>Tầng {tier}</option>)}</select></label><label>Người hỏi <small>(giữ Ctrl/Cmd để chọn tối đa 2)</small><select multiple value={form.askers} onChange={event => update({ askers: [...event.target.selectedOptions].map(option => option.value).slice(0, 2) })}>{askerOptions.map(relative => <option key={relative.key} value={relative.key}>{relative.name}</option>)}</select></label></div>
    <label>Nội dung câu hỏi<textarea value={form.text} maxLength={600} onChange={event => resetReview({ text: event.target.value })} placeholder="Ví dụ: {ten} dạo này có dự định gì thú vị không?" required /></label>
    <div className="preview-wrap"><div className="preview-person">{config.relatives.find(relative => relative.key === form.askers[0])?.name || 'Họ hàng'}</div><div className="preview-bubble">{preview}</div><small>Xem trước bong bóng thoại · {`{ten}`} hiển thị thành “Bống”</small></div>
    <div className="options-heading"><div><h3>Lựa chọn trả lời</h3><p className="subtle">Đúng 4 lựa chọn khi lưu · hiện có {form.options.length}</p></div><button type="button" className="secondary-button" onClick={() => setForm(current => ({ ...current, options: [...current.options, { label: '', move: 'hoiNguoc', level: 'do', reaction: '' }], contentReviewed: false }))} disabled={form.options.length >= 8}>＋ Thêm lựa chọn</button></div>
    <div className="option-editor-list">{form.options.map((option, index) => <div className="option-editor" key={index}><div className="option-number">{String.fromCharCode(65 + index)}</div><div className="option-fields"><label>Nội dung<textarea value={option.label} maxLength={240} onChange={event => changeOption(index, 'label', event.target.value)} required /></label><div className="option-meta"><label>Chiêu<select value={option.move} onChange={event => changeOption(index, 'move', event.target.value)}>{(config.moves?.length ? config.moves : moveSeed).map(move => <option value={move.key} key={move.key}>{move.label}</option>)}</select></label><label>Kết quả<select value={option.level} onChange={event => changeOption(index, 'level', event.target.value)}><option value="tot">tot · tốt</option><option value="on">on · ổn</option><option value="do">do · xấu</option></select></label><label>Phản ứng<textarea value={option.reaction} maxLength={500} onChange={event => changeOption(index, 'reaction', event.target.value)} required /></label></div></div><button type="button" className="icon-button danger remove-option" onClick={() => setForm(current => ({ ...current, options: current.options.filter((_, i) => i !== index), contentReviewed: false }))} aria-label="Xóa lựa chọn" title="Xóa lựa chọn">×</button></div>)}</div>
    <div className="option-counts"><span className={optionCounts.tot ? 'valid' : 'invalid'}>tot: {optionCounts.tot || 0}</span><span className={optionCounts.on ? 'valid' : ''}>on: {optionCounts.on || 0}</span><span className={optionCounts.do ? 'valid' : 'invalid'}>do: {optionCounts.do || 0}</span></div>
    <section className={`content-check ${unsafe.length ? 'has-warning' : ''}`}><h3>Kiểm tra nội dung</h3>{unsafe.length ? <p className="warning-text">Phát hiện chủ đề cần tránh: {unsafe.join(', ')}. Hãy sửa nội dung; server cũng sẽ từ chối khi lưu.</p> : <p className="safe-text">Chưa phát hiện từ khóa trong danh sách chủ đề cần tránh.</p>}<details><summary>Danh sách chủ đề được kiểm tra</summary><p>{restricted.join(' · ')}</p></details><label className="review-check"><input type="checkbox" checked={form.contentReviewed} onChange={event => setForm(current => ({ ...current, contentReviewed: event.target.checked }))} />Đã qua phép thử nội dung (người độc thân, thất nghiệp, hiếm muộn nghe có thấy bị chạm không?)</label></section>
    <div className="editor-bottom"><label className="active-check"><input type="checkbox" checked={form.active} onChange={event => update({ active: event.target.checked })} />Bật câu hỏi (active)</label><div className="editor-actions"><button type="button" className="secondary-button" onClick={onClose}>Hủy</button><button type="submit" className="primary-button" disabled={saving || (form.active && !form.contentReviewed)}>{saving ? 'Đang lưu…' : 'Lưu câu hỏi'}</button></div></div>
    {exactDuplicate && <p className="warning-text">Câu hỏi trùng với một nội dung đã có; không thể lưu.</p>}{similar.length > 0 && <div className="similar-warning"><strong>Có câu rất giống trong ngân hàng:</strong>{similar.map(({ question, score }) => <p key={question._id}>{Math.round(score * 100)}% giống · {question.text}</p>)}</div>}{error && <div className="notice error">{error}</div>}
  </form></Modal>;
}

function textSimilarity(a, b) {
  const left = normalize(a); const right = normalize(b);
  if (!left || !right) return 0;
  if (left === right) return 1;
  const words = text => { const tokens = text.split(' ').filter(Boolean); const grams = new Set(tokens); for (let i = 0; i < tokens.length - 1; i++) grams.add(`${tokens[i]} ${tokens[i + 1]}`); return grams; };
  const first = words(left); const second = words(right); let same = 0;
  for (const word of first) if (second.has(word)) same++;
  return same / (first.size + second.size - same);
}

function ResourceEditor({ type, item, config, onClose, onSave }) {
  const schema = resourcePages[type]; const [form, setForm] = useState(() => ({ ...schema.defaults, ...(item || {}) })); const [error, setError] = useState(''); const [saving, setSaving] = useState(false);
  async function submit(event) { event.preventDefault(); setSaving(true); setError(''); try { await onSave(type, form, item?._id); } catch (saveError) { setError(saveError.message); } finally { setSaving(false); } }
  return <Modal title={item ? `Sửa · ${schema.title}` : `Thêm · ${schema.title}`} onClose={onClose}><form className="modal-form" onSubmit={submit}>{schema.fields.map(field => <Field key={field.key} field={field} value={form[field.key]} moves={config.moves} onChange={value => setForm(current => ({ ...current, [field.key]: field.type === 'number' ? Number(value) : value }))} />)}{error && <div className="notice error">{error}</div>}<ModalActions saving={saving} onClose={onClose} label="Lưu thay đổi" /></form></Modal>;
}

function UserEditor({ item, onClose, onSave }) {
  const [form, setForm] = useState({ email: item?.email || '', role: item?.role || 'editor', password: '' }); const [error, setError] = useState(''); const [saving, setSaving] = useState(false);
  async function submit(event) { event.preventDefault(); setSaving(true); setError(''); try { const value = { email: form.email, role: form.role, ...(form.password ? { password: form.password } : {}) }; if (!item && !form.password) throw new Error('Mật khẩu mới cần ít nhất 12 ký tự.'); await onSave(value, item?._id); } catch (saveError) { setError(saveError.message); } finally { setSaving(false); } }
  return <Modal title={item ? 'Sửa tài khoản' : 'Tạo tài khoản'} onClose={onClose}><form className="modal-form" onSubmit={submit}><label>Email<input type="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} required /></label><label>Vai trò<select value={form.role} onChange={event => setForm({ ...form, role: event.target.value })}><option value="editor">Editor</option><option value="admin">Admin</option></select></label><label>{item ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu · tối thiểu 12 ký tự'}<input type="password" minLength={item ? undefined : 12} value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} required={!item} autoComplete="new-password" /></label>{error && <div className="notice error">{error}</div>}<ModalActions saving={saving} onClose={onClose} label="Lưu tài khoản" /></form></Modal>;
}

function Field({ field, value, onChange, moves = moveSeed }) {
  if (field.type === 'checkbox') return <label className="field-checkbox"><input type="checkbox" checked={Boolean(value)} onChange={event => onChange(event.target.checked)} />{field.label}</label>;
  if (field.type === 'textarea') return <label>{field.label}<textarea value={value ?? ''} required={field.required} maxLength={field.maxLength} onChange={event => onChange(event.target.value)} /></label>;
  if (field.type === 'select') return <label>{field.label}<select value={value ?? ''} required={field.required} onChange={event => onChange(event.target.value)}>{field.options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>;
  if (field.type === 'move') return <label>{field.label}<select value={value ?? ''} onChange={event => onChange(event.target.value)}>{moves.map(move => <option key={move.key} value={move.key}>{move.label}</option>)}</select></label>;
  return <label>{field.label}<input type={field.type || 'text'} min={field.min} max={field.max} required={field.required} value={value ?? ''} onChange={event => onChange(event.target.value)} /></label>;
}
function ModalActions({ saving, onClose, label }) { return <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Hủy</button><button className="primary-button" disabled={saving}>{saving ? 'Đang lưu…' : label}</button></div>; }
function Modal({ title, onClose, children, wide = false }) { useEffect(() => { const close = event => { if (event.key === 'Escape') onClose(); }; window.addEventListener('keydown', close); return () => window.removeEventListener('keydown', close); }, [onClose]); return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}><section className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}><header className="modal-header"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Đóng">×</button></header>{children}</section></div>; }
function EmptyState({ title, body }) { return <div className="empty-state"><strong>{title}</strong><span>{body}</span></div>; }

export default App;


