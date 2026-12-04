import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Box, Copy, Grid2X2, Map } from 'lucide-react';
import { colorName, cubeOrientation } from '../lib/colors';
import {
  getMiddleEdgeTechnique,
  middleEdgeTechniques,
  middleEdgeViewPreferences,
  wrongSlotEdgeLesson,
  type MiddleEdgePreferences,
  type MiddleEdgeTechniqueId,
} from '../training/middleEdges';
import type { CrossPreferences } from '../training/cross';
import AnimatedCube from './AnimatedCube';
import CubeLessonPlayer from './CubeLessonPlayer';
import CubeNotationModal from './CubeNotationModal';
import Modal from './Modal';

export default function MiddleEdgeLesson({
  preferences,
  selected,
  onChange,
  paused = false,
  onPrevious,
  onNext,
  onOverview,
}: {
  preferences: CrossPreferences;
  selected: MiddleEdgePreferences;
  onChange(value: MiddleEdgePreferences): void;
  paused?: boolean;
  onPrevious(): void;
  onNext(): void;
  onOverview(): void;
}) {
  const technique = getMiddleEdgeTechnique(selected.technique);
  const example = technique.example;
  const viewPreferences = middleEdgeViewPreferences(preferences);
  const scheme = cubeOrientation(viewPreferences.primary, viewPreferences.front);
  const teaching = {
    ...technique,
    introduction: technique.introduction.replace(
      'First layer underneath.',
      `${colorName(scheme.down)} underneath, ${colorName(scheme.front)} in front.`,
    ),
  };
  const [dialog, setDialog] = useState<'lessons' | 'notation' | 'physical' | null>(null);
  const [revision, setRevision] = useState(0);
  const [showPreparation, setShowPreparation] = useState(false);
  const [showWrongSlot, setShowWrongSlot] = useState(false);
  const [copyState, setCopyState] = useState('Copy moves');
  function choose(id: MiddleEdgeTechniqueId) {
    onChange({ technique: id });
    setRevision((value) => value + 1);
    setDialog(null);
  }
  return (
    <section
      className="cross-lesson cross-lesson--single-screen corner-lesson middle-edge-lesson"
      aria-label="Animated middle-edge lesson"
    >
      <header className="cross-lesson-header">
        <h1>Middle-layer edges</h1>
        <button
          className="button button--subtle"
          aria-label="Choose middle-edge technique"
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
        preferences={viewPreferences}
        teaching={teaching}
        suspended={paused || dialog !== null}
        lessonKind="middle-edges"
      />
      <footer className="cross-lesson-footer">
        <button
          className="text-button"
          onClick={() => {
            setShowPreparation(false);
            setShowWrongSlot(false);
            setCopyState('Copy moves');
            setDialog('physical');
          }}
        >
          <Box size={14} /> Try on cube
        </button>
        <button
          className="icon-button"
          aria-label="Previous step"
          title="Back to corners"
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
        <Modal
          title="Learn middle-layer edges"
          onClose={() => setDialog(null)}
          className="modal--cross-cases"
          footer={
            <button className="button button--subtle" onClick={() => setDialog(null)}>
              Back to lesson
            </button>
          }
        >
          <div
            className="cross-technique-list"
            role="group"
            aria-label="Three middle-edge techniques"
          >
            {middleEdgeTechniques.map((entry) => (
              <button
                className="cross-case-card cross-technique-card"
                key={entry.id}
                data-technique-id={entry.id}
                aria-label={`Learn ${entry.name}`}
                aria-pressed={entry.id === selected.technique}
                onClick={() => choose(entry.id)}
              >
                <AnimatedCube
                  cube={entry.example.cube}
                  move={null}
                  duration={0}
                  scheme={scheme}
                  fullColours={false}
                  preview
                  lessonKind="middle-edges"
                  targetId={entry.example.targetId}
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
      )}
      {dialog === 'notation' && (
        <CubeNotationModal preferences={viewPreferences} onClose={() => setDialog(null)} />
      )}
      {dialog === 'physical' && (
        <Modal
          title="Try this middle edge on your cube"
          className="modal--notation"
          onClose={() => setDialog(null)}
          footer={
            <button className="button button--primary" onClick={() => setDialog(null)}>
              Back to lesson
            </button>
          }
        >
          <div className="cross-real-cube-guide">
            <h3>Turn the solved first layer underneath</h3>
            <p>
              Unlike the cross and corners lessons, keep{' '}
              <strong>{colorName(scheme.down)} on the bottom</strong>,{' '}
              <strong>{colorName(scheme.up)} on top</strong> and{' '}
              <strong>{colorName(scheme.front)} in front</strong>. Turn the whole cube over before
              starting; do not turn a face to change your grip. Your saved first-layer colour has
              not changed.
            </p>
            <h3>Which way does the edge go?</h3>
            <p>
              Find a top-layer edge with{' '}
              <strong>
                neither {colorName(scheme.down)} nor {colorName(scheme.up)}
              </strong>
              . Ignore top edges containing the last-layer colour for now. A middle edge belongs
              between the two centres matching its stickers, never in a centre’s place.
            </p>
            <p>
              Use U, U′ or U2 to match the edge’s <strong>side-facing sticker</strong> to that
              side’s centre. Regrip between sequences so that matched centre is in front. Now look
              at the sticker facing up: if it matches the{' '}
              <strong>right centre, insert right</strong>; if it matches the{' '}
              <strong>left centre, insert left</strong>.
            </p>
            <p>
              The same two-colour edge can need either insertion depending on which sticker faces
              up. Match the side sticker first; do not choose a direction just from the edge’s
              current position. Never flip an edge by hand.
            </p>
            <h3>{technique.name}</h3>
            <p>{technique.idea}</p>
            <ol>
              <li>
                <strong>{technique.setupLabel.replace(/^\d+\.\s*/, '')}:</strong>{' '}
                <code>{example.alignmentMoves.join(' ')}</code>
              </li>
              <li>
                <strong>{technique.insertLabel.replace(/^\d+\.\s*/, '')}:</strong>{' '}
                <code>{example.insertionMoves.join(' ')}</code>. Finish the full sequence to restore
                the first layer.
              </li>
            </ol>
            <h3>Set up this practice example</h3>
            <p>
              Start with a completely solved cube in the grip above. Apply these moves once to
              create the example. The first layer and the other three middle edges will already be
              solved. These are preparation moves, not the alignment or insertion.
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
                preferences={viewPreferences}
                prepareExample
                lessonKind="middle-edges"
              />
            )}
            <h3>Already in the middle, but wrong?</h3>
            <p>
              Leave a correctly solved edge alone. If an edge is flipped or in the wrong slot, put
              that bad slot at front-right or front-left by regripping the whole cube. Use the
              corresponding right or left insertion with a top-layer edge as a temporary
              replacement. It pushes the stuck edge into the top layer while restoring the first
              layer. It is okay for that temporary replacement to contain the last-layer colour.
            </p>
            <p>
              Finish all eight turns before changing grip. Find the freed edge on top, match its
              side sticker, then choose left or right from its upward sticker. In the flipped
              example, a right insertion takes it out, U2 lines it up, and the same right insertion
              puts it back correctly.
            </p>
            {technique.id === 'free' && (
              <>
                <button
                  className="button button--subtle"
                  onClick={() => setShowWrongSlot((value) => !value)}
                >
                  {showWrongSlot ? 'Hide wrong-slot example' : 'Animate an edge in the wrong slot'}
                </button>
                {showWrongSlot && (
                  <>
                    <p>
                      This edge belongs front-right but is stuck front-left. The other two middle
                      edges and the first layer start solved. Left insertion takes it out; U2 lines
                      it up; right insertion solves it. To copy this example, start solved and apply{' '}
                      <code>{wrongSlotEdgeLesson.example.exampleSetupMoves.join(' ')}</code> once.
                    </p>
                    <CubeLessonPlayer
                      example={wrongSlotEdgeLesson.example}
                      preferences={viewPreferences}
                      teaching={wrongSlotEdgeLesson}
                      lessonKind="middle-edges"
                      testId="middle-edge-wrong-slot-playback"
                      embedded
                    />
                  </>
                )}
              </>
            )}
            <p>
              Repeat for all four middle edges. The first layer and the other middle edges stay
              coloured, even during temporary movement; the target is outlined. Finish with both
              bottom rows matching their centres on every side. The top layer does not need to be
              solved yet.
            </p>
          </div>
        </Modal>
      )}
    </section>
  );
}
