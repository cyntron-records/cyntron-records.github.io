import React, { useEffect, useState, type CSSProperties } from 'react';
import { ArrowUpRight, CalendarDays, Disc3, Headphones, WifiOff } from 'lucide-react';
import { formatDate } from '../data';
import { getCatalogue, type CatalogueRelease } from '../publicApi';
import { useReveal } from '../hooks/useReveal';

interface LiveReleasesProps {
  /** 'home' is the small block (hidden when empty); 'page' is the full feed with its own message. */
  variant?: 'home' | 'page';
  limit?: number;
}

const releaseHref = (slug: string) => `#/release?slug=${encodeURIComponent(slug)}`;

const LiveCard: React.FC<{ release: CatalogueRelease; index: number }> = ({ release, index }) => {
  const [coverFailed, setCoverFailed] = useState(false);
  const date = formatDate(release.releaseDate);
  const showCover = release.coverUrl && !coverFailed;

  return (
    <article className="lr-card" data-reveal style={{ '--i': index } as CSSProperties}>
      <a
        className="lr-card__cover"
        href={release.smartLink}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Listen to ${release.title} by ${release.artist}`}
      >
        {showCover ? (
          <img
            src={release.coverUrl}
            alt={`${release.title} cover art`}
            loading="lazy"
            decoding="async"
            onError={() => setCoverFailed(true)}
          />
        ) : (
          <span className="lr-card__fallback" aria-hidden="true">
            <Disc3 />
          </span>
        )}
        <span className="lr-card__play" aria-hidden="true">
          <Headphones />
        </span>
      </a>

      <div className="lr-card__body">
        <h3 className="lr-card__title">
          <a href={release.smartLink} target="_blank" rel="noopener noreferrer">
            {release.title}
          </a>
        </h3>
        <p className="lr-card__artist">{release.artist}</p>
        <p className="lr-card__meta">
          {release.label && <span>{release.label}</span>}
          {date && (
            <span className="lr-card__date">
              <CalendarDays aria-hidden="true" /> {date}
            </span>
          )}
        </p>
        <div className="lr-card__foot">
          <a className="lr-card__listen" href={release.smartLink} target="_blank" rel="noopener noreferrer">
            Listen <ArrowUpRight aria-hidden="true" />
          </a>
          <a className="lr-card__details" href={releaseHref(release.slug)}>
            Details
          </a>
        </div>
      </div>
    </article>
  );
};

export const LiveReleases: React.FC<LiveReleasesProps> = ({ variant = 'page', limit = 50 }) => {
  const page = useReveal<HTMLDivElement>();
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [releases, setReleases] = useState<CatalogueRelease[]>([]);

  useEffect(() => {
    let active = true;
    getCatalogue(limit).then((data) => {
      if (!active) return;
      if (data === null) {
        setStatus('error');
        return;
      }
      setReleases(data);
      setStatus('ready');
    });
    return () => {
      active = false;
    };
  }, [limit]);

  // The home block stays out of the way while loading and when there is nothing to show.
  if (variant === 'home' && (status === 'loading' || releases.length === 0)) return null;

  if (variant === 'home') {
    return (
      <section className="section lr-section" id="live-releases" ref={page}>
        <div className="wrap">
          <div className="section-head" data-reveal>
            <div>
              <p className="eyebrow">
                <Disc3 size={14} aria-hidden="true" /> Live now
              </p>
              <h2 className="h2">
                New from the <em>catalogue.</em>
              </h2>
            </div>
            <a href="#/distribution" className="btn btn--text">
              Distribution <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
          <div className="lr-grid lr-grid--home">
            {releases.slice(0, 4).map((release, index) => (
              <LiveCard key={release.slug} release={release} index={index} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <div ref={page}>
      {status === 'loading' && (
        <div className="lr-grid" aria-hidden="true">
          {[0, 1, 2, 3].map((item) => (
            <div className="lr-card lr-card--skeleton" key={item}>
              <span className="lr-skeleton lr-skeleton--cover" />
              <span className="lr-skeleton lr-skeleton--line" />
              <span className="lr-skeleton lr-skeleton--line lr-skeleton--short" />
            </div>
          ))}
          <span className="sr-only" role="status">Loading releases</span>
        </div>
      )}

      {status === 'error' && (
        <p className="notice lr-empty" role="status">
          <WifiOff aria-hidden="true" />
          <span>The live catalogue is offline right now. Check back in a moment.</span>
        </p>
      )}

      {status === 'ready' && releases.length === 0 && (
        <p className="notice lr-empty" role="status">
          <Disc3 aria-hidden="true" />
          <span>No live releases yet. New drops will appear here.</span>
        </p>
      )}

      {status === 'ready' && releases.length > 0 && (
        <div className="lr-grid">
          {releases.map((release, index) => (
            <LiveCard key={release.slug} release={release} index={index} />
          ))}
        </div>
      )}
    </div>
  );
};
