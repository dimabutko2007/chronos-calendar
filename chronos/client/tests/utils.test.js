import test from 'node:test';
import assert from 'node:assert/strict';
import { getInitials } from '../src/utils/avatar.js';
import { layoutOverlappingEvents } from '../src/utils/overlapLayout.js';
import {
  getTimezoneOffsetMinutes,
  toZonedWallDate,
  zonedInputToUtcIso,
} from '../src/utils/timezone.js';

test('getInitials extracts 1-2 uppercase initials for single and multi-word usernames', () => {
  assert.equal(getInitials('Elena Vance'), 'EV');
  assert.equal(getInitials('john_doe'), 'JD');
  assert.equal(getInitials('marco.polo'), 'MP');
  assert.equal(getInitials('chronos'), 'CH');
  assert.equal(getInitials('x'), 'X');
});

test('layoutOverlappingEvents splits concurrent events into equal non-overlapping columns', () => {
  const dayStart = new Date('2026-12-01T00:00:00');
  const events = [
    {
      _id: 'e1',
      title: 'Morning Briefing',
      startDate: new Date('2026-12-01T09:00:00').toISOString(),
      endDate: new Date('2026-12-01T11:00:00').toISOString(),
    },
    {
      _id: 'e2',
      title: 'Design Sync',
      startDate: new Date('2026-12-01T10:00:00').toISOString(),
      endDate: new Date('2026-12-01T12:00:00').toISOString(),
    },
    {
      _id: 'e3',
      title: 'Afternoon Solo',
      startDate: new Date('2026-12-01T14:00:00').toISOString(),
      endDate: new Date('2026-12-01T15:00:00').toISOString(),
    },
  ];

  const laidOut = layoutOverlappingEvents(events, dayStart);
  const byId = Object.fromEntries(laidOut.map((item) => [item._id, item._layout]));

  assert.equal(byId.e1.totalCols, 2);
  assert.equal(byId.e2.totalCols, 2);
  assert.equal(byId.e1.widthPercent, 50);
  assert.equal(byId.e2.widthPercent, 50);
  assert.notEqual(byId.e1.leftPercent, byId.e2.leftPercent);

  assert.equal(byId.e3.totalCols, 1);
  assert.equal(byId.e3.widthPercent, 100);
  assert.equal(byId.e3.leftPercent, 0);
});

test('timezone helpers shift UTC instants to wall time and round-trip inputs', () => {
  assert.equal(getTimezoneOffsetMinutes('UTC+02:00'), 120);
  assert.equal(getTimezoneOffsetMinutes('UTC-05:00'), -300);

  const utcInstant = '2026-12-01T14:00:00.000Z';
  const kyivWall = toZonedWallDate(utcInstant, 'UTC+02:00');
  const nyWall = toZonedWallDate(utcInstant, 'UTC-05:00');

  assert.equal(kyivWall.getHours(), 16);
  assert.equal(nyWall.getHours(), 9);

  assert.equal(zonedInputToUtcIso('2026-12-01T16:00', 'UTC+02:00'), utcInstant);
  assert.equal(zonedInputToUtcIso('2026-12-01T09:00', 'UTC-05:00'), utcInstant);
});
