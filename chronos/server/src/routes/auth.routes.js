import { Router } from 'express';
import express from 'express';
import { authController } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  loginSchema,
  registerSchema,
  updateProfileSchema,
  changeEmailSchema,
  verifyEmailSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '../validators/schemas.js';

const router = Router();

router.get('/avatars/:id', authController.getAvatar);
router.put('/avatar', requireAuth, express.raw({ type: 'image/jpeg', limit: '512kb' }), authController.updateAvatar);
router.delete('/avatar', requireAuth, authController.deleteAvatar);
router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.post('/forgot-password', validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), authController.resetPassword);
router.post('/verify-email', validate(verifyEmailSchema), authController.verifyEmail);
router.post('/verify-email/resend', requireAuth, authController.resendVerification);
router.post('/email/resend', requireAuth, authController.resendPendingEmail);
router.patch('/email', requireAuth, validate(changeEmailSchema), authController.changeEmail);
router.post('/logout', authController.logout);
router.get('/me', requireAuth, authController.me);
router.patch('/profile', requireAuth, validate(updateProfileSchema), authController.updateProfile);
router.get('/users/search', requireAuth, authController.searchUsers);

export default router;
