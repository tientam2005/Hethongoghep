// Domain logic & data adapter for Ở Cùng platform.
export const STATUS = { open: 'Đang mở', closed: 'Đã đóng', pending: 'Chờ phản hồi', accepted: 'Đã chấp nhận', done: 'Hoàn tất', cancelled: 'Đã hủy', rejected: 'Đã từ chối' };
export const habits = ['smoke', 'pet', 'sleep', 'clean', 'quiet'];
export const today = () => new Date().toISOString().slice(0, 10);
export const uid = () => globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2);
const assert = (ok, message) => { if (!ok) throw new Error(message) };
export const active = (s, id) => s.users.find(u => u.id === id && u.status === 'Đang hoạt động');
export const groupOf = (s, id) => s.groups.find(g => g.status === 'Đang hoạt động' && g.members.some(m => m.user === id && m.status === 'Đang tham gia'));
export const available = (s, n) => n && !n.deleted && !n.hidden && n.status === STATUS.open && !!active(s, n.owner);
export const compare = (a, b) => habits.map(key => ({ key, result: !a.habits?.[key] || !b.habits?.[key] || a.habits[key] === 'Không yêu cầu' || b.habits[key] === 'Không yêu cầu' ? 'Chưa đủ thông tin' : a.habits[key] === b.habits[key] ? 'Phù hợp' : 'Khác biệt' }));
export function score(a, b) { const rows = compare(a, b).filter(x => x.result !== 'Chưa đủ thông tin'); return rows.length ? rows.filter(x => x.result === 'Phù hợp').length / rows.length : -1 }
export function eligible(s, a, b) { if (!available(s, a) || !available(s, b) || a.type === b.type || a.owner === b.owner) return false; const seeker = a.type === 'seek' ? a : b, host = a.type === 'host' ? a : b; return (host.gender === 'Không yêu cầu' || s.users.find(u => u.id === seeker.owner)?.gender === host.gender) && seeker.areas.includes(host.areas[0]) && host.money <= seeker.money && host.date <= seeker.date }
export function search(s, own, { q = '', areas = [], min = 0, max = Infinity, date = '', habits: filters = {} } = {}, suggest = false) { assert(available(s, own), 'Vui lòng chọn nhu cầu đang mở.'); if (suggest) assert(own.areas?.length && Number(own.money) > 0 && validDate(own.date) && (own.type !== 'seek' || s.users.find(u => u.id === own.owner)?.gender), 'Vui lòng bổ sung thông tin nhu cầu và giới tính trong hồ sơ.'); assert(Number(min) >= 0 && Number(max) >= Number(min) && (!date || validDate(date)), 'Điều kiện lọc không hợp lệ.'); const list = s.needs.filter(n => available(s, n) && n.type !== own.type && n.owner !== own.owner && (!suggest || eligible(s, own, n)) && (n.title + ' ' + n.description).toLocaleLowerCase('vi').includes(q.toLocaleLowerCase('vi')) && (!areas.length || n.areas.some(x => areas.includes(x))) && n.money >= min && n.money <= max && (!date || (n.type === 'host' ? n.date <= date : n.date >= date)) && Object.entries(filters).every(([k, v]) => !v || n.habits[k] === v)); return list.sort((a, b) => (suggest ? score(own, b) - score(own, a) : 0) || b.updated - a.updated) }
export function validDate(v) { return /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v }
export function validateNeed(n) { assert(n.title?.trim() && n.areas?.length && n.type, 'Vui lòng nhập đầy đủ thông tin.'); assert(Number(n.money) > 0, 'Giá trị phải lớn hơn 0.'); assert(validDate(n.date), 'Ngày không hợp lệ.'); if (n.type === 'host') { assert(n.address?.trim() && n.gender, 'Vui lòng nhập đầy đủ thông tin.'); assert(Number.isInteger(Number(n.slots)) && Number(n.slots) > 0, 'Giá trị phải lớn hơn 0.') } }
export function notify(s, user, text) { s.notifications.unshift({ id: uid(), user, text, at: Date.now(), read: false }) }
export function closeNeed(s, n, except = '') { n.status = STATUS.closed; n.updated = Date.now(); s.connections.filter(c => c.id !== except && (c.a === n.id || c.b === n.id) && [STATUS.pending, STATUS.accepted].includes(c.status)).forEach(c => { c.status = STATUS.cancelled; c.reason = 'Nhu cầu đã đóng'; notify(s, c.from, 'Kết nối đã hủy: nhu cầu đã đóng.'); notify(s, c.to, 'Kết nối đã hủy: nhu cầu đã đóng.') }) }
export function expire(s) { s.connections.filter(c => c.status === STATUS.pending && c.expires <= Date.now()).forEach(c => { c.status = STATUS.cancelled; c.reason = 'Hết hạn phản hồi sau 7 ngày'; notify(s, c.from, c.reason); notify(s, c.to, c.reason) }) }
export function connect(s, user, a, b) { assert(a?.owner === user && available(s, a) && available(s, b) && a.type !== b.type && a.owner !== b.owner, 'Không thể kết nối với nhu cầu này.'); const old = s.connections.find(c => ((c.a === a.id && c.b === b.id) || (c.a === b.id && c.b === a.id)) && [STATUS.pending, STATUS.accepted, STATUS.done].includes(c.status)); if (old) return old; const c = { id: uid(), a: a.id, b: b.id, from: user, to: b.owner, status: STATUS.pending, at: Date.now(), expires: Date.now() + 7 * 86400000, confirmed: [], messages: [] }; s.connections.unshift(c); notify(s, b.owner, 'Bạn có một yêu cầu kết nối mới.'); return c }
export function respond(s, user, c, accept) { expire(s); assert(c.to === user && c.status === STATUS.pending && [c.a, c.b].every(id => available(s, s.needs.find(n => n.id === id))), 'Yêu cầu không còn được phản hồi.'); c.status = accept ? STATUS.accepted : STATUS.rejected; notify(s, c.from, accept ? 'Yêu cầu đã được chấp nhận.' : 'Đã từ chối yêu cầu.') }
export function confirmTogether(s, user, c) { assert([c.from, c.to].includes(user), 'Bạn không có quyền thực hiện.'); if (c.status === STATUS.done) return c.group; assert(c.status === STATUS.accepted && [c.a, c.b].every(id => available(s, s.needs.find(n => n.id === id))), 'Không thể xác nhận kết nối này.'); const a = s.needs.find(n => n.id === c.a), b = s.needs.find(n => n.id === c.b), seeker = a.type === 'seek' ? a : b, host = a.type === 'host' ? a : b; assert(host.slots > 0, 'Chỗ ở đã tìm đủ người.'); if (c.confirmed.includes(user)) return null; if (!c.confirmed.length) { c.confirmed.push(user); notify(s, user === c.from ? c.to : c.from, 'Đối tác đã xác nhận ở cùng.'); return null } assert(!groupOf(s, seeker.owner), 'Vui lòng rời nhóm hiện tại trước.'); let g = host.group ? s.groups.find(x => x.id === host.group) : null; assert(host.group ? g?.status === 'Đang hoạt động' && g.members.some(m => m.user === host.owner && m.status === 'Đang tham gia') : !groupOf(s, host.owner), 'Vui lòng kiểm tra lại nhóm tiếp nhận.'); c.confirmed.push(user); if (!g) { g = { id: uid(), name: 'Nhóm ở ghép · ' + host.areas[0], address: host.address, status: 'Đang hoạt động', members: [{ user: host.owner, status: 'Đang tham gia', joined: today() }], rules: [], announcements: [], tasks: [], expenses: [] }; s.groups.push(g); host.group = g.id } g.members.push({ user: seeker.owner, status: 'Đang tham gia', joined: today() }); host.slots--; c.status = STATUS.done; c.group = g.id; closeNeed(s, seeker, c.id); if (host.slots === 0) closeNeed(s, host, c.id);[c.from, c.to].forEach(id => notify(s, id, 'Xác nhận ở cùng thành công.')); return g.id }
export function guardGroup(s, user, g) { assert(g && g.status === 'Đang hoạt động' && g.members.some(m => m.user === user && m.status === 'Đang tham gia') && active(s, user), 'Bạn không có quyền xem.'); return g }
export const isPartSettled = p => p.status === STATUS.done || p.status === 'Đã thanh toán';
export function unsettled(g, user) { return g.expenses.filter(e => !e.deleted && e.parts.some(p => !isPartSettled(p) && (p.user === user || e.receiver === user))) }
export function leaveGroup(s, user, g) { guardGroup(s, user, g); assert(!unsettled(g, user).length, 'Vui lòng hoàn tất các khoản thanh toán trước.'); g.members.find(m => m.user === user && m.status === 'Đang tham gia').status = 'Đã rời'; s.needs.filter(n => n.owner === user && n.group === g.id && n.type === 'host' && n.status === STATUS.open).forEach(n => closeNeed(s, n)); g.tasks.filter(t => t.assignee === user && t.status !== 'Hoàn thành').forEach(t => { t.assignee = ''; t.status = 'Chờ phân công' }); if (!g.members.some(m => m.status === 'Đang tham gia')) g.status = 'Lưu trữ' }
export function validateExpense(g, e) { assert(e.title?.trim() && e.receiver && e.parts?.length, 'Vui lòng nhập đầy đủ thông tin.'); assert(Number.isInteger(+e.total) && +e.total > 0 && e.parts.every(p => Number.isInteger(+p.amount) && +p.amount > 0), 'Số tiền phải lớn hơn 0.'); assert(e.parts.reduce((a, p) => a + Number(p.amount), 0) === Number(e.total), 'Tổng phân bổ phải bằng tổng tiền.'); const members = g.members.filter(m => m.status === 'Đang tham gia').map(m => m.user); assert(validDate(e.date) && e.date <= today() && members.includes(e.receiver) && e.parts.every(p => members.includes(p.user)) && new Set(e.parts.map(p => p.user)).size === e.parts.length, 'Vui lòng kiểm tra ngày và thành viên.') }
export const expenseLocked = e => e.parts.some(p => p.user !== e.receiver && p.status !== 'Chưa thanh toán');
export function pay(s, user, g, e, part, action, note = '') { guardGroup(s, user, g); assert(g.expenses.includes(e) && !e.deleted && e.parts.includes(part), 'Không thể ghi nhận thanh toán này.'); if (action === 'report') { assert(part.user === user && part.user !== e.receiver && part.status === 'Chưa thanh toán', 'Không thể ghi nhận thanh toán này.'); part.status = 'Đã báo thanh toán'; notify(s, e.receiver, 'Có thành viên báo thanh toán: ' + e.title + (note ? ' (' + note + ')' : '')) } else { assert(e.receiver === user && part.user !== user && (part.status === 'Đã báo thanh toán' || (action === 'receive' && part.status === 'Chưa thanh toán')), 'Không thể xác nhận thanh toán này.'); part.status = action === 'receive' ? STATUS.done : 'Chưa thanh toán'; notify(s, part.user, action === 'receive' ? 'Thanh toán đã được xác nhận.' : 'Người nhận chưa nhận tiền' + (note ? ': ' + note : '.')) } part.history ??= []; const h = { action, user, at: Date.now() }; if (note) h.note = note; part.history.push(h) }
export function sendMessage(s, user, c, text, id = uid()) { assert([c.from, c.to].includes(user) && [STATUS.accepted, STATUS.done].includes(c.status) && active(s, c.from) && active(s, c.to), 'Hiện không thể gửi tin nhắn.'); assert(text.trim(), 'Vui lòng nhập tin nhắn.'); if (c.messages.some(m => m.id === id)) return; c.messages.push({ id, user, text: text.trim(), at: Date.now(), read: false }); notify(s, user === c.from ? c.to : c.from, 'Bạn có tin nhắn mới.') }
export function lockUser(s, admin, u, reason) { assert(active(s, admin)?.role === 'admin' && u.role !== 'admin', 'Không thể cập nhật tài khoản này.'); if (u.status === 'Đã khóa') { u.status = u.beforeLock; u.beforeLock = null } else { assert(reason?.trim(), 'Vui lòng nhập lý do.'); u.beforeLock = u.status; u.status = 'Đã khóa'; u.reason = reason } u.sessionVersion = (u.sessionVersion || 0) + 1 }
export function hideNeed(s, admin, n, reason) { assert(active(s, admin)?.role === 'admin' && n && !n.deleted, 'Không thể xử lý bài đăng này.'); assert(reason?.trim(), 'Vui lòng nhập lý do.'); n.hidden = true; n.reason = reason; closeNeed(s, n); notify(s, n.owner, 'Bài đăng bị ẩn: ' + reason) }
export function productSeed() {
  const hTien = { smoke: 'Không', pet: 'Không', sleep: 'Trước 23h', clean: 'Gọn gàng', quiet: 'Yên tĩnh' };
  const hLinh = { smoke: 'Không', pet: 'Không', sleep: 'Trước 23h', clean: 'Gọn gàng', quiet: 'Yên tĩnh' };
  const hMai = { smoke: 'Không', pet: 'Không', sleep: 'Sau 23h', clean: 'Gọn gàng', quiet: 'Yên tĩnh' };
  const hAn = { smoke: 'Không', pet: 'Có', sleep: 'Sau 23h', clean: 'Gọn gàng', quiet: 'Bình thường' };
  const hHuy = { smoke: 'Không', pet: 'Không', sleep: 'Sau 23h', clean: 'Gọn gàng', quiet: 'Yên tĩnh' };
  const hTrang = { smoke: 'Không', pet: 'Có', sleep: 'Sau 23h', clean: 'Gọn gàng', quiet: 'Yên tĩnh' };
  const hNam = { smoke: 'Không', pet: 'Không', sleep: 'Trước 23h', clean: 'Gọn gàng', quiet: 'Yên tĩnh' };
  const hPhuong = { smoke: 'Không', pet: 'Không', sleep: 'Trước 23h', clean: 'Gọn gàng', quiet: 'Yên tĩnh' };

  const users = [
    { id: 'tien', name: 'Nguyễn Thị Tiến', email: 'tien.nguyen@gmail.com', gender: 'Nữ', phone: '0905123456', job: 'Sinh viên HTTT Quản lý - ĐH Kinh tế ĐHĐN (DUE)', bio: 'Sinh viên năm cuối ngành HTTT Quản lý (ĐH Kinh tế - ĐH Đà Nẵng). Tính tình gọn gàng, sạch sẽ, tôn trọng không gian chung.', status: 'Đang hoạt động', role: 'user', habits: hTien },
    { id: 'linh', name: 'Trần Khánh Linh', email: 'khanhlinh.tran@gmail.com', gender: 'Nữ', phone: '0914888999', job: 'Chuyên viên Marketing', status: 'Đang hoạt động', role: 'user', habits: hLinh },
    { id: 'mai', name: 'Lê Ngọc Mai', email: 'ngocmai.le@gmail.com', gender: 'Nữ', phone: '0935111222', job: 'Sinh viên Y Dược ĐH Kỹ thuật Y Dược', status: 'Đang hoạt động', role: 'user', habits: hMai },
    { id: 'an', name: 'Nguyễn Hoài An', email: 'hoaian.dev@gmail.com', gender: 'Nam', phone: '0987654321', job: 'Kỹ sư phần mềm (FPT Software)', status: 'Đang hoạt động', role: 'user', habits: hAn },
    { id: 'huy', name: 'Đặng Quốc Huy', email: 'quochuy.dut@gmail.com', gender: 'Nam', phone: '0905333444', job: 'Sinh viên CNTT ĐH Bách Khoa', status: 'Đang hoạt động', role: 'user', habits: hHuy },
    { id: 'trang', name: 'Vũ Thu Trang', email: 'thutrang.design@gmail.com', gender: 'Nữ', phone: '0912555666', job: 'Freelance UI/UX Designer', status: 'Đang hoạt động', role: 'user', habits: hTrang },
    { id: 'nam', name: 'Phạm Hoàng Nam', email: 'hoangnam.bank@gmail.com', gender: 'Nam', phone: '0978111999', job: 'Chuyên viên Ngân hàng Vietcombank', status: 'Đang hoạt động', role: 'user', habits: hNam },
    { id: 'phuong', name: 'Đỗ Minh Phương', email: 'minhphuong.due@gmail.com', gender: 'Nữ', phone: '0934777888', job: 'Sinh viên ĐH Kinh Tế - ĐHĐN', status: 'Đang hoạt động', role: 'user', habits: hPhuong },
    { id: 'thao', name: 'Trần Phương Thảo', email: 'phuongthao.due@gmail.com', gender: 'Nữ', phone: '0905666777', job: 'Sinh viên ĐH Ngoại Ngữ - ĐHĐN', status: 'Đang hoạt động', role: 'user', habits: hTien },
    { id: 'admin', name: 'Quản trị viên', email: 'admin@ocung.vn', gender: '', phone: '0905000999', status: 'Đang hoạt động', role: 'admin', habits: {} }
  ];

  const now = Date.now();
  const need = (id, owner, type, title, areas, money, extra = {}) => ({
    id, owner, type, title, areas, money,
    date: '2026-11-01',
    status: STATUS.open,
    updated: now - Math.floor(Math.random() * 36000000),
    description: 'Mong tìm được người ở cùng tôn trọng không gian riêng, cùng chia sẻ việc nhà và chi phí sinh hoạt lành mạnh.',
    habits: { ...(users.find(u => u.id === owner)?.habits || hTien) },
    images: [],
    ...extra
  });

  const needs = [
    need('n1', 'tien', 'seek', 'Nữ sinh viên tìm phòng ở ghép gần ĐH Kinh Tế / Ngoại ngữ, khu vực Hải Châu', ['Hải Châu', 'Thanh Khê'], 2200000, {
      images: ['https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=900&q=80'],
      description: 'Mình là sinh viên năm cuối ngành HTTT Quản lý (ĐH Kinh tế - ĐH Đà Nẵng). Cần tìm phòng hoặc bạn nữ có phòng sẵn khu vực Hải Châu - Thanh Khê. Yêu cầu phòng có sẵn wifi tốc độ cao để học tập và làm đồ án, có điều hòa mát mẻ, đầy đủ nội thất (giường nệm, tủ áo quần, bàn học). Tính tình gọn gàng, sạch sẽ, không thức quá khuya, không hút thuốc, có chỗ để xe máy an toàn.'
    }),
    need('n2', 'linh', 'host', 'Phòng studio ban công thoáng sáng 28 Nguyễn Văn Linh, tìm 1 bạn nữ share tiền', ['Hải Châu'], 1800000, {
      date: '2026-10-20',
      address: '28 Nguyễn Văn Linh, Phường Nam Dương, Hải Châu, Đà Nẵng',
      gender: 'Nữ',
      slots: 1,
      group: 'g2',
      images: [
        'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80'
      ],
      description: 'Phòng studio tầng 3 trong tòa nhà căn hộ mini đường Nguyễn Văn Linh. Đầy đủ tiện nghi: có sẵn wifi cáp quang riêng từng phòng, điều hòa Inverter, đầy đủ nội thất gỗ cao cấp (giường nệm, tủ quần áo, bàn làm việc), bình nóng lạnh, tủ lạnh riêng, máy giặt dùng chung trên sân thượng. Giờ giấc tự do bằng khóa vân tay. Cần tìm 1 bạn nữ văn phòng hoặc sinh viên nếp sống ngăn nắp, giữ vệ sinh chung.'
    }),
    need('n3', 'mai', 'host', 'Phòng trọ sinh viên giá rẻ đường Hà Huy Tập, tìm 1 bạn nữ share phòng', ['Thanh Khê'], 1200000, {
      date: '2026-10-25',
      address: '15 Hà Huy Tập, Phường Xuân Hà, Thanh Khê, Đà Nẵng',
      gender: 'Nữ',
      slots: 1,
      images: [
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=900&q=80'
      ],
      description: 'Phòng trọ rộng 20m2 tầng 2 sạch sẽ, thoáng mát, vệ sinh khép kín. Phòng chưa có nội thất, bạn tự mang đồ dùng cá nhân vào ở. Có sẵn wifi internet, phòng quạt mát, có bình nóng lạnh và chỗ để xe máy an toàn tầng trệt. Giá rẻ phù hợp sinh viên tiết kiệm chi phí.'
    }),
    need('n4', 'an', 'host', 'Phòng khép kín có ban công 40 Ngô Quyền, gần biển Sơn Trà, tìm bạn nam', ['Sơn Trà'], 2400000, {
      address: '40 Ngô Quyền, Phường An Hải Bắc, Sơn Trà, Đà Nẵng',
      gender: 'Nam',
      slots: 1,
      images: [
        'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=900&q=80'
      ],
      description: 'Phòng riêng 25m2 trong nhà nguyên căn 3 tầng ngõ 40 Ngô Quyền, cách biển Sơn Trà 500m. Tình trạng: Nội thất cơ bản (đã có giường gỗ, tủ quần áo, bàn học), điều hòa mát, wifi 150Mbps, bình nóng lạnh. Tầng trệt có bếp chung và máy giặt. Khu dân trí cao, an ninh tốt, giờ giấc tự do.'
    }),
    need('n8', 'nam', 'host', 'Nhà nguyên căn 3 tầng ngõ ô tô, tìm 1 bạn nam share phòng tầng 2', ['Hải Châu'], 1900000, {
      slots: 2,
      gender: 'Nam',
      date: '2026-10-25',
      address: '85 Phan Châu Trinh, Phường Phước Ninh, Hải Châu, Đà Nẵng',
      images: [
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80'
      ],
      description: 'Nhà nguyên căn 3 tầng ngõ ô tô đường Phan Châu Trinh, Hải Châu. Phòng tầng 2 rộng 28m2 có ban công cây xanh thoáng mát. Tiện nghi: đã lắp điều hòa mới, bình nóng lạnh Ariston, wifi cáp quang tốc độ cao, đầy đủ nội thất (giường gỗ, tủ lớn, bàn học). Tầng 1 để xe rộng rãi và bếp nấu, có máy giặt.'
    }),
    need('n11', 'trang', 'seek', 'Tìm bạn thuê chung căn hộ 2PN khu vực Hải Châu / Sơn Trà', ['Hải Châu', 'Sơn Trà'], 2500000, {
      images: ['https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=900&q=80'],
      description: 'Làm việc thiết kế tự do (Freelance UI/UX) nên cần tìm bạn nữ thuê chung căn hộ 2PN khu vực Hải Châu / Sơn Trà. Yêu cầu bắt buộc: đường truyền wifi internet tốc độ cao, ổn định, phòng có điều hòa, ban công nhiều ánh sáng tự nhiên và đầy đủ nội thất tiện nghi.'
    }),
    need('n13', 'tien', 'host', 'Phòng studio ban công thoáng sáng gần Cầu Rồng, tìm 1 bạn nữ ở ghép', ['Hải Châu'], 1900000, {
      status: STATUS.closed,
      date: '2026-10-15',
      address: '12 Bạch Đằng, Phường Hải Châu 1, Hải Châu, Đà Nẵng',
      gender: 'Nữ',
      slots: 0,
      images: [
        'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80'
      ],
      description: 'Phòng studio ban công thoáng mát mặt tiền Bạch Đằng. Đầy đủ nội thất cao cấp, điều hòa, bình nóng lạnh, wifi cáp quang tốc độ cao, máy giặt và bếp nấu ăn riêng. Đã ghép đủ thành viên và chuyển sang nhóm sinh hoạt chung.'
    }),
    need('n14', 'huy', 'seek', 'Tìm bạn nam ở ghép gần ĐH Bách Khoa, khu vực Sơn Trà', ['Sơn Trà'], 2400000, {
      status: STATUS.closed,
      description: 'Đã tìm được phòng và vào ở cùng nhóm tại nhà nguyên căn 40 Ngô Quyền.'
    }),
    need('n15', 'thao', 'host', 'Phòng trọ thoáng mát gần ĐH Kinh Tế, tìm 1 bạn nữ ở ghép', ['Hải Châu'], 1800000, {
      slots: 2,
      gender: 'Nữ',
      date: '2026-10-22',
      address: '54 Ngũ Hành Sơn, Phường Mỹ An, Hải Châu, Đà Nẵng',
      images: [
        'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80'
      ],
      description: 'Phòng rộng 22m2 gần ĐH Kinh Tế, có sẵn điều hòa, wifi tốc độ cao, bình nóng lạnh và chỗ để xe an toàn. Tìm 1 bạn nữ sinh viên hoặc nhân viên văn phòng sống gọn gàng, yên tĩnh.'
    })
  ];

  const connections = [
    {
      id: 'c1',
      a: 'n2',
      b: 'n13',
      from: 'linh',
      to: 'tien',
      status: STATUS.done,
      group: 'g2',
      at: now - 86400000 * 14,
      expires: now + 16 * 86400000,
      confirmed: ['linh', 'tien'],
      messages: [
        { id: 'mc1_1', user: 'linh', text: 'Chào Tiến! Mình thấy hồ sơ của bạn rất hợp nếp sống, phòng studio 28 Nguyễn Văn Linh của mình đang cần 1 bạn nữ share phòng.', at: now - 86400000 * 14, read: true },
        { id: 'mc1_2', user: 'tien', text: 'Chào Linh nha! Mình xem ảnh phòng thích lắm, cuối tuần mình ghé xem phòng rồi hai đứa trao đổi thêm nhé.', at: now - 86400000 * 14 + 1800000, read: true },
        { id: 'mc1_3', user: 'linh', text: 'Oke Tiến, hai đứa thống nhất vào ở chung từ đầu tháng 11 nhé. Mình bấm xác nhận ở cùng luôn nha!', at: now - 86400000 * 12, read: true },
        { id: 'mc1_4', user: 'tien', text: 'Mình cũng xác nhận rồi đó Linh! Có gì vào mục Nhóm ở ghép để cập nhật nội quy với chi phí chung nha.', at: now - 86400000 * 12 + 900000, read: true }
      ]
    },
    {
      id: 'c2',
      a: 'n3',
      b: 'n1',
      from: 'tien',
      to: 'mai',
      status: STATUS.accepted,
      at: now - 86400000 * 2,
      expires: now + 5 * 86400000,
      confirmed: [],
      messages: [
        { id: 'm1', user: 'tien', text: 'Chào Mai! Mình đọc tin thấy căn hộ của bạn ở Hà Huy Tập rất tiện nghi và hợp với tiêu chí sinh hoạt của mình.', at: now - 86400000 * 2, read: true },
        { id: 'm2', user: 'mai', text: 'Chào Tiến nhé! Căn hộ này mình đang ở 1 mình phòng lớn, còn 1 phòng riêng có cửa sổ thoáng mát lắm.', at: now - 86400000 * 2 + 1800000, read: true },
        { id: 'm3', user: 'tien', text: 'Tuyệt quá, phòng đó có điều hòa và bàn học sẵn chưa bạn nhỉ?', at: now - 86400000 + 3600000, read: true },
        { id: 'm4', user: 'mai', text: 'Có sẵn điều hòa mới lắp với bàn làm việc gỗ sồi luôn nha. Cuối tuần này Tiến ghé xem phòng thực tế nhé!', at: now - 86400000 + 7200000, read: true },
        { id: 'm5', user: 'tien', text: 'Oke Mai, sáng thứ 7 tầm 9h mình qua alo bạn nha!', at: now - 3600000 * 4, read: true }
      ]
    },
    {
      id: 'c3',
      a: 'n2',
      b: 'n11',
      from: 'trang',
      to: 'linh',
      status: STATUS.accepted,
      at: now - 3600000 * 12,
      expires: now + 6 * 86400000,
      confirmed: [],
      messages: [
        { id: 'm20', user: 'trang', text: 'Chào Linh! Mình đọc bài đăng phòng studio ở 28 Nguyễn Văn Linh thấy rất thoáng và hợp tiêu chí sinh hoạt của mình.', at: now - 3600000 * 12, read: true },
        { id: 'm21', user: 'linh', text: 'Chào Trang! Phòng vẫn còn 1 chỗ ở ghép nhé, có điều hòa, wifi riêng và giờ giấc tự do bằng khóa vân tay.', at: now - 3600000 * 10, read: true },
        { id: 'm22', user: 'trang', text: 'Tuyệt quá, cuối tuần này mình sắp xếp qua xem phòng trực tiếp nha Linh!', at: now - 3600000 * 1, read: true }
      ]
    },
    {
      id: 'c4',
      a: 'n4',
      b: 'n14',
      from: 'huy',
      to: 'an',
      status: STATUS.done,
      at: now - 86400000 * 30,
      expires: now + 30 * 86400000,
      confirmed: ['huy', 'an'],
      messages: [
        { id: 'm10', user: 'huy', text: 'Chào anh An! Em là sinh viên Bách Khoa, em thấy bài đăng phòng 40 Ngô Quyền gần trường rất hợp tiêu chí sinh hoạt của em.', at: now - 86400000 * 30, read: true },
        { id: 'm11', user: 'an', text: 'Chào Huy! Phòng tầng 2 thoáng mát lắm em, có ban công riêng và máy giặt chung. Em qua xem phòng được khi nào?', at: now - 86400000 * 30 + 3600000, read: true },
        { id: 'm12', user: 'huy', text: 'Dạ chiều nay tầm 17h em ghé qua xem phòng luôn nhé anh.', at: now - 86400000 * 30 + 7200000, read: true },
        { id: 'm13', user: 'an', text: 'Oke em, ngõ 40 Ngô Quyền dễ tìm lắm, tới nơi alo anh ra đón.', at: now - 86400000 * 30 + 10800000, read: true },
        { id: 'm14', user: 'huy', text: 'Anh An ơi, tiền điện nước tháng 10 em vừa báo thanh toán trong mục Chi phí chung rồi nha anh!', at: now - 3600000 * 8, read: true },
        { id: 'm15', user: 'an', text: 'Oke Huy, anh nhận đủ 210k rồi nhé. Cuối tuần này anh em cùng dọn dẹp ban công một chút nha.', at: now - 3600000 * 6, read: true },
        { id: 'm16', user: 'huy', text: 'Dạ vâng anh, sáng Chủ Nhật em thi xong về phụ anh liền ạ.', at: now - 3600000 * 2, read: true }
      ]
    },
    {
      id: 'c5',
      a: 'n15',
      b: 'n11',
      from: 'trang',
      to: 'thao',
      status: STATUS.pending,
      at: now - 3600000 * 2,
      expires: now + 7 * 86400000,
      confirmed: [],
      messages: []
    }
  ];

  const groups = [
    {
      id: 'g1',
      name: 'Nhà nguyên căn 40 Ngô Quyền - Sơn Trà',
      address: '40 Ngô Quyền, Phường An Hải Bắc, Sơn Trà, Đà Nẵng',
      status: 'Đang hoạt động',
      created: now - 86400000 * 30,
      need: 'n4',
      members: [
        { user: 'an', role: 'Thành viên nhóm', status: 'Đang tham gia', joined: now - 86400000 * 30 },
        { user: 'huy', role: 'Thành viên', status: 'Đang tham gia', joined: now - 86400000 * 30 }
      ],
      rules: [
        { id: 'r1', creator: 'an', title: 'Giờ giấc sinh hoạt', content: 'Giữ yên tĩnh chung sau 23h đêm các ngày trong tuần để đảm bảo giấc ngủ và việc học tập/làm việc.', at: now - 86400000 * 29 },
        { id: 'r2', creator: 'huy', title: 'Vệ sinh bếp & phòng khách', content: 'Dọn dẹp khu vực bếp ngay sau khi nấu nướng; rác sinh hoạt gom và đổ trước 21h hàng ngày.', at: now - 86400000 * 28 },
        { id: 'r3', creator: 'an', title: 'Khách đến chơi', content: 'Bạn bè hoặc người thân ghé chơi qua đêm cần báo trước cho nhau ít nhất 1 ngày để tiện sắp xếp.', at: now - 86400000 * 25 },
        { id: 'r4', creator: 'huy', title: 'Tiết kiệm điện', content: 'Tắt điều hòa và các thiết bị điện không cần thiết khi ra khỏi phòng hoặc khi không sử dụng.', at: now - 86400000 * 20 }
      ],
      announcements: [
        { id: 'a1', creator: 'an', title: 'Thông báo đóng tiền nhà & tiền điện nước tháng 10', content: 'Mọi người nhớ kiểm tra mục Chi phí chung và hoàn tất trước ngày 20/10 giúp anh nhé.', at: now - 86400000 * 3 },
        { id: 'a2', creator: 'huy', title: 'Đăng ký đổi ca dọn dẹp cuối tuần', content: 'Thứ 7 tuần này em có lịch thi ở trường Bách Khoa nên xin đổi ca lau nhà sang sáng Chủ Nhật nha mọi người.', at: now - 86400000 }
      ],
      tasks: [
        { id: 't1', creator: 'an', title: 'Tổng vệ sinh phòng tắm & ban công', assignee: 'huy', date: '2026-10-18', status: 'Chưa thực hiện', note: 'Lau sàn sổ và chà phòng tắm', at: now - 86400000 * 2 },
        { id: 't2', creator: 'huy', title: 'Đổ rác và lau bàn ăn phòng bếp', assignee: 'an', date: '2026-10-15', status: 'Hoàn thành', note: 'Đã hoàn thành buổi tối', at: now - 86400000 * 4 },
        { id: 't3', creator: 'an', title: 'Mua sắm đồ tiêu hao chung (nước lau sàn, túi rác)', assignee: 'huy', date: '2026-10-20', status: 'Chưa thực hiện', note: 'Mua ở siêu thị WinMart', at: now - 86400000 }
      ],
      expenses: [
        {
          id: 'e1',
          creator: 'an',
          title: 'Tiền điện nước tháng 10/2026',
          total: 680000,
          date: '2026-10-10',
          receiver: 'an',
          parts: [
            {
              user: 'huy',
              amount: 340000,
              status: 'Đã thanh toán',
              history: [
                { at: now - 86400000 * 2, what: 'report', note: 'Huy đã chuyển khoản Vietcombank' },
                { at: now - 86400000, what: 'receive', note: 'An đã nhận đủ tiền' }
              ]
            },
            { user: 'an', amount: 340000, status: 'Đã thanh toán' }
          ]
        },
        {
          id: 'e2',
          creator: 'huy',
          title: 'Cước Internet cáp quang Viettel (Gói 150Mbps)',
          total: 220000,
          date: '2026-10-12',
          receiver: 'huy',
          parts: [
            {
              user: 'an',
              amount: 110000,
              status: 'Đã báo thanh toán',
              history: [
                { at: now - 3600000 * 6, what: 'report', note: 'An đã chuyển qua MoMo' }
              ]
            },
            { user: 'huy', amount: 110000, status: 'Đã thanh toán' }
          ]
        },
        {
          id: 'e3',
          creator: 'an',
          title: 'Nước giặt OMO & Nước lau sàn Sunlight',
          total: 160000,
          date: '2026-10-14',
          receiver: 'an',
          parts: [
            { user: 'huy', amount: 80000, status: 'Chưa thanh toán' },
            { user: 'an', amount: 80000, status: 'Đã thanh toán' }
          ]
        }
      ]
    },
    {
      id: 'g2',
      name: 'Căn hộ Studio 28 Nguyễn Văn Linh - Hải Châu',
      address: '28 Nguyễn Văn Linh, Phường Nam Dương, Hải Châu, Đà Nẵng',
      status: 'Đang hoạt động',
      created: now - 86400000 * 20,
      need: 'n2',
      members: [
        { user: 'tien', role: 'Thành viên nhóm', status: 'Đang tham gia', joined: now - 86400000 * 20 },
        { user: 'linh', role: 'Thành viên', status: 'Đang tham gia', joined: now - 86400000 * 20 }
      ],
      rules: [
        { id: 'gr1', creator: 'tien', title: 'Giờ giấc sinh hoạt & Khóa cổng', content: 'Khóa cổng vân tay tòa nhà tự do nhưng sau 23h đêm cần đi lại nhẹ nhàng, đóng then cài cửa phòng cẩn thận.', at: now - 86400000 * 18 },
        { id: 'gr2', creator: 'linh', title: 'Vệ sinh bếp & Rác sinh hoạt', content: 'Khu vực bếp nấu xong lau dọn ngay; rác sinh hoạt phân loại và gom đổ trước 20h hàng ngày.', at: now - 86400000 * 17 },
        { id: 'gr3', creator: 'tien', title: 'Tiết kiệm điện nước', content: 'Tắt điều hòa và quạt khi ra khỏi phòng trên 30 phút. Máy giặt gom giặt chung 2 ngày/lần để tiết kiệm điện nước.', at: now - 86400000 * 15 },
        { id: 'gr4', creator: 'linh', title: 'Khách đến chơi phòng', content: 'Bạn bè đến học nhóm hoặc người nhà ghé chơi vui lòng báo trước trên nhóm ít nhất 1 buổi để cùng thoải mái.', at: now - 86400000 * 12 }
      ],
      announcements: [
        { id: 'ga1', creator: 'tien', title: 'Thông báo đóng tiền phòng & điện nước tháng 11', content: 'Linh ơi, hóa đơn điện nước tháng này đã có, mình đã tạo khoản chi trong mục Chi phí chung rồi nhé!', at: now - 3600000 * 10 },
        { id: 'ga2', creator: 'linh', title: 'Lịch bảo dưỡng điều hòa sáng thứ 7', content: 'Sáng thứ 7 tuần này thợ bên tòa nhà qua vệ sinh lưới lọc điều hòa, mọi người chú ý phòng nhé.', at: now - 86400000 * 2 }
      ],
      tasks: [
        { id: 'gt1', creator: 'tien', title: 'Vệ sinh bếp và ban công phơi đồ', assignee: 'tien', date: '2026-11-08', status: 'Đang thực hiện', note: 'Lau kệ bếp, quét lá cây ban công', at: now - 86400000 },
        { id: 'gt2', creator: 'tien', title: 'Mua nước rửa chén & túi rác sinh hoạt', assignee: 'linh', date: '2026-11-04', status: 'Hoàn thành', note: 'Đã mua ở Bách Hóa Xanh', at: now - 86400000 * 3 },
        { id: 'gt3', creator: 'linh', title: 'Giặt rèm cửa sổ phòng ngủ', assignee: 'tien', date: '2026-11-10', status: 'Chưa thực hiện', note: 'Tháo giặt phơi nắng cuối tuần', at: now - 3600000 * 5 }
      ],
      expenses: [
        {
          id: 'ge1',
          creator: 'tien',
          title: 'Tiền thuê phòng tháng 11/2026',
          total: 3800000,
          date: '2026-11-01',
          receiver: 'tien',
          parts: [
            {
              user: 'linh',
              amount: 1900000,
              status: 'Đã thanh toán',
              history: [
                { at: now - 86400000 * 4, what: 'report', note: 'Linh đã chuyển khoản Vietcombank' },
                { at: now - 86400000 * 3, what: 'receive', note: 'Tiến đã nhận đủ tiền' }
              ]
            },
            { user: 'tien', amount: 1900000, status: 'Đã thanh toán' }
          ]
        },
        {
          id: 'ge2',
          creator: 'linh',
          title: 'Tiền điện nước tháng 10/2026',
          total: 420000,
          date: '2026-11-03',
          receiver: 'linh',
          parts: [
            {
              user: 'tien',
              amount: 210000,
              status: 'Đã báo thanh toán',
              history: [
                { at: now - 3600000 * 6, what: 'report', note: 'Chuyển khoản ngân hàng: Đã chuyển qua MoMo' }
              ]
            },
            { user: 'linh', amount: 210000, status: 'Đã thanh toán' }
          ]
        },
        {
          id: 'ge3',
          creator: 'tien',
          title: 'Cước Internet cáp quang FPT tháng 11',
          total: 220000,
          date: '2026-11-05',
          receiver: 'tien',
          parts: [
            {
              user: 'linh',
              amount: 110000,
              status: 'Đã báo thanh toán',
              history: [
                { at: now - 3600000 * 2, what: 'report', note: 'Chuyển khoản ngân hàng: Linh đã chuyển cước Internet qua Vietcombank' }
              ]
            },
            { user: 'tien', amount: 110000, status: 'Đã thanh toán' }
          ]
        }
      ]
    }
  ];

  const notifications = [
    { id: 'notice1', user: 'tien', text: 'Bạn và Trần Khánh Linh đã xác nhận ở cùng và tạo nhóm "Căn hộ Studio 28 Nguyễn Văn Linh - Hải Châu".', at: now - 86400000 * 12, read: true },
    { id: 'notice2', user: 'tien', text: 'Lê Ngọc Mai đã chấp nhận yêu cầu kết nối. Hãy mở tin nhắn để trao đổi chi tiết!', at: now - 86400000 * 2, read: true },
    { id: 'notice3', user: 'tien', text: 'Khoản chi "Tiền điện nước tháng 10": Bạn đã báo chuyển khoản 210.000đ, đang chờ Linh xác nhận.', at: now - 3600000 * 6, read: false },
    { id: 'notice4', user: 'tien', text: 'Công việc mới được phân công: "Vệ sinh bếp và ban công phơi đồ", hạn ngày 08/11.', at: now - 86400000, read: true },
    { id: 'notice7', user: 'tien', text: 'Khoản chi "Cước Internet cáp quang FPT tháng 11": Trần Khánh Linh đã báo chuyển khoản 110.000đ, đang chờ bạn xác nhận.', at: now - 3600000 * 2, read: false },
    { id: 'notice5', user: 'linh', text: 'Vũ Thu Trang đã gửi tin nhắn trao đổi về phòng 28 Nguyễn Văn Linh.', at: now - 3600000 * 1, read: false },
    { id: 'notice6', user: 'an', text: 'Đặng Quốc Huy đã chuyển tiền điện nước tháng 10.', at: now - 3600000 * 8, read: true },
    { id: 'notice8', user: 'admin', text: 'Có báo cáo vi phạm mới từ Đỗ Minh Phương về bài đăng tại Phan Châu Trinh đang chờ xử lý.', at: now - 3600000 * 4, read: false }
  ];

  const reports = [
    {
      id: 'rep1',
      creator: 'phuong',
      type: 'need',
      target: 'n8',
      reason: 'Thông tin sai lệch',
      description: 'Bài đăng cho thuê phòng tại Phan Châu Trinh cần xác thực lại giấy tờ chính chủ.',
      status: 'Chờ xử lý',
      at: now - 86400000
    },
    {
      id: 'rep2',
      creator: 'linh',
      type: 'user',
      target: 'nam',
      reason: 'Dấu hiệu lừa đảo',
      description: 'Nghi vấn tài khoản đăng tin ảo yêu cầu chuyển cọc giữ chỗ trước.',
      conclusion: 'Đã liên hệ xác minh trực tiếp với chủ cơ sở, thông tin phòng trọ hợp lệ và không có hành vi lừa đảo.',
      violation: false,
      actionTaken: 'Không xử lý',
      status: 'Đã xử lý',
      at: now - 86400000 * 3
    }
  ];

  return {
    schema: 19,
    users,
    needs,
    connections,
    groups,
    notifications,
    reports,
    mailbox: []
  };
}

