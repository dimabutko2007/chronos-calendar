import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, Clock, Repeat, Tag } from 'lucide-react';
import { format } from 'date-fns';
import api from '../api/client';
import Avatar from '../components/Avatar';
import TimeMachinePopover from '../components/TimeMachinePopover';

export default function SharedEventPage() {
  const { token } = useParams();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/events/shared/${token}`)
      .then(({ data }) => setEvent(data.data.event))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <div className="min-h-screen flex flex-col justify-between p-4 sm:p-6">
      <header className="flex items-center justify-between max-w-4xl w-full mx-auto">
        <Link to="/" className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl glass-tablet">
          <img src="/main-icon.svg" alt="Chronos" className="w-7 h-7" />
          <span className="font-display font-bold tracking-wider text-base">CHRONOS</span>
        </Link>
        <TimeMachinePopover />
      </header>

      <main className="flex-1 flex items-center justify-center py-8">
        <div className="w-full max-w-lg glass-tablet rounded-3xl p-6 sm:p-8">
          {loading ? (
            <p className="text-sm text-[var(--text-muted)] text-center py-8">Loading shared dispatch...</p>
          ) : error ? (
            <div className="text-center py-6 space-y-3">
              <h1 className="font-display font-bold text-xl">Shared Event Unavailable</h1>
              <p className="text-sm text-[var(--text-muted)]">{error}</p>
              <Link
                to="/login"
                className="inline-block px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] font-semibold text-sm"
              >
                Open Chronos
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span
                  style={{ backgroundColor: event.color }}
                  className="px-2.5 py-1 rounded-full text-xs font-semibold text-white uppercase tracking-wider"
                >
                  {event.category}
                </span>
                <span className="text-xs font-mono-num text-[var(--text-muted)]">
                  {event.calendarTitle}
                </span>
              </div>

              <h1 className="font-display font-bold text-2xl sm:text-3xl">{event.title}</h1>

              <div className="space-y-2 text-sm text-[var(--text-muted)]">
                <div className="flex items-center gap-2 font-mono-num">
                  <Calendar className="w-4 h-4 text-[var(--accent-primary)]" />
                  <span>{format(new Date(event.startDate), 'EEEE, MMM d, yyyy')}</span>
                </div>
                <div className="flex items-center gap-2 font-mono-num">
                  <Clock className="w-4 h-4 text-[var(--accent-primary)]" />
                  <span>
                    {format(new Date(event.startDate), 'HH:mm')} — {format(new Date(event.endDate), 'HH:mm')}
                  </span>
                </div>
                {event.recurrence !== 'none' && (
                  <div className="flex items-center gap-2">
                    <Repeat className="w-4 h-4 text-[var(--accent-primary)]" />
                    <span className="capitalize">Repeats {event.recurrence}</span>
                  </div>
                )}
                {event.category === 'task' && (
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-[var(--accent-primary)]" />
                    <span>Status: {event.isCompleted ? 'Completed' : 'Open'}</span>
                  </div>
                )}
              </div>

              {event.description && (
                <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-grid)] text-sm whitespace-pre-wrap">
                  {event.description}
                </div>
              )}

              {event.creator && (
                <div className="flex items-center gap-2.5 pt-2 border-t border-[var(--border-grid)]">
                  <Avatar login={event.creator.login} color={event.creator.avatarColor} userId={event.creator._id} avatarVersion={event.creator.avatarVersion} size="sm" />
                  <span className="text-xs text-[var(--text-muted)]">
                    Organized by <strong className="text-[var(--text-primary)]">{event.creator.login}</strong>
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <footer className="text-center text-xs text-white/75 font-mono-num">
        Shared via Chronos Expedition Calendar
      </footer>
    </div>
  );
}
