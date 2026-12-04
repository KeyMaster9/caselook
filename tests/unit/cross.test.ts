import { describe, expect, it } from 'vitest';
import { Alg } from 'cubing/alg';
import { puzzles } from 'cubing/puzzles';
import { adjacentCubeColors, cubeColors, cubeOrientation } from '../../src/lib/colors';
import {
  applyCubeMoves,
  createCube,
  crossEdge,
  crossProgress,
  faceVectors,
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
  crossCases,
  defaultCrossPreferences,
  getCrossCase,
  parseCrossPreferences,
} from '../../src/training/cross';
import { createDefaultData, parseData } from '../../src/lib/state';
import {
  crossTechniques,
  crossTechniqueForCase,
  getCrossTechnique,
  topEdgeRemoval,
} from '../../src/training/crossTechniques';

const locations: { faces: [CubeFace, CubeFace]; position: Vector3 }[] = [
  { faces: ['U', 'F'], position: [0, 1, 1] },
  { faces: ['U', 'R'], position: [1, 1, 0] },
  { faces: ['U', 'B'], position: [0, 1, -1] },
  { faces: ['U', 'L'], position: [-1, 1, 0] },
  { faces: ['D', 'F'], position: [0, -1, 1] },
  { faces: ['D', 'R'], position: [1, -1, 0] },
  { faces: ['D', 'B'], position: [0, -1, -1] },
  { faces: ['D', 'L'], position: [-1, -1, 0] },
  { faces: ['F', 'R'], position: [1, 0, 1] },
  { faces: ['F', 'L'], position: [-1, 0, 1] },
  { faces: ['B', 'R'], position: [1, 0, -1] },
  { faces: ['B', 'L'], position: [-1, 0, -1] },
];
function geometryEdges(cube: Cubie[]) {
  const pieces: number[] = [],
    orientation: number[] = [];
  for (const location of locations) {
    const cubie = cube.find((entry) => sameVector(entry.position, location.position))!;
    const piece = locations.findIndex((entry) => entry.position.join(',') === cubie.id);
    pieces.push(piece);
    const primary = cubie.stickers.find((sticker) => sticker.face === locations[piece].faces[0])!;
    orientation.push(location.faces.indexOf(vectorFace(primary.normal)));
  }
  return { pieces, orientation };
}

