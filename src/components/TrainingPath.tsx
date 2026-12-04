import { ChevronRight, Layers3 } from 'lucide-react';
import { algorithmSets, puzzles } from '../training/catalog';
import type { AlgorithmSet } from '../training/types';
import {
  beginnerSteps,
  getBeginnerStep,
  type BeginnerLearningState,
  type BeginnerStepId,
} from '../training/beginner';

export default function TrainingPath({
  set,
  onChange,
  beginner,
  onBeginnerChange,
}: {
  set: AlgorithmSet;
  onChange(id: string): void;
  beginner: BeginnerLearningState;
  onBeginnerChange(id: BeginnerStepId): void;
}) {
  const puzzle = puzzles.find((item) => item.id === set.puzzleId)!;
  const step = getBeginnerStep(beginner.stepId);
  const availableSets = algorithmSets.filter(
    (item) => item.puzzleId === puzzle.id && item.methodId === set.methodId,
  );
  return (
    <section className="training-path" aria-label="Training path">
      <div className="training-path-heading">
        <span className="eyebrow">
          <Layers3 size={14} /> YOUR TRAINING PATH
        </span>
        <span>
          {beginner.active
            ? '7 steps · your place is saved'
            : `${set.cases.length} cases · progress saved separately`}
        </span>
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
            value={beginner.active ? 'beginner' : set.methodId}
            onChange={(event) => {
              if (event.target.value === 'beginner') {
                onBeginnerChange(beginner.stepId);
                return;
              }
              const next =
                set.methodId === event.target.value
                  ? set
                  : algorithmSets.find(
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
          <span>{beginner.active ? 'Step / lesson' : 'Step / algorithm set'}</span>
          <select
            aria-label={beginner.active ? 'Learning step' : 'Algorithm set'}
            value={beginner.active ? step.id : set.id}
            onChange={(event) => {
              if (beginner.active) onBeginnerChange(getBeginnerStep(event.target.value).id);
              else onChange(event.target.value);
            }}
          >
            {beginner.active
              ? beginnerSteps.map((item, index) => (
                  <option key={item.id} value={item.id}>
                    {index + 1}. {item.name}
                  </option>
                ))
              : availableSets.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} · {item.cases.length} cases
                  </option>
                ))}
          </select>
        </label>
      </div>
      <p>{beginner.active ? step.summary : set.description}</p>
    </section>
  );
}
