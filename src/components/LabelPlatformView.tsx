import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowUpRight, Building2, Inbox, Music, Plus, RefreshCw, Trash2, Users } from 'lucide-react';
import { api } from '../api';

type Label = { id: string; slug: string; name: string; kind: string; tagline: string; accent: string };
type RosterArtist = { id: string; labelId: string; name: string; genre: string; country: string; status: string; email: string };
type Release = {
  id: string; labelId: string; artistId: string | null; title: string; artistName: string;
  genre: string; status: string; releaseDate: string; isrc: string;
};
type Demo = { id: string; trackTitle: string; artistName: string; genre: string; status: string; labelId: string | null };
type TrackerRelease = {
  id: string; releaseNo: number | null; ticketId: string; title: string; artistName: string; artistCount: string;
  link: string; status: string; approvedBy: string; label: string; explicit: string;
  releaseDate: string; sortDate: string; coverArt: string; genre: string;
};
type Tracker = { configured: boolean; releases: TrackerRelease[]; sheetUrl: string };

type Platform = { labels: Label[]; artists: RosterArtist[]; releases: Release[] };

const ALL = 'all';
const TABS = [
  { id: 'releases', label: 'Release calendar' },
  { id: 'roster', label: 'Roster' },
  { id: 'inbox', label: 'Submissions' },
] as const;

