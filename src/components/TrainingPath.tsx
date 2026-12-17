import { ChevronRight, Layers3 } from 'lucide-react';
import { algorithmSets, puzzles } from '../training/catalog';
import type { AlgorithmSet } from '../training/types';
import { ftoPuzzle, ftoSteps, getFtoStep, type FtoState, type FtoStepId } from '../training/fto';
import {
  pyraminxPuzzle,
  pyraminxSteps,
  type PyraminxState,
  type PyraminxStep,
} from '../training/pyraminx';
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
  fto,
  onFtoChange,
  pyraminx,
  onPyraminxChange,
  onPuzzleChange,
}: {
  set: AlgorithmSet;
  onChange(id: string): void;
  beginner: BeginnerLearningState;
  onBeginnerChange(id: BeginnerStepId): void;
  fto: FtoState;
  onFtoChange(id: FtoStepId): void;
  pyraminx: PyraminxState;
  onPyraminxChange(id: PyraminxStep): void;
  onPuzzleChange(id: string): void;
}) {
  const puzzle = pyraminx.active
    ? pyraminxPuzzle
    : fto.active
      ? ftoPuzzle
      : puzzles.find((item) => item.id === set.puzzleId)!;
  const learningStep = pyraminx.active || fto.active || beginner.active;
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
          {pyraminx.active
            ? 'Pyraminx L4E · progress saved separately'
            : fto.active
              ? 'FTO Bencisco · your place is saved'
              : beginner.active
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
            onChange={(event) => onPuzzleChange(event.target.value)}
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
            value={
              pyraminx.active || fto.active
                ? puzzle.methods[0].id
                : beginner.active
                  ? 'beginner'
                  : set.methodId
            }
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
          <span>{learningStep ? 'Step / lesson' : 'Step / algorithm set'}</span>
          <select
            aria-label={learningStep ? 'Learning step' : 'Algorithm set'}
            value={
              pyraminx.active
                ? pyraminx.step
                : fto.active
                  ? fto.stepId
                  : beginner.active
                    ? step.id
                    : set.id
            }
            onChange={(event) => {
              if (pyraminx.active) onPyraminxChange(event.target.value as PyraminxStep);
              else if (fto.active) onFtoChange(event.target.value as FtoStepId);
              else if (beginner.active) onBeginnerChange(getBeginnerStep(event.target.value).id);
              else onChange(event.target.value);
            }}
          >
            {pyraminx.active
              ? pyraminxSteps.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))
              : fto.active
                ? ftoSteps.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))
                : beginner.active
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
      <p>
        {pyraminx.active
          ? pyraminxSteps.find((step) => step.id === pyraminx.step)?.summary
          : fto.active
            ? getFtoStep(fto.stepId).summary
            : beginner.active
              ? step.summary
              : set.description}
      </p>
    </section>
  );
}
