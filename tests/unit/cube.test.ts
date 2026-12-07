import type { KPattern } from 'cubing/kpuzzle';
import { puzzles } from 'cubing/puzzles';
import { describe, expect, it } from 'vitest';
import { getAlgorithmSet, findCase } from '../../src/training/catalog';
import { getTrainer } from '../../src/training/engines';
import { getCaseDiagram } from '../../src/training/diagrams';
import { hasSolvedF2L, patternMask, patternColors, pllSignature } from '../../src/lib/cube';

const oll = getAlgorithmSet('333-cfop-oll');
const pll = getAlgorithmSet('333-cfop-pll');
const algorithmSets = [oll, pll];
const isSolved = (pattern: KPattern) =>
  pattern.experimentalIsSolved({ ignorePuzzleOrientation: true, ignoreCenterOrientation: true });

describe('last-layer trainers', () => {
  it('generates correct, distinct reference diagrams for every OLL and PLL case', async () => {
    const puzzle = await puzzles['3x3x3'].kpuzzle();
    for (const set of algorithmSets) {
      const engine = getTrainer(set);
      const signatures = new Set<string>();
      for (const definition of set.cases) {
        expect(await engine.validateAlgorithm(definition, definition.algorithm)).toBe(
          definition.algorithm,
        );
        const diagram = await engine.referenceDiagram(definition);
        expect(diagram).toEqual(getCaseDiagram(set, definition.id));
        expect(diagram.stickers).toHaveLength(21);
        expect(diagram.stickers.filter((color) => color === 'yellow')).toHaveLength(9);
        const setup = await engine.createSetup(definition, definition.algorithm, {
          style: 'quick',
          randomAuf: false,
        });
        const base = puzzle.defaultPattern().applyAlg(setup.scramble);
        expect(hasSolvedF2L(base)).toBe(true);
        signatures.add(
          set === pll
            ? pllSignature(base)
            : ['', 'U', 'U2', "U'"]
                .map((auf) => patternMask(base.applyAlg(auf)).map(Number).join(''))
                .sort()[0],
        );
      }
      expect(signatures.size).toBe(set.cases.length);
    }
  });

  it('maps PLL side colours to the actual solved cube convention', async () => {
    const puzzle = await puzzles['3x3x3'].kpuzzle();
    expect(patternColors(puzzle.defaultPattern())).toEqual([
      ...Array(9).fill('yellow'),
      ...Array(3).fill('blue'),
      ...Array(3).fill('orange'),
      ...Array(3).fill('green'),
      ...Array(3).fill('red'),
    ]);
    for (const definition of pll.cases) {
      const setup = await getTrainer(pll).createSetup(definition, definition.algorithm, {
        style: 'quick',
        randomAuf: true,
      });
      const state = puzzle.defaultPattern().applyAlg(setup.scramble);
      expect(setup.diagram.stickers).toEqual(patternColors(state));
      for (const color of ['blue', 'red', 'green', 'orange'])
        expect(setup.diagram.stickers.filter((value) => value === color)).toHaveLength(3);
    }
  });

  it('corrects every AUF for all 78 algorithms, including rotations and slices', async () => {
    const puzzle = await puzzles['3x3x3'].kpuzzle();
    for (const set of algorithmSets) {
      for (const definition of set.cases) {
        for (const random of [0, 0.26, 0.51, 0.76]) {
          const setup = await getTrainer(set).createSetup(
            definition,
            definition.algorithm,
            { style: 'quick', randomAuf: true },
            () => random,
          );
          const pattern = puzzle.defaultPattern().applyAlg(setup.scramble);
          expect(hasSolvedF2L(pattern)).toBe(true);
          expect(isSolved(pattern.applyAlg(setup.solution))).toBe(true);
        }
      }
    }
  });

  it('accepts valid alternatives and rejects another case, including identical-looking yellow PLL tops', async () => {
    await expect(
      getTrainer(oll).validateAlgorithm(findCase(oll, 45), "F (R U R' U') F'"),
    ).resolves.toBe("F (R U R' U') F'");
    await expect(
      getTrainer(oll).validateAlgorithm(findCase(oll, 33), findCase(oll, 45).algorithm),
    ).rejects.toThrow('does not match');
    await expect(
      getTrainer(pll).validateAlgorithm(pll.cases[0], pll.cases[1].algorithm),
    ).rejects.toThrow('does not match');
    await expect(getTrainer(pll).validateAlgorithm(pll.cases[0], 'U')).rejects.toThrow(
      'does not match',
    );
    await expect(
      getTrainer(oll).validateAlgorithm(oll.cases[0], 'not an algorithm!'),
    ).rejects.toThrow();
    await expect(
      getTrainer(pll).validateAlgorithm(pll.cases[0], `U ${pll.cases[0].algorithm} U'`),
    ).resolves.toBeTruthy();
  });

  it('handles net cube rotations in a custom algorithm', async () => {
    const puzzle = await puzzles['3x3x3'].kpuzzle();
    for (const set of algorithmSets) {
      const definition = set.cases[0];
      const custom = `${definition.algorithm} y`;
      await expect(getTrainer(set).validateAlgorithm(definition, custom)).resolves.toBe(custom);
      const setup = await getTrainer(set).createSetup(definition, custom, {
        style: 'quick',
        randomAuf: true,
      });
      const pattern = puzzle.defaultPattern().applyAlg(setup.scramble);
      expect(hasSolvedF2L(pattern)).toBe(true);
      expect(isSolved(pattern.applyAlg(setup.solution))).toBe(true);
    }
  });
});
