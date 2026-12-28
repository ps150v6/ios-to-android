import React from 'react';
import {
  CheckCircle2,
  FlaskConical,
  Home,
  Star,
  TableProperties,
  X,
} from 'lucide-react';
import type { PlaygroundId } from '../types';
import { ALL_MODULES, ROSETTA_ENTRIES, TRACKS } from '../data';
import type { AppRoute } from '../utils/storage';

interface SidebarProps {
  route: AppRoute;
  completedModules: string[];
  bookmarkedCount: number;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onNavigate: (route: AppRoute) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  route,
  completedModules,
  bookmarkedCount,
  isOpenMobile,
  onCloseMobile,
  onNavigate,
}) => {
  const completedSet = new Set(completedModules);
  const completedCount = ALL_MODULES.filter((m) => completedSet.has(m.id)).length;
  const pct =
    ALL_MODULES.length > 0 ? Math.round((completedCount / ALL_MODULES.length) * 100) : 0;

  const go = (next: AppRoute) => {
    onNavigate(next);
    onCloseMobile();
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpenMobile ? 'is-visible' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      <aside
        className={`sidebar ${isOpenMobile ? 'is-open' : ''}`}
        aria-label="Course navigation"
      >
        <div className="sidebar__top">
          <button
            type="button"
            className="sidebar__brand"
            onClick={() => go({ kind: 'home' })}
          >
            <span className="brand-mark" aria-hidden="true">
              <span className="brand-mark__ios" />
              <span className="brand-mark__android" />
            </span>
            <span className="sidebar__brand-text">
              <strong>iOS → Android</strong>
              <span>Bridge Handbook</span>
            </span>
          </button>

          <button
            type="button"
            className="icon-btn sidebar__close-mobile"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar__scroll">
          <nav className="sidebar__section" aria-label="Primary sections">
            <button
              type="button"
              className={`nav-item ${route.kind === 'home' ? 'is-active' : ''}`}
              onClick={() => go({ kind: 'home' })}
            >
              <Home size={15} />
              <span className="nav-item__label">Overview</span>
            </button>

            <button
              type="button"
              className={`nav-item ${route.kind === 'rosetta' ? 'is-active' : ''}`}
              onClick={() => go({ kind: 'rosetta' })}
            >
              <TableProperties size={15} />
              <span className="nav-item__label">Rosetta Stone</span>
              <span className="nav-item__badge">
                {bookmarkedCount > 0 ? (
                  <span className="nav-item__star">
                    <Star size={10} fill="currentColor" /> {bookmarkedCount}
                  </span>
                ) : (
                  ROSETTA_ENTRIES.length
                )}
              </span>
            </button>

            <button
              type="button"
              className={`nav-item ${route.kind === 'playgrounds' ? 'is-active' : ''}`}
              onClick={() =>
                go({
                  kind: 'playgrounds',
                  playgroundId: (route.kind === 'playgrounds'
                    ? route.playgroundId
                    : 'lifecycle') as PlaygroundId,
                })
              }
            >
              <FlaskConical size={15} />
              <span className="nav-item__label">Playgrounds</span>
              <span className="nav-item__badge">4</span>
            </button>
          </nav>

          <div className="sidebar__progress">
            <div className="sidebar__progress-head">
              <span>Curriculum progress</span>
              <strong>
                {completedCount}/{ALL_MODULES.length}
              </strong>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <nav className="sidebar__tracks" aria-label="Curriculum modules">
            {TRACKS.map((track) => {
              const mods = ALL_MODULES.filter((m) => m.track === track.id);
              if (mods.length === 0) return null;

              return (
                <div key={track.id} className="sidebar__track-group">
                  <div className="sidebar__track-title">{track.shortLabel}</div>
                  {mods.map((mod) => {
                    const isActive = route.kind === 'module' && route.moduleId === mod.id;
                    const isDone = completedSet.has(mod.id);

                    return (
                      <button
                        key={mod.id}
                        type="button"
                        className={`nav-module ${isActive ? 'is-active' : ''} ${
                          isDone ? 'is-completed' : ''
                        }`}
                        onClick={() => go({ kind: 'module', moduleId: mod.id })}
                        aria-current={isActive ? 'page' : undefined}
                      >
                        <span className="nav-module__num">
                          {isDone ? (
                            <CheckCircle2 size={14} className="nav-module__check" />
                          ) : (
                            String(mod.number).padStart(2, '0')
                          )}
                        </span>
                        <span className="nav-module__title">{mod.shortTitle}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
};
