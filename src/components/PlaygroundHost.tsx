import React, { Component } from 'react';
import { ArrowRight, ExternalLink, FlaskConical } from 'lucide-react';
import type { PlaygroundId } from '../types';
import { PLAYGROUND_CATALOG, getModuleByNumber } from '../data';
import { LifecycleSimulator } from './playgrounds/LifecycleSimulator';
import { LayoutModifierSandbox } from './playgrounds/LayoutModifierSandbox';
import { RecompositionVisualizer } from './playgrounds/RecompositionVisualizer';
import { CoroutinesTreeVisualizer } from './playgrounds/CoroutinesTreeVisualizer';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class PlaygroundErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="playground-error">
          <p>Unable to render {this.props.fallbackTitle}. Try reloading the page.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

function renderPlaygroundComponent(playgroundId: PlaygroundId): React.ReactNode {
  switch (playgroundId) {
    case 'lifecycle':
      return <LifecycleSimulator />;
    case 'layout-modifier':
      return <LayoutModifierSandbox />;
    case 'recomposition':
      return <RecompositionVisualizer />;
    case 'coroutines':
      return <CoroutinesTreeVisualizer />;
  }
}

interface PlaygroundHostProps {
  playgroundId: PlaygroundId;
  onOpenStandalone?: (id: PlaygroundId) => void;
  showFrameHeader?: boolean;
}

export const PlaygroundHost: React.FC<PlaygroundHostProps> = ({
  playgroundId,
  onOpenStandalone,
  showFrameHeader = true,
}) => {
  const meta = PLAYGROUND_CATALOG.find((p) => p.id === playgroundId);

  return (
    <div className="playground-host">
      {showFrameHeader && meta && (
        <div className="playground-host__header">
          <div className="playground-host__title-wrap">
            <FlaskConical size={16} className="playground-host__icon" />
            <div>
              <div className="playground-host__kicker">Interactive Lab</div>
              <h3 className="playground-host__title">{meta.title}</h3>
            </div>
          </div>

          {onOpenStandalone && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => onOpenStandalone(playgroundId)}
            >
              <span>Full lab view</span>
              <ExternalLink size={13} />
            </button>
          )}
        </div>
      )}

      <div className="playground-host__body">
        <PlaygroundErrorBoundary fallbackTitle={meta?.title ?? playgroundId}>
          {renderPlaygroundComponent(playgroundId)}
        </PlaygroundErrorBoundary>
      </div>
    </div>
  );
};

interface PlaygroundsViewProps {
  activePlaygroundId: PlaygroundId;
  onSelectPlayground: (id: PlaygroundId) => void;
  onNavigateModule: (moduleId: string) => void;
}

export const PlaygroundsView: React.FC<PlaygroundsViewProps> = ({
  activePlaygroundId,
  onSelectPlayground,
  onNavigateModule,
}) => {
  const activeMeta =
    PLAYGROUND_CATALOG.find((p) => p.id === activePlaygroundId) ?? PLAYGROUND_CATALOG[0];
  const relatedModule = getModuleByNumber(activeMeta.relatedModuleNumber);

  return (
    <div className="page-container page-container--wide">
      <header className="page-header">
        <h1 className="page-title">Interactive Playgrounds</h1>
        <p className="page-subtitle">
          Hands-on visual labs for the four mental-model shifts that trip up iOS engineers most on
          Android: lifecycles, modifier ordering, recomposition skipping, and structured coroutine
          cancellation.
        </p>
      </header>

      <div className="playground-tabs" role="tablist" aria-label="Interactive Playgrounds">
        {PLAYGROUND_CATALOG.map((item, idx) => {
          const isActive = item.id === activeMeta.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`playground-tab ${isActive ? 'is-active' : ''}`}
              onClick={() => onSelectPlayground(item.id)}
            >
              <span className="playground-tab__num">0{idx + 1}</span>
              <div className="playground-tab__meta">
                <span className="playground-tab__name">{item.shortTitle}</span>
                <span className="playground-tab__pair">
                  {item.iosAnalogue} → {item.androidConcept}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="playground-stage">
        <div className="playground-stage__intro">
          <div>
            <h2 className="playground-stage__title">{activeMeta.title}</h2>
            <p className="playground-stage__tagline">{activeMeta.tagline}</p>
          </div>
          {relatedModule && (
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => onNavigateModule(relatedModule.id)}
            >
              <span>Module {relatedModule.number}: {relatedModule.shortTitle}</span>
              <ArrowRight size={14} />
            </button>
          )}
        </div>

        <PlaygroundHost playgroundId={activeMeta.id} showFrameHeader={false} />
      </div>
    </div>
  );
};
