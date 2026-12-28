/* Layout engines for Softmap Cover Studio. All coordinates use a 1000 × 1000 grid. */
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
  function catCode(c, suffix) {
    return c.label.catalog + (suffix == null ? '-001' : '-' + suffix);
  }
  const catalogNum = (c, n) => String(n).padStart(3, '0');

  /* ═════════════════════════ 1. STACK ═════════════════════════ */
  C.registerLayout('stack', function (ctx, c) {
    const { p, o, text, label } = c;
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);

    if (o.deco === 'funk') {
      // Big red sun, gold rings and a halftone corner.
      T.circle(ctx, 792, 248, 268, p.accent);
      T.ring(ctx, 792, 248, 300, p.pop, 3, 0.9);
      T.ring(ctx, 792, 248, 198, p.pop, 3, 0.6);
      T.ring(ctx, 792, 248, 120, p.pop, 2, 0.4);
      T.asterisk(ctx, 792, 248, 106, p.pop, 18, 6);
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 13; col++) {
          const r = 6.4 - row * 0.9;
          T.circle(ctx, 56 + col * 27 + (row % 2 ? 13 : 0), 784 + row * 23, Math.max(1.4, r), p.accent, null);
        }
      }
      T.line(ctx, 64, 122, 936, 122, rgba(p.fg, 0.28), 1.5);
      T.line(ctx, 64, 846, 936, 846, rgba(p.fg, 0.28), 1.5);

      drawLine(ctx, c, label.wordmark, { role: 'meta', size: 26, x: 64, y: 72, color: p.fg, upper: true });
      drawLine(ctx, c, catCode(c), { role: 'meta', size: 22, x: 936, y: 72, color: p.pop, align: 'right', upper: true });
      if (text.artist) {
        drawLine(ctx, c, text.artist, { role: 'artist', size: 58, x: 64, y: 208, color: p.pop, tracking: 0.07, upper: true, maxW: 640 });
        ctx.fillStyle = p.accent;
        ctx.fillRect(64, 250, 96, 7);
      }
      const title = fit(ctx, c, text.title, { role: 'title', boxW: 884, boxH: 455, maxSize: 236, minSize: 42, maxLines: 3, lineHeight: 0.87, upper: true });
      if (title) {
        drawBlock(ctx, c, title, { x: 64 + 10, y: 300 + 10, w: 884, align: 'center', color: p.accent });
        drawBlock(ctx, c, title, { x: 64, y: 300, w: 884, align: 'center', color: p.fg });
      }
      const small = fit(ctx, c, text.small, { role: 'meta', boxW: 560, boxH: 62, maxSize: 24, minSize: 12, maxLines: 2, lineHeight: 1.14, upper: true });
      drawBlock(ctx, c, small, { x: 64, y: 872, w: 560, color: p.fg, alpha: 0.84 });
      if (text.date) drawLine(ctx, c, text.date, { role: 'artist', size: 30, x: 936, y: 900, color: p.pop, align: 'right', upper: true, tracking: 0.09, maxW: 290 });
      grainAuto(ctx, c, 0.06, 700, 11);
      return;
    }

    if (o.deco === 'brutal') {
      // Acid poster: blue disc, black slab, very heavy type.
      T.circle(ctx, 800, 215, 242, p.accent);
      T.ring(ctx, 800, 215, 242, p.fg, 5, 1);
      T.ring(ctx, 800, 215, 166, p.pop, 2, 0.75);
      T.asterisk(ctx, 800, 215, 102, p.fg, 22, 6);
      T.line(ctx, 64, 116, 936, 116, p.fg, 2.5);
      drawLine(ctx, c, label.wordmark, { role: 'artist', size: 28, x: 64, y: 68, color: p.fg, tracking: 0.13, upper: true });
      drawLine(ctx, c, catCode(c), { role: 'meta', size: 22, x: 936, y: 68, color: p.fg, align: 'right', upper: true });
      if (text.artist) {
        const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 570, boxH: 86, maxSize: 78, minSize: 26, maxLines: 1, lineHeight: 1, upper: true });
        drawBlock(ctx, c, art, { x: 64, y: 142, w: 570, color: p.fg });
      }
      const title = fit(ctx, c, text.title, { role: 'title', boxW: 892, boxH: 478, maxSize: 250, minSize: 50, maxLines: 3, lineHeight: 0.86, upper: true });
      if (title) {
        drawBlock(ctx, c, title, { x: 64, y: 302, w: 892, color: p.pop, align: 'left' });
        drawBlock(ctx, c, title, { x: 56, y: 294, w: 892, color: p.fg, align: 'left' });
      }
      ctx.fillStyle = p.accent;
      ctx.fillRect(0, 818, 1000, 14);
      ctx.fillStyle = p.surface;
      ctx.fillRect(0, 832, 1000, 168);
      const small = fit(ctx, c, text.small, { role: 'meta', boxW: 580, boxH: 72, maxSize: 25, minSize: 12, maxLines: 2, lineHeight: 1.15, upper: true });
      drawBlock(ctx, c, small, { x: 64, y: 868, w: 580, color: p.pop, alpha: 0.92 });
      drawLine(ctx, c, text.date, { role: 'artist', size: 30, x: 936, y: 884, color: p.bg, align: 'right', upper: true, tracking: 0.08, maxW: 280 });
      T.asterisk(ctx, 922, 940, 16, p.accent, 4, 4);
      grainAuto(ctx, c, 0.055, 650, 23);
      return;
    }

    // 'tech' — Project_1 paper blueprint.
    ctx.save();
    for (let i = 0; i <= 20; i++) {
      const pos = i * 50;
      T.line(ctx, pos, 0, pos, H, rgba(p.fg, i % 4 === 0 ? 0.09 : 0.045), 1);
      T.line(ctx, 0, pos, W, pos, rgba(p.fg, i % 4 === 0 ? 0.09 : 0.045), 1);
    }
    ctx.restore();
    drawLine(ctx, c, label.wordmark, { role: 'title', size: 32, x: 64, y: 62, color: p.fg, upper: true, tracking: -0.02 });
    drawLine(ctx, c, catCode(c) + ' / 3000²', { role: 'meta', size: 21, x: 936, y: 62, color: p.fg, align: 'right', upper: true });
    T.line(ctx, 64, 102, 936, 102, p.fg, 2.5);
    if (text.artist) {
      const art = fitLine(ctx, c, text.artist, { role: 'artist', boxW: 610, maxSize: 42, minSize: 20, upper: true });
      if (art) {
        const w = art.width + 48;
        T.fillRR(ctx, 64, 144, w, 68, 0, p.accent);
        drawBlock(ctx, c, art, { x: 88, y: 144, w: w - 48, align: 'left', valign: 'middle', color: p.onAccent });
      }
    }
    // Lime index plate with registration marks.
    T.fillRR(ctx, 788, 132, 148, 148, 0, p.pop, p.fg, 2.5);
    drawLine(ctx, c, '01', { role: 'title', size: 62, x: 862, y: 196, color: p.fg, align: 'center', tracking: -0.04 });
    drawLine(ctx, c, 'BUILD', { role: 'meta', size: 15, x: 862, y: 252, color: p.fg, align: 'center', tracking: 0.16 });
    T.line(ctx, 862, 120, 862, 136, p.fg, 1.5);
    T.line(ctx, 862, 276, 862, 292, p.fg, 1.5);
    T.line(ctx, 776, 206, 792, 206, p.fg, 1.5);
    T.line(ctx, 932, 206, 948, 206, p.fg, 1.5);

    const title = fit(ctx, c, text.title, { role: 'title', boxW: 848, boxH: 418, maxSize: 146, minSize: 34, maxLines: 4, lineHeight: 0.94, upper: true });
    drawBlock(ctx, c, title, { x: 64, y: 326, w: 848, color: p.fg, align: 'left' });
    ctx.fillStyle = p.accent;
    ctx.fillRect(64, 772, 128, 12);
    T.line(ctx, 64, 816, 936, 816, p.fg, 2);
    const small = fit(ctx, c, text.small, { role: 'meta', boxW: 600, boxH: 62, maxSize: 21, minSize: 11, maxLines: 2, lineHeight: 1.2, upper: false });
    drawBlock(ctx, c, small, { x: 64, y: 834, w: 600, color: p.fg, alpha: 0.88 });
    drawLine(ctx, c, text.date, { role: 'meta', size: 21, x: 936, y: 846, color: p.accent, align: 'right', upper: true });
    T.barcode(ctx, 720, 902, 216, 42, p.fg, 41);
    drawLine(ctx, c, 'SOFTMAP / 3000 × 3000', { role: 'meta', size: 13, x: 720, y: 960, color: p.fg, align: 'right', tracking: 0.08 });
    grainAuto(ctx, c, 0.045, 500, 31);
  });

  /* ═════════════════════════ 2. DIAGONAL ═════════════════════════ */
  C.registerLayout('diagonal', function (ctx, c) {
    const { p, o, text, label } = c;
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);
    const light = luma(p.bg) > 0.55;

    // Top-right motif.
    if (o.motif === 'disc') {
      T.circle(ctx, 800, 244, 148, p.accent);
      T.ring(ctx, 800, 244, 166, p.pop, 3, 0.95);
      T.ring(ctx, 800, 244, 108, p.pop, 2.5, 0.7);
      T.ring(ctx, 800, 244, 54, p.pop, 2, 0.5);
      T.circle(ctx, 800, 244, 14, p.fg);
    } else if (o.motif === 'sun') {
      for (let i = 0; i < 16; i++) {
        const a = (Math.PI * 2 * i) / 16;
        const r1 = 116;
        const r2 = i % 2 ? 150 : 176;
        ctx.beginPath();
        ctx.moveTo(790 + Math.cos(a - 0.07) * r1, 244 + Math.sin(a - 0.07) * r1);
        ctx.lineTo(790 + Math.cos(a) * r2, 244 + Math.sin(a) * r2);
        ctx.lineTo(790 + Math.cos(a + 0.07) * r1, 244 + Math.sin(a + 0.07) * r1);
        ctx.closePath();
        ctx.fillStyle = p.pop;
        ctx.fill();
      }
      T.circle(ctx, 790, 244, 112, p.pop);
      T.ring(ctx, 790, 244, 88, p.bg, 4, 0.8);
      T.circle(ctx, 742, 282, 30, p.accent);
    } else if (o.motif === 'chevrons') {
      for (let i = 0; i < 5; i++) {
        const x = 560 + i * 84;
        ctx.save();
        ctx.globalAlpha = 1 - i * 0.15;
        ctx.beginPath();
        ctx.moveTo(x, 108);
        ctx.lineTo(x + 56, 188);
        ctx.lineTo(x, 268);
        ctx.strokeStyle = i === 1 ? p.pop : p.accent;
        ctx.lineWidth = 16;
        ctx.lineJoin = 'miter';
        ctx.stroke();
        ctx.restore();
      }
      T.ring(ctx, 836, 188, 56, p.accent, 3, 0.8);
      T.circle(ctx, 836, 188, 16, p.pop);
    } else {
      // prism fan
      const cols = label.spectrum || [p.pop, p.accent, p.fg];
      ctx.save();
      ctx.translate(792, 240);
      cols.forEach((col, i) => {
        ctx.save();
        ctx.rotate(((i - (cols.length - 1) / 2) * Math.PI) / 11);
        ctx.fillStyle = col;
        ctx.fillRect(-28, -168, 56, 150);
        ctx.restore();
      });
      ctx.restore();
      T.polygon(ctx, [[756, 292], [828, 292], [792, 166]], p.bg, p.fg, 6);
      T.line(ctx, 600, 236, 756, 246, rgba(p.fg, 0.55), 5);
    }

    // Header.
    drawLine(ctx, c, label.wordmark, { role: 'artist', size: 25, x: 64, y: 64, color: p.fg, tracking: 0.11, upper: true, alpha: 0.95 });
    drawLine(ctx, c, catCode(c), { role: 'meta', size: 21, x: 936, y: 64, color: p.fg, align: 'right', upper: true, alpha: 0.9 });
    T.line(ctx, 64, 102, 936, 102, rgba(p.fg, 0.3), 1.5);

    if (text.artist) {
      const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 560, boxH: 108, maxSize: 86, minSize: 25, maxLines: 2, lineHeight: 0.94, upper: true });
      drawBlock(ctx, c, art, { x: 64, y: 188, w: 560, color: p.fg, align: 'left' });
      ctx.fillStyle = p.pop === p.fg ? p.accent : p.pop;
      ctx.fillRect(64, 318, 86, 7);
    }

    // Lower colour field and stripe.
    const lowerFill = o.gradient && label.spectrum
      ? T.linear(ctx, 0, 430, 1000, 1000, label.spectrum.map((col, i) => [i / (label.spectrum.length - 1), col]))
      : p.accent;
    T.polygon(ctx, [[0, 458], [1000, 392], [1000, 1000], [0, 1000]], lowerFill);
    T.polygon(ctx, [[0, 430], [1000, 360], [1000, 392], [0, 458]], p.pop);
    T.line(ctx, 0, 466, 1000, 400, rgba(p.bg, 0.35), 2);

    const title = fit(ctx, c, text.title, { role: 'title', boxW: 872, boxH: 326, maxSize: 200, minSize: 40, maxLines: 3, lineHeight: 0.86, upper: true });
    drawBlock(ctx, c, title, { x: 64, y: 526, w: 872, color: p.onAccent, align: 'left' });
    T.line(ctx, 64, 860, 936, 860, rgba(p.onAccent, 0.38), 1.5);
    const small = fit(ctx, c, text.small, { role: 'meta', boxW: 560, boxH: 56, maxSize: 23, minSize: 12, maxLines: 2, lineHeight: 1.12, upper: true });
    drawBlock(ctx, c, small, { x: 64, y: 880, w: 560, color: p.onAccent, alpha: 0.92 });
    if (text.date) drawLine(ctx, c, text.date, { role: 'artist', size: 28, x: 936, y: 902, color: p.onAccent, align: 'right', upper: true, tracking: 0.08, maxW: 300 });
    grainAuto(ctx, c, light ? 0.055 : 0.05, 600, 37);
  });

  /* ═════════════════════════ 3. RECORD ═════════════════════════ */
  C.registerLayout('record', function (ctx, c) {
    const { p, text, label } = c;
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);

    // Warm rings behind the record.
    T.circle(ctx, 742, 488, 350, p.pop);
    T.ring(ctx, 742, 488, 382, p.accent, 4, 0.9);

    const cx = 730, cy = 500, R = 320;
    const discFill = T.radial(ctx, cx - 120, cy - 140, 20, cx, cy, R, [[0, mix(p.surface, '#ffffff', 0.16)], [0.6, p.surface], [1, mix(p.surface, '#000000', 0.35)]]);
    T.circle(ctx, cx, cy, R, discFill);
    for (let r = 176; r < R; r += 13) {
      T.ring(ctx, cx, cy, r, rgba(p.fg, r % 26 === 20 ? 0.2 : 0.1), r % 26 === 20 ? 2.2 : 1.2);
    }
    // Glossy sheen slices on the vinyl.
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 282, -2.55, -1.35);
    ctx.strokeStyle = rgba(p.fg, 0.11);
    ctx.lineWidth = 44;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 226, 0.7, 1.25);
    ctx.strokeStyle = rgba(p.fg, 0.12);
    ctx.lineWidth = 18;
    ctx.stroke();
    ctx.restore();
    // Centre label.
    T.circle(ctx, cx, cy, 116, p.accent);
    T.ring(ctx, cx, cy, 108, p.pop, 2.5, 0.95);
    T.ring(ctx, cx, cy, 94, p.onAccent, 1.2, 0.45);
    drawLine(ctx, c, label.short.toUpperCase(), { role: 'artist', size: 23, x: cx, y: cy - 42, color: p.onAccent, align: 'center', tracking: 0.08, maxW: 176 });
    T.star(ctx, cx, cy - 6, 12, p.pop, 5, 0.45, -0.2);
    drawLine(ctx, c, 'SIDE A · 33 RPM', { role: 'meta', size: 13, x: cx, y: cy + 38, color: p.onAccent, align: 'center', tracking: 0.1, maxW: 172 });
    T.circle(ctx, cx, cy, 9, p.bg, p.onAccent, 2.5);

    drawLine(ctx, c, label.wordmark, { role: 'artist', size: 28, x: 64, y: 62, color: p.fg, tracking: 0.14, upper: true });
    drawLine(ctx, c, catCode(c), { role: 'meta', size: 22, x: 936, y: 62, color: p.fg, align: 'right', upper: true });
    T.line(ctx, 64, 102, 936, 102, rgba(p.fg, 0.28), 1.5);

    if (text.artist) {
      const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 520, boxH: 68, maxSize: 66, minSize: 24, maxLines: 1, lineHeight: 1, upper: true });
      drawBlock(ctx, c, art, { x: 64, y: 140, w: 520, color: p.accent });
    }
    const title = fit(ctx, c, text.title, { role: 'title', boxW: 548, boxH: 402, maxSize: 188, minSize: 44, maxLines: 4, lineHeight: 0.88, upper: true });
    drawBlock(ctx, c, title, { x: 64, y: 244, w: 548, color: p.fg, stroke: p.bg, strokeWidth: title ? Math.max(10, title.size * 0.085) : 10, mode: 'both' });

    const small = fit(ctx, c, text.small, { role: 'meta', boxW: 600, boxH: 52, maxSize: 24, minSize: 12, maxLines: 2, lineHeight: 1.12, upper: true });
    drawBlock(ctx, c, small, { x: 64, y: 858, w: 600, color: p.fg, alpha: 0.86 });
    if (text.date) drawLine(ctx, c, text.date, { role: 'artist', size: 28, x: 936, y: 878, color: p.accent, align: 'right', upper: true, tracking: 0.08, maxW: 300 });
    grainAuto(ctx, c, 0.055, 700, 43);
  });

  /* ═════════════════════════ 4. BADGE / SEAL ═════════════════════════ */
  function sealPath(ctx, kind, cx, cy, r) {
    ctx.beginPath();
    if (kind === 'octagon') {
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8 + Math.PI / 8;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      return;
    }
    if (kind === 'scallop') {
      const n = 30;
      for (let i = 0; i < n; i++) {
        const a1 = (Math.PI * 2 * i) / n;
        const a2 = (Math.PI * 2 * (i + 1)) / n;
        const am = (a1 + a2) / 2;
        const p1 = [cx + Math.cos(a1) * (r - 12), cy + Math.sin(a1) * (r - 12)];
        const cp = [cx + Math.cos(am) * (r + 32), cy + Math.sin(am) * (r + 32)];
        const p2 = [cx + Math.cos(a2) * (r - 12), cy + Math.sin(a2) * (r - 12)];
        if (i === 0) ctx.moveTo(p1[0], p1[1]);
        ctx.quadraticCurveTo(cp[0], cp[1], p2[0], p2[1]);
      }
      ctx.closePath();
      return;
    }
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
  }

  C.registerLayout('badge', function (ctx, c) {
    const { p, o, text, label } = c;
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);

    // Background pattern.
    if (o.pattern === 'rays') {
      for (let i = 0; i < 24; i += 2) {
        const a1 = (Math.PI * 2 * i) / 24;
        const a2 = (Math.PI * 2 * (i + 1)) / 24;
        T.polygon(ctx, [[500, 500], [500 + Math.cos(a1) * 900, 500 + Math.sin(a1) * 900], [500 + Math.cos(a2) * 900, 500 + Math.sin(a2) * 900]], p.muted);
      }
    } else if (o.pattern === 'dots') {
      for (let y = 16; y < 1000; y += 30) {
        for (let x = 16 + ((y / 30) % 2 ? 15 : 0); x < 1000; x += 30) {
          T.circle(ctx, x, y, 2.7, p.fg, null);
        }
      }
    } else {
      ctx.save();
      ctx.translate(500, 500);
      ctx.rotate(-Math.PI / 4);
      for (let x = -1100; x < 1100; x += 92) {
        ctx.fillStyle = p.muted;
        ctx.fillRect(x, -1100, 46, 2200);
      }
      ctx.restore();
    }

    // Header + footer outside the seal.
    drawLine(ctx, c, label.wordmark, { role: 'artist', size: 28, x: 64, y: 62, color: p.fg, tracking: 0.13, upper: true });
    drawLine(ctx, c, catCode(c), { role: 'meta', size: 22, x: 936, y: 62, color: p.fg, align: 'right', upper: true });
    T.line(ctx, 64, 98, 936, 98, rgba(p.fg, 0.35), 1.5);
    drawLine(ctx, c, label.tagline, { role: 'meta', size: 18, x: 64, y: 946, color: p.fg, tracking: 0.12, upper: true, alpha: 0.85, maxW: 620 });
    drawLine(ctx, c, 'SIDE A · STEREO', { role: 'meta', size: 18, x: 936, y: 946, color: p.fg, align: 'right', tracking: 0.12, alpha: 0.85 });

    // Ring of type.
    const ringStr = (`${label.wordmark}  •  `).repeat(6);
    T.circle(ctx, 500, 500, 397, null, p.accent, 2.5);
    T.ringText(ctx, c, ringStr, { cx: 500, cy: 500, radius: 394, role: 'artist', size: 25, color: p.accent, tracking: 0.1 });

    // Seal body.
    const kind = o.seal === 'circle' ? 'circle' : o.seal === 'octagon' ? 'octagon' : 'scallop';
    sealPath(ctx, kind, 500, 500, 340);
    ctx.fillStyle = p.surface;
    ctx.fill();
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 8;
    ctx.lineJoin = 'round';
    ctx.stroke();
    if (kind === 'circle') T.ring(ctx, 500, 500, 325, p.accent, 2, 0.7);
    if (kind === 'octagon') {
      sealPath(ctx, 'octagon', 500, 500, 320);
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Clip content inside the seal.
    ctx.save();
    ctx.beginPath();
    ctx.arc(500, 500, 320, 0, Math.PI * 2);
    ctx.clip();
    if (kind === 'circle') {
      // A couple of geometric accents for the round BS seal.
      T.line(ctx, 280, 470, 345, 470, rgba(p.pop, 0.9), 4);
      T.line(ctx, 655, 470, 720, 470, rgba(p.pop, 0.9), 4);
    }
    if (text.artist) {
      const art = fit(ctx, c, text.artist, { role: 'artist', boxW: 530, boxH: 78, maxSize: 54, minSize: 20, maxLines: 2, lineHeight: 0.95, upper: true });
      drawBlock(ctx, c, art, { x: 235, y: 316, w: 530, color: p.pop, align: 'center' });
    }
    T.line(ctx, 398, 412, 476, 412, rgba(p.accent, 0.8), 2);
    T.star(ctx, 500, 412, 11, p.pop, 5, 0.45, -0.2);
    T.line(ctx, 524, 412, 602, 412, rgba(p.accent, 0.8), 2);

    const maxTitle = kind === 'octagon' ? 152 : kind === 'circle' ? 102 : 116;
    const title = fit(ctx, c, text.title, { role: 'title', boxW: 516, boxH: 290, maxSize: maxTitle, minSize: 28, maxLines: 4, lineHeight: 0.88, upper: true });
    drawBlock(ctx, c, title, { x: 242, y: 436, w: 516, color: p.onAccent, align: 'center' });

    const small = fit(ctx, c, text.small, { role: 'meta', boxW: 380, boxH: 52, maxSize: 21, minSize: 11, maxLines: 2, lineHeight: 1.12, upper: true });
    drawBlock(ctx, c, small, { x: 310, y: 728, w: 380, color: p.onAccent, alpha: 0.86, align: 'center' });
    drawLine(ctx, c, text.date, { role: 'artist', size: 22, x: 500, y: 800, color: p.pop, align: 'center', tracking: 0.1, upper: true, maxW: 235 });
    ctx.restore();

    grainAuto(ctx, c, 0.055, 650, 53);
  });

  /* ═════════════════════════ 5. FRAME ═════════════════════════ */
  C.registerLayout('frame', function (ctx, c) {
    const { p, o, text, label } = c;
    const style = o.style || 'apex';
    const upper = o.upper !== false;
    ctx.fillStyle = p.bg;
    ctx.fillRect(0, 0, W, H);

    if (style === 'apex') {
      ctx.fillStyle = T.radial(ctx, 500, 420, 40, 500, 480, 560, [[0, rgba(p.pop, 0.55)], [0.6, rgba(p.surface, 0.35)], [1, rgba(p.bg, 0)]]);
      ctx.fillRect(0, 0, W, H);
      T.ring(ctx, 500, 470, 330, rgba(p.accent, 0.12), 1.5);
      T.ring(ctx, 500, 470, 356, rgba(p.accent, 0.08), 1.2);
      T.fillRR(ctx, 34, 34, 932, 932, 0, null, p.accent, 2.5);
      T.fillRR(ctx, 50, 50, 900, 900, 0, null, rgba(p.accent, 0.65), 1.2);
      [[50, 50], [950, 50], [50, 950], [950, 950]].forEach(([x, y]) => {
        T.diamond(ctx, x, y, 9, p.accent);
        T.circle(ctx, x, y, 3, p.bg);
      });
      drawLine(ctx, c, 'EDITION 01', { role: 'meta', size: 17, x: 94, y: 96, color: p.muted, upper: true, tracking: 0.16 });
      drawLine(ctx, c, label.wordmark, { role: 'artist', size: 26, x: 500, y: 96, color: p.accent, align: 'center', upper: true, tracking: 0.22, maxW: 480 });
      drawLine(ctx, c, catCode(c), { role: 'meta', size: 17, x: 906, y: 96, color: p.muted, align: 'right', upper: true, tracking: 0.16 });
      T.line(ctx, 150, 126, 850, 126, rgba(p.accent, 0.4), 1.2);
      drawLine(ctx, c, text.artist, { role: 'artist', size: 44, x: 500, y: 184, color: p.fg, align: 'center', upper: true, tracking: 0.15, maxW: 740 });
      const title = fit(ctx, c, text.title, { role: 'title', boxW: 764, boxH: 430, maxSize: 144, minSize: 34, maxLines: 4, lineHeight: 0.93, upper });
      drawBlock(ctx, c, title, { x: 118, y: 238, w: 764, color: p.fg, align: 'center' });
      T.line(ctx, 310, 710, 470, 710, rgba(p.accent, 0.85), 1.5);
      T.diamond(ctx, 500, 710, 9, p.accent);
      T.line(ctx, 530, 710, 690, 710, rgba(p.accent, 0.85), 1.5);
      const small = fit(ctx, c, text.small, { role: 'meta', boxW: 620, boxH: 68, maxSize: 23, minSize: 12, maxLines: 2, lineHeight: 1.2, upper: true });
      drawBlock(ctx, c, small, { x: 190, y: 752, w: 620, color: p.fg, alpha: 0.82, align: 'center' });
      drawLine(ctx, c, text.date, { role: 'artist', size: 24, x: 500, y: 850, color: p.accent, align: 'center', upper: true, tracking: 0.14, maxW: 620 });
      drawLine(ctx, c, label.tagline, { role: 'meta', size: 15, x: 500, y: 916, color: p.muted, align: 'center', tracking: 0.22, alpha: 0.85 });
      grainAuto(ctx, c, 0.045, 550, 61);
      return;
    }

    if (style === 'luxe') {
      ctx.fillStyle = T.radial(ctx, 500, 330, 20, 500, 390, 620, [[0, rgba(p.pop, 0.42)], [0.5, rgba(p.pop, 0.12)], [1, rgba(p.bg, 0)]]);
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = T.linear(ctx, 0, 600, 0, 1000, [[0, rgba('#000000', 0)], [1, rgba('#000000', 0.55)]]);
      ctx.fillRect(0, 0, W, H);
      T.fillRR(ctx, 34, 34, 932, 932, 0, null, p.accent, 1.8);
      T.fillRR(ctx, 50, 50, 900, 900, 0, null, rgba(p.accent, 0.6), 1);
      [[50, 50], [950, 50], [50, 950], [950, 950]].forEach(([x, y]) => T.sparkle(ctx, x, y, 13, p.accent));
      [[132, 242, 10, 0.35], [862, 604, 8, 0.3], [808, 168, 7, 0.45], [188, 690, 6, 0.3]].forEach(([x, y, r, a]) => T.sparkle(ctx, x, y, r, p.accent, 0, a));
      drawLine(ctx, c, 'N° 001', { role: 'meta', size: 16, x: 96, y: 96, color: p.accent, upper: true, tracking: 0.2 });
      drawLine(ctx, c, label.wordmark, { role: 'artist', size: 27, x: 500, y: 96, color: p.accent, align: 'center', upper: true, tracking: 0.34, maxW: 500 });
      drawLine(ctx, c, catCode(c), { role: 'meta', size: 16, x: 904, y: 96, color: p.accent, align: 'right', upper: true, tracking: 0.2 });
      T.line(ctx, 150, 126, 850, 126, rgba(p.accent, 0.4), 1.2);
      drawLine(ctx, c, text.artist, { role: 'artist', size: 40, x: 500, y: 186, color: p.fg, align: 'center', upper: true, tracking: 0.24, maxW: 720 });
      const title = fit(ctx, c, text.title, { role: 'title', boxW: 780, boxH: 430, maxSize: 140, minSize: 36, maxLines: 4, lineHeight: 0.93, upper });
      drawBlock(ctx, c, title, { x: 110, y: 238, w: 780, color: p.fg, align: 'center' });
      T.sparkle(ctx, 500, 710, 15, p.accent);
      T.line(ctx, 300, 710, 470, 710, rgba(p.accent, 0.8), 1.3);
      T.line(ctx, 530, 710, 700, 710, rgba(p.accent, 0.8), 1.3);
      T.diamond(ctx, 294, 710, 5, p.pop);
      T.diamond(ctx, 706, 710, 5, p.pop);
      const small = fit(ctx, c, text.small, { role: 'meta', boxW: 620, boxH: 68, maxSize: 22, minSize: 12, maxLines: 2, lineHeight: 1.2, upper: true });
      drawBlock(ctx, c, small, { x: 190, y: 754, w: 620, color: p.fg, alpha: 0.85, align: 'center' });
      drawLine(ctx, c, text.date, { role: 'artist', size: 24, x: 500, y: 850, color: p.accent, align: 'center', upper: true, tracking: 0.16, maxW: 620 });
      drawLine(ctx, c, label.tagline, { role: 'meta', size: 15, x: 500, y: 916, color: p.muted, align: 'center', tracking: 0.28, alpha: 0.85 });
      grainAuto(ctx, c, 0.04, 550, 67);
      return;
    }

    if (style === 'prism') {
      const spectrum = label.spectrum || [p.accent, p.pop, p.fg];
      ctx.save();
      for (let i = 0; i < 6; i++) {
        T.line(ctx, 70 + i * 172, 0, 70 + i * 172, H, rgba(p.fg, 0.04), 1);
      }
      ctx.restore();
      T.fillRR(ctx, 36, 36, 928, 928, 0, null, p.fg, 3.5);
      T.fillRR(ctx, 52, 52, 896, 896, 0, null, rgba(p.fg, 0.4), 1);
      drawLine(ctx, c, label.wordmark, { role: 'artist', size: 26, x: 500, y: 96, color: p.fg, align: 'center', upper: true, tracking: 0.18, maxW: 520 });
      spectrum.slice(0, 3).forEach((col, i) => T.circle(ctx, 92 + i * 24, 96, 8, col));
      spectrum.slice(3, 6).forEach((col, i) => T.circle(ctx, 860 + i * 24, 96, 8, col));
      T.line(ctx, 94, 128, 906, 128, rgba(p.fg, 0.35), 1.2);
      drawLine(ctx, c, text.artist, { role: 'artist', size: 42, x: 500, y: 180, color: p.accent, align: 'center', upper: true, tracking: 0.07, maxW: 720 });
      const title = fit(ctx, c, text.title, { role: 'title', boxW: 790, boxH: 470, maxSize: 126, minSize: 32, maxLines: 4, lineHeight: 0.96, upper });
      drawBlock(ctx, c, title, { x: 105, y: 232, w: 790, color: p.fg, align: 'center' });
      const seg = 36;
      spectrum.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(500 - (seg * spectrum.length) / 2 + i * seg, 734, seg - 4, 9);
      });
      const small = fit(ctx, c, text.small, { role: 'meta', boxW: 660, boxH: 64, maxSize: 22, minSize: 12, maxLines: 2, lineHeight: 1.18, upper: true });
      drawBlock(ctx, c, small, { x: 170, y: 764, w: 660, color: p.fg, alpha: 0.86, align: 'center' });
      drawLine(ctx, c, text.date, { role: 'artist', size: 24, x: 500, y: 852, color: p.fg, align: 'center', upper: true, tracking: 0.12, maxW: 620 });
      spectrum.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(92 + (i * 816) / spectrum.length, 922, 816 / spectrum.length - 4, 14);
      });
      grainAuto(ctx, c, 0.04, 500, 71);
      return;
    }

    if (style === 'p1') {
      for (let x = 60; x <= 940; x += 88) T.line(ctx, x, 52, x, 948, rgba(p.fg, 0.05), 1);
      T.fillRR(ctx, 36, 36, 928, 928, 0, null, p.fg, 2.5);
      T.fillRR(ctx, 48, 48, 904, 904, 0, null, rgba(p.fg, 0.35), 1);
      [[48, 48], [952, 48], [48, 952], [952, 952]].forEach(([x, y]) => {
        T.line(ctx, x - 11, y, x + 11, y, p.fg, 1.6);
        T.line(ctx, x, y - 11, x, y + 11, p.fg, 1.6);
      });
      drawLine(ctx, c, label.wordmark, { role: 'title', size: 27, x: 500, y: 94, color: p.fg, align: 'center', upper: true, tracking: -0.02, maxW: 480 });
      drawLine(ctx, c, 'INDEX / 001', { role: 'meta', size: 17, x: 96, y: 94, color: p.fg, upper: true, tracking: 0.08 });
      drawLine(ctx, c, catCode(c), { role: 'meta', size: 17, x: 904, y: 94, color: p.fg, align: 'right', upper: true, tracking: 0.08 });
      T.line(ctx, 94, 126, 906, 126, rgba(p.fg, 0.45), 1.2);
      drawLine(ctx, c, text.artist, { role: 'artist', size: 38, x: 500, y: 180, color: p.accent, align: 'center', upper: true, tracking: 0.04, maxW: 700 });
      const title = fit(ctx, c, text.title, { role: 'title', boxW: 782, boxH: 450, maxSize: 110, minSize: 30, maxLines: 5, lineHeight: 0.96, upper });
      drawBlock(ctx, c, title, { x: 109, y: 232, w: 782, color: p.fg, align: 'center' });
      T.fillRR(ctx, 356, 712, 288, 42, 0, p.pop, p.fg, 2);
      drawLine(ctx, c, 'INDEX 001 / MASTER', { role: 'meta', size: 17, x: 500, y: 733, color: p.fg, align: 'center', upper: true, tracking: 0.05 });
      const small = fit(ctx, c, text.small, { role: 'meta', boxW: 670, boxH: 64, maxSize: 20, minSize: 11, maxLines: 2, lineHeight: 1.22, upper: true });
      drawBlock(ctx, c, small, { x: 165, y: 780, w: 670, color: p.fg, alpha: 0.86, align: 'center' });
      drawLine(ctx, c, text.date, { role: 'artist', size: 23, x: 500, y: 860, color: p.accent, align: 'center', upper: true, tracking: 0.06, maxW: 620 });
      T.barcode(ctx, 420, 900, 160, 24, p.fg, 19);
      drawLine(ctx, c, 'SOFTMAP / 3000', { role: 'meta', size: 12, x: 500, y: 934, color: p.muted, align: 'center', tracking: 0.16 });
      grainAuto(ctx, c, 0.04, 500, 73);
      return;
    }

    // 'adx' — Stamped.
    ctx.fillStyle = T.radial(ctx, 500, 430, 60, 500, 500, 640, [[0, rgba('#ffffff', 0.22)], [1, rgba('#ffffff', 0)]]);
    ctx.fillRect(0, 0, W, H);
    T.fillRR(ctx, 22, 22, 956, 956, 0, null, p.fg, 14);
    T.fillRR(ctx, 48, 48, 904, 904, 0, null, p.accent, 4);
    [[48, 48], [952, 48], [48, 952], [952, 952]].forEach(([x, y]) => T.fillRR(ctx, x - 14, y - 14, 28, 28, 0, p.fg));
    // Stamp drawn before the title so a long title stays on top.
    ctx.save();
    ctx.translate(812, 206);
    ctx.rotate(-0.2);
    ctx.globalAlpha = 0.62;
    T.circle(ctx, 0, 0, 80, null, p.accent, 5);
    T.ring(ctx, 0, 0, 66, p.accent, 2);
    T.ringText(ctx, c, 'ADX RECORDS • QUALITY CONTROL • ', { cx: 0, cy: 0, radius: 55, role: 'artist', size: 12, color: p.accent, tracking: 0.05 });
    T.star(ctx, 0, 0, 17, p.accent, 5, 0.45);
    ctx.restore();

    drawLine(ctx, c, label.wordmark, { role: 'artist', size: 34, x: 500, y: 94, color: p.fg, align: 'center', upper: true, tracking: 0.12, maxW: 480 });
    drawLine(ctx, c, 'CAT / 001', { role: 'meta', size: 18, x: 90, y: 94, color: p.muted, upper: true, tracking: 0.12 });
    drawLine(ctx, c, 'SIDE A', { role: 'meta', size: 18, x: 910, y: 94, color: p.muted, align: 'right', upper: true, tracking: 0.12 });
    T.line(ctx, 84, 128, 916, 128, p.accent, 3);
    drawLine(ctx, c, text.artist, { role: 'artist', size: 54, x: 500, y: 180, color: p.accent, align: 'center', upper: true, tracking: 0.07, maxW: 720 });
    const title = fit(ctx, c, text.title, { role: 'title', boxW: 828, boxH: 522, maxSize: 262, minSize: 40, maxLines: 4, lineHeight: 0.82, upper });
    drawBlock(ctx, c, title, { x: 86, y: 222, w: 828, color: p.fg, align: 'center' });
    T.line(ctx, 346, 766, 462, 766, p.accent, 5);
    T.diamond(ctx, 500, 766, 12, p.fg);
    T.line(ctx, 538, 766, 654, 766, p.accent, 5);
    const small = fit(ctx, c, text.small, { role: 'meta', boxW: 700, boxH: 64, maxSize: 25, minSize: 13, maxLines: 2, lineHeight: 1.14, upper: true });
    drawBlock(ctx, c, small, { x: 150, y: 792, w: 700, color: p.fg, alpha: 0.86, align: 'center' });
    drawLine(ctx, c, text.date, { role: 'artist', size: 27, x: 500, y: 874, color: p.accent, align: 'center', upper: true, tracking: 0.1, maxW: 640 });
    // Registration blocks at the foot of the frame.
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? p.accent : p.fg;
      ctx.fillRect(110 + i * 20, 918, 20, 12);
      ctx.fillRect(790 + i * 20, 918, 20, 12);
    }
    grainAuto(ctx, c, 0.075, 850, 79);
  });
})();
