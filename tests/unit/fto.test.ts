import { expect, test } from 'vitest';
import { Alg } from 'cubing/alg';
import type { KPattern } from 'cubing/kpuzzle';
import {
  ftoCaseMoves,
  ftoFrame,
  ftoGripPattern,
  ftoProjection,
  getFtoGeometry,
} from '../../src/lib/fto';
import { createDefaultData, parseData } from '../../src/lib/state';
import { ftoFaces, ftoScrambleMoves, type FtoMove } from '../../src/training/fto';
import { ftoCases, ftoCenterParityCases } from '../../src/training/ftoCases';
import {
  findFtoCentreCase,
  ftoCentreCases,
  ftoCentreSlots,
  ftoSolvedCentres,
} from '../../src/training/ftoCentres';

test('FTO layer animations land on the cubing.js simulation, including orientation', async () => {
  const model = await getFtoGeometry();
  const before = model.puzzle.defaultPattern().applyAlg("B F' R L' U D' BL BR'");
  for (const face of ftoFaces) {
    const wide = face.toLowerCase();
    for (const move of [face, `${face}'`, wide, `${wide}'`] as FtoMove[]) {
      const animated = ftoFrame(model, before, move, 1);
      const actual = ftoFrame(model, before.applyMove(move));
      expect(animated).toHaveLength(72);
      for (const sticker of animated) {
        const destination = actual.find((target) =>
          target.center.every((coord, index) => Math.abs(coord - sticker.center[index]) < 1e-6),
        );
        expect(destination?.source).toBe(sticker.source);
        expect(
          destination?.normal.every(
            (coord, index) => Math.abs(coord - sticker.normal[index]) < 1e-6,
          ),
        ).toBe(true);
      }
    }
  }
  expect(
    model.faces
      .filter((f) => ftoProjection(false).depth(model.axes[f.name]) > 0)
      .map((f) => f.name)
      .sort(),
  ).toEqual(['F', 'L', 'R', 'U']);
  expect(
    model.faces
      .filter((f) => ftoProjection(true).depth(model.axes[f.name]) > 0)
      .map((f) => f.name)
      .sort(),
  ).toEqual(['B', 'BL', 'BR', 'D']);
});

test('the centre lessons preserve white, green and both completed white triples at their start and finish', async () => {
  const model = await getFtoGeometry();
  const solved = ftoGripPattern(model, 'centers');
  const ref = ftoFrame(model, solved);
  const shapes = new Set<string>();
  for (const item of [...ftoCases.parity, ...ftoCases.shapes]) {
    const { prepare, solve } = ftoCaseMoves(item);
    const initial = solved.applyAlg(prepare.join(' '));
    const frame = ftoFrame(model, initial);
    const key = frame
      .filter(({ slot }) => ['U', 'F'].includes(slot.faceName) && slot.orbit !== 'C4RNER')
      .map(({ source }) => source.faceName)
      .join('/');
    shapes.add(key);
    const wrong = frame.filter(
      ({ source }, index) => source.faceName !== ref[index].source.faceName,
    );
    expect(wrong.length).toBeGreaterThan(0);
    expect(
      wrong.filter(({ slot }) => ['BL', 'BR'].includes(slot.faceName) && slot.orbit !== 'C4RNER'),
    ).toEqual([]);
    expect(
      wrong.filter(({ slot }) => slot.orbit === 'C4RNER' && [0, 4].includes(slot.ord)),
    ).toEqual([]);
    if (item.id === 'color-order') {
      expect(
        wrong.filter(({ slot }) => ['U', 'F'].includes(slot.faceName) && slot.orbit !== 'C4RNER'),
      ).toEqual([]);
      expect(wrong.filter(({ slot }) => slot.faceName === 'R' && slot.orbit === 'EDGES')).toEqual(
        [],
      );
      expect(wrong.filter(({ slot }) => slot.orbit === 'EDGES')).toHaveLength(4);
    }
    expect(initial.applyAlg(solve.join(' ')).isIdentical(solved)).toBe(true);
  }
  expect(shapes.size).toBe(1 + ftoCases.shapes.length);
});

test('the orange swap demos exchange the stated second pair and preserve the white block', async () => {
  const model = await getFtoGeometry();
  const solved = ftoGripPattern(model, 'centers');
  const ref = ftoFrame(model, solved);
  for (const [index, item] of ftoCenterParityCases.entries()) {
    const { prepare, solve } = ftoCaseMoves(item);
    const start = solved.applyAlg(prepare.join(' '));
    const different = ftoFrame(model, start).filter(
      ({ source }, i) => source.faceName !== ref[i].source.faceName,
    );
    const edges = different.filter(({ slot }) => slot.orbit === 'EDGES');
    expect(edges.map(({ slot }) => `${slot.faceName}/${slot.ord}`).sort()).toEqual(
      index === 0 ? ['B/8', 'D/1', 'L/10', 'L/11'] : ['B/2', 'B/8', 'D/5', 'L/11'],
    );
    const orbit = start.patternData.EDGES;
    const original = solved.patternData.EDGES;
    const second = index === 0 ? [1, 10] : [2, 5];
    for (const [a, b] of [[8, 11], second]) {
      expect(orbit.pieces[a]).toBe(original.pieces[b]);
      expect(orbit.pieces[b]).toBe(original.pieces[a]);
    }
    expect(
      different.filter(
        ({ slot }) =>
          (slot.orbit !== 'C4RNER' && ['BL', 'BR', 'U', 'F'].includes(slot.faceName)) ||
          (slot.orbit === 'C4RNER' && [0, 4].includes(slot.ord)) ||
          (slot.orbit === 'CENTERS' && [8, 9, 13, 17].includes(slot.ord)),
      ),
    ).toEqual([]);
    expect(start.applyAlg(solve.join(' ')).isIdentical(solved)).toBe(true);
  }
});

