import { Alg } from 'cubing/alg';
import { KPattern, type KPuzzle } from 'cubing/kpuzzle';
import { puzzles } from 'cubing/puzzles';
import type {
  AlgorithmCase,
  CaseDiagramData,
  SetupOptions,
  StickerColor,
  TrainerEngine,
  TrainingSetup,
} from '../training/types.ts';

export interface CubeEngine {
  puzzle: KPuzzle;
  orientations: Map<string, string>;
}

let enginePromise: Promise<CubeEngine> | null = null;

export async function getEngine(): Promise<CubeEngine> {
  if (!enginePromise) {
    enginePromise = (async () => {
      const puzzle = await puzzles['3x3x3'].kpuzzle();
      const orientations = new Map<string, string>();
      const queue = [{ pattern: puzzle.defaultPattern(), rotation: '' }];
      while (queue.length > 0) {
        const entry = queue.shift();
        if (!entry) {
          break;
        }
        const key = entry.pattern.patternData.CENTERS.pieces.join(',');
        if (orientations.has(key)) {
          continue;
        }
        orientations.set(key, new Alg(entry.rotation).invert().toString());
        for (const move of ['x', 'y', 'z']) {
          queue.push({
            pattern: entry.pattern.applyAlg(move),
            rotation: `${entry.rotation} ${move}`.trim(),
          });
        }
      }
      return { puzzle, orientations };
    })().catch((error: unknown) => {
      enginePromise = null;
      throw error;
    });
  }
  return enginePromise;
}

export function normalise(
  pattern: KPattern,
  engine: CubeEngine,
): { pattern: KPattern; rotation: string } {
  const key = pattern.patternData.CENTERS.pieces.join(',');
  const rotation = engine.orientations.get(key);
  if (rotation === undefined) {
    throw new Error('The cube orientation could not be resolved.');
  }
  return { pattern: pattern.applyAlg(rotation), rotation };
}

type Sticker = ['CORNERS' | 'EDGES', number, number] | ['CENTERS', number, number];

