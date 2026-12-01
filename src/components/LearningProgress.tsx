import { getCounts, type SetProgress } from '../lib/state';
import type { AlgorithmSet } from '../training/types';

export default function LearningProgress({ data, set }: { data: SetProgress; set: AlgorithmSet }) {
  const counts = getCounts(data, set);
  const total = set.cases.length;
  const rows = [
    { label: 'Total cases', value: total, className: 'learning-progress--total' },
    { label: 'In progress', value: counts.learning, className: 'learning-progress--learning' },
    { label: 'Complete', value: counts.known, className: 'learning-progress--complete' },
  ];
  return (
    <div className="learning-progress" aria-label="Learning progress">
      {rows.map((row) => (
        <div className={`learning-progress-row ${row.className}`} key={row.label}>
          <div>
            <span>{row.label}</span>
            <strong>
              {row.value}
              <span> / {total}</span>
            </strong>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-label={row.label}
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={row.value}
            aria-valuetext={`${row.value} of ${total} cases`}
          >
            <span style={{ width: `${(row.value / total) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
