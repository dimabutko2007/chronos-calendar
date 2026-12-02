import { useCallback, useEffect, useRef, useState } from 'react';
import { addMonths, endOfYear, startOfYear, subMonths } from 'date-fns';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { dedupeHolidays } from '../utils/holidayTheme';

export function useCalendarData(anchorDate, viewMode) {
  const { user, isAuthenticated } = useAuth();
  const { socket } = useSocket() || {};
  const { addToast } = useToast();

  const [calendars, setCalendars] = useState([]);
  const [events, setEvents] = useState([]);
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(true);

  const holidayReqIdRef = useRef(0);
  const lastHolidayRegionRef = useRef(null);

  const getFetchRange = useCallback((date, mode) => {
    if (mode === 'year') {
      return {
        start: startOfYear(date).toISOString(),
        end: endOfYear(date).toISOString(),
      };
    }
    return {
      start: subMonths(date, 1).toISOString(),
      end: addMonths(date, 2).toISOString(),
    };
  }, []);

  const fetchCalendars = useCallback(async () => {
    if (!isAuthenticated) return [];
    const { data } = await api.get('/calendars');
    const list = data.data.calendars || [];
    setCalendars(list);
    return list;
  }, [isAuthenticated]);

  const fetchEvents = useCallback(async () => {
    if (!isAuthenticated) return [];
    const { start, end } = getFetchRange(anchorDate, viewMode);
    const { data } = await api.get('/events', { params: { start, end } });
    const list = data.data.events || [];
    setEvents(list);
    return list;
  }, [isAuthenticated, anchorDate, viewMode, getFetchRange]);

  const fetchHolidays = useCallback(async () => {
    if (!isAuthenticated) {
      setHolidays([]);
      return [];
    }
    const year = anchorDate.getFullYear();
    const region = (user?.region || 'UA').toUpperCase();

    if (lastHolidayRegionRef.current !== region) {
      lastHolidayRegionRef.current = region;
      setHolidays([]);
    }

    const reqId = ++holidayReqIdRef.current;
    const { data } = await api.get('/holidays', { params: { year, region } });
    if (reqId !== holidayReqIdRef.current) return [];

    const normalized = dedupeHolidays(
      (data.data.holidays || []).map((h) => ({
        ...h,
        date: String(h.date || '').slice(0, 10),
        region: (h.region || region).toUpperCase(),
      }))
    );
    setHolidays(normalized);
    return normalized;
  }, [isAuthenticated, anchorDate, user?.region]);

  const refreshAll = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      await Promise.all([fetchCalendars(), fetchEvents(), fetchHolidays()]);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, fetchCalendars, fetchEvents, fetchHolidays, addToast]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Real-time Socket.io synchronization
  useEffect(() => {
    if (!socket || !isAuthenticated) return undefined;

    socket.emit('calendars:join', calendars.map((c) => c._id));

    const handleSyncEvents = () => {
      fetchEvents().catch(() => {});
    };

    const handleSyncCalendars = () => {
      fetchCalendars().catch(() => {});
      fetchEvents().catch(() => {});
    };

    socket.on('event:created', handleSyncEvents);
    socket.on('event:updated', handleSyncEvents);
    socket.on('event:deleted', handleSyncEvents);
    socket.on('calendar:created', handleSyncCalendars);
    socket.on('calendar:updated', handleSyncCalendars);
    socket.on('calendar:deleted', handleSyncCalendars);
    socket.on('calendar:shared', handleSyncCalendars);

    return () => {
      socket.off('event:created', handleSyncEvents);
      socket.off('event:updated', handleSyncEvents);
      socket.off('event:deleted', handleSyncEvents);
      socket.off('calendar:created', handleSyncCalendars);
      socket.off('calendar:updated', handleSyncCalendars);
      socket.off('calendar:deleted', handleSyncCalendars);
      socket.off('calendar:shared', handleSyncCalendars);
    };
  }, [socket, isAuthenticated, calendars, fetchEvents, fetchCalendars]);

  return {
    calendars,
    events,
    holidays,
    loading,
    refreshAll,
    fetchCalendars,
    fetchEvents,
  };
}
