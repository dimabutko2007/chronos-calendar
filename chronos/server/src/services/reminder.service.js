import cron from 'node-cron';
import { eventRepository } from '../repositories/event.repository.js';
import { emailService } from './email.service.js';
import { emitToUsers } from '../config/socket.js';

let reminderJob = null;

export async function processDueReminders() {
  const now = new Date();
  const maxHorizon = new Date(now.getTime() + 60 * 60 * 1000);
  const candidates = await eventRepository.findDueReminders(now, maxHorizon);

  for (const event of candidates) {
    const minutesBefore = event.reminderMinutesBefore ?? 15;
    const triggerTime = new Date(event.startDate.getTime() - minutesBefore * 60 * 1000);

    if (now >= triggerTime && now <= event.startDate) {
      const recipientEmails = new Set();
      const recipientUserIds = [];

      if (event.creatorId?.email) {
        recipientEmails.add(event.creatorId.email);
        recipientUserIds.push(event.creatorId._id);
      }

      (event.participants || []).forEach((p) => {
        if (p.status !== 'accepted') return;
        if (p.email) recipientEmails.add(p.email);
        if (p.userId?._id) recipientUserIds.push(p.userId._id);
      });

      for (const email of recipientEmails) {
        await emailService.sendEventReminder({ toEmail: email, event });
      }

      emitToUsers(recipientUserIds, 'reminder:due', {
        eventId: event._id.toString(),
        title: event.title,
        category: event.category,
        startDate: event.startDate,
      });

      event.remindedAt = now;
      await event.save();
    }
  }
}

export function startReminderCron() {
  if (reminderJob) return reminderJob;
  // Run every minute to deliver timely email & socket push alerts
  reminderJob = cron.schedule('* * * * *', () => {
    processDueReminders().catch((err) => {
      console.error('[Reminder Cron Error]', err.message);
    });
  });
  console.log('[Cron] Reminder scheduler started (every 1 minute).');
  return reminderJob;
}
