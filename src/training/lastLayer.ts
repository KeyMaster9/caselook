/**
 * The four last-layer steps of the beginner's method. The solved layers are held underneath from
 * the middle-edge step onwards, so every sequence here must leave the y = -1 and y = 0 slices
 * intact — except the corner twist, which deliberately disturbs them and repairs them by the end.
 */
import {
  applyCubeMoves,
  createCube,
  invertMoves,
  parseCubeMoves,
  type CubeMove,
} from '../lib/cubeGeometry.ts';
import { cubeOrientation } from '../lib/colors';
import type { CrossPreferences } from './cross';
import type { CubeLessonExample, CubeTeaching } from './cubeLesson';

/** Orients the last-layer edges. Dot → L-shape → bar → cross, the same six moves each time. */
export const LAST_CROSS_ALGORITHM = "F R U R' U' F'";
/** Swaps the front and right last-layer edges. Corner positions are scrambled, which is harmless
 *  here because the corners are positioned in the next step. */
export const EDGE_SWAP_ALGORITHM = "R U2 R' U' R U' R' U'";
/**
 * Cycles the front-left, back-left and back-right corners round, leaving the front-right corner
 * exactly where it is. Unlike the edge swap it moves no edges at all, so the step before it
 * survives untouched.
 */
export const CORNER_CYCLE_ALGORITHM = "L' U R U' L U R' U'";
/**
 * Corner orientation, in two halves. Each half on its own scrambles the top layer; run back to
 * back they cancel out, leaving the front-right and back-right corners turned in place in
 * opposite directions and everything else exactly as it was.
 */
export const CORNER_TWIST_ALGORITHM = "R U2 R' U' R U' R'";
export const CORNER_TWIST_MIRROR = "L' U2 L U L' U L";
export const CORNER_TWIST_PAIR = `${CORNER_TWIST_ALGORITHM} ${CORNER_TWIST_MIRROR}`;

/**
 * Builds a lesson example that finishes on a solved cube, by running the sequence backwards from
 * solved. The printed setup moves then genuinely recreate the position on a real cube.
 */
function example(
  id: string,
  algorithm: string,
  setupLength: number,
  targetId?: string,
  location = 'last layer',
): CubeLessonExample {
  return exampleFrom(
    id,
    invertMoves(parseCubeMoves(algorithm)),
    algorithm,
    setupLength,
    targetId,
    location,
  );
}

/**
 * Builds a lesson example from an explicit starting position. The cross cases need this because
 * one run of the algorithm only advances the shape — a dot becomes an L, not a solved cube.
 */
function exampleFrom(
  id: string,
  setupMoves: CubeMove[],
  algorithm: string,
  setupLength: number,
  targetId?: string,
  location = 'last layer',
): CubeLessonExample {
  const moves = parseCubeMoves(algorithm);
  return {
    id,
    targetId,
    location,
    moves,
    exampleSetupMoves: setupMoves,
    cube: applyCubeMoves(createCube(), setupMoves),
    insertionIndex: setupLength,
    alignmentMoves: moves.slice(0, setupLength),
    insertionMoves: moves.slice(setupLength),
  };
}

/** Reaching each cross shape from solved: the journey to the cross, run backwards. */
const toCross = {
  bar: LAST_CROSS_ALGORITHM,
  lShape: `U2 ${LAST_CROSS_ALGORITHM} ${LAST_CROSS_ALGORITHM}`,
  dot: `${LAST_CROSS_ALGORITHM} U2 ${LAST_CROSS_ALGORITHM} ${LAST_CROSS_ALGORITHM}`,
};
const startOf = (journey: string) => invertMoves(parseCubeMoves(journey));

const crossAlgorithmSteps = [
  'Open the front face upwards.',
  'Bring the right side up to hold the edge in place.',
  'Turn the top to tuck it away.',
  'Return the right side.',
  'Turn the top back.',
  'Close the front: the last-layer edges have flipped.',
];

