import { useMemo, useState } from 'react';
import { Check, RotateCw, Undo2 } from 'lucide-react';
import { colorName, cubeOrientation } from '../lib/colors';
import {
  applyCubeMoves,
  invertMoves,
  CROSS_EDGE_IDS,
  faceVectors,
  sameVector,
  type CubeFace,
  type Cubie,
  type Vector3,
} from '../lib/cubeGeometry';
import {
  edgeLocations,
  moveDescription,
  type CrossPreferences,
  type EdgeLocation,
} from '../training/cross';
import {
  CROSS_EDGE_HOMES,
  edgeInSlot,
  placedEdgeSolved,
  placementComplete,
  placementCube,
  positionSlot,
  slotFaces,
  slotPosition,
  teachCrossEdge,
  type CrossPlacement,
} from '../training/crossHelp';
import type { CubeLessonExample, CubeTeaching } from '../training/cubeLesson';
import AnimatedCube from './AnimatedCube';
import CubeLessonPlayer from './CubeLessonPlayer';
import Modal from './Modal';

const ALL_SLOTS = Object.keys(edgeLocations) as EdgeLocation[];
const SIDE_FACE: Record<string, CubeFace> = {
  '0,1,1': 'F',
  '1,1,0': 'R',
  '0,1,-1': 'B',
  '-1,1,0': 'L',
};
const FACE_KEY = { U: 'up', D: 'down', F: 'front', B: 'back', R: 'right', L: 'left' } as const;

/** Reads a layout back off a cube, so finishing one edge rolls straight into the next. */
function readPlacement(cube: Cubie[]): CrossPlacement {
  const placement: CrossPlacement = {};
  for (const id of CROSS_EDGE_IDS) {
    const cubie = cube.find((entry) => entry.id === id)!;
    const up = cubie.stickers.find((sticker) => sticker.face === 'U')!;
    placement[id] = {
      slot: positionSlot(cubie.position),
      facing: (Object.keys(faceVectors) as CubeFace[]).find((face) =>
        sameVector(up.normal, faceVectors[face]),
      )!,
    };
  }
  return placement;
}

