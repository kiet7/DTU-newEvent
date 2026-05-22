/* Event detail page logic */
(function () {
  const { API, esc, fmtDateTime, fmtDate, TYPE_LABEL, TYPE_ICON, TYPE_COLOR, STATUS_LABEL, canRegister, showToast } = Utils;

  let currentEvent = null;

  // ── Load event ────────────────────────────────────
  async function load(id, scrollToForm = false) {
    showView('detail');
    document.getElementById('detail-content').innerHTML = `
      <div class="state-box" style="padding:60px">
        <div class="spinner"></div>
        <p>Đang tải...</p>
      </div>`;
    document.getElementById('sidebar').innerHTML = '';

    try {
      const res  = await fetch(`${API()}/su-kien/${encodeURIComponent(id)}`);
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Không tìm thấy sự kiện');
      currentEvent = data.data;
      renderDetail(currentEvent);
      renderSidebar(currentEvent);
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (scrollToForm) {
        setTimeout(() => {
          document.getElementById('sidebar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 200);
      }
    } catch (err) {
      document.getElementById('detail-content').innerHTML = `
        <div class="state-box">
          <div class="state-icon">⚠️</div>
          <p>${esc(err.message)}</p>
        </div>`;
    }
  }

  // ── Render detail ─────────────────────────────────
  function renderDetail(ev) {
    const color = TYPE_COLOR[ev.loai_su_kien] || '#6B7280';
    const icon  = TYPE_ICON[ev.loai_su_kien]  || '📅';
    const soDangKy = parseInt(ev.so_dang_ky) || 0;
    const progress  = ev.so_luong_toi_da
      ? Math.min(100, Math.round((soDangKy / ev.so_luong_toi_da) * 100))
      : 0;

    const banner = ev.banner_url
      ? `<div class="detail-banner" style="padding:0">
           <img src="${esc(ev.banner_url)}" alt=""
                onerror="this.closest('.detail-banner').innerHTML='${icon}'">
         </div>`
      : `<div class="detail-banner">${icon}</div>`;

    const countLabel = ev.so_luong_toi_da
      ? `${soDangKy}/${ev.so_luong_toi_da} người`
      : `${soDangKy} người đã đăng ký`;

    const progressBlock = ev.so_luong_toi_da ? `
      <div class="progress-section">
        <div class="progress-header">
          <span>👥 Đã đăng ký: ${countLabel}</span>
          <span>${progress}%</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${progress}%"></div>
        </div>
      </div>` : `<p style="font-size:13px;color:var(--muted);margin-bottom:20px">👥 ${countLabel}</p>`;

    const descBlock = (ev.noi_dung || ev.mo_ta) ? `
      <div class="detail-desc">
        <h3>Mô tả sự kiện</h3>
        <p>${esc(ev.noi_dung || ev.mo_ta)}</p>
      </div>` : '';

    const hanDKRow = ev.han_dang_ky ? `
      <div class="info-block">
        <span class="info-label">⏰ Hạn đăng ký</span>
        <span class="info-value">${fmtDateTime(ev.han_dang_ky)}</span>
      </div>` : '';

    const donViRow = ev.don_vi_ten ? `
      <div class="info-block">
        <span class="info-label">🏢 Đơn vị tổ chức</span>
        <span class="info-value">${esc(ev.don_vi_ten)}</span>
      </div>` : '';

    const diadiemRow = ev.dia_diem ? `
      <div class="info-block">
        <span class="info-label">📍 Địa điểm</span>
        <span class="info-value">${esc(ev.dia_diem)}</span>
      </div>` : '';

    document.getElementById('detail-content').innerHTML = `
      <div class="detail-card">
        ${banner}
        <div class="detail-body">
          <div class="detail-badges">
            <span class="badge" style="background:${color}22;color:${color};font-size:12px;padding:4px 14px">
              ${esc(TYPE_LABEL[ev.loai_su_kien] || ev.loai_su_kien)}
            </span>
            <span class="badge badge-${esc(ev.trang_thai)}" style="font-size:12px;padding:4px 14px">
              ${esc(STATUS_LABEL[ev.trang_thai] || ev.trang_thai)}
            </span>
          </div>

          <h1 class="detail-title">${esc(ev.ten)}</h1>

          <div class="detail-info">
            <div class="info-block">
              <span class="info-label">📅 Bắt đầu</span>
              <span class="info-value">${fmtDateTime(ev.bat_dau)}</span>
            </div>
            <div class="info-block">
              <span class="info-label">🔚 Kết thúc</span>
              <span class="info-value">${fmtDateTime(ev.ket_thuc)}</span>
            </div>
            ${diadiemRow}
            <div class="info-block">
              <span class="info-label">⭐ Điểm rèn luyện</span>
              <span class="info-value" style="color:#C2410C">${esc(String(ev.diem_rl))} điểm</span>
            </div>
            ${donViRow}
            ${hanDKRow}
          </div>

          ${progressBlock}
          ${descBlock}
        </div>
      </div>`;
  }

  // ── Render sidebar ────────────────────────────────
  function renderSidebar(ev) {
    const sidebar = document.getElementById('sidebar');
    const okReg = canRegister(ev);

    if (!ev.cho_phep_dk_truoc) {
      sidebar.innerHTML = `
        <div class="reg-card">
          <div class="closed-notice">
            <div class="icon">🚪</div>
            <h3>Không nhận đăng ký trước</h3>
            <p>Sự kiện này không cho phép đăng ký trước. Bạn có thể check-in trực tiếp tại địa điểm tổ chức.</p>
          </div>
        </div>`;
      return;
    }

    if (!okReg) {
      const reasons = {
        da_ket_thuc: { icon: '🏁', msg: 'Sự kiện đã kết thúc' },
        da_huy:      { icon: '🚫', msg: 'Sự kiện đã bị hủy' },
      };
      const full = ev.so_luong_toi_da && parseInt(ev.so_dang_ky) >= ev.so_luong_toi_da;
      const expired = ev.han_dang_ky && new Date(ev.han_dang_ky) <= new Date();
      const r = reasons[ev.trang_thai]
        || (full    ? { icon: '👥', msg: 'Đã đủ số lượng đăng ký' } : null)
        || (expired ? { icon: '⏰', msg: 'Đã hết hạn đăng ký' }     : null)
        || { icon: '🔒', msg: 'Hiện không thể đăng ký' };

      sidebar.innerHTML = `
        <div class="reg-card">
          <div class="closed-notice">
            <div class="icon">${r.icon}</div>
            <h3>${r.msg}</h3>
          </div>
        </div>`;
      return;
    }

    sidebar.innerHTML = `
      <div class="reg-card">
        <h2>📝 Đăng ký tham dự</h2>
        <div class="alert alert-success" id="reg-success">
          ✅ Đăng ký thành công! Cán bộ sẽ xét duyệt và gửi xác nhận qua email của bạn.
        </div>
        <div class="alert alert-error" id="reg-error"></div>

        <form id="reg-form" onsubmit="DetailPage.submit(event)">
          <div class="form-group">
            <label>Mã số sinh viên <span class="req">*</span></label>
            <input class="form-control" name="ma_sv" placeholder="Ví dụ: 27211234567" required maxlength="20" autocomplete="off">
          </div>
          <div class="form-group">
            <label>Họ và tên đầy đủ <span class="req">*</span></label>
            <input class="form-control" name="ho_ten" placeholder="Nguyễn Văn A" required maxlength="100">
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
          <button class="btn-accent" type="submit" id="reg-submit">Đăng Ký Ngay</button>
        </form>
      </div>`;
  }

  // ── Submit registration ───────────────────────────
  async function submit(e) {
    e.preventDefault();
    if (!currentEvent) return;

    const form      = e.target;
    const btn       = document.getElementById('reg-submit');
    const successEl = document.getElementById('reg-success');
    const errorEl   = document.getElementById('reg-error');

    successEl.classList.remove('show');
    errorEl.classList.remove('show');

    const body = {};
    new FormData(form).forEach((v, k) => { if (v) body[k] = v; });

    btn.disabled    = true;
    btn.textContent = 'Đang gửi...';

    try {
      const res  = await fetch(`${API()}/su-kien/${currentEvent.id}/dang-ky`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(body),
      });
      const data = await res.json();

      if (data.success) {
        successEl.classList.add('show');
        form.reset();
        showToast('Đăng ký thành công!', 'success');
        btn.textContent = '✅ Đã đăng ký';
        setTimeout(() => load(currentEvent.id), 1800);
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

  // ── Show/hide views ───────────────────────────────
  function showView(view) {
    document.getElementById('list-page').classList.toggle('page-hidden', view !== 'list');
    document.getElementById('detail-page').classList.toggle('page-hidden', view !== 'detail');
  }

  window.DetailPage = { load, submit };
})();
