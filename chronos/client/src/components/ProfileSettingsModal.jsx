import { useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import { Bell, Clock, CheckCircle2, Pencil, XCircle, Globe, LogOut, Save, X } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getZonedNow, normalizeToUtcBand, TIMEZONE_OPTIONS } from '../utils/timezone';
import Avatar from './Avatar';
import { prepareAvatar } from '../utils/avatarUpload';

export default function ProfileSettingsModal({ open, onClose }) {
  const { user, updateProfile, updateAvatar, logout, refreshUser } = useAuth();
  const { addToast } = useToast();

  const [login, setLogin] = useState(user?.login || '');
  const [region, setRegion] = useState(user?.region || 'UA');
  const [timezone, setTimezone] = useState(() => normalizeToUtcBand(user?.timezone));
  const [regions, setRegions] = useState([]);
  const [saving, setSaving] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [pendingAvatar, setPendingAvatar] = useState(undefined);
  const [previewUrl, setPreviewUrl] = useState(null);
  const avatarInput = useRef(null);
  const avatarSelection = useRef(0);
  const [editingEmail, setEditingEmail] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);
  const [notifPermission, setNotifPermission] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  useEffect(() => {
    if (user) {
      setLogin(user.login);
      setRegion(user.region || 'UA');
      setTimezone(normalizeToUtcBand(user.timezone));
    }
  }, [user?._id, open]);

  useEffect(() => {
    if (!open) return;
    refreshUser();
    api
      .get('/holidays/regions')
      .then(({ data }) => setRegions(data.data.regions || []))
      .catch(() => {});
  }, [open, refreshUser]);

  useEffect(() => {
    if (open) {
      setPendingAvatar(undefined);
      setAvatarBusy(false);
    }
    return () => { avatarSelection.current += 1; };
  }, [open, user?._id]);

  useEffect(() => {
    if (!(pendingAvatar instanceof Blob) || !open) {
      setPreviewUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(pendingAvatar);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [pendingAvatar, open]);

  if (!open || !user) return null;

  const previewNow = getZonedNow(timezone);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!login.trim()) {
      addToast('Username cannot be empty.', 'error');
      return;
    }
    if (avatarBusy || saving) return;
    setSaving(true);
    let profileSaved = false;
    try {
      await updateProfile({ login: login.trim(), region, timezone });
      profileSaved = true;
      if (pendingAvatar !== undefined) await updateAvatar(pendingAvatar);
      addToast(`Profile updated (${timezone}).`, 'success');
      onClose();
    } catch (err) {
      addToast(profileSaved ? `Profile saved, but the photo could not be updated: ${err.message}` : err.message, 'error');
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

  async function handleAvatarFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const selection = ++avatarSelection.current;
    setAvatarBusy(true);
    try {
      const image = await prepareAvatar(file);
      if (selection === avatarSelection.current) setPendingAvatar(image);
    } catch (err) { if (selection === avatarSelection.current) addToast(err.message, 'error'); }
    finally { if (selection === avatarSelection.current) setAvatarBusy(false); }
  }

  function removeAvatar() {
    avatarSelection.current += 1;
    setAvatarBusy(false);
    setPendingAvatar(null);
  }

  async function changeEmail() {
    setEmailBusy(true);
    try {
      const { data } = await api.patch('/auth/email', { email, password });
      await refreshUser();
      setEditingEmail(false);
      setPassword('');
      addToast(data.data.verificationSent ? 'Check your new inbox to confirm the email change.' : 'The confirmation email could not be sent. Please try again from your profile.', data.data.verificationSent ? 'success' : 'error');
    } catch (err) { addToast(err.message, 'error'); }
    finally { setEmailBusy(false); }
  }

  async function resendVerification() {
    setEmailBusy(true);
    try {
      await api.post('/auth/verify-email/resend');
      addToast('Confirmation email sent.', 'success');
    } catch (err) { addToast(err.message, 'error'); }
    finally { setEmailBusy(false); }
  }

  async function resendPendingEmail() {
    setEmailBusy(true);
    try {
      await api.post('/auth/email/resend');
      addToast('Confirmation email sent.', 'success');
    } catch (err) { addToast(err.message, 'error'); }
    finally { setEmailBusy(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl glass-elevated shadow-2xl border border-[var(--border-grid)]">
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
            <div className="shrink-0">
              <input ref={avatarInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarFile} className="hidden" />
              <button type="button" disabled={avatarBusy || saving} onClick={() => avatarInput.current?.click()} aria-label="Change profile photo" title="Change profile photo" className="group relative rounded-full block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] disabled:opacity-60">
                <Avatar login={login || user.login} color={user.avatarColor} userId={user._id} avatarVersion={user.avatarVersion} previewSrc={previewUrl} showInitials={pendingAvatar === null} size="lg" />
                <span className="absolute inset-0 rounded-full flex items-center justify-center bg-black/55 text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"><Pencil className="w-4 h-4" /></span>
              </button>
            </div>
            <div className="min-w-0">
              <div className="font-display font-bold text-base truncate">{login || user.login}</div>
              <div className="text-xs text-[var(--text-muted)] truncate">{user.email}</div>
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <span className="truncate">{user.email}</span>
                {user.emailVerified ? <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" aria-label="Email verified" /> : <XCircle className="w-4 h-4 shrink-0 text-rose-500" aria-label="Email not verified" />}
                <button type="button" onClick={() => { setEmail(user.email); setPassword(''); setEditingEmail(!editingEmail); }} aria-label="Edit email" title="Edit email" className="shrink-0 hover:text-[var(--accent-primary)]"><Pencil className="w-3.5 h-3.5" /></button>
              </div>
              {!user.emailVerified && <button type="button" disabled={emailBusy} onClick={resendVerification} className="text-xs text-[var(--accent-primary)] hover:underline disabled:opacity-60">Resend confirmation email</button>}
              {user.pendingEmail && <div className="text-xs text-[var(--text-muted)] break-all">Pending: {user.pendingEmail} <button type="button" disabled={emailBusy} onClick={resendPendingEmail} className="text-[var(--accent-primary)] hover:underline disabled:opacity-60">Resend</button></div>}
              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{avatarBusy ? 'Preparing photo...' : pendingAvatar !== undefined ? 'Save changes to update your photo.' : 'Click photo to change · JPEG, PNG or WebP'}</div>
              {(pendingAvatar instanceof Blob || (pendingAvatar === undefined && user.avatarVersion)) && <button type="button" disabled={avatarBusy || saving} onClick={removeAvatar} className="text-[11px] text-[var(--text-muted)] hover:text-rose-500 hover:underline disabled:opacity-60">Remove photo</button>}
            </div>
          </div>

          {editingEmail && <div className="space-y-2 p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-grid)]">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">New email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-sm" />
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Current password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-sm" />
            <button type="button" disabled={emailBusy || !email || !password} onClick={changeEmail} className="px-3 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] text-xs font-semibold disabled:opacity-60">Change email</button>
          </div>}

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
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                <Clock className="w-3.5 h-3.5 inline mr-1" />
                Timezone
              </label>
              <span className="font-mono-num text-[11px] font-semibold text-[var(--accent-primary)]">
                Local: {format(previewNow, 'HH:mm • EEE, MMM d')}
              </span>
            </div>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-sm focus:outline-none focus:border-[var(--accent-primary)]"
            >
              {TIMEZONE_OPTIONS.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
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
              disabled={saving || avatarBusy}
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
