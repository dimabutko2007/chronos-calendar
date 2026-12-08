import crypto from 'crypto';
import AppError from '../utils/appError.js';
import { eventRepository } from '../repositories/event.repository.js';
import { calendarRepository } from '../repositories/calendar.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { messageRepository } from '../repositories/message.repository.js';
import { calendarService } from './calendar.service.js';
import { emailService } from './email.service.js';
import { emitToCalendar, emitToEventRoom, emitToUsers, leaveEventRoom } from '../config/socket.js';
import { createInvitation } from './notification.service.js';
import Notification from '../models/Notification.js';

function addRecurrenceStep(date, recurrence) {
  const next = new Date(date);
  if (recurrence === 'daily') {
    next.setUTCDate(next.getUTCDate() + 1);
  } else if (recurrence === 'weekly') {
    next.setUTCDate(next.getUTCDate() + 7);
  } else if (recurrence === 'monthly') {
    next.setUTCMonth(next.getUTCMonth() + 1);
  }
  return next;
}

function expandRecurringEvents(events, rangeStart, rangeEnd) {
  const expanded = [];
  const MAX_OCCURRENCES = 180;

  for (const eventDoc of events) {
    const ev = eventDoc.toJSON ? eventDoc.toJSON() : { ...eventDoc };
    if (!ev.recurrence || ev.recurrence === 'none' || !rangeStart || !rangeEnd) {
      expanded.push({ ...ev, instanceId: ev._id.toString() });
      continue;
    }

    const durationMs = new Date(ev.endDate).getTime() - new Date(ev.startDate).getTime();
    let cursorStart = new Date(ev.startDate);
    const hardStop = ev.recurrenceUntil
      ? new Date(Math.min(new Date(ev.recurrenceUntil).getTime(), rangeEnd.getTime()))
      : rangeEnd;

    let count = 0;
    while (cursorStart <= hardStop && count < MAX_OCCURRENCES) {
      const cursorEnd = new Date(cursorStart.getTime() + durationMs);
      if (cursorEnd >= rangeStart && cursorStart <= rangeEnd) {
        expanded.push({
          ...ev,
          seriesStartDate: ev.startDate,
          startDate: cursorStart.toISOString(),
          endDate: cursorEnd.toISOString(),
          isRecurringInstance: count > 0,
          instanceId: `${ev._id.toString()}_${cursorStart.getTime()}`,
        });
      }
      cursorStart = addRecurrenceStep(cursorStart, ev.recurrence);
      count += 1;
    }
  }

  return expanded.sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
}

