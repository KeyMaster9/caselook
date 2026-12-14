import type { FtoStepId } from './fto.ts';

export const ftoGrips = {
  centers: {
    rotation: "Lv' Rv",
    instruction: 'White on BL, green on BR, orange on U, grey on F. The yellow side is R.',
  },
  triples: {
    rotation: 'T Lv',
    instruction: 'Yellow on U and white on D. Put purple on F, orange on R, and green on L.',
  },
} as const;

export type FtoGrip = keyof typeof ftoGrips;
export type FtoCaseStep = Exclude<FtoStepId, 'turns' | 'scramble'>;
export interface FtoCase {
  id: string;
  name: string;
  algorithm: string;
  recognition: string;
  checkpoint: string;
  /** For pairing lessons, the real next case is the goal, not a fully solved puzzle. */
  goalAlgorithm?: string;
}

export const colorOrderFix: FtoCase = {
  id: 'color-order',
  name: 'Both centres solid, sides wrong',
  algorithm: "R U' R' U r U R' U' R U r' U'",
  recognition:
    'The orange and grey hexagons are solid and their yellow edge stickers already point to R. Check the other side stickers: the blue, red and purple edge stickers do not match their side faces. If the yellow edge is not lined up yet, check ordinary alignment before using this fix.',
  checkpoint:
    'Check both solid hexagons again. Yellow still points to R, and the blue, red and purple side stickers now match. White, green and the first two white triples are restored.',
};

export const ftoCenterParityCases = [
  {
    ...colorOrderFix,
    name: 'Orange and grey both swapped',
    recognition:
      'Orange/blue and orange/purple are in each other’s slots, and grey/blue and grey/red are also exchanged. Check the front and rear views. The yellow edges on R and the green edge order are already right.',
  },
  {
    id: 'orange-green-swap',
    name: 'Orange swapped, grey correct',
    algorithm: `r' ${colorOrderFix.algorithm} r`,
    recognition:
      'The orange/blue and orange/purple edges are exchanged, but both grey side colours match. Check behind: this example only matches if green/purple and green/red are also exchanged. The opening r′ sets up the same double swap; the final r undoes that setup.',
    checkpoint:
      'The orange and green edge pairs now match their side colours. Grey, yellow alignment and the first two white triples are restored.',
  },
] satisfies FtoCase[];

// The opening pair of moves in the wide cases moves only the R middle slice.
// Each worked shape is the inverse of its own algorithm in the illustrated grip.
const shapes: readonly [string, string, string][] = [
  [
    'Insert with U',
    "R U R'",
    'Open the gap with R, bring the pieces across with U, then restore R.',
  ],
  [
    'Insert with U′',
    "R U' R'",
    'Use the other direction of the same insertion. Match both faces before turning.',
  ],
  [
    'False insertion',
    "U R U' R' U' R U R'",
    'An ordinary insert would split the group. Set it up with the first four turns, then insert.',
  ],
  [
    'Wide insert with U',
    "r R' U R r'",
    'Open only the middle slice with r R′. Transfer the group with U, then close the slice.',
  ],
  [
    'Wide insert with U′',
    "r R' U' R r'",
    'Same middle-slice opening, opposite transfer direction.',
  ],
  [
    'Split group A',
    "r R' U R U R' U' R r'",
    'Open the middle slice, change the shape with R U R′, then insert and close.',
  ],
  ['Split group B', "r R' U' R U' R' U R r'", 'A related split shape with the U turns reversed.'],
  [
    'Offset group A',
    "r R' U R U' R' U' R r'",
    'The small group is offset. Bring it into line before bringing the open slice back.',
  ],
  [
    'Offset group B',
    "r R' U' R U R' U R r'",
    'Use this when the offset is on the other side of the illustrated gap.',
  ],
  [
    'Two loose triangles',
    "r R' U R U R' U R r'",
    'Match the loose triangles and edge positions, not just the number of stickers of each colour.',
  ],
  [
    'Alternating shape',
    "r R' U' R U R' U' R r'",
    'The front stickers alternate. The middle-slice opening gives you room to rearrange them.',
  ],
  [
    'Two blocks',
    "r R' U R U' R' U R r'",
    'Match the two blocks on F and the three stickers of the target colour on U.',
  ],
  [
    'Separated blocks',
    "r R' U R U' R' U R U' R' U' R r'",
    'Rearrange the separated blocks first; the last R r′ restores the parked centre.',
  ],
  [
    'One triangle out A',
    "r R' U' R U R' U R U' R' U R r'",
    'The edge colours can already look right. Match which triangle is out of place.',
  ],
  [
    'One triangle out B',
    "r R' U' R U' R' U R U R' U' R r'",
    'Check the other single-triangle layout before choosing the algorithm.',
  ],
];

const sledge = "R' L R L'";
const hedge = "R B' R' B";
const bottomInsert = "D L R L' R' D'";
const bottomPair = `U ${sledge} U'`;
const topPair = `U ${hedge} U'`;
const triangleCycle = "L B b L B' L' b' B L B L' B L'";
const triangleCycleBack = "L B' L B' L' B' b L B L' b' B' L'";

