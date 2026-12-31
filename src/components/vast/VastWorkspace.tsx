import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle, CloudUpload, CreditCard, Disc3, LifeBuoy, PlusCircle, RefreshCw, User, Users, Wallet,
} from 'lucide-react';
import { api } from '../../api';
import { VastArtists } from './VastArtists';
import { VastAccount, VastEarnings, VastPlan } from './VastInfoPages';
import { VastReleaseForm } from './VastReleaseForm';
import { VastReleases } from './VastReleases';
import { VastSupport } from './VastSupport';
import type { QueueAction, VastAction, VastData } from './shared';

type Tab = 'releases' | 'new' | 'artists' | 'earnings' | 'plan' | 'account' | 'support';

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'releases', label: 'Releases', icon: <Disc3 aria-hidden="true" /> },
  { id: 'new', label: 'New release', icon: <PlusCircle aria-hidden="true" /> },
  { id: 'artists', label: 'Artists', icon: <Users aria-hidden="true" /> },
  { id: 'earnings', label: 'Earnings', icon: <Wallet aria-hidden="true" /> },
  { id: 'plan', label: 'Plan', icon: <CreditCard aria-hidden="true" /> },
  { id: 'account', label: 'Account', icon: <User aria-hidden="true" /> },
  { id: 'support', label: 'Support', icon: <LifeBuoy aria-hidden="true" /> },
];

/** Staff-only Vast workspace in Label ops > Distribution. One page per Vast tab; the watcher on Softmap's PC runs the actions. */
export const VastWorkspace: React.FC<{ labelName: string }> = ({ labelName }) => {
  const [data, setData] = useState<VastData | null>(null);
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState<Tab>('releases');
  const [formVisited, setFormVisited] = useState(false);

  const load = useCallback(async (quiet = false) => {
    try {
      const next = await api<VastData>('/api/vast');
      setData(next);
      setLoadError('');
    } catch (e: any) {
      if (!quiet) setLoadError(e?.message || 'Could not load Vast.');
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => { if (!document.hidden) void load(true); }, 5000);
    return () => window.clearInterval(timer);
  }, [load]);

  const queue: QueueAction = useCallback(async (path, body) => {
    const r = await api<{ action: VastAction }>(path, { method: 'POST', body });
    await load(true);
    return r.action;
  }, [load]);

  const openTab = (next: Tab) => {
    if (next === 'new') setFormVisited(true);
    setTab(next);
  };

  const watcher = data?.watcher;

  return (
    <section className="dlp-panel vw" aria-label="Vast">
      <div className="dlp-panel__head vw__head">
        <div className="vw__headline">
          <p className="dlp-panel__title"><CloudUpload aria-hidden="true" /> Vast</p>
          <p className="vw__sub">Release uploads, signatures, artists, earnings, plan, account and support for {labelName}.</p>
        </div>
        <div className="vw-head__tools">
          {watcher && (
            <span className={`ops-pill${watcher.online ? ' is-live' : ''}`}>
              <span className="ops-pill__dot" aria-hidden="true" />
              {watcher.online ? 'Watcher online' : watcher.paired ? 'Watcher offline' : 'Watcher not started'}
            </span>
          )}
          <button type="button" className="icon-btn" onClick={() => void load()} title="Refresh Vast data" aria-label="Refresh Vast data">
            <RefreshCw aria-hidden="true" />
          </button>
        </div>
      </div>

      <nav className="ops-tabs vw-tabs" aria-label="Vast pages">
        {TABS.map((t) => (
          <button
            type="button" key={t.id}
            className={`ops-ltab${tab === t.id ? ' is-active' : ''}`}
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => openTab(t.id)}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </nav>

      <div className="vw-body">
        {watcher && watcher.paired && !watcher.online && (
          <p className="dlp-inline-note">
            <AlertCircle aria-hidden="true" />
            <span>The watcher is not running. Start <code>start-watcher.bat</code> on Softmap's PC. Uploads save as drafts, and Vast data and queued changes wait until it runs again.</span>
          </p>
        )}
        {loadError && <p className="notice notice--err" role="alert"><AlertCircle aria-hidden="true" /><span>{loadError}</span></p>}
        {!data && !loadError && <p className="hint">Loading Vast…</p>}

        {data && (
          <>
            {tab === 'releases' && <VastReleases data={data} queue={queue} reload={load} onNew={() => openTab('new')} />}
            <div hidden={tab !== 'new'}>
              {formVisited && <VastReleaseForm labelName={labelName} artists={data.artistList || []} reload={load} />}
            </div>
            {tab === 'artists' && <VastArtists data={data} queue={queue} />}
            {tab === 'earnings' && <VastEarnings data={data} />}
            {tab === 'plan' && <VastPlan data={data} />}
            {tab === 'account' && <VastAccount data={data} reload={load} />}
            {tab === 'support' && <VastSupport data={data} queue={queue} />}
          </>
        )}
      </div>
    </section>
  );
};
