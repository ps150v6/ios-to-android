import { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Filter,
  GitBranch,
  Heart,
  RotateCcw,
  ShieldCheck,
  ShieldOff,
  Zap,
} from 'lucide-react';
import './playgrounds.css';

type NodeId = 'FeedScreen' | 'HeaderBar' | 'FilterBar' | 'CounterBanner' | 'ArticleList';
type FilterTab = 'All' | 'Compose' | 'SwiftUI';
type LastTrigger = 'initial' | 'like' | 'tab';

interface NodeMetrics {
  androidCount: number;
  androidLast: 'recomposed' | 'skipped';
  androidReason: string;
  iosCount: number;
  iosLast: 'evaluated' | 'unchanged';
  iosReason: string;
}

const FILTER_TABS: FilterTab[] = ['All', 'Compose', 'SwiftUI'];

function createInitialMetrics(): Record<NodeId, NodeMetrics> {
  return {
    FeedScreen: {
      androidCount: 1,
      androidLast: 'recomposed',
      androidReason: 'Initial composition rendered the root FeedScreen scope.',
      iosCount: 1,
      iosLast: 'evaluated',
      iosReason: 'Initial SwiftUI body evaluation created the view tree.',
    },
    HeaderBar: {
      androidCount: 1,
      androidLast: 'recomposed',
      androidReason: 'Initial composition with title = "Bridge Feed" (immutable String).',
      iosCount: 1,
      iosLast: 'evaluated',
      iosReason: 'Initial body evaluation with String value type title.',
    },
    FilterBar: {
      androidCount: 1,
      androidLast: 'recomposed',
      androidReason: 'Initial composition with selectedTab = All and onSelect lambda.',
      iosCount: 1,
      iosLast: 'evaluated',
      iosReason: 'Initial body evaluation with selectedTab = .all.',
    },
    CounterBanner: {
      androidCount: 1,
      androidLast: 'recomposed',
      androidReason: 'Initial composition reading likeCount = 0.',
      iosCount: 1,
      iosLast: 'evaluated',
      iosReason: 'Initial body evaluation reading likeCount = 0.',
    },
    ArticleList: {
      androidCount: 1,
      androidLast: 'recomposed',
      androidReason: 'Initial composition rendering the articles collection.',
      iosCount: 1,
      iosLast: 'evaluated',
      iosReason: 'Initial body evaluation rendering [Article] value-type array.',
    },
  };
}

