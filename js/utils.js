const API = () => (window.APP_CONFIG?.apiUrl ?? 'http://localhost:3000') + '/api/public';

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function fmtDateTime(dt) {
  if (!dt) return 'Chưa xác định';
  return new Date(dt).toLocaleString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function fmtDate(dt) {
  if (!dt) return '';
  return new Date(dt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

const pad = n => String(n).padStart(2, '0');
const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const hm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const dm = d => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;

// "07:30–17:00 · T5, 03/12"  hoặc  "07:30 03/12 → 14:00 04/12"
function fmtRange(start, end) {
  if (!start) return 'Chưa xác định';
  const a = new Date(start);
  const b = end ? new Date(end) : null;
  if (!b) return `${hm(a)} · ${WEEKDAY[a.getDay()]}, ${dm(a)}/${a.getFullYear()}`;
  if (a.toDateString() === b.toDateString()) return `${hm(a)}–${hm(b)} · ${WEEKDAY[a.getDay()]}, ${dm(a)}/${a.getFullYear()}`;
  return `${hm(a)} ${dm(a)} → ${hm(b)} ${dm(b)}/${b.getFullYear()}`;
}

function daysLeft(dt) {
  const ms = new Date(dt) - Date.now();
  return Math.ceil(ms / 864e5);
}

function initials(name) {
  return String(name || '').trim().split(/\s+/).filter(Boolean)
    .filter(w => !w.endsWith('.')).map(w => w[0]).slice(-2).join('').toUpperCase() || '?';
}

const TYPE_LABEL = {
  tinh_nguyen: 'Tình nguyện',
  hoc_thuat:   'Học thuật',
  van_hoa:     'Văn hóa',
  the_thao:    'Thể thao',
  khac:        'Khác',
};
// Loại cũ (schema ban đầu) vẫn còn trong dữ liệu — chỉ dùng để hiển thị, không đưa vào menu
const LEGACY_TYPE_LABEL = {
  van_nghe_the_thao:  'Văn nghệ – Thể thao',
  chinh_tri_tu_tuong: 'Chính trị – Tư tưởng',
  doan_co_so:         'Đoàn cơ sở',
};

const TYPE_ICON = {
  tinh_nguyen: '🤝',
  hoc_thuat:   '📚',
  van_hoa:     '🎭',
  the_thao:    '⚽',
  khac:        '🌟',
  van_nghe_the_thao:  '🎤',
  chinh_tri_tu_tuong: '🚩',
  doan_co_so:         '🏛️',
};

const TYPE_COLOR = {
  tinh_nguyen: '#0EA875',
  hoc_thuat:   '#1F7BFF',
  van_hoa:     '#765BFF',
  the_thao:    '#E8780C',
  khac:        '#475A80',
  van_nghe_the_thao:  '#D9468F',
  chinh_tri_tu_tuong: '#D93636',
  doan_co_so:         '#005BBB',
};

const typeLabel = loai => TYPE_LABEL[loai] || LEGACY_TYPE_LABEL[loai] || loai || 'Khác';

const STATUS_LABEL = {
  sap_dien_ra:  'Sắp diễn ra',
  dang_dien_ra: 'Đang diễn ra',
  da_ket_thuc:  'Đã kết thúc',
  da_huy:       'Đã hủy',
};

const GRADS = [
  'linear-gradient(135deg,#19D3FF,#1F7BFF 50%,#005BBB)',
  'linear-gradient(135deg,#765BFF,#1F7BFF)',
  'linear-gradient(135deg,#71FFE5,#19D3FF 50%,#0A47A9)',
  'linear-gradient(135deg,#0A47A9,#061A4D)',
  'linear-gradient(135deg,#B8FF2C,#19D3FF 60%,#1F7BFF)',
  'linear-gradient(135deg,#FF7A8A,#765BFF)',
];
function gradFor(key) {
  let h = 0;
  for (const c of String(key)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return GRADS[h % GRADS.length];
}

const ICO = {
  clock: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  pin:   '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
  org:   '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/></svg>',
  users: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/></svg>',
  check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>',
  star:  '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2 3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z"/></svg>',
  alarm: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M5 3 2 6M19 3l3 3"/></svg>',
  back:  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  arrow: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};

function statusBadge(tt) {
  return `<span class="badge badge-${esc(tt)}">${esc(STATUS_LABEL[tt] || tt)}</span>`;
}

function typeChip(loai) {
  const c = TYPE_COLOR[loai] || '#475A80';
  return `<span class="type" style="background:${c}1A;color:${c}">${TYPE_ICON[loai] || '📅'} ${esc(typeLabel(loai))}</span>`;
}

// Thanh tiến độ chỗ ngồi (hoặc chỉ số lượng nếu không giới hạn)
function progressHtml(ev) {
  const n = parseInt(ev.so_dang_ky) || 0;
  const max = parseInt(ev.so_luong_toi_da) || 0;
  if (!max) return `<div class="count-only">${ICO.users}<span><b>${n}</b> người đã đăng ký</span></div>`;
  const p = Math.min(100, Math.round(n / max * 100));
  return `
    <div class="progress">
      <div class="progress-label"><span>Đã đăng ký</span><span><b>${n}</b>/${max}</span></div>
      <div class="bar ${p >= 90 ? 'hot' : ''}"><i style="width:${p}%"></i></div>
    </div>`;
}

function fillRatio(ev) {
  const max = parseInt(ev.so_luong_toi_da) || 0;
  return max ? (parseInt(ev.so_dang_ky) || 0) / max : 0;
}

// Ảnh bìa ngang: ưu tiên banner website (12:5), fallback poster, cuối cùng là placeholder gradient
function coverHtml(ev, { preferWeb = true } = {}) {
  const icon = TYPE_ICON[ev.loai_su_kien] || '📅';
  const ph = `<div class="ph" style="background:${gradFor(ev.id)}"><span class="ph-icon">${icon}</span></div>`;
  const src = preferWeb ? (ev.banner_web_url || ev.banner_url) : (ev.banner_url || ev.banner_web_url);
  if (!src) return ph;
  return `<img class="cover-img" src="${esc(src)}" alt="" loading="lazy"
            onerror="this.outerHTML=this.dataset.ph" data-ph="${esc(ph)}">`;
}

// Đếm ngược tới lúc bắt đầu; đang diễn ra → nhãn live; đã kết thúc → rỗng
function countdownHtml(start, end) {
  const now = Date.now();
  const s = new Date(start).getTime();
  const e = end ? new Date(end).getTime() : s;
  if (now >= e) return '';
  if (now >= s) return `<div class="countdown-live">Sự kiện đang diễn ra</div>`;
  return `<div class="countdown" data-cd="${s}" data-end="${e}">
    ${['Ngày', 'Giờ', 'Phút', 'Giây'].map(l => `<div><b>00</b><span>${l}</span></div>`).join('')}
  </div>`;
}

function tickCountdowns() {
  document.querySelectorAll('.countdown[data-cd]').forEach(cd => {
    let s = Math.floor((+cd.dataset.cd - Date.now()) / 1000);
    if (s <= 0) {
      cd.outerHTML = Date.now() < +cd.dataset.end ? `<div class="countdown-live">Sự kiện đang diễn ra</div>` : '';
      return;
    }
    const v = [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60];
    cd.querySelectorAll('b').forEach((b, i) => { b.textContent = pad(v[i]); });
  });
}
setInterval(tickCountdowns, 1000);

function canRegister(ev) {
  if (!ev.cho_phep_dk_truoc) return false;
  if (!['sap_dien_ra', 'dang_dien_ra'].includes(ev.trang_thai)) return false;
  if (ev.so_luong_toi_da && parseInt(ev.so_dang_ky) >= ev.so_luong_toi_da) return false;
  if (ev.han_dang_ky && new Date(ev.han_dang_ky) <= new Date()) return false;
  return true;
}

// Sự kiện nội bộ: chỉ đoàn viên có tài khoản đăng ký được → phải đăng nhập hệ thống quản lý.
// Sự kiện công khai: đăng ký nhanh qua popup (không cần tài khoản).
function isInternal(ev) {
  return ev?.pham_vi === 'noi_bo';
}

// Trang chi tiết sự kiện trong hệ thống quản lý; chưa đăng nhập sẽ được đưa qua
// /login rồi tự quay lại đúng sự kiện này.
function loginRegisterUrl(ev) {
  const base = (window.APP_CONFIG?.doanUiUrl || 'http://localhost:5173').replace(/\/+$/, '');
  return `${base}/su-kien/${encodeURIComponent(ev.id)}`;
}

// Sự kiện đã đăng ký thành công trong phiên xem hiện tại — chỉ giữ trong bộ nhớ,
// F5/reload là mất (cố ý: không lưu localStorage).
const registeredIds = new Set();
function isRegistered(ev) { return !!ev && registeredIds.has(String(ev.id)); }
function markRegistered(id) {
  registeredIds.add(String(id));
  window.dispatchEvent(new CustomEvent('ev-registered', { detail: { id: String(id) } }));
}
const REGISTERED_LABEL = 'Đã đăng ký thành công';

// Lý do không thể đăng ký (null nếu đăng ký được) — cùng quy tắc với canRegister
function registerBlocker(ev) {
  if (canRegister(ev)) return null;
  if (!ev.cho_phep_dk_truoc) return { icon: '🚪', msg: 'Không nhận đăng ký trước', sub: 'Bạn có thể check-in trực tiếp tại địa điểm tổ chức.' };
  if (ev.trang_thai === 'da_ket_thuc') return { icon: '🏁', msg: 'Sự kiện đã kết thúc' };
  if (ev.trang_thai === 'da_huy') return { icon: '🚫', msg: 'Sự kiện đã bị hủy' };
  if (ev.so_luong_toi_da && parseInt(ev.so_dang_ky) >= ev.so_luong_toi_da) return { icon: '👥', msg: 'Đã đủ số lượng đăng ký' };
  if (ev.han_dang_ky && new Date(ev.han_dang_ky) <= new Date()) return { icon: '⏰', msg: 'Đã hết hạn đăng ký' };
  return { icon: '🔒', msg: 'Hiện không thể đăng ký' };
}

function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.className = `toast show ${type}`;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { t.className = 'toast'; }, 3500);
}

async function getJSON(path) {
  const res = await fetch(`${API()}${path}`);
  const data = await res.json();
  if (!data.success) throw new Error(data.error || 'Lỗi tải dữ liệu');
  return data;
}

window.Utils = {
  API, esc, fmtDateTime, fmtDate, fmtRange, daysLeft, initials, pad, dm, hm, WEEKDAY,
  TYPE_LABEL, TYPE_ICON, TYPE_COLOR, STATUS_LABEL, GRADS, typeLabel, gradFor, ICO,
  statusBadge, typeChip, progressHtml, fillRatio, coverHtml, countdownHtml, tickCountdowns,
  canRegister, registerBlocker, showToast, getJSON, isInternal, loginRegisterUrl,
  isRegistered, markRegistered, REGISTERED_LABEL,
};
