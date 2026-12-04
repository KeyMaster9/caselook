import { describe, expect, it } from 'vitest';
import { puzzles } from 'cubing/puzzles';
import { Alg } from 'cubing/alg';
import {
  applyCubeMoves,
  createCube,
  invertMoves,
  parseCubeMoves,
  middleEdgeProgress,
  vectorFace,
  sameVector,
  turnCube,
  type CubeFace,
  type Cubie,
  type Vector3,
} from '../../src/lib/cubeGeometry';
import {
  middleEdgeTechniques,
  rightEdgeInsertion,
  leftEdgeInsertion,
  wrongSlotEdgeLesson,
  middleEdgeViewPreferences,
  defaultMiddleEdgePreferences,
  parseMiddleEdgePreferences,
} from '../../src/training/middleEdges';
import { cubeColors, adjacentCubeColors, cubeOrientation } from '../../src/lib/colors';
import { createDefaultData, parseData } from '../../src/lib/state';

const cornerSlots: { position: Vector3; faces: CubeFace[] }[] = [
  { position: [1, 1, 1], faces: ['U', 'R', 'F'] },
  { position: [1, 1, -1], faces: ['U', 'B', 'R'] },
  { position: [-1, 1, -1], faces: ['U', 'L', 'B'] },
  { position: [-1, 1, 1], faces: ['U', 'F', 'L'] },
  { position: [1, -1, 1], faces: ['D', 'F', 'R'] },
  { position: [-1, -1, 1], faces: ['D', 'L', 'F'] },
  { position: [-1, -1, -1], faces: ['D', 'B', 'L'] },
  { position: [1, -1, -1], faces: ['D', 'R', 'B'] },
];
const edgeSlots: { position: Vector3; faces: CubeFace[] }[] = [
  { position: [0, 1, 1], faces: ['U', 'F'] },
  { position: [1, 1, 0], faces: ['U', 'R'] },
  { position: [0, 1, -1], faces: ['U', 'B'] },
  { position: [-1, 1, 0], faces: ['U', 'L'] },
  { position: [0, -1, 1], faces: ['D', 'F'] },
  { position: [1, -1, 0], faces: ['D', 'R'] },
  { position: [0, -1, -1], faces: ['D', 'B'] },
  { position: [-1, -1, 0], faces: ['D', 'L'] },
  { position: [1, 0, 1], faces: ['F', 'R'] },
  { position: [-1, 0, 1], faces: ['F', 'L'] },
  { position: [1, 0, -1], faces: ['B', 'R'] },
  { position: [-1, 0, -1], faces: ['B', 'L'] },
];
function orbit(cube: Cubie[], slots: typeof cornerSlots) {
  const pieces: number[] = [],
    orientation: number[] = [];
  for (const slot of slots) {
    const cubie = cube.find((entry) => sameVector(entry.position, slot.position))!;
    const home = slots.findIndex((entry) => entry.position.join(',') === cubie.id);
    pieces.push(home);
    const sticker = cubie.stickers.find((entry) => entry.face === slots[home].faces[0])!;
    orientation.push(slot.faces.indexOf(vectorFace(sticker.normal)));
  }
  return { pieces, orientation };
}
function stickerFace(cube: Cubie[], target: string, home: CubeFace) {
  return vectorFace(
    cube.find((cubie) => cubie.id === target)!.stickers.find((sticker) => sticker.face === home)!
      .normal,
  );
}

