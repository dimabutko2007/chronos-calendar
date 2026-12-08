import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import env from '../config/env.js';
import AppError from '../utils/appError.js';
import { pickRandomAvatarColor } from '../utils/avatarPalette.js';
import { userRepository } from '../repositories/user.repository.js';
import { calendarRepository } from '../repositories/calendar.repository.js';
import User from '../models/User.js';
import { emailService } from './email.service.js';

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

async function sendVerification(userId, purpose) {
  const token = crypto.randomBytes(32).toString('hex');
  const user = await User.findOneAndUpdate(
    { _id: userId, emailVerified: { $ne: true } },
    { emailVerificationHash: hashToken(token), emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000), ...(purpose ? { emailVerificationPurpose: purpose } : {}) },
    { new: true }
  );
  if (!user) throw new AppError('Email is already verified.', 400);
  const sent = await emailService.sendAccountMail({
    toEmail: user.email, subject: 'Confirm your Chronos email',
    message: 'Welcome to Chronos and thank you for registering! Confirm your email address to complete your profile. This link expires in 24 hours.',
    actionUrl: `${env.clientUrl}/verify-email#${token}`, actionLabel: 'Confirm Email',
  });
  if (!sent) throw new AppError('Could not send the verification email. Please try again later.', 503);
}

async function sendPendingEmailVerification(userId, email) {
  const token = crypto.randomBytes(32).toString('hex');
  const user = await User.findOneAndUpdate({ _id: userId }, {
    $set: { pendingEmail: email, pendingEmailHash: hashToken(token), pendingEmailExpires: new Date(Date.now() + 24 * 60 * 60 * 1000) },
  }, { new: true });
  if (!user) throw new AppError('User account not found.', 404);
  const sent = await emailService.sendAccountMail({
    toEmail: email, subject: 'Confirm your new Chronos email',
    message: 'Confirm your new email address. This link expires in 24 hours.',
    actionUrl: `${env.clientUrl}/verify-email#${token}`, actionLabel: 'Confirm Email',
  });
  return sent;
}

function signToken(userId) {
  return jwt.sign({ sub: userId.toString() }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export const authService = {
  async resendVerification(userId) {
    await sendVerification(userId);
  },

  async verifyEmail(token) {
    const hash = hashToken(token);
    const pending = await User.findOne({ pendingEmailHash: hash, pendingEmailExpires: { $gt: new Date() } }).select('+pendingEmailHash');
    if (pending) {
      const oldEmail = pending.email;
      try {
        const changed = await User.findOneAndUpdate(
          { _id: pending._id, pendingEmail: pending.pendingEmail, pendingEmailHash: hash, pendingEmailExpires: { $gt: new Date() } },
          { $set: { email: pending.pendingEmail, emailVerified: true }, $unset: { pendingEmail: 1, pendingEmailHash: 1, pendingEmailExpires: 1, emailVerificationHash: 1, emailVerificationExpires: 1, emailVerificationPurpose: 1 } },
          { new: true }
        );
        if (!changed) throw new AppError('This confirmation link is invalid or has expired.', 400);
      } catch (err) {
        if (err.code === 11000) throw new AppError('This email address is already in use. Please choose another.', 409);
        throw err;
      }
      await emailService.sendAccountMail({ toEmail: oldEmail, subject: 'Your Chronos email was changed', message: 'The email address on your Chronos account was changed. If you did not make this change, please secure your account.' });
      await emailService.sendAccountMail({ toEmail: pending.pendingEmail, subject: 'Your Chronos email is confirmed', message: 'Your new email address has been confirmed.' });
      return;
    }
    const user = await User.findOneAndUpdate(
      { emailVerificationHash: hash, emailVerificationExpires: { $gt: new Date() }, emailVerified: { $ne: true } },
      { $set: { emailVerified: true }, $unset: { emailVerificationHash: 1, emailVerificationExpires: 1, emailVerificationPurpose: 1 } },
      { new: false }
    ).select('+emailVerificationPurpose');
    if (!user) throw new AppError('This confirmation link is invalid or has expired. Request a new one from your profile.', 400);
    await emailService.sendAccountMail({ toEmail: user.email, subject: 'Your Chronos email is confirmed', message: user.emailVerificationPurpose === 'change' ? 'Your new email address has been confirmed.' : 'Thank you for joining Chronos. Your email address has been confirmed.' });
  },

  async changeEmail(userId, { email, password }) {
    const user = await User.findById(userId).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw new AppError('Incorrect password.', 401);
    const nextEmail = email.toLowerCase().trim();
    if (nextEmail === user.email) throw new AppError('This is already your email address.', 400);
    if (await userRepository.findByEmail(nextEmail)) throw new AppError('An account with this email address already exists.', 409);
    const verificationSent = await sendPendingEmailVerification(userId, nextEmail);
    return { user: await userRepository.findById(userId), verificationSent };
  },
  async resendPendingEmail(userId) {
    const user = await userRepository.findById(userId);
    if (!user?.pendingEmail) throw new AppError('There is no pending email change.', 400);
    if (!(await sendPendingEmailVerification(userId, user.pendingEmail))) throw new AppError('Could not send the confirmation email. Please try again later.', 503);
  },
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

    sendVerification(user._id, 'registration').catch((err) => console.warn(`[Mailer] ${err.message}`));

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

  async forgotPassword(identifier) {
    const user = await userRepository.findByIdentifier(identifier);
    if (!user) {
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await User.findByIdAndUpdate(user._id, {
      $set: {
        passwordResetHash: hashToken(token),
        passwordResetExpires: expiresAt,
      },
    });

    const sent = await emailService.sendAccountMail({
      toEmail: user.email,
      subject: 'Reset your Chronos password',
      message: 'We received a request to reset your Chronos Expedition password. Click the button below to choose a new password. This link expires in 1 hour.',
      actionUrl: `${env.clientUrl}/reset-password#${token}`,
      actionLabel: 'Reset Password',
    });

    if (!sent) {
      throw new AppError('Could not send the password reset email. Please try again later.', 503);
    }
  },

  async resetPassword({ token, password }) {
    const hash = hashToken(token);
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.findOneAndUpdate(
      {
        passwordResetHash: hash,
        passwordResetExpires: { $gt: new Date() },
      },
      {
        $set: { passwordHash },
        $unset: { passwordResetHash: 1, passwordResetExpires: 1 },
      },
      { new: true }
    );

    if (!user) {
      throw new AppError('This password reset link is invalid or has expired. Please request a new one.', 400);
    }

    emailService
      .sendAccountMail({
        toEmail: user.email,
        subject: 'Your Chronos password was changed',
        message: 'Your Chronos Expedition password was successfully updated. If you did not make this change, please contact support immediately.',
      })
      .catch((err) => console.warn(`[Mailer] ${err.message}`));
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
