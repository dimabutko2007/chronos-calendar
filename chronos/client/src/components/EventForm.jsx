import { useEffect, useMemo, useState } from 'react';
import { addHours } from 'date-fns';
import {
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  ListTodo,
  Mail,
  Plus,
  Repeat,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getSeriesEditDates } from '../utils/recurringEventEdit';
import { detectBrowserTimezone, toLocalDateTimeInput } from '../utils/dates';
import { classifyHolidayDay } from '../utils/holidayTheme';
import {
  formatUtcBandBadge,
  getTimezoneOffsetMinutes,
  getZonedNow,
  toZonedDateTimeInput,
  zonedInputToUtcIso,
} from '../utils/timezone';
import HolidayIcon from './HolidayIcon';

const EVENT_COLORS = [
  '#2A9D8F',
  '#D95D39',
  '#606C38',
  '#F5B800',
  '#3D5A80',
  '#9E4770',
  '#4A7C59',
];

export default function EventForm({
  calendars = [],
  holidays = [],
  initialValues = null,
  initialDate = null,
  onSuccess,
  onCancel,
}) {
  const { user } = useAuth();
  const { addToast } = useToast();
  const activeTimezone = user?.timezone || detectBrowserTimezone();
  const editableCalendars = calendars.filter(
    (c) => c.currentUserRole === 'owner' || c.currentUserRole === 'editor'
  );

  const defaultStart = initialDate ? new Date(initialDate) : getZonedNow(activeTimezone);
  if (!initialDate) {
    defaultStart.setMinutes(0, 0, 0);
    defaultStart.setHours(defaultStart.getHours() + 1);
  }

  const [title, setTitle] = useState(initialValues?.title || '');
  const [description, setDescription] = useState(initialValues?.description || '');
  const [category, setCategory] = useState(initialValues?.category || 'arrangement');
  const [calendarId, setCalendarId] = useState(
    initialValues?.calendarId || editableCalendars[0]?._id || ''
  );
  const [startDate, setStartDate] = useState(
    initialValues?.startDate
      ? toZonedDateTimeInput(initialValues.startDate, activeTimezone)
      : toLocalDateTimeInput(defaultStart)
  );
  const [endDate, setEndDate] = useState(
    initialValues?.endDate
      ? toZonedDateTimeInput(initialValues.endDate, activeTimezone)
      : toLocalDateTimeInput(addHours(defaultStart, 1))
  );
  const [color, setColor] = useState(initialValues?.color || '');
  const [recurrence, setRecurrence] = useState(initialValues?.recurrence || 'none');
  const [recurrenceUntil, setRecurrenceUntil] = useState(
    initialValues?.recurrenceUntil
      ? new Date(initialValues.recurrenceUntil).toISOString().slice(0, 10)
      : ''
  );
  const [reminderMinutesBefore, setReminderMinutesBefore] = useState(
    initialValues?.reminderMinutesBefore ?? 15
  );
  const [participantInput, setParticipantInput] = useState('');
  const [participants, setParticipants] = useState(
    (initialValues?.participants || []).map((p) => p.email || p)
  );
  const [subtaskInput, setSubtaskInput] = useState('');
  const [subtasks, setSubtasks] = useState(
    (initialValues?.subtasks || []).map((s) => ({
      title: s.title,
      completed: Boolean(s.completed),
    }))
  );
  const [holidayCache, setHolidayCache] = useState({});
  const [availability, setAvailability] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const region = (user?.region || 'UA').toUpperCase();
  const selectedDateKey = startDate ? startDate.slice(0, 10) : '';
  const selectedYear = Number(selectedDateKey.slice(0, 4));
  const holidayCacheKey = selectedYear ? `${region}-${selectedYear}` : '';

  const propHasSelectedYear = useMemo(
    () =>
      Boolean(
        selectedYear &&
          holidays.some(
            (h) =>
              String(h.date || '').startsWith(`${selectedYear}-`) &&
              (h.region || region).toUpperCase() === region
          )
      ),
    [holidays, selectedYear, region]
  );

  useEffect(() => {
    if (!selectedYear || propHasSelectedYear || holidayCache[holidayCacheKey]) return undefined;
    let cancelled = false;
    api
      .get('/holidays', { params: { year: selectedYear, region } })
      .then(({ data }) => {
        if (cancelled) return;
        setHolidayCache((prev) => ({
          ...prev,
          [holidayCacheKey]: data.data.holidays || [],
        }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedYear, region, holidayCacheKey, propHasSelectedYear, holidayCache]);

  const matchingHolidays = useMemo(() => {
    if (!selectedDateKey) return [];
    const source = propHasSelectedYear ? holidays : holidayCache[holidayCacheKey] || [];
    return source.filter((h) => String(h.date || '').slice(0, 10) === selectedDateKey);
  }, [selectedDateKey, propHasSelectedYear, holidays, holidayCache, holidayCacheKey]);

  const holidayTheme = useMemo(
    () => classifyHolidayDay(matchingHolidays),
    [matchingHolidays]
  );

  useEffect(() => {
    if (!calendarId && editableCalendars.length > 0) {
      setCalendarId(editableCalendars[0]._id);
    }
  }, [calendarId, editableCalendars]);

  function handleCategoryChange(nextCat) {
    setCategory(nextCat);
    const s = new Date(startDate);
    if (Number.isNaN(s.getTime())) return;
    if (nextCat === 'arrangement') {
      setEndDate(toLocalDateTimeInput(addHours(s, 1)));
    } else if (nextCat === 'reminder') {
      setEndDate(toLocalDateTimeInput(new Date(s.getTime() + 15 * 60 * 1000)));
    } else {
      setEndDate(toLocalDateTimeInput(new Date(s.getTime() + 30 * 60 * 1000)));
    }
  }

  function addParticipant() {
    const email = participantInput.trim().toLowerCase();
    if (!email) return;
    if (!email.includes('@')) {
      setError('Please enter a valid participant email address.');
      return;
    }
    if (!participants.includes(email)) {
      setParticipants((prev) => [...prev, email]);
    }
    setParticipantInput('');
    setError('');
  }

  function removeParticipant(email) {
    setParticipants((prev) => prev.filter((p) => p !== email));
  }

  function addSubtask() {
    const text = subtaskInput.trim();
    if (!text) return;
    setSubtasks((prev) => [...prev, { title: text, completed: false }]);
    setSubtaskInput('');
  }

  function toggleSubtask(index) {
    setSubtasks((prev) =>
      prev.map((item, i) => (i === index ? { ...item, completed: !item.completed } : item))
    );
  }

  function removeSubtask(index) {
    setSubtasks((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleFindATime() {
    setLoadingSlots(true);
    setError('');
    try {
      const targetDate = startDate.slice(0, 10);
      const { data } = await api.post('/events/find-a-time', {
        emails: participants,
        date: targetDate,
        offsetMinutes: getTimezoneOffsetMinutes(activeTimezone),
      });
      setAvailability(data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingSlots(false);
    }
  }

  function selectFreeSlot(hour) {
    const base = new Date(startDate);
    base.setHours(hour, 0, 0, 0);
    setStartDate(toLocalDateTimeInput(base));
    setEndDate(toLocalDateTimeInput(addHours(base, 1)));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Event title is required.');
      return;
    }
    if (!calendarId) {
      setError('Please select a target calendar.');
      return;
    }
    setSubmitting(true);
    try {
      const s = new Date(zonedInputToUtcIso(startDate, activeTimezone));
      const end = new Date(zonedInputToUtcIso(endDate, activeTimezone));
      if (Number.isNaN(s.getTime()) || Number.isNaN(end.getTime()) || end < s) {
        setError('End date/time must be after start date/time.');
        return;
      }
      const seriesDates = getSeriesEditDates(initialValues, recurrence, s, end);
      const payload = {
        title: title.trim(),
        description: description.trim(),
        category,
        calendarId,
        startDate: seriesDates.start.toISOString(),
        endDate: seriesDates.end.toISOString(),
        color: color || null,
        participants,
        subtasks: category === 'task' ? subtasks : [],
        recurrence,
        recurrenceUntil: recurrence !== 'none' && recurrenceUntil ? new Date(recurrenceUntil).toISOString() : null,
        reminderMinutesBefore: Number(reminderMinutesBefore) || 15,
      };

      if (initialValues?._id) {
        const { data } = await api.patch(`/events/${initialValues._id}`, payload);
        addToast('Event updated successfully.', 'success');
        onSuccess(data.data.event);
      } else {
        const { data } = await api.post('/events', payload);
        addToast('Event created successfully.', 'success');
        onSuccess(data.data.event);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-medium">
          {error}
        </div>
      )}

      {/* Category tabs */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
          Category
        </label>
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'arrangement', label: 'Arrangement', colorVar: 'var(--cat-arrangement)' },
            { id: 'reminder', label: 'Reminder', colorVar: 'var(--cat-reminder)' },
            { id: 'task', label: 'Task', colorVar: 'var(--cat-task)' },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryChange(cat.id)}
              style={
                category === cat.id
                  ? { backgroundColor: cat.colorVar, color: '#ffffff', borderColor: cat.colorVar }
                  : {}
              }
              className={`py-2 px-3 rounded-xl border text-xs font-semibold transition ${
                category === cat.id
                  ? 'shadow-sm'
                  : 'border-[var(--border-grid)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
          Title
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={
            category === 'arrangement'
              ? 'Team Expedition Briefing'
              : category === 'reminder'
              ? 'Submit Field Report'
              : 'Prepare Supply Checklist'
          }
          required
          className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-sm focus:outline-none focus:border-[var(--accent-primary)]"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
            <Clock className="w-3.5 h-3.5 inline mr-1" />
            {category === 'task' ? 'Start / Assigned' : 'Start Time'} ({formatUtcBandBadge(activeTimezone)})
          </label>
          <input
            type="datetime-local"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            required
            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-xs font-mono-num focus:outline-none focus:border-[var(--accent-primary)]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
            <Clock className="w-3.5 h-3.5 inline mr-1" />
            {category === 'task' ? 'Deadline' : 'End Time'}
          </label>
          <input
            type="datetime-local"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            required
            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-xs font-mono-num focus:outline-none focus:border-[var(--accent-primary)]"
          />
        </div>
      </div>

      {matchingHolidays.length > 0 && holidayTheme && (
        <div
          style={{
            backgroundImage: 'linear-gradient(135deg, var(--h-tint), var(--h-tint-2))',
            borderColor: 'var(--h-ring)',
          }}
          className={`holiday-theme-${holidayTheme.theme} flex items-start gap-2.5 p-3 rounded-xl border text-xs`}
        >
          <span className="holiday-tooltip-icon">
            <HolidayIcon icon={holidayTheme.icon} className="w-3.5 h-3.5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display font-bold text-[var(--text-primary)]">
                National holiday on this date
              </span>
              <span className="holiday-region-badge font-mono-num">{region}</span>
            </div>
            <p className="text-[var(--h-ink)] font-medium mt-0.5">
              {matchingHolidays.map((h) => h.title).join(' · ')}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
            <Calendar className="w-3.5 h-3.5 inline mr-1" />
            Calendar
          </label>
          <select
            value={calendarId}
            onChange={(e) => setCalendarId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-sm focus:outline-none focus:border-[var(--accent-primary)]"
          >
            {editableCalendars.map((c) => (
              <option key={c._id} value={c._id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
            <Repeat className="w-3.5 h-3.5 inline mr-1" />
            Repeat
          </label>
          <select
            value={recurrence}
            onChange={(e) => setRecurrence(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-sm focus:outline-none focus:border-[var(--accent-primary)]"
          >
            <option value="none">Does not repeat</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>
      </div>

      {recurrence !== 'none' && (
        <div>
          {initialValues?._id && <p className="text-xs text-[var(--text-muted)] mb-2">Changes apply to the entire series.</p>}
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
            Repeat Until (Optional)
          </label>
          <input
            type="date"
            value={recurrenceUntil}
            onChange={(e) => setRecurrenceUntil(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-xs font-mono-num"
          />
        </div>
      )}

      {/* Custom Event Color */}
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
          Event Color Override (Optional)
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setColor('')}
            className={`px-2.5 py-1 rounded-full text-[11px] border ${
              !color
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-text)] font-semibold'
                : 'border-[var(--border-grid)] text-[var(--text-muted)]'
            }`}
          >
            Calendar Default
          </button>
          {EVENT_COLORS.map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => setColor(swatch)}
              style={{ backgroundColor: swatch }}
              className={`w-6 h-6 rounded-full border-2 transition ${
                color === swatch ? 'border-[var(--text-primary)] scale-110' : 'border-transparent'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Participants + Find a Time */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <Mail className="w-3.5 h-3.5 inline mr-1" />
            Invite Participants (Email)
          </label>
          <button
            type="button"
            onClick={handleFindATime}
            disabled={loadingSlots}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:underline"
          >
            <Search className="w-3 h-3" />
            {loadingSlots ? 'Checking...' : 'Find a Time'}
          </button>
        </div>

        <div className="flex gap-2">
          <input
            type="email"
            value={participantInput}
            onChange={(e) => setParticipantInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addParticipant();
              }
            }}
            placeholder="colleague@expedition.org"
            className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-xs focus:outline-none focus:border-[var(--accent-primary)]"
          />
          <button
            type="button"
            onClick={addParticipant}
            className="px-3 py-2 rounded-xl border border-[var(--border-grid)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] text-xs font-semibold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>

        {participants.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {participants.map((email) => (
              <span
                key={email}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-grid)] text-xs"
              >
                {email}
                <button
                  type="button"
                  onClick={() => removeParticipant(email)}
                  className="text-[var(--text-muted)] hover:text-rose-500"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {availability && (
          <div className="mt-2.5 p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-grid)]">
            <div className="flex items-center justify-between text-[11px] font-semibold mb-2">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                Free Slots on {availability.date}
              </span>
              <span className="text-[var(--text-muted)]">Click green hour to apply</span>
            </div>
            <div className="grid grid-cols-6 sm:grid-cols-8 gap-1">
              {availability.hours.slice(7, 23).map((slot) => (
                <button
                  key={slot.hour}
                  type="button"
                  disabled={!slot.isFree}
                  onClick={() => selectFreeSlot(slot.hour)}
                  className={`py-1 rounded-lg font-mono-num text-[10px] font-semibold transition ${
                    slot.isFree
                      ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/35'
                      : 'bg-rose-500/15 text-rose-500/70 line-through cursor-not-allowed'
                  }`}
                >
                  {slot.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {category === 'task' && (
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              <ListTodo className="w-3.5 h-3.5 inline mr-1" />
              Subtasks / Checklist
            </label>
            {subtasks.length > 0 && (
              <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                {subtasks.filter((s) => s.completed).length}/{subtasks.length} done
              </span>
            )}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={subtaskInput}
              onChange={(e) => setSubtaskInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSubtask();
                }
              }}
              placeholder="Add a checklist step..."
              maxLength={200}
              className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-xs focus:outline-none focus:border-[var(--accent-primary)]"
            />
            <button
              type="button"
              onClick={addSubtask}
              className="px-3 py-2 rounded-xl border border-[var(--border-grid)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] text-xs font-semibold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>

          {subtasks.length > 0 && (
            <ul className="mt-2 space-y-1.5">
              {subtasks.map((item, idx) => (
                <li
                  key={`${item.title}-${idx}`}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-grid)] text-xs"
                >
                  <button
                    type="button"
                    onClick={() => toggleSubtask(idx)}
                    className="text-[var(--text-muted)] hover:text-emerald-500 shrink-0"
                    aria-label={item.completed ? 'Mark subtask incomplete' : 'Mark subtask complete'}
                  >
                    {item.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <Circle className="w-4 h-4" />
                    )}
                  </button>
                  <span className={`flex-1 min-w-0 break-words ${item.completed ? 'line-through opacity-60' : ''}`}>
                    {item.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeSubtask(idx)}
                    className="text-[var(--text-muted)] hover:text-rose-500 shrink-0"
                    aria-label="Remove subtask"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
            Notes / Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="Agenda, coordinates, links..."
            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-sm focus:outline-none focus:border-[var(--accent-primary)]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
            Email Alert (min)
          </label>
          <input
            type="number"
            min={0}
            max={1440}
            value={reminderMinutesBefore}
            onChange={(e) => setReminderMinutesBefore(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-grid)] text-sm font-mono-num"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-[var(--border-grid)] text-xs font-semibold hover:bg-[var(--bg-subtle)]"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] font-display font-bold text-sm hover:brightness-105 transition shadow-sm disabled:opacity-60"
        >
          {submitting
            ? 'Saving...'
            : initialValues?._id
            ? 'Save Changes'
            : 'Save Event'}
        </button>
      </div>
    </form>
  );
}
