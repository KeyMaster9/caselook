import { useState } from 'react';
import { ArrowRight, RotateCcw, Trophy } from 'lucide-react';
import type { AlgorithmSet } from '../training/types';
import {
  accuracyPercent,
  accuracyTotals,
  caseProgress,
  remainingAccuracyIds,
  type AccuracySession,
} from '../lib/accuracy';

export default function AccuracyResults({
  session,
  set,
  onRetry,
  onNew,
}: {
  session: AccuracySession;
  set: AlgorithmSet;
  onRetry(ids: number[]): void;
  onNew(): void;
}) {
  const [sort, setSort] = useState('mistakes');
  const totals = accuracyTotals(session);
  const failed = session.caseIds.filter((id) => session.stats[id].mistakes > 0);
  const rows = session.caseIds.map((id) => {
    const stats = session.stats[id];
    const attempts = stats.correct + stats.mistakes;
    return {
      id,
      ...stats,
      attempts,
      rate: attempts ? stats.correct / attempts : null,
      definition: set.cases.find((item) => item.id === id)!,
    };
  });
  rows.sort((a, b) => {
    if (sort === 'accuracy')
      return (a.rate ?? 2) - (b.rate ?? 2) || b.attempts - a.attempts || a.id - b.id;
    if (sort === 'best')
      return (b.rate ?? -1) - (a.rate ?? -1) || b.attempts - a.attempts || a.id - b.id;
    return b.mistakes - a.mistakes || (a.rate ?? 2) - (b.rate ?? 2) || a.id - b.id;
  });
  const mostMistakes = Math.max(0, ...rows.map((row) => row.mistakes));
  const lowest = Math.min(...rows.filter((row) => row.rate !== null).map((row) => row.rate!));
  const labels = (ids: number[]) =>
    ids.map((id) => set.cases.find((item) => item.id === id)!.label).join(', ');

  return (
    <section className="accuracy-results" aria-label="Accuracy results">
      <div className="accuracy-results-heading">
        <Trophy size={24} />
        <div>
          <h1>{session.phase === 'complete' ? 'Every case cleared.' : 'Session results'}</h1>
          <p>
            {session.caseIds.length - remainingAccuracyIds(session).length} of{' '}
            {session.caseIds.length} cases cleared · {session.target}{' '}
            {session.rule === 'consecutive' ? 'consecutive' : 'total'} successes each
          </p>
        </div>
      </div>
      <div className="accuracy-metrics">
        <div>
          <strong>{accuracyPercent(totals.correct, totals.attempts)}</strong>
          <span>Overall accuracy</span>
        </div>
        <div>
          <strong>{totals.attempts}</strong>
          <span>Attempts</span>
        </div>
        <div>
          <strong>{totals.mistakes}</strong>
          <span>Mistakes</span>
        </div>
        <div>
          <strong>{totals.hinted}</strong>
          <span>With algorithm hint</span>
        </div>
      </div>
      <p className="accuracy-help">
        Self-reported execution accuracy: correct attempts ÷ all recorded attempts. Hinted attempts
        still count as you reported them. Unattempted cases have no accuracy score.
      </p>
      {mostMistakes > 0 && (
        <div className="accuracy-insights">
          <p>
            <strong>Most mistakes:</strong>{' '}
            {labels(rows.filter((row) => row.mistakes === mostMistakes).map((row) => row.id))} (
            {mostMistakes} each)
          </p>
          <p>
            <strong>Lowest accuracy:</strong>{' '}
            {labels(rows.filter((row) => row.rate === lowest).map((row) => row.id))} (
            {accuracyPercent(lowest, 1)}). Compare attempt counts, too.
          </p>
        </div>
      )}
      <div className="accuracy-results-toolbar">
        <h2>Case breakdown</h2>
        <label>
          Sort by{' '}
          <select
            aria-label="Sort accuracy results"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="mistakes">Most mistakes</option>
            <option value="accuracy">Lowest accuracy</option>
            <option value="best">Highest accuracy</option>
          </select>
        </label>
      </div>
      <div
        className="accuracy-table-wrap"
        tabIndex={0}
        role="region"
        aria-label="Per-case accuracy breakdown"
      >
        <table className="accuracy-table">
          <thead>
            <tr>
              <th scope="col">Case</th>
              <th scope="col">Attempts</th>
              <th scope="col">Correct</th>
              <th scope="col">Mistakes</th>
              <th scope="col">Accuracy</th>
              <th scope="col">Hints</th>
              <th scope="col">Target</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <th scope="row">
                  <strong>{row.definition.label}</strong>
                  <small>{row.definition.name}</small>
                </th>
                <td>{row.attempts}</td>
                <td>{row.correct}</td>
                <td>{row.mistakes}</td>
                <td>{accuracyPercent(row.correct, row.attempts)}</td>
                <td>{row.hinted}</td>
                <td>
                  {Math.min(caseProgress(session, row.id), session.target)}/{session.target}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="accuracy-summary-actions">
        <button
          className="button button--primary"
          disabled={!failed.length}
          onClick={() => onRetry(failed)}
        >
          <RotateCcw size={16} />
          Practise mistakes again
        </button>
        <button className="button button--subtle" onClick={onNew}>
          New session <ArrowRight size={16} />
        </button>
      </div>
      <p className="accuracy-help">
        Your saved case selection and learning progress have not changed. Results stay on this
        device and are included in backups.
      </p>
    </section>
  );
}
