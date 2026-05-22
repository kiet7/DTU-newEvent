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

    document.getElementById('type-filter').addEventListener('change', function () {
      state.type = this.value;
      state.page = 1;
      load();
    });

    load();
  }

  // ── Load ─────────────────────────────────────────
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

    info.textContent = meta.total
      ? `Tìm thấy ${meta.total} sự kiện`
      : '';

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
    const color  = TYPE_COLOR[ev.loai_su_kien] || '#6B7280';
    const icon   = TYPE_ICON[ev.loai_su_kien]  || '📅';
    const okReg  = canRegister(ev);

    const thumb = ev.banner_url
      ? `<div class="card-thumb" style="padding:0"><img src="${esc(ev.banner_url)}" alt="" loading="lazy"
              onerror="this.closest('.card-thumb').innerHTML='${icon}'"></div>`
      : `<div class="card-thumb">${icon}</div>`;

    const diadiemRow = ev.dia_diem
      ? `<div class="meta-row"><span class="meta-icon">📍</span><span class="meta-text">${esc(ev.dia_diem)}</span></div>`
      : '';

    const donViRow = ev.don_vi_ten
      ? `<div class="meta-row"><span class="meta-icon">🏢</span><span class="meta-text">${esc(ev.don_vi_ten)}</span></div>`
      : '';

    return `
      <div class="event-card" onclick="ListPage.open('${esc(ev.id)}')">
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
            ${diadiemRow}
            ${donViRow}
          </div>
          <div class="card-footer">
            <span class="points-chip">⭐ ${esc(String(ev.diem_rl))} điểm RL</span>
            <button class="btn-primary" onclick="event.stopPropagation(); ListPage.open('${esc(ev.id)}', true)"
              ${okReg ? '' : 'disabled'}>
              ${okReg ? 'Đăng ký →' : 'Xem chi tiết'}
            </button>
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
    goPage(p) {
      state.page = p;
      load();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    open(id, scrollForm) {
      DetailPage.load(id, scrollForm);
    },
  };
})();
