import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowUpRight, Building2, Inbox, Music, Plus, RefreshCw, Trash2, Users } from 'lucide-react';
import { api } from '../api';
import { CountUp } from './CountUp';
import { DistroPanel, type DistroState } from './DistroPanel';
import { Segmented } from './Segmented';
import { TeamPanel, type TeamMember } from './TeamPanel';
import type { RoleOption } from '../roles';

type Label = {
  id: string; slug: string; name: string; kind: string; tagline: string; accent: string;
  canAdmin: boolean; canEdit: boolean; canReview: boolean;
};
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
type Platform = {
  labels: Label[]; artists: RosterArtist[]; releases: Release[]; team: TeamMember[];
  roles: RoleOption[]; me: { id: string; cyntronStaff: boolean; cyntronAdmin: boolean };
};

const ALL = 'all';
const TABS = [
  { id: 'releases', label: 'Release calendar' },
  { id: 'roster', label: 'Roster' },
  { id: 'inbox', label: 'Submissions' },
  { id: 'distro', label: 'Distribution' },
  { id: 'team', label: 'Team' },
] as const;
type TabId = (typeof TABS)[number]['id'];

const RELEASE_STATUSES = ['Planned', 'In production', 'Delivered', 'Scheduled', 'Released', 'On hold'];
const ROSTER_STATUSES = ['active', 'prospect', 'on-hold'];
const TODAY = new Date().toISOString().slice(0, 10);
/** A release counts as upcoming until it is out or on hold and its date is today or later. */
const isUpcomingRelease = (release: { status: string; releaseDate: string }) =>
  release.status !== 'Released' && release.status !== 'On hold' && release.releaseDate >= TODAY;
/** Sheet label names are free text ("BS Records", "B.S. Records "), and "Records" is often dropped. */
const normName = (value: string) => (value || '').toLowerCase().replace(/[^a-z0-9]+/g, '').replace(/records$/, '');
const KIND_LABEL: Record<string, string> = { parent: 'Parent label', label: 'Label', sublabel: 'Sublabel' };

const emptyRelease = { labelId: '', title: '', artistId: '', artistName: '', genre: '', releaseDate: '', status: 'Planned' };
const emptyArtist = { labelId: '', name: '', genre: '', country: '', email: '', status: 'active' };

