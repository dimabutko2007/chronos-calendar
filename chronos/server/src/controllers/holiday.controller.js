import { asyncHandler } from '../utils/asyncHandler.js';
import { holidayService } from '../services/holiday.service.js';

export const holidayController = {
  getHolidays: asyncHandler(async (req, res) => {
    const year = Number(req.query.year) || new Date().getFullYear();
    const region = req.query.region || req.user?.region || 'UA';
    const holidays = holidayService.getHolidays({ year, region });
    res.json({
      success: true,
      data: { holidays, year, region: region.toUpperCase() },
    });
  }),

  getRegions: asyncHandler(async (_req, res) => {
    const regions = holidayService.getSupportedRegions();
    res.json({
      success: true,
      data: { regions },
    });
  }),
};