const stickers: Sticker[] = [
  ['CORNERS', 2, 0],
  ['EDGES', 2, 0],
  ['CORNERS', 1, 0],
  ['EDGES', 3, 0],
  ['CENTERS', 0, 0],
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

export function patternMask(pattern: KPattern): boolean[] {
  return stickers.map(([orbitName, location, orientation]) => {
    const orbit = pattern.patternData[orbitName];
    const piece = orbit.pieces[location];
    if (orbitName === 'CENTERS') {
      return piece === 0;
    }
    return piece < 4 && orbit.orientation[location] === orientation;
  });
}

function maskSignature(pattern: KPattern): string {
  return ['', 'U', 'U2', "U'"]
    .map((auf) => patternMask(pattern.applyAlg(auf)).map(Number).join(''))
    .sort()[0];
}

// Piece-local sticker order follows cubing.js's UFR, URB, UBL, ULF / UF, UR, UB, UL.
// Standard scheme with yellow U and green F: orange R, blue B, red L.
const cornerColors: StickerColor[][] = [
  ['yellow', 'orange', 'green'],
  ['yellow', 'blue', 'orange'],
  ['yellow', 'red', 'blue'],
  ['yellow', 'green', 'red'],
];
const edgeColors: StickerColor[][] = [
  ['yellow', 'green'],
  ['yellow', 'orange'],
  ['yellow', 'blue'],
  ['yellow', 'red'],
];

export function patternColors(pattern: KPattern): StickerColor[] {
  return stickers.map(([orbitName, location, stickerOrientation]) => {
    if (orbitName === 'CENTERS') return 'yellow';
    const orbit = pattern.patternData[orbitName];
    const colors = (orbitName === 'CORNERS' ? cornerColors : edgeColors)[orbit.pieces[location]];
    if (!colors) return 'muted';
    return colors[
      (stickerOrientation - orbit.orientation[location] + colors.length) % colors.length
    ];
  });
}

export function pllSignature(pattern: KPattern): string {
  const sideOrder: StickerColor[] = ['green', 'orange', 'blue', 'red'];
  // AUF moves the pattern; cyclic colour relabelling covers the final alignment / y grip.
  return ['', 'U', 'U2', "U'"]
    .flatMap((auf) => {
      const sides = patternColors(pattern.applyAlg(auf)).slice(9);
      return [0, 1, 2, 3].map((shift) =>
        sides.map((color) => (sideOrder.indexOf(color) + shift) % 4).join(''),
      );
    })
    .sort()[0];
}

function diagramFor(pattern: KPattern, kind: 'oll' | 'pll'): CaseDiagramData {
  return {
    kind: 'last-layer',
    stickers:
      kind === 'pll'
        ? patternColors(pattern)
        : patternMask(pattern).map((yellow) => (yellow ? 'yellow' : 'muted')),
  };
}

export function hasSolvedF2L(pattern: KPattern): boolean {
  return ['CORNERS', 'EDGES'].every((orbitName) => {
    const orbit = pattern.patternData[orbitName];
    return orbit.pieces
      .slice(4)
      .every((piece, index) => piece === index + 4 && orbit.orientation[index + 4] === 0);
  });
}

async function validateAlgorithm(
  definition: AlgorithmCase,
  algorithm: string,
  kind: 'oll' | 'pll',
): Promise<string> {
  const engine = await getEngine();
  let parsed: Alg;
  try {
    parsed = new Alg(algorithm.trim().replaceAll('’', "'"));
  } catch {
    throw new Error("That notation could not be read. Use standard moves such as R, U2, r and M'.");
  }
  if (parsed.toString().length === 0 || parsed.toString().length > 500) {
    throw new Error('Enter an algorithm of up to 500 characters.');
  }
  let target: KPattern;
  try {
    target = normalise(engine.puzzle.defaultPattern().applyAlg(parsed.invert()), engine).pattern;
  } catch {
    throw new Error('That algorithm contains a move that is not available on a 3×3.');
  }
  const reference = normalise(
    engine.puzzle.defaultPattern().applyAlg(new Alg(definition.algorithm).invert()),
    engine,
  ).pattern;
  const matches =
    kind === 'oll'
      ? maskSignature(target) === maskSignature(reference)
      : patternMask(target).slice(0, 9).every(Boolean) &&
        pllSignature(target) === pllSignature(reference);
  if (!hasSolvedF2L(target) || !matches) {
    throw new Error(
      `That algorithm does not match ${definition.label}. Check the case, grip and moves before saving.`,
    );
  }
  return parsed.toString();
}

function shuffledFour(random: () => number): number[] {
  const values = [0, 1, 2, 3];
  for (let index = values.length - 1; index > 0; index -= 1) {
    const next = Math.floor(random() * (index + 1));
    [values[index], values[next]] = [values[next], values[index]];
  }
  return values;
}

function parity(values: number[]): number {
  let inversions = 0;
  for (let first = 0; first < values.length; first += 1) {
    for (let second = first + 1; second < values.length; second += 1) {
      if (values[first] > values[second]) {
        inversions += 1;
      }
    }
  }
  return inversions % 2;
}

// Tidies generated moves for display: trigger brackets are expanded, because a scramble is
// executed move by move and an inverted grouping cannot be read off the page.
export function displayAlgorithm(algorithm: Alg): string {
  return algorithm
    .expand()
    .toString()
    .replace(/\b([URFDLBMESxyzurfdlb]w?)2'/g, (_move, face: string) => `${face}2`);
}

export function randomPLL(puzzle: KPuzzle, random: () => number): KPattern {
  const data = structuredClone(puzzle.defaultPattern().patternData);
  const corners = shuffledFour(random);
  const edges = shuffledFour(random);
  if (parity(corners) !== parity(edges)) {
    [edges[0], edges[1]] = [edges[1], edges[0]];
  }
  data.CORNERS.pieces.splice(0, 4, ...corners);
  data.EDGES.pieces.splice(0, 4, ...edges);
  return new KPattern(puzzle, data);
}

async function createSetup(
  definition: AlgorithmCase,
  algorithm: string,
  options: SetupOptions,
  kind: 'oll' | 'pll',
  random = Math.random,
): Promise<TrainingSetup> {
  const engine = await getEngine();
  const parsed = new Alg(algorithm);
  const auf = options.randomAuf ? ['', 'U', 'U2', "U'"][Math.floor(random() * 4)] : '';
  const finalAuf =
    kind === 'pll' && options.style === 'random-state'
      ? ['', 'U', 'U2', "U'"][Math.floor(random() * 4)]
      : '';
  let target: KPattern;
  let scramble: string;
  let rotation: string;
  if (options.style === 'quick') {
    const initial = normalise(engine.puzzle.defaultPattern().applyAlg(parsed.invert()), engine);
    rotation = initial.rotation;
    target = initial.pattern.applyAlg(auf);
    scramble = displayAlgorithm(parsed.invert().concat(new Alg(rotation)).concat(new Alg(auf)));
  } else {
    const starting =
      kind === 'oll'
        ? randomPLL(engine.puzzle, random)
        : engine.puzzle.defaultPattern().applyAlg(finalAuf);
    const initial = normalise(starting.applyAlg(parsed.invert()), engine);
    rotation = initial.rotation;
    target = initial.pattern.applyAlg(auf);
    const { experimentalSolve3x3x3IgnoringCenters } = await import('cubing/search');
    const solution = await experimentalSolve3x3x3IgnoringCenters(target);
    scramble = displayAlgorithm(solution.invert());
    const actual = engine.puzzle.defaultPattern().applyAlg(scramble);
    if (
      !hasSolvedF2L(actual) ||
      diagramFor(actual, kind).stickers.join(',') !== diagramFor(target, kind).stickers.join(',')
    ) {
      throw new Error('The generated scramble did not match the selected case. Please try again.');
    }
  }
  // Only the generated setup moves are tidied; the saved algorithm keeps the notation it was
  // written in, so grips such as U2' and trigger brackets survive to the practice screen.
  const solution = [
    displayAlgorithm(new Alg(auf).invert()),
    displayAlgorithm(new Alg(rotation).invert()),
    parsed.toString(),
    displayAlgorithm(new Alg(finalAuf).invert()),
  ]
    .filter((part) => part.length > 0)
    .join(' ');
  return {
    caseId: definition.id,
    label: definition.label,
    scramble,
    solution,
    diagram: diagramFor(target, kind),
    style: options.style,
  };
}

export function lastLayerTrainer(kind: 'oll' | 'pll'): TrainerEngine {
  return {
    async referenceDiagram(definition) {
      const engine = await getEngine();
      const state = normalise(
        engine.puzzle.defaultPattern().applyAlg(new Alg(definition.algorithm).invert()),
        engine,
      );
      return diagramFor(state.pattern, kind);
    },
    validateAlgorithm: (definition, algorithm) => validateAlgorithm(definition, algorithm, kind),
    createSetup: (definition, algorithm, options, random) =>
      createSetup(definition, algorithm, options, kind, random),
  };
}