export const LabelPlatformView: React.FC<{ slug: string }> = ({ slug }) => {
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [demos, setDemos] = useState<Demo[]>([]);
  const [tracker, setTracker] = useState<Tracker>({ configured: false, releases: [], sheetUrl: '' });
  const [trackerLoading, setTrackerLoading] = useState(true);
  const [trackerError, setTrackerError] = useState('');
  const [distro, setDistro] = useState<DistroState | null>(null);
  const [distroError, setDistroError] = useState('');
  const [source, setSource] = useState<'tracker' | 'desk'>('tracker');
  const [tab, setTab] = useState<TabId>('releases');
  const [form, setForm] = useState<'' | 'release' | 'artist'>('');
  const [releaseForm, setReleaseForm] = useState(emptyRelease);
  const [artistForm, setArtistForm] = useState(emptyArtist);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async (includeTracker = true) => {
    try {
      const [nextPlatform, queue] = await Promise.all([
        api<Platform>('/api/platform'),
        api<Demo[]>('/api/demos'),
      ]);
      setPlatform(nextPlatform);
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

  const loadDistro = async () => {
    try {
      setDistro(await api<DistroState>('/api/distro'));
      setDistroError('');
    } catch (e: any) {
      setDistroError(e.message || 'Could not load distribution.');
    }
  };

  useEffect(() => {
    void load();
    void loadDistro();
  }, []);

  /** Saves through the API, then re-reads the desk so every counter stays honest. */
  const run = async (action: () => Promise<unknown>, message: string) => {
    setBusy(true);
    setError('');
    try {
      await action();
      await Promise.all([load(false), loadDistro()]);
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

  const labels = platform?.labels || [];
  const artists = platform?.artists || [];
  const releases = platform?.releases || [];
  const team = platform?.team || [];
  const roleOptions = platform?.roles || [];
  const me = platform?.me;

  const active = labels.find((label) => label.slug === slug) || labels[0];
  // The Cyntron Records page is the group view: Cyntron staff see every label there.
  const groupMode = Boolean(active && active.slug === 'cyntron' && me?.cyntronStaff);
  const scopeId = groupMode || !active ? ALL : active.id;

  // A link to a label you cannot open (or a bare #/manage) lands on your first label.
  useEffect(() => {
    if (!platform) return;
    const found = platform.labels.some((label) => label.slug === slug);
    if (!found && platform.labels[0]) window.location.hash = '#/manage/' + platform.labels[0].slug;
  }, [platform, slug]);

  const scoped = useMemo(() => {
    const match = (labelId: string | null) => scopeId === ALL || labelId === scopeId;
    return {
      releases: releases.filter((release) => match(release.labelId)),
      artists: artists.filter((artist) => match(artist.labelId)),
      demos: demos.filter((demo) => match(demo.labelId)),
    };
  }, [scopeId, releases, artists, demos]);

  const labelIdByName = useMemo(() => {
    const map = new Map<string, string>();
    labels.forEach((label) => map.set(normName(label.name), label.id));
    return map;
  }, [labels]);

  const activeTracker = useMemo(() => {
    if (scopeId === ALL) return tracker.releases;
    return tracker.releases.filter((release) => labelIdByName.get(normName(release.label)) === scopeId);
  }, [tracker, scopeId, labelIdByName]);

  const canEditFor = (labelId: string | null) => Boolean(labelId && labels.find((label) => label.id === labelId)?.canEdit);
  const canAdminFor = (labelId: string | null) => Boolean(labelId && labels.find((label) => label.id === labelId)?.canAdmin);
  const canReviewFor = (labelId: string | null) =>
    labelId ? Boolean(labels.find((label) => label.id === labelId)?.canReview) : labels.some((label) => label.canReview);
  const editableLabels = labels.filter((label) => label.canEdit);
  const reviewLabels = labels.filter((label) => label.canReview);
  const showTeam = groupMode ? Boolean(me?.cyntronAdmin) : Boolean(active?.canAdmin);

  const visibleTabs = TABS.filter((item) => item.id !== 'team' || showTeam);
  const activeTab = visibleTabs.some((item) => item.id === tab) ? tab : 'releases';

  const distroRows = (distro?.releases || []).filter((row) => scopeId === ALL || row.labelId === scopeId);

  // Live strip under the header: one ticker item per label.
  const tickerItems = useMemo(
    () =>
      labels.map((label) => {
        const rels = releases.filter((release) => release.labelId === label.id);
        const queue = (distro?.releases || []).filter((row) => row.labelId === label.id);
        const review = demos.filter((demo) => demo.labelId === label.id && demo.status === 'Pending');
        const up = rels.filter(isUpcomingRelease).length;
        return { id: label.id, name: label.name, accent: label.accent, releases: rels.length, queue: queue.length, upcoming: up, review: review.length };
      }),
    [labels, releases, demos, distro],
  );

  // Repeat the items so a 1–2 label desk still fills the strip and loops cleanly.
  const tickerLoop = useMemo(() => {
    if (!tickerItems.length) return [];
    const repeats = Math.max(1, Math.ceil(8 / tickerItems.length));
    const base = Array.from({ length: repeats }, () => tickerItems).flat();
    return [...base, ...base];
  }, [tickerItems]);

  const upcoming = scoped.releases.filter(isUpcomingRelease).length;
  const released = scoped.releases.filter((release) => release.status === 'Released').length;
  const pending = scoped.demos.filter((demo) => demo.status === 'Pending').length;

  const trackedUpcoming = activeTracker.filter(
    (release) =>
      release.sortDate && release.sortDate >= TODAY && !['canceled', 'released'].includes(release.status.toLowerCase()),
  ).length;
  const trackedReleased = activeTracker.filter(
    (release) => release.sortDate && (release.sortDate < TODAY || release.status.toLowerCase() === 'released'),
  ).length;
  const kpiUpcoming = source === 'tracker' ? trackedUpcoming : upcoming;
  const kpiReleased = source === 'tracker' ? trackedReleased : released;

  const headline =
    activeTab === 'roster'
      ? { label: 'Roster', value: scoped.artists.length }
      : activeTab === 'inbox'
        ? { label: 'Submissions', value: scoped.demos.length }
        : activeTab === 'distro'
          ? { label: 'Distro releases', value: distroRows.length }
          : activeTab === 'team'
            ? { label: 'Team roles', value: scopeId === ALL ? team.length : team.filter((member) => member.labelId === scopeId).length }
            : { label: 'Releases', value: source === 'tracker' ? activeTracker.length : scoped.releases.length };

  const accentOf = (labelId: string | null) =>
    labels.find((label) => label.id === labelId)?.accent || 'var(--muted)';
  const nameOf = (labelId: string | null) =>
    labels.find((label) => label.id === labelId)?.name || 'Unassigned';

  const openRelease = () => {
    const fallback = editableLabels[0]?.id || '';
    setReleaseForm({ ...emptyRelease, labelId: groupMode ? fallback : canEditFor(scopeId) ? active!.id : fallback });
    setForm('release');
  };
  const openArtist = () => {
    const fallback = editableLabels[0]?.id || '';
    setArtistForm({ ...emptyArtist, labelId: groupMode ? fallback : canEditFor(scopeId) ? active!.id : fallback });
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

  const openLabel = (nextSlug: string) => {
    setForm('');
    setNotice('');
    setError('');
    window.location.hash = '#/manage/' + nextSlug;
  };

  return (
    <div className="wrap wrap--desk">
      <div className="page-head">
        <p className="eyebrow">
          <Building2 size={12} aria-hidden="true" /> Label operations
        </p>
        <h1 className="h1">The desk<span className="h1__dot">.</span></h1>
        <p className="lede">One page per label and imprint — release calendar, roster, submissions, distribution and team.</p>
      </div>

      <div className={`ops${activeTab === 'distro' ? ' ops--distro' : ''}`}>
        <nav className="ops-tabs" aria-label="Labels">
          {labels.map((label) => {
            const isActive = label.slug === active?.slug;
            return (
              <button
                type="button"
                key={label.id}
                onClick={() => openLabel(label.slug)}
                className={`ops-ltab${isActive ? ' is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="ops-ltab__dot" style={{ background: label.accent }} aria-hidden="true" />
                {label.name}
                {label.kind !== 'sublabel' && <span className="ops-ltab__kind">{label.kind}</span>}
              </button>
            );
          })}
        </nav>

        {loading && !platform ? (
          <p className="ops-empty">Loading the desk…</p>
        ) : !active ? (
          <p className="notice notice--err" role="alert">
            <AlertCircle aria-hidden="true" /> <span>{error || 'No labels are open to your account yet. Ask a Cyntron admin for a role.'}</span>
          </p>
        ) : (
          <>
            <div className="ops-head">
              <div>
                <div className="ops-title-row">
                  <h2 className="ops-title">{active.name}</h2>
                  <span className="chip">{KIND_LABEL[active.kind] || active.kind}</span>
                  {groupMode && <span className="chip">Sees all labels</span>}
                </div>
                <p className="ops-sub">
                  {groupMode
                    ? 'Parent label and distro desk. Every label below Cyntron Records shows here: releases, roster, submissions, distribution and team.'
                    : active.tagline || 'Label in the Cyntron family'}
                </p>
              </div>
              <div className="ops-head__tools">
                <Segmented
                  options={visibleTabs.map((item) => ({ id: item.id, label: item.label }))}
                  value={activeTab}
                  onChange={(id) => setTab(id as TabId)}
                  ariaLabel="Label page area"
                />
                <button type="button" onClick={() => void Promise.all([load(), loadDistro()])} className="icon-btn ops-refresh" aria-label="Refresh desk" title="Refresh">
                  <RefreshCw aria-hidden="true" />
                </button>
              </div>
            </div>

            {tickerLoop.length > 0 && (
              <div className="ops-ticker" aria-hidden="true">
                <div className="ops-ticker__track">
                  {tickerLoop.map((item, index) => (
                    <span className="ops-ticker__item" key={`${item.id}-${index}`}>
                      <span className="ops-ticker__dot" style={{ background: item.accent }} />
                      <strong>{item.name}</strong>
                      <span>{item.releases} {item.releases === 1 ? 'release' : 'releases'}</span>
                      {item.upcoming > 0 && <span className="ops-ticker__up">↗ {item.upcoming} upcoming</span>}
                      <span>{item.queue} in distro</span>
                      {item.review > 0 && <span className="ops-ticker__hot">{item.review} to review</span>}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="kpis">
              <div className="kpi">
                <p className="kpi__label">{headline.label}</p>
                <p className="kpi__value"><CountUp value={headline.value} /></p>
              </div>
              <div className="kpi kpi--accent">
                <p className="kpi__label">Upcoming</p>
                <p className="kpi__value"><CountUp value={kpiUpcoming} /></p>
              </div>
              <div className="kpi kpi--ok">
                <p className="kpi__label">Released</p>
                <p className="kpi__value"><CountUp value={kpiReleased} /></p>
              </div>
              <div className="kpi kpi--warn">
                <p className="kpi__label">Inbox to review</p>
                <p className="kpi__value"><CountUp value={pending} /></p>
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

            {activeTab === 'releases' && (
              <div className="ops-panel">
                <div className="ops-panel__head">
                  <p className="ops-panel__title">
                    <Music aria-hidden="true" /> Release calendar
                  </p>
                  <div className="ops-panel__tools">
                    <Segmented
                      size="sm"
                      options={[{ id: 'tracker', label: 'Tracker' }, { id: 'desk', label: 'Desk' }]}
                      value={source}
                      onChange={(id) => setSource(id as 'tracker' | 'desk')}
                      ariaLabel="Release source"
                    />
                    {source === 'tracker' && tracker.sheetUrl && (
                      <a className="btn btn--ghost" href={tracker.sheetUrl} target="_blank" rel="noopener noreferrer">
                        Open sheet
                      </a>
                    )}
                    {source === 'desk' && editableLabels.length > 0 && !form && (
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
                          No rows in the sheet for this label yet — the sheet's <strong>Label</strong> column decides which label a release belongs to.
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
                              {editableLabels.map((label) => (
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
                      {scoped.releases.length === 0 && <p className="ops-empty">No local releases yet. Add the first one.</p>}
                      {scoped.releases.map((release) => {
                        const editable = canEditFor(release.labelId);
                        return (
                          <div className="ops-row" key={release.id}>
                            <span className="ops-art" style={{ background: accentOf(release.labelId) }} aria-hidden="true">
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
                              disabled={busy || !editable}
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
                              disabled={busy || !editable}
                            >
                              {editableLabels.map((label) => (
                                <option key={label.id} value={label.id}>{label.name}</option>
                              ))}
                            </select>
                            {canAdminFor(release.labelId) ? (
                              <button
                                type="button"
                                className="icon-btn ops-row__del"
                                onClick={() => removeRelease(release)}
                                aria-label={`Delete ${release.title}`}
                                title="Delete release"
                              >
                                <Trash2 aria-hidden="true" />
                              </button>
                            ) : (
                              <span aria-hidden="true" />
                            )}
                          </div>
                        );
                      })}

                    </>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'roster' && (
              <div className="ops-panel">
                <div className="ops-panel__head">
                  <p className="ops-panel__title">
                    <Users aria-hidden="true" /> Roster
                  </p>
                  {editableLabels.length > 0 && form !== 'artist' && (
                    <button type="button" className="btn btn--accent" onClick={openArtist}>
                      <Plus aria-hidden="true" /> New artist
                    </button>
                  )}
                </div>
                <div className="ops-panel__body">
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
                          {editableLabels.map((label) => (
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
                  {scoped.artists.length === 0 && <p className="ops-empty">Nothing signed to this label yet.</p>}
                  {scoped.artists.map((artist) => {
                    const editable = canEditFor(artist.labelId);
                    return (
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
                          disabled={busy || !editable}
                        >
                          {editableLabels.map((label) => (
                            <option key={label.id} value={label.id}>{label.name}</option>
                          ))}
                        </select>
                        <select
                          className="input ops-row__ctl"
                          value={artist.status}
                          onChange={(event) => patchArtist(artist.id, { status: event.target.value })}
                          aria-label={`Roster status for ${artist.name}`}
                          disabled={busy || !editable}
                        >
                          {ROSTER_STATUSES.map((status) => (
                            <option key={status} value={status}>{status}</option>
                          ))}
                        </select>
                        {canAdminFor(artist.labelId) ? (
                          <button
                            type="button"
                            className="icon-btn ops-row__del"
                            onClick={() => removeArtist(artist)}
                            aria-label={`Remove ${artist.name}`}
                            title="Remove from roster"
                          >
                            <Trash2 aria-hidden="true" />
                          </button>
                        ) : (
                          <span aria-hidden="true" />
                        )}
                      </div>
                    );
                  })}

                </div>
              </div>
            )}

            {activeTab === 'inbox' && (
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
                      {groupMode
                        ? 'No demos have come in yet.'
                        : 'No submissions are routed to this label yet. Unassigned demos sit on the Cyntron Records page.'}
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
                        disabled={busy || !canReviewFor(demo.labelId)}
                      >
                        {me?.cyntronStaff && <option value="">Unassigned</option>}
                        {reviewLabels.map((label) => (
                          <option key={label.id} value={label.id}>{label.name}</option>
                        ))}
                      </select>
                      <span className={`status status--${demo.status.toLowerCase()}`}>{demo.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'distro' && (
              <DistroPanel
                distro={distro}
                error={distroError}
                labels={labels}
                scopeId={scopeId}
                busy={busy}
                run={run}
              />
            )}

            {activeTab === 'team' && (
              <TeamPanel
                team={team}
                labels={labels}
                roles={roleOptions}
                cyntronAdmin={Boolean(me?.cyntronAdmin)}
                scopeId={scopeId}
                busy={busy}
                run={run}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
};
