import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Check, ExternalLink, Link2, RefreshCw } from 'lucide-react';
import { api } from '../api';

type Order = {
  id: string;
  artistName: string;
  email: string;
  link: string;
  planId: string;
  planName: string;
  priceCents: number;
  options: string[];
  note: string;
  createdAt: string;
  confirmedAt: string | null;
};

const OPTION_LABELS: Record<string, string> = {
  hideBadge: 'No badge',
  branding: 'Branding',
  preSave: 'Pre-save buttons',
  clickCounts: 'Click counts',
};

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || '';
  return date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
};

const priceText = (cents: number) => `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
const safeLink = (url: string) => (/^https?:\/\//i.test(String(url || '')) ? url : '');

// Staff list of Smart Links Pro requests (Tools > Label desk). Reads GET /api/smart-link-orders
// with the staff sign-in token; Confirm marks the request as handled in the same table.
export const SmartLinkOrdersView: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ ok: boolean; orders: Order[] }>('/api/smart-link-orders');
      setOrders(Array.isArray(data.orders) ? data.orders : []);
      setError('');
    } catch (e: any) {
      setError(e?.message || 'Could not load requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const confirm = async (id: string) => {
    setBusyId(id);
    setError('');
    try {
      const data = await api<{ ok: boolean; order: Order }>(`/api/smart-link-orders/${id}/confirm`, { method: 'POST' });
      setOrders((list) => list.map((item) => (item.id === id ? data.order : item)));
    } catch (e: any) {
      setError(e?.message || 'Could not confirm the request.');
    } finally {
      setBusyId('');
    }
  };

  const newCount = orders.filter((order) => !order.confirmedAt).length;

  return (
    <div className="wrap">
      <div className="page-head">
        <p className="eyebrow">
          <Link2 size={12} aria-hidden="true" /> Label desk
        </p>
        <h1 className="h1">Smart Links Pro requests<span className="h1__dot">.</span></h1>
        <p className="lede">
          Every Pro request from the Smart Links page, newest first. Confirm a request when you have read it and
          replied to the artist.
        </p>
      </div>

      <div className="section--tight" style={{ paddingBottom: 'clamp(56px, 7vw, 96px)' }}>
        <div className="ops-panel" style={{ marginTop: 28 }}>
          <div className="ops-panel__head">
            <h2 className="ops-panel__title">
              <Link2 aria-hidden="true" /> Requests
            </h2>
            <div className="ops-panel__tools">
              <span className="ops-cell">{orders.length} total · {newCount} new</span>
              <button type="button" className="btn btn--ghost" onClick={load} disabled={loading}>
                <RefreshCw aria-hidden="true" /> {loading ? 'Loading…' : 'Refresh'}
              </button>
            </div>
          </div>
          <div className="ops-panel__body">
            {error && (
              <div className="notice notice--err" role="alert">
                <AlertCircle aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
            {loading && !orders.length && !error && <p className="ops-empty">Loading requests…</p>}
            {!loading && !orders.length && !error && (
              <p className="ops-empty">No Pro requests yet. New requests from the Smart Links Pro page will show up here.</p>
            )}
            {orders.map((order) => {
              const link = safeLink(order.link);
              return (
                <div className="ops-row ops-row--pro" key={order.id}>
                  <span className="ops-mono ops-pro-mark" aria-hidden="true">
                    {order.artistName.charAt(0).toUpperCase() || '?'}
                  </span>
                  <div className="ops-row__main">
                    <p className="ops-row__title">{order.artistName}</p>
                    <p className="ops-row__meta">
                      {order.planName} · {priceText(order.priceCents)} · {formatDate(order.createdAt)}
                    </p>
                    <p className="ops-row__meta">
                      <a href={`mailto:${order.email}`}>{order.email}</a>
                      {' · '}
                      {link ? (
                        <a href={link} target="_blank" rel="noopener noreferrer">
                          {order.link} <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      ) : (
                        order.link
                      )}
                    </p>
                    {order.options.length > 0 && (
                      <div className="chips ops-pro-options">
                        {order.options.map((key) => (
                          <span className="chip" key={key}>{OPTION_LABELS[key] || key}</span>
                        ))}
                      </div>
                    )}
                    {order.note && <p className="ops-row__meta ops-row__meta--sub">Note: {order.note}</p>}
                  </div>
                  <span className={`chip ops-pro-status${order.confirmedAt ? ' ops-pro-status--ok' : ''}`}>
                    {order.confirmedAt ? 'Confirmed' : 'New'}
                  </span>
                  <div className="ops-pro-action">
                    {order.confirmedAt ? (
                      <span className="ops-cell">{formatDate(order.confirmedAt)}</span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn--solid btn--sm"
                        onClick={() => confirm(order.id)}
                        disabled={busyId === order.id}
                      >
                        <Check aria-hidden="true" /> {busyId === order.id ? 'Saving…' : 'Confirm'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