function formatIcsDate(date) {
  return new Date(date)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(str = '') {
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

async function resolveParticipants(rawParticipants = []) {
  if (!rawParticipants.length) return [];
  const normalized = rawParticipants.map((item) =>
    typeof item === 'string'
      ? { email: item.toLowerCase().trim(), status: 'pending' }
      : { email: item.email.toLowerCase().trim(), status: 'pending' }
  );

  const uniqueMap = new Map();
  normalized.forEach((p) => {
    if (!uniqueMap.has(p.email)) uniqueMap.set(p.email, p);
  });

  const emails = [...uniqueMap.keys()];
  const matchedUsers = await userRepository.findByEmails(emails);
  const emailToUser = new Map(matchedUsers.map((u) => [u.email.toLowerCase(), u._id]));

  return emails.map((email) => ({
    email,
    userId: emailToUser.get(email) || null,
    status: uniqueMap.get(email).status,
  }));
}

function hasEventAccess(event, calendar, user) {
  const userId = user._id.toString();
  const creatorId = event.creatorId?._id ? event.creatorId._id.toString() : event.creatorId.toString();
  if (creatorId === userId) return { allowed: true, role: 'owner' };

  const participant = (event.participants || []).find((p) => {
    const id = p.userId?._id ? p.userId._id.toString() : p.userId?.toString();
    return id ? id === userId : p.email?.toLowerCase() === user.email.toLowerCase();
  });
  if (participant && participant.status !== 'accepted') return { allowed: false, role: null };

  if (calendar) {
    const calRole = calendarService.getMemberRole(calendar, user._id);
    if (calRole) return { allowed: true, role: calRole };
  }

  const isParticipant = (event.participants || []).some((p) => {
    const pUserId = p.userId?._id ? p.userId._id.toString() : p.userId?.toString();
    return p.status === 'accepted' && (pUserId ? pUserId === userId : p.email?.toLowerCase() === user.email.toLowerCase());
  });

  if (isParticipant) return { allowed: true, role: 'participant' };
  return { allowed: false, role: null };
}

function attachUserPersonalColor(eventObj, userId) {
  const map = eventObj.memberColors || {};
  return {
    ...eventObj,
    personalColor: map[userId.toString()] || null,
  };
}

function computeDefaultDates(category, startDate, endDate) {
  const start = new Date(startDate);
  if (endDate) {
    return { startDate: start, endDate: new Date(endDate) };
  }
  if (category === 'arrangement') {
    return { startDate: start, endDate: new Date(start.getTime() + 60 * 60 * 1000) };
  }
  if (category === 'reminder') {
    return { startDate: start, endDate: new Date(start.getTime() + 15 * 60 * 1000) };
  }
  return { startDate: start, endDate: new Date(start.getTime() + 30 * 60 * 1000) };
}

export const eventService = {
  async listEvents(user, { start, end, search, categories, calendarIds }) {
    const accessibleCalendars = await calendarRepository.findAccessibleByUser(user._id);
    const accessibleIds = accessibleCalendars.map((c) => c._id.toString());

    const targetCalendarIds =
      calendarIds && calendarIds.length > 0
        ? calendarIds.filter((id) => accessibleIds.includes(id))
        : accessibleIds;

    const rangeStart = start ? new Date(start) : null;
    const rangeEnd = end ? new Date(end) : null;

    const events = await eventRepository.findForCalendarsAndUser({
      calendarIds: targetCalendarIds,
      userId: user._id,
      userEmail: user.email,
      rangeStart,
      rangeEnd,
      search,
      categories,
    });

    const allowedEvents = events.filter((event) => {
      const creatorId = event.creatorId?._id?.toString() || event.creatorId?.toString();
      if (creatorId === user._id.toString()) return true;
      const participant = event.participants.find((p) => {
        const id = p.userId?._id?.toString() || p.userId?.toString();
        return id ? id === user._id.toString() : p.email === user.email;
      });
      return !participant || participant.status === 'accepted';
    });
    const expanded = expandRecurringEvents(allowedEvents, rangeStart, rangeEnd);
    return expanded.map((ev) => attachUserPersonalColor(ev, user._id));
  },

  async createEvent(user, payload) {
    const calendar = await calendarRepository.findById(payload.calendarId);
    if (!calendar) {
      throw new AppError('Target calendar not found.', 404);
    }

    const role = calendarService.getMemberRole(calendar, user._id);
    if (!role || role === 'viewer') {
      throw new AppError('You do not have permission to create events in this calendar.', 403);
    }

    const { startDate, endDate } = computeDefaultDates(
      payload.category,
      payload.startDate,
      payload.endDate
    );

    const participants = await resolveParticipants(payload.participants);
    const taskStatus = payload.isCompleted
      ? 'done'
      : payload.taskStatus || 'todo';
    const isCompleted = taskStatus === 'done' || Boolean(payload.isCompleted);

    const created = await eventRepository.create({
      title: payload.title,
      description: payload.description || '',
      category: payload.category,
      startDate,
      endDate,
      color: payload.color || null,
      calendarId: calendar._id,
      creatorId: user._id,
      participants,
      isCompleted,
      taskStatus,
      subtasks: payload.category === 'task' ? payload.subtasks || [] : [],
      recurrence: payload.recurrence || 'none',
      recurrenceUntil: payload.recurrenceUntil || null,
      reminderMinutesBefore: payload.reminderMinutesBefore ?? 15,
    });

    const populated = await eventRepository.findById(created._id);
    const serialized = attachUserPersonalColor(populated.toJSON(), user._id);

    await Promise.all(participants.map(async (p) => {
      if (p.email !== user.email.toLowerCase()) {
        await createInvitation({ email: p.email, recipientId: p.userId, inviter: user, kind: 'event', targetId: created._id, title: created.title });
      }
    }));

    const notifyUsers = [
      calendar.ownerId._id,
      ...calendar.members.map((m) => m.userId._id),
    ];
    emitToCalendar(calendar._id, 'event:created', { eventId: created._id });
    emitToUsers(notifyUsers, 'event:created', { eventId: created._id });

    return serialized;
  },

  async getEventById(eventId, user) {
    const event = await eventRepository.findById(eventId);
    if (!event) {
      throw new AppError('Event not found.', 404);
    }
    const calendar = await calendarRepository.findById(event.calendarId);
    const access = hasEventAccess(event, calendar, user);
    if (!access.allowed) {
      throw new AppError('You do not have access to this event.', 403);
    }
    return attachUserPersonalColor(event.toJSON(), user._id);
  },

  async updateEvent(eventId, user, payload) {
    const event = await eventRepository.findById(eventId);
    if (!event) {
      throw new AppError('Event not found.', 404);
    }

    const calendar = await calendarRepository.findById(event.calendarId);
    const access = hasEventAccess(event, calendar, user);
    if (!access.allowed) {
      throw new AppError('You do not have access to this event.', 403);
    }

    // Personal color override is allowed for any member/participant
    if (payload.personalColor !== undefined) {
      if (payload.personalColor === null) {
        event.memberColors.delete(user._id.toString());
      } else {
        event.memberColors.set(user._id.toString(), payload.personalColor);
      }
    }

    const hasMainFields = Object.keys(payload).some((k) => k !== 'personalColor');
    let newParticipants = [];
    if (hasMainFields) {
      if (access.role === 'viewer') {
        throw new AppError('Viewers can only change their personal display color, not edit event details.', 403);
      }

      if (access.role === 'participant') {
        const onlyTaskOrStatus = Object.keys(payload).every((k) =>
          ['isCompleted', 'taskStatus', 'personalColor', 'subtasks'].includes(k)
        );
        if (!onlyTaskOrStatus) {
          throw new AppError('Only event creators or calendar editors can modify event details.', 403);
        }
      }

      const oldParticipantEmails = new Set((event.participants || []).map((p) => p.email.toLowerCase()));

      if (payload.title !== undefined) event.title = payload.title;
      if (payload.description !== undefined) event.description = payload.description;
      if (payload.category !== undefined) event.category = payload.category;
      if (payload.startDate !== undefined) event.startDate = payload.startDate;
      if (payload.endDate !== undefined) event.endDate = payload.endDate;
      if (payload.color !== undefined) event.color = payload.color;
      if (payload.recurrence !== undefined) event.recurrence = payload.recurrence;
      if (payload.recurrenceUntil !== undefined) event.recurrenceUntil = payload.recurrenceUntil;
      if (payload.reminderMinutesBefore !== undefined) {
        event.reminderMinutesBefore = payload.reminderMinutesBefore;
        event.remindedAt = null;
      }
      if (payload.calendarId !== undefined && payload.calendarId !== event.calendarId.toString()) {
        const targetCal = await calendarRepository.findById(payload.calendarId);
        if (!targetCal) throw new AppError('Target calendar not found.', 404);
        const targetRole = calendarService.getMemberRole(targetCal, user._id);
        if (!targetRole || targetRole === 'viewer') {
          throw new AppError('You do not have edit access to the target calendar.', 403);
        }
        event.calendarId = targetCal._id;
      }

      if (payload.taskStatus !== undefined) {
        event.taskStatus = payload.taskStatus;
        event.isCompleted = payload.taskStatus === 'done';
      } else if (payload.isCompleted !== undefined) {
        event.isCompleted = payload.isCompleted;
        event.taskStatus = payload.isCompleted ? 'done' : 'todo';
      }
      if (payload.subtasks !== undefined) {
        event.subtasks = payload.subtasks;
      }

      if (payload.participants !== undefined) {
        const resolved = await resolveParticipants(payload.participants);
        const old = new Map(event.participants.map((p) => [p.email.toLowerCase(), p]));
        for (const p of resolved) {
          const previous = old.get(p.email);
          if (previous) { p.status = previous.status; p.userId = previous.userId?._id || previous.userId; }
        }
        newParticipants = resolved.filter((p) => !oldParticipantEmails.has(p.email) && p.email !== user.email.toLowerCase());
        const removed = [...oldParticipantEmails].filter((email) => !resolved.some((p) => p.email === email));
        if (removed.length) {
          const invalid = await Notification.find({ kind: 'event', targetId: eventId, recipientEmail: { $in: removed }, status: 'pending' });
          await Notification.updateMany({ _id: { $in: invalid.map((item) => item._id) } }, { $set: { status: 'expired', read: true } });
          emitToUsers(invalid.map((item) => item.recipientId), 'notification:updated', {});
        }
        event.participants = resolved;
      }
    }

    await event.save();
    await Promise.all(newParticipants.map((p) => createInvitation({ email: p.email, recipientId: p.userId, inviter: user, kind: 'event', targetId: eventId, title: event.title })));
    const updated = await eventRepository.findById(eventId);
    const serialized = attachUserPersonalColor(updated.toJSON(), user._id);

    const notifyUsers = [
      calendar?.ownerId?._id,
      ...(calendar?.members || []).map((m) => m.userId?._id),
      ...(updated.participants || []).filter((p) => p.status === 'accepted').map((p) => p.userId?._id || p.userId).filter(Boolean),
    ];
    emitToCalendar(updated.calendarId, 'event:updated', { eventId });
    emitToUsers(notifyUsers, 'event:updated', { eventId });

    return serialized;
  },

  async deleteEvent(eventId, user) {
    const event = await eventRepository.findById(eventId);
    if (!event) {
      throw new AppError('Event not found.', 404);
    }

    const calendar = await calendarRepository.findById(event.calendarId);
    const access = hasEventAccess(event, calendar, user);
    if (!access.allowed || access.role === 'viewer' || access.role === 'participant') {
      throw new AppError('Only the event creator, calendar owner, or calendar editor can delete this event.', 403);
    }

    const notifyUsers = [
      calendar?.ownerId?._id,
      ...(calendar?.members || []).map((m) => m.userId?._id),
      ...(event.participants || []).map((p) => p.userId?._id || p.userId).filter(Boolean),
    ];

    await messageRepository.deleteByEventId(eventId);
    const invalid = await Notification.find({ kind: 'event', targetId: eventId, status: 'pending' });
    await Notification.updateMany({ _id: { $in: invalid.map((item) => item._id) } }, { $set: { status: 'expired', read: true } });
    emitToUsers(invalid.map((item) => item.recipientId), 'notification:updated', {});
    await eventRepository.deleteById(eventId);

    emitToCalendar(event.calendarId, 'event:deleted', { eventId, calendarId: event.calendarId.toString() });
    emitToUsers(notifyUsers, 'event:deleted', { eventId, calendarId: event.calendarId.toString() });

    return { deleted: true, eventId };
  },

  async respondToInvite(eventId, user, status) {
    const event = await eventRepository.findById(eventId);
    if (!event) throw new AppError('Event not found.', 404);
    const participant = event.participants.find((p) => {
      const id = p.userId?._id?.toString() || p.userId?.toString();
      return id ? id === user._id.toString() : p.email === user.email;
    });
    if (!participant || participant.status !== 'accepted' || !['accepted', 'declined'].includes(status)) throw new AppError('Please respond through your invitation notification.', 400);
    participant.status = status;
    await event.save();
    if (status === 'declined') leaveEventRoom(user._id, eventId);
    if (status === 'declined') await Notification.updateMany({ kind: 'event', targetId: eventId, recipientId: user._id, status: 'accepted' }, { $set: { status: 'declined', read: true } });
    emitToUsers([user._id, event.creatorId?._id], 'event:updated', { eventId });
    return attachUserPersonalColor(event.toJSON(), user._id);
  },

  async generateShareLink(eventId, user) {
    const event = await eventRepository.findById(eventId);
    if (!event) throw new AppError('Event not found.', 404);

    const calendar = await calendarRepository.findById(event.calendarId);
    const access = hasEventAccess(event, calendar, user);
    if (!access.allowed || access.role === 'viewer') {
      throw new AppError('You do not have permission to share this event publicly.', 403);
    }

    if (!event.shareToken) {
      event.shareToken = crypto.randomBytes(16).toString('hex');
      await event.save();
    }

    return {
      shareToken: event.shareToken,
      shareUrl: `/shared/${event.shareToken}`,
    };
  },

  async getPublicSharedEvent(shareToken) {
    const event = await eventRepository.findByShareToken(shareToken);
    if (!event) {
      throw new AppError('Shared event link is invalid or has expired.', 404);
    }
    const obj = event.toJSON();
    return {
      _id: obj._id,
      title: obj.title,
      description: obj.description,
      category: obj.category,
      startDate: obj.startDate,
      endDate: obj.endDate,
      color: obj.color || obj.calendarId?.color || '#2A9D8F',
      calendarTitle: obj.calendarId?.title || 'Chronos Calendar',
      creator: obj.creatorId ? { _id: obj.creatorId._id, login: obj.creatorId.login, avatarColor: obj.creatorId.avatarColor, avatarVersion: obj.creatorId.avatarVersion } : null,
      recurrence: obj.recurrence,
      isCompleted: obj.isCompleted,
    };
  },

  async exportIcs(eventId, user) {
    const event = await this.getEventById(eventId, user);
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Chronos Expedition Calendar//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:${event._id}@chronos.local`,
      `DTSTAMP:${formatIcsDate(new Date())}`,
      `DTSTART:${formatIcsDate(event.startDate)}`,
      `DTEND:${formatIcsDate(event.endDate)}`,
      `SUMMARY:${escapeIcsText(event.title)}`,
      `DESCRIPTION:${escapeIcsText(event.description || '')}`,
      `CATEGORIES:${event.category.toUpperCase()}`,
    ];

    if (event.recurrence && event.recurrence !== 'none') {
      lines.push(`RRULE:FREQ=${event.recurrence.toUpperCase()}`);
    }

    lines.push('END:VEVENT', 'END:VCALENDAR');
    return lines.join('\r\n');
  },

  async findATime(user, { emails = [], date, offsetMinutes = 0 }) {
    const [y, m, d] = String(date).slice(0, 10).split('-').map(Number);
    const utcMidnight = Date.UTC(y, m - 1, d, 0, 0, 0, 0);
    const dayStart = new Date(utcMidnight - offsetMinutes * 60000);
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000 - 1);

    const normalizedEmails = [...new Set([user.email.toLowerCase(), ...emails.map((e) => e.toLowerCase().trim())])];
    const matchedUsers = await userRepository.findByEmails(normalizedEmails);
    const userIds = matchedUsers.map((u) => u._id);

    const events = await eventRepository.findBusyEventsForUsers(userIds, normalizedEmails, dayStart, dayEnd);
    const expanded = expandRecurringEvents(events, dayStart, dayEnd);

    const hours = [];
    for (let hour = 0; hour < 24; hour += 1) {
      const slotStart = new Date(dayStart.getTime() + hour * 60 * 60 * 1000);
      const slotEnd = new Date(dayStart.getTime() + (hour + 1) * 60 * 60 * 1000);

      const conflicts = expanded.filter((ev) => {
        const s = new Date(ev.startDate);
        const e = new Date(ev.endDate);
        return s < slotEnd && e > slotStart;
      });

      hours.push({
        hour,
        label: `${String(hour).padStart(2, '0')}:00`,
        isFree: conflicts.length === 0,
        conflictCount: conflicts.length,
      });
    }

    return {
      date: String(date).slice(0, 10),
      checkedParticipants: normalizedEmails,
      hours,
    };
  },

  async getMessages(eventId, user) {
    await this.getEventById(eventId, user);
    return messageRepository.findByEventId(eventId);
  },

  async postMessage(eventId, user, text) {
    await this.getEventById(eventId, user);
    const created = await messageRepository.create({
      eventId,
      senderId: user._id,
      text: text.trim(),
    });
    const messages = await messageRepository.findByEventId(eventId);
    const populated = messages.find((m) => m._id.toString() === created._id.toString()) || created;
    emitToEventRoom(eventId, 'event:message', {
      eventId,
      message: populated,
    });
    return populated;
  },

  async updateMessage(eventId, messageId, user, text) {
    await this.getEventById(eventId, user);
    const existing = await messageRepository.findById(messageId);
    if (!existing || existing.eventId.toString() !== eventId.toString()) {
      throw new AppError('Message not found.', 404);
    }
    if (existing.senderId.toString() !== user._id.toString()) {
      throw new AppError('You can only edit your own messages.', 403);
    }

    const updated = await messageRepository.updateTextById(messageId, text.trim());
    emitToEventRoom(eventId, 'event:message:updated', {
      eventId,
      message: updated,
    });
    return updated;
  },

  async deleteMessage(eventId, messageId, user) {
    await this.getEventById(eventId, user);
    const existing = await messageRepository.findById(messageId);
    if (!existing || existing.eventId.toString() !== eventId.toString()) {
      throw new AppError('Message not found.', 404);
    }
    if (existing.senderId.toString() !== user._id.toString()) {
      throw new AppError('You can only delete your own messages.', 403);
    }

    await messageRepository.deleteById(messageId);
    emitToEventRoom(eventId, 'event:message:deleted', {
      eventId,
      messageId,
    });
    return { deleted: true, messageId };
  },
};
