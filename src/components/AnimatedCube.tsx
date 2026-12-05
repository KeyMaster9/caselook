import { useRef, useState, type CSSProperties } from 'react';
import { RotateCcw } from 'lucide-react';
import type { cubeOrientation } from '../lib/colors';
import {
  CROSS_EDGE_ID,
  faceVectors,
  moveGeometry,
  sameVector,
  isCrossEdge,
  FIRST_CORNER_ID,
  isFirstLayerCorner,
  isBottomFirstLayerPiece,
  isMiddleEdge,
  isFirstTwoLayersPiece,
  isLastLayerEdge,
  isLastLayerCorner,
  isLastLayerPiece,
  type CubeFace,
  type CubeMove,
  type Cubie,
} from '../lib/cubeGeometry';
import {
  isLastLayerLesson,
  lessonShowsLastLayerCorners,
  type LessonKind,
} from '../training/cubeLesson';

const faceTransforms: Record<CubeFace, string> = {
  F: 'translateZ(calc(var(--cubie-size) / 2))',
  B: 'rotateY(180deg) translateZ(calc(var(--cubie-size) / 2))',
  R: 'rotateY(90deg) translateZ(calc(var(--cubie-size) / 2))',
  L: 'rotateY(-90deg) translateZ(calc(var(--cubie-size) / 2))',
  U: 'rotateX(90deg) translateZ(calc(var(--cubie-size) / 2))',
  D: 'rotateX(-90deg) translateZ(calc(var(--cubie-size) / 2))',
};
export default function AnimatedCube({
  cube,
  move,
  duration,
  scheme,
  fullColours,
  preview = false,
  lessonKind = 'cross',
  targetId: selectedTargetId,
  onSlotClick,
  highlightSlots,
  selectedSlot,
}: {
  cube: Cubie[];
  move: CubeMove | null;
  duration: number;
  scheme: ReturnType<typeof cubeOrientation>;
  fullColours: boolean;
  preview?: boolean;
  lessonKind?: LessonKind;
  targetId?: string;
  /** Called with a slot position like "0,1,1" when one is tapped rather than dragged. */
  onSlotClick?(position: string): void;
  /** Slot positions to mark as available, so a learner can see where a piece may go. */
  highlightSlots?: readonly string[];
  selectedSlot?: string | null;
}) {
  const lastLayer = isLastLayerLesson(lessonKind);
  const targetId = selectedTargetId ?? (lessonKind === 'corners' ? FIRST_CORNER_ID : CROSS_EDGE_ID);
  const [view, setView] = useState(() => {
    const target = cube.find((cubie) => cubie.id === targetId)!;
    return preview
      ? {
          pitch: target.position[1] < 0 ? 30 : -28,
          yaw:
            target.position[2] < 0
              ? target.position[0] > 0
                ? 212
                : 148
              : target.position[0] < 0
                ? 32
                : -32,
        }
      : { pitch: -28, yaw: lessonKind === 'middle-edges' && targetId.startsWith('-1,') ? 32 : -32 };
  });
  const tapped = useRef<string | null>(null);
  const drag = useRef<{ id: number; x: number; y: number; pitch: number; yaw: number } | null>(
    null,
  );
  const turn = move ? moveGeometry(move) : null;
  const colours = {
    U: scheme.up,
    D: scheme.down,
    F: scheme.front,
    B: scheme.back,
    R: scheme.right,
    L: scheme.left,
  };
  const clearDrag = () => {
    drag.current = null;
  };
  return (
    <div
      className={`animated-cube ${preview ? 'animated-cube--preview' : ''}`}
      data-testid={preview ? undefined : 'animated-cube'}
    >
      <div
        className="cube-viewport"
        tabIndex={preview ? undefined : 0}
        role={preview ? undefined : 'group'}
        aria-hidden={preview ? true : undefined}
        aria-label={
          preview
            ? undefined
            : '3D cube view. Drag or use arrow keys to look around. This changes the camera, not the solving grip.'
        }
        onPointerDown={(event) => {
          if (preview) return;
          if (!event.isPrimary || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          // Capturing the pointer retargets later events to the viewport, so note which piece
          // was actually under the finger now, while the event still points at it.
          tapped.current =
            (event.target as HTMLElement)
              .closest('[data-position]')
              ?.getAttribute('data-position') ?? null;
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, ...view };
        }}
        onPointerMove={(event) => {
          if (!drag.current || drag.current.id !== event.pointerId) return;
          setView({
            pitch: Math.max(
              -75,
              Math.min(75, drag.current.pitch - (event.clientY - drag.current.y) * 0.5),
            ),
            yaw: drag.current.yaw + (event.clientX - drag.current.x) * 0.5,
          });
        }}
        onPointerUp={(event) => {
          // A tap is a drag that never went anywhere, so only then does it count as a choice.
          const started = drag.current;
          clearDrag();
          if (!onSlotClick || !started) return;
          const travelled =
            Math.abs(event.clientX - started.x) + Math.abs(event.clientY - started.y);
          if (travelled > 6) return;
          if (tapped.current) onSlotClick(tapped.current);
        }}
        onPointerCancel={clearDrag}
        onLostPointerCapture={clearDrag}
        onKeyDown={(event) => {
          if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
          event.preventDefault();
          setView((previous) => ({
            pitch: Math.max(
              -75,
              Math.min(
                75,
                previous.pitch +
                  (event.key === 'ArrowUp' ? -15 : event.key === 'ArrowDown' ? 15 : 0),
              ),
            ),
            yaw:
              previous.yaw +
              (event.key === 'ArrowLeft' ? -15 : event.key === 'ArrowRight' ? 15 : 0),
          }));
        }}
      >
        <div
          className="cube-camera"
          aria-hidden="true"
          style={{ transform: `rotateX(${view.pitch}deg) rotateY(${view.yaw}deg)` }}
        >
          {cube.map((cubie) => {
            const turning = turn && cubie.position[turn.axis] === turn.layer;
            const rotation = turn
              ? `rotate${['X', 'Y', 'Z'][turn.axis]}(${turn.turns * 90 * (turn.axis === 1 ? 1 : -1)}deg)`
              : 'none';
            const pivotStyle = {
              '--layer-turn': rotation,
              '--turn-duration': `${duration}ms`,
            } as CSSProperties;
            return (
              <div
                key={cubie.id}
                className={`cube-layer-pivot ${turning ? 'cube-layer-pivot--turning' : ''}`}
                style={pivotStyle}
              >
                <div
                  className="cube-cubie"
                  data-cubie={cubie.id}
                  data-target={cubie.id === targetId ? 'true' : undefined}
                  data-cross-edge={isCrossEdge(cubie) ? 'true' : undefined}
                  data-first-corner={isFirstLayerCorner(cubie) ? 'true' : undefined}
                  data-bottom-first-layer={isBottomFirstLayerPiece(cubie) ? 'true' : undefined}
                  data-middle-edge={isMiddleEdge(cubie) ? 'true' : undefined}
                  data-last-layer={lastLayer && isLastLayerPiece(cubie) ? 'true' : undefined}
                  data-position={cubie.position.join(',')}
                  data-slot-available={
                    highlightSlots?.includes(cubie.position.join(',')) ? 'true' : undefined
                  }
                  data-slot-selected={
                    selectedSlot === cubie.position.join(',') ? 'true' : undefined
                  }
                  style={{
                    transform: `translate3d(calc(var(--cubie-size) * ${cubie.position[0]}), calc(var(--cubie-size) * ${-cubie.position[1]}), calc(var(--cubie-size) * ${cubie.position[2]}))`,
                  }}
                >
                  {(Object.keys(faceVectors) as CubeFace[]).map((face) => {
                    const sticker = cubie.stickers.find((entry) =>
                      sameVector(entry.normal, faceVectors[face]),
                    );
                    const centre = cubie.stickers.length === 1;
                    const highlighted =
                      sticker &&
                      (fullColours ||
                        (lastLayer
                          ? // Everything solved so far stays coloured; the last-layer corners
                            // stay muted until the step that actually works on them.
                            isFirstTwoLayersPiece(cubie) ||
                            centre ||
                            isLastLayerEdge(cubie) ||
                            (lessonShowsLastLayerCorners(lessonKind) && isLastLayerCorner(cubie))
                          : lessonKind === 'middle-edges'
                            ? isBottomFirstLayerPiece(cubie) || isMiddleEdge(cubie) || centre
                            : isCrossEdge(cubie) ||
                              (lessonKind === 'corners' && isFirstLayerCorner(cubie)) ||
                              (centre && sticker.face !== 'D')));
                    return (
                      <div
                        key={face}
                        className="cube-facet"
                        style={{ transform: faceTransforms[face] }}
                      >
                        {sticker && (
                          <div
                            className={`cube-sticker ${highlighted ? 'cube-sticker--highlighted' : ''} ${cubie.id === targetId ? 'cube-sticker--target' : ''}`}
                            data-home-face={sticker.face}
                            data-face={face}
                            data-colour={highlighted ? colours[sticker.face] : 'muted'}
                            style={{
                              background: highlighted
                                ? `var(--cube-${colours[sticker.face]})`
                                : undefined,
                            }}
                          >
                            {centre && (
                              <span
                                className={
                                  highlighted
                                    ? 'cube-centre-letter'
                                    : 'cube-centre-letter cube-centre-letter--muted'
                                }
                              >
                                {sticker.face}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {!preview && (
        <details className="cube-view-options">
          <summary aria-label="Cube view">View</summary>
          <div className="cube-camera-controls" role="group" aria-label="Cube camera">
            <button className="text-button" onClick={() => setView({ pitch: -28, yaw: -32 })}>
              <RotateCcw size={13} /> Top / front
            </button>
            <button className="text-button" onClick={() => setView({ pitch: 35, yaw: -32 })}>
              Look underneath
            </button>
            <button className="text-button" onClick={() => setView({ pitch: -28, yaw: 148 })}>
              Look behind
            </button>
          </div>
        </details>
      )}
    </div>
  );
}
