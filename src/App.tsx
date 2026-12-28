import React, { useCallback, useEffect, useState } from 'react';
import type { PlaygroundId } from './types';
import { ALL_MODULES, PLAYGROUND_CATALOG, getModuleById } from './data';
import { loadTheme, saveTheme, type AppRoute, type ThemeMode } from './utils/storage';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { ModuleView } from './components/ModuleView';
import { RosettaStone } from './components/RosettaStone';
import { PlaygroundsView } from './components/PlaygroundHost';
import { CommandPalette } from './components/CommandPalette';

const VALID_PLAYGROUNDS = new Set<PlaygroundId>(PLAYGROUND_CATALOG.map((p) => p.id));

function parseHashRoute(hash: string): AppRoute | null {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned) return null;

  const parts = cleaned.split('/').map((p) => decodeURIComponent(p));
  if (parts[0] === 'home') return { kind: 'home' };
  if (parts[0] === 'rosetta') {
    return { kind: 'rosetta', entryId: parts[1] || undefined };
  }
  if (parts[0] === 'playgrounds') {
    const maybeId = parts[1] as PlaygroundId | undefined;
    return {
      kind: 'playgrounds',
      playgroundId: maybeId && VALID_PLAYGROUNDS.has(maybeId) ? maybeId : 'lifecycle',
    };
  }
  if (parts[0] === 'module' && parts[1]) {
    if (getModuleById(parts[1])) {
      return { kind: 'module', moduleId: parts[1], sectionId: parts[2] || undefined };
    }
  }
  return null;
}

function routeToHash(route: AppRoute): string {
  switch (route.kind) {
    case 'home':
      return '#/home';
    case 'rosetta':
      return route.entryId ? `#/rosetta/${encodeURIComponent(route.entryId)}` : '#/rosetta';
    case 'playgrounds':
      return `#/playgrounds/${encodeURIComponent(route.playgroundId ?? 'lifecycle')}`;
    case 'module':
      return route.sectionId
        ? `#/module/${encodeURIComponent(route.moduleId)}/${encodeURIComponent(route.sectionId)}`
        : `#/module/${encodeURIComponent(route.moduleId)}`;
  }
}

export const App: React.FC = () => {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [route, setRoute] = useState<AppRoute>(() => {
    const fromHash = parseHashRoute(window.location.hash);
    return fromHash ?? { kind: 'home' };
  });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cmdPaletteOpen, setCmdPaletteOpen] = useState(false);

  // Sync theme to document root
  useEffect(() => {
    saveTheme(theme);
  }, [theme]);

  // Sync hash changes (browser back/forward)
  useEffect(() => {
    const onHashChange = () => {
      if (!window.location.hash || window.location.hash === '#' || window.location.hash === '#/') {
        setRoute({ kind: 'home' });
        return;
      }
      const parsed = parseHashRoute(window.location.hash);
      if (parsed) {
        setRoute(parsed);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Scroll to top whenever active route/module changes (unless jumping to a specific anchor)
  const routeScrollKey =
    route.kind === 'module'
      ? `module:${route.moduleId}:${route.sectionId ?? ''}`
      : route.kind === 'playgrounds'
      ? `playgrounds:${route.playgroundId ?? ''}`
      : route.kind === 'rosetta'
      ? `rosetta:${route.entryId ?? ''}`
      : 'home';

  useEffect(() => {
    const hasAnchor =
      (route.kind === 'module' && Boolean(route.sectionId)) ||
      (route.kind === 'rosetta' && Boolean(route.entryId));
    if (!hasAnchor) {
      window.scrollTo(0, 0);
    }
  }, [routeScrollKey, route]);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    const targetHash = routeToHash(next);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    const hasAnchor =
      (next.kind === 'module' && Boolean(next.sectionId)) ||
      (next.kind === 'rosetta' && Boolean(next.entryId));
    if (!hasAnchor) {
      window.scrollTo(0, 0);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const activeModule =
    route.kind === 'module' ? getModuleById(route.moduleId) ?? ALL_MODULES[0] : null;

  return (
    <div className="app-shell">
      <Sidebar
        route={route}
        isOpenMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onNavigate={navigate}
      />

      <div className="app-main">
        <Header
          route={route}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenCommandPalette={() => setCmdPaletteOpen(true)}
        />

        <main className="app-content">
          {route.kind === 'home' && (
            <HomeView
              onNavigateModule={(moduleId) => navigate({ kind: 'module', moduleId })}
              onOpenRosetta={() => navigate({ kind: 'rosetta' })}
              onOpenPlayground={(playgroundId) => navigate({ kind: 'playgrounds', playgroundId })}
            />
          )}

          {route.kind === 'module' && activeModule && (
            <ModuleView
              module={activeModule}
              initialSectionId={route.sectionId}
              onNavigateModule={(moduleId, sectionId) =>
                navigate({ kind: 'module', moduleId, sectionId })
              }
              onOpenPlayground={(playgroundId) => navigate({ kind: 'playgrounds', playgroundId })}
            />
          )}

          {route.kind === 'rosetta' && (
            <RosettaStone
              onNavigateModule={(moduleId) => navigate({ kind: 'module', moduleId })}
              initialEntryId={route.entryId}
              initialCategory={route.category}
            />
          )}

          {route.kind === 'playgrounds' && (
            <PlaygroundsView
              activePlaygroundId={route.playgroundId ?? 'lifecycle'}
              onSelectPlayground={(playgroundId) => navigate({ kind: 'playgrounds', playgroundId })}
              onNavigateModule={(moduleId) => navigate({ kind: 'module', moduleId })}
            />
          )}
        </main>
      </div>

      <CommandPalette
        isOpen={cmdPaletteOpen}
        onClose={() => setCmdPaletteOpen(false)}
        onNavigate={navigate}
      />
    </div>
  );
};
