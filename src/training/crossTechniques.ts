import { getCrossCase, type CrossCase } from './cross.ts';
import type { CubeTeaching } from './cubeLesson';

export type CrossTechniqueId = 'matching' | 'adjacent' | 'free';
export type CrossTeaching = CubeTeaching;
export interface CrossTechnique extends CrossTeaching {
  id: CrossTechniqueId;
  recognition: string;
  idea: string;
  example: CrossCase;
}

function teachingExample(id: string, alignmentLength: number): CrossCase {
  const example = getCrossCase(id);
  // Teach the whole insertion as one reusable sequence, including its restoration turns.
  // For the adjacent insertion this is R F' R', not just the first turn that solves the edge.
  return {
    ...example,
    insertionIndex: alignmentLength,
    alignmentMoves: example.moves.slice(0, alignmentLength),
    insertionMoves: example.moves.slice(alignmentLength),
  };
}

export const crossTechniques: CrossTechnique[] = [
  {
    id: 'matching',
    name: 'Matching insertion',
    recognition: 'Cross-colour sticker faces down.',
    idea: 'Match the side colour to its centre, then turn that face twice.',
    setupLabel: '1. Match centres',
    insertLabel: '2. Insert',
    introduction: "Turn D' to match the side colour to the front centre. Then insert with F2.",
    instructions: [
      'Match the side sticker to the front centre. The edge is now lined up for F2.',
      'Turn the front face halfway to put both stickers against their matching centres.',
    ],
    example: teachingExample('DR-D', 1),
  },
  {
    id: 'adjacent',
    name: 'Adjacent insertion',
    recognition: 'Cross-colour sticker faces sideways.',
    idea: "Move it to bottom-right, then use R F' R' to insert and restore the side.",
    setupLabel: '1. Line up',
    insertLabel: '2. Insert + restore',
    introduction: "Turn D to put the cross-colour sticker on the right. Then use R F' R'.",
    instructions: [
      "The sticker now faces right at bottom-right. Use the full insertion: R F' R'.",
      'Lift the edge into the front-right slot. The moved cross edge returns at the end.',
      "Edge inserted. Finish R' to put the other cross edge back.",
      'Restore the right face so the other cross edge matches its centre again.',
    ],
    example: teachingExample('DF-F', 1),
  },
  {
    id: 'free',
    name: 'Free a stuck edge',
    recognition: 'Edge is trapped between two side faces.',
    idea: 'Take it down, restore the side, then reuse matching or adjacent insertion.',
    setupLabel: '1. Take out',
    insertLabel: '2. Matching insert',
    introduction: "Use R' D' R to take the edge down and restore the side. Then reuse F2.",
    instructions: [
      'Take the stuck edge down. The right cross edge moves temporarily.',
      'Move the loose edge away before putting the right side back.',
      'Side restored. The free edge now matches the front centre: reuse F2.',
      'Reuse the matching insertion to finish the cross.',
    ],
    example: teachingExample('FR-F', 3),
  },
];

export function getCrossTechnique(id: CrossTechniqueId): CrossTechnique {
  const technique = crossTechniques.find((entry) => entry.id === id);
  if (!technique) throw new Error(`Unknown cross technique: ${id}`);
  return technique;
}

/** Old position selections become the appropriate concept; the saved preferences stay valid. */
export function crossTechniqueForCase(id: string): CrossTechnique {
  const example = getCrossCase(id);
  return getCrossTechnique(
    example.layer !== 'bottom' ? 'free' : example.primaryFace === 'D' ? 'matching' : 'adjacent',
  );
}

// A top-edge problem is the same extraction idea, not a fourth insertion to memorise.
export const topEdgeRemoval = {
  name: 'Take a top edge down',
  setupLabel: '1. Take out',
  insertLabel: '2. Adjacent insert',
  introduction:
    'If the top-front edge is flipped, use F2 to take it down. Then reuse adjacent insertion.',
  instructions: [
    'The edge is out of the top. Line it up and reuse adjacent insertion.',
    "The cross-colour sticker now faces right. Reuse R F' R'.",
    'Lift the edge into the side slot; the moved cross edge is restored at the end.',
    "Edge inserted. Finish R' to restore the other cross edge.",
    'Restore the right face to finish the cross.',
  ],
  example: teachingExample('UF-F', 1),
} satisfies CrossTeaching & { example: CrossCase };
