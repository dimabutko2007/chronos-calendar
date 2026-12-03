import { z } from 'zod';

const hexColorRegex = /^#[0-9A-Fa-f]{6}$/;

export const registerSchema = z.object({
  login: z
    .string()
    .trim()
    .min(2, 'Username must be at least 2 characters long.')
    .max(32, 'Username must not exceed 32 characters.')
    .regex(/^[a-zA-Z0-9_ .-]+$/, 'Username can contain only letters, numbers, spaces, dots, hyphens, and underscores.'),
  email: z.string().trim().email('Please provide a valid email address.'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters long.')
    .max(100, 'Password is too long.'),
  region: z.string().trim().min(2).max(3).optional(),
  timezone: z.string().trim().max(80).optional(),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Please enter your email or username.'),
  password: z.string().min(1, 'Please enter your password.'),
});

export const changeEmailSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address.').max(254),
  password: z.string().min(1, 'Please enter your password.'),
});

export const verifyEmailSchema = z.object({ token: z.string().regex(/^[a-f0-9]{64}$/) });

export const forgotPasswordSchema = z.object({
  identifier: z.string().trim().min(1, 'Please enter your email or username.'),
});

export const resetPasswordSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/, 'This password reset link is invalid or malformed.'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters long.')
    .max(100, 'Password is too long.'),
});

export const updateProfileSchema = z.object({
  login: z
    .string()
    .trim()
    .min(2, 'Username must be at least 2 characters long.')
    .max(32, 'Username must not exceed 32 characters.')
    .optional(),
  region: z.string().trim().min(2).max(3).optional(),
  timezone: z.string().trim().max(80).optional(),
  settings: z
    .object({
      theme: z.enum(['light', 'dark']).optional(),
      freezeTime: z.boolean().optional(),
      eraIndex: z.number().int().min(0).max(9).nullable().optional(),
    })
    .optional(),
});

export const createCalendarSchema = z.object({
  title: z.string().trim().min(1, 'Calendar title is required.').max(80, 'Title must not exceed 80 characters.'),
  description: z.string().trim().max(300, 'Description must not exceed 300 characters.').optional().default(''),
  color: z.string().regex(hexColorRegex, 'Color must be a valid hex code (e.g., #2A9D8F).').optional().default('#2A9D8F'),
});

export const updateCalendarSchema = z.object({
  title: z.string().trim().min(1, 'Calendar title cannot be empty.').max(80).optional(),
  description: z.string().trim().max(300).optional(),
  color: z.string().regex(hexColorRegex, 'Color must be a valid hex code.').optional(),
  isHidden: z.boolean().optional(),
  customColor: z.string().regex(hexColorRegex, 'Color must be a valid hex code.').nullable().optional(),
});

export const shareCalendarSchema = z.object({
  identifier: z.string().trim().min(1, 'Please provide a user email or username.'),
  role: z.enum(['editor', 'viewer']).default('viewer'),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(['editor', 'viewer']),
});

const subtaskSchema = z.object({
  title: z.string().trim().min(1, 'Subtask title cannot be empty.').max(200),
  completed: z.boolean().optional().default(false),
});

export const createEventSchema = z
  .object({
    title: z.string().trim().min(1, 'Event title is required.').max(140, 'Title must not exceed 140 characters.'),
    description: z.string().trim().max(2000).optional().default(''),
    category: z.enum(['arrangement', 'reminder', 'task']).default('arrangement'),
    startDate: z.coerce.date({ invalid_type_error: 'Valid start date is required.' }),
    endDate: z.coerce.date({ invalid_type_error: 'Valid end date is required.' }).optional(),
    color: z.string().regex(hexColorRegex, 'Color must be a valid hex code.').nullable().optional(),
    calendarId: z.string().min(1, 'Calendar selection is required.'),
    participants: z
      .array(
        z.union([
          z.string().trim().email('Each participant must have a valid email address.'),
          z.object({
            email: z.string().trim().email('Each participant must have a valid email address.'),
            status: z.enum(['pending', 'accepted', 'declined']).optional(),
          }),
        ])
      )
      .optional()
      .default([]),
    isCompleted: z.boolean().optional().default(false),
    taskStatus: z.enum(['todo', 'in_progress', 'done']).optional(),
    subtasks: z.array(subtaskSchema).max(50).optional().default([]),
    recurrence: z.enum(['none', 'daily', 'weekly', 'monthly']).optional().default('none'),
    recurrenceUntil: z.coerce.date().nullable().optional(),
    reminderMinutesBefore: z.number().int().min(0).max(10080).optional().default(15),
  })
  .refine(
    (data) => {
      if (!data.endDate) return true;
      return data.endDate >= data.startDate;
    },
    {
      message: 'End time must be after or equal to start time.',
      path: ['endDate'],
    }
  );

export const updateEventSchema = z
  .object({
    title: z.string().trim().min(1, 'Event title cannot be empty.').max(140).optional(),
    description: z.string().trim().max(2000).optional(),
    category: z.enum(['arrangement', 'reminder', 'task']).optional(),
    startDate: z.coerce.date().optional(),
    endDate: z.coerce.date().optional(),
    color: z.string().regex(hexColorRegex, 'Color must be a valid hex code.').nullable().optional(),
    calendarId: z.string().min(1).optional(),
    participants: z
      .array(
        z.union([
          z.string().trim().email('Each participant must have a valid email address.'),
          z.object({
            email: z.string().trim().email('Each participant must have a valid email address.'),
            status: z.enum(['pending', 'accepted', 'declined']).optional(),
          }),
        ])
      )
      .optional(),
    isCompleted: z.boolean().optional(),
    taskStatus: z.enum(['todo', 'in_progress', 'done']).optional(),
    subtasks: z.array(subtaskSchema).max(50).optional(),
    recurrence: z.enum(['none', 'daily', 'weekly', 'monthly']).optional(),
    recurrenceUntil: z.coerce.date().nullable().optional(),
    reminderMinutesBefore: z.number().int().min(0).max(10080).optional(),
    personalColor: z.string().regex(hexColorRegex, 'Color must be a valid hex code.').nullable().optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return data.endDate >= data.startDate;
      }
      return true;
    },
    {
      message: 'End time must be after or equal to start time.',
      path: ['endDate'],
    }
  );

export const messageSchema = z.object({
  text: z.string().trim().min(1, 'Message cannot be empty.').max(1000, 'Message is too long.'),
});
