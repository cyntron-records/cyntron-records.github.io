'use strict';

function drawTopBar(ctx, width, compact) {
  const margin = compact ? 56 : 84;
  const centerY = compact ? 64 : 108;
  const brandSize = compact ? 30 : 38;
  const brandTrack = compact ? 6.0 : 7.5;
  ctx.font = FONT_UI(brandSize);
  const brandBox = inkHeight(ctx, 'SOFTMAP');

  const dotTop = centerY - (compact ? 10 : 12);
  fillRoundRect(ctx, margin, dotTop, compact ? 7 : 8, compact ? 20 : 24, 4, rgba(ACCENT, 1));
  drawTracked(ctx, margin + (compact ? 20 : 23), centerY - brandBox.height / 2,
    'SOFTMAP', FONT_UI(brandSize), rgba(TEXT, 242 / 255), brandTrack, 'rgba(0,0,0,0.59)');

  const pillText = 'NEW DROP';
  const pillSize = compact ? 24 : 28;
  const pillTrack = compact ? 2.2 : 2.6;
  ctx.font = FONT_UI(pillSize);
  const textW = trackedWidth(ctx, pillText, pillTrack);
  const pillH = compact ? 42 : 48;
  const padX = compact ? 22 : 25;
  const x2 = width - margin;
  const x1 = x2 - (textW + 2 * padX);
  const y1 = centerY - pillH / 2;
  fillRoundRect(ctx, x1, y1, x2 - x1, pillH, pillH / 2, rgba(ACCENT, 1));
  const pbox = inkHeight(ctx, pillText);
  drawTracked(ctx, x1 + padX, centerY - pbox.height / 2, pillText, FONT_UI(pillSize), rgba(INK, 1), pillTrack, null);
}

function drawTextBlock(ctx, width, compact, title, artist) {
  const maxWidth = compact ? 944 : 920;
  const regionTop = compact ? 758 : 1372;
  const regionBottom = compact ? 1034 : 1786;
  const fit = fitTitle(ctx, title, maxWidth, 2, compact ? 98 : 122, compact ? 42 : 46);
  ctx.font = FONT_TITLE(fit.size);
  const boxes = fit.lines.map(line => inkHeight(ctx, line));
  const heights = boxes.map(b => b.height);
  const leading = Math.round(fit.size * 0.10);
  const titleH = heights.reduce((a, b) => a + b, 0) + leading * (fit.lines.length - 1);

  artist = (artist || '').replace(/\s+/g, ' ').trim();
  let artistFit = null, artistBox = null, artistH = 0;
  const gap = compact ? 14 : 24;
  if (artist) {
    artistFit = fitSingleLine(ctx, artist, FONT_ARTIST, maxWidth, compact ? 44 : 62, compact ? 26 : 34);
    ctx.font = FONT_ARTIST(artistFit.size);
    artistBox = inkHeight(ctx, artistFit.text);
    artistH = artistBox.height;
  }
  const blockH = artist ? titleH + gap + artistH : titleH;
  const top = regionTop + Math.max(0, (regionBottom - regionTop - blockH) / 2);
  const cx = width / 2;
  const shadowDy = compact ? 4 : 6;

  let cursor = top;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (let i = 0; i < fit.lines.length; i++) {
    const baseY = cursor + boxes[i].ascent;
    ctx.font = FONT_TITLE(fit.size);
    ctx.fillStyle = 'rgba(0,0,0,0.647)';
    ctx.fillText(fit.lines[i], cx, baseY + shadowDy);
    ctx.fillStyle = rgba(TEXT, 1);
    ctx.fillText(fit.lines[i], cx, baseY);
    cursor += heights[i] + leading;
  }

  if (artistFit) {
    const baseY = top + titleH + gap + artistBox.ascent;
    ctx.font = FONT_ARTIST(artistFit.size);
    ctx.fillStyle = 'rgba(0,0,0,0.588)';
    ctx.fillText(artistFit.text, cx, baseY + (compact ? 2 : 3));
    ctx.fillStyle = rgba(ARTIST, 1);
    ctx.fillText(artistFit.text, cx, baseY);
  }
}

