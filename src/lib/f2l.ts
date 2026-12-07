import { Alg } from 'cubing/alg';
import { KPattern } from 'cubing/kpuzzle';
import {
  displayAlgorithm,
  getEngine,
  hasSolvedF2L,
  normalise,
  randomPLL,
  type CubeEngine,
} from './cube.ts';
import type { CaseDiagramData, StickerColor, TrainerEngine } from '../training/types.ts';

export const f2lAufs = ['', 'U', 'U2', "U'"];
const cornerId = 4; // DFR
const edgeId = 8; // FR
export function isF2lDrill(pattern: KPattern): boolean {
  return (
    (['CORNERS', 'EDGES'] as const).every((name) => {
      const target = name === 'CORNERS' ? cornerId : edgeId;
      const { pieces, orientation } = pattern.patternData[name];
      const location = pieces.indexOf(target);
      return (
        (location < 4 || location === target) &&
        pieces.every(
          (piece, index) =>
            index < 4 || index === target || (piece === index && orientation[index] === 0),
        )
      );
    }) && !hasSolvedF2L(pattern)
  );
}
export function f2lPose(pattern: KPattern): string {
  const { CORNERS, EDGES } = pattern.patternData;
  const corner = CORNERS.pieces.indexOf(cornerId);
  const edge = EDGES.pieces.indexOf(edgeId);
  return `${corner}:${CORNERS.orientation[corner]}/${edge}:${EDGES.orientation[edge]}`;
}
export function f2lSignature(pattern: KPattern): string {
  return f2lAufs.map((auf) => f2lPose(pattern.applyAlg(auf))).sort()[0];
}

// Keep the starting frame fixed. A rotation in the algorithm changes its *ending* frame;
// undo that rotation after execution so the next scramble uses the same grip.
export function f2lFixedGrip(algorithm: Alg, engine: CubeEngine): Alg {
  const { rotation } = normalise(engine.puzzle.defaultPattern().applyAlg(algorithm), engine);
  return algorithm.concat(new Alg(rotation));
}

// Top (nine), side-facing top row (back/right/front/left), then four side centres
// and the four outward stickers of the front-right slot (front corner/edge, right corner/edge).
type Facelet = ['CORNERS' | 'EDGES', number, number];
const upper: Facelet[] = [
  ['CORNERS', 2, 0],
  ['EDGES', 2, 0],
  ['CORNERS', 1, 0],
  ['EDGES', 3, 0],
  ['EDGES', 1, 0],
  ['CORNERS', 3, 0],
  ['EDGES', 0, 0],
  ['CORNERS', 0, 0],
  ['CORNERS', 2, 2],
  ['EDGES', 2, 1],
  ['CORNERS', 1, 1],
  ['CORNERS', 1, 2],
  ['EDGES', 1, 1],
  ['CORNERS', 0, 1],
  ['CORNERS', 3, 1],
  ['EDGES', 0, 1],
  ['CORNERS', 0, 2],
  ['CORNERS', 2, 1],
  ['EDGES', 3, 1],
  ['CORNERS', 3, 2],
];
export function f2lDiagram(pattern: KPattern): CaseDiagramData {
  const stickers = upper.map(([name, position, face]): StickerColor => {
    const orbit = pattern.patternData[name];
    const corner = name === 'CORNERS';
    if (orbit.pieces[position] !== (corner ? cornerId : edgeId)) return 'muted';
    const colors = (corner ? ['white', 'green', 'orange'] : ['green', 'orange']) as StickerColor[];
    return colors[(face - orbit.orientation[position] + colors.length) % colors.length];
  });
  stickers.splice(4, 0, 'yellow');
  stickers.push('blue', 'orange', 'green', 'red');
  for (const [name, face] of [
    ['CORNERS', 1],
    ['EDGES', 0],
    ['CORNERS', 2],
    ['EDGES', 1],
  ] as const) {
    const orbit = pattern.patternData[name];
    const corner = name === 'CORNERS';
    const target = corner ? cornerId : edgeId;
    const colors = (corner ? ['white', 'green', 'orange'] : ['green', 'orange']) as StickerColor[];
    stickers.push(
      orbit.pieces[target] === target
        ? colors[(face - orbit.orientation[target] + colors.length) % colors.length]
        : 'muted',
    );
  }
  return { kind: 'f2l', stickers };
}

function randomLastLayer(engine: CubeEngine, random: () => number): KPattern {
  const data = randomPLL(engine.puzzle, random).patternData;
  for (const [name, modulus] of [
    ['CORNERS', 3],
    ['EDGES', 2],
  ] as const) {
    const orientation = data[name].orientation;
    let sum = 0;
    for (let index = 0; index < 3; index += 1) {
      orientation[index] = Math.floor(random() * modulus);
      sum += orientation[index];
    }
    orientation[3] = (modulus - (sum % modulus)) % modulus;
  }
  return new KPattern(engine.puzzle, data);
}

export const f2lTrainer: TrainerEngine = {
  async referenceDiagram(definition) {
    const engine = await getEngine();
    const alg = f2lFixedGrip(new Alg(definition.algorithm), engine);
    return f2lDiagram(engine.puzzle.defaultPattern().applyAlg(alg.invert()));
  },
  async validateAlgorithm(definition, algorithm) {
    const engine = await getEngine();
    const input = algorithm.trim().replace(/[’′]/g, "'");
    if (!input || input.length > 500)
      throw new Error('Enter an algorithm of up to 500 characters.');
    const solved = engine.puzzle.defaultPattern();
    let parsed: Alg;
    let target: KPattern;
    try {
      parsed = new Alg(input);
      target = solved.applyAlg(f2lFixedGrip(parsed, engine).invert());
    } catch {
      throw new Error('That notation could not be read as a 3×3 algorithm.');
    }
    const reference = solved.applyAlg(f2lFixedGrip(new Alg(definition.algorithm), engine).invert());
    if (!isF2lDrill(target) || f2lSignature(target) !== f2lSignature(reference))
      throw new Error(`That algorithm does not match ${definition.label} in the front-right slot.`);
    return parsed.toString();
  },
  async createSetup(definition, algorithm, options, random = Math.random) {
    const engine = await getEngine();
    const alg = f2lFixedGrip(new Alg(algorithm), engine);
    const auf = new Alg(options.randomAuf ? f2lAufs[Math.floor(random() * 4)] : '');
    const undo = alg.invert().concat(auf);
    const solved = engine.puzzle.defaultPattern();
    const target = (options.style === 'quick' ? solved : randomLastLayer(engine, random)).applyAlg(
      undo,
    );
    if (!isF2lDrill(target))
      throw new Error('This algorithm does not set up a front-right F2L drill.');
    let scramble = displayAlgorithm(undo);
    if (options.style === 'random-state') {
      const { experimentalSolve3x3x3IgnoringCenters } = await import('cubing/search');
      scramble = displayAlgorithm((await experimentalSolve3x3x3IgnoringCenters(target)).invert());
      const actual = solved.applyAlg(scramble);
      if (!isF2lDrill(actual) || f2lPose(actual) !== f2lPose(target))
        throw new Error(
          'The generated scramble did not match the selected case. Please try again.',
        );
    }
    return {
      caseId: definition.id,
      label: definition.label,
      scramble,
      solution: [displayAlgorithm(auf.invert()), alg.toString()].filter(Boolean).join(' '),
      diagram: f2lDiagram(target),
      style: options.style,
    };
  },
};
