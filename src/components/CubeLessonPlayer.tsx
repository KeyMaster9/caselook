import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { cubeOrientation } from '../lib/colors';
import {
  createCube,
  crossEdge,
  crossProgress,
  cornerProgress,
  middleEdgeProgress,
  lastLayerProgress,
  invertMoves,
  turnCube,
  type CubeMove,
} from '../lib/cubeGeometry';
import { isLastLayerLesson, type LessonKind } from '../training/cubeLesson';
import {
  crossMoveExplanation,
  edgeLocations,
  type EdgeLocation,
  type CrossPreferences,
} from '../training/cross';
import AnimatedCube from './AnimatedCube';
import type { CubeTeaching, CubeLessonExample } from '../training/cubeLesson';

function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const changed = () => setReduced(media.matches);
    media.addEventListener('change', changed);
    return () => media.removeEventListener('change', changed);
  }, []);
  return reduced;
}

const shortExplanation: Record<string, string> = {
  'Insert the edge': 'Match both stickers to their centres, then finish any restoration turns.',
  'Restore the side': 'Undo the side turn to put the other cross edge back.',
  'Make room on the side': 'Temporarily move the solved side edge; a later turn puts it back.',
  'Take the edge out': 'Take the edge down so you can line it up correctly.',
  'Line it up underneath': 'Line the edge up underneath its matching centre.',
  'Restore the side and prepare the insertion':
    'Put the side edge back, ready to insert the outlined edge.',
  'Bring the edge into position':
    'Bring the outlined edge into position; finish any turns that restore the side.',
};