function drawWaveform(ctx, values, spec) {
  const { bars, barW, gap, cx, cy, minHalf, maxHalf, glow } = spec;
  const totalW = bars * barW + (bars - 1) * gap;
  const x0 = cx - totalW / 2;
  fillRoundRect(ctx, x0 - 6, cy - 2, totalW + 12, 4, 2, 'rgba(255,255,255,0.102)');
  const center = (bars - 1) / 2;
  for (let i = 0; i < bars; i++) {
    const value = values[i];
    const half = minHalf + maxHalf * Math.pow(value, 0.72);
    const bx = x0 + i * (barW + gap);
    const side = Math.abs(i - center) / Math.max(center, 1);
    const r = Math.round(ACCENT_LIGHT[0] + (ACCENT[0] - ACCENT_LIGHT[0]) * side);
    const g = Math.round(ACCENT_LIGHT[1] + (ACCENT[1] - ACCENT_LIGHT[1]) * side);
    const b = Math.round(ACCENT_LIGHT[2] + (ACCENT[2] - ACCENT_LIGHT[2]) * side);
    fillRoundRect(ctx, bx - glow, cy - half - glow * 1.3, barW + 2 * glow, 2 * half + 2 * glow * 1.3, barW / 2 + glow, `rgba(${r},${g},${b},0.094)`);
    fillRoundRect(ctx, bx, cy - half, barW, 2 * half, barW / 2, `rgb(${r},${g},${b})`);
  }
}

function waveSpec(compact) {
  return compact
    ? { cx: 540, cy: 711, bars: 45, barW: 5, gap: 8, maxHalf: 33, minHalf: 4, glow: 3, step: 0.022 }
    : { cx: 540, cy: 1242, bars: 59, barW: 6, gap: 9, maxHalf: 86, minHalf: 5, glow: 4, step: 0.022 };
}

// Build the static base image for one format (off-screen canvas).

function buildBase(fmt, art, title, artist) {
  const compact = fmt === 'square';
  const width = 1080, height = compact ? 1080 : 1920;
  const base = document.createElement('canvas'); base.width = width; base.height = height;
  const ctx = base.getContext('2d');
  ctx.drawImage(makeBackground(art, width, height, compact), 0, 0);
  drawCoverTile(ctx, art, compact ? 270 : 90, compact ? 122 : 224, compact ? 540 : 900, compact ? 24 : 32);
  drawTopBar(ctx, width, compact);
  drawTextBlock(ctx, width, compact, title, artist);
  return { base, wave: els.wave.checked ? waveSpec(compact) : null, width, height };
}

function currentArt() {
  return state.cover || state.placeholder || (state.placeholder = makePlaceholderArt());
}

function getClipSettings() {
  const duration = Number(els.dur.value);
  const fps = Number(els.fps.value);
  const startRaw = els.start.value.trim();
  const override = startRaw === '' ? null : Number(startRaw);
  return { duration, fps, override, title: els.title.value, artist: els.artist.value };
}

function validateClipInputs(s) {
  if (!isFinite(s.duration) || s.duration <= 0) throw new Error('Clip length must be a positive number of seconds.');
  if (s.duration > 3600) throw new Error('Clip length is too large. Use a value up to 3600 seconds.');
  if (s.override !== null && (!isFinite(s.override) || s.override < 0)) throw new Error('Start time must be zero or a positive number of seconds.');
  if (!(s.fps >= 15 && s.fps <= 60)) throw new Error('FPS must be between 15 and 60.');
  return s;
}

// ---------------------------------------------------------------------------
// Preview

// ---------------------------------------------------------------------------

function frameAt(ctx, canvas, built, t) {
  ctx.drawImage(built.base, 0, 0);
  if (built.wave && state.env && state.pick) {
    const s = getClipSettings();
    const duration = s.duration;
    const fadeIn = Math.min(0.06, duration * 0.1);
    const fadeOut = Math.min(1.0, duration * 0.25);
    const values = waveformValues(t, state.env.values, state.env.hop, duration, fadeIn, fadeOut, built.wave.bars, built.wave.step);
    drawWaveform(ctx, values, built.wave);
  }
}
