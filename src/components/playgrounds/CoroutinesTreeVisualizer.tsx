import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  GitFork,
  Moon,
  Play,
  RotateCcw,
  Shield,
  Sun,
  XCircle,
} from 'lucide-react';
import './playgrounds.css';

type ScopeMode = 'supervisor' | 'regular';
type JobStatus = 'idle' | 'running' | 'completed' | 'failed' | 'cancelled' | 'paused';

interface JobNodeState {
  status: JobStatus;
  progress: number;
  note: string;
}

interface TimelineEntry {
  id: number;
  kotlinText: string;
  swiftText: string;
}

interface CoroutineSimState {
  rootStatus: JobStatus;
  childA: JobNodeState;
  childB: JobNodeState;
  grandchildB1: JobNodeState;
  childC: JobNodeState;
  streamEvents: number;
  backgrounded: boolean;
  timeline: TimelineEntry[];
}

function createInitialSim(): CoroutineSimState {
  return {
    rootStatus: 'idle',
    childA: { status: 'idle', progress: 0, note: 'Waiting to launch on Dispatchers.IO' },
    childB: { status: 'idle', progress: 0, note: 'Waiting to launch on Dispatchers.IO' },
    grandchildB1: { status: 'idle', progress: 0, note: 'Nested CPU work on Dispatchers.Default' },
    childC: { status: 'idle', progress: 0, note: 'Live StateFlow collector idle' },
    streamEvents: 0,
    backgrounded: false,
    timeline: [],
  };
}

function statusBadgeClass(status: JobStatus): string {
  switch (status) {
    case 'running':
      return 'pg-badge pg-badge--android';
    case 'completed':
      return 'pg-badge pg-badge--ios';
    case 'failed':
      return 'pg-badge pg-badge--danger';
    case 'cancelled':
      return 'pg-badge pg-badge--warn';
    case 'paused':
      return 'pg-badge pg-badge--ios';
    default:
      return 'pg-badge pg-badge--neutral';
  }
}

function statusText(status: JobStatus): string {
  switch (status) {
    case 'idle':
      return 'IDLE';
    case 'running':
      return 'RUNNING';
    case 'completed':
      return 'COMPLETED';
    case 'failed':
      return 'FAILED';
    case 'cancelled':
      return 'CANCELLED';
    case 'paused':
      return 'PAUSED (ON_STOP)';
  }
}

