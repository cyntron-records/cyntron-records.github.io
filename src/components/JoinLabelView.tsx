import React, { useState } from 'react';
import {
  AlertCircle, CheckCircle, Clock, Disc3, FileMusic, Image as ImageIcon, Instagram, Music2, Send, ShieldCheck, UserPlus, Youtube,
} from 'lucide-react';
import { api } from '../api';
import { LABELS } from '../labelsHub';

const LINKS = [
  { key: 'spotify', label: 'Spotify', placeholder: 'https://open.spotify.com/artist/…', icon: Disc3 },
  { key: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@yourname', icon: Youtube },
  { key: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/yourname', icon: Instagram },
  { key: 'tiktok', label: 'TikTok', placeholder: 'https://tiktok.com/@yourname', icon: Music2 },
] as const;

type LinkKey = (typeof LINKS)[number]['key'];

const READY = [
  { title: 'One finished track', text: 'A mixed and mastered song that is not out yet, with a private link we can open.', icon: FileMusic },
  { title: 'Cover art', text: 'Square art at 3000 × 3000 pixels or more.', icon: ImageIcon },
  { title: 'ISRC (if you have one)', text: 'The code from an earlier release. No problem if this is your first track.', icon: Disc3 },
  { title: 'Distributor name (if you have one)', text: 'For example Labelcaster, DistroKid or TuneCore. Leave it out if you do not have one yet.', icon: ShieldCheck },
];

const STEPS = [
  { title: 'We read your application', text: 'The label team checks your music links and your bio.' },
  { title: 'We reply by email', text: 'You get a yes, a no, or a question. You do not need to send it again.' },
  { title: 'Short call or chat', text: 'If it is a fit, we talk about your release plan and the next track.' },
  { title: 'Your label login', text: 'After we agree, you get a staff account on the label side of this site.' },
];

const EMPTY = {
  artistName: '', realName: '', email: '', country: '', genre: '', label: '',
  spotify: '', youtube: '', instagram: '', tiktok: '', bio: '', agree: false,
};

type Form = typeof EMPTY;

const fullUrl = (value: string) => /^https?:\/\/[^\s.]+\.[^\s]+/i.test(value.trim());

export const JoinLabelView: React.FC = () => {
  const [f, setF] = useState<Form>(EMPTY);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ emailed: boolean; artistName: string; label: string } | null>(null);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setError('');
    setF((prev) => ({ ...prev, [key]: value }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    const typed = LINKS.map((link) => ({ ...link, value: (f[link.key] || '').trim() })).filter((link) => link.value);
    if (!typed.length) {
      setError('Add at least one link to your music (Spotify, YouTube, Instagram or TikTok).');
      return;
    }
    const bad = typed.find((link) => !fullUrl(link.value));
    if (bad) {
      setError(`Enter a full ${bad.label} link that starts with https://.`);
      return;
    }
    if (!f.agree) {
      setError('Agree to the label terms to send your application.');
      return;
    }

    setSending(true);
    try {
      const res = await api<{ ok: boolean; emailed: boolean }>('/api/artist-applications', {
        method: 'POST',
        body: {
          artistName: f.artistName.trim(),
          realName: f.realName.trim(),
          email: f.email.trim(),
          country: f.country.trim(),
          genre: f.genre.trim(),
          label: f.label,
          spotify: f.spotify.trim(),
          youtube: f.youtube.trim(),
          instagram: f.instagram.trim(),
          tiktok: f.tiktok.trim(),
          bio: f.bio.trim(),
          agree: true,
        },
      });
      setDone({ emailed: !!res.emailed, artistName: f.artistName.trim(), label: f.label });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setError(err?.message || 'Could not send your application. Try again.');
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
        <div className="page-head">
          <p className="eyebrow">
            <UserPlus size={14} aria-hidden="true" /> Labels
          </p>
          <h1 className="h1">
            Join a <em>Cyntron label</em>
          </h1>
          <p className="lede">
            Cyntron Records and its labels help artists put their music on streaming platforms, reach a wider audience and
            build a lasting fan base. This page is the first step. Send your details and the label team will read your
            music. If it is a fit, we reply by email and start your release plan.
          </p>
        </div>
      </div>

      <div className="wrap section--tight jl-layout">
        {done ? (
          <div className="panel jl-thanks" role="status">
            <span className="jl-thanks__icon" aria-hidden="true">
              <CheckCircle />
            </span>
            <h2>Thank you, {done.artistName || 'artist'}.</h2>
            <p>
              Your application to <strong>{done.label}</strong> is in. The label team has your details and will look at
              your music links.
            </p>
            <ol className="jl-steps">
              {STEPS.map((step) => (
                <li key={step.title}>
                  <div>
                    <strong>{step.title}</strong>
                    <span>{step.text}</span>
                  </div>
                </li>
              ))}
            </ol>
            <p className="jl-time">
              <Clock aria-hidden="true" />
              <span>Most artists hear back within 7 days. If the label has many applications, it can take up to 14 days.</span>
            </p>
            {!done.emailed && (
              <p className="jl-quiet">Email notices are off right now. Your application is saved, and the team will still see it.</p>
            )}
            <button type="button" className="btn btn--ghost" onClick={reset}>
              Send another application
            </button>
          </div>
        ) : (
          <div className="panel">
            <h2 className="panel__title">
              <UserPlus aria-hidden="true" /> Artist application
            </h2>
            <p className="panel__hint" style={{ marginBottom: 18 }}>
              Fields marked with * are required. You need at least one music link.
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
                  <label className="label" htmlFor="jl-artist">Artist name *</label>
                  <input
                    id="jl-artist"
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
                  <label className="label" htmlFor="jl-real">Real name *</label>
                  <input
                    id="jl-real"
                    type="text"
                    required
                    maxLength={120}
                    autoComplete="name"
                    className="input"
                    value={f.realName}
                    onChange={(e) => set('realName', e.target.value)}
                    placeholder="Your full name"
                  />
                </div>
              </div>

              <div className="row-2">
                <div className="field">
                  <label className="label" htmlFor="jl-email">Email *</label>
                  <input
                    id="jl-email"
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
                <div className="field">
                  <label className="label" htmlFor="jl-country">Country *</label>
                  <input
                    id="jl-country"
                    type="text"
                    required
                    maxLength={80}
                    autoComplete="country-name"
                    className="input"
                    value={f.country}
                    onChange={(e) => set('country', e.target.value)}
                    placeholder="e.g. Brazil"
                  />
                </div>
              </div>

              <div className="row-2">
                <div className="field">
                  <label className="label" htmlFor="jl-genre">Main genre *</label>
                  <input
                    id="jl-genre"
                    type="text"
                    required
                    maxLength={80}
                    className="input"
                    value={f.genre}
                    onChange={(e) => set('genre', e.target.value)}
                    placeholder="e.g. Brazilian funk"
                  />
                </div>
                <div className="field">
                  <label className="label" htmlFor="jl-label">Label you want to join *</label>
                  <select
                    id="jl-label"
                    required
                    className="input"
                    value={f.label}
                    onChange={(e) => set('label', e.target.value)}
                  >
                    <option value="">Choose a label…</option>
                    {LABELS.map((label) => (
                      <option key={label.name} value={label.name}>{label.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <fieldset className="jl-links">
                <legend className="label">Links to your music * (add at least one)</legend>
                <div className="row-2">
                  {LINKS.map(({ key, label, placeholder }) => (
                    <div className="field" key={key}>
                      <label className="label" htmlFor={`jl-${key}`}>{label}</label>
                      <input
                        id={`jl-${key}`}
                        type="url"
                        inputMode="url"
                        maxLength={500}
                        className="input"
                        value={f[key as LinkKey]}
                        onChange={(e) => set(key as LinkKey, e.target.value)}
                        placeholder={placeholder}
                      />
                    </div>
                  ))}
                </div>
              </fieldset>

              <div className="field">
                <label className="label" htmlFor="jl-bio">Short bio *</label>
                <textarea
                  id="jl-bio"
                  required
                  maxLength={1200}
                  rows={4}
                  className="input"
                  value={f.bio}
                  onChange={(e) => set('bio', e.target.value)}
                  placeholder="Who you are, where you are from, what you have released, and what you want to do next."
                />
                <p className="hint">A few lines are enough. {f.bio.length} / 1200</p>
              </div>

              <label className="jl-check">
                <input
                  type="checkbox"
                  checked={f.agree}
                  onChange={(e) => set('agree', e.target.checked)}
                  required
                />
                <span>
                  I agree to the label's terms: I made this music, I own the rights, and the label can contact me about
                  this application.
                </span>
              </label>

              <div className="jl-actions">
                <button type="submit" className="btn btn--accent btn--lg" disabled={sending}>
                  <Send aria-hidden="true" /> {sending ? 'Sending…' : 'Send application'}
                </button>
                <span className="hint">No account is needed. We only use your email for this application.</span>
              </div>
            </form>
          </div>
        )}

        <aside className="jl-side" aria-label="Application help">
          <section className="panel jl-side__panel" aria-label="What you need to have ready">
            <h2 className="panel__title">
              <FileMusic aria-hidden="true" /> What you need to have ready
            </h2>
            <ul className="jl-list">
              {READY.map(({ title, text, icon: Icon }) => (
                <li key={title}>
                  <span className="jl-list__icon" aria-hidden="true"><Icon /></span>
                  <div>
                    <strong>{title}</strong>
                    <span>{text}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="panel jl-side__panel" aria-label="What happens after you apply">
            <h2 className="panel__title">
              <Clock aria-hidden="true" /> What happens after you apply
            </h2>
            <ol className="jl-steps">
              {STEPS.map((step) => (
                <li key={step.title}>
                  <div>
                    <strong>{step.title}</strong>
                    <span>{step.text}</span>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </>
  );
};
