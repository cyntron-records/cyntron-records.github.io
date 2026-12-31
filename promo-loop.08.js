'use strict';

async function renderAll() {
  if (state.rendering) return;
  if (!state.audio || !state.pick) { setStatus('Choose an audio file first.', true); return; }
  let s;
  try { s = validateClipInputs(getClipSettings()); } catch (e) { setStatus(e.message, true); return; }
  const formats = [];
  if (els.vvert.checked) formats.push('vertical');
  if (els.vsq.checked) formats.push('square');
  if (!formats.length) { setStatus('Select at least one format (vertical or square).', true); return; }
  if (typeof Mp4Muxer === 'undefined' || typeof VideoEncoder === 'undefined') {
    setStatus('This browser cannot encode MP4 video. Use a recent desktop Chrome, Edge or Safari.', true);
    return;
  }

  state.rendering = true;
  state.cancel = false;
  els.render.disabled = true;
  els.cancel.hidden = false;
  els.out.innerHTML = '';
  els.pg.style.width = '0%';

  try {
    await ensureFonts();
    if (!state.bases.vertical || !state.bases.square) await refreshPreview();
    const audioCodec = await pickAudioCodec();
    if (!audioCodec) {
      setStatus('This browser cannot encode AAC audio' + (state.audioError ? ': ' + state.audioError : '') +
        '. The render is stopped because TikTok and some players reject MP4 files with Opus audio. Use a recent desktop Chrome, Edge, Firefox or Safari.', true);
      return;
    }

    const stem = safeStem(state.audio.name);
    const fallbackLabels = [];
    for (let vi = 0; vi < formats.length; vi++) {
      const fmt = formats[vi];
      const built = state.bases[fmt] || buildBase(fmt, currentArt(), s.title, s.artist);
      state.bases[fmt] = built;
      const baseFraction = vi / formats.length;
      const span = 1 / formats.length;
      const chooser = videoCodecChooser(built.width, built.height, s.fps);
      const attempts = [];
      let result = null;
      let video = null;
      while (!result) {
        video = await chooser.next();
        if (!video) {
          state.videoFailures = chooser.failures;
          if (!attempts.length) {
            const detail = chooser.failures.filter(f => f.error !== 'not supported')
              .slice(-6).map(f => f.codec + ' (' + f.hw + '): ' + f.error).join('; ');
            throw new Error('This browser cannot encode H.264, VP9 or AV1 video at ' + built.width + '\u00d7' + built.height +
              ' with WebCodecs' + (detail ? ' (' + detail + ')' : '') +
              '. No clip was saved. Use a recent desktop Chrome, Edge, Firefox or Safari.');
          }
          throw new Error('Video encoding failed for every available codec at ' + built.width + '\u00d7' + built.height +
            ': ' + attempts.join(' | ') + ' No clip was saved. Try another desktop browser, or use the Python promo-loop tool.');
        }
        try {
          result = await renderVariant(fmt, s, video, audioCodec, p => setProgress(baseFraction + span * p));
        } catch (e) {
          if (e && e.message === 'Cancelled.') throw e;
          if (!e || !e.promoVideo) throw e;
          attempts.push(e.message);
          console.warn('Promo Loop: ' + e.message + ' Trying the next video encoder.');
          setStatus('The ' + video.label + ' encoder failed (' + e.message + '). Trying the next video encoder\u2026');
        }
      }
      if (video.mux !== 'avc' && !fallbackLabels.includes(video.label)) fallbackLabels.push(video.label);
      addResultCard(result, stem);
      setProgress((vi + 1) / formats.length);
    }
    setStatus('Done. The clips use the same window, audio fade and artwork. Preview and download below.' +
      (fallbackLabels.length
        ? ' This browser cannot encode H.264 video, so the clips use ' + fallbackLabels.join(' / ') +
          ' video. Some apps accept H.264 only.'
        : ''));
  } catch (e) {
    if (e && e.message === 'Cancelled.') {
      setStatus('Render cancelled.');
    } else {
      setStatus('Render failed: ' + (e && e.message ? e.message : String(e)), true);
    }
  } finally {
    state.rendering = false;
    state.cancel = false;
    els.cancel.hidden = true;
    els.render.disabled = !state.pick;
  }
}

// ---------------------------------------------------------------------------
// Wiring

// ---------------------------------------------------------------------------

let pickTimer = null;

function schedulePick() {
  clearTimeout(pickTimer);
  pickTimer = setTimeout(() => { if (state.audio) runPick(); else refreshPreview(); }, 120);
}

els.file.addEventListener('change', () => {
  const file = els.file.files && els.file.files[0];
  if (!file) return;
  onAudioChosen(file);
});

els.cover.addEventListener('change', async () => {
  const file = els.cover.files && els.cover.files[0];
  if (!file) { state.cover = null; await refreshPreview(); return; }
  try {
    state.cover = await loadImageFile(file);
    state.bases = {};
    await refreshPreview();
  } catch (e) {
    state.cover = null;
    setStatus(e.message, true);
    await refreshPreview();
  }
});

els.title.addEventListener('input', () => { state.titleTouched = true; state.bases = {}; schedulePick(); });

els.artist.addEventListener('input', () => { state.bases = {}; schedulePick(); });

els.dur.addEventListener('input', () => { state.bases = {}; schedulePick(); });

els.start.addEventListener('input', () => { state.bases = {}; schedulePick(); });

els.fps.addEventListener('change', () => { state.bases = {}; });

els.wave.addEventListener('change', () => { state.bases = {}; refreshPreview(); });

els.vvert.addEventListener('change', () => { state.bases = {}; refreshPreview(); });

els.vsq.addEventListener('change', () => { state.bases = {}; refreshPreview(); });

els.render.addEventListener('click', renderAll);

els.cancel.addEventListener('click', () => { state.cancel = true; });

els.figVert.classList.add('empty');

els.figSq.classList.add('empty');
setProgress(0);

// Expose a small hook for debugging from the console.
window.__promoLoop = { state, analyzeBuffer, buildSignals, selectWindow, visualEnvelope, getClipSettings, videoCodecChooser, videoEncoderConfig, renderVariant };
