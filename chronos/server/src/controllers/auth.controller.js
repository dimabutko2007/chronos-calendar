import { asyncHandler } from '../utils/asyncHandler.js';
import { authService } from '../services/auth.service.js';
import User from '../models/User.js';
import crypto from 'node:crypto';
import AppError from '../utils/appError.js';
import { isValidAvatarJpeg } from '../utils/avatarImage.js';
import { emitAvatarUpdated } from '../config/socket.js';

export const authController = {
  getAvatar: asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id).select('+avatarData');
    if (!user?.avatarData?.length || !user.avatarVersion || req.query.v !== user.avatarVersion) throw new AppError('Avatar not found.', 404);
    res.set({ 'Content-Type': 'image/jpeg', 'Cross-Origin-Resource-Policy': 'cross-origin', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
    res.send(user.avatarData);
  }),
  updateAvatar: asyncHandler(async (req, res) => {
    if (!isValidAvatarJpeg(req.body)) throw new AppError('Please choose a valid image.', 400);
    const avatarVersion = crypto.randomBytes(12).toString('hex');
    const user = await User.findByIdAndUpdate(req.user._id, { $set: { avatarData: req.body, avatarVersion } }, { new: true });
    emitAvatarUpdated(user._id, avatarVersion);
    res.json({ success: true, data: { user } });
  }),
  deleteAvatar: asyncHandler(async (req, res) => {
    const user = await User.findByIdAndUpdate(req.user._id, { $unset: { avatarData: 1 }, $set: { avatarVersion: null } }, { new: true });
    emitAvatarUpdated(user._id, null);
    res.json({ success: true, data: { user } });
  }),
  verifyEmail: asyncHandler(async (req, res) => {
    await authService.verifyEmail(req.body.token);
    res.json({ success: true, message: 'Email confirmed successfully.' });
  }),
  resendVerification: asyncHandler(async (req, res) => {
    await authService.resendVerification(req.user._id);
    res.json({ success: true, message: 'Verification email sent.' });
  }),
  resendPendingEmail: asyncHandler(async (req, res) => {
    await authService.resendPendingEmail(req.user._id);
    res.json({ success: true, message: 'Confirmation email sent.' });
  }),
  changeEmail: asyncHandler(async (req, res) => {
    const result = await authService.changeEmail(req.user._id, req.body);
    res.json({ success: true, message: 'Please confirm your new address.', data: result });
  }),
  register: asyncHandler(async (req, res) => {
    const { user, token } = await authService.register(req.body);
    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      data: { user, token },
    });
  }),

  login: asyncHandler(async (req, res) => {
    const { user, token } = await authService.login(req.body);
    res.json({
      success: true,
      message: 'Signed in successfully.',
      data: { user, token },
    });
  }),

  forgotPassword: asyncHandler(async (req, res) => {
    await authService.forgotPassword(req.body.identifier);
    res.json({
      success: true,
      message: 'If an account matches that email or username, a password reset link has been sent.',
    });
  }),

  resetPassword: asyncHandler(async (req, res) => {
    await authService.resetPassword(req.body);
    res.json({
      success: true,
      message: 'Your password has been reset. You can now sign in with your new password.',
    });
  }),

  logout: asyncHandler(async (_req, res) => {
    res.clearCookie('token');
    res.json({
      success: true,
      message: 'Signed out successfully.',
    });
  }),

  me: asyncHandler(async (req, res) => {
    const user = await authService.getCurrentUser(req.user._id);
    res.json({
      success: true,
      data: { user },
    });
  }),

  updateProfile: asyncHandler(async (req, res) => {
    const user = await authService.updateProfile(req.user._id, req.body);
    res.json({
      success: true,
      message: 'Profile updated successfully.',
      data: { user },
    });
  }),

  searchUsers: asyncHandler(async (req, res) => {
    const users = await authService.searchUsers(req.query.q || '', req.user._id);
    res.json({
      success: true,
      data: { users },
    });
  }),
};
