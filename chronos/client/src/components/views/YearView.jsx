import { useMemo } from 'react';
import { format, isSameDay, parseISO } from 'date-fns';
import { formatDayKey, getMonthCells } from '../../utils/dates';
import { classifyHolidayDay } from '../../utils/holidayTheme';
import { useHolidayTooltip } from '../../hooks/useHolidayTooltip';
import HolidayTooltip from '../HolidayTooltip';

const MONTHS = Array.from({ length: 12 }, (_, i) => i);
const WEEK_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const DAY_BASE_CLASS =
  'w-full h-7 rounded-md font-mono-num text-[11px] flex flex-col items-center justify-center relative transition';

export default function YearView({
  anchorDate,
  todayDate,
  events,
  holidays,
  onSelectDate,
  onSelectMonth,
}) {
  const { tooltipId, activeTip, showTip, hideTip, togglePinnedTip, closeTip } =
    useHolidayTooltip();

  const year = anchorDate.getFullYear();
  const today = todayDate || new Date();

  const eventDates = useMemo(
    () => new Set(events.map((e) => formatDayKey(e.startDate))),
    [events]
  );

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
    <div className="p-4 overflow-y-auto h-full">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {MONTHS.map((monthIdx) => {
          const monthDate = new Date(year, monthIdx, 1);
          const cells = getMonthCells(monthDate);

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
                {cells.map((day, cellIdx) => {
                  if (!day) {
                    return <div key={`blank-${monthIdx}-${cellIdx}`} className="h-7" aria-hidden="true" />;
                  }

                  const key = formatDayKey(day);
                  const isToday = isSameDay(day, today);
                  const hasEvent = eventDates.has(key);
                  const dayHolidays = holidayMap.get(key) || [];
                  const dayTheme = classifyHolidayDay(dayHolidays);
                  const isHoliday = Boolean(dayTheme);
                  const holidayNames = dayHolidays.map((h) => h.title).join(', ');

                  let stateClass = 'hover:bg-[var(--bg-subtle)] text-[var(--text-primary)]';
                  if (isHoliday) {
                    stateClass = `holiday-cell holiday-theme-${dayTheme.theme}${isToday ? ' is-today' : ''}`;
                  } else if (isToday) {
                    stateClass = 'bg-[var(--accent-primary)] text-[var(--accent-text)] font-bold';
                  }

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={(e) =>
                        isHoliday ? togglePinnedTip(key, e.currentTarget) : onSelectDate(day)
                      }
                      onMouseEnter={isHoliday ? (e) => showTip(key, e.currentTarget) : undefined}
                      onMouseLeave={isHoliday ? hideTip : undefined}
                      onFocus={isHoliday ? (e) => showTip(key, e.currentTarget) : undefined}
                      onBlur={isHoliday ? hideTip : undefined}
                      aria-label={
                        isHoliday
                          ? `${format(day, 'd MMMM yyyy')}: ${holidayNames}`
                          : format(day, 'd MMMM yyyy')
                      }
                      aria-describedby={activeTip?.key === key ? tooltipId : undefined}
                      aria-current={isToday ? 'date' : undefined}
                      className={`${DAY_BASE_CLASS} ${stateClass}`}
                    >
                      <span>{format(day, 'd')}</span>
                      {hasEvent && (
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

      {activeTip && activeTipHolidays.length > 0 && (
        <HolidayTooltip
          id={tooltipId}
          anchorEl={activeTip.anchorEl}
          dateKey={activeTip.key}
          holidays={activeTipHolidays}
          pinned={activeTip.pinned}
          onClose={closeTip}
          onOpenDay={() => {
            const target = parseISO(activeTip.key);
            closeTip();
            onSelectDate(target);
          }}
        />
      )}
    </div>
  );
}
