import { Alg } from 'cubing/alg';
import type { KPattern } from 'cubing/kpuzzle';
import { puzzles } from 'cubing/puzzles';
import { ftoFaces, ftoScrambleMoves, type FtoFace, type FtoMove } from '../training/fto.ts';
import { ftoGrips, type FtoCase, type FtoCaseStep, type FtoGrip } from '../training/ftoCases.ts';

type Vec = readonly [number, number, number];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const centroid = (points: Vec[]): Vec =>
  [0, 1, 2].map((i) => points.reduce((sum, p) => sum + p[i], 0) / points.length) as unknown as Vec;
function vertices(values: number[]): Vec[] {
  const result: Vec[] = [];
  for (let i = 0; i < values.length; i += 3) result.push([values[i], values[i + 1], values[i + 2]]);
  return result;
}
const faceName = (name: string) => (name === 'BB' ? 'B' : name) as FtoFace;
const key = (orbit: string, piece: number, orientation: number) =>
  `${orbit}/${piece}/${orientation}`;

async function loadFto() {
  const [puzzle, pg] = await Promise.all([puzzles.fto.kpuzzle(), puzzles.fto.pg!()]);
  const geometry = pg.get3d();
  const stickers = geometry.stickers.map((sticker) => {
    const points = vertices(sticker.coords);
    return {
      ...sticker,
      points,
      center: centroid(points),
      faceName: faceName(geometry.faces[sticker.face].name),
    };
  });
  const palette = new Map(stickers.map((s) => [key(s.orbit, s.ord, s.ori), s]));
  const orientations = new Map(
    puzzle.definition.orbits.map((orbit) => [orbit.orbitName, orbit.numOrientations]),
  );
  const axes = Object.fromEntries(
    geometry.axis
      .filter((a) => ftoFaces.includes(faceName(a.quantumMove.toString())))
      .map((a) => [faceName(a.quantumMove.toString()), vertices(a.coordinates)[0]] as const),
  ) as Record<FtoFace, Vec>;
  const faces = geometry.faces.map((f) => ({ name: faceName(f.name), points: vertices(f.coords) }));
  return { puzzle, stickers, palette, orientations, axes, faces };
}

export type FtoGeometry = Awaited<ReturnType<typeof loadFto>>;
let geometryPromise: Promise<FtoGeometry> | undefined;
export function getFtoGeometry() {
  return (geometryPromise ??= loadFto().catch((failure) => {
    geometryPromise = undefined;
    throw failure;
  }));
}

export async function createFtoScramble() {
  const { randomScrambleForEvent } = await import('cubing/scramble');
  const scramble = (await randomScrambleForEvent('fto')).toString();
  if (!ftoScrambleMoves(scramble))
    throw new Error('The generated FTO notation was not recognised.');
  return scramble;
}

export function ftoStickerSource(
  geometry: FtoGeometry,
  pattern: KPattern,
  sticker: FtoGeometry['stickers'][number],
) {
  const orbit = pattern.patternData[sticker.orbit];
  const modulus = geometry.orientations.get(sticker.orbit)!;
  const orientation = (sticker.ori - orbit.orientation[sticker.ord] + modulus) % modulus;
  return geometry.palette.get(key(sticker.orbit, orbit.pieces[sticker.ord], orientation))!;
}

export type FtoSticker = FtoGeometry['stickers'][number];
export type FtoStickerFilter = (slot: FtoSticker, source: FtoSticker) => boolean;

export function ftoGripPattern(geometry: FtoGeometry, grip: FtoGrip) {
  return geometry.puzzle.defaultPattern().applyAlg(ftoGrips[grip].rotation);
}

export function ftoCaseMoves(item: FtoCase) {
  return {
    solve: item.algorithm.split(' ') as FtoMove[],
    prepare: new Alg(`${item.algorithm} ${item.goalAlgorithm ?? ''}`)
      .invert()
      .toString()
      .split(' ') as FtoMove[],
  };
}

export const ftoMoveFace = (move: FtoMove) => move.replace("'", '').toUpperCase() as FtoFace;

export function ftoShapeStickerFilter(
  geometry: FtoGeometry,
  reference: KPattern,
): FtoStickerFilter {
  const target = (face: FtoFace) =>
    ftoStickerSource(
      geometry,
      reference,
      geometry.stickers.find((s) => s.faceName === face)!,
    ).faceName;
  const workColours = new Set([target('U'), target('F')]);
  const yellow = target('R');
  return (_slot, source) =>
    (source.orbit !== 'C4RNER' && workColours.has(source.faceName)) ||
    (source.orbit === 'EDGES' && source.faceName === yellow);
}

