import assert from 'node:assert/strict';
import { puzzles } from 'cubing/puzzles';
import { algorithmSets } from '../src/training/catalog.ts';
import { getTrainer } from '../src/training/engines.ts';
import { hasSolvedF2L, patternMask, pllSignature, patternColors } from '../src/lib/cube.ts';

const puzzle = await puzzles['3x3x3'].kpuzzle();
console.time('All-set cube checks');
for (const set of algorithmSets) {
  const trainer = getTrainer(set);
  const signatures = new Set<string>();
  let continuous = puzzle.defaultPattern();
  for (const definition of set.cases) {
    await trainer.validateAlgorithm(definition, definition.algorithm);
    for (const style of ['quick', 'random-state'] as const) {
      const setup = await trainer.createSetup(definition, definition.algorithm, {
        randomAuf: true,
        style,
      });
      const state = puzzle.defaultPattern().applyAlg(setup.scramble);
      assert.ok(hasSolvedF2L(state), `${definition.label}: F2L`);
      assert.deepEqual(
        setup.diagram.stickers,
        set.trainerId === '333-pll'
          ? patternColors(state)
          : patternMask(state).map((value) => (value ? 'yellow' : 'muted')),
      );
      const finished = state.applyAlg(setup.solution);
      assert.ok(hasSolvedF2L(finished));
      assert.ok(patternMask(finished).slice(0, 9).every(Boolean));
      if (set.trainerId === '333-pll')
        assert.ok(
          finished.experimentalIsSolved({
            ignorePuzzleOrientation: true,
            ignoreCenterOrientation: true,
          }),
          `${definition.label}: complete solve`,
        );
      if (style === 'random-state') {
        continuous = continuous.applyAlg(setup.scramble).applyAlg(setup.solution);
        assert.ok(hasSolvedF2L(continuous));
        assert.ok(patternMask(continuous).slice(0, 9).every(Boolean));
        if (set.trainerId === '333-pll')
          assert.ok(
            continuous.experimentalIsSolved({
              ignorePuzzleOrientation: true,
              ignoreCenterOrientation: true,
            }),
          );
        signatures.add(
          set.trainerId === '333-pll'
            ? pllSignature(state)
            : ['', 'U', 'U2', "U'"]
                .map((auf) => patternMask(state.applyAlg(auf)).map(Number).join(''))
                .sort()[0],
        );
      }
    }
  }
  assert.equal(
    signatures.size,
    set.cases.length,
    `${set.name}: unique cases, not arbitrary permutations`,
  );
  console.log(
    `${set.name}: ${set.cases.length} algorithms, quick/random-state setups, diagrams and continuous practice verified.`,
  );
}
console.timeEnd('All-set cube checks');
process.exit(0);
