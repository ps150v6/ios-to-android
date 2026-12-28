import React, { useMemo, useState } from 'react';
import { Check, Copy, Columns2, Rows2, Info } from 'lucide-react';
import type { CodeAnnotation, CodeComparisonBlock } from '../types';
import {
  detectLanguage,
  highlightCodeLines,
  parseInlineSegments,
} from '../utils/syntaxHighlight';

interface CodeComparisonProps {
  block: CodeComparisonBlock;
}

type IosVariant = 'swiftUI' | 'uiKit';
type AndroidVariant = 'compose' | 'views';

function isLineInRange(lineNumber: number, range?: [number, number]): boolean {
  if (!range) return false;
  return lineNumber >= range[0] && lineNumber <= range[1];
}

function formatLineRange(range?: [number, number]): string | null {
  if (!range) return null;
  return range[0] === range[1] ? `L${range[0]}` : `L${range[0]}–${range[1]}`;
}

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

export const CodeComparison: React.FC<CodeComparisonProps> = ({ block }) => {
  const hasSwiftUI = Boolean(block.ios.swiftUI);
  const hasUIKit = Boolean(block.ios.uiKit);
  const hasCompose = Boolean(block.android.compose);
  const hasViews = Boolean(block.android.views);

  const primaryIosVariant: IosVariant = hasSwiftUI ? 'swiftUI' : 'uiKit';
  const primaryAndroidVariant: AndroidVariant = hasCompose ? 'compose' : 'views';

  const [iosVariant, setIosVariant] = useState<IosVariant>(primaryIosVariant);
  const [androidVariant, setAndroidVariant] = useState<AndroidVariant>(primaryAndroidVariant);
  const [pinnedAnnotationId, setPinnedAnnotationId] = useState<string | null>(
    block.annotations.length > 0 ? block.annotations[0].id : null
  );
  const [hoveredAnnotationId, setHoveredAnnotationId] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<'ios' | 'android'>('ios');
  const [mobileStacked, setMobileStacked] = useState(false);
  const [copiedSide, setCopiedSide] = useState<'ios' | 'android' | null>(null);

  const isIosPrimary = iosVariant === primaryIosVariant;
  const isAndroidPrimary = androidVariant === primaryAndroidVariant;
  const isAlternateTabActive = !isIosPrimary || !isAndroidPrimary;

  const primaryIosLabel = primaryIosVariant === 'swiftUI' ? 'SwiftUI' : 'UIKit';
  const primaryAndroidLabel = primaryAndroidVariant === 'compose' ? 'Compose' : 'Views';

  const activeIos =
    (iosVariant === 'swiftUI' ? block.ios.swiftUI : block.ios.uiKit) ??
    block.ios.swiftUI ??
    block.ios.uiKit;

  const activeAndroid =
    (androidVariant === 'compose' ? block.android.compose : block.android.views) ??
    block.android.compose ??
    block.android.views;

  const iosLines = useMemo(() => {
    if (!activeIos) return [];
    const lang = detectLanguage(activeIos.code, 'swift');
    return highlightCodeLines(activeIos.code.replace(/\n$/, ''), lang);
  }, [activeIos]);

  const androidLines = useMemo(() => {
    if (!activeAndroid) return [];
    const lang = detectLanguage(activeAndroid.code, 'kotlin');
    return highlightCodeLines(activeAndroid.code.replace(/\n$/, ''), lang);
  }, [activeAndroid]);

  const effectiveAnnotationId = hoveredAnnotationId ?? pinnedAnnotationId;
  const activeAnnotation: CodeAnnotation | undefined = block.annotations.find(
    (a) => a.id === effectiveAnnotationId
  );

  const handleCopy = async (side: 'ios' | 'android', text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSide(side);
      window.setTimeout(() => {
        setCopiedSide((prev) => (prev === side ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleAnnotationClick = (id: string) => {
    setPinnedAnnotationId((prev) => (prev === id ? null : id));
  };

  const renderCodePane = (
    side: 'ios' | 'android',
    snippet: { label?: string; filename?: string; code: string } | undefined,
    tokenizedLines: ReturnType<typeof highlightCodeLines>,
    highlightRange?: [number, number]
  ) => {
    if (!snippet) return null;
    const isIos = side === 'ios';
    const showIosToggle = isIos && hasSwiftUI && hasUIKit;
    const showAndroidToggle = !isIos && hasCompose && hasViews;

    const defaultLabel = isIos
      ? iosVariant === 'swiftUI'
        ? 'SwiftUI'
        : 'UIKit'
      : androidVariant === 'compose'
      ? 'Jetpack Compose'
      : 'Legacy Views';

    return (
      <div
        className={`code-pane code-pane--${side} ${
          !mobileStacked && mobileTab !== side ? 'code-pane--mobile-hidden' : ''
        }`}
      >
        <div className="code-pane__header">
          <div className="code-pane__identity">
            <span className={`platform-dot platform-dot--${side}`} aria-hidden="true" />
            <span className="code-pane__platform">{isIos ? 'iOS' : 'Android'}</span>
            <span className="code-pane__filename">
              {snippet.filename ?? snippet.label ?? defaultLabel}
            </span>
          </div>

          <div className="code-pane__controls">
            {showIosToggle && (
              <div className="segmented-mini" role="group" aria-label="iOS framework">
                <button
                  type="button"
                  className={`segmented-mini__btn ${iosVariant === 'swiftUI' ? 'is-active' : ''}`}
                  onClick={() => setIosVariant('swiftUI')}
                >
                  SwiftUI
                </button>
                <button
                  type="button"
                  className={`segmented-mini__btn ${iosVariant === 'uiKit' ? 'is-active' : ''}`}
                  onClick={() => setIosVariant('uiKit')}
                >
                  UIKit
                </button>
              </div>
            )}

            {showAndroidToggle && (
              <div className="segmented-mini" role="group" aria-label="Android UI toolkit">
                <button
                  type="button"
                  className={`segmented-mini__btn ${androidVariant === 'compose' ? 'is-active' : ''}`}
                  onClick={() => setAndroidVariant('compose')}
                >
                  Compose
                </button>
                <button
                  type="button"
                  className={`segmented-mini__btn ${androidVariant === 'views' ? 'is-active' : ''}`}
                  onClick={() => setAndroidVariant('views')}
                >
                  Views
                </button>
              </div>
            )}

            <button
              type="button"
              className="icon-btn icon-btn--subtle"
              onClick={() => handleCopy(side, snippet.code)}
              aria-label={`Copy ${isIos ? 'iOS' : 'Android'} code`}
              title="Copy code"
            >
              {copiedSide === side ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
        </div>

        <div className="code-pane__body" role="region" aria-label={`${isIos ? 'iOS' : 'Android'} code`}>
          <pre className="code-pre">
            <code>
              {tokenizedLines.map((tokens, idx) => {
                const lineNum = idx + 1;
                const highlighted = isLineInRange(lineNum, highlightRange);
                return (
                  <div
                    key={lineNum}
                    className={`code-line ${highlighted ? `code-line--highlighted-${side}` : ''}`}
                  >
                    <span className="code-line__num" aria-hidden="true">
                      {lineNum}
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
                );
              })}
            </code>
          </pre>
        </div>
      </div>
    );
  };

  return (
    <figure className="code-comparison">
      <div className="code-comparison__topbar">
        <div className="code-comparison__heading-wrap">
          <figcaption className="code-comparison__title">{block.title}</figcaption>
          {block.caption && (
            <p className="code-comparison__caption">{renderInlineText(block.caption)}</p>
          )}
        </div>

        <div className="code-comparison__mobile-controls">
          {!mobileStacked && (
            <div className="segmented-mobile" role="tablist" aria-label="Platform code view">
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === 'ios'}
                className={`segmented-mobile__btn segmented-mobile__btn--ios ${
                  mobileTab === 'ios' ? 'is-active' : ''
                }`}
                onClick={() => setMobileTab('ios')}
              >
                iOS
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === 'android'}
                className={`segmented-mobile__btn segmented-mobile__btn--android ${
                  mobileTab === 'android' ? 'is-active' : ''
                }`}
                onClick={() => setMobileTab('android')}
              >
                Android
              </button>
            </div>
          )}

          <button
            type="button"
            className={`stack-toggle-btn ${mobileStacked ? 'is-active' : ''}`}
            onClick={() => setMobileStacked((prev) => !prev)}
            title={mobileStacked ? 'Switch to tabbed view' : 'Stack both panes'}
          >
            {mobileStacked ? <Columns2 size={14} /> : <Rows2 size={14} />}
            <span>{mobileStacked ? 'Tabs' : 'Stack both'}</span>
          </button>
        </div>
      </div>

      <div
        className={`code-comparison__grid ${
          mobileStacked ? 'code-comparison__grid--mobile-stacked' : ''
        }`}
      >
        {renderCodePane(
          'ios',
          activeIos,
          iosLines,
          isIosPrimary ? activeAnnotation?.iosLines : undefined
        )}
        {renderCodePane(
          'android',
          activeAndroid,
          androidLines,
          isAndroidPrimary ? activeAnnotation?.androidLines : undefined
        )}
      </div>

      {block.annotations.length > 0 && (
        <div className="code-annotations">
          <div className="code-annotations__bar">
            <span className="code-annotations__label">Line-by-line mapping</span>
            <div className="code-annotations__chips" role="list">
              {block.annotations.map((ann, idx) => {
                const isPinned = pinnedAnnotationId === ann.id;
                const isActive = effectiveAnnotationId === ann.id;
                return (
                  <button
                    key={ann.id}
                    type="button"
                    className={`annotation-chip ${isActive ? 'is-active' : ''} ${
                      isPinned ? 'is-pinned' : ''
                    }`}
                    onMouseEnter={() => setHoveredAnnotationId(ann.id)}
                    onMouseLeave={() => setHoveredAnnotationId(null)}
                    onFocus={() => setHoveredAnnotationId(ann.id)}
                    onBlur={() => setHoveredAnnotationId(null)}
                    onClick={() => handleAnnotationClick(ann.id)}
                    aria-pressed={isPinned}
                  >
                    <span className="annotation-chip__num">{idx + 1}</span>
                    <span className="annotation-chip__title">{ann.title}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {isAlternateTabActive && (
            <div className="code-annotations__alt-note">
              <Info size={14} className="code-annotations__alt-icon" />
              <span>
                Line highlights map to {primaryIosLabel} ↔ {primaryAndroidLabel}.
              </span>
              <button
                type="button"
                className="code-annotations__reset-link"
                onClick={() => {
                  setIosVariant(primaryIosVariant);
                  setAndroidVariant(primaryAndroidVariant);
                }}
              >
                Switch back to highlight lines
              </button>
            </div>
          )}

          {activeAnnotation ? (
            <div className="code-annotations__detail">
              <div className="code-annotations__detail-head">
                <strong>{renderInlineText(activeAnnotation.title)}</strong>
                <div className="code-annotations__ranges">
                  {formatLineRange(activeAnnotation.iosLines) && (
                    <span className="line-badge line-badge--ios">
                      {primaryIosLabel} {formatLineRange(activeAnnotation.iosLines)}
                    </span>
                  )}
                  {formatLineRange(activeAnnotation.androidLines) && (
                    <span className="line-badge line-badge--android">
                      {primaryAndroidLabel} {formatLineRange(activeAnnotation.androidLines)}
                    </span>
                  )}
                </div>
              </div>
              <p className="code-annotations__explanation">
                {renderInlineText(activeAnnotation.explanation)}
              </p>
            </div>
          ) : (
            <div className="code-annotations__hint">
              Hover or click any callout chip above to highlight corresponding iOS and Android lines.
            </div>
          )}
        </div>
      )}
    </figure>
  );
};
