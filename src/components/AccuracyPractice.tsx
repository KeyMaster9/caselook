import { useEffect, useId, useMemo, useState, type ComponentProps } from 'react';
import { ArrowRight, Check, Target, X } from 'lucide-react';
import type Practice from './Practice';
import type { AlgorithmSet } from '../training/types';
import { findCase } from '../training/catalog';
import { getTrainer } from '../training/engines';
import { getPracticeIds } from '../lib/state';
import {
  acceptAccuracySetup,
  accuracyPercent,
  accuracyTotals,
  caseProgress,
  createAccuracySession,
  recordAccuracyResult,
  recoverAccuracySession,
  remainingAccuracyIds,
  startAccuracySession,
  type AccuracyOptions,
  type AccuracySession,
} from '../lib/accuracy';
import usePracticeTimer from '../hooks/usePracticeTimer';
import CaseDiagram from './CaseDiagram';
import PracticeTimer from './PracticeTimer';
import AccuracyResults from './AccuracyResults';
import Modal from './Modal';
import { addExecutionTime, executionSummary } from '../lib/execution';
import { formatTime } from '../lib/timer';
import PracticeScramble from './PracticeScramble';
import PracticeHintControls from './PracticeHintControls';

type Props = ComponentProps<typeof Practice>;

export default function AccuracyPractice(props: Props) {
  const { set, data, update, onCases } = props;
  const session = data.accuracy.session;
  const [configuring, setConfiguring] = useState(false);
  const [retryIds, setRetryIds] = useState<number[] | null>(null);
  const [past, setPast] = useState<AccuracySession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const ids = retryIds ?? getPracticeIds(data, set);

  useEffect(() => {
    if (!session || session.phase !== 'generating' || configuring || past) return;
    const current = session;
    let cancelled = false;
    setError(null);
    void getTrainer(set)
      .createSetup(
        findCase(set, current.currentCaseId!),
        current.algorithms[current.currentCaseId!],
        current.setupOptions,
      )
      .then((setup) => {
        if (cancelled) return;
        update((previous) => {
          const saved = previous.accuracy.session;
          if (!saved || saved.id !== current.id) return previous;
          return {
            ...previous,
            accuracy: {
              ...previous.accuracy,
              session: acceptAccuracySetup(saved, current.attempt, setup),
            },
          };
        });
      })
      .catch((failure: unknown) => {
        if (!cancelled)
          setError(failure instanceof Error ? failure.message : 'Unable to generate a setup.');
      });
    return () => {
      cancelled = true;
    };
  }, [session, set, update, configuring, past, retry]);

  function configure(failed: number[] | null = null) {
    setPast(null);
    setRetryIds(failed);
    setConfiguring(true);
  }
  function start(options: AccuracyOptions) {
    const next = createAccuracySession(
      set,
      ids,
      Object.fromEntries(ids.map((id) => [id, data.cases[id].algorithm])),
      { randomAuf: data.settings.randomAuf, style: data.settings.scrambleStyle },
      options,
    );
    update((previous) => ({
      ...previous,
      accuracy: startAccuracySession(previous.accuracy, next),
    }));
    setConfiguring(false);
    setRetryIds(null);
    setError(null);
  }
  function changeSession(change: (previous: AccuracySession) => AccuracySession) {
    update((previous) => {
      const saved = previous.accuracy.session;
      if (!saved || saved.id !== session?.id) return previous;
      return { ...previous, accuracy: { ...previous.accuracy, session: change(saved) } };
    });
  }
  function reportResult(attempt: number, correct: boolean) {
    const random = Math.random();
    update((previous) => {
      const saved = previous.accuracy.session;
      if (
        !saved ||
        saved.id !== session?.id ||
        saved.attempt !== attempt ||
        saved.phase !== 'attempt' ||
        !saved.setup ||
        saved.currentCaseId === null
      )
        return previous;
      const withTime = saved.pendingTime
        ? addExecutionTime(previous, saved.currentCaseId, {
            ...saved.pendingTime,
            algorithm: saved.algorithms[saved.currentCaseId],
            solution: saved.setup.solution,
            mode: 'accuracy',
            outcome: correct ? 'success' : 'mistake',
          })
        : previous;
      return {
        ...withTime,
        accuracy: {
          ...withTime.accuracy,
          session: recordAccuracyResult(saved, attempt, correct, () => random),
        },
      };
    });
  }

  return (
    <>
      {past ? (
        <>
          <button className="text-button accuracy-back" onClick={() => setPast(null)}>
            Back to current session
          </button>
          <AccuracyResults
            key={past.id}
            session={past}
            set={set}
            onRetry={configure}
            onNew={() => configure()}
          />
        </>
      ) : !session || configuring ? (
        <AccuracyConfiguration
          key={retryIds?.join(',') ?? 'selected'}
          set={set}
          ids={ids}
          options={data.accuracy}
          retrying={retryIds !== null}
          replacing={Boolean(session)}
          onStart={start}
          onCancel={
            session
              ? () => {
                  setConfiguring(false);
                  setRetryIds(null);
                }
              : undefined
          }
          onCases={onCases}
        />
      ) : session.phase === 'complete' || session.phase === 'ended' ? (
        <AccuracyResults
          key={session.id}
          session={session}
          set={set}
          onRetry={configure}
          onNew={() => configure()}
        />
      ) : (
        <AccuracyAttempt
          key={`${session.id}/${session.attempt}`}
          {...props}
          session={session}
          error={error}
          onRetry={() => setRetry((value) => value + 1)}
          changeSession={changeSession}
          onResult={reportResult}
        />
      )}
      {data.accuracy.history.length > 0 && (
        <details className="accuracy-history solve-focus-fade">
          <summary>Previous sessions ({data.accuracy.history.length})</summary>
          {data.accuracy.history.map((saved, index) => {
            const totals = accuracyTotals(saved);
            return (
              <button
                key={saved.id}
                className="text-button"
                onClick={() => {
                  setConfiguring(false);
                  setPast(saved);
                }}
              >
                Session {data.accuracy.history.length - index} ·{' '}
                {new Date(saved.startedAt).toLocaleDateString()} · {saved.caseIds.length} cases ·{' '}
                {accuracyPercent(totals.correct, totals.attempts)} ·{' '}
                {saved.phase === 'complete' ? 'Completed' : 'Ended early'}
              </button>
            );
          })}
          <p className="accuracy-help">The five most recent previous sessions are kept.</p>
        </details>
      )}
    </>
  );
}

