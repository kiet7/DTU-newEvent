/* Các section trang chủ: thống kê, lịch 30 ngày, đơn vị tổ chức, top sinh viên */
(function () {
  const { esc, initials, gradFor, pad, dm, hm, WEEKDAY, ICO, getJSON } = Utils;

  const DAY = 864e5;

  // ── Thống kê + đơn vị ─────────────────────────────
  const STAT_DEFS = [
    { k: 'tong_su_kien',   l: y => `Sự kiện năm ${y}`, g: 'linear-gradient(135deg,#19D3FF,#1F7BFF)',
      i: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>' },
    { k: 'luot_dang_ky',   l: () => 'Lượt đăng ký', g: 'linear-gradient(135deg,#765BFF,#1F7BFF)',
      i: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/></svg>' },
    { k: 'luot_diem_danh', l: () => 'Lượt điểm danh', g: 'linear-gradient(135deg,#71FFE5,#19D3FF)',
      i: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>' },
    { k: 'so_don_vi',      l: () => 'Đơn vị tổ chức', g: 'linear-gradient(135deg,#B8FF2C,#19D3FF)',
      i: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"/></svg>' },
  ];

  async function loadStats() {
    const statsEl = document.getElementById('stats');
    const orgEl = document.getElementById('orgs');
    const year = new Date().getFullYear();
    statsEl.innerHTML = STAT_DEFS.map(s => statHtml(s, null, year)).join('');
    orgEl.innerHTML = Array.from({ length: 4 }, () => `<div class="skeleton" style="height:92px"></div>`).join('');

    try {
      const { data } = await getJSON('/thong-ke');
      statsEl.innerHTML = STAT_DEFS.map(s => statHtml(s, data[s.k], data.nam || year)).join('');
      observeCountUp(statsEl);
      document.getElementById('hm-live').textContent = data.dang_dien_ra ?? '–';
      document.getElementById('hm-soon').textContent = data.sap_dien_ra ?? '–';
      renderOrgs(data.don_vi || []);
    } catch {
      orgEl.innerHTML = `<div class="state-box" style="padding:30px">Không tải được danh sách đơn vị.</div>`;
    }
  }

  function statHtml(s, value, year) {
    const num = value == null ? '–' : `<b data-n="${+value}">0</b>`;
    return `<div class="stat"><div class="ic" style="background:${s.g}">${s.i}</div>
      <div>${value == null ? `<b>${num}</b>` : num}<span>${esc(s.l(year))}</span></div></div>`;
  }

  function observeCountUp(root) {
    const run = el => {
      const n = +el.dataset.n, t0 = performance.now(), dur = 1400;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = n.toLocaleString('vi-VN'); return; }
      const step = t => {
        const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(n * e).toLocaleString('vi-VN');
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if (!('IntersectionObserver' in window)) { root.querySelectorAll('[data-n]').forEach(run); return; }
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { root.querySelectorAll('[data-n]').forEach(run); io.disconnect(); }
    }), { threshold: 0.3 });
    io.observe(root);
  }

  function renderOrgs(orgs) {
    const el = document.getElementById('orgs');
    if (!orgs.length) {
      el.innerHTML = `<div class="state-box" style="padding:30px">Chưa có dữ liệu đơn vị.</div>`;
      return;
    }
    el.innerHTML = orgs.map(o => {
      const ab = (o.ten_viet_tat && o.ten_viet_tat.length <= 4) ? o.ten_viet_tat.toUpperCase() : initials(o.ten);
      return `
        <div class="org">
          <span class="av" style="background:${gradFor(o.id)}">${esc(ab)}</span>
          <span><b>${esc(o.ten)}</b>
            <small><span><strong>${o.so_su_kien}</strong> sự kiện</span><span><strong>${Number(o.luot_tham_gia).toLocaleString('vi-VN')}</strong> lượt tham gia</span></small>
          </span>
        </div>`;
    }).join('');
  }

  // ── Lịch 30 ngày tới ──────────────────────────────
  async function loadTimeline() {
    const el = document.getElementById('timeline');
    el.innerHTML = Array.from({ length: 4 }, () => `<div class="skeleton" style="height:220px"></div>`).join('');
    try {
      const [live, soon] = await Promise.all([
        getJSON('/su-kien?trang_thai=dang_dien_ra&limit=50&sort=asc'),
        getJSON('/su-kien?trang_thai=sap_dien_ra&limit=50&sort=asc'),
      ]);
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const t0 = today.getTime();
      const weeks = [0, 1, 2, 3].map(i => ({ i, from: new Date(t0 + i * 7 * DAY), to: new Date(t0 + (i * 7 + 6) * DAY), items: [] }));

      live.data.forEach(ev => weeks[0].items.push({ ev, at: new Date() , live: true }));
      soon.data.forEach(ev => {
        const at = new Date(ev.bat_dau);
        const w = Math.floor((at - t0) / (7 * DAY));
        if (w >= 0 && w < 4) weeks[w].items.push({ ev, at });
      });

      el.innerHTML = weeks.map(w => {
        const MAX = 6;
        const shown = w.items.slice(0, MAX);
        const more = w.items.length - shown.length;
        return `
          <div class="week ${w.i === 0 ? 'current' : ''}">
            <h4>${w.i === 0 ? 'Tuần này' : 'Tuần ' + (w.i + 1)}<em>${dm(w.from)} – ${dm(w.to)}</em></h4>
            ${shown.length ? `<ul class="tl">${shown.map(({ ev, at, live }) => `
              <li data-id="${esc(String(ev.id))}" tabindex="0">
                <time>${live ? 'Đang diễn ra' : `${WEEKDAY[at.getDay()]}, ${dm(at)} · ${hm(at)}`}</time>
                <b>${esc(ev.ten)}</b>
                ${ev.don_vi_ten ? `<small>${esc(ev.don_vi_ten)}</small>` : ''}
              </li>`).join('')}</ul>` : `<p class="tl-empty">Chưa có hoạt động.</p>`}
            ${more > 0 ? `<p class="tl-empty">+${more} hoạt động khác</p>` : ''}
          </div>`;
      }).join('');
    } catch {
      el.innerHTML = `<div class="state-box" style="padding:30px">Không tải được lịch hoạt động.</div>`;
    }
  }

  function bindTimeline() {
    const el = document.getElementById('timeline');
    const go = li => li && ListPage.open(li.dataset.id);
    el.addEventListener('click', e => go(e.target.closest('li[data-id]')));
    el.addEventListener('keydown', e => { if (e.key === 'Enter') go(e.target.closest('li[data-id]')); });
  }

  // ── Top sinh viên ─────────────────────────────────
  const topCache = {};
  async function loadTop(ky) {
    const podium = document.getElementById('podium');
    const ranks = document.getElementById('ranks');
    try {
      const rows = topCache[ky] || (topCache[ky] = (await getJSON(`/top-sinh-vien?ky=${ky}&limit=10`)).data);
      renderTop(rows);
    } catch {
      podium.innerHTML = '';
      ranks.innerHTML = `<li class="rank-empty" style="display:block">Không tải được bảng xếp hạng.</li>`;
    }
  }

  function renderTop(rows) {
    const podium = document.getElementById('podium');
    const ranks = document.getElementById('ranks');
    podium.innerHTML = [1, 0, 2].map(i => {
      const r = rows[i];
      if (!r) return `<div class="pod p${i + 1} empty"><div class="medal">${i + 1}</div><div class="ava">?</div><h4>Chưa có</h4><small>&nbsp;</small></div>`;
      return `
        <div class="pod p${i + 1}">
          <div class="medal">${i + 1}</div>
          <div class="ava">${esc(initials(r.ho_ten))}</div>
          <h4>${esc(r.ho_ten)}</h4>
          <small>${esc(r.don_vi_ten || '')}</small>
          <div><span class="pts grad-text">${r.tong_diem}</span><span class="pts-unit">điểm</span></div>
          <small>${r.so_hoat_dong} hoạt động</small>
        </div>`;
    }).join('');

    const rest = rows.slice(3);
    ranks.innerHTML = rest.length
      ? rest.map(r => `
          <li><span class="n">${r.hang}</span><span class="a">${esc(initials(r.ho_ten))}</span>
            <span><b>${esc(r.ho_ten)}</b><small>${esc(r.don_vi_ten || '')}</small></span>
            <span class="p">${r.tong_diem} đ<small>${r.so_hoat_dong} HĐ</small></span></li>`).join('')
      : `<li class="rank-empty" style="display:block">${rows.length ? 'Chưa có thêm sinh viên trong bảng xếp hạng.' : 'Chưa có dữ liệu điểm danh trong kỳ này.'}</li>`;
  }

  function bindTop() {
    const now = new Date();
    document.getElementById('tab-month').textContent = `Tháng ${pad(now.getMonth() + 1)}/${now.getFullYear()}`;
    document.getElementById('tab-year').textContent = `Năm ${now.getFullYear()}`;
    document.getElementById('top-tabs').addEventListener('click', e => {
      const b = e.target.closest('.tab');
      if (!b) return;
      document.querySelectorAll('#top-tabs .tab').forEach(x => x.classList.toggle('active', x === b));
      loadTop(b.dataset.ky);
    });
  }

  window.HomeSections = {
    init() {
      bindTimeline();
      bindTop();
      loadStats();
      loadTimeline();
      loadTop('month');
    },
  };
})();
