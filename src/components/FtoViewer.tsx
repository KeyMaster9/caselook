import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, SkipForward } from 'lucide-react';
import type { KPattern } from 'cubing/kpuzzle';
import {
  ftoFrame,
  ftoMoveFace,
  ftoProjection,
  type FtoGeometry,
  type FtoStickerFilter,
} from '../lib/fto';
import type { FtoFace, FtoMove } from '../training/fto';

const emptySetup: readonly FtoMove[] = [];

const rearFaces: FtoFace[] = ['B', 'BR', 'BL', 'D'];

export function FtoViewer({
  geometry,
  setup = emptySetup,
  moves,
  paused,
  notation,
  scramble,
  reference,
  highlight,
  showColour,
  initialView = scramble ? 'front' : 'auto',
  checkpoint,
}: {
  geometry: FtoGeometry;
  setup?: readonly FtoMove[];
  moves: readonly FtoMove[];
  paused: boolean;
  notation?: boolean;
  scramble?: boolean;
  reference?: KPattern;
  highlight?: FtoStickerFilter;
  showColour?: FtoStickerFilter;
  initialView?: 'auto' | 'front' | 'rear';
  checkpoint?: string;
}) {
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [view, setView] = useState(initialView);
  const stripRef = useRef<HTMLDivElement>(null);
  const step = Math.min(moves.length, Math.floor(position));
  const move = moves[step];
  const face = move ? ftoMoveFace(move) : undefined;
  const rear = view === 'rear' || (view === 'auto' && !!face && rearFaces.includes(face));
  const projection = ftoProjection(rear);
  const pointList = (points: readonly (readonly [number, number, number])[]) =>
    points.map((p) => projection.xy(p).join(',')).join(' ');
  const initial = useMemo(
    () => (reference ?? geometry.puzzle.defaultPattern()).applyAlg(setup.join(' ')),
    [geometry, reference, setup],
  );
  const pattern = useMemo(
    () => initial.applyAlg(moves.slice(0, step).join(' ')),
    [initial, moves, step],
  );
  const frame = ftoFrame(geometry, pattern, move, position - step)
    .filter((item) => projection.depth(item.normal) > 0.001)
    .sort((a, b) => projection.depth(a.center) - projection.depth(b.center));
  const visibleFaces = geometry.faces.filter(
    (item) => projection.depth(geometry.axes[item.name]) > 0,
  );
  const finished = step === moves.length;
  useEffect(() => {
    const strip = stripRef.current;
    const active = strip?.children.item(Math.min(step, moves.length - 1));
    if (!(active instanceof HTMLElement) || !strip) return;
    const bounds = strip.getBoundingClientRect();
    const target = active.getBoundingClientRect();
    if (target.left < bounds.left) strip.scrollLeft += target.left - bounds.left;
    if (target.right > bounds.right) strip.scrollLeft += target.right - bounds.right;
  }, [step, moves.length]);

  useEffect(() => {
    if (paused) setPlaying(false);
  }, [paused]);
  useEffect(() => {
    if (finished) setPlaying(false);
  }, [finished]);
  useEffect(() => {
    if (!playing || paused || finished) return;
    let last: number | null = null;
    let id: number;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let elapsed = 0;
    function tick(now: number) {
      const dt = last === null ? 0 : Math.min(now - last, 50);
      last = now;
      elapsed += dt;
      if (!reduced || elapsed >= 650) {
        setPosition((value) =>
          Math.min(moves.length, reduced ? Math.floor(value) + 1 : value + dt / 650),
        );
        elapsed = 0;
      }
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, paused, finished, moves.length]);

  function seek(next: number) {
    setPlaying(false);
    setPosition(next);
  }

  return (
    <div className="fto-viewer" data-testid="fto-viewer" data-step={step}>
      <div className="fto-view-switch" role="group" aria-label="Puzzle view">
        <button
          className="button button--small button--subtle"
          aria-pressed={view === 'auto'}
          onClick={() => setView('auto')}
        >
          Follow turns
        </button>
        <button
          className="button button--small button--subtle"
          aria-pressed={view === 'front'}
          onClick={() => setView('front')}
        >
          Front
        </button>
        <button
          className="button button--small button--subtle"
          aria-pressed={view === 'rear'}
          onClick={() => setView('rear')}
        >
          Rear
        </button>
      </div>
      <svg
        className="fto-puzzle"
        viewBox="0 0 256 226"
        role="img"
        aria-label={`${rear ? 'Rear' : 'Front'} view of the FTO`}
      >
        {frame.map(({ slot, source, points }) => (
          <polygon
            key={`${slot.orbit}-${slot.ord}-${slot.ori}`}
            points={pointList(points)}
            className="fto-sticker"
            data-face={slot.faceName}
            data-target={highlight?.(slot, source) ? 'true' : undefined}
            data-muted={showColour && !showColour(slot, source) ? 'true' : undefined}
            fill={source.color}
          />
        ))}
        {notation &&
          position === step &&
          visibleFaces.map((item) => {
            const xy = item.points.map(projection.xy);
            const x = xy.reduce((sum, p) => sum + p[0], 0) / 3;
            const y = xy.reduce((sum, p) => sum + p[1], 0) / 3;
            return (
              <g
                key={item.name}
                data-notation-face={item.name}
                className={
                  item.name === face ? 'fto-face-label fto-face-label--active' : 'fto-face-label'
                }
              >
                <circle cx={x} cy={y} r={12} />
                <text x={x} y={y} textAnchor="middle" dominantBaseline="central">
                  {item.name}
                </text>
              </g>
            );
          })}
      </svg>
      {moves.length > 0 && (
        <>
          <div className="fto-playback" role="group" aria-label="Playback">
            <button className="icon-button" aria-label="Reset animation" onClick={() => seek(0)}>
              <RotateCcw size={17} />
            </button>
            <button
              className="icon-button"
              aria-label="Previous move"
              disabled={position === 0}
              onClick={() => seek(Math.max(0, Math.ceil(position) - 1))}
            >
              <ChevronLeft size={19} />
            </button>
            <button
              className="button button--primary button--small"
              disabled={paused}
              onClick={() => {
                if (finished) setPosition(0);
                setPlaying(!playing);
              }}
            >
              {playing ? <Pause size={15} /> : <Play size={15} />}{' '}
              {playing ? 'Pause' : finished ? 'Replay' : 'Play'}
            </button>
            <button
              className="icon-button"
              aria-label="Next move"
              disabled={finished}
              onClick={() => seek(step + 1)}
            >
              <ChevronRight size={19} />
            </button>
            {scramble && (
              <button
                className="icon-button"
                aria-label="Show scrambled state"
                disabled={finished}
                onClick={() => seek(moves.length)}
              >
                <SkipForward size={17} />
              </button>
            )}
            <span className="fto-move-count">
              {step}/{moves.length}
            </span>
          </div>
          <div className="fto-moves" aria-label="Move sequence" ref={stripRef}>
            {moves.map((turn, index) => (
              <button
                key={index}
                className="fto-move"
                aria-label={`Jump to before move ${index + 1}: ${turn}`}
                aria-current={step === index ? 'step' : undefined}
                onClick={() => seek(index)}
              >
                {turn}
              </button>
            ))}
          </div>
        </>
      )}
      {checkpoint && finished && (
        <p className="fto-checkpoint" role="status">
          {checkpoint}
        </p>
      )}
    </div>
  );
}
