import { describe, expect, it } from 'vitest';
import {
  applyCubeMoves,
  createCube,
  faceVectors,
  sameVector,
  CROSS_EDGE_ID,
  CROSS_EDGE_IDS,
  type Cubie,
} from '../../src/lib/cubeGeometry';
import { crossCases, edgeLocations, type EdgeLocation } from '../../src/training/cross';
import {
  OTHER_CROSS_EDGE_IDS,
  crossEdgePlacements,
  displacedCrossEdge,
  positionSlot,
  situationCube,
  slotFaces,
  slotPosition,
  solveCrossEdge,
} from '../../src/training/crossHelp';

const solvedEdge = (cube: Cubie[], id: string) => {
  const cubie = cube.find((entry) => entry.id === id)!;
  return (
    cubie.position.join(',') === cubie.id &&
    cubie.stickers.every((sticker) => sameVector(sticker.normal, faceVectors[sticker.face]))
  );
};

describe('edge slots', () => {
  it('maps every slot name to a position and back again', () => {
    for (const slot of Object.keys(edgeLocations) as EdgeLocation[])
      expect(positionSlot(slotPosition(slot))).toBe(slot);
  });

  it('offers two placements per slot, one per sticker', () => {
    const placements = crossEdgePlacements();
    expect(placements).toHaveLength(24);
    for (const { slot, facing } of placements) expect(slotFaces(slot)).toContain(facing);
  });
});

describe('building the learner’s position', () => {
  it('puts their edge where they say it is, facing the way they say', () => {
    const cube = situationCube({ slot: 'FR', facing: 'R', solved: [] });
    const edge = cube.find((cubie) => cubie.id === CROSS_EDGE_ID)!;
    expect(positionSlot(edge.position)).toBe('FR');
    const up = edge.stickers.find((sticker) => sticker.face === 'U')!;
    expect(sameVector(up.normal, faceVectors.R)).toBe(true);
  });

  it('leaves no empty slot, whichever placement is described', () => {
    // Anything that reads pieces by position will crash on a hole, so there must never be one.
    for (const placement of crossEdgePlacements()) {
      const cube = situationCube({ ...placement, solved: [] });
      const occupied = new Set(cube.map((cubie) => cubie.position.join(',')));
      expect(occupied.size, `${placement.slot}-${placement.facing}`).toBe(cube.length);
    }
  });

  it('refuses a facing that slot does not have', () => {
    expect(() => situationCube({ slot: 'FR', facing: 'U', solved: [] })).toThrow(
      /no sticker facing/,
    );
  });
});

describe('solving the edge a learner is stuck on', () => {
  it('finds an answer for every slot and facing', () => {
    for (const placement of crossEdgePlacements()) {
      const solution = solveCrossEdge({ ...placement, solved: [] });
      expect(solution, `${placement.slot}-${placement.facing}`).not.toBeNull();
    }
  });

  it('actually solves the edge it was asked about', () => {
    for (const placement of crossEdgePlacements()) {
      const situation = { ...placement, solved: [] };
      const solution = solveCrossEdge(situation)!;
      const finished = applyCubeMoves(situationCube(situation), solution.moves);
      expect(solvedEdge(finished, CROSS_EDGE_ID), `${placement.slot}-${placement.facing}`).toBe(
        true,
      );
    }
  });

  it('never disturbs the cross edges the learner has already finished', () => {
    for (const placement of crossEdgePlacements()) {
      const situation = { ...placement, solved: [...OTHER_CROSS_EDGE_IDS] };
      const solution = solveCrossEdge(situation);
      // A legal position always has an answer that protects the finished edges.
      expect(solution, `${placement.slot}-${placement.facing}`).not.toBeNull();
      const finished = applyCubeMoves(situationCube(situation), solution!.moves);
      // An edge the target is sitting on top of was never really finished, so it is not protected.
      for (const id of CROSS_EDGE_IDS.filter((entry) => entry !== solution!.displaced))
        expect(solvedEdge(finished, id), `${placement.slot}-${placement.facing} kept ${id}`).toBe(
          true,
        );
    }
  });

  it('points out a finished edge that cannot really be finished', () => {
    // The target is sitting in the right-hand cross slot, so that edge has been pushed out.
    const solution = solveCrossEdge({
      slot: 'UR',
      facing: 'U',
      solved: [...OTHER_CROSS_EDGE_IDS],
    })!;
    expect(solution.displaced).toBe('1,1,0');
    expect(displacedCrossEdge('UR')).toBe('1,1,0');
    // A slot that is not another cross edge's home displaces nothing.
    expect(displacedCrossEdge('FR')).toBeNull();
    expect(displacedCrossEdge('UF')).toBeNull();
  });

  it('says nothing needs doing when the edge is already right', () => {
    const solution = solveCrossEdge({ slot: 'UF', facing: 'U', solved: [] })!;
    expect(solution.alreadySolved).toBe(true);
    expect(solution.moves).toEqual([]);
  });

  it('is never longer than the hand-written example for the same position', () => {
    for (const example of crossCases) {
      const situation = {
        slot: example.location as EdgeLocation,
        facing: example.primaryFace,
        solved: [...OTHER_CROSS_EDGE_IDS],
      };
      const solution = solveCrossEdge(situation)!;
      expect(solution.moves.length, `${example.id}`).toBeLessThanOrEqual(example.moves.length);
    }
  });

  it('protects fewer edges when the learner has done fewer', () => {
    // With nothing else finished the search is free to take a shorter route.
    const free = solveCrossEdge({ slot: 'BL', facing: 'B', solved: [] })!;
    const careful = solveCrossEdge({ slot: 'BL', facing: 'B', solved: [...OTHER_CROSS_EDGE_IDS] })!;
    expect(free.moves.length).toBeLessThanOrEqual(careful.moves.length);
  });

  it('solves the flipped-in-place case that started all this', () => {
    // Edge already in its slot but with the cross colour facing front.
    const situation = {
      slot: 'UF' as EdgeLocation,
      facing: 'F' as const,
      solved: [...OTHER_CROSS_EDGE_IDS],
    };
    const solution = solveCrossEdge(situation)!;
    expect(solution.alreadySolved).toBe(false);
    expect(solution.moves.length).toBeGreaterThan(0);
    const finished = applyCubeMoves(situationCube(situation), solution.moves);
    for (const id of CROSS_EDGE_IDS) expect(solvedEdge(finished, id)).toBe(true);
  });

  it('only ever uses plain face turns a beginner knows', () => {
    for (const placement of crossEdgePlacements()) {
      const solution = solveCrossEdge({ ...placement, solved: [...OTHER_CROSS_EDGE_IDS] })!;
      for (const move of solution.moves) expect(move).toMatch(/^[UDFBLR](2|')?$/);
    }
  });

  it('starts from a cube whose finished edges really are finished', () => {
    const cube = situationCube({ slot: 'DR', facing: 'D', solved: [...OTHER_CROSS_EDGE_IDS] });
    for (const id of OTHER_CROSS_EDGE_IDS) expect(solvedEdge(cube, id)).toBe(true);
    expect(solvedEdge(cube, CROSS_EDGE_ID)).toBe(false);
  });

  it('leaves a solved cube alone', () => {
    const solved = createCube();
    expect(stateOf(solved)).toEqual(stateOf(applyCubeMoves(solved, [])));
  });
});

function stateOf(cube: Cubie[]) {
  return cube.map((cubie) => cubie.position.join(','));
}
