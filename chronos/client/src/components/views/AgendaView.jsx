import { format } from 'date-fns';
import { CheckCircle2, Circle, Flag } from 'lucide-react';
import { formatDayKey } from '../../utils/dates';

export default function AgendaView({
  events,
  holidays,
  resolveEventColor,
  onSelectEvent,
  onToggleTask,
}) {
  const grouped = new Map();

  holidays.forEach((h) => {
    if (!grouped.has(h.date)) grouped.set(h.date, { holidays: [], events: [] });
    grouped.get(h.date).holidays.push(h);
  });

  events.forEach((ev) => {
    const key = formatDayKey(ev.startDate);
    if (!grouped.has(key)) grouped.set(key, { holidays: [], events: [] });
    grouped.get(key).events.push(ev);
  });

  const sortedKeys = [...grouped.keys()].sort();

  if (sortedKeys.length === 0) {
    return (
      <div className="p-10 text-center text-sm text-[var(--text-muted)]">
        No scheduled entries or holidays in this range.
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 overflow-y-auto h-full space-y-4">
      {sortedKeys.map((dateKey) => {
        const entry = grouped.get(dateKey);
        const dateObj = new Date(`${dateKey}T12:00:00`);
        return (
          <div
            key={dateKey}
            className="rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-grid)] overflow-hidden"
          >
            <div className="px-4 py-2.5 border-b border-[var(--border-grid)] bg-[var(--bg-subtle)] flex items-center justify-between">
              <span className="font-display font-bold text-sm">
                {format(dateObj, 'EEEE, MMMM d, yyyy')}
              </span>
              <span className="font-mono-num text-xs text-[var(--text-muted)]">
                {entry.events.length} {entry.events.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            <div className="divide-y divide-[var(--border-grid)]">
              {entry.holidays.map((h) => (
                <div key={h.id} className="px-4 py-2.5 flex items-center gap-3 text-xs bg-amber-500/10">
                  <Flag className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                  <span className="font-semibold">{h.title}</span>
                  <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 ml-auto">
                    National Holiday ({h.region})
                  </span>
                </div>
              ))}

              {entry.events.map((ev) => {
                const bgColor = resolveEventColor(ev);
                return (
                  <div
                    key={ev.instanceId || ev._id}
                    onClick={() => onSelectEvent(ev)}
                    className="px-4 py-3 flex items-center gap-3 hover:bg-[var(--bg-subtle)] cursor-pointer transition"
                  >
                    <span
                      style={{ backgroundColor: bgColor }}
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                    />
                    <span className="font-mono-num text-xs text-[var(--text-muted)] w-24 shrink-0">
                      {format(new Date(ev.startDate), 'HH:mm')}–{format(new Date(ev.endDate), 'HH:mm')}
                    </span>

                    {ev.category === 'task' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleTask(ev);
                        }}
                        className="shrink-0"
                      >
                        {ev.isCompleted ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <Circle className="w-4 h-4 text-[var(--text-muted)]" />
                        )}
                      </button>
                    )}

                    <span
                      className={`font-medium text-sm flex-1 truncate ${
                        ev.isCompleted ? 'line-through opacity-60' : ''
                      }`}
                    >
                      {ev.title}
                    </span>

                    <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border border-[var(--border-grid)] text-[var(--text-muted)]">
                      {ev.category}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
