import { X } from 'lucide-react';
import EventForm from './EventForm';

export default function EventModal({
  open,
  calendars,
  holidays = [],
  initialValues,
  initialDate,
  onClose,
  onSaved,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl rounded-2xl glass-elevated shadow-2xl border border-[var(--border-grid)] max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-grid)]">
          <h2 className="font-display font-bold text-lg">
            {initialValues?._id ? 'Edit Entry' : 'New Schedule Entry'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          <EventForm
            calendars={calendars}
            holidays={holidays}
            initialValues={initialValues}
            initialDate={initialDate}
            onCancel={onClose}
            onSuccess={(saved) => {
              onSaved(saved);
              onClose();
            }}
          />
        </div>
      </div>
    </div>
  );
}
