import { Box, Eye, EyeOff } from 'lucide-react';

export default function PracticeHintControls({
  cubeVisible,
  revealed,
  disabled,
  cubeId,
  algorithmId,
  onCube,
  onAlgorithm,
}: {
  cubeVisible: boolean;
  revealed: boolean;
  disabled: boolean;
  cubeId: string;
  algorithmId: string;
  onCube(): void;
  onAlgorithm(): void;
}) {
  return (
    <div className="practice-hint-controls">
      <button
        className="button button--subtle"
        disabled={disabled}
        aria-expanded={cubeVisible}
        aria-controls={cubeId}
        onClick={(event) => {
          if (event.detail > 0) event.currentTarget.blur();
          onCube();
        }}
      >
        {cubeVisible ? <EyeOff size={16} /> : <Box size={16} />}
        {cubeVisible ? 'Hide cube' : 'Show cube'}
      </button>
      <button
        className="button button--subtle"
        disabled={disabled}
        aria-expanded={revealed}
        aria-controls={algorithmId}
        onClick={(event) => {
          if (event.detail > 0) event.currentTarget.blur();
          onAlgorithm();
        }}
      >
        {revealed ? <EyeOff size={16} /> : <Eye size={16} />}
        {revealed ? 'Hide algorithm' : 'Show algorithm'}
      </button>
    </div>
  );
}
