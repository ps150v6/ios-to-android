import { useState, type CSSProperties, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Info,
  Layers,
  MousePointerClick,
  Sparkles,
} from 'lucide-react';
import './playgrounds.css';

type ContainerType = 'column' | 'row' | 'box';
type AlignmentMode = 'start' | 'center' | 'end' | 'space-between';
type ModifierKind = 'padding' | 'background' | 'clip' | 'border' | 'clickable';

interface ModifierStep {
  id: ModifierKind;
  enabled: boolean;
  kotlinLabel: string;
  swiftLabel: string;
}

const DEFAULT_PIPELINE: ModifierStep[] = [
  {
    id: 'padding',
    enabled: true,
    kotlinLabel: '.padding(16.dp)',
    swiftLabel: '.padding(16)',
  },
  {
    id: 'clip',
    enabled: true,
    kotlinLabel: '.clip(RoundedCornerShape(12.dp))',
    swiftLabel: '.clipShape(RoundedRectangle(cornerRadius: 12))',
  },
  {
    id: 'background',
    enabled: true,
    kotlinLabel: '.background(Color(0x1A1E8E3E))',
    swiftLabel: '.background(Color.green.opacity(0.12))',
  },
  {
    id: 'border',
    enabled: true,
    kotlinLabel: '.border(2.dp, AccentGreen, RoundedCornerShape(12.dp))',
    swiftLabel: '.overlay(RoundedRectangle(cornerRadius: 12).stroke(.green, lineWidth: 2))',
  },
  {
    id: 'clickable',
    enabled: true,
    kotlinLabel: '.clickable { taps++ }',
    swiftLabel: '.onTapGesture { taps += 1 }',
  },
];

function getComposeContainerHeader(container: ContainerType, align: AlignmentMode): string {
  if (container === 'column') {
    const hAlign =
      align === 'center'
        ? 'Alignment.CenterHorizontally'
        : align === 'end'
        ? 'Alignment.End'
        : 'Alignment.Start';
    const vArr =
      align === 'space-between' ? 'Arrangement.SpaceBetween' : 'Arrangement.spacedBy(8.dp)';
    return `Column(\n  horizontalAlignment = ${hAlign},\n  verticalArrangement = ${vArr},`;
  }
  if (container === 'row') {
    const hArr =
      align === 'center'
        ? 'Arrangement.Center'
        : align === 'end'
        ? 'Arrangement.End'
        : align === 'space-between'
        ? 'Arrangement.SpaceBetween'
        : 'Arrangement.spacedBy(8.dp)';
    return `Row(\n  verticalAlignment = Alignment.CenterVertically,\n  horizontalArrangement = ${hArr},`;
  }
  const boxAlign =
    align === 'center'
      ? 'Alignment.Center'
      : align === 'end'
      ? 'Alignment.BottomEnd'
      : 'Alignment.TopStart';
  return `Box(\n  contentAlignment = ${boxAlign},`;
}

function getSwiftContainerOpen(container: ContainerType, align: AlignmentMode): { open: string; spacer: boolean } {
  if (container === 'column') {
    const swAlign =
      align === 'center' ? '.center' : align === 'end' ? '.trailing' : '.leading';
    return {
      open: `VStack(alignment: ${swAlign}, spacing: 8) {`,
      spacer: align === 'space-between',
    };
  }
  if (container === 'row') {
    return {
      open: `HStack(alignment: .center, spacing: 8) {`,
      spacer: align === 'space-between',
    };
  }
  const zAlign =
    align === 'center' ? '.center' : align === 'end' ? '.bottomTrailing' : '.topLeading';
  return {
    open: `ZStack(alignment: ${zAlign}) {`,
    spacer: false,
  };
}

