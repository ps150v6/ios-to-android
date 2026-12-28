import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Home,
  Play,
  RotateCcw,
  RotateCw,
  Skull,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import './playgrounds.css';

type IosVcState = 'Not Loaded' | 'Loaded' | 'Appearing' | 'Active' | 'Backgrounded' | 'Deallocated';
type AndroidActivityState =
  | 'INITIALIZED'
  | 'CREATED'
  | 'STARTED'
  | 'RESUMED'
  | 'PAUSED'
  | 'STOPPED'
  | 'DESTROYED';

type StorageOutcome = 'uninitialized' | 'preserved' | 'wiped' | 'restored' | 'cleared';

interface StorageEntry {
  api: string;
  sampleValue: string;
  outcome: StorageOutcome;
  statusLabel: string;
}

interface CallbackEntry {
  text: string;
  danger?: boolean;
}

interface LifecycleActionLog {
  actionLabel: string;
  iosCallbacks: CallbackEntry[];
  androidCallbacks: CallbackEntry[];
  whyItMatters: string;
  calloutTone: 'warn' | 'ios' | 'android' | 'danger';
}

interface SimulatorState {
  iosState: IosVcState;
  iosInstanceId: number;
  iosSwiftUiStatus: string;
  androidState: AndroidActivityState;
  androidInstanceId: number;
  androidComposeStatus: string;
  orientation: 'Portrait' | 'Landscape';
  rotationShockTick: number;
  iosStorage: StorageEntry[];
  androidStorage: StorageEntry[];
  lastLog: LifecycleActionLog;
}

const IOS_STATES: IosVcState[] = [
  'Not Loaded',
  'Loaded',
  'Appearing',
  'Active',
  'Backgrounded',
  'Deallocated',
];

const ANDROID_STATES: AndroidActivityState[] = [
  'INITIALIZED',
  'CREATED',
  'STARTED',
  'RESUMED',
  'PAUSED',
  'STOPPED',
  'DESTROYED',
];

function createInitialState(): SimulatorState {
  return {
    iosState: 'Not Loaded',
    iosInstanceId: 0,
    iosSwiftUiStatus: 'Not mounted',
    androidState: 'INITIALIZED',
    androidInstanceId: 0,
    androidComposeStatus: 'Not composed',
    orientation: 'Portrait',
    rotationShockTick: 0,
    iosStorage: [
      { api: '@State / VC property', sampleValue: 'draft = (none)', outcome: 'uninitialized', statusLabel: 'Not Allocated' },
      { api: '@Observable / ViewModel', sampleValue: 'feed = []', outcome: 'uninitialized', statusLabel: 'Not Allocated' },
      { api: 'UserDefaults / @SceneStorage', sampleValue: 'savedDraft = (empty)', outcome: 'uninitialized', statusLabel: 'Idle on Disk' },
    ],
    androidStorage: [
      { api: 'remember { mutableStateOf(...) }', sampleValue: 'draft = (none)', outcome: 'uninitialized', statusLabel: 'Not Composed' },
      { api: 'ViewModel + StateFlow', sampleValue: 'feed = []', outcome: 'uninitialized', statusLabel: 'Not Created' },
      { api: 'rememberSaveable / SavedStateHandle', sampleValue: 'savedDraft = (empty)', outcome: 'uninitialized', statusLabel: 'Idle' },
    ],
    lastLog: {
      actionLabel: 'Ready to simulate',
      iosCallbacks: [{ text: 'Press "Launch Screen" to allocate UIViewController #1 and Activity #1.' }],
      androidCallbacks: [{ text: 'Compare how rotation and OS process death behave differently on Android.' }],
      whyItMatters:
        'Start by launching the screen, then hit "Rotate Device" to witness the #1 lifecycle shock for iOS engineers moving to Android.',
      calloutTone: 'android',
    },
  };
}

function outcomeBadgeClass(outcome: StorageOutcome): string {
  switch (outcome) {
    case 'preserved':
      return 'pg-badge pg-badge--android';
    case 'restored':
      return 'pg-badge pg-badge--ios';
    case 'wiped':
    case 'cleared':
      return 'pg-badge pg-badge--danger';
    default:
      return 'pg-badge pg-badge--neutral';
  }
}

