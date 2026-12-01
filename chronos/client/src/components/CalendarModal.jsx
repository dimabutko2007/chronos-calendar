import { useEffect, useState } from 'react';
import { Trash2, UserPlus, Users, X } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Avatar from './Avatar';

const COLOR_SWATCHES = [
  '#2A9D8F',
  '#D95D39',
  '#606C38',
  '#F5B800',
  '#3D5A80',
  '#9E4770',
  '#4A7C59',
  '#7A5C3E',
];

export default function CalendarModal({ open, calendar, onClose, onSaved }) {
  const { user } = useAuth();
  const { addToast } = useToast();

  const isEditing = Boolean(calendar);
  const isOwner = !calendar || calendar.currentUserRole === 'owner';
  const canEditDetails = !calendar || calendar.currentUserRole === 'owner' || calendar.currentUserRole === 'editor';

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#2A9D8F');
  const [customColor, setCustomColor] = useState('');
  const [shareIdentifier, setShareIdentifier] = useState('');
  const [shareRole, setShareRole] = useState('viewer');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (calendar) {
      setTitle(calendar.title || '');
      setDescription(calendar.description || '');
      setColor(calendar.color || '#2A9D8F');
      setCustomColor(calendar.effectiveColor !== calendar.color ? calendar.effectiveColor : '');
    } else {
      setTitle('');
      setDescription('');
      setColor('#2A9D8F');
      setCustomColor('');
    }
    setShareIdentifier('');
    setShareRole('viewer');
  }, [calendar, open]);

  if (!open) return null;

  async function handleSave(e) {
    e.preventDefault();
    if (!title.trim()) {
      addToast('Calendar title is required.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (isEditing) {
        const payload = {};
        if (canEditDetails) {
          payload.title = title.trim();
          payload.description = description.trim();
          payload.color = color;
        }
        if (!isOwner && customColor) {
          payload.customColor = customColor;
        }
        await api.patch(`/calendars/${calendar._id}`, payload);
        addToast('Calendar updated.', 'success');
      } else {
        await api.post('/calendars', {
          title: title.trim(),
          description: description.trim(),
          color,
        });
        addToast('New calendar created.', 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!calendar || calendar.isDefault) return;
    if (!window.confirm(`Delete calendar "${calendar.title}" and all its events?`)) return;

    setSubmitting(true);
    try {
      await api.delete(`/calendars/${calendar._id}`);
      addToast('Calendar deleted.', 'success');
      onSaved();
      onClose();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleShare(e) {
    e.preventDefault();
    if (!shareIdentifier.trim()) return;
    setSubmitting(true);
    try {
      await api.post(`/calendars/${calendar._id}/share`, {
        identifier: shareIdentifier.trim(),
        role: shareRole,
      });
      addToast('Calendar invitation sent.', 'success');
      setShareIdentifier('');
      onSaved();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemoveMember(memberId) {
    try {
      await api.delete(`/calendars/${calendar._id}/members/${memberId}`);
      addToast('Member removed.', 'info');
      onSaved();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl glass-elevated shadow-2xl border border-[var(--border-grid)] max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-grid)]">
          <h2 className="font-display font-bold text-lg">
            {isEditing ? `Manage: ${calendar.title}` : 'New Calendar'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
              Calendar Name
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={!canEditDetails}
              placeholder="Field Research, Team Sync, Travel..."
              required
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-sm focus:outline-none focus:border-[var(--accent-primary)] disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={!canEditDetails}
              rows={2}
              placeholder="Optional notes about this calendar..."
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-sm focus:outline-none focus:border-[var(--accent-primary)] disabled:opacity-60"
            />
          </div>

          {canEditDetails && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                Calendar Color
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setColor(swatch)}
                    style={{ backgroundColor: swatch }}
                    className={`w-7 h-7 rounded-full border-2 transition ${
                      color === swatch ? 'border-[var(--text-primary)] scale-110' : 'border-transparent'
                    }`}
                  />
                ))}
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                  title="Custom color"
                />
              </div>
            </div>
          )}

          {isEditing && !isOwner && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                My Display Color for This Shared Calendar
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setCustomColor(swatch)}
                    style={{ backgroundColor: swatch }}
                    className={`w-7 h-7 rounded-full border-2 transition ${
                      customColor === swatch ? 'border-[var(--text-primary)] scale-110' : 'border-transparent'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            {isEditing && isOwner && !calendar.isDefault ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-500 hover:bg-rose-500/10"
              >
                <Trash2 className="w-4 h-4" />
                Delete Calendar
              </button>
            ) : (
              <span className="text-[11px] text-[var(--text-muted)]">
                {calendar?.isDefault ? 'Primary default calendar (protected)' : ''}
              </span>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] font-semibold text-sm hover:brightness-105 transition disabled:opacity-60"
            >
              {isEditing ? 'Save Calendar' : 'Create Calendar'}
            </button>
          </div>
        </form>

        {/* Sharing section */}
        {isEditing && (
          <div className="px-5 pb-5 pt-4 border-t border-[var(--border-grid)] space-y-3">
            <div className="flex items-center gap-2 text-xs font-display font-bold uppercase tracking-wider">
              <Users className="w-4 h-4 text-[var(--accent-primary)]" />
              Shared Access & Roles
            </div>

            {isOwner && (
              <form onSubmit={handleShare} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={shareIdentifier}
                  onChange={(e) => setShareIdentifier(e.target.value)}
                  placeholder="Username or email..."
                  className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-xs focus:outline-none focus:border-[var(--accent-primary)]"
                />
                <select
                  value={shareRole}
                  onChange={(e) => setShareRole(e.target.value)}
                  className="px-2.5 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-xs"
                >
                  <option value="viewer">Viewer</option>
                  <option value="editor">Editor</option>
                </select>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] text-xs font-semibold"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Share
                </button>
              </form>
            )}

            <div className="space-y-2">
              {calendar.ownerId && (
                <div className="flex items-center justify-between p-2 rounded-xl bg-[var(--bg-subtle)] text-xs">
                  <div className="flex items-center gap-2">
                    <Avatar login={calendar.ownerId.login} color={calendar.ownerId.avatarColor} userId={calendar.ownerId._id} avatarVersion={calendar.ownerId.avatarVersion} size="xs" />
                    <div>
                      <span className="font-semibold">{calendar.ownerId.login}</span>
                      <span className="text-[var(--text-muted)] ml-1.5">{calendar.ownerId.email}</span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[var(--accent-primary)] text-[var(--accent-text)] text-[10px] font-bold uppercase">
                    Owner
                  </span>
                </div>
              )}

              {(calendar.members || []).map((m) => (
                <div
                  key={m.userId._id}
                  className="flex items-center justify-between p-2 rounded-xl bg-[var(--bg-subtle)] text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Avatar login={m.userId.login} color={m.userId.avatarColor} userId={m.userId._id} avatarVersion={m.userId.avatarVersion} size="xs" />
                    <div>
                      <span className="font-semibold">{m.userId.login}</span>
                      <span className="text-[var(--text-muted)] ml-1.5">{m.userId.email}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full border border-[var(--border-grid)] text-[10px] font-semibold uppercase">
                      {m.role}
                    </span>
                    {(isOwner || m.userId._id === user?._id) && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(m.userId._id)}
                        className="text-rose-500 hover:underline text-[11px]"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
