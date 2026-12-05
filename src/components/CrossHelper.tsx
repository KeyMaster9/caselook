import { useMemo, useState } from 'react';
import { Check, LifeBuoy } from 'lucide-react';
import { colorName, cubeOrientation } from '../lib/colors';
import {
  crossEdge,
  turnCube,
  invertMoves,
  CROSS_EDGE_ID,
  type CubeFace,
  type Cubie,
} from '../lib/cubeGeometry';
import { edgeLocations, type CrossPreferences, type EdgeLocation } from '../training/cross';
import {
  displacedCrossEdge,
  situationCube,
  slotFaces,
  solveCrossEdge,
} from '../training/crossHelp';
import type { CubeLessonExample } from '../training/cubeLesson';
import CubeLessonPlayer from './CubeLessonPlayer';
import Modal from './Modal';

/** The three slots on top that are not the one being solved, named by the colour beside them. */
const otherSlots: { id: string; slot: EdgeLocation; side: 'right' | 'back' | 'left' }[] = [
  { id: '1,1,0', slot: 'UR', side: 'right' },
  { id: '0,1,-1', slot: 'UB', side: 'back' },
  { id: '-1,1,0', slot: 'UL', side: 'left' },
];

const slotRows: { label: string; slots: EdgeLocation[] }[] = [
  { label: 'In the top layer', slots: ['UF', 'UR', 'UB', 'UL'] },
  { label: 'Stuck in the middle', slots: ['FR', 'BR', 'BL', 'FL'] },
  { label: 'In the bottom layer', slots: ['DF', 'DR', 'DB', 'DL'] },
];

const faceWords: Record<CubeFace, string> = {
  U: 'up',
  D: 'down',
  F: 'forwards',
  B: 'backwards',
  R: 'to the right',
  L: 'to the left',
};

