'use strict';

function buildSignals(seconds, analysis) {
  const sr = ANALYSIS_SR;
  const hop = pyRound(HOP_SEC * sr);
  const frame = pyRound(FRAME_SEC * sr);
  const count = Math.ceil(analysis.full.length / hop);
  const eFull = frameEnergies(analysis.full, frame, hop, count);
  const eBass = frameEnergies(analysis.bass, frame, hop, count);
  const eHigh = frameEnergies(analysis.high, frame, hop, count);
  const intensity = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const energy = BASS_WEIGHT * eBass[i] + FULL_WEIGHT * eFull[i] + HIGH_WEIGHT * eHigh[i];
    intensity[i] = Math.sqrt(Math.max(energy, 0));
  }
  return {
    full: analysis.full,
    bass: analysis.bass,
    high: analysis.high,
    hop,
    intensity,
    cumsums: [bandCumsum(analysis.bass), bandCumsum(analysis.full), bandCumsum(analysis.high)],
    totalSamples: analysis.full.length,
    effectiveDuration: Math.min(seconds, analysis.full.length / sr),
  };
}

function windowIntensity(cumsums, t0, t1, totalSamples) {
  const [cBass, cFull, cHigh] = cumsums;
  const start = Math.min(Math.max(Math.round(t0), 0), totalSamples);
  const end = Math.min(Math.max(Math.round(t1), 0), totalSamples);
  if (end <= start) return 0;
  const len = Math.max(end - start, 1);
  const energy = (
    BASS_WEIGHT * (cBass[end] - cBass[start]) +
    FULL_WEIGHT * (cFull[end] - cFull[start]) +
    HIGH_WEIGHT * (cHigh[end] - cHigh[start])
  ) / len;
  return Math.sqrt(Math.max(energy, 0));
}

function selectWindow(signals, duration, override) {
  const { intensity, cumsums, totalSamples, effectiveDuration } = signals;
  let peak = 0;
  for (let i = 0; i < intensity.length; i++) if (intensity[i] > peak) peak = intensity[i];
  if (!intensity.length || peak < 1e-6) {
    throw new Error('The track appears to be silent, so there is no hard section to find.');
  }
  if (effectiveDuration + 1e-6 < duration) {
    throw new Error(`The track is ${effectiveDuration.toFixed(2)} s long, shorter than the requested ${trimNum(duration)} s. Use a smaller clip length.`);
  }
  const hopSamples = pyRound(HOP_SEC * ANALYSIS_SR);
  const jumpSamples = pyRound(JUMP_SEC * ANALYSIS_SR);
  const winFrames = Math.max(1, pyRound(duration / HOP_SEC));
  const maxStart = Math.max(0, effectiveDuration - duration);
  let maxIdx = Math.floor(maxStart / HOP_SEC + 1e-6);
  maxIdx = Math.min(maxIdx, intensity.length - winFrames);
  maxIdx = Math.max(0, maxIdx);

  const csum = new Float64Array(intensity.length + 1);
  for (let i = 0; i < intensity.length; i++) csum[i + 1] = csum[i] + intensity[i];
  const meanWindow = idx => (csum[idx + winFrames] - csum[idx]) / winFrames;
  const win = (t0, t1) => windowIntensity(cumsums, t0, t1, totalSamples);

  let start, startIdx, mean, pre, post, mode;
  if (override === null) {
    let bestIdx = 0, bestScore = -Infinity, bestPre = 0, bestPost = 0;
    for (let idx = 0; idx <= maxIdx; idx++) {
      const meanI = (csum[idx + winFrames] - csum[idx]) / winFrames;
      const s = idx * hopSamples;
      const before = win(s - jumpSamples, s);
      const after = win(s, s + jumpSamples);
      const jump = Math.max(0, after - before);
      const objective = meanI + JUMP_WEIGHT * jump;
      if (objective > bestScore) {
        bestScore = objective; bestIdx = idx; bestPre = before; bestPost = after;
      }
    }
    startIdx = bestIdx;
    start = round6(startIdx * HOP_SEC);
    start = Math.min(start, maxStart);
    mean = meanWindow(startIdx);
    pre = bestPre;
    post = bestPost;
    mode = 'auto';
  } else {
    start = Math.min(Math.max(override, 0), maxStart);
    startIdx = Math.min(Math.max(pyRound(start / HOP_SEC), 0), maxIdx);
    mean = meanWindow(startIdx);
    const sample = Math.round(start * ANALYSIS_SR);
    pre = win(sample - jumpSamples, sample);
    post = win(sample, sample + jumpSamples);
    mode = 'manual';
  }

  const end = start + duration;
  const jumpDb = pre < 1e-6 ? null : 20 * Math.log10(Math.max(post, 1e-9) / pre);
  const score = mean <= 0 ? 0 : Math.max(0, Math.min(100, 100 + 20 * Math.log10(mean)));
  const clampedFrom = (override !== null && override > maxStart) ? override : null;
  return { start, end, mode, score, mean, jumpDb, clampedFrom, maxStart };
}

function visualEnvelope(full, start, duration) {
  const sr = ANALYSIS_SR;
  const i0 = Math.max(0, Math.round(start * sr));
  const need = Math.max(1, Math.round(duration * sr));
  const segment = new Float32Array(need);
  const take = Math.min(need, Math.max(0, full.length - i0));
  if (take > 0) segment.set(full.subarray(i0, i0 + take));
  const hop = pyRound(0.02 * sr);
  const frame = pyRound(0.04 * sr);
  const count = Math.max(1, Math.ceil(need / hop));
  const energy = frameEnergies(segment, frame, hop, count);
  const env = new Float64Array(count);
  for (let i = 0; i < count; i++) env[i] = Math.sqrt(Math.max(energy[i], 0));
  const sorted = Float64Array.from(env).sort();
  const pos = (sorted.length - 1) * 0.97;
  const lo = Math.floor(pos), hi = Math.min(sorted.length - 1, lo + 1);
  const ref = sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
  if (ref < 1e-9) return { values: new Float64Array(count), hop: hop / sr };
  for (let i = 0; i < count; i++) env[i] = Math.min(1, Math.max(0, env[i] / ref));
  return { values: env, hop: hop / sr };
}

function waveformValues(t, env, envHop, duration, fadeIn, fadeOut, bars, step) {
  const values = new Float64Array(bars);
  const center = Math.floor(bars / 2);
  for (let i = 0; i < bars; i++) {
    const tau = t + (i - center) * step;
    if (tau < 0 || tau > duration) continue;
    const local = Math.min(1, Math.max(0, tau / fadeIn)) * Math.min(1, Math.max(0, (duration - tau) / fadeOut));
    const idx = tau / envHop;
    let val;
    if (idx <= 0) val = env.length ? env[0] : 0;
    else if (idx >= env.length - 1) val = env.length ? env[env.length - 1] : 0;
    else { const j = Math.floor(idx); val = env[j] + (env[j + 1] - env[j]) * (idx - j); }
    values[i] = Math.min(1, Math.max(0, val * local));
  }
  return values;
}

// ---------------------------------------------------------------------------
// Canvas drawing (mirrors the layout in promo-loop.py)

// ---------------------------------------------------------------------------
const FONT_TITLE = s => `400 ${s}px Anton, Impact, "Arial Narrow", sans-serif`;
const FONT_UI = s => `600 ${s}px "Barlow Condensed", "Arial Narrow", sans-serif`;
const FONT_ARTIST = s => `700 ${s}px "Barlow Condensed", "Arial Narrow", sans-serif`;