export default function CrossHelper({
  preferences,
  placement,
  onPlacement,
  onClose,
}: {
  preferences: CrossPreferences;
  /** Held by the lesson so closing this and coming back does not lose the layout. */
  placement: CrossPlacement;
  onPlacement(value: CrossPlacement): void;
  onClose(): void;
}) {
  const scheme = cubeOrientation(preferences.primary, preferences.front);
  const colourOf = (face: CubeFace) => scheme[FACE_KEY[face]];
  const edgeName = (id: string) => `${colorName(scheme.up)}–${colorName(colourOf(SIDE_FACE[id]))}`;

  const setPlacement = onPlacement;
  const [holding, setHolding] = useState<string | null>(
    CROSS_EDGE_IDS.find((id) => !placement[id]) ?? null,
  );
  const [chosen, setChosen] = useState<string | null>(null);

  const ready = placementComplete(placement);
  const cube = useMemo(() => placementCube(placement), [placement]);
  const taken = CROSS_EDGE_IDS.map((id) => placement[id]?.slot).filter(Boolean) as EdgeLocation[];
  const freeSlots = ALL_SLOTS.filter((slot) => !taken.includes(slot));
  const unplaced = CROSS_EDGE_IDS.filter((id) => !placement[id]);
  const remaining = CROSS_EDGE_IDS.filter((id) => !placedEdgeSolved(id, placement[id]));
  const finished = ready && remaining.length === 0;
  /**
   * One placed edge is enough to answer. Waiting for all four leaves someone who has described
   * the only piece they are stuck on staring at a screen that does nothing.
   */
  const solvable = CROSS_EDGE_IDS.filter(
    (id) => placement[id] && !placedEdgeSolved(id, placement[id]),
  );
  const target = finished ? null : chosen && placement[chosen] ? chosen : (solvable[0] ?? null);

  const solution = useMemo(
    () => (target ? teachCrossEdge(placement, target) : null),
    [target, placement],
  );

  const example = useMemo<CubeLessonExample | null>(() => {
    if (!solution || !target || solution.alreadySolved || !solution.moves.length) return null;
    const from = placementCube(placement);
    return {
      id: `${target}/${solution.moves.join('')}`,
      targetId: target,
      location: positionSlot(from.find((entry) => entry.id === target)!.position),
      cube: from,
      moves: solution.moves,
      exampleSetupMoves: invertMoves(solution.moves),
      // The stages are the lesson's own: get it into position, then run the insertion.
      insertionIndex: solution.setup.length,
      alignmentMoves: solution.setup,
      insertionMoves: solution.insertion.moves,
    };
  }, [solution, target, placement]);

  /** Describes the answer in the lesson's own terms, so the player explains rather than lists. */
  const teaching = useMemo<CubeTeaching | null>(() => {
    if (!solution || solution.alreadySolved || !solution.moves.length) return null;
    const { setup, insertion } = solution;
    // Is this the last edge that still needs work? Then the cross really is done afterwards.
    const lastOne =
      CROSS_EDGE_IDS.filter((id) => id !== target && !placedEdgeSolved(id, placement[id]))
        .length === 0;
    return {
      name: insertion.name,
      setupLabel: setup.length ? '1. Move it into position' : '1. Already in position',
      insertLabel: `2. ${insertion.name}`,
      setupSummary: setup.join(' ') || 'Nothing to do',
      insertSummary: insertion.moves.join(' '),
      introduction: `Bring the edge ${insertion.recognition}, then run the ${insertion.name.toLowerCase()} you already know.`,
      completion: lastOne
        ? 'That is the fourth one: your cross is finished.'
        : 'That edge is done. Take Done below and lay out the next one.',
      instructions: [
        ...setup.map(
          (move, index) =>
            `${moveDescription(move)}${index === setup.length - 1 ? ` The edge is now ${insertion.recognition}.` : ''}`,
        ),
        ...insertion.moves.map(
          (move, index) =>
            `${insertion.name}: ${moveDescription(move)}${
              index === insertion.moves.length - 1
                ? ' Both of its colours now match their centres.'
                : ''
            }`,
        ),
      ],
    };
  }, [solution, target, placement]);

  /** Tapping a slot either drops the held piece in, or flips the piece already sitting there. */
  function tapSlot(position: string) {
    let slot: EdgeLocation;
    try {
      slot = positionSlot(position.split(',').map(Number) as unknown as Vector3);
    } catch {
      return; // A centre or a corner: not somewhere a cross edge can live.
    }
    setChosen(null);
    const sitting = edgeInSlot(placement, slot);
    if (sitting) {
      const current = placement[sitting]!;
      const flipped = slotFaces(slot).find((face) => face !== current.facing)!;
      setPlacement({ ...placement, [sitting]: { slot, facing: flipped } });
      return;
    }
    if (!holding) return;
    setPlacement({ ...placement, [holding]: { slot, facing: slotFaces(slot)[0] } });
    setHolding(CROSS_EDGE_IDS.find((id) => id !== holding && !placement[id]) ?? null);
  }

  function applySolution() {
    if (!solution || !target) return;
    const after = readPlacement(applyCubeMoves(placementCube(placement), solution.moves));
    // An edge never placed is still unknown afterwards: reading one off the cube would be
    // inventing a position the learner never gave, and then protecting it as if they had.
    setPlacement(
      Object.fromEntries(
        CROSS_EDGE_IDS.map((id) => [id, placement[id] || id === target ? after[id] : undefined]),
      ),
    );
    setChosen(null);
  }

  return (
    <Modal
      title="Lay out your cross"
      onClose={onClose}
      wide
      className="modal--setup cross-helper-modal"
      footer={
        <button className="button button--primary" onClick={onClose}>
          Back to lesson
        </button>
      }
    >
      <div className="cross-helper" data-testid="cross-helper" data-ready={ready}>
        <p className="cross-helper-lead">
          Hold your cube with <strong>{colorName(scheme.up)} on top</strong> and{' '}
          <strong>{colorName(scheme.front)} in front</strong>. Put an edge where it really is and
          tap it for the moves. Place the others too and they will be kept safe while you work.
        </p>

        {/* Right at the top: on a phone anything below the cube is off the bottom of the screen. */}
        <p className="cross-helper-progress" data-testid="cross-helper-progress" role="status">
          {finished ? (
            <>
              <strong>All four are done.</strong> Your cross is finished.
            </>
          ) : target ? (
            <>
              <strong>Solving the {edgeName(target)} edge.</strong>{' '}
              {unplaced.length
                ? `Still to place: ${unplaced.map(edgeName).join(', ')}. Place them and I will work around them.`
                : 'The other three will be left exactly where they are.'}
            </>
          ) : holding ? (
            <>
              <strong>Tap the {edgeName(holding)} edge onto the cube.</strong> Drag the cube to look
              round the back.
            </>
          ) : (
            <>
              <strong>Tap a placed edge for its moves.</strong> Or pick another from the list to
              place it.
            </>
          )}
        </p>

        <div className="cross-helper-layout">
          <div className="cross-helper-tray" role="group" aria-label="Your four cross edges">
            {CROSS_EDGE_IDS.map((id) => {
              const placed = placement[id];
              const done = placedEdgeSolved(id, placed);
              return (
                <button
                  key={id}
                  className={`cross-helper-piece ${holding === id ? 'cross-helper-piece--held' : ''} ${done ? 'cross-helper-piece--done' : ''}`}
                  data-piece={id}
                  data-placed={placed ? 'true' : undefined}
                  aria-pressed={holding === id || chosen === id}
                  onClick={() => {
                    // A placed edge is something to solve; an unplaced one is something to put down.
                    if (placed && !done) {
                      setHolding(null);
                      setChosen(id);
                      return;
                    }
                    setChosen(null);
                    setHolding(id);
                    if (placed) setPlacement({ ...placement, [id]: undefined });
                  }}
                >
                  <span className="cross-helper-piece-name">{edgeName(id)}</span>
                  <span className="cross-helper-piece-where">
                    {done ? (
                      <>
                        <Check size={12} aria-hidden="true" /> finished
                      </>
                    ) : placed ? (
                      `${edgeLocations[placed.slot]} · ${colorName(scheme.up)} faces ${
                        placed.facing === 'U'
                          ? 'up'
                          : placed.facing === 'D'
                            ? 'down'
                            : colorName(colourOf(placed.facing))
                      }`
                    ) : holding === id ? (
                      'tap a slot on the cube'
                    ) : (
                      'not placed yet'
                    )}
                  </span>
                </button>
              );
            })}
            <button
              className="text-button"
              data-testid="cross-helper-reset"
              onClick={() => {
                setPlacement({});
                setHolding(CROSS_EDGE_IDS[0]);
                setChosen(null);
              }}
            >
              <Undo2 size={13} /> Start again
            </button>
          </div>

          <div className="cross-helper-cube">
            <AnimatedCube
              cube={cube}
              move={null}
              duration={0}
              scheme={scheme}
              fullColours={false}
              onSlotClick={tapSlot}
              highlightSlots={
                holding ? freeSlots.map((slot) => slotPosition(slot).join(',')) : undefined
              }
              selectedSlot={
                holding && placement[holding]
                  ? slotPosition(placement[holding]!.slot).join(',')
                  : null
              }
            />
            <p className="cross-helper-note">
              {holding
                ? `Tap where the ${edgeName(holding)} edge is. Drag the cube to look round the back.`
                : 'Tap an edge on the cube to flip which way it faces.'}
            </p>
          </div>
        </div>

        {solvable.length > 1 && !finished && (
          <section className="cross-helper-step">
            <h3>Work on a different one</h3>
            <div className="cross-helper-choices" role="group" aria-label="Edges still to solve">
              {solvable.map((id) => (
                <button
                  key={id}
                  className={`cross-helper-toggle ${target === id ? 'cross-helper-toggle--on' : ''}`}
                  data-solve={id}
                  aria-pressed={target === id}
                  onClick={() => setChosen(id)}
                >
                  {edgeName(id)}
                  <span>belongs {edgeLocations[CROSS_EDGE_HOMES[id]]}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {finished && (
          <p className="cross-helper-done" data-testid="cross-helper-finished">
            <Check size={16} aria-hidden="true" /> That is the whole cross solved. On to the
            corners.
          </p>
        )}

        {solution && example && (
          <section className="cross-helper-answer" data-testid="cross-helper-answer">
            <h3>Do this</h3>
            <p className="cross-helper-moves">
              <code>{solution.moves.join(' ')}</code>
              <span>
                {solution.moves.length} move{solution.moves.length === 1 ? '' : 's'}, the shortest
                that leaves your finished edges alone
              </span>
            </p>
            <CubeLessonPlayer
              key={example.id}
              example={example}
              preferences={preferences}
              teaching={teaching ?? undefined}
              testId="cross-helper-playback"
              embedded
            />
            <button className="button button--primary" onClick={applySolution}>
              <RotateCw size={15} /> Done &mdash; next edge
            </button>
          </section>
        )}

        {solution?.alreadySolved && (
          <p className="cross-helper-note">That edge is already finished. Pick another one.</p>
        )}
      </div>
    </Modal>
  );
}
