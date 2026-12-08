import { classifyHoliday } from '../utils/holidayTheme';
import HolidayIcon from './HolidayIcon';

export default function HolidayBadge({
  holiday,
  extraCount = 0,
  className = '',
  onClick,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  describedBy,
}) {
  const { theme, icon, label } = classifyHoliday(holiday);

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onFocus={onFocus}
      onBlur={onBlur}
      aria-describedby={describedBy}
      aria-label={`${holiday.title} (${label}, ${holiday.region})`}
      className={`holiday-badge holiday-theme-${theme} w-full text-left cursor-pointer hover:brightness-105 transition ${className}`}
    >
      <HolidayIcon icon={icon} className="holiday-badge-icon w-2.5 h-2.5 shrink-0" />
      <span className="truncate flex-1">{holiday.title}</span>
      {extraCount > 0 && (
        <span className="font-mono-num text-[9px] font-bold opacity-80 shrink-0">
          +{extraCount}
        </span>
      )}
    </button>
  );
}