function explainOrder(active: ModifierStep[], container: ContainerType, align: AlignmentMode): {
  tone: 'warn' | 'android' | 'ios';
  text: string;
} {
  const indexOf = (id: ModifierKind) => active.findIndex((m) => m.id === id);
  const padIdx = indexOf('padding');
  const bgIdx = indexOf('background');
  const clipIdx = indexOf('clip');
  const clickIdx = indexOf('clickable');

  if (container === 'box' && align === 'space-between') {
    return {
      tone: 'ios',
      text: 'Box / ZStack overlays children on the Z-axis rather than distributing along a primary axis, so SpaceBetween collapses to TopStart / .topLeading alignment.',
    };
  }

  if (padIdx !== -1 && bgIdx !== -1 && padIdx < bgIdx) {
    return {
      tone: 'warn',
      text: 'Classic Padding Trap: in Compose, padding() BEFORE background() creates outer margin around the background! In SwiftUI, modifiers apply inside-out, so the exact visual equivalent puts .background() first and .padding() outside it.',
    };
  }

  if (bgIdx !== -1 && clipIdx !== -1 && bgIdx < clipIdx) {
    return {
      tone: 'warn',
      text: 'Clip Order Gotcha: background() runs BEFORE clip(), so the background paints with square corners outside the clip mask. Move clip() ABOVE background() in Compose to round the background fill.',
    };
  }

  if (padIdx !== -1 && clickIdx !== -1 && padIdx < clickIdx) {
    return {
      tone: 'warn',
      text: 'Shrunk Hit Target: padding() wraps OUTSIDE clickable(), so the 16dp outer ring is a dead zone that ignores taps and clips the touch ripple. Place clickable() ABOVE padding() to enlarge the tap target.',
    };
  }

  if (clickIdx !== -1 && padIdx !== -1 && clickIdx < padIdx) {
    return {
      tone: 'android',
      text: 'Generous Touch Target: clickable() wraps OUTSIDE padding(), so taps anywhere inside the 16dp padded margin register and ripple smoothly (matching 48dp accessibility touch targets).',
    };
  }

  if (bgIdx !== -1 && padIdx !== -1 && bgIdx < padIdx) {
    return {
      tone: 'android',
      text: 'Clean Inner Padding: background() wraps OUTSIDE padding(), painting the tinted surface across the full padded box — just like .padding(16).background(...) in SwiftUI.',
    };
  }

  return {
    tone: 'ios',
    text: 'Compose evaluates Modifier chains outside-in (top → bottom wraps outer → inner), whereas SwiftUI wraps views inside-out (top → bottom wraps inner → outer).',
  };
}

