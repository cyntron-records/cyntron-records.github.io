import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, CloudUpload, ExternalLink, Plus, RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import { api, apiUpload, fileUrl } from '../api';

// Vast's genre list and lyrics language list, read from the Vast new release form (FORM.md / form-dump.json).
const VAST_GENRES = ['Acid House','Acoustic','African','Afro House','Alternative','Alternative/Rock','Amapiano','Ambient/New Age','Bar Jazz','Bass House','Blues','Children','Chill Out','Christian & Gospel','Classical','Classical/Piano','Cocktail','Country','Dance','Breakbeat','Breaks','House','Techno','Trance','Dancehall','Deep House','Deep Tech','Downtempo','Drift Phonk','Drill','Drum & Bass','Dubstep','Easy Listening','Electro House','Electronic','Ambient','EDM','Electro','Electronica','Experimental','Electronic/Dance','Electronic/Drum & Bass','Electronic/House','Electronic/Indie Dance','Electronic/Pop','Folk','Future Bass','Future House','Grime','Hard Rock','Hard Techno','Heavy Metal','Highlife','Hip-Hop/Rap','Hiplife','Holiday','Christmas','Indie Rock','Indie-Pop','Inspirational','Jazz','Latin','Regional Mex','Salsa','Lo-fi','Mandopop','Melodic House','Melodic Techno','Modern Compositions','Neo Classical','New Age','Nu Disco','Phonk','Piano','Pop','Adult Contem','K-Pop','Pop/Rock','Soft Rock','Psy-Trance','Punk','R&B/Soul','Funk','Rap','Reggae','Reggaeton','Rock','Metal',"Rock 'n' Roll",'Rock/Progressive','Singer/Songwriter','Soundtrack','Spoken Word','Synthwave','Tango','Tech-House','Trap','Vocal/Nostalgia','World','Afrobeat','World/African','Progressive House','3-Step','Gqom','UK Garage','Baile Funk','Hypnotic Trance','Latin Urban','Hyperpop','Indian','Hindustani Classical','Carnatic Classical','Bhangra','Lavani','Indian Folk','No Beat','Bhakti','Devotional','Bossa Nova','Funky House','Shoegaze','Grunge','Driving Techno','Peak Time Techno','Xigaza','Lekompo','Amadamara'];
const VAST_LANGS = ['Instrumental (no lyrics)','English','Spanish','French','Portuguese','German','Italian','Dutch','Swedish','Danish','Norwegian','Polish','Czech','Romanian','Greek','Catalan','Russian','Ukrainian','Hindi','Bengali','Punjabi','Urdu','Persian','Afrikaans','Japanese','Korean','Chinese','Arabic','Hebrew','Hausa','Amharic','Somali','Turkish','Swahili','Yoruba','Igbo','Zulu','Xhosa','Shona','Southern Sotho','Tswana','Thai','Vietnamese','Indonesian','Tagalog','Tamil','Telugu','Hungarian','Finnish'];

type VastTrack = { title: string; artist: string; audio?: string; audioUpload?: string; audioFile?: string; producer: string; composer: string; lyricsLanguage: string; explicit: boolean };
type DraftTrack = { title: string; artist: string; producer: string; composer: string; lyricsLanguage: string; explicit: boolean; file: File | null; fileName: string };
type VastJob = {
  id: string; label: string; releaseTitle: string; genre: string; releaseDate: string; backCatalog: boolean;
  extraDetails: string; coverPath: string; coverUpload: string; coverFile: string; tracks: VastTrack[]; status: string; log: string; error: string;
  submitRequested: boolean; submitStatus: string; submitError: string; result: string;
  hasFillShot: boolean; hasSubmitShot: boolean; createdAt: string; updatedAt: string;
};
type VastState = {
  jobs: VastJob[]; artists: string[];
  watcher: { paired: boolean; host: string; lastSeen: string | null; online: boolean };
};
type FormState = { label: string; releaseTitle: string; genre: string; releaseDate: string; backCatalog: boolean; extraDetails: string; coverFile: File | null; coverName: string; tracks: DraftTrack[] };

