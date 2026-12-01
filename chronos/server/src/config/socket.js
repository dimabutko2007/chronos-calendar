import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import env from './env.js';
import Calendar from '../models/Calendar.js';
import User from '../models/User.js';
import mongoose from 'mongoose';

let io = null;

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: [env.clientUrl, 'http://localhost:5173', 'http://localhost:80'],
      credentials: true,
    },
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error('Authentication token is required'));
      }
      const decoded = jwt.verify(token, env.jwtSecret);
      socket.userId = decoded.sub;
      return next();
    } catch {
      return next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);

    socket.on('calendars:join', async (calendarIds) => {
      if (!Array.isArray(calendarIds)) return;
      try {
        const ids = calendarIds.filter((id) => typeof id === 'string' && mongoose.isValidObjectId(id)).slice(0, 200);
        const calendars = await Calendar.find({ _id: { $in: ids }, $or: [{ ownerId: socket.userId }, { 'members.userId': socket.userId }] }).select('_id');
        for (const room of socket.rooms) if (room.startsWith('calendar:')) socket.leave(room);
        calendars.forEach((calendar) => socket.join(`calendar:${calendar._id}`));
      } catch { /* Ignore malformed subscriptions. */ }
    });

    socket.on('event:join', async (eventId) => {
      if (typeof eventId === 'string' && mongoose.isValidObjectId(eventId)) {
        try {
          const user = await User.findById(socket.userId);
          if (!user) return;
          const { eventService } = await import('../services/event.service.js');
          await eventService.getEventById(eventId, user);
        socket.join(`event:${eventId}`);
        } catch { /* Access denied. */ }
      }
    });

    socket.on('event:leave', (eventId) => {
      if (typeof eventId === 'string' && eventId.trim()) {
        socket.leave(`event:${eventId}`);
      }
    });
  });

  return io;
}

export async function leaveCalendarRoom(userId, calendarId) {
  if (!io) return;
  const sockets = await io.in(`user:${userId}`).fetchSockets();
  for (const socket of sockets) {
    socket.leave(`calendar:${calendarId}`);
    for (const room of socket.rooms) if (room.startsWith('event:')) socket.leave(room);
  }
}

export function leaveEventRoom(userId, eventId) {
  if (io) io.in(`user:${userId}`).socketsLeave(`event:${eventId}`);
}

export function getIo() {
  return io;
}

export function emitAvatarUpdated(userId, avatarVersion) {
  if (io) io.emit('user:avatar-updated', { userId: userId.toString(), avatarVersion });
}

export function emitToCalendar(calendarId, eventName, payload) {
  if (!io || !calendarId) return;
  io.to(`calendar:${calendarId.toString()}`).emit(eventName, payload);
}

export function emitToUsers(userIds, eventName, payload) {
  if (!io || !Array.isArray(userIds)) return;
  const uniqueIds = [...new Set(userIds.filter(Boolean).map((id) => id.toString()))];
  uniqueIds.forEach((uid) => {
    io.to(`user:${uid}`).emit(eventName, payload);
  });
}

export function emitToEventRoom(eventId, eventName, payload) {
  if (!io || !eventId) return;
  io.to(`event:${eventId.toString()}`).emit(eventName, payload);
}
