'use strict';

function makePlaceholderArt() {
  const size = 1200;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, 'rgb(20,10,38)'); g.addColorStop(1, 'rgb(66,16,37)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);

  const glow = (cx, cy, radius, color, strength) => {
    const rg = ctx.createRadialGradient(cx * size, cy * size, 0, cx * size, cy * size, radius * size);
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, a = strength * Math.pow(1 - t, 2);
      rg.addColorStop(t, `rgba(${color[0]},${color[1]},${color[2]},${a})`);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = rg; ctx.fillRect(0, 0, size, size);
    ctx.restore();
  };
  glow(0.80, 0.78, 0.70, [150, 42, 20], 0.75);
  glow(0.14, 0.18, 0.60, [74, 28, 122], 0.65);

  // Retro sun with cut bands.
  const cx = 0.5 * size, cy = 0.545 * size, radius = 0.275 * size;
  const sun = document.createElement('canvas'); sun.width = sun.height = size;
  const sctx = sun.getContext('2d');
  const sg = sctx.createLinearGradient(0, cy - radius, 0, cy + radius);
  sg.addColorStop(0, 'rgb(255,224,118)'); sg.addColorStop(1, 'rgb(255,76,48)');
  sctx.fillStyle = sg;
  sctx.beginPath(); sctx.arc(cx, cy, radius, 0, Math.PI * 2); sctx.fill();
  sctx.globalCompositeOperation = 'destination-out';
  for (let k = 0; ; k++) {
    const topY = cy + 0.22 * radius + k * radius * 0.155;
    if (topY >= cy + radius) break;
    sctx.fillRect(0, topY, size, 2 + k * 3.0);
  }
  ctx.save(); ctx.globalAlpha = 245 / 255; ctx.drawImage(sun, 0, 0); ctx.restore();

  // Top small line.
  const smallSize = Math.round(size * 0.030), smallTrack = size * 0.0045;
  const label = 'SOFTMAP PRESENTS';
  ctx.font = FONT_UI(smallSize);
  const lw = trackedWidth(ctx, label, smallTrack);
  drawTracked(ctx, (size - lw) / 2, size * 0.085, label, FONT_UI(smallSize), rgba(TEXT, 225 / 255), smallTrack, 'rgba(0,0,0,0.59)');

  // Main wordmark across the sun.
  const word = 'SOFTMAP';
  const wSize = Math.round(size * 0.215);
  ctx.font = FONT_TITLE(wSize);
  const wm = ctx.measureText(word);
  const wx = (size - wm.width) / 2;
  const wbox = inkHeight(ctx, word);
  const wBase = size * 0.56 + wbox.ascent;
  ctx.save();
  ctx.font = FONT_TITLE(wSize); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(0,0,0,0.647)'; ctx.fillText(word, size / 2, wBase + size * 0.007);
  ctx.fillStyle = rgba(TEXT, 1); ctx.fillText(word, size / 2, wBase);
  ctx.restore();

  // Bottom tagline.
  const tag = 'NEW RELEASE';
  const tSize = Math.round(size * 0.032), tTrack = size * 0.006;
  ctx.font = FONT_ARTIST(tSize);
  const tw = trackedWidth(ctx, tag, tTrack);
  drawTracked(ctx, (size - tw) / 2, size * 0.885, tag, FONT_ARTIST(tSize), rgba(ACCENT_LIGHT, 245 / 255), tTrack, 'rgba(0,0,0,0.59)');

  return c;
}

function makeBackground(art, width, height, compact) {
  const zoom = compact ? 1.14 : 1.12;
  const iw = art.width, ih = art.height;
  const cropW = iw / zoom, cropH = ih / zoom;
  const left = (iw - cropW) / 2;
  const top = (ih - cropH) * 0.44;
  const c = document.createElement('canvas'); c.width = width; c.height = height;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (typeof ctx.filter === 'string') {
    // Zoomed, blurred cover fill. Draw past the edges so the blur has no dark border.
    const blurPx = compact ? 38 : 52;
    const pad = blurPx * 2.5;
    const outW = width + pad * 2, outH = height + pad * 2;
    const scale = Math.max(outW / cropW, outH / cropH);
    const sw = outW / scale, sh = outH / scale;
    const sx = left + (cropW - sw) * 0.5;
    const sy = top + (cropH - sh) * 0.45;
    ctx.filter = `blur(${blurPx}px) saturate(1.35) brightness(0.82)`;
    ctx.drawImage(art, sx, sy, sw, sh, -pad, -pad, outW, outH);
    ctx.filter = 'none';
  } else {
    // Fallback for browsers without canvas filters: downscale, then upscale with smoothing.
    const scale = Math.max(width / cropW, height / cropH);
    const sw = width / scale, sh = height / scale;
    const sx = left + (cropW - sw) * 0.5;
    const sy = top + (cropH - sh) * 0.45;
    const small = document.createElement('canvas');
    const factor = compact ? 26 : 36;
    small.width = Math.max(8, Math.round(width / factor));
    small.height = Math.max(8, Math.round(height / factor));
    const sctx = small.getContext('2d');
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'high';
    if (typeof sctx.filter === 'string') sctx.filter = 'saturate(1.35) brightness(0.82)';
    sctx.drawImage(art, sx, sy, sw, sh, 0, 0, small.width, small.height);
    ctx.drawImage(small, 0, 0, small.width, small.height, 0, 0, width, height);
  }

  const stopY = compact ? [0, 0.35, 0.72, 1] : [0, 0.32, 0.66, 1];
  const stopA = compact ? [95, 48, 112, 224] : [115, 42, 108, 236];
  const gr = ctx.createLinearGradient(0, 0, 0, height);
  for (let i = 0; i < stopY.length; i++) gr.addColorStop(stopY[i], `rgba(7,5,16,${stopA[i] / 255})`);
  ctx.fillStyle = gr; ctx.fillRect(0, 0, width, height);
  return c;
}

function drawCoverTile(ctx, art, x, y, size, radius) {
  // Soft drop shadow: fill the rounded shape in black with a canvas shadow, then draw the art over it.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.72)';
  ctx.shadowBlur = radius * 1.75;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 24;
  fillRoundRect(ctx, x, y, size, size, radius, '#000');
  ctx.restore();

  const iw = art.width, ih = art.height;
  const side = Math.min(iw, ih);
  const sx = (iw - side) / 2, sy = (ih - side) / 2;
  ctx.save();
  roundRectPath(ctx, x, y, size, size, radius);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(art, sx, sy, side, side, x, y, size, size);
  ctx.restore();

  roundRectPath(ctx, x + 1, y + 1, size - 2, size - 2, Math.max(0, radius - 1));
  ctx.strokeStyle = 'rgba(255,255,255,0.227)';
  ctx.lineWidth = 2;
  ctx.stroke();
}
