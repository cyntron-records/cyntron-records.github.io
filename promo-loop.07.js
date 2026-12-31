'use strict';

// Full text of an encoder error: the DOMException name plus its message.
function errorText(e) {
  if (!e) return 'unknown error';
  if (typeof e === 'string') return e;
  const name = e.name && e.name !== 'Error' ? e.name + ': ' : '';
  const message = e.message ? e.message : String(e);
  return name + message;
}

function videoFail(e, label, video, step) {
  const codec = video ? ' [' + video.codec + (video.hw ? ', ' + video.hw : '') + ']' : '';
  const err = new Error((label || 'Video') + ' video encoding failed at the ' + (step || 'encode') +
    ' step in this browser' + codec + ': ' + errorText(e) + '. No clip was saved.');
  err.promoVideo = true;
  return err;
}

// isConfigSupported can report a video codec as supported even when the encoder fails
// on the first frames, so encode two tiny test frames before choosing the codec.
async function videoCodecWorks(cfg) {
  let failed = null;
  try {
    const enc = new VideoEncoder({ output: () => {}, error: e => { failed = e; } });
    enc.configure(cfg);
    const cv = document.createElement('canvas');
    cv.width = cfg.width; cv.height = cfg.height;
    cv.getContext('2d').fillRect(0, 0, cfg.width, cfg.height);
    for (let i = 0; i < 2; i++) {
      const f = new VideoFrame(cv, { timestamp: i * 33333, duration: 33333 });
      enc.encode(f, { keyFrame: i === 0 });
      f.close();
    }
    await enc.flush();
    enc.close();
    if (failed) return { ok: false, error: errorText(failed) };
    return { ok: true, error: '' };
  } catch (e) { return { ok: false, error: errorText(e) }; }
}

// Resolve when the encoder is ready for more input, with a short timeout so a browser
// that does not fire dequeue events cannot stall the render.
function waitForDequeue(encoder, ms) {
  return new Promise(resolve => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      encoder.removeEventListener('dequeue', done);
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(done, ms || 25);
    encoder.addEventListener('dequeue', done);
  });
}

async function encodeAudioTrack(muxer, audioCodec, muxName, buffer, start, duration, onProgress) {
  const clip = await renderClipAudio(buffer, start, duration);
  let encodeError = null;
  let encodeStep = 'encode';
  const encoder = new AudioEncoder({
    output: (chunk, meta) => {
      if (encodeError) return;
      try { muxer.addAudioChunk(chunk, meta); } catch (e) { encodeError = e; encodeStep = 'MP4 muxer'; }
    },
    error: e => { if (!encodeError) { encodeError = e; encodeStep = 'encode'; } },
  });
  try {
    encoder.configure({ codec: audioCodec, sampleRate: clip.sampleRate, numberOfChannels: 2, bitrate: 192000 });
    const chunkFrames = 2048;
    for (let offset = 0; offset < clip.length; offset += chunkFrames) {
      if (state.cancel) throw new Error('Cancelled.');
      if (encodeError) throw encodeError;
      const n = Math.min(chunkFrames, clip.length - offset);
      const data = new Float32Array(n * 2);
      data.set(clip.ch0.subarray(offset, offset + n), 0);
      data.set(clip.ch1.subarray(offset, offset + n), n);
      const audioData = new AudioData({
        format: 'f32-planar', sampleRate: clip.sampleRate, numberOfFrames: n, numberOfChannels: 2,
        timestamp: Math.round(offset / clip.sampleRate * 1e6), data,
      });
      encoder.encode(audioData);
      audioData.close();
      while (encoder.encodeQueueSize > 6) await yieldToUi();
      if (offset % (chunkFrames * 64) === 0) onProgress(offset / clip.length);
    }
    await encoder.flush();
    encoder.close();
    if (encodeError) throw encodeError;
  } catch (e) {
    if (e && e.message === 'Cancelled.') throw e;
    const err = new Error('AAC audio encoding failed in this browser at the ' + (e && e.promoStep ? e.promoStep : 'encode') +
      ' step: ' + errorText(e) + '. No clip was saved. AAC is required because TikTok and some players reject Opus audio.');
    err.promoAudio = true;
    throw err;
  }
  onProgress(1);
}

