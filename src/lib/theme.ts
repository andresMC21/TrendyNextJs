'use client';

import { useSyncExternalStore } from 'react';
import { THEME_KEY } from './themeScript';

export type Theme = 'light' | 'dark';
const EVENT = 'trendy:theme';

function storedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === 'dark' || value === 'light' ? value : null;
  } catch {
    return null;
  }
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.classList.toggle('night', theme === 'dark');
}

// El script del <head> (themeScript.ts) ya aplicó el tema antes de pintar. Aquí
// solo se escuchan los cambios: los de este hook y los de otras pestañas.
const subscribe = (listener: () => void) => {
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_KEY || event.key === null) {
      applyTheme(storedTheme() ?? 'light');
      listener();
    }
  };
  window.addEventListener(EVENT, listener);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener('storage', onStorage);
  };
};

const snapshot = (): Theme =>
  document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';

/** Tema actual y función para alternarlo. Solo para Client Components. */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, snapshot, () => 'light' as Theme);
  const toggle = () => {
    const next: Theme = snapshot() === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* El tema sigue funcionando durante esta sesión. */
    }
    window.dispatchEvent(new Event(EVENT));
  };
  return { theme, toggle };
}
