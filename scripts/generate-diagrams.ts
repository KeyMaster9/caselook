import { writeFile } from 'node:fs/promises';
import { algorithmSets } from '../src/training/catalog.ts';
import { getTrainer } from '../src/training/engines.ts';
import type { CaseDiagramData } from '../src/training/types.ts';

const diagrams: Record<string, Record<number, CaseDiagramData>> = {};
for (const set of algorithmSets) {
  diagrams[set.id] = {};
  for (const definition of set.cases) {
    diagrams[set.id][definition.id] = await getTrainer(set).referenceDiagram(definition);
  }
}
await writeFile(
  new URL('../src/data/diagrams.json', import.meta.url),
  `${JSON.stringify(diagrams, null, 2)}\n`,
);
console.log(`Generated diagrams for ${algorithmSets.length} algorithm sets.`);
