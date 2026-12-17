import { algorithmSets, DEFAULT_SET_ID, getAlgorithmSet } from '../training/catalog';
import type { AlgorithmSet } from '../training/types';
import { ftoPuzzle, parseFtoState, type FtoState } from '../training/fto';
import { parsePyraminxState, pyraminxPuzzle, type PyraminxState } from '../training/pyraminx';
import { isCubeColor, type CubeColor } from './colors';
import { isThemePreference, type ThemePreference } from './theme';
import { defaultAccuracyData, parseAccuracyData, type AccuracyData } from './accuracy';
import { createExecutionHistory, parseExecutionHistory, type ExecutionHistory } from './execution';
import {
  createBeginnerState,
  parseBeginnerState,
  type BeginnerLearningState,
} from '../training/beginner';

export type CaseStatus = 'new' | 'learning' | 'known';
export type ScrambleStyle = 'random-state' | 'quick';

export interface CaseProgress {
  status: CaseStatus;
  algorithm: string;
  selected: boolean;
}
export interface Settings {
  theme: ThemePreference;
  lastLayerColor: CubeColor;
  randomAuf: boolean;
  showCubeByDefault: boolean;
  timerEnabled: boolean;
  hideCaseUntilReveal: boolean;
  scrambleStyle: ScrambleStyle;
  /** False only until the first-run question has been answered. Older saves count as answered. */
  setupComplete: boolean;
}
export interface SetProgress {
  cases: Record<number, CaseProgress>;
  welcomeDismissed: boolean;
  collapsedGroups: string[];
  practiceMode: 'free' | 'accuracy';
  accuracy: AccuracyData;
  execution: ExecutionHistory;
  drillCaseId: number | null;
}
/** Scoped view used by the shared practice and case-library components. */
export interface PracticeData extends SetProgress {
  settings: Settings;
}
export interface AppData {
  version: 2;
  activeSetId: string;
  beginner: BeginnerLearningState;
  fto: FtoState;
  pyraminx: PyraminxState;
  sets: Record<string, SetProgress>;
  settings: Settings;
}

export function selectPuzzle(data: AppData, id: string): AppData {
  return {
    ...data,
    fto: { ...data.fto, active: id === ftoPuzzle.id },
    pyraminx: { ...data.pyraminx, active: id === pyraminxPuzzle.id },
  };
}

// Keep the original keys so the Caselook rename never loses existing local progress.
export const STORAGE_KEY = 'afterlook.v2';
export const LEGACY_STORAGE_KEY = 'afterlook.v1';

export function createSetProgress(set: AlgorithmSet): SetProgress {
  return {
    cases: Object.fromEntries(
      set.cases.map((item) => [
        item.id,
        {
          status: set.starterKnownIds.includes(item.id) ? 'known' : 'new',
          algorithm: item.algorithm,
          selected: set.starterKnownIds.includes(item.id),
        },
      ]),
    ),
    welcomeDismissed: false,
    collapsedGroups: [],
    practiceMode: 'free',
    accuracy: defaultAccuracyData(),
    execution: createExecutionHistory(set),
    drillCaseId: null,
  };
}

export function createDefaultData(): AppData {
  return {
    version: 2,
    activeSetId: DEFAULT_SET_ID,
    beginner: createBeginnerState(),
    fto: parseFtoState(undefined),
    pyraminx: parsePyraminxState(undefined),
    sets: Object.fromEntries(algorithmSets.map((set) => [set.id, createSetProgress(set)])),
    settings: {
      theme: 'system',
      lastLayerColor: 'blue',
      randomAuf: true,
      showCubeByDefault: false,
      timerEnabled: false,
      hideCaseUntilReveal: true,
      scrambleStyle: 'random-state',
      setupComplete: true,
    },
  };
}

