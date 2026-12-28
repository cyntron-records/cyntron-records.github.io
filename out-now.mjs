#!/usr/bin/env node
// out-now.mjs — "OUT NOW" release poster.
// Finds the label's releases dated today, posts each one to a Discord webhook,
// and writes ready-to-paste Instagram / TikTok captions. Node 20+, no dependencies.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const DEFAULTS = {
  SHEET_CSV_URL:
    'https://docs.google.com/spreadsheets/d/1mD71fHxI8VRmIOhBAf8JvJ5y1ceoISTNNSxA_WJ65MU/export?format=csv&gid=0',
  API_BASE: 'https://cyntron-records-github-io.onrender.com',
  DATA_FILE:
    'https://raw.githubusercontent.com/cyntron-records/cyntron-records.github.io/main/src/data.ts',
  TIME_ZONE: 'America/Denver',
  LABEL_NAME: 'Cyntron Records',
  SITE_URL: 'https://cyntron-records.github.io/',
  STATE_FILE: 'out-now-state.json',
  CAPTIONS_DIR: 'captions',
};

// Release tracker sheet columns, matched by header name (not by position).
// Checklist and A&R columns are ignored.
const SHEET_COLUMNS = {
  ticketId: 'Ticket ID',
  releaseNo: 'Release #',
  title: 'Track Name',
  artist: 'Artist Name(s)',
  label: 'Label',
  status: 'Status',
  date: 'Preferred Release Date',
  artwork: 'Cover Art',
  genre: 'Genre',
};

const API_CANDIDATES = ['/api/releases', '/api/public/releases', '/api/v1/releases', '/releases'];
const IGNORED_STATUSES = new Set(['canceled', 'cancelled', 'rejected', 'reject', 'declined']);
const HEALTH_TIMEOUT_MS = 60_000; // Render free sleeps; the first request can be slow.
const PROBE_TIMEOUT_MS = 15_000;
const SOURCE_TIMEOUT_MS = 30_000;

const BASE_HASHTAGS = [
  '#brazilianfunk',
  '#funkbrasileiro',
  '#phonk',
  '#brazilianphonk',
  '#funk',
  '#newmusic',
  '#nowplaying',
];

class UserError extends Error {}

// ---------- CLI ----------

function parseArgs(argv) {
  const opts = { dryRun: false, writeCaptions: false, fixture: null, date: null, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const takeValue = () => {
      const value = argv[++i];
      if (!value || value.startsWith('--')) throw new UserError(`${arg} needs a value.`);
      return value;
    };
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--write-captions') opts.writeCaptions = true;
    else if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--fixture') opts.fixture = takeValue();
    else if (arg === '--date') opts.date = takeValue();
    else if (arg.startsWith('--fixture=')) opts.fixture = arg.slice('--fixture='.length);
    else if (arg.startsWith('--date=')) opts.date = arg.slice('--date='.length);
    else throw new UserError(`Unknown option: ${arg}. Use --help for options.`);
  }
  if (opts.date && !/^\d{4}-\d{2}-\d{2}$/.test(opts.date)) {
    throw new UserError('--date must look like YYYY-MM-DD.');
  }
  if (opts.fixture !== null && !opts.fixture) throw new UserError('--fixture needs a file path.');
  return opts;
}

function usage() {
  return [
    'Usage: node out-now.mjs [options]',
    '',
    'Options:',
    '  --dry-run         Print messages and captions. Do not post or change state.',
    '  --write-captions  Also save captions to the captions/ folder.',
    '  --fixture FILE    Read releases from a local test file instead of the live source.',
    '  --date YYYY-MM-DD Treat this as "today" (for tests). Default: today in TIME_ZONE.',
    '  --help            Show this help.',
    '',
    'Environment: DISCORD_WEBHOOK_URL, TIME_ZONE, LABEL_NAME, SHEET_CSV_URL,',
    '  RELEASES_API_URL, RELEASES_DATA_FILE, STATE_FILE, CAPTIONS_DIR, SITE_URL.',
  ].join('\n');
}

// ---------- Small helpers ----------

function str(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function env(name, fallback = '') {
  return (process.env[name] || fallback).trim();
}

function todayInZone(timeZone, now = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    throw new UserError(`TIME_ZONE "${timeZone}" is not a valid time zone (example: America/Denver).`);
  }
}

