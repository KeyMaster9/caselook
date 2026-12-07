import { useEffect, useId, useMemo, useState } from 'react';
import {
  ArrowRight,
  Keyboard,
  Layers3,
  LoaderCircle,
  Pencil,
  RefreshCw,
  Repeat2,
} from 'lucide-react';
import { findCase } from '../training/catalog';
import type { AlgorithmSet } from '../training/types';
import usePractice from '../hooks/usePractice';
import usePracticeTimer from '../hooks/usePracticeTimer';
import { getPracticeIds, type PracticeData } from '../lib/state';
import CaseDiagram from './CaseDiagram';
import PracticeTimer from './PracticeTimer';
import { addExecutionTime, executionSummary } from '../lib/execution';
import PracticeScramble from './PracticeScramble';
import PracticeHintControls from './PracticeHintControls';

interface PracticeProps {
  set: AlgorithmSet;
  data: PracticeData;
  update(change: (previous: PracticeData) => PracticeData): void;
  onCases(): void;
  onEdit(id: number): void;
  onHistory?(id: number): void;
  notify(message: string): void;
}

export default function Practice({
  set,
  data,
  update,
  onCases,
  onEdit,
  onHistory,
  notify,
}: PracticeProps) {
  const { setup, busy, error, revealed, setRevealed, generate } = usePractice(data, set);
  const [copied, setCopied] = useState(false);
  const [cubeVisible, setCubeVisible] = useState(data.settings.showCubeByDefault);
  const ids = data.drillCaseId !== null ? [data.drillCaseId] : getPracticeIds(data, set);
  const definition = setup ? findCase(set, setup.caseId) : null;
  const timer = usePracticeTimer(
    setup,
    data.settings.timerEnabled,
    busy || Boolean(error),
    (attempt) => {
      if (!setup || setup.caseId !== attempt.caseId) return;
      update((previous) =>
        addExecutionTime(previous, attempt.caseId, {
          id: attempt.id,
          recordedAt: attempt.recordedAt,
          milliseconds: attempt.milliseconds,
          algorithm: data.cases[attempt.caseId].algorithm,
          solution: setup.solution,
          mode: 'free',
          outcome: 'success',
        }),
      );
    },
  );
  const timingSummary = useMemo(
    () =>
      setup
        ? executionSummary(data.execution[setup.caseId], data.cases[setup.caseId].algorithm)
        : undefined,
    [data.execution, data.cases, setup],
  );
  const caseVisible = data.drillCaseId !== null || !data.settings.hideCaseUntilReveal || revealed;
  const hintsDisabled = !setup || busy || Boolean(error);
  const cubeId = useId();
  const algorithmId = useId();

  useEffect(() => {
    setCubeVisible(!busy && data.settings.showCubeByDefault);
  }, [setup, busy, data.settings.showCubeByDefault]);

  useEffect(() => {
    function ignored(event: KeyboardEvent) {
      const target = event.target;
      return (
        document.querySelector('dialog[open]') ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        (target instanceof HTMLElement &&
          (target.isContentEditable ||
            ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(target.tagName)))
      );
    }
    function keyDown(event: KeyboardEvent) {
      if (ignored(event) || busy) return;
      if (event.code === 'Space') {
        event.preventDefault();
        if (event.repeat) return;
        if (data.settings.timerEnabled) timer.press();
        else void generate();
      } else if (!event.repeat && event.code === 'KeyN' && !timer.running && !timer.holding) {
        void generate();
      } else if (!event.repeat && event.code === 'Enter' && !hintsDisabled) {
        event.preventDefault();
        setRevealed((value) => !value);
      } else if (!event.repeat && event.code === 'KeyC' && !hintsDisabled) {
        setCubeVisible((value) => !value);
      } else if (!event.repeat && event.code === 'KeyR' && !timer.running && !timer.holding) {
        void generate(true);
      } else if (event.code === 'Escape') timer.cancelHold();
    }
    function keyUp(event: KeyboardEvent) {
      if (event.code !== 'Space') return;
      if (document.querySelector('dialog[open]')) {
        timer.cancelHold();
        return;
      }
      if (ignored(event)) return;
      if (data.settings.timerEnabled) {
        event.preventDefault();
        timer.release();
      }
    }
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    return () => {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
    };
  }, [
    busy,
    generate,
    setRevealed,
    hintsDisabled,
    data.settings.timerEnabled,
    timer.press,
    timer.release,
    timer.cancelHold,
    timer.running,
    timer.holding,
  ]);

  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  async function copy() {
    if (!setup) return;
    try {
      await navigator.clipboard.writeText(setup.scramble);
      setCopied(true);
    } catch {
      notify('Clipboard unavailable. You can select and copy the scramble directly.');
    }
  }

  return (
    <>
      <div className="focused-practice-heading solve-focus-fade">
        <h1>
          {data.drillCaseId !== null
            ? `${findCase(set, data.drillCaseId).label} execution`
            : `${set.name} practice`}
        </h1>
        <button className="text-button" onClick={onCases}>
          <Layers3 size={14} />
          <span className="practice-selection-count">
            <strong>{ids.length}</strong> {ids.length === 1 ? 'case' : 'cases'}{' '}
            {data.drillCaseId !== null ? 'in this drill' : 'selected for practice'}
          </span>
        </button>
      </div>
      {data.drillCaseId !== null && (
        <div className="execution-drill-banner solve-focus-fade">
          <span>
            Single-case drill · your saved selection is unchanged. Start solved, and solve the cube
            again after a mistake.
          </span>
          <button
            className="text-button"
            onClick={() => update((previous) => ({ ...previous, drillCaseId: null }))}
          >
            Back to selected cases
          </button>
        </div>
      )}
      <section className="practice-stage" aria-label={`${set.name} practice`} aria-busy={busy}>
        <PracticeScramble
          f2l={set.trainerId === '333-f2l'}
          scramble={setup?.scramble}
          busy={busy}
          error={error}
          copied={copied}
          onCopy={() => void copy()}
        />

        {error ? (
          <div className="practice-empty" role="alert">
            <RefreshCw size={26} />
            <h2>Let’s try that again.</h2>
            <p>{error}</p>
            <div className="button-row">
              <button className="button button--primary" onClick={() => void generate()}>
                Try again
              </button>
              <button
                className="button button--subtle"
                onClick={() =>
                  update((previous) => ({
                    ...previous,
                    settings: { ...previous.settings, scrambleStyle: 'quick' },
                  }))
                }
              >
                Use quick setups
              </button>
            </div>
          </div>
        ) : ids.length === 0 ? (
          <div className="practice-empty practice-empty--compact">
            <Layers3 size={27} />
            <h2>Choose your practice cases.</h2>
            <p>
              Add the cases you want to drill. Then each next case is drawn randomly from your
              selection.
            </p>
            <button className="button button--primary" onClick={onCases}>
              Choose cases <ArrowRight size={17} />
            </button>
          </div>
        ) : (
          <>
            {data.settings.timerEnabled && (
              <PracticeTimer
                timer={timer}
                disabled={!setup || busy || Boolean(error)}
                summary={timingSummary}
                targetMs={setup ? data.execution[setup.caseId].targetMs : undefined}
                onHistory={setup ? () => (onHistory ?? onEdit)(setup.caseId) : undefined}
              />
            )}
            <div className="practice-case-line solve-focus-fade" hidden={!cubeVisible && !revealed}>
              <span className="current-case-number">
                {caseVisible && definition ? `${set.name} ${definition.code}` : 'Mystery case'}
              </span>
              <button
                className="text-button"
                aria-label="Edit current algorithm"
                disabled={hintsDisabled || !caseVisible || timer.running}
                onClick={() => setup && onEdit(setup.caseId)}
              >
                <Pencil size={13} />
                Edit
              </button>
            </div>
            <div
              className={`practice-hints solve-focus-fade ${cubeVisible || revealed ? 'practice-hints--open' : ''} ${cubeVisible && revealed ? 'practice-hints--both' : ''}`}
            >
              {cubeVisible && setup && (
                <section className="practice-cube" id={cubeId} aria-label="Cube orientation">
                  <CaseDiagram
                    diagram={setup.diagram}
                    label={
                      setup.diagram.kind === 'f2l'
                        ? 'Current case in the scramble’s actual orientation'
                        : 'Current case in the scramble’s actual orientation; front at the bottom'
                    }
                  />
                  <span className="diagram-caption">
                    {setup.diagram.kind === 'f2l' ? (
                      <>
                        CORNER VIEW <span>FRONT-RIGHT SLOT</span>
                      </>
                    ) : (
                      <>
                        TOP VIEW <span>↓ FRONT</span>
                      </>
                    )}
                  </span>
                  <p>
                    {setup.diagram.kind === 'f2l'
                      ? 'The outlined slot is front-right.'
                      : 'Use this grip to recognise the case.'}
                  </p>
                </section>
              )}
              {revealed && setup && (
                <section
                  className="algorithm-answer"
                  id={algorithmId}
                  aria-label="Algorithm solution"
                >
                  <span className="eyebrow">{definition?.name} · AUF INCLUDED</span>
                  <p data-testid="algorithm-answer">{setup.solution}</p>
                  <span>Start from the grip the scramble creates. U adjustments are included.</span>
                </section>
              )}
            </div>
          </>
        )}

        <div
          className="practice-control-dock solve-focus-fade"
          role="group"
          aria-label="Practice controls"
        >
          {ids.length > 0 && !error && (
            <PracticeHintControls
              cubeVisible={cubeVisible}
              revealed={revealed}
              disabled={hintsDisabled}
              cubeId={cubeId}
              algorithmId={algorithmId}
              onCube={() => setCubeVisible((value) => !value)}
              onAlgorithm={() => setRevealed((value) => !value)}
            />
          )}
          <div className="practice-actions">
            <button
              className="button button--subtle again-button"
              disabled={!setup || busy || timer.running || timer.holding}
              onClick={(event) => {
                if (event.detail > 0) event.currentTarget.blur();
                void generate(true);
              }}
            >
              <Repeat2 size={17} />
              Again <kbd>R</kbd>
            </button>
            <button
              className="button button--primary next-button"
              disabled={busy || ids.length === 0 || timer.running || timer.holding}
              onClick={(event) => {
                if (event.detail > 0) event.currentTarget.blur();
                void generate();
              }}
            >
              {busy && <LoaderCircle size={17} className="spin" />}Next case{' '}
              <ArrowRight size={18} />
              <kbd>{data.settings.timerEnabled ? 'N' : 'SPACE'}</kbd>
            </button>
          </div>
        </div>
      </section>
      <div className="practice-bottom-row solve-focus-fade">
        <p className="continuous-practice-note">{set.continuationHint}</p>
      </div>
      <div className="keyboard-note solve-focus-fade">
        <Keyboard size={15} />
        <span>
          <kbd>Space</kbd>
          {data.settings.timerEnabled ? 'hold / stop' : 'next case'} <span>·</span>
          <kbd>N</kbd>next <span>·</span>
          <kbd>C</kbd>cube <span>·</span>
          <kbd>Enter</kbd>algorithm
        </span>
      </div>
    </>
  );
}
