(function () {
  'use strict';
  const C = window.CoverCore;
  const T = C.makeTools();
  const { W, H, rgba, mix, rng, fit, drawBlock, fitLine, drawLine, rawWidth } = T;

  function luma(hex) {
    const h = String(hex).replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16);
    return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  }
  function grainAuto(ctx, c, alpha, count, seed) {
    T.grain(ctx, luma(c.p.bg) > 0.55 ? '#000000' : c.p.fg, alpha, count, seed);
  }
  const catalogNum = (c, n) => String(n).padStart(3, '0');
  const catCode = (c, suffix) => c.label.catalog + (suffix == null ? '-001' : '-' + suffix);

  /* ═════════════════════════ 11. APEX ═════════════════════════ */
  C.registerLayout('apex', function (ctx, c) {
    const { p, text, label } = c;
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = T.radial(ctx, 610, 560, 30, 610, 560, 720, [[0, rgba(p.pop, 0.55)], [0.55, rgba(p.surface, 0.45)], [1, rgba(p.bg, 0)]]);
    ctx.fillRect(0, 0, W, H);
    // Faint halo behind the peak.
    T.ring(ctx, 612, 558, 148, rgba(p.accent, 0.26), 1.5);
    T.ring(ctx, 612, 558, 172, rgba(p.accent, 0.14), 1.2);
    // Stars in the sky.
    [[134, 560, 7], [238, 492, 5], [828, 492, 6], [882, 592, 5], [126, 742, 5], [862, 720, 4]].forEach(([x, y, r], i) => {
      T.sparkle(ctx, x, y, r, p.accent, i * 0.3, 0.75 - i * 0.06);
    });

    drawLine(ctx, c, 'EST. 2026', { role: 'meta', size: 16, x: 64, y: 64, color: p.muted, tracking: 0.2, upper: true });
    drawLine(ctx, c, label.wordmark, { role: 'artist', size: 28, x: 500, y: 64, color: p.accent, align: 'center', tracking: 0.24, upper: true, maxW: 480 });
    drawLine(ctx, c, catalogNum(c, 1), { role: 'meta', size: 16, x: 936, y: 64, color: p.muted, align: 'right', tracking: 0.2, upper: true });
    T.line(ctx, 100, 100, 900, 100, rgba(p.accent, 0.38), 1.2);

    const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 700, boxH: 50, maxSize: 40, minSize: 18, maxLines: 1, lineHeight: 1, upper: true });
    drawBlock(ctx, c, art, { x: 150, y: 112, w: 700, color: p.fg, align: 'center' });
    const title = fit(ctx, c, text.title, { role: 'title', boxW: 830, boxH: 282, maxSize: 122, minSize: 32, maxLines: 3, lineHeight: 0.92, upper: true });
    drawBlock(ctx, c, title, { x: 85, y: 172, w: 830, color: p.fg, align: 'center' });

    // Rising sun.
    const sun = T.radial(ctx, 588, 524, 6, 612, 558, 116, [[0, '#F8E4B4'], [0.55, p.accent], [1, mix(p.accent, p.bg, 0.48)]]);
    T.circle(ctx, 612, 558, 112, sun);
    // Back ridge and main peak.
    T.polygon(ctx, [[58, 838], [388, 552], [552, 724], [670, 616], [942, 838]], p.surface, rgba(p.accent, 0.35), 2);
    const peak = T.linear(ctx, 0, 468, 0, 838, [[0, mix(p.pop, p.accent, 0.22)], [0.45, p.pop], [1, p.surface]]);
    T.polygon(ctx, [[190, 838], [532, 468], [858, 838]], peak, p.accent, 3);
    // Shadow face of the peak for depth.
    T.polygon(ctx, [[532, 468], [858, 838], [610, 838]], rgba(p.bg, 0.38));
    // Gold snow cap.
    T.polygon(ctx, [[468, 580], [532, 468], [598, 582], [563, 564], [536, 598], [508, 560]], p.accent);
    T.line(ctx, 60, 838, 940, 838, p.accent, 2);
    T.line(ctx, 160, 850, 840, 850, rgba(p.accent, 0.45), 1.2);

    const small = fit(ctx, c, text.small, { role: 'meta', boxW: 720, boxH: 54, maxSize: 21, minSize: 12, maxLines: 2, lineHeight: 1.16, upper: true });
    drawBlock(ctx, c, small, { x: 140, y: 870, w: 720, color: p.fg, alpha: 0.86, align: 'center' });
    drawLine(ctx, c, text.date, { role: 'artist', size: 23, x: 500, y: 948, color: p.accent, align: 'center', upper: true, tracking: 0.16, maxW: 640 });
    grainAuto(ctx, c, 0.045, 600, 163);
  });

  /* ═════════════════════════ 12. EDITORIAL ═════════════════════════ */
  C.registerLayout('editorial', function (ctx, c) {
    const { p, o, text, label } = c;
    const upper = o.upper !== false;
    const luxe = o.style === 'luxe';
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);

    if (luxe) {
      ctx.fillStyle = T.radial(ctx, 720, 290, 20, 720, 360, 640, [[0, rgba(p.pop, 0.46)], [0.5, rgba(p.pop, 0.14)], [1, rgba(p.bg, 0)]]);
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = T.linear(ctx, 0, 560, 0, 1000, [[0, rgba('#000000', 0)], [1, rgba('#000000', 0.55)]]);
      ctx.fillRect(0, 0, W, H);
      // Gilded monogram medallion.
      T.circle(ctx, 808, 262, 148, rgba(p.accent, 0.07));
      T.ring(ctx, 808, 262, 148, rgba(p.accent, 0.85), 1.8);
      T.ring(ctx, 808, 262, 135, rgba(p.accent, 0.45), 1);
      drawLine(ctx, c, 'L', { role: 'title', size: 232, x: 808, y: 268, color: p.accent, align: 'center', tracking: 0 });
      [[120, 676, 9, 0.35], [612, 182, 8, 0.45], [500, 760, 6, 0.35], [870, 630, 7, 0.3]].forEach(([x, y, r, a]) => T.sparkle(ctx, x, y, r, p.accent, 0, a));

      drawLine(ctx, c, label.wordmark, { role: 'artist', size: 24, x: 64, y: 62, color: p.accent, tracking: 0.3, upper: true });
      drawLine(ctx, c, 'THE VELVET ISSUE', { role: 'meta', size: 15, x: 500, y: 62, color: p.muted, align: 'center', tracking: 0.22, upper: true, maxW: 360 });
      drawLine(ctx, c, 'N° 001', { role: 'meta', size: 18, x: 936, y: 62, color: p.accent, align: 'right', tracking: 0.2, upper: true });
      T.line(ctx, 64, 98, 936, 98, rgba(p.accent, 0.45), 1.2);
      T.line(ctx, 64, 102, 156, 102, p.accent, 4);

      const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 620, boxH: 46, maxSize: 35, minSize: 18, maxLines: 1, lineHeight: 1, upper: true });
      drawBlock(ctx, c, art, { x: 64, y: 156, w: 620, color: p.fg, align: 'left' });
      const title = fit(ctx, c, text.title, { role: 'title', boxW: 704, boxH: 548, maxSize: 168, minSize: 38, maxLines: 4, lineHeight: 0.94, upper });
      drawBlock(ctx, c, title, { x: 64, y: 212, w: 704, color: p.fg, align: 'left' });

      T.line(ctx, 64, 822, 936, 822, rgba(p.accent, 0.42), 1.2);
      const small = fit(ctx, c, text.small, { role: 'meta', boxW: 430, boxH: 88, maxSize: 21, minSize: 12, maxLines: 3, lineHeight: 1.22, upper: true });
      drawBlock(ctx, c, small, { x: 64, y: 838, w: 430, color: p.fg, alpha: 0.86 });
      drawLine(ctx, c, text.date, { role: 'artist', size: 24, x: 536, y: 850, color: p.accent, upper: true, tracking: 0.12, maxW: 210 });
      const tag = fit(ctx, c, label.tagline, { role: 'meta', boxW: 190, boxH: 76, maxSize: 15, minSize: 11, maxLines: 3, lineHeight: 1.25, upper: true });
      drawBlock(ctx, c, tag, { x: 746, y: 840, w: 190, color: p.muted, align: 'right', alpha: 0.9 });
      T.line(ctx, 350, 956, 650, 956, rgba(p.accent, 0.45), 1);
      drawLine(ctx, c, 'LUXE FUNK · AFTER DARK', { role: 'meta', size: 13, x: 500, y: 972, color: p.muted, align: 'center', tracking: 0.24, alpha: 0.75 });
      grainAuto(ctx, c, 0.04, 550, 173);
      return;
    }

    // 'apex' — House Letter on warm ivory.
    T.circle(ctx, 812, 262, 170, p.surface);
    T.ring(ctx, 812, 262, 170, p.accent, 2.2);
    T.ring(ctx, 812, 262, 154, rgba(p.accent, 0.5), 1.2);
    drawLine(ctx, c, 'A', { role: 'title', size: 250, x: 812, y: 268, color: p.accent, align: 'center', tracking: 0 });
    [[110, 326, 8], [914, 520, 7], [842, 720, 6], [112, 700, 5]].forEach(([x, y, r]) => T.sparkle(ctx, x, y, r, p.accent, 0, 0.7));

    drawLine(ctx, c, label.wordmark, { role: 'artist', size: 24, x: 64, y: 62, color: p.fg, tracking: 0.22, upper: true });
    drawLine(ctx, c, 'THE HOUSE LETTER', { role: 'meta', size: 15, x: 500, y: 62, color: p.muted, align: 'center', tracking: 0.2, upper: true, maxW: 340 });
    drawLine(ctx, c, 'NO. 001', { role: 'meta', size: 17, x: 936, y: 62, color: p.fg, align: 'right', tracking: 0.18, upper: true });
    T.line(ctx, 64, 98, 936, 98, rgba(p.fg, 0.55), 1.5);
    T.line(ctx, 64, 102, 156, 102, p.accent, 4);

    const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 620, boxH: 44, maxSize: 34, minSize: 18, maxLines: 1, lineHeight: 1, upper: true });
    drawBlock(ctx, c, art, { x: 64, y: 156, w: 620, color: p.pop, align: 'left' });
    const title = fit(ctx, c, text.title, { role: 'title', boxW: 704, boxH: 548, maxSize: 164, minSize: 38, maxLines: 4, lineHeight: 0.94, upper });
    drawBlock(ctx, c, title, { x: 64, y: 212, w: 704, color: p.fg, align: 'left' });

    T.line(ctx, 64, 822, 936, 822, rgba(p.fg, 0.55), 1.5);
    const small = fit(ctx, c, text.small, { role: 'meta', boxW: 430, boxH: 88, maxSize: 21, minSize: 12, maxLines: 3, lineHeight: 1.22, upper: true });
    drawBlock(ctx, c, small, { x: 64, y: 838, w: 430, color: p.fg, alpha: 0.86 });
    drawLine(ctx, c, text.date, { role: 'artist', size: 24, x: 536, y: 850, color: p.pop, upper: true, tracking: 0.12, maxW: 210 });
    const tag = fit(ctx, c, label.tagline, { role: 'meta', boxW: 190, boxH: 76, maxSize: 15, minSize: 11, maxLines: 3, lineHeight: 1.25, upper: true });
    drawBlock(ctx, c, tag, { x: 746, y: 840, w: 190, color: p.muted, align: 'right' });
    T.diamond(ctx, 500, 966, 7, p.accent);
    T.line(ctx, 350, 966, 478, 966, rgba(p.accent, 0.6), 1.2);
    T.line(ctx, 522, 966, 650, 966, rgba(p.accent, 0.6), 1.2);
    grainAuto(ctx, c, 0.045, 600, 179);
  });

  /* ═════════════════════════ 13. RINGS / ORBIT / HALO / RADAR ═════════════════════════ */
  C.registerLayout('rings', function (ctx, c) {
    const { p, o, text, label } = c;
    const style = o.style || 'orbit';
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);

    if (style === 'orbit') {
      ctx.fillStyle = T.radial(ctx, 500, 650, 20, 500, 650, 580, [[0, rgba(p.pop, 0.62)], [0.55, rgba(p.surface, 0.45)], [1, rgba(p.bg, 0)]]);
      ctx.fillRect(0, 0, W, H);
      [[120, 180, 5], [886, 150, 6], [872, 840, 4], [124, 800, 5], [420, 120, 4], [640, 590, 4]].forEach(([x, y, r], i) => T.sparkle(ctx, x, y, r, p.accent, i * 0.3, 0.75));
      drawLine(ctx, c, 'ORBIT / 01', { role: 'meta', size: 16, x: 64, y: 64, color: p.muted, tracking: 0.18, upper: true });
      drawLine(ctx, c, label.wordmark, { role: 'artist', size: 27, x: 500, y: 64, color: p.accent, align: 'center', tracking: 0.24, upper: true, maxW: 440 });
      drawLine(ctx, c, catalogNum(c, 1), { role: 'meta', size: 16, x: 936, y: 64, color: p.muted, align: 'right', tracking: 0.18, upper: true });
      T.line(ctx, 150, 100, 850, 100, rgba(p.accent, 0.38), 1.2);

      const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 700, boxH: 52, maxSize: 40, minSize: 18, maxLines: 1, lineHeight: 1, upper: true });
      drawBlock(ctx, c, art, { x: 150, y: 118, w: 700, color: p.fg, align: 'center' });
      const title = fit(ctx, c, text.title, { role: 'title', boxW: 812, boxH: 300, maxSize: 122, minSize: 32, maxLines: 3, lineHeight: 0.93, upper: true });
      drawBlock(ctx, c, title, { x: 94, y: 178, w: 812, color: p.fg, align: 'center' });

      // Orbital system.
      const cx = 500, cy = 650;
      const orbits = [
        { rx: 392, ry: 92, rot: -0.38, col: p.accent, alpha: 0.65, lw: 1.8 },
        { rx: 304, ry: 66, rot: 0.2, col: p.accent, alpha: 0.85, lw: 2.2 },
        { rx: 416, ry: 58, rot: 0.42, col: p.pop, alpha: 0.7, lw: 2 },
        { rx: 240, ry: 102, rot: -0.72, col: p.accent, alpha: 0.55, lw: 1.6 },
      ];
      orbits.forEach((ob) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ob.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, ob.rx, ob.ry, 0, 0, Math.PI * 2);
        ctx.strokeStyle = rgba(ob.col, ob.alpha);
        ctx.lineWidth = ob.lw;
        ctx.stroke();
        ctx.restore();
      });
      // Planets on the orbits.
      function orbitPoint(ob, t) {
        const x = Math.cos(t) * ob.rx;
        const y = Math.sin(t) * ob.ry;
        return [cx + x * Math.cos(ob.rot) - y * Math.sin(ob.rot), cy + x * Math.sin(ob.rot) + y * Math.cos(ob.rot)];
      }
      [[0, 0.65, 9, p.accent], [1, 2.45, 8, p.fg], [2, 4.9, 7, p.pop], [3, 1.4, 5, p.accent]].forEach(([oi, t, r, col]) => {
        const [x, y] = orbitPoint(orbits[oi], t);
        T.circle(ctx, x, y, r, col);
        if (r > 7) T.ring(ctx, x, y, r + 6, rgba(col, 0.3), 1.2);
      });
      const sunGrad = T.radial(ctx, cx - 16, cy - 18, 4, cx, cy, 62, [[0, '#FFF2CF'], [0.5, p.accent], [1, mix(p.accent, p.bg, 0.5)]]);
      T.circle(ctx, cx, cy, 60, sunGrad);
      T.ring(ctx, cx, cy, 70, rgba(p.accent, 0.6), 1.5);

      const small = fit(ctx, c, text.small, { role: 'meta', boxW: 700, boxH: 54, maxSize: 21, minSize: 12, maxLines: 2, lineHeight: 1.14, upper: true });
      drawBlock(ctx, c, small, { x: 150, y: 842, w: 700, color: p.fg, alpha: 0.86, align: 'center' });
      T.line(ctx, 250, 906, 750, 906, rgba(p.accent, 0.35), 1.2);
      drawLine(ctx, c, text.date, { role: 'artist', size: 23, x: 500, y: 932, color: p.accent, align: 'center', upper: true, tracking: 0.16, maxW: 640 });
      grainAuto(ctx, c, 0.045, 600, 191);
      return;
    }

    if (style === 'halo') {
      const spectrum = label.spectrum || [p.accent, p.pop, p.surface];
      const cx = 726, cy = 470;
      const radii = [414, 352, 290, 228, 166, 104];
      // Outer guide rings.
      T.ring(ctx, cx, cy, 448, rgba(p.fg, 0.18), 1.2);
      T.ring(ctx, cx, cy, 470, rgba(p.fg, 0.1), 1.0);
      radii.forEach((r, i) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = spectrum[i % spectrum.length];
        ctx.lineWidth = 42;
        ctx.stroke();
      });
      // Small glossy highlights on each ring.
      radii.forEach((r, i) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r + 12, -2.5, -1.9);
        ctx.strokeStyle = rgba('#FFFFFF', 0.28);
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.stroke();
      });
      T.circle(ctx, cx, cy, 48, p.bg);
      T.ring(ctx, cx, cy, 48, p.fg, 2);
      T.sparkle(ctx, cx, cy, 18, p.fg);
      T.sparkle(ctx, 884, 148, 16, p.fg, 0.2, 0.9);
      T.sparkle(ctx, 618, 780, 12, p.fg, -0.1, 0.8);

      drawLine(ctx, c, label.wordmark, { role: 'artist', size: 26, x: 64, y: 64, color: p.fg, tracking: 0.16, upper: true, maxW: 380 });
      drawLine(ctx, c, label.catalog + '-001', { role: 'meta', size: 20, x: 600, y: 64, color: p.fg, align: 'right', tracking: 0.1, upper: true });
      T.line(ctx, 64, 100, 600, 100, rgba(p.fg, 0.3), 1.5);
      const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 520, boxH: 84, maxSize: 68, minSize: 22, maxLines: 2, lineHeight: 0.95, upper: true });
      drawBlock(ctx, c, art, { x: 64, y: 152, w: 520, color: p.accent, align: 'left', stroke: p.bg, strokeWidth: 9, mode: 'both' });
      const title = fit(ctx, c, text.title, { role: 'title', boxW: 522, boxH: 408, maxSize: 134, minSize: 32, maxLines: 4, lineHeight: 0.94, upper: true });
      drawBlock(ctx, c, title, { x: 64, y: 262, w: 522, color: p.fg, align: 'left', stroke: p.bg, strokeWidth: title ? Math.max(10, title.size * 0.085) : 10, mode: 'both' });
      const small = fit(ctx, c, text.small, { role: 'meta', boxW: 505, boxH: 62, maxSize: 22, minSize: 12, maxLines: 2, lineHeight: 1.15, upper: true });
      drawBlock(ctx, c, small, { x: 64, y: 702, w: 505, color: p.fg, alpha: 0.86 });
      drawLine(ctx, c, text.date, { role: 'artist', size: 26, x: 64, y: 818, color: p.fg, upper: true, tracking: 0.1, maxW: 520 });
      T.line(ctx, 64, 870, 600, 870, rgba(p.fg, 0.25), 1.2);
      drawLine(ctx, c, label.tagline, { role: 'meta', size: 15, x: 64, y: 918, color: p.muted, tracking: 0.14, upper: true, maxW: 520 });
      spectrum.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect((i * W) / spectrum.length, 972, W / spectrum.length, 28);
      });
      grainAuto(ctx, c, 0.04, 500, 193);
      return;
    }

    // 'radar' — KX Radar.
    const cx = 726, cy = 466;
    for (let y = 126; y < 900; y += 36) T.line(ctx, 0, y, 610, y, rgba(p.accent, 0.04), 1);
    T.ring(ctx, cx, cy, 448, rgba(p.accent, 0.25), 1.2, 1);
    ctx.save();
    ctx.setLineDash([4, 10]);
    T.ring(ctx, cx, cy, 410, rgba(p.accent, 0.45), 1.6);
    ctx.restore();
    [82, 164, 246, 328].forEach((r, i) => T.ring(ctx, cx, cy, r, rgba(p.accent, 0.32 + i * 0.09), 2));
    T.line(ctx, cx - 448, cy, cx + 448, cy, rgba(p.accent, 0.22), 1.5);
    T.line(ctx, cx, cy - 448, cx, cy + 448, rgba(p.accent, 0.22), 1.5);
    // Sweep trail.
    for (let i = 0; i < 18; i++) {
      const a1 = -1.05 + (0.98 * i) / 18;
      const a2 = -1.05 + (0.98 * (i + 1)) / 18;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 448, a1, a2);
      ctx.closePath();
      ctx.fillStyle = rgba(p.accent, 0.025 + i * 0.012);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(-0.07) * 448, cy + Math.sin(-0.07) * 448);
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 4;
    ctx.stroke();
    // Blips.
    [[822, 356, 14], [918, 568, 9], [624, 596, 11], [748, 712, 7]].forEach(([x, y, r], i) => {
      T.circle(ctx, x, y, r + 12, rgba(i % 2 ? p.accent : p.pop, 0.16));
      T.ring(ctx, x, y, r + 12, rgba(i % 2 ? p.accent : p.pop, 0.6), 1.5);
      T.circle(ctx, x, y, r * 0.45, i % 2 ? p.accent : p.pop);
    });
    T.circle(ctx, cx, cy, 14, p.accent);
    T.circle(ctx, cx, cy, 5, p.bg);

    drawLine(ctx, c, label.wordmark, { role: 'artist', size: 26, x: 64, y: 64, color: p.fg, tracking: 0.14, upper: true, maxW: 380 });
    drawLine(ctx, c, label.catalog + '-001', { role: 'meta', size: 20, x: 600, y: 64, color: p.accent, align: 'right', tracking: 0.1, upper: true });
    T.line(ctx, 64, 100, 600, 100, rgba(p.accent, 0.5), 1.5);
    drawLine(ctx, c, 'RADAR / LIVE', { role: 'mono', size: 16, x: 64, y: 128, color: p.accent, tracking: 0.14, upper: true });
    T.circle(ctx, 224, 128, 5, p.pop);
    const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 520, boxH: 58, maxSize: 48, minSize: 20, maxLines: 1, lineHeight: 1, upper: true });
    drawBlock(ctx, c, art, { x: 64, y: 162, w: 520, color: p.pop, align: 'left', stroke: p.bg, strokeWidth: 8, mode: 'both' });
    const title = fit(ctx, c, text.title, { role: 'title', boxW: 526, boxH: 394, maxSize: 122, minSize: 30, maxLines: 4, lineHeight: 0.94, upper: true });
    drawBlock(ctx, c, title, { x: 64, y: 244, w: 526, color: p.fg, align: 'left', stroke: p.bg, strokeWidth: title ? Math.max(9, title.size * 0.085) : 9, mode: 'both' });
    const small = fit(ctx, c, text.small, { role: 'meta', boxW: 505, boxH: 64, maxSize: 22, minSize: 12, maxLines: 2, lineHeight: 1.15, upper: true });
    drawBlock(ctx, c, small, { x: 64, y: 678, w: 505, color: p.fg, alpha: 0.86 });
    drawLine(ctx, c, text.date, { role: 'artist', size: 25, x: 64, y: 790, color: p.accent, upper: true, tracking: 0.1, maxW: 520 });

    // Telemetry strip.
    T.line(ctx, 64, 862, 936, 862, rgba(p.accent, 0.4), 1.5);
    for (let i = 0; i <= 36; i++) {
      const x = 64 + i * 24.22;
      const h = i % 6 === 0 ? 20 : i % 3 === 0 ? 13 : 7;
      T.line(ctx, x, 862, x, 862 + h, rgba(p.accent, i % 6 === 0 ? 0.85 : 0.45), i % 6 === 0 ? 2 : 1.2);
    }
    drawLine(ctx, c, 'FM 98.6 / STEREO', { role: 'mono', size: 17, x: 64, y: 922, color: p.accent, tracking: 0.12, upper: true });
    drawLine(ctx, c, 'SIGNAL LOCK', { role: 'mono', size: 17, x: 936, y: 922, color: p.muted, align: 'right', tracking: 0.12, upper: true });
    ctx.fillStyle = p.surface;
    ctx.fillRect(0, 980, 560, 20);
    ctx.fillStyle = p.accent;
    ctx.fillRect(560, 980, 280, 20);
    ctx.fillStyle = p.pop;
    ctx.fillRect(840, 980, 160, 20);
    grainAuto(ctx, c, 0.045, 600, 197);
  });

  /* ═════════════════════════ 14. PRISM (REFRACTION) ═════════════════════════ */
  C.registerLayout('prism', function (ctx, c) {
    const { p, text, label } = c;
    const spectrum = label.spectrum || [p.accent, p.pop, p.fg];
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);
    // Dot grid in the top band.
    for (let y = 128; y < 490; y += 28) {
      for (let x = 24; x < 1000; x += 28) T.circle(ctx, x, y, 1.5, rgba(p.fg, 0.13));
    }
    T.ring(ctx, 128, 420, 62, rgba(p.accent, 0.4), 2);
    T.ring(ctx, 128, 420, 38, rgba(p.pop, 0.5), 2);
    T.circle(ctx, 914, 704, 8, p.pop);

    // Outgoing spectrum fan.
    const ox = 528, oy = 294;
    const ends = [112, 170, 228, 286, 344, 402, 460];
    spectrum.forEach((col, i) => {
      T.polygon(ctx, [[ox, oy], [1000, ends[i]], [1000, ends[i + 1]]], col);
    });
    // Thin gaps between beams.
    for (let i = 1; i < ends.length - 1; i++) {
      T.line(ctx, ox, oy, 1000, ends[i], rgba(p.bg, 0.35), 2);
    }
    // Soft fade on the fan.
    ctx.fillStyle = T.linear(ctx, 560, 0, 1000, 0, [[0, rgba(p.bg, 0.18)], [1, rgba(p.bg, 0)]]);
    ctx.fillRect(528, 100, 472, 380);
    // Incoming white beam.
    T.polygon(ctx, [[0, 302], [0, 276], [500, 262], [510, 288]], rgba(p.fg, 0.88));
    ctx.save();
    ctx.shadowColor = p.fg;
    ctx.shadowBlur = 22;
    T.line(ctx, 0, 289, 504, 275, rgba(p.fg, 0.5), 3);
    ctx.restore();

    // Glass prism.
    const A = [402, 170], B = [642, 170], C = [522, 352];
    T.polygon(ctx, [A, B, C], rgba(p.surface, 0.86), p.fg, 5);
    T.line(ctx, A[0] + 14, A[1] + 12, C[0], C[1] - 14, rgba(p.fg, 0.28), 2);
    T.line(ctx, B[0] - 14, B[1] + 12, A[0] + 20, A[1] + 12, rgba(p.fg, 0.2), 2);
    T.line(ctx, 522, 206, 522, 300, rgba(p.accent, 0.55), 2);
    T.asterisk(ctx, 392, 244, 11, p.fg, 3, 4);
    T.sparkle(ctx, 654, 136, 15, p.fg, 0.1);
    T.sparkle(ctx, 708, 196, 8, p.fg, 0.2, 0.8);

    drawLine(ctx, c, label.wordmark, { role: 'artist', size: 26, x: 64, y: 62, color: p.fg, tracking: 0.18, upper: true });
    drawLine(ctx, c, label.catalog + '-001', { role: 'meta', size: 20, x: 936, y: 62, color: p.fg, align: 'right', tracking: 0.1, upper: true });
    T.line(ctx, 64, 96, 340, 96, rgba(p.fg, 0.3), 1.5);

    const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 820, boxH: 66, maxSize: 56, minSize: 20, maxLines: 1, lineHeight: 1, upper: true });
    drawBlock(ctx, c, art, { x: 64, y: 528, w: 820, color: p.accent, align: 'left' });
    const title = fit(ctx, c, text.title, { role: 'title', boxW: 872, boxH: 268, maxSize: 128, minSize: 32, maxLines: 3, lineHeight: 0.95, upper: true });
    drawBlock(ctx, c, title, { x: 64, y: 598, w: 872, color: p.fg, align: 'left' });
    T.line(ctx, 64, 882, 936, 882, rgba(p.fg, 0.26), 1.5);
    const small = fit(ctx, c, text.small, { role: 'meta', boxW: 545, boxH: 58, maxSize: 22, minSize: 12, maxLines: 2, lineHeight: 1.14, upper: true });
    drawBlock(ctx, c, small, { x: 64, y: 898, w: 545, color: p.fg, alpha: 0.86 });
    drawLine(ctx, c, text.date, { role: 'artist', size: 26, x: 936, y: 922, color: p.accent, align: 'right', upper: true, tracking: 0.1, maxW: 300 });
    spectrum.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect((i * W) / spectrum.length, 978, W / spectrum.length, 22);
    });
    grainAuto(ctx, c, 0.04, 500, 199);
  });

  /* ═════════════════════════ 15. ARCHES ═════════════════════════ */
  C.registerLayout('arches', function (ctx, c) {
    const { p, text, label } = c;
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);
    const cx = 500, baseY = 860;

    // Glow behind the crown.
    ctx.fillStyle = T.radial(ctx, 500, 380, 20, 500, 430, 460, [[0, rgba(p.accent, 0.3)], [0.6, rgba(p.pop, 0.12)], [1, rgba(p.bg, 0)]]);
    ctx.fillRect(0, 0, W, H);
    // Deco sun rays outside the big arch.
    for (let i = 0; i < 25; i++) {
      const a = Math.PI + (Math.PI * i) / 24;
      const r1 = 528;
      const r2 = i % 2 ? 660 : 760;
      T.line(ctx, cx + Math.cos(a) * r1, baseY + Math.sin(a) * r1, cx + Math.cos(a) * r2, baseY + Math.sin(a) * r2, rgba(p.accent, i % 2 ? 0.26 : 0.14), i % 2 ? 1.5 : 2.5);
    }

    function arch(r, fill, stroke, lw) {
      ctx.beginPath();
      ctx.moveTo(cx - r, 1000);
      ctx.lineTo(cx - r, baseY);
      ctx.arc(cx, baseY, r, Math.PI, Math.PI * 2);
      ctx.lineTo(cx + r, 1000);
      ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw || 2;
        ctx.stroke();
      }
    }
    arch(522, T.linear(ctx, 0, 338, 0, 1000, [[0, '#4C331C'], [0.35, '#2A1B12'], [1, '#090706']]), p.accent, 5);
    arch(486, '#130D0B', rgba(p.accent, 0.75), 1.5);
    arch(462, T.linear(ctx, 0, 398, 0, 1000, [[0, mix(p.pop, '#000000', 0.55)], [1, '#120A0D']]), p.accent, 2);
    arch(422, '#221410', rgba(p.accent, 0.6), 1.2);
    arch(380, T.linear(ctx, 0, 480, 0, 1000, [[0, '#33201A'], [1, '#100B09']]), p.accent, 2);
    arch(334, T.linear(ctx, 0, 526, 0, 1000, [[0, '#0A0807'], [1, '#040404']]), p.accent, 5);
    T.ring(ctx, cx, baseY, 320, rgba(p.accent, 0.45), 1.2);
    // Column accents.
    T.line(ctx, cx - 334, 860, cx - 334, 1000, p.accent, 2.5);
    T.line(ctx, cx + 334, 860, cx + 334, 1000, p.accent, 2.5);
    T.line(ctx, cx - 380, 900, cx - 380, 1000, rgba(p.accent, 0.4), 1.5);
    T.line(ctx, cx + 380, 900, cx + 380, 1000, rgba(p.accent, 0.4), 1.5);

    // Keystone + sparkles.
    T.diamond(ctx, 500, 510, 12, p.accent, p.bg, 2);
    T.sparkle(ctx, 500, 556, 10, p.accent);
    [[116, 246, 11, 0.75], [884, 280, 9, 0.7], [162, 128, 6, 0.5], [842, 158, 11, 0.65], [388, 82, 6, 0.45], [616, 86, 7, 0.5]].forEach(([x, y, r, a]) => T.sparkle(ctx, x, y, r, p.accent, 0, a));

    drawLine(ctx, c, 'N° 001', { role: 'meta', size: 17, x: 64, y: 62, color: p.accent, tracking: 0.2, upper: true });
    drawLine(ctx, c, label.wordmark, { role: 'artist', size: 28, x: 500, y: 62, color: p.accent, align: 'center', tracking: 0.32, upper: true, maxW: 480 });
    drawLine(ctx, c, catCode(c), { role: 'meta', size: 17, x: 936, y: 62, color: p.accent, align: 'right', tracking: 0.2, upper: true });

    const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 650, boxH: 46, maxSize: 34, minSize: 17, maxLines: 1, lineHeight: 1, upper: true });
    drawBlock(ctx, c, art, { x: 175, y: 124, w: 650, color: p.fg, align: 'center' });

    const title = fit(ctx, c, text.title, { role: 'title', boxW: 366, boxH: 188, maxSize: 90, minSize: 24, maxLines: 4, lineHeight: 0.92, upper: true });
    drawBlock(ctx, c, title, { x: 317, y: 600, w: 366, color: p.fg, align: 'center' });
    const small = fit(ctx, c, text.small, { role: 'meta', boxW: 340, boxH: 46, maxSize: 18, minSize: 10, maxLines: 2, lineHeight: 1.1, upper: true });
    drawBlock(ctx, c, small, { x: 330, y: 800, w: 340, color: p.fg, alpha: 0.86, align: 'center' });
    drawLine(ctx, c, text.date, { role: 'artist', size: 22, x: 500, y: 880, color: p.accent, align: 'center', upper: true, tracking: 0.14, maxW: 340 });
    drawLine(ctx, c, label.tagline, { role: 'meta', size: 13, x: 500, y: 974, color: p.accent, align: 'center', tracking: 0.26, alpha: 0.65, maxW: 560 });

    ctx.fillStyle = T.linear(ctx, 0, 0, 0, 1000, [[0, rgba('#000000', 0)], [0.65, rgba('#000000', 0.05)], [1, rgba('#000000', 0.42)]]);
    ctx.fillRect(0, 0, W, H);
    T.grain(ctx, p.fg, 0.04, 600, 211);
  });
})();