describe('animated cross geometry and examples', () => {
  it('teaches only matching, adjacent and freeing, rather than a position catalogue', () => {
    expect(crossTechniques.map((entry) => entry.id)).toEqual(['matching', 'adjacent', 'free']);
    expect(getCrossTechnique('matching').example.alignmentMoves).toEqual(["D'"]);
    expect(getCrossTechnique('matching').example.insertionMoves).toEqual(['F2']);
    expect(getCrossTechnique('adjacent').example.alignmentMoves).toEqual(['D']);
    expect(getCrossTechnique('adjacent').example.insertionMoves).toEqual(['R', "F'", "R'"]);
    expect(getCrossTechnique('free').example.alignmentMoves).toEqual(["R'", "D'", 'R']);
    expect(getCrossTechnique('free').example.insertionMoves).toEqual(['F2']);
    for (const lesson of crossTechniques) {
      expect(crossProgress(lesson.example.cube).matchedOtherEdges).toBe(3);
      expect([...lesson.example.alignmentMoves, ...lesson.example.insertionMoves]).toEqual(
        lesson.example.moves,
      );
      expect(lesson.instructions).toHaveLength(lesson.example.moves.length);
      expect(
        crossProgress(applyCubeMoves(lesson.example.cube, lesson.example.moves)).complete,
      ).toBe(true);
    }
  });
  it('frees either orientation of a middle edge and reuses matching or adjacent insertion', () => {
    const extraction = getCrossTechnique('free').example.alignmentMoves;
    for (const id of ['FR-F', 'FR-R']) {
      const free = applyCubeMoves(getCrossCase(id).cube, extraction);
      expect(crossProgress(free).matchedOtherEdges).toBe(3);
      expect(crossEdge(free).location).toBe('DF');
      const insertion =
        crossEdge(free).primaryFace === 'D' ? (['F2'] as const) : (['D', 'R', "F'", "R'"] as const);
      expect(crossProgress(applyCubeMoves(free, [...insertion])).complete).toBe(true);
    }
  });
  it('covers a flipped top edge by taking it down and reusing the adjacent technique', () => {
    const example = topEdgeRemoval.example;
    expect(example.alignmentMoves).toEqual(['F2']);
    const freed = applyCubeMoves(example.cube, example.alignmentMoves);
    expect(crossEdge(freed).location).toBe('DF');
    expect(crossEdge(freed).primaryFace).toBe('F');
    expect(crossProgress(freed).matchedOtherEdges).toBe(3);
    expect(example.insertionMoves).toEqual(getCrossTechnique('adjacent').example.moves);
    expect(crossProgress(applyCubeMoves(freed, example.insertionMoves)).complete).toBe(true);
  });
  it('maps every older position selection to a technique without changing saved colour choices or CFOP progress', () => {
    const data = createDefaultData();
    for (const example of crossCases) {
      const saved = {
        ...data,
        beginner: {
          ...data.beginner,
          cross: { ...data.beginner.cross, caseId: example.id, primary: 'green', front: 'orange' },
        },
      };
      const parsed = parseData(JSON.stringify(saved));
      expect(parsed).toEqual(saved);
      const lesson = crossTechniqueForCase(parsed.beginner.cross.caseId);
      expect(lesson.id).toBe(
        example.layer !== 'bottom' ? 'free' : example.primaryFace === 'D' ? 'matching' : 'adjacent',
      );
    }
  });
  it('defaults new learners to white on top and green in front without overwriting saved colours', () => {
    expect(defaultCrossPreferences()).toMatchObject({ primary: 'white', front: 'green' });
    const data = createDefaultData();
    data.beginner.cross = { ...data.beginner.cross, primary: 'green', front: 'orange' };
    expect(parseData(JSON.stringify(data)).beginner.cross).toEqual(data.beginner.cross);
  });
  it('creates all 26 physical cubies, 54 stickers, 12 edges and 6 centres', () => {
    const cube = createCube();
    expect(cube).toHaveLength(26);
    expect(cube.flatMap((piece) => piece.stickers)).toHaveLength(54);
    expect(cube.filter((piece) => piece.stickers.length === 2)).toHaveLength(12);
    expect(cube.filter((piece) => piece.stickers.length === 1)).toHaveLength(6);
    expect(crossEdge(cube).solved).toBe(true);
  });
  it('covers all 18 possible last-edge situations with the other three cross edges already solved', () => {
    expect(crossCases).toHaveLength(18);
    expect(new Set(crossCases.map((entry) => entry.id)).size).toBe(18);
    expect(crossCases.filter((entry) => entry.layer === 'bottom')).toHaveLength(8);
    expect(crossCases.filter((entry) => entry.layer === 'middle')).toHaveLength(8);
    expect(crossCases.filter((entry) => entry.layer === 'top')).toHaveLength(2);
    for (const entry of crossCases) {
      const edge = crossEdge(entry.cube);
      expect(`${edge.location}-${edge.primaryFace}`).toBe(entry.id);
      expect(crossProgress(entry.cube).matchedOtherEdges, entry.id).toBe(3);
      for (const protectedSlot of locations.slice(1, 4)) {
        const other = entry.cube.find((cubie) => cubie.id === protectedSlot.position.join(','))!;
        expect(other.position, entry.id).toEqual(protectedSlot.position);
        for (const sticker of other.stickers)
          expect(sticker.normal, entry.id).toEqual(faceVectors[sticker.face]);
      }
      expect(entry.moves.length).toBeLessThanOrEqual(5);
      expect(applyCubeMoves(entry.cube, entry.moves)).toEqual(createCube());
      expect(crossProgress(applyCubeMoves(entry.cube, entry.moves)).complete).toBe(true);
      expect(new Alg(entry.algorithm).invert().toString().replaceAll("2'", '2')).toBe(
        entry.exampleSetupMoves.join(' '),
      );
    }
    expect(getCrossCase('UF-U').moves).toEqual([]);
  });
  it('preserves every already matched other top-cross edge, not just the highlighted piece', () => {
    for (const example of crossCases) {
      const transformed = applyCubeMoves(createCube(), example.moves);
      for (const protectedSlot of locations.slice(1, 4)) {
        const id = protectedSlot.position.join(',');
        const edge = transformed.find((entry) => entry.id === id)!;
        expect(edge.position, `${example.id} must protect ${id}`).toEqual(protectedSlot.position);
        expect(edge.stickers.find((sticker) => sticker.face === 'U')!.normal).toEqual(
          faceVectors.U,
        );
      }
    }
  });
  it('visibly demonstrates temporarily moving a solved cross edge and restoring it after insertion', () => {
    const example = getCrossCase('DR-R');
    let cube = example.cube;
    const matched = [crossProgress(cube).matchedOtherEdges];
    for (const move of example.moves) {
      cube = turnCube(cube, move);
      matched.push(crossProgress(cube).matchedOtherEdges);
    }
    expect(example.algorithm).toBe("R F' R'");
    expect(matched).toEqual([3, 2, 2, 3]);
    expect(crossProgress(cube).complete).toBe(true);
  });
  it('separates the alignment setup from insertion and keeps restoration turns in the insertion stage', () => {
    for (const example of crossCases) {
      expect([...example.alignmentMoves, ...example.insertionMoves]).toEqual(example.moves);
      expect(example.alignmentMoves.length).toBe(example.insertionIndex);
      if (!example.moves.length) continue;
      const ready = applyCubeMoves(example.cube, example.alignmentMoves);
      expect(crossEdge(ready).solved).toBe(false);
      expect(crossEdge(turnCube(ready, example.insertionMoves[0])).solved).toBe(true);
      expect(crossProgress(applyCubeMoves(ready, example.insertionMoves)).complete).toBe(true);
    }
    expect(getCrossCase('DR-R').alignmentMoves).toEqual(['R']);
    expect(getCrossCase('DR-R').insertionMoves).toEqual(["F'", "R'"]);
    expect(getCrossCase('DF-D').alignmentMoves).toEqual([]);
    expect(getCrossCase('DF-D').insertionMoves).toEqual(['F2']);
  });
  it('migrates incompatible top-slot examples to legal extracted last-edge examples without losing preferences', () => {
    const replacements = {
      'UR-U': 'DR-D',
      'UR-R': 'FR-R',
      'UB-U': 'DB-D',
      'UB-B': 'DB-B',
      'UL-U': 'DL-D',
      'UL-L': 'FL-L',
    };
    const data = createDefaultData();
    for (const [oldId, currentId] of Object.entries(replacements)) {
      const old = {
        ...data,
        beginner: {
          ...data.beginner,
          cross: { ...data.beginner.cross, primary: 'green', front: 'orange', caseId: oldId },
        },
      };
      const parsed = parseData(JSON.stringify(old));
      expect(parsed.beginner.cross).toEqual({ ...old.beginner.cross, caseId: currentId });
      expect(parsed.sets).toEqual(data.sets);
      expect(parsed.settings).toEqual(data.settings);
      expect(crossProgress(getCrossCase(parsed.beginner.cross.caseId).cube).matchedOtherEdges).toBe(
        3,
      );
    }
  });
  it('matches cubing.js edge positions and orientations for every case and intermediate move', async () => {
    const puzzle = await puzzles['3x3x3'].kpuzzle();
    for (const example of crossCases) {
      let pattern = puzzle.defaultPattern();
      let cube = createCube();
      for (const move of [...example.exampleSetupMoves, ...example.moves]) {
        pattern = pattern.applyMove(move);
        cube = turnCube(cube, move);
        expect(geometryEdges(cube), `${example.id}: ${move}`).toEqual(pattern.patternData.EDGES);
      }
    }
  });
  it('uses clockwise as viewed from each face and reverses all move forms', () => {
    for (const face of Object.keys(faceVectors)) {
      const moves = parseCubeMoves(`${face} ${face}' ${face}2 ${face}2`);
      expect(applyCubeMoves(createCube(), moves)).toEqual(createCube());
      expect(applyCubeMoves(applyCubeMoves(createCube(), moves), invertMoves(moves))).toEqual(
        createCube(),
      );
    }
    expect(() => parseCubeMoves('R banana')).toThrow();
  });
  it('rotates a consistent six-colour scheme for every adjacent primary/front choice', () => {
    for (const primary of cubeColors) {
      expect(adjacentCubeColors(primary)).toHaveLength(4);
      for (const front of adjacentCubeColors(primary)) {
        const scheme = cubeOrientation(primary, front);
        expect(scheme.up).toBe(primary);
        expect(scheme.front).toBe(front);
        expect(
          new Set([scheme.up, scheme.down, scheme.front, scheme.back, scheme.left, scheme.right])
            .size,
        ).toBe(6);
      }
      expect(() => cubeOrientation(primary, primary)).toThrow('adjacent');
      expect(() => cubeOrientation(primary, cubeOrientation(primary).down)).toThrow('adjacent');
    }
    expect(cubeOrientation('green', 'orange')).toMatchObject({
      up: 'green',
      front: 'orange',
      right: 'yellow',
      down: 'blue',
    });
  });
  it('migrates old beginner saves and roundtrips cross settings independently of CFOP colours', () => {
    const data = createDefaultData();
    data.beginner.cross = {
      primary: 'white',
      front: 'green',
      caseId: 'UF-F',
      speed: 'normal',
      fullColours: true,
    };
    expect(parseData(JSON.stringify(data))).toEqual(data);
    expect(data.settings.lastLayerColor).toBe('blue');
    const { cross: _cross, ...oldBeginner } = data.beginner;
    expect(parseData(JSON.stringify({ ...data, beginner: oldBeginner })).beginner.cross).toEqual(
      defaultCrossPreferences(),
    );
    for (const invalid of [
      null,
      { ...data.beginner.cross, front: 'yellow' },
      { ...data.beginner.cross, caseId: 'bad' },
      { ...data.beginner.cross, speed: 'fastest' },
      { ...data.beginner.cross, fullColours: 1 },
    ])
      expect(() => parseCrossPreferences(invalid)).toThrow();
  });
});