export type LastCrossCaseId = 'dot' | 'l-shape' | 'bar';
export interface LastCrossCase extends CubeTeaching {
  id: LastCrossCaseId;
  recognition: string;
  idea: string;
  becomes: string;
  example: CubeLessonExample;
}

/**
 * Verified chain: a dot becomes an L, an L held at back-and-left becomes a bar, and a
 * left-to-right bar becomes the cross. Only the L needs a turn of the top first.
 */
export const lastCrossCases: LastCrossCase[] = [
  {
    id: 'dot',
    name: 'Dot',
    recognition: 'No last-layer edge shows its colour on top. Only the centre does.',
    idea: 'Apply the algorithm once from any angle. A dot always becomes an L-shape.',
    becomes: 'Becomes an L-shape',
    setupLabel: '1. Any angle',
    insertLabel: '2. Apply once',
    setupSummary: 'No turn needed',
    insertSummary: LAST_CROSS_ALGORITHM,
    introduction:
      'Solved layers underneath. Nothing but the centre shows on top, so the angle does not matter yet.',
    instructions: [...crossAlgorithmSteps],
    completion: 'The dot has become an L-shape. Learn the L-shape next to carry on.',
    example: exampleFrom('dot', startOf(toCross.dot), LAST_CROSS_ALGORITHM, 0),
  },
  {
    id: 'l-shape',
    name: 'L-shape (hook)',
    recognition: 'Two last-layer edges show on top and they meet at a corner.',
    idea: 'Turn the top until the L sits at the back and the left, then apply the algorithm.',
    becomes: 'Becomes a bar',
    setupLabel: '1. L to back + left',
    insertLabel: '2. Apply once',
    setupSummary: 'U2',
    insertSummary: LAST_CROSS_ALGORITHM,
    introduction:
      'Solved layers underneath. The two edges on top meet at a corner: turn the top so they point back and left.',
    instructions: [
      'Turn the top so the L-shape sits at the back and the left.',
      ...crossAlgorithmSteps,
    ],
    completion: 'The L-shape has become a bar. Learn the bar next to finish the cross.',
    example: exampleFrom('l-shape', startOf(toCross.lShape), `U2 ${LAST_CROSS_ALGORITHM}`, 1),
  },
  {
    id: 'bar',
    name: 'Bar (line)',
    recognition: 'Two last-layer edges show on top and they sit opposite each other.',
    idea: 'Turn the top until the bar lies left to right, then apply the algorithm once more.',
    becomes: 'Becomes the cross',
    setupLabel: '1. Bar left to right',
    insertLabel: '2. Apply once',
    setupSummary: 'Already lying flat',
    insertSummary: LAST_CROSS_ALGORITHM,
    introduction:
      'Solved layers underneath. The bar already lies from left to right, which is the angle this algorithm needs.',
    instructions: [...crossAlgorithmSteps],
    completion: 'The cross is finished. The top edges are not in their places yet: that is next.',
    example: exampleFrom('bar', startOf(toCross.bar), LAST_CROSS_ALGORITHM, 0),
  },
];

/** The whole journey in one playback: dot → L → bar → cross, three runs of the same algorithm. */
export const dotToCrossLesson: CubeTeaching & { example: CubeLessonExample } = {
  name: 'Dot to cross, in full',
  setupLabel: '1. Dot → L-shape',
  insertLabel: '2. L → bar → cross',
  setupSummary: 'Apply once',
  insertSummary: 'Turn the top, then twice more',
  introduction:
    'The worst case: a dot. The same six moves, three times over, with one turn of the top in the middle.',
  instructions: [
    ...crossAlgorithmSteps.map((text, index) =>
      index === 5 ? 'Close the front: the dot has become an L-shape.' : text,
    ),
    'Turn the top so the L-shape points back and left.',
    ...crossAlgorithmSteps.map((text, index) =>
      index === 5 ? 'Close the front: the L-shape has become a bar.' : text,
    ),
    ...crossAlgorithmSteps.map((text, index) =>
      index === 5 ? 'Close the front: the cross is finished.' : text,
    ),
  ],
  example: example(
    'dot-to-cross',
    `${LAST_CROSS_ALGORITHM} U2 ${LAST_CROSS_ALGORITHM} ${LAST_CROSS_ALGORITHM}`,
    6,
  ),
};

