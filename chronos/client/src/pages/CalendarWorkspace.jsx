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
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Flag,
  Keyboard,
  Lock,
  Menu,
  Plus,
  Search,
  Settings2,
  X,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCalendarData } from '../hooks/useCalendarData';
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
  { id: 'arrangement', label: 'Arrangement', colorVar: 'var(--cat-arrangement)' },
  { id: 'reminder', label: 'Reminder', colorVar: 'var(--cat-reminder)' },
  { id: 'task', label: 'Task', colorVar: 'var(--cat-task)' },
];

export default function CalendarWorkspace() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const [viewMode, setViewMode] = useState('week');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategories, setActiveCategories] = useState(['arrangement', 'reminder', 'task']);
  const [showHolidays, setShowHolidays] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [calendarModal, setCalendarModal] = useState({ open: false, calendar: null });
  const [eventModal, setEventModal] = useState({ open: false, initialValues: null, initialDate: null });
  const [previewEvent, setPreviewEvent] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);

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
        setAnchorDate(new Date());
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
  }, [anchorDate, eventModal.open, calendarModal.open, previewEvent, profileOpen]);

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

  const headerTitle = useMemo(() => {
    if (viewMode === 'year') return format(anchorDate, 'yyyy');
    if (viewMode === 'week') return format(anchorDate, 'MMMM yyyy');
    return format(anchorDate, 'MMMM yyyy');
  }, [anchorDate, viewMode]);

  return (
    <div className="min-h-screen p-2 sm:p-4 lg:p-5 flex flex-col">
      {/* Main Translucent Field Journal Tablet */}
      <div className="flex-1 max-w-[1600px] w-full mx-auto rounded-3xl glass-tablet flex flex-col overflow-hidden h-[calc(100vh-1rem)] sm:h-[calc(100vh-2rem)] lg:h-[calc(100vh-2.5rem)]">
        {/* Top Navigation Bar */}
        <header className="px-3 sm:px-5 py-3 border-b border-[var(--border-grid)] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              className="lg:hidden p-2 rounded-xl border border-[var(--border-grid)] bg-[var(--bg-elevated)]"
              aria-label="Toggle sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2">
              <img src="/main-icon.svg" alt="Chronos" className="w-7 h-7" />
              <span className="font-display font-bold tracking-wider text-base hidden sm:inline">
                CHRONOS
              </span>
            </div>

            <div className="h-5 w-px bg-[var(--border-grid)] mx-1 hidden sm:block" />

            {/* Date Pagination */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleNavigate('prev')}
                className="p-1.5 rounded-xl border border-[var(--border-grid)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] transition"
                aria-label="Previous period"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setAnchorDate(new Date())}
                className="px-3 py-1.5 rounded-xl border border-[var(--border-grid)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] text-xs font-semibold transition"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('next')}
                className="p-1.5 rounded-xl border border-[var(--border-grid)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] transition"
                aria-label="Next period"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <h1 className="font-display font-bold text-base sm:text-lg ml-1 truncate">
              {headerTitle}
            </h1>
          </div>

          {/* Search + View Switcher + Time Machine + Avatar */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative hidden md:block">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search events..."
                className="pl-8 pr-7 py-1.5 w-44 lg:w-56 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-grid)] text-xs focus:outline-none focus:border-[var(--accent-primary)]"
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

            <div className="flex items-center p-0.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-grid)]">
              {VIEW_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewMode(m.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                    viewMode === m.id
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-text)] shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <TimeMachinePopover />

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
        </header>

        {/* Body: Sidebar + Main Workspace */}
        <div className="flex-1 flex overflow-hidden relative">
          {/* Mobile Backdrop */}
          {sidebarOpen && (
            <div
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-black/40 z-30 lg:hidden"
            />
          )}

          {/* Sidebar */}
          <aside
            className={`${
              sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
            } fixed lg:static inset-y-0 left-0 z-40 w-72 shrink-0 border-r border-[var(--border-grid)] bg-[var(--bg-elevated)] lg:bg-transparent p-4 flex flex-col gap-4 overflow-y-auto transition-transform duration-200`}
          >
            {/* Dedicated Page Event Creation Button (Way #2) */}
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <button
                type="button"
                onClick={() => navigate('/events/new')}
                className="py-2.5 px-4 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] font-display font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm hover:brightness-105 transition"
              >
                <Plus className="w-4 h-4" />
                Create Event
              </button>
              <button
                type="button"
                onClick={() =>
                  setEventModal({ open: true, initialValues: null, initialDate: anchorDate })
                }
                title="Quick modal (Hotkey: N)"
                className="px-3 rounded-xl border border-[var(--border-grid)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] text-xs font-mono-num font-bold"
              >
                N
              </button>
            </div>

            {/* Mobile Search */}
            <div className="relative md:hidden">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search events..."
                className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-xs"
              />
            </div>

            <MiniCalendar
              selectedDate={anchorDate}
              onSelectDate={(day) => {
                setAnchorDate(day);
                setSidebarOpen(false);
              }}
            />

            {/* Calendars Section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-display font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Calendars
                </span>
                <button
                  type="button"
                  onClick={() => setCalendarModal({ open: true, calendar: null })}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>

              <div className="space-y-1.5">
                {calendars.map((cal) => {
                  const isVisible = cal.isDefault || !cal.isHidden;
                  return (
                    <div
                      key={cal._id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-grid)] text-xs"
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
                        <span className={`truncate font-medium ${!isVisible ? 'opacity-50 line-through' : ''}`}>
                          {cal.title}
                        </span>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {cal.currentUserRole !== 'owner' && (
                          <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-muted)]">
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
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-grid)] text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-3.5 h-3.5 rounded border-2 border-[var(--accent-primary)] shrink-0 inline-flex items-center justify-center ${
                        showHolidays ? 'bg-[var(--accent-primary)]' : 'bg-transparent'
                      }`}
                    >
                      <Flag className="w-2 h-2 text-[#1C1917]" />
                    </span>
                    <span className="truncate font-medium">
                      National Holidays ({user?.region || 'UA'})
                    </span>
                  </div>
                  <span className="text-[10px] font-mono-num text-[var(--text-muted)]">
                    {holidays.length}
                  </span>
                </button>
              </div>
            </div>

            {/* Category Filters */}
            <div className="space-y-2">
              <span className="text-[11px] font-display font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Categories
              </span>
              <div className="space-y-1">
                {CATEGORIES.map((cat) => {
                  const active = activeCategories.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleToggleCategory(cat.id)}
                      className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-[var(--bg-subtle)] text-xs transition"
                    >
                      <span
                        style={{
                          backgroundColor: active ? cat.colorVar : 'transparent',
                          borderColor: cat.colorVar,
                        }}
                        className="w-3.5 h-3.5 rounded border-2 shrink-0"
                      />
                      <span className={`font-medium ${!active ? 'opacity-50' : ''}`}>
                        {cat.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hotkeys Cheat Sheet */}
            <div className="mt-auto p-3 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-grid)] text-[11px] text-[var(--text-muted)] space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)] mb-1">
                <Keyboard className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                Hotkeys
              </div>
              <div className="flex justify-between font-mono-num">
                <span>N — New Event</span>
                <span>T — Today</span>
              </div>
              <div className="flex justify-between font-mono-num">
                <span>W / M / Y — Switch Views</span>
              </div>
            </div>
          </aside>

          {/* Main Calendar Canvas */}
          <main className="flex-1 overflow-hidden flex flex-col">
            {loading ? (
              <div className="flex-1 flex items-center justify-center text-sm text-[var(--text-muted)]">
                Loading your expedition schedule...
              </div>
            ) : (
              <>
                {viewMode === 'week' && (
                  <WeekView
                    anchorDate={anchorDate}
                    events={filteredEvents}
                    holidays={filteredHolidays}
                    resolveEventColor={resolveEventColor}
                    onSelectSlot={(slotDate) =>
                      setEventModal({ open: true, initialValues: null, initialDate: slotDate })
                    }
                    onSelectEvent={(ev) => setPreviewEvent(ev)}
                  />
                )}

                {viewMode === 'month' && (
                  <MonthView
                    anchorDate={anchorDate}
                    events={filteredEvents}
                    holidays={filteredHolidays}
                    resolveEventColor={resolveEventColor}
                    onSelectSlot={(slotDate) =>
                      setEventModal({ open: true, initialValues: null, initialDate: slotDate })
                    }
                    onSelectEvent={(ev) => setPreviewEvent(ev)}
                  />
                )}

                {viewMode === 'year' && (
                  <YearView
                    anchorDate={anchorDate}
                    events={filteredEvents}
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
                    events={filteredEvents}
                    holidays={filteredHolidays}
                    resolveEventColor={resolveEventColor}
                    onSelectEvent={(ev) => setPreviewEvent(ev)}
                    onToggleTask={handleToggleTask}
                  />
                )}

                {viewMode === 'kanban' && (
                  <KanbanView
                    events={filteredEvents}
                    resolveEventColor={resolveEventColor}
                    onSelectEvent={(ev) => setPreviewEvent(ev)}
                    onMoveTaskStatus={handleMoveTaskStatus}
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
