import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import {
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Download,
  Edit3,
  Link2,
  MessageSquare,
  Palette,
  Pencil,
  Repeat,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { detectBrowserTimezone } from '../utils/dates';
import { formatUtcBandBadge, toZonedWallDate } from '../utils/timezone';
import Avatar from './Avatar';

const PERSONAL_SWATCHES = ['#2A9D8F', '#D95D39', '#606C38', '#F5B800', '#3D5A80', '#9E4770'];

export default function EventPreviewModal({
  event,
  calendar,
  onClose,
  onEdit,
  onChanged,
}) {
  const { user } = useAuth();
  const activeTimezone = user?.timezone || detectBrowserTimezone();
  const { socket } = useSocket() || {};
  const { addToast } = useToast();

  const [messages, setMessages] = useState([]);
  const [msgText, setMsgText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [editingMsgId, setEditingMsgId] = useState(null);
  const [editingMsgText, setEditingMsgText] = useState('');
  const [savingEditMsg, setSavingEditMsg] = useState(false);
  const [subtasks, setSubtasks] = useState(event?.subtasks || []);
  const [shareUrl, setShareUrl] = useState(
    event?.shareToken ? `${window.location.origin}/shared/${event.shareToken}` : ''
  );

  useEffect(() => {
    if (!event?._id) return undefined;
    setSubtasks(event.subtasks || []);
    setShareUrl(event.shareToken ? `${window.location.origin}/shared/${event.shareToken}` : '');

    api
      .get(`/events/${event._id}/messages`)
      .then(({ data }) => setMessages(data.data.messages || []))
      .catch(() => {});

    if (socket) {
      socket.emit('event:join', event._id);
      const handleNewMessage = (payload) => {
        if (payload.eventId === event._id) {
          setMessages((prev) => {
            if (prev.some((m) => m._id === payload.message._id)) return prev;
            return [...prev, payload.message];
          });
        }
      };
      const handleUpdatedMessage = (payload) => {
        if (payload.eventId === event._id) {
          setMessages((prev) =>
            prev.map((m) => (m._id === payload.message._id ? payload.message : m))
          );
        }
      };
      const handleDeletedMessage = (payload) => {
        if (payload.eventId === event._id) {
          setMessages((prev) => prev.filter((m) => m._id !== payload.messageId));
        }
      };
      socket.on('event:message', handleNewMessage);
      socket.on('event:message:updated', handleUpdatedMessage);
      socket.on('event:message:deleted', handleDeletedMessage);
      return () => {
        socket.emit('event:leave', event._id);
        socket.off('event:message', handleNewMessage);
        socket.off('event:message:updated', handleUpdatedMessage);
        socket.off('event:message:deleted', handleDeletedMessage);
      };
    }
    return undefined;
  }, [event, socket]);

  if (!event) return null;

  const isCreator =
    (event.creatorId?._id || event.creatorId) === user?._id;
  const calRole = calendar?.currentUserRole;
  const canEdit = isCreator || calRole === 'owner' || calRole === 'editor';
  const myParticipant = (event.participants || []).find(
    (p) => (p.userId?._id || p.userId) === user?._id || p.email === user?.email
  );

  const resolvedColor =
    event.personalColor || event.color || calendar?.effectiveColor || '#2A9D8F';

  async function handleToggleComplete() {
    try {
      await api.patch(`/events/${event._id}`, {
        isCompleted: !event.isCompleted,
      });
      addToast(event.isCompleted ? 'Task marked open.' : 'Task completed!', 'success');
      onChanged();
      onClose();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  const canToggleSubtasks = canEdit || Boolean(myParticipant);

  async function handleToggleSubtask(index) {
    if (!canToggleSubtasks) return;
    const previous = subtasks;
    const next = subtasks.map((s, i) =>
      i === index ? { title: s.title, completed: !s.completed } : { title: s.title, completed: Boolean(s.completed) }
    );
    setSubtasks(next);
    try {
      await api.patch(`/events/${event._id}`, { subtasks: next });
      onChanged();
    } catch (err) {
      setSubtasks(previous);
      addToast(err.message, 'error');
    }
  }

  async function handlePersonalColor(swatch) {
    try {
      await api.patch(`/events/${event._id}`, {
        personalColor: swatch,
      });
      addToast('Personal event color updated.', 'success');
      onChanged();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${event.title}"?`)) return;
    try {
      await api.delete(`/events/${event._id}`);
      addToast('Event deleted.', 'success');
      onChanged();
      onClose();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function handleRespond(status) {
    try {
      await api.post(`/events/${event._id}/respond`, { status });
      addToast(`Invitation ${status}.`, 'success');
      onChanged();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function handleShareLink() {
    try {
      const { data } = await api.post(`/events/${event._id}/share`);
      const fullUrl = `${window.location.origin}${data.data.shareUrl}`;
      setShareUrl(fullUrl);
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(fullUrl);
        addToast('Public share link copied to clipboard!', 'success');
      }
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function handleExportIcs() {
    try {
      const response = await api.get(`/events/${event._id}/ics`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${event.title.replace(/[^a-z0-9]/gi, '_')}.ics`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      addToast('Exported .ics calendar file.', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function handleSendMessage(e) {
    e.preventDefault();
    if (!msgText.trim()) return;
    setSendingMsg(true);
    try {
      const { data } = await api.post(`/events/${event._id}/messages`, {
        text: msgText.trim(),
      });
      setMessages((prev) => {
        if (prev.some((m) => m._id === data.data.message._id)) return prev;
        return [...prev, data.data.message];
      });
      setMsgText('');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSendingMsg(false);
    }
  }

  async function handleSaveEditedMessage(messageId) {
    const trimmed = editingMsgText.trim();
    if (!trimmed) return;
    setSavingEditMsg(true);
    try {
      const { data } = await api.patch(`/events/${event._id}/messages/${messageId}`, {
        text: trimmed,
      });
      setMessages((prev) =>
        prev.map((m) => (m._id === messageId ? data.data.message : m))
      );
      setEditingMsgId(null);
      setEditingMsgText('');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingEditMsg(false);
    }
  }

  async function handleDeleteMessage(messageId) {
    try {
      await api.delete(`/events/${event._id}/messages/${messageId}`);
      setMessages((prev) => prev.filter((m) => m._id !== messageId));
      if (editingMsgId === messageId) {
        setEditingMsgId(null);
        setEditingMsgText('');
      }
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl rounded-2xl glass-elevated shadow-2xl border border-[var(--border-grid)] max-h-[92vh] overflow-y-auto">
        <div
          style={{ borderTop: `5px solid ${resolvedColor}` }}
          className="flex items-start justify-between px-5 py-4 border-b border-[var(--border-grid)]"
        >
          <div className="min-w-0 pr-4">
            <div className="flex items-center gap-2 mb-1">
              <span
                style={{ backgroundColor: resolvedColor }}
                className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-white"
              >
                {event.category}
              </span>
              {calendar && (
                <span className="text-xs text-[var(--text-muted)] truncate">
                  {calendar.title}
                </span>
              )}
              {event.recurrence && event.recurrence !== 'none' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono-num text-[var(--text-muted)]">
                  <Repeat className="w-3 h-3" />
                  {event.recurrence}
                </span>
              )}
            </div>
            <h2
              className={`font-display font-bold text-xl ${
                event.isCompleted ? 'line-through opacity-70' : ''
              }`}
            >
              {event.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono-num text-[var(--text-muted)]">
            <div className="flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>{format(toZonedWallDate(event.startDate, activeTimezone), 'EEE, MMM d, yyyy')}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>
                {format(toZonedWallDate(event.startDate, activeTimezone), 'HH:mm')} —{' '}
                {format(toZonedWallDate(event.endDate, activeTimezone), 'HH:mm')}{' '}
                <span className="opacity-75">({formatUtcBandBadge(activeTimezone)})</span>
              </span>
            </div>
          </div>

          {event.description && (
            <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-sm whitespace-pre-wrap">
              {event.description}
            </div>
          )}

          {event.category === 'task' && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleToggleComplete}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--border-grid)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] text-xs font-semibold"
              >
                {event.isCompleted ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                ) : (
                  <Circle className="w-4 h-4 text-[var(--text-muted)]" />
                )}
                {event.isCompleted ? 'Completed (Click to reopen)' : 'Mark Task Completed'}
              </button>

              {subtasks.length > 0 && (
                <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="uppercase tracking-wider text-[var(--text-muted)]">
                      Checklist
                    </span>
                    <span className="font-mono-num text-[var(--text-primary)]">
                      {subtasks.filter((s) => s.completed).length}/{subtasks.length}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                    <div
                      style={{
                        width: `${Math.round(
                          (subtasks.filter((s) => s.completed).length / subtasks.length) * 100
                        )}%`,
                        backgroundColor: resolvedColor,
                      }}
                      className="h-full rounded-full transition-all duration-200"
                    />
                  </div>
                  <ul className="space-y-1.5">
                    {subtasks.map((item, idx) => (
                      <li key={`${item.title}-${idx}`}>
                        <button
                          type="button"
                          disabled={!canToggleSubtasks}
                          onClick={() => handleToggleSubtask(idx)}
                          className="w-full flex items-center gap-2 text-left text-xs py-1 px-1.5 rounded-lg hover:bg-[var(--bg-subtle)] transition disabled:cursor-default disabled:hover:bg-transparent"
                        >
                          {item.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                          )}
                          <span className={item.completed ? 'line-through opacity-60' : ''}>
                            {item.title}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Participants */}
          {event.participants?.length > 0 && (
            <div>
              <p className="text-[11px] uppercase tracking-wider font-semibold text-[var(--text-muted)] mb-2">
                Participants
              </p>
              <div className="flex flex-wrap gap-2">
                {event.participants.map((p) => (
                  <div
                    key={p.email}
                    className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-grid)] text-xs"
                  >
                    {p.userId && (
                      <Avatar
                        login={p.userId.login}
                        color={p.userId.avatarColor}
                        userId={p.userId._id}
                        avatarVersion={p.userId.avatarVersion}
                        size="xs"
                      />
                    )}
                    <span>{p.userId?.login || p.email}</span>
                    <span className="text-[10px] uppercase font-mono-num text-[var(--text-muted)]">
                      {p.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {myParticipant && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--text-muted)]">Your RSVP:</span>
              <button
                type="button"
                onClick={() => handleRespond('accepted')}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 text-xs font-semibold"
              >
                Accept
              </button>
              <button
                type="button"
                onClick={() => handleRespond('declined')}
                className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-500 text-xs font-semibold"
              >
                Decline
              </button>
            </div>
          )}

          {/* Personal color override for shared calendars */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-grid)]">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium">
              <Palette className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              My Display Color:
            </span>
            <div className="flex items-center gap-1.5">
              {PERSONAL_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => handlePersonalColor(swatch)}
                  style={{ backgroundColor: swatch }}
                  className={`w-5 h-5 rounded-full border-2 ${
                    event.personalColor === swatch ? 'border-[var(--text-primary)] scale-110' : 'border-transparent'
                  }`}
                />
              ))}
              {event.personalColor && (
                <button
                  type="button"
                  onClick={() => handlePersonalColor(null)}
                  className="text-[11px] text-[var(--text-muted)] hover:underline ml-1"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Actions bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportIcs}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-grid)] text-xs font-semibold hover:border-[var(--accent-primary)]"
              >
                <Download className="w-3.5 h-3.5" />
                Export .ics
              </button>
              {canEdit && (
                <button
                  type="button"
                  onClick={handleShareLink}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-grid)] text-xs font-semibold hover:border-[var(--accent-primary)]"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  Public Link
                </button>
              )}
            </div>

            {canEdit && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(event)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] text-xs font-bold"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-500 text-xs font-semibold hover:bg-rose-500/25"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            )}
          </div>

          {shareUrl && (
            <div className="p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-[11px] font-mono-num break-all">
              Public link: <span className="text-[var(--accent-primary)]">{shareUrl}</span>
            </div>
          )}

          {/* Built-in Mini-Chat */}
          <div className="pt-3 border-t border-[var(--border-grid)]">
            <div className="flex items-center gap-1.5 text-xs font-display font-bold uppercase tracking-wider mb-2">
              <MessageSquare className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Event Discussion ({messages.length})
            </div>

            <div className="max-h-40 overflow-y-auto space-y-2 mb-2.5 pr-1">
              {messages.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] italic">
                  No messages yet. Start coordinating with participants!
                </p>
              ) : (
                messages.map((m) => {
                  const senderId = m.senderId?._id || m.senderId;
                  const isOwn = Boolean(user?._id && senderId === user._id);
                  const isEditingThis = editingMsgId === m._id;
                  const wasEdited =
                    m.updatedAt &&
                    m.createdAt &&
                    new Date(m.updatedAt).getTime() - new Date(m.createdAt).getTime() > 2000;

                  return (
                    <div key={m._id} className="flex items-start gap-2 text-xs group">
                      <Avatar
                        login={m.senderId?.login || 'User'}
                        color={m.senderId?.avatarColor}
                        userId={m.senderId?._id}
                        avatarVersion={m.senderId?.avatarVersion}
                        size="xs"
                      />
                      <div className="flex-1 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)]">
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <span className="font-semibold">{m.senderId?.login || 'Explorer'}</span>
                          <div className="flex items-center gap-1.5">
                            {wasEdited && (
                              <span className="text-[10px] italic text-[var(--text-muted)]">
                                (edited)
                              </span>
                            )}
                            <span className="font-mono-num text-[10px] text-[var(--text-muted)]">
                              {format(toZonedWallDate(m.createdAt, activeTimezone), 'HH:mm')}
                            </span>
                            {isOwn && !isEditingThis && (
                              <div className="flex items-center gap-0.5 ml-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingMsgId(m._id);
                                    setEditingMsgText(m.text);
                                  }}
                                  title="Edit message"
                                  aria-label="Edit message"
                                  className="p-0.5 rounded text-[var(--text-muted)] hover:text-[var(--accent-primary)] transition"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMessage(m._id)}
                                  title="Delete message"
                                  aria-label="Delete message"
                                  className="p-0.5 rounded text-[var(--text-muted)] hover:text-rose-500 transition"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {isEditingThis ? (
                          <div className="flex items-center gap-1.5 mt-1">
                            <input
                              type="text"
                              value={editingMsgText}
                              onChange={(e) => setEditingMsgText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleSaveEditedMessage(m._id);
                                } else if (e.key === 'Escape') {
                                  setEditingMsgId(null);
                                  setEditingMsgText('');
                                }
                              }}
                              autoFocus
                              className="flex-1 px-2 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--accent-primary)] text-xs focus:outline-none"
                            />
                            <button
                              type="button"
                              disabled={savingEditMsg || !editingMsgText.trim()}
                              onClick={() => handleSaveEditedMessage(m._id)}
                              title="Save"
                              aria-label="Save message"
                              className="p-1 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-text)] disabled:opacity-50"
                            >
                              <Check className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMsgId(null);
                                setEditingMsgText('');
                              }}
                              title="Cancel"
                              aria-label="Cancel editing"
                              className="p-1 rounded-lg border border-[var(--border-grid)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <p className="text-[var(--text-primary)] whitespace-pre-wrap break-words">
                            {m.text}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input
                type="text"
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                placeholder="Write a note to participants..."
                className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-xs focus:outline-none focus:border-[var(--accent-primary)]"
              />
              <button
                type="submit"
                disabled={sendingMsg || !msgText.trim()}
                className="px-3 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
