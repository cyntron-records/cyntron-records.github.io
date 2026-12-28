import React, { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { AlertCircle, Lock, Mail, Music2, User, X } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: any, token: string) => void;
  returnFocusRef: React.RefObject<HTMLElement | null>;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onLoginSuccess, returnFocusRef }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const card = cardRef.current;
      if (!card) return;
      const focusable = Array.from(
        card.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((node) => node.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey) {
        if (active === first || !card.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !card.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKey);
      const target = returnFocusRef.current;
      if (target?.isConnected) target.focus({ preventScroll: true });
    };
  }, [isOpen, returnFocusRef]);

  // Free servers can take up to a minute to wake up. Tell the visitor what is happening.
  useEffect(() => {
    if (!loading) {
      setSlow(false);
      return;
    }
    const timer = window.setTimeout(() => setSlow(true), 4000);
    return () => window.clearTimeout(timer);
  }, [loading]);

  if (!isOpen) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = isRegister
        ? await api('/api/auth/register', { method: 'POST', body: { name, email, password } })
        : await api('/api/auth/login', { method: 'POST', body: { email, password } });

      onLoginSuccess(data.user, data.token);
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setIsRegister((value) => !value);
    setError('');
  };

  return (
    <div
      className="modal"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div ref={cardRef} className="modal__card" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="modal__close" onClick={onClose} aria-label="Close">
          <X aria-hidden="true" />
        </button>

        <span className="modal__mark" aria-hidden="true">
          <Music2 />
        </span>
        <h2 className="modal__title" id="auth-title">
          {isRegister ? 'Join the roster' : 'Artist sign in'}
        </h2>
        <p className="modal__sub">
          {isRegister
            ? 'Create an account to submit demos and follow their status.'
            : 'Access your submissions, releases and A&R notes.'}
        </p>

        {error && (
          <div className="notice notice--err" role="alert" style={{ marginTop: 16 }}>
            <AlertCircle aria-hidden="true" /> <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form" style={{ marginTop: 18 }}>
          {isRegister && (
            <div className="field">
              <label className="label">Artist / producer name</label>
              <div style={{ position: 'relative' }}>
                <User
                  aria-hidden="true"
                  style={{ position: 'absolute', left: 13, top: '50%', translate: '0 -50%', width: 16, height: 16, color: 'var(--muted)' }}
                />
                <input
                  type="text"
                  required
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Softmap"
                  className="input"
                  style={{ paddingLeft: 38 }}
                />
              </div>
            </div>
          )}

          <div className="field">
            <label className="label">Email</label>
            <div style={{ position: 'relative' }}>
              <Mail
                aria-hidden="true"
                style={{ position: 'absolute', left: 13, top: '50%', translate: '0 -50%', width: 16, height: 16, color: 'var(--muted)' }}
              />
              <input
                type="email"
                required
                autoFocus={!isRegister}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@domain.com"
                className="input"
                style={{ paddingLeft: 38 }}
              />
            </div>
          </div>

          <div className="field">
            <label className="label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock
                aria-hidden="true"
                style={{ position: 'absolute', left: 13, top: '50%', translate: '0 -50%', width: 16, height: 16, color: 'var(--muted)' }}
              />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input"
                style={{ paddingLeft: 38 }}
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn btn--accent btn--block">
            {loading ? (slow ? 'Still waking the server…' : 'One moment…') : isRegister ? 'Create artist account' : 'Sign in'}
          </button>
          {loading && slow && (
            <p className="modal__hint" role="status">
              The free server was asleep. Waking it can take up to a minute. Keep this window open.
            </p>
          )}
        </form>

        <p className="modal__switch">
          {isRegister ? 'Already have an account?' : 'No artist account yet?'}{' '}
          <button type="button" onClick={switchMode}>
            {isRegister ? 'Sign in' : 'Register'}
          </button>
        </p>
      </div>
    </div>
  );
};
