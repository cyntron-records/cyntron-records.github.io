import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle, ArrowUpRight, Building2, CheckCircle2, ChevronRight, Disc3, Layers, Link2, Pencil, Plus, RotateCw, Send, Settings2, Trash2, Truck,
} from 'lucide-react';
import { api, fileUrl } from '../api';
import {
  DistroForm, emptyForm, fromRelease,
  type DistroLabel, type DistroLabelState, type DistroPayload, type DistroProvider, type DistroRelease, type DistroShared,
} from './DistroPanel';
import { VastWorkspace } from './vast/VastWorkspace';

const STATUSES = ['Draft', 'Ready', 'Submitted', 'Live', 'Rejected'];
const KIND_LABEL: Record<string, string> = { parent: 'Parent label', label: 'Label', sublabel: 'Sublabel' };

export type LabelInfo = {
  id: string; slug: string; name: string; kind: string; accent: string;
  canEdit: boolean; canAdmin: boolean;
};
type RunFn = (action: () => Promise<unknown>, message: string) => Promise<boolean>;

const labelMark = (name: string) => {
  const letters = (name || '').replace(/\brecords\b/gi, '').replace(/[^a-z0-9]/gi, '');
  return (letters.slice(0, 2) || '?').toUpperCase();
};
const statusClass = (status: string) => `dlp-chip dlp-chip--${STATUSES.includes(status) ? status.toLowerCase() : 'draft'}`;
const whenText = (value?: string) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};
const accentStyle = (accent: string) => ({ '--dlp-accent': accent || 'var(--accent)' } as React.CSSProperties);

type LabelPageProps = {
  label: LabelInfo;
  state?: DistroLabelState;
  providers: DistroProvider[];
  releases: DistroRelease[];
  busy: boolean;
  run: RunFn;
};

