/* Hình mạng nơ-ron động trong hero (canvas).
   - Tắt chuyển động khi người dùng bật prefers-reduced-motion (vẽ 1 khung tĩnh)
   - Tạm dừng khi hero khuất khỏi màn hình hoặc tab bị ẩn */
(function () {
  function start() {
    const cv = document.getElementById('neural');
    if (!cv || !cv.getContext) return;
    const ctx = cv.getContext('2d');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let W, H, nodes = [], edges = [], pulses = [];
    let visible = true, raf = 0;

    function build() {
      const dpr = Math.min(2, devicePixelRatio || 1);
      W = cv.clientWidth; H = cv.clientHeight;
      if (!W || !H) return;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const layers = W < 760 ? [3, 5, 5, 3] : [4, 6, 7, 6, 4];
      const cx = W * 0.5, span = Math.min(W * 0.62, 820), top = H * 0.18, h = H * 0.64;
      nodes = []; edges = [];
      layers.forEach((n, li) => {
        const x = cx - span / 2 + span * li / (layers.length - 1);
        for (let k = 0; k < n; k++) {
          const y = top + h * (k + 0.5) / n;
          nodes.push({ x, y, bx: x, by: y, l: li, ph: Math.random() * Math.PI * 2, r: li === Math.floor(layers.length / 2) ? 3.2 : 2.4 });
        }
      });
      nodes.forEach((a, i) => nodes.forEach((b, j) => { if (b.l === a.l + 1 && Math.random() < 0.62) edges.push([i, j]); }));
      pulses = Array.from({ length: W < 760 ? 10 : 22 }, newPulse);
    }

    function newPulse() {
      return { e: Math.floor(Math.random() * edges.length), t: Math.random(), v: 0.004 + Math.random() * 0.006, c: Math.random() < 0.5 ? '92,242,255' : '184,255,44' };
    }

    function frame(time) {
      if (!W || !edges.length) return;
      ctx.clearRect(0, 0, W, H);
      const tt = (time || 0) / 1000;
      nodes.forEach(n => { n.x = n.bx + Math.sin(tt * 0.6 + n.ph) * 6; n.y = n.by + Math.cos(tt * 0.5 + n.ph) * 6; });

      ctx.lineWidth = 1;
      edges.forEach(([i, j]) => {
        const a = nodes[i], b = nodes[j];
        const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        g.addColorStop(0, 'rgba(92,242,255,.16)');
        g.addColorStop(1, 'rgba(118,91,255,.12)');
        ctx.strokeStyle = g;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      });

      pulses.forEach((p, k) => {
        const [i, j] = edges[p.e] || edges[0];
        const a = nodes[i], b = nodes[j];
        const x = a.x + (b.x - a.x) * p.t, y = a.y + (b.y - a.y) * p.t;
        const rg = ctx.createRadialGradient(x, y, 0, x, y, 10);
        rg.addColorStop(0, `rgba(${p.c},.95)`); rg.addColorStop(1, `rgba(${p.c},0)`);
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
        if (!reduce) { p.t += p.v; if (p.t >= 1) pulses[k] = Object.assign(newPulse(), { t: 0 }); }
      });

      nodes.forEach(n => {
        const pulse = 0.55 + 0.45 * Math.sin(tt * 1.6 + n.ph);
        ctx.fillStyle = `rgba(92,242,255,${0.12 * pulse})`;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r * 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(214,228,255,${0.55 + 0.35 * pulse})`;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
      });
    }

    function loop(t) {
      frame(t);
      raf = (!reduce && visible && !document.hidden) ? requestAnimationFrame(loop) : 0;
    }
    function resume() { if (!raf && !reduce && visible && !document.hidden) raf = requestAnimationFrame(loop); }

    build(); frame(0); resume();

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; resume(); }).observe(cv);
    }
    document.addEventListener('visibilitychange', resume);
    let rt;
    addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => { build(); frame(performance.now()); }, 150);
    });
    window.NeuralBg = { rebuild() { build(); frame(performance.now()); resume(); } };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
