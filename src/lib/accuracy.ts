import type { AlgorithmSet, SetupOptions, StickerColor, TrainingSetup } from '../training/types';

export type AccuracyRule = 'consecutive' | 'total';
export interface AccuracyOptions {
  target: number;
  rule: AccuracyRule;
}
export interface AccuracyStats {
  correct: number;
  mistakes: number;
  streak: number;
  bestStreak: number;
  hinted: number;
}
export interface AccuracySession extends AccuracyOptions {
  id: string;
  setId: string;
  caseIds: number[];
  algorithms: Record<number, string>;
  setupOptions: SetupOptions;
  stats: Record<number, AccuracyStats>;
  startedAt: number;
  endedAt: number | null;
  phase: 'generating' | 'attempt' | 'recovery' | 'complete' | 'ended';
  attempt: number;
  currentCaseId: number | null;
  setup: TrainingSetup | null;
  usedHint: boolean;
  pendingTime: { id: string; milliseconds: number; recordedAt: number } | null;
  lastResult: { caseId: number; correct: boolean; retired: boolean } | null;
}
export interface AccuracyData extends AccuracyOptions {
  session: AccuracySession | null;
  history: AccuracySession[];
}

export function defaultAccuracyData(): AccuracyData {
  return { target: 3, rule: 'consecutive', session: null, history: [] };
}
export function caseProgress(session: AccuracySession, id: number): number {
  return session.rule === 'consecutive' ? session.stats[id].streak : session.stats[id].correct;
}
export function remainingAccuracyIds(session: AccuracySession): number[] {
  return session.caseIds.filter((id) => caseProgress(session, id) < session.target);
}
export function accuracyTotals(session: AccuracySession) {
  const totals = session.caseIds.reduce(
    (sum, id) => {
      const stats = session.stats[id];
      return {
        correct: sum.correct + stats.correct,
        mistakes: sum.mistakes + stats.mistakes,
        hinted: sum.hinted + stats.hinted,
      };
    },
    { correct: 0, mistakes: 0, hinted: 0 },
  );
  return { ...totals, attempts: totals.correct + totals.mistakes };
}
export function accuracyPercent(correct: number, attempts: number): string {
  return attempts ? `${Math.round((correct / attempts) * 100)}%` : '—';
}

function nextAttempt(session: AccuracySession, random = Math.random): AccuracySession {
  const ids = remainingAccuracyIds(session);
  return {
    ...session,
    phase: 'generating',
    attempt: session.attempt + 1,
    currentCaseId: ids[Math.min(Math.floor(random() * ids.length), ids.length - 1)],
    setup: null,
    usedHint: false,
    pendingTime: null,
  };
}

export function createAccuracySession(
  set: AlgorithmSet,
  ids: number[],
  algorithms: Record<number, string>,
  setupOptions: SetupOptions,
  options: AccuracyOptions,
  random = Math.random,
): AccuracySession {
  if (
    !ids.length ||
    new Set(ids).size !== ids.length ||
    ids.some((id) => !set.cases.some((item) => item.id === id) || !algorithms[id])
  ) {
    throw new Error('Choose at least one valid case for accuracy practice.');
  }
  if (
    !Number.isInteger(options.target) ||
    options.target < 1 ||
    options.target > 20 ||
    !['consecutive', 'total'].includes(options.rule)
  ) {
    throw new Error('Choose a target from 1 to 20 and a valid counting rule.');
  }
  return nextAttempt(
    {
      id: crypto.randomUUID(),
      setId: set.id,
      caseIds: [...ids],
      algorithms: Object.fromEntries(ids.map((id) => [id, algorithms[id]])),
      setupOptions: { ...setupOptions },
      ...options,
      stats: Object.fromEntries(
        ids.map((id) => [id, { correct: 0, mistakes: 0, streak: 0, bestStreak: 0, hinted: 0 }]),
      ),
      startedAt: Date.now(),
      endedAt: null,
      phase: 'generating',
      attempt: 0,
      currentCaseId: null,
      setup: null,
      usedHint: false,
      pendingTime: null,
      lastResult: null,
    },
    random,
  );
}

/** Attempt tokens make rapid double taps and late asynchronous generation harmless. */
export function acceptAccuracySetup(
  session: AccuracySession,
  attempt: number,
  setup: TrainingSetup,
): AccuracySession {
  if (
    session.phase !== 'generating' ||
    session.attempt !== attempt ||
    setup.caseId !== session.currentCaseId
  )
    return session;
  return { ...session, phase: 'attempt', setup };
}

