import { cubeOrientation } from '../lib/colors';
import type { CrossPreferences } from '../training/cross';
import {
  crossTechniques,
  crossTechniqueForCase,
  type CrossTechniqueId,
} from '../training/crossTechniques';
import AnimatedCube from './AnimatedCube';
import Modal from './Modal';

export default function CrossTechniqueSelector({
  preferences,
  onSelect,
  onClose,
}: {
  preferences: CrossPreferences;
  onSelect(id: CrossTechniqueId): void;
  onClose(): void;
}) {
  const selected = crossTechniqueForCase(preferences.caseId);
  const scheme = cubeOrientation(preferences.primary, preferences.front);
  return (
    <Modal
      title="Learn the cross"
      onClose={onClose}
      className="modal--cross-cases"
      footer={
        <button className="button button--subtle" onClick={onClose}>
          Back to lesson
        </button>
      }
    >
      <div className="cross-technique-list" role="group" aria-label="Three cross techniques">
        {crossTechniques.map((entry) => (
          <button
            className="cross-case-card cross-technique-card"
            key={entry.id}
            data-technique-id={entry.id}
            aria-label={`Learn ${entry.name}`}
            aria-pressed={entry.id === selected.id}
            onClick={() => onSelect(entry.id)}
          >
            <AnimatedCube
              cube={entry.example.cube}
              move={null}
              duration={0}
              scheme={scheme}
              fullColours={false}
              preview
            />
            <span className="cross-technique-description">
              <strong>{entry.name}</strong>
              <span>{entry.recognition}</span>
              <span>{entry.idea}</span>
            </span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
