import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Box, Copy, Grid2X2, Map } from 'lucide-react';
import { colorName, cubeOrientation } from '../lib/colors';
import {
  getCornerTechnique,
  type CornerPreferences,
  type CornerTechniqueId,
} from '../training/corners';
import type { CrossPreferences } from '../training/cross';
import CornerTechniqueSelector from './CornerTechniqueSelector';
import CubeLessonPlayer from './CubeLessonPlayer';
import CubeNotationModal from './CubeNotationModal';
import Modal from './Modal';

export default function CornerLesson({
  preferences,
  selected,
  onChange,
  paused = false,
  onPrevious,
  onNext,
  onOverview,
}: {
  preferences: CrossPreferences;
  selected: CornerPreferences;
  onChange(value: CornerPreferences): void;
  paused?: boolean;
  onPrevious(): void;
  onNext(): void;
  onOverview(): void;
}) {
  const technique = getCornerTechnique(selected.technique);
  const example = technique.example;
  const scheme = cubeOrientation(preferences.primary, preferences.front);
  const [dialog, setDialog] = useState<'lessons' | 'notation' | 'physical' | null>(null);
  const [revision, setRevision] = useState(0);
  const [showPreparation, setShowPreparation] = useState(false);
  const [copyState, setCopyState] = useState('Copy moves');
  function choose(id: CornerTechniqueId) {
    onChange({ technique: id });
    setRevision((value) => value + 1);
    setDialog(null);
  }
  return (
    <section
      className="cross-lesson cross-lesson--single-screen corner-lesson"
      aria-label="Animated corner lesson"
    >
      <header className="cross-lesson-header">
        <h1>First-layer corners</h1>
        <button
          className="button button--subtle"
          aria-label="Choose corner technique"
          aria-haspopup="dialog"
          onClick={() => setDialog('lessons')}
        >
          <Grid2X2 size={15} /> Lessons
        </button>
        <button
          className="icon-button"
          aria-label="Cube notation"
          title="Cube notation"
          aria-haspopup="dialog"
          onClick={() => setDialog('notation')}
        >
          <BookOpen size={18} />
        </button>
      </header>
      <CubeLessonPlayer
        key={`${technique.id}/${revision}`}
        example={example}
        preferences={preferences}
        teaching={technique}
        suspended={paused || dialog !== null}
        lessonKind="corners"
      />
      <footer className="cross-lesson-footer">
        <button
          className="text-button"
          onClick={() => {
            setShowPreparation(false);
            setCopyState('Copy moves');
            setDialog('physical');
          }}
        >
          <Box size={14} /> Try on cube
        </button>
        <button
          className="icon-button"
          aria-label="Previous step"
          title="Back to cross"
          onClick={onPrevious}
        >
          <ArrowLeft size={16} />
        </button>
        <button
          className="icon-button"
          aria-label="View all seven steps"
          title="Learning path"
          onClick={onOverview}
        >
          <Map size={16} />
        </button>
        <button className="text-button" aria-label="Next step" onClick={onNext}>
          Next <ArrowRight size={14} />
        </button>
      </footer>
      {dialog === 'lessons' && (
        <CornerTechniqueSelector
          preferences={preferences}
          selected={selected}
          onSelect={choose}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'notation' && (
        <CubeNotationModal preferences={preferences} onClose={() => setDialog(null)} />
      )}
      {dialog === 'physical' && (
        <Modal
          title="Try this corner on your cube"
          className="modal--notation"
          onClose={() => setDialog(null)}
          footer={
            <button className="button button--primary" onClick={() => setDialog(null)}>
              Back to lesson
            </button>
          }
        >
          <div className="cross-real-cube-guide">
            <h3>{technique.name}</h3>
            <p>
              <strong>{technique.recognition}</strong> {technique.idea}
            </p>
            <p>
              Keep <strong>{colorName(scheme.up)} on top</strong>,{' '}
              <strong>{colorName(scheme.front)} in front</strong> and{' '}
              <strong>{colorName(scheme.right)} on the right</strong>. The outlined corner has those
              three colours and belongs between those three centres.
            </p>
            <h3>Set up this practice example</h3>
            <p>
              Start with a completely solved cube and apply these moves once. The cross and the
              other three first-layer corners will already be solved. These moves create the
              example; they are not the insertion.
            </p>
            <div className="cross-setup-notation">
              <code>{example.exampleSetupMoves.join(' ')}</code>
              <button
                className="text-button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(example.exampleSetupMoves.join(' '));
                    setCopyState('Copied');
                  } catch {
                    setCopyState('Select the moves to copy');
                  }
                }}
              >
                <Copy size={14} /> {copyState}
              </button>
            </div>
            <button
              className="button button--subtle"
              onClick={() => setShowPreparation((value) => !value)}
            >
              {showPreparation ? 'Hide preparation animation' : 'Animate example preparation'}
            </button>
            {showPreparation && (
              <CubeLessonPlayer
                example={example}
                preferences={preferences}
                prepareExample
                lessonKind="corners"
              />
            )}
            <h3>Now solve the corner</h3>
            <ol>
              <li>
                <strong>{technique.setupLabel.replace(/^\d+\.\s*/, '')}:</strong>{' '}
                <code>{example.alignmentMoves.join(' ')}</code>
              </li>
              <li>
                <strong>{technique.insertLabel.replace(/^\d+\.\s*/, '')}:</strong>{' '}
                <code>{example.insertionMoves.join(' ')}</code>. Finish every turn so the cross and
                other corners return.
              </li>
            </ol>
            <h3>Find its slot, then line it up</h3>
            <p>
              A corner has three stickers. Match all three to the centres: the first-layer colour on
              top, and its other two centres at the front and right. Use D, D′ or D2 to place the
              loose corner directly below that front-right slot. Do not turn the solved top layer to
              align it.
            </p>
            <p>
              With the corner underneath its slot: first-layer sticker on the right →{' '}
              <strong>Right-side insertion</strong>; on the front →{' '}
              <strong>Front-side insertion</strong>; pointing down →{' '}
              <strong>Colour underneath</strong>. These are orientations of one corner, not
              different algorithms for every position.
            </p>
            {technique.id === 'underneath' && (
              <p>
                The first four moves turn the corner sideways while restoring the solved pieces. You
                then reuse the same right-side insertion. You do not need to memorise the seven
                moves as a new algorithm.
              </p>
            )}
            <h3>Twisted or in the wrong top slot?</h3>
            <p>
              Leave a correctly solved corner alone. For a bad top corner, choose a grip that puts
              that slot at top-front-right. Keep that grip for <code>R′ D R</code> to take it down
              and restore the side. Then regrip between sequences so its correct slot is
              front-right, line it up with a bottom-layer turn, and reuse the appropriate insertion.
              This demonstration frees a twisted corner and then reuses front-side insertion.
            </p>
            <p>
              The rest of the cube is greyed out to keep attention on this layer. A move can
              temporarily disturb a cross edge or another solved corner: the full sequence restores
              it. Never twist a corner by hand.
            </p>
          </div>
        </Modal>
      )}
    </section>
  );
}
