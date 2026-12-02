import Event from '../models/Event.js';

export const eventRepository = {
  findById(id) {
    return Event.findById(id)
      .populate('creatorId', '_id login email avatarColor avatarVersion')
      .populate('participants.userId', '_id login email avatarColor avatarVersion');
  },

  findByShareToken(shareToken) {
    return Event.findOne({ shareToken })
      .populate('creatorId', '_id login email avatarColor avatarVersion')
      .populate('calendarId', '_id title color');
  },

  findForCalendarsAndUser({ calendarIds, userId, userEmail, rangeStart, rangeEnd, search, categories }) {
    const accessOr = [{ calendarId: { $in: calendarIds } }];
    if (userId) {
      accessOr.push({ participants: { $elemMatch: { userId, status: 'accepted' } } });
    }
    if (userEmail) {
      accessOr.push({ participants: { $elemMatch: { email: userEmail.toLowerCase(), userId: null, status: 'accepted' } } });
    }

    const filter = { $or: accessOr };

    if (categories && categories.length > 0) {
      filter.category = { $in: categories };
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.title = regex;
    }

    if (rangeStart && rangeEnd) {
      filter.$and = [
        {
          $or: [
            // Non-recurring events intersecting [rangeStart, rangeEnd]
            {
              recurrence: 'none',
              startDate: { $lte: rangeEnd },
              endDate: { $gte: rangeStart },
            },
            // Recurring events that started before rangeEnd and either never end or end after rangeStart
            {
              recurrence: { $ne: 'none' },
              startDate: { $lte: rangeEnd },
              $or: [{ recurrenceUntil: null }, { recurrenceUntil: { $gte: rangeStart } }],
            },
          ],
        },
      ];
    }

    return Event.find(filter)
      .populate('creatorId', '_id login email avatarColor avatarVersion')
      .populate('participants.userId', '_id login email avatarColor avatarVersion')
      .sort({ startDate: 1 });
  },

  findBusyEventsForUsers(userIds, emails, rangeStart, rangeEnd) {
    const normalizedEmails = emails.map((e) => e.toLowerCase());
    return Event.find({
      $or: [
        { creatorId: { $in: userIds } },
        { participants: { $elemMatch: { userId: { $in: userIds }, status: 'accepted' } } },
        { participants: { $elemMatch: { email: { $in: normalizedEmails }, userId: null, status: 'accepted' } } },
      ],
      startDate: { $lte: rangeEnd },
      endDate: { $gte: rangeStart },
    }).select('title startDate endDate creatorId participants recurrence recurrenceUntil');
  },

  findDueReminders(now, horizon) {
    return Event.find({
      remindedAt: null,
      startDate: { $gte: now, $lte: horizon },
      category: { $in: ['arrangement', 'reminder', 'task'] },
    })
      .populate('creatorId', '_id login email avatarColor avatarVersion')
      .populate('participants.userId', '_id login email avatarColor avatarVersion')
      .populate('calendarId', 'title');
  },

  create(data) {
    return Event.create(data);
  },

  updateById(id, update) {
    return Event.findByIdAndUpdate(id, update, { new: true, runValidators: true })
      .populate('creatorId', '_id login email avatarColor avatarVersion')
      .populate('participants.userId', '_id login email avatarColor avatarVersion');
  },

  deleteById(id) {
    return Event.findByIdAndDelete(id);
  },

  deleteByCalendarId(calendarId) {
    return Event.deleteMany({ calendarId });
  },
};