/** One label's own distribution page: distributor + connection state, counters, release list and details panel. */
export const DistroLabelPage: React.FC<LabelPageProps> = ({ label, state, providers, releases, busy, run }) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [connOpen, setConnOpen] = useState(false);
  const detailsRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const providerList = useMemo<DistroProvider[]>(
    () => (providers.length
      ? providers
      : [{ id: 'labelcaster', name: 'Labelcaster', implemented: true, fields: ['baseUrl', 'apiKey', 'releasesPath'], note: '' }]),
    [providers],
  );
  const distributorId = state?.distributor || 'labelcaster';
  const distributorName = state?.distributorName || providerList.find((p) => p.id === distributorId)?.name || 'Distributor';
  const connected = Boolean(state?.connected);
  const canConfigure = Boolean(state?.canConfigure);
  const canEdit = Boolean(label.canEdit);
  const canAdmin = Boolean(label.canAdmin);
  const formLabels: DistroLabel[] = useMemo(
    () => [{ id: label.id, name: label.name, accent: label.accent, canEdit: label.canEdit, canAdmin: label.canAdmin }],
    [label],
  );

  const hasOwnSettings = state?.source === 'label';
  const [distributor, setDistributor] = useState(distributorId);
  const [conn, setConn] = useState({ baseUrl: '', apiKey: '', accountId: '', releasesPath: '' });
  useEffect(() => {
    setDistributor(distributorId);
    // Only a label's own saved settings go in the form; shared and env connections stay out of it.
    setConn({
      baseUrl: hasOwnSettings ? state?.baseUrl || '' : '', apiKey: '',
      accountId: hasOwnSettings ? state?.accountId || '' : '',
      releasesPath: hasOwnSettings ? state?.releasesPath || '' : '',
    });
  }, [state?.labelId, distributorId, state?.baseUrl, state?.accountId, state?.releasesPath, hasOwnSettings]);

  useEffect(() => {
    setSelectedId(null);
    setCreateOpen(false);
    setEditingId(null);
    setConnOpen(false);
  }, [label.id]);

  useEffect(() => {
    setSelectedId((current) => (current && releases.some((row) => row.id === current) ? current : null));
    setEditingId((current) => (current && releases.some((row) => row.id === current) ? current : null));
  }, [releases]);

  const counts = useMemo(() => ({
    total: releases.length,
    live: releases.filter((row) => row.status === 'Live').length,
    progress: releases.filter((row) => row.status === 'Ready' || row.status === 'Submitted').length,
    drafts: releases.filter((row) => row.status === 'Draft').length,
  }), [releases]);

  const selected = releases.find((row) => row.id === selectedId) || null;
  const selectedProvider = providerList.find((p) => p.id === distributor) || providerList[0];
  const uses = (field: string) => Boolean(selectedProvider?.fields?.includes(field));
  const showForm = canConfigure && (connOpen || distributorId === 'vast' || !connected);
  const savingDistributor = distributor !== distributorId;
  // A label's own releases path only applies with its own API URL; empty URL means the shared connection.
  const ownUrl = Boolean(conn.baseUrl.trim());

  const narrow = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 959px)').matches;

  // On phones the details panel sits below the release list, so bring it into view after a pick.
  const selectRelease = (row: DistroRelease) => {
    setSelectedId(row.id);
    if (editingId && editingId !== row.id) setEditingId(null);
    if (narrow()) detailsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const openCreate = () => {
    setEditingId(null);
    setCreateOpen(true);
  };
  const startEdit = (row: DistroRelease) => {
    setCreateOpen(false);
    setEditingId(row.id);
  };

  // The create / edit form mounts above the list; bring it into view on phones.
  useEffect(() => {
    if (!createOpen && !editingId) return;
    if (narrow()) formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [createOpen, editingId]);

  const changeDistributor = (next: string) => {
    setDistributor(next);
    // The server clears the saved fields when the distributor changes, so start the form clean.
    setConn({ baseUrl: '', apiKey: '', accountId: '', releasesPath: '' });
  };

  const saveConnection = async (event: React.FormEvent) => {
    event.preventDefault();
    const ok = await run(
      () => api(`/api/distro/labels/${label.id}/config`, {
        method: 'PUT',
        body: { distributor, baseUrl: conn.baseUrl, apiKey: conn.apiKey, accountId: conn.accountId, releasesPath: conn.releasesPath },
      }),
      `${selectedProvider?.name || distributor} settings saved for ${label.name}.`,
    );
    if (ok) setConnOpen(false);
  };

  const createRelease = async (payload: DistroPayload) => {
    const createdRef: { current: DistroRelease | null } = { current: null };
    const saved = await run(async () => {
      createdRef.current = await api<DistroRelease>('/api/distro/releases', { method: 'POST', body: payload });
    }, 'Release added to distribution.');
    if (saved) {
      setCreateOpen(false);
      if (createdRef.current?.id) setSelectedId(createdRef.current.id);
    }
  };
  const saveEdit = async (id: string, payload: DistroPayload) => {
    const saved = await run(() => api(`/api/distro/releases/${id}`, { method: 'PATCH', body: payload }), 'Distro release updated.');
    if (saved) setEditingId(null);
  };
  const patchStatus = (row: DistroRelease, status: string) =>
    void run(() => api(`/api/distro/releases/${row.id}`, { method: 'PATCH', body: { status } }), `${row.title} marked ${status}.`);
  const push = (row: DistroRelease) =>
    void run(() => api(`/api/distro/releases/${row.id}/push`, { method: 'POST' }), `${row.title} sent to ${distributorName}.`);
  const remove = (row: DistroRelease) => {
    if (!window.confirm(`Delete “${row.title}” from distribution?`)) return;
    void run(() => api(`/api/distro/releases/${row.id}`, { method: 'DELETE' }), 'Distro release deleted.');
  };

  const fact = (title: string, value: string) => (
    <div className="dlp-fact">
      <dt>{title}</dt>
      <dd>{value}</dd>
    </div>
  );

  const editing = editingId ? releases.find((row) => row.id === editingId) || null : null;

  return (
    <div className="dlp" style={accentStyle(label.accent)}>
      <header className="dlp-hero">
        <div className="dlp-hero__main">
          <span className="dlp-mark" aria-hidden="true">{labelMark(label.name)}</span>
          <div className="dlp-hero__text">
            <p className="dlp-eyebrow">Distribution</p>
            <h1 className="dlp-title">{label.name}</h1>
            <div className="dlp-badges">
                <span className="dlp-dist"><Truck aria-hidden="true" /> {distributorName}</span>
                <span className={`ops-pill${connected ? ' is-live' : ''}`}>
                  <span className="ops-pill__dot" aria-hidden="true" />
                  {connected ? 'Connected' : 'Not connected'}
                </span>
              {state?.source === 'shared' && <span className="dlp-source">Shared connection</span>}
              {state?.source === 'env' && <span className="dlp-source">Render environment</span>}
              {state?.source === 'label' && !connected && (distributorId === 'vast' || state?.baseUrl) && <span className="dlp-source">Settings saved</span>}
            </div>
          </div>
        </div>
        <dl className="dlp-counters" aria-label={`${label.name} distribution counters`}>
          <div><dt>Releases</dt><dd>{counts.total}</dd></div>
          <div><dt>Live</dt><dd>{counts.live}</dd></div>
          <div><dt>In progress</dt><dd>{counts.progress}</dd></div>
          <div><dt>Drafts</dt><dd>{counts.drafts}</dd></div>
        </dl>
      </header>

      <section className="dlp-panel dlp-conn-card" aria-label="Distributor connection">
        <div className="dlp-conn-card__head">
          <div>
            <p className="dlp-label">Distributor</p>
            <p className="dlp-conn-card__name">
              <Truck aria-hidden="true" /> {distributorName}
              <span className={`ops-pill${connected ? ' is-live' : ''}`}>
                <span className="ops-pill__dot" aria-hidden="true" />
                {connected ? 'Connected' : 'Not connected'}
              </span>
            </p>
            <p className="dlp-note">{state?.note || 'No distributor state is saved for this label yet.'}</p>
          </div>
          <div className="dlp-conn-card__tools">
            {state?.baseUrl && (
              <span className="dlp-conn-url">
                {state.baseUrl}
                {state.keyHint ? ` · key ${state.keyHint}` : ''}
                {distributorId === 'vast' && state.accountId ? ` · account ${state.accountId}` : ''}
              </span>
            )}
            {canConfigure && connected && distributorId !== 'vast' && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setConnOpen((value) => !value)}
                aria-expanded={showForm}
              >
                <Settings2 aria-hidden="true" /> {connOpen ? 'Close settings' : 'Connection settings'}
              </button>
            )}
          </div>
        </div>
        {!canConfigure && !connected && (
          <p className="dlp-note">Ask an admin of this label to connect {distributorName}. Until then, releases stay in the list and sending is off.</p>
        )}
        {showForm && (
          <form className="dlp-conn-form" onSubmit={saveConnection}>
            <div className="dlp-conn-grid">
              <div className="field">
                <label className="label" htmlFor="dlp-distributor">Distributor</label>
                <select
                  id="dlp-distributor"
                  className="input"
                  value={distributor}
                  onChange={(event) => changeDistributor(event.target.value)}
                  disabled={busy}
                >
                  {providerList.map((provider) => (
                    <option key={provider.id} value={provider.id}>
                      {provider.name}{
                        !provider.implemented
                          ? ' (not connected yet)'
                          : provider.id === 'sailboat' && provider.configured === false
                            ? ' (not configured)'
                            : ''
                      }
                    </option>
                  ))}
                </select>
              </div>
              {uses('baseUrl') && (
                <div className="field">
                  <label className="label" htmlFor="dlp-base">{selectedProvider?.name} base URL</label>
                  <input
                    id="dlp-base"
                    className="input"
                    inputMode="url"
                    value={conn.baseUrl}
                    onChange={(event) => setConn((value) => ({ ...value, baseUrl: event.target.value }))}
                    placeholder={distributor === 'labelcaster' ? 'https://api.labelcaster.com (or leave empty for the shared connection)' : 'Paste the base URL from Vast'}
                    disabled={busy}
                  />
                </div>
              )}
              {uses('apiKey') && (
                <div className="field">
                  <label className="label" htmlFor="dlp-key">API key</label>
                  <input
                    id="dlp-key"
                    type="password"
                    autoComplete="off"
                    className="input"
                    value={conn.apiKey}
                    onChange={(event) => setConn((value) => ({ ...value, apiKey: event.target.value }))}
                    placeholder={
                      state?.keyHint && hasOwnSettings && !savingDistributor
                        ? `Saved (${state.keyHint}) — leave blank to keep`
                        : distributor === 'vast' ? 'Paste the Vast key or token' : 'Paste the key'
                    }
                    disabled={busy}
                  />
                </div>
              )}
              {uses('accountId') && (
                <div className="field">
                  <label className="label" htmlFor="dlp-account">Account ID</label>
                  <input
                    id="dlp-account"
                    className="input"
                    value={conn.accountId}
                    onChange={(event) => setConn((value) => ({ ...value, accountId: event.target.value }))}
                    placeholder="Vast account ID"
                    disabled={busy}
                  />
                </div>
              )}
              {uses('releasesPath') && ownUrl && (
                <div className="field">
                  <label className="label" htmlFor="dlp-path">Releases path</label>
                  <input
                    id="dlp-path"
                    className="input"
                    value={conn.releasesPath}
                    onChange={(event) => setConn((value) => ({ ...value, releasesPath: event.target.value }))}
                    placeholder="/releases"
                    disabled={busy}
                  />
                </div>
              )}
            </div>
            {selectedProvider?.note && <p className="ops-hint dlp-conn-hint">{selectedProvider.note}</p>}
            {savingDistributor && (
              <p className="ops-hint dlp-conn-hint">Saving a new distributor clears the saved connection fields for this label.</p>
            )}
            <div className="dlp-conn-foot">
              <button type="submit" className="btn btn--solid btn--sm" disabled={busy}>
                {busy ? 'Saving…' : 'Save connection'}
              </button>
              {connOpen && (
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConnOpen(false)} disabled={busy}>
                  Cancel
                </button>
              )}
            </div>
          </form>
        )}
      </section>

      {createOpen && (
        <div className="dlp-form-card" ref={formRef}>
          <DistroForm
            key={`new-${label.id}`}
            heading={`New release · ${label.name}`}
            distributorName={distributorName}
            initial={emptyForm(label.id)}
            labels={formLabels}
            busy={busy}
            submitLabel="Add to distribution"
            onSubmit={(payload) => void createRelease(payload)}
            onCancel={() => setCreateOpen(false)}
          />
        </div>
      )}
      {editing && (
        <div className="dlp-form-card" ref={formRef}>
          <DistroForm
            key={`edit-${editing.id}`}
            heading={`Edit “${editing.title}”`}
            distributorName={distributorName}
            initial={fromRelease(editing)}
            labels={formLabels}
            busy={busy}
            submitLabel="Save changes"
            onSubmit={(payload) => void saveEdit(editing.id, payload)}
            onCancel={() => setEditingId(null)}
          />
        </div>
      )}

      <div className="dlp-grid">
        <section className="dlp-panel dlp-list" aria-label={`${label.name} distribution releases`}>
          <div className="dlp-panel__head">
            <p className="dlp-panel__title">
              <Disc3 aria-hidden="true" /> Releases
              <span className="ops-count">{releases.length}</span>
            </p>
            {canEdit && !createOpen && (
              <button type="button" className="btn btn--accent btn--sm" onClick={openCreate} disabled={busy}>
                <Plus aria-hidden="true" /> New release
              </button>
            )}
          </div>
          {releases.length === 0 ? (
            <p className="ops-empty">
              Nothing in distribution for {label.name} yet.{canEdit ? ' Add the first release to get started.' : ''}
            </p>
          ) : (
            <ul className="dlp-rows">
              {releases.map((row) => {
                const isSelected = selectedId === row.id;
                const trackCount = Array.isArray(row.tracks) ? row.tracks.length : 0;
                const meta = [
                  row.artistName || 'No artist set',
                  row.releaseDate || 'No date',
                  row.releaseType || '',
                  trackCount ? `${trackCount} track${trackCount === 1 ? '' : 's'}` : '',
                ].filter(Boolean).join(' · ');
                return (
                  <li key={row.id}>
                    <button
                      type="button"
                      className={`dlp-row${isSelected ? ' is-selected' : ''}`}
                      onClick={() => selectRelease(row)}
                      aria-pressed={isSelected}
                      aria-controls="dlp-details"
                    >
                      {row.artworkUrl ? (
                        <img className="dlp-row__art" src={fileUrl(row.artworkUrl)} alt="" loading="lazy" decoding="async" />
                      ) : (
                        <span className="dlp-row__art dlp-row__art--letter" aria-hidden="true">{row.title.charAt(0).toUpperCase()}</span>
                      )}
                      <span className="dlp-row__main">
                        <span className="dlp-row__title">{row.title}</span>
                        <span className="dlp-row__meta">{meta}</span>
                      </span>
                      {distributorId === 'sailboat' && (row.externalId || row.externalUrl) && !row.externalError && (
                        <span className="dlp-sent-chip">Sent to Sailboat</span>
                      )}
                      {distributorId === 'sailboat' && row.externalError && (
                        <span className="dlp-sent-chip dlp-sent-chip--err">Sailboat send failed</span>
                      )}
                      <span className={statusClass(row.status)}>{row.status}</span>
                      <ChevronRight className="dlp-row__arrow" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <aside className="dlp-panel dlp-details" id="dlp-details" ref={detailsRef} aria-live="polite">
          {!selected ? (
            <div className="dlp-details__empty">
              <Layers aria-hidden="true" />
              <p><strong>Release details</strong></p>
              <p>Pick a release from the list to see its distributor status, details and actions.</p>
            </div>
          ) : (
            <>
              <div className="dlp-details__head">
                <div className="dlp-details__title-row">
                  <div>
                    <p className="dlp-label">Release details</p>
                    <h2 className="dlp-details__title">{selected.title}</h2>
                    {selected.titleVersion ? <p className="dlp-row__meta">{selected.titleVersion}</p> : null}
                  </div>
                  <span className={statusClass(selected.status)}>{selected.status}</span>
                </div>
                <div className="dlp-actions">
                  <div className="field dlp-status-field">
                    <label className="label" htmlFor="dlp-status">Distributor status</label>
                    <select
                      id="dlp-status"
                      className="input"
                      value={selected.status}
                      onChange={(event) => patchStatus(selected, event.target.value)}
                      disabled={busy || !canEdit}
                    >
                      {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                  </div>
                  <div className="dlp-buttons">
                    {canEdit && (
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => startEdit(selected)} disabled={busy}>
                        <Pencil aria-hidden="true" /> Edit
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn--solid btn--sm"
                      onClick={() => push(selected)}
                      disabled={busy || !canEdit || !connected}
                      title={
                        !connected
                          ? `${distributorName} is not connected for this label yet`
                          : !canEdit
                            ? 'You can view this label but not send its releases'
                            : `Send to ${distributorName}`
                      }
                    >
                      <Send aria-hidden="true" /> Send to {distributorName}
                    </button>
                    {selected.externalUrl && /^https?:\/\//i.test(selected.externalUrl) && !(distributorId === 'sailboat' && selected.externalError) && (
                      <a className="btn btn--ghost btn--sm" href={selected.externalUrl} target="_blank" rel="noopener noreferrer">
                        <Link2 aria-hidden="true" /> Open in {distributorName}
                      </a>
                    )}
                    {canAdmin && (
                      <button
                        type="button"
                        className="icon-btn ops-row__del"
                        onClick={() => remove(selected)}
                        disabled={busy}
                        aria-label={`Delete ${selected.title}`}
                        title="Delete distro release"
                      >
                        <Trash2 aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
                {!connected && (
                  <p className="dlp-inline-note">
                    <AlertCircle aria-hidden="true" />
                    <span>
                      {distributorId === 'sailboat'
                        ? (state?.note || 'Sailboat is not configured yet. Set SAILBOAT_API_URL and SAILBOAT_INGEST_KEY on the Cyntron Render service. Nothing is sent until both are set.')
                        : `${distributorName} is not connected for this label yet. Sending stays off until it is connected.`}
                    </span>
                  </p>
                )}
                {distributorId === 'sailboat' && selected.externalError && (
                  <div className="dlp-inline-note dlp-inline-note--err" role="alert">
                    <AlertCircle aria-hidden="true" />
                    <div className="dlp-inline-note__body">
                      <span>Could not send to Sailboat. {selected.externalError}</span>
                      {canEdit && (
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => push(selected)}
                          disabled={busy || !connected}
                        >
                          <RotateCw aria-hidden="true" /> Retry
                        </button>
                      )}
                    </div>
                  </div>
                )}
                {distributorId === 'sailboat' && !selected.externalError && (selected.externalId || selected.externalUrl) && (
                  <div className="dlp-inline-note dlp-inline-note--ok" role="status">
                    <CheckCircle2 aria-hidden="true" />
                    <div className="dlp-inline-note__body">
                      <span>Sent to Sailboat. It is a draft in the Sailboat account.</span>
                      <a
                        href={selected.externalUrl || 'https://sailboat.us.ci/dashboard/releases/'}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Open Sailboat releases <ArrowUpRight aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
              <dl className="dlp-facts">
                {fact('Artist', [selected.artistName, selected.featuredArtists ? `feat. ${selected.featuredArtists}` : ''].filter(Boolean).join(' ') || '—')}
                {fact('Release date', selected.releaseDate || '—')}
                {fact('Type', selected.releaseType || 'Single')}
                {fact('Tracks', String(Array.isArray(selected.tracks) ? selected.tracks.length : 0))}
                {fact('Genre', [selected.genre, selected.genreSecondary].filter(Boolean).join(' · ') || '—')}
                {fact('Explicit', selected.explicit ? 'Yes' : 'No')}
                {fact('ISRC', selected.isrc || '—')}
                {fact('UPC', selected.upc || '—')}
                {fact('Catalog no.', selected.catalogNumber || '—')}
                {fact('External ID', selected.externalId || '—')}
                {fact('Label credit', selected.collab && selected.collabLabel ? selected.collabLabel : label.name)}
                {fact('Updated', whenText(selected.updatedAt) || '—')}
              </dl>
              {selected.notes && (
                <div className="dlp-notes">
                  <p className="dlp-label">Notes</p>
                  <p>{selected.notes}</p>
                </div>
              )}
            </>
          )}
        </aside>
      </div>

      <VastWorkspace labelName={label.name} />
    </div>
  );
};

type OverviewProps = {
  labels: LabelInfo[];
  states: DistroLabelState[];
  releases: DistroRelease[];
  shared: DistroShared | null;
  busy: boolean;
  run: RunFn;
  showHero?: boolean;
};

/** All labels at a glance. Each row opens that label's own distribution page. */
export const DistroOverview: React.FC<OverviewProps> = ({ labels, states, releases, shared, busy, run, showHero = true }) => {
  const stateOf = (labelId: string) => states.find((item) => item.labelId === labelId);
  const totals = useMemo(() => ({
    connected: labels.filter((label) => stateOf(label.id)?.connected).length,
    releases: releases.length,
    live: releases.filter((row) => row.status === 'Live').length,
  }), [labels, states, releases]);

  return (
    <div className="ov">
      {showHero && (
        <header className="ov-hero">
          <div>
            <p className="dlp-eyebrow">Label ops · Distribution</p>
            <h1 className="dlp-title">All labels<span className="h1__dot">.</span></h1>
            <p className="dlp-lede">Every label has its own distribution page. Open a label to see its distributor, connection state, releases and actions.</p>
          </div>
          <dl className="dlp-counters" aria-label="Distribution counters for all labels">
            <div><dt>Labels</dt><dd>{labels.length}</dd></div>
            <div><dt>Connected</dt><dd>{totals.connected}</dd></div>
            <div><dt>Releases</dt><dd>{totals.releases}</dd></div>
            <div><dt>Live</dt><dd>{totals.live}</dd></div>
          </dl>
        </header>
      )}

      <section className="dlp-panel ov-labels" aria-label="Labels">
        <div className="dlp-panel__head">
          <p className="dlp-panel__title">
            <Building2 aria-hidden="true" /> Labels
            <span className="ops-count">{labels.length}</span>
          </p>
        </div>
        <ul className="ov-rows">
          {labels.map((label) => {
            const state = stateOf(label.id);
            const rows = releases.filter((row) => row.labelId === label.id);
            const live = rows.filter((row) => row.status === 'Live').length;
            const connected = Boolean(state?.connected);
            return (
              <li key={label.id}>
                <a
                  className="ov-row"
                  href={`#/manage/${label.slug}/distribution`}
                  style={{ '--ov-accent': label.accent || 'var(--accent)' } as React.CSSProperties}
                >
                  <span className="ov-row__mark" aria-hidden="true">{labelMark(label.name)}</span>
                  <span className="ov-row__main">
                    <span className="ov-row__name">{label.name}</span>
                    <span className="ov-row__meta">
                      {KIND_LABEL[label.kind] || label.kind} · {rows.length} {rows.length === 1 ? 'release' : 'releases'}
                      {live ? ` · ${live} live` : ''}
                    </span>
                  </span>
                  <span className="ov-row__badges">
                    <span className="dlp-dist"><Truck aria-hidden="true" /> {state?.distributorName || 'Not set'}</span>
                    <span className={`ops-pill${connected ? ' is-live' : ''}`}>
                      <span className="ops-pill__dot" aria-hidden="true" />
                      {connected ? 'Connected' : 'Not connected'}
                    </span>
                  </span>
                  <span className="ov-row__cta">Distribution <ChevronRight aria-hidden="true" /></span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>

      {shared?.canConfigure && <SharedConnection shared={shared} busy={busy} run={run} />}
    </div>
  );
};

const SharedConnection: React.FC<{ shared: DistroShared; busy: boolean; run: RunFn }> = ({ shared, busy, run }) => {
  const [open, setOpen] = useState(!shared.connected);
  const [form, setForm] = useState({ baseUrl: '', apiKey: '', releasesPath: '' });
  useEffect(() => {
    setForm({ baseUrl: shared.baseUrl || '', apiKey: '', releasesPath: shared.releasesPath || '/releases' });
  }, [shared.baseUrl, shared.releasesPath]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const ok = await run(() => api('/api/distro/config', { method: 'PUT', body: form }), 'Shared Labelcaster connection saved.');
    if (ok) setOpen(false);
  };
  const disconnect = () => {
    if (!window.confirm('Disconnect the shared Labelcaster connection? Labels with their own key still work.')) return;
    void run(() => api('/api/distro/config', { method: 'DELETE' }), 'Shared Labelcaster connection removed.');
  };

  return (
    <section className="dlp-panel ov-shared" aria-label="Shared Labelcaster connection">
      <div className="dlp-panel__head">
        <p className="dlp-panel__title">
          <Link2 aria-hidden="true" /> Shared Labelcaster connection
        </p>
        <div className="ops-panel__tools">
          <span className={`ops-pill${shared.connected ? ' is-live' : ''}`}>
            <span className="ops-pill__dot" aria-hidden="true" />
            {shared.connected ? 'Connected' : 'Not connected'}
          </span>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
            <Settings2 aria-hidden="true" /> {open ? 'Close' : 'Edit'}
          </button>
        </div>
      </div>
      <div className="ops-panel__body">
        <p className="ops-hint ops-conn">
          Labels on Labelcaster without their own API URL use this connection. Save it here, or set <code>LABELCASTER_API_URL</code> and <code>LABELCASTER_API_KEY</code> on Render.
          {shared.connected && shared.baseUrl ? (
            <>
              {' '}Connected to <strong>{shared.baseUrl}</strong>{shared.keyHint ? ` · key ${shared.keyHint}` : ''}{shared.source === 'env' ? ' · from the Render environment' : ''}.
            </>
          ) : null}
        </p>
        {open && (
          <form className="dlp-conn-form ov-shared__form" onSubmit={save}>
            <div className="dlp-conn-grid">
              <div className="field">
                <label className="label" htmlFor="sh-url">API URL</label>
                <input
                  id="sh-url"
                  className="input"
                  value={form.baseUrl}
                  onChange={(event) => setForm((value) => ({ ...value, baseUrl: event.target.value }))}
                  placeholder="https://api.labelcaster.com"
                  disabled={busy}
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="sh-key">API key</label>
                <input
                  id="sh-key"
                  type="password"
                  autoComplete="off"
                  className="input"
                  value={form.apiKey}
                  onChange={(event) => setForm((value) => ({ ...value, apiKey: event.target.value }))}
                  placeholder={shared.keyHint ? `Saved (${shared.keyHint}) — leave blank to keep` : 'Paste the key'}
                  disabled={busy}
                />
              </div>
              <div className="field">
                <label className="label" htmlFor="sh-path">Releases path</label>
                <input
                  id="sh-path"
                  className="input"
                  value={form.releasesPath}
                  onChange={(event) => setForm((value) => ({ ...value, releasesPath: event.target.value }))}
                  placeholder="/releases"
                  disabled={busy}
                />
              </div>
            </div>
            <div className="dlp-conn-foot">
              {shared.source === 'shared' && (
                <button type="button" className="btn btn--ghost btn--sm" onClick={disconnect} disabled={busy}>
                  Disconnect
                </button>
              )}
              <button type="submit" className="btn btn--solid btn--sm" disabled={busy}>
                {busy ? 'Saving…' : 'Save shared connection'}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
};
