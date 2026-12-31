import React, { useState } from 'react';
import { ExternalLink, RotateCcw } from 'lucide-react';
import { api } from '../../api';
import { VAST_APP, money, when, type VastData } from './shared';

const SyncNote: React.FC<{ data: VastData }> = ({ data }) => data.syncedAt ? null : (
  <p className="notice notice--err" role="status"><span>Vast data has not synced yet. The watcher syncs Vast every 20 seconds while it is online.</span></p>
);

export const VastEarnings: React.FC<{ data: VastData }> = ({ data }) => {
  const e = data.earnings;
  return (
    <div className="vw-page">
      <SyncNote data={data} />
      <section className="vw-card" aria-labelledby="vw-earn-h">
        <div className="vw-card__head">
          <h3 id="vw-earn-h" className="vw-h3">Earnings</h3>
          {e && <span className="hint">Synced {when(data.syncedAt)}</span>}
        </div>
        {!e ? <p className="hint">Earnings appear here after the watcher syncs Vast.</p> : (
          <>
            <div className="vw-stats">
              <div className="vw-stat"><span className="vw-stat__label">Available to pay out</span><span className="vw-stat__value">{money(e.balanceCents, e.currency)}</span></div>
              <div className="vw-stat"><span className="vw-stat__label">Total earned</span><span className="vw-stat__value">{money(e.earnedCents, e.currency)}</span></div>
              <div className="vw-stat"><span className="vw-stat__label">Paid out</span><span className="vw-stat__value">{money(e.paidCents, e.currency)}</span></div>
              <div className="vw-stat"><span className="vw-stat__label">Being sent</span><span className="vw-stat__value">{money(e.sendingCents, e.currency)}</span></div>
            </div>
            <dl className="vw-facts">
              <div><dt>Minimum payout</dt><dd>{money(e.minPayoutCents, e.currency)}</dd></div>
              <div><dt>Payout account</dt><dd>{e.connect === 'none' ? 'Not connected on Vast' : e.connect}</dd></div>
              <div><dt>Card payouts</dt><dd>{e.stripeEnabled ? 'Enabled on Vast' : 'Off on Vast'}</dd></div>
            </dl>
          </>
        )}
        <div className="vw-item__foot">
          <a className="btn btn--ghost btn--sm" href={VAST_APP + '/earnings'} target="_blank" rel="noreferrer">Open Vast earnings <ExternalLink aria-hidden="true" /></a>
          <span className="hint">Royalty details and payouts are handled on Vast.</span>
        </div>
      </section>
    </div>
  );
};

export const VastPlan: React.FC<{ data: VastData }> = ({ data }) => {
  const ac = data.account;
  const bl = data.billing;
  return (
    <div className="vw-page">
      <SyncNote data={data} />
      <section className="vw-card" aria-labelledby="vw-plan-h">
        <div className="vw-card__head">
          <h3 id="vw-plan-h" className="vw-h3">Plan</h3>
          {bl && <span className="hint">Billing {bl.enabled ? 'enabled' : 'not enabled'} on Vast</span>}
        </div>
        <div className="vw-stats">
          <div className="vw-stat"><span className="vw-stat__label">Current plan</span><span className="vw-stat__value">{ac?.plan || '—'}</span></div>
          <div className="vw-stat"><span className="vw-stat__label">Subscription</span><span className="vw-stat__value">{bl ? (bl.subscribed ? 'Active' : 'None') : '—'}</span></div>
          <div className="vw-stat"><span className="vw-stat__label">Subscription status</span><span className="vw-stat__value">{bl?.subscription?.status || '—'}</span></div>
        </div>
        <p className="hint">Plan changes, billing details and invoices are handled on Vast.</p>
        <div className="vw-item__foot">
          <a className="btn btn--ghost btn--sm" href={VAST_APP + '/plan'} target="_blank" rel="noreferrer">Open Vast plan <ExternalLink aria-hidden="true" /></a>
          <span className="hint">Choose or change your plan on Vast.</span>
        </div>
      </section>
    </div>
  );
};

export const VastAccount: React.FC<{ data: VastData; reload: (quiet?: boolean) => Promise<void> }> = ({ data, reload }) => {
  const ac = data.account;
  const w = data.watcher;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const resetWatcher = async () => {
    if (!window.confirm('Reset the watcher connection? The watcher stops until you start start-watcher.bat in the VastBot folder on the PC.')) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await api('/api/vast/watcher/reset', { method: 'POST' });
      setNotice('Watcher connection reset. Start start-watcher.bat on the PC to pair it again.');
      await reload(true);
    } catch (e: any) {
      setError(e?.message || 'Could not reset the watcher.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="vw-page">
      <SyncNote data={data} />
      <section className="vw-card" aria-labelledby="vw-account-h">
        <div className="vw-card__head">
          <h3 id="vw-account-h" className="vw-h3">Account</h3>
        </div>
        <dl className="vw-facts">
          <div><dt>Name</dt><dd>{ac?.name || '—'}</dd></div>
          <div><dt>Email</dt><dd>{ac?.email || '—'} {ac?.emailVerified && <span className="vw-chip vw-chip--ok">Verified</span>}</dd></div>
          <div><dt>Plan</dt><dd>{ac?.plan || '—'}</dd></div>
          <div><dt>Member since</dt><dd>{ac?.createdAt ? when(ac.createdAt) : '—'}</dd></div>
        </dl>
        <div className="vw-item__foot">
          <a className="btn btn--ghost btn--sm" href={VAST_APP + '/account'} target="_blank" rel="noreferrer">Open Vast account <ExternalLink aria-hidden="true" /></a>
          <span className="hint">Change your name, email, password or delete the account on Vast.</span>
        </div>
      </section>
      <section className="vw-card" aria-labelledby="vw-watcher-h">
        <div className="vw-card__head">
          <h3 id="vw-watcher-h" className="vw-h3">Watcher on the PC</h3>
          <span className={`ops-pill${w.online ? ' is-live' : ''}`}>
            <span className="ops-pill__dot" aria-hidden="true" />
            {w.online ? 'Online' : w.paired ? 'Offline' : 'Not started'}
          </span>
        </div>
        <dl className="vw-facts">
          <div><dt>PC</dt><dd>{w.host || '—'}</dd></div>
          <div><dt>Last seen</dt><dd>{w.lastSeen ? when(w.lastSeen) : '—'}</dd></div>
          <div><dt>Vast sync</dt><dd>{data.syncedAt ? when(data.syncedAt) : 'Not synced yet'}</dd></div>
        </dl>
        <p className="hint">Start start-watcher.bat in the VastBot folder on Softmap's PC. The watcher fills uploads, submits on request, syncs these pages and runs artist, invite and support actions. It never signs. Sign in to Vast again if the sync stops working.</p>
        {error && <p className="notice notice--err" role="alert"><span>{error}</span></p>}
        {notice && <p className="notice notice--ok" role="status"><span>{notice}</span></p>}
        <div className="vw-item__foot">
          <button type="button" className="btn btn--ghost btn--sm" disabled={busy} onClick={() => void resetWatcher()}>
            <RotateCcw aria-hidden="true" /> {busy ? 'Resetting…' : 'Reset watcher pairing'}
          </button>
          <span className="hint">Use this only to pair the watcher again.</span>
        </div>
      </section>
    </div>
  );
};
