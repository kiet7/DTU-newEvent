/* Event list page logic */
(function () {
  const { API, esc, fmtDateTime, TYPE_LABEL, TYPE_ICON, TYPE_COLOR, STATUS_LABEL, canRegister } = Utils;

  let state = { page: 1, limit: 12, status: '', type: '', search: '', total: 0 };
  let debounceTimer;

  // ── Init ─────────────────────────────────────────
  async function init() {
    document.getElementById('search-input').addEventListener('input', function () {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        state.search = this.value.trim();
        state.page = 1;
        load();
      }, 380);
    });

    loadHero();
    load();
  }

  // ── Hero: load featured event ─────────────────────
  async function loadHero() {
    const heroEl = document.getElementById('hero-section');
    if (!heroEl) return;

    try {
      // Try active event first, then upcoming
      for (const status of ['dang_dien_ra', 'sap_dien_ra', '']) {
        const q = new URLSearchParams({ page: 1, limit: 1 });
        if (status) q.set('trang_thai', status);
        const res  = await fetch(`${API()}/su-kien?${q}`);
        const data = await res.json();
        if (data.success && data.data && data.data.length) {
          heroEl.innerHTML = heroHtml(data.data[0]);
          return;
        }
      }
    } catch {
      // Hero is not critical — fail silently
    }
  }

  // ── Hero HTML ─────────────────────────────────────
  function heroHtml(ev) {
    const color    = TYPE_COLOR[ev.loai_su_kien] || '#6B7280';
    const icon     = TYPE_ICON[ev.loai_su_kien]  || '📅';
    const isActive = ev.trang_thai === 'dang_dien_ra';

    const imgHtml = ev.banner_url
      ? `<img src="${esc(ev.banner_url)}" alt="${esc(ev.ten)}"
              onerror="this.closest('.hero-img-wrap').innerHTML='<span class=hero-emoji>${icon}</span>'">`
      : `<span class="hero-emoji">${icon}</span>`;

    const diaDiem = ev.dia_diem
      ? `<div class="meta-row"><span class="meta-icon">📍</span><span class="meta-text">${esc(ev.dia_diem)}</span></div>`
      : '';
    const donVi = ev.don_vi_ten
      ? `<div class="meta-row"><span class="meta-icon">🏢</span><span class="meta-text">${esc(ev.don_vi_ten)}</span></div>`
      : '';

    const descHtml = (ev.mo_ta || ev.noi_dung)
      ? `<p class="hero-desc">${esc((ev.mo_ta || ev.noi_dung).substring(0, 160))}${(ev.mo_ta || ev.noi_dung).length > 160 ? '…' : ''}</p>`
      : '';

    return `
      <div class="hero-wrap">
        <div class="hero-eyebrow">
          <span class="hero-dot ${isActive ? 'live' : ''}"></span>
          ${isActive ? 'Đang diễn ra' : 'Sự kiện nổi bật'}
        </div>
        <div class="hero-card" onclick="ListPage.open('${esc(String(ev.id))}')">
          <div class="hero-content">
            <div class="hero-tags">
              <span class="badge" style="background:${color}22;color:${color}">${esc(TYPE_LABEL[ev.loai_su_kien] || ev.loai_su_kien)}</span>
              <span class="badge badge-${esc(ev.trang_thai)}">${esc(STATUS_LABEL[ev.trang_thai] || ev.trang_thai)}</span>
            </div>
            <h2 class="hero-title">${esc(ev.ten)}</h2>
            <div class="hero-meta">
              <div class="meta-row">
                <span class="meta-icon">📅</span>
                <span class="meta-text">${fmtDateTime(ev.bat_dau)}</span>
              </div>
              ${diaDiem}
              ${donVi}
            </div>
            ${descHtml}
            <button class="hero-cta">Xem chi tiết →</button>
          </div>
          <div class="hero-img-wrap">${imgHtml}</div>
        </div>
      </div>`;
  }

  // ── Load events list ──────────────────────────────
  async function load() {
    const container = document.getElementById('events-container');
    container.innerHTML = `
      <div class="state-box">
        <div class="spinner"></div>
        <p>Đang tải sự kiện...</p>
      </div>`;

    const q = new URLSearchParams({ page: state.page, limit: state.limit });
    if (state.status) q.set('trang_thai', state.status);
    if (state.type)   q.set('loai_su_kien', state.type);
    if (state.search) q.set('search', state.search);

    try {
      const res  = await fetch(`${API()}/su-kien?${q}`);
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      state.total = data.meta.total;
      render(data.data, data.meta);
    } catch {
      container.innerHTML = `
        <div class="state-box">
          <div class="state-icon">⚠️</div>
          <p>Không thể kết nối đến server. Vui lòng thử lại.</p>
        </div>`;
    }
  }

  // ── Render list ───────────────────────────────────
  function render(events, meta) {
    const container = document.getElementById('events-container');
    const info = document.getElementById('results-info');

    info.textContent = meta.total ? `Tìm thấy ${meta.total} sự kiện` : '';

    if (!events.length) {
      container.innerHTML = `
        <div class="state-box">
          <div class="state-icon">📭</div>
          <p>Không có sự kiện nào phù hợp.</p>
        </div>`;
      document.getElementById('pagination').innerHTML = '';
      return;
    }

    container.innerHTML = `<div class="events-grid">${events.map(cardHtml).join('')}</div>`;
    renderPagination(meta);
  }

  function cardHtml(ev) {
    const color = TYPE_COLOR[ev.loai_su_kien] || '#6B7280';
    const icon  = TYPE_ICON[ev.loai_su_kien]  || '📅';
    const okReg = canRegister(ev);

    const thumb = ev.banner_url
      ? `<div class="card-thumb" style="padding:0"><img src="${esc(ev.banner_url)}" alt="" loading="lazy"
              onerror="this.closest('.card-thumb').innerHTML='${icon}'"></div>`
      : `<div class="card-thumb">${icon}</div>`;

    const diaDiem = ev.dia_diem
      ? `<div class="meta-row"><span class="meta-icon">📍</span><span class="meta-text">${esc(ev.dia_diem)}</span></div>`
      : '';
    const donVi = ev.don_vi_ten
      ? `<div class="meta-row"><span class="meta-icon">🏢</span><span class="meta-text">${esc(ev.don_vi_ten)}</span></div>`
      : '';

    return `
      <div class="event-card" onclick="ListPage.open('${esc(String(ev.id))}')">
        ${thumb}
        <div class="card-body">
          <div class="card-badges">
            <span class="badge" style="background:${color}22;color:${color}">${esc(TYPE_LABEL[ev.loai_su_kien] || ev.loai_su_kien)}</span>
            <span class="badge badge-${esc(ev.trang_thai)}">${esc(STATUS_LABEL[ev.trang_thai] || ev.trang_thai)}</span>
          </div>
          <h3 class="card-title">${esc(ev.ten)}</h3>
          <div class="card-meta">
            <div class="meta-row">
              <span class="meta-icon">📅</span>
              <span class="meta-text">${fmtDateTime(ev.bat_dau)}</span>
            </div>
            ${diaDiem}
            ${donVi}
          </div>
          <div class="card-footer">
            <span class="points-chip">⭐ ${esc(String(ev.diem_rl))} điểm RL</span>
            ${okReg
              ? `<button class="btn-primary" onclick="event.stopPropagation(); RegisterModal.open('${esc(String(ev.id))}')">Đăng ký →</button>`
              : `<button class="btn-primary" onclick="event.stopPropagation(); ListPage.open('${esc(String(ev.id))}')">Xem chi tiết</button>`}
          </div>
        </div>
      </div>`;
  }

  // ── Pagination ────────────────────────────────────
  function renderPagination(meta) {
    const totalPages = Math.ceil(meta.total / meta.limit);
    const pag = document.getElementById('pagination');
    if (totalPages <= 1) { pag.innerHTML = ''; return; }

    let html = '';
    html += `<button class="page-btn" onclick="ListPage.goPage(${state.page - 1})" ${state.page === 1 ? 'disabled' : ''}>◀</button>`;
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || Math.abs(i - state.page) <= 1) {
        html += `<button class="page-btn ${i === state.page ? 'active' : ''}" onclick="ListPage.goPage(${i})">${i}</button>`;
      } else if (Math.abs(i - state.page) === 2) {
        html += `<span style="align-self:center;color:var(--muted);padding:0 4px">…</span>`;
      }
    }
    html += `<button class="page-btn" onclick="ListPage.goPage(${state.page + 1})" ${state.page === totalPages ? 'disabled' : ''}>▶</button>`;
    pag.innerHTML = html;
  }

  // ── Public API ────────────────────────────────────
  window.ListPage = {
    init,
    load,
    setStatus(s, btn) {
      state.status = s;
      state.page   = 1;
      document.querySelectorAll('#status-filters .pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      load();
    },
    setType(t, btn) {
      state.type = t;
      state.page = 1;
      document.querySelectorAll('#category-nav .cat-link').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('section-title').textContent =
        t ? (TYPE_LABEL[t] || t) : 'Tin tức & sự kiện mới nhất';
      load();
    },
    goPage(p) {
      state.page = p;
      load();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    open(id) {
      DetailPage.load(id);
    },
  };
})();
