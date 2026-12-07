import assert from 'node:assert/strict';
import { Alg } from 'cubing/alg';
import { puzzles } from 'cubing/puzzles';
import { algorithmSets } from '../src/training/catalog.ts';
import { getTrainer } from '../src/training/engines.ts';
import {
  displayAlgorithm,
  hasSolvedF2L,
  patternMask,
  pllSignature,
  patternColors,
} from '../src/lib/cube.ts';
import { f2lDiagram, f2lPose, f2lSignature, isF2lDrill } from '../src/lib/f2l.ts';

const puzzle = await puzzles['3x3x3'].kpuzzle();
console.time('All-set cube checks');
for (const set of algorithmSets) {
  const trainer = getTrainer(set);
  const signatures = new Set<string>();
  let continuous = puzzle.defaultPattern();
  for (const definition of set.cases) {
    const variants = definition.variants;
    assert.ok(variants && variants.length >= 3, `${definition.label}: missing alternatives`);
    assert.equal(definition.algorithm, variants[0].algorithm);
    const sequences = new Set();
    for (const { algorithm, moves } of variants) {
      const expanded = displayAlgorithm(new Alg(algorithm));
      assert.equal(expanded.split(' ').filter((move) => !/^[xyz]/.test(move)).length, moves);
      const simplified = displayAlgorithm(
        new Alg(algorithm).experimentalSimplify({ cancel: true }),
      );
      assert.ok(!sequences.has(simplified), `${definition.label}: duplicate alternative`);
      sequences.add(simplified);
      await trainer.validateAlgorithm(definition, algorithm);
    }
    if (set.trainerId === '333-f2l') {
      assert.equal(variants.length, 10);
      const reference = await trainer.referenceDiagram(definition);
      for (const variant of variants) {
        const setup = await trainer.createSetup(definition, variant.algorithm, {
          style: 'quick',
          randomAuf: false,
        });
        const state = puzzle.defaultPattern().applyAlg(setup.scramble);
        assert.ok(isF2lDrill(state));
        assert.deepEqual(setup.diagram, reference);
        assert.ok(hasSolvedF2L(state.applyAlg(setup.solution)));
      }
      for (const style of ['quick', 'random-state'] as const) {
        const setup = await trainer.createSetup(definition, definition.algorithm, {
          style,
          randomAuf: true,
        });
        const state = puzzle.defaultPattern().applyAlg(setup.scramble);
        const next = continuous.applyAlg(setup.scramble);
        assert.ok(isF2lDrill(state) && isF2lDrill(next));
        assert.equal(f2lPose(next), f2lPose(state));
        assert.deepEqual(setup.diagram, f2lDiagram(state));
        continuous = next.applyAlg(setup.solution);
        assert.ok(hasSolvedF2L(continuous));
        signatures.add(f2lSignature(state));
      }
      continue;
    }
    for (const [index, variant] of variants.entries()) {
      for (const style of ['quick', 'random-state'] as const) {
        const setup = await trainer.createSetup(definition, variant.algorithm, {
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
        if (index === 0 && style === 'random-state') {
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
  }
  assert.equal(
    signatures.size,
    set.cases.length,
    `${set.name}: unique cases, not arbitrary permutations`,
  );
  console.log(
    `${set.name}: ${set.cases.length} cases, ${set.cases.reduce((sum, definition) => sum + (definition.variants?.length ?? 1), 0)} algorithms, quick/random-state setups, diagrams and continuous practice verified.`,
  );
}
console.timeEnd('All-set cube checks');
process.exit(0);
