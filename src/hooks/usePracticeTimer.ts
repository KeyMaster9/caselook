import { useCallback, useEffect, useRef, useState } from 'react';
import type { TrainingSetup } from '../training/types';

export const TIMER_HOLD_MS = 300;
export interface TimerAttempt {
  id: string;
  caseId: number;
  label: string;
  milliseconds: number;
  recordedAt: number;
}

export default function usePracticeTimer(
  setup: TrainingSetup | null,
  enabled: boolean,
  unavailable: boolean,
  onFinish?: (attempt: TimerAttempt) => void,
) {
  const startedAt = useRef<number | null>(null);
  const heldAt = useRef<number | null>(null);
  const holdTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const attemptId = useRef(0);
  const timerId = useRef<string | null>(null);
  if (timerId.current === null)
    timerId.current = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  const finishCallback = useRef(onFinish);
  finishCallback.current = onFinish;
  const [running, setRunning] = useState(false);
  const [holding, setHolding] = useState(false);
  const [armed, setArmed] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [finished, setFinished] = useState(false);
  const [attempts, setAttempts] = useState<TimerAttempt[]>([]);

  const cancelHold = useCallback(() => {
    if (holdTimeout.current !== null) clearTimeout(holdTimeout.current);
    holdTimeout.current = null;
    heldAt.current = null;
    setHolding(false);
    setArmed(false);
  }, []);

  const reset = useCallback(() => {
    cancelHold();
    startedAt.current = null;
    setRunning(false);
    setElapsed(0);
    setFinished(false);
  }, [cancelHold]);

  useEffect(() => {
    reset();
  }, [setup, enabled, unavailable, reset]);
  useEffect(() => {
    const cancelWhenHidden = () => {
      if (document.hidden) cancelHold();
    };
    window.addEventListener('blur', cancelHold);
    document.addEventListener('visibilitychange', cancelWhenHidden);
    return () => {
      window.removeEventListener('blur', cancelHold);
      document.removeEventListener('visibilitychange', cancelWhenHidden);
      if (holdTimeout.current !== null) clearTimeout(holdTimeout.current);
    };
  }, [cancelHold]);

  useEffect(() => {
    if (!running) return;
    let frame: number;
    function tick() {
      if (startedAt.current !== null) {
        setElapsed(performance.now() - startedAt.current);
        frame = requestAnimationFrame(tick);
      }
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running]);

  const start = useCallback(() => {
    if (!enabled || unavailable || !setup || startedAt.current !== null) return;
    cancelHold();
    startedAt.current = performance.now();
    setElapsed(0);
    setFinished(false);
    setRunning(true);
  }, [enabled, unavailable, setup, cancelHold]);

  const stop = useCallback(() => {
    if (startedAt.current === null || !setup) return null;
    const milliseconds = performance.now() - startedAt.current;
    startedAt.current = null;
    setElapsed(milliseconds);
    setRunning(false);
    setFinished(true);
    const attempt = {
      id: `${timerId.current}/${++attemptId.current}`,
      caseId: setup.caseId,
      label: setup.label,
      milliseconds,
      recordedAt: Date.now(),
    };
    setAttempts((previous) => [...previous.slice(-11), attempt]);
    finishCallback.current?.(attempt);
    return attempt;
  }, [setup]);

  const press = useCallback(() => {
    if (!enabled || unavailable || !setup || heldAt.current !== null) return;
    if (startedAt.current !== null) {
      stop();
      return;
    }
    heldAt.current = performance.now();
    setHolding(true);
    setArmed(false);
    holdTimeout.current = setTimeout(() => {
      if (heldAt.current !== null) setArmed(true);
    }, TIMER_HOLD_MS);
  }, [enabled, unavailable, setup, stop]);

  const release = useCallback(() => {
    const ready = heldAt.current !== null && performance.now() - heldAt.current >= TIMER_HOLD_MS;
    cancelHold();
    if (ready) start();
  }, [cancelHold, start]);

  return {
    running,
    holding,
    armed,
    elapsed,
    finished,
    attempts,
    press,
    release,
    cancelHold,
    start,
    stop,
    reset,
  };
}
