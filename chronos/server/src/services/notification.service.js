import crypto from 'node:crypto';
import Notification from '../models/Notification.js';
import Calendar from '../models/Calendar.js';
import Event from '../models/Event.js';
import AppError from '../utils/appError.js';
import env from '../config/env.js';
import { emailService } from './email.service.js';
import { emitToUsers } from '../config/socket.js';

const hash = (token) => crypto.createHash('sha256').update(token).digest('hex');

export async function createInvitation({ email, recipientId, inviter, kind, targetId, title, role }) {
  await Notification.updateMany({ recipientEmail: email, kind, targetId, status: 'pending' }, { $set: { status: 'expired', read: true } });
  const token = crypto.randomBytes(32).toString('hex');
  const notification = await Notification.create({ recipientEmail: email, recipientId, inviterId: inviter._id, inviterName: inviter.login, kind, targetId, title, role, tokenHash: hash(token) });
  if (recipientId) emitToUsers([recipientId], 'notification:new', notification.toJSON());
  await emailService.sendInvitation({ toEmail: email, inviter: inviter.login, title, kind, actionUrl: `${env.clientUrl}/invitation#${token}` });
  return notification;
}

export async function listNotifications(user) {
  const recipients = [{ recipientId: user._id }];
  if (user.emailVerified) recipients.push({ recipientId: null, recipientEmail: user.email });
  return Notification.find({ $or: recipients }).sort({ createdAt: -1 });
}

export async function markNotificationRead(user, id) {
  const recipients = [{ recipientId: user._id }];
  if (user.emailVerified) recipients.push({ recipientId: null, recipientEmail: user.email });
  const notification = await Notification.findOneAndUpdate({ _id: id, $or: recipients }, { $set: { read: true } }, { new: true });
  if (!notification) throw new AppError('Notification not found.', 404);
  return notification;
}

export async function respondToInvitation(user, { id, token, status }) {
  const filter = token ? { tokenHash: hash(token) } : { _id: id };
  const recipients = [{ recipientId: user._id }];
  if (token || user.emailVerified) recipients.push({ recipientId: null, recipientEmail: user.email });
  const notification = await Notification.findOneAndUpdate({ ...filter, status: 'pending', $or: recipients }, { $set: { status: 'processing' } }, { new: true }).select('+tokenHash');
  if (!notification) throw new AppError('Invitation is unavailable or has already been answered. Sign in with the invited account.', 400);
  try {
  if (status === 'accepted') {
    if (notification.kind === 'calendar') {
      const calendar = await Calendar.findById(notification.targetId);
      if (!calendar) throw new AppError('This calendar no longer exists.', 404);
      if (!calendar.members.some((m) => m.userId.toString() === user._id.toString())) {
        calendar.members.push({ userId: user._id, role: notification.role });
        await calendar.save();
      }
    } else {
      const event = await Event.findById(notification.targetId);
      if (!event) throw new AppError('This event no longer exists.', 404);
      const participant = event.participants.find((p) => p.email === notification.recipientEmail && p.status === 'pending');
      if (!participant) throw new AppError('This invitation is no longer available.', 400);
      participant.status = 'accepted';
      participant.userId = user._id;
      await event.save();
    }
  } else if (notification.kind === 'event') {
    await Event.updateOne({ _id: notification.targetId, participants: { $elemMatch: { email: notification.recipientEmail, status: 'pending' } } }, { $set: { 'participants.$.status': 'declined' } });
  }
  notification.status = status;
  notification.read = true;
  notification.recipientId = user._id;
  await notification.save();
  } catch (err) {
    await Notification.updateOne({ _id: notification._id, status: 'processing' }, { $set: { status: 'pending' } });
    throw err;
  }
  emitToUsers([user._id], 'notification:updated', notification.toJSON());
  emitToUsers([user._id, notification.inviterId], notification.kind === 'calendar' ? 'calendar:shared' : 'event:updated', { id: notification.targetId });
  return notification;
}
