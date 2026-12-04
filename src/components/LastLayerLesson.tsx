import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Box, Copy, Grid2X2, Map } from 'lucide-react';
import { colorName, cubeOrientation } from '../lib/colors';
import {
  cornerTwistLesson,
  dotToCrossLesson,
  getLastCrossCase,
  lastCornerLesson,
  lastCrossCases,
  lastEdgeLesson,
  oppositeEdgeLesson,
  stuckCornerLesson,
  lastLayerViewPreferences,
  CORNER_CYCLE_ALGORITHM,
  CORNER_TWIST_ALGORITHM,
  CORNER_TWIST_MIRROR,
  CORNER_TWIST_PAIR,
  EDGE_SWAP_ALGORITHM,
  LAST_CROSS_ALGORITHM,
  type LastCrossCaseId,
} from '../training/lastLayer';
import type { CrossPreferences } from '../training/cross';
import type { CubeLessonExample, CubeTeaching, LessonKind } from '../training/cubeLesson';
import AnimatedCube from './AnimatedCube';
import CubeLessonPlayer from './CubeLessonPlayer';
import CubeNotationModal from './CubeNotationModal';
import Modal from './Modal';

export type LastLayerStep = 'last-cross' | 'last-edges' | 'last-corners' | 'twist-corners';

const titles: Record<LastLayerStep, string> = {
  'last-cross': 'Last-layer cross',
  'last-edges': 'Position last-layer edges',
  'last-corners': 'Position last-layer corners',
  'twist-corners': 'Twist last-layer corners',
};
const algorithms: Record<LastLayerStep, string> = {
  'last-cross': LAST_CROSS_ALGORITHM,
  'last-edges': EDGE_SWAP_ALGORITHM,
  'last-corners': CORNER_CYCLE_ALGORITHM,
  'twist-corners': CORNER_TWIST_PAIR,
};
const ideas: Record<Exclude<LastLayerStep, 'last-cross'>, string> = {
  'last-edges': 'Swaps the front and right edges, and leaves the other two where they are.',
  'last-corners':
    'Moves the other three corners round the front-right one, without touching an edge.',
  'twist-corners':
    'Turns the two right-hand corners in place, opposite ways, and moves nothing else.',
};

