export type PlaygroundId = 'lifecycle' | 'layout-modifier' | 'recomposition' | 'coroutines';

export type RosettaCategory =
  | 'Language'
  | 'Lifecycle'
  | 'UI & Layout'
  | 'State & Reactivity'
  | 'Concurrency'
  | 'Navigation'
  | 'Legacy Views & Interop'
  | 'Architecture & DI'
  | 'Testing & Tooling';

export interface CodeAnnotation {
  id: string;
  iosLines?: [number, number];
  androidLines?: [number, number];
  title: string;
  explanation: string;
}

export interface CodeComparisonBlock {
  id: string;
  title: string;
  caption?: string;
  ios: {
    swiftUI?: { label?: string; filename?: string; code: string };
    uiKit?: { label?: string; filename?: string; code: string };
  };
  android: {
    compose?: { label?: string; filename?: string; code: string };
    views?: { label?: string; filename?: string; code: string };
  };
  annotations: CodeAnnotation[];
}

export interface CalloutBlock {
  kind: 'gotcha' | 'mental-model' | 'pro-tip' | 'migration';
  title: string;
  body: string;
}

export interface LessonSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bulletPoints?: { label: string; detail: string }[];
  callout?: CalloutBlock;
  comparison?: CodeComparisonBlock;
  playgroundId?: PlaygroundId;
}

export interface CheckInQuestion {
  id: string;
  prompt: string;
  codeSnippet?: { language: 'kotlin' | 'swift'; code: string };
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonModule {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  track: 'compose-core' | 'platform-architecture' | 'views-interop';
  estimatedMinutes: number;
  iosAnalogueSummary: string;
  keyTakeaways: string[];
  sections: LessonSection[];
  checkIn: CheckInQuestion[];
}

export interface RosettaEntry {
  id: string;
  category: RosettaCategory;
  concept: string;
  iosSwiftUI: string;
  iosUIKit: string;
  androidCompose: string;
  androidViews: string;
  summary: string;
  gotcha: string;
  moduleId: string;
  miniCode?: { swift: string; kotlin: string };
}
