/** Set and puzzle IDs are stable storage keys, independent of display names. */
export interface AlgorithmCase {
  id: number;
  code: string;
  label: string;
  group: string;
  name: string;
  algorithm: string;
  variants?: readonly AlgorithmVariant[];
}

export interface AlgorithmVariant {
  algorithm: string;
  moves: number;
}

export type StickerColor = 'white' | 'yellow' | 'green' | 'red' | 'blue' | 'orange' | 'muted';

export interface CaseDiagramData {
  kind: 'last-layer' | 'f2l';
  stickers: StickerColor[];
}

export interface AlgorithmSet {
  id: string;
  puzzleId: string;
  methodId: string;
  name: string;
  description: string;
  trainerId: '333-f2l' | '333-oll' | '333-pll';
  cases: AlgorithmCase[];
  groups: string[];
  starterKnownIds: number[];
  welcome: string;
  setupHint: string;
  continuationHint: string;
}

export interface PuzzleDefinition {
  id: string;
  name: string;
  methods: Array<{ id: string; name: string; description: string }>;
}

export interface SetupOptions {
  randomAuf: boolean;
  style: 'random-state' | 'quick';
}

export interface TrainingSetup {
  caseId: number;
  label: string;
  scramble: string;
  solution: string;
  diagram: CaseDiagramData;
  style: SetupOptions['style'];
}

/** Puzzle-specific maths lives behind this boundary, not in the UI or progress store. */
export interface TrainerEngine {
  referenceDiagram(definition: AlgorithmCase): Promise<CaseDiagramData>;
  validateAlgorithm(definition: AlgorithmCase, algorithm: string): Promise<string>;
  createSetup(
    definition: AlgorithmCase,
    algorithm: string,
    options: SetupOptions,
    random?: () => number,
  ): Promise<TrainingSetup>;
}
