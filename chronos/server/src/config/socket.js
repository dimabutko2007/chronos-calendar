import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import env from './env.js';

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

    socket.on('calendars:join', (calendarIds) => {
      if (!Array.isArray(calendarIds)) return;
      calendarIds.forEach((id) => {
        if (typeof id === 'string' && id.trim()) {
          socket.join(`calendar:${id}`);
        }
      });
    });

    socket.on('event:join', (eventId) => {
      if (typeof eventId === 'string' && eventId.trim()) {
        socket.join(`event:${eventId}`);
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

export function getIo() {
  return io;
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
