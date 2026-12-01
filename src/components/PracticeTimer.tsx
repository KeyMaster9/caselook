import { Play, RotateCcw, Square, Timer } from 'lucide-react';
import type usePracticeTimer from '../hooks/usePracticeTimer';
import { formatTime } from '../lib/timer';

interface PracticeTimerProps {
  timer: ReturnType<typeof usePracticeTimer>;
  disabled: boolean;
}

export default function PracticeTimer({ timer, disabled }: PracticeTimerProps) {
  return (
    <section
      className={`practice-timer practice-timer--compact ${timer.running ? 'practice-timer--running' : ''} ${timer.armed ? 'practice-timer--armed' : ''}`}
      aria-label="Practice timer"
    >
      <div className="timer-heading">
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
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary) return;
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          timer.press();
        }}
        onPointerUp={timer.release}
        onPointerCancel={timer.cancelHold}
        onLostPointerCapture={timer.cancelHold}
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
        onBlur={timer.cancelHold}
        onClick={(event) => {
          // Assistive-technology activation has no pointer hold sequence.
          if (event.detail === 0) {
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
        <span className="timer-instruction">
          {timer.running ? <Square size={13} /> : <Play size={13} />}
          {timer.running
            ? 'Tap or press Space to stop'
            : timer.armed
              ? 'Release to start'
              : 'Hold, then release to start'}
        </span>
      </button>
      <div className="timer-footer">
        <span>Apply the scramble first. Time your algorithm, not the setup.</span>
        <button
          className="text-button"
          onClick={timer.reset}
          disabled={disabled || (timer.elapsed === 0 && !timer.running)}
          aria-label="Reset timer"
        >
          <RotateCcw size={13} />
          Reset
        </button>
      </div>
      {timer.attempts.length > 0 && (
        <div className="timer-recent">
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
