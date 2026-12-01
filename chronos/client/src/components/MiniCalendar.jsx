import { useState } from 'react';
import { addMonths, format, isSameDay, isSameMonth, subMonths } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getMonthGridDays } from '../utils/dates';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export default function MiniCalendar({ selectedDate, todayDate, onSelectDate }) {
  const [displayMonth, setDisplayMonth] = useState(() => selectedDate || new Date());
  const days = getMonthGridDays(displayMonth);
  const today = todayDate || new Date();

  return (
    <div className="p-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-grid)]">
      <div className="flex items-center justify-between mb-2">
        <span className="font-display font-bold text-xs uppercase tracking-wider">
          {format(displayMonth, 'MMMM yyyy')}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setDisplayMonth((d) => subMonths(d, 1))}
            className="p-1 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-muted)]"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDisplayMonth((d) => addMonths(d, 1))}
            className="p-1 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-muted)]"
            aria-label="Next month"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-0.5 text-center mb-1">
        {WEEKDAYS.map((w, i) => (
          <div key={i} className="text-[10px] font-mono-num text-[var(--text-muted)] py-0.5">
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-0.5">
        {days.map((day) => {
          const inMonth = isSameMonth(day, displayMonth);
          const isToday = isSameDay(day, today);
          const isSelected = isSameDay(day, selectedDate);

          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => onSelectDate(day)}
              className={`h-7 w-7 mx-auto rounded-lg font-mono-num text-[11px] flex items-center justify-center transition ${
                isSelected
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-text)] font-bold shadow-sm'
                  : isToday
                  ? 'border border-[var(--accent-primary)] text-[var(--text-primary)] font-bold'
                  : inMonth
                  ? 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                  : 'text-[var(--text-muted)] opacity-45 hover:bg-[var(--bg-subtle)]'
              }`}
            >
              {format(day, 'd')}
            </button>
          );
        })}
      </div>
    </div>
  );
}
