import EventMessage from '../models/EventMessage.js';

export const messageRepository = {
  findByEventId(eventId) {
    return EventMessage.find({ eventId })
      .populate('senderId', '_id login email avatarColor avatarVersion')
      .sort({ createdAt: 1 });
  },

  create(data) {
    return EventMessage.create(data);
  },

  deleteByEventId(eventId) {
    return EventMessage.deleteMany({ eventId });
  },
};