export function recordAccuracyResult(
  session: AccuracySession,
  attempt: number,
  correct: boolean,
  random = Math.random,
): AccuracySession {
  if (
    session.phase !== 'attempt' ||
    session.attempt !== attempt ||
    !session.setup ||
    session.currentCaseId === null
  )
    return session;
  const id = session.currentCaseId;
  const previous = session.stats[id];
  const streak = correct ? previous.streak + 1 : 0;
  const stats = {
    ...session.stats,
    [id]: {
      correct: previous.correct + Number(correct),
      mistakes: previous.mistakes + Number(!correct),
      streak,
      bestStreak: Math.max(previous.bestStreak, streak),
      hinted: previous.hinted + Number(session.usedHint),
    },
  };
  let next: AccuracySession = { ...session, stats, pendingTime: null };
  const retired = caseProgress(next, id) >= session.target;
  next = { ...next, lastResult: { caseId: id, correct, retired } };
  if (!correct) return { ...next, phase: 'recovery' };
  if (!remainingAccuracyIds(next).length) {
    return { ...next, phase: 'complete', endedAt: Date.now(), setup: null, currentCaseId: null };
  }
  return nextAttempt(next, random);
}

export function recoverAccuracySession(
  session: AccuracySession,
  random = Math.random,
): AccuracySession {
  return session.phase === 'recovery' ? nextAttempt(session, random) : session;
}

export function startAccuracySession(data: AccuracyData, session: AccuracySession): AccuracyData {
  const previous = data.session;
  const archived = previous
    ? {
        ...previous,
        phase: previous.phase === 'complete' ? ('complete' as const) : ('ended' as const),
        endedAt: previous.endedAt ?? Date.now(),
        pendingTime: null,
      }
    : null;
  return {
    target: session.target,
    rule: session.rule,
    session,
    history: archived ? [archived, ...data.history].slice(0, 5) : data.history,
  };
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function requireValid(condition: unknown): asserts condition {
  if (!condition) throw new Error('The saved accuracy session is invalid.');
}
function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}
function text(value: unknown, max = 500): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= max;
}
function parseOptions(value: Record<string, unknown>): AccuracyOptions {
  requireValid(
    count(value.target) &&
      value.target >= 1 &&
      value.target <= 20 &&
      (value.rule === 'consecutive' || value.rule === 'total'),
  );
  return { target: value.target, rule: value.rule };
}

