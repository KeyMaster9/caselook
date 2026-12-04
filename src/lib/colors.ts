import type { StickerColor } from '../training/types';

export const cubeColors = ['white', 'yellow', 'blue', 'green', 'red', 'orange'] as const;
export type CubeColor = (typeof cubeColors)[number];
type Vector = readonly [number, number, number];

// Canonical diagrams use yellow U, green F, orange R. Rotate that whole scheme, never just
// replace the yellow stickers: PLL side colours must stay physically possible too.
const normals: Record<CubeColor, Vector> = {
  yellow: [0, 1, 0],
  white: [0, -1, 0],
  green: [0, 0, 1],
  blue: [0, 0, -1],
  orange: [1, 0, 0],
  red: [-1, 0, 0],
};
const opposites: Record<CubeColor, CubeColor> = {
  white: 'yellow',
  yellow: 'white',
  blue: 'green',
  green: 'blue',
  red: 'orange',
  orange: 'red',
};

export function isCubeColor(value: unknown): value is CubeColor {
  return cubeColors.some((color) => color === value);
}

export function colorName(color: CubeColor): string {
  return color[0].toUpperCase() + color.slice(1);
}

export function adjacentCubeColors(up: CubeColor): CubeColor[] {
  return cubeColors.filter((color) => color !== up && color !== opposites[up]);
}

export function cubeOrientation(up: CubeColor, chosenFront?: CubeColor) {
  const front: CubeColor = chosenFront ?? (up === 'white' || up === 'yellow' ? 'green' : 'white');
  if (!adjacentCubeColors(up).includes(front))
    throw new Error('Top and front must be adjacent cube colours.');
  const [ux, uy, uz] = normals[up];
  const [fx, fy, fz] = normals[front];
  const rightNormal = [uy * fz - uz * fy, uz * fx - ux * fz, ux * fy - uy * fx];
  const right = cubeColors.find((color) =>
    normals[color].every((coordinate, index) => coordinate === rightNormal[index]),
  )!;
  const down = opposites[up];
  const back = opposites[front];
  const left = opposites[right];
  const mapping: Record<StickerColor, StickerColor> = {
    yellow: up,
    white: down,
    green: front,
    blue: back,
    orange: right,
    red: left,
    muted: 'muted',
  };
  return { up, front, right, back, left, down, mapping };
}
