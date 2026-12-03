/* Register modal (popup) — used by both list cards and detail page */
(function () {
  const { API, esc, fmtDateTime, TYPE_COLOR, canRegister, showToast, isInternal, loginRegisterUrl, markRegistered } = Utils;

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
        <span class="badge" style="background:${color}22;color:${color}">${esc(Utils.typeLabel(ev.loai_su_kien))}</span>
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

    // Sự kiện nội bộ: không cho đăng ký khách, chuyển sang đăng nhập hệ thống
    if (isInternal(ev)) {
      body().innerHTML = headHtml + `
        <div class="closed-notice">
          <div class="icon">🔐</div>
          <h3>Sự kiện nội bộ dành cho đoàn viên</h3>
          <p>Vui lòng đăng nhập hệ thống Đoàn DTU để đăng ký tham gia.</p>
          <a class="btn-accent" href="${esc(loginRegisterUrl(ev))}" target="_blank" rel="noopener"
             style="display:inline-block;margin-top:14px;text-decoration:none">Đăng nhập để đăng ký</a>
        </div>`;
      return;
    }

    showForm({ ev, headHtml, onSuccess, draft: {} });
  }

  // ── Các trường của form khách (thứ tự = thứ tự hiển thị khi xem lại) ──
  const FIELDS = [
    { name: 'ma_sv',      label: 'Mã số sinh viên', required: true, attrs: 'placeholder="Ví dụ: 27211234567" maxlength="20" autocomplete="off"' },
    { name: 'ho_ten',     label: 'Họ và tên đầy đủ', required: true, attrs: 'placeholder="Nguyễn Văn A" maxlength="100"' },
    { name: 'truong',     label: 'Tên Trường Đại học/Cao đẳng', attrs: 'placeholder="Đại học Duy Tân" maxlength="150"' },
    { name: 'gioi_tinh',  label: 'Giới tính', options: ['Nam', 'Nữ', 'Khác'] },
    { name: 'dien_thoai', label: 'Số điện thoại', attrs: 'placeholder="0901234567" type="tel" maxlength="15"' },
    { name: 'email',      label: 'Email', attrs: 'placeholder="email@dtu.edu.vn" type="email"' },
    { name: 'lop',        label: 'Lớp', attrs: 'placeholder="K27TNM1" maxlength="30"' },
    { name: 'khoa',       label: 'Khoa / Viện', attrs: 'placeholder="Khoa Công nghệ Thông tin" maxlength="100"' },
  ];

  function fieldHtml(f, value) {
    const req = f.required ? ' <span class="req">*</span>' : '';
    const control = f.options
      ? `<select class="form-control" name="${f.name}">
           <option value="">-- Chọn --</option>
           ${f.options.map(o => `<option${o === value ? ' selected' : ''}>${o}</option>`).join('')}
         </select>`
      : `<input class="form-control" name="${f.name}" ${f.attrs}${f.required ? ' required' : ''} value="${esc(value || '')}">`;
    return `<div class="form-group"><label>${f.label}${req}</label>${control}</div>`;
  }

  // Bảng thông tin đã nhập — dùng chung cho bước xem lại và bước thành công
  function summaryHtml(draft) {
    return `
      <dl class="reg-summary">
        ${FIELDS.map(f => `<div><dt>${f.label}</dt><dd>${draft[f.name] ? esc(draft[f.name]) : '<span class="empty">—</span>'}</dd></div>`).join('')}
      </dl>`;
  }

  // ── Bước 1: nhập thông tin ────────────────────────
  function showForm(ctx) {
    body().innerHTML = ctx.headHtml + `
      <form id="modal-reg-form">
        ${FIELDS.map(f => fieldHtml(f, ctx.draft[f.name])).join('')}
        <button class="btn-accent" type="submit">Tiếp tục — xem lại thông tin</button>
      </form>`;

    document.getElementById('modal-reg-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const draft = {};
      new FormData(e.target).forEach((v, k) => { const t = String(v).trim(); if (t) draft[k] = t; });
      showReview({ ...ctx, draft });
    });
  }

  // ── Bước 2: xem lại → Cập nhật thông tin | Đăng ký ──
  function showReview(ctx) {
    body().innerHTML = ctx.headHtml + `
      <div class="reg-status reg-status--review">📝 Vui lòng kiểm tra lại thông tin trước khi đăng ký</div>
      ${summaryHtml(ctx.draft)}
      <div class="alert alert-error" id="modal-reg-error"></div>
      <div class="reg-actions">
        <button type="button" class="btn-outline-modal" id="modal-reg-edit">Cập nhật thông tin</button>
        <button type="button" class="btn-accent" id="modal-reg-submit">Đăng ký</button>
      </div>`;

    document.getElementById('modal-reg-edit').addEventListener('click', () => showForm(ctx));
    document.getElementById('modal-reg-submit').addEventListener('click', () => submit(ctx));
  }

  // ── Bước 3: gửi đăng ký ───────────────────────────
  async function submit(ctx) {
    const btn     = document.getElementById('modal-reg-submit');
    const editBtn = document.getElementById('modal-reg-edit');
    const errorEl = document.getElementById('modal-reg-error');
    errorEl.classList.remove('show');
    btn.disabled = editBtn.disabled = true;
    btn.textContent = 'Đang gửi...';

    const fail = (msg) => {
      errorEl.textContent = '❌ ' + msg;
      errorEl.classList.add('show');
      btn.disabled = editBtn.disabled = false;
      btn.textContent = 'Đăng ký';
    };

    try {
      const res  = await fetch(`${API()}/su-kien/${ctx.ev.id}/dang-ky`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(ctx.draft),
      });
      const data = await res.json();
      if (data.success) {
        markRegistered(ctx.ev.id);
        showToast('Đăng ký thành công!', 'success');
        // Số vé = 8 ký tự đầu mã đăng ký (để cán bộ đối chiếu khi cần)
        const regId = String(data.data?.id || '');
        showSuccess({ ...ctx, maVe: regId ? regId.replace(/-/g, '').slice(0, 8).toUpperCase() : '' });
        ctx.onSuccess?.();
      } else {
        fail(data.error || 'Đăng ký thất bại');
        showToast(data.error || 'Đăng ký thất bại', 'error');
      }
    } catch {
      fail('Lỗi kết nối. Vui lòng thử lại.');
    }
  }

  // ── Bước 4: thành công — vẫn hiển thị thông tin, chỉ đổi trạng thái ──
  // Kèm ảnh vé (QR nội dung = MSSV) trượt ra + tải vé PNG (ngang / dọc).
  function showSuccess(ctx) {
    const info = { ...ctx.draft, ma_ve: ctx.maVe };
    let orientation = Ticket.prefersPortrait() ? 'portrait' : 'landscape';

    body().innerHTML = ctx.headHtml + `
      <div class="reg-status reg-status--done">✅ Đăng ký thành công — đang chờ cán bộ Đoàn xét duyệt</div>
      <div class="ticket-stage" id="ticket-stage">
        <div class="ticket-skeleton"><div class="spinner"></div><span>Đang xuất vé...</span></div>
      </div>
      <div class="ticket-switch" role="group" aria-label="Kiểu vé">
        <button type="button" data-ori="landscape">▭ Vé ngang</button>
        <button type="button" data-ori="portrait">▯ Vé dọc (điện thoại)</button>
      </div>
      <p class="ticket-note" id="ticket-note">
        Xuất trình <b>mã QR</b> cho cán bộ khi điểm danh — mã dùng được <b>sau khi đăng ký được duyệt</b>.
        Hãy tải vé về máy: vé sẽ không còn hiển thị khi bạn tải lại trang.
      </p>
      ${summaryHtml(ctx.draft)}
      <div class="reg-actions">
        <button type="button" class="btn-outline-modal" id="modal-done-close">Đóng</button>
        <button type="button" class="btn-accent" id="modal-ticket-dl">⬇ Tải vé</button>
      </div>`;

    const stage = document.getElementById('ticket-stage');
    const switchBtns = body().querySelectorAll('.ticket-switch button');
    let seq = 0;

    async function show(ori, animate) {
      orientation = ori;
      switchBtns.forEach(b => b.classList.toggle('active', b.dataset.ori === ori));
      stage.className = `ticket-stage ticket-stage--${ori}`;
      const my = ++seq;
      try {
        const src = await Ticket.preview(ctx.ev, info, ori);
        if (my !== seq) return;                       // người dùng đã đổi kiểu khác
        stage.innerHTML = `<img class="ticket-img${animate ? ' ticket-img--in' : ''}" src="${src}"
          alt="Vé tham dự ${esc(ctx.ev.ten)} — ${esc(info.ho_ten)}">`;
      } catch {
        if (my === seq) stage.innerHTML = '<div class="ticket-skeleton">Không tạo được ảnh vé</div>';
      }
    }

    switchBtns.forEach(b => b.addEventListener('click', () => {
      if (b.dataset.ori !== orientation) show(b.dataset.ori, false);
    }));
    document.getElementById('modal-done-close').addEventListener('click', close);
    document.getElementById('modal-ticket-dl').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      const ok = await Ticket.download(ctx.ev, info, orientation).catch(() => false);
      btn.disabled = false;
      if (!ok) {
        // iOS: hướng dẫn nhấn giữ ảnh vé đang hiển thị
        stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
        stage.classList.add('ticket-stage--hint');
        showToast('Nhấn giữ ảnh vé → “Lưu vào Ảnh”', 'success');
      }
    });

    show(orientation, true);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !overlay().hasAttribute('hidden')) close();
  });

  window.RegisterModal = { open, close };
})();
