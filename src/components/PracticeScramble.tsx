import { Check, Copy, LoaderCircle } from 'lucide-react';
import useCubeColors from '../hooks/useCubeColors';
import { colorName } from '../lib/colors';

export default function PracticeScramble({
  scramble,
  busy,
  error,
  copied,
  onCopy,
  f2l = false,
}: {
  scramble: string | undefined;
  busy: boolean;
  error?: string | null;
  copied: boolean;
  onCopy(): void;
  f2l?: boolean;
}) {
  const orientation = useCubeColors();
  return (
    <div className="scramble-section">
      <div
        className={`scramble solve-focus-fade ${busy ? 'scramble--loading' : ''}`}
        aria-label="Scramble"
        aria-live="polite"
        data-testid="scramble"
      >
        {error ? (
          'Setup unavailable.'
        ) : busy ? (
          <span className="scramble-placeholder">
            <LoaderCircle size={19} className="spin" />
            Preparing your next case…
          </span>
        ) : (
          (scramble ?? 'Choose your cases to start.')
        )}
      </div>
      <div className="scramble-meta solve-focus-fade">
        <div className="scramble-footnote">
          <span
            className="orientation-swatch"
            style={{ background: `var(--cube-${orientation.up})` }}
          />
          {colorName(orientation.up)} on top <span className="separator-dot">·</span>{' '}
          {colorName(orientation.front)} in front
          {f2l && (
            <>
              <span className="separator-dot"> · </span>Front-right pair
            </>
          )}
        </div>
        <button
          className="icon-button scramble-copy"
          aria-label="Copy scramble"
          title="Copy scramble"
          disabled={!scramble || busy || Boolean(error)}
          onClick={onCopy}
        >
          {copied ? <Check size={15} /> : <Copy size={15} />}
        </button>
      </div>
    </div>
  );
}
