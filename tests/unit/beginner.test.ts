import { describe, expect, it } from 'vitest';
import {
  beginnerSteps,
  createBeginnerState,
  getBeginnerStep,
  parseBeginnerState,
} from '../../src/training/beginner';
import { createDefaultData, parseData } from '../../src/lib/state';
import { getAlgorithmSet, puzzles } from '../../src/training/catalog';

describe('beginner learning path', () => {
  it('defines seven distinct layer-by-layer steps with corner positioning before orientation', () => {
    expect(beginnerSteps.map((step) => step.id)).toEqual([
      'first-cross',
      'first-corners',
      'middle-edges',
      'last-cross',
      'last-edges',
      'last-corners',
      'twist-corners',
    ]);
    for (const step of beginnerSteps) {
      expect(step.start.length).toBeGreaterThan(10);
      expect(step.goal.length).toBeGreaterThan(10);
      expect(step.checkpoint.length).toBeGreaterThan(10);
      expect(getBeginnerStep(step.id)).toBe(step);
    }
    expect(() => getBeginnerStep('pll')).toThrow('Unknown beginner');
  });

  it('keeps 3×3 as default and separates the beginner method from existing algorithm packs', () => {
    const data = createDefaultData();
    expect(getAlgorithmSet(data.activeSetId).puzzleId).toBe('333');
    expect(puzzles[0].methods.map((method) => method.id)).toEqual(['cfop', 'beginner']);
    expect(data.beginner).toEqual(createBeginnerState());
    expect(Object.keys(data.sets)).toEqual(['333-cfop-f2l', '333-cfop-oll', '333-cfop-pll']);
  });

  it('roundtrips the active beginner step through backups without touching CFOP progress', () => {
    const data = createDefaultData();
    data.activeSetId = '333-cfop-pll';
    data.sets[data.activeSetId].cases[1].selected = true;
    data.sets[data.activeSetId].cases[1].status = 'learning';
    data.beginner = { ...data.beginner, active: true, stepId: 'last-corners' };
    expect(parseData(JSON.stringify(data))).toEqual(data);
    data.beginner.active = false;
    expect(parseData(JSON.stringify(data)).beginner.stepId).toBe('last-corners');
  });

  it('migrates older saves without switching methods or losing the active CFOP set', () => {
    const data = createDefaultData();
    data.activeSetId = '333-cfop-pll';
    const { beginner: _beginner, ...old } = data;
    const parsed = parseData(JSON.stringify(old));
    expect(parsed.beginner).toEqual(createBeginnerState());
    expect(parsed.activeSetId).toBe(old.activeSetId);
    expect(parsed.sets).toEqual(old.sets);
    expect(parsed.settings).toEqual(old.settings);
  });

  it('rejects corrupt beginner state rather than silently replacing progress', () => {
    for (const value of [
      null,
      [],
      true,
      { active: 'yes', stepId: 'first-cross' },
      { active: true, stepId: 'bad' },
      { active: true },
      { active: false, stepId: 2 },
    ]) {
      expect(() => parseBeginnerState(value)).toThrow();
      expect(() =>
        parseData(JSON.stringify({ ...createDefaultData(), beginner: value })),
      ).toThrow();
    }
    expect(parseBeginnerState(undefined)).toEqual(createBeginnerState());
  });
});