export function ftoParityStickerFilter(
  geometry: FtoGeometry,
  reference: KPattern,
  start: KPattern,
): FtoStickerFilter {
  const edges = new Set(
    ftoFrame(geometry, start).flatMap(({ slot, source }) =>
      slot.orbit === 'EDGES' &&
      ftoStickerSource(geometry, reference, slot).faceName !== source.faceName
        ? [source.ord]
        : [],
    ),
  );
  const yellow = ftoStickerSource(
    geometry,
    reference,
    geometry.stickers.find((s) => s.faceName === 'R')!,
  ).faceName;
  return (_slot, source) =>
    source.orbit === 'EDGES' && (edges.has(source.ord) || source.faceName === yellow);
}

export function ftoCaseHighlights(geometry: FtoGeometry, reference: KPattern, step: FtoCaseStep) {
  const sources = (orbit: string, positions: number[]) =>
    new Set(positions.map((i) => reference.patternData[orbit].pieces[i]));
  const whiteCorner = sources('C4RNER', [0]);
  const whiteTriangles = sources('CENTERS', [3, 14]);
  const topCorners = sources('C4RNER', [1, 3, 5]);
  const topTriangles = sources('CENTERS', [0, 2, 19, 20, 22, 23]);
  const sideTriangles = sources('CENTERS', [0, 2, 19]);
  const workColors = new Set(
    geometry.stickers
      .filter((s) => s.orbit === 'CENTERS' && (s.faceName === 'U' || s.faceName === 'F'))
      .map((s) => ftoStickerSource(geometry, reference, s).faceName),
  );
  const edges = new Set(
    geometry.stickers
      .filter((s) => s.orbit === 'EDGES' && (s.faceName === 'U' || s.faceName === 'F'))
      .map((s) => s.ord),
  );
  return (slot: FtoSticker, source: FtoSticker) => {
    switch (step) {
      case 'parity':
        return (
          slot.orbit === 'EDGES' &&
          ftoStickerSource(geometry, reference, slot).faceName !== source.faceName
        );
      case 'shapes':
        return (
          (source.orbit === 'CENTERS' && workColors.has(source.faceName)) ||
          (slot.orbit === 'EDGES' && edges.has(slot.ord))
        );
      case 'bottom':
        return (
          (source.orbit === 'C4RNER' && whiteCorner.has(source.ord)) ||
          (source.orbit === 'CENTERS' && whiteTriangles.has(source.ord))
        );
      case 'pairs':
        return (
          (source.orbit === 'C4RNER' && topCorners.has(source.ord)) ||
          (source.orbit === 'CENTERS' && topTriangles.has(source.ord))
        );
      case 'corners':
        return source.orbit === 'C4RNER' && topCorners.has(source.ord);
      case 'triangles':
        return source.orbit === 'CENTERS' && sideTriangles.has(source.ord);
    }
  };
}

export function rotateFto(point: Vec, axis: Vec, angle: number): Vec {
  const [x, y, z] = point;
  const [a, b, c] = axis;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const parallel = dot(point, axis) * (1 - cos);
  return [
    x * cos + (b * z - c * y) * sin + a * parallel,
    y * cos + (c * x - a * z) * sin + b * parallel,
    z * cos + (a * y - b * x) * sin + c * parallel,
  ];
}

// Look straight at either vertex. Turning the puzzle over for the rear view never changes notation.
export function ftoProjection(rear: boolean) {
  const depth: Vec = [0, Math.sqrt(1 / 3), Math.sqrt(2 / 3)];
  const up: Vec = [0, depth[2], -depth[1]];
  return {
    depth: (point: Vec) => dot(point, depth) * (rear ? -1 : 1),
    xy: (point: Vec) => [128 + (rear ? -1 : 1) * point[0] * 72, 113 - dot(point, up) * 72],
  };
}

export function ftoFrame(geometry: FtoGeometry, pattern: KPattern, move?: FtoMove, progress = 0) {
  const face = move && ftoMoveFace(move);
  const transform = move ? geometry.puzzle.moveToTransformation(move).transformationData : null;
  const radians = progress * ((2 * Math.PI) / 3) * (move?.endsWith("'") ? 1 : -1);
  return geometry.stickers.map((slot) => {
    const orbit = transform?.[slot.orbit];
    const moving =
      orbit && (orbit.permutation[slot.ord] !== slot.ord || orbit.orientationDelta[slot.ord] !== 0);
    const rotate = (point: Vec) =>
      moving && face ? rotateFto(point, geometry.axes[face], radians) : point;
    return {
      slot,
      source: ftoStickerSource(geometry, pattern, slot),
      points: slot.points.map(rotate),
      center: rotate(slot.center),
      normal: rotate(geometry.axes[slot.faceName]),
    };
  });
}
