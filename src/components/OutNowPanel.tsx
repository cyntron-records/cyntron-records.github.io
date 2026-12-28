import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Check, Copy, ExternalLink, RefreshCw } from 'lucide-react';
import { api } from '../api';
import { LABEL, RELEASES } from '../data';

const STATE_URL = 'https://raw.githubusercontent.com/cyntron-records/cyntron-records.github.io/main/out-now-state.json';
const RUNS_URL = 'https://github.com/cyntron-records/cyntron-records.github.io/actions/workflows/out-now.yml';
const TIME_ZONE = 'America/Denver';
const IGNORED_STATUSES = new Set(['canceled', 'cancelled', 'rejected', 'reject', 'declined']);
const BASE_HASHTAGS = ['#brazilianfunk', '#funkbrasileiro', '#phonk', '#brazilianphonk', '#funk', '#newmusic', '#nowplaying'];

const todayInZone = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

// Same caption style as out-now.mjs at the repo root.
const buildCaption = (release: any, label: string) => {
  const labelTag = `#${label.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
  const tags = [...new Set([...BASE_HASHTAGS, labelTag])].filter((tag) => tag.length > 1).slice(0, 8);
  const artistLine = release.artist ? `🔥 ${release.artist} on ${label}` : `🔥 New from ${label}`;
  const tagLine = tags.join(' ');
  return [`🎧 OUT NOW: ${release.title}`, artistLine, '▶️ Stream it now — link in bio!', '', tagLine].join('\n');
};

const formatTime = (value?: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-US', { timeZone: TIME_ZONE, dateStyle: 'medium', timeStyle: 'short' });
};

type PostedEntry = { title?: string; date?: string; postedAt?: string };
type PostedMap = Record<string, PostedEntry>;

// Reads the same Google Sheets release tracker as out-now.mjs, through the staff tracker API.
// Falls back to the site data file if the API cannot read the sheet.
const loadSheetReleases = async (): Promise<{ rows: any[]; source: string; note: string }> => {
  try {
    const data = await api<{ configured?: boolean; releases?: any[] }>('/api/platform/tracker');
    if (data?.configured && Array.isArray(data.releases)) {
      const rows = data.releases.map((row: any) => {
        const rawDate = String(row.releaseDate || '');
        return {
          id: row.id || `sheet-${row.ticketId || row.releaseNo || row.title}`,
          title: row.title,
          artist: String(row.artistName || '').replace(/\s+\/\s+/g, ' & '),
          label: row.label || LABEL.name,
          status: row.status || '',
          releaseDate: row.sortDate || (/^\d{4}-\d{2}-\d{2}/.test(rawDate) ? rawDate.slice(0, 10) : ''),
          genre: row.genre || '',
        };
      });
      return { rows, source: 'release tracker sheet', note: '' };
    }
    return {
      rows: RELEASES as any[],
      source: 'site data file',
      note: data?.configured === false ? 'The release tracker is not configured on the API server.' : 'The release tracker sheet has no rows yet.',
    };
  } catch {
    return {
      rows: RELEASES as any[],
      source: 'site data file',
      note: 'Could not load the release tracker sheet.',
    };
  }
};

export const OutNowPanel: React.FC = () => {
  const [posted, setPosted] = useState<PostedMap>({});
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [day, setDay] = useState(todayInZone());
  const [rows, setRows] = useState<any[]>([]);
  const [source, setSource] = useState('release tracker sheet');
  const [sourceNote, setSourceNote] = useState('');
  const [rowsLoaded, setRowsLoaded] = useState(false);

  const loadState = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${STATE_URL}?t=${Date.now()}`, { cache: 'no-store' });
      if (res.status === 404) {
        setPosted({});
      } else if (!res.ok) {
        throw new Error(`Could not load the state file (HTTP ${res.status}).`);
      } else {
        const data = await res.json();
        const map = data?.posted;
        setPosted(map && typeof map === 'object' && !Array.isArray(map) ? map : {});
      }
      setLoaded(true);
      setError('');
    } catch (e: any) {
      setError(e?.message || 'Could not load the state file.');
    } finally {
      setLoading(false);
    }
  };

  const refresh = async () => {
    setLoading(true);
    try {
      const result = await loadSheetReleases();
      setRows(result.rows);
      setSource(result.source);
      setSourceNote(result.note);
      setRowsLoaded(true);
    } finally {
      setLoading(false);
    }
    await loadState();
  };

  useEffect(() => {
    refresh();
  }, []);

  // Newest dated releases first; releases without a date go last.
  const allReleases = useMemo(
    () =>
      [...rows].sort((a: any, b: any) =>
        String(b.releaseDate || '').localeCompare(String(a.releaseDate || '')),
      ),
    [rows],
  );

  const dayCount = allReleases.filter(
    (release: any) =>
      (release.releaseDate || '').slice(0, 10) === day &&
      !IGNORED_STATUSES.has(String(release.status || '').toLowerCase()),
  ).length;

  const copyCaption = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((value) => (value === id ? '' : value)), 1600);
    } catch {
      setError('Could not copy. Select the caption text and copy it by hand.');
    }
  };

  return (
    <section className="section--tight" style={{ marginTop: 48 }} aria-label="OUT NOW poster">
      <div className="page-head">
        <p className="eyebrow">
          <CalendarClock size={12} aria-hidden="true" /> Release automation
        </p>
        <h2 className="h2">
          OUT NOW poster<span className="h1__dot">.</span>
        </h2>
        <p className="lede">
          All releases, sorted by date. Releases dated <strong>{day}</strong> ({TIME_ZONE}) are highlighted. The daily
          workflow posts each highlighted release to Discord once and saves its caption.
        </p>
      </div>

      <div className="toolbar" style={{ marginTop: 18, gap: 10, flexWrap: 'wrap' }}>
        <label className="label" htmlFor="out-now-day" style={{ margin: 0, alignSelf: 'center' }}>
          Day
        </label>
        <input
          id="out-now-day"
          type="date"
          className="input"
          value={day}
          onChange={(e) => setDay(e.target.value || todayInZone())}
          style={{ width: 'auto' }}
        />
        <button onClick={refresh} className="btn btn--ghost btn--sm" disabled={loading}>
          <RefreshCw aria-hidden="true" /> {loading ? 'Refreshing…' : 'Refresh'}
        </button>
        <a className="btn btn--ghost btn--sm" href={RUNS_URL} target="_blank" rel="noopener noreferrer">
          <ExternalLink aria-hidden="true" /> Workflow runs
        </a>
      </div>

      {error && (
        <p className="notice notice--err" role="alert" style={{ marginTop: 14 }}>
          <span>{error}</span>
        </p>
      )}

      {sourceNote && rowsLoaded && (
        <p className="notice" role="status" style={{ marginTop: 14 }}>
          <span>{sourceNote} Showing the {source} instead.</span>
        </p>
      )}

      {loaded && Object.keys(posted).length === 0 && !error && (
        <p className="notice" role="status" style={{ marginTop: 14 }}>
          <span>
            No posts are recorded yet. Add the <code>DISCORD_WEBHOOK_URL</code> repository secret, then run the{' '}
            <strong>Out Now poster</strong> workflow. Setup notes are in <code>out-now.mjs</code> and <code>README.md</code>.
          </span>
        </p>
      )}

      <p className="hint" style={{ marginTop: 14 }}>
        Showing all {allReleases.length} release(s) from the {source}. {dayCount} dated {day}.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 10 }}>
        {allReleases.map((release: any) => {
          const releaseDate = (release.releaseDate || '').slice(0, 10);
          const ignored = IGNORED_STATUSES.has(String(release.status || '').toLowerCase());
          const highlighted = releaseDate === day && !ignored;
          const entry = posted[release.id];
          const label = release.label || LABEL.name;
          const caption = buildCaption(release, label);
          const spotifyUrl = release.spotifyAlbumId ? `https://open.spotify.com/album/${release.spotifyAlbumId}` : '';
          return (
            <div
              className="demo-card"
              key={release.id}
              style={highlighted ? { borderColor: 'var(--accent)', background: 'var(--accent-soft)' } : undefined}
            >
              <div className="demo-card__head">
                <div style={{ minWidth: 0 }}>
                  <h3 className="demo-card__title">{release.title}</h3>
                  <span className="demo-card__genre">{release.genre || 'No genre'}</span>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  {highlighted && (
                    <span className="chip">
                      <CalendarClock aria-hidden="true" /> OUT NOW
                    </span>
                  )}
                  <span className="chip">
                    <CalendarClock aria-hidden="true" /> {releaseDate || 'No date'}
                  </span>
                  {ignored && <span className="chip">{release.status}</span>}
                  {entry && (
                    <span className="chip">
                      <Check aria-hidden="true" /> Posted {formatTime(entry.postedAt)}
                    </span>
                  )}
                </div>
              </div>

              <p style={{ marginTop: 8, fontSize: 13, color: 'var(--muted)' }}>
                Artist <span style={{ color: 'var(--ink)', fontWeight: 600 }}>{release.artist || '—'}</span>
                {' · '}Label <span style={{ color: 'var(--ink)', fontWeight: 600 }}>{label}</span>
                {spotifyUrl && (
                  <>
                    {' · '}
                    <a href={spotifyUrl} target="_blank" rel="noopener noreferrer">
                      Spotify
                    </a>
                  </>
                )}
              </p>

              {highlighted && (
                <>
                  <div className="field" style={{ marginTop: 14 }}>
                    <label className="label" htmlFor={`out-now-caption-${release.id}`}>
                      Instagram / TikTok caption
                    </label>
                    <textarea
                      id={`out-now-caption-${release.id}`}
                      className="input"
                      readOnly
                      rows={6}
                      value={caption}
                      style={{ resize: 'vertical', lineHeight: 1.5 }}
                    />
                  </div>

                  <div style={{ marginTop: 10 }}>
                    <button onClick={() => copyCaption(release.id, caption)} className="btn btn--solid btn--sm">
                      {copiedId === release.id ? (
                        <>
                          <Check aria-hidden="true" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy aria-hidden="true" /> Copy caption
                        </>
                      )}
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
        {rowsLoaded && allReleases.length === 0 && <p className="demo-empty">No releases in the source yet.</p>}
      </div>

      {dayCount === 0 && allReleases.length > 0 && (
        <p className="hint" style={{ marginTop: 12 }}>
          No releases are dated {day}. Pick another day above to highlight that day's releases.
        </p>
      )}
    </section>
  );
};
