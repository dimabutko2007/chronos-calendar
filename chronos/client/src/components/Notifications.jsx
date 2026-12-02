import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bell, Check, Mail, X } from 'lucide-react';
import api from '../api/client';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { useFitPopover } from '../hooks/useFitPopover';

const relativeTime = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

function formatNotificationTime(date, now) {
  const elapsed = Math.max(0, now - new Date(date).getTime());
  if (!Number.isFinite(elapsed) || elapsed < 60_000) return 'Just now';
  const units = [
    ['year', 365 * 24 * 60 * 60_000],
    ['month', 30 * 24 * 60 * 60_000],
    ['day', 24 * 60 * 60_000],
    ['hour', 60 * 60_000],
    ['minute', 60_000],
  ];
  const [unit, duration] = units.find(([, size]) => elapsed >= size);
  return relativeTime.format(-Math.floor(elapsed / duration), unit);
}

export default function Notifications() {
  const { socket } = useSocket() || {};
  const { addToast } = useToast();
  const [items, setItems] = useState([]);
  const [popups, setPopups] = useState([]);
  const [popupTarget, setPopupTarget] = useState(null);
  const [open, setOpen] = useState(false);
  const { popoverRef, horizontalShift } = useFitPopover(open);
  const [busy, setBusy] = useState(null);
  const [now, setNow] = useState(Date.now);
  const root = useRef(null);
  const refresh = () => api.get('/notifications').then(({ data }) => { const list = data.data.notifications; setItems(list); return list; }).catch(() => null);

  useEffect(() => {
    setPopupTarget(document.getElementById('chronos-notification-stack'));
    refresh();
  }, []);
  useEffect(() => {
    if (!open) return undefined;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, [open]);
  useEffect(() => {
    if (!socket) return undefined;
    const onNew = (item) => { refresh(); setPopups((old) => [...old.filter((n) => n._id !== item._id && !(n.kind === item.kind && n.targetId === item.targetId)), item]); };
    const onUpdate = async () => { const list = await refresh(); if (list) setPopups((old) => old.filter((item) => list.some((n) => n._id === item._id && n.status === 'pending'))); };
    socket.on('notification:new', onNew);
    socket.on('notification:updated', onUpdate);
    socket.on('connect', onUpdate);
    return () => { socket.off('notification:new', onNew); socket.off('notification:updated', onUpdate); socket.off('connect', onUpdate); };
  }, [socket]);
  useEffect(() => {
    const close = (event) => { if (root.current && !root.current.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);

  async function respond(item, status) {
    setBusy(item._id);
    try {
      await api.post('/notifications/respond', { id: item._id, status });
      setPopups((old) => old.filter((n) => n._id !== item._id));
      await refresh();
      addToast(status === 'accepted' ? 'Invitation accepted.' : 'Invitation declined.', 'success');
    } catch (err) { addToast(err.message, 'error'); await refresh(); }
    finally { setBusy(null); }
  }
  async function markRead(item) {
    if (item.read) return;
    try { await api.patch(`/notifications/${item._id}/read`); await refresh(); } catch (err) { addToast(err.message, 'error'); }
  }
  const unread = items.filter((item) => !item.read).length;
  const card = (item, popup = false) => <div className={`p-4 ${popup ? 'glass-elevated rounded-2xl border border-[var(--border-grid)] shadow-2xl' : `border-b border-[var(--border-grid)] ${item.read ? 'opacity-60' : 'bg-[var(--bg-subtle)]'}`}`}>
    <div className="grid grid-cols-[32px_minmax(0,1fr)_24px] gap-x-3 gap-y-3 items-start">
      <div className="w-8 h-8 flex items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--accent-primary)]"><Mail className="w-4 h-4" /></div>
      <div className="flex-1 min-w-0">
        <p className="text-sm leading-snug"><strong>{item.inviterName}</strong> invited you to {item.kind === 'calendar' ? 'a calendar' : 'an event'}</p>
        <p className="font-display font-semibold text-sm leading-5 mt-1 break-words">{item.title}</p>
        {!popup && <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] mt-1">{item.status} · {formatNotificationTime(item.createdAt, now)}</p>}
      </div>
      {popup ? <button type="button" aria-label="Dismiss" onClick={() => setPopups((old) => old.filter((n) => n._id !== item._id))}><X className="w-4 h-4 text-[var(--text-muted)]" /></button> : !item.read && <button type="button" title="Mark as read" aria-label="Mark as read" onClick={() => markRead(item)} className="p-1"><span className="block w-2 h-2 rounded-full bg-[var(--accent-primary)]" /></button>}
    {item.status === 'pending' && <div className="col-start-2 col-span-2 flex gap-2">
      <button disabled={busy === item._id} onClick={() => respond(item, 'accepted')} className="px-3 py-1.5 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-text)] text-xs font-semibold disabled:opacity-50">Accept</button>
      <button disabled={busy === item._id} onClick={() => respond(item, 'declined')} className="px-3 py-1.5 rounded-lg border border-[var(--border-grid)] text-xs font-semibold hover:bg-[var(--bg-subtle)] disabled:opacity-50">Decline</button>
    </div>}
    </div>
  </div>;
  return <>
    <div className="relative" ref={root}>
      <button type="button" aria-label={`Notifications, ${unread} unread`} aria-expanded={open} onClick={() => setOpen(!open)} className="relative p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-grid)] hover:border-[var(--accent-primary)] transition"><Bell className="w-4 h-4" />{unread > 0 && <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--accent-primary)] text-[var(--accent-text)] text-[10px] font-bold flex items-center justify-center">{unread > 99 ? '99+' : unread}</span>}</button>
      {open && <div ref={popoverRef} style={{ transform: `translateX(${horizontalShift}px)` }} className="absolute right-0 mt-2 w-[min(24rem,calc(100vw-3rem))] max-h-[70vh] overflow-y-auto rounded-2xl glass-elevated border border-[var(--border-grid)] shadow-2xl z-50"><div className="p-4 flex items-center justify-between border-b border-[var(--border-grid)]"><div><h3 className="font-display font-bold">Notifications</h3><p className="text-xs text-[var(--text-muted)]">Your expedition updates</p></div><Check className="w-4 h-4 text-[var(--accent-primary)]" /></div>{items.length ? items.map((item) => <div key={item._id}>{card(item)}</div>) : <p className="p-6 text-center text-sm text-[var(--text-muted)]">No notifications yet.</p>}</div>}
    </div>
    {popupTarget && createPortal(popups.map((item) => <div className="pointer-events-auto" key={item._id}>{card(item, true)}</div>), popupTarget)}
  </>;
}
