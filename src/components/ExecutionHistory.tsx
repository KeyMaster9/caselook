import { useMemo, useState } from 'react';
import { ArrowRight, Check, Timer } from 'lucide-react';
import {
  executionAlgorithmKey,
  executionSummary,
  executionTrend,
  type CaseExecution,
  type ExecutionTime,
  type ExecutionOutcome,
} from '../lib/execution';
import { formatTime } from '../lib/timer';

export default function ExecutionHistory({
  history,
  algorithm,
  label,
  onChange,
  onDrill,
}: {
  history: CaseExecution;
  algorithm: string;
  label: string;
  onChange(change: (previous: CaseExecution) => CaseExecution): void;
  onDrill(): void;
}) {
  const preferredKey = executionAlgorithmKey(algorithm);
  const [chosenKey, setChosenKey] = useState(preferredKey);
  const [target, setTarget] = useState(String(history.targetMs / 1000));
  const [saved, setSaved] = useState(false);
  const [all, setAll] = useState(false);
  const versions = useMemo(() => {
    const map = new Map([[executionAlgorithmKey(algorithm), algorithm]]);
    for (const time of history.times) {
      const key = executionAlgorithmKey(time.algorithm);
      if (!map.has(key)) map.set(key, time.algorithm);
    }
    return map;
  }, [algorithm, history.times]);
  const chosen = versions.get(chosenKey) ?? algorithm;
  const summary = useMemo(() => executionSummary(history, chosen), [history, chosen]);
  const shown = [...summary.times].reverse().slice(0, all ? 200 : 10);
  const targetMs = Math.round(Number(target) * 1000);
  const validTarget =
    target.trim() !== '' && Number.isFinite(targetMs) && targetMs >= 10 && targetMs <= 60000;

  function outcome(id: string, next: ExecutionOutcome) {
    onChange((previous) => ({
      ...previous,
      times: previous.times.map((time) => (time.id === id ? { ...time, outcome: next } : time)),
    }));
  }

  return (
    <section className="execution-history" aria-label={`${label} execution history`}>
      <div className="execution-heading">
        <h3>
          <Timer size={17} />
          Execution history
        </h3>
        <button className="text-button" onClick={onDrill}>
          Practise current algorithm <ArrowRight size={14} />
        </button>
      </div>
      <p className="field-help">
        Time executions with the practice timer. Free-practice times are assumed successful; mark
        mistakes or exclude accidental recordings below. Accuracy-mode times are saved with your
        reported result.
      </p>
      {versions.size > 1 && (
        <label className="execution-version">
          Algorithm version
          <select
            aria-label="Execution algorithm version"
            value={versions.has(chosenKey) ? chosenKey : preferredKey}
            onChange={(event) => {
              setChosenKey(event.target.value);
              setAll(false);
            }}
          >
            {[...versions].map(([key, moves]) => (
              <option key={key} value={key}>
                {key === preferredKey ? 'Current' : 'Previous'} · {moves}
              </option>
            ))}
          </select>
        </label>
      )}
      <p className="execution-algorithm">{chosen}</p>
      <div className="execution-stats">
        <div>
          <strong>{summary.best === null ? '—' : `${formatTime(summary.best)} s`}</strong>
          <span>Personal best</span>
        </div>
        <div>
          <strong>{summary.mean === null ? '—' : `${formatTime(summary.mean)} s`}</strong>
          <span>Mean · {summary.count} successful</span>
        </div>
        <div>
          <strong>
            {summary.recentMean === null ? '—' : `${formatTime(summary.recentMean)} s`}
          </strong>
          <span>Mean of last 5</span>
        </div>
        <div>
          <strong>
            {summary.underGoal}/{summary.count}
          </strong>
          <span>Under {formatTime(history.targetMs)} s</span>
        </div>
        <div className="execution-stat-ao12">
          <strong>{summary.ao12 === null ? '—' : `${formatTime(summary.ao12)} s`}</strong>
          <span>
            Ao12 ·{' '}
            {summary.ao12 === null
              ? `${summary.count}/12 successful timings`
              : 'Latest 12 successful · fastest and slowest dropped'}
          </span>
        </div>
      </div>
      <form
        className="execution-target"
        onSubmit={(event) => {
          event.preventDefault();
          if (!validTarget) return;
          onChange((previous) => ({ ...previous, targetMs }));
          setSaved(true);
        }}
      >
        <label>
          Target (seconds)
          <input
            type="number"
            aria-label="Execution target in seconds"
            min="0.01"
            max="60"
            step="0.01"
            required
            value={target}
            onChange={(event) => {
              setTarget(event.target.value);
              setSaved(false);
            }}
          />
        </label>
        <button className="button button--small button--subtle" disabled={!validTarget}>
          Save target
        </button>
        {saved && (
          <span role="status">
            <Check size={13} />
            Target saved
          </span>
        )}
      </form>
      <p className="execution-goal-status">
        {summary.recentMean === null
          ? `Building a baseline: ${Math.min(summary.count, 5)}/5 successful timings.`
          : summary.atGoal
            ? `At goal: your latest 5 successful executions average under ${formatTime(history.targetMs)} s.`
            : `Keep practising: your latest 5 successful executions average ${formatTime(summary.recentMean)} s.`}
      </p>
      <ExecutionChart times={summary.successful} targetMs={history.targetMs} label={label} />
      <p className="field-help">
        Overall mean and mean of 5 are simple arithmetic means. Ao12 uses your latest 12 successful
        executions, drops one fastest and one slowest, and averages the remaining 10. Mistakes and
        excluded recordings are omitted, not treated as competition DNFs. A goal requires the latest
        5 successful times to average strictly below the target. Timings include any U adjustments
        you execute.
      </p>
      {summary.times.length > 0 && (
        <details className="execution-recordings">
          <summary>Recorded times ({summary.times.length})</summary>
          <div
            className="execution-time-table-wrap"
            tabIndex={0}
            role="region"
            aria-label={`${label} recorded execution times`}
          >
            <table className="execution-time-table">
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Time</th>
                  <th scope="col">Result</th>
                  <th scope="col">Moves</th>
                  <th scope="col">Correct recording</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((time) => (
                  <tr key={time.id}>
                    <td>
                      {new Date(time.recordedAt).toLocaleString()}
                      <small>
                        {time.mode === 'accuracy' ? 'Accuracy practice' : 'Free practice'}
                      </small>
                    </td>
                    <td>{formatTime(time.milliseconds)} s</td>
                    <td>
                      {time.outcome === 'success'
                        ? 'Successful'
                        : time.outcome === 'mistake'
                          ? 'Mistake'
                          : 'Excluded'}
                    </td>
                    <td>
                      <details>
                        <summary>View moves</summary>
                        <code>{time.solution}</code>
                      </details>
                    </td>
                    <td>
                      <div className="execution-record-actions">
                        <button
                          className="text-button"
                          aria-label={`${time.outcome === 'success' ? 'Mark mistake for' : 'Count as correct for'} recording ${time.id}`}
                          onClick={() =>
                            outcome(time.id, time.outcome === 'success' ? 'mistake' : 'success')
                          }
                        >
                          {time.outcome === 'success' ? 'Mark mistake' : 'Count as correct'}
                        </button>
                        {time.outcome !== 'excluded' && (
                          <button
                            className="text-button"
                            aria-label={`Exclude recording ${time.id}`}
                            onClick={() => outcome(time.id, 'excluded')}
                          >
                            Exclude
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {summary.times.length > 10 && (
            <button
              className="text-button execution-show-all"
              onClick={() => setAll((value) => !value)}
            >
              {all ? 'Show latest 10' : `Show all ${summary.times.length}`}
            </button>
          )}
        </details>
      )}
      <p className="field-help">
        History and targets save immediately, independently of case edits. Corrections here change
        execution statistics, not saved accuracy-session results. Different move sequences keep
        separate histories; changing trigger brackets does not split the same sequence. Up to 200
        recordings per case and 2,000 per algorithm set are kept; oldest recordings are removed when
        full.
      </p>
    </section>
  );
}

function ExecutionChart({
  times,
  targetMs,
  label,
}: {
  times: ExecutionTime[];
  targetMs: number;
  label: string;
}) {
  const recent = times.slice(-50);
  if (!recent.length)
    return (
      <div className="execution-chart-empty">
        Your execution trend will appear after your first successful timed attempt.
      </div>
    );
  const trend = executionTrend(recent);
  const left = 58,
    right = 622,
    top = 20,
    bottom = 188;
  const max =
    Math.max(
      targetMs,
      ...recent.map((time) => time.milliseconds),
      trend?.start ?? 0,
      trend?.end ?? 0,
    ) * 1.1;
  const x = (index: number) =>
    recent.length === 1
      ? (left + right) / 2
      : left + (index / (recent.length - 1)) * (right - left);
  const y = (milliseconds: number) => bottom - (milliseconds / max) * (bottom - top);
  const points = recent.map((time, index) => `${x(index)},${y(time.milliseconds)}`).join(' ');
  return (
    <figure className="execution-chart">
      <svg
        viewBox="0 0 640 230"
        role="img"
        aria-label={`${label} execution trend: latest ${recent.length} successful times in attempt order, target ${formatTime(targetMs)} seconds${trend ? ', with a fitted trend line' : ''}`}
      >
        <line x1={left} y1={top} x2={left} y2={bottom} className="execution-axis" />
        <line x1={left} y1={bottom} x2={right} y2={bottom} className="execution-axis" />
        <text x={left - 8} y={top + 4} textAnchor="end">
          {formatTime(max)} s
        </text>
        <text x={left - 8} y={bottom + 4} textAnchor="end">
          0.00 s
        </text>
        <line
          x1={left}
          y1={y(targetMs)}
          x2={right}
          y2={y(targetMs)}
          className="execution-goal-line"
        />
        <polyline points={points} className="execution-times-line" />
        {recent.map((time, index) => (
          <circle
            key={time.id}
            cx={x(index)}
            cy={y(time.milliseconds)}
            r={3}
            className="execution-time-point"
          >
            <title>{`Attempt ${index + 1}: ${formatTime(time.milliseconds)} s · ${new Date(time.recordedAt).toLocaleString()}`}</title>
          </circle>
        ))}
        {trend && (
          <line
            x1={left}
            y1={y(trend.start)}
            x2={right}
            y2={y(trend.end)}
            className="execution-trend-line"
          />
        )}
        <text x={left} y={216}>
          Older attempts
        </text>
        <text x={right} y={216} textAnchor="end">
          Latest
        </text>
      </svg>
      <figcaption>
        <span>● Successful executions</span>
        <span className="execution-target-legend">Target: under {formatTime(targetMs)} s</span>
        {trend ? (
          <span>Dashed line: fitted linear trend</span>
        ) : (
          <span>5 successful timings needed for a trend line</span>
        )}
      </figcaption>
    </figure>
  );
}
