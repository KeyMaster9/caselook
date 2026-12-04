import { describe, expect, it } from 'vitest';
import {
  applyCubeMoves,
  createCube,
  invertMoves,
  isFirstTwoLayersPiece,
  isLastLayerCorner,
  isLastLayerEdge,
  lastLayerCrossShape,
  lastLayerProgress,
  parseCubeMoves,
  faceVectors,
  sameVector,
  type Cubie,
} from '../../src/lib/cubeGeometry';
import {
  CORNER_CYCLE_ALGORITHM,
  CORNER_TWIST_ALGORITHM,
  CORNER_TWIST_PAIR,
  EDGE_SWAP_ALGORITHM,
  LAST_CROSS_ALGORITHM,
  cornerTwistLesson,
  dotToCrossLesson,
  getLastCrossCase,
  lastCornerLesson,
  lastCrossCases,
  lastEdgeLesson,
  oppositeEdgeLesson,
  stuckCornerLesson,
  lastLayerViewPreferences,
} from '../../src/training/lastLayer';
import { defaultCrossPreferences } from '../../src/training/cross';

const solvedPiece = (cubie: Cubie) =>
  cubie.position.join(',') === cubie.id &&
  cubie.stickers.every((sticker) => sameVector(sticker.normal, faceVectors[sticker.face]));
const firstTwoLayersIntact = (cube: Cubie[]) =>
  cube.filter((cubie) => isFirstTwoLayersPiece(cubie) && !solvedPiece(cubie)).length === 0;
const run = (algorithm: string, cube = createCube()) =>
  applyCubeMoves(cube, parseCubeMoves(algorithm));

/** These run to a finished cube; the three cross cases deliberately stop at the next shape. */
const solvingLessons = [
  ['full chain', dotToCrossLesson] as const,
  ['position edges', lastEdgeLesson] as const,
  ['position corners', lastCornerLesson] as const,
  ['twist corners', cornerTwistLesson] as const,
];
const everyLesson = [
  ...lastCrossCases.map((entry) => [`cross/${entry.id}`, entry] as const),
  ...solvingLessons,
];

describe('last-layer lesson examples', () => {
  it.each(solvingLessons)('%s finishes on a solved cube', (_label, lesson) => {
    const finished = applyCubeMoves(lesson.example.cube, lesson.example.moves);
    expect(lastLayerProgress(finished).complete).toBe(true);
  });

  it.each(everyLesson)('%s has one instruction per move', (_label, lesson) => {
    expect(lesson.instructions).toHaveLength(lesson.example.moves.length);
  });

  it.each(everyLesson)('%s setup moves recreate the example from solved', (_label, lesson) => {
    const rebuilt = applyCubeMoves(createCube(), lesson.example.exampleSetupMoves);
    expect(rebuilt.map((cubie) => cubie.position.join(','))).toEqual(
      lesson.example.cube.map((cubie) => cubie.position.join(',')),
    );
  });

  it.each(solvingLessons)('%s setup moves are exactly its inverse', (_label, lesson) => {
    expect(lesson.example.exampleSetupMoves).toEqual(invertMoves(lesson.example.moves));
  });

  it.each(everyLesson)('%s splits its moves into the two labelled stages', (_label, lesson) => {
    const { alignmentMoves, insertionMoves, moves, insertionIndex } = lesson.example;
    expect([...alignmentMoves, ...insertionMoves]).toEqual(moves);
    expect(alignmentMoves).toHaveLength(insertionIndex);
  });

  it.each(everyLesson)('%s starts with the first two layers solved', (_label, lesson) => {
    expect(firstTwoLayersIntact(lesson.example.cube)).toBe(true);
  });
});

