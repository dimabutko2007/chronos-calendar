import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  addMonths,
  addWeeks,
  addYears,
  format,
  subMonths,
  subWeeks,
  subYears,
} from 'date-fns';
import {
  CalendarDays,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Flag,
  Keyboard,
  Lock,
  Menu,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  Tags,
  X,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCalendarData } from '../hooks/useCalendarData';
import { detectBrowserTimezone, toLocalDateTimeInput } from '../utils/dates';
import { buildRescheduledSlot } from '../utils/eventReschedule';
import { getSeriesEditDates } from '../utils/recurringEventEdit';
import {
  formatUtcBandBadge,
  getZonedNow,
  toZonedWallDate,
  zonedInputToUtcIso,
} from '../utils/timezone';
import Avatar from '../components/Avatar';
import TimeMachinePopover from '../components/TimeMachinePopover';
import MiniCalendar from '../components/MiniCalendar';
import CalendarModal from '../components/CalendarModal';
import EventModal from '../components/EventModal';
import EventPreviewModal from '../components/EventPreviewModal';
import ProfileSettingsModal from '../components/ProfileSettingsModal';
import WeekView from '../components/views/WeekView';
import MonthView from '../components/views/MonthView';
import YearView from '../components/views/YearView';
import AgendaView from '../components/views/AgendaView';
import KanbanView from '../components/views/KanbanView';
import Notifications from '../components/Notifications';

const VIEW_MODES = [
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
  { id: 'agenda', label: 'Agenda' },
  { id: 'kanban', label: 'Tasks' },
];

const CATEGORIES = [
  { id: 'arrangement', label: 'Arrangement', colorVar: 'var(--cat-arrangement)', hex: '#2A9D8F' },
  { id: 'reminder', label: 'Reminder', colorVar: 'var(--cat-reminder)', hex: '#D95D39' },
  { id: 'task', label: 'Task', colorVar: 'var(--cat-task)', hex: '#606C38' },
];

