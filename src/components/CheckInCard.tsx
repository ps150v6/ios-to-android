import React from 'react';
import { CheckCircle2, CircleX, RotateCcw, HelpCircle } from 'lucide-react';
import type { CheckInQuestion } from '../types';
import { highlightCodeLines, parseInlineSegments } from '../utils/syntaxHighlight';
import { makeCheckInKey } from '../utils/storage';

interface CheckInCardProps {
  moduleId: string;
  questions: CheckInQuestion[];
  savedAnswers: Record<string, number>;
  onSelectAnswer: (questionId: string, optionIndex: number) => void;
  onResetAnswers: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E'];

function renderInlineText(text: string): React.ReactNode {
  return parseInlineSegments(text).map((seg, idx) => {
    if (seg.kind === 'code') {
      return (
        <code key={idx} className="inline-code">
          {seg.text}
        </code>
      );
    }
    if (seg.kind === 'bold') {
      return <strong key={idx}>{seg.text}</strong>;
    }
    return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
  });
}

export const CheckInCard: React.FC<CheckInCardProps> = ({
  moduleId,
  questions,
  savedAnswers,
  onSelectAnswer,
  onResetAnswers,
}) => {
  if (questions.length === 0) return null;

  const answeredCount = questions.filter(
    (q) => savedAnswers[makeCheckInKey(moduleId, q.id)] !== undefined
  ).length;

  const correctCount = questions.filter(
    (q) => savedAnswers[makeCheckInKey(moduleId, q.id)] === q.correctIndex
  ).length;

  return (
    <section className="checkin-section" id="section-checkin" aria-labelledby="checkin-heading">
      <div className="checkin-header">
        <div className="checkin-header__left">
          <HelpCircle size={18} className="checkin-header__icon" />
          <div>
            <h2 id="checkin-heading" className="checkin-header__title">
              Knowledge Check-In
            </h2>
            <p className="checkin-header__subtitle">
              Verify your mental model before moving to the next module.
            </p>
          </div>
        </div>

        <div className="checkin-header__right">
          <span className="checkin-score">
            {answeredCount === 0
              ? `${questions.length} questions`
              : `${correctCount}/${questions.length} correct`}
          </span>
          {answeredCount > 0 && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={onResetAnswers}>
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      <div className="checkin-list">
        {questions.map((question, qIndex) => {
          const key = makeCheckInKey(moduleId, question.id);
          const selected = savedAnswers[key];
          const isAnswered = selected !== undefined;
          const isCorrect = selected === question.correctIndex;

          const snippetLines = question.codeSnippet
            ? highlightCodeLines(
                question.codeSnippet.code.replace(/\n$/, ''),
                question.codeSnippet.language
              )
            : null;

          return (
            <div key={question.id} className="checkin-question">
              <div className="checkin-question__prompt">
                <span className="checkin-question__num">Q{qIndex + 1}</span>
                <p>{renderInlineText(question.prompt)}</p>
              </div>

              {question.codeSnippet && snippetLines && (
                <div className="checkin-snippet">
                  <div className="checkin-snippet__lang">
                    {question.codeSnippet.language === 'swift' ? 'Swift' : 'Kotlin'}
                  </div>
                  <pre className="code-pre code-pre--compact">
                    <code>
                      {snippetLines.map((tokens, idx) => (
                        <div key={idx} className="code-line">
                          <span className="code-line__num" aria-hidden="true">
                            {idx + 1}
                          </span>
                          <span className="code-line__content">
                            {tokens.length === 0
                              ? '\u00A0'
                              : tokens.map((tok, tIdx) => (
                                  <span key={tIdx} className={`tok tok--${tok.type}`}>
                                    {tok.text}
                                  </span>
                                ))}
                          </span>
                        </div>
                      ))}
                    </code>
                  </pre>
                </div>
              )}

              <div className="checkin-options" role="radiogroup" aria-label={`Question ${qIndex + 1}`}>
                {question.options.map((option, optIdx) => {
                  const isThisSelected = selected === optIdx;
                  const isThisCorrect = optIdx === question.correctIndex;
                  let stateClass = '';
                  if (isAnswered) {
                    if (isThisCorrect) stateClass = 'is-correct';
                    else if (isThisSelected && !isThisCorrect) stateClass = 'is-wrong';
                    else stateClass = 'is-dimmed';
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      role="radio"
                      aria-checked={isThisSelected}
                      className={`checkin-option ${stateClass} ${isThisSelected ? 'is-selected' : ''}`}
                      onClick={() => onSelectAnswer(question.id, optIdx)}
                    >
                      <span className="checkin-option__letter">
                        {OPTION_LETTERS[optIdx] ?? optIdx + 1}
                      </span>
                      <span className="checkin-option__text">{renderInlineText(option)}</span>
                      {isAnswered && isThisCorrect && (
                        <CheckCircle2 size={16} className="checkin-option__status-icon is-correct" />
                      )}
                      {isAnswered && isThisSelected && !isThisCorrect && (
                        <CircleX size={16} className="checkin-option__status-icon is-wrong" />
                      )}
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div
                  className={`checkin-explanation ${
                    isCorrect ? 'checkin-explanation--correct' : 'checkin-explanation--review'
                  }`}
                >
                  <strong>{isCorrect ? 'Spot on.' : 'Not quite — here is why:'}</strong>{' '}
                  {renderInlineText(question.explanation)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