async function renderVariant(fmt, s, video, audioCodec, onProgress) {
  const label = fmt === 'square' ? 'square' : 'vertical';
  const built = state.bases[fmt] || buildBase(fmt, currentArt(), s.title, s.artist);
  state.bases[fmt] = built;
  const { base, wave, width, height } = built;
  const canvas = fmt === 'square' ? els.cvSq : els.cvVert;
  const ctx = canvas.getContext('2d');
  const fps = s.fps;
  const total = Math.max(1, Math.round(s.duration * fps));
  const fadeIn = Math.min(0.06, s.duration * 0.1);
  const fadeOut = Math.min(1.0, s.duration * 0.25);

  const target = new Mp4Muxer.ArrayBufferTarget();
  const muxer = new Mp4Muxer.Muxer({
    target,
    video: { codec: video.mux, width, height },
    audio: { codec: 'aac', numberOfChannels: 2, sampleRate: 48000 },
    fastStart: 'in-memory',
  });

  setStatus(`Encoding ${label} audio\u2026`);
  await encodeAudioTrack(muxer, audioCodec, fmt, state.audio.buffer, state.pick.start, s.duration, p => {
    onProgress(p * 0.15);
  });

  let encodeError = null;
  let encodeStep = 'encode';
  let firstVideoChunk = true;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      if (encodeError) return;
      try {
        if (firstVideoChunk) {
          firstVideoChunk = false;
          // mp4-muxer needs colour details for VP9, and some browsers omit them from the metadata.
          if (video.mux === 'vp9' && !(meta && meta.decoderConfig && meta.decoderConfig.colorSpace)) {
            meta = { decoderConfig: {
              codec: video.codec, codedWidth: width, codedHeight: height,
              colorSpace: { primaries: 'bt709', transfer: 'bt709', matrix: 'bt709', fullRange: false },
            } };
          }
        }
        muxer.addVideoChunk(chunk, meta);
      } catch (e) { encodeError = e; encodeStep = 'MP4 muxer'; }
    },
    error: e => { if (!encodeError) { encodeError = e; encodeStep = 'encode'; } },
  });
  try {
    encoder.configure(videoEncoderConfig(video.codec, width, height, fps, video.hw));
  } catch (e) {
    throw videoFail(e, video.label, video, 'configure');
  }

  const hasDequeue = 'ondequeue' in encoder;
  const started = performance.now();
  for (let f = 0; f < total; f++) {
    if (state.cancel) throw new Error('Cancelled.');
    if (encodeError) throw videoFail(encodeError, video.label, video, encodeStep);
    const t = f / fps;
    ctx.drawImage(base, 0, 0);
    if (wave && state.env) {
      const values = waveformValues(t, state.env.values, state.env.hop, s.duration, fadeIn, fadeOut, wave.bars, wave.step);
      drawWaveform(ctx, values, wave);
    }
    const frame = new VideoFrame(canvas, {
      timestamp: Math.round(f * 1e6 / fps), duration: Math.round(1e6 / fps),
    });
    encoder.encode(frame, { keyFrame: f % (fps * 2) === 0 });
    frame.close();
    // Keep only a few frames in flight. On Windows, hardware encoders can fail with
    // "Encoding error." when many 1080x1920 frames are queued at once.
    while (encoder.encodeQueueSize > 2) {
      if (state.cancel) throw new Error('Cancelled.');
      if (encodeError) throw videoFail(encodeError, video.label, video, encodeStep);
      if (hasDequeue) await waitForDequeue(encoder, 25);
      else await new Promise(r => setTimeout(r, 4));
    }
    if (f % 2 === 0 || f === total - 1) {
      onProgress(0.15 + 0.85 * ((f + 1) / total));
      const elapsed = (performance.now() - started) / 1000;
      const left = (f + 1) < total ? elapsed / (f + 1) * (total - f - 1) : 0;
      setStatus(`Encoding ${label} ${width}\u00d7${height}: frame ${Math.min(f + 1, total)} of ${total}` +
        (left > 0.5 ? ` (about ${Math.ceil(left)} s left). Keep this tab open.` : '\u2026'));
      await yieldToUi();
    }
  }
  try { await encoder.flush(); } catch (e) { throw videoFail(e, video.label, video, 'flush'); }
  encoder.close();
  if (encodeError) throw videoFail(encodeError, video.label, video, encodeStep);
  muxer.finalize();

  const blob = new Blob([target.buffer], { type: 'video/mp4' });
  return { fmt, blob, width, height, videoLabel: video.label };
}

function addResultCard(result, stem) {
  const name = `${stem}_${result.fmt}_${result.width}x${result.height}.mp4`;
  const url = URL.createObjectURL(result.blob);
  const card = document.createElement('div');
  card.className = 'outcard';
  const sizeMb = (result.blob.size / 1048576).toFixed(1);
  card.innerHTML =
    `<div class="outcard__head"><b>${result.fmt === 'square' ? 'Square 1080\u00d71080' : 'Vertical 1080\u00d71920'}</b><span>${sizeMb} MB &middot; ${escapeHtml(result.videoLabel || 'H.264')}</span></div>` +
    `<video controls playsinline preload="metadata"></video>` +
    `<a class="btn btn--accent dl" download="${escapeHtml(name)}">Download MP4</a>`;
  const video = card.querySelector('video');
  video.src = url;
  const link = card.querySelector('a');
  link.href = url;
  els.out.appendChild(card);
}
