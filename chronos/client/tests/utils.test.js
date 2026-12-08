import test from 'node:test';
import assert from 'node:assert/strict';
import { getInitials } from '../src/utils/avatar.js';
import { getMonthCells } from '../src/utils/dates.js';
import { buildRescheduledSlot, snapTenMinuteOffset } from '../src/utils/eventReschedule.js';
import {
  classifyHoliday,
  classifyHolidayDay,
  dedupeHolidays,
} from '../src/utils/holidayTheme.js';
import { layoutOverlappingEvents } from '../src/utils/overlapLayout.js';
import {
  getTimezoneOffsetMinutes,
  toZonedWallDate,
  zonedInputToUtcIso,
} from '../src/utils/timezone.js';
import { computeTooltipPosition } from '../src/utils/tooltipPosition.js';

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

test('getMonthCells renders only days of the target month with leading Monday-first blanks', () => {
  const nov2026 = getMonthCells(new Date(2026, 10, 1));
  const novLeading = nov2026.slice(0, 6);
  const novDays = nov2026.filter(Boolean);

  assert.equal(novLeading.every((cell) => cell === null), true);
  assert.equal(novDays.length, 30);
  assert.equal(novDays.every((d) => d.getMonth() === 10 && d.getFullYear() === 2026), true);

  const dec2026 = getMonthCells(new Date(2026, 11, 1));
  assert.equal(dec2026[0], null);
  assert.equal(dec2026.filter(Boolean).length, 31);
});

test('classifyHoliday assigns expected themes without false positives', () => {
  assert.equal(classifyHoliday({ title: 'Independence Day' }).theme, 'national');
  assert.equal(classifyHoliday({ title: 'Orthodox Easter (substitute day)' }).theme, 'religious');
  assert.equal(classifyHoliday({ title: 'End of Ramadan (Eid al-Fitr)' }).theme, 'religious');
  assert.equal(classifyHoliday({ title: 'Passover (Pesach)' }).theme, 'religious');
  assert.equal(classifyHoliday({ title: 'New Year’s Day' }).theme, 'seasonal');
  assert.equal(classifyHoliday({ title: 'International Women’s Day' }).theme, 'observance');
  assert.equal(classifyHoliday({ title: 'Early May bank holiday' }).theme, 'default');

  const multi = classifyHolidayDay([
    { title: 'International Women’s Day' },
    { title: 'Constitution Day' },
  ]);
  assert.equal(multi.theme, 'national');
});

test('dedupeHolidays removes duplicate entries while preserving order', () => {
  const unique = dedupeHolidays([
    { id: '1', date: '2026-01-01', title: 'New Year' },
    { id: '1', date: '2026-01-01', title: 'New Year' },
    { date: '2026-08-24', title: 'Independence Day' },
    { date: '2026-08-24', title: 'independence day' },
  ]);
  assert.equal(unique.length, 2);
});

test('computeTooltipPosition shifts away from sidebar and flips at top boundary', () => {
  const pos = computeTooltipPosition({
    anchor: { top: 100, bottom: 128, left: 310, right: 340, width: 30, height: 28 },
    tooltip: { width: 220, height: 90 },
    viewport: { width: 1280, height: 800 },
    boundary: { top: 80, left: 300, right: 1260, bottom: 780 },
  });

  assert.equal(pos.left >= 308, true);
  assert.equal(pos.placement, 'bottom');
});

test('buildRescheduledSlot preserves duration for hour drops and keeps time of day for day drops', () => {
  const event = {
    startDate: new Date(2026, 11, 2, 10, 30, 0),
    endDate: new Date(2026, 11, 2, 12, 0, 0),
  };

  const weekDrop = buildRescheduledSlot({
    event,
    targetDate: new Date(2026, 11, 4, 15, 0, 0),
    preserveTime: false,
  });
  assert.equal(weekDrop.start.getDate(), 4);
  assert.equal(weekDrop.start.getHours(), 15);
  assert.equal(weekDrop.start.getMinutes(), 0);
  assert.equal(weekDrop.end.getHours(), 16);
  assert.equal(weekDrop.end.getMinutes(), 30);

  const monthDrop = buildRescheduledSlot({
    event,
    targetDate: new Date(2026, 11, 10, 0, 0, 0),
    preserveTime: true,
  });
  assert.equal(monthDrop.start.getDate(), 10);
  assert.equal(monthDrop.start.getHours(), 10);
  assert.equal(monthDrop.start.getMinutes(), 30);
  assert.equal(monthDrop.end.getHours(), 12);
  assert.equal(monthDrop.end.getMinutes(), 0);
});

test('snapTenMinuteOffset divides an hour cell into six 10-minute intervals', () => {
  assert.equal(snapTenMinuteOffset(0, 72), 0);
  assert.equal(snapTenMinuteOffset(11, 72), 0);
  assert.equal(snapTenMinuteOffset(12, 72), 10);
  assert.equal(snapTenMinuteOffset(25, 72), 20);
  assert.equal(snapTenMinuteOffset(38, 72), 30);
  assert.equal(snapTenMinuteOffset(52, 72), 40);
  assert.equal(snapTenMinuteOffset(71, 72), 50);
  assert.equal(snapTenMinuteOffset(90, 72), 50);
  assert.equal(snapTenMinuteOffset(-5, 72), 0);
});

test('layoutOverlappingEvents keeps 17:55-18:00 inside 17:00 hour and partitions 3 concurrent tasks', () => {
  const dayStart = new Date('2026-12-08T00:00:00');
  const lateTask = {
    _id: 'late',
    title: 'Quick Sync',
    startDate: new Date('2026-12-08T17:55:00').toISOString(),
    endDate: new Date('2026-12-08T18:00:00').toISOString(),
  };

  const [laidOutLate] = layoutOverlappingEvents([lateTask], dayStart);
  assert.equal(laidOutLate._layout.endMin, 1080); // Exactly 18:00, never spills into 18:00 cell
  assert.equal(laidOutLate._layout.startMin, 1060); // 17:40, visually readable 20-min pill
  assert.equal(laidOutLate._layout.actualStartMin, 1075);

  const pointTask = {
    _id: 'point19',
    title: 'Exact 19:00 Point',
    startDate: new Date('2026-12-08T19:00:00').toISOString(),
    endDate: new Date('2026-12-08T19:00:00').toISOString(),
  };

  const [laidOutPoint] = layoutOverlappingEvents([pointTask], dayStart);
  assert.equal(laidOutPoint._layout.startMin, 1140); // 19:00
  assert.equal(laidOutPoint._layout.endMin, 1160); // 19:20 inside 19:00 hour cell

  const threeConcurrent = [
    {
      _id: 't1',
      title: 'Task One',
      startDate: new Date('2026-12-08T10:00:00').toISOString(),
      endDate: new Date('2026-12-08T10:15:00').toISOString(),
    },
    {
      _id: 't2',
      title: 'Task Two',
      startDate: new Date('2026-12-08T10:05:00').toISOString(),
      endDate: new Date('2026-12-08T10:20:00').toISOString(),
    },
    {
      _id: 't3',
      title: 'Task Three',
      startDate: new Date('2026-12-08T10:10:00').toISOString(),
      endDate: new Date('2026-12-08T10:25:00').toISOString(),
    },
  ];

  const laidOutThree = layoutOverlappingEvents(threeConcurrent, dayStart);
  assert.equal(laidOutThree.length, 3);
  laidOutThree.forEach((ev) => {
    assert.equal(ev._layout.totalCols, 3);
    assert.ok(Math.abs(ev._layout.widthPercent - 100 / 3) < 0.001);
  });
});
