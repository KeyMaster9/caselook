import type { CubeMove, Cubie } from '../lib/cubeGeometry';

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
}
