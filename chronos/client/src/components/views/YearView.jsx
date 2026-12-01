import { format, isSameDay, isSameMonth } from 'date-fns';
import { formatDayKey, getMonthGridDays } from '../../utils/dates';

const MONTHS = Array.from({ length: 12 }, (_, i) => i);
const WEEK_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export default function YearView({
  anchorDate,
  events,
  holidays,
  onSelectDate,
  onSelectMonth,
}) {
  const year = anchorDate.getFullYear();
  const today = new Date();

  const eventDates = new Set(events.map((e) => formatDayKey(e.startDate)));
  const holidayDates = new Set(holidays.map((h) => h.date));

  return (
    <div className="p-4 overflow-y-auto h-full">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {MONTHS.map((monthIdx) => {
          const monthDate = new Date(year, monthIdx, 1);
          const days = getMonthGridDays(monthDate);

          return (
            <div
              key={monthIdx}
              className="p-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-grid)]"
            >
              <button
                type="button"
                onClick={() => onSelectMonth(monthDate)}
                className="font-display font-bold text-sm uppercase tracking-wider mb-2 hover:text-[var(--accent-primary)] transition"
              >
                {format(monthDate, 'MMMM')}
              </button>

              <div className="grid grid-cols-7 gap-0.5 text-center mb-1">
                {WEEK_LETTERS.map((l, i) => (
                  <span key={i} className="text-[10px] font-mono-num text-[var(--text-muted)]">
                    {l}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-0.5">
                {days.map((day) => {
                  const key = formatDayKey(day);
                  const inMonth = isSameMonth(day, monthDate);
                  const isToday = isSameDay(day, today);
                  const hasEvent = eventDates.has(key);
                  const isHoliday = holidayDates.has(key);

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onSelectDate(day)}
                      className={`h-7 rounded-md font-mono-num text-[11px] flex flex-col items-center justify-center relative transition ${
                        isToday
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-text)] font-bold'
                          : isHoliday && inMonth
                          ? 'bg-amber-500/20 text-[var(--text-primary)] font-semibold'
                          : inMonth
                          ? 'hover:bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                          : 'opacity-30 text-[var(--text-muted)]'
                      }`}
                    >
                      <span>{format(day, 'd')}</span>
                      {hasEvent && inMonth && (
                        <span className="w-1 h-1 rounded-full bg-[var(--cat-arrangement)] absolute bottom-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
