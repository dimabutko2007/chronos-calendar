import AppError from '../utils/appError.js';
import { calendarRepository } from '../repositories/calendar.repository.js';
import { eventRepository } from '../repositories/event.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { emailService } from './email.service.js';
import { emitToCalendar, emitToUsers, leaveCalendarRoom } from '../config/socket.js';
import { createInvitation } from './notification.service.js';
import Notification from '../models/Notification.js';
import Event from '../models/Event.js';

function getMemberRole(calendar, userId) {
  const ownerId = calendar.ownerId?._id ? calendar.ownerId._id.toString() : calendar.ownerId.toString();
  if (ownerId === userId.toString()) return 'owner';
  const member = (calendar.members || []).find((m) => {
    const mId = m.userId?._id ? m.userId._id.toString() : m.userId.toString();
    return mId === userId.toString();
  });
  return member ? member.role : null;
}

function serializeCalendarForUser(calendar, userId) {
  const obj = calendar.toJSON ? calendar.toJSON() : { ...calendar };
  const role = getMemberRole(calendar, userId);
  const memberEntry = (obj.members || []).find((m) => {
    const mId = m.userId?._id ? m.userId._id.toString() : m.userId.toString();
    return mId === userId.toString();
  });

  return {
    ...obj,
    currentUserRole: role,
    effectiveColor: memberEntry?.customColor || obj.color,
  };
}

export const calendarService = {
  getMemberRole,

  async listForUser(userId) {
    const calendars = await calendarRepository.findAccessibleByUser(userId);
    return calendars.map((cal) => serializeCalendarForUser(cal, userId));
  },

  async createCalendar(userId, payload) {
    const created = await calendarRepository.create({
      ...payload,
      ownerId: userId,
      isDefault: false,
      isHidden: false,
    });
    const populated = await calendarRepository.findById(created._id);
    const result = serializeCalendarForUser(populated, userId);
    emitToUsers([userId], 'calendar:created', result);
    return result;
  },

  async updateCalendar(calendarId, userId, payload) {
    const calendar = await calendarRepository.findById(calendarId);
    if (!calendar) {
      throw new AppError('Calendar not found.', 404);
    }

    const role = getMemberRole(calendar, userId);
    if (!role) {
      throw new AppError('You do not have access to this calendar.', 403);
    }

    if (payload.isHidden === true && calendar.isDefault) {
      throw new AppError('The primary default calendar cannot be hidden.', 400);
    }

    // Any member (even viewer) can set their own customColor in a shared calendar
    if (payload.customColor !== undefined && role !== 'owner') {
      const memberIdx = calendar.members.findIndex((m) => {
        const mId = m.userId?._id ? m.userId._id.toString() : m.userId.toString();
        return mId === userId.toString();
      });
      if (memberIdx !== -1) {
        calendar.members[memberIdx].customColor = payload.customColor;
        await calendar.save();
      }
    }

    const hasStructuralChanges =
      payload.title !== undefined ||
      payload.description !== undefined ||
      payload.color !== undefined ||
      payload.isHidden !== undefined;

    if (hasStructuralChanges) {
      if (role === 'viewer') {
        throw new AppError('Viewers cannot edit calendar properties.', 403);
      }
      if (payload.title !== undefined) calendar.title = payload.title;
      if (payload.description !== undefined) calendar.description = payload.description;
      if (payload.color !== undefined) calendar.color = payload.color;
      if (payload.isHidden !== undefined) calendar.isHidden = payload.isHidden;
      await calendar.save();
    }

    const updated = await calendarRepository.findById(calendarId);
    const serialized = serializeCalendarForUser(updated, userId);

    const participantIds = [
      updated.ownerId._id,
      ...updated.members.map((m) => m.userId._id),
    ];
    emitToCalendar(calendarId, 'calendar:updated', serialized);
    emitToUsers(participantIds, 'calendar:updated', serialized);

    return serialized;
  },

  async deleteCalendar(calendarId, userId) {
    const calendar = await calendarRepository.findById(calendarId);
    if (!calendar) {
      throw new AppError('Calendar not found.', 404);
    }

    const role = getMemberRole(calendar, userId);
    if (role !== 'owner') {
      throw new AppError('Only the calendar owner can delete this calendar.', 403);
    }

    if (calendar.isDefault) {
      throw new AppError('Your primary default calendar cannot be deleted.', 400);
    }

    const memberIds = [calendar.ownerId._id, ...calendar.members.map((m) => m.userId._id)];
    const events = await Event.find({ calendarId }).select('_id');
    const invalid = await Notification.find({ status: 'pending', $or: [{ kind: 'calendar', targetId: calendarId }, { kind: 'event', targetId: { $in: events.map((event) => event._id) } }] });
    await Notification.updateMany({ _id: { $in: invalid.map((item) => item._id) } }, { $set: { status: 'expired', read: true } });
    emitToUsers(invalid.map((item) => item.recipientId), 'notification:updated', {});
    await eventRepository.deleteByCalendarId(calendarId);
    await calendarRepository.deleteById(calendarId);

    emitToUsers(memberIds, 'calendar:deleted', { calendarId });
    return { deleted: true, calendarId };
  },

  async shareCalendar(calendarId, userId, { identifier, role }) {
    const calendar = await calendarRepository.findById(calendarId);
    if (!calendar) {
      throw new AppError('Calendar not found.', 404);
    }

    const currentRole = getMemberRole(calendar, userId);
    if (currentRole !== 'owner') {
      throw new AppError('Only the calendar owner can share it with other users.', 403);
    }

    if (calendar.isDefault) {
      // Allow sharing additional or even default, or keep flexible - let's allow sharing any calendar
    }

    const targetUser = await userRepository.findByIdentifier(identifier);
    if (!targetUser) {
      throw new AppError('No registered user found with that email or username.', 404);
    }

    if (targetUser._id.toString() === userId.toString()) {
      throw new AppError('You are already the owner of this calendar.', 400);
    }

    const existingIdx = calendar.members.findIndex((m) => {
      const mId = m.userId?._id ? m.userId._id.toString() : m.userId.toString();
      return mId === targetUser._id.toString();
    });

    if (existingIdx !== -1) throw new AppError('This user already has access to the calendar.', 409);
    const updated = await calendarRepository.findById(calendarId);
    const owner = await userRepository.findById(userId);
    await createInvitation({ email: targetUser.email, recipientId: targetUser._id, inviter: owner, kind: 'calendar', targetId: calendarId, title: calendar.title, role });

    const result = serializeCalendarForUser(updated, userId);
    emitToUsers([userId], 'calendar:shared', {
      calendarId,
      calendar: result,
    });

    return result;
  },

  async removeMember(calendarId, ownerUserId, memberUserId) {
    const calendar = await calendarRepository.findById(calendarId);
    if (!calendar) {
      throw new AppError('Calendar not found.', 404);
    }

    const role = getMemberRole(calendar, ownerUserId);
    if (role !== 'owner' && ownerUserId.toString() !== memberUserId.toString()) {
      throw new AppError('Only the calendar owner can remove members.', 403);
    }

    calendar.members = calendar.members.filter((m) => {
      const mId = m.userId?._id ? m.userId._id.toString() : m.userId.toString();
      return mId !== memberUserId.toString();
    });

    await calendar.save();
    const updated = await calendarRepository.findById(calendarId);
    await leaveCalendarRoom(memberUserId, calendarId);
    emitToUsers([ownerUserId, memberUserId], 'calendar:updated', { calendarId });
    return serializeCalendarForUser(updated, ownerUserId);
  },
};
