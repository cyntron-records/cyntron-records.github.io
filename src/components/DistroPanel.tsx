import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle, ArrowDown, ArrowUp, CalendarDays, Disc, Globe2, Image as ImageIcon, Link2, ListMusic,
  Music, Pencil, Plus, Send, Settings2, Trash2, Upload, Users, X,
} from 'lucide-react';
import { api, apiUpload, fileUrl } from '../api';

export type DistroLabel = { id: string; name: string; accent: string; canEdit: boolean; canAdmin: boolean };
export type DistroTrack = {
  title: string; titleVersion: string; artists: string; featuredArtists: string; isrc: string;
  explicit: boolean; genre: string; language: string; previewStart: number | null;
  writer: string; producer: string; lyrics: string; audioUrl: string; audioName: string;
};
export type DistroRelease = {
  id: string; labelId: string; title: string; artistName: string; releaseDate: string;
  isrc: string; collab: boolean; collabLabel: string; status: string; externalId: string; externalUrl: string; notes: string;
  explicit: boolean; previewStart: number | null;
  releaseType: string; titleVersion: string; featuredArtists: string; genre: string; genreSecondary: string;
  metadataLanguage: string; audioLanguage: string; tags: string; originalReleaseDate: string; preOrderDate: string;
  upc: string; catalogNumber: string; writer: string; producer: string; performer: string; contributors: string;
  cLine: string; pLine: string; territories: string; targets: string; artworkUrl: string; audioUrl: string;
  assetsUrl: string; splits: string; tracks: DistroTrack[];
  artworkName: string; audioName: string; assetsName: string;
};
export type DistroState = {
  provider: string; connected: boolean; source: string; baseUrl: string; keyHint: string;
  releasesPath: string; canConfigure: boolean; releases: DistroRelease[];
};

type Props = {
  distro: DistroState | null;
  error: string;
  labels: DistroLabel[];
  scopeId: string;
  busy: boolean;
  run: (action: () => Promise<unknown>, message: string) => Promise<boolean>;
};

type TrackForm = Omit<DistroTrack, 'previewStart'> & { previewStart: string };
type DistroFormState = {
  labelId: string; title: string; artistName: string; releaseDate: string; isrc: string; notes: string;
  collab: boolean; collabLabel: string; explicit: boolean; previewStart: string;
  releaseType: string; titleVersion: string; featuredArtists: string; genre: string; genreSecondary: string;
  metadataLanguage: string; audioLanguage: string; tags: string; originalReleaseDate: string; preOrderDate: string;
  upc: string; catalogNumber: string; writer: string; producer: string; performer: string; contributors: string;
  cLine: string; pLine: string; territories: string; targets: string; artworkUrl: string; audioUrl: string;
  assetsUrl: string; splits: string; tracks: TrackForm[];
  artworkName: string; audioName: string; assetsName: string;
};
type DistroPayload = Omit<DistroFormState, 'previewStart' | 'tracks'> & {
  previewStart: string | number;
  tracks: DistroTrack[];
};

const STATUSES = ['Draft', 'Ready', 'Submitted', 'Live', 'Rejected'];
const RELEASE_TYPES = ['Single', 'EP', 'Album', 'Compilation', 'Mixtape'];
const LANGS = [
  'English', 'Spanish', 'French', 'German', 'Portuguese', 'Italian', 'Japanese', 'Korean',
  'Hindi', 'Arabic', 'No Linguistic Content', 'Instrumental',
];
const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';
const AUDIO_ACCEPT = 'audio/*,.wav,.mp3,.flac,.aif,.aiff,.m4a';
const ASSET_ACCEPT = '.pdf,.zip,.txt,.doc,.docx,application/pdf,application/zip,text/plain';

const emptyTrack = (seed: Partial<TrackForm> = {}): TrackForm => ({
  title: '', titleVersion: '', artists: '', featuredArtists: '', isrc: '', explicit: false,
  genre: '', language: '', previewStart: '', writer: '', producer: '', lyrics: '',
  audioUrl: '', audioName: '', ...seed,
});

const text = (value: unknown) => (typeof value === 'string' ? value : '');

const trackToForm = (track: DistroTrack): TrackForm => ({
  title: text(track.title), titleVersion: text(track.titleVersion), artists: text(track.artists),
  featuredArtists: text(track.featuredArtists), isrc: text(track.isrc), explicit: Boolean(track.explicit),
  genre: text(track.genre), language: text(track.language),
  previewStart: track.previewStart === null || track.previewStart === undefined ? '' : String(track.previewStart),
  writer: text(track.writer), producer: text(track.producer), lyrics: text(track.lyrics),
  audioUrl: text(track.audioUrl), audioName: text(track.audioName),
});

const trackFromForm = (track: TrackForm): DistroTrack => {
  const raw = track.previewStart.trim();
  return { ...track, previewStart: raw === '' ? null : Number(raw) };
};

