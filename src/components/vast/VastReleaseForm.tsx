import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { api, apiUpload } from '../../api';
import { VAST_GENRES, VAST_LANGS, type VastArtist } from './shared';

type DraftVersion = { title: string; name: string; file: File | null; fileName: string };
type DraftTrack = {
  title: string; artists: string[]; producer: string; composer: string; lyricsLanguage: string; explicit: boolean;
  file: File | null; fileName: string; versions: DraftVersion[];
};
type FormState = {
  label: string; releaseTitle: string; genre: string; releaseDate: string; backCatalog: boolean; extraDetails: string;
  coverFile: File | null; coverName: string; tracks: DraftTrack[]; artistEmails: Record<string, string>;
};

const MAX_WAV = 80 * 1024 * 1024;
const MAX_ART = 12 * 1024 * 1024;
const MAX_TRACKS = 20;
const MAX_ARTISTS = 8;
const MAX_VERSIONS = 5;

const emptyVersion = (): DraftVersion => ({ title: '', name: '', file: null, fileName: '' });
const emptyTrack = (artist = ''): DraftTrack => ({
  title: '', artists: [artist], producer: '', composer: '', lyricsLanguage: '', explicit: false, file: null, fileName: '', versions: [],
});
const initialForm = (label: string): FormState => ({
  label, releaseTitle: '', genre: '', releaseDate: '', backCatalog: false, extraDetails: '', coverFile: null, coverName: '',
  tracks: [emptyTrack()], artistEmails: {},
});
const minDate = () => new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
const isImage = (name: string) => { const n = name.toLowerCase(); return n.endsWith('.jpg') || n.endsWith('.jpeg') || n.endsWith('.png'); };
const isWav = (name: string) => name.toLowerCase().endsWith('.wav');

