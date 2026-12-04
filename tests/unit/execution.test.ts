import { describe, expect, it } from 'vitest';
import { getAlgorithmSet } from '../../src/training/catalog';
import { createDefaultData, parseData } from '../../src/lib/state';
import {
  addExecutionTime,
  algorithmTimes,
  createExecutionHistory,
  defaultExecution,
  executionAlgorithmKey,
  executionSummary,
  executionTrend,
  MAX_CASE_TIMES,
  MAX_SET_TIMES,
  parseExecutionHistory,
  type ExecutionTime,
} from '../../src/lib/execution';
import { createAccuracySession, acceptAccuracySetup } from '../../src/lib/accuracy';

const set = getAlgorithmSet('333-cfop-oll');
const algorithm = set.cases.find((item) => item.id === 5)!.algorithm;
function time(
  index: number,
  milliseconds = 1000,
  outcome: ExecutionTime['outcome'] = 'success',
  moves = algorithm,
): ExecutionTime {
  return {
    id: `time-${index}`,
    recordedAt: index + 1,
    milliseconds,
    algorithm: moves,
    solution: moves,
    outcome,
    mode: 'free',
  };
}

describe('execution history statistics', () => {
  it('calculates simple means, PB and mean of 5 from successful recordings only', () => {
    const summary = executionSummary(
      {
        targetMs: 1000,
        times: [
          time(0, 1500),
          time(1, 1300),
          time(2, 1100),
          time(3, 900),
          time(4, 700),
          time(5, 100, 'mistake'),
          time(6, 50, 'excluded'),
        ],
      },
      algorithm,
    );
    expect(summary.mean).toBe(1100);
    expect(summary.best).toBe(700);
    expect(summary.recentMean).toBe(1100);
    expect(summary.count).toBe(5);
    expect(summary.underGoal).toBe(2);
    expect(summary.atGoal).toBe(false);
  });

  it('requires five successful timings and a mean strictly below the target', () => {
    const times = Array.from({ length: 5 }, (_, index) => time(index, 1000));
    expect(
      executionSummary({ targetMs: 1000, times: times.slice(0, 4) }, algorithm).recentMean,
    ).toBeNull();
    expect(executionSummary({ targetMs: 1000, times }, algorithm).atGoal).toBe(false);
    times[4] = time(4, 999);
    expect(executionSummary({ targetMs: 1000, times }, algorithm).atGoal).toBe(true);
    const next = executionSummary(
      { targetMs: 1000, times: [time(99, 10000), ...times] },
      algorithm,
    );
    expect(next.recentMean).toBe(999.8);
    expect(next.mean).toBeGreaterThan(1000);
    expect(next.atGoal).toBe(true);
  });

  it('keeps move variants separate but ignores trigger brackets, whitespace and curly apostrophes', () => {
    const plain = "R U R' U'";
    expect(executionAlgorithmKey('(R U R’ U’)')).toBe(executionAlgorithmKey(plain));
    expect(executionAlgorithmKey('(R U)2')).toBe(executionAlgorithmKey('R U R U'));
    const history = {
      targetMs: 1000,
      times: [
        time(0, 1000, 'success', plain),
        time(1, 800, 'success', '(R U R’ U’)'),
        time(2, 500, 'success', "R U2 R' U'"),
      ],
    };
    expect(algorithmTimes(history, plain)).toHaveLength(2);
    expect(executionSummary(history, plain).mean).toBe(900);
    expect(executionAlgorithmKey('(R U)1000000000').startsWith('notation:')).toBe(true);
  });

  it('returns empty statistics rather than zero for an unpractised algorithm', () => {
    const summary = executionSummary(defaultExecution(), algorithm);
    expect(summary).toMatchObject({
      count: 0,
      mean: null,
      best: null,
      recentMean: null,
      atGoal: false,
    });
  });

  it('fits a trend from five points, distinguishing improving, declining and constant times', () => {
    expect(executionTrend([time(0)])).toBeNull();
    expect(
      executionTrend([1500, 1400, 1300, 1200, 1100].map((ms, index) => time(index, ms))),
    ).toEqual({ start: 1500, end: 1100, slope: -100 });
    expect(
      executionTrend([1100, 1200, 1300, 1400, 1500].map((ms, index) => time(index, ms)))?.slope,
    ).toBe(100);
    expect(executionTrend(Array.from({ length: 5 }, (_, index) => time(index, 1000)))?.slope).toBe(
      0,
    );
  });

  it('calculates Ao12 by dropping exactly one fastest and one slowest of 12 successful times', () => {
    const times = [100, 10000, 800, 900, 1000, 1100, 1200, 1300, 1400, 1500, 1600, 1700].map(
      (ms, index) => time(index, ms),
    );
    const original = [...times];
    const summary = executionSummary({ targetMs: 1000, times }, algorithm);
    expect(summary.ao12).toBe(1250);
    expect(summary.mean).not.toBe(summary.ao12);
    expect(times).toEqual(original);
  });

  it('waits for twelve successful timings, excluding mistakes, excluded records and other algorithms', () => {
    const times = Array.from({ length: 11 }, (_, index) => time(index, 1000));
    times.push(
      time(20, 100, 'mistake'),
      time(21, 200, 'excluded'),
      time(22, 300, 'success', 'R U'),
    );
    expect(executionSummary({ targetMs: 1000, times }, algorithm).ao12).toBeNull();
    times.push(time(23, 1000));
    expect(executionSummary({ targetMs: 1000, times }, algorithm).ao12).toBe(1000);
  });

  it('uses the most recent twelve successes, not all retained times or the fastest twelve', () => {
    const times = [100000, 100, 10000, ...Array(10).fill(1000)].map((ms, index) => time(index, ms));
    expect(executionSummary({ targetMs: 1000, times }, algorithm).ao12).toBe(1000);
  });

  it('drops only one of each tied extreme and recalculates Ao12 after corrections', () => {
    const times = [100, 100, 10000, 10000, ...Array(8).fill(1000)].map((ms, index) =>
      time(index, ms),
    );
    expect(executionSummary({ targetMs: 1000, times }, algorithm).ao12).toBe(1810);
    times[0] = { ...times[0], outcome: 'excluded' };
    expect(executionSummary({ targetMs: 1000, times }, algorithm).ao12).toBeNull();
    times[0] = { ...times[0], outcome: 'success' };
    expect(executionSummary({ targetMs: 1000, times }, algorithm).ao12).toBe(1810);
  });
});

