import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ERAS, getHourlyEraIndex } from '../config/eras';

const STORAGE_KEY = 'chronos_time_machine';
const DEFAULT_SURFACE_OPACITY = 0.55;

function loadStoredState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const ThemeEraContext = createContext(null);

export function ThemeEraProvider({ children }) {
  const stored = loadStoredState();
  const [theme, setTheme] = useState(stored?.theme === 'dark' ? 'dark' : 'light');
  const [freezeTime, setFreezeTime] = useState(Boolean(stored?.freezeTime));
  const [surfaceOpacity, setSurfaceOpacityState] = useState(() => {
    const val = Number(stored?.surfaceOpacity);
    if (stored?.surfaceOpacity !== undefined && !Number.isNaN(val) && val >= 0 && val <= 1) {
      return val;
    }
    return DEFAULT_SURFACE_OPACITY;
  });
  const [eraIndex, setEraIndex] = useState(() => {
    if (stored?.freezeTime && typeof stored?.eraIndex === 'number') {
      return Math.min(ERAS.length - 1, Math.max(0, stored.eraIndex));
    }
    return getHourlyEraIndex();
  });

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);

    const elevatedOpacity =
      surfaceOpacity === 0
        ? 0
        : surfaceOpacity === 1
        ? 1
        : Math.min(1, Number((surfaceOpacity + 0.08).toFixed(2)));

    // Left sidebar and top header stay at minimum 25% opacity even when slider is at 0%
    const chromeOpacity = Math.max(0.25, surfaceOpacity);
    const chromeElevatedOpacity =
      chromeOpacity === 1 ? 1 : Math.min(1, Number((chromeOpacity + 0.08).toFixed(2)));
    const drawerOpacity = Math.max(0.7, surfaceOpacity);
    const drawerElevatedOpacity = Math.min(1, Number((drawerOpacity + 0.08).toFixed(2)));

    if (theme === 'dark') {
      root.style.setProperty('--bg-surface', `rgba(24, 24, 27, ${surfaceOpacity})`);
      root.style.setProperty('--bg-elevated', `rgba(32, 32, 36, ${elevatedOpacity})`);
      root.style.setProperty('--bg-chrome', `rgba(24, 24, 27, ${chromeOpacity})`);
      root.style.setProperty('--bg-chrome-elevated', `rgba(32, 32, 36, ${chromeElevatedOpacity})`);
      root.style.setProperty('--bg-drawer', `rgba(24, 24, 27, ${drawerOpacity})`);
      root.style.setProperty('--bg-drawer-elevated', `rgba(32, 32, 36, ${drawerElevatedOpacity})`);
      root.style.setProperty(
        '--text-halo',
        surfaceOpacity < 0.35
          ? '0 1px 4px rgba(0, 0, 0, 0.95), 0 0 8px rgba(0, 0, 0, 0.75)'
          : 'none'
      );
    } else {
      root.style.setProperty('--bg-surface', `rgba(250, 246, 238, ${surfaceOpacity})`);
      root.style.setProperty('--bg-elevated', `rgba(255, 252, 245, ${elevatedOpacity})`);
      root.style.setProperty('--bg-chrome', `rgba(250, 246, 238, ${chromeOpacity})`);
      root.style.setProperty('--bg-chrome-elevated', `rgba(255, 252, 245, ${chromeElevatedOpacity})`);
      root.style.setProperty('--bg-drawer', `rgba(250, 246, 238, ${drawerOpacity})`);
      root.style.setProperty('--bg-drawer-elevated', `rgba(255, 252, 245, ${drawerElevatedOpacity})`);
      root.style.setProperty(
        '--text-halo',
        surfaceOpacity < 0.35
          ? '0 1px 4px rgba(255, 255, 255, 0.95), 0 0 8px rgba(255, 255, 255, 0.8)'
          : 'none'
      );
    }

    root.style.setProperty('--tablet-blur', surfaceOpacity <= 0.25 ? '0px' : '12px');
    root.style.setProperty('--chrome-blur', surfaceOpacity <= 0.2 ? '0px' : '12px');

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ theme, freezeTime, eraIndex, surfaceOpacity })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [theme, freezeTime, eraIndex, surfaceOpacity]);

  // Global hourly sync when Freeze Time is off
  useEffect(() => {
    if (freezeTime) return undefined;
    setEraIndex(getHourlyEraIndex());
    const interval = setInterval(() => {
      setEraIndex(getHourlyEraIndex());
    }, 15000);
    return () => clearInterval(interval);
  }, [freezeTime]);

  const setEraManually = useCallback((index) => {
    const clamped = Math.min(ERAS.length - 1, Math.max(0, Number(index)));
    setEraIndex(clamped);
    // Important UX: dragging slider automatically enables Freeze Time
    setFreezeTime(true);
  }, []);

  const setSurfaceOpacity = useCallback((value) => {
    const clamped = Math.min(1, Math.max(0, Number(value)));
    setSurfaceOpacityState(Number(clamped.toFixed(2)));
  }, []);

  const toggleFreezeTime = useCallback((nextValue) => {
    setFreezeTime((prev) => {
      const resolved = typeof nextValue === 'boolean' ? nextValue : !prev;
      if (!resolved) {
        setEraIndex(getHourlyEraIndex());
      }
      return resolved;
    });
  }, []);

  const currentEra = ERAS[eraIndex] || ERAS[0];

  return (
    <ThemeEraContext.Provider
      value={{
        theme,
        setTheme,
        surfaceOpacity,
        setSurfaceOpacity,
        freezeTime,
        toggleFreezeTime,
        eraIndex,
        setEraManually,
        currentEra,
        eras: ERAS,
      }}
    >
      {children}
    </ThemeEraContext.Provider>
  );
}

export function useThemeEra() {
  const ctx = useContext(ThemeEraContext);
  if (!ctx) throw new Error('useThemeEra must be used within ThemeEraProvider');
  return ctx;
}
