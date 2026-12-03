import React, { useState } from 'react';
import { useTasks } from '../context/TaskContext';
import { formatAuthError } from '../services/firebase';
import { X, Lock, LogOut, RefreshCw, Check } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const {
    user,
    profile,
    syncStatus,
    syncError,
    lastSyncedAt,
    syncNow,
    signInGoogle,
    signInEmail,
    signUpEmail,
    signInGuest,
    signOut
  } = useTasks();

  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleGoogleAuth = async () => {
    setErrorMessage('');
    setIsSubmitting(true);
    try {
      await signInGoogle();
      onClose();
    } catch (err: unknown) {
      setErrorMessage(formatAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);
    try {
      if (isRegistering) {
        await signUpEmail(email, password);
      } else {
        await signInEmail(email, password);
      }
      onClose();
    } catch (err: unknown) {
      setErrorMessage(formatAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGuestAuth = async () => {
    setErrorMessage('');
    setIsSubmitting(true);
    try {
      await signInGuest();
      onClose();
    } catch (err: unknown) {
      setErrorMessage(formatAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="bottom-sheet" onClick={e => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px'
          }}
        >
          <h2 style={{ fontSize: 'var(--text-md)', fontWeight: 500 }}>
            {user && !user.isAnonymous ? 'Account' : 'Sign in'}
          </h2>
          <button onClick={onClose} className="btn-icon" aria-label="Close">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        {user && !user.isAnonymous ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div
              style={{
                padding: '16px',
                backgroundColor: 'var(--bg-raised)',
                borderRadius: '12px',
                border: '1px solid var(--border-hairline)',
                display: 'flex',
                alignItems: 'center',
                gap: '12px'
              }}
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt=""
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '10px',
                    objectFit: 'cover',
                    border: '1px solid var(--border-hairline)'
                  }}
                />
              ) : (
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '10px',
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-hairline)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 'var(--text-md)',
                    fontWeight: 500,
                    color: 'var(--text-primary)'
                  }}
                >
                  {(user.email?.[0] || 'U').toUpperCase()}
                </div>
              )}

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 'var(--text-base)', fontWeight: 500 }}>
                  {user.displayName || user.email?.split('@')[0] || 'Account'}
                </div>
                <div
                  style={{
                    fontSize: 'var(--text-xs)',
                    color: 'var(--text-secondary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {user.email}
                </div>
                <div className="mono" style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Score saved: {profile.score} pts
                </div>
              </div>
            </div>

            {/* Cloud Sync Status */}
            <div
              style={{
                padding: '12px',
                borderRadius: '10px',
                backgroundColor: syncStatus === 'error' ? 'var(--negative-soft)' : 'var(--bg-recessed)',
                border: '1px solid var(--border-hairline)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px'
              }}
            >
              <div style={{ fontSize: 'var(--text-xs)', color: syncStatus === 'error' ? 'var(--negative)' : 'var(--text-secondary)' }}>
                {syncStatus === 'syncing'
                  ? 'Saving score and tasks to Firebase...'
                  : syncStatus === 'error'
                  ? syncError || 'Sync issue detected'
                  : lastSyncedAt
                  ? `Synced to Firebase (${new Date(lastSyncedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })})`
                  : 'Connected to Firebase'}
              </div>
              <button onClick={syncNow} className="btn-quiet" style={{ height: '32px' }}>
                {syncStatus === 'synced' ? (
                  <Check size={14} strokeWidth={1.5} color="var(--positive)" />
                ) : (
                  <RefreshCw size={14} strokeWidth={1.5} />
                )}
                <span>Sync now</span>
              </button>
            </div>

            <button
              onClick={async () => {
                await signOut();
                onClose();
              }}
              className="btn-secondary"
              style={{ width: '100%' }}
            >
              <LogOut size={16} strokeWidth={1.5} />
              <span>Sign out</span>
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              Sign in with Google or Email to save your score, tasks, and notes to your account.
            </p>

            {errorMessage && (
              <div
                style={{
                  padding: '12px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--negative-soft)',
                  color: 'var(--negative)',
                  border: '1px solid rgba(229, 72, 77, 0.24)',
                  fontSize: 'var(--text-xs)',
                  lineHeight: 1.45
                }}
              >
                {errorMessage}
              </div>
            )}

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleGoogleAuth}
              className="btn-secondary"
              style={{ width: '100%', height: '44px' }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                color: 'var(--text-muted)',
                fontSize: 'var(--text-xs)'
              }}
            >
              <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-hairline)' }} />
              <span>or</span>
              <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-hairline)' }} />
            </div>

            <form onSubmit={handleEmailAuth} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: 'var(--text-xs)',
                    color: 'var(--text-secondary)',
                    marginBottom: '6px'
                  }}
                >
                  Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: 'var(--text-xs)',
                    color: 'var(--text-secondary)',
                    marginBottom: '6px'
                  }}
                >
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                />
              </div>

              <button type="submit" disabled={isSubmitting} className="btn-primary">
                <Lock size={15} strokeWidth={1.5} />
                <span>{isRegistering ? 'Create account' : 'Sign in with email'}</span>
              </button>
            </form>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <button
                type="button"
                onClick={() => {
                  setIsRegistering(!isRegistering);
                  setErrorMessage('');
                }}
                style={{ color: 'var(--accent)', fontSize: 'var(--text-xs)' }}
              >
                {isRegistering ? 'Already have an account' : 'Create a new account'}
              </button>

              <button
                type="button"
                onClick={handleGuestAuth}
                disabled={isSubmitting}
                style={{ color: 'var(--text-muted)', fontSize: 'var(--text-xs)' }}
              >
                Continue as guest
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
