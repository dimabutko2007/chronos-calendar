// A displayed occurrence uses its own dates, while updates apply to the series.
export function getSeriesEditDates(initialValues, recurrence, start, end) {
  if (!initialValues?.seriesStartDate || !initialValues?.startDate || recurrence === 'none') {
    return { start, end };
  }
  const displayedStart = new Date(initialValues.startDate);
  const seriesStart = new Date(initialValues.seriesStartDate);
  if (Number.isNaN(displayedStart.getTime()) || Number.isNaN(seriesStart.getTime())) {
    return { start, end };
  }
  // datetime-local has minute precision, so ignore seconds hidden by the form.
  displayedStart.setSeconds(0, 0);
  const shift = start.getTime() - displayedStart.getTime();
  const newStart = new Date(seriesStart.getTime() + shift);
  return { start: newStart, end: new Date(newStart.getTime() + end.getTime() - start.getTime()) };
}
