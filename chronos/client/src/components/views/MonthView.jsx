import { useMemo, useRef, useState } from 'react';
import { format, isSameDay, isSameMonth } from 'date-fns';
import { CheckCircle2 } from 'lucide-react';
import {
  chunkWeeks,
  formatDayKey,
  getIsoWeekNumber,
  getMonthGridDays,
} from '../../utils/dates';
import { useHolidayTooltip } from '../../hooks/useHolidayTooltip';
import HolidayBadge from '../HolidayBadge';
import HolidayTooltip from '../HolidayTooltip';

const DAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function MonthView({
  anchorDate,
  todayDate,
  events,
  holidays,
  resolveEventColor,
  onSelectSlot,
  onSelectEvent,
  onRescheduleEvent,
}) {
  const draggedEventRef = useRef(null);
  const [dragOverDay, setDragOverDay] = useState(null);
  const { tooltipId, activeTip, showTip, hideTip, togglePinnedTip, closeTip } =
    useHolidayTooltip();
  const days = getMonthGridDays(anchorDate);
  const weeks = chunkWeeks(days);
  const today = todayDate || new Date();

  const holidayMap = useMemo(() => {
    const map = new Map();
    holidays.forEach((h) => {
      const existing = map.get(h.date) || [];
      existing.push(h);
      map.set(h.date, existing);
    });
    return map;
  }, [holidays]);

  const activeTipHolidays = activeTip ? holidayMap.get(activeTip.key) || [] : [];

  return (
    <div className="flex flex-col flex-1 min-h-0 h-full overflow-y-auto">
      <div className="grid grid-cols-[44px_repeat(7,1fr)] border-b border-[var(--border-grid)] bg-[var(--bg-elevated)]">
        <div className="py-2 text-center font-mono-num text-[10px] uppercase tracking-wider text-[var(--text-muted)] border-r border-[var(--border-grid)]">
          Wk
        </div>
        {DAY_HEADERS.map((name) => (
          <div
            key={name}
            className="py-2 text-center text-xs font-display font-bold uppercase tracking-wider text-[var(--text-muted)] border-r border-[var(--border-grid)] last:border-r-0"
          >
            {name}
          </div>
        ))}
      </div>

      <div className="flex-1 grid" style={{ gridTemplateRows: `repeat(${weeks.length}, minmax(95px, 1fr))` }}>
        {weeks.map((week, wIdx) => {
          const wkNum = getIsoWeekNumber(week[0]);
          return (
            <div
              key={wIdx}
              className="grid grid-cols-[44px_repeat(7,1fr)] border-b border-[var(--border-grid)] last:border-b-0"
            >
              <div className="flex items-start justify-center pt-2 font-mono-num text-[11px] font-semibold text-[var(--text-muted)] border-r border-[var(--border-grid)] bg-[var(--bg-subtle)]">
                {String(wkNum).padStart(2, '0')}
              </div>

              {week.map((day) => {
                const dayKey = formatDayKey(day);
                const inMonth = isSameMonth(day, anchorDate);
                const isToday = isSameDay(day, today);
                const dayStart = new Date(day);
                dayStart.setHours(0, 0, 0, 0);
                const dayEnd = new Date(day);
                dayEnd.setHours(23, 59, 59, 999);

                const dayHolidays = holidays.filter((h) => h.date === dayKey);
                const dayEvents = events.filter((ev) => {
                  const s = new Date(ev.startDate);
                  const e = new Date(ev.endDate);
                  return s <= dayEnd && e >= dayStart;
                });

                return (
                  <div
                    key={dayKey}
                    onClick={() => {
                      const slot = new Date(day);
                      slot.setHours(9, 0, 0, 0);
                      onSelectSlot(slot);
                    }}
                    onDragOver={(e) => {
                      if (!draggedEventRef.current || !onRescheduleEvent) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverDay !== dayKey) setDragOverDay(dayKey);
                    }}
                    onDragLeave={() => {
                      if (dragOverDay === dayKey) setDragOverDay(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const dragged = draggedEventRef.current;
                      draggedEventRef.current = null;
                      setDragOverDay(null);
                      if (!dragged || !onRescheduleEvent) return;
                      onRescheduleEvent(dragged, day, true);
                    }}
                    className={`p-1.5 border-r border-[var(--border-grid)] last:border-r-0 cursor-pointer transition flex flex-col gap-1 overflow-hidden ${
                      !inMonth ? 'opacity-50' : ''
                    } ${
                      dragOverDay === dayKey
                        ? 'bg-[var(--accent-primary)]/25 ring-2 ring-inset ring-[var(--accent-primary)]'
                        : isToday
                        ? 'bg-[var(--accent-primary)]/10 hover:bg-[var(--accent-primary)]/15'
                        : 'hover:bg-[var(--accent-primary)]/10'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-mono-num text-xs font-bold px-1.5 py-0.5 rounded-md ${
                          isToday
                            ? 'bg-[var(--accent-primary)] text-[var(--accent-text)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {format(day, 'd')}
                      </span>
                    </div>

                    {dayHolidays.slice(0, 1).map((h) => (
                      <HolidayBadge
                        key={h.id}
                        holiday={h}
                        extraCount={dayHolidays.length - 1}
                        describedBy={activeTip?.key === dayKey ? tooltipId : undefined}
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePinnedTip(dayKey, e.currentTarget);
                        }}
                        onMouseEnter={(e) => showTip(dayKey, e.currentTarget)}
                        onMouseLeave={hideTip}
                        onFocus={(e) => showTip(dayKey, e.currentTarget)}
                        onBlur={hideTip}
                      />
                    ))}

                    <div className="space-y-0.5 overflow-hidden">
                      {dayEvents.slice(0, 3).map((ev) => {
                        const bgColor = resolveEventColor(ev);
                        return (
                          <button
                            key={ev.instanceId || ev._id}
                            type="button"
                            draggable={Boolean(onRescheduleEvent)}
                            onDragStart={(e) => {
                              if (!onRescheduleEvent) return;
                              draggedEventRef.current = ev;
                              e.dataTransfer.effectAllowed = 'move';
                              e.dataTransfer.setData('text/plain', ev._id);
                            }}
                            onDragEnd={() => {
                              draggedEventRef.current = null;
                              setDragOverDay(null);
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectEvent(ev);
                            }}
                            style={{ backgroundColor: bgColor }}
                            className={`w-full px-1.5 py-0.5 rounded text-left text-[11px] font-medium text-white truncate flex items-center gap-1 hover:brightness-110 ${
                              onRescheduleEvent ? 'cursor-grab active:cursor-grabbing' : ''
                            }`}
                          >
                            {ev.category === 'task' && ev.isCompleted && (
                              <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                            )}
                            <span className="font-mono-num text-[10px] opacity-90">
                              {format(new Date(ev.startDate), 'HH:mm')}
                            </span>
                            <span className={`truncate ${ev.isCompleted ? 'line-through opacity-80' : ''}`}>
                              {ev.title}
                            </span>
                          </button>
                        );
                      })}
                      {dayEvents.length > 3 && (
                        <div className="text-[10px] font-mono-num text-[var(--text-muted)] pl-1">
                          +{dayEvents.length - 3} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {activeTip && activeTipHolidays.length > 0 && (
        <HolidayTooltip
          id={tooltipId}
          anchorEl={activeTip.anchorEl}
          dateKey={activeTip.key}
          holidays={activeTipHolidays}
          pinned={activeTip.pinned}
          onClose={closeTip}
        />
      )}
    </div>
  );
}
