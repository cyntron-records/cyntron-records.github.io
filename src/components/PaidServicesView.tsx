import React, { useRef, useState } from 'react';
import {
  AlertCircle, ArrowLeft, CalendarDays, Check, CheckCircle, Clock, FileUp, Link2, MessageCircle, Send, ShoppingBag,
} from 'lucide-react';
import { api, apiUpload } from '../api';
import { LABEL } from '../data';
import {
  PAID_FILE_ACCEPT, PAID_FILE_LIMIT, PAID_FILE_MAX_BYTES, PAID_SERVICES, paidServiceById, type PaidService,
} from '../paidServices';
import { ServicesTabs } from './ServicesTabs';

const fullUrl = (value: string) => /^https?:\/\/[^\s.]+.[^\s]+/i.test(value.trim());
const fileSize = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

const ContactPanel: React.FC<{ item: PaidService }> = ({ item }) => (
  <div className="panel paid-order-panel" id="paid-contact">
    <h2 className="panel__title">
      <MessageCircle aria-hidden="true" /> Contact first
    </h2>
    <p className="paid-contact-text">{item.contactReason}</p>
    <div className="field">
      <p className="label">What to send us</p>
      <p className="hint">{item.sendHint}</p>
    </div>
    <a
      className="btn btn--accent btn--lg btn--block"
      href={LABEL.discordInvite}
      target="_blank"
      rel="noopener noreferrer"
    >
      <MessageCircle aria-hidden="true" /> Contact the label on Discord
    </a>
    <p className="hint">No order is saved and no payment is taken until we confirm the fix is possible.</p>
  </div>
);

type Done = { emailed: boolean; buyerName: string; email: string; serviceName: string; priceUsd: number; priceNote: string; fileCount: number };

