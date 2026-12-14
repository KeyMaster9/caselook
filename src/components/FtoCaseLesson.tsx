import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ftoCaseHighlights, ftoCaseMoves, ftoGripPattern, type FtoGeometry } from '../lib/fto';
import { ftoCases, ftoGrips, getFtoGrip, type FtoCaseStep } from '../training/ftoCases';
import FtoShapeGallery, { ftoShapeNumber } from './FtoShapeGallery';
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
  const [lastShape, setLastShape] = useState<number | null>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  const shapeHeadingRef = useRef<HTMLHeadingElement>(null);
  const entries = ftoCases[step];
  const item = entries[step === 'shapes' ? (lastShape ?? 0) : index];
  const grip = getFtoGrip(step);
  const frontChoices = ['Purple', 'Blue', 'Red'];
  const canRegrip = step === 'pairs' || step === 'corners' || step === 'triangles';
  const reference = useMemo(
    () => ftoGripPattern(geometry, grip).applyAlg(parkedGrey ? "Rv'" : ['', 'Uv', "Uv'"][angle]),
    [geometry, grip, angle, parkedGrey],
  );
  const { prepare, solve } = useMemo(() => ftoCaseMoves(item), [item]);
  const highlight = useMemo(
    () => ftoCaseHighlights(geometry, reference, step),
    [geometry, reference, step],
  );
  const shapeImages = useMemo(
    () =>
      step === 'shapes' && showShapeGallery
        ? entries.map((entry) => ({
            id: entry.id,
            name: entry.name,
            pattern: reference.applyAlg(ftoCaseMoves(entry).prepare.join(' ')),
          }))
        : [],
    [entries, reference, step, showShapeGallery],
  );

  useEffect(() => {
    if (lastShape === null) return;
    if (showShapeGallery) {
      galleryRef.current
        ?.querySelector<HTMLButtonElement>(`[data-shape-index="${lastShape}"]`)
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
          parkedGrey={parkedGrey}
          lastSelected={lastShape}
          onGripChange={setParkedGrey}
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
            <ArrowLeft size={16} /> Back to all shapes
          </button>
          <h2 ref={shapeHeadingRef} tabIndex={-1}>
            Case {ftoShapeNumber(lastShape)} · {item.name}
          </h2>
        </div>
      )}
      <p className="fto-grip">
        <strong>Match the grip:</strong>{' '}
        {canRegrip
          ? `Yellow on U, white on D, ${frontChoices[angle].toLowerCase()} on F. Keep this grip through the algorithm.`
          : parkedGrey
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
        highlight={preparing ? undefined : highlight}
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
