import { describe, expect, it } from 'vitest';
import { getAlgorithmSet } from '../../src/training/catalog';
import { getCaseDiagram } from '../../src/training/diagrams';
import { getTrainer } from '../../src/training/engines';
import { getEngine, hasSolvedF2L } from '../../src/lib/cube';
import { f2lPose, f2lSignature, isF2lDrill } from '../../src/lib/f2l';
import { createDefaultData, parseData } from '../../src/lib/state';

const set = getAlgorithmSet('333-cfop-f2l');
const trainer = getTrainer(set);
const options = { style: 'quick', randomAuf: false } as const;

describe('F2L training', () => {
  it('has 41 distinct cases and ten choices that solve each exact starting pose', async () => {
    const { puzzle } = await getEngine();
    const solved = puzzle.defaultPattern();
    const signatures = new Set<string>();
    expect(set.cases.map((entry) => entry.id)).toEqual(Array.from({ length: 41 }, (_, i) => i + 1));
    for (const definition of set.cases) {
      const choices = definition.variants!;
      expect(new Set(choices.map((choice) => choice.algorithm)).size).toBe(10);
      expect(definition.algorithm).toBe(choices[0].algorithm);
      const reference = await trainer.createSetup(definition, definition.algorithm, options);
      const state = solved.applyAlg(reference.scramble);
      expect(isF2lDrill(state)).toBe(true);
      signatures.add(f2lSignature(state));
      expect(reference.diagram).toEqual(getCaseDiagram(set, definition.id));
      expect(reference.diagram.stickers).toHaveLength(29);
      const visibleStickers = state.patternData.CORNERS.pieces[4] === 4 ? 9 : 10;
      expect(reference.diagram.stickers.filter((color) => color !== 'muted')).toHaveLength(
        visibleStickers,
      );
      for (const choice of choices) {
        expect(await trainer.validateAlgorithm(definition, choice.algorithm)).toBe(
          choice.algorithm,
        );
        expect(choice.moves).toBe(
          choice.algorithm.split(' ').filter((move) => !/[xyz]/.test(move[0])).length,
        );
        const setup = await trainer.createSetup(definition, choice.algorithm, options);
        expect(f2lPose(solved.applyAlg(setup.scramble))).toBe(f2lPose(state));
        const end = state.applyAlg(setup.solution);
        expect(hasSolvedF2L(end)).toBe(true);
        expect(end.patternData.CENTERS.pieces).toEqual(solved.patternData.CENTERS.pieces);
      }
    }
    expect(signatures.size).toBe(41);
  });
  it('corrects every AUF and restores the setup grip for custom rotations', async () => {
    const { puzzle } = await getEngine();
    for (const definition of set.cases)
      for (const random of [0, 0.26, 0.51, 0.76]) {
        const algorithm = `${definition.algorithm} y`;
        expect(await trainer.validateAlgorithm(definition, algorithm)).toBe(algorithm);
        const setup = await trainer.createSetup(
          definition,
          algorithm,
          { ...options, randomAuf: true },
          () => random,
        );
        const start = puzzle.defaultPattern().applyAlg(setup.scramble);
        expect(isF2lDrill(start)).toBe(true);
        const end = start.applyAlg(setup.solution);
        expect(hasSolvedF2L(end)).toBe(true);
        expect(end.patternData.CENTERS.pieces).toEqual(
          puzzle.defaultPattern().patternData.CENTERS.pieces,
        );
      }
  });
  it('rejects another case, an already-solved pair, or a different target slot', async () => {
    const first = set.cases[0];
    for (const algorithm of [set.cases[1].algorithm, 'U', "L' U' L"]) {
      await expect(trainer.validateAlgorithm(first, algorithm)).rejects.toThrow('does not match');
    }
  });
  it('initialises F2L on older profiles without changing their OLL, PLL or beginner choices', () => {
    const data = createDefaultData();
    data.activeSetId = '333-cfop-pll';
    data.beginner.active = true;
    data.beginner.stepId = 'middle-edges';
    data.sets['333-cfop-oll'].cases[5].selected = true;
    const { ['333-cfop-f2l']: newSet, ...sets } = data.sets;
    expect(Object.values(newSet.cases).every((entry) => !entry.selected)).toBe(true);
    expect(parseData(JSON.stringify({ ...data, sets }))).toEqual(data);
  });
});
