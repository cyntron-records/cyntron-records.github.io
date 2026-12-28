'use strict';

function roundRectPath(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === 'function') { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return; }
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y); ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr); ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h); ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr); ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

function fillRoundRect(ctx, x, y, w, h, r, fill) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function inkHeight(ctx, text) {
  const m = ctx.measureText(text);
  const asc = (m.actualBoundingBoxAscent !== undefined) ? m.actualBoundingBoxAscent : 0.72 * parseFloat(ctx.font.match(/(\d+(?:\.\d+)?)px/)[1]);
  const desc = (m.actualBoundingBoxDescent !== undefined) ? m.actualBoundingBoxDescent : 0;
  return { ascent: asc, descent: desc, height: asc + desc };
}

function trackedWidth(ctx, text, tracking) {
  let w = 0;
  for (const ch of text) w += ctx.measureText(ch).width;
  return w + tracking * Math.max(0, [...text].length - 1);
}

// Draw text with manual letter spacing. yTop is the visual top of the glyphs.

function drawTracked(ctx, x, yTop, text, font, fill, tracking, shadowFill) {
  ctx.save();
  ctx.font = font;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  const box = inkHeight(ctx, text);
  const baseY = yTop + box.ascent;
  if (shadowFill) {
    ctx.fillStyle = shadowFill;
    let cur = x;
    for (const ch of text) { ctx.fillText(ch, cur, baseY + 3); cur += ctx.measureText(ch).width + tracking; }
  }
  ctx.fillStyle = fill;
  let cur = x;
  for (const ch of text) { ctx.fillText(ch, cur, baseY); cur += ctx.measureText(ch).width + tracking; }
  ctx.restore();
  return box.height;
}

function splitLongWord(ctx, word, maxWidth) {
  const parts = [];
  let current = '';
  for (const ch of word) {
    if (current && ctx.measureText(current + ch).width > maxWidth) { parts.push(current); current = ch; }
    else current += ch;
  }
  if (current) parts.push(current);
  return parts;
}

function wrapText(ctx, text, maxWidth, maxLines, hardSplit) {
  const paragraphs = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  if (!paragraphs.length) paragraphs.push('Untitled');
  const lines = [];
  let current = '';
  for (let pi = 0; pi < paragraphs.length; pi++) {
    if (pi > 0 && current) {
      lines.push(current); current = '';
      if (maxLines !== null && lines.length >= maxLines) return null;
    }
    for (const word of paragraphs[pi].split(/\s+/)) {
      let parts;
      if (ctx.measureText(word).width > maxWidth) {
        if (!hardSplit) return null;
        parts = splitLongWord(ctx, word, maxWidth);
      } else {
        parts = [word];
      }
      for (const part of parts) {
        if (!current) current = part;
        else if (ctx.measureText(current + ' ' + part).width <= maxWidth) current += ' ' + part;
        else { lines.push(current); current = part; }
        if (maxLines !== null && lines.length + (current ? 1 : 0) > maxLines) return null;
      }
    }
  }
  if (current) lines.push(current);
  if (maxLines !== null && lines.length > maxLines) return null;
  return lines;
}

function ellipsize(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let shortened = text;
  while (shortened && ctx.measureText(shortened.replace(/\s+$/, '') + '\u2026').width > maxWidth) {
    shortened = shortened.slice(0, -1);
  }
  return shortened ? shortened.replace(/\s+$/, '') + '\u2026' : '\u2026';
}

function fitTitle(ctx, text, maxWidth, maxLines, maxSize, minSize) {
  text = (text || '').trim() || 'Untitled';
  for (let size = maxSize; size >= minSize; size -= 2) {
    ctx.font = FONT_TITLE(size);
    const lines = wrapText(ctx, text, maxWidth, maxLines, false);
    if (lines) return { size, lines };
  }
  ctx.font = FONT_TITLE(minSize);
  const all = wrapText(ctx, text, maxWidth, null, true) || ['Untitled'];
  const lines = all.slice(0, maxLines);
  if (all.length > maxLines) lines[lines.length - 1] = ellipsize(ctx, all.slice(maxLines - 1).join(' '), maxWidth);
  return { size: minSize, lines };
}

function fitSingleLine(ctx, text, fontFn, maxWidth, maxSize, minSize) {
  for (let size = maxSize; size >= minSize; size -= 2) {
    ctx.font = fontFn(size);
    if (ctx.measureText(text).width <= maxWidth) return { size, text };
  }
  ctx.font = fontFn(minSize);
  return { size: minSize, text: ellipsize(ctx, text, maxWidth) };
}
