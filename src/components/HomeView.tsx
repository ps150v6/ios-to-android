import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Clock,
  FlaskConical,
  TableProperties,
} from 'lucide-react';
import type { PlaygroundId } from '../types';
import { ALL_MODULES, PLAYGROUND_CATALOG, ROSETTA_ENTRIES, TRACKS } from '../data';

interface HomeViewProps {
  onNavigateModule: (moduleId: string) => void;
  onOpenRosetta: () => void;
  onOpenPlayground: (id: PlaygroundId) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigateModule,
  onOpenRosetta,
  onOpenPlayground,
}) => {
  const firstModule = ALL_MODULES[0];

  return (
    <div className="page-container page-container--wide">
      <section className="hero">
        <h1 className="hero__title">iOS → Android Bridge</h1>
        <p className="hero__subtitle">
          An interactive engineering handbook for mid-level iOS developers learning modern Android.
          Translate your SwiftUI and UIKit intuition directly into Kotlin, Jetpack Compose,
          Coroutines, and real-world View interop — without starting from scratch.
        </p>

        <div className="hero__actions">
          {firstModule && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => onNavigateModule(firstModule.id)}
            >
              <BookOpen size={16} />
              <span>Start Module 1: {firstModule.shortTitle}</span>
              <ArrowRight size={15} />
            </button>
          )}

          <button type="button" className="btn btn--secondary" onClick={onOpenRosetta}>
            <TableProperties size={16} />
            <span>Rosetta Stone ({ROSETTA_ENTRIES.length})</span>
          </button>

          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => onOpenPlayground('lifecycle')}
          >
            <FlaskConical size={16} />
            <span>Playgrounds (4)</span>
          </button>
        </div>
      </section>

      <section className="home-section" aria-labelledby="curriculum-heading">
        <div className="home-section__header">
          <h2 id="curriculum-heading" className="home-section__title">
            Curriculum Roadmap
          </h2>
          <p className="home-section__desc">
            Every module anchors Android concepts to their SwiftUI and UIKit equivalents with
            synchronized side-by-side code comparisons.
          </p>
        </div>

        <div className="tracks-stack">
          {TRACKS.map((track) => {
            const trackModules = ALL_MODULES.filter((m) => m.track === track.id);
            if (trackModules.length === 0) return null;

            return (
              <div key={track.id} className="track-block">
                <div className="track-block__head">
                  <div>
                    <h3 className="track-block__title">{track.label}</h3>
                    <p className="track-block__desc">{track.description}</p>
                  </div>
                  <span className="track-block__count">
                    {trackModules.length} {trackModules.length === 1 ? 'module' : 'modules'}
                  </span>
                </div>

                <div className="module-list">
                  {trackModules.map((mod) => (
                    <button
                      key={mod.id}
                      type="button"
                      className="module-row"
                      onClick={() => onNavigateModule(mod.id)}
                    >
                      <div className="module-row__num">
                        <span>{String(mod.number).padStart(2, '0')}</span>
                      </div>

                      <div className="module-row__main">
                        <div className="module-row__title">{mod.title}</div>
                        <div className="module-row__bridge">{mod.iosAnalogueSummary}</div>
                      </div>

                      <div className="module-row__meta">
                        <span className="module-row__time">
                          <Clock size={12} /> {mod.estimatedMinutes}m
                        </span>
                        <ArrowRight size={15} className="module-row__arrow" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="home-section" aria-labelledby="playgrounds-heading">
        <div className="home-section__header">
          <h2 id="playgrounds-heading" className="home-section__title">
            Interactive Playgrounds
          </h2>
          <p className="home-section__desc">
            Jump directly into any visual sandbox to experiment with Android runtime mechanics.
          </p>
        </div>

        <div className="playground-grid">
          {PLAYGROUND_CATALOG.map((pg, idx) => (
            <button
              key={pg.id}
              type="button"
              className="playground-card"
              onClick={() => onOpenPlayground(pg.id)}
            >
              <div className="playground-card__top">
                <span className="playground-card__idx">Lab 0{idx + 1}</span>
                <ArrowRight size={15} className="playground-card__arrow" />
              </div>
              <h3 className="playground-card__title">{pg.title}</h3>
              <p className="playground-card__desc">{pg.tagline}</p>
              <div className="playground-card__mapping">
                <span className="mapping-tag mapping-tag--ios">{pg.iosAnalogue}</span>
                <span className="mapping-sep" aria-hidden="true">
                  →
                </span>
                <span className="mapping-tag mapping-tag--android">{pg.androidConcept}</span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
