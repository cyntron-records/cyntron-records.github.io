import React, { useEffect, useRef, useState } from 'react';
import { Building2, Disc, ExternalLink, LogOut, Megaphone, Menu, Music, Radio, Shield, Upload, User as UserIcon, Users, X } from 'lucide-react';
import { isStaff, roleSummary } from '../roles';

interface NavbarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  user: any;
  onOpenAuth: () => void;
  onLogout: () => void;
}

type NavEntry = { id: string; label: string; icon: typeof Music; href?: string };

const NAV: NavEntry[] = [
  { id: 'releases', label: 'Releases', icon: Music },
  { id: 'artists', label: 'Artists', icon: Users },
  { id: 'soundlab', label: 'Sound Lab', icon: Radio },
  { id: 'submit', label: 'Demo Drop', icon: Upload },
  { id: 'labels-hub', label: 'Labels hub', icon: ExternalLink, href: 'labels-hub/' },
];

export const Navbar: React.FC<NavbarProps> = ({ currentTab, setCurrentTab, user, onOpenAuth, onLogout }) => {
  const [open, setOpen] = useState(false);
  const [stuck, setStuck] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);

  const items = isStaff(user)
    ? [
        ...NAV,
        { id: 'manage', label: 'Label ops', icon: Building2 },
        { id: 'outnow', label: 'Out Now', icon: Megaphone },
        { id: 'admin', label: 'A&R Admin', icon: Shield },
      ]
    : NAV;

  useEffect(() => {
    const node = sentinel.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting), { threshold: 0 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const go = (id: string) => {
    setCurrentTab(id);
    setOpen(false);
  };

  return (
    <>
      <div ref={sentinel} aria-hidden="true" className="nav-sentinel" />
      <header className={`site-header${stuck ? ' is-stuck' : ''}`}>
        <div className="wrap nav">
          <button onClick={() => go('home')} className="brand" aria-label="Cyntron Records, home">
            <img className="brand__mark" src="/logo.png" alt="" width="32" height="32" />
            <span className="brand__word">
              Cyntron<b>.</b>
            </span>
          </button>

          <nav className="nav__links" aria-label="Main">
            {items.map((item) => item.href ? (
              <a
                key={item.id}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="nav-link"
              >
                {item.label}
              </a>
            ) : (
              <button
                key={item.id}
                onClick={() => go(item.id)}
                className={`nav-link${currentTab === item.id ? ' nav-link--active' : ''}`}
                aria-current={currentTab === item.id ? 'page' : undefined}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="nav__actions">
            {user ? (
              <>
                {!isStaff(user) && (
                  <button onClick={() => go('submit')} className="btn btn--accent btn--sm nav__cta">
                    <Upload aria-hidden="true" /> My submissions
                  </button>
                )}
                <div className="user" title={`${user.name || 'Account'} · ${roleSummary(user)}`}>
                  <span className="user__mark" aria-hidden="true">{user.name?.[0]?.toUpperCase() || 'U'}</span>
                  <span className="user__name">
                    {user.name}
                    <small>{roleSummary(user)}</small>
                  </span>
                  <button onClick={onLogout} className="icon-btn" aria-label="Log out" title="Log out">
                    <LogOut aria-hidden="true" />
                  </button>
                </div>
              </>
            ) : (
              <>
                <button onClick={onOpenAuth} className="btn btn--ghost btn--sm btn--login">
                  <UserIcon aria-hidden="true" /> Sign in
                </button>
                <button onClick={() => go('submit')} className="btn btn--accent btn--sm nav__cta">
                  Send demo
                </button>
              </>
            )}

            <button
              className="icon-btn menu-btn"
              onClick={() => setOpen((value) => !value)}
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              aria-controls="site-menu"
            >
              {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="nav-sheet" id="site-menu">
            <button onClick={() => go('home')} className={`nav-link${currentTab === 'home' ? ' nav-link--active' : ''}`}>
              <Disc aria-hidden="true" /> Home
            </button>
            {items.map(({ id, label, icon: Icon, href }) => href ? (
              <a key={id} href={href} target="_blank" rel="noopener noreferrer" className="nav-link" onClick={() => setOpen(false)}>
                <Icon aria-hidden="true" /> {label}
              </a>
            ) : (
              <button key={id} onClick={() => go(id)} className={`nav-link${currentTab === id ? ' nav-link--active' : ''}`}>
                <Icon aria-hidden="true" /> {label}
              </button>
            ))}
            {!user && (
              <button onClick={() => { setOpen(false); onOpenAuth(); }} className="btn btn--solid">
                <UserIcon aria-hidden="true" /> Sign in
              </button>
            )}
          </div>
        )}
      </header>
    </>
  );
};
