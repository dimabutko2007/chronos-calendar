import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Compass, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useThemeEra } from '../context/ThemeEraContext';
import TimeMachinePopover from '../components/TimeMachinePopover';

export default function NotFoundPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { theme } = useThemeEra();

  return (
    <div className="fixed-surface-50 relative min-h-screen flex flex-col justify-between p-4 sm:p-6 overflow-hidden">
      {/* Dedicated fixed space background for both Light and Dark themes */}
      <div className="fixed inset-0 z-0 bg-[#0B0D14] select-none pointer-events-none">
        <img
          src="/21-space.webp"
          alt="Deep Space"
          className="w-full h-full object-cover"
        />
        <div
          className="fixed inset-0 transition-colors duration-500"
          style={{
            background:
              theme === 'dark'
                ? 'radial-gradient(circle at center, rgba(10, 12, 20, 0.18) 0%, rgba(7, 9, 16, 0.45) 100%)'
                : 'radial-gradient(circle at center, rgba(20, 22, 34, 0.14) 0%, rgba(12, 14, 24, 0.34) 100%)',
          }}
        />
      </div>

      <header className="relative z-30 flex items-center justify-between max-w-6xl w-full mx-auto">
        <Link to="/" className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl glass-tablet">
          <img src="/main-icon.svg" alt="Chronos" className="w-7 h-7" />
          <span className="font-display font-bold tracking-wider text-base">CHRONOS</span>
        </Link>
        <TimeMachinePopover lockOpacity lockEra />
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center py-8">
        <div className="w-full max-w-lg glass-tablet rounded-3xl p-7 sm:p-10 text-center space-y-5">
          {/* Lunar-style 404 centerpiece */}
          <div className="relative inline-flex flex-col items-center justify-center">
            <div
              className="absolute inset-0 -z-10 rounded-full blur-2xl opacity-45"
              style={{
                background:
                  'radial-gradient(circle, rgba(226, 232, 240, 0.65) 0%, rgba(148, 163, 184, 0.15) 60%, transparent 75%)',
              }}
            />
            <h1
              className={`font-display font-bold text-7xl sm:text-8xl tracking-[0.14em] leading-none select-none bg-clip-text text-transparent ${
                theme === 'dark'
                  ? 'bg-gradient-to-b from-[#FFFFFF] via-[#DCE3EC] to-[#8C98AA]'
                  : 'bg-gradient-to-b from-[#334155] via-[#64748B] to-[#0F172A]'
              }`}
              style={{
                filter:
                  theme === 'dark'
                    ? 'drop-shadow(0 0 22px rgba(226, 232, 240, 0.55)) drop-shadow(0 4px 10px rgba(15, 23, 42, 0.5))'
                    : 'drop-shadow(0 0 18px rgba(255, 255, 255, 0.75)) drop-shadow(0 3px 8px rgba(15, 23, 42, 0.25))',
              }}
            >
              404
            </h1>
          </div>

          <div className="space-y-2">
            <h2 className="font-display font-bold text-xl sm:text-2xl text-[var(--text-primary)]">
              Coordinates Not Found
            </h2>
            <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto leading-relaxed">
              This route drifted beyond the charted expedition map. Return to your schedule or step back to the previous sector.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-grid)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] text-xs sm:text-sm font-semibold transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Go Back
            </button>

            <Link
              to={isAuthenticated ? '/' : '/login'}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-text)] font-display font-bold text-xs sm:text-sm hover:brightness-105 transition shadow-md"
            >
              {isAuthenticated ? <Home className="w-4 h-4" /> : <Compass className="w-4 h-4" />}
              {isAuthenticated ? 'Back to Calendar' : 'Sign In to Chronos'}
            </Link>
          </div>
        </div>
      </main>

      <footer className="relative z-10 text-center text-xs text-white/75 font-mono-num">
        Chronos Expedition • Deep Space Sector 404
      </footer>
    </div>
  );
}
