import React from 'react';
import { ArrowUpRight, Disc } from 'lucide-react';
import { LABEL } from '../data';

export const Footer: React.FC<{ setCurrentTab: (tab: string) => void }> = ({ setCurrentTab }) => (
  <footer className="site-footer">
    <div className="wrap footer__main">
      <div className="footer__brand">
        <div className="footer__wordmark">
          <Disc aria-hidden="true" />
          <span>Cyntron</span>
        </div>
        <p>Independent sound, a wider stage. A free-to-use record label open to artists worldwide.</p>
      </div>
      <div className="footer__col">
        <h2>Explore</h2>
        <button className="footer-link" onClick={() => setCurrentTab('releases')}>Releases</button>
        <button className="footer-link" onClick={() => setCurrentTab('artists')}>Artists</button>
        <button className="footer-link" onClick={() => setCurrentTab('soundlab')}>Sound Lab</button>
        <a className="footer-link" href="promo-loop.html">Promo Loop</a>
      </div>
      <div className="footer__col">
        <h2>Get involved</h2>
        <button className="footer-link" onClick={() => setCurrentTab('submit')}>Submit a demo</button>
        <a className="footer-link" href={LABEL.discordInvite} target="_blank" rel="noopener noreferrer">
          Discord <ArrowUpRight aria-hidden="true" />
        </a>
        <a className="footer-link" href={LABEL.youtube} target="_blank" rel="noopener noreferrer">
          YouTube <ArrowUpRight aria-hidden="true" />
        </a>
      </div>
    </div>
    <div className="wrap footer__bottom">
      <span>© {new Date().getFullYear()} Cyntron Records</span>
      <span>Made for independent artists</span>
    </div>
  </footer>
);
