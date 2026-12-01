import { Router } from 'express';
import { holidayController } from '../controllers/holiday.controller.js';

const router = Router();

router.get('/', holidayController.getHolidays);
router.get('/regions', holidayController.getRegions);

export default router;
