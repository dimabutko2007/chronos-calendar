import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function VerifyEmailPage() {
  const { refreshUser } = useAuth();
  const [token] = useState(() => window.location.hash.slice(1));
  const [message, setMessage] = useState('Confirming your email address...');
  const [status, setStatus] = useState('loading');
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    async function confirmEmail() {
      try {
        await api.post('/auth/verify-email', { token });
        window.history.replaceState(null, '', window.location.pathname);
        await refreshUser();
        setMessage('Your email address has been confirmed. Thank you for being part of Chronos.');
        setStatus('success');
      } catch (err) {
        setMessage(err.message);
        setStatus('error');
      }
    }
    confirmEmail();
  }, [token, refreshUser]);

  return <div className="min-h-screen flex items-center justify-center p-4">
    <div className="glass-elevated w-full max-w-md rounded-2xl border border-[var(--border-grid)] p-6 shadow-2xl text-center space-y-4">
      <h1 className="font-display font-bold text-xl">Confirm Your Email</h1>
      <p className="text-sm text-[var(--text-muted)]">{message}</p>
      {status !== 'loading' && <Link to="/" className="inline-block px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] font-semibold">Open Chronos</Link>}
    </div>
  </div>;
}
