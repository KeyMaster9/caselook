import generated from '../data/diagrams.json';
import type { AlgorithmSet, CaseDiagramData } from './types';

const diagrams = generated as Record<string, Record<string, CaseDiagramData>>;

export function getCaseDiagram(set: AlgorithmSet, id: number): CaseDiagramData {
  const diagram = diagrams[set.id]?.[id];
  if (!diagram) throw new Error(`Missing diagram for ${set.id}/${id}`);
  return diagram;
}