export function RecompositionVisualizer() {
  const [likeCount, setLikeCount] = useState(0);
  const [selectedTab, setSelectedTab] = useState<FilterTab>('All');
  const [immutableList, setImmutableList] = useState(false);
  const [strongSkipping, setStrongSkipping] = useState(false);
  const [pulseTick, setPulseTick] = useState(0);
  const [lastTrigger, setLastTrigger] = useState<LastTrigger>('initial');
  const [selectedNode, setSelectedNode] = useState<NodeId>('ArticleList');
  const [metrics, setMetrics] = useState<Record<NodeId, NodeMetrics>>(() => createInitialMetrics());

  const handleIncrementLike = () => {
    const nextLikes = likeCount + 1;
    setLikeCount(nextLikes);
    setLastTrigger('like');
    setPulseTick((t) => t + 1);

    const articleListRecomposedAndroid = !immutableList && !strongSkipping;

    setMetrics((prev) => ({
      FeedScreen: {
        androidCount: prev.FeedScreen.androidCount + 1,
        androidLast: 'recomposed',
        androidReason: `likeCount changed (${likeCount} → ${nextLikes}). FeedScreen reads likeCount to pass it down, so its restartable scope recomposes.`,
        iosCount: prev.FeedScreen.iosCount + 1,
        iosLast: 'evaluated',
        iosReason: `@State likeCount mutated (${likeCount} → ${nextLikes}), invalidating FeedScreen.body so SwiftUI diffs its child structs.`,
      },
      HeaderBar: {
        androidCount: prev.HeaderBar.androidCount,
        androidLast: 'skipped',
        androidReason: 'Skipped! String is guaranteed immutable/stable by the Compose compiler and "Bridge Feed" == "Bridge Feed".',
        iosCount: prev.HeaderBar.iosCount,
        iosLast: 'unchanged',
        iosReason: 'Unchanged! SwiftUI compares HeaderBar struct fields; title String is identical, so HeaderBar.body is never invoked.',
      },
      FilterBar: {
        androidCount: prev.FilterBar.androidCount,
        androidLast: 'skipped',
        androidReason: strongSkipping
          ? 'Skipped! selectedTab is unchanged, and Strong Skipping auto-remembers the onSelect lambda even if it captures unstable state.'
          : 'Skipped! selectedTab is unchanged and onSelect only captures a stable state setter, so Compose memoized the lambda.',
        iosCount: prev.FilterBar.iosCount,
        iosLast: 'unchanged',
        iosReason: 'Unchanged! selectedTab enum value did not change (note: storing closures in SwiftUI Views can defeat POD diffing unless Equatable is implemented).',
      },
      CounterBanner: {
        androidCount: prev.CounterBanner.androidCount + 1,
        androidLast: 'recomposed',
        androidReason: `Recomposed! Its parameter likeCount changed from ${likeCount} to ${nextLikes}.`,
        iosCount: prev.CounterBanner.iosCount + 1,
        iosLast: 'evaluated',
        iosReason: `Body evaluated! CounterBanner.likeCount changed from ${likeCount} to ${nextLikes}.`,
      },
      ArticleList: {
        androidCount: prev.ArticleList.androidCount + (articleListRecomposedAndroid ? 1 : 0),
        androidLast: articleListRecomposedAndroid ? 'recomposed' : 'skipped',
        androidReason: immutableList
          ? 'Skipped! kotlinx.collections.immutable.ImmutableList<Article> is marked @Immutable, so Compose safely skips via structural equality (==).'
          : strongSkipping
          ? 'Skipped via Strong Skipping (Kotlin 2.0.20+)! Even though List<Article> is unstable, Strong Skipping compares unstable params by instance identity (===), and the articles reference did not change.'
          : 'Recomposed unnecessarily! kotlin.collections.List<T> is a read-only interface that could be backed by a mutable ArrayList — without ImmutableList or Strong Skipping, Compose cannot trust it did not mutate in place.',
        iosCount: prev.ArticleList.iosCount,
        iosLast: 'unchanged',
        iosReason: 'Unchanged! Swift Array<Article> is a copy-on-write struct (value type), so SwiftUI diffs its value safely without needing any ImmutableList wrapper.',
      },
    }));
  };

  const handleSwitchTab = () => {
    const nextTab = FILTER_TABS[(FILTER_TABS.indexOf(selectedTab) + 1) % FILTER_TABS.length];
    setSelectedTab(nextTab);
    setLastTrigger('tab');
    setPulseTick((t) => t + 1);

    setMetrics((prev) => ({
      FeedScreen: {
        androidCount: prev.FeedScreen.androidCount + 1,
        androidLast: 'recomposed',
        androidReason: `selectedTab changed (${selectedTab} → ${nextTab}), recomposing FeedScreen to pass the updated tab and filtered articles.`,
        iosCount: prev.FeedScreen.iosCount + 1,
        iosLast: 'evaluated',
        iosReason: `@State selectedTab mutated (${selectedTab} → ${nextTab}), triggering FeedScreen.body evaluation.`,
      },
      HeaderBar: {
        androidCount: prev.HeaderBar.androidCount,
        androidLast: 'skipped',
        androidReason: 'Skipped! HeaderBar only depends on title, which did not change.',
        iosCount: prev.HeaderBar.iosCount,
        iosLast: 'unchanged',
        iosReason: 'Unchanged! HeaderBar.title remained identical.',
      },
      FilterBar: {
        androidCount: prev.FilterBar.androidCount + 1,
        androidLast: 'recomposed',
        androidReason: `Recomposed! selectedTab changed from "${selectedTab}" to "${nextTab}".`,
        iosCount: prev.FilterBar.iosCount + 1,
        iosLast: 'evaluated',
        iosReason: `Body evaluated! selectedTab changed from .${selectedTab.toLowerCase()} to .${nextTab.toLowerCase()}.`,
      },
      CounterBanner: {
        androidCount: prev.CounterBanner.androidCount,
        androidLast: 'skipped',
        androidReason: `Skipped! likeCount (${likeCount}) is an Int primitive and did not change.`,
        iosCount: prev.CounterBanner.iosCount,
        iosLast: 'unchanged',
        iosReason: `Unchanged! likeCount (${likeCount}) did not change.`,
      },
      ArticleList: {
        androidCount: prev.ArticleList.androidCount + 1,
        androidLast: 'recomposed',
        androidReason: `Recomposed! Switching tabs to "${nextTab}" produced a new filtered articles list.`,
        iosCount: prev.ArticleList.iosCount + 1,
        iosLast: 'evaluated',
        iosReason: `Body evaluated! Filtered [Article] array changed for tab .${nextTab.toLowerCase()}.`,
      },
    }));
  };

  const handleReset = () => {
    setLikeCount(0);
    setSelectedTab('All');
    setLastTrigger('initial');
    setPulseTick(0);
    setMetrics(createInitialMetrics());
  };

  const listTypeLabel = immutableList ? 'ImmutableList<Article>' : 'List<Article>';

  const nodeMeta: Record<NodeId, { androidProps: string; iosProps: string }> = {
    FeedScreen: {
      androidProps: `likes = ${likeCount}, tab = "${selectedTab}"`,
      iosProps: `@State likes = ${likeCount}, tab = .${selectedTab.toLowerCase()}`,
    },
    HeaderBar: {
      androidProps: 'title: String = "Bridge Feed"',
      iosProps: 'let title: String = "Bridge Feed"',
    },
    FilterBar: {
      androidProps: `selectedTab = "${selectedTab}", onSelect: (Tab) -> Unit`,
      iosProps: `let selectedTab: Tab = .${selectedTab.toLowerCase()}`,
    },
    CounterBanner: {
      androidProps: `likeCount: Int = ${likeCount}`,
      iosProps: `let likeCount: Int = ${likeCount}`,
    },
    ArticleList: {
      androidProps: `articles: ${listTypeLabel}`,
      iosProps: 'let articles: [Article] // value type',
    },
  };

  const childNodes: NodeId[] = ['HeaderBar', 'FilterBar', 'CounterBanner', 'ArticleList'];
  const activeInfo = metrics[selectedNode];

  const renderAndroidNode = (id: NodeId) => {
    const m = metrics[id];
    const isRecomposed = m.androidLast === 'recomposed' && lastTrigger !== 'initial';
    const isSkipped = m.androidLast === 'skipped' && lastTrigger !== 'initial';
    return (
      <button
        key={`${id}-and-${isRecomposed ? pulseTick : 0}`}
        type="button"
        className={`pg-node-btn${selectedNode === id ? ' pg-node-btn--selected' : ''}${
          isRecomposed ? ' pg-node-btn--recomposed' : isSkipped ? ' pg-node-btn--skipped' : ''
        }`}
        aria-pressed={selectedNode === id}
        onClick={() => setSelectedNode(id)}
      >
        <div className="pg-node-main">
          <span className="pg-node-name">{id}</span>
          <span className="pg-node-props">{nodeMeta[id].androidProps}</span>
        </div>
        <div className="pg-node-status">
          {isSkipped ? (
            <span className="pg-badge pg-badge--android">
              <CheckCircle2 size={11} aria-hidden="true" />
              Skipped (#{m.androidCount})
            </span>
          ) : (
            <span className={`pg-badge ${lastTrigger === 'initial' ? 'pg-badge--neutral' : 'pg-badge--warn'}`}>
              <Zap size={11} aria-hidden="true" />
              Recomposed (#{m.androidCount})
            </span>
          )}
        </div>
      </button>
    );
  };

  const renderIosNode = (id: NodeId) => {
    const m = metrics[id];
    const isEvaluated = m.iosLast === 'evaluated' && lastTrigger !== 'initial';
    const isUnchanged = m.iosLast === 'unchanged' && lastTrigger !== 'initial';
    return (
      <button
        key={`${id}-ios-${isEvaluated ? pulseTick : 0}`}
        type="button"
        className={`pg-node-btn${selectedNode === id ? ' pg-node-btn--selected' : ''}${
          isEvaluated ? ' pg-node-btn--evaluated-ios' : ''
        }`}
        aria-pressed={selectedNode === id}
        onClick={() => setSelectedNode(id)}
      >
        <div className="pg-node-main">
          <span className="pg-node-name">{id}</span>
          <span className="pg-node-props">{nodeMeta[id].iosProps}</span>
        </div>
        <div className="pg-node-status">
          {isUnchanged ? (
            <span className="pg-badge pg-badge--neutral">
              <CheckCircle2 size={11} aria-hidden="true" />
              Unchanged (#{m.iosCount})
            </span>
          ) : (
            <span className={`pg-badge ${lastTrigger === 'initial' ? 'pg-badge--neutral' : 'pg-badge--ios'}`}>
              <Cpu size={11} aria-hidden="true" />
              Body Eval (#{m.iosCount})
            </span>
          )}
        </div>
      </button>
    );
  };

  return (
    <section className="pg-root" aria-label="Compose Recomposition and SwiftUI Invalidation Visualizer">
      <div className="pg-header">
        <div className="pg-header-copy">
          <span className="pg-eyebrow">
            <GitBranch size={13} aria-hidden="true" />
            Interactive Playground · Recomposition &amp; Smart Skipping
          </span>
          <h4 className="pg-title">Compose Recomposition vs. SwiftUI Body Invalidation</h4>
          <p className="pg-subtitle">
            Mutate localized state and toggle Compose stability rules to see why <code className="pg-code-inline">List&lt;T&gt;</code> behaves differently from Swift&apos;s value-type <code className="pg-code-inline">[T]</code>.
          </p>
        </div>
        <span className="pg-badge pg-badge--mono pg-badge--neutral">
          Likes: {likeCount} · Tab: {selectedTab}
        </span>
      </div>

      {/* Interactive Controls */}
      <div className="pg-toolbar" role="toolbar" aria-label="Recomposition actions">
        <button type="button" className="pg-btn pg-btn--primary" onClick={handleIncrementLike}>
          <Heart size={14} aria-hidden="true" />
          Increment Like Count
        </button>
        <button type="button" className="pg-btn pg-btn--ios" onClick={handleSwitchTab}>
          <Filter size={14} aria-hidden="true" />
          Switch Filter Tab ({selectedTab})
        </button>
        <button
          type="button"
          className="pg-btn"
          aria-pressed={immutableList}
          onClick={() => setImmutableList((v) => !v)}
        >
          {immutableList ? (
            <ShieldCheck size={14} aria-hidden="true" />
          ) : (
            <ShieldOff size={14} aria-hidden="true" />
          )}
          List: {immutableList ? 'ImmutableList (Stable)' : 'List (Unstable)'}
        </button>
        <button
          type="button"
          className="pg-btn"
          aria-pressed={strongSkipping}
          onClick={() => setStrongSkipping((v) => !v)}
        >
          <Zap size={14} aria-hidden="true" />
          Strong Skipping: {strongSkipping ? 'ON (Kotlin 2.0.20+)' : 'OFF (Legacy)'}
        </button>
        <button type="button" className="pg-btn pg-btn--ghost" onClick={handleReset}>
          <RotateCcw size={14} aria-hidden="true" />
          Reset Counters
        </button>
      </div>

      <div className="pg-body">
        <div className="pg-split">
          {/* Android Compose Tree */}
          <div className="pg-panel pg-panel--android">
            <div className="pg-panel-header">
              <span className="pg-panel-title">Android · Jetpack Compose Tree</span>
              <span className={`pg-badge ${strongSkipping ? 'pg-badge--android' : 'pg-badge--warn'}`}>
                {strongSkipping ? 'Strong Skipping ON' : 'Legacy Skipping'}
              </span>
            </div>
            <div className="pg-panel-body">
              <div className="pg-tree">
                {renderAndroidNode('FeedScreen')}
                <div className="pg-tree-children">
                  {childNodes.map((child) => renderAndroidNode(child))}
                </div>
              </div>
            </div>
          </div>

          {/* SwiftUI View Tree */}
          <div className="pg-panel pg-panel--ios">
            <div className="pg-panel-header">
              <span className="pg-panel-title">iOS · SwiftUI View Tree</span>
              <span className="pg-badge pg-badge--ios">Value-Type Diffing</span>
            </div>
            <div className="pg-panel-body">
              <div className="pg-tree">
                {renderIosNode('FeedScreen')}
                <div className="pg-tree-children">
                  {childNodes.map((child) => renderIosNode(child))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Click-to-Inspect Node Explanation */}
        <div className="pg-inspector" role="region" aria-live="polite" aria-label="Selected node details">
          <div className="pg-inspector-head">
            <span className="pg-panel-title">
              Node Inspector · <code className="pg-code-inline">{selectedNode}</code>
            </span>
            <span className="pg-badge pg-badge--neutral">Click any node above to inspect why</span>
          </div>
          <div className="pg-inspector-grid">
            <div className="pg-inspector-card">
              <h5 style={{ color: 'var(--pg-android)' }}>
                Android Compose · {activeInfo.androidLast === 'skipped' ? 'Skipped' : `Recomposed (#${activeInfo.androidCount})`}
              </h5>
              <div>{activeInfo.androidReason}</div>
            </div>
            <div className="pg-inspector-card">
              <h5 style={{ color: 'var(--pg-ios)' }}>
                iOS SwiftUI · {activeInfo.iosLast === 'unchanged' ? 'Unchanged' : `Body Evaluated (#${activeInfo.iosCount})`}
              </h5>
              <div>{activeInfo.iosReason}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
