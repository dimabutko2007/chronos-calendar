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
