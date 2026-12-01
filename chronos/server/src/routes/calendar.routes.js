import { Router } from 'express';
import { calendarController } from '../controllers/calendar.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createCalendarSchema,
  shareCalendarSchema,
  updateCalendarSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(requireAuth);

router.get('/', calendarController.list);
router.post('/', validate(createCalendarSchema), calendarController.create);
router.patch('/:id', validate(updateCalendarSchema), calendarController.update);
router.delete('/:id', calendarController.remove);
router.post('/:id/share', validate(shareCalendarSchema), calendarController.share);
router.delete('/:id/members/:memberId', calendarController.removeMember);

export default router;