export function CoroutinesTreeVisualizer() {
  const [scopeMode, setScopeMode] = useState<ScopeMode>('supervisor');
  const [lifecycleAware, setLifecycleAware] = useState(true);
  const [sim, setSim] = useState<CoroutineSimState>(() => createInitialSim());

  const hasActiveWork =
    sim.childA.status === 'running' ||
    sim.childB.status === 'running' ||
    sim.grandchildB1.status === 'running' ||
    sim.childC.status === 'running';

  useEffect(() => {
    if (!hasActiveWork) return;
    const timer = window.setInterval(() => {
      setSim((prev) => {
        const nextA =
          prev.childA.status === 'running'
            ? prev.childA.progress + 7 >= 100
              ? { status: 'completed' as const, progress: 100, note: 'Profile cached (200 OK)' }
              : { ...prev.childA, progress: prev.childA.progress + 7 }
            : prev.childA;

        const nextB =
          prev.childB.status === 'running'
            ? prev.childB.progress + 5 >= 100
              ? { status: 'completed' as const, progress: 100, note: 'Feed page delivered' }
              : { ...prev.childB, progress: prev.childB.progress + 5 }
            : prev.childB;

        const nextB1 =
          prev.grandchildB1.status === 'running'
            ? nextB.status === 'completed' || prev.grandchildB1.progress + 6 >= 100
              ? { status: 'completed' as const, progress: 100, note: 'Ranked 40 items on CPU pool' }
              : { ...prev.grandchildB1, progress: prev.grandchildB1.progress + 6 }
            : prev.grandchildB1;

        const nextEvents = prev.childC.status === 'running' ? prev.streamEvents + 1 : prev.streamEvents;

        return {
          ...prev,
          childA: nextA,
          childB: nextB,
          grandchildB1: nextB1,
          streamEvents: nextEvents,
        };
      });
    }, 240);

    return () => window.clearInterval(timer);
  }, [hasActiveWork]);

  const handleRunAll = () => {
    const modeName = scopeMode === 'supervisor' ? 'SupervisorJob()' : 'coroutineScope { } (regular Job)';
    setSim((prev) => ({
      rootStatus: 'running',
      childA: { status: 'running', progress: 12, note: 'GET /profile on Dispatchers.IO' },
      childB: { status: 'running', progress: 10, note: 'GET /feed on Dispatchers.IO' },
      grandchildB1: { status: 'running', progress: 8, note: 'Scoring feed items on Dispatchers.Default' },
      childC: prev.backgrounded && lifecycleAware
        ? { status: 'paused', progress: 0, note: 'Paused by collectAsStateWithLifecycle (ON_STOP)' }
        : {
            status: 'running',
            progress: 100,
            note: prev.backgrounded
              ? 'Warning: naive collectAsState() keeps collecting in background!'
              : 'Collecting StateFlow emissions live',
          },
      streamEvents: prev.streamEvents + (prev.backgrounded && lifecycleAware ? 0 : 1),
      backgrounded: prev.backgrounded,
      timeline: [
        {
          id: Date.now(),
          kotlinText: `Started children under ${modeName} on viewModelScope (Main.immediate → IO / Default).`,
          swiftText:
            scopeMode === 'supervisor'
              ? 'Spawns independent Task { } handles (or non-throwing TaskGroup) so one child error stays isolated.'
              : 'Enters withThrowingTaskGroup { group in ... } where any thrown error cancels every sibling task.',
        },
        ...prev.timeline,
      ].slice(0, 6),
    }));
  };

  const handleFailChildB = () => {
    setSim((prev) => {
      if (prev.rootStatus === 'idle' || prev.rootStatus === 'cancelled') return prev;
      if (scopeMode === 'supervisor') {
        return {
          ...prev,
          childB: {
            status: 'failed',
            progress: prev.childB.progress,
            note: 'IOException("503 Service Unavailable") caught inside Child B',
          },
          grandchildB1: {
            status: 'cancelled',
            progress: prev.grandchildB1.progress,
            note: 'Cancelled automatically because parent Child B failed',
          },
          timeline: [
            {
              id: Date.now(),
              kotlinText:
                'SupervisorJob isolated Child B failure: Grandchild B1 cancelled, while viewModelScope, Child A, and Child C SURVIVED!',
              swiftText:
                'Matches independent child Tasks (or catching errors inside each group.addTask) — sibling tasks continue uninterrupted.',
            },
            ...prev.timeline,
          ].slice(0, 6),
        };
      }

      // Regular Job / coroutineScope { } — failure propagates up and cancels ALL siblings!
      return {
        ...prev,
        rootStatus: 'failed',
        childA:
          prev.childA.status === 'completed'
            ? prev.childA
            : {
                status: 'cancelled',
                progress: prev.childA.progress,
                note: 'Cancelled by parent scope after sibling Child B threw!',
              },
        childB: {
          status: 'failed',
          progress: prev.childB.progress,
          note: 'IOException propagated UP to parent Job!',
        },
        grandchildB1: {
          status: 'cancelled',
          progress: prev.grandchildB1.progress,
          note: 'Cancelled cooperatively with Child B',
        },
        childC: {
          status: 'cancelled',
          progress: 0,
          note: 'StateFlow collector cancelled because parent Job failed!',
        },
        timeline: [
          {
            id: Date.now(),
            kotlinText:
              'Regular Job / coroutineScope {}: Child B exception bubbled UP to parent and cancelled ALL siblings (Child A & Child C)!',
            swiftText:
              'Exact match for Swift withThrowingTaskGroup: an uncaught throw from any child cancels all remaining tasks in the group.',
          },
          ...prev.timeline,
        ].slice(0, 6),
      };
    });
  };

  const handleCancelParent = () => {
    setSim((prev) => {
      if (prev.rootStatus === 'idle') return prev;
      const cancelIfActive = (j: JobNodeState): JobNodeState =>
        j.status === 'running' || j.status === 'paused'
          ? { status: 'cancelled', progress: j.progress, note: 'CancellationException received from viewModelScope.cancel()' }
          : j;

      return {
        ...prev,
        rootStatus: 'cancelled',
        childA: cancelIfActive(prev.childA),
        childB: cancelIfActive(prev.childB),
        grandchildB1: cancelIfActive(prev.grandchildB1),
        childC: cancelIfActive(prev.childC),
        timeline: [
          {
            id: Date.now(),
            kotlinText:
              'ViewModel.onCleared() called viewModelScope.cancel() — cooperative cancellation cascaded top-down to every active child.',
            swiftText:
              'Matches SwiftUI .task auto-cancellation on view disappear or calling parentTask.cancel() (checked via Task.checkCancellation()).',
          },
          ...prev.timeline,
        ].slice(0, 6),
      };
    });
  };

  const handleToggleBackground = () => {
    setSim((prev) => {
      const goingBg = !prev.backgrounded;
      let nextChildC = prev.childC;

      if (prev.rootStatus === 'running') {
        if (goingBg) {
          nextChildC = lifecycleAware
            ? {
                status: 'paused',
                progress: 0,
                note: 'Stopped upstream collection at ON_STOP (zero background battery drain)',
              }
            : {
                status: 'running',
                progress: 100,
                note: 'Naive collectAsState() STILL collecting while UI is invisible!',
              };
        } else if (prev.childC.status === 'paused' || prev.childC.status === 'running') {
          nextChildC = {
            status: 'running',
            progress: 100,
            note: 'Resumed upstream StateFlow collection at ON_START',
          };
        }
      }

      return {
        ...prev,
        backgrounded: goingBg,
        childC: nextChildC,
        timeline: [
          {
            id: Date.now(),
            kotlinText: goingBg
              ? lifecycleAware
                ? 'App hit ON_STOP: collectAsStateWithLifecycle() cleanly paused Child C while finite IO jobs finished safely.'
                : 'App hit ON_STOP: naive collectAsState() kept Child C collecting even though the screen is invisible!'
              : 'App returned to ON_START: collectAsStateWithLifecycle() re-subscribed to Child C automatically.',
            swiftText: goingBg
              ? 'Analogous to observing @Environment(\\.scenePhase) == .background to cancel/pause an AsyncStream listener.'
              : 'Analogous to restarting an AsyncStream task when scenePhase transitions back to .active.',
          },
          ...prev.timeline,
        ].slice(0, 6),
      };
    });
  };

  const handleToggleCollectorStrategy = () => {
    const nextAware = !lifecycleAware;
    setLifecycleAware(nextAware);
    setSim((prev) => {
      if (prev.rootStatus !== 'running' || !prev.backgrounded) return prev;
      return {
        ...prev,
        childC: nextAware
          ? { status: 'paused', progress: 0, note: 'Paused cleanly by collectAsStateWithLifecycle (ON_STOP)' }
          : { status: 'running', progress: 100, note: 'Naive collectAsState() STILL collecting in background!' },
      };
    });
  };

  const handleReset = () => {
    setSim(createInitialSim());
  };

  const canFailB = sim.childB.status === 'running';
  const canCancelParent = sim.rootStatus === 'running';

  return (
    <section className="pg-root" aria-label="Coroutines Structured Concurrency Tree Visualizer">
      <div className="pg-header">
        <div className="pg-header-copy">
          <span className="pg-eyebrow">
            <GitFork size={13} aria-hidden="true" />
            Interactive Playground · Structured Concurrency
          </span>
          <h4 className="pg-title">Coroutines Scope Tree vs. Swift TaskGroup</h4>
          <p className="pg-subtitle">
            Compare <code className="pg-code-inline">SupervisorJob()</code> against regular <code className="pg-code-inline">coroutineScope</code> failure propagation, parent cancellation, and lifecycle-aware Flow collection.
          </p>
        </div>

        <div className="pg-segmented" role="group" aria-label="Parent Job supervision mode">
          <button
            type="button"
            className="pg-segmented-btn"
            aria-pressed={scopeMode === 'supervisor'}
            onClick={() => setScopeMode('supervisor')}
          >
            <Shield size={12} aria-hidden="true" />
            SupervisorJob()
          </button>
          <button
            type="button"
            className="pg-segmented-btn"
            aria-pressed={scopeMode === 'regular'}
            onClick={() => setScopeMode('regular')}
          >
            coroutineScope {'{}'} (Job)
          </button>
        </div>
      </div>

      {/* Interactive Action Bar */}
      <div className="pg-toolbar" role="toolbar" aria-label="Coroutine tree actions">
        <button type="button" className="pg-btn pg-btn--primary" onClick={handleRunAll}>
          <Play size={14} aria-hidden="true" />
          Run All Jobs
        </button>
        <button
          type="button"
          className="pg-btn pg-btn--danger"
          onClick={handleFailChildB}
          disabled={!canFailB}
        >
          <AlertOctagon size={14} aria-hidden="true" />
          Fail Child B (Network Error)
        </button>
        <button
          type="button"
          className="pg-btn pg-btn--warn"
          onClick={handleCancelParent}
          disabled={!canCancelParent}
        >
          <XCircle size={14} aria-hidden="true" />
          Cancel Parent (ViewModel.onCleared)
        </button>
        <button
          type="button"
          className="pg-btn pg-btn--ios"
          aria-pressed={sim.backgrounded}
          onClick={handleToggleBackground}
        >
          {sim.backgrounded ? (
            <>
              <Sun size={14} aria-hidden="true" />
              App Foregrounded (ON_START)
            </>
          ) : (
            <>
              <Moon size={14} aria-hidden="true" />
              App Backgrounded (ON_STOP)
            </>
          )}
        </button>
        <button type="button" className="pg-btn pg-btn--ghost" onClick={handleReset}>
          <RotateCcw size={14} aria-hidden="true" />
          Reset
        </button>
      </div>

      <div className="pg-body">
        {/* Scope Hierarchy Tree */}
        <div className="pg-scope-tree">
          {/* Root: viewModelScope */}
          <div className={`pg-job-card pg-job-card--${sim.rootStatus}`}>
            <div className="pg-job-top">
              <div className="pg-job-title-wrap">
                <span className="pg-job-name">viewModelScope</span>
                <span className="pg-badge pg-badge--ios pg-badge--mono">Dispatchers.Main.immediate</span>
                <span className="pg-badge pg-badge--neutral pg-badge--mono">
                  {scopeMode === 'supervisor' ? 'SupervisorJob()' : 'coroutineScope { Job }'}
                </span>
              </div>
              <span className={statusBadgeClass(sim.rootStatus)}>{statusText(sim.rootStatus)}</span>
            </div>
            <p className="pg-job-note">
              {scopeMode === 'supervisor'
                ? 'Default viewModelScope behavior: a child failure cancels its own subtree without killing sibling jobs.'
                : 'Regular Job / coroutineScope {} behavior: any uncaught child error fails the parent and cancels every sibling (like Swift withThrowingTaskGroup).'}
            </p>
          </div>

          <div className="pg-scope-indent">
            {/* Child A */}
            <div className={`pg-job-card pg-job-card--${sim.childA.status}`}>
              <div className="pg-job-top">
                <div className="pg-job-title-wrap">
                  <span className="pg-job-name">Child A · fetchProfile()</span>
                  <span className="pg-badge pg-badge--android pg-badge--mono">Dispatchers.IO</span>
                </div>
                <span className={statusBadgeClass(sim.childA.status)}>{statusText(sim.childA.status)}</span>
              </div>
              <div className="pg-progress-track" aria-label="fetchProfile progress">
                <div
                  className={`pg-progress-fill pg-progress-fill--${sim.childA.status}`}
                  style={{ width: `${sim.childA.progress}%` }}
                />
              </div>
              <p className="pg-job-note">{sim.childA.note}</p>
            </div>

            {/* Child B + Grandchild B1 */}
            <div className={`pg-job-card pg-job-card--${sim.childB.status}`}>
              <div className="pg-job-top">
                <div className="pg-job-title-wrap">
                  <span className="pg-job-name">Child B · fetchFeed()</span>
                  <span className="pg-badge pg-badge--android pg-badge--mono">Dispatchers.IO</span>
                </div>
                <span className={statusBadgeClass(sim.childB.status)}>{statusText(sim.childB.status)}</span>
              </div>
              <div className="pg-progress-track" aria-label="fetchFeed progress">
                <div
                  className={`pg-progress-fill pg-progress-fill--${sim.childB.status}`}
                  style={{ width: `${sim.childB.progress}%` }}
                />
              </div>
              <p className="pg-job-note">{sim.childB.note}</p>
            </div>

            <div className="pg-scope-indent">
              <div className={`pg-job-card pg-job-card--${sim.grandchildB1.status}`}>
                <div className="pg-job-top">
                  <div className="pg-job-title-wrap">
                    <span className="pg-job-name">Grandchild B1 · parseRanking()</span>
                    <span className="pg-badge pg-badge--warn pg-badge--mono">Dispatchers.Default</span>
                  </div>
                  <span className={statusBadgeClass(sim.grandchildB1.status)}>
                    {statusText(sim.grandchildB1.status)}
                  </span>
                </div>
                <div className="pg-progress-track" aria-label="parseRanking progress">
                  <div
                    className={`pg-progress-fill pg-progress-fill--${sim.grandchildB1.status}`}
                    style={{ width: `${sim.grandchildB1.progress}%` }}
                  />
                </div>
                <p className="pg-job-note">{sim.grandchildB1.note}</p>
              </div>
            </div>

            {/* Child C */}
            <div className={`pg-job-card pg-job-card--${sim.childC.status}`}>
              <div className="pg-job-top">
                <div className="pg-job-title-wrap">
                  <span className="pg-job-name">Child C · collectLiveUpdates()</span>
                  <span className="pg-badge pg-badge--ios pg-badge--mono">StateFlow</span>
                  <button
                    type="button"
                    className="pg-btn pg-btn--sm"
                    aria-pressed={lifecycleAware}
                    onClick={handleToggleCollectorStrategy}
                  >
                    {lifecycleAware ? 'collectAsStateWithLifecycle()' : 'collectAsState() (Naive)'}
                  </button>
                </div>
                <span className={statusBadgeClass(sim.childC.status)}>{statusText(sim.childC.status)}</span>
              </div>
              <div className="pg-stream-bar">
                <span>{sim.childC.note}</span>
                <span className="pg-badge pg-badge--neutral pg-badge--mono">
                  Emissions received: {sim.streamEvents}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Side-by-Side Kotlin vs Swift Concurrency Timeline */}
        <div className="pg-timeline" role="log" aria-live="polite" aria-label="Concurrency timeline log">
          <div className="pg-log-header">
            <span>Kotlin Coroutines ↔ Swift Concurrency Timeline</span>
            <span className="pg-badge pg-badge--neutral">
              {sim.timeline.length} {sim.timeline.length === 1 ? 'event' : 'events'}
            </span>
          </div>

          {sim.timeline.length === 0 ? (
            <div className="pg-timeline-empty">
              Click <strong>Run All Jobs</strong>, then trigger <strong>Fail Child B</strong> under both{' '}
              <code className="pg-code-inline">SupervisorJob()</code> and{' '}
              <code className="pg-code-inline">coroutineScope {'{}'}</code> to compare failure propagation side-by-side.
            </div>
          ) : (
            sim.timeline.map((entry) => (
              <div key={entry.id} className="pg-timeline-row">
                <div className="pg-timeline-cell">
                  <strong style={{ color: 'var(--pg-android)' }}>Kotlin Coroutines: </strong>
                  {entry.kotlinText}
                </div>
                <div className="pg-timeline-cell">
                  <strong style={{ color: 'var(--pg-ios)' }}>Swift Equivalent: </strong>
                  {entry.swiftText}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
