import { adjacentCubeColors, isCubeColor, type CubeColor } from '../lib/colors.ts';
import {
  applyCubeMoves,
  createCube,
  crossEdge,
  invertMoves,
  parseCubeMoves,
  crossProgress,
  turnCube,
  type CubeFace,
  type CubeMove,
  type Cubie,
} from '../lib/cubeGeometry.ts';

export const edgeLocations = {
  UF: 'top front',
  UR: 'top right',
  UB: 'top back',
  UL: 'top left',
  DF: 'bottom front',
  DR: 'bottom right',
  DB: 'bottom back',
  DL: 'bottom left',
  FR: 'front right',
  FL: 'front left',
  BR: 'back right',
  BL: 'back left',
} as const;
export type EdgeLocation = keyof typeof edgeLocations;
export const faceNames: Record<CubeFace, string> = {
  U: 'top',
  D: 'bottom',
  F: 'front',
  B: 'back',
  R: 'right',
  L: 'left',
};

// Legal last-edge examples: the other three cross edges start solved and finish solved.
// A target in UR/UB/UL cannot coexist with the correct edge solved in that same slot.
const examples = [
  ['DF-D', 'F2'],
  ['DF-F', "D R F' R'"],
  ['DR-D', "D' F2"],
  ['DR-R', "R F' R'"],
  ['DB-D', 'D2 F2'],
  ['DB-B', "R' D' R F'"],
  ['DL-D', 'D F2'],
  ['DL-L', "L' F L"],
  ['FR-R', "F'"],
  ['FR-F', "R' D' R F2"],
  ['FL-L', 'F'],
  ['FL-F', "L D L' F2"],
  ['BR-R', "R2 F' R2"],
  ['BR-B', "R D' R' F2"],
  ['BL-L', 'L2 F L2'],
  ['BL-B', "L' D L F2"],
  ['UF-U', ''],
  ['UF-F', "F2 D R F' R'"],
] as const;

export type CrossCaseId = (typeof examples)[number][0];
export const crossCases = examples.map(([id, algorithm]) => {
  const [location, primaryFace] = id.split('-') as [EdgeLocation, CubeFace];
  const moves = parseCubeMoves(algorithm);
  const exampleSetupMoves = invertMoves(moves);
  const cube = applyCubeMoves(createCube(), exampleSetupMoves);
  let frame = cube;
  const insertionIndex = Math.max(
    0,
    moves.findIndex((move) => {
      frame = turnCube(frame, move);
      return crossEdge(frame).solved;
    }),
  );
  return {
    id,
    location,
    primaryFace,
    moves,
    exampleSetupMoves,
    insertionIndex,
    alignmentMoves: moves.slice(0, insertionIndex),
    insertionMoves: moves.slice(insertionIndex),
    algorithm,
    layer: location.includes('D') ? 'bottom' : location.includes('U') ? 'top' : 'middle',
    cube,
  };
});
export type CrossCase = (typeof crossCases)[number];
// Preserve older saves by continuing at the corresponding extracted last-edge example.
const legacyCrossCases: Record<string, CrossCaseId> = {
  'UR-U': 'DR-D',
  'UR-R': 'FR-R',
  'UB-U': 'DB-D',
  'UB-B': 'DB-B',
  'UL-U': 'DL-D',
  'UL-L': 'FL-L',
};
export function getCrossCase(id: string): CrossCase {
  const currentId = Object.hasOwn(legacyCrossCases, id) ? legacyCrossCases[id] : id;
  const example = crossCases.find((entry) => entry.id === currentId);
  if (!example) throw new Error(`Unknown cross example: ${id}`);
  return example;
}
export interface CrossPreferences {
  primary: CubeColor;
  front: CubeColor;
  caseId: CrossCaseId;
  speed: 'slow' | 'normal';
  fullColours: boolean;
}
export function defaultCrossPreferences(): CrossPreferences {
  return { primary: 'white', front: 'green', caseId: 'DR-D', speed: 'slow', fullColours: false };
}
export function parseCrossPreferences(value: unknown): CrossPreferences {
  if (value === undefined) return defaultCrossPreferences();
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new Error('The saved cross lesson is invalid.');
  const saved = value as Record<string, unknown>;
  if (
    !isCubeColor(saved.primary) ||
    !isCubeColor(saved.front) ||
    !adjacentCubeColors(saved.primary).includes(saved.front) ||
    typeof saved.caseId !== 'string' ||
    (saved.speed !== 'slow' && saved.speed !== 'normal') ||
    typeof saved.fullColours !== 'boolean'
  )
    throw new Error('The saved cross lesson is invalid.');
  return {
    primary: saved.primary,
    front: saved.front,
    caseId: getCrossCase(saved.caseId).id,
    speed: saved.speed,
    fullColours: saved.fullColours,
  };
}
export function moveDescription(move: CubeMove): string {
  const face = faceNames[move[0] as CubeFace];
  return move.endsWith('2')
    ? `Turn the ${face} face halfway (180°).`
    : `Turn the ${face} face ${move.endsWith("'") ? 'anticlockwise' : 'clockwise'} a quarter turn (90°), looking straight at that face.`;
}
export function crossMoveExplanation(before: Cubie[], after: Cubie[], move: CubeMove) {
  const from = crossEdge(before),
    to = crossEdge(after);
  const restoring =
    crossProgress(after).matchedOtherEdges > crossProgress(before).matchedOtherEdges;
  const makingRoom =
    crossProgress(after).matchedOtherEdges < crossProgress(before).matchedOtherEdges;
  if (to.solved && !from.solved)
    return {
      title: 'Insert the edge',
      text: 'This turn brings both stickers into line with the top and front centres. Finish any remaining turns to restore the other cross edges.',
    };
  if (from.location === to.location && from.primaryFace === to.primaryFace)
    return {
      title: restoring ? 'Restore the side' : 'Make room on the side',
      text: restoring
        ? 'This turn puts a previously matched cross edge back where it belongs. The highlighted edge stays put.'
        : 'Temporarily turn a matched cross edge out of the way to make room for the insertion. The highlighted edge stays put, and a later turn restores the moved cross edge.',
    };
  if (from.location.includes('U') && !to.location.includes('U'))
    return {
      title: 'Take the edge out',
      text: 'Bring it out of the top layer so it can be aligned and inserted the correct way round.',
    };
  if (move[0] === 'D')
    return {
      title: 'Line it up underneath',
      text: `Move the edge from ${edgeLocations[from.location as EdgeLocation]} to ${edgeLocations[to.location as EdgeLocation]} without turning the top layer.`,
    };
  if (restoring)
    return {
      title: 'Restore the side and prepare the insertion',
      text: `Put the temporarily moved cross edge back while bringing the highlighted edge to ${edgeLocations[to.location as EdgeLocation]}. It is ready for the next insertion turn.`,
    };
  return {
    title: 'Bring the edge into position',
    text: `Move it from ${edgeLocations[from.location as EdgeLocation]} to ${edgeLocations[to.location as EdgeLocation]}. ${makingRoom ? 'This temporarily moves another matched cross edge; the remaining sequence restores it.' : 'Keep the same top and front grip; do not rotate the whole cube.'}`,
  };
}