describe('orienting the last-layer edges', () => {
  it('starts each cross case on the shape it claims to teach', () => {
    expect(lastCrossCases.map((entry) => lastLayerCrossShape(entry.example.cube).shape)).toEqual([
      'dot',
      'l-shape',
      'bar',
    ]);
  });

  it('walks dot to L-shape to bar to cross with the one algorithm', () => {
    const dot = getLastCrossCase('dot').example.cube;
    expect(lastLayerCrossShape(dot).shape).toBe('dot');
    const afterFirst = run(LAST_CROSS_ALGORITHM, dot);
    expect(lastLayerCrossShape(afterFirst).shape).toBe('l-shape');
    const aimed = run('U2', afterFirst);
    expect(lastLayerCrossShape(aimed).shape).toBe('l-shape');
    const afterSecond = run(LAST_CROSS_ALGORITHM, aimed);
    expect(lastLayerCrossShape(afterSecond).shape).toBe('bar');
    const afterThird = run(LAST_CROSS_ALGORITHM, afterSecond);
    expect(lastLayerCrossShape(afterThird).shape).toBe('cross');
  });

  it('keeps the first two layers through every repetition', () => {
    let cube = getLastCrossCase('dot').example.cube;
    expect(firstTwoLayersIntact(cube)).toBe(true);
    for (const stage of [
      LAST_CROSS_ALGORITHM,
      `U2 ${LAST_CROSS_ALGORITHM}`,
      LAST_CROSS_ALGORITHM,
    ]) {
      cube = run(stage, cube);
      expect(firstTwoLayersIntact(cube)).toBe(true);
    }
  });

  it('ends each case on the shape its card promises', () => {
    const results = lastCrossCases.map(
      (entry) => lastLayerCrossShape(applyCubeMoves(entry.example.cube, entry.example.moves)).shape,
    );
    expect(results).toEqual(['l-shape', 'bar', 'cross']);
  });

  it('explains where each case leaves the learner', () => {
    for (const entry of lastCrossCases) expect(entry.completion).toBeTruthy();
  });

  it('tells the learner the truth about a bar held the wrong way', () => {
    // The bar case insists on left-to-right; turned a quarter it undoes itself back to a dot.
    const bar = getLastCrossCase('bar').example.cube;
    expect(lastLayerCrossShape(run(LAST_CROSS_ALGORITHM, bar)).shape).toBe('cross');
    expect(lastLayerCrossShape(run(`U ${LAST_CROSS_ALGORITHM}`, bar)).shape).toBe('dot');
  });
});

describe('positioning the last-layer edges', () => {
  it('swaps exactly the front and right edges', () => {
    const cube = run(EDGE_SWAP_ALGORITHM);
    const moved = cube.filter(
      (cubie) => isLastLayerEdge(cubie) && cubie.position.join(',') !== cubie.id,
    );
    expect(moved.map((cubie) => cubie.id).sort()).toEqual(['0,1,1', '1,1,0']);
  });

  it('leaves the cross oriented and the first two layers solved', () => {
    const cube = run(EDGE_SWAP_ALGORITHM);
    expect(lastLayerCrossShape(cube).shape).toBe('cross');
    expect(firstTwoLayersIntact(cube)).toBe(true);
  });

  it('can only ever swap neighbouring edges, never an opposite pair', () => {
    const grips = ['', 'U', 'U2', "U'"].map((turn) =>
      parseCubeMoves(
        `${turn} ${EDGE_SWAP_ALGORITHM} ${invertMoves(parseCubeMoves(turn)).join(' ')}`.trim(),
      ),
    );
    const edgeIds = ['0,1,1', '1,1,0', '0,1,-1', '-1,1,0'];
    for (const grip of grips) {
      const cube = applyCubeMoves(createCube(), grip);
      const moved = edgeIds.filter(
        (id) => cube.find((cubie) => cubie.id === id)!.position.join(',') !== id,
      );
      expect(moved).toHaveLength(2);
      const [a, b] = moved.map((slot) => slot.split(',').map(Number));
      // Opposite slots would negate on both axes; a neighbouring pair never does.
      expect(a[0] === -b[0] && a[2] === -b[2]).toBe(false);
    }
  });

  it('starts the opposite-pair lesson with two opposite edges already right', () => {
    const start = oppositeEdgeLesson.example.cube;
    const edgeIds = ['0,1,1', '1,1,0', '0,1,-1', '-1,1,0'];
    const right = edgeIds.filter(
      (id) => start.find((cubie) => cubie.id === id)!.position.join(',') === id,
    );
    expect(right).toHaveLength(2);
    const [a, b] = right.map((slot) => slot.split(',').map(Number));
    expect(a[0] === -b[0] && a[2] === -b[2]).toBe(true);
    expect(firstTwoLayersIntact(start)).toBe(true);
    expect(lastLayerCrossShape(start).shape).toBe('cross');
  });

  it('breaks the opposite pair up in one run, and says three are needed', () => {
    const after = applyCubeMoves(oppositeEdgeLesson.example.cube, oppositeEdgeLesson.example.moves);
    const edgeIds = ['0,1,1', '1,1,0', '0,1,-1', '-1,1,0'];
    const right = edgeIds.filter(
      (id) => after.find((cubie) => cubie.id === id)!.position.join(',') === id,
    );
    expect(right.length).toBeLessThan(2);
    expect(lastLayerCrossShape(after).shape).toBe('cross');
    expect(oppositeEdgeLesson.completion).toContain('three runs');
  });

  it('scrambles corner positions, which the next step then fixes', () => {
    const cube = run(EDGE_SWAP_ALGORITHM);
    const movedCorners = cube.filter(
      (cubie) => isLastLayerCorner(cubie) && cubie.position.join(',') !== cubie.id,
    );
    expect(movedCorners).toHaveLength(4);
  });
});

