import React, { type CSSProperties } from 'react';
import { Building2, Cloud, Disc3, Globe2, Instagram, Link2, Music2, Truck, Twitter, Youtube, type LucideIcon } from 'lucide-react';
import { COMING_SOON_SLOTS, LABELS, type LabelCard, type LabelLink } from '../labelsHub';

const LINK_TYPES: Record<string, { label: string; icon: LucideIcon }> = {
  site: { label: 'Website', icon: Globe2 },
  distribution: { label: 'Distribution', icon: Truck },
  instagram: { label: 'Instagram', icon: Instagram },
  youtube: { label: 'YouTube', icon: Youtube },
  spotify: { label: 'Spotify', icon: Disc3 },
  tiktok: { label: 'TikTok', icon: Music2 },
  x: { label: 'X', icon: Twitter },
  soundcloud: { label: 'SoundCloud', icon: Cloud },
};

const HEX_COLOR = /^#[0-9a-fA-F]{3,8}$/;

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

const LabelCardView: React.FC<{ label: LabelCard }> = ({ label }) => {
  const accent = HEX_COLOR.test(label.accent || '') ? label.accent : '#e0362f';
  const mark = String(label.mark || label.name || '?').slice(0, 3);
  const links: LabelLink[] = (Array.isArray(label.links) ? label.links : []).filter(
    (link) => link && typeof link.url === 'string' && link.url.trim(),
  );
  const hasDistribution = links.some((link) => String(link.type || '').toLowerCase() === 'distribution');
  const slots = COMING_SOON_SLOTS.length ? COMING_SOON_SLOTS : ['site', 'instagram', 'youtube', 'spotify'];

  return (
    <article
      className={`lh-card${label.featured ? ' lh-card--featured' : ''}`}
      style={{ '--lh-accent': accent } as CSSProperties}
      aria-label={label.name || 'Label'}
    >
      <div className="lh-card__top">
        <span className={`lh-tile${mark.length > 2 ? ' lh-tile--wide' : ''}`} aria-hidden="true">
          {mark}
        </span>
        <div className="lh-card__headings">
          <h2>{label.name || 'Untitled label'}</h2>
          {label.featured && <span className="lh-badge">Main label</span>}
        </div>
      </div>

      <p className="lh-card__desc">{label.description || ''}</p>

      {links.length > 0 ? (
        <div className="lh-links">
          {links.map((link, index) => {
            const type = String(link.type || 'link').toLowerCase();
            const info = LINK_TYPES[type];
            const custom = typeof link.label === 'string' ? link.label.trim() : '';
            const text = custom || info?.label || capitalize(type);
            const primary = type === 'distribution' || (type === 'site' && !hasDistribution);
            const Icon = info?.icon ?? Link2;
            const isExternal = /^https?:\/\//i.test(link.url);
            const aria = type === 'distribution' && !custom
              ? `Open distribution for ${label.name || 'this label'}`
              : `${label.name || 'Label'} on ${text}`;
            return (
              <a
                key={`${type}-${index}`}
                href={link.url}
                className={`lh-link${primary ? ' lh-link--primary' : ''}`}
                aria-label={aria}
                {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                <Icon aria-hidden="true" /> {text}
              </a>
            );
          })}
        </div>
      ) : (
        <div className="lh-slots">
          <span className="lh-soon">Coming soon</span>
          {slots.map((type) => (
            <span className="lh-slot" key={type}>
              {LINK_TYPES[type]?.label || capitalize(type)}
            </span>
          ))}
        </div>
      )}
    </article>
  );
};

export const LabelsHubView: React.FC = () => (
  <div className="wrap">
    <div className="page-head">
      <p className="eyebrow">
        <Building2 size={14} aria-hidden="true" /> Labels
      </p>
      <h1 className="h1">
        Labels managed by <em>Cyntron Records</em>
      </h1>
      <p className="lede">
        Partner and in-house labels run through Cyntron Records. Each label has its own team and its own sound.
      </p>
    </div>

    <section className="section--tight lh-section" aria-label="All labels">
      <div className="lh-grid">
        {LABELS.map((label) => (
          <LabelCardView key={label.name} label={label} />
        ))}
      </div>
    </section>
  </div>
);
