import React, { useState } from 'react';
import {
  AlertCircle, CalendarDays, Check, CheckCircle, Clock, Image as ImageIcon, Palette, Send, Sparkles,
} from 'lucide-react';
import { api } from '../api';
import { COVER_PACKAGES, COVER_SEND } from '../coverPackages';
import { ServicesTabs } from './ServicesTabs';

const EMPTY = {
  artistName: '', email: '', pack: '', trackName: '', releaseDate: '',
  styleNotes: '', referenceLinks: '', note: '',
};

type Form = typeof EMPTY;

const fullUrl = (value: string) => /^https?:\/\/[^\s.]+\.[^\s]+/i.test(value.trim());

export const CoverStudioPremiumView: React.FC = () => {
  const [f, setF] = useState<Form>(EMPTY);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{
    emailed: boolean; artistName: string; email: string; packageName: string; priceUsd: number; trackName: string;
  } | null>(null);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setError('');
    setF((prev) => ({ ...prev, [key]: value }));
  };

  const choose = (packageId: string) => {
    set('pack', packageId);
    document.getElementById('cover-order')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (!COVER_PACKAGES.some((item) => item.id === f.pack)) {
      setError('Choose a package.');
      return;
    }
    const links = f.referenceLinks.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (!links.length) {
      setError('Add at least one reference link that starts with https://.');
      return;
    }
    if (links.some((link) => !fullUrl(link))) {
      setError('Enter full reference links that start with https://. Put one link on each line.');
      return;
    }

    const chosen = COVER_PACKAGES.find((item) => item.id === f.pack)!;
    setSending(true);
    try {
      const res = await api<{ ok: boolean; emailed: boolean }>('/api/cover-orders', {
        method: 'POST',
        body: {
          artistName: f.artistName.trim(),
          email: f.email.trim(),
          pack: f.pack,
          trackName: f.trackName.trim(),
          releaseDate: f.releaseDate,
          styleNotes: f.styleNotes.trim(),
          referenceLinks: links.join('\n'),
          note: f.note.trim(),
        },
      });
      setDone({
        emailed: !!res.emailed,
        artistName: f.artistName.trim(),
        email: f.email.trim(),
        packageName: chosen.name,
        priceUsd: chosen.priceUsd,
        trackName: f.trackName.trim(),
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
        <ServicesTabs active="cover" />
        <div className="page-head">
          <p className="eyebrow">
            <Palette size={14} aria-hidden="true" /> Tools
          </p>
          <h1 className="h1">
            Cover Studio <em>Premium</em>
          </h1>
          <p className="lede">
            Paid cover art work made by the label team, beyond the free Cover Studio templates. Pick a package,
            send us your track details and style notes, and we make your cover ready for release day.
          </p>
        </div>
      </div>

      <div className="wrap section--tight">
        <div className="pb-grid">
          {COVER_PACKAGES.map((item) => (
            <article
              key={item.id}
              className={`pb-card${item.featured ? ' pb-card--featured' : ''}${f.pack === item.id ? ' pb-card--selected' : ''}`}
            >
              <div className="pb-card__top">
                <div>
                  <h2 className="pb-card__name">{item.name}</h2>
                  <p className="pb-card__price">
                    <span className="pb-card__amount">${item.priceUsd}</span>
                    <span className="pb-card__once">one release</span>
                  </p>
                </div>
                {item.featured && <span className="pb-card__tag">Most popular</span>}
              </div>
              <p className="pb-card__blurb">{item.blurb}</p>

              <div className="pb-card__section">
                <h3>What you get</h3>
                <ul className="pb-card__list">
                  {item.includes.map((line) => (
                    <li key={line}>
                      <Check aria-hidden="true" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pb-card__section">
                <h3>What you send</h3>
                <ul className="pb-card__send">
                  {COVER_SEND.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>

              <p className="pb-card__delivery">
                <Clock aria-hidden="true" />
                <span><strong>Delivery:</strong> {item.delivery}</span>
              </p>

              <button type="button" className="btn btn--accent btn--block pb-card__choose" onClick={() => choose(item.id)}>
                Choose {item.name}
              </button>
            </article>
          ))}
        </div>

        <div className="pb-order" id="cover-order">
          {done ? (
            <div className="panel jl-thanks" role="status">
              <span className="jl-thanks__icon" aria-hidden="true">
                <CheckCircle />
              </span>
              <h2>Cover art order request received.</h2>
              <p>
                Thank you, {done.artistName || 'artist'}. We received your request for the <strong>{done.packageName}</strong>{' '}
                package (${done.priceUsd}) for <strong>{done.trackName || 'your track'}</strong>.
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
                <Sparkles aria-hidden="true" /> Cover art order request
              </h2>
              <p className="panel__hint" style={{ marginBottom: 18 }}>
                Fields marked with * are required. This is an order request, not a payment. We reply by email with the next
                step and payment details. The free Cover Studio templates stay free.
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
                    <label className="label" htmlFor="cp-artist">Artist name *</label>
                    <input
                      id="cp-artist"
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
                    <label className="label" htmlFor="cp-email">Email *</label>
                    <input
                      id="cp-email"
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
                    <label className="label" htmlFor="cp-pack">Package *</label>
                    <select
                      id="cp-pack"
                      required
                      className="input"
                      value={f.pack}
                      onChange={(e) => set('pack', e.target.value)}
                    >
                      <option value="">Choose a package…</option>
                      {COVER_PACKAGES.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} — ${item.priceUsd}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label className="label" htmlFor="cp-date">Release date *</label>
                    <input
                      id="cp-date"
                      type="date"
                      required
                      className="input"
                      value={f.releaseDate}
                      onChange={(e) => set('releaseDate', e.target.value)}
                    />
                  </div>
                </div>

                <div className="field">
                  <label className="label" htmlFor="cp-track">Track name *</label>
                  <input
                    id="cp-track"
                    type="text"
                    required
                    maxLength={160}
                    className="input"
                    value={f.trackName}
                    onChange={(e) => set('trackName', e.target.value)}
                    placeholder="Track or release title"
                  />
                </div>

                <div className="field">
                  <label className="label" htmlFor="cp-style">Style notes *</label>
                  <textarea
                    id="cp-style"
                    required
                    maxLength={1200}
                    rows={4}
                    className="input"
                    value={f.styleNotes}
                    onChange={(e) => set('styleNotes', e.target.value)}
                    placeholder="Colors, mood, text on the cover, and the look you want."
                  />
                  <p className="hint">{f.styleNotes.length} / 1200</p>
                </div>

                <div className="field">
                  <label className="label" htmlFor="cp-refs">
                    <ImageIcon aria-hidden="true" /> Reference links or image links *
                  </label>
                  <textarea
                    id="cp-refs"
                    required
                    maxLength={1500}
                    rows={3}
                    className="input"
                    value={f.referenceLinks}
                    onChange={(e) => set('referenceLinks', e.target.value)}
                    placeholder={'https://…\nhttps://…'}
                  />
                  <p className="hint">Put one full link on each line. Links to reference art or your own images are both fine. {f.referenceLinks.length} / 1500</p>
                </div>

                <div className="field">
                  <label className="label" htmlFor="cp-note">Short note</label>
                  <textarea
                    id="cp-note"
                    maxLength={1500}
                    rows={3}
                    className="input"
                    value={f.note}
                    onChange={(e) => set('note', e.target.value)}
                    placeholder="Anything else we should know about the cover."
                  />
                  <p className="hint">{f.note.length} / 1500</p>
                </div>

                <div className="jl-actions">
                  <button type="submit" className="btn btn--accent btn--lg" disabled={sending}>
                    <Send aria-hidden="true" /> {sending ? 'Sending…' : 'Send cover art request'}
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
          <span>Delivery times start when we have your artist name, track title, style notes, reference images and release date.</span>
        </p>
      </div>
    </>
  );
};
