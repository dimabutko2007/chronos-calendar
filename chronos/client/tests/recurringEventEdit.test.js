import test from 'node:test';
import assert from 'node:assert/strict';
import { getSeriesEditDates } from '../src/utils/recurringEventEdit.js';

test('editing a later occurrence keeps earlier occurrences and changes the series duration', () => {
  const occurrence = { seriesStartDate: '2026-12-01T08:00:00.000Z', startDate: '2026-12-04T08:00:00.000Z' };
  const dates = getSeriesEditDates(occurrence, 'daily', new Date('2026-12-04T08:00:00Z'), new Date('2026-12-04T09:30:00Z'));
  assert.equal(dates.start.toISOString(), '2026-12-01T08:00:00.000Z');
  assert.equal(dates.end.toISOString(), '2026-12-01T09:30:00.000Z');
});

test('moving an occurrence shifts the whole series by the same amount', () => {
  const occurrence = { seriesStartDate: '2026-12-01T08:00:00.000Z', startDate: '2026-12-04T08:00:00.000Z' };
  const dates = getSeriesEditDates(occurrence, 'daily', new Date('2026-12-04T10:00:00Z'), new Date('2026-12-04T11:00:00Z'));
  assert.equal(dates.start.toISOString(), '2026-12-01T10:00:00.000Z');
  assert.equal(dates.end.toISOString(), '2026-12-01T11:00:00.000Z');
});

test('non-recurring edits use their displayed dates', () => {
  const start = new Date('2026-12-04T08:00:00Z');
  const end = new Date('2026-12-04T09:00:00Z');
  assert.deepEqual(getSeriesEditDates({ seriesStartDate: '2026-12-01T08:00:00Z', startDate: start }, 'none', start, end), { start, end });
});
