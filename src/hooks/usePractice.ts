import { useCallback, useEffect, useRef, useState } from 'react';
import { chooseCase, getPracticeIds, type PracticeData } from '../lib/state';
import { findCase } from '../training/catalog';
import { getTrainer } from '../training/engines';
import type { AlgorithmSet, TrainingSetup } from '../training/types';

export default function usePractice(data: PracticeData, set: AlgorithmSet) {
  const dataRef = useRef(data);
  dataRef.current = data;
  const setupRef = useRef<TrainingSetup | null>(null);
  const requestRef = useRef(0);
  const [setup, setSetup] = useState<TrainingSetup | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [sessionCount, setSessionCount] = useState(0);

  const generate = useCallback(
    async (repeat = false) => {
      const current = dataRef.current;
      const ids =
        current.drillCaseId !== null ? [current.drillCaseId] : getPracticeIds(current, set);
      const previousId = setupRef.current?.caseId ?? null;
      const id =
        repeat && previousId !== null && ids.includes(previousId)
          ? previousId
          : (current.drillCaseId ?? chooseCase(current, set));
      const request = ++requestRef.current;
      setRevealed(false);
      setError(null);
      if (id === null) {
        setupRef.current = null;
        setSetup(null);
        setBusy(false);
        return;
      }
      setBusy(true);
      try {
        const next = await getTrainer(set).createSetup(
          findCase(set, id),
          current.cases[id].algorithm,
          {
            randomAuf: current.settings.randomAuf,
            style: current.settings.scrambleStyle,
          },
        );
        if (request !== requestRef.current) {
          return;
        }
        setupRef.current = next;
        setSetup(next);
        setSessionCount((value) => value + 1);
      } catch (failure) {
        if (request === requestRef.current) {
          setError(
            failure instanceof Error
              ? failure.message
              : 'The scramble could not be generated. Please try again.',
          );
        }
      } finally {
        if (request === requestRef.current) {
          setBusy(false);
        }
      }
    },
    [set],
  );

  const ids = data.drillCaseId !== null ? [data.drillCaseId] : getPracticeIds(data, set);
  const configuration = JSON.stringify({
    pool: ids.map((id) => [id, data.cases[id].algorithm]),
    drillCaseId: data.drillCaseId,
    randomAuf: data.settings.randomAuf,
    style: data.settings.scrambleStyle,
  });

  useEffect(() => {
    void generate();
    return () => {
      requestRef.current += 1;
    };
  }, [configuration, generate]);

  return { setup, busy, error, revealed, setRevealed, sessionCount, generate };
}