export function LifecycleSimulator() {
  const [sim, setSim] = useState<SimulatorState>(() => createInitialState());

  const isLaunched = sim.androidInstanceId > 0 && sim.androidState !== 'DESTROYED';
  const isActive = sim.androidState === 'RESUMED';
  const isBackgrounded = sim.androidState === 'STOPPED';

  const handleLaunch = () => {
    const nextIosId = sim.iosInstanceId + 1;
    const nextAndroidId = sim.androidInstanceId + 1;
    setSim({
      iosState: 'Active',
      iosInstanceId: nextIosId,
      iosSwiftUiStatus: '.onAppear fired · .task active',
      androidState: 'RESUMED',
      androidInstanceId: nextAndroidId,
      androidComposeStatus: 'Active · LaunchedEffect(Unit) running',
      orientation: 'Portrait',
      rotationShockTick: sim.rotationShockTick,
      iosStorage: [
        { api: '@State / VC property', sampleValue: 'draft = "Ship Compose"', outcome: 'preserved', statusLabel: 'Live in Memory' },
        { api: '@Observable / ViewModel', sampleValue: 'feed = 18 items', outcome: 'preserved', statusLabel: 'Live in Memory' },
        { api: 'UserDefaults / @SceneStorage', sampleValue: 'savedDraft = "Ship Compose"', outcome: 'preserved', statusLabel: 'Persisted' },
      ],
      androidStorage: [
        { api: 'remember { mutableStateOf(...) }', sampleValue: 'draft = "Ship Compose"', outcome: 'preserved', statusLabel: 'In Composition' },
        { api: 'ViewModel + StateFlow', sampleValue: 'feed = 18 items', outcome: 'preserved', statusLabel: 'In ViewModelStore' },
        { api: 'rememberSaveable / SavedStateHandle', sampleValue: 'savedDraft = "Ship Compose"', outcome: 'preserved', statusLabel: 'Tracked in Bundle' },
      ],
      lastLog: {
        actionLabel: 'Launch Screen',
        iosCallbacks: [
          { text: `UIViewController #${nextIosId} initialized` },
          { text: 'viewDidLoad() → viewWillAppear() → viewDidAppear()' },
          { text: 'SwiftUI: .onAppear { } & .task { } started' },
        ],
        androidCallbacks: [
          { text: `Activity #${nextAndroidId} instantiated` },
          { text: 'onCreate(savedInstanceState = null)' },
          { text: 'onStart() → onResume() · setContent { } composed' },
        ],
        whyItMatters:
          'On initial launch, both platforms look deceptively similar — all in-memory UI state and ViewModels are freshly initialized.',
        calloutTone: 'android',
      },
    });
  };

  const handleRotate = () => {
    if (!isActive) return;
    const nextOrientation = sim.orientation === 'Portrait' ? 'Landscape' : 'Portrait';
    const prevAndroidId = sim.androidInstanceId;
    const nextAndroidId = prevAndroidId + 1;

    setSim({
      ...sim,
      orientation: nextOrientation,
      androidInstanceId: nextAndroidId,
      androidState: 'RESUMED',
      androidComposeStatus: 'Re-created · LaunchedEffect(Unit) re-ran!',
      rotationShockTick: sim.rotationShockTick + 1,
      iosStorage: [
        { api: '@State / VC property', sampleValue: 'draft = "Ship Compose"', outcome: 'preserved', statusLabel: 'Survives (Same VC)' },
        { api: '@Observable / ViewModel', sampleValue: 'feed = 18 items', outcome: 'preserved', statusLabel: 'Survives (Same VC)' },
        { api: 'UserDefaults / @SceneStorage', sampleValue: 'savedDraft = "Ship Compose"', outcome: 'preserved', statusLabel: 'Survives' },
      ],
      androidStorage: [
        {
          api: 'remember { mutableStateOf(...) }',
          sampleValue: 'draft = "" (RESET!)',
          outcome: 'wiped',
          statusLabel: 'WIPED on Rotation!',
        },
        {
          api: 'ViewModel + StateFlow',
          sampleValue: 'feed = 18 items',
          outcome: 'preserved',
          statusLabel: 'Survives Config Change',
        },
        {
          api: 'rememberSaveable / SavedStateHandle',
          sampleValue: 'savedDraft = "Ship Compose"',
          outcome: 'restored',
          statusLabel: 'Restored from Bundle',
        },
      ],
      lastLog: {
        actionLabel: `Rotate Device → ${nextOrientation} (Configuration Change!)`,
        iosCallbacks: [
          { text: `Same UIViewController #${sim.iosInstanceId} kept alive` },
          { text: 'viewWillTransition(to: size, with: coordinator)' },
          { text: 'viewDidLayoutSubviews() — zero teardown or re-init' },
        ],
        androidCallbacks: [
          { text: `Activity #${prevAndroidId}: onPause() → onStop()`, danger: true },
          { text: 'onSaveInstanceState(outState) — serializes Bundle' },
          { text: `Activity #${prevAndroidId}: onDestroy() (isChangingConfigurations = true)`, danger: true },
          { text: `Activity #${nextAndroidId} created → onCreate(savedState) → onStart() → onResume()` },
        ],
        whyItMatters:
          'Unlike iOS (which simply resizes your existing ViewController), Android destroys and recreates the entire Activity on rotation — wiping plain remember {} state unless you hoist it to ViewModel or rememberSaveable.',
        calloutTone: 'warn',
      },
    });
  };

  const handleBackground = () => {
    if (!isActive) return;
    setSim({
      ...sim,
      iosState: 'Backgrounded',
      iosSwiftUiStatus: 'scenePhase = .background (.onDisappear NOT called)',
      androidState: 'STOPPED',
      androidComposeStatus: 'ON_STOP · collectAsStateWithLifecycle paused',
      iosStorage: [
        { api: '@State / VC property', sampleValue: 'draft = "Ship Compose"', outcome: 'preserved', statusLabel: 'Suspended in RAM' },
        { api: '@Observable / ViewModel', sampleValue: 'feed = 18 items', outcome: 'preserved', statusLabel: 'Suspended in RAM' },
        { api: 'UserDefaults / @SceneStorage', sampleValue: 'savedDraft = "Ship Compose"', outcome: 'preserved', statusLabel: 'Flushed to Disk' },
      ],
      androidStorage: [
        { api: 'remember { mutableStateOf(...) }', sampleValue: 'draft = "Ship Compose"', outcome: 'preserved', statusLabel: 'Still in RAM' },
        { api: 'ViewModel + StateFlow', sampleValue: 'feed = 18 items', outcome: 'preserved', statusLabel: 'Still in RAM' },
        { api: 'rememberSaveable / SavedStateHandle', sampleValue: 'savedDraft = "Ship Compose"', outcome: 'preserved', statusLabel: 'Saved to Parcelable Bundle' },
      ],
      lastLog: {
        actionLabel: 'Send to Background (Home)',
        iosCallbacks: [
          { text: 'sceneWillResignActive(_:)' },
          { text: 'sceneDidEnterBackground(_:)' },
          { text: 'SwiftUI: scenePhase transitions to .background' },
        ],
        androidCallbacks: [
          { text: 'onPause() — no longer focused' },
          { text: 'onStop() — UI no longer visible' },
          { text: 'onSaveInstanceState(outState) — snapshot saved in case OS kills process' },
        ],
        whyItMatters:
          'Android proactively runs onSaveInstanceState() right after onStop() because the OS may silently kill the background process later without ever calling onDestroy().',
        calloutTone: 'ios',
      },
    });
  };

  const handleForeground = () => {
    if (!isBackgrounded) return;
    setSim({
      ...sim,
      iosState: 'Active',
      iosSwiftUiStatus: 'scenePhase = .active (.task resumed)',
      androidState: 'RESUMED',
      androidComposeStatus: 'ON_RESUME · Flow collection resumed',
      lastLog: {
        actionLabel: 'Return to Foreground',
        iosCallbacks: [
          { text: 'sceneWillEnterForeground(_:)' },
          { text: 'sceneDidBecomeActive(_:)' },
          { text: `Same UIViewController #${sim.iosInstanceId} interactive immediately` },
        ],
        androidCallbacks: [
          { text: 'onRestart() — process survived in background' },
          { text: 'onStart() → onResume()' },
          { text: `Same Activity #${sim.androidInstanceId} interactive immediately` },
        ],
        whyItMatters:
          'When the OS did not reclaim memory while backgrounded, both iOS and Android resume the exact same instance without recreating state.',
        calloutTone: 'android',
      },
    });
  };

  const handleProcessDeath = () => {
    if (!isLaunched) return;
    const nextIosId = sim.iosInstanceId + 1;
    const nextAndroidId = sim.androidInstanceId + 1;

    setSim({
      ...sim,
      iosState: 'Active',
      iosInstanceId: nextIosId,
      iosSwiftUiStatus: 'Cold relaunch · @SceneStorage restored',
      androidState: 'RESUMED',
      androidInstanceId: nextAndroidId,
      androidComposeStatus: 'Restored process · Bundle rehydrated',
      rotationShockTick: sim.rotationShockTick + 1,
      iosStorage: [
        { api: '@State / VC property', sampleValue: 'draft = "" (WIPED)', outcome: 'wiped', statusLabel: 'Wiped by Jetsam' },
        { api: '@Observable / ViewModel', sampleValue: 'feed = [] (WIPED)', outcome: 'wiped', statusLabel: 'Wiped by Jetsam' },
        { api: 'UserDefaults / @SceneStorage', sampleValue: 'savedDraft = "Ship Compose"', outcome: 'restored', statusLabel: 'Survived Process Death' },
      ],
      androidStorage: [
        { api: 'remember { mutableStateOf(...) }', sampleValue: 'draft = "" (WIPED)', outcome: 'wiped', statusLabel: 'Wiped (RAM Lost)' },
        { api: 'ViewModel + StateFlow', sampleValue: 'feed = [] (WIPED!)', outcome: 'wiped', statusLabel: 'WIPED (New Process!)' },
        {
          api: 'rememberSaveable / SavedStateHandle',
          sampleValue: 'savedDraft = "Ship Compose"',
          outcome: 'restored',
          statusLabel: 'Restored via Bundle!',
        },
      ],
      lastLog: {
        actionLabel: 'OS Process Death & Restore',
        iosCallbacks: [
          { text: 'Jetsam terminates suspended process (no deinit)', danger: true },
          { text: `User returns → Cold launch → UIViewController #${nextIosId} viewDidLoad()` },
          { text: '@SceneStorage / UserDefaults values restored' },
        ],
        androidCallbacks: [
          { text: 'LMKD kills background process (onDestroy() NOT called!)', danger: true },
          { text: `User returns → New OS Process → Activity #${nextAndroidId} onCreate(savedBundle)` },
          { text: 'New ViewModel created with restored SavedStateHandle + rememberSaveable' },
        ],
        whyItMatters:
          'ViewModel survives rotation, NOT OS process death! Critical transient input and navigation arguments must live in SavedStateHandle or rememberSaveable (backed by the system Parcelable Bundle).',
        calloutTone: 'danger',
      },
    });
  };

  const handleFinish = () => {
    if (!isLaunched) return;
    setSim({
      ...sim,
      iosState: 'Deallocated',
      iosSwiftUiStatus: '.onDisappear fired · .task cancelled',
      androidState: 'DESTROYED',
      androidComposeStatus: 'Disposed · viewModelScope cancelled',
      iosStorage: [
        { api: '@State / VC property', sampleValue: 'deallocated', outcome: 'cleared', statusLabel: 'Deallocated' },
        { api: '@Observable / ViewModel', sampleValue: 'deallocated', outcome: 'cleared', statusLabel: 'Deallocated' },
        { api: 'UserDefaults / @SceneStorage', sampleValue: 'savedDraft = "Ship Compose"', outcome: 'preserved', statusLabel: 'Still in UserDefaults' },
      ],
      androidStorage: [
        { api: 'remember { mutableStateOf(...) }', sampleValue: 'disposed', outcome: 'cleared', statusLabel: 'Disposed' },
        { api: 'ViewModel + StateFlow', sampleValue: 'onCleared() called', outcome: 'cleared', statusLabel: 'Cleared Permanently' },
        { api: 'rememberSaveable / SavedStateHandle', sampleValue: 'discarded (user finish)', outcome: 'cleared', statusLabel: 'Cleared on Finish' },
      ],
      lastLog: {
        actionLabel: 'Navigate Back (Finish)',
        iosCallbacks: [
          { text: 'viewWillDisappear() → viewDidDisappear()' },
          { text: `UIViewController #${sim.iosInstanceId} deinit — SwiftUI .task cancelled` },
        ],
        androidCallbacks: [
          { text: 'onPause() → onStop() → onDestroy() (isFinishing = true)' },
          { text: 'ViewModel.onCleared() — cancels viewModelScope cleanly' },
        ],
        whyItMatters:
          'When the user explicitly pops/finishes the screen, Android finally clears the ViewModel and discards saved instance state — matching UIViewController deinit.',
        calloutTone: 'ios',
      },
    });
  };

  const handleReset = () => {
    setSim(createInitialState());
  };

  return (
    <section className="pg-root" aria-label="Lifecycle and Process Death Simulator">
      <div className="pg-header">
        <div className="pg-header-copy">
          <span className="pg-eyebrow">
            <Activity size={13} aria-hidden="true" />
            Interactive Playground · Lifecycle &amp; State Survival
          </span>
          <h4 className="pg-title">Activity / Compose vs. UIViewController / SwiftUI Lifecycle</h4>
          <p className="pg-subtitle">
            Trigger real OS events to watch instance identity, lifecycle states, and every state container survive or get wiped side-by-side.
          </p>
        </div>
        <span className="pg-badge pg-badge--neutral pg-badge--mono">
          <Smartphone size={12} aria-hidden="true" />
          {sim.orientation}
        </span>
      </div>

      <div className="pg-toolbar" role="toolbar" aria-label="Lifecycle simulation events">
        <button
          type="button"
          className="pg-btn pg-btn--primary"
          onClick={handleLaunch}
          disabled={isLaunched}
        >
          <Play size={14} aria-hidden="true" />
          Launch Screen
        </button>
        <button
          type="button"
          className="pg-btn pg-btn--warn"
          onClick={handleRotate}
          disabled={!isActive}
        >
          <RotateCw size={14} aria-hidden="true" />
          Rotate Device (Config Change!)
        </button>
        <button
          type="button"
          className="pg-btn"
          onClick={handleBackground}
          disabled={!isActive}
        >
          <Home size={14} aria-hidden="true" />
          Send to Background (Home)
        </button>
        <button
          type="button"
          className="pg-btn"
          onClick={handleForeground}
          disabled={!isBackgrounded}
        >
          <Sparkles size={14} aria-hidden="true" />
          Return to Foreground
        </button>
        <button
          type="button"
          className="pg-btn pg-btn--danger"
          onClick={handleProcessDeath}
          disabled={!isLaunched}
        >
          <Skull size={14} aria-hidden="true" />
          OS Process Death &amp; Restore
        </button>
        <button
          type="button"
          className="pg-btn"
          onClick={handleFinish}
          disabled={!isLaunched}
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Navigate Back (Finish)
        </button>
        <button
          type="button"
          className="pg-btn pg-btn--ghost"
          onClick={handleReset}
        >
          <RotateCcw size={14} aria-hidden="true" />
          Reset
        </button>
      </div>

      <div className="pg-body">
        <div className="pg-split">
          {/* iOS Panel */}
          <div className="pg-panel pg-panel--ios">
            <div className="pg-panel-header">
              <span className="pg-panel-title">iOS · UIViewController / SwiftUI</span>
              <span className="pg-badge pg-badge--ios pg-badge--mono">
                {sim.iosInstanceId === 0 ? 'VC #0' : `VC #${sim.iosInstanceId}`}
              </span>
            </div>
            <div className="pg-panel-body">
              <div className="pg-lc-track" role="list" aria-label="iOS lifecycle states">
                {IOS_STATES.map((st) => {
                  const active = sim.iosState === st;
                  const destroyed = active && st === 'Deallocated';
                  return (
                    <div
                      key={st}
                      role="listitem"
                      className={`pg-lc-state${
                        destroyed
                          ? ' pg-lc-state--destroyed'
                          : active
                          ? ' pg-lc-state--active-ios'
                          : ''
                      }`}
                    >
                      {st}
                    </div>
                  );
                })}
              </div>

              <div className="pg-lc-meta-row">
                <span className="pg-lc-meta-label">SwiftUI hooks</span>
                <span className="pg-lc-meta-value">{sim.iosSwiftUiStatus}</span>
              </div>

              <div className="pg-matrix">
                <span className="pg-matrix-title">State Survival Matrix (iOS)</span>
                {sim.iosStorage.map((item) => (
                  <div
                    key={item.api}
                    className={`pg-matrix-row${
                      item.outcome === 'wiped' ? ' pg-matrix-row--wiped' : ''
                    }${item.outcome === 'restored' ? ' pg-matrix-row--restored' : ''}`}
                  >
                    <div className="pg-matrix-name">
                      <span className="pg-matrix-api">{item.api}</span>
                      <span className="pg-matrix-val">{item.sampleValue}</span>
                    </div>
                    <span className={outcomeBadgeClass(item.outcome)}>{item.statusLabel}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Android Panel */}
          <div
            key={`android-${sim.rotationShockTick}`}
            className={`pg-panel pg-panel--android${sim.rotationShockTick > 0 ? ' pg-lc-flash' : ''}`}
          >
            <div className="pg-panel-header">
              <span className="pg-panel-title">Android · Activity / Compose</span>
              <span
                className={`pg-badge pg-badge--mono ${
                  sim.androidInstanceId > 1 ? 'pg-badge--warn' : 'pg-badge--android'
                }`}
              >
                {sim.androidInstanceId === 0
                  ? 'Activity #0'
                  : `Activity #${sim.androidInstanceId}`}
              </span>
            </div>
            <div className="pg-panel-body">
              <div className="pg-lc-track" role="list" aria-label="Android lifecycle states">
                {ANDROID_STATES.map((st) => {
                  const active = sim.androidState === st;
                  const destroyed = active && st === 'DESTROYED';
                  return (
                    <div
                      key={st}
                      role="listitem"
                      className={`pg-lc-state${
                        destroyed
                          ? ' pg-lc-state--destroyed'
                          : active
                          ? ' pg-lc-state--active-android'
                          : ''
                      }`}
                    >
                      {st}
                    </div>
                  );
                })}
              </div>

              <div className="pg-lc-meta-row">
                <span className="pg-lc-meta-label">Compose host</span>
                <span className="pg-lc-meta-value">{sim.androidComposeStatus}</span>
              </div>

              <div className="pg-matrix">
                <span className="pg-matrix-title">State Survival Matrix (Android)</span>
                {sim.androidStorage.map((item) => (
                  <div
                    key={item.api}
                    className={`pg-matrix-row${
                      item.outcome === 'wiped' ? ' pg-matrix-row--wiped' : ''
                    }${item.outcome === 'restored' ? ' pg-matrix-row--restored' : ''}`}
                  >
                    <div className="pg-matrix-name">
                      <span className="pg-matrix-api">{item.api}</span>
                      <span className="pg-matrix-val">{item.sampleValue}</span>
                    </div>
                    <span className={outcomeBadgeClass(item.outcome)}>{item.statusLabel}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Synchronized Callback Event Log */}
        <div className="pg-log-box">
          <div className="pg-log-header">
            <span>Synchronized Callback Order</span>
            <span className="pg-badge pg-badge--neutral">{sim.lastLog.actionLabel}</span>
          </div>
          <div className="pg-log-grid">
            <div className="pg-log-col">
              <span className="pg-log-col-title pg-log-col-title--ios">iOS Callbacks</span>
              <ol className="pg-callback-list">
                {sim.lastLog.iosCallbacks.map((cb, idx) => (
                  <li
                    key={`${cb.text}-${idx}`}
                    className={`pg-callback-item${cb.danger ? ' pg-callback-item--danger' : ''}`}
                  >
                    <span className="pg-callback-step">{idx + 1}</span>
                    <span>{cb.text}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="pg-log-col">
              <span className="pg-log-col-title pg-log-col-title--android">Android Callbacks</span>
              <ol className="pg-callback-list">
                {sim.lastLog.androidCallbacks.map((cb, idx) => (
                  <li
                    key={`${cb.text}-${idx}`}
                    className={`pg-callback-item${cb.danger ? ' pg-callback-item--danger' : ''}`}
                  >
                    <span className="pg-callback-step">{idx + 1}</span>
                    <span>{cb.text}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        {/* Why This Matters Callout */}
        <div className={`pg-callout pg-callout--${sim.lastLog.calloutTone}`} role="status" aria-live="polite">
          <AlertTriangle size={17} className="pg-callout-icon" aria-hidden="true" />
          <div>
            <strong>Why this matters: </strong>
            {sim.lastLog.whyItMatters}
          </div>
        </div>
      </div>
    </section>
  );
}
