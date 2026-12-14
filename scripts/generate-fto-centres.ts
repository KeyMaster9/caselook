import { writeFile } from 'node:fs/promises';
import { ftoGripPattern, getFtoGeometry } from '../src/lib/fto.ts';
import type { FtoMove } from '../src/training/fto.ts';

/**
 * Searches outwards from a solved pair of centres and writes every arrangement it can reach.
 *
 * Once white and green are parked, only six centre triangles are still in play, so there are
 * twenty ways the three top and three front triangles can sit — nineteen of them unsolved. A
 * curated gallery of shapes will always miss some; this finds all of them, together with the
 * shortest solution that touches nothing but the two centres being built.
 */

// The six working slots, in the order the front view reads them.
const SLOTS = [
  { ord: 22, face: 'U', spot: 'left' },
  { ord: 20, face: 'U', spot: 'tip' },
  { ord: 23, face: 'U', spot: 'right' },
  { ord: 0, face: 'F', spot: 'tip' },
  { ord: 14, face: 'F', spot: 'left' },
  { ord: 1, face: 'F', spot: 'right' },
] as const;

// Nothing else may move the parked centres, so the search only ever turns the top and right faces.
const MOVES: FtoMove[] = ['U', "U'", 'R', "R'", 'r', "r'"];

const geometry = await getFtoGeometry();
const solved = ftoGripPattern(geometry, 'centers');
const centres = geometry.stickers.filter((sticker) => sticker.orbit === 'CENTERS');
const homeFace = new Map(centres.map((sticker) => [sticker.ord, sticker.faceName]));
const parked = centres
  .map((sticker) => sticker.ord)
  .filter((ord) => ['BL', 'BR'].includes(homeFace.get(ord)!));

/** Which home face the piece sitting in each slot came from. */
const read = (pieces: readonly number[]) => pieces.map((piece) => homeFace.get(piece)!);
const goal = read(solved.patternData.CENTERS.pieces);

// Precompute how each move permutes the centre slots so the search is plain array work. A state
// is the list of home faces on show, which is all the shapes depend on.
const permutations = MOVES.map((move) => {
  const after = solved.applyMove(move).patternData.CENTERS.pieces;
  const before = solved.patternData.CENTERS.pieces;
  return after.map((piece) => before.indexOf(piece));
});

/** The home face carried by the pieces that belong on the top centre in this grip. */
const topColour = goal[SLOTS[0].ord];
const arrangementOf = (state: string[]) =>
  SLOTS.map(({ ord }) => (state[ord] === topColour ? 'U' : 'F')).join('');
const parkedIntact = (state: string[]) => parked.every((ord) => state[ord] === goal[ord]);

// Three of the six slots hold a top triangle, so there are twenty arrangements and one is solved.
const SOLVED = SLOTS.map(({ face }) => face).join('');
const TOTAL = 19;

const seen = new Set([goal.join('')]);
const shortest = new Map<string, FtoMove[]>();
let frontier = [{ state: goal, path: [] as FtoMove[] }];
for (let depth = 1; frontier.length && shortest.size < TOTAL; depth++) {
  const next: typeof frontier = [];
  for (const node of frontier) {
    for (const [index, move] of MOVES.entries()) {
      // Two turns of the same face in a row only ever reach a state one turn could.
      if (node.path.at(-1)?.[0] === move[0]) continue;
      const state = permutations[index].map((from) => node.state[from]);
      const key = state.join('');
      if (seen.has(key)) continue;
      seen.add(key);
      const path = [...node.path, move];
      const arrangement = arrangementOf(state);
      if (parkedIntact(state) && arrangement !== SOLVED && !shortest.has(arrangement))
        shortest.set(arrangement, path);
      next.push({ state, path });
    }
  }
  frontier = next;
  console.log(`depth ${depth}: ${seen.size} states searched, ${shortest.size} arrangements found`);
}

// The path leads away from solved, so its inverse is the solution.
const invert = (path: FtoMove[]) =>
  [...path].reverse().map((move) => (move.endsWith("'") ? move[0] : `${move}'`)) as FtoMove[];

const where = (index: number) =>
  SLOTS[index].spot === 'tip'
    ? 'the triangle nearest the tip'
    : `the ${SLOTS[index].spot} triangle`;

function describe(arrangement: string, algorithm: string) {
  const belongs = [...arrangement];
  const odd = (face: 'U' | 'F', matching: boolean) =>
    [...belongs.keys()].filter(
      (index) => SLOTS[index].face === face && (belongs[index] === face) === matching,
    );
  const settled = odd('U', true).length;
  if (settled === 0)
    return {
      name: 'All six swapped',
      recognition:
        'Every triangle is on the wrong centre: all three on U belong on F and all three on F ' +
        'belong on U. It is the only case here that needs eleven moves.',
    };
  const [u] = odd('U', settled === 1);
  const [f] = odd('F', settled === 1);
  const spots = `U ${SLOTS[u].spot}, F ${SLOTS[f].spot}`;
  return settled === 2
    ? {
        name: `One out · ${spots}`,
        recognition:
          `On U, ${where(u)} is the only foreign one, and on F it is ${where(f)}. Everything ` +
          `else on both centres already matches, so this is a ${algorithm.split(' ').length}-move fix.`,
      }
    : {
        name: `Two out · ${spots} stay`,
        recognition:
          `On U, ${where(u)} is the only one that already matches, and on F it is ${where(f)}. ` +
          'The other two triangles on each centre are foreign.',
      };
}

const cases = [...shortest]
  .map(([arrangement, path]) => {
    const algorithm = invert(path).join(' ');
    return { arrangement, algorithm, ...describe(arrangement, algorithm) };
  })
  .sort(
    (a, b) =>
      a.algorithm.split(' ').length - b.algorithm.split(' ').length ||
      a.arrangement.localeCompare(b.arrangement),
  );

const quote = (text: string) => `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const body = cases
  .map(
    ({ arrangement, name, algorithm, recognition }) => `  {
    arrangement: '${arrangement}',
    name: ${quote(name)},
    algorithm: "${algorithm}",
    recognition: ${quote(recognition)},
  },`,
  )
  .join('\n');

await writeFile(
  new URL('../src/training/ftoCentres.ts', import.meta.url),
  `// Generated by scripts/generate-fto-centres.ts — run \`npm run generate:fto\` to rebuild.
import type { FtoFace } from './fto.ts';

/**
 * The six centre triangles still in play once white and green are parked, in the order the front
 * view reads them. An arrangement is one character per slot in that order: U for a triangle that
 * belongs on the top centre, F for one that belongs on the front centre.
 */
export const ftoCentreSlots = [
${SLOTS.map(({ ord, face, spot }) => `  { ord: ${ord}, face: '${face}', spot: '${spot}' },`).join('\n')}
] as const satisfies readonly { ord: number; face: FtoFace; spot: 'left' | 'tip' | 'right' }[];

export const ftoSolvedCentres = '${SOLVED}';

export interface FtoCentreCase {
  /** One character per slot of {@link ftoCentreSlots}. */
  arrangement: string;
  name: string;
  algorithm: string;
  recognition: string;
}

/**
 * Every arrangement a learner can meet, shortest solution first. Each solution uses only U, R and
 * r, so the parked white and green centres and the two finished white triples all survive it.
 */
export const ftoCentreCases: readonly FtoCentreCase[] = [
${body}
];

export const findFtoCentreCase = (arrangement: string) =>
  ftoCentreCases.find((item) => item.arrangement === arrangement);
`,
);
console.log(`Generated ${cases.length} FTO last-two-centre cases.`);
