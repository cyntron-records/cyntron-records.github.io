import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Link2, Pencil, Plus, Send, Trash2, X } from 'lucide-react';
import { api } from '../api';

export type DistroLabel = { id: string; name: string; accent: string; canEdit: boolean; canAdmin: boolean };
export type DistroRelease = {
  id: string; labelId: string; title: string; artistName: string; releaseDate: string;
  isrc: string; collab: boolean; collabLabel: string; status: string; externalId: string; externalUrl: string; notes: string;
  explicit: boolean; previewStart: number | null;
  releaseType: string; titleVersion: string; featuredArtists: string; genre: string; genreSecondary: string;
  metadataLanguage: string; audioLanguage: string; tags: string; originalReleaseDate: string; preOrderDate: string;
  upc: string; catalogNumber: string; writer: string; producer: string; performer: string; contributors: string;
  cLine: string; pLine: string; territories: string; targets: string; artworkUrl: string; audioUrl: string;
  assetsUrl: string; splits: string;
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

type DistroFormState = {
  labelId: string; title: string; artistName: string; releaseDate: string; isrc: string; notes: string;
  collab: boolean; collabLabel: string; explicit: boolean; previewStart: string;
  releaseType: string; titleVersion: string; featuredArtists: string; genre: string; genreSecondary: string;
  metadataLanguage: string; audioLanguage: string; tags: string; originalReleaseDate: string; preOrderDate: string;
  upc: string; catalogNumber: string; writer: string; producer: string; performer: string; contributors: string;
  cLine: string; pLine: string; territories: string; targets: string; artworkUrl: string; audioUrl: string;
  assetsUrl: string; splits: string;
};
type DistroPayload = Omit<DistroFormState, 'previewStart'> & { previewStart: string | number };

const STATUSES = ['Draft', 'Ready', 'Submitted', 'Live', 'Rejected'];
const RELEASE_TYPES = ['Single', 'EP', 'Album', 'Compilation', 'Mixtape'];
const LANGS = [
  'English', 'Spanish', 'French', 'German', 'Portuguese', 'Italian', 'Japanese', 'Korean',
  'Hindi', 'Arabic', 'No Linguistic Content', 'Instrumental',
];

const emptyForm = (labelId = ''): DistroFormState => ({
  labelId, title: '', artistName: '', releaseDate: '', isrc: '', notes: '',
  collab: false, collabLabel: '', explicit: false, previewStart: '',
  releaseType: 'Single', titleVersion: '', featuredArtists: '', genre: '', genreSecondary: '',
  metadataLanguage: 'English', audioLanguage: 'English', tags: '', originalReleaseDate: '', preOrderDate: '',
  upc: '', catalogNumber: '', writer: '', producer: '', performer: '', contributors: '',
  cLine: '', pLine: '', territories: 'Worldwide', targets: 'All available DSPs',
  artworkUrl: '', audioUrl: '', assetsUrl: '', splits: '',
});

const text = (value: unknown) => (typeof value === 'string' ? value : '');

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
});

type FormProps = {
  initial: DistroFormState;
  labels: DistroLabel[];
  busy: boolean;
  submitLabel: string;
  onSubmit: (payload: DistroPayload) => void;
  onCancel: () => void;
};

