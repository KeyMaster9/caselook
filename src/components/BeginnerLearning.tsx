import { ArrowLeft, ArrowRight, BookOpen, Map } from 'lucide-react';
import { beginnerSteps, getBeginnerStep, type BeginnerStepId } from '../training/beginner';
import { colorName, cubeOrientation } from '../lib/colors';
import CrossLesson from './CrossLesson';
import type { CrossPreferences } from '../training/cross';
import type { CornerPreferences } from '../training/corners';
import CornerLesson from './CornerLesson';
import MiddleEdgeLesson from './MiddleEdgeLesson';
import type { MiddleEdgePreferences } from '../training/middleEdges';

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
  paused?: boolean;
}) {
  const step = getBeginnerStep(stepId);
  const index = beginnerSteps.findIndex((entry) => entry.id === stepId);
  const orientation = cubeOrientation(crossPreferences.primary, crossPreferences.front);
  const animated = !overview && ['first-cross', 'first-corners', 'middle-edges'].includes(stepId);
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
          {overview
            ? 'The cross, first-layer corners and middle-layer edges have interactive 3D lessons. The remaining steps are overviews while we build their lessons.'
            : 'This step is still an overview; its guided lesson and exercises are not built yet. The cross, first-layer corners and middle-layer edges already have interactive 3D lessons.'}{' '}
          Choosing a step saves your place, not a completion score.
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
          ) : (
            <article className="beginner-step-detail" aria-label={`${step.name} overview`}>
              <dl>
                <div>
                  <dt>Start with</dt>
                  <dd>{step.start}</dd>
                </div>
                <div>
                  <dt>Your goal</dt>
                  <dd>{step.goal}</dd>
                </div>
                <div>
                  <dt>What to check</dt>
                  <dd>{step.checkpoint}</dd>
                </div>
              </dl>
              <p className="beginner-colour-note">
                Your beginner colour scheme: {colorName(orientation.up)} first layer,{' '}
                {colorName(orientation.down)} last layer. Change the cross colour in practice setup.
                Your CFOP colour settings are separate.
              </p>
            </article>
          )}
          {!animated && (
            <>
              <div className="beginner-step-actions">
                <button
                  className="button button--subtle"
                  disabled={index === 0}
                  onClick={() => onStep(beginnerSteps[index - 1].id)}
                >
                  <ArrowLeft size={16} /> Previous step
                </button>
                <button
                  className="button button--primary"
                  disabled={index === beginnerSteps.length - 1}
                  onClick={() => onStep(beginnerSteps[index + 1].id)}
                >
                  Next step <ArrowRight size={16} />
                </button>
              </div>
              <button className="text-button beginner-overview-link" onClick={onOverview}>
                <Map size={16} /> View all seven steps
              </button>
            </>
          )}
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
