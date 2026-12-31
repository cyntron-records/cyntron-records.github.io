import React, { useState } from 'react';
import { ExternalLink, Pencil, Plus, Trash2, X } from 'lucide-react';
import { ActionFeed } from './ActionFeed';
import { when, type QueueAction, type VastArtist, type VastData } from './shared';

type ArtistForm = { name: string; spotify: string; apple: string };
const emptyForm: ArtistForm = { name: '', spotify: '', apple: '' };

/** Saved artists page: matches the Vast Artists page (name, Spotify link, Apple Music link). */
export const VastArtists: React.FC<{ data: VastData; queue: QueueAction }> = ({ data, queue }) => {
  const [form, setForm] = useState<ArtistForm>(emptyForm);
  const [editing, setEditing] = useState('');
  const [edit, setEdit] = useState<ArtistForm>(emptyForm);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const list = data.artistList || [];

  const queueArtist = async (key: string, body: any, okText: string) => {
    setBusy(key); setError(''); setNotice('');
    try {
      await queue('/api/vast/artists', body);
      setNotice(okText);
      return true;
    } catch (e: any) {
      setError(e?.message || 'Could not queue the artist change.');
      return false;
    } finally {
      setBusy('');
    }
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Enter the artist name.'); return; }
    const ok = await queueArtist('add', { action: 'add', name: form.name.trim(), spotify: form.spotify.trim(), apple: form.apple.trim() },
      'Artist queued. The watcher saves it on Vast in a few seconds.');
    if (ok) setForm(emptyForm);
  };

  const saveEdit = async (e: React.FormEvent, a: VastArtist) => {
    e.preventDefault();
    if (!edit.name.trim()) { setError('Enter the artist name.'); return; }
    const ok = await queueArtist('edit:' + a.id, { action: 'update', id: a.id, name: edit.name.trim(), spotify: edit.spotify.trim(), apple: edit.apple.trim() },
      'Artist change queued. The watcher saves it on Vast in a few seconds.');
    if (ok) { setEditing(''); setEdit(emptyForm); }
  };

  const remove = async (a: VastArtist) => {
    if (!window.confirm(`Remove “${a.name}” from saved Vast artists?\n\nReleases that already use this artist keep the name on Vast.`)) return;
    const ok = await queueArtist('remove:' + a.id, { action: 'remove', id: a.id, name: a.name },
      'Artist removal queued. The watcher removes it on Vast in a few seconds.');
    if (ok && editing === a.id) { setEditing(''); setEdit(emptyForm); }
  };

  return (
    <div className="vw-page">
      <section className="vw-card" aria-labelledby="vw-artist-add-h">
        <div className="vw-card__head">
          <h3 id="vw-artist-add-h" className="vw-h3">Add a saved artist</h3>
        </div>
        <p className="hint">Saved artists appear in the artist list on Vast and in the New release form here. The watcher saves the change on Vast when it is online.</p>
        <form className="vw-form" onSubmit={(e) => void add(e)} noValidate>
          <div className="vw-grid">
            <div className="field">
              <label className="label" htmlFor="vw-artist-name">Artist name</label>
              <input id="vw-artist-name" className="input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Artist name" />
            </div>
            <div className="field">
              <label className="label" htmlFor="vw-artist-spotify">Spotify link (optional)</label>
              <input id="vw-artist-spotify" className="input" value={form.spotify} onChange={(e) => setForm((f) => ({ ...f, spotify: e.target.value }))} placeholder="https://open.spotify.com/artist/…" />
            </div>
            <div className="field">
              <label className="label" htmlFor="vw-artist-apple">Apple Music link (optional)</label>
              <input id="vw-artist-apple" className="input" value={form.apple} onChange={(e) => setForm((f) => ({ ...f, apple: e.target.value }))} placeholder="https://music.apple.com/artist/…" />
            </div>
          </div>
          <div className="vw-form__foot vw-form__foot--compact">
            <button type="submit" className="btn btn--accent btn--sm" disabled={busy === 'add'}>
              <Plus aria-hidden="true" /> {busy === 'add' ? 'Saving…' : 'Add artist'}
            </button>
          </div>
        </form>
      </section>

      {error && <p className="notice notice--err" role="alert"><span>{error}</span></p>}
      {notice && <p className="notice notice--ok" role="status"><span>{notice}</span></p>}

      <section className="vw-card" aria-labelledby="vw-artists-h">
        <div className="vw-card__head">
          <h3 id="vw-artists-h" className="vw-h3">Saved artists</h3>
          <span className="vw-count">{list.length}</span>
        </div>
        {list.length === 0 ? (
          <div className="vw-empty">
            <p className="vw-empty__text">
              {data.syncedAt ? 'No saved artists were found on Vast yet. Add one above.' : 'Saved artists appear here after the watcher syncs Vast.'}
            </p>
          </div>
        ) : (
          <div className="vw-list">
            {list.map((a) => (
              <div className="vw-artist" key={a.id || a.name}>
                {editing === a.id ? (
                  <form className="vw-form" onSubmit={(e) => void saveEdit(e, a)} noValidate>
                    <div className="vw-grid">
                      <div className="field">
                        <label className="label" htmlFor={`vw-edit-name-${a.id}`}>Artist name</label>
                        <input id={`vw-edit-name-${a.id}`} className="input" value={edit.name} onChange={(e) => setEdit((f) => ({ ...f, name: e.target.value }))} />
                      </div>
                      <div className="field">
                        <label className="label" htmlFor={`vw-edit-spotify-${a.id}`}>Spotify link</label>
                        <input id={`vw-edit-spotify-${a.id}`} className="input" value={edit.spotify} onChange={(e) => setEdit((f) => ({ ...f, spotify: e.target.value }))} placeholder="https://open.spotify.com/artist/…" />
                      </div>
                      <div className="field">
                        <label className="label" htmlFor={`vw-edit-apple-${a.id}`}>Apple Music link</label>
                        <input id={`vw-edit-apple-${a.id}`} className="input" value={edit.apple} onChange={(e) => setEdit((f) => ({ ...f, apple: e.target.value }))} placeholder="https://music.apple.com/artist/…" />
                      </div>
                    </div>
                    <div className="vw-item__foot">
                      <button type="submit" className="btn btn--accent btn--sm" disabled={busy === 'edit:' + a.id}>
                        {busy === 'edit:' + a.id ? 'Saving…' : 'Save change'}
                      </button>
                      <button type="button" className="btn btn--ghost btn--sm" onClick={() => { setEditing(''); setEdit(emptyForm); }}>
                        <X aria-hidden="true" /> Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="vw-artist__main">
                      <p className="vw-artist__name">{a.name}</p>
                      <div className="vw-links">
                        {a.spotify && <a className="vw-link" href={a.spotify} target="_blank" rel="noreferrer">Spotify <ExternalLink aria-hidden="true" /></a>}
                        {a.apple && <a className="vw-link" href={a.apple} target="_blank" rel="noreferrer">Apple Music <ExternalLink aria-hidden="true" /></a>}
                        {!a.spotify && !a.apple && <span className="hint">No streaming links</span>}
                      </div>
                    </div>
                    <div className="vw-item__actions">
                      <button type="button" className="vw-xbtn" disabled={!a.id} title={a.id ? 'Edit artist' : 'Reload the page first'} onClick={() => { setEditing(a.id); setEdit({ name: a.name, spotify: a.spotify || '', apple: a.apple || '' }); }} aria-label={`Edit ${a.name}`}><Pencil aria-hidden="true" /></button>
                      <button type="button" className="vw-xbtn vw-xbtn--danger" disabled={!a.id || busy === 'remove:' + a.id} title={a.id ? 'Remove artist' : 'Reload the page first'} onClick={() => void remove(a)} aria-label={`Remove ${a.name}`}><Trash2 aria-hidden="true" /></button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
        {data.syncedAt && <p className="hint">Synced from Vast {when(data.syncedAt)}.</p>}
      </section>
      <ActionFeed actions={data.actions} kinds={['artist_add', 'artist_update', 'artist_remove']} />
    </div>
  );
};
