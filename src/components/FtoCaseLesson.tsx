import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  ftoCaseHighlights,
  ftoCaseMoves,
  ftoGripPattern,
  ftoParityStickerFilter,
  ftoShapeStickerFilter,
  type FtoGeometry,
} from '../lib/fto';
import {
  ftoCases,
  ftoCenterParityCases,
  ftoGrips,
  getFtoGrip,
  type FtoCaseStep,
} from '../training/ftoCases';
import FtoShapeGallery, { ftoShapeNumber, type FtoGallerySelection } from './FtoShapeGallery';
import { FtoViewer } from './FtoViewer';

export default function FtoCaseLesson({
  step,
  geometry,
  paused,
}: {
  step: FtoCaseStep;
  geometry: FtoGeometry;
  paused: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [preparing, setPreparing] = useState(false);
  const [angle, setAngle] = useState(0);
  const [parkedGrey, setParkedGrey] = useState(false);
  const [showShapeGallery, setShowShapeGallery] = useState(true);
  const [lastShape, setLastShape] = useState<FtoGallerySelection | null>(null);
  const [fullColours, setFullColours] = useState(false);
  const galleryRef = useRef<HTMLDivElement>(null);
  const shapeHeadingRef = useRef<HTMLHeadingElement>(null);
  const entries = ftoCases[step];
  const galleryParity = step === 'shapes' && !showShapeGallery && lastShape?.kind === 'parity';
  const item = galleryParity
    ? ftoCenterParityCases[lastShape.index]
    : entries[step === 'shapes' ? (lastShape?.index ?? 0) : index];
  const grip = getFtoGrip(step);
  const frontChoices = ['Purple', 'Blue', 'Red'];
  const canRegrip = step === 'pairs' || step === 'corners' || step === 'triangles';
  const caseReference = useMemo(
    () => ftoGripPattern(geometry, grip).applyAlg(parkedGrey ? "Rv'" : ['', 'Uv', "Uv'"][angle]),
    [geometry, grip, angle, parkedGrey],
  );
  const parityReference = useMemo(() => ftoGripPattern(geometry, 'centers'), [geometry]);
  const reference = galleryParity ? parityReference : caseReference;
  const { prepare, solve } = useMemo(() => ftoCaseMoves(item), [item]);
  const highlight = useMemo(
    () => ftoCaseHighlights(geometry, reference, galleryParity ? 'parity' : step),
    [geometry, reference, step, galleryParity],
  );
  const shapeColours = useMemo(
    () => ftoShapeStickerFilter(geometry, caseReference),
    [geometry, caseReference],
  );
  const shapeImages = useMemo(
    () =>
      step === 'shapes' && showShapeGallery
        ? entries.map((entry) => ({
            id: entry.id,
            name: entry.name,
            pattern: caseReference.applyAlg(ftoCaseMoves(entry).prepare.join(' ')),
          }))
        : [],
    [entries, caseReference, step, showShapeGallery],
  );
  const parityImages = useMemo(
    () =>
      step === 'shapes'
        ? ftoCenterParityCases.map((entry) => {
            const pattern = parityReference.applyAlg(ftoCaseMoves(entry).prepare.join(' '));
            return {
              id: entry.id,
              name: entry.name,
              pattern,
              highlight: ftoCaseHighlights(geometry, parityReference, 'parity'),
              showColour: ftoParityStickerFilter(geometry, parityReference, pattern),
            };
          })
        : [],
    [geometry, parityReference, step],
  );
  const showColour =
    step !== 'shapes' || fullColours
      ? undefined
      : galleryParity
        ? parityImages[lastShape.index].showColour
        : shapeColours;

  useEffect(() => {
    if (lastShape === null) return;
    if (showShapeGallery) {
      galleryRef.current
        ?.querySelector<HTMLButtonElement>(`[data-fto-case="${lastShape.kind}-${lastShape.index}"]`)
        ?.focus();
    } else {
      shapeHeadingRef.current?.focus();
    }
  }, [lastShape, showShapeGallery]);

  function selectCase(next: number) {
    setIndex(next);
    setPreparing(false);
  }

  if (step === 'shapes' && showShapeGallery) {
    return (
      <div ref={galleryRef}>
        <FtoShapeGallery
          geometry={geometry}
          reference={reference}
          shapes={shapeImages}
          parity={parityImages}
          parkedGrey={parkedGrey}
          fullColours={fullColours}
          showColour={shapeColours}
          lastSelected={lastShape}
          onGripChange={setParkedGrey}
          onColourChange={setFullColours}
          onSelect={(next) => {
            setPreparing(false);
            setLastShape(next);
            setShowShapeGallery(false);
          }}
        />
      </div>
    );
  }

  return (
    <>
      {step === 'shapes' && lastShape !== null && (
        <div className="fto-shape-detail">
          <button className="text-button" onClick={() => setShowShapeGallery(true)}>
            <ArrowLeft size={16} /> {galleryParity ? 'Back to parity cases' : 'Back to all shapes'}
          </button>
          <h2 ref={shapeHeadingRef} tabIndex={-1}>
            {galleryParity ? 'Parity' : `Case ${ftoShapeNumber(lastShape.index)}`} · {item.name}
          </h2>
        </div>
      )}
      <p className="fto-grip">
        <strong>Match the grip:</strong>{' '}
        {canRegrip
          ? `Yellow on U, white on D, ${frontChoices[angle].toLowerCase()} on F. Keep this grip through the algorithm.`
          : parkedGrey && !galleryParity
            ? 'White on BL, grey on BR, green on U, orange on F. The yellow side is R.'
            : ftoGrips[grip].instruction}
      </p>
      {canRegrip && (
        <label className="fto-case-select">
          <span>Front colour · rotate the whole puzzle around yellow</span>
          <select
            value={angle}
            onChange={(event) => {
              setAngle(Number(event.target.value));
              setPreparing(false);
            }}
          >
            {frontChoices.map((color, i) => (
              <option value={i} key={color}>
                {color}
              </option>
            ))}
          </select>
        </label>
      )}
      {step !== 'shapes' && entries.length > 1 && (
        <label className="fto-case-select">
          <span>Choose a case</span>
          <select value={index} onChange={(event) => selectCase(Number(event.target.value))}>
            {entries.map((entry, number) => (
              <option key={entry.id} value={number}>
                {entry.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <FtoViewer
        key={`${item.id}/${angle}/${parkedGrey}/${preparing}`}
        geometry={geometry}
        reference={reference}
        moves={preparing ? prepare : solve}
        setup={preparing ? undefined : prepare}
        paused={paused}
        highlight={
          preparing
            ? undefined
            : (slot, source) => (showColour?.(slot, source) ?? true) && highlight(slot, source)
        }
        showColour={showColour}
        initialView={galleryParity && !preparing ? 'front' : undefined}
        checkpoint={
          preparing
            ? 'The case is ready. Switch to the solution to work through it.'
            : item.checkpoint
        }
      />
      <p className="fto-answer" aria-label={preparing ? 'Setup moves' : 'Solution algorithm'}>
        <code>{preparing ? prepare.join(' ') : item.algorithm}</code>
      </p>
      <div className="fto-options">
        <button
          className="button button--small button--subtle"
          onClick={() => setPreparing((value) => !value)}
        >
          {preparing ? 'Show solution' : 'Animate setup from solved'}
        </button>
        {step === 'shapes' && (
          <label className="fto-colour-toggle">
            <input
              type="checkbox"
              checked={fullColours}
              onChange={(event) => setFullColours(event.target.checked)}
            />{' '}
            Full colours
          </label>
        )}
      </div>
      <p>
        <strong>{item.name}.</strong> {item.recognition}
      </p>
      <p>
        <strong>Try on your FTO:</strong> Match the diagram if your puzzle is already at this step.
        To recreate it from solved, use <em>Animate setup from solved</em> in the grip above. The
        solution and setup are separate.
      </p>
    </>
  );
}
