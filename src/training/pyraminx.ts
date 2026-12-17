export const pyraminxPuzzle = {
  id: 'pyram',
  name: 'Pyraminx',
  methods: [{ id: 'l4e', name: 'L4E', description: 'Build a V, then solve the last four edges.' }],
};

export const pyraminxSteps = [
  {
    id: 'five',
    name: 'Five beginner finishes',
    summary: 'Finish the bottom first, then solve the last three edges.',
  },
  { id: 'v', name: 'Build the V', summary: 'Align the centres and place two bottom edges.' },
  {
    id: 'full',
    name: 'Full L4E · 35 cases',
    summary: 'Solve the last four edges in one algorithm.',
  },
] as const;
export type PyraminxStep = (typeof pyraminxSteps)[number]['id'];
export const pyraminxColours = ['green', 'yellow', 'red', 'blue'] as const;
export type PyraminxColour = (typeof pyraminxColours)[number];

// Case names and move sequences: Cubology's L4E sheet / SpeedCubeDB. Diagrams and setups are local.
export const pyraminxGroups = {
  beginner: 'Bottom edge solved',
  top: 'One top edge solved',
  flips: 'Flipped edges',
  polish: 'Polish flip',
  separated: 'Separated bar',
  connected: 'Connected bar',
  none: 'No bar',
};
type CaseGroup = keyof typeof pyraminxGroups;
type PyraminxCase = { id: string; name: string; group: CaseGroup; algorithm: string; tip?: string };
const cases: readonly [string, CaseGroup, string, string?][] = [
  [
    'Sune',
    'beginner',
    "R U R' U R U R'",
    'A trial U′ lines up all three edges. Undo it before the algorithm.',
  ],
  [
    'Antisune',
    'beginner',
    "R U' R' U' R U' R'",
    'A trial U lines up all three edges. Undo it before the algorithm.',
  ],
  [
    'Two flips',
    'beginner',
    "R' L R L' U L' U' L",
    'All three edges are in their own slots. Hold the only unflipped edge at the back.',
  ],
  [
    'Right bars',
    'beginner',
    "L U R U' R' L'",
    'Test U. Hold the one matching edge at the top right during the test, then undo U before the algorithm.',
  ],
  [
    'Left bars',
    'beginner',
    "R' U' L' U L R",
    'Test U′. Hold the one matching edge at the top left during the test, then undo U′ before the algorithm.',
  ],
  ['Sledge', 'top', "R' L R L'"],
  ['Hedge', 'top', "L R' L' R"],
  ['Righty', 'top', "R U' R'"],
  ['Lefty', 'top', "L' U L"],
  ['Sexy', 'top', "U' R U R'"],
  ['Left Sexy', 'top', "U L' U' L"],
  ['Clockwise', 'top', "L R' L' R' U' R'"],
  ['Counterclockwise', 'top', "R' L R L U L"],
  ['DR Flip', 'flips', "L' U L U' R U' R'"],
  ['4 Flip', 'flips', "L' U L R U' R' L' U L R U' R'"],
  ['Right Polish Flip', 'polish', "R U' R' L' U' L"],
  ['Left Polish Flip', 'polish', "L' U L R U R'"],
  ['SUS', 'polish', "R' L R L' U' R' L R L'"],
  ['Anti SUS', 'polish', "L R' L' R U L R' L' R"],
  ['Good Niky', 'separated', "R U' R' L' U L"],
  ['Good Sochi', 'separated', "L' U L R U' R'"],
  ['Super Sledge', 'separated', "R U' R L R L'"],
  ['Super Hedge', 'separated', "U R' L R L U' L"],
  ['Bad Niky', 'separated', "R U' R' U' L' U L"],
  ['Bad Sochi', 'separated', "L' U L U R U' R'"],
  ['Right Spam', 'connected', "R U R' U R' L R L'"],
  ['Left Spam', 'connected', "L' U' L U' L R' L' R"],
  ['Bad Sledge', 'connected', "L R' L' R U' R U' R'"],
  ['Bad Hedge', 'connected', "U R' L R L' U L' U L"],
  ['Bad Sexy', 'none', "L' U' L U' R U' R'"],
  ['Bad Ugly', 'none', "R U R' U L' U L"],
  ['Bad Righty', 'none', "L' U L U' R U R'"],
  ['Bad Lefty', 'none', "R U' R' U L' U' L"],
  ['Double Sexy', 'none', "R U' R' U' R U R'"],
  ['Double Ugly', 'none', "L' U L U L' U' L"],
];

export const pyraminxCases: readonly PyraminxCase[] = cases.map(
  ([name, group, algorithm, tip]) => ({
    id: name.toLowerCase().replaceAll(' ', '-'),
    name,
    group,
    algorithm,
    tip,
  }),
);

export const pyraminxVCases: readonly PyraminxCase[] = [
  {
    id: 'insert-right',
    name: 'Insert from the right',
    group: 'top',
    algorithm: "R' L R L'",
    tip: 'Hold the target slot at the front. Turn U until the bottom-colour sticker faces you on the top-right edge.',
  },
  {
    id: 'insert-left',
    name: 'Insert from the left',
    group: 'top',
    algorithm: "L R' L' R",
    tip: 'Same grip. This time the bottom-colour sticker faces you on the top-left edge.',
  },
];

export interface PyraminxState {
  active: boolean;
  step: PyraminxStep;
  colour: PyraminxColour;
  caseId: string;
  known: string[];
}

const caseIds = new Set(pyraminxCases.map(({ id }) => id));

export function parsePyraminxState(value: unknown): PyraminxState {
  const data = value && typeof value === 'object' ? (value as Partial<PyraminxState>) : {};
  return {
    active: data.active === true,
    step: pyraminxSteps.find((step) => step.id === data.step)?.id ?? 'five',
    colour: pyraminxColours.find((colour) => colour === data.colour) ?? 'green',
    caseId: typeof data.caseId === 'string' && caseIds.has(data.caseId) ? data.caseId : 'sune',
    known: Array.isArray(data.known)
      ? [...new Set(data.known.filter((id) => caseIds.has(id)))]
      : [],
  };
}
