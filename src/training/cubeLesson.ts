import type { CubeMove, Cubie } from '../lib/cubeGeometry';

/** Which lesson a playback belongs to. Drives the highlighting, status line and wording. */
export type LessonKind =
  | 'cross'
  | 'corners'
  | 'middle-edges'
  | 'last-cross'
  | 'last-edges'
  | 'last-corners'
  | 'twist-corners';

export const lastLayerKinds = [
  'last-cross',
  'last-edges',
  'last-corners',
  'twist-corners',
] as const satisfies readonly LessonKind[];

export function isLastLayerLesson(kind: LessonKind): boolean {
  return (lastLayerKinds as readonly string[]).includes(kind);
}

/** The cross and edge steps mute the last-layer corners so the edge shape reads clearly. */
export function lessonShowsLastLayerCorners(kind: LessonKind): boolean {
  return kind === 'last-corners' || kind === 'twist-corners';
}

export interface CubeLessonExample {
  id: string;
  targetId?: string;
  location: string;
  cube: Cubie[];
  moves: CubeMove[];
  exampleSetupMoves: CubeMove[];
  insertionIndex: number;
  alignmentMoves: CubeMove[];
  insertionMoves: CubeMove[];
}

export interface CubeTeaching {
  name: string;
  setupSummary?: string;
  insertSummary?: string;
  setupLabel: string;
  insertLabel: string;
  introduction: string;
  instructions: readonly string[];
  /** Shown once the playback finishes, for lessons that stop somewhere short of a solved cube. */
  completion?: string;
}
