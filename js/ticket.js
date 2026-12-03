/* Vé tham dự cho khách: QR điểm danh (nội dung = MSSV) + xuất ảnh PNG.
 * QR chứa MSSV thuần — trùng định dạng QR cá nhân của đoàn viên, quét bằng máy
 * điểm danh của cán bộ (doan-dtu-ui). Máy quét luôn chạy trong ngữ cảnh 1 sự kiện và
 * chỉ nhận MSSV có đăng ký ĐÃ DUYỆT cho đúng sự kiện đó. */
(function () {
  function makeQr(text) {
    const qr = qrcode(0, 'M');   // type 0 = tự chọn kích thước, mức sửa lỗi M
    qr.addData(String(text));
    qr.make();
    return qr;
  }

  // Vẽ QR lên context tại (x, y) trong ô vuông `size` px, có viền trắng (quiet zone)
  function drawQr(g, qr, x, y, size) {
    const n = qr.getModuleCount();
    const quiet = 2;
    const cell = Math.floor(size / (n + quiet * 2));
    const real = cell * (n + quiet * 2);
    const ox = x + Math.floor((size - real) / 2) + quiet * cell;
    const oy = y + Math.floor((size - real) / 2) + quiet * cell;
    g.fillStyle = '#fff';
    g.fillRect(x, y, size, size);
    g.fillStyle = '#061A4D';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) g.fillRect(ox + c * cell, oy + r * cell, cell, cell);
      }
    }
  }

  // Xuống dòng theo độ rộng, tối đa maxLines dòng (dòng cuối thêm "…")
  function wrap(g, text, maxW, maxLines) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (g.measureText(t).width <= maxW) cur = t;
      else { if (cur) lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) {
      lines.length = maxLines;
      let last = lines[maxLines - 1];
      while (last && g.measureText(last + '…').width > maxW) last = last.slice(0, -1);
      lines[maxLines - 1] = last + '…';
    }
    return lines;
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  const FONT_FAMILY = '"Be Vietnam Pro", "Segoe UI", Roboto, Arial, sans-serif';
  const font = (w, px) => `${w} ${px}px ${FONT_FAMILY}`;
  const WEEKDAY_FULL = ['CHỦ NHẬT', 'THỨ HAI', 'THỨ BA', 'THỨ TƯ', 'THỨ NĂM', 'THỨ SÁU', 'THỨ BẢY'];
  const pad2 = n => String(n).padStart(2, '0');

  // Ảnh cùng origin (hoặc có CORS) mới vẽ được mà không làm "bẩn" canvas → lỗi thì trả null
  function loadImage(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      // Ảnh /uploads được cache 1 năm; bản cache cũ (tải không CORS) sẽ làm request
      // crossOrigin lỗi → thêm tham số để tách khỏi bản cache đó (ảnh cục bộ assets/ giữ nguyên).
      img.src = /^(https?:)?\/\//.test(src) || src.startsWith('/')
        ? src + (src.includes('?') ? '&' : '?') + 'cors=1'
        : src;
    });
  }

  // Vẽ ảnh kiểu object-fit: cover vào khung (x, y, w, h)
  function drawCover(g, img, x, y, w, h) {
    const r = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const iw = img.naturalWidth * r, ih = img.naturalHeight * r;
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();   // không tràn sang panel bên cạnh
    g.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
    g.restore();
  }

  // Ảnh dự phòng khi sự kiện không có banner: gradient + mạng chấm "neural"
  function drawPlaceholder(g, x, y, w, h, seed) {
    const palettes = [['#19D3FF', '#1F7BFF', '#005BBB'], ['#765BFF', '#1F7BFF', '#0A47A9'],
                      ['#71FFE5', '#19D3FF', '#0A47A9'], ['#B8FF2C', '#19D3FF', '#1F7BFF']];
    let h0 = 0;
    for (const c of String(seed)) h0 = (h0 * 31 + c.charCodeAt(0)) >>> 0;
    const pal = palettes[h0 % palettes.length];
    const gr = g.createLinearGradient(x, y, x + w, y + h);
    gr.addColorStop(0, pal[0]); gr.addColorStop(.55, pal[1]); gr.addColorStop(1, pal[2]);
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
    let r = h0 || 1;
    const rnd = () => ((r = (r * 1103515245 + 12345) >>> 0) / 4294967296);
    const pts = Array.from({ length: 26 }, () => [x + rnd() * w, y + rnd() * h]);
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1.5;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < 150) {
          g.beginPath(); g.moveTo(...pts[i]); g.lineTo(...pts[j]); g.stroke();
        }
      }
    }
    g.fillStyle = 'rgba(255,255,255,.7)';
    for (const [px, py] of pts) { g.beginPath(); g.arc(px, py, 3.5, 0, Math.PI * 2); g.fill(); }
  }

  // ── Màu sắc ───────────────────────────────────────
  const hexToRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));      // t=0 → a, t=1 → b
  const rgb = (c, al = 1) => `rgba(${c[0]},${c[1]},${c[2]},${al})`;
  const WHITE = [255, 255, 255], NAVY = [6, 26, 77];

  // Màu chủ đạo của banner: trung bình các điểm ảnh "có màu" (bỏ gần trắng/đen/xám).
  // Canvas bị bẩn (ảnh khác origin) → getImageData ném lỗi → null.
  function dominantColor(img) {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 32;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, 32, 32);
      const d = g.getImageData(0, 0, 32, 32).data;
      let r = 0, gg = 0, b = 0, w = 0;
      for (let i = 0; i < d.length; i += 4) {
        const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
        const sat = mx ? (mx - mn) / mx : 0;
        if (mx < 40 || mn > 225 || sat < 0.18) continue;
        const wt = sat;                          // màu càng tươi càng có trọng số
        r += d[i] * wt; gg += d[i + 1] * wt; b += d[i + 2] * wt; w += wt;
      }
      return w ? [r / w, gg / w, b / w].map(Math.round) : null;
    } catch { return null; }
  }

  // Bảng màu của vé: accent theo loại sự kiện (3), tint theo banner (4)
  function makeTheme(ev, banner) {
    const accent = hexToRgb((Utils.TYPE_COLOR && Utils.TYPE_COLOR[ev.loai_su_kien]) || '#1F7BFF');
    const base = (banner && dominantColor(banner)) || accent;
    return {
      accent: rgb(accent),
      accentDeep: rgb(mix(accent, NAVY, 0.35)),     // ngày tháng: đậm hơn để đọc rõ trên nền sáng
      veil: mix(base, WHITE, 0.9),                  // trắng ngả nhẹ theo tông banner
      stub: rgb(mix(base, WHITE, 0.95)),
      bg: rgb(mix(base, [233, 239, 248], 0.85)),
    };
  }

  // Ảnh nền theo kiểu vé (khớp tỉ lệ khung): vé ngang (máy tính) → banner web ngang 12:5
  // (banner_web_url); vé dọc (điện thoại) → poster dọc (banner_url). Thiếu thì dùng ảnh còn lại.
  const pickImage = (ev, orientation) => orientation === 'portrait'
    ? (ev.banner_url || ev.banner_web_url)
    : (ev.banner_web_url || ev.banner_url);

  async function prepare(ev, orientation) {
    try { await document.fonts?.load(font(800, 40)); await document.fonts?.load(font(500, 20)); } catch { /* font hệ thống */ }
    const [banner, logo] = await Promise.all([
      loadImage(pickImage(ev, orientation)),
      loadImage('assets/logos/logodoanhoi3.png'),
    ]);
    return { banner, logo, theme: makeTheme(ev, banner) };
  }

  const fmtTime = (ev) => {
    const d = new Date(ev.bat_dau), e = ev.ket_thuc ? new Date(ev.ket_thuc) : null;
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}${e ? ` — ${pad2(e.getHours())}:${pad2(e.getMinutes())}` : ''}`;
  };

  function drawBadgeRL(g, ev, right, top, scale = 1) {
    if (!ev.diem_rl) return;
    g.font = font(800, 18 * scale);
    const t = `+${ev.diem_rl} ĐIỂM RL`;
    const tw = g.measureText(t).width + 32 * scale, th = 38 * scale;
    roundRect(g, right - tw, top, tw, th, th / 2);
    g.fillStyle = '#B8FF2C'; g.fill();
    g.fillStyle = '#061A4D';
    g.fillText(t, right - tw + 16 * scale, top + th * 0.66);
  }

  function drawLogoPill(g, logo, x, y, h) {
    if (!logo) return;
    const lw = logo.naturalWidth * (h / logo.naturalHeight);
    roundRect(g, x - h * 0.32, y - h * 0.18, lw + h * 0.64, h * 1.36, h * 0.68);
    g.fillStyle = 'rgba(255,255,255,.92)'; g.fill();
    g.drawImage(logo, x, y, lw, h);
  }

  // QR có khung màu accent
  function drawQrFramed(g, text, x, y, size, theme) {
    roundRect(g, x - 10, y - 10, size + 20, size + 20, 18);
    g.fillStyle = theme.accent; g.fill();
    roundRect(g, x - 4, y - 4, size + 8, size + 8, 13);
    g.fillStyle = '#fff'; g.fill();
    drawQr(g, makeQr(text), x, y, size);
  }

  // ── Vé NGANG 1600×640: [thông tin + ảnh nền] ┊ [cuống vé: QR] ──
  function drawLandscape(ev, info, { banner, logo, theme }) {
    const W = 1600, H = 640, M = 40;
    const X = M, Y = M, TW = W - 2 * M, TH = H - 2 * M, R = 26;
    const A = 600, AB = 1080, cutX = X + AB;

    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.fillStyle = theme.bg; g.fillRect(0, 0, W, H);

    g.save();
    g.shadowColor = 'rgba(6,26,77,.28)'; g.shadowBlur = 36; g.shadowOffsetY = 14;
    roundRect(g, X, Y, TW, TH, R); g.fillStyle = '#fff'; g.fill();
    g.restore();

    g.save();
    roundRect(g, X, Y, TW, TH, R); g.clip();
    if (banner) drawCover(g, banner, X, Y, AB, TH);
    else drawPlaceholder(g, X, Y, AB, TH, ev.id);
    const v = theme.veil;
    const veil = g.createLinearGradient(X, 0, X + AB, 0);
    veil.addColorStop(0, rgb(v, 1)); veil.addColorStop(0.40, rgb(v, .96)); veil.addColorStop(0.58, rgb(v, .78));
    veil.addColorStop(0.80, rgb(v, .28)); veil.addColorStop(1, rgb(v, 0));
    g.fillStyle = veil; g.fillRect(X, Y, AB, TH);
    g.fillStyle = theme.stub; g.fillRect(cutX, Y, X + TW - cutX, TH);
    g.restore();

    // Răng cưa dọc + khuyết trên/dưới
    g.fillStyle = theme.bg;
    for (let yy = Y + 34; yy < Y + TH - 24; yy += 22) { g.beginPath(); g.arc(cutX, yy, 6, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.arc(cutX, Y, 18, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(cutX, Y + TH, 18, 0, Math.PI * 2); g.fill();

    // Thông tin
    const ax = X + 52;
    let y = Y + 58;
    if (logo) { drawLogoPill(g, logo, ax, y, 44); y += 96; } else y += 20;
    g.fillStyle = theme.accent;
    g.fillRect(ax, y - 14, 28, 4);
    g.font = font(800, 18);
    g.fillText('V É   T H A M   D Ự', ax + 40, y);
    y += 50;
    g.fillStyle = '#061A4D';
    g.font = font(800, 40);
    for (const line of wrap(g, ev.ten, A - 104, 3)) { g.fillText(line, ax, y); y += 50; }

    const d = new Date(ev.bat_dau);
    let by = Y + TH - 150;
    const dd = `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}`;
    g.fillStyle = theme.accentDeep; g.font = font(800, 46); g.fillText(dd, ax, by);
    const dw = g.measureText(dd).width;
    g.fillStyle = '#7A8BAD'; g.font = font(600, 20); g.fillText(String(d.getFullYear()), ax + dw + 14, by);
    by += 36;
    g.fillStyle = '#102044'; g.font = font(700, 20);
    g.fillText(`${WEEKDAY_FULL[d.getDay()]}  ·  ${fmtTime(ev)}`, ax, by);
    if (ev.dia_diem) {
      by += 32;
      g.fillStyle = '#475A80'; g.font = font(500, 18);
      g.fillText('📍 ' + wrap(g, ev.dia_diem, A - 120, 1)[0], ax, by);
    }
    drawBadgeRL(g, ev, X + AB - 24, Y + 24);

    // Cuống vé
    const ccx = cutX + (X + TW - cutX) / 2, cw = X + TW - cutX - 88;
    g.textAlign = 'center';
    g.fillStyle = theme.accent; g.font = font(500, 22); g.fillText('ticket', ccx, Y + 56);
    g.fillStyle = '#061A4D'; g.font = font(900, 30); g.fillText('CHECK-IN', ccx, Y + 90);
    const qrSize = 236;
    drawQrFramed(g, info.ma_sv, ccx - qrSize / 2, Y + 118, qrSize, theme);
    g.fillStyle = '#102044'; g.font = font(800, 24);
    let ny = Y + 118 + qrSize + 48;
    for (const line of wrap(g, info.ho_ten, cw, 2)) { g.fillText(line, ccx, ny); ny += 30; }
    g.fillStyle = '#475A80'; g.font = font(600, 19); g.fillText(`MSSV  ${info.ma_sv}`, ccx, ny + 2);
    g.font = font(600, 15); g.fillStyle = '#7A8BAD';
    if (info.ma_ve) g.fillText(`Nº ${info.ma_ve}`, ccx, Y + TH - 54);
    g.fillText('Hiệu lực khi đăng ký được duyệt', ccx, Y + TH - 30);
    g.textAlign = 'left';
    return cv;
  }

  // ── Vé DỌC 1080×1920 (điện thoại): [ảnh + thông tin] ┄ [cuống vé: QR lớn] ──
  function drawPortrait(ev, info, { banner, logo, theme }) {
    const W = 1080, H = 1920, M = 60;
    const X = M, Y = M, TW = W - 2 * M, TH = H - 2 * M, R = 40;
    const cutY = Y + 980;                      // cuống vé cao 820px cho QR lớn

    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    g.fillStyle = theme.bg; g.fillRect(0, 0, W, H);

    g.save();
    g.shadowColor = 'rgba(6,26,77,.3)'; g.shadowBlur = 50; g.shadowOffsetY = 20;
    roundRect(g, X, Y, TW, TH, R); g.fillStyle = '#fff'; g.fill();
    g.restore();

    g.save();
    roundRect(g, X, Y, TW, TH, R); g.clip();
    if (banner) drawCover(g, banner, X, Y, TW, cutY - Y);
    else drawPlaceholder(g, X, Y, TW, cutY - Y, ev.id);
    // Phủ dọc: ảnh rõ ở trên → nền sáng ở vùng chữ phía dưới
    const v = theme.veil;
    const veil = g.createLinearGradient(0, Y, 0, cutY);
    veil.addColorStop(0, rgb(v, 0)); veil.addColorStop(0.26, rgb(v, .12)); veil.addColorStop(0.42, rgb(v, .8));
    veil.addColorStop(0.50, rgb(v, .97)); veil.addColorStop(1, rgb(v, 1));
    g.fillStyle = veil; g.fillRect(X, Y, TW, cutY - Y);
    g.fillStyle = theme.stub; g.fillRect(X, cutY, TW, Y + TH - cutY);
    g.restore();

    // Răng cưa ngang + khuyết trái/phải
    g.fillStyle = theme.bg;
    for (let xx = X + 50; xx < X + TW - 36; xx += 28) { g.beginPath(); g.arc(xx, cutY, 7, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.arc(X, cutY, 26, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(X + TW, cutY, 26, 0, Math.PI * 2); g.fill();

    const ax = X + 64;
    drawLogoPill(g, logo, ax, Y + 56, 58);
    drawBadgeRL(g, ev, X + TW - 48, Y + 52, 1.5);

    // Thông tin (neo từ dưới lên để luôn nằm trên vùng nền sáng)
    const d = new Date(ev.bat_dau);
    let y = Y + 500;
    g.fillStyle = theme.accent;
    g.fillRect(ax, y - 18, 40, 6);
    g.font = font(800, 26);
    g.fillText('V É   T H A M   D Ự', ax + 56, y);
    y += 74;
    g.fillStyle = '#061A4D';
    g.font = font(800, 58);
    for (const line of wrap(g, ev.ten, TW - 128, 3)) { g.fillText(line, ax, y); y += 70; }

    let by = cutY - 160;
    const dd = `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}`;
    g.fillStyle = theme.accentDeep; g.font = font(800, 76); g.fillText(dd, ax, by);
    const dw = g.measureText(dd).width;
    g.fillStyle = '#7A8BAD'; g.font = font(600, 30); g.fillText(String(d.getFullYear()), ax + dw + 20, by);
    by += 52;
    g.fillStyle = '#102044'; g.font = font(700, 30);
    g.fillText(`${WEEKDAY_FULL[d.getDay()]}  ·  ${fmtTime(ev)}`, ax, by);
    if (ev.dia_diem) {
      by += 46;
      g.fillStyle = '#475A80'; g.font = font(500, 27);
      g.fillText('📍 ' + wrap(g, ev.dia_diem, TW - 160, 1)[0], ax, by);
    }

    // Cuống vé — QR lớn để quét trực tiếp trên màn hình điện thoại
    const ccx = X + TW / 2;
    g.textAlign = 'center';
    g.fillStyle = theme.accent; g.font = font(800, 26);
    g.fillText('C H E C K - I N', ccx, cutY + 74);
    const qrSize = 430;
    drawQrFramed(g, info.ma_sv, ccx - qrSize / 2, cutY + 112, qrSize, theme);
    let ny = cutY + 112 + qrSize + 84;
    g.fillStyle = '#102044'; g.font = font(800, 38);
    for (const line of wrap(g, info.ho_ten, TW - 120, 1)) { g.fillText(line, ccx, ny); ny += 46; }
    g.fillStyle = '#475A80'; g.font = font(600, 29); g.fillText(`MSSV  ${info.ma_sv}`, ccx, ny + 4);
    g.font = font(600, 22); g.fillStyle = '#7A8BAD';
    const foot = [info.ma_ve ? `Nº ${info.ma_ve}` : null, 'Hiệu lực khi đăng ký được duyệt'].filter(Boolean).join('   ·   ');
    g.fillText(foot, ccx, Y + TH - 44);
    g.textAlign = 'left';
    return cv;
  }

  // Dựng vé; ảnh khác origin làm canvas "bẩn" → dựng lại không banner
  async function renderTicket(ev, info, orientation = 'landscape') {
    const draw = orientation === 'portrait' ? drawPortrait : drawLandscape;
    const res = await prepare(ev, orientation);
    let cv = draw(ev, info, res);
    try { cv.toDataURL(); } catch {
      cv = draw(ev, info, { ...res, banner: null, theme: makeTheme(ev, null) });
    }
    return cv;
  }

  const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const prefersPortrait = () => window.matchMedia('(max-width: 640px), (pointer: coarse) and (max-width: 900px)').matches;

  // Ảnh xem trước (data URL) để hiện trong popup
  async function preview(ev, info, orientation) {
    const cv = await renderTicket(ev, info, orientation);
    return cv.toDataURL('image/png');
  }

  // Tải vé. iOS Safari hay bỏ qua thuộc tính download → trả false để popup
  // hướng dẫn nhấn giữ ảnh vé đang hiển thị.
  async function download(ev, info, orientation) {
    if (isIOS()) return false;
    const cv = await renderTicket(ev, info, orientation);
    const suffix = orientation === 'portrait' ? '-doc' : '';
    const filename = `ve-${String(info.ma_sv).replace(/[^\w-]/g, '')}${suffix}.png`;
    await new Promise((resolve) => cv.toBlob((blob) => {
      if (!blob) { Utils.showToast('Không tạo được ảnh vé', 'error'); return resolve(); }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      Utils.showToast('Đã tải vé về máy', 'success');
      resolve();
    }, 'image/png'));
    return true;
  }

  window.Ticket = { preview, download, render: renderTicket, prefersPortrait };
})();
