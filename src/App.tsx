import { useState, useEffect, useRef } from 'react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { HomeView } from './components/HomeView';
import { ReleasesView } from './components/ReleasesView';
import { ArtistsView } from './components/ArtistsView';
import { SoundLabView } from './components/SoundLabView';
import { LabelsHubView } from './components/LabelsHubView';
import { JoinLabelView } from './components/JoinLabelView';
import { PromoBundlesView } from './components/PromoBundlesView';
import { CoverStudioPremiumView } from './components/CoverStudioPremiumView';
import { LabelServicesView } from './components/LabelServicesView';
import { PaidServicesView } from './components/PaidServicesView';
import { PaidOrdersPanel } from './components/PaidOrdersPanel';
import { DemoDropView } from './components/DemoDropView';
import { AdminDashboard } from './components/AdminDashboard';
import { LabelPlatformView } from './components/LabelPlatformView';
import { OutNowPanel } from './components/OutNowPanel';
import { SmartLinkOrdersView } from './components/SmartLinkOrdersView';
import { DistributionView } from './components/DistributionView';
import { ReleaseDetailView } from './components/ReleaseDetailView';
import { SiteFx } from './components/SiteFx';
import { api, warmApi } from './api';
import { isStaff } from './roles';
import { ARTISTS, RELEASES } from './data';

// Hash routing keeps every page linkable on GitHub Pages: #/artists, #/artists/d4ntrix, ...
const parseHash = () => {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [path, queryString = ''] = raw.split('?');
  const parts = path.split('/').filter(Boolean);
  return {
    tab: parts[0] || 'home',
    sub: parts[1] || '',
    section: parts[2] || '',
    query: new URLSearchParams(queryString),
  };
};

export default function App() {
  const [route, setRoute] = useState(parseHash);
  const [user, setUser] = useState<any>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const authTrigger = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onHash = () => {
      setRoute(parseHash());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    warmApi();
  }, []);

  // Standalone pages open the sign-in dialog through this one-time flag.
  useEffect(() => {
    try {
      if (sessionStorage.getItem('cyntron:openAuth') === '1') {
        sessionStorage.removeItem('cyntron:openAuth');
        setIsAuthModalOpen(true);
      }
    } catch {
      // Storage can be blocked; keep the page usable.
    }
  }, []);

  useEffect(() => {
    if (!localStorage.getItem('cyntron_token')) return;
    api('/api/auth/me')
      .then(({ user }) => setUser(user))
      .catch(() => {
        localStorage.removeItem('cyntron_token');
        localStorage.removeItem('cyntron_user');
      });
  }, []);

  const setCurrentTab = (tab: string) => {
    window.location.hash = tab === 'home' ? '#/' : `#/${tab}`;
  };

  // Remember what opened the sign-in dialog so focus can go back on close.
  const openAuth = () => {
    const active = document.activeElement;
    authTrigger.current = active instanceof HTMLElement && active !== document.body ? active : null;
    setIsAuthModalOpen(true);
  };

  const handleLoginSuccess = (userData: any, token: string) => {
    setUser(userData);
    localStorage.setItem('cyntron_user', JSON.stringify(userData));
    localStorage.setItem('cyntron_token', token);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('cyntron_user');
    localStorage.removeItem('cyntron_token');
    setCurrentTab('home');
  };

  const { tab, sub, section, query } = route;

  return (
    <div className="site-shell">
      <SiteFx />
      <a href="#main" className="skip-link">Skip to content</a>

      <Navbar
        currentTab={tab}
        currentSection={section}
        currentSub={sub}
        setCurrentTab={setCurrentTab}
        user={user}
        onOpenAuth={openAuth}
        onLogout={handleLogout}
      />

      <main id="main">
        <div className="page" key={tab}>
          {tab === 'home' && <HomeView setCurrentTab={setCurrentTab} releases={RELEASES} artists={ARTISTS} />}
          {tab === 'releases' && <ReleasesView releases={RELEASES} />}
          {tab === 'distribution' && <DistributionView />}
          {tab === 'release' && <ReleaseDetailView slug={sub || query.get('slug') || ''} />}
          {tab === 'artists' && <ArtistsView artists={ARTISTS} selectedId={sub} />}
          {tab === 'soundlab' && <SoundLabView />}
          {tab === 'labels' && <LabelsHubView />}
          {tab === 'join' && <JoinLabelView />}
          {tab === 'promo' && <PromoBundlesView />}
          {tab === 'cover-premium' && <CoverStudioPremiumView />}
          {tab === 'services' && sub === 'paid' && <PaidServicesView key={section} slug={section} />}
          {tab === 'services' && sub !== 'paid' && <LabelServicesView />}
          {tab === 'submit' && <DemoDropView user={user} onOpenAuth={openAuth} />}
          {tab === 'manage' && isStaff(user) && <LabelPlatformView slug={sub} section={section} />}
          {tab === 'manage' && !isStaff(user) && (
            <div className="wrap">
              <p className="notice notice--info" style={{ marginTop: 28 }} role="status">
                <span>Label ops is for label staff. Sign in with a staff account, or ask a Cyntron admin for a role.</span>
              </p>
            </div>
          )}
          {tab === 'smart-link-orders' && isStaff(user) && <SmartLinkOrdersView />}
          {tab === 'smart-link-orders' && !isStaff(user) && (
            <div className="wrap">
              <p className="notice notice--info" style={{ marginTop: 28 }} role="status">
                <span>Smart Links Pro requests are for label staff. Sign in with a staff account, or ask a Cyntron admin for a role.</span>
              </p>
            </div>
          )}
          {tab === 'paid-orders' && isStaff(user) && <PaidOrdersPanel />}
          {tab === 'paid-orders' && !isStaff(user) && (
            <div className="wrap">
              <p className="notice notice--info" style={{ marginTop: 28 }} role="status">
                <span>Paid service orders are for label staff. Sign in with a staff account, or ask a Cyntron admin for a role.</span>
              </p>
            </div>
          )}
          {tab === 'outnow' && isStaff(user) && (
            <div className="wrap">
              <OutNowPanel />
            </div>
          )}
          {tab === 'outnow' && !isStaff(user) && (
            <div className="wrap">
              <p className="notice notice--info" style={{ marginTop: 28 }} role="status">
                <span>Out Now is for label staff. Sign in with a staff account, or ask a Cyntron admin for a role.</span>
              </p>
            </div>
          )}
          {tab === 'admin' && isStaff(user) && <AdminDashboard />}
        </div>
      </main>

      <Footer setCurrentTab={setCurrentTab} />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        returnFocusRef={authTrigger}
      />
    </div>
  );
}
