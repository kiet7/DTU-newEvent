/* Trang chủ: sự kiện nổi bật (hero), bộ lọc, lưới thẻ sự kiện, phân trang */
(function () {
  const {
    esc, fmtRange, daysLeft, pad, TYPE_LABEL, ICO,
    statusBadge, typeChip, progressHtml, fillRatio, coverHtml, countdownHtml, tickCountdowns,
    canRegister, getJSON, isRegistered, REGISTERED_LABEL,
  } = Utils;

  const state = { page: 1, limit: 12, status: '', type: '', search: '', total: 0 };
  let reqSeq = 0;

  // ── Init ─────────────────────────────────────────
  function init() {
    document.getElementById('status-filters').addEventListener('click', e => {
      const b = e.target.closest('.pill');
      if (!b) return;
      document.querySelectorAll('#status-filters .pill').forEach(x => x.classList.toggle('active', x === b));
      state.status = b.dataset.status;
      state.page = 1;
      load();
    });

    document.getElementById('events-container').addEventListener('click', onCardClick);
    document.getElementById('events-container').addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.classList.contains('ev')) openDetail(e.target.dataset.id);
    });

    const hero = document.getElementById('hero-section');
    hero.addEventListener('click', e => {
      const r = e.target.closest('[data-hero-reg]');
      if (r) { RegisterModal.open(r.dataset.heroReg); return; }
      const card = e.target.closest('.feat[data-id]');
      if (card) openDetail(card.dataset.id);
    });
    hero.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.matches('.feat[data-id]')) openDetail(e.target.dataset.id);
    });

    // Đăng ký thành công ở bất kỳ đâu (card, hero, trang chi tiết) → vẽ lại nút + số lượng
    window.addEventListener('ev-registered', () => { loadHero(); load(); });

    loadHero();
    load();
  }

  function scrollToEvents() {
    document.getElementById('su-kien').scrollIntoView({ behavior: 'smooth' });
  }

  function openDetail(id) { location.hash = `#/su-kien/${encodeURIComponent(id)}`; }

  function onCardClick(e) {
    const reg = e.target.closest('[data-reg]');
    if (reg) {
      e.stopPropagation();
      RegisterModal.open(reg.dataset.reg);
      return;
    }
    const card = e.target.closest('.ev');
    if (card) openDetail(card.dataset.id);
  }

  // ── Hero: sự kiện nổi bật ─────────────────────────
  async function loadHero() {
    const el = document.getElementById('hero-section');
    try {
      for (const status of ['dang_dien_ra', 'sap_dien_ra', '']) {
        // Đang/sắp diễn ra: lấy sự kiện gần nhất (asc); fallback: sự kiện mới nhất (desc)
        const q = new URLSearchParams({ page: 1, limit: 1, sort: status ? 'asc' : 'desc' });
        if (status) q.set('trang_thai', status);
        const data = await getJSON(`/su-kien?${q}`);
        if (data.data?.length) {
          el.innerHTML = heroHtml(data.data[0]);
          tickCountdowns();
          return;
        }
      }
      el.innerHTML = heroEmpty();
    } catch {
      el.innerHTML = heroEmpty();
    }
  }

  function heroEmpty() {
    return `<div class="feat on-dark" style="cursor:default"><div class="feat-empty"><b>Sắp có sự kiện mới</b>Theo dõi trang để không bỏ lỡ hoạt động tiếp theo.</div></div>`;
  }

  function heroHtml(ev) {
    const id = esc(String(ev.id));
    const action = isRegistered(ev)
      ? `<span class="btn btn-done btn-sm">${ICO.check} ${REGISTERED_LABEL}</span>`
      : canRegister(ev)
      ? `<button class="btn btn-lime btn-sm" data-hero-reg="${id}">Đăng ký</button>`
      : `<button class="btn btn-ghost btn-sm">Xem chi tiết</button>`;
    return `
      <div class="feat on-dark" data-id="${id}" role="link" tabindex="0" aria-label="${esc(ev.ten)}">
        <div class="feat-img">${coverHtml(ev)}<span class="feat-tag">★ NỔI BẬT</span></div>
        <div class="feat-body">
          <div style="display:flex;gap:8px;flex-wrap:wrap">${statusBadge(ev.trang_thai)}${ev.diem_rl ? `<span class="badge badge-drl">+${esc(String(ev.diem_rl))} điểm RL</span>` : ''}</div>
          <h3>${esc(ev.ten)}</h3>
          <div class="meta">
            <div>${ICO.clock}<span>${esc(fmtRange(ev.bat_dau, ev.ket_thuc))}</span></div>
            ${ev.dia_diem ? `<div>${ICO.pin}<span>${esc(ev.dia_diem)}</span></div>` : ''}
          </div>
          ${countdownHtml(ev.bat_dau, ev.ket_thuc) || '<div style="height:18px"></div>'}
          <div class="feat-foot">${progressHtml(ev)}${action}</div>
        </div>
      </div>`;
  }

  // ── Load events list ──────────────────────────────
  async function load() {
    const seq = ++reqSeq;
    const container = document.getElementById('events-container');
    container.innerHTML = Array.from({ length: 3 }, () => `<div class="skeleton" style="height:430px"></div>`).join('');

    const q = new URLSearchParams({ page: state.page, limit: state.limit });
    if (state.status) q.set('trang_thai', state.status);
    if (state.type)   q.set('loai_su_kien', state.type);
    if (state.search) q.set('search', state.search);

    try {
      const data = await getJSON(`/su-kien?${q}`);
      if (seq !== reqSeq) return; // bỏ kết quả của request cũ
      state.total = data.meta.total;
      render(data.data, data.meta);
    } catch {
      if (seq !== reqSeq) return;
      container.innerHTML = `
        <div class="state-box">
          <div class="state-icon">⚠️</div>
          <p>Không thể kết nối đến server. Vui lòng thử lại.</p>
          <button class="btn btn-outline btn-sm" style="margin-top:14px" onclick="ListPage.load()">Thử lại</button>
        </div>`;
      document.getElementById('pagination').innerHTML = '';
    }
  }

  function render(events, meta) {
    const container = document.getElementById('events-container');
    const info = document.getElementById('results-info');
    info.textContent = state.search
      ? `Tìm thấy ${meta.total} sự kiện cho “${state.search}”`
      : (meta.total ? `${meta.total} sự kiện` : '');

    if (!events.length) {
      container.innerHTML = `
        <div class="state-box">
          <div class="state-icon">📭</div>
          <p>Không có sự kiện nào phù hợp.</p>
        </div>`;
      document.getElementById('pagination').innerHTML = '';
      return;
    }
    container.innerHTML = events.map(cardHtml).join('');
    renderPagination(meta);
  }

  function cardHtml(ev) {
    const id = esc(String(ev.id));
    const ratio = fillRatio(ev);
    const full = ratio >= 1;
    const live = ev.trang_thai === 'dang_dien_ra';
    const hot = !full && (live || ratio >= 0.8);
    const d = new Date(ev.bat_dau);

    let left;
    if (live) left = `<span class="left-days urgent"><b>Đang diễn ra</b></span>`;
    else if (ev.trang_thai === 'sap_dien_ra') {
      const n = daysLeft(ev.bat_dau);
      left = n <= 1
        ? `<span class="left-days urgent"><b>${new Date(ev.bat_dau).toDateString() === new Date().toDateString() ? 'Hôm nay' : 'Ngày mai'}</b></span>`
        : `<span class="left-days ${n <= 3 ? 'urgent' : ''}">Còn <b>${n}</b> ngày</span>`;
    } else left = `<span class="left-days">${esc(Utils.STATUS_LABEL[ev.trang_thai] || '')}</span>`;

    const action = isRegistered(ev)
      ? `<span class="btn btn-done btn-sm">${ICO.check} ${REGISTERED_LABEL}</span>`
      : canRegister(ev)
      ? `<button class="btn btn-lime btn-sm" data-reg="${id}">Đăng ký</button>`
      : `<button class="btn btn-muted btn-sm">Chi tiết ${ICO.arrow}</button>`;

    return `
      <article class="ev" data-id="${id}" role="link" tabindex="0" aria-label="${esc(ev.ten)}">
        <div class="ev-img">
          ${coverHtml(ev)}
          <div class="date-tile"><b>${pad(d.getDate())}</b><span>Th ${d.getMonth() + 1}</span></div>
          <div class="flags">
            ${hot ? '<span class="flag flag-hot">🔥 HOT</span>' : ''}
            ${full ? '<span class="flag flag-full">Hết chỗ</span>' : ratio >= 0.9 ? '<span class="flag flag-full">Sắp hết chỗ</span>' : ''}
          </div>
          ${ev.diem_rl ? `<span class="drl">+${esc(String(ev.diem_rl))} điểm RL</span>` : ''}
        </div>
        <div class="ev-body">
          <div class="ev-tags">${typeChip(ev.loai_su_kien)}${statusBadge(ev.trang_thai)}</div>
          <h3>${esc(ev.ten)}</h3>
          <div class="meta">
            <div>${ICO.clock}<span>${esc(fmtRange(ev.bat_dau, ev.ket_thuc))}</span></div>
            ${ev.dia_diem ? `<div>${ICO.pin}<span>${esc(ev.dia_diem)}</span></div>` : ''}
            ${ev.don_vi_ten ? `<div>${ICO.org}<span>${esc(ev.don_vi_ten)}</span></div>` : ''}
          </div>
          ${progressHtml(ev)}
          <div class="ev-foot">${left}${action}</div>
        </div>
      </article>`;
  }

  // ── Pagination ────────────────────────────────────
  function renderPagination(meta) {
    const totalPages = Math.ceil(meta.total / meta.limit);
    const pag = document.getElementById('pagination');
    if (totalPages <= 1) { pag.innerHTML = ''; return; }

    let html = `<button class="page-btn" onclick="ListPage.goPage(${state.page - 1})" ${state.page === 1 ? 'disabled' : ''} aria-label="Trang trước">‹</button>`;
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || Math.abs(i - state.page) <= 1) {
        html += `<button class="page-btn ${i === state.page ? 'active' : ''}" onclick="ListPage.goPage(${i})">${i}</button>`;
      } else if (Math.abs(i - state.page) === 2) {
        html += `<span class="page-gap">…</span>`;
      }
    }
    html += `<button class="page-btn" onclick="ListPage.goPage(${state.page + 1})" ${state.page === totalPages ? 'disabled' : ''} aria-label="Trang sau">›</button>`;
    pag.innerHTML = html;
  }

  // ── Public API ────────────────────────────────────
  window.ListPage = {
    init,
    load,
    setType(t) {
      state.type = t;
      state.page = 1;
      document.getElementById('section-title').textContent = t ? (TYPE_LABEL[t] || t) : 'Hoạt động mới nhất';
      App.go('/');
      load();
      if (t) scrollToEvents();
    },
    goPage(p) {
      state.page = p;
      load();
      scrollToEvents();
    },
    open: openDetail,
  };
})();
