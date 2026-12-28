import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CornerDownLeft,
  FlaskConical,
  Hash,
  Search,
  TableProperties,
  X,
} from 'lucide-react';
import type { PlaygroundId } from '../types';
import { ALL_MODULES, PLAYGROUND_CATALOG, ROSETTA_ENTRIES } from '../data';
import type { AppRoute } from '../utils/storage';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
}

interface SearchItem {
  id: string;
  kind: 'module' | 'section' | 'rosetta' | 'playground';
  title: string;
  subtitle: string;
  searchText: string;
  route: AppRoute;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const corpus = useMemo<SearchItem[]>(() => {
    const items: SearchItem[] = [];

    for (const mod of ALL_MODULES) {
      items.push({
        id: `mod:${mod.id}`,
        kind: 'module',
        title: `Module ${String(mod.number).padStart(2, '0')}: ${mod.title}`,
        subtitle: mod.iosAnalogueSummary,
        searchText: `${mod.number} ${mod.title} ${mod.shortTitle} ${mod.subtitle} ${mod.iosAnalogueSummary} ${mod.keyTakeaways.join(' ')}`.toLowerCase(),
        route: { kind: 'module', moduleId: mod.id },
      });

      for (const sec of mod.sections) {
        items.push({
          id: `sec:${mod.id}:${sec.id}`,
          kind: 'section',
          title: sec.heading,
          subtitle: `Module ${mod.number} · ${mod.shortTitle}`,
          searchText: `${sec.heading} ${mod.shortTitle} ${sec.paragraphs.slice(0, 2).join(' ')}`.toLowerCase(),
          route: { kind: 'module', moduleId: mod.id, sectionId: sec.id },
        });
      }
    }

    for (const pg of PLAYGROUND_CATALOG) {
      items.push({
        id: `pg:${pg.id}`,
        kind: 'playground',
        title: pg.title,
        subtitle: `${pg.iosAnalogue} → ${pg.androidConcept}`,
        searchText: `${pg.title} ${pg.shortTitle} ${pg.tagline} ${pg.iosAnalogue} ${pg.androidConcept} playground lab sandbox`.toLowerCase(),
        route: { kind: 'playgrounds', playgroundId: pg.id as PlaygroundId },
      });
    }

    for (const entry of ROSETTA_ENTRIES) {
      items.push({
        id: `ros:${entry.id}`,
        kind: 'rosetta',
        title: entry.concept,
        subtitle: `${entry.iosSwiftUI} / ${entry.iosUIKit} → ${entry.androidCompose}`,
        searchText: `${entry.concept} ${entry.category} ${entry.iosSwiftUI} ${entry.iosUIKit} ${entry.androidCompose} ${entry.androidViews} ${entry.summary}`.toLowerCase(),
        route: { kind: 'rosetta', entryId: entry.id },
      });
    }

    return items;
  }, []);

  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      // Show modules + playgrounds first when empty for instant discovery
      return corpus.filter((item) => item.kind === 'module' || item.kind === 'playground').slice(0, 16);
    }

    const terms = trimmed.split(/\s+/).filter(Boolean);
    const scored: { item: SearchItem; score: number }[] = [];

    for (const item of corpus) {
      const allMatch = terms.every((t) => item.searchText.includes(t));
      if (!allMatch) continue;

      const titleLower = item.title.toLowerCase();
      let score = 0;
      if (titleLower === trimmed) score += 100;
      else if (titleLower.startsWith(trimmed)) score += 60;
      else if (titleLower.includes(trimmed)) score += 35;

      if (item.kind === 'module') score += 12;
      if (item.kind === 'playground') score += 10;
      if (item.kind === 'rosetta') score += 8;

      scored.push({ item, score });
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 24).map((s) => s.item);
  }, [corpus, query]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const activeEl = listRef.current?.querySelector<HTMLElement>('[data-selected="true"]');
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex, isOpen]);

  if (!isOpen) return null;

  const commit = (item: SearchItem | undefined) => {
    if (!item) return;
    onNavigate(item.route);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (results.length === 0 ? 0 : (prev + 1) % results.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        results.length === 0 ? 0 : (prev - 1 + results.length) % results.length
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      commit(results[selectedIndex]);
    }
  };

  const kindMeta = (kind: SearchItem['kind']) => {
    switch (kind) {
      case 'module':
        return { label: 'Module', icon: <BookOpen size={14} /> };
      case 'section':
        return { label: 'Section', icon: <Hash size={14} /> };
      case 'rosetta':
        return { label: 'Rosetta', icon: <TableProperties size={14} /> };
      case 'playground':
        return { label: 'Lab', icon: <FlaskConical size={14} /> };
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette search"
    >
      <div
        className="cmd-palette"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="cmd-palette__input-wrap">
          <Search size={17} className="cmd-palette__icon" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search modules, sections, Rosetta Stone APIs, or playgrounds..."
            className="cmd-palette__input"
            aria-label="Search handbook"
          />
          <button
            type="button"
            className="icon-btn icon-btn--subtle"
            onClick={onClose}
            aria-label="Close search"
          >
            <X size={15} />
          </button>
        </div>

        <div className="cmd-palette__list" ref={listRef} role="listbox">
          {results.length === 0 ? (
            <div className="cmd-palette__empty">
              No results for “{query}”. Try searching for <code className="inline-code">ViewModel</code>,{' '}
              <code className="inline-code">@State</code>, <code className="inline-code">Flow</code>, or{' '}
              <code className="inline-code">RecyclerView</code>.
            </div>
          ) : (
            results.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              const meta = kindMeta(item.kind);
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  data-selected={isSelected}
                  className={`cmd-item ${isSelected ? 'is-selected' : ''}`}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => commit(item)}
                >
                  <span className={`cmd-item__icon cmd-item__icon--${item.kind}`}>
                    {meta.icon}
                  </span>
                  <span className="cmd-item__text">
                    <span className="cmd-item__title">{item.title}</span>
                    <span className="cmd-item__sub">{item.subtitle}</span>
                  </span>
                  <span className="cmd-item__tag">{meta.label}</span>
                </button>
              );
            })
          )}
        </div>

        <div className="cmd-palette__footer">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> navigate
          </span>
          <span>
            <kbd>
              <CornerDownLeft size={10} />
            </kbd>{' '}
            open
          </span>
          <span>
            <kbd>Esc</kbd> close
          </span>
        </div>
      </div>
    </div>
  );
};