describe('positioning the last-layer corners', () => {
  it('cycles the other three corners and leaves the front-right one alone', () => {
    const cube = run(CORNER_CYCLE_ALGORITHM);
    const home = cube.find((cubie) => cubie.id === '1,1,1')!;
    expect(home.position.join(',')).toBe('1,1,1');
    expect(solvedPiece(home)).toBe(true);
    const moved = cube.filter(
      (cubie) => isLastLayerCorner(cubie) && cubie.position.join(',') !== cubie.id,
    );
    // Front-left, back-left and back-right move round; the front-right corner never leaves.
    expect(moved.map((cubie) => cubie.id).sort()).toEqual(['-1,1,-1', '-1,1,1', '1,1,-1']);
  });

  it('never disturbs an edge or the first two layers', () => {
    const cube = run(CORNER_CYCLE_ALGORITHM);
    expect(firstTwoLayersIntact(cube)).toBe(true);
    expect(cube.filter((cubie) => isLastLayerEdge(cubie) && !solvedPiece(cubie))).toHaveLength(0);
  });

  // Holding a different corner at the front-right is a whole-cube rotation. On a fixed frame
  // that is conjugation by U, which — unlike a bare AUF — leaves the solved edges alone.
  const grips = ['', 'U', 'U2', "U'"].map((turn) =>
    parseCubeMoves(
      `${turn} ${CORNER_CYCLE_ALGORITHM} ${invertMoves(parseCubeMoves(turn)).join(' ')}`.trim(),
    ),
  );
  const cornerIds = ['1,1,1', '1,1,-1', '-1,1,-1', '-1,1,1'];
  const placed = (cube: Cubie[]) =>
    cornerIds.filter((id) => cube.find((cubie) => cubie.id === id)!.position.join(',') === id)
      .length;

  /** Every corner arrangement reachable while the edges and lower layers stay solved. */
  function reachableArrangements() {
    const key = (cube: Cubie[]) =>
      cornerIds.map((id) => cube.find((cubie) => cubie.id === id)!.position.join(',')).join('|');
    const found = new Map<string, Cubie[]>([[key(createCube()), createCube()]]);
    const queue: Cubie[][] = [createCube()];
    while (queue.length) {
      const cube = queue.shift()!;
      for (const grip of grips) {
        const next = applyCubeMoves(cube, grip);
        if (found.has(key(next))) continue;
        found.set(key(next), next);
        queue.push(next);
      }
    }
    return [...found.values()];
  }

  it('leaves exactly three arrangements with no corner in place', () => {
    const arrangements = reachableArrangements();
    expect(arrangements).toHaveLength(12);
    const counts = arrangements.map(placed);
    expect(counts.filter((n) => n === 4)).toHaveLength(1);
    expect(counts.filter((n) => n === 1)).toHaveLength(8);
    expect(counts.filter((n) => n === 0)).toHaveLength(3);
    // A corner arrangement can never leave exactly two or three corners home.
    expect(counts.filter((n) => n === 2 || n === 3)).toHaveLength(0);
  });

  it('always rescues a stuck arrangement in one run, whichever grip is used', () => {
    const stuck = reachableArrangements().filter((cube) => placed(cube) === 0);
    expect(stuck).toHaveLength(3);
    for (const cube of stuck)
      for (const grip of grips) expect(placed(applyCubeMoves(cube, grip))).toBe(1);
  });

  it('teaches the stuck case from a genuinely stuck position', () => {
    const start = stuckCornerLesson.example.cube;
    expect(firstTwoLayersIntact(start)).toBe(true);
    expect(lastLayerProgress(start).placedEdges).toBe(4);
    expect(lastLayerProgress(start).crossComplete).toBe(true);
    expect(placed(start)).toBe(0);
    const after = applyCubeMoves(start, stuckCornerLesson.example.moves);
    expect(placed(after)).toBe(1);
    expect(firstTwoLayersIntact(after)).toBe(true);
    expect(stuckCornerLesson.completion).toBeTruthy();
  });
});

