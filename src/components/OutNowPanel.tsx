import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Check, Copy, ExternalLink, RefreshCw } from 'lucide-react';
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
  return [`🎧 OUT NOW: ${release.title}`, artistLine, '▶️ Stream it now — link in bio!', '', tags.join(' ')].join('\n');
};

const formatTime = (value?: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('en-US', { timeZone: TIME_ZONE, dateStyle: 'medium', timeStyle: 'short' });
};

type PostedEntry = { title?: string; date?: string; postedAt?: string };
type PostedMap = Record<string, PostedEntry>;

export const OutNowPanel: React.FC = () => {
  const [posted, setPosted] = useState<PostedMap>({});
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const today = todayInZone();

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

  useEffect(() => {
    loadState();
  }, []);

  const todayReleases = useMemo(
    () =>
      RELEASES.filter(
        (release: any) =>
          (release.releaseDate || '').slice(0, 10) === today &&
          !IGNORED_STATUSES.has(String(release.status || '').toLowerCase()),
      ),
    [today],
  );

  const recent = useMemo(
    () =>
      Object.entries(posted)
        .filter(([, entry]) => entry?.date && entry.date !== today)
        .sort((a, b) => String(b[1].postedAt || '').localeCompare(String(a[1].postedAt || '')))
        .slice(0, 5),
    [posted, today],
  );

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
          Releases dated <strong>{today}</strong> ({TIME_ZONE}). The daily workflow posts each one to Discord once and
          saves its caption below.
        </p>
      </div>

      <div className="toolbar" style={{ marginTop: 18 }}>
        <button onClick={loadState} className="btn btn--ghost btn--sm" disabled={loading}>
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

      {loaded && Object.keys(posted).length === 0 && !error && (
        <p className="notice" role="status" style={{ marginTop: 14 }}>
          <span>
            No posts are recorded yet. Add the <code>DISCORD_WEBHOOK_URL</code> repository secret, then run the{' '}
            <strong>Out Now poster</strong> workflow. Setup notes are in <code>out-now.mjs</code> and <code>README.md</code>.
          </span>
        </p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
        {todayReleases.length === 0 ? (
          <p className="demo-empty">No releases are dated {today}. Nothing to post today.</p>
        ) : (
          todayReleases.map((release: any) => {
            const entry = posted[release.id];
            const caption = buildCaption(release, LABEL.name);
            const spotifyUrl = release.spotifyAlbumId ? `https://open.spotify.com/album/${release.spotifyAlbumId}` : '';
            return (
              <div className="demo-card" key={release.id}>
                <div className="demo-card__head">
                  <div style={{ minWidth: 0 }}>
                    <h3 className="demo-card__title">{release.title}</h3>
                    <span className="demo-card__genre">{release.genre}</span>
                  </div>
                  <span className="chip">
                    {entry ? (
                      <>
                        <Check aria-hidden="true" /> Posted {formatTime(entry.postedAt)}
                      </>
                    ) : (
                      'Not posted yet'
                    )}
                  </span>
                </div>

                <p style={{ marginTop: 8, fontSize: 13, color: 'var(--muted)' }}>
                  Artist <span style={{ color: 'var(--ink)', fontWeight: 600 }}>{release.artist || '—'}</span>
                  {' · '}Label <span style={{ color: 'var(--ink)', fontWeight: 600 }}>{LABEL.name}</span>
                  {spotifyUrl && (
                    <>
                      {' · '}
                      <a href={spotifyUrl} target="_blank" rel="noopener noreferrer">
                        Spotify
                      </a>
                    </>
                  )}
                </p>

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
              </div>
            );
          })
        )}
      </div>

      {recent.length > 0 && (
        <div style={{ marginTop: 22 }}>
          <p className="label">Recently posted</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
            {recent.map(([id, entry]) => (
              <p key={id} className="hint" style={{ margin: 0 }}>
                <strong>{entry.title || id}</strong> — {entry.date} · posted {formatTime(entry.postedAt) || 'earlier'}
              </p>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
