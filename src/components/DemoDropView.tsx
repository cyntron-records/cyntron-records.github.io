import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { isStaff } from '../roles';
import { AlertCircle, CheckCircle, ChevronUp, Clock, FileText, Send, Upload } from 'lucide-react';

interface DemoDropViewProps {
  user: any;
  onOpenAuth: () => void;
}

const STATUS_CLASS: Record<string, string> = {
  Pending: 'status--pending',
  Reviewed: 'status--reviewed',
  Shortlisted: 'status--shortlisted',
  Signed: 'status--signed',
  Rejected: 'status--rejected',
};

// Same fields as the Cyntron Records Release Tracker sheet.
const ReleaseForm: React.FC<{ demo: any; existing?: any; onSaved: () => void }> = ({ demo, existing, onSaved }) => {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [f, setF] = useState<any>(() => ({
    legalName: '',
    trackName: demo.trackTitle,
    artistNames: demo.artistName,
    numberOfArtists: 1,
    discordUsername: '',
    discordUserId: '',
    existingSpotify: '',
    explicitAudio: '',
    preferredReleaseDate: '',
    coverArt: '',
    genre: demo.genre || '',
    oac: '',
    message: '',
    artistDetails: [''],
    ...(existing || {}),
  }));

  const set = (key: string, value: any) => setF((previous: any) => ({ ...previous, [key]: value }));
  const setDetail = (index: number, value: string) =>
    setF((previous: any) => {
      const next = [...(previous.artistDetails || [])];
      while (next.length <= index) next.push('');
      next[index] = value;
      return { ...previous, artistDetails: next };
    });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const body = { ...f };
      delete body.syncedToTracker;
      delete body.updatedAt;
      await api(`/api/demos/${demo.id}/release-form`, { method: 'POST', body });
      setOpen(false);
      onSaved();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <div className="release-form release-form__box">
        <p className="hint" style={{ color: 'var(--ok)', fontWeight: 600 }}>
          {existing
            ? 'Release info received. You can update it until the release is out.'
            : 'Your demo was approved. Send your release info so we can get it out.'}
        </p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn btn--solid"
          style={{ marginTop: 10 }}
        >
          <FileText aria-hidden="true" /> {existing ? 'Edit release info' : 'Fill release form'}
        </button>
      </div>
    );
  }

  const count = Math.min(10, Math.max(1, Number(f.numberOfArtists) || 1));

  return (
    <form onSubmit={submit} className="form release-form release-form__box">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span className="tag" style={{ color: 'var(--accent)' }}>Release form</span>
        <button type="button" onClick={() => setOpen(false)} className="icon-btn" aria-label="Close form">
          <ChevronUp aria-hidden="true" />
        </button>
      </div>

      {error && (
        <div className="notice notice--err" role="alert">
          <AlertCircle aria-hidden="true" /> <span>{error}</span>
        </div>
      )}

      <div className="field">
        <label className="label">Legal name *</label>
        <input required className="input" value={f.legalName} onChange={(e) => set('legalName', e.target.value)} placeholder="Your full legal name" />
      </div>

      <div className="row-2">
        <div className="field">
          <label className="label">Track name *</label>
          <input required className="input" value={f.trackName} onChange={(e) => set('trackName', e.target.value)} />
        </div>
        <div className="field">
          <label className="label">Genre *</label>
          <input required className="input" value={f.genre} onChange={(e) => set('genre', e.target.value)} placeholder="e.g. Brazilian Funk" />
        </div>
      </div>

      <div className="row-2">
        <div className="field">
          <label className="label">Artist name(s) *</label>
          <input required className="input" value={f.artistNames} onChange={(e) => set('artistNames', e.target.value)} />
        </div>
        <div className="field">
          <label className="label">Number of artists *</label>
          <select className="input" value={count} onChange={(e) => set('numberOfArtists', Number(e.target.value))}>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="row-2">
        <div className="field">
          <label className="label">Discord username *</label>
          <input required className="input" value={f.discordUsername} onChange={(e) => set('discordUsername', e.target.value)} placeholder="@username" />
        </div>
        <div className="field">
          <label className="label">Discord user ID</label>
          <input className="input" inputMode="numeric" value={f.discordUserId} onChange={(e) => set('discordUserId', e.target.value)} placeholder="Optional" />
        </div>
      </div>

      <div className="row-2">
        <div className="field">
          <label className="label">Explicit audio *</label>
          <select required className="input" value={f.explicitAudio} onChange={(e) => set('explicitAudio', e.target.value)}>
            <option value="">Select…</option>
            <option value="Yes">Yes</option>
            <option value="No">No</option>
          </select>
        </div>
        <div className="field">
          <label className="label">Preferred release date</label>
          <input type="date" className="input" value={f.preferredReleaseDate} onChange={(e) => set('preferredReleaseDate', e.target.value)} />
        </div>
      </div>

      <div className="field">
        <label className="label">Existing Spotify for Artists account</label>
        <input className="input" value={f.existingSpotify} onChange={(e) => set('existingSpotify', e.target.value)} placeholder="Your Spotify artist link, or leave blank" />
      </div>

      <div className="field">
        <label className="label">Cover art</label>
        <input className="input" value={f.coverArt} onChange={(e) => set('coverArt', e.target.value)} placeholder="Link to your cover art (Drive, Dropbox, …)" />
      </div>

      <div className="field">
        <label className="label">OAC</label>
        <input className="input" value={f.oac} onChange={(e) => set('oac', e.target.value)} placeholder="Optional" />
      </div>

      {Array.from({ length: count }, (_, i) => (
        <div className="field" key={i}>
          <label className="label">Artist {i + 1} details</label>
          <textarea
            rows={2}
            className="input"
            value={(f.artistDetails || [])[i] || ''}
            onChange={(e) => setDetail(i, e.target.value)}
            placeholder="Name, email and streaming profile links"
          />
        </div>
      ))}

      <div className="field">
        <label className="label">Message</label>
        <textarea rows={2} className="input" value={f.message} onChange={(e) => set('message', e.target.value)} placeholder="Anything else we should know?" />
      </div>

      <button type="submit" disabled={saving} className="btn btn--accent btn--block">
        {saving ? 'Sending…' : existing ? 'Update release info' : 'Send release info'}
      </button>
    </form>
  );
};

