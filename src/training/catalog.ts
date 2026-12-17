import { cases as ollCases, groups as ollGroups, starterKnownIds } from '../data/sets/oll.ts';
import { cases as pllCases } from '../data/sets/pll.ts';
import { cases as f2lCases, groups as f2lGroups } from '../data/sets/f2l.ts';
import type { AlgorithmCase, AlgorithmSet, PuzzleDefinition } from './types.ts';
import { ftoPuzzle } from './fto.ts';
import { pyraminxPuzzle } from './pyraminx.ts';

export const puzzles: PuzzleDefinition[] = [
  {
    id: '333',
    name: '3×3',
    methods: [
      { id: 'cfop', name: 'CFOP', description: 'Cross, F2L, OLL, PLL' },
      {
        id: 'beginner',
        name: 'Beginner’s method',
        description: 'Learn a first solve, one layer at a time.',
      },
    ],
  },
  ftoPuzzle,
  pyraminxPuzzle,
];

export const algorithmSets: AlgorithmSet[] = [
  {
    id: '333-cfop-f2l',
    puzzleId: '333',
    methodId: 'cfop',
    name: 'F2L',
    description:
      'Pair an edge and corner in the front-right slot. Explore ten verified algorithms for each standard case.',
    trainerId: '333-f2l',
    cases: f2lCases,
    groups: f2lGroups,
    starterKnownIds: [],
    welcome:
      'Choose cases to drill, then open a case to pick an algorithm. F2L practice leaves the cross and the other three pairs solved.',
    setupHint: 'Start solved, or with both bottom layers solved',
    continuationHint:
      'Finish the front-right pair and return to the setup grip. You can apply the next scramble without solving the last layer.',
  },
  {
    id: '333-cfop-oll',
    puzzleId: '333',
    methodId: 'cfop',
    name: 'OLL',
    description: 'Orient the last layer. Recognise the pattern in your chosen top colour.',
    trainerId: '333-oll',
    cases: ollCases,
    groups: ollGroups,
    starterKnownIds,
    welcome:
      'The 7 cross cases and both T cases are selected to get you started. Use Add to case set or Remove from case set to choose what you want to drill. Learning progress is separate.',
    setupHint: 'Start solved, or after finishing OLL',
    continuationHint: 'Finished OLL? Apply the next scramble directly. No need to finish PLL.',
  },
  {
    id: '333-cfop-pll',
    puzzleId: '333',
    methodId: 'cfop',
    name: 'PLL',
    description: 'Permute the last layer. Read the side colours and finish the cube.',
    trainerId: '333-pll',
    cases: pllCases,
    groups: [
      'Edges only',
      'Corners only',
      'Adjacent corner swap',
      'Diagonal corner swap',
      'G perms',
    ],
    starterKnownIds: [],
    welcome:
      'Your PLL library is ready. Use Add to case set on the cases you want to drill, learnt or not. Mark as learnt tracks progress without changing your selection. Your OLL selection stays separate.',
    setupHint: 'Apply from a solved cube',
    continuationHint: 'Finish PLL and its final U adjustment before applying the next scramble.',
  },
];

export const DEFAULT_SET_ID = '333-cfop-oll';

export function getAlgorithmSet(id: string): AlgorithmSet {
  const set = algorithmSets.find((entry) => entry.id === id);
  if (!set) throw new Error(`Unknown algorithm set: ${id}`);
  return set;
}

export function findCase(set: AlgorithmSet, id: number): AlgorithmCase {
  const definition = set.cases.find((entry) => entry.id === id);
  if (!definition) throw new Error(`Unknown ${set.name} case: ${id}`);
  return definition;
}
