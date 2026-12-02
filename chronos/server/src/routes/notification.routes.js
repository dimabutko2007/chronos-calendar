import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { listNotifications, markNotificationRead, respondToInvitation } from '../services/notification.service.js';

const router = Router();
router.use(requireAuth);
router.get('/', asyncHandler(async (req, res) => res.json({ success: true, data: { notifications: await listNotifications(req.user) } })));
router.post('/respond', validate(z.object({ id: z.string().regex(/^[a-f\d]{24}$/i).optional(), token: z.string().regex(/^[a-f\d]{64}$/i).optional(), status: z.enum(['accepted', 'declined']) }).refine((x) => Boolean(x.id) !== Boolean(x.token))), asyncHandler(async (req, res) => res.json({ success: true, data: { notification: await respondToInvitation(req.user, req.body) } })));
router.patch('/:id/read', asyncHandler(async (req, res) => res.json({ success: true, data: { notification: await markNotificationRead(req.user, req.params.id) } })));
export default router;