export function LayoutModifierSandbox() {
  const [container, setContainer] = useState<ContainerType>('column');
  const [alignment, setAlignment] = useState<AlignmentMode>('center');
  const [pipeline, setPipeline] = useState<ModifierStep[]>(DEFAULT_PIPELINE);
  const [taps, setTaps] = useState(0);
  const [rippleTick, setRippleTick] = useState(0);
  const [presetToggle, setPresetToggle] = useState({ pad: false, click: false, clip: false });

  const activeModifiers = pipeline.filter((m) => m.enabled);
  const clickableEnabled = activeModifiers.some((m) => m.id === 'clickable');

  const moveStep = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= pipeline.length) return;
    setPipeline((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const toggleStep = (id: ModifierKind) => {
    setPipeline((prev) =>
      prev.map((step) => (step.id === id ? { ...step, enabled: !step.enabled } : step))
    );
  };

  const applyPresetOrder = (order: ModifierKind[], enabledIds: ModifierKind[]) => {
    const byId = new Map(DEFAULT_PIPELINE.map((item) => [item.id, item]));
    const next: ModifierStep[] = order.map((id) => {
      const base = byId.get(id)!;
      return { ...base, enabled: enabledIds.includes(id) };
    });
    setPipeline(next);
  };

  const handlePaddingTrapPreset = () => {
    const nextFlip = !presetToggle.pad;
    setPresetToggle((prev) => ({ ...prev, pad: nextFlip }));
    if (nextFlip) {
      applyPresetOrder(
        ['padding', 'background', 'clip', 'border', 'clickable'],
        ['padding', 'background', 'border']
      );
    } else {
      applyPresetOrder(
        ['clip', 'background', 'padding', 'border', 'clickable'],
        ['clip', 'background', 'padding', 'border']
      );
    }
  };

  const handleClickablePreset = () => {
    const nextFlip = !presetToggle.click;
    setPresetToggle((prev) => ({ ...prev, click: nextFlip }));
    if (nextFlip) {
      applyPresetOrder(
        ['padding', 'clickable', 'clip', 'background', 'border'],
        ['padding', 'clickable', 'clip', 'background', 'border']
      );
    } else {
      applyPresetOrder(
        ['clickable', 'clip', 'background', 'padding', 'border'],
        ['clickable', 'clip', 'background', 'padding', 'border']
      );
    }
  };

  const handleCardClipPreset = () => {
    const nextFlip = !presetToggle.clip;
    setPresetToggle((prev) => ({ ...prev, clip: nextFlip }));
    if (nextFlip) {
      applyPresetOrder(
        ['background', 'clip', 'padding', 'border', 'clickable'],
        ['background', 'clip', 'padding', 'border']
      );
    } else {
      applyPresetOrder(
        ['clip', 'background', 'padding', 'border', 'clickable'],
        ['clip', 'background', 'padding', 'border']
      );
    }
  };

  const handleStageTap = () => {
    setTaps((n) => n + 1);
    setRippleTick((n) => n + 1);
  };

  // Compute CSS styles for the inner layout container
  const containerStyle: CSSProperties = (() => {
    if (container === 'column') {
      return {
        alignItems:
          alignment === 'center' ? 'center' : alignment === 'end' ? 'flex-end' : 'flex-start',
        justifyContent: alignment === 'space-between' ? 'space-between' : 'flex-start',
      };
    }
    if (container === 'row') {
      return {
        alignItems: 'center',
        justifyContent:
          alignment === 'center'
            ? 'center'
            : alignment === 'end'
            ? 'flex-end'
            : alignment === 'space-between'
            ? 'space-between'
            : 'flex-start',
      };
    }
    // box / ZStack
    return {
      alignItems:
        alignment === 'center' ? 'center' : alignment === 'end' ? 'flex-end' : 'flex-start',
      justifyContent:
        alignment === 'center' ? 'center' : alignment === 'end' ? 'flex-end' : 'flex-start',
    };
  })();

  // Build innermost layout node
  const innerContent: ReactNode =
    container === 'box' ? (
      <div className="pg-layout-container pg-layout-container--box" style={containerStyle}>
        <div className="pg-child-pill pg-child-pill--a pg-box-layer-1">Layer 1</div>
        <div className="pg-child-pill pg-child-pill--b pg-box-layer-2">Layer 2</div>
        <div className="pg-child-pill pg-child-pill--c pg-box-layer-3">Top</div>
      </div>
    ) : (
      <div
        className={`pg-layout-container pg-layout-container--${container}`}
        style={containerStyle}
      >
        <div className="pg-child-pill pg-child-pill--a">Item A</div>
        <div className="pg-child-pill pg-child-pill--b">Item B</div>
        <div className="pg-child-pill pg-child-pill--c">Item C</div>
      </div>
    );

  // Wrap active modifiers OUTSIDE-IN (index 0 = outermost wrapper, matching Compose!)
  const wrappedStage = activeModifiers.reduceRight<ReactNode>((child, mod) => {
    if (mod.id === 'clickable') {
      return (
        <div
          key={`${mod.id}-${rippleTick}`}
          role="button"
          tabIndex={0}
          aria-label="Interactive clickable modifier target"
          className={`pg-stage-layer pg-stage-layer--clickable${
            rippleTick > 0 ? ' pg-stage-layer--ripple' : ''
          }`}
          onClick={handleStageTap}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleStageTap();
            }
          }}
        >
          <span className="pg-hitbox-tag">TAP HIT-BOX</span>
          {child}
        </div>
      );
    }

    return (
      <div key={mod.id} className={`pg-stage-layer pg-stage-layer--${mod.id}`}>
        {child}
      </div>
    );
  }, innerContent);

  // Generate Compose code (outside-in order)
  const composeHeader = getComposeContainerHeader(container, alignment);
  const composeModifierLines =
    activeModifiers.length === 0
      ? '  modifier = Modifier'
      : `  modifier = Modifier\n${activeModifiers.map((m) => `    ${m.kotlinLabel}`).join('\n')}`;
  const composeCode = `${composeHeader}\n${composeModifierLines}\n) {\n  ItemChip("Item A")\n  ItemChip("Item B")\n  ItemChip("Item C")\n}`;

  // Generate SwiftUI equivalent (inside-out — reversed chain for identical rendering!)
  const swiftContainer = getSwiftContainerOpen(container, alignment);
  const swiftBodyLines = swiftContainer.spacer
    ? `  ItemChip("Item A")\n  Spacer()\n  ItemChip("Item B")\n  Spacer()\n  ItemChip("Item C")`
    : `  ItemChip("Item A")\n  ItemChip("Item B")\n  ItemChip("Item C")`;
  const swiftReversedMods = [...activeModifiers]
    .reverse()
    .map((m) => m.swiftLabel)
    .join('\n');
  const swiftCode = `${swiftContainer.open}\n${swiftBodyLines}\n}${
    swiftReversedMods ? `\n${swiftReversedMods}` : ''
  }`;

  const consequence = explainOrder(activeModifiers, container, alignment);

  return (
    <section className="pg-root" aria-label="Layout and Modifier Order Sandbox">
      <div className="pg-header">
        <div className="pg-header-copy">
          <span className="pg-eyebrow">
            <Layers size={13} aria-hidden="true" />
            Interactive Playground · Layout &amp; Modifier Order
          </span>
          <h4 className="pg-title">Compose Modifier Pipeline vs. SwiftUI View Modifiers</h4>
          <p className="pg-subtitle">
            Reorder modifiers to watch Compose&apos;s outside-in chain reshape padding, corner clipping, and clickable hit areas in real time.
          </p>
        </div>
        <span className="pg-badge pg-badge--warn pg-badge--mono">
          <MousePointerClick size={12} aria-hidden="true" />
          Taps: {taps}
        </span>
      </div>

      {/* Container & Alignment Toolbar */}
      <div className="pg-toolbar">
        <div className="pg-toolbar-group">
          <span className="pg-toolbar-label">Container</span>
          <div className="pg-segmented" role="group" aria-label="Layout container">
            {(
              [
                ['column', 'Column / VStack'],
                ['row', 'Row / HStack'],
                ['box', 'Box / ZStack'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="pg-segmented-btn"
                aria-pressed={container === id}
                onClick={() => setContainer(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="pg-toolbar-group">
          <span className="pg-toolbar-label">Align / Arrange</span>
          <div className="pg-segmented" role="group" aria-label="Alignment and arrangement">
            {(
              [
                ['start', 'Start / Leading'],
                ['center', 'Center'],
                ['end', 'End / Trailing'],
                ['space-between', 'SpaceBetween'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="pg-segmented-btn"
                aria-pressed={alignment === id}
                onClick={() => setAlignment(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Preset Quick Demos */}
      <div className="pg-preset-bar">
        <span className="pg-toolbar-label">Quick Demos</span>
        <button type="button" className="pg-btn pg-btn--sm pg-btn--warn" onClick={handlePaddingTrapPreset}>
          <Sparkles size={13} aria-hidden="true" />
          Classic Padding Trap (Pad→Bg vs Bg→Pad)
        </button>
        <button type="button" className="pg-btn pg-btn--sm" onClick={handleClickablePreset}>
          Clickable Ripple Area
        </button>
        <button type="button" className="pg-btn pg-btn--sm" onClick={handleCardClipPreset}>
          Card Clip Order
        </button>
      </div>

      <div className="pg-body">
        <div className="pg-split--asymmetric">
          {/* Left: Reorderable Modifier Pipeline */}
          <div className="pg-panel">
            <div className="pg-panel-header">
              <span className="pg-panel-title">Modifier Chain (Compose Top = Outermost)</span>
              <span className="pg-badge pg-badge--android">{activeModifiers.length} active</span>
            </div>
            <div className="pg-panel-body">
              <div className="pg-pipeline" role="list" aria-label="Reorderable modifier pipeline">
                {pipeline.map((step, index) => (
                  <div
                    key={step.id}
                    role="listitem"
                    className={`pg-mod-item${step.enabled ? '' : ' pg-mod-item--disabled'}`}
                  >
                    <div className="pg-mod-left">
                      <span className="pg-mod-index">{index + 1}</span>
                      <input
                        type="checkbox"
                        className="pg-mod-toggle"
                        checked={step.enabled}
                        onChange={() => toggleStep(step.id)}
                        aria-label={`Toggle ${step.kotlinLabel}`}
                      />
                      <div className="pg-mod-info">
                        <span className="pg-mod-kotlin" title={step.kotlinLabel}>
                          {step.kotlinLabel}
                        </span>
                        <span className="pg-mod-swift" title={step.swiftLabel}>
                          SwiftUI: {step.swiftLabel}
                        </span>
                      </div>
                    </div>
                    <div className="pg-mod-actions">
                      <button
                        type="button"
                        className="pg-btn pg-btn--icon"
                        onClick={() => moveStep(index, -1)}
                        disabled={index === 0}
                        aria-label={`Move ${step.id} up`}
                      >
                        <ArrowUp size={13} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="pg-btn pg-btn--icon"
                        onClick={() => moveStep(index, 1)}
                        disabled={index === pipeline.length - 1}
                        aria-label={`Move ${step.id} down`}
                      >
                        <ArrowDown size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Live Visual Preview Stage */}
          <div className="pg-stage-wrap">
            <div className="pg-stage-top">
              <span className="pg-panel-title">Live Visual Preview Stage</span>
              <span className="pg-badge pg-badge--neutral">
                {clickableEnabled ? 'Click dashed hit-box to test taps' : 'Enable clickable to test hit-box'}
              </span>
            </div>

            <div className="pg-stage-canvas">{wrappedStage}</div>

            <div className="pg-legend-row">
              <span className="pg-legend-item">
                <span
                  className="pg-legend-swatch"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(-45deg, transparent, transparent 3px, rgba(148,163,184,0.45) 3px, rgba(148,163,184,0.45) 5px)',
                    border: '1px solid var(--pg-border-strong)',
                  }}
                />
                16dp Padding
              </span>
              <span className="pg-legend-item">
                <span
                  className="pg-legend-swatch"
                  style={{
                    background: 'var(--pg-android-soft)',
                    border: '1px solid var(--pg-android-border)',
                  }}
                />
                Background Fill
              </span>
              <span className="pg-legend-item">
                <span
                  className="pg-legend-swatch"
                  style={{
                    border: '2px dashed var(--pg-warn)',
                  }}
                />
                Clickable Hit-Box
              </span>
            </div>
          </div>
        </div>

        {/* Rendering Consequence Callout */}
        <div className={`pg-callout pg-callout--${consequence.tone}`} role="status" aria-live="polite">
          <Info size={17} className="pg-callout-icon" aria-hidden="true" />
          <div>
            <strong>Rendering Consequence: </strong>
            {consequence.text}
          </div>
        </div>

        {/* Synchronized Code Output */}
        <div className="pg-split">
          <div className="pg-code-card">
            <div className="pg-code-card-head">
              <span>Jetpack Compose (Kotlin)</span>
              <span className="pg-badge pg-badge--android">Outside-In Order</span>
            </div>
            <pre className="pg-code-pre">
              <code>{composeCode}</code>
            </pre>
          </div>

          <div className="pg-code-card">
            <div className="pg-code-card-head">
              <span>SwiftUI Equivalent (Swift)</span>
              <span className="pg-badge pg-badge--ios">Inside-Out (Reversed!)</span>
            </div>
            <pre className="pg-code-pre">
              <code>{swiftCode}</code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