export default function LastLayerLesson({
  step,
  preferences,
  crossCaseId,
  onCrossCase,
  paused = false,
  onPrevious,
  onNext,
  onOverview,
}: {
  step: LastLayerStep;
  preferences: CrossPreferences;
  crossCaseId: LastCrossCaseId;
  onCrossCase(id: LastCrossCaseId): void;
  paused?: boolean;
  onPrevious(): void;
  onNext?(): void;
  onOverview(): void;
}) {
  const viewPreferences = lastLayerViewPreferences(preferences);
  const scheme = cubeOrientation(viewPreferences.primary, viewPreferences.front);
  const crossCase = getLastCrossCase(crossCaseId);
  const [dialog, setDialog] = useState<'cases' | 'notation' | 'physical' | null>(null);
  const [revision, setRevision] = useState(0);
  const [showPreparation, setShowPreparation] = useState(false);
  const [showChain, setShowChain] = useState(false);
  const [showStuck, setShowStuck] = useState(false);
  const [showOpposite, setShowOpposite] = useState(false);
  const [copyState, setCopyState] = useState('Copy moves');

  const lesson: CubeTeaching & { example: CubeLessonExample } =
    step === 'last-cross'
      ? crossCase
      : step === 'last-edges'
        ? lastEdgeLesson
        : step === 'last-corners'
          ? lastCornerLesson
          : cornerTwistLesson;
  const teaching = {
    ...lesson,
    introduction: lesson.introduction.replace(
      'Solved layers underneath.',
      `${colorName(scheme.down)} underneath, ${colorName(scheme.up)} on top.`,
    ),
  };

  function chooseCase(id: LastCrossCaseId) {
    onCrossCase(id);
    setRevision((value) => value + 1);
    setDialog(null);
  }

  return (
    <section
      className="cross-lesson cross-lesson--single-screen corner-lesson last-layer-lesson"
      aria-label={`Animated ${titles[step].toLowerCase()} lesson`}
      data-last-layer-step={step}
    >
      <header className="cross-lesson-header">
        <h1>{titles[step]}</h1>
        {step === 'last-cross' && (
          <button
            className="button button--subtle"
            aria-label="Choose last-layer cross case"
            aria-haspopup="dialog"
            onClick={() => setDialog('cases')}
          >
            <Grid2X2 size={15} /> Shapes
          </button>
        )}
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
        key={`${step}/${crossCaseId}/${revision}`}
        example={lesson.example}
        preferences={viewPreferences}
        teaching={teaching}
        suspended={paused || dialog !== null}
        lessonKind={step as LessonKind}
      />
      <footer className="cross-lesson-footer">
        <button
          className="text-button"
          onClick={() => {
            setShowPreparation(false);
            setShowChain(false);
            setShowStuck(false);
            setShowOpposite(false);
            setCopyState('Copy moves');
            setDialog('physical');
          }}
        >
          <Box size={14} /> Try on cube
        </button>
        <button
          className="icon-button"
          aria-label="Previous step"
          title="Previous step"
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
        {onNext ? (
          <button className="text-button" aria-label="Next step" onClick={onNext}>
            Next <ArrowRight size={14} />
          </button>
        ) : (
          <button className="text-button" aria-label="Finish" onClick={onOverview}>
            Finish <ArrowRight size={14} />
          </button>
        )}
      </footer>

      {dialog === 'cases' && (
        <Modal
          title="The three last-layer cross shapes"
          onClose={() => setDialog(null)}
          className="modal--cross-cases"
          footer={
            <button className="button button--subtle" onClick={() => setDialog(null)}>
              Back to lesson
            </button>
          }
        >
          <p className="cross-case-intro">
            One algorithm, applied up to three times. Each shape turns into the next:{' '}
            <strong>dot → L-shape → bar → cross</strong>.
          </p>
          <div className="cross-technique-list" role="group" aria-label="Three cross shapes">
            {lastCrossCases.map((entry) => (
              <button
                className="cross-case-card cross-technique-card"
                key={entry.id}
                data-technique-id={entry.id}
                aria-label={`Learn the ${entry.name}`}
                aria-pressed={entry.id === crossCaseId}
                onClick={() => chooseCase(entry.id)}
              >
                <AnimatedCube
                  cube={entry.example.cube}
                  move={null}
                  duration={0}
                  scheme={scheme}
                  fullColours={false}
                  preview
                  lessonKind="last-cross"
                  targetId={entry.example.targetId}
                />
                <span className="cross-technique-description">
                  <strong>{entry.name}</strong>
                  <span>{entry.recognition}</span>
                  <span>{entry.becomes}</span>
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
          title={`Try ${titles[step].toLowerCase()} on your cube`}
          className="modal--notation"
          onClose={() => setDialog(null)}
          footer={
            <button className="button button--primary" onClick={() => setDialog(null)}>
              Back to lesson
            </button>
          }
        >
          <div className="cross-real-cube-guide">
            <h3>Hold the solved layers underneath</h3>
            <p>
              Keep <strong>{colorName(scheme.down)} on the bottom</strong>,{' '}
              <strong>{colorName(scheme.up)} on top</strong> and{' '}
              <strong>{colorName(scheme.front)} in front</strong>, exactly as in the middle-layer
              step. Turn the whole cube to change your grip, never a single face. Your saved
              first-layer colour has not changed.
            </p>

            {step === 'last-cross' && (
              <>
                <h3>Read the shape on top</h3>
                <p>
                  Look only at the four {colorName(scheme.up)} <strong>edges</strong> and ignore the
                  corners completely. You will see one of four things: a <strong>dot</strong> (no
                  edges), an <strong>L-shape</strong> (two edges meeting at a corner), a{' '}
                  <strong>bar</strong> (two edges opposite each other), or the finished{' '}
                  <strong>cross</strong>.
                </p>
                <p>
                  The same six moves handle all of them. A dot becomes an L-shape, an L-shape
                  becomes a bar, and a bar becomes the cross — so from the worst case you apply it
                  three times.
                </p>
                <h3>Where to point the shape</h3>
                <p>
                  Angle matters for two of them. Turn the top so the{' '}
                  <strong>L-shape points back and left</strong>, and so the{' '}
                  <strong>bar lies left to right</strong>. The dot can be held any way round.
                  Getting the bar wrong is not harmful, but it takes you back to a dot rather than
                  forward to a cross.
                </p>
              </>
            )}

            {step === 'last-edges' && (
              <>
                <h3>Find the edges that are already right</h3>
                <p>
                  The cross is made but the edges are not in their places. Compare each top edge's{' '}
                  <strong>side sticker</strong> with the centre beneath it. Turn the whole top layer
                  first: often one turn puts two or more edges right at once.
                </p>
                <p>
                  This sequence swaps the <strong>front edge with the right edge</strong> and leaves
                  the other two alone. Turn the whole cube so the two that need swapping sit at the
                  front and the right, then run it. If all four are wrong, run it once from any grip
                  and look again — you will then have a pair to aim at.
                </p>
                <p>
                  It scrambles the corner positions as it goes. That is expected and harmless: the
                  corners are placed in the very next step.
                </p>
                <h3>When the two wrong edges sit opposite each other</h3>
                <p>
                  Each way round you hold the cube, this sequence trades a{' '}
                  <strong>neighbouring</strong> pair — front with right, right with back, back with
                  left, or front with left. It can never swap two edges that sit{' '}
                  <strong>opposite</strong> each other. So if the front and back are right and the
                  left and right need to trade, no single run will do it.
                </p>
                <p>
                  Run it once from any grip anyway. That breaks the opposite pair up into something
                  you can read, and from there two more runs finish the job:{' '}
                  <strong>an opposite pair always takes three runs in total</strong>. There is no
                  shorter way with this one algorithm, so do not hunt for a grip that works in one.
                </p>
                <button
                  className="button button--subtle"
                  onClick={() => setShowOpposite((value) => !value)}
                >
                  {showOpposite
                    ? 'Hide the opposite-pair example'
                    : 'Animate two opposite edges needing a swap'}
                </button>
                {showOpposite && (
                  <>
                    <p>
                      The front and back edges are already right; the left and right need to trade.
                      One run breaks it up. To copy this position, start solved and apply{' '}
                      <code>{oppositeEdgeLesson.example.exampleSetupMoves.join(' ')}</code> once.
                    </p>
                    <CubeLessonPlayer
                      example={oppositeEdgeLesson.example}
                      preferences={viewPreferences}
                      teaching={oppositeEdgeLesson}
                      lessonKind="last-edges"
                      testId="last-edges-opposite-playback"
                      embedded
                    />
                  </>
                )}
              </>
            )}

            {step === 'last-corners' && (
              <>
                <h3>Look at corner homes, not corner colours facing up</h3>
                <p>
                  A corner belongs where its three colours match the three centres around it, even
                  if it is twisted the wrong way. Check all three stickers. You are only moving
                  corners into place here, not turning them the right way up.
                </p>
                <p>
                  Find a corner that is already home and hold it at the <strong>front-right</strong>
                  . That one stays exactly where it is while the other three — front-left, back-left
                  and back-right — move round. It never touches an edge, so the work you just did on
                  them is safe.
                </p>
                <h3>What if no corner is in the right place?</h3>
                <p>
                  It happens, and it is worth expecting. Of the twelve ways the four corners can be
                  arranged, one is already solved and eight have exactly one corner home — but{' '}
                  <strong>three have none</strong>. Those are the ones where both diagonal pairs are
                  swapped. You will never see two or three corners home: that is impossible.
                </p>
                <p>
                  There is nothing to keep still, so just run the cycle once from{' '}
                  <strong>any grip at all</strong>. That always leaves exactly one corner home,
                  whichever grip you chose, and from there it is the ordinary case: hold that corner
                  at the front-right and run it again.
                </p>
                <button
                  className="button button--subtle"
                  onClick={() => setShowStuck((value) => !value)}
                >
                  {showStuck ? 'Hide the stuck example' : 'Animate a cube with no corner in place'}
                </button>
                {showStuck && (
                  <>
                    <p>
                      Every corner is wrong here. One run places one corner; you would then regrip
                      and run it again. To copy this position, start solved and apply{' '}
                      <code>{stuckCornerLesson.example.exampleSetupMoves.join(' ')}</code> once.
                    </p>
                    <CubeLessonPlayer
                      example={stuckCornerLesson.example}
                      preferences={viewPreferences}
                      teaching={stuckCornerLesson}
                      lessonKind="last-corners"
                      testId="last-corners-stuck-playback"
                      embedded
                    />
                  </>
                )}
              </>
            )}

            {step === 'twist-corners' && (
              <>
                <h3>One sequence, then its mirror</h3>
                <p>
                  Every corner is in its place now; some are just facing the wrong way. Turn the
                  whole cube so that <strong>two corners needing a twist are on the right</strong>,
                  at the front-right and the back-right. Then run{' '}
                  <code>{CORNER_TWIST_ALGORITHM}</code> followed by{' '}
                  <code>{CORNER_TWIST_MIRROR}</code>.
                </p>
                <p>
                  The first half will look like it has wrecked the top layer. It has not — the
                  mirror undoes everything except the two twists.{' '}
                  <strong>Always finish both halves</strong> before looking at the cube or changing
                  your grip. Between pairs of corners, turn the whole cube rather than a single
                  face.
                </p>
                <p>
                  Whichever two corners you hold on the right are the only two that change. If they
                  are a matching pair — both showing {colorName(scheme.up)} on the same side, like a
                  pair of headlights — one run turns both to face up and you are finished.
                </p>
                <h3>When the two corners sit diagonally</h3>
                <p>
                  Turning the cube only ever puts a <strong>neighbouring</strong> pair on the right:
                  front-right with back-right, back-right with back-left, back-left with front-left,
                  or front-left with front-right. Two corners sitting{' '}
                  <strong>diagonally opposite</strong> can never both be on the right at once, so
                  one run will not do it.
                </p>
                <p>
                  Do a run anyway, aiming at either of them with any neighbour. That leaves you a
                  case you can finish, and a second run completes it:{' '}
                  <strong>a diagonal pair always takes exactly two runs</strong>. The same is true
                  if two neighbouring corners need turning the <em>same</em> way rather than
                  opposite ways.
                </p>
                <p>
                  Nothing here can go permanently wrong. Three runs at the same grip bring the cube
                  back to exactly where it started, and the worst case in this whole step is three
                  runs — so if you lose your place, keep going rather than starting over.
                </p>
              </>
            )}

            <h3>The algorithm</h3>
            <p>{step === 'last-cross' ? crossCase.idea : ideas[step]}</p>
            <ol>
              {lesson.example.alignmentMoves.length > 0 && (
                <li>
                  <strong>{lesson.setupLabel.replace(/^\d+\.\s*/, '')}:</strong>{' '}
                  <code>{lesson.example.alignmentMoves.join(' ')}</code>
                </li>
              )}
              <li>
                <strong>{lesson.insertLabel.replace(/^\d+\.\s*/, '')}:</strong>{' '}
                <code>{algorithms[step]}</code>
                {step === 'twist-corners' && ', repeated two or four times per corner'}
              </li>
            </ol>

            <h3>Set up this practice example</h3>
            <p>
              Start from a completely solved cube in the grip above and apply these moves once.
              These are preparation moves, not part of the lesson.
            </p>
            <div className="cross-setup-notation">
              <code>{lesson.example.exampleSetupMoves.join(' ')}</code>
              <button
                className="text-button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(lesson.example.exampleSetupMoves.join(' '));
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
                example={lesson.example}
                preferences={viewPreferences}
                prepareExample
                lessonKind={step as LessonKind}
              />
            )}

            {step === 'last-cross' && (
              <>
                <h3>See the whole journey</h3>
                <p>
                  From a dot all the way to the cross: the same six moves three times, with one turn
                  of the top in between to aim the L-shape.
                </p>
                <button
                  className="button button--subtle"
                  onClick={() => setShowChain((value) => !value)}
                >
                  {showChain ? 'Hide the full sequence' : 'Animate dot all the way to cross'}
                </button>
                {showChain && (
                  <CubeLessonPlayer
                    example={dotToCrossLesson.example}
                    preferences={viewPreferences}
                    teaching={dotToCrossLesson}
                    lessonKind="last-cross"
                    testId="last-cross-full-chain-playback"
                    embedded
                  />
                )}
              </>
            )}
          </div>
        </Modal>
      )}
    </section>
  );
}
