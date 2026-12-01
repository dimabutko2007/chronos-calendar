import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ERAS, getHourlyEraIndex } from '../config/eras';

const STORAGE_KEY = 'chronos_time_machine';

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
  const [eraIndex, setEraIndex] = useState(() => {
    if (stored?.freezeTime && typeof stored?.eraIndex === 'number') {
      return Math.min(ERAS.length - 1, Math.max(0, stored.eraIndex));
    }
    return getHourlyEraIndex();
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ theme, freezeTime, eraIndex })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [theme, freezeTime, eraIndex]);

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