const emptyForm = (labelId = ''): DistroFormState => ({
  labelId, title: '', artistName: '', releaseDate: '', isrc: '', notes: '',
  collab: false, collabLabel: '', explicit: false, previewStart: '',
  releaseType: 'Single', titleVersion: '', featuredArtists: '', genre: '', genreSecondary: '',
  metadataLanguage: 'English', audioLanguage: 'English', tags: '', originalReleaseDate: '', preOrderDate: '',
  upc: '', catalogNumber: '', writer: '', producer: '', performer: '', contributors: '',
  cLine: '', pLine: '', territories: 'Worldwide', targets: 'All available DSPs',
  artworkUrl: '', audioUrl: '', assetsUrl: '', splits: '', tracks: [],
  artworkName: '', audioName: '', assetsName: '',
});

const fromRelease = (row: DistroRelease): DistroFormState => ({
  labelId: row.labelId, title: text(row.title), artistName: text(row.artistName), releaseDate: text(row.releaseDate),
  isrc: text(row.isrc), notes: text(row.notes), collab: Boolean(row.collab), collabLabel: text(row.collabLabel),
  explicit: Boolean(row.explicit), previewStart: row.previewStart === null || row.previewStart === undefined ? '' : String(row.previewStart),
  releaseType: text(row.releaseType) || 'Single', titleVersion: text(row.titleVersion), featuredArtists: text(row.featuredArtists),
  genre: text(row.genre), genreSecondary: text(row.genreSecondary), metadataLanguage: text(row.metadataLanguage),
  audioLanguage: text(row.audioLanguage), tags: text(row.tags), originalReleaseDate: text(row.originalReleaseDate),
  preOrderDate: text(row.preOrderDate), upc: text(row.upc), catalogNumber: text(row.catalogNumber),
  writer: text(row.writer), producer: text(row.producer), performer: text(row.performer), contributors: text(row.contributors),
  cLine: text(row.cLine), pLine: text(row.pLine), territories: text(row.territories), targets: text(row.targets),
  artworkUrl: text(row.artworkUrl), audioUrl: text(row.audioUrl), assetsUrl: text(row.assetsUrl), splits: text(row.splits),
  tracks: Array.isArray(row.tracks) ? row.tracks.map(trackToForm) : [],
  artworkName: text(row.artworkName), audioName: text(row.audioName), assetsName: text(row.assetsName),
});

const Section: React.FC<{
  title: string;
  icon: React.ReactNode;
  count?: string;
  children: React.ReactNode;
}> = ({ title, icon, count, children }) => {
  const headingId = React.useId();
  return (
    <section className="ops-sec" aria-labelledby={headingId}>
      <h4 className="ops-sec__legend" id={headingId}>
        {icon}
        <span>{title}</span>
        {count ? <span className="ops-sec__count">{count}</span> : null}
      </h4>
      {children}
    </section>
  );
};

type FormProps = {
  heading: string;
  initial: DistroFormState;
  labels: DistroLabel[];
  busy: boolean;
  submitLabel: string;
  onSubmit: (payload: DistroPayload) => void;
  onCancel: () => void;
};

