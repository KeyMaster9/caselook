import { useEffect, useState } from 'react';
import { ArrowRight, Copy, RotateCcw } from 'lucide-react';
import {
  ftoFaces,
  ftoScrambleMoves,
  ftoSteps,
  getFtoStep,
  type FtoMove,
  type FtoState,
  type FtoStepId,
} from '../training/fto';
import { createFtoScramble, getFtoGeometry, type FtoGeometry } from '../lib/fto';
import { FtoViewer } from './FtoViewer';
import FtoCaseLesson from './FtoCaseLesson';
import { ftoGrips, getFtoGrip } from '../training/ftoCases';
import Modal from './Modal';

export default function FtoLearning({
  state,
  overview,
  paused,
  onStep,
  onScramble,
  notify,
}: {
  state: FtoState;
  overview: boolean;
  paused: boolean;
  onStep(step: FtoStepId): void;
  onScramble(scramble: string): void;
  notify(message: string): void;
}) {
  const [geometry, setGeometry] = useState<FtoGeometry>();
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [turn, setTurn] = useState<FtoMove>('F');
  const [help, setHelp] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [scrambleError, setScrambleError] = useState(false);
  useEffect(() => {
    let current = true;
    void getFtoGeometry().then(
      (result) => {
        if (current) setGeometry(result);
      },
      () => {
        if (current) setLoadError(true);
      },
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  async function generate() {
    setGenerating(true);
    setScrambleError(false);
    try {
      onScramble(await createFtoScramble());
    } catch {
      setScrambleError(true);
    } finally {
      setGenerating(false);
    }
  }

  const drills = state.scramble ? (ftoScrambleMoves(state.scramble) ?? []) : [];
  const step = getFtoStep(state.stepId);
  const caseStep = step.id === 'turns' || step.id === 'scramble' ? null : step.id;
  const next = caseStep && step.id !== 'triangles' ? ftoSteps[ftoSteps.indexOf(step) + 1] : null;

  return (
    <section className="fto-learning" aria-labelledby="fto-heading">
      <div className="fto-title">
        <div>
          <span className="eyebrow">FACE-TURNING OCTAHEDRON</span>
          <h1 id="fto-heading">{overview ? 'FTO learning path' : step.name}</h1>
        </div>
        {!overview && (
          <button className="button button--small button--subtle" onClick={() => setHelp(true)}>
            Notation & grip
          </button>
        )}
      </div>
      {overview ? (
        <>
          <p>
            Start with white on BL, its first two triples done, and green parked on BR. Jump
            straight to the case that’s holding you up.
          </p>
          <ol className="fto-path-list">
            {ftoSteps.map((item) => (
              <li key={item.id}>
                <button className="button button--subtle" onClick={() => onStep(item.id)}>
                  {item.name} <ArrowRight size={15} />
                </button>
                <p>{item.summary}</p>
              </li>
            ))}
          </ol>
          <p>
            Continue with{' '}
            <a href="https://www.youtube.com/watch?v=6JT2tU00ccs" target="_blank" rel="noreferrer">
              Chris Choi’s beginner video
            </a>{' '}
            or{' '}
            <a href="https://www.lyt0112.com/blog/fto-en" target="_blank" rel="noreferrer">
              Yutong Liang’s illustrated Bencisco guide
            </a>
            . Check their grip before copying moves.
          </p>
        </>
      ) : (
        <>
          {geometry ? (
            caseStep ? (
              <FtoCaseLesson
                key={caseStep}
                step={caseStep}
                geometry={geometry}
                paused={help || paused}
              />
            ) : (
              <FtoViewer
                key={state.stepId === 'turns' ? turn : (state.scramble ?? 'solved')}
                geometry={geometry}
                moves={state.stepId === 'turns' ? [turn] : drills}
                paused={help || paused}
                notation={state.stepId === 'turns'}
                scramble={state.stepId === 'scramble'}
              />
            )
          ) : loadError ? (
            <p role="alert">
              Could not load the FTO model.{' '}
              <button
                className="text-button"
                onClick={() => {
                  setLoadError(false);
                  setAttempt((n) => n + 1);
                }}
              >
                Try again
              </button>
            </p>
          ) : (
            <p role="status">Loading the FTO…</p>
          )}
          {state.stepId === 'turns' && (
            <>
              <div className="fto-options" role="group" aria-label="Choose an FTO face turn">
                {ftoFaces.map((face) => (
                  <button
                    key={face}
                    className="button button--small button--subtle"
                    aria-pressed={turn.replace("'", '') === face}
                    onClick={() => setTurn(turn.endsWith("'") ? `${face}'` : face)}
                  >
                    {face}
                  </button>
                ))}
                <button
                  className="button button--small button--subtle"
                  aria-label="Reverse turn direction"
                  aria-pressed={turn.endsWith("'")}
                  onClick={() =>
                    setTurn(
                      turn.endsWith("'")
                        ? (turn.slice(0, -1) as FtoMove)
                        : `${turn as (typeof ftoFaces)[number]}'`,
                    )
                  }
                >
                  Prime (′)
                </button>
              </div>
              <p>
                Point a tip toward you: <strong>U</strong> above it, <strong>F</strong> below it.{' '}
                <strong>{turn}</strong> turns its face 120°{' '}
                {turn.endsWith("'") ? 'counterclockwise' : 'clockwise'} as seen looking straight at
                that face.
              </p>
            </>
          )}
          {state.stepId === 'scramble' && (
            <>
              <p>
                Start solved in the notation grip. Apply the full scramble to practise a whole
                solve.
              </p>
              {state.scramble && (
                <p className="fto-scramble" data-testid="fto-scramble">
                  {state.scramble}
                </p>
              )}
              <div className="fto-options">
                <button
                  className="button button--primary"
                  disabled={generating}
                  onClick={() => void generate()}
                >
                  <RotateCcw size={16} /> {generating ? 'Generating…' : 'New scramble'}
                </button>
                {state.scramble && (
                  <button
                    className="button button--subtle"
                    onClick={() =>
                      void navigator.clipboard.writeText(state.scramble!).then(
                        () => notify('FTO scramble copied.'),
                        () => notify('Could not copy; select the scramble to copy it.'),
                      )
                    }
                  >
                    <Copy size={16} /> Copy
                  </button>
                )}
              </div>
              {scrambleError && (
                <p role="alert">Could not make a scramble. Try New scramble again.</p>
              )}
            </>
          )}
          {next && (
            <button className="text-button fto-next" onClick={() => onStep(next.id)}>
              {next.name} <ArrowRight size={16} />
            </button>
          )}
        </>
      )}
      {help && (
        <Modal title="FTO notation & grip" onClose={() => setHelp(false)}>
          <p>
            Hold a tip facing you, with one triangular face above it (U) and another below it (F). L
            and R sit to its left and right.
          </p>
          <p>
            {caseStep
              ? caseStep === 'shapes'
                ? 'Keep white on BL and yellow on R. Match the front and rear grip diagrams for the centre you parked on BR.'
                : getFtoGrip(caseStep) === 'centers'
                  ? ftoGrips.centers.instruction
                  : 'Keep yellow on U and white on D. Match the front colour shown in the lesson.'
              : 'In the solved scramble grip, U is white, F green, L purple and R red.'}
          </p>
          <p>
            In the rear view B is above the opposite tip, D below, BR to your left and BL to your
            right. The letters always refer to positions in the original grip.
          </p>
          <p>
            A letter turns one face 120° clockwise as you look directly at it. A prime (′) means
            counterclockwise. Lowercase turns two layers: r is R plus its middle slice. U is the
            single top face; u would also move its middle slice.
          </p>
        </Modal>
      )}
    </section>
  );
}
