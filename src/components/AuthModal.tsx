import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { AlertCircle, Lock, Mail, Music2, User, X } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: any, token: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onLoginSuccess }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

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
      <div className="modal__card" role="dialog" aria-modal="true" aria-labelledby="auth-title">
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
                  style={{ position: 'absolute', left: 11, top: '50%', translate: '0 -50%', width: 14, height: 14, color: 'var(--muted)' }}
                />
                <input
                  type="text"
                  required
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Softmap"
                  className="input"
                  style={{ paddingLeft: 33 }}
                />
              </div>
            </div>
          )}

          <div className="field">
            <label className="label">Email</label>
            <div style={{ position: 'relative' }}>
              <Mail
                aria-hidden="true"
                style={{ position: 'absolute', left: 11, top: '50%', translate: '0 -50%', width: 14, height: 14, color: 'var(--muted)' }}
              />
              <input
                type="email"
                required
                autoFocus={!isRegister}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@domain.com"
                className="input"
                style={{ paddingLeft: 33 }}
              />
            </div>
          </div>

          <div className="field">
            <label className="label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock
                aria-hidden="true"
                style={{ position: 'absolute', left: 11, top: '50%', translate: '0 -50%', width: 14, height: 14, color: 'var(--muted)' }}
              />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input"
                style={{ paddingLeft: 33 }}
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn btn--accent btn--block">
            {loading ? 'One moment…' : isRegister ? 'Create artist account' : 'Sign in'}
          </button>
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
