import { Alg } from 'cubing/alg';
import type { AlgorithmSet } from '../training/types';

export const MAX_CASE_TIMES = 200;
export const MAX_SET_TIMES = 2000;
export type ExecutionOutcome = 'success' | 'mistake' | 'excluded';
export interface ExecutionTime {
  id: string;
  recordedAt: number;
  milliseconds: number;
  algorithm: string;
  solution: string;
  outcome: ExecutionOutcome;
  mode: 'free' | 'accuracy';
}
export interface CaseExecution {
  targetMs: number;
  times: ExecutionTime[];
}
export type ExecutionHistory = Record<number, CaseExecution>;

export function defaultExecution(): CaseExecution {
  return { targetMs: 1000, times: [] };
}
export function createExecutionHistory(set: AlgorithmSet): ExecutionHistory {
  return Object.fromEntries(set.cases.map((item) => [item.id, defaultExecution()]));
}

/** Match the move sequence, not its presentation/trigger brackets. Bound expansion of imported notation. */
export function executionAlgorithmKey(algorithm: string): string {
  const normalized = algorithm.trim().replaceAll('’', "'");
  try {
    const moves: string[] = [];
    for (const move of new Alg(normalized).experimentalLeafMoves()) {
      if (moves.length >= 512) return `notation:${normalized.replace(/\s+/g, ' ')}`;
      moves.push(move.toString());
    }
    return moves.join(' ');
  } catch {
    return `notation:${normalized.replace(/\s+/g, ' ')}`;
  }
}

export function algorithmTimes(history: CaseExecution, algorithm: string): ExecutionTime[] {
  const key = executionAlgorithmKey(algorithm);
  const keys = new Map<string, string>([[algorithm, key]]);
  return history.times.filter((time) => {
    if (!keys.has(time.algorithm)) keys.set(time.algorithm, executionAlgorithmKey(time.algorithm));
    return keys.get(time.algorithm) === key;
  });
}
export function meanTime(times: ExecutionTime[]): number | null {
  return times.length
    ? times.reduce((total, time) => total + time.milliseconds, 0) / times.length
    : null;
}
export function executionSummary(history: CaseExecution, algorithm: string) {
  const times = algorithmTimes(history, algorithm);
  const successful = times.filter((time) => time.outcome === 'success');
  const recentMean = successful.length >= 5 ? meanTime(successful.slice(-5)) : null;
  const ao12Window = successful
    .slice(-12)
    .map((time) => time.milliseconds)
    .sort((a, b) => a - b);
  const ao12 =
    ao12Window.length === 12
      ? ao12Window.slice(1, -1).reduce((total, milliseconds) => total + milliseconds, 0) / 10
      : null;
  return {
    times,
    successful,
    count: successful.length,
    mean: meanTime(successful),
    best: successful.length ? Math.min(...successful.map((time) => time.milliseconds)) : null,
    recentMean,
    ao12,
    atGoal: recentMean !== null && recentMean < history.targetMs,
    underGoal: successful.filter((time) => time.milliseconds < history.targetMs).length,
  };
}
export type ExecutionSummary = ReturnType<typeof executionSummary>;

export function executionTrend(times: ExecutionTime[]) {
  if (times.length < 5) return null;
  const xMean = (times.length - 1) / 2;
  const yMean = meanTime(times)!;
  let numerator = 0,
    denominator = 0;
  times.forEach((time, index) => {
    numerator += (index - xMean) * (time.milliseconds - yMean);
    denominator += (index - xMean) ** 2;
  });
  const slope = numerator / denominator;
  return {
    start: Math.max(0, yMean - slope * xMean),
    end: Math.max(0, yMean + slope * xMean),
    slope,
  };
}

export function addExecutionTime<Data extends { execution: ExecutionHistory }>(
  data: Data,
  caseId: number,
  time: ExecutionTime,
): Data {
  const history = data.execution[caseId];
  if (
    !history ||
    !Number.isFinite(time.milliseconds) ||
    time.milliseconds <= 0 ||
    history.times.some((saved) => saved.id === time.id)
  )
    return data;
  const execution = {
    ...data.execution,
    [caseId]: { ...history, times: [...history.times, time].slice(-MAX_CASE_TIMES) },
  };
  const all = Object.entries(execution).flatMap(([id, entry]) =>
    entry.times.map((saved) => ({ caseId: Number(id), time: saved })),
  );
  if (all.length > MAX_SET_TIMES) {
    const remove = new Set(
      all
        .sort((a, b) => a.time.recordedAt - b.time.recordedAt)
        .slice(0, all.length - MAX_SET_TIMES)
        .map((item) => item.time.id),
    );
    for (const [id, entry] of Object.entries(execution)) {
      const kept = entry.times.filter((saved) => !remove.has(saved.id));
      if (kept.length !== entry.times.length) execution[Number(id)] = { ...entry, times: kept };
    }
  }
  return { ...data, execution };
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function requireValid(condition: unknown): asserts condition {
  if (!condition) throw new Error('The saved execution history is invalid.');
}
function text(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= max;
}
export function parseExecutionHistory(value: unknown, set: AlgorithmSet): ExecutionHistory {
  const history = createExecutionHistory(set);
  if (value === undefined) return history;
  requireValid(record(value));
  requireValid(Object.keys(value).every((id) => set.cases.some((item) => String(item.id) === id)));
  const seen = new Set<string>();
  for (const definition of set.cases) {
    const saved = value[definition.id];
    if (saved === undefined) continue;
    requireValid(record(saved));
    requireValid(
      typeof saved.targetMs === 'number' &&
        Number.isInteger(saved.targetMs) &&
        saved.targetMs >= 10 &&
        saved.targetMs <= 60000,
    );
    requireValid(Array.isArray(saved.times) && saved.times.length <= MAX_CASE_TIMES);
    const times = saved.times.map((entry): ExecutionTime => {
      requireValid(record(entry) && text(entry.id, 100) && !seen.has(entry.id));
      seen.add(entry.id);
      requireValid(
        typeof entry.recordedAt === 'number' &&
          Number.isSafeInteger(entry.recordedAt) &&
          entry.recordedAt >= 0 &&
          entry.recordedAt <= 8640000000000000,
      );
      requireValid(
        typeof entry.milliseconds === 'number' &&
          Number.isFinite(entry.milliseconds) &&
          entry.milliseconds > 0 &&
          entry.milliseconds <= 86400000,
      );
      requireValid(text(entry.algorithm, 500) && text(entry.solution, 1000));
      requireValid(
        entry.outcome === 'success' || entry.outcome === 'mistake' || entry.outcome === 'excluded',
      );
      requireValid(entry.mode === 'free' || entry.mode === 'accuracy');
      return {
        id: entry.id,
        recordedAt: entry.recordedAt,
        milliseconds: entry.milliseconds,
        algorithm: entry.algorithm,
        solution: entry.solution,
        outcome: entry.outcome,
        mode: entry.mode,
      };
    });
    history[definition.id] = { targetMs: saved.targetMs, times };
  }
  requireValid(seen.size <= MAX_SET_TIMES);
  return history;
}