const DistroForm: React.FC<FormProps> = ({ heading, initial, labels, busy, submitLabel, onSubmit, onCancel }) => {
  const [form, setForm] = useState(initial);
  const [uploading, setUploading] = useState('');
  const [uploadError, setUploadError] = useState('');
  const set = <K extends keyof DistroFormState>(key: K, value: DistroFormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const setTrack = <K extends keyof TrackForm>(index: number, key: K, value: TrackForm[K]) =>
    setForm((current) => ({
      ...current,
      tracks: current.tracks.map((track, i) => (i === index ? { ...track, [key]: value } : track)),
    }));

  const addTrack = () =>
    setForm((current) => ({
      ...current,
      tracks: [
        ...current.tracks,
        emptyTrack({
          title: current.tracks.length === 0 ? current.title : '',
          artists: current.artistName,
          genre: current.genre,
          language: current.audioLanguage,
        }),
      ],
    }));

  const removeTrack = (index: number) =>
    setForm((current) => ({ ...current, tracks: current.tracks.filter((_, i) => i !== index) }));

  const moveTrack = (index: number, direction: -1 | 1) =>
    setForm((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.tracks.length) return current;
      const tracks = [...current.tracks];
      [tracks[index], tracks[target]] = [tracks[target], tracks[index]];
      return { ...current, tracks };
    });

  const upload = async (
    slot: string,
    kind: 'art' | 'audio' | 'assets',
    file: File | undefined,
    apply: (url: string, name: string) => void,
  ) => {
    if (!file) return;
    setUploadError('');
    setUploading(slot);
    try {
      const saved = await apiUpload<{ url: string; name: string }>(file, kind);
      apply(saved.url, saved.name);
    } catch (error: any) {
      setUploadError(error?.message || 'Upload failed.');
    } finally {
      setUploading('');
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const raw = form.previewStart.trim();
    onSubmit({
      ...form,
      previewStart: raw === '' ? '' : Number(raw),
      tracks: form.tracks.map(trackFromForm),
    });
  };

  const field = (id: string, label: string, key: keyof DistroFormState, placeholder = '', extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className="field">
      <label className="label" htmlFor={id}>{label}</label>
      <input
        id={id}
        className="input"
        value={String(form[key] ?? '')}
        onChange={(event) => set(key, event.target.value as never)}
        placeholder={placeholder}
        {...extra}
      />
    </div>
  );

  // A link field with a paste box, a direct upload button, the file name and a preview (image or audio player).
  const assetField = (opts: {
    id: string; kind: 'art' | 'audio' | 'assets'; label: string; hint: string;
    url: string; name: string; preview: 'art' | 'audio' | 'none'; accept: string;
    placeholder: string; button: string;
    onUrl: (value: string) => void;
    onSaved: (url: string, name: string) => void;
    onClear: () => void;
  }) => (
    <div className="field ops-asset">
      <label className="label" htmlFor={opts.id}>{opts.label}</label>
      <div className="ops-asset__box">
        <div className="ops-asset__row">
          <input
            id={opts.id}
            className="input"
            inputMode="url"
            value={opts.url}
            onChange={(event) => opts.onUrl(event.target.value)}
            placeholder={opts.placeholder}
          />
          <label className={`btn btn--ghost ops-upload${uploading === opts.id ? ' is-busy' : ''}`} title={opts.button}>
            <Upload aria-hidden="true" />
            <span>{uploading === opts.id ? 'Uploading…' : 'Upload'}</span>
            <input
              type="file"
              accept={opts.accept}
              disabled={Boolean(uploading)}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                void upload(opts.id, opts.kind, file, opts.onSaved);
              }}
            />
          </label>
          {opts.url && (
            <button type="button" className="icon-btn ops-asset__clear" onClick={opts.onClear} title={`Clear ${opts.label}`} aria-label={`Clear ${opts.label}`}>
              <X aria-hidden="true" />
            </button>
          )}
        </div>
        {opts.name && (
          <p className="ops-asset__name"><Music aria-hidden="true" /> {opts.name}</p>
        )}
        {opts.preview === 'art' && opts.url && (
          <a className="ops-thumb-link" href={fileUrl(opts.url)} target="_blank" rel="noopener noreferrer" title="Open cover art in a new tab">
            <img className="ops-thumb" src={fileUrl(opts.url)} alt="Cover art preview" />
          </a>
        )}
        {opts.preview === 'audio' && opts.url && (
          <audio className="ops-player" controls preload="metadata" src={fileUrl(opts.url)} />
        )}
        <p className="ops-field-hint">{opts.hint}</p>
      </div>
    </div>
  );

  const trackFields: Array<[keyof TrackForm, string, string]> = [
    ['titleVersion', 'Title version', 'Slowed, Remix, Live…'],
    ['artists', 'Artist(s)', 'Main artist'],
    ['featuredArtists', 'Featured artists', 'Optional'],
    ['isrc', 'ISRC', 'Leave blank to let Labelcaster assign'],
    ['genre', 'Genre', 'Phonk'],
    ['language', 'Language', 'English'],
    ['writer', 'Writers / composers', 'Optional'],
    ['producer', 'Producer(s)', 'Optional'],
  ];

  return (
    <form className="ops-form ops-form--distro" onSubmit={handleSubmit}>
      <datalist id="lc-langs">
        {LANGS.map((lang) => <option key={lang} value={lang} />)}
      </datalist>

      <div className="distro-form__head">
        <div>
          <p className="distro-form__eyebrow">Distribution · Labelcaster</p>
          <h3 className="distro-form__title">{heading}</h3>
        </div>
        <button type="button" className="icon-btn" onClick={onCancel} aria-label="Close form" title="Close form">
          <X aria-hidden="true" />
        </button>
      </div>

      <Section title="Release" icon={<Disc aria-hidden="true" />}>
        <div className="ops-grid">
          <div className="field">
            <label className="label" htmlFor="dr-type">Release type</label>
            <select id="dr-type" className="input" value={form.releaseType} onChange={(event) => set('releaseType', event.target.value)}>
              {RELEASE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </div>
          {field('dr-title', 'Release title', 'title', 'Track or EP name', { required: true })}
          {field('dr-version', 'Title version', 'titleVersion', 'Slowed, Remix, Live…')}
          {field('dr-artist', 'Main artist(s)', 'artistName', 'Main artist')}
          {field('dr-featured', 'Featured artists', 'featuredArtists', 'Optional')}
          <div className="field">
            <label className="label" htmlFor={form.collab ? 'dr-collab-label' : 'dr-label'}>
              {form.collab ? 'Label name' : 'Label'}
            </label>
            {form.collab ? (
              <input
                id="dr-collab-label"
                className="input"
                value={form.collabLabel}
                onChange={(event) => set('collabLabel', event.target.value)}
                placeholder="Collab label name, e.g. Prism Records × Cyntron"
                required
              />
            ) : (
              <select
                id="dr-label"
                className="input"
                value={form.labelId}
                onChange={(event) => set('labelId', event.target.value)}
                required
              >
                {labels.map((label) => <option key={label.id} value={label.id}>{label.name}</option>)}
              </select>
            )}
          </div>
          <div className="field field--check">
            <label className="ops-check" htmlFor="dr-collab">
              <input
                id="dr-collab"
                type="checkbox"
                checked={form.collab}
                onChange={(event) => set('collab', event.target.checked)}
              />
              <span>Label collab</span>
            </label>
          </div>
          {field('dr-genre', 'Primary genre', 'genre', 'Phonk')}
          {field('dr-genre-2', 'Secondary genre', 'genreSecondary', 'Optional')}
          {field('dr-meta-lang', 'Metadata language', 'metadataLanguage', 'English', { list: 'lc-langs' })}
          {field('dr-audio-lang', 'Audio language', 'audioLanguage', 'English or No Linguistic Content', { list: 'lc-langs' })}
          {field('dr-tags', 'Tags', 'tags', 'Comma separated')}
          <div className="field field--check">
            <label className="ops-check" htmlFor="dr-explicit">
              <input id="dr-explicit" type="checkbox" checked={form.explicit} onChange={(event) => set('explicit', event.target.checked)} />
              <span>Explicit lyrics</span>
            </label>
          </div>
        </div>
      </Section>

      <Section title="Dates & identifiers" icon={<CalendarDays aria-hidden="true" />}>
        <div className="ops-grid">
          {field('dr-date', 'Release date', 'releaseDate', '', { type: 'date' })}
          {field('dr-orig-date', 'Original release date', 'originalReleaseDate', '', { type: 'date' })}
          {field('dr-preorder', 'Pre-order date', 'preOrderDate', '', { type: 'date' })}
          {field('dr-upc', 'UPC', 'upc', 'Leave blank to let Labelcaster assign')}
          {field('dr-cat', 'Catalog number', 'catalogNumber', 'Optional')}
          {field('dr-isrc', 'ISRC', 'isrc', 'Leave blank to let Labelcaster assign')}
        </div>
      </Section>

      <Section title="Credits & rights" icon={<Users aria-hidden="true" />}>
        <div className="ops-grid">
          {field('dr-writer', 'Writers / composers', 'writer', 'Name, or names separated by commas')}
          {field('dr-producer', 'Producer(s)', 'producer', 'Required by Labelcaster')}
          {field('dr-performer', 'Performers', 'performer', 'Vocals, instruments…')}
          {field('dr-contributors', 'Additional contributors', 'contributors', 'Engineer, mixer, etc.')}
          {field('dr-cline', 'C-Line (©)', 'cLine', '© 2026 Artist or label')}
          {field('dr-pline', 'P-Line (℗)', 'pLine', '℗ 2026 Label name')}
        </div>
      </Section>

      <Section title="Availability" icon={<Globe2 aria-hidden="true" />}>
        <div className="ops-grid">
          {field('dr-territories', 'Territories', 'territories', 'Worldwide')}
          {field('dr-targets', 'Targets (DSPs)', 'targets', 'All available DSPs')}
        </div>
      </Section>

      <Section
        title="Tracks"
        icon={<ListMusic aria-hidden="true" />}
        count={`${form.tracks.length} added`}
      >
        {form.tracks.length === 0 && (
          <p className="ops-hint ops-tracks__empty">
            No track list yet. Add each track for an EP, album or compilation. For a single, the release fields above are enough.
          </p>
        )}
        {form.tracks.map((track, index) => {
          const tid = `tr-${index}`;
          return (
            <div className="ops-track" key={index}>
              <div className="ops-track__head">
                <span className="ops-track__no">Track {index + 1}</span>
                <div className="ops-track__acts">
                  <button type="button" className="icon-btn" onClick={() => moveTrack(index, -1)} disabled={index === 0} aria-label={`Move track ${index + 1} up`} title="Move up">
                    <ArrowUp aria-hidden="true" />
                  </button>
                  <button type="button" className="icon-btn" onClick={() => moveTrack(index, 1)} disabled={index === form.tracks.length - 1} aria-label={`Move track ${index + 1} down`} title="Move down">
                    <ArrowDown aria-hidden="true" />
                  </button>
                  <button type="button" className="icon-btn ops-row__del" onClick={() => removeTrack(index)} aria-label={`Remove track ${index + 1}`} title="Remove track">
                    <Trash2 aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div className="ops-track__grid">
                <div className="field">
                  <label className="label" htmlFor={`${tid}-title`}>Track title</label>
                  <input
                    id={`${tid}-title`}
                    className="input"
                    value={track.title}
                    onChange={(event) => setTrack(index, 'title', event.target.value)}
                    placeholder="Track name"
                  />
                </div>
                {trackFields.map(([key, label, placeholder]) => (
                  <div className="field" key={key}>
                    <label className="label" htmlFor={`${tid}-${key}`}>{label}</label>
                    <input
                      id={`${tid}-${key}`}
                      className="input"
                      value={String(track[key] ?? '')}
                      onChange={(event) => setTrack(index, key, event.target.value as never)}
                      placeholder={placeholder}
                      list={key === 'language' ? 'lc-langs' : undefined}
                    />
                  </div>
                ))}
                <div className="field">
                  <label className="label" htmlFor={`${tid}-preview`}>Preview start (seconds)</label>
                  <input
                    id={`${tid}-preview`}
                    className="input"
                    type="number"
                    min={0}
                    max={3600}
                    step={1}
                    value={track.previewStart}
                    onChange={(event) => setTrack(index, 'previewStart', event.target.value)}
                    placeholder="Optional"
                  />
                </div>
                <div className="field field--check">
                  <label className="ops-check" htmlFor={`${tid}-explicit`}>
                    <input
                      id={`${tid}-explicit`}
                      type="checkbox"
                      checked={track.explicit}
                      onChange={(event) => setTrack(index, 'explicit', event.target.checked)}
                    />
                    <span>Explicit</span>
                  </label>
                </div>
                <div className="field ops-track__wide">
                  <label className="label" htmlFor={`${tid}-lyrics`}>Lyrics</label>
                  <textarea
                    id={`${tid}-lyrics`}
                    className="input"
                    rows={3}
                    value={track.lyrics}
                    onChange={(event) => setTrack(index, 'lyrics', event.target.value)}
                    placeholder="Optional. Required by Labelcaster for some stores."
                  />
                </div>
                <div className="ops-track__wide">
                  {assetField({
                    id: `tr-${index}-audio`,
                    kind: 'audio',
                    label: 'Track audio',
                    hint: 'Upload a WAV (44.1/48/96 kHz, 16/24-bit stereo) or paste a master link. WAV, MP3, FLAC, AIFF or M4A, up to 80 MB.',
                    url: track.audioUrl,
                    name: track.audioName ? `${track.audioName}` : '',
                    preview: 'audio',
                    accept: AUDIO_ACCEPT,
                    placeholder: 'Paste a link or upload the track file',
                    button: 'Upload track audio',
                    onUrl: (value) => setForm((current) => ({
                      ...current,
                      tracks: current.tracks.map((t, i) => (i === index ? { ...t, audioUrl: value, audioName: '' } : t)),
                    })),
                    onSaved: (url, name) => setForm((current) => ({
                      ...current,
                      tracks: current.tracks.map((t, i) => (i === index ? { ...t, audioUrl: url, audioName: name } : t)),
                    })),
                    onClear: () => setForm((current) => ({
                      ...current,
                      tracks: current.tracks.map((t, i) => (i === index ? { ...t, audioUrl: '', audioName: '' } : t)),
                    })),
                  })}
                </div>
              </div>
            </div>
          );
        })}
        <div className="ops-tracks__add">
          <button type="button" className="btn btn--ghost ops-add" onClick={addTrack}>
            <Plus aria-hidden="true" /> Add track
          </button>
        </div>
      </Section>

      <Section title="Cover art, audio & assets" icon={<ImageIcon aria-hidden="true" />}>
        <div className="ops-grid ops-grid--files">
          {assetField({
            id: 'dr-art',
            kind: 'art',
            label: 'Cover art',
            hint: 'Square JPG, PNG or WebP, 3000×3000 or more. Up to 12 MB.',
            url: form.artworkUrl,
            name: form.artworkName,
            preview: 'art',
            accept: IMAGE_ACCEPT,
            placeholder: 'Paste a cover art link or upload the image',
            button: 'Upload cover art',
            onUrl: (value) => setForm((current) => ({ ...current, artworkUrl: value, artworkName: '' })),
            onSaved: (url, name) => setForm((current) => ({ ...current, artworkUrl: url, artworkName: name })),
            onClear: () => setForm((current) => ({ ...current, artworkUrl: '', artworkName: '' })),
          })}
          {assetField({
            id: 'dr-audio',
            kind: 'audio',
            label: 'Master audio (single)',
            hint: 'Stereo WAV: 44.1/48/96 kHz, 16/24-bit. WAV, MP3, FLAC, AIFF or M4A, up to 80 MB.',
            url: form.audioUrl,
            name: form.audioName,
            preview: 'audio',
            accept: AUDIO_ACCEPT,
            placeholder: 'Paste a master audio link or upload the file',
            button: 'Upload master audio',
            onUrl: (value) => setForm((current) => ({ ...current, audioUrl: value, audioName: '' })),
            onSaved: (url, name) => setForm((current) => ({ ...current, audioUrl: url, audioName: name })),
            onClear: () => setForm((current) => ({ ...current, audioUrl: '', audioName: '' })),
          })}
          <div className="ops-span-all">
            {assetField({
              id: 'dr-assets',
              kind: 'assets',
              label: 'Extra assets',
              hint: 'Licenses, contracts or split sheets. PDF, ZIP, DOC, DOCX or TXT, up to 25 MB.',
              url: form.assetsUrl,
              name: form.assetsName,
              preview: 'none',
              accept: ASSET_ACCEPT,
              placeholder: 'Paste a link or upload a document',
              button: 'Upload extra assets',
              onUrl: (value) => setForm((current) => ({ ...current, assetsUrl: value, assetsName: '' })),
              onSaved: (url, name) => setForm((current) => ({ ...current, assetsUrl: url, assetsName: name })),
              onClear: () => setForm((current) => ({ ...current, assetsUrl: '', assetsName: '' })),
            })}
          </div>
          {field('dr-preview', 'Preview start (seconds)', 'previewStart', 'Optional', { type: 'number', min: 0, step: 1 })}
          {field('dr-splits', 'Royalty splits', 'splits', 'Name 50% · Name 50%')}
          <div className="field ops-span-all">
            <label className="label" htmlFor="dr-notes">Notes</label>
            <textarea
              id="dr-notes"
              className="input"
              rows={3}
              value={form.notes}
              onChange={(event) => set('notes', event.target.value)}
              placeholder="Splits, territories, links…"
            />
          </div>
        </div>
      </Section>

      {uploadError && (
        <p className="notice notice--err" role="alert">
          <AlertCircle aria-hidden="true" /> <span>{uploadError}</span>
        </p>
      )}

      <div className="ops-form__foot">
        <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn--solid" disabled={busy || Boolean(uploading)}>
          {busy ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
};

export const DistroPanel: React.FC<Props> = ({ distro, error, labels, scopeId, busy, run }) => {
  const [formOpen, setFormOpen] = useState(false);
  const [createForm, setCreateForm] = useState<DistroFormState>(() => emptyForm());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<DistroFormState | null>(null);
  const [connOpen, setConnOpen] = useState(false);
  const [conn, setConn] = useState({ baseUrl: '', apiKey: '', releasesPath: '/releases' });

  const editable = useMemo(() => labels.filter((label) => label.canEdit), [labels]);
  const baseUrl = distro?.baseUrl || '';
  const releasesPath = distro?.releasesPath || '/releases';
  useEffect(() => {
    setConn({ baseUrl, apiKey: '', releasesPath });
  }, [baseUrl, releasesPath]);

  const nameOf = (labelId: string) => labels.find((label) => label.id === labelId)?.name || 'Label';
  const accentOf = (labelId: string) => labels.find((label) => label.id === labelId)?.accent || 'var(--muted)';
  const canEditRow = (labelId: string) => Boolean(labels.find((label) => label.id === labelId)?.canEdit);
  const canAdminRow = (labelId: string) => Boolean(labels.find((label) => label.id === labelId)?.canAdmin);
  const rows = (distro?.releases || []).filter((row) => scopeId === 'all' || row.labelId === scopeId);
  const connExpanded = Boolean(distro?.canConfigure) && (!distro?.connected || connOpen);

  const saveConnection = async (event: React.FormEvent) => {
    event.preventDefault();
    await run(() => api('/api/distro/config', { method: 'PUT', body: conn }), 'Labelcaster connection saved.');
  };

  const disconnect = () => {
    if (!window.confirm('Disconnect Labelcaster? Queued releases stay on file.')) return;
    void run(() => api('/api/distro/config', { method: 'DELETE' }), 'Labelcaster disconnected.');
  };

  const openForm = () => {
    setEditingId(null);
    setEditForm(null);
    setCreateForm(emptyForm(scopeId !== 'all' ? scopeId : editable[0]?.id || ''));
    setFormOpen(true);
  };

  const createRelease = async (payload: DistroPayload) => {
    const saved = await run(() => api('/api/distro/releases', { method: 'POST', body: payload }), 'Release added to distribution.');
    if (saved) setFormOpen(false);
  };

  const startEdit = (row: DistroRelease) => {
    setFormOpen(false);
    setEditingId(row.id);
    setEditForm(fromRelease(row));
  };

  const stopEdit = () => {
    setEditingId(null);
    setEditForm(null);
  };

  const saveEdit = async (id: string, payload: DistroPayload) => {
    const saved = await run(() => api(`/api/distro/releases/${id}`, { method: 'PATCH', body: payload }), 'Distro release updated.');
    if (saved) stopEdit();
  };

  const patch = (id: string, body: object) =>
    void run(() => api(`/api/distro/releases/${id}`, { method: 'PATCH', body }), 'Distro release updated.');

  const remove = (row: DistroRelease) => {
    if (!window.confirm(`Delete “${row.title}” from distribution?`)) return;
    void run(() => api(`/api/distro/releases/${row.id}`, { method: 'DELETE' }), 'Distro release deleted.');
  };

  const push = (row: DistroRelease) =>
    void run(() => api(`/api/distro/releases/${row.id}/push`, { method: 'POST' }), `“${row.title}” sent to Labelcaster.`);

  return (
    <>
      <div className="ops-panel">
        <div className="ops-panel__head">
          <p className="ops-panel__title">
            <Link2 aria-hidden="true" /> Labelcaster connection
          </p>
          <div className="ops-panel__tools">
            {distro && (
              <span className={`ops-pill${distro.connected ? ' is-live' : ''}`}>
                <span className="ops-pill__dot" aria-hidden="true" />
                {distro.connected ? 'Connected' : 'Not connected'}
              </span>
            )}
            {distro?.connected && distro.canConfigure && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setConnOpen((value) => !value)}
                aria-expanded={connOpen}
              >
                <Settings2 aria-hidden="true" /> {connOpen ? 'Close' : 'Edit connection'}
              </button>
            )}
          </div>
        </div>
        <div className="ops-panel__body">
          {error && (
            <p className="notice notice--err" role="alert">
              <AlertCircle aria-hidden="true" /> <span>{error}</span>
            </p>
          )}
          {distro && !distro.connected && (!distro.canConfigure ? (
            <p className="notice" role="status">
              <span>
                Distribution is not connected yet. Ask a Cyntron admin to connect Labelcaster. The queue below still works.
              </span>
            </p>
          ) : (
            <p className="ops-hint ops-conn">
              Save the Labelcaster API URL and key here when you get them. Until then releases stay in the queue below.
              You can also set <code>LABELCASTER_API_URL</code> and <code>LABELCASTER_API_KEY</code> on Render.
            </p>
          ))}
          {distro?.connected && (
            <p className="ops-conn">
              Connected to <strong>{distro.baseUrl}</strong>
              {distro.keyHint ? <span>· key {distro.keyHint}</span> : null}
              {distro.source === 'env' ? <span>· from the Render environment</span> : null}
              <span>· use Send on a release to push it.</span>
            </p>
          )}
          {distro?.canConfigure && connExpanded && (
            <form className="ops-form ops-form--conn" onSubmit={saveConnection}>
              <div className="field">
                <label className="label" htmlFor="lc-url">API URL</label>
                <input
                  id="lc-url"
                  className="input"
                  value={conn.baseUrl}
                  onChange={(event) => setConn((value) => ({ ...value, baseUrl: event.target.value }))}
                  placeholder="https://api.labelcaster.com"
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="lc-key">API key</label>
                <input
                  id="lc-key"
                  type="password"
                  autoComplete="off"
                  className="input"
                  value={conn.apiKey}
                  onChange={(event) => setConn((value) => ({ ...value, apiKey: event.target.value }))}
                  placeholder={distro.keyHint ? `Saved (${distro.keyHint}) — leave blank to keep` : 'Paste the key'}
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="lc-path">Releases path</label>
                <input
                  id="lc-path"
                  className="input"
                  value={conn.releasesPath}
                  onChange={(event) => setConn((value) => ({ ...value, releasesPath: event.target.value }))}
                  placeholder="/releases"
                />
              </div>
              <div className="ops-form__foot">
                {distro.source === 'desk' && (
                  <button type="button" className="btn btn--ghost" onClick={disconnect} disabled={busy}>
                    Disconnect
                  </button>
                )}
                <button type="submit" className="btn btn--solid" disabled={busy}>
                  {busy ? 'Saving…' : 'Save connection'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <div className="ops-panel ops-panel--queue">
        <div className="ops-panel__head">
          <p className="ops-panel__title">
            <Send aria-hidden="true" /> Distribution queue
            <span className="ops-count">{rows.length}</span>
          </p>
          <div className="ops-panel__tools">
            {editable.length > 0 && !formOpen && (
              <button type="button" className="btn btn--accent btn--lg" onClick={openForm}>
                <Plus aria-hidden="true" /> New distro release
              </button>
            )}
          </div>
        </div>
        <div className="ops-panel__body ops-panel__body--queue">
          {formOpen && (
            <DistroForm
              key="create"
              heading="New distro release"
              initial={createForm}
              labels={editable}
              busy={busy}
              submitLabel="Add to queue"
              onSubmit={(payload) => void createRelease(payload)}
              onCancel={() => setFormOpen(false)}
            />
          )}
          {rows.length === 0 && !formOpen && (
            <p className="ops-empty">
              Nothing queued for distribution here yet. Add a release, then send it to Labelcaster once the connection is live.
            </p>
          )}
          {rows.map((row) => {
            const sendable = Boolean(distro?.connected) && canEditRow(row.labelId);
            const canEdit = canEditRow(row.labelId);
            const editing = editingId === row.id && editForm;
            const labelText = row.collab && row.collabLabel ? row.collabLabel : nameOf(row.labelId);
            const trackCount = Array.isArray(row.tracks) ? row.tracks.length : 0;
            const metaLine = [
              row.artistName || 'No artist set',
              row.featuredArtists ? `feat. ${row.featuredArtists}` : '',
              labelText,
              row.releaseDate || 'No date',
              row.isrc ? `ISRC ${row.isrc}` : '',
            ].filter(Boolean).join(' · ');
            const extraLine = [
              row.releaseType,
              trackCount ? `${trackCount} track${trackCount === 1 ? '' : 's'}` : '',
              row.genre,
              row.explicit ? 'Explicit' : '',
              row.upc ? `UPC ${row.upc}` : '',
              row.catalogNumber ? `Cat. ${row.catalogNumber}` : '',
              row.artworkUrl ? 'Art ✓' : '',
              row.audioUrl || trackCount ? 'Audio ✓' : '',
            ].filter(Boolean).join(' · ');
            return (
              <React.Fragment key={row.id}>
                <div className={`ops-row ops-row--distro${editing ? ' ops-row--editing' : ''}`}>
                  {row.artworkUrl ? (
                    <img className="ops-row__art" src={fileUrl(row.artworkUrl)} alt="" loading="lazy" decoding="async" />
                  ) : (
                    <span className="ops-art" style={{ background: accentOf(row.labelId) }} aria-hidden="true">
                      {row.title.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div className="ops-row__main">
                    <p className="ops-row__title">{row.title}</p>
                    <p className="ops-row__meta">{metaLine}</p>
                    {extraLine && <p className="ops-row__meta ops-row__meta--sub">{extraLine}</p>}
                  </div>
                  <select
                    className="input ops-row__ctl"
                    value={row.status}
                    onChange={(event) => patch(row.id, { status: event.target.value })}
                    aria-label={`Distro status for ${row.title}`}
                    disabled={busy || !canEdit}
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                  <div className="ops-row__acts">
                    {canEdit && (
                      <button
                        type="button"
                        className={`btn btn--ghost btn--sm${editing ? ' is-active' : ''}`}
                        onClick={() => (editing ? stopEdit() : startEdit(row))}
                        disabled={busy}
                        aria-label={editing ? `Close editor for ${row.title}` : `Edit ${row.title}`}
                        aria-expanded={Boolean(editing)}
                        title={editing ? 'Close editor' : 'Edit release'}
                      >
                        {editing ? <X aria-hidden="true" /> : <Pencil aria-hidden="true" />}
                        <span>{editing ? 'Close' : 'Edit'}</span>
                      </button>
                    )}
                    {row.externalUrl && /^https?:\/\//i.test(row.externalUrl) && (
                      <a
                        className="icon-btn"
                        href={row.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${row.title} in Labelcaster`}
                        title="Open in Labelcaster"
                      >
                        <Link2 aria-hidden="true" />
                      </a>
                    )}
                    <button
                      type="button"
                      className="btn btn--solid btn--sm"
                      onClick={() => push(row)}
                      disabled={busy || !sendable}
                      aria-label={`Send ${row.title} to Labelcaster`}
                      title={
                        distro?.connected
                          ? sendable
                            ? 'Send to Labelcaster'
                            : 'You cannot send releases of this label'
                          : 'Connect Labelcaster first'
                      }
                    >
                      <Send aria-hidden="true" />
                      <span>Send</span>
                    </button>
                    {canAdminRow(row.labelId) && (
                      <button
                        type="button"
                        className="icon-btn ops-row__del"
                        onClick={() => remove(row)}
                        disabled={busy}
                        aria-label={`Delete ${row.title}`}
                        title="Delete distro release"
                      >
                        <Trash2 aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
                {editing && editForm && (
                  <DistroForm
                    key={`edit-${row.id}`}
                    heading={`Edit “${row.title}”`}
                    initial={editForm}
                    labels={editable}
                    busy={busy}
                    submitLabel="Save changes"
                    onSubmit={(payload) => void saveEdit(row.id, payload)}
                    onCancel={stopEdit}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </>
  );
};