export function seed(full = false) {
  if (full) return productSeed();
  const h = { smoke: 'Không', pet: 'Không', sleep: 'Trước 23h', clean: 'Gọn gàng', quiet: 'Yên tĩnh' };
  const users = [{ id: 'tien', name: 'Nguyễn Thị Tiến', email: 'tien.nguyen@gmail.com', gender: 'Nữ', phone: '0905123456', job: 'Sinh viên ĐH Đà Nẵng', status: 'Đang hoạt động', role: 'user', habits: h }, { id: 'linh', name: 'Trần Khánh Linh', email: 'khanhlinh.tran@gmail.com', gender: 'Nữ', phone: '0914888999', job: 'Nhân viên Marketing', status: 'Đang hoạt động', role: 'user', habits: h }, { id: 'mai', name: 'Lê Ngọc Mai', email: 'ngocmai.le@gmail.com', gender: 'Nữ', phone: '0935111222', job: 'Sinh viên Y Dược', status: 'Đang hoạt động', role: 'user', habits: { ...h, sleep: 'Sau 23h' } }, { id: 'an', name: 'Nguyễn Hoài An', email: 'hoaian.dev@gmail.com', gender: 'Nam', phone: '0987654321', job: 'Kỹ sư phần mềm', status: 'Đang hoạt động', role: 'user', habits: { ...h, pet: 'Có' } }, { id: 'admin', name: 'Quản trị viên', email: 'admin@ocung.vn', gender: '', phone: '0905000999', status: 'Đang hoạt động', role: 'admin', habits: {} }];
  const need = (id, owner, type, title, areas, money, extra = {}) => ({ id, owner, type, title, areas, money, date: '2026-11-01', status: STATUS.open, updated: Date.now(), description: 'Mong tìm được người ở cùng tôn trọng không gian riêng, cùng chia sẻ việc nhà và chi phí sinh hoạt lành mạnh.', habits: { ...users.find(u => u.id === owner).habits }, images: [], ...extra });
  return { schema: 1, users, needs: [need('n1', 'tien', 'seek', 'Tìm bạn ở ghép gần trường ĐH Sư Phạm/Bách Khoa, khu vực Hải Châu', ['Hải Châu', 'Thanh Khê'], 2200000, { images: ['https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=900&q=80'], description: 'Mình là sinh viên năm cuối, tính tình gọn gàng, sạch sẽ, không hút thuốc. Cần tìm phòng hoặc bạn ở ghép khu vực Hải Châu - Thanh Khê, đi lại thuận tiện, có chỗ để xe an toàn.' }), need('n2', 'linh', 'host', 'Phòng studio sáng thoáng, tìm 1 bạn nữ ở ghép share tiền', ['Hải Châu'], 1800000, { date: '2026-10-20', address: '28 Nguyễn Văn Linh, Phường Nam Dương, Hải Châu, Đà Nẵng', gender: 'Nữ', slots: 2, images: ['https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=900&q=80'], description: 'Phòng full nội thất: điều hòa, tủ lạnh, máy giặt, bếp riêng. Tòa nhà an ninh có bảo vệ 24/7. Tìm 1 bạn nữ văn phòng hoặc sinh viên nếp sống lành mạnh, tôn trọng không gian chung.' }), need('n3', 'mai', 'host', 'Căn hộ mini 2 phòng ngủ gần cầu Rồng, tìm 1 bạn nữ share phòng', ['Thanh Khê'], 2000000, { date: '2026-10-25', address: '15 Hà Huy Tập, Phường Xuân Hà, Thanh Khê, Đà Nẵng', gender: 'Nữ', slots: 1, images: ['https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=900&q=80'], description: 'Căn hộ tầng 4 thoáng mát, có ban công phơi đồ. Đã có đủ đồ dùng gia đình, chỉ cần dọn vali vào ở. Mong muốn tìm bạn cùng phòng biết giữ gìn vệ sinh chung, giờ giấc tự do.' }), need('n4', 'an', 'host', 'Phòng khép kín có ban công, gần biển Sơn Trà, tìm bạn nam/nữ', ['Sơn Trà'], 2400000, { address: '40 Ngô Quyền, Phường An Hải Bắc, Sơn Trà, Đà Nẵng', gender: 'Không yêu cầu', slots: 1, images: ['https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=900&q=80', 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=900&q=80'], description: 'Phòng riêng trong nhà nguyên căn 3 tầng, khu dân trí cao yên tĩnh gần biển. Có sân thượng ngắm cảnh, bếp nấu ăn tầng trệt rộng rãi. Ưu tiên người đi làm đàng hoàng.' }), need('n5', 'mai', 'seek', 'Tìm chỗ ở gần trung tâm Hải Châu, ưu tiên yên tĩnh', ['Hải Châu'], 2300000, { images: ['https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=900&q=80'], description: 'Cần tìm 1 phòng hoặc bạn nữ có phòng sẵn quanh khu vực trung tâm Hải Châu. Yêu cầu phòng sạch sẽ, an ninh tốt, không gian yên tĩnh để học tập và làm việc.' })], connections: [{ id: 'c1', a: 'n2', b: 'n1', from: 'linh', to: 'tien', status: STATUS.pending, at: Date.now(), expires: Date.now() + 7 * 86400000, confirmed: [], messages: [] }], groups: [], notifications: [{ id: 'notice1', user: 'tien', text: 'Khánh Linh đã gửi yêu cầu kết nối với nhu cầu của bạn.', at: Date.now(), read: false }], reports: [], mailbox: [] };
}


