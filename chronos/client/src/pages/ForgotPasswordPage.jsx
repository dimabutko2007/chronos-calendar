import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Compass, Mail, Send } from 'lucide-react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import TimeMachinePopover from '../components/TimeMachinePopover';

export default function ForgotPasswordPage() {
  const { addToast } = useToast();

  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');
  const [sentMessage, setSentMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!identifier.trim()) {
      setError('Please enter your email or username.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password', {
        identifier: identifier.trim(),
      });
      setSentMessage(data.message);
      addToast('Password reset link sent if an account matches.', 'success');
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
            Account Recovery
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl mb-1">Forgot Password</h1>
          <p className="text-sm text-[var(--text-muted)] mb-6">
            Enter your email address or username and we will send you a link to reset your password.
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-medium">
              {error}
            </div>
          )}

          {sentMessage ? (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-sm flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[var(--text-primary)] mb-1">Check your inbox</p>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">{sentMessage}</p>
                </div>
              </div>

              <Link
                to="/login"
                className="w-full py-2.5 px-4 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] font-display font-bold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 transition shadow-md"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                  Email or Username
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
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

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] font-display font-bold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 transition shadow-md disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Sending Link...' : 'Send Reset Link'}
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-[var(--text-muted)]">
            Remembered your password?{' '}
            <Link to="/login" className="font-semibold text-[var(--text-primary)] underline decoration-[var(--accent-primary)] decoration-2 underline-offset-4">
              Sign In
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
