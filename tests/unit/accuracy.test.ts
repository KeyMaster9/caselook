import { describe, expect, it } from 'vitest';
import { getAlgorithmSet } from '../../src/training/catalog';
import { createDefaultData, parseData } from '../../src/lib/state';
import {
  acceptAccuracySetup,
  accuracyPercent,
  accuracyTotals,
  caseProgress,
  createAccuracySession,
  defaultAccuracyData,
  parseAccuracyData,
  recordAccuracyResult,
  recoverAccuracySession,
  remainingAccuracyIds,
  startAccuracySession,
  type AccuracyRule,
  type AccuracySession,
} from '../../src/lib/accuracy';
import type { TrainingSetup } from '../../src/training/types';

const set = getAlgorithmSet('333-cfop-oll');
function create(ids = [5, 6], target = 3, rule: AccuracyRule = 'consecutive') {
  const data = createDefaultData();
  return createAccuracySession(
    set,
    ids,
    Object.fromEntries(set.cases.map((definition) => [definition.id, definition.algorithm])),
    { randomAuf: data.settings.randomAuf, style: 'quick' },
    { target, rule },
    () => 0,
  );
}
function ready(session: AccuracySession) {
  const setup: TrainingSetup = {
    caseId: session.currentCaseId!,
    label: `OLL ${session.currentCaseId}`,
    scramble: "R U R'",
    solution: "R U' R'",
    style: 'quick',
    diagram: { kind: 'last-layer', stickers: Array(21).fill('yellow') },
  };
  return acceptAccuracySetup(session, session.attempt, setup);
}
function result(session: AccuracySession, correct: boolean) {
  const next = ready(session);
  return recordAccuracyResult(next, next.attempt, correct, () => 0);
}

describe('accuracy practice session', () => {
  it('snapshots selected cases, algorithms and options independently from library progress', () => {
    const original = createDefaultData();
    const before = JSON.stringify(original);
    const options = { randomAuf: true, style: 'quick' as const };
    const ids = [5, 6];
    const algorithms = Object.fromEntries(
      set.cases.map((definition) => [definition.id, definition.algorithm]),
    );
    const session = createAccuracySession(set, ids, algorithms, options, {
      target: 3,
      rule: 'consecutive',
    });
    ids.push(7);
    options.randomAuf = false;
    algorithms[5] = 'changed';
    expect(session.caseIds).toEqual([5, 6]);
    expect(session.algorithms[5]).toBe(
      set.cases.find((definition) => definition.id === 5)!.algorithm,
    );
    expect(session.setupOptions.randomAuf).toBe(true);
    expect(JSON.stringify(original)).toBe(before);
  });

  it('resets only the failed case’s consecutive streak and preserves every attempt', () => {
    let session = result(create(), true);
    session = result(session, true);
    session = result(session, false);
    expect(session.phase).toBe('recovery');
    expect(session.stats[5]).toEqual({
      correct: 2,
      mistakes: 1,
      streak: 0,
      bestStreak: 2,
      hinted: 0,
    });
    expect(session.stats[6].mistakes).toBe(0);
    expect(caseProgress(session, 5)).toBe(0);
    expect(accuracyTotals(session)).toEqual({ correct: 2, mistakes: 1, attempts: 3, hinted: 0 });
  });

  it('keeps prior successes after mistakes in total-success mode', () => {
    let session = result(create([5], 3, 'total'), true);
    session = result(session, false);
    expect(caseProgress(session, 5)).toBe(1);
    session = result(recoverAccuracySession(session), true);
    session = result(session, true);
    expect(session.phase).toBe('complete');
    expect(session.stats[5]).toMatchObject({ correct: 3, mistakes: 1, streak: 2 });
  });

  it('retires qualified cases and completes only after all cases reach their target', () => {
    let session = create([5, 6], 2);
    session = result(result(session, true), true);
    expect(remainingAccuracyIds(session)).toEqual([6]);
    expect(session.currentCaseId).toBe(6);
    session = result(result(session, true), true);
    expect(remainingAccuracyIds(session)).toEqual([]);
    expect(session.phase).toBe('complete');
    expect(session.currentCaseId).toBeNull();
    expect(session.setup).toBeNull();
    expect(session.endedAt).not.toBeNull();
    expect(accuracyPercent(4, 4)).toBe('100%');
  });

  it('draws equally from all remaining cases, including possible repeats', () => {
    const session = create([5, 6, 7], 2);
    const current = ready(session);
    expect(recordAccuracyResult(current, current.attempt, true, () => 0).currentCaseId).toBe(5);
    expect(recordAccuracyResult(current, current.attempt, true, () => 0.5).currentCaseId).toBe(6);
    expect(recordAccuracyResult(current, current.attempt, true, () => 0.99).currentCaseId).toBe(7);
  });

  it('ignores duplicate results, stale results and stale/wrong-case setups', () => {
    const current = ready(create([5], 2));
    const next = recordAccuracyResult(current, current.attempt, true);
    expect(recordAccuracyResult(next, current.attempt, true)).toBe(next);
    const nextReady = ready(next);
    expect(recordAccuracyResult(nextReady, current.attempt, true)).toBe(nextReady);
    expect(acceptAccuracySetup(next, current.attempt, current.setup!)).toBe(next);
    expect(acceptAccuracySetup(next, next.attempt, { ...current.setup!, caseId: 6 })).toBe(next);
  });

  it('requires explicit recovery and never records generation or recovery as an attempt', () => {
    const initial = create();
    expect(recordAccuracyResult(initial, initial.attempt, false)).toBe(initial);
    expect(recoverAccuracySession(initial)).toBe(initial);
    const failed = result(initial, false);
    expect(recordAccuracyResult(failed, failed.attempt, false)).toBe(failed);
    expect(failed.setup).not.toBeNull();
    const recovered = recoverAccuracySession(failed);
    expect(recovered.phase).toBe('generating');
    expect(recovered.attempt).toBe(failed.attempt + 1);
    expect(accuracyTotals(recovered).attempts).toBe(1);
  });

  it('counts an algorithm hint once without silently changing a reported success', () => {
    const session = ready(create([5], 1));
    const next = recordAccuracyResult({ ...session, usedHint: true }, session.attempt, true);
    expect(next.phase).toBe('complete');
    expect(accuracyTotals(next)).toEqual({ correct: 1, mistakes: 0, hinted: 1, attempts: 1 });
  });

  it('calculates accuracy from attempts rather than streaks and leaves no-attempt scores blank', () => {
    expect(accuracyPercent(0, 0)).toBe('—');
    expect(accuracyPercent(3, 4)).toBe('75%');
    expect(accuracyPercent(0, 2)).toBe('0%');
  });

  it('rejects empty/duplicate/unknown cases and invalid targets', () => {
    expect(() => create([])).toThrow();
    expect(() => create([5, 5])).toThrow();
    expect(() => create([999])).toThrow();
    for (const target of [0, -1, 21, 1.5, NaN]) expect(() => create([5], target)).toThrow();
  });
});

