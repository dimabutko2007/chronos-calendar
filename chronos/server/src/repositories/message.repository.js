import EventMessage from '../models/EventMessage.js';

export const messageRepository = {
  findById(messageId) {
    return EventMessage.findById(messageId);
  },

  findByEventId(eventId) {
    return EventMessage.find({ eventId })
      .populate('senderId', '_id login email avatarColor avatarVersion')
      .sort({ createdAt: 1 });
  },

  create(data) {
    return EventMessage.create(data);
  },

  updateTextById(messageId, text) {
    return EventMessage.findByIdAndUpdate(
      messageId,
      { $set: { text } },
      { new: true, runValidators: true }
    ).populate('senderId', '_id login email avatarColor avatarVersion');
  },

  deleteById(messageId) {
    return EventMessage.findByIdAndDelete(messageId);
  },

  deleteByEventId(eventId) {
    return EventMessage.deleteMany({ eventId });
  },
};