export const ftoCases: Record<FtoCaseStep, readonly FtoCase[]> = {
  parity: [colorOrderFix],
  shapes: shapes.map(([name, algorithm, recognition], index) => ({
    id: `shape-${index + 1}`,
    name,
    algorithm,
    recognition,
    checkpoint:
      'Both hexagons are complete. Check the edge sides, too: a solid-looking face can still have the wrong colour order.',
  })),
  bottom: [
    {
      id: 'build',
      name: 'Build the last white triple',
      algorithm: bottomPair,
      goalAlgorithm: `${bottomInsert} ${topPair} ${sledge}`,
      recognition:
        'Find the outlined white corner and its two matching triangles. U makes the first match. The sledge (R′ L R L′) moves that pair together. U′ brings in the second triangle.',
      checkpoint:
        'The white corner now has both side triangles attached. Continue with Insert the completed triple; it starts from this exact state.',
    },
    {
      id: 'insert',
      name: 'Insert the completed triple',
      algorithm: bottomInsert,
      goalAlgorithm: topPair + ' ' + sledge,
      recognition:
        'Bring the bottom gap to the working position with D. L R L′ R′ inserts the whole triple, and D′ restores the bottom.',
      checkpoint:
        'All three white triples and the four centres are in place. The three yellow triples are next.',
    },
  ],
  pairs: [
    {
      id: 'pair-hedge',
      name: 'Make three pairs with a hedge',
      algorithm: topPair,
      goalAlgorithm: sledge,
      recognition:
        'Pair the yellow sticker on each corner with a yellow triangle. U makes a match, the hedge (R B′ R′ B) moves it onto U, and U′ makes the remaining matches. Side triangle colours can wait.',
      checkpoint:
        'All three corners have their yellow triangle. This example leads to the Sledge case under Place the yellow corners.',
    },
    {
      id: 'pair-sledge',
      name: 'Make three pairs with a sledge',
      algorithm: `U' ${sledge} U`,
      goalAlgorithm: hedge,
      recognition:
        'In this layout start with U′. The sledge (R′ L R L′) keeps the newly made pair together while you move it, then U completes the other pairs.',
      checkpoint:
        'The yellow pairings are made, but two corners still need to turn. This example leads to the Hedge case.',
    },
  ],
  corners: [
    {
      id: 'sledge',
      name: 'Sledge · cycle with flips',
      algorithm: sledge,
      recognition:
        'Two corners are turned over and the front corner belongs in the back-left slot.',
      checkpoint: 'All three yellow corners are placed. Check the side triangles next.',
    },
    {
      id: 'hedge',
      name: 'Hedge · opposite cycle with flips',
      algorithm: hedge,
      recognition:
        'Two corners are turned over, but the front corner belongs in the back-right slot.',
      checkpoint: 'All three yellow corners are placed. Check the side triangles next.',
    },
    {
      id: 'double-flip',
      name: 'Two corners flipped in place',
      algorithm: `${hedge} ${sledge}`,
      recognition:
        'The corners belong in their current slots. Only the two back corners are turned over.',
      checkpoint: 'Both flipped corners are upright; the bottom and centres are still solved.',
    },
    {
      id: 'corner-cycle-a',
      name: 'Upright corners · front to back-left',
      algorithm: `L R' L' R ${hedge}`,
      recognition: 'All yellow corner stickers face U. The front corner belongs at the back-left.',
      checkpoint: 'The three corners have cycled into their home slots.',
    },
    {
      id: 'corner-cycle-b',
      name: 'Upright corners · front to back-right',
      algorithm: `B' R B R' ${sledge}`,
      recognition: 'All yellow corner stickers face U. The front corner belongs at the back-right.',
      checkpoint: 'The three corners have cycled into their home slots.',
    },
  ],
  triangles: [
    {
      id: 'swap',
      name: 'Two side triangles exchanged',
      algorithm: "F D R D' R' D' d R D R' d' F'",
      recognition:
        'In the reference grip the front and back-right side triangles look swapped; the back-left one matches. The F at the start is the setup turn; F′ at the end undoes it.',
      checkpoint:
        'All eight faces match. The apparent swap cycles a third triangle of the same colour, so it is legal.',
    },
    {
      id: 'cycle-a',
      name: 'Three triangles · front to back-right',
      algorithm: triangleCycle,
      recognition:
        'None of the three triangles match. The triangle currently on F belongs on BR. Start with L B to set up the cycle.',
      checkpoint: 'All eight faces match. The last two turns undo the setup.',
    },
    {
      id: 'cycle-b',
      name: 'Three triangles · front to back-left',
      algorithm: triangleCycleBack,
      recognition:
        'None match, and the triangle on F belongs on BL instead. This is the inverse of the other cycle.',
      checkpoint: 'All eight faces match. The last two turns undo the setup.',
    },
  ],
};

export const getFtoGrip = (step: FtoCaseStep): FtoGrip =>
  step === 'parity' || step === 'shapes' ? 'centers' : 'triples';
