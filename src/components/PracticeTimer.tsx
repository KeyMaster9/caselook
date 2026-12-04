import { useEffect, useRef } from 'react';
import { Play, RotateCcw, Square, Timer } from 'lucide-react';
import type usePracticeTimer from '../hooks/usePracticeTimer';
import { formatTime } from '../lib/timer';
import type { ExecutionSummary } from '../lib/execution';
import useTimerFocus from '../hooks/useTimerFocus';

interface PracticeTimerProps {
  timer: ReturnType<typeof usePracticeTimer>;
  disabled: boolean;
  summary?: ExecutionSummary;
  targetMs?: number;
  onHistory?(): void;
  onReset?(): void;
  canReset?: boolean;
}

export default function PracticeTimer({
  timer,
  disabled,
  summary,
  targetMs,
  onHistory,
  onReset,
  canReset = false,
}: PracticeTimerProps) {
  const activePointer = useRef<number | null>(null);
  const ignoreStartingClick = useTimerFocus(timer.running, timer.armed, timer.stop, () => {
    timer.reset();
    onReset?.();
  });
  useEffect(() => {
    const clearPointer = () => {
      activePointer.current = null;
    };
    const whenHidden = () => {
      if (document.hidden) clearPointer();
    };
    window.addEventListener('blur', clearPointer);
    document.addEventListener('visibilitychange', whenHidden);
    return () => {
      window.removeEventListener('blur', clearPointer);
      document.removeEventListener('visibilitychange', whenHidden);
    };
  }, []);
  useEffect(() => {
    if (disabled) activePointer.current = null;
  }, [disabled]);
  return (
    <section
      className={`practice-timer practice-timer--compact ${timer.running ? 'practice-timer--running' : ''} ${timer.armed ? 'practice-timer--armed' : ''}`}
      aria-label="Practice timer"
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="timer-heading solve-focus-fade">
        <span className="eyebrow">
          <Timer size={14} /> EXECUTION TIMER
        </span>
        <span role="status">
          {timer.running
            ? 'Running'
            : timer.armed
              ? 'Release to start'
              : timer.holding
                ? 'Keep holding…'
                : timer.finished
                  ? 'Time recorded'
                  : 'Hold to get ready'}
        </span>
      </div>
      <button
        className="timer-display"
        draggable={false}
        onDragStart={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary || activePointer.current !== null) return;
          event.preventDefault();
          activePointer.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
          timer.press();
        }}
        onPointerMove={(event) => {
          if (event.pointerId !== activePointer.current) return;
          const rect = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < rect.left - 12 ||
            event.clientX > rect.right + 12 ||
            event.clientY < rect.top - 12 ||
            event.clientY > rect.bottom + 12
          ) {
            activePointer.current = null;
            timer.cancelHold();
            if (event.currentTarget.hasPointerCapture(event.pointerId))
              event.currentTarget.releasePointerCapture(event.pointerId);
          }
        }}
        onPointerUp={(event) => {
          if (event.pointerId !== activePointer.current) return;
          event.preventDefault();
          activePointer.current = null;
          ignoreStartingClick();
          timer.release();
        }}
        onPointerCancel={(event) => {
          if (event.pointerId !== activePointer.current) return;
          activePointer.current = null;
          timer.cancelHold();
        }}
        onLostPointerCapture={(event) => {
          if (event.pointerId !== activePointer.current) return;
          activePointer.current = null;
          timer.cancelHold();
        }}
        onKeyDown={(event) => {
          if (event.code === 'Escape') {
            event.preventDefault();
            timer.cancelHold();
            return;
          }
          if (event.code !== 'Space' && event.code !== 'Enter') return;
          event.preventDefault();
          if (!event.repeat) timer.press();
        }}
        onKeyUp={(event) => {
          if (event.code !== 'Space' && event.code !== 'Enter') return;
          event.preventDefault();
          timer.release();
        }}
        onBlur={() => {
          activePointer.current = null;
          timer.cancelHold();
        }}
        onClick={(event) => {
          // Assistive-technology activation has no pointer hold sequence.
          if (event.detail === 0 && !(event.nativeEvent as PointerEvent).pointerType) {
            if (timer.running) timer.stop();
            else timer.start();
          }
        }}
        disabled={disabled}
        aria-label={timer.running ? 'Stop timer' : 'Hold to start timer'}
      >
        <span className="timer-digits" data-testid="timer-value">
          {formatTime(timer.elapsed)}
        </span>
        <span className="timer-instruction solve-focus-fade">
          {timer.running ? <Square size={13} /> : <Play size={13} />}
          {timer.running
            ? 'Tap anywhere or press Space to stop'
            : timer.armed
              ? 'Release to start'
              : 'Hold, then release to start'}
        </span>
      </button>
      {summary && targetMs !== undefined && (
        <div
          className="timer-saved-summary solve-focus-fade"
          role="group"
          aria-label="Saved execution statistics"
        >
          <span>
            {summary.count} saved · Mean{' '}
            {summary.mean === null ? '—' : `${formatTime(summary.mean)} s`} · Best{' '}
            {summary.best === null ? '—' : `${formatTime(summary.best)} s`} · Ao12{' '}
            {summary.ao12 === null ? `— (${summary.count}/12)` : `${formatTime(summary.ao12)} s`}
          </span>
          <span>
            Goal: under {formatTime(targetMs)} s ·{' '}
            {summary.recentMean === null
              ? `${summary.count}/5 for a recent mean`
              : `Mean of 5: ${formatTime(summary.recentMean)} s${summary.atGoal ? ' · At goal' : ''}`}
          </span>
        </div>
      )}
      <div className="timer-footer solve-focus-fade">
        <span>Apply the scramble first. Time your algorithm, not the setup.</span>
        <div className="timer-tools">
          {onHistory && (
            <button
              className="text-button"
              disabled={disabled || timer.running || timer.holding}
              onClick={onHistory}
            >
              Execution history
            </button>
          )}
          <button
            className="text-button"
            onClick={() => {
              timer.reset();
              onReset?.();
            }}
            disabled={disabled || (timer.elapsed === 0 && !timer.running && !canReset)}
            aria-label="Reset timer"
          >
            <RotateCcw size={13} />
            Reset
          </button>
        </div>
      </div>
      {timer.attempts.length > 0 && (
        <div className="timer-recent solve-focus-fade">
          <span className="eyebrow">RECENT · THIS VISIT</span>
          <ol aria-label="Recent times">
            {timer.attempts
              .slice(-5)
              .reverse()
              .map((attempt) => (
                <li key={attempt.id}>
                  <span>{attempt.label}</span>
                  <strong>{formatTime(attempt.milliseconds)}</strong>
                </li>
              ))}
          </ol>
        </div>
      )}
    </section>
  );
}
