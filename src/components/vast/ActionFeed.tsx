import React from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { actionTitle, when, type VastAction } from './shared';

const STATE_LABEL: Record<string, string> = {
  queued: 'Waiting for the watcher', running: 'Running on Vast…', done: 'Done on Vast', error: 'Failed on Vast',
};

/** Shows the newest queued / running / done actions of the given kinds. */
export const ActionFeed: React.FC<{ actions: VastAction[]; kinds: string[] }> = ({ actions, kinds }) => {
  const list = actions.filter((a) => kinds.includes(a.kind)).slice(0, 5);
  if (!list.length) return null;
  return (
    <div className="vw-feed" aria-live="polite">
      {list.map((a) => (
        <p key={a.id} className={`vw-feed__row vw-feed__row--${a.status}`}>
          {a.status === 'error' ? <AlertCircle aria-hidden="true" />
            : a.status === 'done' ? <CheckCircle2 aria-hidden="true" />
              : <Loader2 aria-hidden="true" className={a.status === 'running' ? 'vw-spin' : undefined} />}
          <span className="vw-feed__text">
            <strong>{actionTitle(a)}</strong> · {STATE_LABEL[a.status] || a.status}
            {a.status === 'error' && a.error ? ' — ' + a.error : ''}
          </span>
          <span className="vw-feed__time">{when(a.updatedAt || a.createdAt)}</span>
        </p>
      ))}
    </div>
  );
};
