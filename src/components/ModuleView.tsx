import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Brain,
  CheckCircle2,
  Circle,
  Clock,
  GitBranch,
  Lightbulb,
} from 'lucide-react';
import type { CalloutBlock, LessonModule, PlaygroundId } from '../types';
import { TRACKS, getAdjacentModules } from '../data';
import { makeCheckInKey } from '../utils/storage';
import { CodeComparison } from './CodeComparison';
import { CheckInCard } from './CheckInCard';
import { PlaygroundHost } from './PlaygroundHost';

interface ModuleViewProps {
  module: LessonModule;
  initialSectionId?: string;
  isCompleted: boolean;
  onToggleComplete: (moduleId: string) => void;
  checkInAnswers: Record<string, number>;
  onSelectCheckInAnswer: (moduleId: string, questionId: string, optionIndex: number) => void;
  onResetCheckIn: (moduleId: string) => void;
  onNavigateModule: (moduleId: string, sectionId?: string) => void;
  onOpenPlayground: (playgroundId: PlaygroundId) => void;
}

/**
 * Safely renders inline `code` and **bold** formatting inside lesson prose, quizzes, and reference text.
 */
export function renderInlineRichText(text: string): React.ReactNode {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={idx} className="inline-code">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderCalloutIcon(kind: CalloutBlock['kind']) {
  switch (kind) {
    case 'gotcha':
      return <AlertTriangle size={16} />;
    case 'mental-model':
      return <Brain size={16} />;
    case 'pro-tip':
      return <Lightbulb size={16} />;
    case 'migration':
      return <GitBranch size={16} />;
  }
}

function calloutKindLabel(kind: CalloutBlock['kind']): string {
  switch (kind) {
    case 'gotcha':
      return 'Gotcha';
    case 'mental-model':
      return 'Mental Model';
    case 'pro-tip':
      return 'Pro Tip';
    case 'migration':
      return 'Migration Path';
  }
}

export const ModuleView: React.FC<ModuleViewProps> = ({
  module,
  initialSectionId,
  isCompleted,
  onToggleComplete,
  checkInAnswers,
  onSelectCheckInAnswer,
  onResetCheckIn,
  onNavigateModule,
  onOpenPlayground,
}) => {
  const [activeSectionId, setActiveSectionId] = useState<string>(
    module.sections[0]?.id ?? ''
  );

  const trackMeta = TRACKS.find((t) => t.id === module.track);
  const { prev, next } = getAdjacentModules(module.id);

  // Scroll to specific section when navigated from command palette or TOC
  useEffect(() => {
    if (initialSectionId) {
      const target = document.getElementById(`sec-${initialSectionId}`);
      if (target) {
        window.setTimeout(() => {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 50);
        setActiveSectionId(initialSectionId);
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    setActiveSectionId(module.sections[0]?.id ?? '');
  }, [module.id, initialSectionId, module.sections]);

  // Observe visible sections for "On this page" TOC highlighting
  useEffect(() => {
    const ids = [...module.sections.map((s) => `sec-${s.id}`), 'section-checkin'];
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          const domId = visible[0].target.id;
          setActiveSectionId(domId === 'section-checkin' ? 'checkin' : domId.replace(/^sec-/, ''));
        }
      },
      { rootMargin: '-80px 0px -65% 0px', threshold: 0 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [module.id, module.sections]);

  const answeredCheckIns = module.checkIn.filter(
    (q) => checkInAnswers[makeCheckInKey(module.id, q.id)] !== undefined
  ).length;
  const correctCheckIns = module.checkIn.filter(
    (q) => checkInAnswers[makeCheckInKey(module.id, q.id)] === q.correctIndex
  ).length;

  const scrollToDomId = (domId: string, secKey: string) => {
    const el = document.getElementById(domId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveSectionId(secKey);
    }
  };

  return (
    <div className="module-layout">
      <article className="module-article">
        <header className="module-header">
          <div className="module-meta-row">
            <span className="module-track-label">
              {trackMeta?.shortLabel ?? module.track} · Module {String(module.number).padStart(2, '0')}
            </span>
            <span className="module-meta-dot" aria-hidden="true">
              ·
            </span>
            <span className="module-read-time">
              <Clock size={13} />
              {module.estimatedMinutes} min read
            </span>
            {answeredCheckIns > 0 && (
              <>
                <span className="module-meta-dot" aria-hidden="true">
                  ·
                </span>
                <span className="module-quiz-stat">
                  Check-in {correctCheckIns}/{module.checkIn.length}
                </span>
              </>
            )}
          </div>

          <h1 className="module-title">{module.title}</h1>
          <p className="module-subtitle">{module.subtitle}</p>

          <div className="module-anchor-strip">
            <div className="module-anchor-strip__label">iOS Mental Model Bridge</div>
            <div className="module-anchor-strip__text">
              {renderInlineRichText(module.iosAnalogueSummary)}
            </div>
          </div>

          {module.keyTakeaways.length > 0 && (
            <div className="module-takeaways">
              <div className="module-takeaways__title">What you will master</div>
              <ul className="module-takeaways__list">
                {module.keyTakeaways.map((item, idx) => (
                  <li key={idx}>{renderInlineRichText(item)}</li>
                ))}
              </ul>
            </div>
          )}
        </header>

        <div className="module-sections">
          {module.sections.map((section) => (
            <section
              key={section.id}
              id={`sec-${section.id}`}
              className="lesson-section"
              aria-labelledby={`heading-${section.id}`}
            >
              <h2 id={`heading-${section.id}`} className="lesson-section__heading">
                {section.heading}
              </h2>

              {section.paragraphs.map((para, pIdx) => (
                <p key={pIdx} className="lesson-paragraph">
                  {renderInlineRichText(para)}
                </p>
              ))}

              {section.bulletPoints && section.bulletPoints.length > 0 && (
                <ul className="lesson-bullets">
                  {section.bulletPoints.map((bp, bIdx) => (
                    <li key={bIdx}>
                      <strong className="lesson-bullets__label">
                        {renderInlineRichText(bp.label)}:
                      </strong>{' '}
                      <span>{renderInlineRichText(bp.detail)}</span>
                    </li>
                  ))}
                </ul>
              )}

              {section.callout && (
                <aside className={`callout callout--${section.callout.kind}`}>
                  <div className="callout__header">
                    <span className="callout__icon" aria-hidden="true">
                      {renderCalloutIcon(section.callout.kind)}
                    </span>
                    <span className="callout__kind">{calloutKindLabel(section.callout.kind)}</span>
                    <span className="callout__sep" aria-hidden="true">
                      —
                    </span>
                    <strong className="callout__title">
                      {renderInlineRichText(section.callout.title)}
                    </strong>
                  </div>
                  <p className="callout__body">{renderInlineRichText(section.callout.body)}</p>
                </aside>
              )}

              {section.comparison && <CodeComparison block={section.comparison} />}

              {section.playgroundId && (
                <PlaygroundHost
                  playgroundId={section.playgroundId}
                  onOpenStandalone={onOpenPlayground}
                />
              )}
            </section>
          ))}
        </div>

        <CheckInCard
          moduleId={module.id}
          questions={module.checkIn}
          savedAnswers={checkInAnswers}
          onSelectAnswer={(qId, optIdx) => onSelectCheckInAnswer(module.id, qId, optIdx)}
          onResetAnswers={() => onResetCheckIn(module.id)}
        />

        <div className={`module-complete-bar ${isCompleted ? 'is-completed' : ''}`}>
          <div>
            <div className="module-complete-bar__title">
              {isCompleted
                ? `Module ${module.number} completed`
                : `Finished reading Module ${module.number}?`}
            </div>
            <p className="module-complete-bar__sub">
              {isCompleted
                ? 'Tracked in your local progress. You can toggle this anytime.'
                : 'Mark this module complete to track your progress across all tracks.'}
            </p>
          </div>
          <button
            type="button"
            className={`btn ${isCompleted ? 'btn--completed' : 'btn--primary'}`}
            onClick={() => onToggleComplete(module.id)}
          >
            {isCompleted ? <CheckCircle2 size={16} /> : <Circle size={16} />}
            <span>{isCompleted ? 'Completed' : 'Mark as completed'}</span>
          </button>
        </div>

        <nav className="module-pager" aria-label="Module pagination">
          {prev ? (
            <button
              type="button"
              className="pager-card pager-card--prev"
              onClick={() => onNavigateModule(prev.id)}
            >
              <span className="pager-card__dir">
                <ArrowLeft size={14} /> Previous
              </span>
              <span className="pager-card__title">
                {String(prev.number).padStart(2, '0')}. {prev.shortTitle}
              </span>
            </button>
          ) : (
            <div />
          )}

          {next ? (
            <button
              type="button"
              className="pager-card pager-card--next"
              onClick={() => onNavigateModule(next.id)}
            >
              <span className="pager-card__dir">
                Next <ArrowRight size={14} />
              </span>
              <span className="pager-card__title">
                {String(next.number).padStart(2, '0')}. {next.shortTitle}
              </span>
            </button>
          ) : (
            <div />
          )}
        </nav>
      </article>

      <aside className="module-toc" aria-label="On this page">
        <div className="module-toc__inner">
          <div className="module-toc__heading">On this page</div>
          <ul className="module-toc__list">
            {module.sections.map((section) => (
              <li key={section.id}>
                <button
                  type="button"
                  className={`module-toc__link ${activeSectionId === section.id ? 'is-active' : ''}`}
                  onClick={() => scrollToDomId(`sec-${section.id}`, section.id)}
                >
                  {section.heading}
                </button>
              </li>
            ))}
            {module.checkIn.length > 0 && (
              <li>
                <button
                  type="button"
                  className={`module-toc__link ${activeSectionId === 'checkin' ? 'is-active' : ''}`}
                  onClick={() => scrollToDomId('section-checkin', 'checkin')}
                >
                  Knowledge Check-In
                </button>
              </li>
            )}
          </ul>

          <div className="module-toc__actions">
            <button
              type="button"
              className={`toc-complete-btn ${isCompleted ? 'is-completed' : ''}`}
              onClick={() => onToggleComplete(module.id)}
            >
              {isCompleted ? <CheckCircle2 size={14} /> : <Circle size={14} />}
              <span>{isCompleted ? 'Completed' : 'Mark complete'}</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
