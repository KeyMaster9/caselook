import type { KPattern } from 'cubing/kpuzzle';
import type { FtoGeometry, FtoStickerFilter } from '../lib/fto';
import FtoCentrePicker from './FtoCentrePicker';
import FtoDiagram from './FtoDiagram';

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
            <FtoDiagram geometry={geometry} pattern={reference} labels />
            <figcaption>Front · match this grip</figcaption>
          </figure>
          <figure>
            <FtoDiagram geometry={geometry} pattern={reference} labels rear />
            <figcaption>Rear · check BL and BR</figcaption>
          </figure>
        </div>
      </section>
      <FtoCentrePicker
        geometry={geometry}
        reference={reference}
        showColour={fullColours ? undefined : showColour}
        topColour={top}
        frontColour={front}
        onOpenCase={(index) => onSelect({ kind: 'shape', index })}
      />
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
                    <FtoDiagram
                      geometry={geometry}
                      pattern={pattern}
                      highlight={highlight}
                      showColour={fullColours ? undefined : parityColours}
                    />
                    Front
                  </span>
                  <span>
                    <FtoDiagram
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
        <h2 id="fto-shapes-heading">Or browse all {shapes.length} cases</h2>
        <p>
          These are every arrangement the two centres can be in, shortest solution first. Yellow
          shows the alignment; other side colours can wait until both centres are solid.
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
                <FtoDiagram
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