const RELEASE_STATUSES = ['Planned', 'In production', 'Delivered', 'Scheduled', 'Released', 'On hold'];
const ROSTER_STATUSES = ['active', 'prospect', 'on-hold'];
const TODAY = new Date().toISOString().slice(0, 10);
/** Sheet label names are free text ("BS Records", "B.S. Records "), so compare them loosely. */
const normName = (value: string) => (value || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

const emptyRelease = { labelId: '', title: '', artistId: '', artistName: '', genre: '', releaseDate: '', status: 'Planned' };
const emptyArtist = { labelId: '', name: '', genre: '', country: '', email: '', status: 'active' };

export const LabelPlatformView: React.FC = () => {
  const [labels, setLabels] = useState<Label[]>([]);
  const [artists, setArtists] = useState<RosterArtist[]>([]);
  const [releases, setReleases] = useState<Release[]>([]);
  const [demos, setDemos] = useState<Demo[]>([]);
  const [tracker, setTracker] = useState<Tracker>({ configured: false, releases: [], sheetUrl: '' });
  const [trackerLoading, setTrackerLoading] = useState(true);
  const [trackerError, setTrackerError] = useState('');
  const [source, setSource] = useState<'tracker' | 'desk'>('tracker');
  const [scope, setScope] = useState<string>(ALL);
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('releases');
  const [form, setForm] = useState<'' | 'release' | 'artist'>('');
  const [releaseForm, setReleaseForm] = useState(emptyRelease);
  const [artistForm, setArtistForm] = useState(emptyArtist);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async (includeTracker = true) => {
    try {
      const [platform, queue] = await Promise.all([
        api<Platform>('/api/platform'),
        api<Demo[]>('/api/demos'),
      ]);
      setLabels(platform.labels);
      setArtists(platform.artists);
      setReleases(platform.releases);
      setDemos(queue);
      setError('');
    } catch (e: any) {
      setError(e.message || 'Could not load the desk.');
    } finally {
      setLoading(false);
    }
    if (!includeTracker) return;
    try {
      setTracker(await api<Tracker>('/api/platform/tracker'));
      setTrackerError('');
    } catch (e: any) {
      setTrackerError(e.message || 'Could not read the release tracker.');
    } finally {
      setTrackerLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  /** Saves through the API, then re-reads the desk so every counter stays honest. */
  const run = async (action: () => Promise<unknown>, message: string) => {
    setBusy(true);
    setError('');
    try {
      await action();
      await load(false);
      setNotice(message);
      return true;
    } catch (e: any) {
      setNotice('');
      setError(e.message || 'Something went wrong.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const active = labels.find((label) => label.id === scope);

  const scoped = useMemo(() => {
    const match = (labelId: string | null) => scope === ALL || labelId === scope;
    return {
      releases: releases.filter((release) => match(release.labelId)),
      artists: artists.filter((artist) => match(artist.labelId)),
      demos: demos.filter((demo) => match(demo.labelId)),
    };
  }, [scope, releases, artists, demos]);

  const labelIdByName = useMemo(() => {
    const map = new Map<string, string>();
    labels.forEach((label) => map.set(normName(label.name), label.id));
    return map;
  }, [labels]);

  // The tracker sheet only stores a label name, so rows are matched to a label by name.
  const activeTracker = useMemo(() => {
    if (scope === ALL) return tracker.releases;
    return tracker.releases.filter((release) => labelIdByName.get(normName(release.label)) === scope);
  }, [tracker, scope, labelIdByName]);

  const upcoming = scoped.releases.filter(
    (release) => release.status !== 'Released' && release.status !== 'On hold' && release.releaseDate >= TODAY,
  ).length;
  const released = scoped.releases.filter((release) => release.status === 'Released').length;
  const pending = scoped.demos.filter((demo) => demo.status === 'Pending').length;

  /** Imprint badges count whatever the current view shows, so they follow the sheet. */
  const countFor = (labelId: string | null) => {
    const match = (id: string | null) => labelId === null || id === labelId;
    if (tab === 'roster') return artists.filter((artist) => match(artist.labelId)).length;
    if (tab === 'inbox') return demos.filter((demo) => match(demo.labelId)).length;
    if (source === 'tracker') {
      if (labelId === null) return tracker.releases.length;
      return tracker.releases.filter((release) => labelIdByName.get(normName(release.label)) === labelId).length;
    }
    return releases.filter((release) => match(release.labelId)).length;
  };

  const headline =
    tab === 'roster'
      ? { label: 'Roster', value: scoped.artists.length }
      : tab === 'inbox'
        ? { label: 'Submissions', value: scoped.demos.length }
        : { label: 'Releases', value: source === 'tracker' ? activeTracker.length : scoped.releases.length };

  const trackedUpcoming = activeTracker.filter(
    (release) =>
      release.sortDate && release.sortDate >= TODAY && !['canceled', 'released'].includes(release.status.toLowerCase()),
  ).length;
  const trackedReleased = activeTracker.filter(
    (release) => release.sortDate && (release.sortDate < TODAY || release.status.toLowerCase() === 'released'),
  ).length;
  const kpiUpcoming = source === 'tracker' ? trackedUpcoming : upcoming;
  const kpiReleased = source === 'tracker' ? trackedReleased : released;

  const accentOf = (labelId: string | null) =>
    labels.find((label) => label.id === labelId)?.accent || 'var(--muted)';
  const nameOf = (labelId: string | null) =>
    labels.find((label) => label.id === labelId)?.name || 'Unassigned';

  const openRelease = () => {
    setReleaseForm({ ...emptyRelease, labelId: scope === ALL ? labels[0]?.id || '' : scope });
    setForm('release');
  };
  const openArtist = () => {
    setArtistForm({ ...emptyArtist, labelId: scope === ALL ? labels[0]?.id || '' : scope });
    setForm('artist');
  };

  const submitRelease = async (event: React.FormEvent) => {
    event.preventDefault();
    const rosterArtist = artists.find((artist) => artist.id === releaseForm.artistId);
    const saved = await run(
      () => api('/api/platform/releases', {
        method: 'POST',
        body: { ...releaseForm, artistName: releaseForm.artistName || rosterArtist?.name || '' },
      }),
      'Release added to the calendar.',
    );
    if (saved) setForm('');
  };

  const submitArtist = async (event: React.FormEvent) => {
    event.preventDefault();
    const saved = await run(
      () => api('/api/platform/artists', { method: 'POST', body: artistForm }),
      'Artist added to the roster.',
    );
    if (saved) setForm('');
  };

  const removeRelease = (release: Release) => {
    if (!window.confirm(`Delete “${release.title}”? This cannot be undone.`)) return;
    void run(() => api(`/api/platform/releases/${release.id}`, { method: 'DELETE' }), 'Release deleted.');
  };

  const removeArtist = (artist: RosterArtist) => {
    if (!window.confirm(`Remove ${artist.name} from the roster? Their releases stay on file.`)) return;
    void run(() => api(`/api/platform/artists/${artist.id}`, { method: 'DELETE' }), 'Artist removed from the roster.');
  };

  const patchRelease = (id: string, body: object, message = 'Release updated.') =>
    void run(() => api(`/api/platform/releases/${id}`, { method: 'PATCH', body }), message);

  const patchArtist = (id: string, body: object) =>
    void run(() => api(`/api/platform/artists/${id}`, { method: 'PATCH', body }), 'Roster updated.');

  const routeDemo = (id: string, labelId: string) =>
    void run(() => api(`/api/demos/${id}`, { method: 'PATCH', body: { labelId: labelId || null } }), 'Submission routed.');

  return (
    <div className="wrap">
      <div className="page-head">
        <p className="eyebrow">
          <Building2 size={12} aria-hidden="true" /> Label operations
        </p>
        <h1 className="h1">The desk</h1>
        <p className="lede">Cyntron Records and its four imprints — one roster, one release calendar, one submissions queue.</p>
      </div>

      <div className="ops">
        <aside className="ops__rail" aria-label="Labels">
          <p className="ops__rail-head">Imprints</p>
          <button
            type="button"
            onClick={() => setScope(ALL)}
            className={`ops-tab${scope === ALL ? ' is-active' : ''}`}
            aria-pressed={scope === ALL}
          >
            <span className="ops-tab__dot" aria-hidden="true" />
            <span className="ops-tab__name">
              All imprints
              <small className="ops-tab__kind">Group view</small>
            </span>
            <span className="ops-tab__count">{countFor(null)}</span>
          </button>
          {labels.map((label) => (
            <button
              type="button"
              key={label.id}
              onClick={() => setScope(label.id)}
              className={`ops-tab${scope === label.id ? ' is-active' : ''}`}
              aria-pressed={scope === label.id}
            >
              <span className="ops-tab__dot" style={{ background: label.accent }} aria-hidden="true" />
              <span className="ops-tab__name">
                {label.name}
                <small className="ops-tab__kind">{label.kind === 'parent' ? 'Parent label' : 'Sublabel'}</small>
              </span>
              <span className="ops-tab__count">{countFor(label.id)}</span>
            </button>
          ))}
        </aside>

        <section className="ops__main">
          <div className="ops-head">
            <div>
              <h2 className="ops-title">{active ? active.name : 'All imprints'}</h2>
              <p className="ops-sub">
                {active ? active.tagline || 'Imprint of Cyntron Records' : 'Every artist, release and submission across the parent label and its four sublabels.'}
              </p>
            </div>
            <div className="filters" role="group" aria-label="Desk area">
              {TABS.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`filter${tab === item.id ? ' filter--active' : ''}`}
                  aria-pressed={tab === item.id}
                >
                  {item.label}
                </button>
              ))}
              <button type="button" onClick={() => void load()} className="icon-btn" aria-label="Refresh desk" title="Refresh">
                <RefreshCw aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="kpis">
            <div className="kpi">
              <p className="kpi__label">{headline.label}</p>
              <p className="kpi__value">{headline.value}</p>
            </div>
            <div className="kpi kpi--accent">
              <p className="kpi__label">Upcoming</p>
              <p className="kpi__value">{kpiUpcoming}</p>
            </div>
            <div className="kpi kpi--ok">
              <p className="kpi__label">Released</p>
              <p className="kpi__value">{kpiReleased}</p>
            </div>
            <div className="kpi kpi--warn">
              <p className="kpi__label">Inbox to review</p>
              <p className="kpi__value">{pending}</p>
            </div>
          </div>

          {error && (
            <p className="notice notice--err" role="alert">
              <AlertCircle aria-hidden="true" /> <span>{error}</span>
            </p>
          )}
          {notice && !error && (
            <p className="notice notice--ok" role="status">
              <span>{notice}</span>
            </p>
          )}

          {loading ? (
            <p className="ops-empty">Loading the desk…</p>
          ) : tab === 'releases' ? (
            <div className="ops-panel">
              <div className="ops-panel__head">
                <p className="ops-panel__title">
                  <Music aria-hidden="true" /> Release calendar
                </p>
                <div className="ops-panel__tools">
                  <div className="filters" role="group" aria-label="Release source">
                    <button
                      type="button"
                      onClick={() => setSource('tracker')}
                      className={`filter${source === 'tracker' ? ' filter--active' : ''}`}
                      aria-pressed={source === 'tracker'}
                    >
                      Tracker
                    </button>
                    <button
                      type="button"
                      onClick={() => setSource('desk')}
                      className={`filter${source === 'desk' ? ' filter--active' : ''}`}
                      aria-pressed={source === 'desk'}
                    >
                      Desk
                    </button>
                  </div>
                  {source === 'tracker' && tracker.sheetUrl && (
                    <a className="btn btn--ghost" href={tracker.sheetUrl} target="_blank" rel="noopener noreferrer">
                      Open sheet
                    </a>
                  )}
                  {source === 'desk' && (
                    <button type="button" className="btn btn--accent" onClick={openRelease}>
                      <Plus aria-hidden="true" /> New release
                    </button>
                  )}
                </div>
              </div>
              <div className="ops-panel__body">
                {source === 'tracker' ? (
                  <>
                    {trackerLoading && <p className="ops-empty">Reading the release tracker…</p>}
                    {!trackerLoading && trackerError && (
                      <p className="notice notice--err" role="alert">
                        <AlertCircle aria-hidden="true" /> <span>{trackerError}</span>
                      </p>
                    )}
                    {!trackerLoading && !trackerError && !tracker.configured && (
                      <p className="notice" role="status">
                        <span>
                          The tracker is not connected on this server yet. Set GOOGLE_SERVICE_ACCOUNT_JSON and TRACKER_SHEET_ID, and use the Desk view meanwhile.
                        </span>
                      </p>
                    )}
                    {!trackerLoading && !trackerError && tracker.configured && activeTracker.length === 0 && (
                      <p className="ops-empty">
                        No rows in the sheet for this imprint yet — the sheet's <strong>Label</strong> column decides which imprint a release belongs to.
                      </p>
                    )}
                    {!trackerLoading &&
                      activeTracker.map((row) => {
                        const rowLabelId = labelIdByName.get(normName(row.label)) || null;
                        const safeLink = /^https?:\/\//i.test(row.link) ? row.link : '';
                        return (
                          <div className="ops-row ops-row--sheet" key={row.id}>
                            <span
                              className="ops-art"
                              style={{ background: rowLabelId ? accentOf(rowLabelId) : 'var(--line-strong)' }}
                              aria-hidden="true"
                            >
                              {(row.title || row.artistName || '?').charAt(0).toUpperCase()}
                            </span>
                            <div className="ops-row__main">
                              <p className="ops-row__title">{row.title || 'Untitled release'}</p>
                              <p className="ops-row__meta">
                                {[row.artistName, row.genre, row.status, row.releaseNo ? `#${row.releaseNo}` : '']
                                  .filter(Boolean)
                                  .join(' · ') || 'No details filled in yet'}
                              </p>
                            </div>
                            <span className="ops-cell">{row.releaseDate || 'No date'}</span>
                            <span className="chip">{row.label || 'No label'}</span>
                            {safeLink ? (
                              <a
                                className="icon-btn ops-row__link"
                                href={safeLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Open the track link for ${row.title || 'this release'}`}
                                title="Open the track link"
                              >
                                <ArrowUpRight aria-hidden="true" />
                              </a>
                            ) : (
                              <span aria-hidden="true" />
                            )}
                          </div>
                        );
                      })}
                  </>
                ) : (
                  <>
                    {scoped.releases.length === 0 && <p className="ops-empty">No local releases yet. Add the first one.</p>}
                {scoped.releases.map((release) => (
                  <div className="ops-row" key={release.id}>
                    <span
                      className="ops-art"
                      style={{ background: accentOf(release.labelId) }}
                      aria-hidden="true"
                    >
                      {release.title.charAt(0).toUpperCase()}
                    </span>
                    <div className="ops-row__main">
                      <p className="ops-row__title">{release.title}</p>
                      <p className="ops-row__meta">
                        {release.artistName || 'No artist set'} · {nameOf(release.labelId)}
                        {release.releaseDate ? ` · ${release.releaseDate}` : ' · no date'}
                      </p>
                    </div>
                    <select
                      className="input ops-row__ctl"
                      value={release.status}
                      onChange={(event) => patchRelease(release.id, { status: event.target.value })}
                      aria-label={`Status for ${release.title}`}
                      disabled={busy}
                    >
                      {RELEASE_STATUSES.map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                    <select
                      className="input ops-row__ctl"
                      value={release.labelId}
                      onChange={(event) => patchRelease(release.id, { labelId: event.target.value }, 'Release moved.')}
                      aria-label={`Label for ${release.title}`}
                      disabled={busy}
                    >
                      {labels.map((label) => (
                        <option key={label.id} value={label.id}>{label.name}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="icon-btn ops-row__del"
                      onClick={() => removeRelease(release)}
                      aria-label={`Delete ${release.title}`}
                      title="Delete release"
                    >
                      <Trash2 aria-hidden="true" />
                    </button>
                  </div>
                ))}

                {form === 'release' && (
                  <form className="ops-form" onSubmit={submitRelease}>
                    <div className="field">
                      <label className="label" htmlFor="rel-label">Label</label>
                      <select
                        id="rel-label"
                        className="input"
                        value={releaseForm.labelId}
                        onChange={(event) => setReleaseForm((value) => ({ ...value, artistId: '', labelId: event.target.value }))}
                        required
                      >
                        {labels.map((label) => (
                          <option key={label.id} value={label.id}>{label.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="rel-title">Title</label>
                      <input
                        id="rel-title"
                        className="input"
                        value={releaseForm.title}
                        onChange={(event) => setReleaseForm((value) => ({ ...value, title: event.target.value }))}
                        placeholder="Track or EP name"
                        required
                      />
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="rel-roster">Roster artist</label>
                      <select
                        id="rel-roster"
                        className="input"
                        value={releaseForm.artistId}
                        onChange={(event) => setReleaseForm((value) => ({ ...value, artistId: event.target.value }))}
                      >
                        <option value="">— none —</option>
                        {artists
                          .filter((artist) => artist.labelId === releaseForm.labelId)
                          .map((artist) => (
                            <option key={artist.id} value={artist.id}>{artist.name}</option>
                          ))}
                      </select>
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="rel-artist">Artist credit</label>
                      <input
                        id="rel-artist"
                        className="input"
                        value={releaseForm.artistName}
                        onChange={(event) => setReleaseForm((value) => ({ ...value, artistName: event.target.value }))}
                        placeholder="Overrides the roster name"
                      />
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="rel-genre">Genre</label>
                      <input
                        id="rel-genre"
                        className="input"
                        value={releaseForm.genre}
                        onChange={(event) => setReleaseForm((value) => ({ ...value, genre: event.target.value }))}
                        placeholder="Brazilian phonk"
                      />
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="rel-date">Release date</label>
                      <input
                        id="rel-date"
                        type="date"
                        className="input"
                        value={releaseForm.releaseDate}
                        onChange={(event) => setReleaseForm((value) => ({ ...value, releaseDate: event.target.value }))}
                      />
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="rel-status">Status</label>
                      <select
                        id="rel-status"
                        className="input"
                        value={releaseForm.status}
                        onChange={(event) => setReleaseForm((value) => ({ ...value, status: event.target.value }))}
                      >
                        {RELEASE_STATUSES.map((status) => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                    </div>
                    <div className="ops-form__foot">
                      <button type="button" className="btn btn--ghost" onClick={() => setForm('')}>Cancel</button>
                      <button type="submit" className="btn btn--solid" disabled={busy}>
                        {busy ? 'Saving…' : 'Add release'}
                      </button>
                    </div>
                  </form>
                )}
                  </>
                )}
              </div>
            </div>
          ) : tab === 'roster' ? (
            <div className="ops-panel">
              <div className="ops-panel__head">
                <p className="ops-panel__title">
                  <Users aria-hidden="true" /> Roster
                </p>
                <button type="button" className="btn btn--accent" onClick={openArtist}>
                  <Plus aria-hidden="true" /> New artist
                </button>
              </div>
              <div className="ops-panel__body">
                {scoped.artists.length === 0 && <p className="ops-empty">Nothing signed to this imprint yet.</p>}
                {scoped.artists.map((artist) => (
                  <div className="ops-row" key={artist.id}>
                    <span className="ops-mono" style={{ color: accentOf(artist.labelId), background: 'var(--surface-2)' }} aria-hidden="true">
                      {artist.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="ops-row__main">
                      <p className="ops-row__title">{artist.name}</p>
                      <p className="ops-row__meta">
                        {[artist.genre, artist.country, artist.email].filter(Boolean).join(' · ') || 'No artist details yet'}
                      </p>
                    </div>
                    <select
                      className="input ops-row__ctl"
                      value={artist.labelId}
                      onChange={(event) => patchArtist(artist.id, { labelId: event.target.value })}
                      aria-label={`Label for ${artist.name}`}
                      disabled={busy}
                    >
                      {labels.map((label) => (
                        <option key={label.id} value={label.id}>{label.name}</option>
                      ))}
                    </select>
                    <select
                      className="input ops-row__ctl"
                      value={artist.status}
                      onChange={(event) => patchArtist(artist.id, { status: event.target.value })}
                      aria-label={`Roster status for ${artist.name}`}
                      disabled={busy}
                    >
                      {ROSTER_STATUSES.map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="icon-btn ops-row__del"
                      onClick={() => removeArtist(artist)}
                      aria-label={`Remove ${artist.name}`}
                      title="Remove from roster"
                    >
                      <Trash2 aria-hidden="true" />
                    </button>
                  </div>
                ))}

                {form === 'artist' && (
                  <form className="ops-form" onSubmit={submitArtist}>
                    <div className="field">
                      <label className="label" htmlFor="art-label">Label</label>
                      <select
                        id="art-label"
                        className="input"
                        value={artistForm.labelId}
                        onChange={(event) => setArtistForm((value) => ({ ...value, labelId: event.target.value }))}
                        required
                      >
                        {labels.map((label) => (
                          <option key={label.id} value={label.id}>{label.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="art-name">Artist name</label>
                      <input
                        id="art-name"
                        className="input"
                        value={artistForm.name}
                        onChange={(event) => setArtistForm((value) => ({ ...value, name: event.target.value }))}
                        required
                      />
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="art-genre">Genre</label>
                      <input
                        id="art-genre"
                        className="input"
                        value={artistForm.genre}
                        onChange={(event) => setArtistForm((value) => ({ ...value, genre: event.target.value }))}
                      />
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="art-country">Country</label>
                      <input
                        id="art-country"
                        className="input"
                        value={artistForm.country}
                        onChange={(event) => setArtistForm((value) => ({ ...value, country: event.target.value }))}
                      />
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="art-email">Email</label>
                      <input
                        id="art-email"
                        type="email"
                        className="input"
                        value={artistForm.email}
                        onChange={(event) => setArtistForm((value) => ({ ...value, email: event.target.value }))}
                      />
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="art-status">Status</label>
                      <select
                        id="art-status"
                        className="input"
                        value={artistForm.status}
                        onChange={(event) => setArtistForm((value) => ({ ...value, status: event.target.value }))}
                      >
                        {ROSTER_STATUSES.map((status) => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                    </div>
                    <div className="ops-form__foot">
                      <button type="button" className="btn btn--ghost" onClick={() => setForm('')}>Cancel</button>
                      <button type="submit" className="btn btn--solid" disabled={busy}>
                        {busy ? 'Saving…' : 'Add artist'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          ) : (
            <div className="ops-panel">
              <div className="ops-panel__head">
                <p className="ops-panel__title">
                  <Inbox aria-hidden="true" /> Submissions
                </p>
                <span className="ops-row__meta">{scoped.demos.length} in this view</span>
              </div>
              <div className="ops-panel__body">
                {scoped.demos.length === 0 && (
                  <p className="ops-empty">
                    {scope === ALL ? 'No demos have come in yet.' : 'No submissions are routed to this imprint.'}
                  </p>
                )}
                {scoped.demos.map((demo) => (
                  <div className="ops-row ops-row--inbox" key={demo.id}>
                    <span className="ops-mono" style={{ color: accentOf(demo.labelId), background: 'var(--surface-2)' }} aria-hidden="true">
                      {demo.trackTitle.charAt(0).toUpperCase()}
                    </span>
                    <div className="ops-row__main">
                      <p className="ops-row__title">{demo.trackTitle}</p>
                      <p className="ops-row__meta">
                        {demo.artistName}
                        {demo.genre ? ` · ${demo.genre}` : ''} · {nameOf(demo.labelId)}
                      </p>
                    </div>
                    <select
                      className="input ops-row__ctl"
                      value={demo.labelId || ''}
                      onChange={(event) => routeDemo(demo.id, event.target.value)}
                      aria-label={`Route ${demo.trackTitle} to a label`}
                      disabled={busy}
                    >
                      <option value="">Unassigned</option>
                      {labels.map((label) => (
                        <option key={label.id} value={label.id}>{label.name}</option>
                      ))}
                    </select>
                    <span className={`status status--${demo.status.toLowerCase()}`}>{demo.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