describe('middle-layer edge teaching', () => {
  it('teaches exactly right, left and extraction with complete per-move explanations', () => {
    expect(middleEdgeTechniques.map((entry) => entry.id)).toEqual(['right', 'left', 'free']);
    for (const lesson of [...middleEdgeTechniques, wrongSlotEdgeLesson]) {
      expect(lesson.instructions).toHaveLength(lesson.example.moves.length);
      expect([...lesson.example.alignmentMoves, ...lesson.example.insertionMoves]).toEqual(
        lesson.example.moves,
      );
      expect(
        new Alg(lesson.example.moves.join(' ')).invert().toString().replaceAll("2'", '2'),
      ).toBe(lesson.example.exampleSetupMoves.join(' '));
    }
  });
  it('starts each main example with the bottom first layer and all three other middle edges solved', () => {
    for (const { example } of middleEdgeTechniques) {
      expect(middleEdgeProgress(example.cube, example.targetId!)).toMatchObject({
        firstLayer: 8,
        matchedOtherEdges: 3,
        targetSolved: false,
        complete: false,
      });
      expect(applyCubeMoves(example.cube, example.moves)).toEqual(createCube());
      expect(
        middleEdgeProgress(applyCubeMoves(example.cube, example.moves), example.targetId!).complete,
      ).toBe(true);
    }
  });
  it('matches the side-facing sticker before choosing left/right from the upward sticker', () => {
    for (const lesson of middleEdgeTechniques) {
      const { example } = lesson;
      const cube = applyCubeMoves(example.cube, example.alignmentMoves);
      const target = cube.find((cubie) => cubie.id === example.targetId)!;
      expect(target.position).toEqual([0, 1, 1]);
      expect(stickerFace(cube, target.id, 'F')).toBe('F');
      expect(stickerFace(cube, target.id, lesson.id === 'left' ? 'L' : 'R')).toBe('U');
      expect(middleEdgeProgress(cube, target.id)).toMatchObject({
        firstLayer: 8,
        matchedOtherEdges: 3,
      });
    }
  });
  it('covers both orientations in all four top positions for the very same edge', () => {
    // Left insertion with the original right centre in front: new F=R, new L=F.
    const leftFromRightCentre = parseCubeMoves("U' F' U F U R U' R'");
    const poses = new Set<string>();
    for (const insertion of [rightEdgeInsertion, leftFromRightCentre]) {
      const cube = applyCubeMoves(createCube(), invertMoves(insertion));
      const faces =
        insertion === rightEdgeInsertion ? (['F', 'R'] as const) : (['R', 'F'] as const);
      expect(stickerFace(cube, '1,0,1', faces[0])).toBe(faces[0]);
      expect(stickerFace(cube, '1,0,1', faces[1])).toBe('U');
      for (const alignment of ['', 'U', 'U2', "U'"]) {
        const shift = parseCubeMoves(alignment);
        const shifted = applyCubeMoves(cube, shift);
        const target = shifted.find((cubie) => cubie.id === '1,0,1')!;
        poses.add(`${target.position.join(',')}/${stickerFace(shifted, target.id, 'F')}`);
        expect(middleEdgeProgress(shifted, target.id)).toMatchObject({
          firstLayer: 8,
          matchedOtherEdges: 3,
        });
        expect(
          middleEdgeProgress(
            applyCubeMoves(shifted, [...invertMoves(shift), ...insertion]),
            target.id,
          ).complete,
        ).toBe(true);
      }
    }
    expect(poses.size).toBe(8);
  });
  it('takes out flipped edges on either side with the same insertion, then realigns and reinserts', () => {
    for (const [target, insertion, side] of [
      ['1,0,1', rightEdgeInsertion, 'R'],
      ['-1,0,1', leftEdgeInsertion, 'L'],
    ] as const) {
      const moves = [...insertion, ...parseCubeMoves('U2'), ...insertion];
      const cube = applyCubeMoves(createCube(), invertMoves(moves));
      expect(cube.find((cubie) => cubie.id === target)!.position.join(',')).toBe(target);
      expect(stickerFace(cube, target, 'F')).toBe(side);
      expect(stickerFace(cube, target, side)).toBe('F');
      const freed = applyCubeMoves(cube, [...insertion]);
      expect(freed.find((cubie) => cubie.id === target)!.position[1]).toBe(1);
      expect(middleEdgeProgress(freed, target)).toMatchObject({
        firstLayer: 8,
        matchedOtherEdges: 3,
      });
      expect(applyCubeMoves(cube, moves)).toEqual(createCube());
    }
  });
  it('takes an edge out of the wrong middle slot with left insertion and reuses right insertion', () => {
    const { example } = wrongSlotEdgeLesson;
    expect(example.cube.find((cubie) => cubie.id === example.targetId)!.position).toEqual([
      -1, 0, 1,
    ]);
    expect(middleEdgeProgress(example.cube, example.targetId!)).toMatchObject({
      firstLayer: 8,
      matchedOtherEdges: 2,
    });
    const freed = applyCubeMoves(example.cube, [...leftEdgeInsertion]);
    expect(freed.find((cubie) => cubie.id === example.targetId)!.position[1]).toBe(1);
    expect(middleEdgeProgress(freed, example.targetId!)).toMatchObject({
      firstLayer: 8,
      matchedOtherEdges: 3,
    });
    expect(applyCubeMoves(example.cube, example.moves)).toEqual(createCube());
  });
  it('preserves every protected piece at the end of each complete insertion, not necessarily during it', () => {
    for (const insertion of [rightEdgeInsertion, leftEdgeInsertion]) {
      const id = insertion === rightEdgeInsertion ? '1,0,1' : '-1,0,1';
      const transformed = applyCubeMoves(createCube(), insertion);
      expect(middleEdgeProgress(transformed, id)).toMatchObject({
        firstLayer: 8,
        matchedOtherEdges: 3,
      });
      const frames = insertion.map((_, index) =>
        applyCubeMoves(createCube(), insertion.slice(0, index + 1)),
      );
      expect(frames.some((cube) => middleEdgeProgress(cube, id).firstLayer < 8)).toBe(true);
    }
  });
  it('matches independent cubing.js edges and corners at every preparation and solution turn', async () => {
    const puzzle = await puzzles['3x3x3'].kpuzzle();
    for (const lesson of [...middleEdgeTechniques, wrongSlotEdgeLesson]) {
      let cube = createCube(),
        pattern = puzzle.defaultPattern();
      for (const move of [...lesson.example.exampleSetupMoves, ...lesson.example.moves]) {
        cube = turnCube(cube, move);
        pattern = pattern.applyMove(move);
        expect(orbit(cube, cornerSlots)).toEqual(pattern.patternData.CORNERS);
        expect(orbit(cube, edgeSlots)).toEqual(pattern.patternData.EDGES);
      }
    }
  });
  it('turns the view over for all 24 colour grips without overwriting saved preferences', () => {
    for (const primary of cubeColors)
      for (const front of adjacentCubeColors(primary)) {
        const saved = { ...createDefaultData().beginner.cross, primary, front };
        const before = structuredClone(saved);
        const view = middleEdgeViewPreferences(saved);
        const scheme = cubeOrientation(view.primary, view.front);
        expect(scheme.down).toBe(primary);
        expect(scheme.front).toBe(front);
        expect(scheme.right).toBe(cubeOrientation(primary, front).left);
        expect(saved).toEqual(before);
      }
  });
  it('roundtrips selection and migrates older profiles without changing cross, corners or CFOP data', () => {
    const data = createDefaultData();
    data.beginner.middleEdges.technique = 'free';
    data.beginner.corners.technique = 'underneath';
    data.beginner.cross.caseId = 'FR-F';
    expect(parseData(JSON.stringify(data))).toEqual(data);
    const { middleEdges: _middleEdges, ...older } = data.beginner;
    const migrated = parseData(JSON.stringify({ ...data, beginner: older }));
    expect(migrated).toEqual({
      ...data,
      beginner: { ...older, middleEdges: defaultMiddleEdgePreferences() },
    });
    for (const value of [null, [], true, {}, { technique: 'bad' }, { technique: 4 }])
      expect(() => parseMiddleEdgePreferences(value)).toThrow();
  });
});