/** New release page: matches the Vast release form, including up to 8 artists and 5 versions per track. */
export const VastReleaseForm: React.FC<{ labelName: string; artists: VastArtist[]; reload: (quiet?: boolean) => Promise<void> }> = ({ labelName, artists, reload }) => {
  const [form, setForm] = useState<FormState>(() => initialForm(labelName));
  const [formKey, setFormKey] = useState(0);
  const [busy, setBusy] = useState('');
  const [uploadNote, setUploadNote] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setTrack = <K extends keyof DraftTrack>(i: number, key: K, value: DraftTrack[K]) =>
    setForm((f) => ({ ...f, tracks: f.tracks.map((t, idx) => (idx === i ? { ...t, [key]: value } : t)) }));
  const addTrack = () => setForm((f) => f.tracks.length >= MAX_TRACKS ? f : { ...f, tracks: [...f.tracks, emptyTrack(artists[0]?.name || '')] });
  const removeTrack = (i: number) => setForm((f) => f.tracks.length <= 1 ? f : { ...f, tracks: f.tracks.filter((_, idx) => idx !== i) });
  const setArtist = (i: number, k: number, value: string) =>
    setForm((f) => ({ ...f, tracks: f.tracks.map((t, idx) => (idx === i ? { ...t, artists: t.artists.map((a, j) => (j === k ? value : a)) } : t)) }));
  const addArtist = (i: number) =>
    setForm((f) => ({ ...f, tracks: f.tracks.map((t, idx) => (idx === i && t.artists.length < MAX_ARTISTS ? { ...t, artists: [...t.artists, ''] } : t)) }));
  const removeArtist = (i: number, k: number) =>
    setForm((f) => ({ ...f, tracks: f.tracks.map((t, idx) => (idx === i && t.artists.length > 1 ? { ...t, artists: t.artists.filter((_, j) => j !== k) } : t)) }));
  const setVersion = (i: number, k: number, key: keyof DraftVersion, value: string | File | null) =>
    setForm((f) => ({
      ...f,
      tracks: f.tracks.map((t, idx) => (idx === i ? { ...t, versions: t.versions.map((v, j) => (j === k ? { ...v, [key]: value } : v)) } : t)),
    }));
  const addVersion = (i: number) =>
    setForm((f) => ({ ...f, tracks: f.tracks.map((t, idx) => (idx === i && t.versions.length < MAX_VERSIONS ? { ...t, versions: [...t.versions, emptyVersion()] } : t)) }));
  const removeVersion = (i: number, k: number) =>
    setForm((f) => ({ ...f, tracks: f.tracks.map((t, idx) => (idx === i ? { ...t, versions: t.versions.filter((_, j) => j !== k) } : t)) }));

  const usedArtists = useMemo(() => {
    const seen: string[] = [];
    for (const t of form.tracks) {
      for (const a of t.artists) {
        const n = a.trim();
        if (n && !seen.includes(n)) seen.push(n);
      }
    }
    return seen;
  }, [form.tracks]);

  const startUpload = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(''); setNotice('');
    const tracks = form.tracks.map((t) => ({
      ...t,
      title: t.title.trim(),
      artists: t.artists.map((a) => a.trim()).filter(Boolean),
      producer: t.producer.trim(),
      composer: t.composer.trim(),
    }));
    const coverFile = form.coverFile;
    if (!form.label.trim()) return setError('Enter the label name.');
    if (!form.genre) return setError('Pick a genre from the list.');
    if (!form.releaseDate) return setError('Enter the release date.');
    if (!coverFile) return setError('Choose a cover image to upload (JPG or PNG).');
    if (!isImage(coverFile.name)) return setError('The cover file must be a JPG or PNG.');
    if (coverFile.size > MAX_ART) return setError('The cover image is too big. The limit is 12 MB.');
    if (tracks.length > 1 && !form.releaseTitle.trim()) return setError('Enter the release title when there is more than one track.');
    for (let i = 0; i < tracks.length; i++) {
      const n = i + 1;
      const t = tracks[i];
      if (!t.title) return setError(`Track ${n}: enter the track title.`);
      if (!t.artists.length) return setError(`Track ${n}: pick a saved artist from the list.`);
      if (t.artists.some((a) => !a)) return setError(`Track ${n}: pick a saved artist from every artist row, or remove the empty row.`);
      if (!t.file) return setError(`Track ${n}: choose a .wav file to upload.`);
      if (!isWav(t.file.name)) return setError(`Track ${n}: the audio file must be a .wav file.`);
      if (t.file.size > MAX_WAV) return setError(`Track ${n}: the WAV file is too big. The limit is 80 MB.`);
      for (let k = 0; k < t.versions.length; k++) {
        const v = t.versions[k];
        if (!v.name.trim()) return setError(`Track ${n} version ${k + 1}: enter the version name (for example Slowed).`);
        if (!v.file) return setError(`Track ${n} version ${k + 1}: choose a .wav file to upload.`);
        if (!isWav(v.file.name)) return setError(`Track ${n} version ${k + 1}: the audio file must be a .wav file.`);
        if (v.file.size > MAX_WAV) return setError(`Track ${n} version ${k + 1}: the WAV file is too big. The limit is 80 MB.`);
      }
    }
    const artistEmails: Record<string, string> = {};
    for (const name of usedArtists) {
      const em = (form.artistEmails[name] || '').trim();
      if (!em) continue;
      const at = em.indexOf('@');
      if (at < 1 || em.indexOf('.', at) < at + 2 || em.includes(' ') || em.includes('@', at + 1))
        return setError(`Enter a valid email address for ${name}, or leave it empty.`);
      artistEmails[name] = em;
    }
    setBusy('create');
    try {
      setUploadNote('Uploading cover…');
      const cover = await apiUpload<{ id: string }>(coverFile, 'art', '/api/vast/uploads');
      const sentTracks = [];
      for (let i = 0; i < tracks.length; i++) {
        const t = tracks[i];
        setUploadNote(`Uploading track ${i + 1} of ${tracks.length}…`);
        const up = await apiUpload<{ id: string }>(t.file!, 'audio', '/api/vast/uploads');
        const sentVersions = [];
        for (let k = 0; k < t.versions.length; k++) {
          const v = t.versions[k];
          setUploadNote(`Uploading track ${i + 1} version ${k + 1} of ${t.versions.length}…`);
          const vup = await apiUpload<{ id: string }>(v.file!, 'audio', '/api/vast/uploads');
          sentVersions.push({ title: v.title.trim(), name: v.name.trim(), audioUpload: vup.id });
        }
        sentTracks.push({
          title: t.title, artists: t.artists, audioUpload: up.id,
          producer: t.producer, composer: t.composer, lyricsLanguage: t.lyricsLanguage, explicit: t.explicit,
          versions: sentVersions,
        });
      }
      setUploadNote('Saving draft…');
      await api('/api/vast/jobs', {
        method: 'POST',
        body: {
          label: form.label.trim(), releaseTitle: form.releaseTitle.trim(), genre: form.genre, releaseDate: form.releaseDate,
          backCatalog: form.backCatalog, extraDetails: form.extraDetails.trim(), coverUpload: cover.id,
          tracks: sentTracks, artistEmails,
        },
      });
      setForm(initialForm(labelName)); setFormKey((k) => k + 1);
      setNotice('Saved. Open Releases to check the watcher status, screenshots and signatures.');
      await reload(true);
    } catch (e: any) {
      setError(e?.message || 'Could not save the Vast upload.');
    } finally {
      setBusy(''); setUploadNote('');
    }
  };

  return (
    <form className="vw-form" onSubmit={(e) => void startUpload(e)} noValidate>
      {error && <p className="notice notice--err" role="alert"><AlertCircle aria-hidden="true" /><span>{error}</span></p>}
      {notice && <p className="notice notice--ok" role="status"><CheckCircle2 aria-hidden="true" /><span>{notice}</span></p>}
      <fieldset className="vw-fieldset">
        <legend className="vw-legend">Release</legend>
        <div className="vw-grid">
          <div className="field">
            <label className="label" htmlFor="vw-label">Label name</label>
            <input id="vw-label" className="input" value={form.label} onChange={(e) => setField('label', e.target.value)} placeholder="Cyntron Records" />
          </div>
          <div className="field">
            <label className="label" htmlFor="vw-title">Release title</label>
            <input id="vw-title" className="input" value={form.releaseTitle} onChange={(e) => setField('releaseTitle', e.target.value)} placeholder="Needed for 2 or more tracks" />
          </div>
          <div className="field">
            <label className="label" htmlFor="vw-genre">Genre</label>
            <select id="vw-genre" className="input" value={form.genre} onChange={(e) => setField('genre', e.target.value)}>
              <option value="">Pick a genre</option>
              {VAST_GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="vw-date">Release date</label>
            <input id="vw-date" className="input" type="date" min={minDate()} value={form.releaseDate} onChange={(e) => setField('releaseDate', e.target.value)} />
          </div>
          <div className="field">
            <label className="label" htmlFor="vw-back">Has this been released before?</label>
            <select id="vw-back" className="input" value={form.backCatalog ? 'yes' : 'no'} onChange={(e) => setField('backCatalog', e.target.value === 'yes')}>
              <option value="no">No, this is a new release</option>
              <option value="yes">Yes, back catalog</option>
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="vw-cover">Cover art (JPG or PNG, up to 12 MB)</label>
            <input key={`cover-${formKey}`} id="vw-cover" className="input vw-file" type="file" accept="image/jpeg,image/png" onChange={(e) => { const f = e.target.files?.[0] || null; setField('coverFile', f); setField('coverName', f ? f.name : ''); }} />
            {form.coverName && <span className="hint">{form.coverName}</span>}
          </div>
          <div className="field vw-span2">
            <label className="label" htmlFor="vw-extra">Extra details (optional)</label>
            <textarea id="vw-extra" className="input" rows={2} value={form.extraDetails} onChange={(e) => setField('extraDetails', e.target.value)} placeholder="For re-releases: ISRC, UPC, original release date and original label" />
          </div>
        </div>
      </fieldset>
      <fieldset className="vw-fieldset">
        <legend className="vw-legend">Tracks</legend>
        <div className="vw-tracks-bar">
          <span className="hint">{form.tracks.length} of {MAX_TRACKS} tracks</span>
          {form.tracks.length < MAX_TRACKS && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={addTrack}><Plus aria-hidden="true" /> Add track</button>
          )}
        </div>
        {form.tracks.map((t, i) => (
          <div className="vw-track" key={i}>
            <div className="vw-track__head">
              <span className="vw-track__no">Track {i + 1}</span>
              {form.tracks.length > 1 && (
                <button type="button" className="vw-xbtn" onClick={() => removeTrack(i)} aria-label={`Remove track ${i + 1}`}><Trash2 aria-hidden="true" /></button>
              )}
            </div>
            <div className="vw-grid">
              <div className="field vw-span2">
                <label className="label" htmlFor={`vw-track-title-${i}`}>Track title</label>
                <input id={`vw-track-title-${i}`} className="input" value={t.title} onChange={(e) => setTrack(i, 'title', e.target.value)} placeholder="Track title" />
              </div>
              <div className="field vw-span2">
                <span className="label">Artists (main artist first, up to {MAX_ARTISTS})</span>
                <div className="vw-artists">
                  {t.artists.map((a, k) => (
                    <div className="vw-artist-row" key={k}>
                      <select
                        className="input" aria-label={k === 0 ? `Main artist for track ${i + 1}` : `Artist ${k + 1} for track ${i + 1}`}
                        value={a} onChange={(e) => setArtist(i, k, e.target.value)}
                      >
                        <option value="">Pick a saved artist</option>
                        {artists.map((op) => <option key={op.id || op.name} value={op.name}>{op.name}</option>)}
                      </select>
                      {t.artists.length > 1 && (
                        <button type="button" className="vw-xbtn" onClick={() => removeArtist(i, k)} aria-label={`Remove artist ${k + 1} from track ${i + 1}`}><Trash2 aria-hidden="true" /></button>
                      )}
                    </div>
                  ))}
                  {t.artists.length < MAX_ARTISTS && (
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => addArtist(i)}><Plus aria-hidden="true" /> Add artist</button>
                  )}
                </div>
                {artists.length === 0 && <span className="hint">No saved artists yet. Add artists on the Artists page, then wait for the next sync.</span>}
              </div>
              <div className="field">
                <label className="label" htmlFor={`vw-track-audio-${i}`}>Audio file (WAV, up to 80 MB)</label>
                <input id={`vw-track-audio-${i}`} className="input vw-file" type="file" accept=".wav,audio/wav,audio/x-wav" onChange={(e) => { const f = e.target.files?.[0] || null; setTrack(i, 'file', f); setTrack(i, 'fileName', f ? f.name : ''); }} />
                {t.fileName && <span className="hint">{t.fileName}</span>}
              </div>
              <div className="field">
                <label className="label" htmlFor={`vw-track-explicit-${i}`}>Explicit lyrics?</label>
                <select id={`vw-track-explicit-${i}`} className="input" value={t.explicit ? 'yes' : 'no'} onChange={(e) => setTrack(i, 'explicit', e.target.value === 'yes')}>
                  <option value="no">No, clean</option>
                  <option value="yes">Yes, explicit</option>
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor={`vw-track-prod-${i}`}>Producer (optional)</label>
                <input id={`vw-track-prod-${i}`} className="input" value={t.producer} onChange={(e) => setTrack(i, 'producer', e.target.value)} placeholder="Producer name" />
              </div>
              <div className="field">
                <label className="label" htmlFor={`vw-track-comp-${i}`}>Composer (optional)</label>
                <input id={`vw-track-comp-${i}`} className="input" value={t.composer} onChange={(e) => setTrack(i, 'composer', e.target.value)} placeholder="Composer name" />
              </div>
              <div className="field">
                <label className="label" htmlFor={`vw-track-lang-${i}`}>Lyrics language</label>
                <select id={`vw-track-lang-${i}`} className="input" value={t.lyricsLanguage} onChange={(e) => setTrack(i, 'lyricsLanguage', e.target.value)}>
                  <option value="">Pick a language</option>
                  {VAST_LANGS.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
            </div>
            <div className="vw-versions">
              <div className="vw-versions__head">
                <span className="label">Versions (optional, up to {MAX_VERSIONS})</span>
                {t.versions.length < MAX_VERSIONS && (
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => addVersion(i)}><Plus aria-hidden="true" /> Add version</button>
                )}
              </div>
              {t.versions.map((v, k) => (
                <div className="vw-version" key={k}>
                  <div className="field">
                    <label className="label" htmlFor={`vw-ver-name-${i}-${k}`}>Version name</label>
                    <input id={`vw-ver-name-${i}-${k}`} className="input" value={v.name} onChange={(e) => setVersion(i, k, 'name', e.target.value)} placeholder="Slowed, Sped up…" />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor={`vw-ver-title-${i}-${k}`}>Version title (optional)</label>
                    <input id={`vw-ver-title-${i}-${k}`} className="input" value={v.title} onChange={(e) => setVersion(i, k, 'title', e.target.value)} placeholder="Title on Vast" />
                  </div>
                  <div className="field">
                    <label className="label" htmlFor={`vw-ver-audio-${i}-${k}`}>Version audio (WAV)</label>
                    <input id={`vw-ver-audio-${i}-${k}`} className="input vw-file" type="file" accept=".wav,audio/wav,audio/x-wav" onChange={(e) => { const f = e.target.files?.[0] || null; setVersion(i, k, 'file', f); setVersion(i, k, 'fileName', f ? f.name : ''); }} />
                    {v.fileName && <span className="hint">{v.fileName}</span>}
                  </div>
                  <button type="button" className="vw-xbtn vw-version__remove" onClick={() => removeVersion(i, k)} aria-label={`Remove version ${k + 1} from track ${i + 1}`}><Trash2 aria-hidden="true" /></button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </fieldset>
      {usedArtists.length > 0 && (
        <fieldset className="vw-fieldset">
          <legend className="vw-legend">Artist emails for signatures (optional)</legend>
          <p className="hint">These emails only prefill the invite form on the Releases page. No email is sent from here.</p>
          <div className="vw-grid">
            {usedArtists.map((name) => (
              <div className="field" key={name}>
                <span className="label">{name}</span>
                <input aria-label={`Email for ${name}`} className="input" type="email" placeholder="artist@email.com" value={form.artistEmails[name] || ''} onChange={(e) => setField('artistEmails', { ...form.artistEmails, [name]: e.target.value })} />
              </div>
            ))}
          </div>
        </fieldset>
      )}
      <div className="vw-form__foot">
        <p className="ops-hint vw-footnote">Save as a draft. The watcher fills the Vast form and stops before submit. Softmap signs on Vast after submit.</p>
        <button type="submit" className="btn btn--accent" disabled={!!busy}>
          <CheckCircle2 aria-hidden="true" /> {busy === 'create' ? (uploadNote || 'Saving…') : 'Save Vast upload'}
        </button>
      </div>
    </form>
  );
};