function parseSession(value: unknown, set: AlgorithmSet): AccuracySession {
  requireValid(record(value));
  const options = parseOptions(value);
  requireValid(text(value.id, 100) && value.setId === set.id && Array.isArray(value.caseIds));
  const ids = value.caseIds;
  requireValid(
    ids.length > 0 && ids.length <= set.cases.length && new Set(ids).size === ids.length,
  );
  requireValid(ids.every((id) => count(id) && set.cases.some((item) => item.id === id)));
  requireValid(record(value.algorithms) && record(value.stats) && record(value.setupOptions));
  const algorithms: Record<number, string> = {};
  const stats: Record<number, AccuracyStats> = {};
  for (const id of ids as number[]) {
    const algorithm = value.algorithms[id];
    const saved = value.stats[id];
    requireValid(text(algorithm) && record(saved));
    for (const key of ['correct', 'mistakes', 'streak', 'bestStreak', 'hinted'] as const)
      requireValid(count(saved[key]));
    const entry = saved as unknown as AccuracyStats;
    requireValid(
      entry.streak <= entry.bestStreak &&
        entry.bestStreak <= entry.correct &&
        entry.hinted <= entry.correct + entry.mistakes,
    );
    algorithms[id] = algorithm;
    stats[id] = {
      correct: entry.correct,
      mistakes: entry.mistakes,
      streak: entry.streak,
      bestStreak: entry.bestStreak,
      hinted: entry.hinted,
    };
  }
  requireValid(
    typeof value.setupOptions.randomAuf === 'boolean' &&
      ['quick', 'random-state'].includes(String(value.setupOptions.style)),
  );
  requireValid(
    count(value.startedAt) &&
      (value.endedAt === null || (count(value.endedAt) && value.endedAt >= value.startedAt)),
  );
  requireValid(
    ['generating', 'attempt', 'recovery', 'complete', 'ended'].includes(String(value.phase)) &&
      count(value.attempt) &&
      value.attempt > 0 &&
      typeof value.usedHint === 'boolean',
  );
  const terminal = value.phase === 'complete' || value.phase === 'ended';
  requireValid(terminal ? value.endedAt !== null : value.endedAt === null);
  requireValid(value.currentCaseId === null || ids.includes(value.currentCaseId));
  let setup: TrainingSetup | null = null;
  if (value.setup !== null) {
    const saved = value.setup;
    requireValid(
      record(saved) && saved.caseId === value.currentCaseId && ids.includes(saved.caseId),
    );
    requireValid(
      text(saved.scramble) &&
        text(saved.solution) &&
        text(saved.label) &&
        saved.style === value.setupOptions.style,
    );
    const kind = set.trainerId === '333-f2l' ? 'f2l' : 'last-layer';
    requireValid(
      record(saved.diagram) &&
        saved.diagram.kind === kind &&
        Array.isArray(saved.diagram.stickers) &&
        saved.diagram.stickers.length === (kind === 'f2l' ? 29 : 21),
    );
    const colors: StickerColor[] = ['white', 'yellow', 'green', 'red', 'blue', 'orange', 'muted'];
    requireValid(saved.diagram.stickers.every((color) => colors.includes(color as StickerColor)));
    setup = {
      caseId: saved.caseId as number,
      label: saved.label,
      scramble: saved.scramble,
      solution: saved.solution,
      style: saved.style as SetupOptions['style'],
      diagram: { kind, stickers: [...saved.diagram.stickers] as StickerColor[] },
    };
  }
  requireValid(!['attempt', 'recovery'].includes(String(value.phase)) || setup !== null);
  requireValid(value.phase !== 'generating' || (setup === null && value.currentCaseId !== null));
  let lastResult: AccuracySession['lastResult'] = null;
  if (value.lastResult !== null) {
    const saved = value.lastResult;
    requireValid(
      record(saved) &&
        ids.includes(saved.caseId) &&
        typeof saved.correct === 'boolean' &&
        typeof saved.retired === 'boolean',
    );
    lastResult = { caseId: saved.caseId as number, correct: saved.correct, retired: saved.retired };
  }
  let pendingTime: AccuracySession['pendingTime'] = null;
  if (value.pendingTime !== undefined && value.pendingTime !== null) {
    const saved = value.pendingTime;
    requireValid(record(saved) && text(saved.id, 100) && value.phase === 'attempt');
    requireValid(
      typeof saved.milliseconds === 'number' &&
        Number.isFinite(saved.milliseconds) &&
        saved.milliseconds > 0 &&
        saved.milliseconds <= 86400000,
    );
    requireValid(count(saved.recordedAt) && saved.recordedAt <= 8640000000000000);
    pendingTime = { id: saved.id, milliseconds: saved.milliseconds, recordedAt: saved.recordedAt };
  }
  const session: AccuracySession = {
    ...options,
    id: value.id,
    setId: set.id,
    caseIds: ids as number[],
    algorithms,
    stats,
    setupOptions: {
      randomAuf: value.setupOptions.randomAuf,
      style: value.setupOptions.style as SetupOptions['style'],
    },
    startedAt: value.startedAt,
    endedAt: value.endedAt as number | null,
    phase: value.phase as AccuracySession['phase'],
    attempt: value.attempt,
    currentCaseId: value.currentCaseId as number | null,
    setup,
    usedHint: value.usedHint,
    lastResult,
    pendingTime,
  };
  const remaining = remainingAccuracyIds(session);
  requireValid(
    session.phase === 'complete'
      ? remaining.length === 0
      : terminal || (remaining.length > 0 && remaining.includes(session.currentCaseId!)),
  );
  requireValid(session.phase !== 'recovery' || lastResult?.correct === false);
  return session;
}

export function parseAccuracyData(value: unknown, set: AlgorithmSet): AccuracyData {
  if (value === undefined) return defaultAccuracyData();
  requireValid(record(value));
  const options = parseOptions(value);
  requireValid(Array.isArray(value.history) && value.history.length <= 5);
  const history = value.history.map((entry) => parseSession(entry, set));
  requireValid(history.every((entry) => entry.phase === 'complete' || entry.phase === 'ended'));
  return {
    ...options,
    session: value.session === null ? null : parseSession(value.session, set),
    history,
  };
}
