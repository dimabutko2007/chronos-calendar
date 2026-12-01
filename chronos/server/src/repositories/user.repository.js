import User from '../models/User.js';

export const userRepository = {
  findById(id) {
    return User.findById(id);
  },

  findByEmail(email, includePassword = false) {
    const query = User.findOne({ email: email.toLowerCase().trim() });
    return includePassword ? query.select('+passwordHash') : query;
  },

  findByLogin(login, includePassword = false) {
    const query = User.findOne({ login: login.trim() });
    return includePassword ? query.select('+passwordHash') : query;
  },

  findByIdentifier(identifier, includePassword = false) {
    const normalized = identifier.trim();
    const query = User.findOne({
      $or: [{ email: normalized.toLowerCase() }, { login: normalized }],
    });
    return includePassword ? query.select('+passwordHash') : query;
  },

  findByEmails(emails) {
    const normalized = emails.map((e) => e.toLowerCase().trim());
    return User.find({ email: { $in: normalized } }).select('_id login email avatarColor avatarVersion');
  },

  searchUsers(searchTerm, limit = 10) {
    const regex = new RegExp(searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    return User.find({
      $or: [{ login: regex }, { email: regex }],
    })
      .select('_id login email avatarColor avatarVersion region')
      .limit(limit);
  },

  create(data) {
    return User.create(data);
  },

  updateById(id, update) {
    return User.findByIdAndUpdate(id, update, { new: true, runValidators: true });
  },
};