export default function CubeLessonPlayer({
  example,
  preferences,
  suspended = false,
  prepareExample = false,
  teaching,
  testId,
  lessonKind = 'cross',
  embedded = false,
}: {
  example: CubeLessonExample;
  preferences: CrossPreferences;
  suspended?: boolean;
  prepareExample?: boolean;
  teaching?: CubeTeaching;
  testId?: string;
  lessonKind?: LessonKind;
  embedded?: boolean;
}) {
  const moves = prepareExample ? example.exampleSetupMoves : example.moves;
  const states = useMemo(() => {
    const frames = [prepareExample ? createCube() : example.cube];
    for (const move of moves) frames.push(turnCube(frames[frames.length - 1], move));
    return frames;
  }, [example, moves, prepareExample]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(prepareExample && moves.length > 0);
  const [turn, setTurn] = useState<{ move: CubeMove; nextIndex: number } | null>(null);
  const timeline = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const duration = reduced
    ? 0
    : (preferences.speed === 'slow' ? 1000 : 550) * (turn?.move.endsWith('2') ? 1.4 : 1);
  const cube = states[index];
  const edge = crossEdge(cube);
  const progress = crossProgress(cube);
  const corners = cornerProgress(cube);
  const middle = middleEdgeProgress(cube, example.targetId ?? '1,0,1');
  const middleLesson = lessonKind === 'middle-edges';
  const lastLayer = isLastLayerLesson(lessonKind);
  const lastLayerState = lastLayerProgress(cube);
  const scheme = cubeOrientation(preferences.primary, preferences.front);
  useEffect(() => {
    if (!turn) return;
    const timeout = window.setTimeout(() => {
      setIndex(turn.nextIndex);
      setTurn(null);
    }, duration);
    return () => window.clearTimeout(timeout);
  }, [turn, duration]);
  useEffect(() => {
    if (suspended) setPlaying(false);
  }, [suspended]);
  useEffect(() => {
    if (!playing || turn || suspended) return;
    if (index === moves.length) {
      setPlaying(false);
      return;
    }
    const timeout = window.setTimeout(
      () => setTurn({ move: moves[index], nextIndex: index + 1 }),
      350,
    );
    return () => window.clearTimeout(timeout);
  }, [playing, turn, index, moves, suspended]);
  useEffect(() => {
    const pause = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener('visibilitychange', pause);
    return () => document.removeEventListener('visibilitychange', pause);
  }, []);
  const shownIndex = turn ? (turn.nextIndex > index ? index : index - 1) : index - 1;
  const shownMove = moves[shownIndex];
  useEffect(() => {
    if (lessonKind === 'cross' || !timeline.current) return;
    const strip = timeline.current;
    if (shownIndex < 0) {
      strip.scrollTo({ left: 0, behavior: 'instant' });
      return;
    }
    const chip = strip.children[shownIndex] as HTMLElement | undefined;
    if (chip)
      strip.scrollTo({
        left: chip.offsetLeft - (strip.clientWidth - chip.offsetWidth) / 2,
        behavior: 'instant',
      });
  }, [shownIndex, lessonKind]);
  const explanation =
    shownMove && !prepareExample && lessonKind === 'cross'
      ? crossMoveExplanation(states[shownIndex], states[shownIndex + 1], shownMove)
      : null;
  const complete = index === moves.length && !turn;
  const phase = index < example.insertionIndex ? 'setup' : 'insertion';
  function seek(next: number) {
    setPlaying(false);
    setTurn(null);
    setIndex(next);
  }
  function step(direction: 1 | -1) {
    if (turn || index + direction < 0 || index + direction > moves.length) return;
    setPlaying(false);
    setTurn({
      move: direction === 1 ? moves[index] : invertMoves([moves[index - 1]])[0],
      nextIndex: index + direction,
    });
  }
  let instruction = prepareExample
    ? 'Apply these moves once to a solved cube to create the example.'
    : example.insertionIndex
      ? 'Line up the outlined edge first, then insert it and restore the cross.'
      : 'Already lined up: insert the edge between its matching centres.';
  if (explanation) instruction = shortExplanation[explanation.title];
  if (teaching && !prepareExample)
    instruction = shownMove ? teaching.instructions[shownIndex] : teaching.introduction;
  if (complete)
    instruction = prepareExample
      ? `Example prepared. Return to the lesson to solve this ${lessonKind === 'corners' ? 'corner' : 'edge'}.`
      : // A lesson that stops short of finishing its whole step says so in its own words.
        (teaching?.completion ??
        (lastLayer
          ? lastLayerState.complete
            ? 'The cube is solved. Every face matches its centre.'
            : 'Step complete. The layers underneath are still solved.'
          : middleLesson
            ? 'First two layers complete: the first layer and all four middle edges match.'
            : lessonKind === 'corners'
              ? 'First layer complete: the cross and all four corners match their centres.'
              : 'Cross complete: all four edges match their centres.'));
  if (turn && turn.nextIndex < index)
    instruction = 'Undo the last move to see the previous position.';
  if (lessonKind === 'cross' && !prepareExample && !complete && edge.solved && !teaching)
    instruction = 'Edge inserted. Finish the remaining turns to restore the other cross edges.';
  const title = shownMove
    ? `${turn ? 'Turning' : 'After move'} ${shownIndex + 1} / ${moves.length}: ${turn?.move ?? shownMove}`
    : prepareExample
      ? 'Start from a solved cube'
      : !moves.length
        ? 'Already solved'
        : phase === 'setup'
          ? (teaching?.setupLabel ?? '1. Set up the edge')
          : (teaching?.insertLabel ?? '2. Insert the edge');
  return (
    <div
      className={`cross-playback ${lessonKind !== 'cross' ? 'corner-playback' : ''} ${middleLesson ? 'middle-edge-playback' : ''} ${lastLayer ? 'last-layer-playback' : ''} ${prepareExample ? 'cross-playback--example' : ''} ${embedded ? 'cross-playback--embedded' : ''}`}
      data-testid={
        testId ??
        (lastLayer
          ? prepareExample
            ? `${lessonKind}-example-setup-playback`
            : `${lessonKind}-playback`
          : middleLesson
            ? prepareExample
              ? 'middle-edge-example-setup-playback'
              : 'middle-edge-playback'
            : lessonKind === 'corners'
              ? prepareExample
                ? 'corner-example-setup-playback'
                : 'corner-playback'
              : prepareExample
                ? 'cross-example-setup-playback'
                : 'cross-playback')
      }
      data-move-index={index}
      data-playing={playing}
      data-turning={Boolean(turn)}
      data-edge-solved={edge.solved}
      data-matched-other-edges={progress.matchedOtherEdges}
      data-cross-complete={progress.complete}
      data-target-solved={
        middleLesson
          ? middle.targetSolved
          : lessonKind === 'corners'
            ? corners.targetSolved
            : edge.solved
      }
      data-cross-edges={progress.matchedEdges}
      data-other-corners={corners.matchedOtherCorners}
      data-first-layer-complete={middleLesson ? middle.firstLayer === 8 : corners.complete}
      data-first-layer-pieces={middle.firstLayer}
      data-middle-edges={middle.matchedEdges}
      data-other-middle-edges={middle.matchedOtherEdges}
      data-first-two-layers-complete={middle.complete}
      data-last-layer-shape={lastLayer ? lastLayerState.shape : undefined}
      data-last-layer-below={lastLayer ? lastLayerState.firstTwoLayers : undefined}
      data-last-layer-oriented={lastLayer ? lastLayerState.orientedEdges : undefined}
      data-last-layer-edges-placed={lastLayer ? lastLayerState.placedEdges : undefined}
      data-last-layer-corners-placed={lastLayer ? lastLayerState.placedCorners : undefined}
      data-last-layer-corners-solved={lastLayer ? lastLayerState.solvedCorners : undefined}
      data-cube-solved={lastLayer ? lastLayerState.complete : undefined}
      data-phase={phase}
    >
      {!prepareExample && (
        <div
          className="cross-stages"
          role="group"
          aria-label={
            lastLayer
              ? 'Last-layer solving stages'
              : middleLesson
                ? 'Middle-edge solving stages'
                : lessonKind === 'corners'
                  ? 'Corner-solving stages'
                  : 'Edge-solving stages'
          }
        >
          <button
            className={`cross-stage ${phase === 'setup' ? 'cross-stage--current' : ''}`}
            aria-label={teaching?.setupLabel ?? '1. Set up'}
            aria-pressed={phase === 'setup'}
            disabled={Boolean(turn)}
            onClick={() => seek(0)}
          >
            <strong>{teaching?.setupLabel ?? '1. Set up'}</strong>
            <span>
              {teaching?.setupSummary ?? (example.alignmentMoves.join(' ') || 'Already aligned')}
            </span>
          </button>
          <button
            className={`cross-stage ${phase === 'insertion' ? 'cross-stage--current' : ''}`}
            aria-label={teaching?.insertLabel ?? '2. Insert'}
            aria-pressed={phase === 'insertion'}
            disabled={Boolean(turn)}
            onClick={() => seek(example.insertionIndex)}
          >
            <strong>{teaching?.insertLabel ?? '2. Insert'}</strong>
            <span>
              {teaching?.insertSummary ?? (example.insertionMoves.join(' ') || 'No moves needed')}
            </span>
          </button>
        </div>
      )}
      <div className="cross-cube-area">
        <AnimatedCube
          cube={cube}
          move={turn?.move ?? null}
          duration={duration}
          scheme={scheme}
          fullColours={preferences.fullColours}
          lessonKind={lessonKind}
          targetId={example.targetId}
        />
        <span className="cross-current-case">
          {teaching?.name ??
            `${edgeLocations[example.location as EdgeLocation] ?? example.location}${lessonKind === 'cross' ? ' edge' : ''}`}
        </span>
        {!prepareExample && (
          <span
            className="cross-protected-status"
            role="note"
            aria-label={
              middleLesson
                ? 'Preserved first two layers'
                : lessonKind === 'corners'
                  ? 'Preserved first-layer pieces'
                  : 'Other cross edges'
            }
          >
            {lastLayer
              ? `Layers below ${lastLayerState.firstTwoLayers}/12 · ${
                  lessonKind === 'last-cross'
                    ? `Facing up ${lastLayerState.orientedEdges}/4`
                    : lessonKind === 'last-edges'
                      ? `Edges placed ${lastLayerState.placedEdges}/4`
                      : lessonKind === 'last-corners'
                        ? `Corners placed ${lastLayerState.placedCorners}/4`
                        : `Corners done ${lastLayerState.solvedCorners}/4`
                }`
              : middleLesson
                ? `First layer ${middle.firstLayer}/8 · Other edges ${middle.matchedOtherEdges}/3`
                : lessonKind === 'corners'
                  ? `Cross ${progress.matchedEdges}/4 · Other corners ${corners.matchedOtherCorners}/3`
                  : `Other edges ${progress.matchedOtherEdges}/3`}
          </span>
        )}
      </div>
      <div className="cross-playback-controls" role="group" aria-label="Animation controls">
        <button
          className="button button--subtle"
          aria-label="Previous move"
          disabled={index === 0 || Boolean(turn)}
          onClick={() => step(-1)}
        >
          <ChevronLeft size={17} />
        </button>
        <button
          className="button button--primary"
          disabled={!moves.length}
          onClick={() => {
            if (playing) setPlaying(false);
            else {
              if (complete) seek(0);
              setPlaying(true);
            }
          }}
        >
          {playing ? <Pause size={16} /> : <Play size={16} />}
          {!moves.length ? 'Solved' : playing ? 'Pause' : complete ? 'Replay' : 'Play'}
        </button>
        <button
          className="button button--subtle"
          aria-label="Next move"
          disabled={index === moves.length || Boolean(turn)}
          onClick={() => step(1)}
        >
          <ChevronRight size={17} />
        </button>
        <button
          className="icon-button"
          aria-label="Reset example"
          title="Reset example"
          onClick={() => seek(0)}
        >
          <RotateCcw size={16} />
        </button>
      </div>
      <div
        ref={timeline}
        className="cross-move-timeline"
        role="group"
        aria-label={prepareExample ? 'Example preparation moves' : 'Insertion moves'}
      >
        {moves.map((move, position) => (
          <button
            key={position}
            data-move-position={position}
            className={`cross-move-chip ${shownIndex === position ? 'cross-move-chip--current' : ''}`}
            aria-label={`Show after move ${position + 1}: ${move}`}
            aria-current={shownIndex === position ? 'step' : undefined}
            disabled={Boolean(turn)}
            onClick={() => seek(position + 1)}
          >
            {move}
          </button>
        ))}
      </div>
      <div className="cross-live-instruction" role="status" aria-live="polite">
        <strong>{title}</strong>
        <p>{instruction}</p>
        {reduced && (
          <span className="sr-only">Reduced motion is on: turns are shown instantly.</span>
        )}
      </div>
    </div>
  );
}