export function getLastCrossCase(id: string): LastCrossCase {
  const entry = lastCrossCases.find((item) => item.id === id);
  if (!entry) throw new Error(`Unknown last-layer cross case: ${id}`);
  return entry;
}

const edgeSwapSteps = [
  'Open the right side.',
  'Turn the top half way round.',
  'Close the right side.',
  'Turn the top back.',
  'Open the right side again.',
  'Turn the top back once more.',
  'Close the right side.',
  'One last turn of the top: the front and right edges have changed places.',
];

/** Positioning the last-layer edges. The cross survives; corner positions do not, by design. */
export const lastEdgeLesson: CubeTeaching & { example: CubeLessonExample } = {
  name: 'Swap two edges',
  setupLabel: '1. Bad pair to front + right',
  insertLabel: '2. Swap them',
  setupSummary: 'Turn the cube to aim',
  insertSummary: EDGE_SWAP_ALGORITHM,
  introduction:
    'Solved layers underneath, cross on top. This swaps the front edge with the right edge and leaves the other two alone.',
  instructions: [...edgeSwapSteps],
  example: example('edge-swap', EDGE_SWAP_ALGORITHM, 0),
};

/**
 * Each grip of the swap exchanges a neighbouring pair — front+right, right+back, back+left or
 * front+left — so a pair sitting opposite each other can never be swapped directly. Two opposite
 * edges right and two opposite edges wrong therefore always takes three runs, not one.
 */
const OPPOSITE_EDGE_SOLUTION = `${EDGE_SWAP_ALGORITHM} U ${EDGE_SWAP_ALGORITHM} U' ${EDGE_SWAP_ALGORITHM}`;

export const oppositeEdgeLesson: CubeTeaching & { example: CubeLessonExample } = {
  name: 'Two opposite edges to swap',
  setupLabel: '1. Any grip will do',
  insertLabel: '2. Swap once to break it up',
  setupSummary: 'No turn needed',
  insertSummary: EDGE_SWAP_ALGORITHM,
  introduction:
    'Solved layers underneath. The front and back edges are right; the left and right need to trade places, and they sit opposite each other.',
  instructions: [...edgeSwapSteps],
  completion:
    'The opposite pair is broken up. Read the top again and swap the neighbouring pair you now see — an opposite pair always takes three runs in total.',
  example: exampleFrom(
    'edge-opposite',
    invertMoves(parseCubeMoves(OPPOSITE_EDGE_SOLUTION)),
    EDGE_SWAP_ALGORITHM,
    0,
  ),
};

const cornerCycleSteps = [
  'Open the left side, which parks a corner out of the way.',
  'Turn the top across.',
  'Open the right side.',
  'Turn the top back.',
  'Close the left side.',
  'Turn the top across again.',
  'Close the right side.',
  'One last turn of the top: three corners have moved round, the front-right one never left.',
];

/** Positioning the last-layer corners. Every edge and both lower layers are left untouched. */
export const lastCornerLesson: CubeTeaching & { example: CubeLessonExample } = {
  name: 'Cycle three corners',
  setupLabel: '1. Correct corner to front-right',
  insertLabel: '2. Cycle the other three',
  setupSummary: 'Turn the cube to aim',
  insertSummary: CORNER_CYCLE_ALGORITHM,
  introduction:
    'Solved layers underneath. One corner is already in the right place: keep it at front-right and the other three move round it.',
  instructions: [...cornerCycleSteps],
  example: example('corner-cycle', CORNER_CYCLE_ALGORITHM, 0, '1,1,1'),
};

