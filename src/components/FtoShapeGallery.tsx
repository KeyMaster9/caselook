import type { KPattern } from 'cubing/kpuzzle';
import { ftoFrame, ftoProjection, type FtoGeometry } from '../lib/fto';

type ShapeImage = { name: string; id: string; pattern: KPattern };

export const ftoShapeNumber = (index: number) => String(index + 1).padStart(2, '0');

export default function FtoShapeGallery({
  geometry,
  reference,
  shapes,
  parkedGrey,
  lastSelected,
  onGripChange,
  onSelect,
}: {
  geometry: FtoGeometry;
  reference: KPattern;
  shapes: readonly ShapeImage[];
  parkedGrey: boolean;
  lastSelected: number | null;
  onGripChange(parkedGrey: boolean): void;
  onSelect(index: number): void;
}) {
  const parked = parkedGrey ? 'grey' : 'green';
  const top = parkedGrey ? 'green' : 'orange';
  const front = parkedGrey ? 'orange' : 'grey';
  return (
    <>
      <section className="fto-grip-card" aria-label="Last two centres grip">
        <label className="fto-case-select">
          <span>Which centre is parked on BR?</span>
          <select value={parked} onChange={(event) => onGripChange(event.target.value === 'grey')}>
            <option value="green">Green parked on BR</option>
            <option value="grey">Grey parked on BR</option>
          </select>
        </label>
        <p>
          <strong>Point a tip toward you.</strong> Hold white on <b>BL</b>, yellow on <b>R</b> and{' '}
          {parked} on <b>BR</b>. You’re building {top} above the tip (<b>U</b>) and {front} below it
          (<b>F</b>).
        </p>
        <div className="fto-grip-images">
          <figure>
            <ShapeDiagram geometry={geometry} pattern={reference} labels />
            <figcaption>Front · match this grip</figcaption>
          </figure>
          <figure>
            <ShapeDiagram geometry={geometry} pattern={reference} labels rear />
            <figcaption>Rear · check BL and BR</figcaption>
          </figure>
        </div>
      </section>
      <section className="fto-shape-gallery" aria-labelledby="fto-shapes-heading">
        <h2 id="fto-shapes-heading">Match one of the {shapes.length} shapes</h2>
        <p>
          Compare the <b>U</b> and <b>F</b> hexagons (ignore the tips), then check the edge colours
          on the sides. Tap a match to open its animation.
        </p>
        <ul className="fto-shape-grid">
          {shapes.map(({ id, name, pattern }, index) => (
            <li key={id}>
              <button
                type="button"
                className="button button--subtle fto-shape"
                data-shape-index={index}
                onClick={() => onSelect(index)}
              >
                <span className="fto-shape-number">
                  Case {ftoShapeNumber(index)}
                  {lastSelected === index && ' · last viewed'}
                </span>
                <ShapeDiagram geometry={geometry} pattern={pattern} />
                <span>{name}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function ShapeDiagram({
  geometry,
  pattern,
  rear = false,
  labels = false,
}: {
  geometry: FtoGeometry;
  pattern: KPattern;
  rear?: boolean;
  labels?: boolean;
}) {
  const { xy, depth } = ftoProjection(rear);
  const frame = ftoFrame(geometry, pattern).filter(({ normal }) => depth(normal) > 0);
  return (
    <svg
      viewBox="22 7 212 212"
      aria-hidden={labels ? undefined : true}
      role={labels ? 'img' : undefined}
      aria-label={labels ? `${rear ? 'Rear' : 'Front'} view of the solved grip` : undefined}
    >
      {frame.map(({ slot, source, points }) => (
        <polygon
          className="fto-sticker"
          key={`${slot.orbit}-${slot.ord}-${slot.ori}`}
          data-face={slot.faceName}
          fill={source.color}
          points={points.map((p) => xy(p).join(',')).join(' ')}
        />
      ))}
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
