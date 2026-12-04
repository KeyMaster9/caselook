import { cubeOrientation } from '../lib/colors';
import {
  cornerTechniques,
  type CornerPreferences,
  type CornerTechniqueId,
} from '../training/corners';
import type { CrossPreferences } from '../training/cross';
import AnimatedCube from './AnimatedCube';
import Modal from './Modal';

export default function CornerTechniqueSelector({
  preferences,
  selected,
  onSelect,
  onClose,
}: {
  preferences: CrossPreferences;
  selected: CornerPreferences;
  onSelect(id: CornerTechniqueId): void;
  onClose(): void;
}) {
  const scheme = cubeOrientation(preferences.primary, preferences.front);
  return (
    <Modal
      title="Learn first-layer corners"
      onClose={onClose}
      className="modal--cross-cases"
      footer={
        <button className="button button--subtle" onClick={onClose}>
          Back to lesson
        </button>
      }
    >
      <div className="cross-technique-list" role="group" aria-label="Four corner techniques">
        {cornerTechniques.map((entry) => (
          <button
            className="cross-case-card cross-technique-card"
            key={entry.id}
            data-technique-id={entry.id}
            aria-label={`Learn ${entry.name}`}
            aria-pressed={entry.id === selected.technique}
            onClick={() => onSelect(entry.id)}
          >
            <AnimatedCube
              cube={entry.example.cube}
              move={null}
              duration={0}
              scheme={scheme}
              fullColours={false}
              preview
              lessonKind="corners"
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
