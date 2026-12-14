import type { KPattern } from 'cubing/kpuzzle';
import { ftoFrame, ftoProjection, type FtoGeometry, type FtoStickerFilter } from '../lib/fto';

export default function FtoDiagram({
  geometry,
  pattern,
  rear = false,
  labels = false,
  showColour,
  highlight,
  pickable,
  pickLabel,
  onPick,
}: {
  geometry: FtoGeometry;
  pattern: KPattern;
  rear?: boolean;
  labels?: boolean;
  showColour?: FtoStickerFilter;
  highlight?: FtoStickerFilter;
  /** Centre slots the reader can tap to recolour. */
  pickable?: ReadonlySet<number>;
  pickLabel?: (ord: number) => string;
  onPick?: (ord: number) => void;
}) {
  const { xy, depth } = ftoProjection(rear);
  const frame = ftoFrame(geometry, pattern).filter(({ normal }) => depth(normal) > 0);
  return (
    <svg
      viewBox="22 7 212 212"
      aria-hidden={labels || pickable ? undefined : true}
      role={labels && !pickable ? 'img' : undefined}
      aria-label={
        labels && !pickable ? `${rear ? 'Rear' : 'Front'} view of the solved grip` : undefined
      }
    >
      {frame.map(({ slot, source, points }) => {
        const pick = slot.orbit === 'CENTERS' && pickable?.has(slot.ord) ? slot.ord : null;
        return (
          <polygon
            className={pick === null ? 'fto-sticker' : 'fto-sticker fto-sticker--pickable'}
            key={`${slot.orbit}-${slot.ord}-${slot.ori}`}
            data-face={slot.faceName}
            data-muted={showColour && !showColour(slot, source) ? 'true' : undefined}
            data-target={highlight?.(slot, source) ? 'true' : undefined}
            fill={source.color}
            points={points.map((p) => xy(p).join(',')).join(' ')}
            role={pick === null ? undefined : 'button'}
            tabIndex={pick === null ? undefined : 0}
            aria-label={pick === null ? undefined : pickLabel?.(pick)}
            onClick={pick === null ? undefined : () => onPick?.(pick)}
            onKeyDown={
              pick === null
                ? undefined
                : (event) => {
                    // A polygon is not a real button, so it has to answer the keys itself.
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    onPick?.(pick);
                  }
            }
          />
        );
      })}
      {labels &&
        geometry.faces
          .filter(({ name }) => depth(geometry.axes[name]) > 0)
          .map(({ name, points }) => {
            const projected = points.map(xy);
            const x = projected.reduce((sum, p) => sum + p[0], 0) / 3;
            const y = projected.reduce((sum, p) => sum + p[1], 0) / 3;
            return (
              <g className="fto-face-label fto-grip-label" key={name}>
                <circle cx={x} cy={y} r={17} />
                <text x={x} y={y} textAnchor="middle" dominantBaseline="central">
                  {name}
                </text>
              </g>
            );
          })}
    </svg>
  );
}