describe('accuracy persistence and migration', () => {
  it('migrates existing v2 saves without altering progress or selection', () => {
    const data = createDefaultData();
    const { accuracy: _accuracy, practiceMode: _mode, ...old } = data.sets[set.id];
    const parsed = parseData(JSON.stringify({ ...data, sets: { ...data.sets, [set.id]: old } }));
    expect(parsed).toEqual(data);
  });

  it('roundtrips active setups, hints and recovery without generating a replacement', () => {
    for (const phase of ['attempt', 'recovery'] as const) {
      const data = createDefaultData();
      let session = ready(create());
      session = { ...session, usedHint: true };
      if (phase === 'recovery') session = recordAccuracyResult(session, session.attempt, false);
      data.sets[set.id].accuracy.session = session;
      data.sets[set.id].practiceMode = 'accuracy';
      expect(parseData(JSON.stringify(data))).toEqual(data);
      expect(data.sets['333-cfop-pll'].accuracy.session).toBeNull();
    }
  });

  it('roundtrips generating and completed sessions', () => {
    for (const session of [create(), result(create([5], 1), true)]) {
      const data = { ...defaultAccuracyData(), session };
      expect(parseAccuracyData(JSON.parse(JSON.stringify(data)), set)).toEqual(data);
    }
  });

  it('archives earlier sessions as ended/completed and bounds history to five', () => {
    let data = defaultAccuracyData();
    for (let index = 0; index < 8; index++) data = startAccuracySession(data, create());
    expect(data.history).toHaveLength(5);
    expect(
      data.history.every((session) => session.phase === 'ended' && session.endedAt !== null),
    ).toBe(true);
    expect(parseAccuracyData(JSON.parse(JSON.stringify(data)), set)).toEqual(data);
    const complete = result(create([5], 1), true);
    const next = startAccuracySession({ ...defaultAccuracyData(), session: complete }, create());
    expect(next.history[0].phase).toBe('complete');
  });

  it('rejects malformed sessions instead of silently changing or importing results', () => {
    const valid = { ...defaultAccuracyData(), session: ready(create()) };
    const changes = [
      { target: 0 },
      { caseIds: [999] },
      { setId: '333-cfop-pll' },
      { phase: 'complete', endedAt: Date.now() },
      { phase: 'attempt', setup: null },
      { currentCaseId: 999 },
      { stats: { 5: { correct: -1 }, 6: {} } },
      { setup: { ...valid.session.setup, diagram: { kind: 'last-layer', stickers: ['purple'] } } },
    ];
    for (const change of changes)
      expect(() =>
        parseAccuracyData({ ...valid, session: { ...valid.session, ...change } }, set),
      ).toThrow('accuracy');
    expect(() => parseAccuracyData({ ...valid, history: [valid.session] }, set)).toThrow(
      'accuracy',
    );
  });
});
