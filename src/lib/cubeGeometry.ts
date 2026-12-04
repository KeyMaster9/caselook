/** Integer cubie geometry: +x right, +y up, +z front. No renderer or browser required. */
export type Vector3 = readonly [number, number, number];
export const faceVectors = {
  U: [0, 1, 0],
  R: [1, 0, 0],
  F: [0, 0, 1],
  D: [0, -1, 0],
  L: [-1, 0, 0],
  B: [0, 0, -1],
} as const satisfies Record<string, Vector3>;
export type CubeFace = keyof typeof faceVectors;
export type CubeMove = `${CubeFace}${'' | "'" | '2'}`;
export interface CubieSticker {
  face: CubeFace;
  normal: Vector3;
}
export interface Cubie {
  id: string;
  position: Vector3;
  stickers: CubieSticker[];
}

export function sameVector(a: Vector3, b: Vector3): boolean {
  return a.every((value, index) => value === b[index]);
}
export function vectorFace(vector: Vector3): CubeFace {
  const face = (Object.keys(faceVectors) as CubeFace[]).find((key) =>
    sameVector(faceVectors[key], vector),
  );
  if (!face) throw new Error('Not a cube face normal.');
  return face;
}
export function createCube(): Cubie[] {
  const cubies: Cubie[] = [];
  for (const x of [-1, 0, 1])
    for (const y of [-1, 0, 1])
      for (const z of [-1, 0, 1]) {
        if (x === 0 && y === 0 && z === 0) continue;
        const position: Vector3 = [x, y, z];
        const stickers = (Object.entries(faceVectors) as [CubeFace, Vector3][])
          .filter(([, normal]) =>
            normal.some((value, axis) => value !== 0 && value === position[axis]),
          )
          .map(([face, normal]) => ({ face, normal }));
        cubies.push({ id: position.join(','), position, stickers });
      }
  return cubies;
}
export function moveGeometry(move: CubeMove) {
  const face = move[0] as CubeFace;
  const normal = faceVectors[face];
  const axis = normal.findIndex(Boolean);
  const layer = normal[axis];
  const turns = (move.endsWith('2') ? 2 : move.endsWith("'") ? -1 : 1) * -layer;
  return { face, axis, layer, turns };
}
export function rotateVector(vector: Vector3, axis: number, turns: number): Vector3 {
  let [x, y, z] = vector;
  for (let turn = 0; turn < ((turns % 4) + 4) % 4; turn++) {
    if (axis === 0) [y, z] = [-z, y];
    else if (axis === 1) [x, z] = [z, -x];
    else [x, y] = [-y, x];
  }
  return [x || 0, y || 0, z || 0];
}
export function turnCube(cubies: Cubie[], move: CubeMove): Cubie[] {
  const { axis, layer, turns } = moveGeometry(move);
  return cubies.map((cubie) =>
    cubie.position[axis] !== layer
      ? cubie
      : {
          ...cubie,
          position: rotateVector(cubie.position, axis, turns),
          stickers: cubie.stickers.map((sticker) => ({
            ...sticker,
            normal: rotateVector(sticker.normal, axis, turns),
          })),
        },
  );
}
export function parseCubeMoves(algorithm: string): CubeMove[] {
  const moves = algorithm.trim() ? algorithm.trim().split(/\s+/) : [];
  if (!moves.every((move) => /^[URFDLB](2|')?$/.test(move)))
    throw new Error('This lesson uses only single face turns.');
  return moves as CubeMove[];
}
export function invertMoves(moves: CubeMove[]): CubeMove[] {
  return [...moves]
    .reverse()
    .map((move) =>
      move.endsWith('2')
        ? move
        : move.endsWith("'")
          ? (move[0] as CubeMove)
          : (`${move}'` as CubeMove),
    );
}
export function applyCubeMoves(cube: Cubie[], moves: CubeMove[]): Cubie[] {
  return moves.reduce((state, move) => turnCube(state, move), cube);
}
export const MIDDLE_EDGE_IDS: readonly string[] = ['1,0,1', '-1,0,1', '1,0,-1', '-1,0,-1'];
export function isMiddleEdge(cubie: Cubie): boolean {
  return MIDDLE_EDGE_IDS.includes(cubie.id);
}
export function isBottomFirstLayerPiece(cubie: Cubie): boolean {
  return cubie.stickers.length > 1 && cubie.id.split(',')[1] === '-1';
}
function cubieSolved(cubie: Cubie): boolean {
  return (
    cubie.position.join(',') === cubie.id &&
    cubie.stickers.every((sticker) => sameVector(sticker.normal, faceVectors[sticker.face]))
  );
}
export function middleEdgeProgress(cube: Cubie[], targetId: string) {
  const target = cube.find((cubie) => cubie.id === targetId)!;
  const firstLayer = cube.filter(
    (cubie) => isBottomFirstLayerPiece(cubie) && cubieSolved(cubie),
  ).length;
  const middle = cube.filter((cubie) => isMiddleEdge(cubie) && cubieSolved(cubie));
  return {
    firstLayer,
    matchedEdges: middle.length,
    matchedOtherEdges: middle.filter((cubie) => cubie.id !== targetId).length,
    targetSolved: cubieSolved(target),
    complete: firstLayer === 8 && middle.length === 4,
  };
}
export const CROSS_EDGE_ID = '0,1,1';
export const FIRST_CORNER_ID = '1,1,1';
export const FIRST_CORNER_IDS: readonly string[] = [FIRST_CORNER_ID, '1,1,-1', '-1,1,-1', '-1,1,1'];
export function isFirstLayerCorner(cubie: Cubie): boolean {
  return FIRST_CORNER_IDS.includes(cubie.id);
}
export function cornerState(cube: Cubie[]) {
  const corner = cube.find((cubie) => cubie.id === FIRST_CORNER_ID)!;
  return {
    position: corner.position,
    primaryFace: vectorFace(corner.stickers.find((sticker) => sticker.face === 'U')!.normal),
    solved:
      corner.position.join(',') === FIRST_CORNER_ID &&
      corner.stickers.every((sticker) => sameVector(sticker.normal, faceVectors[sticker.face])),
  };
}
export function cornerProgress(cube: Cubie[]) {
  const matched = cube.filter(
    (cubie) =>
      isFirstLayerCorner(cubie) &&
      cubie.position.join(',') === cubie.id &&
      cubie.stickers.every((sticker) => sameVector(sticker.normal, faceVectors[sticker.face])),
  );
  return {
    matchedCorners: matched.length,
    matchedOtherCorners: matched.filter((cubie) => cubie.id !== FIRST_CORNER_ID).length,
    targetSolved: cornerState(cube).solved,
    complete: matched.length === 4 && crossProgress(cube).complete,
  };
}
export const CROSS_EDGE_IDS: readonly string[] = [CROSS_EDGE_ID, '1,1,0', '0,1,-1', '-1,1,0'];
export function isCrossEdge(cubie: Cubie): boolean {
  return CROSS_EDGE_IDS.includes(cubie.id);
}
export function crossProgress(cube: Cubie[]) {
  const matched = cube.filter(
    (cubie) =>
      isCrossEdge(cubie) &&
      cubie.position.join(',') === cubie.id &&
      cubie.stickers.every((sticker) => sameVector(sticker.normal, faceVectors[sticker.face])),
  );
  return {
    matchedEdges: matched.length,
    matchedOtherEdges: matched.filter((cubie) => cubie.id !== CROSS_EDGE_ID).length,
    complete: matched.length === 4,
  };
}
export function crossEdge(cube: Cubie[]) {
  const edge = cube.find((cubie) => cubie.id === CROSS_EDGE_ID)!;
  const primary = edge.stickers.find((sticker) => sticker.face === 'U')!;
  const faces = (['U', 'D', 'F', 'B', 'R', 'L'] as CubeFace[]).filter((face) => {
    const normal = faceVectors[face];
    return normal.some((value, axis) => value !== 0 && edge.position[axis] === value);
  });
  return {
    position: edge.position,
    location: faces.join(''),
    primaryFace: vectorFace(primary.normal),
    solved: sameVector(edge.position, [0, 1, 1]) && sameVector(primary.normal, faceVectors.U),
  };
}
