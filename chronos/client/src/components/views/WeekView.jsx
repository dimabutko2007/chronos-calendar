import { useEffect, useMemo, useRef, useState } from 'react';
import { format, isSameDay } from 'date-fns';
import { CheckCircle2 } from 'lucide-react';
import { formatDayKey, getIsoWeekNumber, getWeekDays } from '../../utils/dates';
import { layoutOverlappingEvents } from '../../utils/overlapLayout';
import { useHolidayTooltip } from '../../hooks/useHolidayTooltip';
import HolidayBadge from '../HolidayBadge';
import HolidayTooltip from '../HolidayTooltip';

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_HEIGHT_PX = 56;

export default function WeekView({
  anchorDate,
  todayDate,
  timezoneLabel,
  events,
  holidays,
  resolveEventColor,
  onSelectSlot,
  onSelectEvent,
  onRescheduleEvent,
}) {
  const scrollRef = useRef(null);
  const draggedEventRef = useRef(null);
  const [dragOverSlot, setDragOverSlot] = useState(null);
  const { tooltipId, activeTip, showTip, hideTip, togglePinnedTip, closeTip } =
    useHolidayTooltip();
  const weekDays = getWeekDays(anchorDate);
  const weekNumber = getIsoWeekNumber(weekDays[0]);
  const today = todayDate || new Date();
  const currentMinutes = today.getHours() * 60 + today.getMinutes();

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

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;

    const rafId = requestAnimationFrame(() => {
      const nowRef = todayDate || new Date();
      const nowMins = nowRef.getHours() * 60 + nowRef.getMinutes();
      const targetY = (nowMins / 1440) * (24 * HOUR_HEIGHT_PX);
      const desiredTop = targetY - el.clientHeight / 2;
      const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
      el.scrollTop = Math.max(0, Math.min(maxScroll, desiredTop));
    });

    return () => cancelAnimationFrame(rafId);
    // Re-center on mount or when timezone changes (avoid resetting scroll on 15s ticks)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timezoneLabel]);

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-x-auto overflow-y-hidden">
      <div className="min-w-[758px] flex-1 min-h-0 flex flex-col">
        {/* Static Header Row with ISO Week Number + 7 Days */}
        <div
          style={{ scrollbarGutter: 'stable' }}
          className="grid grid-cols-[58px_repeat(7,minmax(100px,1fr))] border-b border-[var(--border-grid)] bg-[var(--bg-elevated)] shrink-0 overflow-y-hidden"
        >
          <div className="p-1.5 flex flex-col items-center justify-center border-r border-[var(--border-grid)]">
            <span className="text-[10px] uppercase tracking-widest text-[var(--text-muted)]">Week</span>
            <span className="font-mono-num font-bold text-sm text-[var(--accent-primary)]">
              W{String(weekNumber).padStart(2, '0')}
            </span>
            {timezoneLabel && (
              <span className="font-mono-num text-[9px] text-[var(--text-muted)] mt-0.5">
                {timezoneLabel.replace('UTC', '')}
              </span>
            )}
          </div>

          {weekDays.map((day) => {
            const isToday = isSameDay(day, today);
            const dayKey = formatDayKey(day);
            const dayHolidays = holidays.filter((h) => h.date === dayKey);

            return (
              <div
                key={dayKey}
                className={`p-2 border-r border-[var(--border-grid)] last:border-r-0 ${
                  isToday ? 'bg-[var(--accent-primary)]/10' : ''
                }`}
              >
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    {format(day, 'EEE')}
                  </span>
                  <span
                    className={`font-mono-num text-sm font-bold px-1.5 py-0.5 rounded-lg ${
                      isToday
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-text)]'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {format(day, 'dd')}
                  </span>
                </div>
                {dayHolidays.map((h) => (
                  <HolidayBadge
                    key={h.id}
                    holiday={h}
                    className="mt-1"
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
              </div>
            );
          })}
        </div>

        {/* Scrollable 24h Grid (only hours scroll vertically) */}
        <div
          ref={scrollRef}
          style={{ scrollbarGutter: 'stable' }}
          className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden"
        >
          <div
            className="grid grid-cols-[58px_repeat(7,minmax(100px,1fr))] relative"
            style={{ height: `${24 * HOUR_HEIGHT_PX}px` }}
          >
            {/* Time Ruler */}
            <div className="border-r border-[var(--border-grid)] select-none bg-[var(--bg-elevated)]">
              {HOURS.map((h) => (
                <div
                  key={h}
                  style={{ height: `${HOUR_HEIGHT_PX}px` }}
                  className="pr-2 pt-1 text-right font-mono-num text-[11px] font-semibold text-[var(--text-primary)] border-b border-[var(--border-grid)]"
                >
                  {String(h).padStart(2, '0')}:00
                </div>
              ))}
            </div>

            {/* 7 Day Columns */}
            {weekDays.map((day) => {
              const dayKey = formatDayKey(day);
              const isToday = isSameDay(day, today);
              const dayStart = new Date(day);
              dayStart.setHours(0, 0, 0, 0);
              const dayEnd = new Date(day);
              dayEnd.setHours(23, 59, 59, 999);

              const dayEvents = events.filter((ev) => {
                const s = new Date(ev.startDate);
                const e = new Date(ev.endDate);
                return s <= dayEnd && e >= dayStart;
              });

              const laidOutEvents = layoutOverlappingEvents(dayEvents, dayStart);

              return (
                <div
                  key={dayKey}
                  className={`relative border-r border-[var(--border-grid)] last:border-r-0 ${
                    isToday ? 'bg-[var(--accent-primary)]/[0.03]' : ''
                  }`}
                >
                  {HOURS.map((hour) => {
                    const slotId = `${dayKey}-${hour}`;
                    const isDropTarget = dragOverSlot === slotId;
                    return (
                      <div
                        key={hour}
                        style={{ height: `${HOUR_HEIGHT_PX}px` }}
                        onClick={() => {
                          const slotDate = new Date(day);
                          slotDate.setHours(hour, 0, 0, 0);
                          onSelectSlot(slotDate);
                        }}
                        onDragOver={(e) => {
                          if (!draggedEventRef.current || !onRescheduleEvent) return;
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                          if (dragOverSlot !== slotId) setDragOverSlot(slotId);
                        }}
                        onDragLeave={() => {
                          if (dragOverSlot === slotId) setDragOverSlot(null);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          const dragged = draggedEventRef.current;
                          draggedEventRef.current = null;
                          setDragOverSlot(null);
                          if (!dragged || !onRescheduleEvent) return;
                          const slotDate = new Date(day);
                          slotDate.setHours(hour, 0, 0, 0);
                          onRescheduleEvent(dragged, slotDate, false);
                        }}
                        className={`border-b border-[var(--border-grid)] cursor-pointer transition-colors ${
                          isDropTarget
                            ? 'bg-[var(--accent-primary)]/25 ring-1 ring-inset ring-[var(--accent-primary)]'
                            : 'hover:bg-[var(--accent-primary)]/10'
                        }`}
                      />
                    );
                  })}

                  {/* Current time indicator */}
                  {isToday && (
                    <div
                      style={{ top: `${(currentMinutes / 1440) * 100}%` }}
                      className="absolute left-0 right-0 z-20 pointer-events-none flex items-center"
                    >
                      <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)] -ml-1" />
                      <div className="flex-1 h-[2px] bg-[var(--accent-primary)]" />
                    </div>
                  )}

                {/* Positioned & Overlap-partitioned Events */}
                  {laidOutEvents.map((ev) => {
                    const bgColor = resolveEventColor(ev);
                    const { topPercent, heightPercent, leftPercent, widthPercent } = ev._layout;
                    const heightPx = (heightPercent / 100) * 24 * HOUR_HEIGHT_PX - 2;
                    const compact = heightPx < 38;
                    const startTime = format(new Date(ev.startDate), 'HH:mm');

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
                          setDragOverSlot(null);
                        }}
                        title={`${ev.title} · ${startTime}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectEvent(ev);
                        }}
                        style={{
                          top: `${topPercent}%`,
                          height: `calc(${heightPercent}% - 2px)`,
                          left: `calc(${leftPercent}% + 2px)`,
                          width: `calc(${widthPercent}% - 4px)`,
                          backgroundColor: bgColor,
                        }}
                        className={`absolute z-10 rounded-lg px-1.5 text-left text-white shadow-sm hover:brightness-110 transition overflow-hidden border border-white/20 ${onRescheduleEvent ? 'cursor-grab active:cursor-grabbing' : ''} ${compact ? 'py-0 flex items-center gap-1' : 'py-1 flex flex-col justify-start'}`}
                      >
                        <div className={`flex items-start gap-1 min-w-0 text-[11px] font-semibold leading-tight ${compact ? 'flex-1' : ''}`}>
                          {ev.category === 'task' && ev.isCompleted && (
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                          )}
                          <span
                            className={`min-w-0 ${compact ? 'truncate' : 'overflow-hidden whitespace-normal break-words'} ${ev.isCompleted ? 'line-through opacity-80' : ''}`}
                            style={compact ? undefined : { display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: heightPx >= 46 ? 2 : 1, overflowWrap: 'anywhere' }}
                          >
                            {ev.title}
                          </span>
                        </div>
                        <div className={`font-mono-num text-[10px] leading-tight opacity-90 shrink-0 ${compact ? '' : 'truncate'}`}>
                          {startTime}
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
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