const OrderForm: React.FC<{ item: PaidService }> = ({ item }) => {
  const [buyerName, setBuyerName] = useState('');
  const [email, setEmail] = useState('');
  const [links, setLinks] = useState('');
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [fileKey, setFileKey] = useState(0);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<Done | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const pickFiles = (picked: File[]) => {
    setError('');
    if (picked.length > PAID_FILE_LIMIT) {
      setError(`Attach up to ${PAID_FILE_LIMIT} files.`);
      setFiles([]);
      return;
    }
    const big = picked.find((file) => file.size > PAID_FILE_MAX_BYTES);
    if (big) {
      setError(`${big.name} is too big. The limit is 15 MB per file.`);
      setFiles([]);
      return;
    }
    setFiles(picked);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    const linkLines = links.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    if (linkLines.length > 10) {
      setError('Add up to 10 links.');
      return;
    }
    if (linkLines.some((line) => !fullUrl(line))) {
      setError('Enter full links that start with https://. Put one link on each line.');
      return;
    }
    if (!notes.trim()) {
      setError('Tell us about your release and what you need in the notes box.');
      return;
    }

    setSending(true);
    try {
      const uploaded: { id: string }[] = [];
      for (const file of files) {
        const res = await apiUpload<{ ok: boolean; file: { id: string; name: string } }>(file, 'art', '/api/paid-service-uploads');
        uploaded.push({ id: res.file.id });
      }
      const res = await api<{ ok: boolean; emailed: boolean }>('/api/paid-service-orders', {
        method: 'POST',
        body: {
          service: item.id,
          buyerName: buyerName.trim(),
          email: email.trim(),
          links: linkLines.join('\n'),
          files: uploaded,
          notes: notes.trim(),
        },
      });
      setDone({
        emailed: !!res.emailed,
        buyerName: buyerName.trim(),
        email: email.trim(),
        serviceName: item.name,
        priceUsd: item.priceUsd,
        priceNote: item.priceNote,
        fileCount: uploaded.length,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setError(err?.message || 'Could not send your order. Try again.');
    } finally {
      setSending(false);
    }
  };

  const reset = () => {
    setBuyerName(''); setEmail(''); setLinks(''); setNotes(''); setFiles([]);
    setFileKey((key) => key + 1); setError(''); setDone(null);
  };

  if (done) {
    return (
      <div className="panel jl-thanks paid-order-panel" role="status" id="paid-order">
        <span className="jl-thanks__icon" aria-hidden="true"><CheckCircle /></span>
        <h2>Order request received.</h2>
        <p>
          Thank you, {done.buyerName || 'artist'}. We received your order request for <strong>{done.serviceName}</strong>{' '}
          (${done.priceUsd}, {done.priceNote}).
        </p>
        <p>
          This is an order request, not a payment. We reply to <strong>{done.email}</strong> with the next step and payment
          details. No card payment is taken on this site.
          {done.fileCount > 0 && ` ${done.fileCount} attached ${done.fileCount === 1 ? 'file is' : 'files are'} saved with your order.`}
        </p>
        {!done.emailed && (
          <p className="jl-quiet">Email notices are off right now. Your order is saved, and the team will still see it.</p>
        )}
        <button type="button" className="btn btn--ghost" onClick={reset}>Send another order</button>
      </div>
    );
  }

  return (
    <div className="panel paid-order-panel" id="paid-order">
      <h2 className="panel__title"><ShoppingBag aria-hidden="true" /> Order this service</h2>
      <p className="panel__hint" style={{ marginBottom: 14 }}>
        Fields marked with * are required. This is an order request, not a payment. We reply by email with the next step
        and payment details. No card payment is taken on this site.
      </p>
      <div className="paid-order__what">
        <b>{item.name}</b>
        <span>${item.priceUsd} · {item.priceNote}</span>
      </div>
      <p className="paid-send"><strong>What to send:</strong> {item.sendHint}</p>

      {error && (
        <div className="notice notice--err" style={{ marginBottom: 16 }} role="alert">
          <AlertCircle aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={submit} className="form">
        <div className="row-2">
          <div className="field">
            <label className="label" htmlFor="paid-name">Your name *</label>
            <input id="paid-name" type="text" required maxLength={120} className="input" value={buyerName}
              onChange={(e) => { setError(''); setBuyerName(e.target.value); }} placeholder="Artist, producer or label name" />
          </div>
          <div className="field">
            <label className="label" htmlFor="paid-email">Email *</label>
            <input id="paid-email" type="email" required maxLength={200} autoComplete="email" className="input" value={email}
              onChange={(e) => { setError(''); setEmail(e.target.value); }} placeholder="you@example.com" />
          </div>
        </div>

        <div className="field">
          <label className="label" htmlFor="paid-links"><Link2 aria-hidden="true" /> Links (optional)</label>
          <textarea id="paid-links" maxLength={1500} rows={3} className="input" value={links}
            onChange={(e) => { setError(''); setLinks(e.target.value); }} placeholder={'https://... (one link per line)'} />
          <p className="hint">Paste track, cover, artwork or file links, one per line. Leave it empty if you have none.</p>
        </div>

        <div className="field">
          <label className="label" htmlFor={`paid-files-${item.id}`}><FileUp aria-hidden="true" /> Files (optional)</label>
          <input key={fileKey} ref={fileRef} id={`paid-files-${item.id}`} type="file" multiple accept={PAID_FILE_ACCEPT}
            className="input vw-file" onChange={(e) => pickFiles(Array.from(e.target.files || []))} />
          <p className="hint">Up to {PAID_FILE_LIMIT} files, 15 MB each: images, audio, video, PDF, ZIP, DOC, DOCX or TXT. Or use links above.</p>
          {files.length > 0 && (
            <ul className="paid-files" aria-label="Selected files">
              {files.map((file) => (
                <li key={file.name + file.size}>
                  <span>{file.name}</span>
                  <small>{fileSize(file.size)}</small>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="field">
          <label className="label" htmlFor="paid-notes">Notes *</label>
          <textarea id="paid-notes" required maxLength={2000} rows={5} className="input" value={notes}
            onChange={(e) => { setError(''); setNotes(e.target.value); }} placeholder={item.notesPlaceholder} />
          <p className="hint">{notes.length} / 2000</p>
        </div>

        <div className="jl-actions">
          <button type="submit" className="btn btn--accent btn--lg" disabled={sending}>
            <Send aria-hidden="true" /> {sending ? 'Sending…' : 'Send order request'}
          </button>
          <span className="hint">No account is needed. No card payment on this site; we send payment details by email.</span>
        </div>
      </form>
    </div>
  );
};

const PriceBlock: React.FC<{ item: PaidService }> = ({ item }) => (
  <div className="paid-price">
    <p className="pb-card__price">
      <span className="pb-card__amount">${item.priceUsd}</span>
      <span className="pb-card__once">{item.priceNote}</span>
    </p>
    {item.tag && <span className="pb-card__tag">{item.tag}</span>}
  </div>
);

const HowItWorks: React.FC<{ steps: string[] }> = ({ steps }) => (
  <div className="pb-card__section">
    <h3>How it works</h3>
    <ol className="paid-steps">
      {steps.map((step) => <li key={step}>{step}</li>)}
    </ol>
  </div>
);

const PaidOverview: React.FC = () => (
  <>
    <div className="wrap">
      <ServicesTabs active="paid" />
      <div className="page-head">
        <p className="eyebrow"><ShoppingBag size={14} aria-hidden="true" /> Services</p>
        <h1 className="h1">Paid <em>services</em></h1>
        <p className="lede">
          Small paid jobs from the label team: edits, clips, lyric videos, cover templates, press pages, release checks,
          captions, tags and setup work. Pick a card to see the full details and order. Orders are requests, not
          payments: we confirm by email before work starts. No card payment is taken on this site.
        </p>
      </div>
    </div>

    <div className="wrap section--tight">
      <div className="pb-grid">
        {PAID_SERVICES.map((item) => (
          <article key={item.id} className="pb-card">
            <div className="pb-card__top">
              <div>
                <h2 className="pb-card__name">{item.name}</h2>
                <p className="pb-card__price">
                  <span className="pb-card__amount">${item.priceUsd}</span>
                  <span className="pb-card__once">{item.priceNote}</span>
                </p>
              </div>
              {item.tag && <span className="pb-card__tag">{item.tag}</span>}
            </div>
            <p className="pb-card__blurb">{item.tagline}</p>

            <div className="pb-card__section">
              <h3>What you get</h3>
              <ul className="pb-card__list">
                {item.includes.map((line) => (
                  <li key={line}><Check aria-hidden="true" /><span>{line}</span></li>
                ))}
              </ul>
            </div>

            <HowItWorks steps={item.steps} />

            <p className="pb-card__delivery">
              <Clock aria-hidden="true" />
              <span><strong>Delivery:</strong> {item.delivery}</span>
            </p>

            <a className={`btn btn--block pb-card__choose ${item.orderable ? 'btn--accent' : 'btn--ghost'}`} href={`#/services/paid/${item.id}`}>
              {item.orderable ? `See details and order ${item.name}` : 'See details and contact'}
            </a>
          </article>
        ))}
      </div>

      <p className="pb-fineprint">
        <CalendarDays aria-hidden="true" />
        <span>
          Every order is a request: we reply by email with the next step and payment details before work starts. Ideas
          marked Contact first cannot take orders yet.
        </span>
      </p>
    </div>
  </>
);

const PaidDetail: React.FC<{ item: PaidService }> = ({ item }) => (
  <>
    <div className="wrap">
      <ServicesTabs active="paid" />
      <p className="paid-back"><a href="#/services/paid"><ArrowLeft aria-hidden="true" /> All paid services</a></p>
      <div className="page-head">
        <p className="eyebrow"><ShoppingBag size={14} aria-hidden="true" /> Services · Paid services</p>
        <h1 className="h1">{item.name}</h1>
        <p className="lede">{item.tagline}</p>
      </div>
    </div>

    <div className="wrap section--tight">
      <div className="paid-detail">
        <article className="pb-card paid-detail__info">
          <div className="pb-card__top">
            <PriceBlock item={item} />
          </div>

          <div className="pb-card__section">
            <h3>What you get</h3>
            <ul className="pb-card__list">
              {item.includes.map((line) => (
                <li key={line}><Check aria-hidden="true" /><span>{line}</span></li>
              ))}
            </ul>
          </div>

          <HowItWorks steps={item.steps} />

          <p className="pb-card__delivery">
            <Clock aria-hidden="true" />
            <span><strong>Delivery:</strong> {item.delivery}</span>
          </p>

          <p className="paid-send"><strong>What to send:</strong> {item.sendHint}</p>
          {item.note && <p className="paid-note"><AlertCircle aria-hidden="true" /> <span>{item.note}</span></p>}
        </article>

        {item.orderable ? <OrderForm item={item} /> : <ContactPanel item={item} />}
      </div>
    </div>
  </>
);

export const PaidServicesView: React.FC<{ slug?: string }> = ({ slug = '' }) => {
  if (!slug) return <PaidOverview />;
  const item = paidServiceById(slug);
  if (item) return <PaidDetail item={item} />;
  return (
    <>
      <div className="wrap">
        <ServicesTabs active="paid" />
        <p className="paid-back"><a href="#/services/paid"><ArrowLeft aria-hidden="true" /> All paid services</a></p>
        <div className="page-head">
          <p className="eyebrow"><ShoppingBag size={14} aria-hidden="true" /> Services · Paid services</p>
          <h1 className="h1">Service <em>not found</em></h1>
          <p className="lede">That paid service does not exist. Go back to the list to see all paid services.</p>
        </div>
        <a className="btn btn--accent" href="#/services/paid"><ShoppingBag aria-hidden="true" /> See all paid services</a>
      </div>
    </>
  );
};
