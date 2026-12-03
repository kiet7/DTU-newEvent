/* Trang chi tiết sự kiện */
(function () {
  const {
    esc, fmtRange, fmtDateTime, TYPE_LABEL, TYPE_ICON, ICO,
    statusBadge, progressHtml, coverHtml, countdownHtml, tickCountdowns,
    canRegister, registerBlocker, showToast, getJSON, isInternal, loginRegisterUrl,
    isRegistered, REGISTERED_LABEL,
  } = Utils;

  let currentEvent = null;
  let reqSeq = 0;

  const $ = id => document.getElementById(id);

  // ── Load event ────────────────────────────────────
  async function load(id) {
    const seq = ++reqSeq;
    $('detail-hero').innerHTML = `
      <a class="back-link" href="#/">${ICO.back} Quay lại trang chủ</a>
      <div class="skeleton" style="height:40px;max-width:600px;opacity:.15;margin-top:20px"></div>`;
    $('detail-content').innerHTML = `<div class="state-box" style="padding:60px"><div class="spinner"></div><p>Đang tải...</p></div>`;
    $('sidebar').innerHTML = '';
    $('mobile-cta').innerHTML = '';

    try {
      const { data } = await getJSON(`/su-kien/${encodeURIComponent(id)}`);
      if (seq !== reqSeq) return;
      currentEvent = data;
      document.title = `${data.ten} · Sự kiện Đoàn – Hội DTU`;
      render(data);
      tickCountdowns();
    } catch (err) {
      if (seq !== reqSeq) return;
      $('detail-hero').innerHTML = `<a class="back-link" href="#/">${ICO.back} Quay lại trang chủ</a><h1>Không tìm thấy sự kiện</h1>`;
      $('detail-content').innerHTML = `
        <div class="state-box">
          <div class="state-icon">⚠️</div>
          <p>${esc(err.message || 'Không tìm thấy sự kiện')}</p>
          <a class="btn btn-outline btn-sm" style="margin-top:14px" href="#/">Về trang chủ</a>
        </div>`;
    }
  }

  function reload() { if (currentEvent) load(currentEvent.id); }

  function openRegister() {
    if (currentEvent) RegisterModal.open(currentEvent, reload);
  }

  // ── Render ────────────────────────────────────────
  function render(ev) {
    const typeLabel = Utils.typeLabel(ev.loai_su_kien);

    // Hero
    $('detail-hero').innerHTML = `
      <a class="back-link" href="#/">${ICO.back} Quay lại trang chủ</a>
      <div class="d-badges">
        <span class="badge badge-glass">${TYPE_ICON[ev.loai_su_kien] || '📅'} ${esc(typeLabel)}</span>
        ${statusBadge(ev.trang_thai)}
        ${ev.diem_rl ? `<span class="badge badge-drl">+${esc(String(ev.diem_rl))} điểm RL</span>` : ''}
      </div>
      <h1>${esc(ev.ten)}</h1>
      <div class="row">
        <span>${ICO.clock}${esc(fmtRange(ev.bat_dau, ev.ket_thuc))}</span>
        ${ev.dia_diem ? `<span>${ICO.pin}${esc(ev.dia_diem)}</span>` : ''}
        ${ev.don_vi_ten ? `<span>${ICO.org}${esc(ev.don_vi_ten)}</span>` : ''}
      </div>
      ${countdownHtml(ev.bat_dau, ev.ket_thuc)}`;

    // Nội dung: noi_dung là HTML từ trình soạn thảo của cán bộ → render dạng markup;
    // mo_ta là văn bản thường → phải escape.
    // Nội dung dán từ Facebook thường nối từ bằng &nbsp; → đổi về khoảng trắng thường để ngắt dòng đúng chỗ.
    const contentHtml = ev.noi_dung
      ? ev.noi_dung.replace(/&nbsp;| /g, ' ')
      : (ev.mo_ta ? `<p>${esc(ev.mo_ta)}</p>` : '');
    $('detail-content').innerHTML = `
      <div class="d-cover">${coverHtml(ev, { preferWeb: true })}</div>
      <div class="d-content">
        <h2>Nội dung sự kiện</h2>
        ${contentHtml
          ? `<div class="detail-desc-body">${contentHtml}</div>`
          : `<p class="desc-empty">Ban tổ chức chưa cập nhật nội dung chi tiết.</p>`}
      </div>`;

    // Sidebar
    $('sidebar').innerHTML = `
      <div class="card reg-box on-dark">${regBoxHtml(ev)}</div>
      <div class="card">
        <h4>Thông tin sự kiện</h4>
        <div class="info-list">
          ${infoRow(ICO.clock, 'Bắt đầu', fmtDateTime(ev.bat_dau))}
          ${infoRow(ICO.clock, 'Kết thúc', fmtDateTime(ev.ket_thuc))}
          ${ev.han_dang_ky ? infoRow(ICO.alarm, 'Hạn đăng ký', fmtDateTime(ev.han_dang_ky)) : ''}
          ${ev.dia_diem ? infoRow(ICO.pin, 'Địa điểm', ev.dia_diem) : ''}
          ${ev.don_vi_ten ? infoRow(ICO.org, 'Đơn vị tổ chức', ev.don_vi_ten) : ''}
          ${infoRow(ICO.users, 'Số lượng', ev.so_luong_toi_da ? `${parseInt(ev.so_dang_ky) || 0} / ${ev.so_luong_toi_da} người` : `${parseInt(ev.so_dang_ky) || 0} người đã đăng ký`)}
          ${infoRow(ICO.star, 'Điểm rèn luyện', `+${ev.diem_rl ?? 0} điểm`)}
        </div>
      </div>
      <div class="card">
        <h4>Chia sẻ</h4>
        <div class="share">
          <button type="button" data-act="share">Chia sẻ</button>
          <button type="button" data-act="copy">Sao chép link</button>
        </div>
      </div>`;

    // Thanh đăng ký dính đáy (mobile)
    $('mobile-cta').innerHTML = isRegistered(ev)
      ? `${progressHtml(ev)}<span class="btn btn-done">${ICO.check} ${REGISTERED_LABEL}</span>`
      : canRegister(ev)
      ? `${progressHtml(ev)}<button class="btn btn-lime" data-act="register">Đăng ký</button>`
      : '';
  }

  function regBoxHtml(ev) {
    if (isRegistered(ev)) {
      return `
        <h3>Đăng ký tham gia</h3>
        ${progressHtml(ev)}
        <span class="btn btn-done">${ICO.check} ${REGISTERED_LABEL}</span>
        <div class="perks">
          <div>${ICO.check}Cán bộ Đoàn sẽ xét duyệt và gửi xác nhận qua email</div>
          <div>${ICO.check}Điểm danh bằng mã QR tại sự kiện</div>
        </div>`;
    }
    const block = registerBlocker(ev);
    if (block) {
      return `
        <div class="reg-closed">
          <div class="icon">${block.icon}</div>
          <h3>${esc(block.msg)}</h3>
          ${block.sub ? `<p>${esc(block.sub)}</p>` : ''}
        </div>
        ${ev.so_luong_toi_da ? `<div style="margin-top:18px">${progressHtml(ev)}</div>` : ''}`;
    }
    const n = parseInt(ev.so_dang_ky) || 0;
    const remain = ev.so_luong_toi_da ? Math.max(0, ev.so_luong_toi_da - n) : null;
    const sub = [
      ev.han_dang_ky ? `Hạn đăng ký: ${fmtDateTime(ev.han_dang_ky)}` : null,
      remain != null ? `còn ${remain} chỗ` : null,
    ].filter(Boolean).join(' · ') || 'Điền thông tin nhanh để giữ chỗ.';
    if (isInternal(ev)) {
      return `
      <h3>Đăng ký tham gia</h3>
      <p class="sub">${esc(sub)}</p>
      ${progressHtml(ev)}
      <a class="btn btn-lime" href="${esc(loginRegisterUrl(ev))}" target="_blank" rel="noopener">Đăng nhập để đăng ký ${ICO.check}</a>
      <div class="perks">
        <div>${ICO.check}Sự kiện nội bộ — dành cho đoàn viên có tài khoản</div>
        <div>${ICO.check}Điểm danh bằng mã QR tại sự kiện</div>
        ${ev.diem_rl ? `<div>${ICO.check}Cộng ${esc(String(ev.diem_rl))} điểm rèn luyện khi điểm danh</div>` : ''}
      </div>`;
    }
    return `
      <h3>Đăng ký tham gia</h3>
      <p class="sub">${esc(sub)}</p>
      ${progressHtml(ev)}
      <button class="btn btn-lime" data-act="register">Đăng ký ngay ${ICO.check}</button>
      <div class="perks">
        <div>${ICO.check}Cán bộ Đoàn xét duyệt và gửi xác nhận qua email</div>
        <div>${ICO.check}Điểm danh bằng mã QR tại sự kiện</div>
        ${ev.diem_rl ? `<div>${ICO.check}Cộng ${esc(String(ev.diem_rl))} điểm rèn luyện khi điểm danh</div>` : ''}
      </div>`;
  }

  function infoRow(icon, label, value) {
    return `<div><span class="i">${icon}</span><span><small>${esc(label)}</small><b>${esc(value)}</b></span></div>`;
  }

  // ── Actions (delegated) ───────────────────────────
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(location.href);
      showToast('Đã sao chép liên kết sự kiện', 'success');
    } catch {
      showToast('Không sao chép được, hãy copy từ thanh địa chỉ', 'error');
    }
  }

  async function share() {
    if (navigator.share && currentEvent) {
      try { await navigator.share({ title: currentEvent.ten, url: location.href }); } catch { /* người dùng hủy */ }
    } else {
      copyLink();
    }
  }

  document.addEventListener('click', e => {
    const el = e.target.closest('#detail-page [data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'register') openRegister();
    else if (act === 'copy') copyLink();
    else if (act === 'share') share();
  });

  window.DetailPage = { load };
})();