export default function CrossHelper({
  preferences,
  onClose,
}: {
  preferences: CrossPreferences;
  onClose(): void;
}) {
  const scheme = cubeOrientation(preferences.primary, preferences.front);
  const [solved, setSolved] = useState<string[]>([]);
  const [slot, setSlot] = useState<EdgeLocation | null>(null);
  const [facing, setFacing] = useState<CubeFace | null>(null);

  const faces = slot ? slotFaces(slot) : [];
  const situation = slot && facing ? { slot, facing, solved } : null;
  const solution = useMemo(
    () => (situation ? solveCrossEdge(situation) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [situation?.slot, situation?.facing, solved.join(',')],
  );

  /** Reuse the lesson player by describing the answer the same way a worked example is. */
  const example = useMemo<CubeLessonExample | null>(() => {
    if (!situation || !solution) return null;
    const cube = situationCube(situation);
    let frame: Cubie[] = cube;
    const insertionIndex = Math.max(
      0,
      solution.moves.findIndex((move) => {
        frame = turnCube(frame, move);
        return crossEdge(frame).solved;
      }),
    );
    return {
      id: `${situation.slot}-${situation.facing}`,
      targetId: CROSS_EDGE_ID,
      location: situation.slot,
      cube,
      moves: solution.moves,
      exampleSetupMoves: invertMoves(solution.moves),
      insertionIndex,
      alignmentMoves: solution.moves.slice(0, insertionIndex),
      insertionMoves: solution.moves.slice(insertionIndex),
    };
  }, [situation, solution]);

  const pushedOut = slot ? displacedCrossEdge(slot) : null;
  const edgeName = `${colorName(scheme.up)}–${colorName(scheme.front)}`;

  function chooseSlot(next: EdgeLocation) {
    setSlot(next);
    const options = slotFaces(next);
    setFacing(options.length === 1 ? options[0] : null);
  }

  return (
    <Modal
      title="Where is your piece?"
      onClose={onClose}
      wide
      className="modal--setup cross-helper-modal"
      footer={
        <button className="button button--primary" onClick={onClose}>
          Back to lesson
        </button>
      }
    >
      <div className="cross-helper" data-testid="cross-helper">
        <p className="cross-helper-lead">
          Hold the cube with <strong>{colorName(scheme.up)} on top</strong> and{' '}
          <strong>{colorName(scheme.front)} in front</strong>. This finds the{' '}
          <strong>{edgeName}</strong> edge. To work on a different one, turn the whole cube so that
          edge&rsquo;s other colour is the one facing you.
        </p>

        <section className="cross-helper-step">
          <h3>1. Which cross edges have you already done?</h3>
          <div className="cross-helper-choices" role="group" aria-label="Finished cross edges">
            {otherSlots.map((entry) => {
              const picked = solved.includes(entry.id);
              const blocked = pushedOut === entry.id;
              return (
                <button
                  key={entry.id}
                  className={`cross-helper-toggle ${picked ? 'cross-helper-toggle--on' : ''}`}
                  data-edge-id={entry.id}
                  aria-pressed={picked}
                  onClick={() =>
                    setSolved((previous) =>
                      previous.includes(entry.id)
                        ? previous.filter((id) => id !== entry.id)
                        : [...previous, entry.id],
                    )
                  }
                >
                  {picked && <Check size={14} aria-hidden="true" />}
                  {colorName(scheme[entry.side])}
                  <span>{edgeLocations[entry.slot]}</span>
                  {blocked && <em>can&rsquo;t be — see below</em>}
                </button>
              );
            })}
          </div>
          <p className="cross-helper-note">
            Tick the ones whose two colours already match their centres. Anything you tick will be
            left exactly where it is.
          </p>
        </section>

        <section className="cross-helper-step">
          <h3>2. Where is the {edgeName} edge now?</h3>
          {slotRows.map((row) => (
            <div key={row.label} className="cross-helper-row">
              <span className="cross-helper-row-label">{row.label}</span>
              <div className="cross-helper-choices" role="group" aria-label={row.label}>
                {row.slots.map((entry) => (
                  <button
                    key={entry}
                    className={`cross-helper-toggle ${slot === entry ? 'cross-helper-toggle--on' : ''}`}
                    data-slot={entry}
                    aria-pressed={slot === entry}
                    onClick={() => chooseSlot(entry)}
                  >
                    {edgeLocations[entry]}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </section>

        {slot && (
          <section className="cross-helper-step">
            <h3>3. Which way does the {colorName(scheme.up)} sticker face?</h3>
            <div className="cross-helper-choices" role="group" aria-label="Sticker direction">
              {faces.map((face) => (
                <button
                  key={face}
                  className={`cross-helper-toggle ${facing === face ? 'cross-helper-toggle--on' : ''}`}
                  data-facing={face}
                  aria-pressed={facing === face}
                  onClick={() => setFacing(face)}
                >
                  It points {faceWords[face]}
                  <span>towards {colorName(scheme[faceKey(face)])}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {solution && example && (
          <section className="cross-helper-answer" data-testid="cross-helper-answer">
            {solution.displaced && (
              <p className="cross-helper-warning" role="status">
                Your {edgeName} edge is sitting in the{' '}
                {colorName(scheme[otherSlots.find((e) => e.id === solution.displaced)!.side])} slot,
                so that edge has been pushed out and cannot be finished yet. The answer below leaves
                your other ticked edges alone and sorts that one out on the way.
              </p>
            )}
            {solution.alreadySolved ? (
              <p className="cross-helper-done">
                <Check size={16} aria-hidden="true" /> That edge is already finished. Move on to the
                next one.
              </p>
            ) : (
              <>
                <h3>Do this</h3>
                <p className="cross-helper-moves">
                  <code>{solution.moves.join(' ')}</code>
                  <span>
                    {solution.moves.length} move{solution.moves.length === 1 ? '' : 's'}, and the
                    shortest that exists for your cube
                  </span>
                </p>
                <CubeLessonPlayer
                  key={example.id + solved.join(',')}
                  example={example}
                  preferences={preferences}
                  testId="cross-helper-playback"
                  embedded
                />
              </>
            )}
          </section>
        )}

        {!solution && (
          <p className="cross-helper-note cross-helper-prompt">
            <LifeBuoy size={15} aria-hidden="true" /> Pick where the edge is and which way it faces,
            and the moves will appear here.
          </p>
        )}
      </div>
    </Modal>
  );
}

function faceKey(face: CubeFace): 'up' | 'down' | 'front' | 'back' | 'right' | 'left' {
  return ({ U: 'up', D: 'down', F: 'front', B: 'back', R: 'right', L: 'left' } as const)[face];
}
