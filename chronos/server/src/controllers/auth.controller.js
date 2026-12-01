import { asyncHandler } from '../utils/asyncHandler.js';
import { authService } from '../services/auth.service.js';

export const authController = {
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