// A plain YYYY-MM-DD date is a calendar date. Anything with a time is an instant,
// converted to the chosen time zone.
function dateInZone(value, timeZone) {
  const raw = str(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const parsed = new Date(raw);
  if (!raw || Number.isNaN(parsed.getTime())) {
    const plain = /^(\d{4}-\d{2}-\d{2})/.exec(raw);
    return plain ? plain[1] : '';
  }
  return todayInZone(timeZone, parsed);
}

function slugify(text) {
  return (
    str(text)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'release'
  );
}

function stripHtml(text) {
  return String(text).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

async function readText(source, what) {
  if (/^https?:\/\//i.test(source)) {
    let res;
    try {
      res = await fetch(source, {
        headers: { 'User-Agent': 'out-now-poster' },
        signal: AbortSignal.timeout(SOURCE_TIMEOUT_MS),
      });
    } catch (err) {
      const reason = err?.name === 'TimeoutError' ? 'no answer in time' : err?.message || 'network error';
      throw new UserError(`Could not read the ${what} (${source}): ${reason}.`);
    }
    if (!res.ok) throw new UserError(`Could not read the ${what} (${source}): HTTP ${res.status}.`);
    return { text: await res.text(), isUrl: true };
  }
  try {
    return { text: await readFile(source, 'utf8'), isUrl: false };
  } catch (err) {
    throw new UserError(`Could not read the ${what} (${source}): ${err.message}.`);
  }
}

// ---------- Reading the data file (src/data.ts or JSON) ----------

// Tiny parser for JS/TS object literals (single quotes, unquoted keys, trailing commas, comments).
function parseJsLiteral(src, start) {
  let i = start;

  function skip() {
    for (;;) {
      while (i < src.length && /\s/.test(src[i])) i++;
      if (src.startsWith('//', i)) {
        while (i < src.length && src[i] !== '\n') i++;
      } else if (src.startsWith('/*', i)) {
        const end = src.indexOf('*/', i + 2);
        i = end === -1 ? src.length : end + 2;
      } else {
        return;
      }
    }
  }

  function parseString(quote) {
    let out = '';
    i++;
    while (i < src.length) {
      const ch = src[i++];
      if (ch === quote) return out;
      if (ch !== '\\') {
        out += ch;
        continue;
      }
      const esc = src[i++];
      if (esc === 'n') out += '\n';
      else if (esc === 't') out += '\t';
      else if (esc === 'r') out += '\r';
      else if (esc === 'u' || esc === 'x') {
        const len = esc === 'u' ? 4 : 2;
        out += String.fromCharCode(parseInt(src.slice(i, i + len), 16));
        i += len;
      } else if (esc !== '\n') out += esc ?? '';
    }
    throw new Error('Unterminated string in the data file.');
  }

  function parseValue() {
    skip();
    const ch = src[i];
    if (ch === '{') return parseObject();
    if (ch === '[') return parseArray();
    if (ch === "'" || ch === '"' || ch === '`') return parseString(ch);
    const token = /^(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[A-Za-z_$][A-Za-z0-9_$]*)/.exec(src.slice(i));
    if (!token) throw new Error('Unexpected character in the data file.');
    i += token[0].length;
    const word = token[0];
    if (/^-?\d/.test(word)) return Number(word);
    if (word === 'true') return true;
    if (word === 'false') return false;
    if (word === 'null' || word === 'undefined') return null;
    throw new Error(`Unexpected word "${word}" in the data file.`);
  }

  // Reads items until the closing bracket. Trailing commas are allowed.
  function readItems(close, readItem) {
    i++; // opening bracket
    for (;;) {
      skip();
      if (src[i] === close) {
        i++;
        return;
      }
      readItem();
      skip();
      if (src[i] === ',') i++;
      else if (src[i] !== close) throw new Error(`Expected "," or "${close}" in the data file.`);
    }
  }

  function parseArray() {
    const out = [];
    readItems(']', () => out.push(parseValue()));
    return out;
  }

  function parseObject() {
    const out = {};
    readItems('}', () => {
      let key;
      if (src[i] === "'" || src[i] === '"' || src[i] === '`') {
        key = parseString(src[i]);
      } else {
        const word = /^[A-Za-z0-9_$]+/.exec(src.slice(i));
        if (!word) throw new Error('Expected a key in the data file.');
        key = word[0];
        i += key.length;
      }
      skip();
      if (src[i] !== ':') throw new Error(`Expected ":" after key "${key}" in the data file.`);
      i++;
      out[key] = parseValue();
    });
    return out;
  }

  return parseValue();
}

// Returns the release array from a JSON or data-file payload, or null.
function asReleaseList(value) {
  if (Array.isArray(value)) return value;
  if (value && typeof value === 'object') {
    return [value.releases, value.data, value.items].find(Array.isArray) ?? null;
  }
  return null;
}

function parseReleaseData(text) {
  const trimmed = String(text).trim();
  try {
    const list = asReleaseList(JSON.parse(trimmed));
    if (list) return list;
  } catch {
    // Not JSON. Try the TS/JS data file below.
  }

  const match = /export\s+const\s+RELEASES\b[^=]*=\s*/.exec(trimmed);
  if (match) {
    const list = parseJsLiteral(trimmed, match.index + match[0].length);
    if (Array.isArray(list)) return list;
    throw new Error('RELEASES in the data file is not an array.');
  }
  throw new Error('Could not find a releases list. Expected JSON or a data file with "export const RELEASES = [...]".');
}

// ---------- Reading the release tracker sheet (CSV) ----------

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const src = String(text).replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(field);
      field = '';
      rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

function ymd(year, month, day) {
  if (!(year >= 1000 && year <= 9999) || !(month >= 1 && month <= 12) || !(day >= 1 && day <= 31)) return '';
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return '';
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

// Parses common sheet date formats. Returns YYYY-MM-DD, an ISO timestamp for dateInZone,
// or '' for blank or junk values like "I don't have one".
function parseSheetDate(value) {
  const raw = str(value);
  if (!raw) return '';
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(raw);
  if (m) return ymd(Number(m[1]), Number(m[2]), Number(m[3]));
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(raw);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    // Month first unless the first number can only be a day.
    return a > 12 ? ymd(Number(m[3]), b, a) : ymd(Number(m[3]), a, b);
  }
  m = /^([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})$/.exec(raw);
  if (m) {
    const month = MONTHS[m[1].slice(0, 3).toLowerCase()];
    if (month) return ymd(Number(m[3]), month, Number(m[2]));
  }
  m = /^(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})$/.exec(raw);
  if (m) {
    const month = MONTHS[m[2].slice(0, 3).toLowerCase()];
    if (month) return ymd(Number(m[3]), month, Number(m[1]));
  }
  if (/^\d{5}$/.test(raw)) {
    // Google Sheets sometimes exports dates as serial day numbers (day 1 = 1899-12-30).
    const date = new Date(Date.UTC(1899, 11, 30) + Number(raw) * 86_400_000);
    return ymd(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
  }
  if (/^\d{4}-\d{2}-\d{2}[T ]/.test(raw)) return raw; // ISO timestamp: dateInZone converts it.
  return '';
}

function splitArtists(value) {
  return String(value || '')
    .split(/\s*(?:\/|,|&)\s*/)
    .map((name) => name.trim())
    .filter(Boolean);
}

// Only direct image links work as a Discord thumbnail. Drive and Docs links are pages, not images.
function directImageUrl(value) {
  const v = str(value);
  if (!/^https?:\/\//i.test(v)) return '';
  try {
    const url = new URL(v);
    if (/(^|\.)(drive|docs)\.google\.com$/i.test(url.hostname)) return '';
    return /\.(png|jpe?g|webp|gif|avif|svg)$/i.test(url.pathname) ? v : '';
  } catch {
    return '';
  }
}

function sheetReleases(csvText, defaultLabel) {
  const rows = parseCsv(csvText);
  if (rows.length < 1) throw new Error('the sheet is empty');
  const header = rows[0].map((name) => name.trim());
  const optional = new Set(['ticketId', 'releaseNo']);
  const index = {};
  for (const [key, name] of Object.entries(SHEET_COLUMNS)) {
    index[key] = header.findIndex((h) => h.toLowerCase() === name.toLowerCase());
    if (index[key] === -1 && !optional.has(key)) throw new Error(`the sheet has no "${name}" column`);
  }

  const seen = new Map();
  const releases = [];
  for (const row of rows.slice(1)) {
    const cell = (key) => String(row[index[key]] ?? '').trim();
    const title = cell('title');
    if (!title) continue;
    const label = cell('label') || defaultLabel;
    // Stable id: "sheet-<Ticket ID>" (same as the site's tracker API), else a slug of label and title.
    const ticket = cell('ticketId') || cell('releaseNo');
    const base = ticket ? `sheet-${ticket}` : slugify(`${label}-${title}`);
    const count = (seen.get(base) || 0) + 1;
    seen.set(base, count);
    releases.push({
      id: count === 1 ? base : `${base}-${count}`,
      title,
      artist: splitArtists(cell('artist')),
      label,
      status: cell('status'),
      releaseDate: parseSheetDate(cell('date')),
      artwork: directImageUrl(cell('artwork')),
      genre: cell('genre'),
    });
  }
  return releases;
}

// ---------- Loading releases ----------

async function fetchJson(url, timeoutMs) {
  let res;
  try {
    res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'out-now-poster' },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const reason = err?.name === 'TimeoutError' ? `no answer in ${Math.round(timeoutMs / 1000)}s` : err?.message || 'network error';
    throw new Error(reason);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  try {
    return JSON.parse(await res.text());
  } catch {
    throw new Error('answer is not JSON');
  }
}

function apiList(data) {
  const list = asReleaseList(data);
  return list && list.every((item) => item && typeof item === 'object') ? list : null;
}

async function loadFromApi(log) {
  const explicit = env('RELEASES_API_URL').replace(/\/+$/, '');
  if (explicit) {
    try {
      const list = apiList(await fetchJson(explicit, HEALTH_TIMEOUT_MS));
      if (list) {
        log(`Source: API endpoint ${explicit}`);
        return list;
      }
      log(`API at ${explicit} answered, but the answer has no release list. Trying the site data file.`);
    } catch (err) {
      log(`API at ${explicit} did not answer (${err.message}). Trying the site data file.`);
    }
    return null;
  }

  const apiBase = DEFAULTS.API_BASE;
  try {
    await fetchJson(`${apiBase}/api/health`, HEALTH_TIMEOUT_MS); // Also wakes the Render free instance.
  } catch (err) {
    log(`API is asleep or down (${apiBase}/api/health: ${err.message}). Using the site data file.`);
    return null;
  }

  for (const route of API_CANDIDATES) {
    const url = `${apiBase}${route}`;
    try {
      const list = apiList(await fetchJson(url, PROBE_TIMEOUT_MS));
      if (list) {
        log(`Source: Cyntron API (GET ${url})`);
        return list;
      }
    } catch {
      // Not a public releases endpoint. Try the next one.
    }
  }
  log(
    `API has no public releases endpoint (tried ${API_CANDIDATES.map((r) => `${apiBase}${r}`).join(', ')}). ` +
      'Using the site data file.',
  );
  return null;
}

async function loadList(opts, log, what) {
  const source = opts.fixture || env('RELEASES_DATA_FILE', DEFAULTS.DATA_FILE);
  const { text, isUrl } = await readText(source, what);
  let list;
  try {
    list = parseReleaseData(text);
  } catch (err) {
    throw new UserError(`Could not parse releases from ${source}: ${err.message}`);
  }
  log(`Source: ${opts.fixture ? 'test fixture' : isUrl ? 'site data file' : 'data file'} (${source})`);
  return list;
}

async function loadFromSheet(log, defaultLabel) {
  const url = env('SHEET_CSV_URL', DEFAULTS.SHEET_CSV_URL);
  try {
    const { text } = await readText(url, 'release tracker sheet');
    const list = sheetReleases(text, defaultLabel);
    log(`Source: release tracker sheet (${url}) — ${list.length} release row(s).`);
    return list;
  } catch (err) {
    log(`Release tracker sheet could not be used (${err.message}). Trying the Cyntron API, then the site data file.`);
    return null;
  }
}

async function loadReleases(opts, log, defaultLabel) {
  if (opts.fixture) return loadList(opts, log, 'fixture');
  const fromSheet = await loadFromSheet(log, defaultLabel);
  if (fromSheet) return fromSheet;
  const fromApi = await loadFromApi(log);
  if (fromApi) return fromApi;
  return loadList(opts, log, 'site data file');
}

// ---------- Normalizing releases ----------

function normalizeRelease(raw, index, timeZone, defaultLabel, siteUrl) {
  const title = str(raw.title) || str(raw.name) || str(raw.trackTitle);
  const artistRaw = raw.artist ?? raw.artists ?? raw.artistName ?? raw.artistNames;
  const artists = (Array.isArray(artistRaw) ? artistRaw : [artistRaw])
    .map((a) => (typeof a === 'string' ? a.trim() : str(a?.name)))
    .filter(Boolean);

  const siteBase = siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`;
  const absolute = (value) => {
    const v = str(value);
    if (!v) return '';
    return /^https?:\/\//i.test(v) ? v : new URL(v, siteBase).toString();
  };

  const date = dateInZone(
    raw.releaseDate ?? raw.release_date ?? raw.releasedAt ?? raw.released_at ?? raw.date,
    timeZone,
  );
  const artwork = absolute(raw.artwork ?? raw.artworkUrl ?? raw.cover ?? raw.coverUrl ?? raw.image ?? raw.imageUrl);
  const explicitUrl = absolute(raw.url ?? raw.link ?? raw.releaseUrl ?? raw.permalink);
  const spotifyAlbumId = str(raw.spotifyAlbumId) || str(raw.spotify_album_id);
  const spotifyUrl = spotifyAlbumId ? `https://open.spotify.com/album/${spotifyAlbumId}` : '';

  return {
    id: str(raw.id) || str(raw._id) || str(raw.slug) || slugify(`${title}-${date || index}`),
    title: title || 'Untitled release',
    artists,
    label: str(raw.label) || str(raw.labelName) || defaultLabel,
    status: str(raw.status).toLowerCase(),
    date,
    genre: str(raw.genre),
    artwork,
    link: explicitUrl || spotifyUrl || artwork || siteBase,
  };
}

// ---------- Messages and captions ----------

function buildDiscordPayload(release) {
  const artistLine = release.artists.length ? release.artists.join(' & ') : 'New release';
  const embed = {
    title: `OUT NOW: ${release.title}`,
    url: release.link,
    description: `🔥 **OUT NOW** — ${artistLine} on **${release.label}**. Stream it now! 🎧\n\n▶️ ${release.link}`,
    color: 0xe23b5a,
    fields: [
      { name: 'Artist', value: release.artists.length ? release.artists.join(', ') : '—', inline: true },
      { name: 'Label', value: release.label, inline: true },
      ...(release.genre ? [{ name: 'Genre', value: release.genre, inline: true }] : []),
    ],
    footer: { text: `${release.label} · OUT NOW · ${release.date}` },
    timestamp: new Date().toISOString(),
  };
  if (release.artwork) embed.thumbnail = { url: release.artwork };
  return { embeds: [embed] };
}

function buildCaption(release) {
  const labelTag = `#${release.label.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
  const tags = [...new Set([...BASE_HASHTAGS, labelTag])].filter((tag) => tag.length > 1).slice(0, 8);
  const artistLine = release.artists.length
    ? `🔥 ${release.artists.join(' & ')} on ${release.label}`
    : `🔥 New from ${release.label}`;
  return [
    `🎧 OUT NOW: ${release.title}`,
    artistLine,
    '▶️ Stream it now — link in bio!',
    '',
    tags.join(' '),
  ].join('\n');
}

async function printCaption(release, opts, captionsDir) {
  const caption = buildCaption(release);
  console.log('');
  console.log(`--- CAPTION for "${release.title}" ---`);
  console.log(caption);
  console.log('--- END CAPTION ---');
  if (opts.writeCaptions) {
    const file = path.join(captionsDir, `${slugify(release.id)}.txt`);
    await mkdir(captionsDir, { recursive: true });
    await writeFile(file, `${caption}\n`, 'utf8');
    console.log(`Caption saved: ${file}`);
  }
}

// ---------- Discord posting ----------

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function postToDiscord(webhookUrl, payload) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    let res;
    try {
      res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(30_000),
      });
    } catch (err) {
      throw new Error(`Discord webhook did not answer (${err?.message || 'network error'}).`);
    }
    if (res.ok) return;
    if ((res.status === 429 || res.status >= 500) && attempt === 1) {
      const retryAfter = Number(res.headers.get('retry-after'));
      await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter, 5) * 1000 : 1500);
      continue;
    }
    const body = stripHtml((await res.text()).slice(0, 200));
    throw new Error(`Discord webhook returned HTTP ${res.status}${body ? `: ${body}` : ''}.`);
  }
}

// ---------- State ----------

async function loadState(file) {
  try {
    const parsed = JSON.parse(await readFile(file, 'utf8'));
    const posted = parsed?.posted;
    if (posted && typeof posted === 'object' && !Array.isArray(posted)) return { posted };
    throw new Error('expected an object under "posted"');
  } catch (err) {
    if (err.code === 'ENOENT') return { posted: {} };
    throw new UserError(`State file ${file} is not usable. Fix or delete it. (${err.message})`);
  }
}

async function saveState(file, state) {
  await writeFile(file, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
}

// ---------- Main ----------

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(usage());
    return 0;
  }

  const log = (line) => console.log(line);
  const timeZone = env('TIME_ZONE', DEFAULTS.TIME_ZONE);
  const labelName = env('LABEL_NAME', DEFAULTS.LABEL_NAME);
  const siteUrl = env('SITE_URL', DEFAULTS.SITE_URL);
  const stateFile = env('STATE_FILE', DEFAULTS.STATE_FILE);
  const captionsDir = env('CAPTIONS_DIR', DEFAULTS.CAPTIONS_DIR);
  const webhookUrl = env('DISCORD_WEBHOOK_URL');

  const today = opts.date || todayInZone(timeZone);
  log(`${labelName} — OUT NOW poster${opts.dryRun ? ' (dry run)' : ''}`);
  log(`Today: ${today} (${timeZone})`);

  const rawList = await loadReleases(opts, log, labelName);
  if (!Array.isArray(rawList) || rawList.length === 0) {
    log('No releases found in the source. Nothing to post.');
    return 0;
  }

  const releases = rawList.map((raw, i) => normalizeRelease(raw, i, timeZone, labelName, siteUrl));
  const ignored = releases.filter((r) => IGNORED_STATUSES.has(r.status));
  const todayReleases = releases.filter((r) => r.date === today && !IGNORED_STATUSES.has(r.status));

  log(
    `Checked ${releases.length} release(s). ${todayReleases.length} dated ${today}` +
      (ignored.length ? `, ${ignored.length} ignored by status.` : '.'),
  );

  if (todayReleases.length === 0) {
    log('Nothing goes out today. Nothing to post.');
    return 0;
  }

  const state = await loadState(stateFile);
  const alreadyPosted = todayReleases.filter((r) => state.posted[r.id]);
  const pending = todayReleases.filter((r) => !state.posted[r.id]);

  for (const r of alreadyPosted) {
    log(`Already posted: ${r.title} (${r.id}) on ${state.posted[r.id]?.postedAt || 'an earlier run'}. Skipping.`);
  }
  if (pending.length === 0) {
    log("All of today's releases are already posted. Nothing new to post.");
    return 0;
  }

  if (!opts.dryRun && !webhookUrl) {
    for (const r of pending) await printCaption(r, opts, captionsDir);
    throw new UserError(
      'DISCORD_WEBHOOK_URL is not set. Set it to your Discord webhook URL, or run with --dry-run to preview.',
    );
  }

  for (const r of pending) {
    if (opts.dryRun) {
      log('');
      log(`--- DRY RUN: message for "${r.title}" (not posted) ---`);
      log(`POST ${webhookUrl ? 'DISCORD_WEBHOOK_URL' : '(DISCORD_WEBHOOK_URL not set)'}`);
      log(JSON.stringify(buildDiscordPayload(r), null, 2));
    } else {
      try {
        await postToDiscord(webhookUrl, buildDiscordPayload(r));
      } catch (err) {
        await saveState(stateFile, state); // Keep what already went out so a rerun skips it.
        throw new UserError(`Could not post "${r.title}" to Discord: ${err.message}`);
      }
      state.posted[r.id] = { title: r.title, date: r.date, postedAt: new Date().toISOString() };
      await saveState(stateFile, state);
      log(`Posted to Discord: ${r.title} (${r.id})`);
    }
    await printCaption(r, opts, captionsDir);
  }

  log('');
  log(
    opts.dryRun
      ? `Dry run finished: ${pending.length} message(s) would be posted. Nothing was posted and state was not changed.`
      : `Done: posted ${pending.length} release(s) to Discord.`,
  );
  return 0;
}

main()
  .then((code) => {
    process.exitCode = code;
  })
  .catch((err) => {
    console.error(err instanceof UserError ? `Error: ${err.message}` : `Error: ${err?.stack || err}`);
    process.exitCode = 1;
  });
