import { Router } from 'express';
import { z } from 'zod';
import { eventController } from '../controllers/event.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createEventSchema,
  messageSchema,
  updateEventSchema,
} from '../validators/schemas.js';

const router = Router();

const respondSchema = z.object({
  status: z.enum(['accepted', 'declined', 'pending']),
});

const findATimeSchema = z.object({
  emails: z.array(z.string().trim().email()).default([]),
  date: z.string().min(1, 'Target date is required.'),
  offsetMinutes: z.number().int().min(-720).max(840).optional().default(0),
});

// Public route for shared event links
router.get('/shared/:token', eventController.getPublicShared);

router.use(requireAuth);

router.post('/find-a-time', validate(findATimeSchema), eventController.findATime);
router.get('/', eventController.list);
router.post('/', validate(createEventSchema), eventController.create);
router.get('/:id', eventController.getById);
router.patch('/:id', validate(updateEventSchema), eventController.update);
router.delete('/:id', eventController.remove);
router.post('/:id/respond', validate(respondSchema), eventController.respond);
router.post('/:id/share', eventController.generateShareLink);
router.get('/:id/ics', eventController.exportIcs);
router.get('/:id/messages', eventController.getMessages);
router.post('/:id/messages', validate(messageSchema), eventController.postMessage);
router.patch('/:id/messages/:messageId', validate(messageSchema), eventController.updateMessage);
router.delete('/:id/messages/:messageId', eventController.deleteMessage);

export default router;
