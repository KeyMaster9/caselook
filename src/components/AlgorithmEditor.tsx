import { useEffect, useRef, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import type { AlgorithmCase, AlgorithmSet, CaseDiagramData } from '../training/types';
import { getTrainer } from '../training/engines';
import type { CaseProgress, CaseStatus } from '../lib/state';
import CaseDiagram from './CaseDiagram';
import Modal from './Modal';
import ExecutionHistory from './ExecutionHistory';
import type { CaseExecution } from '../lib/execution';

interface AlgorithmEditorProps {
  definition: AlgorithmCase;
  set: AlgorithmSet;
  progress: CaseProgress;
  diagram: CaseDiagramData;
  onSave(progress: CaseProgress): void;
  onClose(): void;
  execution: CaseExecution;
  onExecutionChange(change: (previous: CaseExecution) => CaseExecution): void;
  onDrill(): void;
  focusExecution?: boolean;
}

export default function AlgorithmEditor({
  definition,
  set,
  progress,
  diagram,
  onSave,
  onClose,
  execution,
  onExecutionChange,
  onDrill,
  focusExecution = false,
}: AlgorithmEditorProps) {
  const [algorithm, setAlgorithm] = useState(progress.algorithm);
  const [status, setStatus] = useState<CaseStatus>(progress.status);
  const [selected, setSelected] = useState(progress.selected);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const f2l = set.trainerId === '333-f2l';
  const sourceCase = set.name === 'PLL' ? definition.code : `${set.name}_${definition.id}`;
  const historyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!focusExecution) return;
    const frame = requestAnimationFrame(() =>
      historyRef.current?.scrollIntoView({ block: 'start' }),
    );
    return () => cancelAnimationFrame(frame);
  }, [focusExecution]);

  async function save() {
    setError('');
    setSaving(true);
    try {
      const validated = await getTrainer(set).validateAlgorithm(definition, algorithm);
      onSave({ status, algorithm: validated, selected });
      onClose();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'The algorithm could not be checked.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={definition.label} onClose={onClose}>
      <div className="editor-preview">
        <CaseDiagram diagram={diagram} label={`${definition.label}, ${definition.name}`} />
        <div>
          <span className="eyebrow">{definition.group}</span>
          <h3>{definition.name}</h3>
          <p>Your algorithm. Your muscle memory.</p>
        </div>
      </div>
      <label className="editor-selection">
        <input
          type="checkbox"
          checked={selected}
          onChange={(event) => setSelected(event.target.checked)}
        />
        <span>Include in my case set</span>
      </label>
      <p className="field-help">
        Selected cases stay in practice until you remove them, even after you’ve learned them.
      </p>
      <label className="field-label" htmlFor="case-status">
        Learning status (optional)
      </label>
      <select
        id="case-status"
        value={status}
        onChange={(event) => {
          const next = event.target.value;
          if (next === 'new' || next === 'learning' || next === 'known') {
            setStatus(next);
          }
        }}
      >
        <option value="new">Not started</option>
        <option value="learning">In progress</option>
        <option value="known">Complete (learnt)</option>
      </select>
      <p className="field-help">
        For your reference only. This never adds or removes a case from practice.
      </p>
      <div className="field-heading">
        <label className="field-label" htmlFor="algorithm">
          Preferred algorithm
        </label>
        <button className="text-button" onClick={() => setAlgorithm(definition.algorithm)}>
          <RotateCcw size={13} /> Default
        </button>
      </div>
      <textarea
        id="algorithm"
        className="algorithm-input"
        value={algorithm}
        onChange={(event) => setAlgorithm(event.target.value)}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        rows={4}
        maxLength={500}
      />
      <p className="field-help">
        Standard notation, including wide moves and rotations. We check that it matches this{' '}
        {set.name}
        case before saving. The preview shows the default grip; your setups use your saved
        algorithm.
      </p>
      {definition.variants && (
        <details className="algorithm-variants" open>
          <summary>Algorithm choices · {definition.variants.length}</summary>
          <p className="field-help">
            {f2l
              ? 'All options solve the same front-right case.'
              : 'All options solve this case. An alternative may use a different starting angle; practice sets it up for you.'}{' '}
            Choose one, then save.
          </p>
          <div
            className="algorithm-variant-list"
            role="group"
            aria-label={`${set.name} algorithm choices`}
          >
            {definition.variants.map((variant, index) => (
              <button
                key={variant.algorithm}
                type="button"
                className="algorithm-variant"
                aria-pressed={algorithm === variant.algorithm}
                onClick={() => setAlgorithm(variant.algorithm)}
              >
                <code>{variant.algorithm}</code>
                <span>
                  {index === 0 ? (f2l ? 'Suggested · ' : 'Default · ') : ''}
                  {variant.moves} turns
                </span>
              </button>
            ))}
          </div>
          <p className="field-help">
            Alternatives from{' '}
            <a
              href={`https://www.speedcubedb.com/a/3x3/${set.name}/${sourceCase}`}
              target="_blank"
              rel="noreferrer"
            >
              SpeedCubeDB
            </a>
            {!f2l && (
              <>
                {' and '}
                <a href="https://jsr.io/@moishy/algsets" target="_blank" rel="noreferrer">
                  @moishy/algsets
                </a>
              </>
            )}
            . Turns exclude whole-cube rotations.
          </p>
        </details>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div ref={historyRef}>
        <ExecutionHistory
          label={definition.label}
          algorithm={progress.algorithm}
          history={execution}
          onChange={onExecutionChange}
          onDrill={onDrill}
        />
      </div>
      <footer className="modal-footer">
        <button className="button button--subtle" onClick={onClose}>
          Cancel
        </button>
        <button className="button button--primary" onClick={() => void save()} disabled={saving}>
          <Check size={17} />
          {saving ? 'Checking…' : 'Save case'}
        </button>
      </footer>
    </Modal>
  );
}
