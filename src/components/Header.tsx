import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Menu,
  Moon,
  Search,
  SlidersHorizontal,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { PLAYGROUND_CATALOG, getModuleById, TRACKS } from '../data';
import {
  exportProgressJson,
  importProgressJson,
  type AppRoute,
  type ThemeMode,
  type UserProgress,
} from '../utils/storage';

interface HeaderProps {
  route: AppRoute;
  theme: ThemeMode;
  progress: UserProgress;
  onToggleTheme: () => void;
  onOpenMobileMenu: () => void;
  onOpenCommandPalette: () => void;
  onImportProgress: (next: UserProgress) => void;
  onResetProgress: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  route,
  theme,
  progress,
  onToggleTheme,
  onOpenMobileMenu,
  onOpenCommandPalette,
  onImportProgress,
  onResetProgress,
}) => {
  const [progressModalOpen, setProgressModalOpen] = useState(false);
  const [pasteValue, setPasteValue] = useState('');
  const [statusMessage, setStatusMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [copiedJson, setCopiedJson] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  const handleDownloadJson = () => {
    const json = exportProgressJson(progress);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ios-android-bridge-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage({ kind: 'ok', text: 'Progress JSON downloaded.' });
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(exportProgressJson(progress));
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      setStatusMessage({ kind: 'err', text: 'Clipboard unavailable in this browser context.' });
    }
  };

  const handleImportText = (raw: string) => {
    const result = importProgressJson(raw);
    if (!result.ok) {
      setStatusMessage({ kind: 'err', text: result.error });
      return;
    }
    onImportProgress(result.data);
    setPasteValue('');
    setStatusMessage({
      kind: 'ok',
      text: `Imported ${result.data.completedModules.length} completed modules and ${result.data.bookmarkedRosetta.length} bookmarks.`,
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleImportText(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    onResetProgress();
    setConfirmReset(false);
    setStatusMessage({ kind: 'ok', text: 'All local progress has been reset.' });
  };

  const closeModal = () => {
    setProgressModalOpen(false);
    setStatusMessage(null);
    setConfirmReset(false);
  };

  return (
    <>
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
            onClick={() => {
              setStatusMessage(null);
              setConfirmReset(false);
              setProgressModalOpen(true);
            }}
            aria-label="Export or import progress"
            title="Progress backup & reset"
          >
            <SlidersHorizontal size={16} />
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

      {progressModalOpen && (
        <div
          className="modal-backdrop"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="progress-modal-title"
        >
          <div className="progress-modal" onClick={(e) => e.stopPropagation()}>
            <div className="progress-modal__header">
              <div>
                <h2 id="progress-modal-title" className="progress-modal__title">
                  Progress Data
                </h2>
                <p className="progress-modal__sub">
                  Export your completed modules, check-in answers, and Rosetta bookmarks to move
                  across devices.
                </p>
              </div>
              <button
                type="button"
                className="icon-btn icon-btn--subtle"
                onClick={closeModal}
                aria-label="Close progress dialog"
              >
                <X size={16} />
              </button>
            </div>

            <div className="progress-modal__summary">
              <span>{progress.completedModules.length} modules completed</span>
              <span>·</span>
              <span>{Object.keys(progress.checkInAnswers).length} check-in answers</span>
              <span>·</span>
              <span>{progress.bookmarkedRosetta.length} bookmarks</span>
            </div>

            <div className="progress-modal__section">
              <div className="progress-modal__label">Export</div>
              <div className="progress-modal__btn-row">
                <button type="button" className="btn btn--secondary btn--sm" onClick={handleDownloadJson}>
                  <Download size={14} />
                  <span>Download JSON</span>
                </button>
                <button type="button" className="btn btn--ghost btn--sm" onClick={handleCopyJson}>
                  {copiedJson ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedJson ? 'Copied' : 'Copy JSON'}</span>
                </button>
              </div>
            </div>

            <div className="progress-modal__section">
              <div className="progress-modal__label">Import</div>
              <div className="progress-modal__btn-row">
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={14} />
                  <span>Upload .json file</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileUpload}
                  className="sr-only"
                />
              </div>

              <textarea
                value={pasteValue}
                onChange={(e) => setPasteValue(e.target.value)}
                placeholder="Or paste exported JSON here..."
                rows={4}
                className="progress-modal__textarea"
                aria-label="Paste exported progress JSON"
              />
              <button
                type="button"
                className="btn btn--primary btn--sm"
                disabled={!pasteValue.trim()}
                onClick={() => handleImportText(pasteValue)}
              >
                Import pasted JSON
              </button>
            </div>

            {statusMessage && (
              <div className={`progress-modal__status is-${statusMessage.kind}`}>
                {statusMessage.text}
              </div>
            )}

            <div className="progress-modal__danger">
              <div>
                <strong>Reset local progress</strong>
                <p>Clears completed modules, check-in scores, and bookmarks in this browser.</p>
              </div>
              <button
                type="button"
                className={`btn btn--sm ${confirmReset ? 'btn--danger' : 'btn--ghost'}`}
                onClick={handleReset}
              >
                <Trash2 size={14} />
                <span>{confirmReset ? 'Click again to confirm' : 'Reset'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
