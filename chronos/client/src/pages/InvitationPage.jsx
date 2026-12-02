import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function InvitationPage() {
  const { isAuthenticated, loading } = useAuth();
  const [token] = useState(() => window.location.hash.slice(1));
  const [message, setMessage] = useState('Accepting your invitation...');
  const [done, setDone] = useState(false);
  const started = useRef(false);
  useEffect(() => {
    if (loading || !isAuthenticated || started.current) return;
    started.current = true;
    api.post('/notifications/respond', { token, status: 'accepted' }).then(() => {
      sessionStorage.removeItem('chronos_invitation');
      window.history.replaceState(null, '', window.location.pathname);
      setMessage('Invitation accepted. Your expedition awaits.');
      setDone(true);
    }).catch((err) => { setMessage(err.message); setDone(true); });
  }, [loading, isAuthenticated, token]);
  function remember() { sessionStorage.setItem('chronos_invitation', token); }
  return <div className="min-h-screen flex items-center justify-center p-4"><div className="glass-elevated w-full max-w-md rounded-2xl border border-[var(--border-grid)] p-6 shadow-2xl text-center space-y-4">
    <h1 className="font-display font-bold text-xl">Expedition Invitation</h1>
    {!loading && !isAuthenticated ? <><p className="text-sm text-[var(--text-muted)]">Sign in with the invited account to accept this invitation.</p><div className="flex justify-center gap-3"><Link onClick={remember} to="/login" className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] font-semibold">Sign In</Link><Link onClick={remember} to="/register" className="px-4 py-2 rounded-xl border border-[var(--border-grid)] font-semibold">Register</Link></div></> : <><p className="text-sm text-[var(--text-muted)]">{message}</p>{done && <Link to="/" className="inline-block px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] font-semibold">Open Chronos</Link>}</>}
  </div></div>;
}
