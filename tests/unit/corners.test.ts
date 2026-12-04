import { describe, expect, it } from 'vitest';
import { puzzles } from 'cubing/puzzles';
import { Alg } from 'cubing/alg';
import {
  applyCubeMoves,
  createCube,
  cornerProgress,
  cornerState,
  crossProgress,
  faceVectors,
  FIRST_CORNER_IDS,
  invertMoves,
  parseCubeMoves,
  sameVector,
  turnCube,
  vectorFace,
  type CubeFace,
  type Cubie,
  type Vector3,
} from '../../src/lib/cubeGeometry';
import {
  cornerTechniques,
  defaultCornerPreferences,
  getCornerTechnique,
  parseCornerPreferences,
} from '../../src/training/corners';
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

describe('first-layer corner teaching', () => {
  it('teaches four reusable techniques, each with a complete explanation for every move', () => {
    expect(cornerTechniques.map((entry) => entry.id)).toEqual([
      'right',
      'front',
      'underneath',
      'free',
    ]);
    for (const lesson of cornerTechniques) {
      expect(lesson.instructions).toHaveLength(lesson.example.moves.length);
      expect([...lesson.example.alignmentMoves, ...lesson.example.insertionMoves]).toEqual(
        lesson.example.moves,
      );
      expect(
        new Alg(lesson.example.moves.join(' ')).invert().toString().replaceAll("2'", '2'),
      ).toBe(lesson.example.exampleSetupMoves.join(' '));
    }
  });
  it('starts every example with a solved cross and three completely solved other corners', () => {
    for (const lesson of cornerTechniques) {
      const cube = lesson.example.cube;
      expect(crossProgress(cube).matchedEdges, lesson.id).toBe(4);
      expect(cornerProgress(cube).matchedOtherCorners, lesson.id).toBe(3);
      expect(cornerState(cube).solved, lesson.id).toBe(false);
      for (const id of FIRST_CORNER_IDS.slice(1)) {
        const corner = cube.find((entry) => entry.id === id)!;
        expect(corner.position.join(',')).toBe(id);
        for (const sticker of corner.stickers)
          expect(sticker.normal).toEqual(faceVectors[sticker.face]);
      }
      expect(applyCubeMoves(cube, lesson.example.moves)).toEqual(createCube());
      expect(cornerProgress(applyCubeMoves(cube, lesson.example.moves)).complete).toBe(true);
    }
  });
  it('restores all protected first-layer pieces at the setup/insertion boundary and at the end', () => {
    const expectedFaces = { right: 'R', front: 'F', underneath: 'R', free: 'F' };
    for (const lesson of cornerTechniques) {
      const ready = applyCubeMoves(lesson.example.cube, lesson.example.alignmentMoves);
      expect(crossProgress(ready).complete, lesson.id).toBe(true);
      expect(cornerProgress(ready).matchedOtherCorners, lesson.id).toBe(3);
      expect(cornerState(ready).position, lesson.id).toEqual([1, -1, 1]);
      expect(cornerState(ready).primaryFace).toBe(expectedFaces[lesson.id]);
      const transform = applyCubeMoves(createCube(), lesson.example.moves);
      expect(crossProgress(transform).complete).toBe(true);
      expect(cornerProgress(transform).matchedOtherCorners).toBe(3);
    }
  });
  it('turns a downward sticker sideways, then reuses exactly the right-side insertion', () => {
    const down = getCornerTechnique('underneath');
    expect(cornerState(down.example.cube).primaryFace).toBe('D');
    expect(down.example.alignmentMoves).toEqual(["R'", 'D2', 'R', 'D']);
    expect(down.example.insertionMoves).toEqual(getCornerTechnique('right').example.insertionMoves);
  });
  it('covers all twelve bottom-layer corner positions/orientations using alignment and the three insertions', () => {
    const poses = new Set<string>();
    for (const id of ['right', 'front', 'underneath']) {
      const lesson = getCornerTechnique(id);
      const cube =
        id === 'underneath'
          ? lesson.example.cube
          : applyCubeMoves(lesson.example.cube, lesson.example.alignmentMoves);
      const insertion = id === 'underneath' ? lesson.example.moves : lesson.example.insertionMoves;
      for (const alignment of ['', 'D', 'D2', "D'"]) {
        const shifted = applyCubeMoves(cube, parseCubeMoves(alignment));
        poses.add(`${cornerState(shifted).position.join(',')}/${cornerState(shifted).primaryFace}`);
        expect(crossProgress(shifted).complete).toBe(true);
        expect(cornerProgress(shifted).matchedOtherCorners).toBe(3);
        const restored = applyCubeMoves(shifted, [
          ...invertMoves(parseCubeMoves(alignment)),
          ...insertion,
        ]);
        expect(cornerProgress(restored).complete).toBe(true);
      }
    }
    expect(poses.size).toBe(12);
  });
  it('frees both twists of a top-front-right corner and reuses the correct insertion', () => {
    const extraction = getCornerTechnique('free').example.alignmentMoves;
    const followups = [
      getCornerTechnique('front').example.insertionMoves,
      getCornerTechnique('underneath').example.moves,
    ];
    for (const insertion of followups) {
      const moves = [...extraction, ...insertion];
      const cube = applyCubeMoves(createCube(), invertMoves(moves));
      expect(cornerState(cube).position).toEqual([1, 1, 1]);
      expect(cornerState(cube).solved).toBe(false);
      const freed = applyCubeMoves(cube, extraction);
      expect(cornerState(freed).position).toEqual([1, -1, 1]);
      expect(crossProgress(freed).complete).toBe(true);
      expect(cornerProgress(freed).matchedOtherCorners).toBe(3);
      expect(cornerProgress(applyCubeMoves(freed, insertion)).complete).toBe(true);
    }
  });
  it('matches cubing.js corners and edges at every intermediate turn, including inverse preparations', async () => {
    const puzzle = await puzzles['3x3x3'].kpuzzle();
    for (const lesson of cornerTechniques) {
      let cube = createCube();
      let pattern = puzzle.defaultPattern();
      for (const move of [...lesson.example.exampleSetupMoves, ...lesson.example.moves]) {
        cube = turnCube(cube, move);
        pattern = pattern.applyMove(move);
        expect(orbit(cube, cornerSlots), `${lesson.id}: ${move}`).toEqual(
          pattern.patternData.CORNERS,
        );
        expect(orbit(cube, edgeSlots), `${lesson.id}: ${move}`).toEqual(pattern.patternData.EDGES);
      }
    }
  });
  it('persists corner selection independently and migrates old profiles without touching any other data', () => {
    const data = createDefaultData();
    data.beginner.corners.technique = 'underneath';
    data.beginner.cross.caseId = 'FR-F';
    data.sets['333-cfop-oll'].cases[5].selected = true;
    expect(parseData(JSON.stringify(data))).toEqual(data);
    const { corners: _corners, ...oldBeginner } = data.beginner;
    const migrated = parseData(JSON.stringify({ ...data, beginner: oldBeginner }));
    expect(migrated.beginner.corners).toEqual(defaultCornerPreferences());
    expect(migrated.beginner.cross).toEqual(data.beginner.cross);
    expect(migrated.sets).toEqual(data.sets);
    expect(migrated.settings).toEqual(data.settings);
    for (const value of [null, [], true, { technique: 'bad' }, { technique: 3 }, {}])
      expect(() => parseCornerPreferences(value)).toThrow();
  });
});
