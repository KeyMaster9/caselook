export const ftoFaces = ['U', 'R', 'F', 'L', 'B', 'BL', 'D', 'BR'] as const;
export type FtoFace = (typeof ftoFaces)[number];
type FtoLayer = FtoFace | Lowercase<FtoFace>;
export type FtoMove = FtoLayer | `${FtoLayer}'`;

export const ftoSteps = [
  {
    id: 'parity',
    name: 'Orange / grey colour-order fix',
    summary: 'Both centres look finished, but the edge sides disagree.',
  },
  {
    id: 'shapes',
    name: 'Last two centre shapes',
    summary: 'Keep white and green parked while finishing orange and grey together.',
  },
  {
    id: 'bottom',
    name: 'Last white triple',
    summary: 'Build the last triple and insert it into the bottom gap.',
  },
  {
    id: 'pairs',
    name: 'Make the three yellow pairs',
    summary: 'Match yellow triangles to the three remaining corners.',
  },
  {
    id: 'corners',
    name: 'Place the yellow corners',
    summary: 'Use a sledge, hedge or cycle to orient and place the three corners.',
  },
  {
    id: 'triangles',
    name: 'Final three triangle cases',
    summary: 'Fix an apparent swap or either direction of a three-cycle.',
  },
  {
    id: 'turns',
    name: 'Grip and turns',
    summary: 'Learn which face to turn and in which direction.',
  },
  {
    id: 'scramble',
    name: 'Scramble practice',
    summary: 'Generate a fresh FTO scramble and step through the turns.',
  },
] as const;
export type FtoStepId = (typeof ftoSteps)[number]['id'];

export const ftoPuzzle = {
  id: 'fto',
  name: 'FTO',
  methods: [
    {
      id: 'fto-bencisco',
      name: 'Bencisco',
      description: 'Finish the solve from the last two centres.',
    },
  ],
};

export function getFtoStep(id: FtoStepId) {
  return ftoSteps.find((step) => step.id === id)!;
}

export function ftoScrambleMoves(scramble: string): FtoMove[] | null {
  const moves = scramble.trim().split(/\s+/);
  return moves.length <= 100 && moves.every((move) => /^(U|F|L|R|B|D|BL|BR)'?$/.test(move))
    ? (moves as FtoMove[])
    : null;
}

export interface FtoState {
  active: boolean;
  stepId: FtoStepId;
  scramble: string | null;
}

export function parseFtoState(value: unknown): FtoState {
  const data = value && typeof value === 'object' ? (value as Partial<FtoState>) : {};
  return {
    active: data.active === true,
    stepId: ftoSteps.find((step) => step.id === data.stepId)?.id ?? 'parity',
    scramble:
      typeof data.scramble === 'string' &&
      data.scramble.length <= 500 &&
      ftoScrambleMoves(data.scramble)
        ? data.scramble
        : null,
  };
}
