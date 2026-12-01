import { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, Bell, CheckCircle2, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message, type = 'info', duration = 4500) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    if (duration > 0) {
      setTimeout(() => removeToast(id), duration);
    }
  }, [removeToast]);

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}
      <div id="chronos-notification-stack" aria-live="polite" className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 w-[min(24rem,calc(100vw-2rem))] max-h-[calc(100vh-2rem)] overflow-y-auto pointer-events-auto empty:pointer-events-none">
        {toasts.map((toast) => {
          const Icon =
            toast.type === 'success'
              ? CheckCircle2
              : toast.type === 'error'
              ? AlertCircle
              : toast.type === 'reminder'
              ? Bell
              : Info;

          const accentClass =
            toast.type === 'success'
              ? 'border-l-4 border-l-emerald-500'
              : toast.type === 'error'
              ? 'border-l-4 border-l-rose-500'
              : toast.type === 'reminder'
              ? 'border-l-4 border-l-[var(--accent-primary)]'
              : 'border-l-4 border-l-sky-500';

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto glass-elevated rounded-xl px-4 py-3 shadow-xl flex items-start gap-3 text-sm ${accentClass}`}
            >
              <Icon className="w-4 h-4 mt-0.5 shrink-0 text-[var(--accent-primary)]" />
              <p className="flex-1 text-[var(--text-primary)] leading-snug">{toast.message}</p>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
