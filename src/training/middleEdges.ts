import { applyCubeMoves, createCube, invertMoves, parseCubeMoves } from '../lib/cubeGeometry.ts';
import { cubeOrientation } from '../lib/colors';
import type { CrossPreferences } from './cross';
import type { CubeLessonExample, CubeTeaching } from './cubeLesson';

export type MiddleEdgeTechniqueId = 'right' | 'left' | 'free';
export interface MiddleEdgePreferences {
  technique: MiddleEdgeTechniqueId;
}
export interface MiddleEdgeTechnique extends CubeTeaching {
  id: MiddleEdgeTechniqueId;
  recognition: string;
  idea: string;
  example: CubeLessonExample;
}
export const rightEdgeInsertion = parseCubeMoves("U R U' R' U' F' U F");
export const leftEdgeInsertion = parseCubeMoves("U' L' U L U F U' F'");

function example(
  id: string,
  algorithm: string,
  setupLength: number,
  targetId = '1,0,1',
): CubeLessonExample {
  const moves = parseCubeMoves(algorithm);
  const exampleSetupMoves = invertMoves(moves);
  return {
    id,
    targetId,
    location: 'middle-layer edge',
    moves,
    exampleSetupMoves,
    cube: applyCubeMoves(createCube(), exampleSetupMoves),
    insertionIndex: setupLength,
    alignmentMoves: moves.slice(0, setupLength),
    insertionMoves: moves.slice(setupLength),
  };
}
const rightInstructions = [
  'Move the edge away from its destination on the right.',
  'Open the right side; a first-layer corner moves temporarily.',
  'Bring the edge back towards the opening.',
  'Restore the right side; keep going to repair the first layer.',
  'Move the top layer to prepare the front restoration.',
  'Open the front side to bring the corner back.',
  'Line up the corner and edge with their slot.',
  'Restore the front: first layer repaired, edge inserted on the right.',
];
const leftInstructions = [
  'Move the edge away from its destination on the left.',
  'Open the left side; a first-layer corner moves temporarily.',
  'Bring the edge back towards the opening.',
  'Restore the left side; keep going to repair the first layer.',
  'Move the top layer to prepare the front restoration.',
  'Open the front side to bring the corner back.',
  'Line up the corner and edge with their slot.',
  'Restore the front: first layer repaired, edge inserted on the left.',
];
export const middleEdgeTechniques: MiddleEdgeTechnique[] = [
  {
    id: 'right',
    name: 'Insert to the right',
    recognition: 'Match the front sticker. The top sticker matches the right centre.',
    idea: 'Move it away to the left, then insert and restore the first layer.',
    setupLabel: '1. Match front',
    insertLabel: '2. Insert right',
    introduction:
      'First layer underneath. Use U to match the front sticker; the top colour belongs on the right.',
    instructions: [
      'Front sticker matched. The top sticker matches the right centre: use the right insertion.',
      ...rightInstructions,
    ],
    example: example('right', "U U R U' R' U' F' U F", 1),
  },
  {
    id: 'left',
    name: 'Insert to the left',
    recognition: 'Match the front sticker. The top sticker matches the left centre.',
    idea: 'The mirrored sequence: move it away to the right, then insert and restore.',
    setupLabel: '1. Match front',
    insertLabel: '2. Insert left',
    introduction:
      'First layer underneath. Use U′ to match the front sticker; the top colour belongs on the left.',
    instructions: [
      'Front sticker matched. The top sticker matches the left centre: use the left insertion.',
      ...leftInstructions,
    ],
    example: example('left', "U' U' L' U L U F U' F'", 1, '-1,0,1'),
  },
  {
    id: 'free',
    name: 'Free a stuck edge',
    recognition: 'An edge is flipped or in the wrong middle-layer slot.',
    idea: 'Insert a top edge into that slot to push it out. Match it, then reuse an insertion.',
    setupLabel: '1. Take out + align',
    insertLabel: '2. Insert right',
    setupSummary: 'Right insert → U2',
    insertSummary: 'Right insert again',
    introduction: 'First layer underneath. Push the flipped edge out with a right insertion.',
    instructions: [
      'Use the same right insertion to put a top edge into the bad slot.',
      'Open the right side: the outlined edge comes up to the top layer.',
      'Move it away from the opening.',
      'Restore the right side; finish the sequence before realigning.',
      'Continue the familiar insertion to restore the first layer.',
      'Open the front to bring the first-layer corner back.',
      'Line up the replacement edge and first-layer corner.',
      'Extraction finished. First layer restored; outlined edge is loose on top.',
      'Use U2 to match its front sticker. The top colour belongs on the right.',
      ...rightInstructions,
    ],
    example: example('free', "U R U' R' U' F' U F U2 U R U' R' U' F' U F", 9),
  },
];

// A wrong-slot edge cannot coexist with all three other middle edges solved.
// Here the front-left edge is displaced too; the other two stay solved.
export const wrongSlotEdgeLesson: CubeTeaching & { example: CubeLessonExample } = {
  name: 'Edge in the wrong slot',
  setupLabel: '1. Take out + align',
  insertLabel: '2. Insert right',
  setupSummary: 'Left insert → U2',
  insertSummary: 'Right insert',
  introduction:
    'The outlined edge belongs on the right but is stuck on the left. Use the left insertion to take it out.',
  instructions: [
    'Insert a top edge on the left to push the misplaced edge out.',
    'Open the left side and lift the outlined edge to the top.',
    'Move it away from the opening.',
    'Restore the left side; finish the sequence before realigning.',
    'Continue the familiar left insertion to repair the first layer.',
    'Open the front to bring the first-layer corner back.',
    'Line up the corner and replacement edge.',
    'First layer restored. The outlined edge is now loose on top.',
    'Use U2 to match its front sticker; its top colour belongs on the right.',
    ...rightInstructions,
  ],
  example: example('wrong-slot', "U' L' U L U F U' F' U2 U R U' R' U' F' U F", 9),
};
export function getMiddleEdgeTechnique(id: string): MiddleEdgeTechnique {
  const technique = middleEdgeTechniques.find((entry) => entry.id === id);
  if (!technique) throw new Error(`Unknown middle-edge technique: ${id}`);
  return technique;
}
export function defaultMiddleEdgePreferences(): MiddleEdgePreferences {
  return { technique: 'right' };
}
export function parseMiddleEdgePreferences(value: unknown): MiddleEdgePreferences {
  if (value === undefined) return defaultMiddleEdgePreferences();
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new Error('The saved middle-edge lesson is invalid.');
  const technique = (value as Record<string, unknown>).technique;
  if (typeof technique !== 'string') throw new Error('The saved middle-edge lesson is invalid.');
  return { technique: getMiddleEdgeTechnique(technique).id };
}
/** View/notation only: never overwrite the saved first-layer colour. */
export function middleEdgeViewPreferences(preferences: CrossPreferences): CrossPreferences {
  return { ...preferences, primary: cubeOrientation(preferences.primary, preferences.front).down };
}
