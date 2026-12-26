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

// Circular label copy printed around the hero disc, like a record's edge text.
const SEAL_LINE = 'CYNTON RECORDS · INDEPENDENT SOUND ·';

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
      element.style.setProperty('--tilt-x', `${(0.5 - y) * 6}deg`);
      element.style.setProperty('--tilt-y', `${(x - 0.5) * 6}deg`);
    });
  };

  const resetTilt = (event: React.PointerEvent<HTMLElement>) => {
    cancelAnimationFrame(tiltFrame.current);
    event.currentTarget.style.setProperty('--tilt-x', '0deg');
    event.currentTarget.style.setProperty('--tilt-y', '0deg');
  };

  const tape = [...artists.map((artist) => artist.name), 'Open worldwide', 'Free to use', 'Independent by nature'];

  return (
    <div ref={page}>
      <section className="hero">
        <div className="wrap wrap--wide">
          <div className="hero__stage">
            <div className="hero__copy">
              <p className="hero__kicker">
                <span className="hero__kicker-dot" aria-hidden="true" />
                Cyntron Records · Independent label
              </p>
              <h1 className="hero__title">
                <span className="hero-line"><span>Made to</span></span>
                <span className="hero-line hero-line--serif"><span><em>be heard.</em></span></span>
              </h1>

              <div className="hero__foot">
                <p className="hero__desc">
                  {LABEL.about} Free to use, open to artists everywhere.
                </p>
                <div className="hero__actions">
                  <button onClick={() => setCurrentTab('submit')} className="btn btn--accent btn--lg">
                    <Upload aria-hidden="true" /> Submit a demo
                  </button>
                  <button onClick={() => setCurrentTab('releases')} className="btn btn--ghost btn--lg">
                    Explore releases <ArrowRight aria-hidden="true" />
                  </button>
                </div>
                <div className="hero__meta">
                  <span>{artists.length} artists on the roster</span>
                  <span>{releases.length} releases out now</span>
                </div>
              </div>
            </div>

            {featured && (
              <div className="hero__art" data-parallax>
                <div className="hero__disc" aria-hidden="true">
                  <svg className="hero__seal" viewBox="0 0 400 400" focusable="false">
                    <defs>
                      <path
                        id="cyntron-seal-path"
                        d="M200,200 m-158,0 a158,158 0 1,1 316,0 a158,158 0 1,1 -316,0"
                      />
                    </defs>
                    <text className="hero__seal-text" textAnchor="middle">
                      <textPath href="#cyntron-seal-path" startOffset="25%">{SEAL_LINE}</textPath>
                    </text>
                    <text className="hero__seal-text" textAnchor="middle">
                      <textPath href="#cyntron-seal-path" startOffset="75%">{SEAL_LINE}</textPath>
                    </text>
                  </svg>
                </div>
                <div className="vinyl" aria-hidden="true">
                  <span className="vinyl__label">
                    <img src="/logo.png" alt="" width="160" height="160" decoding="async" />
                  </span>
                </div>
                <div className="feature" onPointerMove={handleTilt} onPointerLeave={resetTilt}>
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
                    <div className="feature__caption">
                      <small>{featured.genre}{featured.origin ? ` · ${featured.origin}` : ''}</small>
                      <strong>{featured.name}</strong>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="tape" aria-hidden="true">
          <div className="tape__track">
            {[...tape, ...tape].map((item, index) => (
              <span className="tape__item" key={`${item}-${index}`}>{item}</span>
            ))}
          </div>
        </div>

        <div className="wrap">
          <div className="stats" ref={statsRef} aria-label="Label highlights">
            {LABEL.stats.map((stat, index) => {
              const parsed = splitStat(stat.value);
              return (
                <div className="stat" data-reveal style={{ '--i': index } as React.CSSProperties} key={stat.label}>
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
              <h2 className="h2">Out in the <em>world.</em></h2>
            </div>
            <button onClick={() => setCurrentTab('releases')} className="btn btn--text">
              All releases <ArrowUpRight aria-hidden="true" />
            </button>
          </div>

          <div className="catalog">
            <div className="catalog__list" data-reveal>
              {releases.map((release) => {
                const isActive = release.id === active?.id;
                return (
                  <button
                    key={release.id}
                    onClick={() => setActiveId(release.id)}
                    className={`rel-row${isActive ? ' rel-row--active' : ''}`}
                    aria-pressed={isActive}
                  >
                    <span className="rel-row__thumb">
                      <CoverArt seed={release.id} title={release.title} compact />
                    </span>
                    <span className="rel-row__text">
                      <span className="rel-row__title">{release.title}</span>
                      <span className="rel-row__meta">{release.artist}</span>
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
              <h2 className="h2">Meet the <em>roster.</em></h2>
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
              <h2 className="h2">Release work, <em>done properly.</em></h2>
            </div>
          </div>

          <div className="services">
            {LABEL.services.map((service, index) => (
              <div className="service" key={service.title} data-reveal style={{ '--i': index } as React.CSSProperties}>
                <h3 className="service__title">{service.title}</h3>
                <p className="service__text">{service.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="cta">
        <div className="cta__inner" data-reveal>
          <div>
            <p className="eyebrow">A&amp;R submissions</p>
            <h2 className="cta__title">Make something<br /><span>we should hear.</span></h2>
            <p className="cta__note">
              Send your unreleased track to our A&amp;R team. We’re open to new sounds and artists from
              anywhere in the world.
            </p>
          </div>
          <div className="cta__slip">
            <p className="cta__slip-label">What to send</p>
            <ol className="cta__steps">
              <li>
                <span className="cta__num" aria-hidden="true">01</span>
                <div>
                  <strong>Track title and genre</strong>
                  <span className="cta__step-text">Tell us what it is and where it fits.</span>
                </div>
              </li>
              <li>
                <span className="cta__num" aria-hidden="true">02</span>
                <div>
                  <strong>A private link</strong>
                  <span className="cta__step-text">SoundCloud, Google Drive or Dropbox — something we can open.</span>
                </div>
              </li>
              <li>
                <span className="cta__num" aria-hidden="true">03</span>
                <div>
                  <strong>Artist bio and track notes</strong>
                  <span className="cta__step-text">Your setup, your influences, and the story behind the track.</span>
                </div>
              </li>
            </ol>
            <button onClick={() => setCurrentTab('submit')} className="btn btn--accent btn--lg">
              Submit your demo <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
