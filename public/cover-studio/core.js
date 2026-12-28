/*
 * SOFTMAP COVER STUDIO — RENDERING CORE
 * Shared helpers, auto-fit text engine and canvas renderer.
 * Every cover is drawn with the same function at screen size and at
 * 3000 × 3000, so the exported PNG matches the preview exactly.
 */
(function () {
  'use strict';

  const W = 1000;
  const H = 1000;
  const HAS_SPACING = typeof CanvasRenderingContext2D !== 'undefined' && 'letterSpacing' in CanvasRenderingContext2D.prototype;
  const layouts = {};

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  function hexToRgb(hex) {
    let h = String(hex || '#000000').replace('#', '');
    if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('');
    const n = parseInt(h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgba(hex, alpha) {
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function mix(a, b, t) {
    const A = hexToRgb(a);
    const B = hexToRgb(b);
    const c = (x, y) => Math.round(lerp(x, y, t)).toString(16).padStart(2, '0');
    return `#${c(A.r, B.r)}${c(A.g, B.g)}${c(A.b, B.b)}`;
  }

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function resolveFont(c, role) {
    const key = (c.roles && c.roles[role]) || role;
    return c.F[key] || c.F.display;
  }

  function fontString(font, size) {
    return `${font.style || 'normal'} ${font.weight || 400} ${size}px "${font.family}", "Arial", sans-serif`;
  }

  function applyFont(ctx, c, role, size, tracking) {
    const f = resolveFont(c, role);
    const tr = tracking == null ? f.tracking || 0 : tracking;
    ctx.font = fontString(f, size);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    if (HAS_SPACING) ctx.letterSpacing = `${(tr * size).toFixed(2)}px`;
    return { font: f, tracking: tr };
  }

  function rawWidth(ctx, str, size, tracking) {
    if (HAS_SPACING) return ctx.measureText(str).width;
    // Fallback for browsers without canvas letterSpacing.
    let total = 0;
    const chars = Array.from(str);
    for (let i = 0; i < chars.length; i++) {
      total += ctx.measureText(chars[i]).width;
      if (i < chars.length - 1) total += tracking * size;
    }
    return total;
  }

  function drawRaw(ctx, str, x, y, align, tracking, size, mode) {
    if (HAS_SPACING) {
      ctx.textAlign = align;
      if (mode === 'stroke') ctx.strokeText(str, x, y);
      else ctx.fillText(str, x, y);
      return;
    }
    const chars = Array.from(str);
    let total = 0;
    for (let i = 0; i < chars.length; i++) {
      total += ctx.measureText(chars[i]).width;
      if (i < chars.length - 1) total += tracking * size;
    }
    let cur = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
    ctx.textAlign = 'left';
    for (const ch of chars) {
      if (mode === 'stroke') ctx.strokeText(ch, cur, y);
      else ctx.fillText(ch, cur, y);
      cur += ctx.measureText(ch).width + tracking * size;
    }
  }

  /* ───────────────────────── Auto-fit text engine ───────────────────────── */

  function splitLongToken(ctx, token, boxW, size, tracking) {
    const chars = Array.from(token);
    const out = [];
    let cur = '';
    for (const ch of chars) {
      const test = cur + ch;
      if (cur && rawWidth(ctx, test, size, tracking) > boxW) {
        out.push(cur);
        cur = ch;
      } else {
        cur = test;
      }
    }
    if (cur) out.push(cur);
    // If even a single glyph is wider than the box, it still has to fit:
    // the font shrink loop will handle it on the next attempt.
    return out;
  }

  function wrapAt(ctx, raw, boxW, size, tracking, limit, allowBreak) {
    const paragraphs = raw.split('\n');
    const lines = [];
    for (const para of paragraphs) {
      const words = para.trim().split(/\s+/).filter(Boolean);
      if (!words.length) {
        lines.push('');
        continue;
      }
      const tokens = [];
      for (const word of words) {
        if (!allowBreak || rawWidth(ctx, word, size, tracking) <= boxW) {
          // Keep whole words together. The font shrink loop reduces the size
          // until every word fits, so titles do not break mid-word.
          tokens.push({ text: word, glue: false });
        } else {
          const chunks = splitLongToken(ctx, word, boxW, size, tracking);
          chunks.forEach((chunk, i) => tokens.push({ text: chunk, glue: i > 0 }));
        }
      }
      let current = '';
      for (const token of tokens) {
        if (!current) {
          current = token.text;
          continue;
        }
        const joiner = token.glue ? '' : ' ';
        const candidate = current + joiner + token.text;
        if (rawWidth(ctx, candidate, size, tracking) <= boxW + 0.5) {
          current = candidate;
        } else {
          lines.push(current);
          current = token.text;
          if (lines.length > limit) return null;
        }
      }
      if (current) lines.push(current);
      if (lines.length > limit) return null;
    }
    return lines;
  }

  function wrapBalanced(ctx, raw, boxW, size, tracking, limit, allowBreak) {
    let lines = wrapAt(ctx, raw, boxW, size, tracking, limit, allowBreak);
    if (!lines) return null;
    if (lines.length <= 1 || raw.indexOf('\n') !== -1) return lines;
    const count = lines.length;
    let lo = boxW * 0.45;
    let hi = boxW;
    let best = lines;
    for (let i = 0; i < 9; i++) {
      const mid = (lo + hi) / 2;
      const trial = wrapAt(ctx, raw, mid, size, tracking, count, allowBreak);
      if (trial && trial.length <= count) {
        best = trial;
        hi = mid;
      } else {
        lo = mid;
      }
    }
    return best;
  }

  /**
   * Fit a block of text into a box. Shrinks the font, wraps lines and
   * balances them. Never returns a block taller or wider than the box
   * unless the text is impossibly large (the caller then gets the smallest try).
   */
  function fit(ctx, c, str, opts) {
    const o = Object.assign(
      {
        role: 'title',
        boxW: 800,
        boxH: 300,
        maxSize: 120,
        minSize: 12,
        hardMin: 7,
        maxLines: 3,
        maxExtraLines: 8,
        lineHeight: 0.95,
        upper: true,
        balance: true,
      },
      opts || {}
    );
    if (str == null) return null;
    let raw = String(str).replace(/\r/g, '').trim();
    if (!raw) return null;
    if (o.upper) raw = raw.toUpperCase();
    const fontDef = resolveFont(c, o.role);
    const tracking = o.tracking == null ? fontDef.tracking || 0 : o.tracking;

    function attempt(size, limit, allowBreak) {
      ctx.save();
      applyFont(ctx, c, o.role, size, tracking);
      const lines = (o.balance ? wrapBalanced : wrapAt)(ctx, raw, o.boxW, size, tracking, limit, allowBreak);
      if (!lines) {
        ctx.restore();
        return null;
      }
      let maxW = 0;
      if (lines) for (const line of lines) maxW = Math.max(maxW, rawWidth(ctx, line, size, tracking));
      ctx.restore();
      if (!lines || maxW > o.boxW + 1) return null;
      const lineHeight = size * o.lineHeight;
      const height = lines.length * lineHeight;
      if (height > o.boxH + 0.5) return null;
      return { lines, size, lineHeight, height, width: maxW, role: o.role, tracking, raw };
    }

    const step = Math.max(1, Math.round(o.maxSize / 64));
    // Pass 1: preferred line count, whole words only.
    for (let size = o.maxSize; size >= o.minSize; size -= step) {
      const r = attempt(size, o.maxLines, false);
      if (r) return r;
    }
    // Pass 2: allow extra lines, still keeping every word whole.
    const extraLimit = o.maxLines + o.maxExtraLines;
    for (let size = o.maxSize; size >= o.hardMin; size -= step) {
      const r = attempt(size, extraLimit, false);
      if (r) return r;
    }
    // Pass 3: a very long single word that cannot fit whole at any size.
    for (let size = o.maxSize; size >= o.hardMin; size -= step) {
      const r = attempt(size, extraLimit, true);
      if (r) return r;
    }
    // Last resort: smallest allowed size and as many lines as it takes.
    let r = attempt(o.hardMin, 200, true);
    if (r) return r;
    // Extreme edge case (hundreds of characters): clip lines to the box.
    ctx.save();
    applyFont(ctx, c, o.role, o.hardMin, tracking);
    const lines = wrapAt(ctx, raw, o.boxW, o.hardMin, tracking, 200, true) || [raw];
    ctx.restore();
    const lineHeight = o.hardMin * o.lineHeight;
    const maxLines = Math.max(1, Math.floor(o.boxH / lineHeight));
    const cut = lines.slice(0, maxLines);
    return { lines: cut, size: o.hardMin, lineHeight, height: cut.length * lineHeight, width: o.boxW, role: o.role, tracking, raw, clipped: lines.length > maxLines };
  }

  /**
   * Draw a fitted block. x,y is the top-left of the box (when align left).
   * Returns the top y of the drawn block.
   */
  function drawBlock(ctx, c, block, o) {
    if (!block) return 0;
    const opts = Object.assign({ x: 0, y: 0, w: block.width, align: 'left', valign: 'top', color: '#000', alpha: 1, stroke: null, strokeWidth: null, mode: 'fill' }, o || {});
    let top;
    if (opts.valign === 'middle') top = opts.y - block.height / 2;
    else if (opts.valign === 'bottom') top = opts.y - block.height;
    else top = opts.y;
    if (typeof opts.y === 'function') top = opts.y(block);
    const anchorX = opts.align === 'left' ? opts.x : opts.align === 'center' ? opts.x + opts.w / 2 : opts.x + opts.w;
    if (c && c.__diag) {
      const left = anchorX - (opts.align === 'center' ? block.width / 2 : opts.align === 'right' ? block.width : 0);
      c.__diag.push({ kind: 'block', text: block.raw, lineTexts: block.lines.slice(), x0: left, x1: left + block.width, y0: top, y1: top + block.height, size: block.size, lines: block.lines.length, clipped: Boolean(block.clipped) });
    }
    ctx.save();
    applyFont(ctx, c, block.role, block.size, block.tracking);
    ctx.globalAlpha *= opts.alpha;
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;

    function pass(mode) {
      for (let i = 0; i < block.lines.length; i++) {
        const y = top + block.lineHeight * (i + 0.5);
        drawRaw(ctx, block.lines[i], anchorX, y, opts.align, block.tracking, block.size, mode);
      }
    }

    if (opts.stroke && (opts.mode === 'fill' || opts.mode === 'both')) {
      ctx.strokeStyle = opts.stroke;
      ctx.lineWidth = opts.strokeWidth == null ? block.size * 0.07 : opts.strokeWidth;
      pass('stroke');
    }
    if (opts.mode === 'stroke') {
      ctx.strokeStyle = opts.stroke || opts.color;
      ctx.lineWidth = opts.strokeWidth == null ? block.size * 0.02 : opts.strokeWidth;
      pass('stroke');
    } else {
      ctx.fillStyle = opts.color;
      pass('fill');
    }
    ctx.restore();
    return top;
  }

  /** Fit one line of text into a max width. */
  function fitLine(ctx, c, str, o) {
    return fit(ctx, c, str, Object.assign({ maxLines: 1, maxExtraLines: 0, lineHeight: 1.0, balance: false }, o || {}));
  }

  /** Draw a fitted single line. Returns the drawn width. */
  function drawLine(ctx, c, str, o) {
    const opts = Object.assign({ role: 'meta', size: 24, x: 0, y: 0, color: '#000', align: 'left', tracking: null, upper: false, alpha: 1, stroke: null, strokeWidth: null, mode: 'fill', maxW: null }, o || {});
    if (str == null || String(str).trim() === '') return 0;
    let raw = String(str).replace(/\r/g, '').replace(/\n+/g, ' ').trim();
    if (opts.upper) raw = raw.toUpperCase();
    ctx.save();
    const applied = applyFont(ctx, c, opts.role, opts.size, opts.tracking);
    let size = opts.size;
    let width = rawWidth(ctx, raw, size, applied.tracking);
    if (opts.maxW && width > opts.maxW) {
      size = Math.max(6, (opts.size * opts.maxW) / width);
      applyFont(ctx, c, opts.role, size, opts.tracking);
      width = rawWidth(ctx, raw, size, applied.tracking);
    }
    if (c && c.__diag) {
      const left = opts.x - (opts.align === 'center' ? width / 2 : opts.align === 'right' ? width : 0);
      c.__diag.push({ kind: 'line', text: raw, x0: left, x1: left + width, y0: opts.y - size * 0.58, y1: opts.y + size * 0.58, size, lines: 1, clipped: false });
    }
    ctx.globalAlpha *= opts.alpha;
    ctx.lineJoin = 'round';
    if (opts.stroke && opts.mode !== 'stroke') {
      ctx.strokeStyle = opts.stroke;
      ctx.lineWidth = opts.strokeWidth == null ? size * 0.08 : opts.strokeWidth;
      drawRaw(ctx, raw, opts.x, opts.y, opts.align, applied.tracking, size, 'stroke');
    }
    if (opts.mode === 'stroke') {
      ctx.strokeStyle = opts.stroke || opts.color;
      ctx.lineWidth = opts.strokeWidth == null ? size * 0.02 : opts.strokeWidth;
      drawRaw(ctx, raw, opts.x, opts.y, opts.align, applied.tracking, size, 'stroke');
    } else {
      ctx.fillStyle = opts.color;
      drawRaw(ctx, raw, opts.x, opts.y, opts.align, applied.tracking, size, 'fill');
    }
    ctx.restore();
    return width;
  }

  /* ───────────────────────── Shape helpers ───────────────────────── */

  function rr(ctx, x, y, w, h, r) {
    const rad = Math.min(typeof r === 'number' ? r : 0, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.arcTo(x + w, y, x + w, y + rad, rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
    ctx.lineTo(x + rad, y + h);
    ctx.arcTo(x, y + h, x, y + h - rad, rad);
    ctx.lineTo(x, y + rad);
    ctx.arcTo(x, y, x + rad, y, rad);
    ctx.closePath();
  }

  function fillRR(ctx, x, y, w, h, r, fill, stroke, lineWidth) {
    rr(ctx, x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth || 2;
      ctx.stroke();
    }
  }

  function circle(ctx, x, y, r, fill, stroke, lineWidth) {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth || 2;
      ctx.stroke();
    }
  }

  function ring(ctx, x, y, r, stroke, lineWidth, alpha) {
    ctx.save();
    if (alpha != null) ctx.globalAlpha *= alpha;
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    ctx.restore();
  }

  function line(ctx, x1, y1, x2, y2, color, width, alpha, dash) {
    ctx.save();
    if (alpha != null) ctx.globalAlpha *= alpha;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 1;
    ctx.lineCap = 'butt';
    ctx.stroke();
    ctx.restore();
  }

  function polygon(ctx, pts, fill, stroke, lineWidth) {
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth || 1;
      ctx.stroke();
    }
  }

  function linear(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([p, col]) => g.addColorStop(p, col));
    return g;
  }

  function radial(ctx, x0, y0, r0, x1, y1, r1, stops) {
    const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
    stops.forEach(([p, col]) => g.addColorStop(p, col));
    return g;
  }

  /** Fine paper / film grain. Deterministic per seed. */
  function grain(ctx, color, alpha, count, seed, maxSize) {
    const r = rng(seed || 7);
    ctx.save();
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const x = r() * W;
      const y = r() * H;
      const s = 0.25 + r() * (maxSize || 0.95);
      ctx.globalAlpha = alpha * (0.35 + r() * 0.65);
      ctx.fillRect(x, y, s, s);
    }
    ctx.restore();
  }

  function sparkle(ctx, cx, cy, r, color, rot, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot || 0);
    ctx.globalAlpha *= alpha == null ? 1 : alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.12, -r * 0.12, r, 0);
    ctx.quadraticCurveTo(r * 0.12, r * 0.12, 0, r);
    ctx.quadraticCurveTo(-r * 0.12, r * 0.12, -r, 0);
    ctx.quadraticCurveTo(-r * 0.12, -r * 0.12, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function star(ctx, cx, cy, r, color, points, inner, rot) {
    const n = points || 5;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot || 0);
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const rad = i % 2 === 0 ? r : r * (inner || 0.45);
      const a = (Math.PI * i) / n - Math.PI / 2;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  function diamond(ctx, cx, cy, r, fill, stroke, lineWidth) {
    polygon(ctx, [[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]], fill, stroke, lineWidth);
  }

  function asterisk(ctx, cx, cy, r, color, width, spokes) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    const n = spokes || 8;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * i) / n;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.lineTo(cx - Math.cos(a) * r, cy - Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Faux barcode made of seeded bars. */
  function barcode(ctx, x, y, w, h, color, seed) {
    const r = rng(seed || 3);
    // (barcode bars are generated deterministically from the seed)
    ctx.save();
    ctx.fillStyle = color;
    let cx = x;
    while (cx < x + w - 2) {
      const bw = 1 + Math.floor(r() * 4) * (w / 110);
      const gap = 1 + Math.floor(r() * 3) * (w / 140);
      if (cx + bw > x + w) break;
      ctx.fillRect(cx, y, bw, h);
      cx += bw + gap;
    }
    ctx.restore();
  }

  /** Text along a full circle, starting at 12 o'clock, reading clockwise. */
  function ringText(ctx, c, str, o) {
    const opts = Object.assign({ cx: 500, cy: 500, radius: 380, role: 'bold', size: 24, color: '#000', tracking: 0.12, start: -Math.PI / 2, alpha: 1 }, o || {});
    const raw = String(str || '');
    if (!raw) return;
    const chars = Array.from(raw);
    ctx.save();
    applyFont(ctx, c, opts.role, opts.size, opts.tracking);
    ctx.fillStyle = opts.color;
    ctx.globalAlpha *= opts.alpha;
    ctx.textBaseline = 'middle';
    const step = (Math.PI * 2) / chars.length;
    for (let i = 0; i < chars.length; i++) {
      const a = opts.start + step * i;
      ctx.save();
      ctx.translate(opts.cx + Math.cos(a) * opts.radius, opts.cy + Math.sin(a) * opts.radius);
      ctx.rotate(a + Math.PI / 2);
      if (HAS_SPACING) {
        ctx.textAlign = 'center';
        ctx.fillText(chars[i], 0, 0);
      } else {
        ctx.textAlign = 'center';
        ctx.fillText(chars[i], 0, 0);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  /** Wavy horizontal band used by the softer PMSBF designs. */
  function waveBand(ctx, x, y, w, amp, waves, color, lineWidth) {
    ctx.save();
    ctx.beginPath();
    const steps = 80;
    for (let i = 0; i <= steps; i++) {
      const px = x + (w * i) / steps;
      const py = y + Math.sin((i / steps) * Math.PI * 2 * waves) * amp;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth || 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  /* ───────────────────────── Context + render ───────────────────────── */

  function makeContext(template, label, text) {
    const tx = text || {};
    return {
      W,
      H,
      label,
      template,
      p: template.palette,
      F: label.fonts,
      roles: Object.assign({ title: 'display', artist: 'bold', meta: 'body' }, template.roles || {}),
      o: template.options || {},
      text: {
        artist: String(tx.artist || '').trim(),
        title: String(tx.title || '').trim(),
        small: String(tx.small || '').trim(),
        date: String(tx.date || '').trim(),
      },
      idx: 0,
    };
  }

  function registerLayout(name, fn) {
    layouts[name] = fn;
  }

  /**
   * Draw a cover onto any square canvas.
   * The canvas is resized to size × size pixels; layout runs in 1000 × 1000 units.
   */
  function renderCover(canvas, opts) {
    const { template, label, text, size } = opts;
    const px = Math.max(1, Math.round(size || canvas.width || 1000));
    if (canvas.width !== px || canvas.height !== px) {
      canvas.width = px;
      canvas.height = px;
    }
    const ctx = canvas.getContext('2d');
    const c = makeContext(template, label, text);
    const fn = layouts[template.layout];
    if (opts.diagnostics) c.__diag = [];
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, px, px);
    ctx.setTransform(px / W, 0, 0, px / H, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowColor = 'rgba(0,0,0,0)';
    ctx.shadowBlur = 0;
    if (fn) {
      fn(ctx, c);
    } else {
      ctx.fillStyle = '#222';
      ctx.fillRect(0, 0, W, H);
      drawLine(ctx, c, 'Layout "' + template.layout + '" is not registered in layouts.js', { size: 26, x: 500, y: 500, color: '#fff', align: 'center' });
    }
    ctx.restore();
    // Auto-fit diagnostics, used by the browser tests when diagnostics: true.
    let report = null;
    if (opts.diagnostics) {
      const diag = c.__diag || [];
      const overflow = diag.some((d) => d.clipped || d.x0 < -1.5 || d.x1 > W + 1.5 || d.y0 < -1.5 || d.y1 > H + 1.5);
      canvas.dataset.overflow = overflow ? '1' : '0';
      report = { items: diag, overflow };
    } else {
      canvas.dataset.overflow = '0';
    }
    canvas.dataset.layout = template.layout;
    return report;
  }

  // Layout helpers are exposed through makeTools().
  function makeTools() {
    return {
      W, H, clamp, lerp, rgba, mix, rng, resolveFont, fontString, applyFont,
      fit, drawBlock, fitLine, drawLine, rawWidth, rr, fillRR, circle, ring, line,
      polygon, linear, radial, grain, sparkle, star, diamond, asterisk, barcode,
      ringText, waveBand,
    };
  }

  window.CoverCore = { W, H, layouts, registerLayout, renderCover, makeContext, makeTools, fit, drawBlock, drawLine, fitLine, rgba, mix, rng };
})();
