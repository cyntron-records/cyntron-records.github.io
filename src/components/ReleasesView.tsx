import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Release } from '../data';
import { CoverArt, SpotifyPlayer } from './CoverArt';
import { useReveal } from '../hooks/useReveal';

const formatDate = (value?: string) =>
  value ? new Date(`${value}T00:00`).toLocaleDateString(undefined, { dateStyle: 'medium' }) : null;

export const ReleasesView: React.FC<{ releases: Release[] }> = ({ releases }) => {
  const page = useReveal<HTMLDivElement>();

  return (
    <div ref={page}>
      <div className="wrap page-head">
        <p className="eyebrow">The catalog</p>
        <h1 className="h1">Every <em>release.</em></h1>
        <p className="lede">Everything out now from the Cyntron roster. Pick a record and press play.</p>
      </div>

      <div className="wrap section--tight">
        <div className="grid-cards">
          {releases.map((release, index) => (
            <article className="card" key={release.id} data-reveal style={{ '--i': index } as React.CSSProperties}>
              <CoverArt seed={release.id} title={release.title} meta={release.artist} />
              <div className="card__body">
                <div className="card__eyebrow">
                  <span>{release.genre}</span>
                  <span>{formatDate(release.releaseDate) ?? 'Out now'}</span>
                </div>
                <h2 className="card__title" style={{ marginTop: 8 }}>{release.title}</h2>
                <p className="card__meta">{release.artist}</p>
                <div className="player">
                  <SpotifyPlayer kind="album" id={release.spotifyAlbumId} title={release.title} />
                </div>
                <div className="card__foot">
                  <span className="tag">Single · Album player</span>
                  <a
                    className="btn btn--text"
                    href={`https://open.spotify.com/album/${release.spotifyAlbumId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Spotify <ArrowUpRight aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};
