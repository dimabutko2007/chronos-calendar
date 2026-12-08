import { asyncHandler } from '../utils/asyncHandler.js';
import { eventService } from '../services/event.service.js';

export const eventController = {
  list: asyncHandler(async (req, res) => {
    const { start, end, search, categories, calendarIds } = req.query;
    const categoryList = categories ? categories.split(',').filter(Boolean) : [];
    const calendarIdList = calendarIds ? calendarIds.split(',').filter(Boolean) : [];

    const events = await eventService.listEvents(req.user, {
      start,
      end,
      search,
      categories: categoryList,
      calendarIds: calendarIdList,
    });

    res.json({
      success: true,
      data: { events },
    });
  }),

  getById: asyncHandler(async (req, res) => {
    const event = await eventService.getEventById(req.params.id, req.user);
    res.json({
      success: true,
      data: { event },
    });
  }),

  create: asyncHandler(async (req, res) => {
    const event = await eventService.createEvent(req.user, req.body);
    res.status(201).json({
      success: true,
      message: 'Event created successfully.',
      data: { event },
    });
  }),

  update: asyncHandler(async (req, res) => {
    const event = await eventService.updateEvent(req.params.id, req.user, req.body);
    res.json({
      success: true,
      message: 'Event updated successfully.',
      data: { event },
    });
  }),

  remove: asyncHandler(async (req, res) => {
    const result = await eventService.deleteEvent(req.params.id, req.user);
    res.json({
      success: true,
      message: 'Event deleted successfully.',
      data: result,
    });
  }),

  respond: asyncHandler(async (req, res) => {
    const event = await eventService.respondToInvite(req.params.id, req.user, req.body.status);
    res.json({
      success: true,
      message: 'Response saved.',
      data: { event },
    });
  }),

  generateShareLink: asyncHandler(async (req, res) => {
    const result = await eventService.generateShareLink(req.params.id, req.user);
    res.json({
      success: true,
      data: result,
    });
  }),

  getPublicShared: asyncHandler(async (req, res) => {
    const event = await eventService.getPublicSharedEvent(req.params.token);
    res.json({
      success: true,
      data: { event },
    });
  }),

  exportIcs: asyncHandler(async (req, res) => {
    const icsContent = await eventService.exportIcs(req.params.id, req.user);
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="chronos-event-${req.params.id}.ics"`);
    res.send(icsContent);
  }),

  findATime: asyncHandler(async (req, res) => {
    const availability = await eventService.findATime(req.user, req.body);
    res.json({
      success: true,
      data: availability,
    });
  }),

  getMessages: asyncHandler(async (req, res) => {
    const messages = await eventService.getMessages(req.params.id, req.user);
    res.json({
      success: true,
      data: { messages },
    });
  }),

  postMessage: asyncHandler(async (req, res) => {
    const message = await eventService.postMessage(req.params.id, req.user, req.body.text);
    res.status(201).json({
      success: true,
      data: { message },
    });
  }),

  updateMessage: asyncHandler(async (req, res) => {
    const message = await eventService.updateMessage(
      req.params.id,
      req.params.messageId,
      req.user,
      req.body.text
    );
    res.json({
      success: true,
      data: { message },
    });
  }),

  deleteMessage: asyncHandler(async (req, res) => {
    const result = await eventService.deleteMessage(
      req.params.id,
      req.params.messageId,
      req.user
    );
    res.json({
      success: true,
      data: result,
    });
  }),
};
