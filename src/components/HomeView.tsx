import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Upload } from 'lucide-react';
import { Artist, Release, LABEL } from '../data';
import { CoverArt, SpotifyPlayer } from './CoverArt';
import { useReveal } from '../hooks/useReveal';

interface HomeViewProps {
  setCurrentTab: (tab: string) => void;
  releases: Release[];
  artists: Artist[];
}

const splitStat = (value: string) => {
  const match = value.match(/^(\d+)(.*)$/);
  return match ? { count: Number(match[1]), suffix: match[2] } : null;
};

export const HomeView: React.FC<HomeViewProps> = ({ setCurrentTab, releases, artists }) => {
  const page = useReveal<HTMLDivElement>();
  const [activeId, setActiveId] = useState(releases[0]?.id ?? '');
  const active = releases.find((release) => release.id === activeId) ?? releases[0];
  const featured = artists.find((artist) => artist.image) ?? artists[0];
  const statsRef = useRef<HTMLDivElement>(null);
  const tiltFrame = useRef(0);

  // Count the headline numbers up once, when they first come into view.
  useEffect(() => {
    const root = statsRef.current;
    if (!root) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const nodes = Array.from(root.querySelectorAll<HTMLElement>('[data-count]'));
    const targets = nodes.map((node) => Number(node.dataset.count));
    let raf = 0;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const step = (now: number) => {
          const progress = Math.min(1, (now - start) / 850);
          const eased = 1 - Math.pow(1 - progress, 3);
          nodes.forEach((node, index) => {
            node.textContent = `${Math.round(targets[index] * eased)}${node.dataset.suffix ?? ''}`;
          });
          if (progress < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.4 },
    );

    observer.observe(root);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => () => cancelAnimationFrame(tiltFrame.current), []);

  // Pointer tilt, throttled to one frame and skipped for touch / reduced motion.
  const handleTilt = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse') return;
    const element = event.currentTarget;
    const { clientX, clientY } = event;
    cancelAnimationFrame(tiltFrame.current);
    tiltFrame.current = requestAnimationFrame(() => {
      const bounds = element.getBoundingClientRect();
      const x = (clientX - bounds.left) / bounds.width;
      const y = (clientY - bounds.top) / bounds.height;
      element.style.setProperty('--tilt-x', `${(0.5 - y) * 5}deg`);
      element.style.setProperty('--tilt-y', `${(x - 0.5) * 5}deg`);
      element.style.setProperty('--px', `${x * 100}%`);
      element.style.setProperty('--py', `${y * 100}%`);
    });
  };

  const resetTilt = (event: React.PointerEvent<HTMLElement>) => {
    cancelAnimationFrame(tiltFrame.current);
    event.currentTarget.style.setProperty('--tilt-x', '0deg');
    event.currentTarget.style.setProperty('--tilt-y', '0deg');
  };

  const ticker = [...artists.map((artist) => artist.name), 'Open worldwide', 'Free to use', 'Independent'];

  return (
    <div ref={page}>
      <section className="hero">
        <div className="wrap hero__grid">
          <div>
            <p className="eyebrow">Independent label · Open worldwide</p>
            <h1 className="hero__title">
              <span className="hero-line"><span>Cyntron</span></span>
              <span className="hero-line"><span><em>Records</em></span></span>
            </h1>
            <p className="hero__lede">Independent sound. A wider stage.</p>
            <p className="hero__desc">
              {LABEL.about} Free to use, open to artists everywhere.
            </p>
            <div className="hero__actions">
              <button onClick={() => setCurrentTab('submit')} className="btn btn--accent">
                <Upload aria-hidden="true" /> Submit a demo
              </button>
              <button onClick={() => setCurrentTab('releases')} className="btn btn--text">
                Explore releases <ArrowRight aria-hidden="true" />
              </button>
            </div>
            <div className="hero__meta">
              <span>{artists.length} artists on the roster</span>
              <span>{releases.length} releases out now</span>
            </div>
          </div>

          {featured && (
            <div className="feature" data-parallax onPointerMove={handleTilt} onPointerLeave={resetTilt}>
              <div className="feature__frame">
                <img
                  className="feature__img"
                  src={`/${featured.image}`}
                  alt={`${featured.name} artwork`}
                  width="606"
                  height="609"
                  decoding="async"
                  fetchPriority="high"
                />
                <span className="feature__sheen" aria-hidden="true" />
                <div className="feature__tag">On the roster</div>
                <div className="feature__caption">
                  <small>{featured.genre}{featured.origin ? ` · ${featured.origin}` : ''}</small>
                  <strong>{featured.name}</strong>
                </div>
              </div>
              <span className="feature__note">CR—01</span>
            </div>
          )}
        </div>

        <div className="wrap">
          <div className="ticker" aria-hidden="true">
            <div className="ticker__track">
              {[...ticker, ...ticker].map((item, index) => (
                <span className="ticker__item" key={`${item}-${index}`}>{item}</span>
              ))}
            </div>
          </div>

          <div className="stats" ref={statsRef} aria-label="Label highlights">
            {LABEL.stats.map((stat, index) => {
              const parsed = splitStat(stat.value);
              return (
                <div className="stat" data-reveal style={{ '--i': index } as React.CSSProperties} key={stat.label}>
                  <span className="stat__idx" aria-hidden="true">0{index + 1}</span>
                  <strong
                    className="stat__num"
                    {...(parsed ? { 'data-count': parsed.count, 'data-suffix': parsed.suffix } : {})}
                  >
                    {stat.value}
                  </strong>
                  <span className="stat__label">{stat.label}</span>
                </div>
              );
            })}
            <div className="stat" data-reveal style={{ '--i': 3 } as React.CSSProperties}>
              <span className="stat__idx" aria-hidden="true">04</span>
              <strong className="stat__num">Worldwide</strong>
              <span className="stat__label">Independent by nature</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="latest-releases">
        <div className="wrap">
          <div className="section-head" data-reveal>
            <div>
              <p className="eyebrow">The catalog</p>
              <h2 className="h2">Out in the world<em>.</em></h2>
            </div>
            <button onClick={() => setCurrentTab('releases')} className="btn btn--text">
              All releases <ArrowUpRight aria-hidden="true" />
            </button>
          </div>

          <div className="catalog">
            <div className="catalog__list" data-reveal>
              {releases.map((release, index) => {
                const isActive = release.id === active?.id;
                return (
                  <button
                    key={release.id}
                    onClick={() => setActiveId(release.id)}
                    className={`rel-row${isActive ? ' rel-row--active' : ''}`}
                    aria-pressed={isActive}
                  >
                    <span className="rel-row__idx">0{index + 1}</span>
                    <span className="rel-row__thumb">
                      <CoverArt seed={release.id} title={release.title} compact />
                    </span>
                    <span style={{ minWidth: 0 }}>
                      <span className="rel-row__title" style={{ display: 'block' }}>{release.title}</span>
                      <span className="rel-row__meta" style={{ display: 'block' }}>{release.artist}</span>
                    </span>
                    <span className="rel-row__dot" aria-hidden="true" />
                  </button>
                );
              })}
            </div>

            {active && (
              <aside className="catalog__panel" data-reveal style={{ '--i': 1 } as React.CSSProperties} aria-live="polite">
                <CoverArt
                  key={active.id}
                  seed={active.id}
                  title={active.title}
                  meta={active.genre}
                  className="cover--panel"
                />
                <div className="catalog__panel-body">
                  <h3 className="catalog__panel-title">{active.title}</h3>
                  <p className="catalog__panel-meta">
                    {active.artist}
                    {active.releaseDate ? ` · ${new Date(`${active.releaseDate}T00:00`).getFullYear()}` : ''}
                  </p>
                  <div className="player">
                    <SpotifyPlayer key={active.id} kind="album" id={active.spotifyAlbumId} title={active.title} />
                  </div>
                  <div className="catalog__panel-foot">
                    <span className="tag">{active.genre}</span>
                    <a href={`https://open.spotify.com/album/${active.spotifyAlbumId}`} target="_blank" rel="noopener noreferrer">
                      Open in Spotify
                    </a>
                  </div>
                </div>
              </aside>
            )}
          </div>
        </div>
      </section>

      <section className="section section--tint">
        <div className="wrap">
          <div className="section-head" data-reveal>
            <div>
              <p className="eyebrow">The people behind the sound</p>
              <h2 className="h2">Meet the roster<em>.</em></h2>
            </div>
            <button onClick={() => setCurrentTab('artists')} className="btn btn--text">
              All artists <ArrowUpRight aria-hidden="true" />
            </button>
          </div>

          <div className="roster">
            {artists.slice(0, 6).map((artist, index) => (
              <a
                className="roster__row"
                href={`#/artists/${artist.id}`}
                key={artist.id}
                data-reveal
                style={{ '--i': index } as React.CSSProperties}
              >
                <span className="roster__idx" aria-hidden="true">0{index + 1}</span>
                <span className="roster__thumb">
                  {artist.image ? (
                    <img src={`/${artist.image}`} alt="" width="92" height="92" loading="lazy" decoding="async" />
                  ) : (
                    artist.name.replace(/^DJ /i, '').slice(0, 2).toUpperCase()
                  )}
                </span>
                <span className="roster__name">{artist.name}</span>
                <span className="roster__meta">
                  {artist.genre}{artist.origin ? ` · ${artist.origin}` : ''}
                </span>
                <ArrowUpRight className="roster__arrow" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head" data-reveal>
            <div>
              <p className="eyebrow">What we do</p>
              <h2 className="h2">Release work, done properly<em>.</em></h2>
            </div>
          </div>

          <div className="services">
            {LABEL.services.map((service, index) => (
              <div className="service" key={service.title} data-reveal style={{ '--i': index } as React.CSSProperties}>
                <span className="service__idx">0{index + 1}</span>
                <h3 className="service__title">{service.title}</h3>
                <p className="service__text">{service.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="cta">
        <span className="cta__word" data-parallax aria-hidden="true">CR</span>
        <div className="wrap cta__inner" data-reveal>
          <div>
            <p className="eyebrow">A&amp;R submissions</p>
            <h2 className="cta__title">Make something<br />we should hear.</h2>
          </div>
          <div className="cta__aside">
            <p>
              Send your unreleased track to our A&amp;R team. We’re open to new sounds and artists from
              anywhere in the world.
            </p>
            <button onClick={() => setCurrentTab('submit')} className="btn btn--light">
              Submit your demo <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
