import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { format, parseISO } from 'date-fns';
import { ArrowRight, X } from 'lucide-react';
import { classifyHoliday, classifyHolidayDay } from '../utils/holidayTheme';
import { computeTooltipPosition } from '../utils/tooltipPosition';
import HolidayIcon from './HolidayIcon';

const TYPE_LABELS = {
  public: 'Public holiday',
  bank: 'Bank holiday',
  observance: 'Observance',
  optional: 'Optional',
  school: 'School holiday',
};

export default function HolidayTooltip({
  id,
  anchorEl,
  dateKey,
  holidays,
  pinned = false,
  onClose,
  onOpenDay,
}) {
  const tooltipRef = useRef(null);
  const [position, setPosition] = useState(null);

  const updatePosition = useCallback(() => {
    const tooltipNode = tooltipRef.current;
    if (!anchorEl || !tooltipNode || !anchorEl.isConnected) return;

    const anchorRect = anchorEl.getBoundingClientRect();
    const boundaryEl = anchorEl.closest('[data-tooltip-boundary]');
    const boundary = boundaryEl ? boundaryEl.getBoundingClientRect() : null;

    setPosition(
      computeTooltipPosition({
        anchor: anchorRect,
        tooltip: { width: tooltipNode.offsetWidth, height: tooltipNode.offsetHeight },
        viewport: { width: window.innerWidth, height: window.innerHeight },
        boundary,
      })
    );
  }, [anchorEl]);

  useLayoutEffect(() => {
    updatePosition();
  }, [updatePosition, holidays, pinned]);

  useEffect(() => {
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [updatePosition]);

  useEffect(() => {
    if (!pinned) return undefined;

    function handlePointerDown(e) {
      if (tooltipRef.current?.contains(e.target)) return;
      if (anchorEl?.contains(e.target)) return;
      onClose?.();
    }
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose?.();
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [pinned, anchorEl, onClose]);

  if (!anchorEl || !holidays?.length || typeof document === 'undefined') return null;

  const dayTheme = classifyHolidayDay(holidays);
  const region = holidays[0]?.region;
  const dateLabel = dateKey ? format(parseISO(dateKey), 'EEEE, d MMMM yyyy') : '';

  return createPortal(
    <div
      id={id}
      ref={tooltipRef}
      role={pinned ? 'dialog' : 'tooltip'}
      aria-label={pinned ? `Holidays on ${dateLabel}` : undefined}
      data-placement={position?.placement || 'top'}
      className={`holiday-tooltip holiday-theme-${dayTheme.theme} ${pinned ? 'is-pinned' : ''}`}
      style={{
        top: position?.top ?? 0,
        left: position?.left ?? 0,
        visibility: position ? 'visible' : 'hidden',
      }}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <span className="font-mono-num text-[10px] uppercase tracking-wider text-[var(--text-muted)] leading-tight pt-0.5">
          {dateLabel}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          {region && (
            <span className="holiday-region-badge font-mono-num">{region}</span>
          )}
          {pinned && (
            <button
              type="button"
              onClick={onClose}
              className="p-0.5 rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              aria-label="Close holiday details"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <ul className="space-y-2">
        {holidays.map((holiday) => {
          const { theme, icon, label } = classifyHoliday(holiday);
          const meta = [label, TYPE_LABELS[holiday.type]].filter(Boolean);
          if (holiday.substitute && !String(holiday.title || '').toLowerCase().includes('substitute')) {
            meta.push('Substitute day');
          }

          return (
            <li key={holiday.id} className={`flex items-start gap-2.5 holiday-theme-${theme}`}>
              <span className="holiday-tooltip-icon">
                <HolidayIcon icon={icon} className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0">
                <div className="font-display font-bold text-[13px] leading-snug text-[var(--text-primary)] break-words">
                  {holiday.title}
                </div>
                <div className="text-[10px] font-medium text-[var(--h-ink)] mt-0.5">
                  {meta.join(' · ')}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {pinned && onOpenDay && (
        <button
          type="button"
          onClick={onOpenDay}
          className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-text)] text-[11px] font-bold hover:brightness-105 transition"
        >
          Open day in week view
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      )}

      <span
        className="holiday-tooltip-arrow"
        style={{ left: position?.arrowX ?? '50%' }}
        aria-hidden="true"
      />
    </div>,
    document.body
  );
}