describe('twisting the last-layer corners', () => {
  it('turns the two right-hand corners in place and moves nothing else', () => {
    const cube = run(CORNER_TWIST_PAIR);
    // Nothing is permuted at all: every piece is home, two corners are merely facing the wrong way.
    expect(cube.filter((cubie) => cubie.position.join(',') !== cubie.id)).toHaveLength(0);
    const twisted = cube.filter((cubie) => isLastLayerCorner(cubie) && !solvedPiece(cubie));
    expect(twisted.map((cubie) => cubie.id).sort()).toEqual(['1,1,-1', '1,1,1']);
  });

  it('hands back solved lower layers at the end of each half', () => {
    // An R or L turn lifts lower-layer pieces while it is in flight; what matters is that each
    // half puts them back, so the learner is never left holding a broken cube between sequences.
    const { cube, moves } = cornerTwistLesson.example;
    const half = parseCubeMoves(CORNER_TWIST_ALGORITHM).length;
    expect(firstTwoLayersIntact(cube)).toBe(true);
    expect(firstTwoLayersIntact(applyCubeMoves(cube, moves.slice(0, half)))).toBe(true);
    expect(firstTwoLayersIntact(applyCubeMoves(cube, moves))).toBe(true);
  });

  it('needs each half: the right-hand sequence alone leaves the top scrambled', () => {
    const halfWay = run(CORNER_TWIST_ALGORITHM);
    expect(halfWay.filter((cubie) => cubie.position.join(',') !== cubie.id).length).toBeGreaterThan(
      0,
    );
    expect(firstTwoLayersIntact(halfWay)).toBe(true);
  });

  it('returns to solved after three repetitions', () => {
    let cube = createCube();
    for (let round = 1; round <= 3; round += 1) {
      cube = run(CORNER_TWIST_PAIR, cube);
      expect(lastLayerProgress(cube).complete).toBe(round === 3);
    }
  });

  it('finishes the example on a solved cube', () => {
    const finished = applyCubeMoves(
      cornerTwistLesson.example.cube,
      cornerTwistLesson.example.moves,
    );
    expect(firstTwoLayersIntact(finished)).toBe(true);
    expect(lastLayerProgress(finished).complete).toBe(true);
  });

  it('starts from a legal position: only corner orientation is wrong', () => {
    const start = cornerTwistLesson.example.cube;
    const progress = lastLayerProgress(start);
    expect(progress.firstTwoLayersIntact).toBe(true);
    expect(progress.crossComplete).toBe(true);
    expect(progress.placedEdges).toBe(4);
    expect(progress.cornersPlaced).toBe(true);
    expect(progress.complete).toBe(false);
  });
});

describe('last-layer shape detection', () => {
  it('names each shape from the oriented edge slots', () => {
    expect(lastLayerCrossShape(createCube()).shape).toBe('cross');
    expect(lastLayerCrossShape(run(LAST_CROSS_ALGORITHM)).shape).toBe('l-shape');
    expect(
      lastLayerCrossShape(run(`${LAST_CROSS_ALGORITHM} U2 ${LAST_CROSS_ALGORITHM}`)).shape,
    ).toBe('bar');
  });
});

describe('last-layer view preferences', () => {
  it('flips the view so the last layer is on top without changing the saved colour', () => {
    const saved = defaultCrossPreferences();
    const view = lastLayerViewPreferences(saved);
    expect(saved.primary).toBe('white');
    expect(view.primary).toBe('yellow');
    expect(view.front).toBe(saved.front);
  });
});

describe('unknown cross cases', () => {
  it('refuses an id it does not know', () => {
    expect(() => getLastCrossCase('banana')).toThrow(/Unknown last-layer cross case/);
  });
});