const DistroForm: React.FC<FormProps> = ({ initial, labels, busy, submitLabel, onSubmit, onCancel }) => {
  const [form, setForm] = useState(initial);
  const set = <K extends keyof DistroFormState>(key: K, value: DistroFormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const raw = form.previewStart.trim();
    onSubmit({ ...form, previewStart: raw === '' ? '' : Number(raw) });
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

  return (
    <form className="ops-form ops-form--distro" onSubmit={handleSubmit}>
      <datalist id="lc-langs">
        {LANGS.map((lang) => <option key={lang} value={lang} />)}
      </datalist>

      <fieldset className="ops-fieldset">
        <legend className="ops-legend">Release</legend>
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
      </fieldset>

      <fieldset className="ops-fieldset">
        <legend className="ops-legend">Dates &amp; identifiers</legend>
        {field('dr-date', 'Release date', 'releaseDate', '', { type: 'date' })}
        {field('dr-orig-date', 'Original release date', 'originalReleaseDate', '', { type: 'date' })}
        {field('dr-preorder', 'Pre-order date', 'preOrderDate', '', { type: 'date' })}
        {field('dr-upc', 'UPC', 'upc', 'Leave blank to let Labelcaster assign')}
        {field('dr-cat', 'Catalog number', 'catalogNumber', 'Optional')}
        {field('dr-isrc', 'ISRC', 'isrc', 'Leave blank to let Labelcaster assign')}
      </fieldset>

      <fieldset className="ops-fieldset">
        <legend className="ops-legend">Credits &amp; rights</legend>
        {field('dr-writer', 'Writers / composers', 'writer', 'Name, or names separated by commas')}
        {field('dr-producer', 'Producer(s)', 'producer', 'Required by Labelcaster')}
        {field('dr-performer', 'Performers', 'performer', 'Vocals, instruments…')}
        {field('dr-contributors', 'Additional contributors', 'contributors', 'Engineer, mixer, etc.')}
        {field('dr-cline', 'C-Line (©)', 'cLine', '© 2026 Artist or label')}
        {field('dr-pline', 'P-Line (℗)', 'pLine', '℗ 2026 Label name')}
      </fieldset>

      <fieldset className="ops-fieldset">
        <legend className="ops-legend">Availability</legend>
        {field('dr-territories', 'Territories', 'territories', 'Worldwide')}
        {field('dr-targets', 'Targets (DSPs)', 'targets', 'All available DSPs')}
      </fieldset>

      <fieldset className="ops-fieldset">
        <legend className="ops-legend">Assets, contract &amp; notes</legend>
        {field('dr-art', 'Cover art link', 'artworkUrl', 'Square PNG or JPG, 3000×3000 or more', { type: 'url' })}
        {field('dr-audio', 'Master audio link', 'audioUrl', 'Stereo WAV: 44.1/48/96 kHz, 16/24-bit', { type: 'url' })}
        {field('dr-preview', 'Preview start (seconds)', 'previewStart', 'Optional', { type: 'number', min: 0, step: 1 })}
        {field('dr-assets', 'Extra assets link', 'assetsUrl', 'Licenses or contracts, optional', { type: 'url' })}
        {field('dr-splits', 'Royalty splits', 'splits', 'Name 50% · Name 50%')}
        {field('dr-notes', 'Notes', 'notes', 'Splits, territories, links…')}
      </fieldset>

      <div className="ops-form__foot">
        <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn--solid" disabled={busy}>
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
          <span className="chip">{distro?.connected ? 'Connected' : 'Not connected'}</span>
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
            <div className="ops-panel__pad">
              <p className="ops-hint">
                Save the Labelcaster API URL and key here when you get them. Until then releases stay in the queue below.
                You can also set <code>LABELCASTER_API_URL</code> and <code>LABELCASTER_API_KEY</code> on Render.
              </p>
            </div>
          ))}
          {distro?.connected && (
            <div className="ops-panel__pad">
              <p className="ops-hint">
                Connected to <strong>{distro.baseUrl}</strong>
                {distro.keyHint ? ` · key ${distro.keyHint}` : ''}
                {distro.source === 'env' ? ' · from the Render environment' : ''}. Use the send button on a release to push it.
              </p>
            </div>
          )}
          {distro?.canConfigure && (
            <form className="ops-form" onSubmit={saveConnection}>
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

      <div className="ops-panel">
        <div className="ops-panel__head">
          <p className="ops-panel__title">
            <Send aria-hidden="true" /> Distribution queue
          </p>
          <div className="ops-panel__tools">
            {editable.length > 0 && !formOpen && (
              <button type="button" className="btn btn--accent" onClick={openForm}>
                <Plus aria-hidden="true" /> New distro release
              </button>
            )}
          </div>
        </div>
        <div className="ops-panel__body">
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
            const metaLine = [
              row.artistName || 'No artist set',
              row.featuredArtists ? `feat. ${row.featuredArtists}` : '',
              labelText,
              row.releaseDate || 'No date',
              row.isrc ? `ISRC ${row.isrc}` : '',
            ].filter(Boolean).join(' · ');
            const extraLine = [
              row.releaseType,
              row.genre,
              row.explicit ? 'Explicit' : '',
              row.upc ? `UPC ${row.upc}` : '',
              row.catalogNumber ? `Cat. ${row.catalogNumber}` : '',
            ].filter(Boolean).join(' · ');
            return (
              <React.Fragment key={row.id}>
                <div className={`ops-row ops-row--distro${editing ? ' ops-row--editing' : ''}`}>
                  <span className="ops-art" style={{ background: accentOf(row.labelId) }} aria-hidden="true">
                    {row.title.charAt(0).toUpperCase()}
                  </span>
                  <div className="ops-row__main">
                    <p className="ops-row__title">{row.title}</p>
                    <p className="ops-row__meta">{metaLine}</p>
                    {extraLine && <p className="ops-row__meta">{extraLine}</p>}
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
                        className={`icon-btn${editing ? ' is-active' : ''}`}
                        onClick={() => (editing ? stopEdit() : startEdit(row))}
                        disabled={busy}
                        aria-label={editing ? `Close editor for ${row.title}` : `Edit ${row.title}`}
                        aria-expanded={Boolean(editing)}
                        title={editing ? 'Close editor' : 'Edit release'}
                      >
                        {editing ? <X aria-hidden="true" /> : <Pencil aria-hidden="true" />}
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
                      className="icon-btn"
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
          {formOpen && (
            <DistroForm
              key="create"
              initial={createForm}
              labels={editable}
              busy={busy}
              submitLabel="Add to queue"
              onSubmit={(payload) => void createRelease(payload)}
              onCancel={() => setFormOpen(false)}
            />
          )}
        </div>
      </div>
    </>
  );
};