export const DemoDropView: React.FC<DemoDropViewProps> = ({ user, onOpenAuth }) => {
  const [demos, setDemos] = useState<any[]>([]);
  const [releaseForms, setReleaseForms] = useState<Record<string, any>>({});
  const [trackTitle, setTrackTitle] = useState('');
  const [genre, setGenre] = useState('');
  const [bio, setBio] = useState('');
  const [soundcloudUrl, setSoundcloudUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fetchDemos = async () => {
    if (!user) {
      setDemos([]);
      setReleaseForms({});
      return;
    }
    try {
      const [d, forms] = await Promise.all([api('/api/demos'), api('/api/release-forms')]);
      setDemos(d);
      setReleaseForms(forms || {});
    } catch (e: any) {
      setErrorMsg(e.message);
    }
  };

  useEffect(() => {
    fetchDemos();
  }, [user?.id]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      await api('/api/demos', { method: 'POST', body: { trackTitle, genre, bio, soundcloudUrl } });
      setSuccessMsg('Demo sent. You can follow its status on the right.');
      setTrackTitle('');
      setGenre('');
      setBio('');
      setSoundcloudUrl('');
      fetchDemos();
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const myDemos = isStaff(user) ? demos : demos.filter((demo) => demo.artistId === user?.id);

  return (
    <div className="wrap">
      <div className="page-head" style={{ textAlign: 'center' }}>
        <p className="eyebrow eyebrow--plain" style={{ justifyContent: 'center' }}>
          <Upload size={12} aria-hidden="true" /> Demo submissions
        </p>
        <h1 className="h1">Demo drop</h1>
        <p className="lede" style={{ marginInline: 'auto', textAlign: 'center' }}>
          Send an unreleased track straight to the Cyntron A&amp;R review queue. We listen to everything.
        </p>
      </div>

      <div className="wrap section--tight demo-layout">
        <div className="panel">
          <h2 className="panel__title">
            <Upload aria-hidden="true" /> Track submission
          </h2>
          <p className="panel__hint" style={{ marginBottom: 18 }}>
            A private link is all we need. No uploads, no waiting on a transfer.
          </p>

          {!user && (
            <div className="notice notice--info" style={{ marginBottom: 16, alignItems: 'center' }}>
              <span style={{ flex: 1 }}>
                <strong style={{ display: 'block' }}>Sign in to submit</strong>
                Create a free account to send a demo and track its status.
              </span>
              <button className="btn btn--solid" onClick={onOpenAuth}>Sign in</button>
            </div>
          )}

          {successMsg && (
            <div className="notice notice--ok" style={{ marginBottom: 16 }}>
              <CheckCircle aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="notice notice--err" style={{ marginBottom: 16 }} role="alert">
              <AlertCircle aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="form">
            <div className="row-2">
              <div className="field">
                <label className="label" htmlFor="demo-title">Track title *</label>
                <input
                  id="demo-title"
                  type="text"
                  required
                  value={trackTitle}
                  onChange={(e) => setTrackTitle(e.target.value)}
                  placeholder="e.g. Cybernetic Pulse"
                  className="input"
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="demo-genre">Genre / style *</label>
                <input
                  id="demo-genre"
                  type="text"
                  required
                  maxLength={60}
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  placeholder="e.g. Phonk, Brazilian funk, DnB"
                  className="input"
                />
              </div>
            </div>

            <div className="field">
              <label className="label" htmlFor="track-url">Link to your track *</label>
              <input
                id="track-url"
                type="url"
                required
                value={soundcloudUrl}
                onChange={(e) => setSoundcloudUrl(e.target.value)}
                placeholder="https://soundcloud.com/you/private-track"
                className="input"
              />
              <p className="hint">A private SoundCloud, Google Drive or Dropbox link we can open.</p>
            </div>

            <div className="field">
              <label className="label" htmlFor="demo-bio">Artist bio &amp; track notes</label>
              <textarea
                id="demo-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Your setup, your influences, and the story behind this track…"
                className="input"
              />
            </div>

            <button type="submit" disabled={submitting} className="btn btn--accent btn--block">
              <Send aria-hidden="true" /> {submitting ? 'Sending…' : 'Send demo'}
            </button>
          </form>
        </div>

        <div className="panel" style={{ position: 'sticky', top: 90 }}>
          <h2 className="panel__title">
            <Clock aria-hidden="true" /> Submission status
          </h2>
          <p className="panel__hint" style={{ marginBottom: 16 }}>
            {user ? `Showing submissions for ${user.name}` : 'Sign in to view your submission status.'}
          </p>

          {!user ? (
            <p className="demo-empty">Authentication required to view the status queue.</p>
          ) : myDemos.length === 0 ? (
            <p className="demo-empty">No submissions yet. Drop your first track on the left.</p>
          ) : (
            <div className="demo-list">
              {myDemos.map((demo) => (
                <div className="demo-item" key={demo.id}>
                  <div className="demo-item__head">
                    <div>
                      <h3 className="demo-item__title">{demo.trackTitle}</h3>
                      <p className="demo-item__genre">{demo.genre}</p>
                    </div>
                    <span className={`status ${STATUS_CLASS[demo.status] || ''}`}>{demo.status}</span>
                  </div>

                  {demo.feedback && (
                    <div className="demo-item__feedback">
                      <span className="tag" style={{ display: 'block', marginBottom: 3, color: 'var(--accent)' }}>A&amp;R notes</span>
                      {demo.feedback}
                    </div>
                  )}

                  {demo.status === 'Signed' && demo.artistId === user.id && (
                    <ReleaseForm demo={demo} existing={releaseForms[demo.id]} onSaved={fetchDemos} />
                  )}

                  <div className="demo-item__foot">
                    <span>Submitted {new Date(demo.createdAt).toLocaleDateString()}</span>
                    {demo.rating > 0 && <span style={{ color: 'var(--accent)' }}>Rating {demo.rating} / 5</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
