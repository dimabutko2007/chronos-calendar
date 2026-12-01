import { useEffect, useState } from 'react';
import { Bell, Globe, LogOut, Save, X } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Avatar from './Avatar';

export default function ProfileSettingsModal({ open, onClose }) {
  const { user, updateProfile, logout } = useAuth();
  const { addToast } = useToast();

  const [login, setLogin] = useState(user?.login || '');
  const [region, setRegion] = useState(user?.region || 'UA');
  const [timezone, setTimezone] = useState(user?.timezone || 'UTC');
  const [regions, setRegions] = useState([]);
  const [saving, setSaving] = useState(false);
  const [notifPermission, setNotifPermission] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  useEffect(() => {
    if (user) {
      setLogin(user.login);
      setRegion(user.region || 'UA');
      setTimezone(user.timezone || 'UTC');
    }
  }, [user, open]);

  useEffect(() => {
    if (!open) return;
    api
      .get('/holidays/regions')
      .then(({ data }) => setRegions(data.data.regions || []))
      .catch(() => {});
  }, [open]);

  if (!open || !user) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!login.trim()) {
      addToast('Username cannot be empty.', 'error');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ login: login.trim(), region, timezone });
      addToast('Explorer profile updated.', 'success');
      onClose();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function requestBrowserNotifications() {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      addToast('Desktop push notifications enabled!', 'success');
    } else {
      addToast('Notification permission was not granted.', 'info');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl glass-elevated shadow-2xl border border-[var(--border-grid)] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-grid)]">
          <h2 className="font-display font-bold text-lg">Explorer Profile</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="flex items-center gap-4 p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-grid)]">
            <Avatar login={login || user.login} color={user.avatarColor} size="lg" />
            <div className="min-w-0">
              <div className="font-display font-bold text-base truncate">{login || user.login}</div>
              <div className="text-xs text-[var(--text-muted)] truncate">{user.email}</div>
              <div className="text-[11px] font-mono-num text-[var(--text-muted)] mt-0.5">
                Badge color locked at registration: {user.avatarColor}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
              Username
            </label>
            <input
              type="text"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              minLength={2}
              maxLength={32}
              required
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-sm focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
              <Globe className="w-3.5 h-3.5 inline mr-1" />
              Holiday Region
            </label>
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-sm focus:outline-none focus:border-[var(--accent-primary)]"
            >
              {regions.length > 0 ? (
                regions.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.name} ({r.code})
                  </option>
                ))
              ) : (
                <option value={region}>{region}</option>
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
              Timezone
            </label>
            <input
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-sm font-mono-num focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-grid)]">
            <div className="flex items-center gap-2 text-xs">
              <Bell className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>Browser Push Alerts: <strong>{notifPermission}</strong></span>
            </div>
            {notifPermission !== 'granted' && notifPermission !== 'unsupported' && (
              <button
                type="button"
                onClick={requestBrowserNotifications}
                className="px-2.5 py-1 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-text)] text-xs font-semibold"
              >
                Enable
              </button>
            )}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-500 hover:bg-rose-500/10 transition"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] font-semibold text-sm hover:brightness-105 transition disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
