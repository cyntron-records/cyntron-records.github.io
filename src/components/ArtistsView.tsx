import React from 'react';
import { ArrowLeft, ArrowUpRight, ExternalLink } from 'lucide-react';
import { Artist, RELEASES } from '../data';
import { CoverArt, SpotifyPlayer } from './CoverArt';
import { useReveal } from '../hooks/useReveal';

const Avatar: React.FC<{ artist: Artist }> = ({ artist }) =>
  artist.image ? (
    <img src={`/${artist.image}`} alt="" width="200" height="200" loading="lazy" decoding="async" />
  ) : (
    <span className="artist-hero__initials" aria-hidden="true">
      {artist.name.replace(/^DJ /i, '').slice(0, 2).toUpperCase()}
    </span>
  );

export const ArtistsView: React.FC<{ artists: Artist[]; selectedId?: string }> = ({ artists, selectedId }) => {
  const page = useReveal<HTMLDivElement>();
  const artist = artists.find((entry) => entry.id === selectedId);

  if (artist) {
    const releases = RELEASES.filter((release) => release.artist.toLowerCase().includes(artist.name.toLowerCase()));

    return (
      <div ref={page} className="wrap">
        <div style={{ paddingTop: 'clamp(28px, 4vw, 48px)' }}>
          <a href="#/artists" className="back">
            <ArrowLeft aria-hidden="true" /> All artists
          </a>
        </div>

        <div className="artist-hero">
          <div>
            <h1 className="artist-hero__name">{artist.name}</h1>
            <p className="artist-hero__meta">
              <span>{artist.genre}</span>
              {artist.origin ? <span>· {artist.origin}</span> : null}
            </p>
            <p className="artist-hero__bio">{artist.bio}</p>
            <div className="chips" style={{ marginTop: 20 }}>
              {artist.links.map((link) => (
                <a key={link.url} className="chip" href={link.url} target="_blank" rel="noopener noreferrer">
                  {link.label} <ExternalLink aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
          <div className="artist-hero__art">
            <Avatar artist={artist} />
          </div>
        </div>

        {artist.spotifyArtistId ? (
          <div className="section--tight" style={{ paddingTop: 0 }}>
            <div className="panel">
              <h2 className="panel__title">Listen</h2>
              <p className="panel__hint">Top tracks and the full discography, straight from Spotify.</p>
              <div className="player">
                <SpotifyPlayer
                  kind="artist"
                  id={artist.spotifyArtistId}
                  title={`${artist.name} on Spotify`}
                />
              </div>
              <div style={{ marginTop: 12 }}>
                <a
                  className="btn btn--text"
                  href={`https://open.spotify.com/artist/${artist.spotifyArtistId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in Spotify <ArrowUpRight aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        ) : null}

        {releases.length > 0 && (
          <div className="section--tight">
            <div className="section-head">
              <div>
                <p className="eyebrow">Discography</p>
                <h2 className="h2" style={{ fontSize: 'clamp(1.8rem, 3.4vw, 2.6rem)' }}>On Cyntron</h2>
              </div>
            </div>
            <div className="grid-cards">
              {releases.map((release) => (
                <article className="card" key={release.id}>
                  <CoverArt seed={release.id} title={release.title} meta={release.artist} />
                  <div className="card__body">
                    <h3 className="card__title" style={{ marginTop: 6 }}>{release.title}</h3>
                    <p className="card__meta">{release.genre}</p>
                    <div className="player">
                      <SpotifyPlayer kind="album" id={release.spotifyAlbumId} title={release.title} />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={page}>
      <div className="wrap page-head">
        <p className="eyebrow">Artists</p>
        <h1 className="h1">The <em>roster.</em></h1>
        <p className="lede">The producers and DJs releasing through Cyntron Records.</p>
      </div>

      <div className="wrap section--tight">
        <div className="grid-cards">
          {artists.map((entry, index) => (
            <a
              className="artist-tile"
              key={entry.id}
              href={`#/artists/${entry.id}`}
              data-reveal
              style={{ '--i': index } as React.CSSProperties}
            >
              <span className="artist-tile__thumb">
                {entry.image ? (
                  <img src={`/${entry.image}`} alt="" width="92" height="92" loading="lazy" decoding="async" />
                ) : (
                  entry.name.replace(/^DJ /i, '').slice(0, 2).toUpperCase()
                )}
              </span>
              <span style={{ minWidth: 0 }}>
                <span className="artist-tile__name" style={{ display: 'block' }}>{entry.name}</span>
                <span className="artist-tile__meta" style={{ display: 'block' }}>
                  {entry.genre}{entry.origin ? ` · ${entry.origin}` : ''}
                </span>
              </span>
              <ArrowUpRight className="artist-tile__arrow" aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};
