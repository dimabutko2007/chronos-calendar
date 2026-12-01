import Calendar from '../models/Calendar.js';

export const calendarRepository = {
  findById(id) {
    return Calendar.findById(id)
      .populate('ownerId', '_id login email avatarColor avatarVersion')
      .populate('members.userId', '_id login email avatarColor avatarVersion');
  },

  findAccessibleByUser(userId) {
    return Calendar.find({
      $or: [{ ownerId: userId }, { 'members.userId': userId }],
    })
      .populate('ownerId', '_id login email avatarColor avatarVersion')
      .populate('members.userId', '_id login email avatarColor avatarVersion')
      .sort({ isDefault: -1, createdAt: 1 });
  },

  create(data) {
    return Calendar.create(data);
  },

  updateById(id, update) {
    return Calendar.findByIdAndUpdate(id, update, { new: true, runValidators: true })
      .populate('ownerId', '_id login email avatarColor avatarVersion')
      .populate('members.userId', '_id login email avatarColor avatarVersion');
  },

  deleteById(id) {
    return Calendar.findByIdAndDelete(id);
  },
};
