import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import AppError from '../utils/appError.js';
import { pickRandomAvatarColor } from '../utils/avatarPalette.js';
import { userRepository } from '../repositories/user.repository.js';
import { calendarRepository } from '../repositories/calendar.repository.js';

function signToken(userId) {
  return jwt.sign({ sub: userId.toString() }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export const authService = {
  async register({ login, email, password, region = 'UA', timezone = 'UTC' }) {
    const normalizedEmail = email.toLowerCase().trim();
    const trimmedLogin = login.trim();

    const existingEmail = await userRepository.findByEmail(normalizedEmail);
    if (existingEmail) {
      throw new AppError('An account with this email address already exists.', 409);
    }

    const existingLogin = await userRepository.findByLogin(trimmedLogin);
    if (existingLogin) {
      throw new AppError('This username is already taken. Please choose another.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const avatarColor = pickRandomAvatarColor();

    const user = await userRepository.create({
      login: trimmedLogin,
      email: normalizedEmail,
      passwordHash,
      avatarColor,
      region: region.toUpperCase(),
      timezone,
    });

    await calendarRepository.create({
      title: 'Personal Expedition',
      description: 'Primary calendar created automatically for your expedition schedule.',
      color: '#2A9D8F',
      ownerId: user._id,
      isDefault: true,
      isHidden: false,
    });

    const token = signToken(user._id);
    return { user, token };
  },

  async login({ identifier, password }) {
    const user = await userRepository.findByIdentifier(identifier, true);
    if (!user) {
      throw new AppError('Invalid email/username or password.', 401);
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new AppError('Invalid email/username or password.', 401);
    }

    const cleanUser = await userRepository.findById(user._id);
    const token = signToken(user._id);
    return { user: cleanUser, token };
  },

  async getCurrentUser(userId) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new AppError('User account not found.', 404);
    }
    return user;
  },

  async updateProfile(userId, payload) {
    const updates = {};

    if (payload.login) {
      const trimmedLogin = payload.login.trim();
      const existing = await userRepository.findByLogin(trimmedLogin);
      if (existing && existing._id.toString() !== userId.toString()) {
        throw new AppError('This username is already taken.', 409);
      }
      updates.login = trimmedLogin;
    }

    if (payload.region) {
      updates.region = payload.region.toUpperCase();
    }

    if (payload.timezone) {
      updates.timezone = payload.timezone;
    }

    if (payload.settings) {
      const current = await userRepository.findById(userId);
      updates.settings = {
        ...current.settings?.toObject?.(),
        ...payload.settings,
      };
    }

    const updated = await userRepository.updateById(userId, updates);
    if (!updated) {
      throw new AppError('User account not found.', 404);
    }
    return updated;
  },

  async searchUsers(query, currentUserId) {
    if (!query || !query.trim()) return [];
    const users = await userRepository.searchUsers(query.trim(), 10);
    return users.filter((u) => u._id.toString() !== currentUserId.toString());
  },
};
