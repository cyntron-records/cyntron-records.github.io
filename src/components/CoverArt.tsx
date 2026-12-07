import React, { useState } from 'react';
import { Music4 } from 'lucide-react';
import { spotifyEmbed } from '../data';

/**
 * Release artwork is generated from the release id: deterministic CSS
 * patterns in the label palette. No image requests, no layout shift.
 */
const PALETTES: [string, string][] = [
  ['#1c1618', '#c62d2f'],
  ['#171a1b', '#c9a25e'],
  ['#1b1712', '#b4552f'],
  ['#151417', '#8b3654'],
  ['#161b18', '#6c8b74'],
  ['#1a1512', '#d0763a'],
];

const PATTERNS = ['rings', 'dots', 'stripes', 'field'] as const;

const hash = (seed: string) => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
};

interface CoverArtProps {
  seed: string;
  title: string;
  meta?: string;
  compact?: boolean;
  className?: string;
}

export const CoverArt: React.FC<CoverArtProps> = ({ seed, title, meta, compact, className }) => {
  const h = hash(seed);
  const [c1, c2] = PALETTES[h % PALETTES.length];
  const pattern = PATTERNS[(h >> 3) % PATTERNS.length];

  return (
    <div
      aria-hidden="true"
      className={`cover cover--${pattern}${compact ? ' is-compact' : ''}${className ? ` ${className}` : ''}`}
      style={{ '--c1': c1, '--c2': c2 } as React.CSSProperties}
    >
      <span className="cover__layer" />
      <span className="cover__top">
        <span>Cyntron Records</span>
        <span>CR</span>
      </span>
      <span>
        <span className="cover__title">{title}</span>
        {meta ? <span className="cover__sub">{meta}</span> : null}
      </span>
    </div>
  );
};

/**
 * The Spotify iframe is heavy, so it is only mounted when asked for.
 * One player on screen at a time keeps first paint cheap.
 */
export const SpotifyPlayer: React.FC<{ kind: 'album' | 'artist'; id: string; title: string }> = ({
  kind,
  id,
  title,
}) => {
  const [loaded, setLoaded] = useState(false);

  if (loaded) {
    return (
      <iframe
        className="player__frame"
        src={spotifyEmbed(kind, id)}
        width="100%"
        height="352"
        loading="lazy"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        title={`${title} on Spotify`}
      />
    );
  }

  return (
    <button type="button" className="player__cta" onClick={() => setLoaded(true)}>
      <span>
        <strong>Load player</strong>
        <small>{title}</small>
      </span>
      <Music4 aria-hidden="true" />
    </button>
  );
};
