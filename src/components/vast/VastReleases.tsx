import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, ExternalLink, Send } from 'lucide-react';
import { api, fileUrl } from '../../api';
import { ActionFeed } from './ActionFeed';
import {
  VAST_APP, chipClass, jobTitle, STATUS_LABEL, when,
  type QueueAction, type VastData, type VastJob, type VastRelease,
} from './shared';

const JobCard: React.FC<{ job: VastJob; reload: (quiet?: boolean) => Promise<void> }> = ({ job, reload }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const title = jobTitle(job);
  const fillShot = fileUrl(`/api/vast/jobs/${job.id}/screenshot?kind=fill`);
  const submitShot = fileUrl(`/api/vast/jobs/${job.id}/screenshot?kind=submit`);

  const submitForReview = async () => {
    const ok = window.confirm(
      `Submit “${title}” to Vast for review?\n\nThis creates a real release on the Vast account and uploads the files.\nCheck the filled-form screenshot first. Softmap still signs the release on Vast himself.`
    );
    if (!ok) return;
    setBusy(true); setError('');
    try {
      await api(`/api/vast/jobs/${job.id}/submit`, { method: 'POST' });
      await reload(true);
    } catch (e: any) {
      setError(e?.message || 'Could not send the submit request.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="vw-item">
      <div className="vw-item__head">
        <div className="vw-item__titles">
          <h4 className="vw-item__title">{title}</h4>
          <p className="vw-item__meta">
            {job.label} · {job.genre} · {job.releaseDate} · {job.tracks.length} {job.tracks.length === 1 ? 'track' : 'tracks'} · saved {when(job.createdAt)}
          </p>
        </div>
        <span className={chipClass(job.status)}>{STATUS_LABEL[job.status] || job.status}</span>
      </div>
      {job.status === 'queued' && (
        <p className="vw-msg">Saved as draft. The cover and WAV files wait on the site and are filled on Vast when the watcher runs.</p>
      )}
      {job.error && <p className="vw-msg vw-msg--err" role="alert">{job.error}</p>}
      {job.result && <p className="vw-msg vw-msg--ok">{job.result}</p>}
      {job.vastReleaseId && (
        <p className="vw-msg">Vast release id <code>{job.vastReleaseId}</code>. Signature status is below on this page.</p>
      )}
      {(job.hasFillShot || job.hasSubmitShot) && (
        <div className="vw-shots">
          {job.hasFillShot && (
            <a className="vw-shot-link" href={fillShot} target="_blank" rel="noreferrer">Filled form screenshot <ExternalLink aria-hidden="true" /></a>
          )}
          {job.hasSubmitShot && (
            <a className="vw-shot-link" href={submitShot} target="_blank" rel="noreferrer">After-submit screenshot <ExternalLink aria-hidden="true" /></a>
          )}
        </div>
      )}
      {job.hasFillShot && (
        <a className="vw-shot-wrap" href={fillShot} target="_blank" rel="noreferrer" title="Open the filled form screenshot">
          <img className="vw-shot" src={fillShot} alt={`Filled Vast form for ${title}`} loading="lazy" />
        </a>
      )}
      {job.log && (
        <details className="vw-log">
          <summary>Bot log</summary>
          <pre>{job.log}</pre>
        </details>
      )}
      {error && <p className="vw-msg vw-msg--err" role="alert">{error}</p>}
      {job.status === 'ready' && (
        <div className="vw-item__foot">
          <button type="button" className="btn btn--accent btn--sm" disabled={busy} onClick={() => void submitForReview()}>
            <Send aria-hidden="true" /> {busy ? 'Sending…' : 'Submit for review'}
          </button>
          <span className="hint">The watcher presses Submit for review on Vast. Softmap signs on Vast after submit.</span>
        </div>
      )}
      {job.status === 'submitting' && <p className="hint">The watcher is pressing Submit for review on Vast…</p>}
      {job.status === 'submitted' && <p className="hint">Submitted. Softmap signs and invites the artists on Vast.</p>}
    </article>
  );
};

const ReleaseCard: React.FC<{ release: VastRelease; hints: Record<string, string>; queue: QueueAction }> = ({ release, hints, queue }) => {
  const [emails, setEmails] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const sig = release.signatures;
  const emailFor = (name: string) => emails[name] ?? (sig?.artists.find((a) => a.name === name)?.email || hints[name] || '');

  const invite = async (artistName: string) => {
    const email = emailFor(artistName).trim();
    const at = email.indexOf('@');
    if (at < 1 || email.indexOf('.', at) < at + 2 || email.includes(' ') || email.includes('@', at + 1)) {
      setError('Enter a valid email address for ' + artistName + '.');
      return;
    }
    setBusy(artistName); setError(''); setNotice('');
    try {
      await queue(`/api/vast/releases/${release.id}/signatures/invite`, { artistName, email });
      setNotice('Invite queued for ' + artistName + '. The watcher sends it to Vast in a few seconds.');
    } catch (e: any) {
      setError(e?.message || 'Could not queue the invite.');
    } finally {
      setBusy('');
    }
  };

  const unsigned = sig ? sig.artists.filter((a) => !a.signed && !a.covered) : [];
  const meta = [release.labelName, release.releaseDate ? 'Release ' + release.releaseDate : '', release.trackCount ? release.trackCount + ' tracks' : '', release.upc ? 'UPC ' + release.upc : '']
    .filter(Boolean).join(' · ');

  return (
    <article className="vw-item">
      <div className="vw-item__head">
        <div className="vw-item__titles">
          <h4 className="vw-item__title">{release.title || 'Untitled release'}</h4>
          {meta && <p className="vw-item__meta">{meta}</p>}
        </div>
        <div className="vw-chips">
          {release.status && <span className="vw-chip">{release.status.replace(/[_-]/g, ' ')}</span>}
          {sig && <span className={chipClass(sig.complete ? 'complete' : 'ready')}>{sig.complete ? 'Fully signed' : 'Needs signatures'}</span>}
        </div>
      </div>
      {release.statusNote && <p className="vw-msg">{release.statusNote}</p>}
      {!sig && <p className="hint">Signature status is not available for this release yet.</p>}
      {sig && (
        <div className="vw-sig">
          {sig.owner && (
            <div className="vw-sig__row">
              {sig.owner.signed
                ? <CheckCircle2 aria-hidden="true" className="vw-sig__icon vw-sig__icon--ok" />
                : <AlertCircle aria-hidden="true" className="vw-sig__icon vw-sig__icon--warn" />}
              <div className="vw-sig__body">
                <p className="vw-sig__name">{sig.labelName || sig.owner.name || 'Label signature'}</p>
                <p className="vw-sig__state">
                  {sig.owner.signed ? 'Signed' + (sig.owner.signerName ? ' by ' + sig.owner.signerName : '') : 'Not signed yet'}
                  {sig.owner.coversArtist ? ' · covers ' + sig.owner.coversArtist : ''}
                </p>
              </div>
            </div>
          )}
          {sig.artists.length === 0 && <p className="hint">No artist signatures are needed on Vast for this release.</p>}
          {sig.artists.map((a) => (
            <div key={a.name} className="vw-sig__row">
              {a.signed || a.covered
                ? <CheckCircle2 aria-hidden="true" className="vw-sig__icon vw-sig__icon--ok" />
                : <AlertCircle aria-hidden="true" className="vw-sig__icon vw-sig__icon--warn" />}
              <div className="vw-sig__body">
                <p className="vw-sig__name">{a.name}</p>
                <p className="vw-sig__state">
                  {a.covered ? 'Covered by your signature'
                    : a.signed ? 'Signed' + (a.signerName ? ' by ' + a.signerName : '')
                      : a.email ? 'Invite sent to ' + a.email : 'Not invited yet'}
                </p>
                {!a.signed && !a.covered && (
                  <div className="vw-invite">
                    <input
                      className="input vw-invite__input" type="email" aria-label={`Email for ${a.name}`} placeholder="artist@email.com"
                      value={emailFor(a.name)} onChange={(e) => setEmails((m) => ({ ...m, [a.name]: e.target.value }))}
                    />
                    <button type="button" className="btn btn--ghost btn--sm" disabled={busy === a.name} onClick={() => void invite(a.name)}>
                      <Send aria-hidden="true" /> {busy === a.name ? 'Sending…' : a.email ? 'Send again' : 'Send link'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          <p className="hint vw-sig__note">Signing happens on Vast. Open Vast, sign as Cyntron Records, and pick an artist name to cover that artist with your signature. An invite only sends the email link.</p>
        </div>
      )}
      {error && <p className="vw-msg vw-msg--err" role="alert">{error}</p>}
      {notice && <p className="vw-msg vw-msg--ok" role="status">{notice}</p>}
      <div className="vw-item__foot">
        <a className="btn btn--ghost btn--sm" href={VAST_APP} target="_blank" rel="noreferrer">Open Vast to sign <ExternalLink aria-hidden="true" /></a>
        <span className="hint">
          {unsigned.length ? unsigned.length + ' artist ' + (unsigned.length === 1 ? 'signature' : 'signatures') + ' still needed.' : sig ? 'All signatures for this release are done.' : ''}
        </span>
      </div>
    </article>
  );
};

export const VastReleases: React.FC<{ data: VastData; queue: QueueAction; reload: (quiet?: boolean) => Promise<void>; onNew: () => void }> = ({ data, queue, reload, onNew }) => {
  const jobs = data.jobs || [];
  const releases = data.releases || [];
  const hints = useMemo(() => {
    const map: Record<string, string> = {};
    for (const job of jobs) {
      for (const [name, email] of Object.entries(job.artistEmails || {})) {
        if (name && email && !map[name]) map[name] = email;
      }
    }
    return map;
  }, [jobs]);

  return (
    <div className="vw-page">
      <section className="vw-card" aria-labelledby="vw-jobs-h">
        <div className="vw-card__head">
          <h3 id="vw-jobs-h" className="vw-h3">Upload drafts</h3>
          <span className="vw-count">{jobs.length}</span>
        </div>
        {jobs.length === 0 ? (
          <div className="vw-empty">
            <p className="vw-empty__text">No uploads yet. Fill the Vast release form and save it as a draft.</p>
            <button type="button" className="btn btn--solid btn--sm" onClick={onNew}>Start a new release</button>
          </div>
        ) : (
          <div className="vw-list">{jobs.map((job) => <JobCard key={job.id} job={job} reload={reload} />)}</div>
        )}
      </section>
      <section className="vw-card" aria-labelledby="vw-rel-h">
        <div className="vw-card__head">
          <h3 id="vw-rel-h" className="vw-h3">Releases and signatures</h3>
          <span className="hint">{data.syncedAt ? 'Synced from Vast ' + when(data.syncedAt) : 'Not synced yet'}</span>
        </div>
        {releases.length === 0 ? (
          <div className="vw-empty">
            <p className="vw-empty__text">
              {data.watcher.paired && data.watcher.online
                ? 'No Vast releases were found yet. New releases and signature requests appear here after the next sync.'
                : 'Start the watcher on Softmap\'s PC to sync releases and signatures from Vast.'}
            </p>
          </div>
        ) : (
          <div className="vw-list">{releases.map((release) => <ReleaseCard key={release.id} release={release} hints={hints} queue={queue} />)}</div>
        )}
      </section>
      <ActionFeed actions={data.actions} kinds={['signature_invite']} />
    </div>
  );
};