function AccuracyConfiguration({
  set,
  ids,
  options,
  retrying,
  replacing,
  onStart,
  onCancel,
  onCases,
}: {
  set: AlgorithmSet;
  ids: number[];
  options: AccuracyOptions;
  retrying: boolean;
  replacing: boolean;
  onStart(options: AccuracyOptions): void;
  onCancel?: () => void;
  onCases(): void;
}) {
  const [target, setTarget] = useState(String(options.target));
  const [rule, setRule] = useState(options.rule);
  const valid = Number.isInteger(Number(target)) && Number(target) >= 1 && Number(target) <= 20;
  return (
    <section className="accuracy-configuration" aria-label="Accuracy session setup">
      <div className="accuracy-title">
        <Target size={24} />
        <h1>{retrying ? 'Practise your mistakes.' : 'Make accuracy a habit.'}</h1>
      </div>
      <p>
        Apply a scramble, execute your algorithm, then report whether you got it right. Clear every
        case by reaching your target.
      </p>
      <div className="accuracy-pool">
        <strong>
          {ids.length} {set.name} {ids.length === 1 ? 'case' : 'cases'}
        </strong>
        <span>
          {retrying
            ? 'Only cases you made mistakes on last time.'
            : 'From your selected practice set.'}
        </span>
        <button className="text-button" onClick={onCases}>
          Choose cases
        </button>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (valid && ids.length) onStart({ target: Number(target), rule });
        }}
      >
        <div className="accuracy-settings">
          <label>
            Successes per case
            <input
              aria-label="Successes per case"
              type="number"
              min={1}
              max={20}
              step={1}
              required
              value={target}
              onChange={(event) => setTarget(event.target.value)}
            />
          </label>
          <label>
            Count
            <select
              aria-label="Success counting rule"
              value={rule}
              onChange={(event) => setRule(event.target.value as AccuracyOptions['rule'])}
            >
              <option value="consecutive">Consecutive successes</option>
              <option value="total">Total successes</option>
            </select>
          </label>
        </div>
        <p className="accuracy-help">
          {rule === 'consecutive'
            ? 'A mistake resets only that case’s streak to zero. Its accuracy statistics are kept.'
            : 'Successes accumulate. A mistake is recorded, but does not remove earlier successes.'}{' '}
          Cases are drawn equally from those still remaining.
        </p>
        <p className="accuracy-help">
          <strong>Start with a solved cube.</strong> Cases and algorithms are fixed for this
          session. Clearing them never changes your case selection or learning status. Results are
          self-reported, not detected by the app.
        </p>
        {replacing && (
          <p className="accuracy-help">
            Starting a new session saves the previous session in history.
          </p>
        )}
        <div className="accuracy-summary-actions">
          <button className="button button--primary" type="submit" disabled={!ids.length || !valid}>
            Start accuracy session <ArrowRight size={16} />
          </button>
          {onCancel && (
            <button type="button" className="button button--subtle" onClick={onCancel}>
              Back to session
            </button>
          )}
        </div>
      </form>
      {!ids.length && (
        <p role="status" className="accuracy-help">
          Add cases in the case library before starting.
        </p>
      )}
    </section>
  );
}