test('building, inserting, pairing and placing play as a continuous worked example', async () => {
  const model = await getFtoGeometry();
  const solved = ftoGripPattern(model, 'triples');
  const chain = [...ftoCases.bottom, ftoCases.pairs[0], ftoCases.corners[0]];
  let current = solved.applyAlg(ftoCaseMoves(chain[0]).prepare.join(' '));
  for (const item of chain) {
    const { prepare, solve } = ftoCaseMoves(item);
    expect(current.isIdentical(solved.applyAlg(prepare.join(' ')))).toBe(true);
    current = current.applyAlg(solve.join(' '));
  }
  expect(current.isIdentical(solved)).toBe(true);
  for (const item of ftoCases.corners) {
    const { prepare, solve } = ftoCaseMoves(item);
    const pattern = solved.applyAlg(prepare.join(' '));
    const goal = ftoFrame(model, solved);
    const state = ftoFrame(model, pattern);
    const affected = state.filter(
      ({ source }, index) => source.faceName !== goal[index].source.faceName,
    );
    expect(
      affected.every(
        ({ slot }) =>
          (slot.orbit === 'C4RNER' && [1, 3, 5].includes(slot.ord)) ||
          (slot.orbit === 'CENTERS' && [0, 2, 19, 20, 22, 23].includes(slot.ord)),
      ),
    ).toBe(true);
    expect(pattern.applyAlg(solve.join(' ')).isIdentical(solved)).toBe(true);
  }
});

test('the three triangle finishers fix only the illustrated misplaced side stickers', async () => {
  const model = await getFtoGeometry();
  const solved = ftoGripPattern(model, 'triples');
  const goal = ftoFrame(model, solved);
  const positions = [
    [0, 2],
    [0, 2, 19],
    [0, 2, 19],
  ];
  for (const [index, item] of ftoCases.triangles.entries()) {
    const { prepare, solve } = ftoCaseMoves(item);
    const initial = solved.applyAlg(prepare.join(' '));
    const frame = ftoFrame(model, initial);
    const wrong = frame.filter(({ source }, i) => source.faceName !== goal[i].source.faceName);
    expect(wrong.every(({ slot }) => slot.orbit === 'CENTERS')).toBe(true);
    expect(wrong.map(({ slot }) => slot.ord).sort((a, b) => a - b)).toEqual(positions[index]);
    expect(initial.applyAlg(solve.join(' ')).isIdentical(solved)).toBe(true);
  }
});

test('FTO progress roundtrips without replacing 3×3 progress and older saves still open', () => {
  const data = createDefaultData();
  data.activeSetId = '333-cfop-pll';
  data.beginner.active = true;
  data.fto = { active: true, stepId: 'scramble', scramble: "B' BL D BR'" };
  expect(parseData(JSON.stringify(data))).toEqual(data);
  const { fto, ...legacy } = data;
  expect(parseData(JSON.stringify(legacy))).toEqual({ ...legacy, fto: createDefaultData().fto });
  expect(ftoScrambleMoves(fto.scramble!)).toEqual(["B'", 'BL', 'D', "BR'"]);
  expect(ftoScrambleMoves('R2')).toBeNull();
  expect(ftoScrambleMoves('')).toBeNull();
});

test('the last-two-centre table covers every arrangement and never disturbs the parked centres', async () => {
  const model = await getFtoGeometry();
  const solved = ftoGripPattern(model, 'centers');
  const homeFace = new Map(
    model.stickers.filter((s) => s.orbit === 'CENTERS').map((s) => [s.ord, s.faceName]),
  );
  const colourAt = (pattern: KPattern, ord: number) =>
    homeFace.get(pattern.patternData.CENTERS.pieces[ord])!;
  const topColour = colourAt(solved, ftoCentreSlots[0].ord);
  const arrangementOf = (pattern: KPattern) =>
    ftoCentreSlots.map(({ ord }) => (colourAt(pattern, ord) === topColour ? 'U' : 'F')).join('');
  const parked = [...homeFace.keys()].filter((ord) => ['BL', 'BR'].includes(homeFace.get(ord)!));

  // Three of the six slots hold a top triangle: twenty arrangements, of which one is solved.
  const every = [...Array(64).keys()]
    .map((mask) => [...Array(6).keys()].map((bit) => (mask & (1 << bit) ? 'U' : 'F')).join(''))
    .filter((arrangement) => [...arrangement].filter((c) => c === 'U').length === 3);
  expect(every).toHaveLength(20);
  expect(ftoCentreCases.map((item) => item.arrangement).sort()).toEqual(
    every.filter((arrangement) => arrangement !== ftoSolvedCentres).sort(),
  );
  expect(findFtoCentreCase(ftoSolvedCentres)).toBeUndefined();

  for (const item of ftoCentreCases) {
    const start = solved.applyAlg(new Alg(item.algorithm).invert());
    // The diagram the learner matches has to be the arrangement the case claims.
    expect(arrangementOf(start)).toBe(item.arrangement);
    expect(start.applyAlg(item.algorithm).isIdentical(solved)).toBe(true);
    for (const ord of parked) expect(colourAt(start, ord)).toBe(colourAt(solved, ord));
    expect(findFtoCentreCase(item.arrangement)).toBe(item);
  }
});
