/* Event detail page logic */
(function () {
  const { API, esc, fmtDateTime, fmtDate, TYPE_LABEL, TYPE_ICON, TYPE_COLOR, STATUS_LABEL, canRegister } = Utils;

  let currentEvent = null;

  // ── Load event ────────────────────────────────────
  async function load(id) {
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

    // noi_dung is rich HTML from the admin's WYSIWYG editor — render as markup.
    // mo_ta is plain text and must stay escaped.
    const contentHtml = ev.noi_dung ? ev.noi_dung : (ev.mo_ta ? `<p>${esc(ev.mo_ta)}</p>` : '');
    const descBlock = contentHtml ? `
      <div class="detail-desc">
        <h3>Mô tả sự kiện</h3>
        <div class="detail-desc-body">${contentHtml}</div>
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
        <p class="reg-hint">Điền thông tin nhanh để giữ chỗ. Cán bộ Đoàn sẽ xét duyệt và gửi xác nhận qua email.</p>
        <button class="btn-accent" id="open-reg-btn">Đăng Ký Ngay</button>
      </div>`;

    document.getElementById('open-reg-btn').addEventListener('click', () => {
      RegisterModal.open(ev, () => load(ev.id));
    });
  }

  // ── Show/hide views ───────────────────────────────
  function showView(view) {
    document.getElementById('list-page').classList.toggle('page-hidden', view !== 'list');
    document.getElementById('detail-page').classList.toggle('page-hidden', view !== 'detail');
  }

  window.DetailPage = { load };
})();
