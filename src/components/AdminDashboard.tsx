import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { AlertCircle, ArrowUpRight, Link2, RefreshCw, Search, Shield, Sparkles } from 'lucide-react';
import { CountUp } from './CountUp';
import { Segmented } from './Segmented';
import { OutNowPanel } from './OutNowPanel';

const STATUSES = ['All', 'Pending', 'Shortlisted', 'Signed', 'Reviewed', 'Rejected'];

export const AdminDashboard: React.FC = () => {
  const [demos, setDemos] = useState<any[]>([]);
  const [labels, setLabels] = useState<{ id: string; name: string }[]>([]);
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>({});
  const [loadingAIId, setLoadingAIId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState('');

  const fetchDemos = async () => {
    try {
      const [nextDemos, platform] = await Promise.all([
        api('/api/demos'),
        api('/api/platform').catch(() => null),
      ]);
      const list = Array.isArray(nextDemos) ? nextDemos : [];
      setDemos(list);
      setLabels(Array.isArray(platform?.labels) ? platform.labels.map((l: any) => ({ id: l.id, name: l.name })) : []);
      // Re-read the server text so an AI review (or another page's edit) shows at once.
      setFeedbackDrafts(Object.fromEntries(list.map((demo: any) => [demo.id, demo.feedback || ''])));
      setError('');
    } catch (e: any) {
      setError(e.message);
    }
  };

  useEffect(() => {
    fetchDemos();
  }, []);

  const patchDemo = async (id: string, body: object) => {
    try {
      await api(`/api/demos/${id}`, { method: 'PATCH', body });
      await fetchDemos();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleUpdateStatus = (id: string, status: string) => patchDemo(id, { status });
  const handleUpdateFeedback = (id: string, feedback: string, rating: number) =>
    patchDemo(id, { feedback, rating });
  const labelNameOf = (labelId: string | null) =>
    labelId ? labels.find((label) => label.id === labelId)?.name || 'Routed label' : 'Unassigned';
  const safeLink = (url: unknown) => (typeof url === 'string' && /^https?:\/\//i.test(url) ? url : '');

  const handleRunAIAnalysis = async (id: string) => {
    setLoadingAIId(id);
    try {
      await api(`/api/demos/${id}/ai-analyze`, { method: 'POST' });
      await fetchDemos();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoadingAIId(null);
    }
  };

  const query = searchQuery.toLowerCase();
  const filteredDemos = demos.filter((demo) => {
    const matchesStatus = statusFilter === 'All' || demo.status === statusFilter;
    const matchesSearch =
      demo.trackTitle.toLowerCase().includes(query) ||
      demo.artistName.toLowerCase().includes(query) ||
      demo.genre.toLowerCase().includes(query);
    return matchesStatus && matchesSearch;
  });

  const totalCount = demos.length;
  const pendingCount = demos.filter((demo) => demo.status === 'Pending').length;
  const signedCount = demos.filter((demo) => demo.status === 'Signed').length;
  const avgRating =
    totalCount > 0 ? (demos.reduce((sum, demo) => sum + (demo.rating || 0), 0) / totalCount).toFixed(1) : '0.0';

  return (
    <div className="wrap">
      <div className="page-head">
        <p className="eyebrow">
          <Shield size={12} aria-hidden="true" /> Label management
        </p>
        <h1 className="h1">A&amp;R desk<span className="h1__dot">.</span></h1>
        <p className="lede">Every demo in the queue, with review status, scores and notes in one place.</p>
      </div>

      <div className="section--tight" style={{ paddingBottom: 'clamp(56px, 7vw, 96px)' }}>
        <div className="kpis" style={{ marginTop: 28 }}>
          <div className="kpi">
            <p className="kpi__label">Total submissions</p>
            <p className="kpi__value"><CountUp value={totalCount} /></p>
          </div>
          <div className="kpi kpi--warn">
            <p className="kpi__label">Pending review</p>
            <p className="kpi__value"><CountUp value={pendingCount} /></p>
          </div>
          <div className="kpi kpi--ok">
            <p className="kpi__label">Signed</p>
            <p className="kpi__value"><CountUp value={signedCount} /></p>
          </div>
          <div className="kpi kpi--accent">
            <p className="kpi__label">Average score</p>
            <p className="kpi__value">{avgRating}</p>
          </div>
        </div>

        <div className="toolbar">
          <div className="search">
            <Search aria-hidden="true" />
            <input
              type="text"
              placeholder="Search track, artist or genre"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input"
              aria-label="Search submissions"
            />
          </div>
          <Segmented
            size="sm"
            options={STATUSES.map((status) => ({ id: status, label: status }))}
            value={statusFilter}
            onChange={setStatusFilter}
            ariaLabel="Filter by status"
          />
          <button onClick={fetchDemos} className="btn btn--ghost">
            <RefreshCw aria-hidden="true" /> Refresh
          </button>
        </div>

        {error && (
          <p className="notice notice--err" role="alert" style={{ marginTop: 14 }}>
            <AlertCircle aria-hidden="true" /> <span>{error}</span>
          </p>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 16 }}>
          {filteredDemos.length === 0 ? (
            <p className="demo-empty">No submissions match the current filter.</p>
          ) : (
            filteredDemos.map((demo) => (
              <div className="demo-card" key={demo.id}>
                <div className="demo-card__head">
                  <div style={{ minWidth: 0 }}>
                    <h2 className="demo-card__title">{demo.trackTitle}</h2>
                    <span className="demo-card__genre">{demo.genre}</span>
                  </div>
                  <button
                    onClick={() => handleRunAIAnalysis(demo.id)}
                    disabled={loadingAIId === demo.id}
                    className="btn btn--solid"
                  >
                    <Sparkles aria-hidden="true" />
                    {loadingAIId === demo.id ? 'Reviewing…' : 'AI review'}
                  </button>
                </div>

                <p style={{ marginTop: 8, fontSize: 13, color: 'var(--muted)' }}>
                  Artist <span style={{ color: 'var(--ink)', fontWeight: 600 }}>{demo.artistName}</span>
                  {' · '}Label <span style={{ color: 'var(--ink)', fontWeight: 600 }}>{labelNameOf(demo.labelId)}</span>
                </p>

                {safeLink(demo.soundcloudUrl) && (
                  <div className="demo-card__links">
                    <a
                      className="demo-card__link"
                      href={safeLink(demo.soundcloudUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={safeLink(demo.soundcloudUrl)}
                    >
                      <Link2 aria-hidden="true" /> Open track link <ArrowUpRight aria-hidden="true" />
                    </a>
                  </div>
                )}

                {demo.bio && <p className="demo-card__bio">{demo.bio}</p>}

                <div className="demo-card__grid">
                  <div className="field">
                    <label className="label">Status</label>
                    <select
                      className="input"
                      value={demo.status}
                      onChange={(e) => handleUpdateStatus(demo.id, e.target.value)}
                    >
                      <option value="Pending">Pending review</option>
                      <option value="Reviewed">Reviewed</option>
                      <option value="Shortlisted">Shortlisted</option>
                      <option value="Signed">Signed</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>

                  <div className="field">
                    <label className="label">Rating (1–5)</label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      step={0.5}
                      className="input"
                      value={demo.rating || 0}
                      onChange={(e) => handleUpdateFeedback(demo.id, feedbackDrafts[demo.id] ?? demo.feedback ?? '', Number(e.target.value))}
                    />
                  </div>

                  <div className="field">
                    <label className="label">Feedback for the artist</label>
                    <input
                      type="text"
                      className="input"
                      value={feedbackDrafts[demo.id] ?? demo.feedback ?? ''}
                      onChange={(e) => setFeedbackDrafts((drafts) => ({ ...drafts, [demo.id]: e.target.value }))}
                      onBlur={(e) => handleUpdateFeedback(demo.id, e.target.value, demo.rating)}
                      placeholder="Add constructive notes…"
                    />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <OutNowPanel />
    </div>
  );
};