export default function CalendarWorkspace() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const userTimezone = user?.timezone || detectBrowserTimezone();
  const timezoneBadge = formatUtcBandBadge(userTimezone);

  const [zonedNow, setZonedNow] = useState(() => getZonedNow(userTimezone));
  const [anchorDate, setAnchorDate] = useState(() => getZonedNow(userTimezone));
  const [viewMode, setViewMode] = useState('week');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategories, setActiveCategories] = useState(['arrangement', 'reminder', 'task']);
  const [showHolidays, setShowHolidays] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [calendarModal, setCalendarModal] = useState({ open: false, calendar: null });
  const [eventModal, setEventModal] = useState({ open: false, initialValues: null, initialDate: null });
  const [previewEvent, setPreviewEvent] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    const nextNow = getZonedNow(userTimezone);
    setZonedNow(nextNow);
    setAnchorDate(nextNow);
    const interval = setInterval(() => {
      setZonedNow(getZonedNow(userTimezone));
    }, 15000);
    return () => clearInterval(interval);
  }, [userTimezone]);

  const { calendars, events, holidays, loading, refreshAll, fetchCalendars, fetchEvents } =
    useCalendarData(anchorDate, viewMode);

  // Hotkeys: N, T, W, M, Y, Escape
  useEffect(() => {
    function handleKeyDown(e) {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return;
      }

      if (e.key === 'Escape') {
        setEventModal({ open: false, initialValues: null, initialDate: null });
        setCalendarModal({ open: false, calendar: null });
        setPreviewEvent(null);
        setProfileOpen(false);
        return;
      }

      if (eventModal.open || calendarModal.open || previewEvent || profileOpen) return;

      const key = e.code;
      if (key === 'KeyN') {
        e.preventDefault();
        setEventModal({ open: true, initialValues: null, initialDate: anchorDate });
      } else if (key === 'KeyT') {
        e.preventDefault();
        setAnchorDate(getZonedNow(userTimezone));
      } else if (key === 'KeyW') {
        e.preventDefault();
        setViewMode('week');
      } else if (key === 'KeyM') {
        e.preventDefault();
        setViewMode('month');
      } else if (key === 'KeyY') {
        e.preventDefault();
        setViewMode('year');
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [anchorDate, userTimezone, eventModal.open, calendarModal.open, previewEvent, profileOpen]);

  const calendarMap = useMemo(() => {
    const map = new Map();
    calendars.forEach((c) => map.set(c._id, c));
    return map;
  }, [calendars]);

  const visibleCalendarIds = useMemo(() => {
    return new Set(
      calendars.filter((c) => c.isDefault || !c.isHidden).map((c) => c._id)
    );
  }, [calendars]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (!activeCategories.includes(ev.category)) return false;
      // Show if belonging to a visible calendar OR if user is directly invited as participant
      const calVisible = visibleCalendarIds.has(ev.calendarId);
      const isParticipant = (ev.participants || []).some(
        (p) => (p.userId?._id || p.userId) === user?._id || p.email === user?.email
      );
      if (!calVisible && !isParticipant) return false;
      if (q && !ev.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [events, activeCategories, visibleCalendarIds, searchQuery, user]);

  const zonedFilteredEvents = useMemo(() => {
    return filteredEvents.map((ev) => ({
      ...ev,
      _rawEvent: ev,
      startDate: toZonedWallDate(ev.startDate, userTimezone),
      endDate: toZonedWallDate(ev.endDate, userTimezone),
    }));
  }, [filteredEvents, userTimezone]);

  const filteredHolidays = useMemo(() => {
    if (!showHolidays) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return holidays;
    return holidays.filter((h) => h.title.toLowerCase().includes(q));
  }, [showHolidays, holidays, searchQuery]);

  const resolveEventColor = useCallback(
    (ev) => {
      if (ev.personalColor) return ev.personalColor;
      if (ev.color) return ev.color;
      const cal = calendarMap.get(ev.calendarId);
      if (cal?.effectiveColor) return cal.effectiveColor;
      if (ev.category === 'reminder') return 'var(--cat-reminder)';
      if (ev.category === 'task') return 'var(--cat-task)';
      return 'var(--cat-arrangement)';
    },
    [calendarMap]
  );

  function handleNavigate(direction) {
    const delta = direction === 'next' ? 1 : -1;
    setAnchorDate((prev) => {
      if (viewMode === 'week') return delta > 0 ? addWeeks(prev, 1) : subWeeks(prev, 1);
      if (viewMode === 'year') return delta > 0 ? addYears(prev, 1) : subYears(prev, 1);
      return delta > 0 ? addMonths(prev, 1) : subMonths(prev, 1);
    });
  }

  async function handleToggleCalendarVisibility(cal) {
    if (cal.isDefault) return;
    try {
      await api.patch(`/calendars/${cal._id}`, { isHidden: !cal.isHidden });
      await fetchCalendars();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  function handleToggleCategory(catId) {
    setActiveCategories((prev) =>
      prev.includes(catId) ? prev.filter((c) => c !== catId) : [...prev, catId]
    );
  }

  async function handleToggleTask(task) {
    try {
      await api.patch(`/events/${task._id}`, { isCompleted: !task.isCompleted });
      await fetchEvents();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function handleMoveTaskStatus(task, nextStatus) {
    try {
      await api.patch(`/events/${task._id}`, { taskStatus: nextStatus });
      await fetchEvents();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function handleRescheduleEvent(zonedEvent, targetDate, preserveTime = false) {
    const rawEvent = zonedEvent._rawEvent || zonedEvent;
    const cal = calendarMap.get(rawEvent.calendarId);
    const isCreator = (rawEvent.creatorId?._id || rawEvent.creatorId) === user?._id;
    const canMove = isCreator || cal?.currentUserRole === 'owner' || cal?.currentUserRole === 'editor';
    if (!canMove) {
      addToast('You do not have permission to reschedule this event.', 'error');
      return;
    }

    const { start, end } = buildRescheduledSlot({
      event: zonedEvent,
      targetDate,
      preserveTime,
    });
    const utcStart = new Date(zonedInputToUtcIso(toLocalDateTimeInput(start), userTimezone));
    const utcEnd = new Date(zonedInputToUtcIso(toLocalDateTimeInput(end), userTimezone));
    const seriesDates = getSeriesEditDates(rawEvent, rawEvent.recurrence, utcStart, utcEnd);

    if (
      new Date(rawEvent.startDate).getTime() === seriesDates.start.getTime() &&
      new Date(rawEvent.endDate).getTime() === seriesDates.end.getTime()
    ) {
      return;
    }

    try {
      await api.patch(`/events/${rawEvent._id}`, {
        startDate: seriesDates.start.toISOString(),
        endDate: seriesDates.end.toISOString(),
      });
      await fetchEvents();
      addToast('Event rescheduled.', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  const headerTitle = useMemo(() => {
    if (viewMode === 'year') return format(anchorDate, 'yyyy');
    if (viewMode === 'week') return format(anchorDate, 'MMMM yyyy');
    return format(anchorDate, 'MMMM yyyy');
  }, [anchorDate, viewMode]);

  return (
    <div className="h-screen overflow-hidden p-2 sm:p-4 lg:p-5 flex flex-col">
      {/* Main Translucent Field Journal Tablet */}
      <div
        style={{ boxShadow: 'var(--shadow-tablet)' }}
        className="flex-1 min-h-0 max-w-[1600px] w-full mx-auto rounded-3xl border border-[var(--border-grid)] flex flex-col overflow-hidden"
      >
        {/* Top Navigation Bar (min 25% opacity) */}
        <header className="relative z-50 chrome-panel px-3 sm:px-5 py-2 border-b border-[var(--border-grid)] flow-root shrink-0">
          <div className="inline-flex align-middle items-center gap-2.5 mr-2 my-1">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              className="lg:hidden p-2 rounded-xl border border-[var(--border-grid)] bg-[var(--bg-elevated)]"
              aria-label="Toggle sidebar"
              aria-expanded={sidebarOpen}
              aria-controls="calendar-sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <img src="/main-icon.svg" alt="Chronos" className="w-7 h-7" />
              <span className="font-display font-bold tracking-wider text-base">
                CHRONOS
              </span>
            </div>
          </div>

          <div className="float-right flex items-center gap-2 ml-2 my-1">
            <Notifications />

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-grid)] hover:border-[var(--accent-primary)] transition"
              title="Profile & Region Settings"
            >
              <Avatar login={user?.login} color={user?.avatarColor} userId={user?._id} avatarVersion={user?.avatarVersion} size="sm" />
              <span className="hidden xl:inline text-xs font-semibold max-w-[100px] truncate">
                {user?.login}
              </span>
            </button>
          </div>

          {/* Controls use the available space and wrap around the account actions. */}
          <div className="contents">
            {/* Date Pagination: Back Today first, then < Month Year > */}
            <div className="inline-flex align-middle items-center gap-2 mr-2 my-1">
              <button
                type="button"
                onClick={() => setAnchorDate(getZonedNow(userTimezone))}
                title="Jump back to current date (Hotkey: T)"
                aria-label="Back to today"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-grid)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] text-xs font-semibold transition"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span className="hidden sm:inline">Back Today</span>
              </button>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleNavigate('prev')}
                  className="p-1.5 rounded-xl border border-[var(--border-grid)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] transition"
                  aria-label="Previous period"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <h1 className="font-display font-bold text-base sm:text-lg px-1.5 truncate min-w-[90px] sm:min-w-[140px] text-center">
                  {headerTitle}
                </h1>
                <button
                  type="button"
                  onClick={() => handleNavigate('next')}
                  className="p-1.5 rounded-xl border border-[var(--border-grid)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] transition"
                  aria-label="Next period"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Search + View Switcher + Time Machine */}
            <div className="relative inline-block align-middle mr-2 my-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search events..."
                className="pl-8 pr-7 py-1.5 w-36 sm:w-44 lg:w-56 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-grid)] text-xs focus:outline-none focus:border-[var(--accent-primary)]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="inline-flex align-middle items-center p-0.5 mr-2 my-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-grid)]">
              {VIEW_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewMode(m.id)}
                  className={`px-1.5 sm:px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                    viewMode === m.id
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-text)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="inline-flex align-middle items-center gap-1.5 px-2.5 py-1.5 mr-2 my-1 rounded-xl border border-[var(--border-grid)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] text-xs font-mono-num transition"
              title="Change calendar timezone in Explorer Profile"
            >
              <Clock className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span className="font-semibold">{format(zonedNow, 'HH:mm')}</span>
              <span className="text-[var(--text-muted)] text-[11px]">{timezoneBadge}</span>
            </button>

            <div className="inline-block align-middle my-1"><TimeMachinePopover /></div>
          </div>
        </header>

        {/* Body: Sidebar + Main Workspace */}
        <div className="flex-1 min-h-0 flex overflow-hidden relative">
          {/* Mobile Backdrop */}
          {sidebarOpen && (
            <button
              type="button"
              aria-label="Close sidebar"
              onClick={() => setSidebarOpen(false)}
              className="absolute inset-0 bg-black/40 z-30 lg:hidden"
            />
          )}

          {/* Sidebar (min 25% opacity) */}
          <aside
            id="calendar-sidebar"
            className={`${
              sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
            } chrome-panel calendar-sidebar absolute lg:static inset-y-0 left-0 z-40 lg:z-20 w-72 max-w-full min-h-0 shrink-0 border-r border-[var(--border-grid)] p-3.5 flex flex-col gap-3 overflow-y-auto overflow-x-hidden overscroll-contain [&>*]:shrink-0 transition-transform duration-200`}
          >
            {/* Dedicated Page Event Creation Button (Way #2) */}
            <button
              type="button"
              onClick={() => navigate('/events/new')}
              className="w-full py-2.5 px-4 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] font-display font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm hover:brightness-105 transition"
            >
              <Plus className="w-4 h-4" />
              Create Event
            </button>

            <div className="flex-1 !shrink min-h-[100px] overflow-y-auto overscroll-contain flex flex-col gap-3 [&>*]:shrink-0">
            <MiniCalendar
              selectedDate={anchorDate}
              todayDate={zonedNow}
              onSelectDate={(day) => {
                setAnchorDate(day);
                setSidebarOpen(false);
              }}
            />

            {/* Calendars Section */}
            <div className="p-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-grid)] shadow-sm flex flex-col gap-2">
              <div className="flex items-center justify-between shrink-0">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-display font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  <CalendarDays className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  Calendars
                </span>
                <button
                  type="button"
                  onClick={() => setCalendarModal({ open: true, calendar: null })}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--accent-primary)] text-[var(--accent-text)] text-[11px] font-bold hover:brightness-105 transition"
                >
                  <CalendarPlus className="w-3 h-3" />
                  Add
                </button>
              </div>

              <div className="space-y-1.5">
                {calendars.map((cal) => {
                  const isVisible = cal.isDefault || !cal.isHidden;
                  return (
                    <div
                      key={cal._id}
                      style={{
                        backgroundColor: isVisible ? `${cal.effectiveColor}1A` : undefined,
                        borderColor: isVisible ? `${cal.effectiveColor}55` : undefined,
                      }}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-xs transition"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleCalendarVisibility(cal)}
                        disabled={cal.isDefault}
                        className="flex items-center gap-2 min-w-0 flex-1 text-left disabled:cursor-default"
                      >
                        <span
                          style={{
                            backgroundColor: isVisible ? cal.effectiveColor : 'transparent',
                            borderColor: cal.effectiveColor,
                          }}
                          className="w-3.5 h-3.5 rounded border-2 shrink-0 inline-flex items-center justify-center"
                        >
                          {cal.isDefault && <Lock className="w-2 h-2 text-white" />}
                        </span>
                        <span
                          className={`truncate font-semibold text-[var(--text-primary)] ${
                            !isVisible ? 'opacity-50 line-through' : ''
                          }`}
                        >
                          {cal.title}
                        </span>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {cal.currentUserRole !== 'owner' && (
                          <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-primary)] font-semibold">
                            {cal.currentUserRole}
                          </span>
                        )}
                        {!cal.isDefault && (
                          <button
                            type="button"
                            onClick={() => handleToggleCalendarVisibility(cal)}
                            className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                            title={isVisible ? 'Hide calendar' : 'Show calendar'}
                          >
                            {isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setCalendarModal({ open: true, calendar: cal })}
                          className="p-1 text-[var(--text-muted)] hover:text-[var(--accent-primary)]"
                          title="Calendar settings & sharing"
                        >
                          <Settings2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* Built-in National Holidays Calendar Toggle */}
                <button
                  type="button"
                  onClick={() => setShowHolidays((v) => !v)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border text-xs transition ${
                    showHolidays
                      ? 'bg-[#F5B800]/15 border-[#F5B800]/55'
                      : 'bg-[var(--bg-surface)] border-[var(--border-grid)] opacity-70'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-3.5 h-3.5 rounded border-2 border-[var(--accent-primary)] shrink-0 inline-flex items-center justify-center ${
                        showHolidays ? 'bg-[var(--accent-primary)]' : 'bg-transparent'
                      }`}
                    >
                      <Flag className="w-2 h-2 text-[#1C1917]" />
                    </span>
                    <span className="truncate font-semibold text-[var(--text-primary)]">
                      National Holidays ({user?.region || 'UA'})
                    </span>
                  </div>
                  <span className="text-[10px] font-mono-num font-bold px-1.5 py-0.5 rounded bg-[var(--accent-primary)] text-[var(--accent-text)]">
                    {holidays.length}
                  </span>
                </button>
              </div>
            </div>

            {/* Category Filters */}
            <div className="p-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-grid)] shadow-sm space-y-2 shrink-0">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-display font-bold uppercase tracking-wider text-[var(--text-primary)]">
                <Tags className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                Categories
              </span>
              <div className="space-y-1.5">
                {CATEGORIES.map((cat) => {
                  const active = activeCategories.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleToggleCategory(cat.id)}
                      style={{
                        backgroundColor: active ? `${cat.hex}1F` : undefined,
                        borderColor: active ? `${cat.hex}66` : undefined,
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl border border-[var(--border-grid)] bg-[var(--bg-surface)] text-xs transition hover:brightness-105"
                    >
                      <span
                        style={{
                          backgroundColor: active ? cat.colorVar : 'transparent',
                          borderColor: cat.colorVar,
                        }}
                        className="w-3.5 h-3.5 rounded border-2 shrink-0"
                      />
                      <span
                        className={`font-semibold text-[var(--text-primary)] ${
                          !active ? 'opacity-50 line-through' : ''
                        }`}
                      >
                        {cat.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            </div>

            {/* Hotkeys Cheat Sheet */}
            <div className="p-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-grid)] text-[11px] text-[var(--text-primary)] space-y-1.5 shadow-sm">
              <div className="flex items-center gap-1.5 font-display font-bold uppercase tracking-wider text-[11px] mb-1">
                <Keyboard className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                Hotkeys
              </div>
              <div className="flex items-center justify-between gap-2 font-mono-num">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <kbd className="px-1.5 py-0.5 rounded bg-[var(--accent-primary)] text-[var(--accent-text)] font-bold text-[10px]">
                    N
                  </kbd>
                  New Event
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <kbd className="px-1.5 py-0.5 rounded bg-[var(--accent-primary)] text-[var(--accent-text)] font-bold text-[10px]">
                    T
                  </kbd>
                  Back Today
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-mono-num font-semibold">
                <kbd className="px-1.5 py-0.5 rounded bg-[var(--accent-primary)] text-[var(--accent-text)] font-bold text-[10px]">
                  W / M / Y
                </kbd>
                <span>Switch Views</span>
              </div>
            </div>
          </aside>

          {/* Main Calendar Canvas (days/hours go down to 0%) */}
          <main
            data-tooltip-boundary
            className="relative z-10 flex-1 min-h-0 overflow-hidden flex flex-col glass-calendar-canvas"
          >
            {loading ? (
              <div className="flex-1 flex items-center justify-center text-sm text-[var(--text-muted)]">
                Loading your expedition schedule...
              </div>
            ) : (
              <>
                {viewMode === 'week' && (
                  <WeekView
                    anchorDate={anchorDate}
                    todayDate={zonedNow}
                    timezoneLabel={timezoneBadge}
                    events={zonedFilteredEvents}
                    holidays={filteredHolidays}
                    resolveEventColor={resolveEventColor}
                    onSelectSlot={(slotDate) =>
                      setEventModal({ open: true, initialValues: null, initialDate: slotDate })
                    }
                    onSelectEvent={(ev) => setPreviewEvent(ev._rawEvent || ev)}
                    onRescheduleEvent={handleRescheduleEvent}
                  />
                )}

                {viewMode === 'month' && (
                  <MonthView
                    anchorDate={anchorDate}
                    todayDate={zonedNow}
                    events={zonedFilteredEvents}
                    holidays={filteredHolidays}
                    resolveEventColor={resolveEventColor}
                    onSelectSlot={(slotDate) =>
                      setEventModal({ open: true, initialValues: null, initialDate: slotDate })
                    }
                    onSelectEvent={(ev) => setPreviewEvent(ev._rawEvent || ev)}
                    onRescheduleEvent={handleRescheduleEvent}
                  />
                )}

                {viewMode === 'year' && (
                  <YearView
                    anchorDate={anchorDate}
                    todayDate={zonedNow}
                    events={zonedFilteredEvents}
                    holidays={filteredHolidays}
                    onSelectDate={(day) => {
                      setAnchorDate(day);
                      setViewMode('week');
                    }}
                    onSelectMonth={(monthDate) => {
                      setAnchorDate(monthDate);
                      setViewMode('month');
                    }}
                  />
                )}

                {viewMode === 'agenda' && (
                  <AgendaView
                    events={zonedFilteredEvents}
                    holidays={filteredHolidays}
                    resolveEventColor={resolveEventColor}
                    onSelectEvent={(ev) => setPreviewEvent(ev._rawEvent || ev)}
                    onToggleTask={(task) => handleToggleTask(task._rawEvent || task)}
                  />
                )}

                {viewMode === 'kanban' && (
                  <KanbanView
                    events={zonedFilteredEvents}
                    resolveEventColor={resolveEventColor}
                    onSelectEvent={(ev) => setPreviewEvent(ev._rawEvent || ev)}
                    onMoveTaskStatus={(task, next) =>
                      handleMoveTaskStatus(task._rawEvent || task, next)
                    }
                  />
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Modals */}
      <CalendarModal
        open={calendarModal.open}
        calendar={calendarModal.calendar}
        onClose={() => setCalendarModal({ open: false, calendar: null })}
        onSaved={refreshAll}
      />

      <EventModal
        open={eventModal.open}
        calendars={calendars}
        holidays={holidays}
        initialValues={eventModal.initialValues}
        initialDate={eventModal.initialDate}
        onClose={() => setEventModal({ open: false, initialValues: null, initialDate: null })}
        onSaved={fetchEvents}
      />

      <EventPreviewModal
        event={previewEvent}
        calendar={previewEvent ? calendarMap.get(previewEvent.calendarId) : null}
        onClose={() => setPreviewEvent(null)}
        onEdit={(ev) => {
          setPreviewEvent(null);
          setEventModal({ open: true, initialValues: ev, initialDate: null });
        }}
        onChanged={fetchEvents}
      />

      <ProfileSettingsModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
      />
    </div>
  );
}
