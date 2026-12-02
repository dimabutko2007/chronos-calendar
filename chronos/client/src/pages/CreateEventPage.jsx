import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api from '../api/client';
import EventForm from '../components/EventForm';
import TimeMachinePopover from '../components/TimeMachinePopover';

export default function CreateEventPage() {
  const navigate = useNavigate();
  const [calendars, setCalendars] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/calendars')
      .then(({ data }) => setCalendars(data.data.calendars || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="fixed-surface-50 min-h-screen p-3 sm:p-6">
      <div className="max-w-3xl mx-auto space-y-4">
        <header className="relative z-30 flex items-center justify-between gap-3 px-4 py-3 rounded-2xl glass-tablet">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-grid)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] text-xs font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Calendar
            </Link>
            <h1 className="font-display font-bold text-lg sm:text-xl">Create Schedule Entry</h1>
          </div>
          <TimeMachinePopover lockOpacity />
        </header>

        <main className="glass-tablet rounded-3xl p-5 sm:p-7">
          {loading ? (
            <p className="text-sm text-[var(--text-muted)] py-8 text-center">Loading calendars...</p>
          ) : (
            <EventForm
              calendars={calendars}
              onCancel={() => navigate('/')}
              onSuccess={() => navigate('/')}
            />
          )}
        </main>
      </div>
    </div>
  );
}
