/* Register modal (popup) — used by both list cards and detail page */
(function () {
  const { API, esc, fmtDateTime, TYPE_LABEL, TYPE_COLOR, canRegister, showToast } = Utils;

  const overlay = () => document.getElementById('register-modal');
  const body    = () => document.getElementById('modal-body');

  // ── Open ──────────────────────────────────────────
  // eventOrId: either an event id (string) or an already-loaded event object
  async function open(eventOrId, onSuccess) {
    overlay().removeAttribute('hidden');
    document.body.style.overflow = 'hidden';
    body().innerHTML = `
      <div class="state-box" style="padding:40px">
        <div class="spinner"></div>
        <p>Đang tải...</p>
      </div>`;

    let ev = eventOrId;
    if (typeof eventOrId === 'string') {
      try {
        const res  = await fetch(`${API()}/su-kien/${encodeURIComponent(eventOrId)}`);
        const data = await res.json();
        if (!data.success) throw new Error(data.error || 'Không tìm thấy sự kiện');
        ev = data.data;
      } catch (err) {
        body().innerHTML = `
          <div class="state-box">
            <div class="state-icon">⚠️</div>
            <p>${esc(err.message)}</p>
          </div>`;
        return;
      }
    }
    render(ev, onSuccess);
  }

  function close() {
    overlay().setAttribute('hidden', '');
    document.body.style.overflow = '';
  }

  // ── Render ────────────────────────────────────────
  function render(ev, onSuccess) {
    const color = TYPE_COLOR[ev.loai_su_kien] || '#6B7280';

    const headHtml = `
      <div class="modal-event-head">
        <span class="badge" style="background:${color}22;color:${color}">${esc(TYPE_LABEL[ev.loai_su_kien] || ev.loai_su_kien)}</span>
        <h3 id="modal-title">${esc(ev.ten)}</h3>
        <div class="meta-row"><span class="meta-icon">📅</span><span class="meta-text">${fmtDateTime(ev.bat_dau)}</span></div>
        ${ev.dia_diem ? `<div class="meta-row"><span class="meta-icon">📍</span><span class="meta-text">${esc(ev.dia_diem)}</span></div>` : ''}
      </div>`;

    if (!ev.cho_phep_dk_truoc || !canRegister(ev)) {
      const full    = ev.so_luong_toi_da && parseInt(ev.so_dang_ky) >= ev.so_luong_toi_da;
      const expired = ev.han_dang_ky && new Date(ev.han_dang_ky) <= new Date();
      const reasons = {
        da_ket_thuc: { icon: '🏁', msg: 'Sự kiện đã kết thúc' },
        da_huy:      { icon: '🚫', msg: 'Sự kiện đã bị hủy' },
      };
      const r = !ev.cho_phep_dk_truoc
        ? { icon: '🚪', msg: 'Sự kiện này không nhận đăng ký trước. Bạn có thể check-in trực tiếp tại địa điểm.' }
        : (reasons[ev.trang_thai]
          || (full    ? { icon: '👥', msg: 'Đã đủ số lượng đăng ký' } : null)
          || (expired ? { icon: '⏰', msg: 'Đã hết hạn đăng ký' }     : null)
          || { icon: '🔒', msg: 'Hiện không thể đăng ký' });

      body().innerHTML = headHtml + `
        <div class="closed-notice">
          <div class="icon">${r.icon}</div>
          <h3>${r.msg}</h3>
        </div>`;
      return;
    }

    body().innerHTML = headHtml + `
      <div class="alert alert-success" id="modal-reg-success">✅ Đăng ký thành công! Cán bộ sẽ xét duyệt và gửi xác nhận qua email của bạn.</div>
      <div class="alert alert-error" id="modal-reg-error"></div>
      <form id="modal-reg-form">
        <div class="form-group">
          <label>Mã số sinh viên <span class="req">*</span></label>
          <input class="form-control" name="ma_sv" placeholder="Ví dụ: 27211234567" required maxlength="20" autocomplete="off">
        </div>
        <div class="form-group">
          <label>Họ và tên đầy đủ <span class="req">*</span></label>
          <input class="form-control" name="ho_ten" placeholder="Nguyễn Văn A" required maxlength="100">
        </div>
        <div class="form-group">
          <label>Tên Trường Đại học/Cao đẳng</label>
          <input class="form-control" name="truong" placeholder="Đại học Duy Tân" maxlength="150">
        </div>
        <div class="form-group">
          <label>Giới tính</label>
          <select class="form-control" name="gioi_tinh">
            <option value="">-- Chọn --</option>
            <option>Nam</option>
            <option>Nữ</option>
            <option>Khác</option>
          </select>
        </div>
        <div class="form-group">
          <label>Số điện thoại</label>
          <input class="form-control" name="dien_thoai" placeholder="0901234567" type="tel" maxlength="15">
        </div>
        <div class="form-group">
          <label>Email</label>
          <input class="form-control" name="email" placeholder="email@dtu.edu.vn" type="email">
        </div>
        <div class="form-group">
          <label>Lớp</label>
          <input class="form-control" name="lop" placeholder="K27TNM1" maxlength="30">
        </div>
        <div class="form-group">
          <label>Khoa / Viện</label>
          <input class="form-control" name="khoa" placeholder="Khoa Công nghệ Thông tin" maxlength="100">
        </div>
        <button class="btn-accent" type="submit" id="modal-reg-submit">Đăng Ký Ngay</button>
      </form>`;

    document.getElementById('modal-reg-form').addEventListener('submit', (e) => submit(e, ev.id, onSuccess));
  }

  // ── Submit ────────────────────────────────────────
  async function submit(e, eventId, onSuccess) {
    e.preventDefault();

    const form      = e.target;
    const btn       = document.getElementById('modal-reg-submit');
    const successEl = document.getElementById('modal-reg-success');
    const errorEl   = document.getElementById('modal-reg-error');

    successEl.classList.remove('show');
    errorEl.classList.remove('show');

    const payload = {};
    new FormData(form).forEach((v, k) => { if (v) payload[k] = v; });

    btn.disabled    = true;
    btn.textContent = 'Đang gửi...';

    try {
      const res  = await fetch(`${API()}/su-kien/${eventId}/dang-ky`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success) {
        successEl.classList.add('show');
        form.reset();
        showToast('Đăng ký thành công!', 'success');
        btn.textContent = '✅ Đã đăng ký';
        onSuccess?.();
        setTimeout(close, 1800);
      } else {
        errorEl.textContent = '❌ ' + (data.error || 'Đăng ký thất bại');
        errorEl.classList.add('show');
        btn.disabled    = false;
        btn.textContent = 'Đăng Ký Ngay';
        showToast(data.error || 'Đăng ký thất bại', 'error');
      }
    } catch {
      errorEl.textContent = '❌ Lỗi kết nối. Vui lòng thử lại.';
      errorEl.classList.add('show');
      btn.disabled    = false;
      btn.textContent = 'Đăng Ký Ngay';
    }
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !overlay().hasAttribute('hidden')) close();
  });

  window.RegisterModal = { open, close };
})();
