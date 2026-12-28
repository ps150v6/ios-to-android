import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FlaskConical,
  Star,
  TableProperties,
} from 'lucide-react';
import type { PlaygroundId } from '../types';
import { ALL_MODULES, PLAYGROUND_CATALOG, ROSETTA_ENTRIES, TRACKS } from '../data';
import { makeCheckInKey, type UserProgress } from '../utils/storage';

interface HomeViewProps {
  progress: UserProgress;
  onNavigateModule: (moduleId: string) => void;
  onOpenRosetta: () => void;
  onOpenPlayground: (id: PlaygroundId) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  progress,
  onNavigateModule,
  onOpenRosetta,
  onOpenPlayground,
}) => {
  const completedSet = new Set(progress.completedModules);
  const completedCount = ALL_MODULES.filter((m) => completedSet.has(m.id)).length;
  const totalMinutes = ALL_MODULES.reduce((acc, m) => acc + m.estimatedMinutes, 0);

  const nextUnreadModule =
    ALL_MODULES.find((m) => !completedSet.has(m.id)) ?? ALL_MODULES[0];

  const totalQuestions = ALL_MODULES.reduce((acc, m) => acc + m.checkIn.length, 0);
  const totalCorrect = ALL_MODULES.reduce((acc, m) => {
    const modCorrect = m.checkIn.filter(
      (q) => progress.checkInAnswers[makeCheckInKey(m.id, q.id)] === q.correctIndex
    ).length;
    return acc + modCorrect;
  }, 0);

  const progressPct =
    ALL_MODULES.length > 0 ? Math.round((completedCount / ALL_MODULES.length) * 100) : 0;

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
          {nextUnreadModule && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => onNavigateModule(nextUnreadModule.id)}
            >
              <BookOpen size={16} />
              <span>
                {completedCount === 0
                  ? `Start Module 1: ${nextUnreadModule.shortTitle}`
                  : completedCount === ALL_MODULES.length
                  ? `Review Module 1: ${ALL_MODULES[0].shortTitle}`
                  : `Continue Module ${nextUnreadModule.number}: ${nextUnreadModule.shortTitle}`}
              </span>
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

        <div className="hero-stats">
          <div className="hero-stat">
            <div className="hero-stat__value">
              {completedCount} / {ALL_MODULES.length}
            </div>
            <div className="hero-stat__label">Modules completed</div>
            <div className="progress-track" aria-hidden="true">
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>

          <div className="hero-stat">
            <div className="hero-stat__value">
              {totalCorrect} / {totalQuestions}
            </div>
            <div className="hero-stat__label">Check-ins mastered</div>
          </div>

          <div className="hero-stat">
            <div className="hero-stat__value">
              <Star size={15} className="inline-icon" /> {progress.bookmarkedRosetta.length}
            </div>
            <div className="hero-stat__label">Rosetta bookmarks</div>
          </div>

          <div className="hero-stat">
            <div className="hero-stat__value">~{totalMinutes} min</div>
            <div className="hero-stat__label">Full curriculum read</div>
          </div>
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
            const trackCompleted = trackModules.filter((m) => completedSet.has(m.id)).length;

            return (
              <div key={track.id} className="track-block">
                <div className="track-block__head">
                  <div>
                    <h3 className="track-block__title">{track.label}</h3>
                    <p className="track-block__desc">{track.description}</p>
                  </div>
                  <span className="track-block__count">
                    {trackCompleted}/{trackModules.length} done
                  </span>
                </div>

                <div className="module-list">
                  {trackModules.map((mod) => {
                    const isDone = completedSet.has(mod.id);
                    const modCorrect = mod.checkIn.filter(
                      (q) => progress.checkInAnswers[makeCheckInKey(mod.id, q.id)] === q.correctIndex
                    ).length;

                    return (
                      <button
                        key={mod.id}
                        type="button"
                        className={`module-row ${isDone ? 'is-completed' : ''}`}
                        onClick={() => onNavigateModule(mod.id)}
                      >
                        <div className="module-row__num">
                          {isDone ? (
                            <CheckCircle2 size={18} className="module-row__check" />
                          ) : (
                            <span>{String(mod.number).padStart(2, '0')}</span>
                          )}
                        </div>

                        <div className="module-row__main">
                          <div className="module-row__title">{mod.title}</div>
                          <div className="module-row__bridge">{mod.iosAnalogueSummary}</div>
                        </div>

                        <div className="module-row__meta">
                          {modCorrect > 0 && (
                            <span className="module-row__quiz">
                              {modCorrect}/{mod.checkIn.length} quiz
                            </span>
                          )}
                          <span className="module-row__time">
                            <Clock size={12} /> {mod.estimatedMinutes}m
                          </span>
                          <ArrowRight size={15} className="module-row__arrow" />
                        </div>
                      </button>
                    );
                  })}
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
