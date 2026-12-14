import type { KPattern } from 'cubing/kpuzzle';
import { ftoFrame, ftoProjection, type FtoGeometry, type FtoStickerFilter } from '../lib/fto';

type ShapeImage = { name: string; id: string; pattern: KPattern };
type ParityImage = ShapeImage & { highlight: FtoStickerFilter; showColour: FtoStickerFilter };
export type FtoGallerySelection = { kind: 'shape' | 'parity'; index: number };

export const ftoShapeNumber = (index: number) => String(index + 1).padStart(2, '0');

export default function FtoShapeGallery({
  geometry,
  reference,
  shapes,
  parity,
  parkedGrey,
  fullColours,
  showColour,
  lastSelected,
  onGripChange,
  onColourChange,
  onSelect,
}: {
  geometry: FtoGeometry;
  reference: KPattern;
  shapes: readonly ShapeImage[];
  parity: readonly ParityImage[];
  parkedGrey: boolean;
  fullColours: boolean;
  showColour: FtoStickerFilter;
  lastSelected: FtoGallerySelection | null;
  onGripChange(parkedGrey: boolean): void;
  onColourChange(fullColours: boolean): void;
  onSelect(selection: FtoGallerySelection): void;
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
      <details className="fto-centre-parity" open={lastSelected?.kind === 'parity' || undefined}>
        <summary>Parity · centres solid, edge pairs swapped</summary>
        <p>
          For both fixes, hold <b>orange U, grey F, green BR, white BL</b> and <b>yellow R</b>,
          regardless of the gallery grip. If orange/yellow isn’t on the R side of orange yet, turn
          the solid orange centre with U or U′ to line it up first.
        </p>
        <ul className="fto-parity-grid">
          {parity.map(({ id, name, pattern, highlight, showColour: parityColours }, index) => (
            <li key={id}>
              <button
                type="button"
                className="button button--subtle fto-parity-case"
                data-fto-case={`parity-${index}`}
                onClick={() => onSelect({ kind: 'parity', index })}
              >
                <span className="fto-parity-views" aria-hidden="true">
                  <span>
                    <ShapeDiagram
                      geometry={geometry}
                      pattern={pattern}
                      highlight={highlight}
                      showColour={fullColours ? undefined : parityColours}
                    />
                    Front
                  </span>
                  <span>
                    <ShapeDiagram
                      geometry={geometry}
                      pattern={pattern}
                      highlight={highlight}
                      showColour={fullColours ? undefined : parityColours}
                      rear
                    />
                    Rear
                  </span>
                </span>
                <strong>{name}</strong>
                <span>
                  {index === 0
                    ? 'Second swap: grey/blue ↔ grey/red'
                    : 'Second swap: green/purple ↔ green/red'}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p>
          <strong>Only one orange edge looks wrong?</strong> Check all three orange edges, including
          orange/yellow. A lone exchange isn’t possible from normal turns. If orange’s blue and
          purple edges are swapped but grey matches, check green and white before using an
          algorithm. Only use a fix if the second swap matches its diagram.
        </p>
      </details>
      <section className="fto-shape-gallery" aria-labelledby="fto-shapes-heading">
        <h2 id="fto-shapes-heading">Match one of the {shapes.length} shapes</h2>
        <p>
          Match the <b>U</b> and <b>F</b> shapes. Yellow shows the alignment; other side colours can
          wait until both centres are solid. Tap a match to open its animation.
        </p>
        <label className="fto-colour-toggle">
          <input
            type="checkbox"
            checked={fullColours}
            onChange={(event) => onColourChange(event.target.checked)}
          />{' '}
          Full colours
        </label>
        <ul className="fto-shape-grid">
          {shapes.map(({ id, name, pattern }, index) => (
            <li key={id}>
              <button
                type="button"
                className="button button--subtle fto-shape"
                data-fto-case={`shape-${index}`}
                onClick={() => onSelect({ kind: 'shape', index })}
              >
                <span className="fto-shape-number">
                  Case {ftoShapeNumber(index)}
                  {lastSelected?.kind === 'shape' &&
                    lastSelected.index === index &&
                    ' · last viewed'}
                </span>
                <ShapeDiagram
                  geometry={geometry}
                  pattern={pattern}
                  showColour={fullColours ? undefined : showColour}
                />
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
  showColour,
  highlight,
}: {
  geometry: FtoGeometry;
  pattern: KPattern;
  rear?: boolean;
  labels?: boolean;
  showColour?: FtoStickerFilter;
  highlight?: FtoStickerFilter;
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
          data-muted={showColour && !showColour(slot, source) ? 'true' : undefined}
          data-target={highlight?.(slot, source) ? 'true' : undefined}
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