/**
 * Solving the case where nothing is in place: one run from any grip, regrip, then run again.
 * Written as U … U' because the lesson engine turns faces rather than rotating the whole cube;
 * on a real cube you turn the cube itself to put the placed corner at the front-right.
 */
const CORNER_REGRIP_SOLUTION = `${CORNER_CYCLE_ALGORITHM} U ${CORNER_CYCLE_ALGORITHM} U'`;

/**
 * Three of the twelve possible corner arrangements have no corner in its place at all: the two
 * diagonal pairs are swapped. One run of the cycle, from any grip, always rescues it by placing
 * exactly one corner — and then it is the ordinary case again.
 */
export const stuckCornerLesson: CubeTeaching & { example: CubeLessonExample } = {
  name: 'No corner in place',
  setupLabel: '1. Any grip will do',
  insertLabel: '2. Cycle once to break it',
  setupSummary: 'No turn needed',
  insertSummary: CORNER_CYCLE_ALGORITHM,
  introduction:
    'Solved layers underneath. Every corner is in the wrong place, so there is nothing to keep still: run the cycle from any grip.',
  instructions: [...cornerCycleSteps],
  completion:
    'One corner has landed in its place. Hold that corner at the front-right and run the cycle again to finish.',
  example: exampleFrom(
    'corner-stuck',
    invertMoves(parseCubeMoves(CORNER_REGRIP_SOLUTION)),
    CORNER_CYCLE_ALGORITHM,
    0,
    '1,1,1',
  ),
};

/**
 * Twisting the two right-hand corners. The right sequence and its mirror each scramble the top
 * on their own, but back to back they cancel: the only lasting change is that the front-right and
 * back-right corners turn in place, in opposite directions. Each half hands the lower layers back
 * solved, so unlike R′ D′ R D the learner is never left holding a broken cube between sequences.
 */
export const cornerTwistLesson: CubeTeaching & { example: CubeLessonExample } = {
  name: 'Twist two corners',
  setupLabel: '1. Right-hand sequence',
  insertLabel: '2. Mirror it on the left',
  setupSummary: CORNER_TWIST_ALGORITHM,
  insertSummary: CORNER_TWIST_MIRROR,
  introduction:
    'Solved layers underneath. The two corners on the right need turning: the right-hand sequence first, then its mirror.',
  instructions: [
    'Open the right side.',
    'Turn the top half way round.',
    'Close the right side.',
    'Turn the top back.',
    'Open the right side again.',
    'Turn the top back once more.',
    'Close the right side. The top looks wrong — the mirror puts it right.',
    'Open the left side.',
    'Turn the top half way round.',
    'Close the left side.',
    'Turn the top forward.',
    'Open the left side again.',
    'Turn the top forward once more.',
    'Close the left side: both right-hand corners are now facing up and nothing else moved.',
  ],
  example: example('corner-twist', CORNER_TWIST_PAIR, 7, '1,1,1'),
};

/** View/notation only: never overwrite the saved first-layer colour. */
export function lastLayerViewPreferences(preferences: CrossPreferences): CrossPreferences {
  return { ...preferences, primary: cubeOrientation(preferences.primary, preferences.front).down };
}

export interface LastLayerPreferences {
  crossCase: LastCrossCaseId;
}
export function defaultLastLayerPreferences(): LastLayerPreferences {
  return { crossCase: 'dot' };
}
export function parseLastLayerPreferences(value: unknown): LastLayerPreferences {
  if (value === undefined) return defaultLastLayerPreferences();
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new Error('The saved last-layer lesson is invalid.');
  const crossCase = (value as Record<string, unknown>).crossCase;
  if (typeof crossCase !== 'string') throw new Error('The saved last-layer lesson is invalid.');
  return { crossCase: getLastCrossCase(crossCase).id };
}
