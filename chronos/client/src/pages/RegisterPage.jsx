import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Globe, Lock, Mail, User } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { detectBrowserRegion, detectBrowserTimezone } from '../utils/dates';
import Avatar from '../components/Avatar';
import TimeMachinePopover from '../components/TimeMachinePopover';

export default function RegisterPage() {
  const { register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [login, setLogin] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [region, setRegion] = useState(detectBrowserRegion);
  const [timezone] = useState(detectBrowserTimezone);
  const [regions, setRegions] = useState([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get('/holidays/regions')
      .then(({ data }) => setRegions(data.data.regions || []))
      .catch(() => {});
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (login.trim().length < 2) {
      setError('Username must be at least 2 characters long.');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        login: login.trim(),
        email: email.trim(),
        password,
        region,
        timezone,
      });
      addToast('Account created with your default Personal Expedition calendar!', 'success');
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

      <main className="flex-1 flex items-center justify-center py-6">
        <div className="w-full max-w-md glass-tablet rounded-3xl p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl mb-1">Create Account</h1>
              <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                Your initials badge & default calendar are generated automatically.
              </p>
            </div>
            <Avatar login={login || 'Explorer'} color="#2A9D8F" size="lg" />
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                Username / Display Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={login}
                  onChange={(e) => setLogin(e.target.value)}
                  placeholder="Ferdinand Magellan"
                  required
                  minLength={2}
                  maxLength={32}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-grid)] text-sm focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="magellan@expedition.org"
                  required
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-grid)] text-sm focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                  minLength={6}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-grid)] text-sm focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                <Globe className="w-3.5 h-3.5 inline mr-1" />
                Region (National Holidays)
              </label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-grid)] text-sm focus:outline-none focus:border-[var(--accent-primary)]"
              >
                {regions.length > 0 ? (
                  regions.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.name} ({r.code})
                    </option>
                  ))
                ) : (
                  <>
                    <option value="UA">Ukraine (UA)</option>
                    <option value="US">United States (US)</option>
                    <option value="GB">United Kingdom (GB)</option>
                    <option value="PL">Poland (PL)</option>
                    <option value="DE">Germany (DE)</option>
                  </>
                )}
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] font-display font-bold text-sm inline-flex items-center justify-center gap-2 hover:brightness-105 transition shadow-md disabled:opacity-60 mt-2"
            >
              {submitting ? 'Creating Account...' : 'Begin Expedition'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[var(--text-muted)]">
            Already have an account?{' '}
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
