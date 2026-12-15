import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Link2, Plus, Send, Trash2 } from 'lucide-react';
import { api } from '../api';

export type DistroLabel = { id: string; name: string; accent: string; canEdit: boolean; canAdmin: boolean };
export type DistroRelease = {
  id: string; labelId: string; title: string; artistName: string; releaseDate: string;
  isrc: string; status: string; externalId: string; externalUrl: string; notes: string;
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

const STATUSES = ['Draft', 'Ready', 'Submitted', 'Live', 'Rejected'];
const emptyRelease = { labelId: '', title: '', artistName: '', releaseDate: '', isrc: '', notes: '' };

export const DistroPanel: React.FC<Props> = ({ distro, error, labels, scopeId, busy, run }) => {
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyRelease);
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
    setForm({ ...emptyRelease, labelId: scopeId !== 'all' ? scopeId : editable[0]?.id || '' });
    setFormOpen(true);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const saved = await run(() => api('/api/distro/releases', { method: 'POST', body: form }), 'Release added to distribution.');
    if (saved) setFormOpen(false);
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
            return (
              <div className="ops-row ops-row--distro" key={row.id}>
                <span className="ops-art" style={{ background: accentOf(row.labelId) }} aria-hidden="true">
                  {row.title.charAt(0).toUpperCase()}
                </span>
                <div className="ops-row__main">
                  <p className="ops-row__title">{row.title}</p>
                  <p className="ops-row__meta">
                    {[row.artistName || 'No artist set', nameOf(row.labelId), row.releaseDate || 'No date', row.isrc ? `ISRC ${row.isrc}` : '']
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <select
                  className="input ops-row__ctl"
                  value={row.status}
                  onChange={(event) => patch(row.id, { status: event.target.value })}
                  aria-label={`Distro status for ${row.title}`}
                  disabled={busy || !canEditRow(row.labelId)}
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
                <div className="ops-row__acts">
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
            );
          })}
          {formOpen && (
            <form className="ops-form" onSubmit={submit}>
              <div className="field">
                <label className="label" htmlFor="dr-label">Label</label>
                <select
                  id="dr-label"
                  className="input"
                  value={form.labelId}
                  onChange={(event) => setForm((value) => ({ ...value, labelId: event.target.value }))}
                  required
                >
                  {editable.map((label) => (
                    <option key={label.id} value={label.id}>{label.name}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="dr-title">Title</label>
                <input
                  id="dr-title"
                  className="input"
                  value={form.title}
                  onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))}
                  placeholder="Track or EP name"
                  required
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="dr-artist">Artist</label>
                <input
                  id="dr-artist"
                  className="input"
                  value={form.artistName}
                  onChange={(event) => setForm((value) => ({ ...value, artistName: event.target.value }))}
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="dr-date">Release date</label>
                <input
                  id="dr-date"
                  type="date"
                  className="input"
                  value={form.releaseDate}
                  onChange={(event) => setForm((value) => ({ ...value, releaseDate: event.target.value }))}
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="dr-isrc">ISRC</label>
                <input
                  id="dr-isrc"
                  className="input"
                  value={form.isrc}
                  onChange={(event) => setForm((value) => ({ ...value, isrc: event.target.value }))}
                  placeholder="Optional"
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="dr-notes">Notes</label>
                <input
                  id="dr-notes"
                  className="input"
                  value={form.notes}
                  onChange={(event) => setForm((value) => ({ ...value, notes: event.target.value }))}
                  placeholder="Splits, territories, links…"
                />
              </div>
              <div className="ops-form__foot">
                <button type="button" className="btn btn--ghost" onClick={() => setFormOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn--solid" disabled={busy}>
                  {busy ? 'Saving…' : 'Add to queue'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </>
  );
};
