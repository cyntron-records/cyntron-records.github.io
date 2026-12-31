import React, { useState } from 'react';
import {
  AlertCircle, CalendarDays, Check, CheckCircle, Clock, FileMusic, Image as ImageIcon, Package, Send,
} from 'lucide-react';
import { api } from '../api';
import { PROMO_BUNDLES, PROMO_SEND } from '../promoBundles';
import { ServicesTabs } from './ServicesTabs';

const EMPTY = {
  artistName: '', email: '', bundle: '', releaseName: '', releaseDate: '',
  trackUrl: '', coverUrl: '', note: '',
};

type Form = typeof EMPTY;

const fullUrl = (value: string) => /^https?:\/\/[^\s.]+\.[^\s]+/i.test(value.trim());

export const PromoBundlesView: React.FC = () => {
  const [f, setF] = useState<Form>(EMPTY);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{
    emailed: boolean; artistName: string; email: string; bundleName: string; priceUsd: number; releaseName: string;
  } | null>(null);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setError('');
    setF((prev) => ({ ...prev, [key]: value }));
  };

  const choose = (bundleId: string) => {
    set('bundle', bundleId);
    document.getElementById('promo-order')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (!PROMO_BUNDLES.some((bundle) => bundle.id === f.bundle)) {
      setError('Choose a bundle.');
      return;
    }
    if (f.trackUrl.trim() && !fullUrl(f.trackUrl)) {
      setError('Enter a full track link that starts with https://.');
      return;
    }
    if (f.coverUrl.trim() && !fullUrl(f.coverUrl)) {
      setError('Enter a full cover art link that starts with https://.');
      return;
    }

    const chosen = PROMO_BUNDLES.find((bundle) => bundle.id === f.bundle)!;
    setSending(true);
    try {
      const res = await api<{ ok: boolean; emailed: boolean }>('/api/promo-orders', {
        method: 'POST',
        body: {
          artistName: f.artistName.trim(),
          email: f.email.trim(),
          bundle: f.bundle,
          releaseName: f.releaseName.trim(),
          releaseDate: f.releaseDate,
          trackUrl: f.trackUrl.trim(),
          coverUrl: f.coverUrl.trim(),
          note: f.note.trim(),
        },
      });
      setDone({
        emailed: !!res.emailed,
        artistName: f.artistName.trim(),
        email: f.email.trim(),
        bundleName: chosen.name,
        priceUsd: chosen.priceUsd,
        releaseName: f.releaseName.trim(),
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setError(err?.message || 'Could not send your order. Try again.');
    } finally {
      setSending(false);
    }
  };

  const reset = () => {
    setF(EMPTY);
    setError('');
    setDone(null);
  };

  return (
    <>
      <div className="wrap">
        <ServicesTabs active="promo" />
        <div className="page-head">
          <p className="eyebrow">
            <Package size={14} aria-hidden="true" /> Tools
          </p>
          <h1 className="h1">
            Promo <em>bundles</em>
          </h1>
          <p className="lede">
            Paid promotion for your release, built from the tools on this site. Pick a bundle, send us your
            release details, and we make the promo pieces ready for launch day.
          </p>
        </div>
      </div>

      <div className="wrap section--tight">
        <div className="pb-grid">
          {PROMO_BUNDLES.map((bundle) => (
            <article
              key={bundle.id}
              className={`pb-card${bundle.featured ? ' pb-card--featured' : ''}${f.bundle === bundle.id ? ' pb-card--selected' : ''}`}
            >
              <div className="pb-card__top">
                <div>
                  <h2 className="pb-card__name">{bundle.name}</h2>
                  <p className="pb-card__price">
                    <span className="pb-card__amount">${bundle.priceUsd}</span>
                    <span className="pb-card__once">one release</span>
                  </p>
                </div>
                {bundle.featured && <span className="pb-card__tag">Most popular</span>}
              </div>
              <p className="pb-card__blurb">{bundle.blurb}</p>

              <div className="pb-card__section">
                <h3>What you get</h3>
                <ul className="pb-card__list">
                  {bundle.includes.map((item) => (
                    <li key={item}>
                      <Check aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pb-card__section">
                <h3>What you send</h3>
                <ul className="pb-card__send">
                  {PROMO_SEND.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <p className="pb-card__delivery">
                <Clock aria-hidden="true" />
                <span><strong>Delivery:</strong> {bundle.delivery}</span>
              </p>

              <button type="button" className="btn btn--accent btn--block pb-card__choose" onClick={() => choose(bundle.id)}>
                Choose {bundle.name}
              </button>
            </article>
          ))}
        </div>

        <div className="pb-order" id="promo-order">
          {done ? (
            <div className="panel jl-thanks" role="status">
              <span className="jl-thanks__icon" aria-hidden="true">
                <CheckCircle />
              </span>
              <h2>Order request received.</h2>
              <p>
                Thank you, {done.artistName || 'artist'}. We received your request for the <strong>{done.bundleName}</strong>{' '}
                bundle (${done.priceUsd}) for <strong>{done.releaseName || 'your release'}</strong>.
              </p>
              <p>
                We will reply to <strong>{done.email}</strong> with the next step and payment details. No card payment is
                taken on this site.
              </p>
              {!done.emailed && (
                <p className="jl-quiet">Email notices are off right now. Your order is saved, and the team will still see it.</p>
              )}
              <button type="button" className="btn btn--ghost" onClick={reset}>
                Send another order
              </button>
            </div>
          ) : (
            <div className="panel">
              <h2 className="panel__title">
                <Package aria-hidden="true" /> Order request
              </h2>
              <p className="panel__hint" style={{ marginBottom: 18 }}>
                Fields marked with * are required. This is an order request, not a payment. We reply by email with the next
                step and payment details.
              </p>

              {error && (
                <div className="notice notice--err" style={{ marginBottom: 16 }} role="alert">
                  <AlertCircle aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={submit} className="form">
                <div className="row-2">
                  <div className="field">
                    <label className="label" htmlFor="pb-artist">Artist name *</label>
                    <input
                      id="pb-artist"
                      type="text"
                      required
                      maxLength={120}
                      className="input"
                      value={f.artistName}
                      onChange={(e) => set('artistName', e.target.value)}
                      placeholder="The name you release under"
                    />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor="pb-email">Email *</label>
                    <input
                      id="pb-email"
                      type="email"
                      required
                      maxLength={200}
                      autoComplete="email"
                      className="input"
                      value={f.email}
                      onChange={(e) => set('email', e.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>
                </div>

                <div className="row-2">
                  <div className="field">
                    <label className="label" htmlFor="pb-bundle">Bundle *</label>
                    <select
                      id="pb-bundle"
                      required
                      className="input"
                      value={f.bundle}
                      onChange={(e) => set('bundle', e.target.value)}
                    >
                      <option value="">Choose a bundle…</option>
                      {PROMO_BUNDLES.map((bundle) => (
                        <option key={bundle.id} value={bundle.id}>
                          {bundle.name} — ${bundle.priceUsd}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label className="label" htmlFor="pb-date">Release date *</label>
                    <input
                      id="pb-date"
                      type="date"
                      required
                      className="input"
                      value={f.releaseDate}
                      onChange={(e) => set('releaseDate', e.target.value)}
                    />
                  </div>
                </div>

                <div className="field">
                  <label className="label" htmlFor="pb-release">Release name *</label>
                  <input
                    id="pb-release"
                    type="text"
                    required
                    maxLength={160}
                    className="input"
                    value={f.releaseName}
                    onChange={(e) => set('releaseName', e.target.value)}
                    placeholder="Track or release title"
                  />
                </div>

                <div className="row-2">
                  <div className="field">
                    <label className="label" htmlFor="pb-track">
                      <FileMusic aria-hidden="true" /> Track link *
                    </label>
                    <input
                      id="pb-track"
                      type="url"
                      inputMode="url"
                      required
                      maxLength={500}
                      className="input"
                      value={f.trackUrl}
                      onChange={(e) => set('trackUrl', e.target.value)}
                      placeholder="https://"
                    />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor="pb-cover">
                      <ImageIcon aria-hidden="true" /> Cover art link *
                    </label>
                    <input
                      id="pb-cover"
                      type="url"
                      inputMode="url"
                      required
                      maxLength={500}
                      className="input"
                      value={f.coverUrl}
                      onChange={(e) => set('coverUrl', e.target.value)}
                      placeholder="https://"
                    />
                  </div>
                </div>

                <div className="field">
                  <label className="label" htmlFor="pb-note">Short note</label>
                  <textarea
                    id="pb-note"
                    maxLength={1500}
                    rows={4}
                    className="input"
                    value={f.note}
                    onChange={(e) => set('note', e.target.value)}
                    placeholder="Anything else we should know about the release or the promo."
                  />
                  <p className="hint">{f.note.length} / 1500</p>
                </div>

                <div className="jl-actions">
                  <button type="submit" className="btn btn--accent btn--lg" disabled={sending}>
                    <Send aria-hidden="true" /> {sending ? 'Sending…' : 'Send order request'}
                  </button>
                  <span className="hint">
                    No account is needed. No card payment on this site; we send payment details by email.
                  </span>
                </div>
              </form>
            </div>
          )}
        </div>

        <p className="pb-fineprint">
          <CalendarDays aria-hidden="true" />
          <span>Delivery times start when we have your track, cover art, release date and artist name.</span>
        </p>
      </div>
    </>
  );
};
