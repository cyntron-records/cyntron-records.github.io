import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ExternalLink, RefreshCw, ShoppingBag } from 'lucide-react';
import { api, fileUrl } from '../api';
import { PAID_ORDER_STATUSES } from '../paidServices';

type PaidOrderFile = { id: string; name: string; mime: string; size: number; url: string };
type PaidOrder = {
  id: string;
  serviceId: string;
  serviceName: string;
  priceCents: number;
  buyerName: string;
  email: string;
  links: string[];
  files: PaidOrderFile[];
  notes: string;
  status: string;
  createdAt: string;
};

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value || '';
  return date.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
};
const priceText = (cents: number) => `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`;
const safeLink = (url: string) => (/^https?:\/\//i.test(String(url || '')) ? url : '');

// Staff list of paid service orders (#/paid-orders). Reads GET /api/paid-service-orders with the
// staff sign-in token; the status select sends PATCH /api/paid-service-orders/:id.
export const PaidOrdersPanel: React.FC = () => {
  const [orders, setOrders] = useState<PaidOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [filter, setFilter] = useState('All');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ ok: boolean; orders: PaidOrder[] }>('/api/paid-service-orders');
      setOrders(Array.isArray(data.orders) ? data.orders : []);
      setError('');
    } catch (e: any) {
      setError(e?.message || 'Could not load orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateStatus = async (id: string, status: string) => {
    setBusyId(id);
    setError('');
    try {
      const data = await api<{ ok: boolean; order: PaidOrder }>(`/api/paid-service-orders/${id}`, {
        method: 'PATCH',
        body: { status },
      });
      setOrders((list) => list.map((item) => (item.id === id ? data.order : item)));
    } catch (e: any) {
      setError(e?.message || 'Could not update the order.');
    } finally {
      setBusyId('');
    }
  };

  const newCount = orders.filter((order) => order.status === 'New').length;
  const filters = ['All', ...PAID_ORDER_STATUSES];
  const shown = filter === 'All' ? orders : orders.filter((order) => order.status === filter);

  return (
    <div className="wrap">
      <div className="page-head">
        <p className="eyebrow"><ShoppingBag size={12} aria-hidden="true" /> Services · Label staff</p>
        <h1 className="h1">Paid service orders<span className="h1__dot">.</span></h1>
        <p className="lede">
          Every order request from the Paid services pages, newest first. Open the buyer links and files, read the
          notes, and move the status from New to In progress, Delivered or Cancelled.
        </p>
      </div>

      <div className="section--tight" style={{ paddingBottom: 'clamp(56px, 7vw, 96px)' }}>
        <div className="ops-panel" style={{ marginTop: 28 }}>
          <div className="ops-panel__head">
            <h2 className="ops-panel__title"><ShoppingBag aria-hidden="true" /> Orders</h2>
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
            <div className="paid-filter" role="group" aria-label="Filter orders by status">
              {filters.map((name) => (
                <button
                  key={name}
                  type="button"
                  className={`paid-filter__btn${filter === name ? ' is-active' : ''}`}
                  aria-pressed={filter === name}
                  onClick={() => setFilter(name)}
                >
                  {name}
                  {name !== 'All' && <span>{orders.filter((order) => order.status === name).length}</span>}
                </button>
              ))}
            </div>
            {loading && !orders.length && !error && <p className="ops-empty">Loading orders…</p>}
            {!loading && !orders.length && !error && (
              <p className="ops-empty">No paid service orders yet. New requests from the Paid services pages will show up here.</p>
            )}
            {!loading && orders.length > 0 && !shown.length && !error && (
              <p className="ops-empty">No orders with this status.</p>
            )}
            {shown.map((order) => (
              <div className="ops-row ops-row--paid" key={order.id}>
                <span className="ops-mono" aria-hidden="true">{order.buyerName.charAt(0).toUpperCase() || '?'}</span>
                <div className="ops-row__main">
                  <p className="ops-row__title">{order.buyerName}</p>
                  <p className="ops-row__meta">
                    {order.serviceName} · {priceText(order.priceCents)} · {formatDate(order.createdAt)}
                  </p>
                  <p className="ops-row__meta">
                    <a href={`mailto:${order.email}`}>{order.email}</a>
                  </p>
                  {order.links.length > 0 && (
                    <p className="ops-row__meta paid-order-links">
                      Links:{' '}
                      {order.links.map((link, index) => {
                        const safe = safeLink(link);
                        return (
                          <React.Fragment key={link + index}>
                            {index > 0 && ' · '}
                            {safe ? (
                              <a href={safe} target="_blank" rel="noopener noreferrer">
                                {link} <ExternalLink size={12} aria-hidden="true" />
                              </a>
                            ) : link}
                          </React.Fragment>
                        );
                      })}
                    </p>
                  )}
                  {order.files.length > 0 && (
                    <p className="ops-row__meta paid-order-links">
                      Files:{' '}
                      {order.files.map((file, index) => (
                        <React.Fragment key={file.id}>
                          {index > 0 && ' · '}
                          <a href={fileUrl(file.url || `/api/paid-service-files/${file.id}`)} target="_blank" rel="noopener noreferrer">
                            {file.name} <ExternalLink size={12} aria-hidden="true" />
                          </a>
                        </React.Fragment>
                      ))}
                    </p>
                  )}
                  {order.notes && <p className="ops-row__meta ops-row__meta--sub">Notes: {order.notes}</p>}
                </div>
                <div className="paid-order-action">
                  <label className="label" htmlFor={`paid-status-${order.id}`}>Status</label>
                  <select
                    id={`paid-status-${order.id}`}
                    className="input paid-status"
                    value={order.status}
                    disabled={busyId === order.id}
                    onChange={(e) => updateStatus(order.id, e.target.value)}
                  >
                    {PAID_ORDER_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                    {!(PAID_ORDER_STATUSES as readonly string[]).includes(order.status) && (
                      <option value={order.status}>{order.status}</option>
                    )}
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
