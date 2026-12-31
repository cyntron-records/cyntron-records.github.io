import React, { useState } from 'react';
import {
  AlertCircle, CalendarDays, Check, CheckCircle, Clock, Link2, Send, Wrench,
} from 'lucide-react';
import { api } from '../api';
import { LABEL_SERVICES } from '../labelServices';
import { ServicesTabs } from './ServicesTabs';

const EMPTY = {
  artistName: '', email: '', service: '', releaseName: '', link: '', note: '',
};

type Form = typeof EMPTY;

const fullUrl = (value: string) => /^https?:\/\/[^\s.]+\.[^\s]+/i.test(value.trim());

export const LabelServicesView: React.FC = () => {
  const [f, setF] = useState<Form>(EMPTY);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{
    emailed: boolean; artistName: string; email: string; serviceName: string; priceUsd: number; releaseName: string;
  } | null>(null);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setError('');
    setF((prev) => ({ ...prev, [key]: value }));
  };

  const choose = (serviceId: string) => {
    set('service', serviceId);
    document.getElementById('service-request')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    const chosen = LABEL_SERVICES.find((item) => item.id === f.service);
    if (!chosen) {
      setError('Choose a service.');
      return;
    }
    if (!f.note.trim()) {
      setError('Add a short note about the work you need.');
      return;
    }
    if (f.link.trim() && !fullUrl(f.link)) {
      setError('Enter a full link that starts with https://.');
      return;
    }

    setSending(true);
    try {
      const res = await api<{ ok: boolean; emailed: boolean }>('/api/service-orders', {
        method: 'POST',
        body: {
          artistName: f.artistName.trim(),
          email: f.email.trim(),
          service: f.service,
          releaseName: f.releaseName.trim(),
          link: f.link.trim(),
          note: f.note.trim(),
        },
      });
      setDone({
        emailed: !!res.emailed,
        artistName: f.artistName.trim(),
        email: f.email.trim(),
        serviceName: chosen.name,
        priceUsd: chosen.priceUsd,
        releaseName: f.releaseName.trim(),
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setError(err?.message || 'Could not send your request. Try again.');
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
        <ServicesTabs active="label" />
        <div className="page-head">
          <p className="eyebrow">
            <Wrench size={14} aria-hidden="true" /> Tools
          </p>
          <h1 className="h1">
            Label <em>Services</em>
          </h1>
          <p className="lede">
            Hands-on work from the label team: release slots, mixing, feedback, artist pages, distribution setup and
            playlist pitching. Pick a service and send a booking request. This is a booking request, not a confirmed
            booking: the label confirms by email before work starts.
          </p>
        </div>
      </div>

      <div className="wrap section--tight">
        <div className="pb-grid">
          {LABEL_SERVICES.map((item) => (
            <article
              key={item.id}
              className={`pb-card${item.featured ? ' pb-card--featured' : ''}${f.service === item.id ? ' pb-card--selected' : ''}`}
            >
              <div className="pb-card__top">
                <div>
                  <h2 className="pb-card__name">{item.name}</h2>
                  <p className="pb-card__price">
                    <span className="pb-card__amount">${item.priceUsd}</span>
                    <span className="pb-card__once">{item.unit}</span>
                  </p>
                </div>
                {item.featured && <span className="pb-card__tag">Most booked</span>}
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

              <p className="pb-card__delivery">
                <Clock aria-hidden="true" />
                <span><strong>Timeframe:</strong> {item.delivery}</span>
              </p>

              <button type="button" className="btn btn--accent btn--block pb-card__choose" onClick={() => choose(item.id)}>
                Choose {item.name}
              </button>
            </article>
          ))}
        </div>

        <div className="pb-order" id="service-request">
          {done ? (
            <div className="panel jl-thanks" role="status">
              <span className="jl-thanks__icon" aria-hidden="true">
                <CheckCircle />
              </span>
              <h2>Booking request received.</h2>
              <p>
                Thank you, {done.artistName || 'artist'}. We received your booking request for <strong>{done.serviceName}</strong>{' '}
                (${done.priceUsd}) for <strong>{done.releaseName || 'your release'}</strong>.
              </p>
              <p>
                This is a booking request, not a confirmed booking. The label will reply to <strong>{done.email}</strong> to
                confirm before work starts, with the next step and payment details. No card payment is taken on this site.
              </p>
              {!done.emailed && (
                <p className="jl-quiet">Email notices are off right now. Your request is saved, and the team will still see it.</p>
              )}
              <button type="button" className="btn btn--ghost" onClick={reset}>
                Send another request
              </button>
            </div>
          ) : (
            <div className="panel">
              <h2 className="panel__title">
                <Wrench aria-hidden="true" /> Service booking request
              </h2>
              <p className="panel__hint" style={{ marginBottom: 18 }}>
                Fields marked with * are required. This is a booking request, not a confirmed booking. The label confirms by
                email before work starts. No card payment is taken on this site.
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
                    <label className="label" htmlFor="ls-artist">Artist name *</label>
                    <input
                      id="ls-artist"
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
                    <label className="label" htmlFor="ls-email">Email *</label>
                    <input
                      id="ls-email"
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
                    <label className="label" htmlFor="ls-service">Service *</label>
                    <select
                      id="ls-service"
                      required
                      className="input"
                      value={f.service}
                      onChange={(e) => set('service', e.target.value)}
                    >
                      <option value="">Choose a service…</option>
                      {LABEL_SERVICES.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} — ${item.priceUsd} {item.unit}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label className="label" htmlFor="ls-release">Release or track name *</label>
                    <input
                      id="ls-release"
                      type="text"
                      required
                      maxLength={160}
                      className="input"
                      value={f.releaseName}
                      onChange={(e) => set('releaseName', e.target.value)}
                      placeholder="Track, release or demo name"
                    />
                  </div>
                </div>

                <div className="field">
                  <label className="label" htmlFor="ls-link">
                    <Link2 aria-hidden="true" /> Link (optional)
                  </label>
                  <input
                    id="ls-link"
                    type="url"
                    inputMode="url"
                    maxLength={500}
                    className="input"
                    value={f.link}
                    onChange={(e) => set('link', e.target.value)}
                    placeholder="https://"
                  />
                  <p className="hint">A link to your demo, track or release page. Leave it empty if you do not have one.</p>
                </div>

                <div className="field">
                  <label className="label" htmlFor="ls-note">Note *</label>
                  <textarea
                    id="ls-note"
                    required
                    maxLength={1500}
                    rows={4}
                    className="input"
                    value={f.note}
                    onChange={(e) => set('note', e.target.value)}
                    placeholder="Tell us about the work you need, your release date and anything else we should know."
                  />
                  <p className="hint">{f.note.length} / 1500</p>
                </div>

                <div className="jl-actions">
                  <button type="submit" className="btn btn--accent btn--lg" disabled={sending}>
                    <Send aria-hidden="true" /> {sending ? 'Sending…' : 'Send booking request'}
                  </button>
                  <span className="hint">
                    No account is needed. No card payment on this site; the label confirms by email first.
                  </span>
                </div>
              </form>
            </div>
          )}
        </div>

        <p className="pb-fineprint">
          <CalendarDays aria-hidden="true" />
          <span>A request is a booking request. The label confirms by email before work starts. Timeframes start when we have your details and the label confirms.</span>
        </p>
      </div>
    </>
  );
};
