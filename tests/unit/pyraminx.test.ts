import { expect, test } from 'vitest';
import {
  getPyraminxModel,
  pyraminxExample,
  pyraminxFrame,
  pyraminxGrip,
} from '../../src/lib/pyraminx';
import { createDefaultData, parseData, selectPuzzle } from '../../src/lib/state';
import { pyraminxCases, pyraminxColours, pyraminxVCases } from '../../src/training/pyraminx';

test('35 distinct L4E setups preserve the V, align the centres and solve in every base colour', async () => {
  const model = await getPyraminxModel();
  expect(pyraminxCases).toHaveLength(35);
  expect(pyraminxCases.filter((item) => item.group === 'beginner')).toHaveLength(5);
  for (const colour of pyraminxColours) {
    const reference = pyraminxGrip(model, colour);
    const solved = reference.patternData;
    const patterns = new Set<string>();
    for (const item of pyraminxCases) {
      const { pattern, setup, moves } = pyraminxExample(reference, item.algorithm);
      expect(reference.applyAlg(setup.join(' ')).isIdentical(pattern), item.name).toBe(true);
      expect(pattern.applyAlg(moves.join(' ')).isIdentical(reference), item.name).toBe(true);
      expect(
        [...setup, ...moves].every((move) => /^[URLB]'?$/.test(move)),
        item.name,
      ).toBe(true);
      expect(pattern.patternData.CORNERS).toEqual(solved.CORNERS);
      for (const edge of item.group === 'beginner' ? [2, 3, 4] : [3, 4]) {
        expect(pattern.patternData.EDGES.pieces[edge], item.name).toBe(solved.EDGES.pieces[edge]);
        expect(pattern.patternData.EDGES.orientation[edge], item.name).toBe(
          solved.EDGES.orientation[edge],
        );
      }
      patterns.add(JSON.stringify(pattern.patternData.EDGES));
    }
    expect(patterns.size).toBe(35);
  }
});

test('green is on the bottom and both V insertions start at the stated side', async () => {
  const model = await getPyraminxModel();
  const reference = pyraminxGrip(model, 'green');
  const bottom = pyraminxFrame(model, reference).filter(({ slot }) => slot.face === 1);
  expect(new Set(bottom.map(({ source }) => source.color))).toEqual(new Set(['#44ee00']));
  for (const [index, item] of pyraminxVCases.entries()) {
    const { pattern, moves } = pyraminxExample(reference, item.algorithm);
    const edge = pyraminxFrame(model, pattern).find(
      ({ slot }) => slot.orbit === 'EDGES' && slot.face === 0 && slot.ord === (index === 0 ? 5 : 0),
    );
    expect(edge?.source.color).toBe('#44ee00');
    expect(pattern.applyAlg(moves.join(' ')).isIdentical(reference)).toBe(true);
  }
});

test('Pyraminx animated turns land on the simulator sticker-for-sticker', async () => {
  const model = await getPyraminxModel();
  const pattern = pyraminxGrip(model, 'green').applyAlg("R B' L U");
  for (const face of ['U', 'R', 'L', 'B']) {
    for (const move of [face, `${face}'`]) {
      const animated = pyraminxFrame(model, pattern, move, 1);
      const expected = pyraminxFrame(model, pattern.applyMove(move));
      const center = ({ points }: (typeof animated)[number]) =>
        points[0].map((_, i) => points.reduce((sum, p) => sum + p[i], 0) / 3);
      for (const sticker of animated) {
        const coordinates = center(sticker);
        const target = expected.find((other) =>
          center(other).every((v, i) => Math.abs(v - coordinates[i]) < 1e-6),
        );
        expect(target?.source).toBe(sticker.source);
      }
    }
  }
});

test('Pyraminx learning is backed up independently and older saves default to green', () => {
  const saved = createDefaultData();
  const { pyraminx, ...legacy } = saved;
  expect(parseData(JSON.stringify(legacy)).pyraminx).toEqual(pyraminx);
  saved.pyraminx = {
    active: true,
    step: 'full',
    colour: 'blue',
    caseId: 'sledge',
    known: ['sledge'],
  };
  saved.activeSetId = '333-cfop-pll';
  const restored = parseData(JSON.stringify(saved));
  expect(restored).toEqual(saved);
  const fto = selectPuzzle(restored, 'fto');
  expect(fto.fto.active).toBe(true);
  expect(fto.pyraminx).toEqual({ ...saved.pyraminx, active: false });
  expect(selectPuzzle(fto, '333').activeSetId).toBe('333-cfop-pll');
});
