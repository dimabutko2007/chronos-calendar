import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Compass, KeyRound, Lock } from 'lucide-react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import TimeMachinePopover from '../components/TimeMachinePopover';

export default function ResetPasswordPage() {
  const { addToast } = useToast();

  const [token] = useState(() => window.location.hash.slice(1).trim());
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  const hasValidTokenFormat = /^[a-f0-9]{64}$/.test(token);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      setDone(true);
      addToast('Password updated! You can now sign in.', 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed-surface-50 min-h-screen flex flex-col justify-between p-4 sm:p-6">
      <header className="relative z-30 flex items-center justify-between max-w-6xl w-full mx-auto">
        <Link to="/login" className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl glass-tablet">
          <img src="/main-icon.svg" alt="Chronos" className="w-7 h-7" />
          <span className="font-display font-bold tracking-wider text-base">CHRONOS</span>
        </Link>
        <TimeMachinePopover lockOpacity />
      </header>

      <main className="flex-1 flex items-center justify-center py-8">
        <div className="w-full max-w-md glass-tablet rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-mono-num uppercase tracking-widest text-[var(--text-muted)] mb-2">
            <Compass className="w-4 h-4 text-[var(--accent-primary)]" />
            Security Reset
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl mb-1">Set New Password</h1>
          <p className="text-sm text-[var(--text-muted)] mb-6">
            Choose a strong password for your Chronos Expedition account.
          </p>

          {!hasValidTokenFormat ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-medium">
                This password reset link is invalid or incomplete. Please request a new reset link.
              </div>
              <Link
                to="/forgot-password"
                className="w-full py-2.5 px-4 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] font-display font-bold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 transition shadow-md"
              >
                Request New Link
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : done ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-sm flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[var(--text-primary)] mb-1">Password updated</p>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    Your password has been reset successfully. You can now sign in with your new credentials.
                  </p>
                </div>
              </div>
              <Link
                to="/login"
                className="w-full py-2.5 px-4 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] font-display font-bold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 transition shadow-md"
              >
                Go to Sign In
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <>
              {error && (
                <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-medium">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      minLength={6}
                      required
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-grid)] text-sm focus:outline-none focus:border-[var(--accent-primary)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      minLength={6}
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
                  {submitting ? 'Updating Password...' : 'Update Password'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      </main>

      <footer className="text-center text-xs text-white/75 font-mono-num">
        Chronos Calendar • Synchronized Across Eras
      </footer>
    </div>
  );
}
