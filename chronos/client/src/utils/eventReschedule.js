export function snapTenMinuteOffset(offsetY, cellHeight) {
  if (!cellHeight || cellHeight <= 0) return 0;
  const clamped = Math.max(0, Math.min(cellHeight - 0.01, offsetY));
  const slotIndex = Math.min(5, Math.max(0, Math.floor((clamped / cellHeight) * 6)));
  return slotIndex * 10;
}

export function buildRescheduledSlot({ event, targetDate, preserveTime = false }) {
  const originalStart = new Date(event.startDate);
  const originalEnd = new Date(event.endDate);
  const durationMs = Math.max(0, originalEnd.getTime() - originalStart.getTime());

  const nextStart = new Date(targetDate);
  if (preserveTime) {
    nextStart.setHours(
      originalStart.getHours(),
      originalStart.getMinutes(),
      originalStart.getSeconds(),
      originalStart.getMilliseconds()
    );
  }

  const nextEnd = new Date(nextStart.getTime() + durationMs);
  return { start: nextStart, end: nextEnd };
}
