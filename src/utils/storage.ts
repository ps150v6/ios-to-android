import type { PlaygroundId } from '../types';

export type ThemeMode = 'light' | 'dark';

export type AppRoute =
  | { kind: 'home' }
  | { kind: 'module'; moduleId: string; sectionId?: string }
  | { kind: 'rosetta'; entryId?: string; category?: string }
  | { kind: 'playgrounds'; playgroundId?: PlaygroundId };

export interface UserProgress {
  completedModules: string[];
  bookmarkedRosetta: string[];
  /** Map of `${moduleId}::${questionId}` -> selected option index */
  checkInAnswers: Record<string, number>;
  lastRoute: AppRoute;
}

const PROGRESS_KEY = 'ios-android-bridge:progress:v1';
const THEME_KEY = 'ios-android-bridge:theme';

export const DEFAULT_PROGRESS: UserProgress = {
  completedModules: [],
  bookmarkedRosetta: [],
  checkInAnswers: {},
  lastRoute: { kind: 'home' },
};

function isValidRoute(value: unknown): value is AppRoute {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  if (r.kind === 'home') return true;
  if (r.kind === 'module' && typeof r.moduleId === 'string') return true;
  if (r.kind === 'rosetta') return true;
  if (r.kind === 'playgrounds') return true;
  return false;
}

function sanitizeProgress(raw: unknown): UserProgress {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PROGRESS };
  const obj = raw as Record<string, unknown>;

  const completedModules = Array.isArray(obj.completedModules)
    ? Array.from(new Set(obj.completedModules.filter((x): x is string => typeof x === 'string')))
    : [];

  const bookmarkedRosetta = Array.isArray(obj.bookmarkedRosetta)
    ? Array.from(new Set(obj.bookmarkedRosetta.filter((x): x is string => typeof x === 'string')))
    : [];

  const checkInAnswers: Record<string, number> = {};
  if (obj.checkInAnswers && typeof obj.checkInAnswers === 'object' && !Array.isArray(obj.checkInAnswers)) {
    for (const [k, v] of Object.entries(obj.checkInAnswers as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isInteger(v) && v >= 0) {
        checkInAnswers[k] = v;
      }
    }
  }

  const lastRoute: AppRoute = isValidRoute(obj.lastRoute) ? obj.lastRoute : { kind: 'home' };

  return {
    completedModules,
    bookmarkedRosetta,
    checkInAnswers,
    lastRoute,
  };
}

export function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    return sanitizeProgress(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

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

export function makeCheckInKey(moduleId: string, questionId: string): string {
  return `${moduleId}::${questionId}`;
}

export function exportProgressJson(progress: UserProgress): string {
  return JSON.stringify(
    {
      app: 'ios-android-bridge',
      version: 1,
      exportedAt: new Date().toISOString(),
      progress,
    },
    null,
    2
  );
}

export function importProgressJson(
  rawText: string
): { ok: true; data: UserProgress } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Please paste a valid exported progress file.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Expected a JSON object.' };
  }

  const obj = parsed as Record<string, unknown>;
  const candidate = obj.progress && typeof obj.progress === 'object' ? obj.progress : obj;
  const candidateObj = candidate as Record<string, unknown>;

  const hasKnownKey =
    'completedModules' in candidateObj ||
    'bookmarkedRosetta' in candidateObj ||
    'checkInAnswers' in candidateObj;

  if (!hasKnownKey) {
    return {
      ok: false,
      error: 'JSON does not contain progress fields (completedModules, bookmarkedRosetta, or checkInAnswers).',
    };
  }

  return { ok: true, data: sanitizeProgress(candidateObj) };
}
