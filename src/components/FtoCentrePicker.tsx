import { useMemo, useState } from 'react';
import { KPattern } from 'cubing/kpuzzle';
import { RotateCcw } from 'lucide-react';
import { ftoShapeStickerFilter, type FtoGeometry } from '../lib/fto';
import {
  findFtoCentreCase,
  ftoCentreCases,
  ftoCentreSlots,
  ftoSolvedCentres,
} from '../training/ftoCentres';
import FtoDiagram from './FtoDiagram';

const PICKABLE = new Set(ftoCentreSlots.map(({ ord }) => ord));
// Only the six triangles being built are ever drawn in colour here; see ftoShapeStickerFilter.
const ONLY_CENTRES = ftoShapeStickerFilter();

/**
 * Builds the picture a reader has coloured in.
 *
 * The six working slots hold three triangles of each colour, so recolouring one means handing the
 * six pieces back out in the order asked for. Which of the three identical triangles lands where
 * does not matter: a centre is finished when all three of its triangles are the right colour.
 *
 * Half-finished picks ask for four of one colour and two of the other, which no FTO can show. The
 * pool is handed out in a loop so those still draw — the reader has to see the mistake to fix it,
 * and the result is only ever a picture, never a puzzle anything is solved from.
 */
function patternFor(reference: KPattern, arrangement: string) {
  const data = structuredClone(reference.patternData);
  const { pieces } = data.CENTERS;
  const pool: Record<string, number[]> = { U: [], F: [] };
  ftoCentreSlots.forEach((slot, index) => {
    pool[ftoSolvedCentres[index]].push(reference.patternData.CENTERS.pieces[slot.ord]);
  });
  const taken: Record<string, number> = { U: 0, F: 0 };
  ftoCentreSlots.forEach((slot, index) => {
    const belongs = arrangement[index];
    pieces[slot.ord] = pool[belongs][taken[belongs]++ % pool[belongs].length];
  });
  return new KPattern(reference.kpuzzle, data);
}

export default function FtoCentrePicker({
  geometry,
  reference,
  topColour,
  frontColour,
  onOpenCase,
}: {
  geometry: FtoGeometry;
  reference: KPattern;
  topColour: string;
  frontColour: string;
  onOpenCase(index: number): void;
}) {
  const [arrangement, setArrangement] = useState(ftoSolvedCentres);
  const pattern = useMemo(() => patternFor(reference, arrangement), [reference, arrangement]);
  const onTop = [...arrangement].filter((belongs) => belongs === 'U').length;
  const match = findFtoCentreCase(arrangement);
  const index = match ? ftoCentreCases.indexOf(match) : -1;

  const toggle = (ord: number) => {
    const slot = ftoCentreSlots.findIndex((item) => item.ord === ord);
    setArrangement(
      (current) =>
        current.slice(0, slot) + (current[slot] === 'U' ? 'F' : 'U') + current.slice(slot + 1),
    );
  };

  return (
    <section className="fto-centre-picker" aria-labelledby="fto-picker-heading">
      <h2 id="fto-picker-heading">Colour in your own two centres</h2>
      <p>
        Tap each triangle until the picture matches the puzzle in your hands. {topColour} is the
        colour that belongs on <b>U</b>, {frontColour} the one that belongs on <b>F</b>.
      </p>
      <p>
        <strong>Only these six triangles matter.</strong> Ignore the edges, the corners and every
        other face — where the yellow sits is settled later by the parity fix, not here.
      </p>
      <div className="fto-picker-board" role="group" aria-label="Your two centres">
        <FtoDiagram
          geometry={geometry}
          pattern={pattern}
          showColour={ONLY_CENTRES}
          pickable={PICKABLE}
          pickLabel={(ord) => {
            const slot = ftoCentreSlots.findIndex((item) => item.ord === ord);
            const colour = arrangement[slot] === 'U' ? topColour : frontColour;
            return `${ftoCentreSlots[slot].face} ${ftoCentreSlots[slot].spot} triangle, currently ${colour}`;
          }}
          onPick={toggle}
        />
      </div>
      <div className="fto-picker-result" role="status">
        {onTop !== 3 ? (
          <p>
            Each centre needs three triangles. You have <b>{onTop}</b> {topColour} and{' '}
            <b>{6 - onTop}</b> {frontColour}, which no FTO can show — tap another triangle.
          </p>
        ) : !match ? (
          // Every unsolved arrangement is in the table, so three of each and no match means solved.
          <p>
            <strong>Both centres are already done.</strong> Nothing to solve here, so carry on to
            the next step.
          </p>
        ) : (
          <>
            <p>
              <strong>{match.name}.</strong> {match.recognition}
            </p>
            <p className="fto-answer" aria-label="Solution algorithm">
              <code>{match.algorithm}</code>
            </p>
            <button className="button button--primary" onClick={() => onOpenCase(index)}>
              Watch this solve
            </button>
          </>
        )}
      </div>
      {arrangement !== ftoSolvedCentres && (
        <button className="text-button" onClick={() => setArrangement(ftoSolvedCentres)}>
          <RotateCcw size={15} /> Start again
        </button>
      )}
    </section>
  );
}
