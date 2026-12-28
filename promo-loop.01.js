'use strict';

'use strict';

// ---------------------------------------------------------------------------
// Constants (kept in sync with promo-loop.py)

// ---------------------------------------------------------------------------
const ANALYSIS_SR = 11025;
const FRAME_SEC = 0.20;
const HOP_SEC = 0.05;
const JUMP_SEC = 0.40;
const JUMP_WEIGHT = 0.35;
const BASS_WEIGHT = 0.55;
const FULL_WEIGHT = 0.30;
const HIGH_WEIGHT = 0.15;

const ACCENT = [255, 90, 42];
const ACCENT_LIGHT = [255, 198, 142];
const TEXT = [255, 247, 240];
const ARTIST = [255, 177, 130];
const INK = [18, 10, 22];

const OUT_FPS_OPTIONS = [24, 25, 30, 60];
const VIDEO_BITRATE = 8000000;

const $ = id => document.getElementById(id);
const els = {
  file: $('file'), cover: $('cover'), title: $('title'), artist: $('artist'),
  dur: $('dur'), start: $('start'), fps: $('fps'), wave: $('wave'),
  vvert: $('vvert'), vsq: $('vsq'), render: $('render'), cancel: $('cancel'),
  pg: $('pg'), status: $('status'), pick: $('pick'), out: $('out'),
  cvVert: $('cvVert'), cvSq: $('cvSq'), figVert: $('figVert'), figSq: $('figSq'),
};

const state = {
  audio: null,       // { buffer, name, signals }
  cover: null,       // HTMLImageElement for user art
  placeholder: null, // HTMLCanvasElement for the built-in tile
  pick: null,
  env: null,         // { values, hop }
  bases: {},         // fmt -> { base canvas, wave spec, width, height }
  rendering: false,
  cancel: false,
  results: [],
  titleTouched: false,
};

// ---------------------------------------------------------------------------
// Small helpers

// ---------------------------------------------------------------------------

function pyRound(x) {
  const f = Math.floor(x), d = x - f;
  if (d < 0.5) return f;
  if (d > 0.5) return f + 1;
  return (f % 2 === 0) ? f : f + 1;
}

function round6(x) { return Math.round(x * 1e6) / 1e6; }

function trimNum(x) {
  return String(Number(Number(x).toFixed(6)));
}

function rgba(c, a) { return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }

function formatTime(seconds) {
  seconds = Math.max(0, Number(seconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const s = secs.toFixed(3).padStart(6, '0');
  if (hours) return `${hours}:${String(minutes).padStart(2, '0')}:${s}`;
  return `${String(minutes).padStart(2, '0')}:${s}`;
}

function safeStem(name) {
  const stem = name.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^[._]+|[._]+$/g, '');
  return stem || 'track';
}

function setStatus(text, isError) {
  els.status.textContent = text;
  els.status.classList.toggle('err', !!isError);
}

function yieldToUi() {
  return new Promise(resolve => setTimeout(resolve, 0));
}

function setProgress(fraction) {
  els.pg.style.width = Math.max(0, Math.min(100, fraction * 100)) + '%';
}

// ---------------------------------------------------------------------------
// Fonts and images

// ---------------------------------------------------------------------------
let fontsPromise = null;

function ensureFonts() {
  if (!fontsPromise) {
    const loads = [];
    if (document.fonts && document.fonts.load) {
      loads.push(document.fonts.load('400 100px Anton'));
      loads.push(document.fonts.load('600 100px "Barlow Condensed"'));
      loads.push(document.fonts.load('700 100px "Barlow Condensed"'));
      loads.push(document.fonts.ready);
    }
    fontsPromise = Promise.all(loads).catch(() => {});
  }
  return fontsPromise;
}

function loadImageFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read the cover image.')); };
    img.src = url;
  });
}

// ---------------------------------------------------------------------------
// Audio analysis (mirrors promo-loop.py)

// ---------------------------------------------------------------------------

async function decodeAudioFile(file) {
  const bytes = await file.arrayBuffer();
  let ctx;
  try {
    ctx = new OfflineAudioContext(1, 1, 44100);
  } catch (e) {
    ctx = new AudioContext();
  }
  try {
    return await ctx.decodeAudioData(bytes);
  } catch (e) {
    throw new Error('Could not decode this audio file. Use MP3, WAV, M4A, FLAC or OGG.');
  }
}

async function analyzeBuffer(buffer) {
  const sr = ANALYSIS_SR;
  const length = Math.max(1, Math.ceil(buffer.duration * sr));
  const off = new OfflineAudioContext(3, length, sr);
  const src = off.createBufferSource();
  src.buffer = buffer;

  // Mono downmix, then split into full band, bass (two 150 Hz low-pass) and high (1.5 kHz high-pass).
  const mono = off.createGain();
  mono.channelCount = 1;
  mono.channelCountMode = 'explicit';
  mono.channelInterpretation = 'speakers';
  src.connect(mono);

  const merger = off.createChannelMerger(3);
  merger.connect(off.destination);
  mono.connect(merger, 0, 0);

  const lp1 = off.createBiquadFilter(); lp1.type = 'lowpass'; lp1.frequency.value = 150; lp1.Q.value = Math.SQRT1_2;
  const lp2 = off.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 150; lp2.Q.value = Math.SQRT1_2;
  const hp = off.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1500; hp.Q.value = Math.SQRT1_2;
  mono.connect(lp1); lp1.connect(lp2); lp2.connect(merger, 0, 1);
  mono.connect(hp); hp.connect(merger, 0, 2);

  src.start(0);
  const rendered = await off.startRendering();
  return {
    full: rendered.getChannelData(0),
    bass: rendered.getChannelData(1),
    high: rendered.getChannelData(2),
  };
}

function frameEnergies(signal, frameLen, hopLen, count) {
  const n = signal.length;
  const csum = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) csum[i + 1] = csum[i] + signal[i] * signal[i];
  const out = new Float64Array(count);
  for (let k = 0; k < count; k++) {
    const start = k * hopLen;
    if (start >= n) { out[k] = 0; continue; }
    const end = Math.min(start + frameLen, n);
    out[k] = (csum[end] - csum[start]) / frameLen;
  }
  return out;
}

function bandCumsum(signal) {
  const csum = new Float64Array(signal.length + 1);
  for (let i = 0; i < signal.length; i++) csum[i + 1] = csum[i] + signal[i] * signal[i];
  return csum;
}