describe('execution recording and persistence', () => {
  it('records once without changing case selection, learning progress or another case', () => {
    const original = createDefaultData().sets[set.id];
    const next = addExecutionTime(original, 5, time(0, 800));
    expect(next.execution[5].times).toHaveLength(1);
    expect(next.execution[6]).toBe(original.execution[6]);
    expect(next.cases).toBe(original.cases);
    expect(original.execution[5].times).toHaveLength(0);
    expect(addExecutionTime(next, 5, time(0, 800))).toBe(next);
    expect(addExecutionTime(next, 999, time(2))).toBe(next);
    expect(addExecutionTime(next, 5, time(3, 0))).toBe(next);
    expect(addExecutionTime(next, 5, time(4, NaN))).toBe(next);
  });

  it('keeps the newest 200 recordings per case', () => {
    let data = createDefaultData().sets[set.id];
    for (let index = 0; index < MAX_CASE_TIMES + 3; index++)
      data = addExecutionTime(data, 5, time(index));
    expect(data.execution[5].times).toHaveLength(MAX_CASE_TIMES);
    expect(data.execution[5].times[0].id).toBe('time-3');
  });

  it('bounds total set history and removes the oldest recording without clearing its target', () => {
    const original = createDefaultData().sets[set.id];
    original.execution[1].targetMs = 1500;
    for (let index = 0; index < MAX_SET_TIMES; index++)
      original.execution[Math.floor(index / MAX_CASE_TIMES) + 1].times.push(time(index));
    const next = addExecutionTime(original, 11, time(MAX_SET_TIMES));
    expect(
      Object.values(next.execution).reduce((count, item) => count + item.times.length, 0),
    ).toBe(MAX_SET_TIMES);
    expect(next.execution[1].times[0].id).toBe('time-1');
    expect(next.execution[1].targetMs).toBe(1500);
    expect(original.execution[1].times[0].id).toBe('time-0');
  });

  it('roundtrips execution targets, history and drills in version-2 backups', () => {
    const data = createDefaultData();
    data.sets[set.id] = addExecutionTime(data.sets[set.id], 5, time(0, 799.5));
    data.sets[set.id].execution[5].targetMs = 800;
    data.sets[set.id].drillCaseId = 5;
    expect(parseData(JSON.stringify(data))).toEqual(data);
    expect(data.sets['333-cfop-pll'].execution[1].times).toHaveLength(0);
  });

  it('migrates older saves to empty histories without changing selections or algorithms', () => {
    const data = createDefaultData();
    const { execution: _execution, drillCaseId: _drill, ...old } = data.sets[set.id];
    expect(parseData(JSON.stringify({ ...data, sets: { ...data.sets, [set.id]: old } }))).toEqual(
      data,
    );
  });

  it('restores an accuracy time awaiting a result and supports older accuracy sessions without one', () => {
    const data = createDefaultData();
    let session = createAccuracySession(
      set,
      [5],
      { 5: algorithm },
      { randomAuf: false, style: 'quick' },
      { target: 3, rule: 'consecutive' },
    );
    session = acceptAccuracySetup(session, session.attempt, {
      caseId: 5,
      label: 'OLL 5',
      scramble: "R U R'",
      solution: algorithm,
      style: 'quick',
      diagram: { kind: 'last-layer', stickers: Array(21).fill('yellow') },
    });
    session.pendingTime = { id: 'pending', milliseconds: 900, recordedAt: Date.now() };
    data.sets[set.id].accuracy.session = session;
    expect(parseData(JSON.stringify(data))).toEqual(data);
    const { pendingTime: _pending, ...oldSession } = session;
    const restored = parseData(
      JSON.stringify({
        ...data,
        sets: {
          ...data.sets,
          [set.id]: {
            ...data.sets[set.id],
            accuracy: { ...data.sets[set.id].accuracy, session: oldSession },
          },
        },
      }),
    );
    expect(restored.sets[set.id].accuracy.session?.pendingTime).toBeNull();
  });

  it('rejects corrupt history, duplicate IDs, invalid targets and invalid drills', () => {
    const history = createExecutionHistory(set);
    history[5].times = [time(0)];
    const invalid = [
      { ...history, 5: { ...history[5], targetMs: 0 } },
      { ...history, 999: defaultExecution() },
      ...[0, -1, NaN, Infinity].map((milliseconds) => ({
        ...history,
        5: { ...history[5], times: [{ ...time(0), milliseconds }] },
      })),
      { ...history, 5: { ...history[5], times: [time(0), time(0)] } },
      { ...history, 6: { ...history[6], times: [time(0)] } },
      { ...history, 5: { ...history[5], times: [{ ...time(0), outcome: 'fast' }] } },
    ];
    for (const value of invalid)
      expect(() => parseExecutionHistory(value, set)).toThrow('execution history');
    const data = createDefaultData();
    data.sets[set.id].drillCaseId = 999;
    expect(() => parseData(JSON.stringify(data))).toThrow('execution drill');
  });
});
