import { lastLayerTrainer } from '../lib/cube.ts';
import type { AlgorithmSet, TrainerEngine } from './types.ts';

const engines: Record<AlgorithmSet['trainerId'], TrainerEngine> = {
  '333-oll': lastLayerTrainer('oll'),
  '333-pll': lastLayerTrainer('pll'),
};

export function getTrainer(set: AlgorithmSet): TrainerEngine {
  return engines[set.trainerId];
}
