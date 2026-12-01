import { ChevronRight, Layers3 } from 'lucide-react';
import { algorithmSets, puzzles } from '../training/catalog';
import type { AlgorithmSet } from '../training/types';

export default function TrainingPath({
  set,
  onChange,
}: {
  set: AlgorithmSet;
  onChange(id: string): void;
}) {
  const puzzle = puzzles.find((item) => item.id === set.puzzleId)!;
  const availableSets = algorithmSets.filter(
    (item) => item.puzzleId === puzzle.id && item.methodId === set.methodId,
  );
  return (
    <section className="training-path" aria-label="Training path">
      <div className="training-path-heading">
        <span className="eyebrow">
          <Layers3 size={14} /> YOUR TRAINING PATH
        </span>
        <span>{set.cases.length} cases · progress saved separately</span>
      </div>
      <div className="training-path-fields">
        <label>
          <span>Puzzle</span>
          <select
            aria-label="Puzzle"
            value={puzzle.id}
            onChange={(event) => {
              const next = algorithmSets.find((item) => item.puzzleId === event.target.value);
              if (next) onChange(next.id);
            }}
          >
            {puzzles.map((item) => (
              <option value={item.id} key={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <ChevronRight size={16} />
        <label>
          <span>Method</span>
          <select
            aria-label="Method"
            value={set.methodId}
            onChange={(event) => {
              const next = algorithmSets.find(
                (item) => item.puzzleId === puzzle.id && item.methodId === event.target.value,
              );
              if (next) onChange(next.id);
            }}
          >
            {puzzle.methods.map((method) => (
              <option value={method.id} key={method.id}>
                {method.name}
              </option>
            ))}
          </select>
        </label>
        <ChevronRight size={16} />
        <label>
          <span>Step / algorithm set</span>
          <select
            aria-label="Algorithm set"
            value={set.id}
            onChange={(event) => onChange(event.target.value)}
          >
            {availableSets.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} · {item.cases.length} cases
              </option>
            ))}
          </select>
        </label>
      </div>
      <p>{set.description}</p>
    </section>
  );
}
