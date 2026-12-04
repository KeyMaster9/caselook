import { applyCubeMoves, createCube, invertMoves, parseCubeMoves } from '../lib/cubeGeometry.ts';
import type { CubeLessonExample, CubeTeaching } from './cubeLesson';

export type CornerTechniqueId = 'right' | 'front' | 'underneath' | 'free';
export interface CornerPreferences {
  technique: CornerTechniqueId;
}
export interface CornerTechnique extends CubeTeaching {
  id: CornerTechniqueId;
  recognition: string;
  idea: string;
  example: CubeLessonExample;
}

function example(id: string, algorithm: string, setupLength: number): CubeLessonExample {
  const moves = parseCubeMoves(algorithm);
  const exampleSetupMoves = invertMoves(moves);
  return {
    id,
    location: 'front-right corner',
    moves,
    exampleSetupMoves,
    cube: applyCubeMoves(createCube(), exampleSetupMoves),
    insertionIndex: setupLength,
    alignmentMoves: moves.slice(0, setupLength),
    insertionMoves: moves.slice(setupLength),
  };
}

export const cornerTechniques: CornerTechnique[] = [
  {
    id: 'right',
    name: 'Right-side insertion',
    recognition: 'First-layer sticker faces right once lined up.',
    idea: "Line up the three colours, then use R' D' R to insert and restore.",
    setupLabel: '1. Match the slot',
    insertLabel: '2. Right insert',
    introduction: "Use D' to bring the corner below its matching slot. Then use R' D' R.",
    instructions: [
      "Corner lined up below the matching three centres. Insert with R' D' R.",
      'Open the right side, moving its cross edge temporarily.',
      'Bring the corner back underneath the opening.',
      'Lift the corner into place and restore the right side.',
    ],
    example: example('right', "D' R' D' R", 1),
  },
  {
    id: 'front',
    name: 'Front-side insertion',
    recognition: 'First-layer sticker faces front once lined up.',
    idea: "The mirrored idea: line it up, then use F D F' to insert and restore.",
    setupLabel: '1. Match the slot',
    insertLabel: '2. Front insert',
    introduction: "Use D to bring the corner below its matching slot. Then use F D F'.",
    instructions: [
      "Corner lined up below the matching three centres. Insert with F D F'.",
      'Open the front side, moving its cross edge temporarily.',
      'Bring the corner back underneath the opening.',
      'Lift the corner into place and restore the front side.',
    ],
    example: example('front', "D F D F'", 1),
  },
  {
    id: 'underneath',
    name: 'Colour underneath',
    recognition: 'First-layer sticker points down, away from the solved face.',
    idea: 'Turn the corner sideways, then reuse right-side insertion.',
    setupLabel: '1. Turn sideways',
    insertLabel: '2. Right insert',
    introduction: "Use R' D2 R D to turn it sideways. Then reuse right-side insertion.",
    instructions: [
      'Open the right side and take the corner away from its slot.',
      'Move the bottom layer halfway so the corner clears the opening.',
      'Restore the right side; the solved cross edge and corner return.',
      "Bring the corner back underneath. Its sticker now faces right: reuse R' D' R.",
      'Open the right side for the same right-side insertion.',
      'Bring the corner back underneath the opening.',
      'Lift the corner in and restore the right side.',
    ],
    example: example('underneath', "R' D2 R D R' D' R", 4),
  },
  {
    id: 'free',
    name: 'Free a stuck corner',
    recognition: 'A top corner is twisted or in the wrong slot.',
    idea: 'Take it down, restore the side, then reuse the appropriate insertion.',
    setupLabel: '1. Take out',
    insertLabel: '2. Front insert',
    introduction: "Use R' D R to take the bad corner down. This example then reuses F D F'.",
    instructions: [
      'Take the bad corner down, opening the right side temporarily.',
      'Move it clear of the opening before restoring the side.',
      "Side restored. Its sticker faces front: reuse F D F'.",
      'Open the front side for the same front-side insertion.',
      'Bring the corner back underneath the opening.',
      'Lift it into place and restore the front side.',
    ],
    example: example('free', "R' D R F D F'", 3),
  },
];

export function getCornerTechnique(id: string): CornerTechnique {
  const technique = cornerTechniques.find((entry) => entry.id === id);
  if (!technique) throw new Error(`Unknown corner technique: ${id}`);
  return technique;
}
export function defaultCornerPreferences(): CornerPreferences {
  return { technique: 'right' };
}
export function parseCornerPreferences(value: unknown): CornerPreferences {
  if (value === undefined) return defaultCornerPreferences();
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    throw new Error('The saved corner lesson is invalid.');
  const technique = (value as Record<string, unknown>).technique;
  if (typeof technique !== 'string') throw new Error('The saved corner lesson is invalid.');
  return { technique: getCornerTechnique(technique).id };
}
