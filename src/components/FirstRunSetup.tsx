import { useState } from 'react';
import { ArrowRight, Boxes, GraduationCap } from 'lucide-react';
import Modal from './Modal';
import TrainingPath from './TrainingPath';
import { getAlgorithmSet } from '../training/catalog';
import { selectPuzzle, type AppData } from '../lib/state';
import type { BeginnerStepId } from '../training/beginner';

/**
 * Asked once, on a browser with no saved progress. Someone new to cubes goes straight into the
 * beginner's method on the default white first layer; everyone else picks their own puzzle,
 * method and set first.
 */
export default function FirstRunSetup({
  data,
  onChoose,
}: {
  data: AppData;
  onChoose(change: (previous: AppData) => AppData): void;
}) {
  const [stage, setStage] = useState<'question' | 'choose'>('question');
  const set = getAlgorithmSet(data.activeSetId);

  const complete = (previous: AppData): AppData => ({
    ...previous,
    settings: { ...previous.settings, setupComplete: true },
  });

  function startBeginner() {
    onChoose((previous) => ({
      ...selectPuzzle(complete(previous), '333'),
      beginner: { ...previous.beginner, active: true, stepId: 'first-cross' },
    }));
  }

  return (
    <Modal
      title={stage === 'question' ? 'Welcome to Caselook' : 'Choose what to learn'}
      wide={stage === 'choose'}
      className="modal--setup modal--first-run"
      // Answering is the only way out, so closing counts as "I'm new".
      onClose={startBeginner}
      footer={
        stage === 'choose' ? (
          <button
            className="button button--primary"
            onClick={() => onChoose((previous) => complete(previous))}
          >
            Start practising <ArrowRight size={16} />
          </button>
        ) : undefined
      }
    >
      {stage === 'question' ? (
        <div className="first-run" data-testid="first-run-question">
          <p className="first-run-lead">Are you new to cubes?</p>
          <div className="first-run-choices" role="group" aria-label="How would you like to start?">
            <button className="first-run-choice" data-choice="beginner" onClick={startBeginner}>
              <GraduationCap size={22} aria-hidden="true" />
              <strong>Yes, I'm new</strong>
              <span>
                Learn to solve a 3×3 from scratch, in seven steps with an animated cube. We'll start
                you on a white first layer.
              </span>
            </button>
            <button
              className="first-run-choice"
              data-choice="experienced"
              onClick={() => setStage('choose')}
            >
              <Boxes size={22} aria-hidden="true" />
              <strong>No, I can already solve one</strong>
              <span>Pick the puzzle, method and algorithm set you want to drill.</span>
            </button>
          </div>
          <p className="first-run-note">
            You can switch between the two at any time from practice setup. Nothing is locked in.
          </p>
        </div>
      ) : (
        <div className="first-run" data-testid="first-run-choose">
          <TrainingPath
            set={set}
            beginner={data.beginner}
            fto={data.fto}
            pyraminx={data.pyraminx}
            onPyraminxChange={(step) =>
              onChoose((previous) => ({ ...previous, pyraminx: { ...previous.pyraminx, step } }))
            }
            onPuzzleChange={(id) => onChoose((previous) => selectPuzzle(previous, id))}
            onFtoChange={(stepId) =>
              onChoose((previous) => ({ ...previous, fto: { ...previous.fto, stepId } }))
            }
            onBeginnerChange={(stepId: BeginnerStepId) =>
              onChoose((previous) => ({
                ...previous,
                beginner: { ...previous.beginner, active: true, stepId },
              }))
            }
            onChange={(id) =>
              onChoose((previous) => ({
                ...previous,
                activeSetId: id,
                beginner: { ...previous.beginner, active: false },
              }))
            }
          />
          <button className="text-button" onClick={() => setStage('question')}>
            Back to the first question
          </button>
        </div>
      )}
    </Modal>
  );
}
