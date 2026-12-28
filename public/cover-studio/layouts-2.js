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

  /* ═════════════════════════ 6. GRID ═════════════════════════ */
  C.registerLayout('grid', function (ctx, c) {
    const { p, o, text, label } = c;
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);

    if (o.style === 'spec') {
      // Project_1 Spec Sheet.
      for (let x = 60; x <= 940; x += 73.6) T.line(ctx, x, 110, x, 830, rgba(p.fg, 0.055), 1);
      drawLine(ctx, c, label.wordmark, { role: 'title', size: 31, x: 56, y: 64, color: p.fg, upper: true, tracking: -0.02 });
      drawLine(ctx, c, catalogNum(c, 1) + ' / SPEC', { role: 'meta', size: 20, x: 944, y: 64, color: p.fg, align: 'right', upper: true });
      T.line(ctx, 56, 102, 944, 102, p.fg, 2.5);

      // Artist plate.
      T.fillRR(ctx, 56, 128, 888, 286, 0, p.accent);
      drawLine(ctx, c, 'ARTIST /', { role: 'meta', size: 16, x: 84, y: 160, color: p.onAccent, tracking: 0.14, alpha: 0.8 });
      T.line(ctx, 770, 153, 916, 153, rgba(p.onAccent, 0.45), 1.2);
      T.circle(ctx, 916, 153, 5, p.onAccent);
      const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 832, boxH: 190, maxSize: 98, minSize: 28, maxLines: 2, lineHeight: 0.94, upper: true });
      drawBlock(ctx, c, art, { x: 84, y: 186, w: 832, color: p.onAccent, align: 'left' });

      // Lime index block.
      T.fillRR(ctx, 56, 434, 232, 396, 0, p.pop, p.fg, 3);
      drawLine(ctx, c, '01', { role: 'title', size: 112, x: 80, y: 540, color: p.fg, tracking: -0.06 });
      drawLine(ctx, c, 'BUILD / INDEX', { role: 'meta', size: 16, x: 80, y: 614, color: p.fg, upper: true, tracking: 0.08 });
      T.line(ctx, 80, 650, 264, 650, rgba(p.fg, 0.5), 1.5);
      T.barcode(ctx, 80, 724, 184, 44, p.fg, 27);
      drawLine(ctx, c, '3000 × 3000', { role: 'meta', size: 14, x: 80, y: 796, color: p.fg, tracking: 0.08, upper: true });

      // Title area.
      T.line(ctx, 326, 434, 944, 434, p.fg, 3);
      T.line(ctx, 944, 434, 944, 830, p.fg, 3);
      drawLine(ctx, c, 'RELEASE TITLE /', { role: 'meta', size: 16, x: 330, y: 464, color: p.accent, tracking: 0.1, upper: true });
      const title = fit(ctx, c, text.title, { role: 'title', boxW: 580, boxH: 304, maxSize: 102, minSize: 26, maxLines: 4, lineHeight: 0.97, upper: true });
      drawBlock(ctx, c, title, { x: 328, y: 494, w: 580, color: p.fg, align: 'left' });
      T.line(ctx, 56, 830, 944, 830, rgba(p.fg, 0.35), 1.5);

      T.line(ctx, 56, 846, 944, 846, p.fg, 2.5);
      const small = fit(ctx, c, text.small, { role: 'meta', boxW: 540, boxH: 72, maxSize: 20, minSize: 11, maxLines: 2, lineHeight: 1.2, upper: false });
      drawBlock(ctx, c, small, { x: 56, y: 860, w: 540, color: p.fg, alpha: 0.86 });
      drawLine(ctx, c, text.date, { role: 'artist', size: 23, x: 944, y: 876, color: p.accent, align: 'right', upper: true, tracking: 0.03, maxW: 320 });
      T.barcode(ctx, 714, 906, 230, 36, p.fg, 31);
      grainAuto(ctx, c, 0.04, 500, 101);
      return;
    }

    // 'brutal' — BS Grid Lock.
    drawLine(ctx, c, label.wordmark, { role: 'artist', size: 28, x: 44, y: 64, color: p.fg, tracking: 0.13, upper: true });
    drawLine(ctx, c, catalogNum(c, 1) + ' / GRID', { role: 'meta', size: 20, x: 956, y: 64, color: p.fg, align: 'right', upper: true });
    T.line(ctx, 44, 96, 956, 96, p.fg, 3);

    // Artist block.
    T.fillRR(ctx, 44, 120, 590, 300, 0, p.accent, p.fg, 5);
    drawLine(ctx, c, 'ARTIST', { role: 'meta', size: 15, x: 72, y: 148, color: p.onAccent, tracking: 0.16, alpha: 0.8 });
    const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 534, boxH: 212, maxSize: 108, minSize: 28, maxLines: 2, lineHeight: 0.94, upper: true });
    drawBlock(ctx, c, art, { x: 72, y: 180, w: 534, color: p.onAccent, align: 'left' });

    // Acid index block.
    T.fillRR(ctx, 646, 120, 310, 300, 0, p.pop, p.fg, 5);
    drawLine(ctx, c, 'BS / 001', { role: 'meta', size: 16, x: 670, y: 148, color: p.fg, tracking: 0.12, upper: true });
    T.asterisk(ctx, 806, 268, 92, p.fg, 20, 6);
    T.circle(ctx, 806, 268, 18, p.pop);

    // Black info block.
    T.fillRR(ctx, 44, 432, 310, 524, 0, p.surface, p.fg, 5);
    T.line(ctx, 72, 610, 326, 610, rgba(p.fg, 0.35), 1.5);
    const small = fit(ctx, c, text.small, { role: 'meta', boxW: 254, boxH: 146, maxSize: 26, minSize: 13, maxLines: 4, lineHeight: 1.16, upper: true });
    drawBlock(ctx, c, small, { x: 72, y: 464, w: 254, color: p.pop, alpha: 0.95 });
    drawLine(ctx, c, label.short.toUpperCase(), { role: 'title', size: 132, x: 72, y: 704, color: p.accent, tracking: -0.04, maxW: 254 });
    drawLine(ctx, c, text.date, { role: 'artist', size: 24, x: 72, y: 884, color: p.fg, upper: true, tracking: 0.06, maxW: 254 });
    T.circle(ctx, 316, 916, 7, p.pop);

    // Title block.
    T.fillRR(ctx, 366, 432, 590, 342, 0, p.bg, p.fg, 5);
    ctx.fillStyle = p.accent;
    ctx.fillRect(388, 452, 86, 9);
    const title = fit(ctx, c, text.title, { role: 'title', boxW: 542, boxH: 288, maxSize: 152, minSize: 32, maxLines: 3, lineHeight: 0.86, upper: true });
    drawBlock(ctx, c, title, { x: 390, y: 472, w: 542, color: p.fg, align: 'left' });

    // Black strip with barcode + tagline.
    T.fillRR(ctx, 366, 786, 590, 170, 0, p.surface, p.fg, 5);
    const tag = fit(ctx, c, label.tagline, { role: 'meta', boxW: 300, boxH: 88, maxSize: 18, minSize: 12, maxLines: 3, lineHeight: 1.18, upper: true });
    drawBlock(ctx, c, tag, { x: 392, y: 824, w: 300, color: p.pop });
    T.barcode(ctx, 734, 838, 194, 46, p.fg, 29);
    drawLine(ctx, c, 'SOFTMAP / 3000', { role: 'meta', size: 13, x: 928, y: 908, color: p.fg, align: 'right', tracking: 0.12, alpha: 0.75 });
    grainAuto(ctx, c, 0.05, 650, 107);
  });

  /* ═════════════════════════ 7. STRIPE ═════════════════════════ */
  C.registerLayout('stripe', function (ctx, c) {
    const { p, o, text, label } = c;
    const style = o.style || 'equalizer';
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);

    if (style === 'equalizer') {
      // BS Signal: a six-bar level meter.
      const heights = [338, 566, 448, 724, 258, 632];
      const cols = [p.accent, p.pop, p.fg, p.accent, p.pop, p.fg];
      T.line(ctx, 255, 104, 255, 940, rgba(p.fg, 0.2), 1.5);
      heights.forEach((h, i) => {
        const x = 44 + i * 34;
        const y = 938 - h;
        ctx.fillStyle = rgba(p.fg, 0.07);
        ctx.fillRect(x, 118, 23, 820);
        ctx.fillStyle = cols[i];
        ctx.fillRect(x, y, 23, h);
        for (let yy = 902; yy > y + 26; yy -= 52) {
          ctx.fillStyle = rgba(p.bg, 0.55);
          ctx.fillRect(x, yy, 23, 3);
        }
      });
      T.line(ctx, 44, 938, 250, 938, p.fg, 3);
      drawLine(ctx, c, label.wordmark, { role: 'artist', size: 30, x: 294, y: 64, color: p.fg, tracking: 0.13, upper: true });
      drawLine(ctx, c, catalogNum(c, 1) + ' / SIGNAL', { role: 'meta', size: 20, x: 936, y: 64, color: p.fg, align: 'right', upper: true });
      T.line(ctx, 294, 104, 936, 104, rgba(p.fg, 0.3), 1.5);
      const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 642, boxH: 80, maxSize: 74, minSize: 24, maxLines: 1, lineHeight: 1, upper: true });
      drawBlock(ctx, c, art, { x: 294, y: 158, w: 642, color: p.pop, align: 'left' });
      const title = fit(ctx, c, text.title, { role: 'title', boxW: 642, boxH: 502, maxSize: 184, minSize: 36, maxLines: 4, lineHeight: 0.86, upper: true });
      drawBlock(ctx, c, title, { x: 294, y: 266, w: 642, color: p.fg, align: 'left' });
      ctx.fillStyle = p.accent;
      ctx.fillRect(294, 790, 108, 10);
      const small = fit(ctx, c, text.small, { role: 'meta', boxW: 576, boxH: 60, maxSize: 23, minSize: 12, maxLines: 2, lineHeight: 1.14, upper: true });
      drawBlock(ctx, c, small, { x: 294, y: 824, w: 576, color: p.fg, alpha: 0.86 });
      drawLine(ctx, c, text.date, { role: 'artist', size: 28, x: 936, y: 912, color: p.accent, align: 'right', upper: true, tracking: 0.08, maxW: 320 });
      T.asterisk(ctx, 906, 842, 16, p.pop, 4, 4);
      grainAuto(ctx, c, 0.055, 650, 113);
      return;
    }

    if (style === 'spectrum') {
      const spectrum = label.spectrum || [p.accent, p.pop];
      const colW = 312;
      spectrum.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(688, (i * H) / spectrum.length, colW, H / spectrum.length + 1);
      });
      T.line(ctx, 688, 0, 688, 1000, p.fg, 4);
      // Prism lens on the colour column.
      T.circle(ctx, 838, 744, 126, null, p.fg, 5);
      T.circle(ctx, 838, 744, 94, null, p.fg, 3);
      T.circle(ctx, 838, 744, 58, null, rgba(p.fg, 0.8), 2);
      T.asterisk(ctx, 838, 744, 30, p.fg, 5, 4);
      // Small ink tag top of column.
      T.fillRR(ctx, 716, 42, 244, 48, 0, p.fg);
      drawLine(ctx, c, 'SPECTRUM / 001', { role: 'meta', size: 16, x: 838, y: 66, color: '#FFFFFF', align: 'center', tracking: 0.14, upper: true });

      drawLine(ctx, c, label.wordmark, { role: 'artist', size: 27, x: 64, y: 64, color: p.fg, tracking: 0.15, upper: true });
      T.line(ctx, 64, 102, 640, 102, rgba(p.fg, 0.3), 1.5);
      const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 584, boxH: 86, maxSize: 74, minSize: 24, maxLines: 2, lineHeight: 0.95, upper: true });
      drawBlock(ctx, c, art, { x: 64, y: 158, w: 584, color: p.accent, align: 'left' });
      const title = fit(ctx, c, text.title, { role: 'title', boxW: 584, boxH: 402, maxSize: 138, minSize: 32, maxLines: 4, lineHeight: 0.94, upper: true });
      drawBlock(ctx, c, title, { x: 64, y: 272, w: 584, color: p.fg, align: 'left' });
      const small = fit(ctx, c, text.small, { role: 'meta', boxW: 570, boxH: 62, maxSize: 23, minSize: 12, maxLines: 2, lineHeight: 1.16, upper: true });
      drawBlock(ctx, c, small, { x: 64, y: 704, w: 570, color: p.fg, alpha: 0.86 });
      drawLine(ctx, c, text.date, { role: 'artist', size: 27, x: 64, y: 816, color: p.fg, upper: true, tracking: 0.1, maxW: 560 });
      T.line(ctx, 64, 874, 640, 874, rgba(p.fg, 0.28), 1.5);
      T.barcode(ctx, 64, 900, 170, 40, p.fg, 53);
      drawLine(ctx, c, 'SPECTRUM PRESSING', { role: 'meta', size: 14, x: 640, y: 920, color: p.muted, align: 'right', upper: true, tracking: 0.14 });
      spectrum.forEach((col, i) => {
        T.circle(ctx, 66 + i * 24, 780, 7, col);
      });
      grainAuto(ctx, c, 0.04, 500, 127);
      return;
    }

    // 'hazard' — ADX Hard Groove.
    function hazardBand(y, h) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, y, W, h);
      ctx.clip();
      ctx.fillStyle = p.accent;
      ctx.fillRect(0, y, W, h);
      ctx.fillStyle = p.bg;
      const step = 78;
      for (let x = -200; x < 1200; x += step) {
        ctx.beginPath();
        ctx.moveTo(x + 56, y);
        ctx.lineTo(x + 56 + 38, y);
        ctx.lineTo(x + 56 + 38 - h, y + h);
        ctx.lineTo(x + 56 - h, y + h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    hazardBand(0, 150);
    T.fillRR(ctx, 0, 0, 492, 74, 0, p.onAccent);
    drawLine(ctx, c, label.wordmark, { role: 'artist', size: 28, x: 64, y: 37, color: p.fg, tracking: 0.12, upper: true });
    T.fillRR(ctx, 824, 0, 176, 74, 0, p.onAccent);
    drawLine(ctx, c, catalogNum(c, 1), { role: 'meta', size: 21, x: 912, y: 37, color: p.fg, align: 'center', tracking: 0.1, upper: true });

    drawLine(ctx, c, text.artist, { role: 'artist', size: 62, x: 64, y: 214, color: p.accent, upper: true, tracking: 0.06, maxW: 700 });
    const title = fit(ctx, c, text.title, { role: 'title', boxW: 872, boxH: 478, maxSize: 266, minSize: 42, maxLines: 4, lineHeight: 0.82, upper: true });
    drawBlock(ctx, c, title, { x: 64, y: 266, w: 872, color: p.fg, align: 'left' });
    ctx.fillStyle = p.accent;
    ctx.fillRect(64, 766, 872, 9);
    const small = fit(ctx, c, text.small, { role: 'meta', boxW: 600, boxH: 58, maxSize: 25, minSize: 12, maxLines: 2, lineHeight: 1.14, upper: true });
    drawBlock(ctx, c, small, { x: 64, y: 792, w: 600, color: p.fg, alpha: 0.86 });
    drawLine(ctx, c, text.date, { role: 'artist', size: 28, x: 936, y: 868, color: p.accent, align: 'right', upper: true, tracking: 0.08, maxW: 300 });
    // Small registration marks + hazard foot.
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? p.pop : p.fg;
      ctx.fillRect(64 + i * 22, 894, 22, 10);
    }
    drawLine(ctx, c, 'SIDE A / 33 RPM', { role: 'meta', size: 15, x: 936, y: 899, color: p.muted, align: 'right', tracking: 0.14, upper: true });
    hazardBand(936, 64);
    T.fillRR(ctx, 0, 936, 252, 64, 0, p.onAccent);
    drawLine(ctx, c, 'INDUSTRIAL SOUND', { role: 'meta', size: 17, x: 64, y: 968, color: p.fg, tracking: 0.13, upper: true });
    T.fillRR(ctx, 790, 936, 210, 64, 0, p.onAccent);
    drawLine(ctx, c, '3000²', { role: 'meta', size: 17, x: 895, y: 968, color: p.fg, align: 'center', tracking: 0.14, upper: true });
    grainAuto(ctx, c, 0.065, 800, 131);
  });

  /* ═════════════════════════ 8. SUNBURST ═════════════════════════ */
  C.registerLayout('burst', function (ctx, c) {
    const { p, text, label } = c;
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);
    const cx = 500, cy = 520, R = 438;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = p.pop;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 32; i += 2) {
      const a1 = (Math.PI * 2 * i) / 32 - Math.PI / 2;
      const a2 = (Math.PI * 2 * (i + 1)) / 32 - Math.PI / 2;
      T.polygon(ctx, [[cx, cy], [cx + Math.cos(a1) * 900, cy + Math.sin(a1) * 900], [cx + Math.cos(a2) * 900, cy + Math.sin(a2) * 900]], p.accent);
    }
    ctx.restore();
    T.ring(ctx, cx, cy, R, p.fg, 6, 1);
    T.ring(ctx, cx, cy, R + 14, p.accent, 2, 0.9);
    // A few floating stars in the cream corners.
    T.sparkle(ctx, 94, 250, 24, p.accent, 0.2);
    T.sparkle(ctx, 916, 246, 20, p.fg, -0.15);
    T.star(ctx, 920, 760, 17, p.accent, 5, 0.45, 0.3);

    // Top plum strip.
    ctx.fillStyle = p.surface;
    ctx.fillRect(0, 0, W, 112);
    drawLine(ctx, c, label.wordmark, { role: 'artist', size: 28, x: 64, y: 56, color: p.onAccent, tracking: 0.14, upper: true });
    drawLine(ctx, c, label.catalog + '-001', { role: 'meta', size: 21, x: 936, y: 56, color: p.onAccent, align: 'right', tracking: 0.1, upper: true });
    T.line(ctx, 64, 94, 936, 94, rgba(p.onAccent, 0.3), 1.2);

    // Cream title card with hard plum shadow.
    T.fillRR(ctx, 134, 300, 756, 452, 44, p.fg);
    T.fillRR(ctx, 120, 286, 756, 452, 44, p.bg, p.fg, 9);
    T.sparkle(ctx, 170, 334, 15, p.pop);
    T.sparkle(ctx, 826, 334, 15, p.pop);
    T.sparkle(ctx, 174, 690, 14, p.accent);
    T.sparkle(ctx, 822, 690, 14, p.accent);

    const cardTop = 286, cardBottom = 738;
    drawLine(ctx, c, text.artist, { role: 'artist', size: 44, x: 500, y: 342, color: p.fg, align: 'center', upper: true, tracking: 0.1, maxW: 610 });
    const titleTop = text.artist ? 390 : 332;
    const titleBottom = text.date ? 678 : 712;
    const title = fit(ctx, c, text.title, { role: 'title', boxW: 660, boxH: titleBottom - titleTop, maxSize: 122, minSize: 28, maxLines: 4, lineHeight: 0.9, upper: true });
    drawBlock(ctx, c, title, { x: 170, y: titleTop, w: 660, color: p.fg, align: 'center' });
    drawLine(ctx, c, text.date, { role: 'artist', size: 24, x: 500, y: 704, color: p.accent, align: 'center', upper: true, tracking: 0.11, maxW: 580 });

    // Bottom plum strip.
    ctx.fillStyle = p.surface;
    ctx.fillRect(0, 852, W, 148);
    T.line(ctx, 64, 852, 936, 852, p.accent, 5);
    const small = fit(ctx, c, text.small, { role: 'meta', boxW: 640, boxH: 70, maxSize: 25, minSize: 12, maxLines: 2, lineHeight: 1.16, upper: true });
    drawBlock(ctx, c, small, { x: 64, y: 880, w: 640, color: p.onAccent, alpha: 0.93 });
    T.circle(ctx, 878, 908, 24, p.pop);
    T.star(ctx, 878, 908, 14, p.fg, 5, 0.45, -0.2);
    drawLine(ctx, c, label.tagline, { role: 'meta', size: 15, x: 936, y: 960, color: p.onAccent, align: 'right', tracking: 0.13, alpha: 0.72, maxW: 350 });
    grainAuto(ctx, c, 0.05, 650, 137);
  });

  /* ═════════════════════════ 9. PETALS ═════════════════════════ */
  C.registerLayout('petals', function (ctx, c) {
    const { p, text, label } = c;
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);
    // Warm polka dots in the background.
    for (let y = 24; y < 1000; y += 38) {
      for (let x = 24 + ((y / 38) % 2 ? 19 : 0); x < 1000; x += 38) {
        T.circle(ctx, x, y, 4.2, rgba(p.pop, 0.55));
      }
    }
    T.circle(ctx, 82, 300, 148, p.pop);
    T.circle(ctx, 944, 760, 118, p.pop);
    T.ring(ctx, 82, 300, 170, p.accent, 3, 0.6);
    T.ring(ctx, 944, 760, 140, p.accent, 3, 0.6);

    drawLine(ctx, c, label.wordmark, { role: 'artist', size: 28, x: 64, y: 64, color: p.fg, tracking: 0.14, upper: true });
    drawLine(ctx, c, label.catalog + '-001', { role: 'meta', size: 21, x: 936, y: 64, color: p.fg, align: 'right', tracking: 0.1, upper: true });
    T.line(ctx, 64, 100, 936, 100, rgba(p.fg, 0.3), 1.5);

    // Layered retro flower.
    const cx = 500, cy = 318;
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * i) / 12);
      ctx.beginPath();
      ctx.ellipse(0, -118, 57, 101, 0, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? mix(p.accent, p.fg, 0.12) : p.accent;
      ctx.fill();
      ctx.restore();
    }
    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * i) / 12 + Math.PI / 12);
      ctx.beginPath();
      ctx.ellipse(0, -96, 41, 80, 0, 0, Math.PI * 2);
      ctx.fillStyle = p.pop;
      ctx.fill();
      ctx.restore();
    }
    T.circle(ctx, 0, 0, 82, p.fg);
    T.ring(ctx, 0, 0, 62, p.bg, 2, 0.7);
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 2 * i) / 10;
      T.circle(ctx, Math.cos(a) * 45, Math.sin(a) * 45, 5, p.onAccent);
    }
    T.circle(ctx, 0, 0, 21, p.accent);
    T.star(ctx, 0, 0, 13, p.bg, 5, 0.45, -0.2);
    ctx.restore();

    const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 700, boxH: 64, maxSize: 48, minSize: 20, maxLines: 1, lineHeight: 1, upper: true });
    drawBlock(ctx, c, art, { x: 150, y: 548, w: 700, color: p.accent, align: 'center' });
    const titleTop = text.artist ? 606 : 578;
    const titleBottom = text.small || text.date ? 846 : 878;
    const title = fit(ctx, c, text.title, { role: 'title', boxW: 840, boxH: titleBottom - titleTop, maxSize: 92, minSize: 26, maxLines: 3, lineHeight: 0.95, upper: true });
    drawBlock(ctx, c, title, { x: 80, y: titleTop, w: 840, color: p.fg, align: 'center' });
    T.line(ctx, 64, 862, 936, 862, rgba(p.fg, 0.3), 1.5);
    const small = fit(ctx, c, text.small, { role: 'meta', boxW: 560, boxH: 52, maxSize: 23, minSize: 12, maxLines: 2, lineHeight: 1.1, upper: true });
    drawBlock(ctx, c, small, { x: 64, y: 876, w: 560, color: p.fg, alpha: 0.86 });
    drawLine(ctx, c, text.date, { role: 'artist', size: 26, x: 936, y: 896, color: p.fg, align: 'right', upper: true, tracking: 0.08, maxW: 290 });
    // Checkerboard foot.
    for (let i = 0; i < 25; i++) {
      ctx.fillStyle = i % 2 ? p.pop : p.fg;
      ctx.fillRect(i * 40, 956, 40, 44);
    }
    grainAuto(ctx, c, 0.05, 600, 149);
  });

  /* ═════════════════════════ 10. PILL ═════════════════════════ */
  C.registerLayout('pill', function (ctx, c) {
    const { p, text, label } = c;
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);
    // Tiny confetti in the plum margins.
    [[70, 250, 7, p.accent], [930, 320, 6, p.pop], [88, 620, 5, p.pop], [912, 700, 7, p.accent], [70, 900, 6, p.pop], [932, 140, 5, p.accent], [930, 900, 6, p.pop]].forEach(([x, y, r, col]) => T.circle(ctx, x, y, r, col, null));

    // Stacked pills.
    T.fillRR(ctx, 180, 108, 640, 820, 320, p.pop);
    T.fillRR(ctx, 165, 126, 670, 810, 335, p.accent);
    T.fillRR(ctx, 150, 146, 700, 796, 350, p.surface);

    drawLine(ctx, c, label.wordmark, { role: 'artist', size: 26, x: 64, y: 52, color: p.fg, tracking: 0.16, upper: true });
    drawLine(ctx, c, label.catalog + '-001', { role: 'meta', size: 20, x: 936, y: 52, color: p.fg, align: 'right', tracking: 0.1, upper: true });

    // Small flower marks inside the cream pill.
    T.asterisk(ctx, 252, 392, 18, p.pop, 5, 4);
    T.asterisk(ctx, 748, 642, 18, p.accent, 5, 4);
    T.star(ctx, 500, 712, 10, p.accent, 5, 0.45, -0.2);

    const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 460, boxH: 74, maxSize: 43, minSize: 18, maxLines: 2, lineHeight: 0.94, upper: true });
    drawBlock(ctx, c, art, { x: 270, y: 236, w: 460, color: p.accent, align: 'center' });
    const title = fit(ctx, c, text.title, { role: 'title', boxW: 544, boxH: 372, maxSize: 108, minSize: 28, maxLines: 4, lineHeight: 0.93, upper: true });
    drawBlock(ctx, c, title, { x: 228, y: 324, w: 544, color: p.onAccent, align: 'center' });
    const small = fit(ctx, c, text.small, { role: 'meta', boxW: 404, boxH: 52, maxSize: 20, minSize: 11, maxLines: 2, lineHeight: 1.12, upper: true });
    drawBlock(ctx, c, small, { x: 298, y: 724, w: 404, color: p.onAccent, alpha: 0.9, align: 'center' });
    drawLine(ctx, c, text.date, { role: 'artist', size: 22, x: 500, y: 816, color: p.accent, align: 'center', upper: true, tracking: 0.1, maxW: 250 });
    drawLine(ctx, c, label.tagline, { role: 'meta', size: 15, x: 500, y: 974, color: p.fg, align: 'center', tracking: 0.14, alpha: 0.7, maxW: 680 });
    T.grain(ctx, p.fg, 0.045, 500, 157);
  });
})();
