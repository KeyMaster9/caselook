import { describe, expect, it } from 'vitest';
import {
  applyCubeMoves,
  faceVectors,
  sameVector,
  CROSS_EDGE_IDS,
  type Cubie,
} from '../../src/lib/cubeGeometry';
import { edgeLocations, type EdgeLocation } from '../../src/training/cross';
import {
  CROSS_EDGE_HOMES,
  edgeInSlot,
  placedEdgeSolved,
  placementComplete,
  placementCube,
  slotFaces,
  solveFromPlacement,
  solvedPlacement,
  type CrossPlacement,
} from '../../src/training/crossHelp';

const solvedEdge = (cube: Cubie[], id: string) => {
  const cubie = cube.find((entry) => entry.id === id)!;
  return (
    cubie.position.join(',') === cubie.id &&
    cubie.stickers.every((sticker) => sameVector(sticker.normal, faceVectors[sticker.face]))
  );
};
const slots = Object.keys(edgeLocations) as EdgeLocation[];

/** Deterministic pseudo-random layouts, so a failure is always reproducible. */
function randomPlacement(seed: number): CrossPlacement {
  let value = seed;
  const next = (limit: number) => {
    value = (value * 1103515245 + 12345) % 2147483648;
    return value % limit;
  };
  const free = [...slots];
  const placement: CrossPlacement = {};
  for (const id of CROSS_EDGE_IDS) {
    const slot = free.splice(next(free.length), 1)[0];
    const faces = slotFaces(slot);
    placement[id] = { slot, facing: faces[next(faces.length)] };
  }
  return placement;
}

describe('laying out the whole cross', () => {
  it('starts from a solved layout where nothing needs doing', () => {
    const placement = solvedPlacement();
    expect(placementComplete(placement)).toBe(true);
    for (const id of CROSS_EDGE_IDS) {
      expect(placedEdgeSolved(id, placement[id])).toBe(true);
      expect(solveFromPlacement(placement, id)!.alreadySolved).toBe(true);
    }
  });

  it('knows when a layout is unfinished or doubled up', () => {
    const placement = solvedPlacement();
    delete placement[CROSS_EDGE_IDS[0]];
    expect(placementComplete(placement)).toBe(false);
    const clashing = solvedPlacement();
    clashing[CROSS_EDGE_IDS[0]] = { slot: 'UR', facing: 'U' };
    expect(placementComplete(clashing)).toBe(false);
  });

  it('reports which edge the learner put in a slot', () => {
    const placement = solvedPlacement();
    expect(edgeInSlot(placement, 'UF')).toBe('0,1,1');
    expect(edgeInSlot(placement, 'DB')).toBeNull();
  });

  it('never leaves a slot empty, whatever the layout', () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const cube = placementCube(randomPlacement(seed));
      const occupied = new Set(cube.map((cubie) => cubie.position.join(',')));
      expect(occupied.size, `seed ${seed}`).toBe(cube.length);
    }
  });

  it('puts every edge exactly where the learner said, facing the way they said', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const placement = randomPlacement(seed);
      const cube = placementCube(placement);
      for (const id of CROSS_EDGE_IDS) {
        const placed = placement[id]!;
        const cubie = cube.find((entry) => entry.id === id)!;
        const up = cubie.stickers.find((sticker) => sticker.face === 'U')!;
        expect(cubie.position.join(','), `seed ${seed} ${id}`).toBe(
          slotFaces(placed.slot)
            .map((face) => faceVectors[face])
            .reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]] as typeof a)
            .join(','),
        );
        expect(sameVector(up.normal, faceVectors[placed.facing]), `seed ${seed} ${id}`).toBe(true);
      }
    }
  });
});

describe('solving one edge from a full layout', () => {
  it('finds an answer for every edge of every layout', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const placement = randomPlacement(seed);
      for (const id of CROSS_EDGE_IDS) {
        const solution = solveFromPlacement(placement, id);
        expect(solution, `seed ${seed} ${id}`).not.toBeNull();
        const finished = applyCubeMoves(placementCube(placement), solution!.moves);
        expect(solvedEdge(finished, id), `seed ${seed} ${id}`).toBe(true);
      }
    }
  });

  it('never undoes an edge that was already finished', () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const placement = randomPlacement(seed);
      const alreadyDone = CROSS_EDGE_IDS.filter((id) => placedEdgeSolved(id, placement[id]));
      for (const id of CROSS_EDGE_IDS) {
        if (placedEdgeSolved(id, placement[id])) continue;
        const solution = solveFromPlacement(placement, id)!;
        const finished = applyCubeMoves(placementCube(placement), solution.moves);
        for (const kept of alreadyDone)
          expect(solvedEdge(finished, kept), `seed ${seed} solving ${id} kept ${kept}`).toBe(true);
      }
    }
  });

  it('walks a whole cross from any layout, one edge at a time', () => {
    // The real journey: solve an edge, re-read the cube, solve the next, until the cross is done.
    for (let seed = 1; seed <= 25; seed += 1) {
      let cube = placementCube(randomPlacement(seed));
      let guard = 0;
      while (!CROSS_EDGE_IDS.every((id) => solvedEdge(cube, id))) {
        expect((guard += 1), `seed ${seed} looped`).toBeLessThan(6);
        const placement = readPlacement(cube);
        const next = CROSS_EDGE_IDS.find((id) => !placedEdgeSolved(id, placement[id]))!;
        const solution = solveFromPlacement(placement, next);
        expect(solution, `seed ${seed} solving ${next}`).not.toBeNull();
        cube = applyCubeMoves(cube, solution!.moves);
      }
      expect(
        CROSS_EDGE_IDS.every((id) => solvedEdge(cube, id)),
        `seed ${seed}`,
      ).toBe(true);
    }
  });

  it('only ever uses plain face turns', () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const placement = randomPlacement(seed);
      for (const id of CROSS_EDGE_IDS)
        for (const move of solveFromPlacement(placement, id)!.moves)
          expect(move).toMatch(/^[UDFBLR](2|')?$/);
    }
  });
});

/** Reads a layout back off a cube, which is how the helper advances between edges. */
function readPlacement(cube: Cubie[]): CrossPlacement {
  const placement: CrossPlacement = {};
  for (const id of CROSS_EDGE_IDS) {
    const cubie = cube.find((entry) => entry.id === id)!;
    const up = cubie.stickers.find((sticker) => sticker.face === 'U')!;
    const slot = slots.find((candidate) =>
      sameVector(
        slotFaces(candidate)
          .map((face) => faceVectors[face])
          .reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]] as typeof a),
        cubie.position,
      ),
    )!;
    const facing = (Object.keys(faceVectors) as (keyof typeof faceVectors)[]).find((face) =>
      sameVector(up.normal, faceVectors[face]),
    )!;
    placement[id] = { slot, facing };
  }
  return placement;
}

describe('home slots', () => {
  it('names where each cross edge belongs', () => {
    expect(CROSS_EDGE_HOMES['0,1,1']).toBe('UF');
    expect(new Set(Object.values(CROSS_EDGE_HOMES)).size).toBe(4);
  });
});