const STATUS_LABEL: Record<string, string> = {
  queued: 'Draft', filling: 'Filling on Vast…', ready: 'Ready — check the screenshot', error: 'Error',
  submitting: 'Submitting to Vast…', submitted: 'Submitted', submit_error: 'Submit failed',
};
const chipClass = (status: string) =>
  status === 'ready' ? 'vu-chip vu-chip--ready'
    : status === 'submitted' ? 'vu-chip vu-chip--ok'
      : status === 'error' || status === 'submit_error' ? 'vu-chip vu-chip--err'
        : status === 'filling' || status === 'submitting' ? 'vu-chip vu-chip--busy' : 'vu-chip';
const emptyTrack = (): DraftTrack => ({ title: '', artist: '', producer: '', composer: '', lyricsLanguage: '', explicit: false, file: null, fileName: '' });
const initialForm = (label: string): FormState => ({ label, releaseTitle: '', genre: '', releaseDate: '', backCatalog: false, extraDetails: '', coverFile: null, coverName: '', tracks: [emptyTrack()] });
const minDate = () => new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
const when = (value: string) => { const d = new Date(value); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString(); };
const fmtSize = (n: number) => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const MAX_WAV = 80 * 1024 * 1024;
const MAX_ART = 12 * 1024 * 1024;

