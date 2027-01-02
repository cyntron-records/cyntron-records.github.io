import React, { useState } from 'react';
import {
  AlertCircle, ArrowDown, ArrowUp, CalendarDays, Disc, Globe2, Image as ImageIcon, ListMusic,
  Music, Plus, Trash2, Upload, Users, X,
} from 'lucide-react';
import { apiUpload, fileUrl } from '../api';

export type DistroLabel = { id: string; name: string; accent: string; canEdit: boolean; canAdmin: boolean };
export type DistroTrack = {
  title: string; titleVersion: string; artists: string; featuredArtists: string; isrc: string;
  explicit: boolean; genre: string; language: string; previewStart: number | null;
  writer: string; producer: string; lyrics: string; audioUrl: string; audioName: string;
};
export type DistroRelease = {
  id: string; labelId: string; title: string; artistName: string; releaseDate: string;
  isrc: string; collab: boolean; collabLabel: string; status: string; externalId: string; externalUrl: string; externalError?: string; notes: string;
  explicit: boolean; previewStart: number | null;
  releaseType: string; titleVersion: string; featuredArtists: string; genre: string; genreSecondary: string;
  metadataLanguage: string; audioLanguage: string; tags: string; originalReleaseDate: string; preOrderDate: string;
  upc: string; catalogNumber: string; writer: string; producer: string; performer: string; contributors: string;
  cLine: string; pLine: string; territories: string; targets: string; artworkUrl: string; audioUrl: string;
  assetsUrl: string; splits: string; tracks: DistroTrack[];
  artworkName: string; audioName: string; assetsName: string; updatedAt: string;
};
export type DistroProvider = {
  id: string; name: string; implemented: boolean; fields: string[]; note: string; configured?: boolean;
};
export type DistroLabelState = {
  labelId: string; labelSlug: string; distributor: string; distributorName: string; implemented: boolean;
  connected: boolean; state: 'connected' | 'not_connected'; note: string; source: string;
  baseUrl: string; keyHint: string; accountId: string; releasesPath: string; canConfigure: boolean;
};
export type DistroShared = {
  connected: boolean; source: string; baseUrl: string; keyHint: string; releasesPath: string; canConfigure: boolean;
};
export type DistroState = {
  providers: DistroProvider[]; labels: DistroLabelState[]; shared: DistroShared; releases: DistroRelease[];
};

type TrackForm = Omit<DistroTrack, 'previewStart'> & { previewStart: string };
export type DistroFormState = {
  labelId: string; title: string; artistName: string; releaseDate: string; isrc: string; notes: string;
  collab: boolean; collabLabel: string; explicit: boolean; previewStart: string;
  releaseType: string; titleVersion: string; featuredArtists: string; genre: string; genreSecondary: string;
  metadataLanguage: string; audioLanguage: string; tags: string; originalReleaseDate: string; preOrderDate: string;
  upc: string; catalogNumber: string; writer: string; producer: string; performer: string; contributors: string;
  cLine: string; pLine: string; territories: string; targets: string; artworkUrl: string; audioUrl: string;
  assetsUrl: string; splits: string; tracks: TrackForm[];
  artworkName: string; audioName: string; assetsName: string;
};
export type DistroPayload = Omit<DistroFormState, 'previewStart' | 'tracks'> & {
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

export const emptyForm = (labelId = ''): DistroFormState => ({
  labelId, title: '', artistName: '', releaseDate: '', isrc: '', notes: '',
  collab: false, collabLabel: '', explicit: false, previewStart: '',
  releaseType: 'Single', titleVersion: '', featuredArtists: '', genre: '', genreSecondary: '',
  metadataLanguage: 'English', audioLanguage: 'English', tags: '', originalReleaseDate: '', preOrderDate: '',
  upc: '', catalogNumber: '', writer: '', producer: '', performer: '', contributors: '',
  cLine: '', pLine: '', territories: 'Worldwide', targets: 'All available DSPs',
  artworkUrl: '', audioUrl: '', assetsUrl: '', splits: '', tracks: [],
  artworkName: '', audioName: '', assetsName: '',
});

export const fromRelease = (row: DistroRelease): DistroFormState => ({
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
  distributorName?: string;
  onSubmit: (payload: DistroPayload) => void;
  onCancel: () => void;
};

export const DistroForm: React.FC<FormProps> = ({ heading, initial, labels, busy, submitLabel, onSubmit, onCancel, distributorName = 'Labelcaster' }) => {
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
    ['isrc', 'ISRC', `Leave blank to let ${distributorName} assign`],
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
          <p className="distro-form__eyebrow">Distribution · {distributorName}</p>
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
          {field('dr-upc', 'UPC', 'upc', `Leave blank to let ${distributorName} assign`)}
          {field('dr-cat', 'Catalog number', 'catalogNumber', 'Optional')}
          {field('dr-isrc', 'ISRC', 'isrc', `Leave blank to let ${distributorName} assign`)}
        </div>
      </Section>

      <Section title="Credits & rights" icon={<Users aria-hidden="true" />}>
        <div className="ops-grid">
          {field('dr-writer', 'Writers / composers', 'writer', 'Name, or names separated by commas')}
          {field('dr-producer', 'Producer(s)', 'producer', `Required by ${distributorName}`)}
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
                    placeholder={`Optional. Required by ${distributorName} for some stores.`}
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
