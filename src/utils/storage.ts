import type { PlaygroundId } from '../types';

export type ThemeMode = 'light' | 'dark';

export type AppRoute =
  | { kind: 'home' }
  | { kind: 'module'; moduleId: string; sectionId?: string }
  | { kind: 'rosetta'; entryId?: string; category?: string }
  | { kind: 'playgrounds'; playgroundId?: PlaygroundId };

const THEME_KEY = 'ios-android-bridge:theme';

export function loadTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', theme);
  }
}
