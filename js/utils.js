const API = () => (window.APP_CONFIG?.apiUrl || 'http://localhost:3000') + '/api/public';

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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

const TYPE_LABEL = {
  tinh_nguyen: 'Tình nguyện',
  hoc_thuat:   'Học thuật',
  van_hoa:     'Văn hóa',
  the_thao:    'Thể thao',
  khac:        'Khác',
};

const TYPE_ICON = {
  tinh_nguyen: '🤝',
  hoc_thuat:   '📚',
  van_hoa:     '🎭',
  the_thao:    '⚽',
  khac:        '🌟',
};

const TYPE_COLOR = {
  tinh_nguyen: '#16A34A',
  hoc_thuat:   '#2563EB',
  van_hoa:     '#7C3AED',
  the_thao:    '#DC2626',
  khac:        '#D97706',
};

const STATUS_LABEL = {
  sap_dien_ra: 'Sắp diễn ra',
  dang_dien_ra: 'Đang diễn ra',
  da_ket_thuc:  'Đã kết thúc',
  da_huy:       'Đã hủy',
};

function canRegister(ev) {
  if (!ev.cho_phep_dk_truoc) return false;
  if (!['sap_dien_ra', 'dang_dien_ra'].includes(ev.trang_thai)) return false;
  if (ev.so_luong_toi_da && parseInt(ev.so_dang_ky) >= ev.so_luong_toi_da) return false;
  if (ev.han_dang_ky && new Date(ev.han_dang_ky) <= new Date()) return false;
  return true;
}

function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.className = `toast show ${type}`;
  setTimeout(() => { t.className = 'toast'; }, 3500);
}

window.Utils = { API, esc, fmtDateTime, fmtDate, TYPE_LABEL, TYPE_ICON, TYPE_COLOR, STATUS_LABEL, canRegister, showToast };
