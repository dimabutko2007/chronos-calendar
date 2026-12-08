import test from 'node:test';
import assert from 'node:assert/strict';
import { holidayService } from '../src/services/holiday.service.js';
import {
  registerSchema,
  createEventSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../src/validators/schemas.js';
import { pickRandomAvatarColor, AVATAR_PALETTE } from '../src/utils/avatarPalette.js';

test('holidayService returns UA national holidays in English', () => {
  const holidays = holidayService.getHolidays({ year: 2026, region: 'UA' });
  assert.ok(holidays.length > 0, 'Expected at least one holiday for UA 2026');
  assert.ok(holidays.some((h) => h.title.includes('New Year')), 'Expected New Year in UA holidays');
  assert.ok(holidays.every((h) => h.region === 'UA' && h.isHoliday === true));
});

test('holidayService returns unique holiday IDs across all supported regions', () => {
  const regions = holidayService.getSupportedRegions();
  for (const { code } of regions) {
    const holidays = holidayService.getHolidays({ year: 2026, region: code });
    const ids = new Set(holidays.map((h) => h.id));
    assert.equal(ids.size, holidays.length, `Expected unique holiday IDs for region ${code}`);
  }
});

test('pickRandomAvatarColor always selects from curated Expedition palette', () => {
  for (let i = 0; i < 20; i += 1) {
    const color = pickRandomAvatarColor();
    assert.ok(AVATAR_PALETTE.includes(color));
  }
});

test('registerSchema validates username, email, and password constraints', () => {
  const valid = registerSchema.safeParse({
    login: 'Elena Vance',
    email: 'elena@chronos.io',
    password: 'password123',
    region: 'UA',
  });
  assert.equal(valid.success, true);

  const invalid = registerSchema.safeParse({
    login: 'a',
    email: 'not-an-email',
    password: '123',
  });
  assert.equal(invalid.success, false);
});

test('createEventSchema enforces endDate >= startDate', () => {
  const invalid = createEventSchema.safeParse({
    title: 'Invalid meeting',
    category: 'arrangement',
    calendarId: '507f1f77bcf86cd799439011',
    startDate: '2026-12-01T14:00:00Z',
    endDate: '2026-12-01T12:00:00Z',
  });
  assert.equal(invalid.success, false);

  const valid = createEventSchema.safeParse({
    title: 'Briefing',
    category: 'arrangement',
    calendarId: '507f1f77bcf86cd799439011',
    startDate: '2026-12-01T14:00:00Z',
    endDate: '2026-12-01T15:00:00Z',
  });
  assert.equal(valid.success, true);
});

test('createEventSchema validates task subtasks checklist items', () => {
  const valid = createEventSchema.safeParse({
    title: 'Prepare gear',
    category: 'task',
    calendarId: '507f1f77bcf86cd799439011',
    startDate: '2026-12-01T14:00:00Z',
    endDate: '2026-12-01T15:00:00Z',
    subtasks: [
      { title: 'Check compass', completed: true },
      { title: 'Pack maps' },
    ],
  });
  assert.equal(valid.success, true);
  assert.equal(valid.data.subtasks.length, 2);
  assert.equal(valid.data.subtasks[1].completed, false);

  const invalid = createEventSchema.safeParse({
    title: 'Prepare gear',
    category: 'task',
    calendarId: '507f1f77bcf86cd799439011',
    startDate: '2026-12-01T14:00:00Z',
    subtasks: [{ title: '   ' }],
  });
  assert.equal(invalid.success, false);
});

test('forgotPasswordSchema and resetPasswordSchema validate recovery payloads', () => {
  assert.equal(forgotPasswordSchema.safeParse({ identifier: 'elena@chronos.io' }).success, true);
  assert.equal(forgotPasswordSchema.safeParse({ identifier: '   ' }).success, false);

  const validToken = 'a'.repeat(64);
  assert.equal(
    resetPasswordSchema.safeParse({ token: validToken, password: 'newpassword123' }).success,
    true
  );
  assert.equal(
    resetPasswordSchema.safeParse({ token: 'bad-token', password: 'newpassword123' }).success,
    false
  );
  assert.equal(
    resetPasswordSchema.safeParse({ token: validToken, password: '123' }).success,
    false
  );
});