function AccuracyAttempt({
  set,
  data,
  notify,
  onEdit,
  onHistory,
  session,
  error,
  onRetry,
  changeSession,
  onResult,
}: Props & {
  session: AccuracySession;
  error: string | null;
  onRetry(): void;
  changeSession(change: (previous: AccuracySession) => AccuracySession): void;
  onResult(attempt: number, correct: boolean): void;
}) {
  const setup = session.setup;
  const busy = session.phase === 'generating';
  const recovery = session.phase === 'recovery';
  const [cubeVisible, setCubeVisible] = useState(data.settings.showCubeByDefault);
  const [revealed, setRevealed] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const cubeId = useId();
  const algorithmId = useId();
  const timer = usePracticeTimer(
    setup,
    data.settings.timerEnabled,
    busy || recovery || Boolean(error) || finishOpen,
    (attempt) => {
      if (attempt.milliseconds <= 0) return;
      changeSession((saved) =>
        saved.phase === 'attempt' && saved.attempt === session.attempt
          ? {
              ...saved,
              pendingTime: {
                id: attempt.id,
                milliseconds: attempt.milliseconds,
                recordedAt: attempt.recordedAt,
              },
            }
          : saved,
      );
    },
  );
  const timingSummary = useMemo(
    () =>
      setup
        ? executionSummary(data.execution[setup.caseId], session.algorithms[setup.caseId])
        : undefined,
    [data.execution, setup, session.algorithms],
  );
  const remaining = remainingAccuracyIds(session);
  const totals = accuracyTotals(session);
  const definition = setup ? findCase(set, setup.caseId) : null;

  function toggleAlgorithm() {
    if (!setup || busy) return;
    if (!revealed && session.phase === 'attempt' && !session.usedHint)
      changeSession((saved) =>
        saved.attempt === session.attempt && saved.phase === 'attempt'
          ? { ...saved, usedHint: true }
          : saved,
      );
    setRevealed((value) => !value);
  }

  useEffect(() => {
    function ignore(event: KeyboardEvent) {
      const target = event.target;
      return (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        document.querySelector('dialog[open]') ||
        (target instanceof HTMLElement &&
          (target.isContentEditable ||
            ['BUTTON', 'INPUT', 'TEXTAREA', 'SELECT', 'A'].includes(target.tagName)))
      );
    }
    function down(event: KeyboardEvent) {
      if (ignore(event) || busy) return;
      if (event.code === 'Space' && data.settings.timerEnabled) {
        event.preventDefault();
        if (!event.repeat) timer.press();
      }
      if (event.repeat) return;
      if (event.code === 'Enter') {
        event.preventDefault();
        toggleAlgorithm();
      }
      if (event.code === 'KeyC') setCubeVisible((value) => !value);
      if (event.code === 'Escape') timer.cancelHold();
    }
    function up(event: KeyboardEvent) {
      if (event.code === 'Space') {
        if (ignore(event)) timer.cancelHold();
        else if (data.settings.timerEnabled) {
          event.preventDefault();
          timer.release();
        }
      }
    }
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  });
  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  function result(correct: boolean) {
    timer.stop();
    timer.cancelHold();
    if (!correct) {
      setCubeVisible(false);
      setRevealed(false);
    }
    onResult(session.attempt, correct);
  }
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
        <h1>{set.name} accuracy</h1>
        <button className="text-button" onClick={() => setFinishOpen(true)}>
          Finish session
        </button>
      </div>
      <div
        className="accuracy-session-progress solve-focus-fade"
        aria-label="Accuracy session progress"
      >
        <span>
          <strong>{remaining.length}</strong> of {session.caseIds.length}{' '}
          {session.caseIds.length === 1 ? 'case' : 'cases'} remaining
        </span>
        <span>
          {session.target} {session.rule === 'consecutive' ? 'in a row' : 'total'} per case
        </span>
        <progress
          aria-label="Cases cleared"
          value={session.caseIds.length - remaining.length}
          max={session.caseIds.length}
        />
      </div>
      <p className="accuracy-last-result solve-focus-fade" role="status">
        {session.lastResult
          ? `${findCase(set, session.lastResult.caseId).label}: ${session.lastResult.correct ? (session.lastResult.retired ? 'target reached — out of this session’s mix.' : 'correct — progress saved.') : session.rule === 'consecutive' ? 'mistake recorded — this case’s streak reset.' : 'mistake recorded — earlier successes kept.'}`
          : 'Apply each scramble once. Report the result after attempting the algorithm.'}
      </p>
      <section
        className="practice-stage practice-stage--accuracy"
        aria-label={`${set.name} accuracy practice`}
        aria-busy={busy && !error}
      >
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
            <h2>Setup could not be generated.</h2>
            <p>{error}</p>
            <p>No attempt has been counted.</p>
            <button className="button button--primary" onClick={onRetry}>
              Try again
            </button>
          </div>
        ) : (
          <>
            {data.settings.timerEnabled && !recovery && (
              <PracticeTimer
                timer={timer}
                disabled={!setup || busy || recovery}
                summary={timingSummary}
                targetMs={setup ? data.execution[setup.caseId].targetMs : undefined}
                onHistory={setup ? () => (onHistory ?? onEdit)(setup.caseId) : undefined}
                canReset={Boolean(session.pendingTime)}
                onReset={() => changeSession((saved) => ({ ...saved, pendingTime: null }))}
              />
            )}
            {session.pendingTime && !recovery && (
              <p className="execution-pending solve-focus-fade" role="status">
                Recorded {formatTime(session.pendingTime.milliseconds)} s. Saved to history when you
                report the result.
              </p>
            )}
            <div className="practice-case-line solve-focus-fade">
              <span className="current-case-number">
                {definition && (!data.settings.hideCaseUntilReveal || revealed || recovery)
                  ? definition.label
                  : 'Mystery case'}
              </span>
              <span className="accuracy-case-progress" data-testid="accuracy-case-progress">
                {setup
                  ? `${Math.min(caseProgress(session, setup.caseId), session.target)}/${session.target} ${session.rule === 'consecutive' ? 'in a row' : 'correct'}`
                  : 'Getting ready'}
              </span>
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
                  <span>
                    {recovery
                      ? 'This solves the original setup, not an arbitrary state after a mistake.'
                      : 'Start from the scramble’s grip. Hints are logged separately, not counted as failures.'}
                  </span>
                </section>
              )}
            </div>
            {recovery && (
              <section className="accuracy-recovery solve-focus-fade" aria-label="Cube recovery">
                <h2>Reset your cube before continuing.</h2>
                <p>
                  The mistake has been counted once. Solve the cube completely before applying
                  another scramble—the original solution may not fix a misexecuted attempt.
                </p>
              </section>
            )}
            <div
              className="practice-control-dock solve-focus-fade"
              role="group"
              aria-label="Practice controls"
            >
              <PracticeHintControls
                cubeVisible={cubeVisible}
                revealed={revealed}
                disabled={!setup || busy}
                cubeId={cubeId}
                algorithmId={algorithmId}
                onCube={() => setCubeVisible((value) => !value)}
                onAlgorithm={toggleAlgorithm}
              />
              {recovery ? (
                <div className="practice-actions">
                  <button
                    className="button button--primary"
                    onClick={() => {
                      const random = Math.random();
                      changeSession((saved) => recoverAccuracySession(saved, () => random));
                    }}
                  >
                    Cube solved — continue <ArrowRight size={16} />
                  </button>
                </div>
              ) : (
                <div className="practice-actions accuracy-result-actions">
                  <button
                    className="button button--subtle"
                    disabled={!setup || busy || timer.holding}
                    onClick={() => result(false)}
                  >
                    <X size={17} />
                    Made a mistake
                  </button>
                  <button
                    className="button button--primary"
                    disabled={!setup || busy || timer.holding}
                    onClick={() => result(true)}
                  >
                    <Check size={17} />
                    Completed {set.name}
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </section>
      <div className="practice-bottom-row solve-focus-fade">
        <p className="continuous-practice-note">
          {set.continuationHint} Resuming the same cube? Don’t apply this setup twice. If your cube
          has changed, solve it and reapply this setup once.
        </p>
      </div>
      <p className="accuracy-help accuracy-live-totals solve-focus-fade">
        {totals.attempts} attempts · {totals.mistakes} mistakes ·{' '}
        {accuracyPercent(totals.correct, totals.attempts)} accuracy. Switch to Free practice to
        pause; your session is saved automatically.
      </p>
      {finishOpen && (
        <Modal title="Finish this session?" onClose={() => setFinishOpen(false)}>
          <p className="modal-copy">
            See your results so far. The current unreported attempt will not count as a success or a
            mistake. Your case selection and learning progress stay unchanged.
          </p>
          <footer className="modal-footer">
            <button className="button button--subtle" onClick={() => setFinishOpen(false)}>
              Keep practising
            </button>
            <button
              className="button button--primary"
              onClick={() =>
                changeSession((saved) => ({
                  ...saved,
                  phase: 'ended',
                  endedAt: Date.now(),
                  pendingTime: null,
                }))
              }
            >
              Finish and see results
            </button>
          </footer>
        </Modal>
      )}
    </>
  );
}
