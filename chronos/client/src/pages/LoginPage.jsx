import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Compass, Lock, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import TimeMachinePopover from '../components/TimeMachinePopover';

export default function LoginPage() {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter both your email/username and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ identifier: identifier.trim(), password });
      addToast('Welcome back to your Chronos Expedition!', 'success');
      const invitation = sessionStorage.getItem('chronos_invitation');
      navigate(invitation ? `/invitation#${invitation}` : '/');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed-surface-50 min-h-screen flex flex-col justify-between p-4 sm:p-6">
      <header className="relative z-30 flex items-center justify-between max-w-6xl w-full mx-auto">
        <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl glass-tablet">
          <img src="/main-icon.svg" alt="Chronos" className="w-7 h-7" />
          <span className="font-display font-bold tracking-wider text-base">CHRONOS</span>
        </div>
        <TimeMachinePopover lockOpacity />
      </header>

      <main className="flex-1 flex items-center justify-center py-8">
        <div className="w-full max-w-md glass-tablet rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-mono-num uppercase tracking-widest text-[var(--text-muted)] mb-2">
            <Compass className="w-4 h-4 text-[var(--accent-primary)]" />
            Expedition Field Journal
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl mb-1">Sign In</h1>
          <p className="text-sm text-[var(--text-muted)] mb-6">
            Access your personal and shared expedition calendars.
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                Email or Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="explorer@chronos.io"
                  required
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-grid)] text-sm focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-[var(--text-primary)] underline decoration-[var(--accent-primary)] decoration-2 underline-offset-4 hover:opacity-80 transition"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-grid)] text-sm focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] font-display font-bold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 transition shadow-md disabled:opacity-60"
            >
              {submitting ? 'Signing In...' : 'Enter Workspace'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[var(--text-muted)]">
            New to Chronos?{' '}
            <Link to="/register" className="font-semibold text-[var(--text-primary)] underline decoration-[var(--accent-primary)] decoration-2 underline-offset-4">
              Create an Explorer Account
            </Link>
          </p>
        </div>
      </main>

      <footer className="text-center text-xs text-white/75 font-mono-num">
        Chronos Calendar • Synchronized Across Eras
      </footer>
    </div>
  );
}
