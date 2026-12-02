import {
  addDays,
  endOfMonth,
  endOfWeek,
  format,
  getISOWeek,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns';

export function getIsoWeekNumber(date) {
  return getISOWeek(date);
}

export function getWeekDays(anchorDate) {
  const start = startOfWeek(anchorDate, { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function getMonthGridDays(anchorDate) {
  const monthStart = startOfMonth(anchorDate);
  const monthEnd = endOfMonth(anchorDate);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days = [];
  let cursor = gridStart;
  while (cursor <= gridEnd) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return days;
}

export function getMonthCells(anchorDate) {
  const monthStart = startOfMonth(anchorDate);
  const monthEnd = endOfMonth(anchorDate);
  const leadingBlanks = (monthStart.getDay() + 6) % 7;

  const cells = Array.from({ length: leadingBlanks }, () => null);
  let cursor = monthStart;
  while (cursor <= monthEnd) {
    cells.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return cells;
}

export function chunkWeeks(days) {
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }
  return weeks;
}

export function toLocalDateTimeInput(date) {
  const d = new Date(date);
  return format(d, "yyyy-MM-dd'T'HH:mm");
}

export function formatDayKey(date) {
  return format(new Date(date), 'yyyy-MM-dd');
}

export function detectBrowserRegion() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.includes('Kyiv') || tz.includes('Kiev')) return 'UA';
    const lang = navigator.language || '';
    const parts = lang.split('-');
    if (parts.length > 1 && parts[1].length === 2) {
      return parts[1].toUpperCase();
    }
  } catch {
    // fallback
  }
  return 'UA';
}

export function detectBrowserTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export { isSameDay, isSameMonth, format };
