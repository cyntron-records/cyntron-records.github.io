import React, { useEffect, useState } from 'react';
import { ExternalLink, Send } from 'lucide-react';
import { ActionFeed } from './ActionFeed';
import { VAST_APP, SUPPORT_TOPICS, chipClass, when, type QueueAction, type VastData } from './shared';

/** Support page: matches the Vast support form (name, email, topic, message) and lists your tickets. */
export const VastSupport: React.FC<{ data: VastData; queue: QueueAction }> = ({ data, queue }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const ac = data.account;
    if (!ac) return;
    setName((v) => v || ac.name || '');
    setEmail((v) => v || ac.email || '');
  }, [data.account]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setNotice('');
    if (!name.trim()) { setError('Enter your name.'); return; }
    const at = email.trim().indexOf('@');
    if (at < 1 || email.trim().indexOf('.', at) < at + 2 || email.includes(' ') || email.includes('@', at + 1)) { setError('Enter a valid email address.'); return; }
    if (!SUPPORT_TOPICS.includes(topic)) { setError('Pick what this is about.'); return; }
    if (message.trim().length < 10) { setError('Write at least 10 characters.'); return; }
    setBusy(true);
    try {
      await queue('/api/vast/support', { name: name.trim(), email: email.trim(), topic, message: message.trim() });
      setMessage('');
      setNotice('Message queued. The watcher sends it to Vast support in a few seconds.');
    } catch (err: any) {
      setError(err?.message || 'Could not queue the support message.');
    } finally {
      setBusy(false);
    }
  };

  const tickets = data.tickets || [];
  return (
    <div className="vw-page">
      <section className="vw-card" aria-labelledby="vw-support-h">
        <div className="vw-card__head">
          <h3 id="vw-support-h" className="vw-h3">Contact Vast support</h3>
        </div>
        {error && <p className="notice notice--err" role="alert"><span>{error}</span></p>}
        {notice && <p className="notice notice--ok" role="status"><span>{notice}</span></p>}
        <form className="vw-form" onSubmit={(e) => void send(e)} noValidate>
          <div className="vw-grid">
            <div className="field">
              <label className="label" htmlFor="vw-sup-name">Name</label>
              <input id="vw-sup-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
            </div>
            <div className="field">
              <label className="label" htmlFor="vw-sup-email">Email</label>
              <input id="vw-sup-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" />
            </div>
            <div className="field vw-span2">
              <label className="label" htmlFor="vw-sup-topic">What is this about?</label>
              <select id="vw-sup-topic" className="input" value={topic} onChange={(e) => setTopic(e.target.value)}>
                <option value="">Pick a topic</option>
                {SUPPORT_TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="field vw-span2">
              <label className="label" htmlFor="vw-sup-msg">Message</label>
              <textarea id="vw-sup-msg" className="input" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Tell Vast support what happened (at least 10 characters)" />
            </div>
          </div>
          <div className="vw-form__foot">
            <p className="ops-hint vw-footnote">Vast support replies to your email. The watcher sends this message with your saved Vast session.</p>
            <button type="submit" className="btn btn--accent" disabled={busy}>
              <Send aria-hidden="true" /> {busy ? 'Sending…' : 'Send message'}
            </button>
          </div>
        </form>
      </section>

      <section className="vw-card" aria-labelledby="vw-tickets-h">
        <div className="vw-card__head">
          <h3 id="vw-tickets-h" className="vw-h3">Your tickets</h3>
          <span className="vw-count">{tickets.length}</span>
        </div>
        {tickets.length === 0 ? (
          <div className="vw-empty">
            <p className="vw-empty__text">{data.syncedAt ? 'No support tickets were found on Vast.' : 'Tickets appear here after the watcher syncs Vast.'}</p>
          </div>
        ) : (
          <div className="vw-list">
            {tickets.map((t) => (
              <article className="vw-item" key={t.id}>
                <div className="vw-item__head">
                  <div className="vw-item__titles">
                    <h4 className="vw-item__title">{t.topic || 'Support request'}{t.number ? ' #' + t.number : ''}</h4>
                    <p className="vw-item__meta">
                      {[t.messageCount ? t.messageCount + (t.messageCount === 1 ? ' message' : ' messages') : '', t.updatedAt ? 'Updated ' + when(t.updatedAt) : ''].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  {t.status && <span className={chipClass(t.status === 'closed' || t.status === 'resolved' ? 'complete' : t.status === 'open' ? 'ready' : '')}>{t.status.replace(/[_-]/g, ' ')}</span>}
                </div>
              </article>
            ))}
          </div>
        )}
        <div className="vw-item__foot">
          <a className="btn btn--ghost btn--sm" href={VAST_APP + '/support'} target="_blank" rel="noreferrer">Open Vast support <ExternalLink aria-hidden="true" /></a>
          <span className="hint">Read replies and answer Vast support on Vast.</span>
        </div>
        {data.syncedAt && <p className="hint">Synced from Vast {when(data.syncedAt)}.</p>}
      </section>
      <ActionFeed actions={data.actions} kinds={['support_message']} />
    </div>
  );
};