/** Staff-only Vast upload panel in Label ops > Distribution. The bot runs on Softmap's PC (F:\VastBot\watch.js). */
export const VastUploadPanel: React.FC<{ labelName: string }> = ({ labelName }) => {
  const [state, setState] = useState<VastState | null>(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [uploadNote, setUploadNote] = useState('');
  const [formKey, setFormKey] = useState(0);
  const [form, setForm] = useState<FormState>(() => initialForm(labelName));

  useEffect(() => { setForm((f) => ({ ...f, label: labelName })); }, [labelName]);

  const load = useCallback(async (quiet = false) => {
    try {
      const next = await api<VastState>('/api/vast');
      setState(next);
      setLoadError('');
    } catch (e: any) {
      if (!quiet) setLoadError(e?.message || 'Could not load Vast uploads.');
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => { if (!document.hidden) void load(true); }, 5000);
    return () => window.clearInterval(timer);
  }, [load]);

  const artists = state?.artists || [];
  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setTrack = <K extends keyof DraftTrack>(index: number, key: K, value: DraftTrack[K]) =>
    setForm((f) => ({ ...f, tracks: f.tracks.map((t, i) => (i === index ? { ...t, [key]: value } : t)) }));
  const setTrackFile = (index: number, file: File | null) => setForm((f) => ({
    ...f, tracks: f.tracks.map((t, i) => (i === index ? { ...t, file, fileName: file ? file.name : '' } : t)),
  }));
  const setCoverFile = (file: File | null) => setForm((f) => ({ ...f, coverFile: file, coverName: file ? file.name : '' }));
  const addTrack = () => setForm((f) => (f.tracks.length >= 20 ? f : { ...f, tracks: [...f.tracks, emptyTrack()] }));
  const removeTrack = (index: number) => setForm((f) => ({ ...f, tracks: f.tracks.filter((_, i) => i !== index) }));

  const startUpload = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(''); setNotice('');
    const tracks = form.tracks.map((t) => ({
      ...t, title: t.title.trim(), artist: t.artist.trim(),
      producer: t.producer.trim(), composer: t.composer.trim(),
    }));
    const coverFile = form.coverFile;
    if (!form.label.trim()) return setError('Enter the label name.');
    if (!form.genre) return setError('Pick a genre from the list.');
    if (!form.releaseDate) return setError('Enter the release date.');
    if (!coverFile) return setError('Choose a cover image to upload (JPG or PNG).');
    if (!/\.(jpe?g|png)$/i.test(coverFile.name)) return setError('The cover file must be a JPG or PNG.');
    if (coverFile.size > MAX_ART) return setError('The cover image is too big. The limit is 12 MB.');
    if (tracks.length > 1 && !form.releaseTitle.trim()) return setError('Enter the release title when there is more than one track.');
    for (let i = 0; i < tracks.length; i++) {
      const n = i + 1;
      if (!tracks[i].title) return setError(`Track ${n}: enter the track title.`);
      if (!tracks[i].artist) return setError(`Track ${n}: pick a saved artist from the list.`);
      if (!tracks[i].file) return setError(`Track ${n}: choose a .wav file to upload.`);
      if (!/\.wav$/i.test(tracks[i].file!.name)) return setError(`Track ${n}: the audio file must be a .wav file.`);
      if (tracks[i].file!.size > MAX_WAV) return setError(`Track ${n}: the WAV file is too big. The limit is 80 MB.`);
    }
    setBusy('create');
    try {
      setUploadNote('Uploading cover…');
      const cover = await apiUpload<{ id: string }>(coverFile, 'art', '/api/vast/uploads');
      const sentTracks = [];
      for (let i = 0; i < tracks.length; i++) {
        setUploadNote(`Uploading track ${i + 1} of ${tracks.length}…`);
        const up = await apiUpload<{ id: string }>(tracks[i].file!, 'audio', '/api/vast/uploads');
        sentTracks.push({
          title: tracks[i].title, artist: tracks[i].artist, audioUpload: up.id,
          producer: tracks[i].producer, composer: tracks[i].composer,
          lyricsLanguage: tracks[i].lyricsLanguage, explicit: tracks[i].explicit,
        });
      }
      setUploadNote('Saving draft…');
      await api('/api/vast/jobs', {
        method: 'POST',
        body: {
          label: form.label.trim(), releaseTitle: form.releaseTitle.trim(), genre: form.genre, releaseDate: form.releaseDate,
          backCatalog: form.backCatalog, extraDetails: form.extraDetails.trim(), coverUpload: cover.id, tracks: sentTracks,
        },
      });
      setForm(initialForm(labelName)); setFormKey((k) => k + 1);
      setNotice(state?.watcher?.online
        ? 'Saved. The files are on the site and the watcher is filling the Vast form now.'
        : 'Saved as draft. The files are on the site and wait there until the watcher fills Vast.');
      await load(true);
    } catch (e: any) {
      setError(e?.message || 'Could not save the Vast upload.');
    } finally {
      setBusy(''); setUploadNote('');
    }
  };

  const submitForReview = async (job: VastJob) => {
    const title = job.releaseTitle || job.tracks[0]?.title || job.label;
    const ok = window.confirm(`Submit “${title}” to Vast for review?\n\nThis creates a real release on the Vast account and uploads the files.\nCheck the filled-form screenshot first. Softmap still signs the release on Vast himself.`);
    if (!ok) return;
    setBusy('submit:' + job.id); setError(''); setNotice('');
    try {
      await api(`/api/vast/jobs/${job.id}/submit`, { method: 'POST' });
      setNotice('Submit requested. The watcher presses Submit for review on Vast in a few seconds.');
      await load(true);
    } catch (e: any) {
      setError(e?.message || 'Could not send the submit request.');
    } finally {
      setBusy('');
    }
  };

  const resetWatcher = async () => {
    if (!window.confirm('Reset the watcher connection? The watcher stops until you start F:\VastBot\start-watcher.bat again on the PC.')) return;
    setBusy('reset'); setError(''); setNotice('');
    try {
      await api('/api/vast/watcher/reset', { method: 'POST' });
      setNotice('Watcher connection reset. Start F:\VastBot\start-watcher.bat on the PC to pair it again.');
      await load(true);
    } catch (e: any) {
      setError(e?.message || 'Could not reset the watcher.');
    } finally {
      setBusy('');
    }
  };

  const jobs = state?.jobs || [];
  const watcher = state?.watcher;

  return (
    <section className="dlp-panel vu" aria-label="Vast upload">
      <div className="dlp-panel__head">
        <p className="dlp-panel__title"><CloudUpload aria-hidden="true" /> Vast upload</p>
        <div className="vu-head__tools">
          {watcher && (
            <span className={`ops-pill${watcher.online ? ' is-live' : ''}`}>
              <span className="ops-pill__dot" aria-hidden="true" />
              {watcher.online ? 'Watcher online' : watcher.paired ? 'Watcher offline' : 'Watcher not started'}
            </span>
          )}
          <button type="button" className="icon-btn" onClick={() => void load()} title="Refresh Vast uploads" aria-label="Refresh Vast uploads">
            <RefreshCw aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="vu-body">
        <p className="ops-hint vu-how">
          <strong>Save drafts on the site at any time.</strong> Cover art and WAV files are stored on the site with the draft. To fill the Vast form, double-click <code>F:\VastBot\start-watcher.bat</code> on Softmap's PC. The watcher stops before submit. Files are removed from the site after Vast accepts the release.
        </p>
        {watcher && watcher.paired && !watcher.online && (
          <p className="dlp-inline-note">
            <AlertCircle aria-hidden="true" />
            <span>The watcher is not running. Start <code>F:\VastBot\start-watcher.bat</code> on the PC. Uploads save as drafts and wait here. Start the watcher when you want the bot to fill them.</span>
          </p>
        )}
        {loadError && <p className="notice notice--err" role="alert"><AlertCircle aria-hidden="true" /><span>{loadError}</span></p>}
        {error && <p className="notice notice--err" role="alert"><AlertCircle aria-hidden="true" /><span>{error}</span></p>}
        {notice && <p className="notice notice--ok" role="status"><CheckCircle2 aria-hidden="true" /><span>{notice}</span></p>}

        {jobs.length > 0 && (
          <div className="vu-jobs">
            <p className="dlp-label">Upload jobs</p>
            {jobs.map((job) => {
              const title = job.releaseTitle || job.tracks[0]?.title || job.label;
              const fillShot = fileUrl(`/api/vast/jobs/${job.id}/screenshot?kind=fill&v=${encodeURIComponent(job.updatedAt)}`);
              const submitShot = fileUrl(`/api/vast/jobs/${job.id}/screenshot?kind=submit&v=${encodeURIComponent(job.updatedAt)}`);
              const canSubmit = job.status === 'ready' && !job.submitRequested;
              return (
                <article className="vu-job" key={job.id}>
                  <div className="vu-job__head">
                    <div>
                      <h3 className="vu-job__title">{title}</h3>
                      <p className="vu-job__meta">
                        {[job.label, job.releaseDate, `${job.tracks.length} track${job.tracks.length === 1 ? '' : 's'}`, job.genre, when(job.createdAt)].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <span className={chipClass(job.status)}>{STATUS_LABEL[job.status] || job.status}</span>
                  </div>
                  {job.error && <p className="vu-msg vu-msg--err">{job.error}</p>}
                  {job.submitError && <p className="vu-msg vu-msg--err">{job.submitError}</p>}
                  {job.result && <p className="vu-msg vu-msg--ok">{job.result}</p>}
                  {job.submitRequested && (job.status === 'ready' || job.status === 'submitting') && (
                    <p className="vu-msg">Submit requested. Waiting for the watcher to press Submit for review on Vast…</p>
                  )}
                  {job.status === 'queued' && (
                    <p className="vu-msg">Saved as draft. The files are on the site. The watcher fills the Vast form when it is next open.</p>
                  )}
                  {job.hasFillShot && (
                    <div className="vu-shot-wrap">
                      <a className="vu-shot-link" href={fillShot} target="_blank" rel="noopener noreferrer">
                        <ExternalLink aria-hidden="true" /> Open the filled-form screenshot in a new tab
                      </a>
                      <a href={fillShot} target="_blank" rel="noopener noreferrer" title="Open the filled Vast form screenshot">
                        <img className="vu-shot" src={fillShot} alt={`Filled Vast form for ${title}`} loading="lazy" />
                      </a>
                    </div>
                  )}
                  {job.hasSubmitShot && (
                    <div className="vu-shot-wrap">
                      <a className="vu-shot-link" href={submitShot} target="_blank" rel="noopener noreferrer">
                        <ExternalLink aria-hidden="true" /> Open the screenshot after submit
                      </a>
                      <img className="vu-shot" src={submitShot} alt={`Vast after submit for ${title}`} loading="lazy" />
                    </div>
                  )}
                  {canSubmit && (
                    <div className="vu-job__actions">
                      <button type="button" className="btn btn--accent btn--sm" onClick={() => void submitForReview(job)} disabled={busy === 'submit:' + job.id}>
                        {busy === 'submit:' + job.id ? 'Sending…' : 'Submit for review'}
                      </button>
                      <span className="hint">Check the screenshot first. This submits the real release to Vast. Softmap signs it on Vast himself.</span>
                    </div>
                  )}
                  {job.log && (
                    <details className="vu-log">
                      <summary>Bot log</summary>
                      <pre>{job.log}</pre>
                    </details>
                  )}
                </article>
              );
            })}
          </div>
        )}

        <form className="vu-form" onSubmit={startUpload}>
          <p className="dlp-label">New Vast upload</p>
          <p className="ops-hint vu-note">
            Choose the cover image and the WAV files from this device. They upload to the site and stay stored with the draft until Vast accepts the release. You do not need the watcher open to save a draft. Limits: cover up to 12 MB, each WAV up to 80 MB.
          </p>
          <div className="vu-grid">
            <div className="field">
              <label className="label" htmlFor="vu-label">Label name</label>
              <input id="vu-label" className="input" value={form.label} onChange={(e) => setField('label', e.target.value)} placeholder="Cyntron Records" />
            </div>
            <div className="field">
              <label className="label" htmlFor="vu-title">Release title</label>
              <input id="vu-title" className="input" value={form.releaseTitle} onChange={(e) => setField('releaseTitle', e.target.value)} placeholder="Needed for 2 or more tracks" />
            </div>
            <div className="field">
              <label className="label" htmlFor="vu-genre">Genre</label>
              <select id="vu-genre" className="input" value={form.genre} onChange={(e) => setField('genre', e.target.value)}>
                <option value="">Choose a genre</option>
                {VAST_GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="label" htmlFor="vu-date">Release date</label>
              <input id="vu-date" className="input" type="date" min={minDate()} value={form.releaseDate} onChange={(e) => setField('releaseDate', e.target.value)} />
              <span className="hint">Vast needs at least 7 days from today. Until Jan 6, 2027, the earliest date is Jan 18, 2027.</span>
            </div>
            <div className="field">
              <label className="label" htmlFor="vu-back">Has this been released before?</label>
              <select id="vu-back" className="input" value={form.backCatalog ? 'yes' : 'no'} onChange={(e) => setField('backCatalog', e.target.value === 'yes')}>
                <option value="no">No, this is new</option>
                <option value="yes">Yes, it has been out before</option>
              </select>
            </div>
            <div className="field">
              <label className="label" htmlFor="vu-cover">Cover art (JPG or PNG, up to 12 MB)</label>
              <input key={`cover-${formKey}`} id="vu-cover" className="input" type="file" accept="image/jpeg,image/png" onChange={(e) => setCoverFile(e.target.files?.[0] || null)} />
              {form.coverName && <span className="hint">{form.coverName}</span>}
            </div>
            <div className="field vu-wide">
              <label className="label" htmlFor="vu-extra">Extra details (optional)</label>
              <textarea id="vu-extra" className="input" rows={2} value={form.extraDetails} onChange={(e) => setField('extraDetails', e.target.value)} placeholder="For re-releases: ISRC, UPC, original release date and original label" />
            </div>
          </div>
          <div className="vu-tracks">
            <div className="vu-tracks__head">
              <p className="dlp-label">Tracks ({form.tracks.length} of 20)</p>
              <button type="button" className="btn btn--ghost btn--sm" onClick={addTrack} disabled={form.tracks.length >= 20}>
                <Plus aria-hidden="true" /> Add track
              </button>
            </div>
            {form.tracks.map((t, index) => {
              const opts = t.artist && !artists.includes(t.artist) ? [t.artist, ...artists] : artists;
              return (
                <div className="vu-track" key={index}>
                  <div className="vu-track__head">
                    <span className="vu-track__no">Track {index + 1}</span>
                    {form.tracks.length > 1 && (
                      <button type="button" className="icon-btn ops-row__del" onClick={() => removeTrack(index)} aria-label={`Remove track ${index + 1}`} title="Remove track">
                        <Trash2 aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <div className="vu-grid">
                    <div className="field">
                      <label className="label" htmlFor={`vu-t${index}-title`}>Track title</label>
                      <input id={`vu-t${index}-title`} className="input" value={t.title} onChange={(e) => setTrack(index, 'title', e.target.value)} placeholder="Track name" />
                    </div>
                    <div className="field">
                      <label className="label" htmlFor={`vu-t${index}-artist`}>Artist (saved on Vast)</label>
                      <select id={`vu-t${index}-artist`} className="input" value={t.artist} onChange={(e) => setTrack(index, 'artist', e.target.value)}>
                        <option value="">{opts.length ? 'Choose a saved artist' : 'No saved Vast artists yet — open the watcher once'}</option>
                        {opts.map((name) => <option key={name} value={name}>{name}</option>)}
                      </select>
                    </div>
                    <div className="field vu-wide">
                      <label className="label" htmlFor={`vu-t${index}-audio`}>WAV audio (up to 80 MB)</label>
                      <input key={`audio-${formKey}-${index}`} id={`vu-t${index}-audio`} className="input" type="file" accept=".wav,audio/wav" onChange={(e) => setTrackFile(index, e.target.files?.[0] || null)} />
                      {t.fileName && <span className="hint">{t.fileName}{t.file ? ` · ${fmtSize(t.file.size)}` : ''}</span>}
                    </div>
                    <div className="field">
                      <label className="label" htmlFor={`vu-t${index}-producer`}>Producer (optional)</label>
                      <input id={`vu-t${index}-producer`} className="input" value={t.producer} onChange={(e) => setTrack(index, 'producer', e.target.value)} maxLength={200} />
                    </div>
                    <div className="field">
                      <label className="label" htmlFor={`vu-t${index}-composer`}>Composer (optional)</label>
                      <input id={`vu-t${index}-composer`} className="input" value={t.composer} onChange={(e) => setTrack(index, 'composer', e.target.value)} maxLength={200} />
                    </div>
                    <div className="field">
                      <label className="label" htmlFor={`vu-t${index}-lang`}>Lyrics language (optional)</label>
                      <select id={`vu-t${index}-lang`} className="input" value={t.lyricsLanguage} onChange={(e) => setTrack(index, 'lyricsLanguage', e.target.value)}>
                        <option value="">Choose a language</option>
                        {VAST_LANGS.map((lang) => <option key={lang} value={lang}>{lang}</option>)}
                      </select>
                    </div>
                    <div className="field field--check">
                      <label className="ops-check" htmlFor={`vu-t${index}-explicit`}>
                        <input id={`vu-t${index}-explicit`} type="checkbox" checked={t.explicit} onChange={(e) => setTrack(index, 'explicit', e.target.checked)} />
                        <span>This track is explicit</span>
                      </label>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="vu-foot">
            <p className="ops-hint">Saving this form sends nothing to Vast. If the watcher is not open, the upload stays here as a Draft. Press Submit for review only after you check the screenshot.</p>
            <button type="submit" className="btn btn--accent" disabled={busy === 'create'}>{busy === 'create' ? (uploadNote || 'Saving…') : 'Save Vast upload'}</button>
          </div>
        </form>
        {watcher?.paired && (
          <div className="vu-watcher">
            <p className="hint">
              Watcher paired{watcher.host ? ` with ${watcher.host}` : ''}{watcher.lastSeen ? ` · last seen ${when(watcher.lastSeen)}` : ''}. Start it with F:\VastBot\start-watcher.bat.
            </p>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => void resetWatcher()} disabled={busy === 'reset'}>
              <RotateCcw aria-hidden="true" /> {busy === 'reset' ? 'Resetting…' : 'Reset watcher'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
