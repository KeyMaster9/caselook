import { Alg } from 'cubing/alg';
import type { KPattern } from 'cubing/kpuzzle';
import { puzzles } from 'cubing/puzzles';
import type { PyraminxColour } from '../training/pyraminx.ts';

type Vec = readonly [number, number, number];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const key = (orbit: string, ord: number, ori: number) => `${orbit}/${ord}/${ori}`;

async function loadModel() {
  const [puzzle, geometry] = await Promise.all([
    puzzles.pyraminx.kpuzzle(),
    puzzles.pyraminx.pg!(),
  ]);
  const stickers = geometry.get3d().stickers.map((slot) => ({
    ...slot,
    points: [
      slot.coords.slice(0, 3),
      slot.coords.slice(3, 6),
      slot.coords.slice(6, 9),
    ] as unknown as Vec[],
  }));
  const palette = new Map(stickers.map((slot) => [key(slot.orbit, slot.ord, slot.ori), slot]));
  const modulus = new Map(
    puzzle.definition.orbits.map((orbit) => [orbit.orbitName, orbit.numOrientations]),
  );
  return { puzzle, stickers, palette, modulus };
}

export type PyraminxModel = Awaited<ReturnType<typeof loadModel>>;
let promise: Promise<PyraminxModel> | undefined;

export function getPyraminxModel() {
  return (promise ??= loadModel().catch((error) => {
    promise = undefined;
    throw error;
  }));
}

const rotations: Record<PyraminxColour, string> = {
  yellow: '',
  green: 'Lv',
  red: "Lv'",
  blue: 'Rv',
};
export const pyraminxGrip = (model: PyraminxModel, colour: PyraminxColour) =>
  model.puzzle.defaultPattern().applyAlg(rotations[colour]);

export function pyraminxExample(reference: KPattern, alg: string) {
  const solution = new Alg(alg);
  const start = reference.applyAlg(solution.invert());
  // Some named algorithms include a U adjustment. Show all starting diagrams with the top
  // centre aligned, and keep the necessary adjustment visible in the playback sequence.
  const align = ['', 'U', "U'"].find(
    (move) =>
      start.applyAlg(move).patternData.CORNERS.orientation[0] ===
      reference.patternData.CORNERS.orientation[0],
  )!;
  const setup = solution.invert().concat(new Alg(align)).experimentalSimplify({
    puzzleLoader: puzzles.pyraminx,
    cancel: true,
  });
  const solve = setup.invert();
  return {
    pattern: reference.applyAlg(setup),
    setup: setup.toString().split(' '),
    moves: solve.toString().split(' '),
  };
}

const s = Math.sqrt(2 / 3);
const z = Math.sqrt(2) / 3;
const axes: Record<string, Vec> = {
  U: [0, 1, 0],
  L: [-s, -1 / 3, z],
  R: [s, -1 / 3, z],
  B: [0, -1 / 3, -2 * z],
};
const normals: Vec[] = [
  [0, 1 / 3, 2 * z],
  [0, -1, 0],
  [-s, 1 / 3, -z],
  [s, 1 / 3, -z],
];
const rotate = (point: Vec, axis: Vec, angle: number): Vec => {
  const [a, b, c] = axis;
  const [x, y, z] = point;
  const co = Math.cos(angle);
  const si = Math.sin(angle);
  const along = dot(point, axis) * (1 - co);
  return [
    x * co + (b * z - c * y) * si + a * along,
    y * co + (c * x - a * z) * si + b * along,
    z * co + (a * y - b * x) * si + c * along,
  ];
};

export function pyraminxFrame(
  model: PyraminxModel,
  pattern: KPattern,
  move?: string,
  progress = 0,
) {
  const transform = move ? model.puzzle.moveToTransformation(move).transformationData : undefined;
  const angle = ((progress * 2 * Math.PI) / 3) * (move?.endsWith("'") ? 1 : -1);
  const axis = move && axes[move[0]];
  return model.stickers.map((slot) => {
    const { orbit, ord, ori } = slot;
    const size = model.modulus.get(orbit)!;
    const data = pattern.patternData[orbit];
    const source = model.palette.get(
      key(orbit, data.pieces[ord], (ori - data.orientation[ord] + size) % size),
    )!;
    const turn = transform?.[orbit];
    const moving =
      axis && turn && (turn.permutation[ord] !== ord || turn.orientationDelta[ord] !== 0);
    const place = (p: Vec) => (moving ? rotate(p, axis, angle) : p);
    const points = slot.points.map(place);
    return {
      slot,
      source,
      points,
      normal: place(normals[slot.face]),
      depth: points.reduce((sum, p) => sum + p[1], 0) / 3,
    };
  });
}
