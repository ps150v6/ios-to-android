import React from 'react';
import { Menu, Moon, Search, Sun } from 'lucide-react';
import { PLAYGROUND_CATALOG, getModuleById, TRACKS } from '../data';
import type { AppRoute, ThemeMode } from '../utils/storage';

interface HeaderProps {
  route: AppRoute;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
  onOpenCommandPalette: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  route,
  theme,
  onToggleTheme,
  onOpenMobileMenu,
  onOpenCommandPalette,
}) => {
  const getBreadcrumb = (): { section: string; detail?: string } => {
    switch (route.kind) {
      case 'home':
        return { section: 'Overview' };
      case 'rosetta':
        return { section: 'Rosetta Stone', detail: 'SwiftUI & UIKit → Compose & Views' };
      case 'playgrounds': {
        const pg = PLAYGROUND_CATALOG.find((p) => p.id === route.playgroundId);
        return { section: 'Playgrounds', detail: pg?.shortTitle };
      }
      case 'module': {
        const mod = getModuleById(route.moduleId);
        if (!mod) return { section: 'Curriculum' };
        const track = TRACKS.find((t) => t.id === mod.track);
        return {
          section: track?.shortLabel ?? 'Module',
          detail: `${String(mod.number).padStart(2, '0')}. ${mod.shortTitle}`,
        };
      }
    }
  };

  const crumb = getBreadcrumb();

  return (
    <header className="top-header">
      <div className="top-header__left">
        <button
          type="button"
          className="icon-btn top-header__menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>

        <div className="breadcrumb" aria-label="Current location">
          <span className="breadcrumb__section">{crumb.section}</span>
          {crumb.detail && (
            <>
              <span className="breadcrumb__sep" aria-hidden="true">
                /
              </span>
              <span className="breadcrumb__detail">{crumb.detail}</span>
            </>
          )}
        </div>
      </div>

      <div className="top-header__right">
        <button
          type="button"
          className="search-trigger"
          onClick={onOpenCommandPalette}
          aria-label="Open quick search (Command+K)"
        >
          <Search size={14} />
          <span className="search-trigger__placeholder">Search handbook...</span>
          <kbd className="search-trigger__kbd">⌘K</kbd>
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
};
