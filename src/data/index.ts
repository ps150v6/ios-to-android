import type { LessonModule, PlaygroundId, RosettaCategory } from '../types';
import { MODULES_PART_1 } from './modulesPart1';
import { MODULES_PART_2 } from './modulesPart2';
import { ROSETTA_ENTRIES } from './rosettaData';

export const ALL_MODULES: LessonModule[] = [...MODULES_PART_1, ...MODULES_PART_2].sort(
  (a, b) => a.number - b.number
);

export { ROSETTA_ENTRIES };

export type TrackId = LessonModule['track'];

export interface TrackMeta {
  id: TrackId;
  label: string;
  shortLabel: string;
  description: string;
}

export const TRACKS: TrackMeta[] = [
  {
    id: 'compose-core',
    label: 'Track 1 · Kotlin & Compose Core',
    shortLabel: 'Compose Core',
    description: 'Translate Swift, SwiftUI, layouts, state, and recomposition mental models into modern Kotlin and Jetpack Compose.',
  },
  {
    id: 'platform-architecture',
    label: 'Track 2 · Lifecycle, Concurrency & Architecture',
    shortLabel: 'Platform & Architecture',
    description: 'Master Activity/ViewModel lifecycles, structured coroutines & Flow, Navigation, Hilt DI, and Android tooling.',
  },
  {
    id: 'views-interop',
    label: 'Track 3 · Legacy Views & Interop Survival',
    shortLabel: 'Views & Interop',
    description: 'Navigate XML layouts, Fragments, RecyclerView, and incremental Compose ↔ View interoperability in real production codebases.',
  },
];

export const ROSETTA_CATEGORIES: RosettaCategory[] = [
  'Language',
  'Lifecycle',
  'UI & Layout',
  'State & Reactivity',
  'Concurrency',
  'Navigation',
  'Legacy Views & Interop',
  'Architecture & DI',
  'Testing & Tooling',
];

export interface PlaygroundMeta {
  id: PlaygroundId;
  title: string;
  shortTitle: string;
  tagline: string;
  iosAnalogue: string;
  androidConcept: string;
  relatedModuleNumber: number;
}

export const PLAYGROUND_CATALOG: PlaygroundMeta[] = [
  {
    id: 'lifecycle',
    title: 'Lifecycle & Configuration Change Simulator',
    shortTitle: 'Lifecycle Simulator',
    tagline:
      'Trigger rotations, backgrounding, and OS process death to see what survives across Activity, ViewModel, remember, and rememberSaveable.',
    iosAnalogue: 'UIViewController + SwiftUI ScenePhase',
    androidConcept: 'Activity / ViewModel / SavedStateHandle',
    relatedModuleNumber: 2,
  },
  {
    id: 'layout-modifier',
    title: 'Layout & Modifier Order Sandbox',
    shortTitle: 'Modifier Sandbox',
    tagline:
      'Reorder padding, background, border, and clickable modifiers interactively to see why Compose Modifier chains behave like nested SwiftUI wrappers.',
    iosAnalogue: 'SwiftUI ViewModifier Chain & VStack/HStack',
    androidConcept: 'Compose Modifier Chain & Row/Column/Box',
    relatedModuleNumber: 3,
  },
  {
    id: 'recomposition',
    title: 'Recomposition & Stability Visualizer',
    shortTitle: 'Recomposition Visualizer',
    tagline:
      'Toggle state changes, unstable collections, and derivedStateOf to watch which composables recompose vs. skip in real time.',
    iosAnalogue: '@Observable / @State Body Invalidation',
    androidConcept: 'Snapshot State, Skipping & remember',
    relatedModuleNumber: 4,
  },
  {
    id: 'coroutines',
    title: 'Coroutines Structured Concurrency Tree',
    shortTitle: 'Coroutines Tree',
    tagline:
      'Spawn child jobs, fail a sibling, or cancel viewModelScope to compare Job vs. SupervisorJob against Swift TaskGroup cancellation.',
    iosAnalogue: 'Swift Task / TaskGroup & AsyncSequence',
    androidConcept: 'CoroutineScope, Job, SupervisorJob & Flow',
    relatedModuleNumber: 5,
  },
];

export function getModuleById(id: string): LessonModule | undefined {
  return ALL_MODULES.find((m) => m.id === id);
}

export function getModuleByNumber(num: number): LessonModule | undefined {
  return ALL_MODULES.find((m) => m.number === num);
}

export function getAdjacentModules(id: string): {
  prev: LessonModule | null;
  next: LessonModule | null;
} {
  const index = ALL_MODULES.findIndex((m) => m.id === id);
  if (index === -1) return { prev: null, next: null };
  return {
    prev: index > 0 ? ALL_MODULES[index - 1] : null,
    next: index < ALL_MODULES.length - 1 ? ALL_MODULES[index + 1] : null,
  };
}
