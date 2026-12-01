import { asyncHandler } from '../utils/asyncHandler.js';
import { calendarService } from '../services/calendar.service.js';

export const calendarController = {
  list: asyncHandler(async (req, res) => {
    const calendars = await calendarService.listForUser(req.user._id);
    res.json({
      success: true,
      data: { calendars },
    });
  }),

  create: asyncHandler(async (req, res) => {
    const calendar = await calendarService.createCalendar(req.user._id, req.body);
    res.status(201).json({
      success: true,
      message: 'Calendar created successfully.',
      data: { calendar },
    });
  }),

  update: asyncHandler(async (req, res) => {
    const calendar = await calendarService.updateCalendar(req.params.id, req.user._id, req.body);
    res.json({
      success: true,
      message: 'Calendar updated successfully.',
      data: { calendar },
    });
  }),

  remove: asyncHandler(async (req, res) => {
    const result = await calendarService.deleteCalendar(req.params.id, req.user._id);
    res.json({
      success: true,
      message: 'Calendar deleted successfully.',
      data: result,
    });
  }),

  share: asyncHandler(async (req, res) => {
    const calendar = await calendarService.shareCalendar(req.params.id, req.user._id, req.body);
    res.json({
      success: true,
      message: 'Calendar sharing settings updated.',
      data: { calendar },
    });
  }),

  removeMember: asyncHandler(async (req, res) => {
    const calendar = await calendarService.removeMember(
      req.params.id,
      req.user._id,
      req.params.memberId
    );
    res.json({
      success: true,
      message: 'Member removed from calendar.',
      data: { calendar },
    });
  }),
};
