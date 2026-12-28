import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Search,
  Star,
  X,
} from 'lucide-react';
import type { RosettaCategory, RosettaEntry } from '../types';
import { ALL_MODULES, ROSETTA_CATEGORIES, ROSETTA_ENTRIES } from '../data';
import { highlightCodeLines, parseInlineSegments } from '../utils/syntaxHighlight';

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

interface RosettaStoneProps {
  bookmarkedIds: string[];
  onToggleBookmark: (entryId: string) => void;
  onNavigateModule: (moduleId: string) => void;
  initialEntryId?: string;
  initialCategory?: string;
}

export const RosettaStone: React.FC<RosettaStoneProps> = ({
  bookmarkedIds,
  onToggleBookmark,
  onNavigateModule,
  initialEntryId,
  initialCategory,
}) => {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<RosettaCategory | 'All' | 'Bookmarked'>(
    (initialCategory as RosettaCategory) || 'All'
  );
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() =>
    initialEntryId ? { [initialEntryId]: true } : {}
  );

  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (initialEntryId) {
      setExpandedIds((prev) => ({ ...prev, [initialEntryId]: true }));
      setSelectedCategory('All');
      setQuery('');
      window.setTimeout(() => {
        rowRefs.current[initialEntryId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    }
  }, [initialEntryId]);

  const moduleLookup = useMemo(() => {
    const map = new Map<string, { number: number; shortTitle: string }>();
    for (const m of ALL_MODULES) {
      map.set(m.id, { number: m.number, shortTitle: m.shortTitle });
    }
    return map;
  }, []);

  const bookmarkSet = useMemo(() => new Set(bookmarkedIds), [bookmarkedIds]);

  const availableCategories = useMemo(() => {
    const present = new Set(ROSETTA_ENTRIES.map((e) => e.category));
    return ROSETTA_CATEGORIES.filter((c) => present.has(c));
  }, []);

  const filteredEntries = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return ROSETTA_ENTRIES.filter((entry) => {
      if (selectedCategory === 'Bookmarked' && !bookmarkSet.has(entry.id)) {
        return false;
      }
      if (
        selectedCategory !== 'All' &&
        selectedCategory !== 'Bookmarked' &&
        entry.category !== selectedCategory
      ) {
        return false;
      }
      if (!trimmed) return true;
      const haystack = [
        entry.concept,
        entry.category,
        entry.iosSwiftUI,
        entry.iosUIKit,
        entry.androidCompose,
        entry.androidViews,
        entry.summary,
        entry.gotcha,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(trimmed);
    });
  }, [query, selectedCategory, bookmarkSet]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderMiniCode = (entry: RosettaEntry) => {
    if (!entry.miniCode) return null;
    const swiftLines = highlightCodeLines(entry.miniCode.swift.replace(/\n$/, ''), 'swift');
    const kotlinLines = highlightCodeLines(entry.miniCode.kotlin.replace(/\n$/, ''), 'kotlin');

    return (
      <div className="rosetta-mini-grid">
        <div className="rosetta-mini-pane rosetta-mini-pane--ios">
          <div className="rosetta-mini-pane__label">
            <span className="platform-dot platform-dot--ios" aria-hidden="true" />
            Swift / iOS
          </div>
          <pre className="code-pre code-pre--compact">
            <code>
              {swiftLines.map((tokens, idx) => (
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

        <div className="rosetta-mini-pane rosetta-mini-pane--android">
          <div className="rosetta-mini-pane__label">
            <span className="platform-dot platform-dot--android" aria-hidden="true" />
            Kotlin / Android
          </div>
          <pre className="code-pre code-pre--compact">
            <code>
              {kotlinLines.map((tokens, idx) => (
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
      </div>
    );
  };

  return (
    <div className="page-container page-container--wide">
      <header className="page-header">
        <h1 className="page-title">Rosetta Stone</h1>
        <p className="page-subtitle">
          Fast lookup mapping SwiftUI and UIKit concepts directly to Jetpack Compose and Legacy
          Android Views. Click any row to inspect gotchas and code snippets.
        </p>
      </header>

      <div className="rosetta-toolbar">
        <div className="rosetta-search">
          <Search size={16} className="rosetta-search__icon" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by concept, API, or pattern (e.g. UITableView, @State, TaskGroup, Hilt)..."
            aria-label="Filter Rosetta Stone entries"
            className="rosetta-search__input"
          />
          {query && (
            <button
              type="button"
              className="rosetta-search__clear"
              onClick={() => setQuery('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="rosetta-filters" role="group" aria-label="Filter by category">
          <button
            type="button"
            className={`filter-chip ${selectedCategory === 'All' ? 'is-active' : ''}`}
            onClick={() => setSelectedCategory('All')}
          >
            All ({ROSETTA_ENTRIES.length})
          </button>

          <button
            type="button"
            className={`filter-chip ${selectedCategory === 'Bookmarked' ? 'is-active' : ''}`}
            onClick={() => setSelectedCategory('Bookmarked')}
          >
            <Star size={12} />
            <span>Bookmarked ({bookmarkedIds.length})</span>
          </button>

          {availableCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`filter-chip ${selectedCategory === cat ? 'is-active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="rosetta-count">
        Showing {filteredEntries.length} of {ROSETTA_ENTRIES.length} mappings
      </div>

      {filteredEntries.length === 0 ? (
        <div className="empty-state">
          <p>
            {selectedCategory === 'Bookmarked' && bookmarkedIds.length === 0
              ? 'No bookmarked entries yet. Star any mapping to keep it pinned here for quick reference.'
              : 'No mappings match your filter. Try a broader search term or switch back to All.'}
          </p>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => {
              setQuery('');
              setSelectedCategory('All');
            }}
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="rosetta-table">
          <div className="rosetta-table__head" aria-hidden="true">
            <span>Concept</span>
            <span className="col-ios">SwiftUI</span>
            <span className="col-ios">UIKit</span>
            <span className="col-android">Jetpack Compose</span>
            <span className="col-android">Legacy Views</span>
            <span className="col-actions">Save</span>
          </div>

          <div className="rosetta-table__body">
            {filteredEntries.map((entry) => {
              const isExpanded = Boolean(expandedIds[entry.id]);
              const isBookmarked = bookmarkSet.has(entry.id);
              const modInfo = moduleLookup.get(entry.moduleId);

              return (
                <div
                  key={entry.id}
                  ref={(el) => {
                    rowRefs.current[entry.id] = el;
                  }}
                  className={`rosetta-row ${isExpanded ? 'is-expanded' : ''}`}
                >
                  <div className="rosetta-row__summary">
                    <button
                      type="button"
                      className="rosetta-row__trigger"
                      onClick={() => toggleExpand(entry.id)}
                      aria-expanded={isExpanded}
                    >
                      <div className="rosetta-cell rosetta-cell--concept">
                        <span className="rosetta-chevron">
                          {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                        </span>
                        <div>
                          <div className="rosetta-concept">{entry.concept}</div>
                          <div className="rosetta-category-tag">{entry.category}</div>
                        </div>
                      </div>

                      <div className="rosetta-cell">
                        <span className="rosetta-mobile-label rosetta-mobile-label--ios">
                          SwiftUI
                        </span>
                        <code className="rosetta-api rosetta-api--ios">{entry.iosSwiftUI}</code>
                      </div>

                      <div className="rosetta-cell">
                        <span className="rosetta-mobile-label rosetta-mobile-label--ios">
                          UIKit
                        </span>
                        <code className="rosetta-api rosetta-api--ios">{entry.iosUIKit}</code>
                      </div>

                      <div className="rosetta-cell">
                        <span className="rosetta-mobile-label rosetta-mobile-label--android">
                          Compose
                        </span>
                        <code className="rosetta-api rosetta-api--android">
                          {entry.androidCompose}
                        </code>
                      </div>

                      <div className="rosetta-cell">
                        <span className="rosetta-mobile-label rosetta-mobile-label--android">
                          Legacy Views
                        </span>
                        <code className="rosetta-api rosetta-api--android">
                          {entry.androidViews}
                        </code>
                      </div>
                    </button>

                    <div className="rosetta-cell rosetta-cell--actions">
                      <button
                        type="button"
                        className={`bookmark-btn ${isBookmarked ? 'is-bookmarked' : ''}`}
                        onClick={() => onToggleBookmark(entry.id)}
                        aria-label={
                          isBookmarked
                            ? `Remove ${entry.concept} from bookmarks`
                            : `Bookmark ${entry.concept}`
                        }
                        aria-pressed={isBookmarked}
                        title={isBookmarked ? 'Bookmarked' : 'Bookmark for quick reference'}
                      >
                        <Star size={15} fill={isBookmarked ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="rosetta-row__detail">
                      <p className="rosetta-detail__summary">{renderInlineText(entry.summary)}</p>

                      <div className="rosetta-detail__gotcha">
                        <AlertTriangle size={15} className="rosetta-detail__gotcha-icon" />
                        <div className="rosetta-detail__gotcha-text">
                          <strong>iOS → Android Gotcha:</strong> {renderInlineText(entry.gotcha)}
                        </div>
                      </div>

                      {renderMiniCode(entry)}

                      {modInfo && (
                        <div className="rosetta-detail__footer">
                          <button
                            type="button"
                            className="btn btn--secondary btn--sm"
                            onClick={() => onNavigateModule(entry.moduleId)}
                          >
                            <span>
                              Deep-dive in Module {modInfo.number}: {modInfo.shortTitle}
                            </span>
                            <ArrowRight size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