/** A browser with no save at all: the only case that should meet the first-run question. */
export function createFirstRunData(): AppData {
  const data = createDefaultData();
  return { ...data, settings: { ...data.settings, setupComplete: false } };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseProgress(
  value: unknown,
  set: AlgorithmSet,
  legacySettings: Record<string, unknown>,
): SetProgress {
  if (!isRecord(value) || !isRecord(value.cases))
    throw new Error(`Missing saved ${set.name} cases.`);
  const progress = createSetProgress(set);
  for (const definition of set.cases) {
    const saved = value.cases[String(definition.id)];
    if (!isRecord(saved) || !['new', 'learning', 'known'].includes(String(saved.status))) {
      throw new Error(`The saved status for ${definition.label} is invalid.`);
    }
    if (
      typeof saved.algorithm !== 'string' ||
      saved.algorithm.length === 0 ||
      saved.algorithm.length > 500
    ) {
      throw new Error(`The saved algorithm for ${definition.label} is invalid.`);
    }
    const status = saved.status;
    if (saved.selected !== undefined && typeof saved.selected !== 'boolean') {
      throw new Error(`The saved practice selection for ${definition.label} is invalid.`);
    }
    // Old saves inferred the active pool from learning status and shared filters. Preserve that
    // pool once during migration; explicit selection is authoritative from then on.
    const selected =
      saved.selected ??
      ((status === 'learning' && legacySettings.includeLearning !== false) ||
        (status === 'known' && legacySettings.includeKnown !== false));
    if (status === 'new' || status === 'learning' || status === 'known') {
      progress.cases[definition.id] = { status, algorithm: saved.algorithm, selected };
    }
  }
  progress.welcomeDismissed = value.welcomeDismissed === true;
  if (value.collapsedGroups !== undefined) {
    if (
      !Array.isArray(value.collapsedGroups) ||
      !value.collapsedGroups.every((name) => typeof name === 'string')
    ) {
      throw new Error(`The saved ${set.name} group layout is invalid.`);
    }
    progress.collapsedGroups = [
      ...new Set(value.collapsedGroups.filter((name) => set.groups.includes(name))),
    ];
  }
  if (value.practiceMode !== undefined) {
    if (value.practiceMode !== 'free' && value.practiceMode !== 'accuracy')
      throw new Error('The saved practice mode is invalid.');
    progress.practiceMode = value.practiceMode;
  }
  progress.accuracy = parseAccuracyData(value.accuracy, set);
  progress.execution = parseExecutionHistory(value.execution, set);
  if (value.drillCaseId !== undefined && value.drillCaseId !== null) {
    if (!set.cases.some((item) => item.id === value.drillCaseId))
      throw new Error('The saved execution drill is invalid.');
    progress.drillCaseId = value.drillCaseId as number;
  }
  return progress;
}

export function parseData(text: string): AppData {
  const value: unknown = JSON.parse(text);
  if (!isRecord(value) || ![1, 2].includes(Number(value.version)) || !isRecord(value.settings)) {
    throw new Error('This is not a Caselook backup, or its version is not supported.');
  }
  const data = createDefaultData();
  if (value.version === 1) {
    // Copy, do not mutate or remove, the original single-set save.
    data.sets[DEFAULT_SET_ID] = parseProgress(
      value,
      getAlgorithmSet(DEFAULT_SET_ID),
      value.settings,
    );
  } else if (value.version === 2 && isRecord(value.sets) && typeof value.activeSetId === 'string') {
    for (const id of Object.keys(value.sets)) getAlgorithmSet(id);
    getAlgorithmSet(value.activeSetId);
    data.activeSetId = value.activeSetId;
    data.beginner = parseBeginnerState(value.beginner);
    data.fto = parseFtoState(value.fto);
    data.pyraminx = parsePyraminxState(value.pyraminx);
    if (data.pyraminx.active) data.fto.active = false;
    for (const set of algorithmSets) {
      // Missing packs are initialised, allowing older v2 backups to predate newly added sets.
      if (Object.hasOwn(value.sets, set.id))
        data.sets[set.id] = parseProgress(value.sets[set.id], set, value.settings);
    }
    if (!Object.hasOwn(value.sets, DEFAULT_SET_ID))
      throw new Error('The saved OLL set is missing.');
  } else {
    throw new Error('This is not a Caselook backup, or its version is not supported.');
  }
  const settings = value.settings;
  if (settings.theme !== undefined) {
    if (!isThemePreference(settings.theme))
      throw new Error('The saved interface theme is invalid.');
    data.settings.theme = settings.theme;
  }
  if (settings.lastLayerColor !== undefined) {
    if (!isCubeColor(settings.lastLayerColor))
      throw new Error('The saved last-layer colour is invalid.');
    data.settings.lastLayerColor = settings.lastLayerColor;
  }
  for (const key of ['timerEnabled', 'hideCaseUntilReveal', 'showCubeByDefault'] as const) {
    if (settings[key] !== undefined && typeof settings[key] !== 'boolean')
      throw new Error(`The saved ${key} setting is invalid.`);
    if (typeof settings[key] === 'boolean') data.settings[key] = settings[key];
  }
  if (settings.showCubeByDefault === undefined) {
    // Preserve an old explicit reference-mode preference, not the old coupled reveal behaviour.
    data.settings.showCubeByDefault =
      settings.hideCaseUntilReveal === false && settings.showDiagram === true;
  }
  for (const key of ['randomAuf'] as const) {
    if (typeof settings[key] !== 'boolean') throw new Error(`The saved setting ${key} is invalid.`);
    data.settings[key] = settings[key];
  }
  if (settings.scrambleStyle !== 'random-state' && settings.scrambleStyle !== 'quick')
    throw new Error('The saved scramble style is invalid.');
  data.settings.scrambleStyle = settings.scrambleStyle;
  // Anyone with a save has already been using the app, so never ask them the first-run question.
  data.settings.setupComplete =
    settings.setupComplete === undefined ? true : Boolean(settings.setupComplete);
  return data;
}

export function getPracticeData(data: AppData, setId = data.activeSetId): PracticeData {
  return { ...data.sets[setId], settings: data.settings };
}

export function getPracticeIds(data: SetProgress, set: AlgorithmSet): number[] {
  return set.cases.filter((item) => data.cases[item.id].selected).map((item) => item.id);
}

export function chooseCase(
  data: PracticeData,
  set: AlgorithmSet,
  random = Math.random,
): number | null {
  const ids = getPracticeIds(data, set);
  if (ids.length === 0) return null;
  return ids[Math.min(Math.floor(random() * ids.length), ids.length - 1)];
}

export function setCaseSelection<Data extends SetProgress>(
  data: Data,
  ids: number[],
  selected: boolean,
): Data {
  const cases = { ...data.cases };
  for (const id of ids) {
    if (cases[id]) cases[id] = { ...cases[id], selected };
  }
  return { ...data, cases };
}

export function getTotalSelected(data: AppData): number {
  return algorithmSets.reduce(
    (total, set) => total + getPracticeIds(data.sets[set.id], set).length,
    0,
  );
}

export function setCaseStatus<Data extends SetProgress>(
  data: Data,
  id: number,
  status: CaseStatus,
): Data {
  // Learning progress never changes practice membership or the preferred algorithm.
  if (!data.cases[id]) return data;
  return { ...data, cases: { ...data.cases, [id]: { ...data.cases[id], status } } };
}

export function markCasesLearning<Data extends SetProgress>(data: Data, ids: number[]): Data {
  const cases = { ...data.cases };
  for (const id of ids) {
    // Adding a group to learning must not downgrade already learnt cases or change selection.
    if (cases[id]?.status === 'new') cases[id] = { ...cases[id], status: 'learning' };
  }
  return { ...data, cases };
}

export function getCounts(data: SetProgress, set: AlgorithmSet): Record<CaseStatus, number> {
  const counts = { new: 0, learning: 0, known: 0 };
  for (const item of set.cases) counts[data.cases[item.id].status] += 1;
  return counts;
}

export function getTotalCounts(data: AppData): Record<CaseStatus, number> {
  return algorithmSets.reduce(
    (total, set) => {
      const counts = getCounts(data.sets[set.id], set);
      return {
        new: total.new + counts.new,
        learning: total.learning + counts.learning,
        known: total.known + counts.known,
      };
    },
    { new: 0, learning: 0, known: 0 },
  );
}
