import React, { useEffect, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowUpRight, CalendarDays, Disc3, Store, WifiOff } from 'lucide-react';
import { formatDate } from '../data';
import { formatDuration, getRelease, type ReleaseDetail } from '../publicApi';
import { useReveal } from '../hooks/useReveal';

interface ReleaseDetailViewProps {
  slug: string;
}

type CreditRow = { role: string; name: string };

const titleCase = (value: string) =>
  value
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();

/** Credits can arrive as a list of records or as an object keyed by role. Show both. */
const readCredits = (credits: unknown): CreditRow[] => {
  const rows: CreditRow[] = [];
  const push = (role: string, value: unknown) => {
    if (value === null || value === undefined) return;
    if (typeof value === 'string') {
      if (value.trim()) rows.push({ role: titleCase(role), name: value.trim() });
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item) => push(role, item));
      return;
    }
    if (typeof value === 'object') {
      const record = value as Record<string, unknown>;
      const name = record.name ?? record.artist ?? record.title ?? record.label;
      if (typeof name === 'string' && name.trim()) rows.push({ role: titleCase(role), name: name.trim() });
    }
  };

  if (Array.isArray(credits)) {
    credits.forEach((entry) => {
      if (typeof entry === 'string') {
        if (entry.trim()) rows.push({ role: 'Credit', name: entry.trim() });
        return;
      }
      if (entry && typeof entry === 'object') {
        const record = entry as Record<string, unknown>;
        const role = String(record.role ?? record.type ?? record.credit ?? record.section ?? 'Credit');
        const name = record.name ?? record.artist ?? record.value ?? record.title;
        if (typeof name === 'string' && name.trim()) {
          rows.push({ role: titleCase(role), name: name.trim() });
          return;
        }
        Object.entries(record).forEach(([key, value]) => push(key, value));
      }
    });
  } else if (credits && typeof credits === 'object') {
    Object.entries(credits as Record<string, unknown>).forEach(([key, value]) => push(key, value));
  }

  return rows;
};

export const ReleaseDetailView: React.FC<ReleaseDetailViewProps> = ({ slug }) => {
  const page = useReveal<HTMLDivElement>();
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  const [release, setRelease] = useState<ReleaseDetail | null>(null);
  const [coverFailed, setCoverFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setStatus('loading');
    setRelease(null);
    setCoverFailed(false);
    if (!slug) {
      setStatus('missing');
      return;
    }
    getRelease(slug).then((data) => {
      if (!active) return;
      if (!data) {
        setStatus('missing');
        return;
      }
      setRelease(data);
      setStatus('ready');
    });
    return () => {
      active = false;
    };
  }, [slug]);

  const back = (
    <a href="#/distribution" className="btn btn--text rd-back">
      <ArrowLeft aria-hidden="true" /> Distribution
    </a>
  );

  if (status === 'loading') {
    return (
      <div className="wrap rd-wrap" ref={page}>
        <div className="page-head">
          {back}
        </div>
        <p className="notice" role="status">
          <Disc3 aria-hidden="true" />
          <span>Loading release…</span>
        </p>
      </div>
    );
  }

  if (status !== 'ready' || !release) {
    const offline = status === 'error';
    return (
      <div className="wrap rd-wrap" ref={page}>
        <div className="page-head">
          {back}
          <p className="eyebrow" style={{ marginTop: 22 }}>
            <Disc3 size={14} aria-hidden="true" /> Release
          </p>
          <h1 className="h1">
            Release <em>not found.</em>
          </h1>
          <p className="lede">
            {offline
              ? 'The catalogue is offline right now. Check back in a moment.'
              : 'This release is not live, or the link is out of date.'}
          </p>
        </div>
        <p className="notice lr-empty" role="status" style={{ marginTop: 28 }}>
          {offline ? <WifiOff aria-hidden="true" /> : <Disc3 aria-hidden="true" />}
          <span>{offline ? 'The live catalogue is offline right now.' : 'Try the live releases on the Distribution page.'}</span>
        </p>
      </div>
    );
  }

  const date = formatDate(release.releaseDate);
  const credits = readCredits(release.credits);
  const tracks = Array.isArray(release.tracks) ? release.tracks : [];
  const showCover = release.coverUrl && !coverFailed;

  return (
    <div className="wrap rd-wrap" ref={page}>
      <div className="page-head rd-head">
        {back}
        <p className="eyebrow" style={{ marginTop: 22 }}>
          <Disc3 size={14} aria-hidden="true" /> Release
        </p>
      </div>

      <section className="rd-hero" aria-label={`${release.title} by ${release.artist}`}>
        <div className="rd-cover" data-reveal>
          {showCover ? (
            <img
              src={release.coverUrl}
              alt={`${release.title} cover art`}
              decoding="async"
              onError={() => setCoverFailed(true)}
            />
          ) : (
            <span className="rd-cover__fallback" aria-hidden="true">
              <Disc3 />
            </span>
          )}
        </div>

        <div className="rd-info" data-reveal style={{ '--i': 1 } as CSSProperties}>
          <h1 className="rd-title">{release.title}</h1>
          <p className="rd-artist">{release.artist}</p>

          <div className="rd-chips">
            {release.label && <span className="rd-chip">{release.label}</span>}
            {release.genre && <span className="rd-chip">{release.genre}</span>}
            {date && (
              <span className="rd-chip">
                <CalendarDays aria-hidden="true" /> {date}
              </span>
            )}
          </div>

          <div className="rd-actions">
            <a className="btn btn--accent btn--lg" href={release.smartLink} target="_blank" rel="noopener noreferrer">
              Listen everywhere <ArrowUpRight aria-hidden="true" />
            </a>
          </div>

          <div className="rd-counts">
            <div className="rd-count">
              <strong>{tracks.length || release.trackCount || 0}</strong>
              <span>Tracks</span>
            </div>
            <div className="rd-count">
              <strong>{release.storesCount ?? 0}</strong>
              <span>
                <Store aria-hidden="true" /> Stores
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="rd-section" aria-labelledby="rd-tracks-title">
        <h2 className="rd-section__title" id="rd-tracks-title">
          Tracks
        </h2>
        {tracks.length > 0 ? (
          <ol className="rd-tracks">
            {tracks.map((track, index) => (
              <li className="rd-track" key={`${track.title}-${index}`}>
                <span className="rd-track__num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <span className="rd-track__title">{track.title || 'Untitled track'}</span>
                {track.isrc && <span className="rd-track__isrc">ISRC {track.isrc}</span>}
                {formatDuration(track.duration) && (
                  <span className="rd-track__time">{formatDuration(track.duration)}</span>
                )}
              </li>
            ))}
          </ol>
        ) : (
          <p className="notice">
            <Disc3 aria-hidden="true" />
            <span>Track list is not available for this release.</span>
          </p>
        )}
      </section>

      {credits.length > 0 && (
        <section className="rd-section" aria-labelledby="rd-credits-title">
          <h2 className="rd-section__title" id="rd-credits-title">
            Credits
          </h2>
          <dl className="rd-credits">
            {credits.map((credit, index) => (
              <div className="rd-credit" key={`${credit.role}-${credit.name}-${index}`}>
                <dt>{credit.role}</dt>
                <dd>{credit.name}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
};
