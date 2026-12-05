/**
 * Works out what to do with the cross edge a learner is actually stuck on, rather than making
 * them match their cube against a list of eighteen worked examples.
 *
 * The search runs over the four cross edges only. Everything below them is still being built, so
 * it does not matter what happens to it; what does matter is that edges already in place stay
 * there. Twelve slots and two orientations per edge keeps the whole space small enough to walk
 * breadth-first, so the answer is always the shortest one that exists.
 */
import {
  createCube,
  faceVectors,
  sameVector,
  turnCube,
  vectorFace,
  CROSS_EDGE_ID,
  CROSS_EDGE_IDS,
  type CubeFace,
  type CubeMove,
  type Cubie,
  type Vector3,
} from '../lib/cubeGeometry.ts';
import { edgeLocations, type EdgeLocation } from './cross.ts';

/** Every face turn a beginner knows, which is all this search is allowed to use. */
const MOVES: CubeMove[] = (['U', 'D', 'F', 'B', 'L', 'R'] as CubeFace[]).flatMap((face) => [
  face as CubeMove,
  `${face}'` as CubeMove,
  `${face}2` as CubeMove,
]);

/** The two or three faces an edge slot touches, in the order the slot name spells them. */
export function slotFaces(location: EdgeLocation): CubeFace[] {
  return location.split('') as CubeFace[];
}

export function slotPosition(location: EdgeLocation): Vector3 {
  const [a, b] = slotFaces(location).map((face) => faceVectors[face]);
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]] as Vector3;
}

/** Which slot a position sits in, named the way edgeLocations spells it. */
export function positionSlot(position: Vector3): EdgeLocation {
  const found = (Object.keys(edgeLocations) as EdgeLocation[]).find((location) =>
    sameVector(slotPosition(location), position),
  );
  if (!found) throw new Error('That is not an edge slot.');
  return found;
}

/** Where a learner says their edge is, and which other cross edges they have already finished. */
export interface CrossSituation {
  /** The slot the cross edge they are stuck on currently sits in. */
  slot: EdgeLocation;
  /** The face its cross-colour sticker points at. Must be one of that slot's own faces. */
  facing: CubeFace;
  /** Cross edges already solved, by cubie id, which the answer is not allowed to disturb. */
  solved: string[];
}

export const OTHER_CROSS_EDGE_IDS = CROSS_EDGE_IDS.filter((id) => id !== CROSS_EDGE_ID);

/**
 * A cross edge sitting in another cross edge's home slot has pushed that one out, so the learner
 * cannot also have finished it. Returns the displaced edge's id, if there is one.
 */
export function displacedCrossEdge(slot: EdgeLocation): string | null {
  const position = slotPosition(slot).join(',');
  return position !== CROSS_EDGE_ID && CROSS_EDGE_IDS.includes(position) ? position : null;
}

/** Builds a cube showing the learner's situation: their edge where they say, the finished ones home. */
export function situationCube(situation: CrossSituation): Cubie[] {
  const faces = slotFaces(situation.slot);
  if (!faces.includes(situation.facing))
    throw new Error(`A ${situation.slot} edge has no sticker facing ${situation.facing}.`);
  const position = slotPosition(situation.slot);
  const other = faces.find((face) => face !== situation.facing)!;
  // Swap the target with whatever lives in that slot, so every slot stays occupied. A cube with a
  // hole in it is not just wrong, it breaks anything that looks pieces up by where they are.
  const occupant = position.join(',');
  return createCube().map((cubie) => {
    if (cubie.id === CROSS_EDGE_ID)
      // The cross-colour sticker is the one that belongs on U; its partner takes the other face.
      return {
        ...cubie,
        position,
        stickers: cubie.stickers.map((sticker) => ({
          ...sticker,
          normal: faceVectors[sticker.face === 'U' ? situation.facing : other],
        })),
      };
    if (cubie.id === occupant) return { ...cubie, position: slotPosition('UF' as EdgeLocation) };
    return cubie;
  });
}

const edgeSolved = (cubie: Cubie) =>
  cubie.position.join(',') === cubie.id &&
  cubie.stickers.every((sticker) => sameVector(sticker.normal, faceVectors[sticker.face]));

function stateKey(cube: Cubie[]): string {
  return CROSS_EDGE_IDS.map((id) => {
    const cubie = cube.find((entry) => entry.id === id)!;
    const up = cubie.stickers.find((sticker) => sticker.face === 'U')!;
    return `${cubie.position.join('')}:${vectorFace(up.normal)}`;
  }).join('|');
}

export interface CrossSolution {
  moves: CubeMove[];
  cube: Cubie[];
  /** True when the edge was already in place and facing the right way. */
  alreadySolved: boolean;
  /**
   * A cross edge the learner ticked as finished that cannot be, because the edge they are stuck
   * on is sitting in its slot. The answer stops protecting it and says so.
   */
  displaced: string | null;
}

/**
 * The shortest sequence that solves the learner's edge while leaving the ones they have already
 * done exactly where they are. Returns null only if no sequence up to the depth limit exists,
 * which cannot happen for a legal cross position.
 */
export function solveCrossEdge(situation: CrossSituation, maxDepth = 8): CrossSolution | null {
  const start = situationCube(situation);
  const pushedOut = displacedCrossEdge(situation.slot);
  const displaced = pushedOut && situation.solved.includes(pushedOut) ? pushedOut : null;
  const keep = situation.solved.filter((id) => id !== CROSS_EDGE_ID && id !== pushedOut);
  const done = (cube: Cubie[]) =>
    edgeSolved(cube.find((entry) => entry.id === CROSS_EDGE_ID)!) &&
    keep.every((id) => edgeSolved(cube.find((entry) => entry.id === id)!));
  if (done(start)) return { moves: [], cube: start, alreadySolved: true, displaced };

  const seen = new Set([stateKey(start)]);
  let frontier: { cube: Cubie[]; moves: CubeMove[] }[] = [{ cube: start, moves: [] }];
  for (let depth = 1; depth <= maxDepth; depth += 1) {
    const next: typeof frontier = [];
    for (const entry of frontier) {
      for (const move of MOVES) {
        // Two turns of the same face in a row are always expressible as one.
        if (entry.moves.length && entry.moves[entry.moves.length - 1][0] === move[0]) continue;
        const cube = turnCube(entry.cube, move);
        const key = stateKey(cube);
        if (seen.has(key)) continue;
        const moves = [...entry.moves, move];
        if (done(cube)) return { moves, cube: start, alreadySolved: false, displaced };
        seen.add(key);
        next.push({ cube, moves });
      }
    }
    frontier = next;
    if (!frontier.length) break;
  }
  return null;
}

/** Every slot and facing a cross edge can legally be in, for building the picker. */
export function crossEdgePlacements(): { slot: EdgeLocation; facing: CubeFace }[] {
  return (Object.keys(edgeLocations) as EdgeLocation[]).flatMap((slot) =>
    slotFaces(slot).map((facing) => ({ slot, facing })),
  );
}
