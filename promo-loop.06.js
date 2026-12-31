'use strict';

async function refreshPreview() {
  await ensureFonts();
  const s = getClipSettings();
  const art = currentArt();
  for (const fmt of ['vertical', 'square']) {
    const canvas = fmt === 'square' ? els.cvSq : els.cvVert;
    const fig = fmt === 'square' ? els.figSq : els.figVert;
    const ctx = canvas.getContext('2d');
    try {
      if (!state.audio || !state.pick || !isFinite(s.duration) || s.duration <= 0) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        fig.classList.add('empty');
        continue;
      }
      const built = buildBase(fmt, art, s.title, s.artist);
      state.bases[fmt] = built;
      const t = Math.min(s.duration * 0.25, Math.max(0, s.duration - 0.5));
      frameAt(ctx, canvas, built, t);
      fig.classList.remove('empty');
    } catch (e) {
      fig.classList.add('empty');
    }
  }
}

// ---------------------------------------------------------------------------
// Analysis flow

// ---------------------------------------------------------------------------

function showPick(signals, pick, duration, durationTrack) {
  const rows = [
    ['Track', state.audio.name],
    ['Length', `${durationTrack.toFixed(3)} s`],
    [`Window (${pick.mode === 'auto' ? 'auto pick' : 'manual start'})`,
      `${pick.start.toFixed(3)} s \u2192 ${pick.end.toFixed(3)} s  (${formatTime(pick.start)} \u2192 ${formatTime(pick.end)})`],
    ['Clip length', `${trimNum(duration)} s`],
    ['Energy score', `${pick.score.toFixed(1)} / 100  (mean bass-weighted RMS; 100 = 0 dBFS)`],
    ['Jump at start', pick.jumpDb === null
      ? 'n/a (starts at the beginning or from silence)'
      : `${pick.jumpDb >= 0 ? '+' : ''}${pick.jumpDb.toFixed(1)} dB`],
  ];
  let html = rows.map(([k, v]) => `<div class="row"><span>${k}</span><b>${escapeHtml(v)}</b></div>`).join('');
  if (pick.clampedFrom !== null) {
    html += `<div class="note">Note: the requested start (${pick.clampedFrom.toFixed(3)} s) was clamped to ${pick.start.toFixed(3)} s to keep a full ${trimNum(duration)} s clip.</div>`;
  }
  els.pick.innerHTML = html;
  els.pick.hidden = false;
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function runPick() {
  if (!state.audio) return;
  let s;
  try {
    s = validateClipInputs(getClipSettings());
  } catch (e) {
    state.pick = null; state.env = null;
    els.pick.hidden = true;
    els.render.disabled = true;
    setStatus(e.message, true);
    refreshPreview();
    return;
  }
  try {
    const signals = state.audio.signals;
    const pick = selectWindow(signals, s.duration, s.override);
    state.pick = pick;
    state.env = visualEnvelope(signals.full, pick.start, s.duration);
    showPick(signals, pick, s.duration, state.audio.buffer.duration);
    els.render.disabled = state.rendering;
    setStatus(`Window ready: ${pick.start.toFixed(3)} s \u2192 ${pick.end.toFixed(3)} s. Press Render clips when the look is right.`);
  } catch (e) {
    state.pick = null; state.env = null;
    els.pick.hidden = true;
    els.render.disabled = true;
    setStatus(e.message, true);
  }
  refreshPreview();
}

async function onAudioChosen(file) {
  if (!file) return;
  els.pick.hidden = true;
  els.render.disabled = true;
  setStatus('Decoding ' + file.name + '\u2026');
  try {
    const buffer = await decodeAudioFile(file);
    setStatus('Finding the hardest section\u2026');
    const analysis = await analyzeBuffer(buffer);
    state.audio = { name: file.name, buffer, signals: buildSignals(buffer.duration, analysis) };
    if (!state.titleTouched || !els.title.value.trim()) {
      els.title.value = file.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim();
    }
    runPick();
  } catch (e) {
    state.audio = null; state.pick = null; state.env = null;
    els.pick.hidden = true;
    els.render.disabled = true;
    setStatus(e.message || String(e), true);
    refreshPreview();
  }
}

// ---------------------------------------------------------------------------
// Encoding (WebCodecs + mp4-muxer)

// ---------------------------------------------------------------------------

function videoEncoderConfig(codec, width, height, fps, hw) {
  const cfg = { codec, width, height, bitrate: VIDEO_BITRATE, framerate: fps };
  if (codec.startsWith('avc1')) cfg.avc = { format: 'avc' };
  if (hw) cfg.hardwareAcceleration = hw;
  return cfg;
}

// Many browsers only expose some H.264 profiles/levels or one encoder path (hardware or
// software). Try them all with a real probe, then fall back to VP9 and AV1 in MP4.
async function pickVideoCodec(width, height, fps) {
  if (typeof VideoEncoder === 'undefined') return null;
  const candidates = [];
  for (const hw of [null, 'prefer-software', 'prefer-hardware']) {
    for (const profile of ['avc1.6400', 'avc1.4d00', 'avc1.42e0']) {
      for (const level of ['28', '29', '2a', '32', '33', '34']) {
        candidates.push({ codec: profile + level, mux: 'avc', label: 'H.264', hw });
      }
    }
  }
  for (const hw of [null, 'prefer-software']) {
    candidates.push({ codec: 'vp09.00.10.08', mux: 'vp9', label: 'VP9', hw });
  }
  for (const hw of [null, 'prefer-software']) {
    candidates.push({ codec: 'av01.0.08M.08', mux: 'av1', label: 'AV1', hw });
  }
  for (const cand of candidates) {
    const cfg = videoEncoderConfig(cand.codec, width, height, fps, cand.hw);
    try {
      const res = await VideoEncoder.isConfigSupported(cfg);
      if (res && res.supported && await videoCodecWorks(cfg)) return cand;
    } catch (e) { /* try next */ }
  }
  return null;
}

// isConfigSupported can report AAC as supported even when the encoder fails on the first
// frame, so encode a tiny silent chunk to be sure before choosing the codec.

async function audioCodecWorks(codec) {
  try {
    let failed = null;
    const encoder = new AudioEncoder({
      output: () => {},
      error: e => { failed = e; },
    });
    encoder.configure({ codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 });
    const probe = new AudioData({
      format: 'f32-planar', sampleRate: 48000, numberOfFrames: 1024, numberOfChannels: 2,
      timestamp: 0, data: new Float32Array(2048),
    });
    encoder.encode(probe);
    probe.close();
    await encoder.flush();
    encoder.close();
    return !failed;
  } catch (e) {
    return false;
  }
}

// Only AAC is accepted. An MP4 with Opus audio is rejected by TikTok and some
// other players, so the render is blocked when AAC is not available.
async function pickAudioCodec() {
  if (typeof AudioEncoder === 'undefined') return null;
  const codec = 'mp4a.40.2';
  try {
    const res = await AudioEncoder.isConfigSupported({ codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 });
    if (!res || !res.supported) return null;
  } catch (e) { return null; }
  return (await audioCodecWorks(codec)) ? codec : null;
}

async function renderClipAudio(buffer, start, duration) {
  const sr = 48000;
  const length = Math.max(1, Math.round(duration * sr));
  const off = new OfflineAudioContext(2, length, sr);
  const src = off.createBufferSource();
  src.buffer = buffer;
  const gain = off.createGain();
  const fadeIn = Math.min(0.06, duration * 0.1);
  const fadeOut = Math.min(1.0, duration * 0.25);
  const fadeStart = Math.max(fadeIn, duration - fadeOut);
  gain.gain.setValueAtTime(0, 0);
  gain.gain.linearRampToValueAtTime(1, fadeIn);
  gain.gain.setValueAtTime(1, fadeStart);
  gain.gain.linearRampToValueAtTime(0, duration);
  src.connect(gain).connect(off.destination);
  src.start(0, start, duration);
  const rendered = await off.startRendering();
  return { ch0: rendered.getChannelData(0), ch1: rendered.getChannelData(1), length, sampleRate: sr };
}
