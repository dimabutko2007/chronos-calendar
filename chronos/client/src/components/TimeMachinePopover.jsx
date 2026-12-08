import { useEffect, useRef, useState } from 'react';
import { Compass, Hourglass, Lock, Moon, Settings, Sun } from 'lucide-react';
import { useThemeEra } from '../context/ThemeEraContext';
import { useFitPopover } from '../hooks/useFitPopover';

export default function TimeMachinePopover({ lockOpacity = false, lockEra = false }) {
  const {
    theme,
    setTheme,
    surfaceOpacity,
    setSurfaceOpacity,
    freezeTime,
    toggleFreezeTime,
    eraIndex,
    setEraManually,
    currentEra,
    eras,
  } = useThemeEra();

  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const { popoverRef, horizontalShift } = useFitPopover(open);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [open]);

  return (
    <div className="relative" ref={wrapperRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 px-3 py-1.5 w-[156px] md:w-[214px] rounded-xl border border-[var(--border-grid)] bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] transition text-xs sm:text-sm font-medium text-[var(--text-primary)] shadow-sm shrink-0"
        title="Time Machine & Theme Settings"
      >
        {lockEra ? (
          <Lock className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />
        ) : freezeTime ? (
          <Settings className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />
        ) : (
          <Hourglass className="w-4 h-4 shrink-0 text-[var(--accent-primary)] animate-spin" style={{ animationDuration: '6s' }} />
        )}
        <span className="hidden md:inline shrink-0 text-[var(--text-muted)]">Era:</span>
        <span className="font-display font-semibold truncate text-left flex-1 min-w-0">
          {lockEra ? 'Deep Space' : currentEra.name}
        </span>
      </button>

      {open && (
        <div ref={popoverRef} style={{ transform: `translateX(${horizontalShift}px)` }} className="absolute right-0 mt-2 w-[min(320px,calc(100vw-3rem))] max-h-[70vh] overflow-y-auto rounded-2xl glass-elevated shadow-2xl p-4 z-50 border border-[var(--border-grid)]">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border-grid)]">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-[var(--accent-primary)]" />
              <span className="font-display font-bold text-sm tracking-wide uppercase">
                Time Machine
              </span>
            </div>
            <span className="font-mono-num text-[11px] px-2 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--text-muted)]">
              {lockEra ? '404' : `${eraIndex + 1} / ${eras.length}`}
            </span>
          </div>

          {/* Segmented Theme Control */}
          <div className="mb-4">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-[var(--text-muted)] mb-1.5">
              Expedition Lighting
            </p>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-grid)]">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  theme === 'light'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-text)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Light (Day)
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                  theme === 'dark'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-text)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Dark (Night)
              </button>
            </div>
          </div>

          {/* Tablet Surface Opacity Slider */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider font-semibold text-[var(--text-muted)]">
                Tablet Opacity
                {lockOpacity && <Lock className="w-3 h-3 text-[var(--text-muted)]" />}
              </span>
              <span className="font-mono-num text-[11px] font-semibold text-[var(--text-primary)]">
                {lockOpacity ? '50% (Fixed)' : `${Math.round(surfaceOpacity * 100)}%`}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={lockOpacity ? 0.5 : surfaceOpacity}
              disabled={lockOpacity}
              onChange={(e) => {
                if (!lockOpacity) {
                  setSurfaceOpacity(Number(e.target.value));
                }
              }}
              className={`compass-slider ${lockOpacity ? 'opacity-50 cursor-not-allowed' : ''}`}
              aria-label="Adjust calendar surface opacity"
            />
          </div>

          {/* Timeline Slider */}
          <div className="mb-4">
            <div className="flex items-baseline justify-between mb-2">
              <span className="inline-flex items-center gap-1 font-display font-bold text-sm text-[var(--text-primary)]">
                {lockEra ? 'Deep Space' : currentEra.name}
                {lockEra && <Lock className="w-3 h-3 text-[var(--text-muted)]" />}
              </span>
              <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                {lockEra ? 'Fixed on 404' : currentEra.period}
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={eras.length - 1}
              step={1}
              value={eraIndex}
              disabled={lockEra}
              onChange={(e) => {
                if (!lockEra) {
                  setEraManually(Number(e.target.value));
                }
              }}
              className={`compass-slider ${lockEra ? 'opacity-50 cursor-not-allowed' : ''}`}
              aria-label="Select historical era"
            />

            <div className="flex justify-between px-1 mt-1.5">
              {eras.map((era, idx) => (
                <button
                  key={era.key}
                  type="button"
                  disabled={lockEra}
                  onClick={() => {
                    if (!lockEra) {
                      setEraManually(idx);
                    }
                  }}
                  title={lockEra ? 'Era locked on 404 page' : `${era.name} (${era.period})`}
                  className={`w-2 h-2 rounded-full transition ${
                    lockEra
                      ? 'bg-[var(--border-grid)] opacity-45 cursor-not-allowed'
                      : idx === eraIndex
                      ? 'bg-[var(--accent-primary)] scale-125'
                      : 'bg-[var(--border-grid)] hover:bg-[var(--text-muted)]'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Freeze Time Toggle */}
          <label
            className={`flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-grid)] ${
              lockEra ? 'opacity-55 cursor-not-allowed' : 'cursor-pointer'
            }`}
          >
            <div className="flex items-center gap-2">
              {lockEra || freezeTime ? (
                <Lock className="w-4 h-4 text-[var(--accent-primary)]" />
              ) : (
                <Hourglass className="w-4 h-4 text-[var(--accent-primary)] animate-spin" style={{ animationDuration: '5s' }} />
              )}
              <div>
                <div className="text-xs font-semibold text-[var(--text-primary)]">Freeze Time</div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {lockEra
                    ? 'Locked on 404 page'
                    : freezeTime
                    ? 'Era locked locally'
                    : 'Synced hourly with world clock'}
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={lockEra ? true : freezeTime}
              disabled={lockEra}
              onChange={(e) => {
                if (!lockEra) {
                  toggleFreezeTime(e.target.checked);
                }
              }}
              className={`w-4 h-4 accent-[#F5B800] rounded ${
                lockEra ? 'cursor-not-allowed' : 'cursor-pointer'
              }`}
            />
          </label>
        </div>
      )}
    </div>
  );
}
