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

  /* ═════════════════════════ 16. CHROME / LIQUID GOLD ═════════════════════════ */
  C.registerLayout('chrome', function (ctx, c) {
    const { p, o, text, label } = c;
    const upper = o.upper !== false;
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = T.radial(ctx, 640, 420, 20, 668, 440, 620, [[0, rgba(p.pop, 0.4)], [0.4, rgba(p.surface, 0.34)], [1, rgba(p.bg, 0)]]);
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = T.linear(ctx, 0, 0, 0, 1000, [[0, rgba('#000000', 0.25)], [0.35, rgba('#000000', 0)], [0.75, rgba('#000000', 0)], [1, rgba('#000000', 0.5)]]);
    ctx.fillRect(0, 0, W, H);

    const cx = 666, cy = 432, R = 298, r = 154;
    // Soft drop shadow.
    T.circle(ctx, cx + 26, cy + 34, R + 10, rgba('#000000', 0.45));
    // Main gold torus.
    const body = T.radial(ctx, cx - 104, cy - 128, 8, cx, cy, R, [
      [0, '#FFF9E8'], [0.14, '#F5E1B4'], [0.32, p.accent], [0.48, '#A47A3E'],
      [0.62, '#E4BF77'], [0.78, '#765124'], [0.92, '#3B2410'], [1, '#24150A'],
    ]);
    T.circle(ctx, cx, cy, R, body);
    // Inner hole shows the dark stage again.
    const hole = T.radial(ctx, cx - 40, cy - 40, 10, cx, cy, r, [[0, mix(p.surface, '#000000', 0.25)], [0.65, p.bg], [1, '#050404']]);
    T.circle(ctx, cx, cy, r, hole);
    // Inner rim lights.
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 3, Math.PI * 0.96, Math.PI * 1.72);
    ctx.strokeStyle = rgba('#FFF9E8', 0.8);
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 3, -Math.PI * 0.08, Math.PI * 0.62);
    ctx.strokeStyle = rgba('#2A170A', 0.92);
    ctx.lineWidth = 9;
    ctx.stroke();
    // Outer chrome highlights.
    ctx.beginPath();
    ctx.arc(cx, cy, R - 34, Math.PI * 1.06, Math.PI * 1.58);
    ctx.strokeStyle = rgba('#FFFFFF', 0.72);
    ctx.lineWidth = 19;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 84, Math.PI * 1.12, Math.PI * 1.36);
    ctx.strokeStyle = rgba('#FFFFFF', 0.42);
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 20, Math.PI * 0.78, Math.PI * 1.02);
    ctx.strokeStyle = rgba(p.pop, 0.55);
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 12, Math.PI * 0.08, Math.PI * 0.38);
    ctx.strokeStyle = rgba(p.accent, 0.75);
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.restore();
    // Floating liquid-gold drops.
    const drop = T.radial(ctx, 845, 205, 3, 862, 226, 46, [[0, '#FFF9E8'], [0.35, p.accent], [0.72, '#8C652F'], [1, '#2C1A0B']]);
    T.circle(ctx, 862, 226, 43, drop);
    T.circle(ctx, 848, 211, 9, rgba('#FFFFFF', 0.75));
    const drop2 = T.radial(ctx, 878, 612, 2, 888, 624, 24, [[0, '#FFF9E8'], [0.4, p.accent], [1, '#3A2310']]);
    T.circle(ctx, 888, 624, 23, drop2);
    T.circle(ctx, 880, 615, 5, rgba('#FFFFFF', 0.7));

    [[128, 250, 10, 0.5], [574, 360, 17, 0.85], [770, 690, 12, 0.7], [880, 520, 8, 0.55], [248, 650, 8, 0.45], [934, 430, 6, 0.5]].forEach(([x, y, rr, a]) => T.sparkle(ctx, x, y, rr, p.accent, 0, a));

    drawLine(ctx, c, label.wordmark, { role: 'artist', size: 25, x: 64, y: 62, color: p.accent, tracking: 0.34, upper: true, maxW: 380 });
    drawLine(ctx, c, catalogNum(c, 1), { role: 'meta', size: 18, x: 936, y: 62, color: p.accent, align: 'right', tracking: 0.2, upper: true });
    T.line(ctx, 64, 100, 936, 100, rgba(p.accent, 0.42), 1.2);

    const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 560, boxH: 60, maxSize: 42, minSize: 18, maxLines: 2, lineHeight: 0.96, upper: true });
    drawBlock(ctx, c, art, { x: 64, y: 146, w: 560, color: p.fg, align: 'left' });
    const title = fit(ctx, c, text.title, { role: 'title', boxW: 598, boxH: 398, maxSize: 138, minSize: 34, maxLines: 4, lineHeight: 0.92, upper });
    drawBlock(ctx, c, title, { x: 64, y: 218, w: 598, color: p.fg, align: 'left', stroke: p.bg, strokeWidth: title ? Math.max(9, title.size * 0.085) : 9, mode: 'both' });

    const small = fit(ctx, c, text.small, { role: 'meta', boxW: 510, boxH: 60, maxSize: 22, minSize: 12, maxLines: 2, lineHeight: 1.14, upper: true });
    drawBlock(ctx, c, small, { x: 64, y: 728, w: 510, color: p.fg, alpha: 0.86 });
    drawLine(ctx, c, text.date, { role: 'artist', size: 25, x: 64, y: 848, color: p.accent, upper: true, tracking: 0.14, maxW: 560 });
    T.line(ctx, 64, 902, 936, 902, rgba(p.accent, 0.42), 1.2);
    drawLine(ctx, c, label.tagline, { role: 'meta', size: 14, x: 500, y: 936, color: p.accent, align: 'center', tracking: 0.28, alpha: 0.8, upper: true, maxW: 760 });
    T.sparkle(ctx, 64, 936, 9, p.accent);
    T.sparkle(ctx, 936, 936, 9, p.accent);
    grainAuto(ctx, c, 0.04, 550, 223);
  });

  /* ═════════════════════════ 17. TERMINAL / MONITOR / SIGNAL ═════════════════════════ */
  C.registerLayout('terminal', function (ctx, c) {
    const { p, o, text, label } = c;
    const style = o.style || 'monitor';
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);

    if (style === 'monitor') {
      // CRT scanlines + a faint ghost index.
      for (let y = 0; y < H; y += 7) T.line(ctx, 0, y, W, y, rgba(p.fg, 0.022), 1);
      drawLine(ctx, c, '01', { role: 'title', size: 220, x: 936, y: 540, color: rgba(p.fg, 0.045), align: 'right', tracking: -0.08 });

      // Window bar.
      T.circle(ctx, 64, 60, 9, p.accent);
      T.circle(ctx, 92, 60, 9, p.pop);
      T.circle(ctx, 120, 60, 9, p.fg);
      drawLine(ctx, c, 'PROJECT_1 // MASTER', { role: 'meta', size: 19, x: 148, y: 60, color: p.fg, tracking: 0.06, upper: true });
      drawLine(ctx, c, '3000 × 3000', { role: 'meta', size: 19, x: 936, y: 60, color: p.fg, align: 'right', tracking: 0.06 });

      T.fillRR(ctx, 40, 90, 920, 868, 0, null, p.accent, 2.5);
      // Status row.
      drawLine(ctx, c, 'FILE / RELEASE', { role: 'meta', size: 16, x: 68, y: 124, color: p.accent, tracking: 0.12, upper: true });
      drawLine(ctx, c, 'STATUS / READY', { role: 'meta', size: 16, x: 932, y: 124, color: p.muted, align: 'right', tracking: 0.12, upper: true });
      T.line(ctx, 68, 152, 932, 152, rgba(p.fg, 0.3), 1.2);

      const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 864, boxH: 64, maxSize: 50, minSize: 20, maxLines: 2, lineHeight: 0.96, upper: true });
      drawBlock(ctx, c, art, { x: 68, y: 180, w: 864, color: p.accent, align: 'left' });
      const title = fit(ctx, c, text.title, { role: 'title', boxW: 864, boxH: 320, maxSize: 144, minSize: 34, maxLines: 4, lineHeight: 0.93, upper: true });
      drawBlock(ctx, c, title, { x: 68, y: 274, w: 864, color: p.fg, align: 'left' });
      T.line(ctx, 68, 620, 932, 620, rgba(p.fg, 0.3), 1.2);

      const small = fit(ctx, c, text.small, { role: 'meta', boxW: 620, boxH: 110, maxSize: 26, minSize: 13, maxLines: 4, lineHeight: 1.32, upper: true });
      drawBlock(ctx, c, small, { x: 68, y: 642, w: 620, color: p.fg, alpha: 0.9 });
      drawLine(ctx, c, text.date, { role: 'artist', size: 28, x: 936, y: 672, color: p.accent, align: 'right', upper: true, tracking: 0.02, maxW: 280 });
      drawLine(ctx, c, 'OUT / 3000²', { role: 'meta', size: 18, x: 936, y: 716, color: p.pop, align: 'right', tracking: 0.06, upper: true });

      // Dashed divider.
      ctx.save();
      ctx.setLineDash([7, 7]);
      T.line(ctx, 68, 776, 932, 776, rgba(p.fg, 0.3), 1.5);
      ctx.restore();
      const rows = [
        ['>', 'ENGINE ........ CANVAS_2D / VECTOR'],
        ['>', 'SURFACE ....... 3000 × 3000 PNG'],
        ['>', 'COLOR ......... #C8FF00 / #5B7CFF'],
        ['>', 'TYPE .......... LOCAL WOFF2'],
      ];
      rows.forEach(([lead, body], i) => {
        const y = 812 + i * 34;
        drawLine(ctx, c, lead, { role: 'meta', size: 17, x: 72, y, color: p.accent, tracking: 0.04 });
        drawLine(ctx, c, body, { role: 'meta', size: 17, x: 100, y, color: p.fg, alpha: 0.74, tracking: 0.04 });
      });
      ctx.fillStyle = p.accent;
      ctx.fillRect(506, 906, 11, 17);
      T.barcode(ctx, 742, 846, 190, 46, p.accent, 83);
      drawLine(ctx, c, 'SOFTMAP // 0001', { role: 'meta', size: 14, x: 932, y: 916, color: p.muted, align: 'right', tracking: 0.12, upper: true });
      // Corner brackets.
      T.line(ctx, 40, 126, 40, 90, p.accent, 5);
      T.line(ctx, 40, 90, 76, 90, p.accent, 5);
      T.line(ctx, 960, 832, 960, 958, p.accent, 5);
      T.line(ctx, 960, 958, 924, 958, p.accent, 5);
      grainAuto(ctx, c, 0.035, 450, 227);
      return;
    }

    // 'signal' — KX Night Signal.
    for (let y = 112; y < 1000; y += 4) T.line(ctx, 0, y, W, y, rgba(p.accent, 0.025), 1);
    T.fillRR(ctx, 40, 32, 920, 920, 0, null, rgba(p.accent, 0.22), 1.5);
    drawLine(ctx, c, label.wordmark, { role: 'artist', size: 26, x: 64, y: 62, color: p.fg, tracking: 0.16, upper: true, maxW: 380 });
    T.fillRR(ctx, 690, 39, 106, 42, 21, p.pop);
    T.circle(ctx, 714, 60, 6, p.fg);
    drawLine(ctx, c, 'ON AIR', { role: 'meta', size: 16, x: 730, y: 60, color: p.bg, tracking: 0.14, upper: true });
    drawLine(ctx, c, label.catalog + '-001', { role: 'meta', size: 19, x: 936, y: 62, color: p.accent, align: 'right', tracking: 0.1, upper: true });

    // Waveform display.
    T.line(ctx, 64, 194, 936, 194, rgba(p.accent, 0.25), 1.2, [5, 6]);
    const bars = 72;
    for (let i = 0; i < bars; i++) {
      const t = i / (bars - 1);
      const env = 0.35 + 0.65 * Math.abs(Math.sin(t * Math.PI * 3.1 + 0.4));
      const h = 10 + env * (26 + 34 * Math.abs(Math.sin(i * 1.73 + 0.6) * Math.cos(i * 0.31)));
      const x = 64 + i * (872 / (bars - 1));
      ctx.fillStyle = i % 9 === 0 ? p.pop : i % 2 ? p.accent : rgba(p.accent, 0.55);
      ctx.fillRect(x - 2.4, 194 - h, 4.8, h * 2);
    }
    T.line(ctx, 64, 278, 936, 278, rgba(p.accent, 0.3), 1.2);

    const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 840, boxH: 52, maxSize: 40, minSize: 18, maxLines: 1, lineHeight: 1, upper: true });
    drawBlock(ctx, c, art, { x: 64, y: 306, w: 840, color: p.accent, align: 'left' });
    const titleTop = text.artist ? 372 : 310;
    const title = fit(ctx, c, text.title, { role: 'title', boxW: 872, boxH: 690 - titleTop, maxSize: 128, minSize: 34, maxLines: 4, lineHeight: 0.94, upper: true });
    drawBlock(ctx, c, title, { x: 64, y: titleTop, w: 872, color: p.fg, align: 'left' });

    const small = fit(ctx, c, text.small, { role: 'meta', boxW: 560, boxH: 64, maxSize: 23, minSize: 12, maxLines: 2, lineHeight: 1.14, upper: true });
    drawBlock(ctx, c, small, { x: 64, y: 722, w: 560, color: p.fg, alpha: 0.86 });
    drawLine(ctx, c, text.date, { role: 'artist', size: 26, x: 936, y: 744, color: p.pop, align: 'right', upper: true, tracking: 0.1, maxW: 300 });

    // Tuner ticks.
    T.line(ctx, 64, 812, 936, 812, rgba(p.accent, 0.42), 1.5);
    for (let i = 0; i <= 36; i++) {
      const x = 64 + i * (872 / 36);
      const h = i % 6 === 0 ? 20 : i % 3 === 0 ? 13 : 7;
      T.line(ctx, x, 812, x, 812 + h, rgba(p.accent, i % 6 === 0 ? 0.9 : 0.45), i % 6 === 0 ? 2 : 1.2);
    }
    const freqs = ['88.1', '92.5', '98.6', '104.3', '108.0'];
    freqs.forEach((f, i) => {
      const x = 64 + (i * 872) / 4;
      drawLine(ctx, c, f, { role: 'mono', size: 15, x, y: 852, color: i === 2 ? p.pop : p.muted, align: i === 0 ? 'left' : i === 4 ? 'right' : 'center', tracking: 0.08, upper: true });
    });

    // VU meter, status and barcode.
    for (let i = 0; i < 16; i++) {
      const h = 10 + Math.abs(Math.sin(i * 1.3 + 0.5)) * 32;
      ctx.fillStyle = i % 4 === 3 ? p.pop : p.accent;
      ctx.fillRect(64 + i * 13, 948 - h, 8, h);
    }
    drawLine(ctx, c, 'STEREO / 3000²', { role: 'mono', size: 17, x: 300, y: 930, color: p.muted, tracking: 0.12, upper: true });
    T.barcode(ctx, 726, 906, 208, 38, p.pop, 97);
    drawLine(ctx, c, label.catalog + ' / NIGHT SIGNAL', { role: 'mono', size: 14, x: 936, y: 966, color: p.muted, align: 'right', tracking: 0.14, upper: true });

    ctx.fillStyle = p.surface;
    ctx.fillRect(0, 982, 500, 18);
    ctx.fillStyle = p.accent;
    ctx.fillRect(500, 982, 320, 18);
    ctx.fillStyle = p.pop;
    ctx.fillRect(820, 982, 180, 18);
    grainAuto(ctx, c, 0.045, 550, 229);
  });

  /* ═════════════════════════ 18. KINETIC / NIGHT DRIVE ═════════════════════════ */
  C.registerLayout('kinetic', function (ctx, c) {
    const { p, text, label } = c;
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = T.radial(ctx, 170, 820, 20, 170, 820, 620, [[0, rgba(p.surface, 0.55)], [0.55, rgba(p.surface, 0.16)], [1, rgba(p.bg, 0)]]);
    ctx.fillRect(0, 0, W, H);
    // Horizon grid lines.
    for (let y = 660; y < 1000; y += 34) T.line(ctx, 0, y, W, y, rgba(p.accent, 0.07), 1);

    // Speedometer.
    const sx = 782, sy = 236, sr = 138;
    T.circle(ctx, sx, sy, sr, rgba(p.surface, 0.32));
    T.ring(ctx, sx, sy, sr, p.accent, 5);
    T.ring(ctx, sx, sy, sr - 42, rgba(p.accent, 0.35), 1.5);
    const a0 = 2.44, span = 4.55;
    for (let i = 0; i <= 14; i++) {
      const a = a0 + (span * i) / 14;
      const r1 = i % 2 ? sr - 22 : sr - 30;
      T.line(ctx, sx + Math.cos(a) * r1, sy + Math.sin(a) * r1, sx + Math.cos(a) * (sr - 8), sy + Math.sin(a) * (sr - 8), rgba(p.accent, i < 10 ? 0.85 : 1), i % 2 ? 2 : 3);
    }
    const na = a0 + span * 0.68;
    T.line(ctx, sx, sy, sx + Math.cos(na) * 96, sy + Math.sin(na) * 96, p.pop, 6);
    T.circle(ctx, sx, sy, 13, p.fg);
    T.circle(ctx, sx, sy, 5, p.bg);
    drawLine(ctx, c, '128', { role: 'mono', size: 18, x: sx + 4, y: sy + 66, color: p.accent, align: 'center', tracking: 0.08 });
    drawLine(ctx, c, 'BPM', { role: 'mono', size: 11, x: sx + 4, y: sy + 88, color: p.muted, align: 'center', tracking: 0.2 });

    // Speed bands across the lower canvas.
    T.polygon(ctx, [[-20, 724], [1020, 436], [1020, 520], [-20, 808]], rgba(p.surface, 0.6));
    T.polygon(ctx, [[-20, 760], [1020, 472], [1020, 486], [-20, 774]], p.accent);
    T.polygon(ctx, [[-20, 786], [1020, 498], [1020, 510], [-20, 798]], p.pop);
    T.polygon(ctx, [[-20, 828], [1020, 540], [1020, 592], [-20, 880]], rgba(p.accent, 0.16));
    ctx.fillStyle = T.linear(ctx, 0, 730, 0, 1000, [[0, rgba(p.bg, 0)], [0.35, rgba(p.bg, 0.8)], [1, rgba(p.bg, 0.96)]]);
    ctx.fillRect(0, 730, W, 270);

    drawLine(ctx, c, label.wordmark, { role: 'artist', size: 26, x: 64, y: 62, color: p.fg, tracking: 0.15, upper: true });
    drawLine(ctx, c, label.catalog + '-001', { role: 'meta', size: 20, x: 936, y: 62, color: p.accent, align: 'right', tracking: 0.1, upper: true });
    T.line(ctx, 64, 98, 612, 98, rgba(p.fg, 0.28), 1.5);

    const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 540, boxH: 58, maxSize: 48, minSize: 20, maxLines: 1, lineHeight: 1, upper: true });
    drawBlock(ctx, c, art, { x: 64, y: 152, w: 540, color: p.accent, align: 'left' });
    const title = fit(ctx, c, text.title, { role: 'title', boxW: 568, boxH: 400, maxSize: 132, minSize: 30, maxLines: 4, lineHeight: 0.94, upper: true });
    drawBlock(ctx, c, title, { x: 64, y: 246, w: 592, color: p.fg, align: 'left' });
    ctx.fillStyle = p.pop;
    ctx.fillRect(64, 682, 98, 8);

    const small = fit(ctx, c, text.small, { role: 'meta', boxW: 600, boxH: 58, maxSize: 22, minSize: 12, maxLines: 2, lineHeight: 1.14, upper: true });
    drawBlock(ctx, c, small, { x: 64, y: 804, w: 600, color: p.fg, alpha: 0.9 });
    drawLine(ctx, c, text.date, { role: 'artist', size: 27, x: 936, y: 890, color: p.accent, align: 'right', upper: true, tracking: 0.09, maxW: 300 });
    T.line(ctx, 64, 952, 936, 952, rgba(p.accent, 0.4), 1.5);
    for (let i = 0; i <= 54; i++) {
      const x = 64 + i * (872 / 54);
      const h = i % 9 === 0 ? 18 : 8;
      T.line(ctx, x, 952, x, 952 + h, rgba(p.accent, i % 9 === 0 ? 0.85 : 0.4), i % 9 === 0 ? 2 : 1.2);
    }
    drawLine(ctx, c, 'NIGHT DRIVE / 3000', { role: 'mono', size: 13, x: 64, y: 984, color: p.muted, tracking: 0.18, upper: true });
    drawLine(ctx, c, 'KX / 001', { role: 'mono', size: 13, x: 936, y: 984, color: p.muted, align: 'right', tracking: 0.18, upper: true });
    grainAuto(ctx, c, 0.045, 550, 233);
  });

  /* ═════════════════════════ 19. STENCIL STACK ═════════════════════════ */
  C.registerLayout('stencil', function (ctx, c) {
    const { p, text, label } = c;
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);
    // Concrete softness.
    T.circle(ctx, 70, 840, 260, rgba(p.fg, 0.028));
    T.circle(ctx, 920, 170, 280, rgba(p.fg, 0.03));
    T.circle(ctx, 520, 500, 380, rgba('#000000', 0.12));

    function hazard(y, h, stripe, base, step) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, y, W, h);
      ctx.clip();
      ctx.fillStyle = base;
      ctx.fillRect(0, y, W, h);
      ctx.fillStyle = stripe;
      const st = step || 56;
      for (let x = -200; x < 1220; x += st) {
        ctx.beginPath();
        ctx.moveTo(x + st * 0.5, y);
        ctx.lineTo(x + st * 0.5 + st * 0.36, y);
        ctx.lineTo(x + st * 0.5 + st * 0.36 - h, y + h);
        ctx.lineTo(x + st * 0.5 - h, y + h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    hazard(0, 34, p.bg, p.accent, 50);
    hazard(956, 44, p.bg, p.accent, 58);
    T.line(ctx, 0, 34, W, 34, p.onAccent, 3);
    T.line(ctx, 0, 956, W, 956, p.onAccent, 3);

    drawLine(ctx, c, label.wordmark, { role: 'artist', size: 29, x: 64, y: 76, color: p.fg, tracking: 0.12, upper: true, maxW: 500 });
    drawLine(ctx, c, catalogNum(c, 1) + ' / STENCIL', { role: 'meta', size: 20, x: 936, y: 76, color: p.accent, align: 'right', tracking: 0.1, upper: true });
    T.line(ctx, 64, 106, 936, 106, rgba(p.fg, 0.26), 1.5);

    const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 760, boxH: 54, maxSize: 48, minSize: 20, maxLines: 1, lineHeight: 1, upper: true });
    drawBlock(ctx, c, art, { x: 64, y: 128, w: 760, color: p.accent, align: 'left' });

    const title = fit(ctx, c, text.title, { role: 'title', boxW: 884, boxH: 586, maxSize: 322, minSize: 54, maxLines: 4, lineHeight: 0.82, upper: true });
    if (title) {
      drawBlock(ctx, c, title, { x: 64 + 9, y: 190 + 9, w: 884, color: p.accent, align: 'left' });
      drawBlock(ctx, c, title, { x: 64, y: 190, w: 884, color: p.fg, align: 'left' });
    }
    // Dashed registration line + small crosshair at the right edge.
    T.line(ctx, 64, 794, 936, 794, rgba(p.fg, 0.3), 1.5);
    T.line(ctx, 896, 770, 922, 770, p.accent, 2);
    T.line(ctx, 909, 757, 909, 783, p.accent, 2);

    const small = fit(ctx, c, text.small, { role: 'meta', boxW: 550, boxH: 64, maxSize: 23, minSize: 12, maxLines: 2, lineHeight: 1.14, upper: true });
    drawBlock(ctx, c, small, { x: 64, y: 814, w: 550, color: p.fg, alpha: 0.86 });
    drawLine(ctx, c, text.date, { role: 'artist', size: 28, x: 936, y: 842, color: p.accent, align: 'right', upper: true, tracking: 0.09, maxW: 300 });

    T.line(ctx, 64, 900, 936, 900, rgba(p.fg, 0.2), 1.2);
    drawLine(ctx, c, label.tagline, { role: 'meta', size: 15, x: 64, y: 928, color: p.muted, tracking: 0.14, upper: true, maxW: 470 });
    drawLine(ctx, c, 'SIDE A / 33 RPM', { role: 'meta', size: 15, x: 936, y: 928, color: p.muted, align: 'right', tracking: 0.14, upper: true });
    T.grain(ctx, p.fg, 0.075, 950, 239);
  });
})();
