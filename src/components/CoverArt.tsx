import React, { useState } from 'react';
import { Music4 } from 'lucide-react';
import { spotifyEmbed } from '../data';

/**
 * Release artwork is generated from the release id: deterministic CSS
 * patterns on modern dark palettes. No image requests, no layout shift.
 */
const PALETTES: [string, string][] = [
  ['#141117', '#ff5b4f'],
  ['#0f1a2d', '#6fa8ff'],
  ['#1b140e', '#e9a15b'],
  ['#1a1120', '#d17bff'],
  ['#0e1b18', '#5fd5a3'],
  ['#22100f', '#f0453d'],
  ['#111216', '#d9d9de'],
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
  const [c1, c2] = PALETTES[(h >>> 12) % PALETTES.length];
  const pattern = PATTERNS[(h >>> 15) % PATTERNS.length];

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
      <span className="cover__foot">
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
