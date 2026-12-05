import { ArrowRight, BookOpen } from 'lucide-react';
import { beginnerSteps, getBeginnerStep, type BeginnerStepId } from '../training/beginner';

import CrossLesson from './CrossLesson';
import type { CrossPreferences } from '../training/cross';
import type { CornerPreferences } from '../training/corners';
import CornerLesson from './CornerLesson';
import MiddleEdgeLesson from './MiddleEdgeLesson';
import type { MiddleEdgePreferences } from '../training/middleEdges';
import LastLayerLesson, { type LastLayerStep } from './LastLayerLesson';
import type { LastLayerPreferences, LastCrossCaseId } from '../training/lastLayer';
import type { CrossPlacement } from '../training/crossHelp';

const lastLayerSteps: LastLayerStep[] = [
  'last-cross',
  'last-edges',
  'last-corners',
  'twist-corners',
];
function isLastLayerStep(id: BeginnerStepId): id is LastLayerStep {
  return (lastLayerSteps as string[]).includes(id);
}

export default function BeginnerLearning({
  stepId,
  overview = false,
  onStep,
  onOverview,
  crossPreferences,
  onCrossPreferences,
  cornerPreferences,
  onCornerPreferences,
  middleEdgePreferences,
  onMiddleEdgePreferences,
  lastLayerPreferences,
  onLastLayerPreferences,
  crossPlacement,
  onCrossPlacement,
  paused = false,
}: {
  stepId: BeginnerStepId;
  overview?: boolean;
  onStep(id: BeginnerStepId): void;
  onOverview(): void;
  crossPreferences: CrossPreferences;
  onCrossPreferences(value: CrossPreferences): void;
  cornerPreferences: CornerPreferences;
  onCornerPreferences(value: CornerPreferences): void;
  middleEdgePreferences: MiddleEdgePreferences;
  onMiddleEdgePreferences(value: MiddleEdgePreferences): void;
  lastLayerPreferences: LastLayerPreferences;
  onLastLayerPreferences(value: LastLayerPreferences): void;
  crossPlacement: CrossPlacement;
  onCrossPlacement(value: CrossPlacement): void;
  paused?: boolean;
}) {
  const step = getBeginnerStep(stepId);
  const index = beginnerSteps.findIndex((entry) => entry.id === stepId);
  // Every step now has a guided 3D lesson, so the plain overview is only the seven-step map.
  const animated = !overview;
  return (
    <section
      className={`beginner-learning ${animated ? 'beginner-learning--cube-lesson' : ''}`}
      aria-label="Beginner’s method"
    >
      {!animated && (
        <div className="page-heading">
          <div>
            <span className="eyebrow">
              <BookOpen size={14} /> BEGINNER’S METHOD · 3×3
            </span>
            <h1 tabIndex={-1}>{overview ? 'Your first solve.' : step.name}</h1>
            <p>
              {overview
                ? 'Seven small steps, from a scrambled cube to a complete solve.'
                : `Step ${index + 1} of ${beginnerSteps.length}${stepId === 'first-cross' ? '' : ` · ${step.summary}`}`}
            </p>
          </div>
        </div>
      )}
      {!animated && (
        <p className="beginner-build-note">
          Every step has an interactive 3D lesson. Choosing a step saves your place, not a
          completion score.
        </p>
      )}
      {overview ? (
        <ol className="beginner-step-list" aria-label="Beginner learning steps">
          {beginnerSteps.map((entry, position) => (
            <li key={entry.id}>
              <button
                className="beginner-step-link"
                aria-current={entry.id === stepId ? 'step' : undefined}
                onClick={() => onStep(entry.id)}
              >
                <span className="beginner-step-number" aria-hidden="true">
                  {position + 1}
                </span>
                <span>
                  <strong>{entry.name}</strong>
                  <span>{entry.summary}</span>
                </span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <>
          {stepId === 'first-cross' ? (
            <CrossLesson
              preferences={crossPreferences}
              onChange={onCrossPreferences}
              placement={crossPlacement}
              onPlacement={onCrossPlacement}
              paused={paused}
              onNext={() => onStep(beginnerSteps[1].id)}
              onOverview={onOverview}
            />
          ) : stepId === 'first-corners' ? (
            <CornerLesson
              preferences={crossPreferences}
              selected={cornerPreferences}
              onChange={onCornerPreferences}
              paused={paused}
              onPrevious={() => onStep('first-cross')}
              onNext={() => onStep('middle-edges')}
              onOverview={onOverview}
            />
          ) : stepId === 'middle-edges' ? (
            <MiddleEdgeLesson
              preferences={crossPreferences}
              selected={middleEdgePreferences}
              onChange={onMiddleEdgePreferences}
              paused={paused}
              onPrevious={() => onStep('first-corners')}
              onNext={() => onStep('last-cross')}
              onOverview={onOverview}
            />
          ) : isLastLayerStep(stepId) ? (
            <LastLayerLesson
              step={stepId}
              preferences={crossPreferences}
              crossCaseId={lastLayerPreferences.crossCase}
              onCrossCase={(crossCase: LastCrossCaseId) => onLastLayerPreferences({ crossCase })}
              paused={paused}
              onPrevious={() => onStep(beginnerSteps[index - 1].id)}
              onNext={
                index < beginnerSteps.length - 1
                  ? () => onStep(beginnerSteps[index + 1].id)
                  : undefined
              }
              onOverview={onOverview}
            />
          ) : null}
        </>
      )}
      {overview && (
        <p className="beginner-method-note">
          Unlike CFOP’s OLL → PLL order, this beginner sequence positions the last-layer corners
          before twisting them. Your CFOP OLL/PLL selections, algorithms and results stay separate
          and unchanged.
        </p>
      )}
    </section>
  );
}
