import { expect, test, type Page } from '@playwright/test';
import { createDefaultData } from '../../src/lib/state';
import {
  crossTechniques,
  getCrossTechnique,
  type CrossTechniqueId,
} from '../../src/training/crossTechniques';

async function prepare(page: Page, theme: 'light' | 'dark' = 'dark') {
  const data = createDefaultData();
  data.settings.theme = theme;
  data.beginner.active = true;
  data.beginner.cross.speed = 'normal';
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('afterlook.v2'))
      localStorage.setItem('afterlook.v2', JSON.stringify(initial));
  }, data);
  await page.goto('/');
  await expect(
    page.getByRole('region', { name: 'Animated cross lesson', exact: true }),
  ).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

async function chooseTechnique(page: Page, id: CrossTechniqueId) {
  await page.getByRole('button', { name: 'Choose technique', exact: true }).click();
  const modal = page.getByRole('dialog', { name: 'Learn the cross', exact: true });
  await modal.locator(`[data-technique-id="${id}"]`).click();
  await expect(modal).toHaveCount(0);
}

async function openCrossOptions(page: Page) {
  await page.getByRole('button', { name: 'Configure puzzle and practice', exact: true }).click();
  const modal = page.getByRole('dialog', { name: 'Practice setup', exact: true });
  await modal.getByText('Lesson colours & speed', { exact: true }).click();
  return modal;
}

async function finishPlayback(page: Page, moveCount: number, testId = 'cross-playback') {
  // Let React commit between timed turns; one long clock jump batches effect scheduling.
  for (let tick = 0; tick < moveCount * 2 + 2; tick++) {
    await page.clock.runFor(1800);
    if ((await page.getByTestId(testId).getAttribute('data-move-index')) === String(moveCount))
      return;
  }
}

test('colours all four cross edges and their centres while outlining the target and greying unrelated pieces', async ({
  page,
}) => {
  await prepare(page);
  await expect(page.locator('.cube-cubie')).toHaveCount(26);
  await expect(page.locator('.cube-sticker')).toHaveCount(54);
  await expect(page.locator('.cube-sticker--highlighted')).toHaveCount(13);
  await expect(page.locator('.cube-sticker--target')).toHaveCount(2);
  await expect(page.locator('[data-cross-edge="true"]')).toHaveCount(4);
  for (const id of ['1,1,0', '0,1,-1', '-1,1,0']) {
    const edge = page.locator(`[data-cubie="${id}"]`);
    await expect(edge).toHaveAttribute('data-position', id);
    await expect(edge.locator('.cube-sticker--highlighted')).toHaveCount(2);
    await expect(edge.locator('[data-home-face="U"]')).toHaveAttribute('data-face', 'U');
    await expect(edge.locator('[data-home-face="U"]')).toHaveAttribute('data-colour', 'white');
  }
  await expect(page.locator('[data-target="true"] .cube-sticker')).toHaveCount(2);
  await expect(page.getByLabel('First-layer colour', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('First-layer front colour', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Animation speed', { exact: true })).toHaveCount(0);
  await expect(page.locator('[data-cubie="0,1,0"] .cube-sticker')).toHaveAttribute(
    'data-colour',
    'white',
  );
  await expect(page.locator('[data-cubie="0,0,1"] .cube-sticker')).toHaveAttribute(
    'data-colour',
    'green',
  );
  await expect(page.locator('.cross-grip')).toHaveCount(0);
  await expect(page.locator('.cube-viewport')).toHaveCSS('perspective', '750px');
  await expect(page.locator('.cube-camera')).toHaveCSS('transform-style', 'preserve-3d');
  const options = await openCrossOptions(page);
  await expect(page.getByLabel('First-layer colour', { exact: true })).toHaveValue('white');
  await expect(page.getByLabel('First-layer front colour', { exact: true })).toHaveValue('green');
  await page.getByLabel('Show all cube colours', { exact: false }).check();
  await expect(page.locator('.cube-sticker--highlighted')).toHaveCount(54);
  await page.getByLabel('Show all cube colours', { exact: false }).uncheck();
  await expect(page.locator('.cube-sticker--highlighted')).toHaveCount(13);
  await options.getByRole('button', { name: 'Done', exact: true }).click();
});

test('all three techniques play to the correctly inserted state and support replay', async ({
  page,
}) => {
  test.setTimeout(60000);
  await prepare(page);
  await page.clock.install();
  for (const technique of crossTechniques) {
    const example = technique.example;
    await chooseTechnique(page, technique.id);
    const playback = page.getByTestId('cross-playback');
    await expect(playback).toHaveAttribute('data-move-index', '0');
    await expect(playback).toHaveAttribute('data-matched-other-edges', '3');
    if (example.moves.length) {
      await page.getByRole('button', { name: 'Play', exact: true }).click();
      await finishPlayback(page, example.moves.length);
      await expect(playback).toHaveAttribute('data-move-index', String(example.moves.length));
      await expect(playback).toHaveAttribute('data-playing', 'false');
      await expect(playback).toHaveAttribute('data-edge-solved', 'true');
      await expect(playback).toHaveAttribute('data-cross-complete', 'true');
      await expect(playback).toHaveAttribute('data-matched-other-edges', '3');
      await expect(page.getByRole('status')).toContainText(
        'Cross complete: all four edges match their centres.',
      );
    } else {
      await expect(page.getByRole('button', { name: 'Solved', exact: true })).toBeDisabled();
      await expect(playback).toHaveAttribute('data-edge-solved', 'true');
    }
  }
  await page.getByRole('button', { name: 'Replay', exact: true }).click();
  await finishPlayback(page, getCrossTechnique('free').example.moves.length);
  await expect(page.getByTestId('cross-playback')).toHaveAttribute('data-edge-solved', 'true');
});

test('the setup and restoration turns visibly move a solved cross edge and return all four edges to their centres', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await prepare(page);
  await chooseTechnique(page, 'adjacent');
  await page.clock.install();
  const playback = page.getByTestId('cross-playback');
  const rightEdge = page.locator('[data-cubie="1,1,0"]');
  await expect(rightEdge).toHaveAttribute('data-position', '1,1,0');
  await expect(playback).toHaveAttribute('data-matched-other-edges', '3');
  await page.getByTestId('animated-cube').scrollIntoViewIfNeeded();
  await page.screenshot({
    path: '/tmp/opencode/caselook-cross-three-solved-start.png',
    fullPage: false,
  });
  await page.getByRole('button', { name: 'Next move', exact: true }).click();
  await page.clock.runFor(1000);
  await expect(playback).toHaveAttribute('data-move-index', '1');
  await expect(playback).toHaveAttribute('data-matched-other-edges', '3');
  await expect(rightEdge).toHaveAttribute('data-position', '1,1,0');
  await page.getByRole('button', { name: 'Next move', exact: true }).click();
  await page.clock.runFor(1000);
  await expect(playback).toHaveAttribute('data-move-index', '2');
  await expect(playback).toHaveAttribute('data-matched-other-edges', '2');
  await expect(rightEdge).not.toHaveAttribute('data-position', '1,1,0');
  await expect(rightEdge.locator('.cube-sticker--highlighted')).toHaveCount(2);
  await page.getByRole('button', { name: 'Next move', exact: true }).click();
  await page.clock.runFor(1000);
  await expect(playback).toHaveAttribute('data-move-index', '3');
  await expect(playback).toHaveAttribute('data-edge-solved', 'true');
  await expect(playback).toHaveAttribute('data-cross-complete', 'false');
  await expect(page.getByRole('status')).toContainText(
    "Finish R' to put the other cross edge back.",
  );
  await page.getByRole('button', { name: 'Next move', exact: true }).click();
  await page.clock.runFor(1000);
  await expect(playback).toHaveAttribute('data-move-index', '4');
  await expect(playback).toHaveAttribute('data-cross-complete', 'true');
  await expect(playback).toHaveAttribute('data-matched-other-edges', '3');
  await expect(rightEdge).toHaveAttribute('data-position', '1,1,0');
  await expect(rightEdge.locator('[data-home-face="U"]')).toHaveAttribute('data-face', 'U');
  await page.getByTestId('animated-cube').scrollIntoViewIfNeeded();
  await page.screenshot({
    path: '/tmp/opencode/caselook-cross-four-solved-finish.png',
    fullPage: false,
  });
});

test('matching insertion visibly teaches bottom-layer alignment before the half-turn insertion', async ({
  page,
}) => {
  await prepare(page);
  await page.clock.install();
  const playback = page.getByTestId('cross-playback');
  const target = page.locator('[data-target="true"]');
  await expect(target).toHaveAttribute('data-position', '1,-1,0');
  await expect(target.locator('[data-home-face="U"]')).toHaveAttribute('data-face', 'D');
  await expect(page.getByRole('button', { name: '1. Match centres', exact: true })).toContainText(
    "D'",
  );
  await expect(page.getByRole('button', { name: '2. Insert', exact: true })).toContainText('F2');
  await page.getByRole('button', { name: 'Next move', exact: true }).click();
  await page.clock.runFor(1000);
  await expect(playback).toHaveAttribute('data-move-index', '1');
  await expect(target).toHaveAttribute('data-position', '0,-1,1');
  await expect(target.locator('[data-home-face="F"]')).toHaveAttribute('data-face', 'F');
  await expect(target.locator('[data-home-face="F"]')).toHaveAttribute('data-colour', 'green');
  await expect(playback).toHaveAttribute('data-matched-other-edges', '3');
  await expect(page.getByRole('status')).toContainText('side sticker to the front centre');
  await page.getByRole('button', { name: 'Next move', exact: true }).click();
  await page.clock.runFor(1500);
  await expect(playback).toHaveAttribute('data-cross-complete', 'true');
});

test('freeing an edge restores the other three before reusing matching, with top removal taught as the same idea', async ({
  page,
}) => {
  await prepare(page);
  await chooseTechnique(page, 'free');
  await page.clock.install();
  await expect(page.getByRole('button', { name: '1. Take out', exact: true })).toContainText(
    "R' D' R",
  );
  await expect(page.getByRole('button', { name: '2. Matching insert', exact: true })).toContainText(
    'F2',
  );
  await page.getByRole('button', { name: '2. Matching insert', exact: true }).click();
  const playback = page.getByTestId('cross-playback');
  await expect(playback).toHaveAttribute('data-move-index', '3');
  await expect(playback).toHaveAttribute('data-matched-other-edges', '3');
  await expect(page.locator('[data-target="true"]')).toHaveAttribute('data-position', '0,-1,1');
  await expect(page.getByRole('status')).toContainText('Side restored');
  await page.getByRole('button', { name: 'Next move', exact: true }).click();
  await page.clock.runFor(1500);
  await expect(playback).toHaveAttribute('data-cross-complete', 'true');
  await page.getByRole('button', { name: 'Try on cube', exact: true }).click();
  const guide = page.getByRole('dialog', { name: 'Try this case on your cube', exact: true });
  await expect(guide).toContainText('reuse Matching insertion');
  await expect(guide).toContainText('reuse Adjacent insertion');
  await page.getByRole('button', { name: 'Watch a flipped top edge', exact: true }).click();
  const top = page.getByTestId('cross-top-removal-playback');
  await top.getByRole('button', { name: 'Next move', exact: true }).click();
  await page.clock.runFor(1500);
  await expect(top).toHaveAttribute('data-move-index', '1');
  await expect(top).toHaveAttribute('data-matched-other-edges', '3');
  await expect(top.locator('[data-target="true"]')).toHaveAttribute('data-position', '0,-1,1');
  await top.getByRole('button', { name: 'Play', exact: true }).click();
  await finishPlayback(page, 5, 'cross-top-removal-playback');
  await expect(top).toHaveAttribute('data-cross-complete', 'true');
});

test('setup animation, forward/backward steps, pause, reset and notation seeking work independently', async ({
  page,
}) => {
  await prepare(page);
  await chooseTechnique(page, 'adjacent');
  await page.clock.install();
  const playback = page.getByTestId('cross-playback');
  await page.getByRole('button', { name: 'Next move', exact: true }).click();
  await page.clock.runFor(1000);
  await expect(playback).toHaveAttribute('data-move-index', '1');
  await expect(page.getByRole('status')).toContainText('After move 1 / 4');
  await page.getByRole('button', { name: 'Previous move', exact: true }).click();
  await page.clock.runFor(1000);
  await expect(playback).toHaveAttribute('data-move-index', '0');
  await page.getByRole('button', { name: "Show after move 3: F'", exact: true }).click();
  await expect(playback).toHaveAttribute('data-move-index', '3');
  await page.getByRole('button', { name: 'Reset example', exact: true }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.clock.runFor(400);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await page.clock.runFor(1500);
  await expect(playback).toHaveAttribute('data-move-index', '1');
  await expect(playback).toHaveAttribute('data-playing', 'false');
  await page.getByRole('button', { name: 'Try on cube', exact: true }).click();
  await expect(page.locator('.cross-setup-notation code')).toHaveText("R F R' D'");
  await page.getByRole('button', { name: 'Animate example preparation', exact: true }).click();
  const preparation = page.getByTestId('cross-example-setup-playback');
  await finishPlayback(page, 4, 'cross-example-setup-playback');
  await expect(preparation).toHaveAttribute('data-edge-solved', 'false');
  await expect(preparation.getByRole('status')).toContainText('Example prepared');
  await page.getByRole('button', { name: 'Back to lesson', exact: true }).click();
  await expect(playback).toHaveAttribute('data-move-index', '1');
  await expect(playback).toHaveAttribute('data-playing', 'false');
  await page.getByRole('button', { name: 'Cube notation', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Cube notation guide' })).toContainText(
    'looking straight at the face being turned',
  );
});

test('the lesson keeps the cube up front and renders notation only in an on-demand modal', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await prepare(page);
  await expect(page.getByText('One edge. Two matching colours.', { exact: true })).toHaveCount(0);
  await expect(page.locator('.cross-intro')).toHaveCount(0);
  await expect(page.locator('.beginner-method-note')).toHaveCount(0);
  await expect(page.locator('.beginner-learning--cube-lesson > .page-heading')).toHaveCount(0);
  await expect(page.locator('.cross-grip')).toHaveCount(0);
  await expect(page.getByLabel('Edge situation', { exact: true })).toHaveCount(0);
  await expect(page.locator('.cross-layer-tabs')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Cube notation guide' })).toHaveCount(0);
  await expect(page.locator('.cube-viewport')).toBeInViewport({ ratio: 0.5 });
  const help = page.getByRole('button', { name: 'Cube notation', exact: true });
  await help.click();
  const modal = page.getByRole('dialog', { name: 'Cube notation', exact: true });
  await expect(modal).toBeVisible();
  await expect(modal).toContainText('Hold White on top and Green in front');
  await expect(modal).toContainText('looking straight at the face being turned');
  await expect(modal.getByRole('heading', { name: 'The six faces', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(modal).toHaveCount(0);
  await expect(help).toBeFocused();
  await expect(page.getByRole('region', { name: 'Cube notation guide' })).toHaveCount(0);
  await help.click();
  await page.getByRole('button', { name: 'Back to lesson', exact: true }).click();
  await expect(help).toBeFocused();
  await page.screenshot({
    path: '/tmp/opencode/caselook-cross-focused-lesson-mobile.png',
    fullPage: false,
  });
});

test('the selector offers only three reusable techniques, not individual positions', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await prepare(page);
  const selector = page.getByRole('button', { name: 'Choose technique', exact: true });
  await selector.click();
  const modal = page.getByRole('dialog', { name: 'Learn the cross', exact: true });
  await expect(
    modal.getByRole('group', { name: 'Three cross techniques' }).getByRole('button'),
  ).toHaveCount(3);
  await expect(modal.locator('.animated-cube--preview')).toHaveCount(3);
  await expect(modal.locator('.cross-layer-tabs')).toHaveCount(0);
  await page.screenshot({
    path: '/tmp/opencode/caselook-cross-three-techniques-mobile.png',
    fullPage: false,
  });
  await modal.locator('[data-technique-id="adjacent"]').click();
  await expect(modal).toHaveCount(0);
  await expect(selector).toBeFocused();
  await expect(page.getByRole('button', { name: '1. Line up', exact: true })).toContainText('D');
  await expect(
    page.getByRole('button', { name: '2. Insert + restore', exact: true }),
  ).toContainText("R F' R'");
  await expect(page.getByTestId('cross-playback')).toHaveAttribute('data-phase', 'setup');
  await page.getByRole('button', { name: '2. Insert + restore', exact: true }).click();
  await expect(page.getByTestId('cross-playback')).toHaveAttribute('data-move-index', '1');
  await expect(page.getByTestId('cross-playback')).toHaveAttribute('data-phase', 'insertion');
  await selector.click();
  await expect(
    modal.getByRole('button', { name: 'Learn Matching insertion', exact: true }),
  ).toBeVisible();
  await expect(
    modal.getByRole('button', { name: 'Learn Free a stuck edge', exact: true }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(selector).toBeFocused();
  await expect(page.getByTestId('cross-playback')).toHaveAttribute('data-move-index', '1');
});

test('setup, insertion, cube, playback and feedback fit one screen throughout the longest case', async ({
  page,
}) => {
  await prepare(page);
  await chooseTechnique(page, 'free');
  await page.clock.install();
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.getByRole('button', { name: 'Reset example', exact: true }).click();
    for (let index = 0; index <= 4; index++) {
      expect(
        await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1),
      ).toBe(true);
      for (const locator of [
        page.getByRole('button', { name: 'Choose technique', exact: true }),
        page.getByRole('group', { name: 'Edge-solving stages' }),
        page.locator('.cube-viewport'),
        page.getByRole('group', { name: 'Animation controls' }),
        page.getByRole('group', { name: 'Insertion moves' }),
        page.getByRole('status'),
        page.getByRole('button', { name: 'Next step', exact: true }),
      ])
        await expect(locator).toBeInViewport({ ratio: 1 });
      if (index < 4) {
        await page.getByRole('button', { name: 'Next move', exact: true }).click();
        await page.clock.runFor(1500);
        await expect(page.getByTestId('cross-playback')).toHaveAttribute(
          'data-move-index',
          String(index + 1),
        );
      }
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: '/tmp/opencode/caselook-cross-one-screen-mobile.png',
    fullPage: false,
  });
});

test('notation modal stays centred with its close and return buttons accessible on short screens', async ({
  page,
}) => {
  await prepare(page);
  for (const [width, height] of [
    [320, 480],
    [390, 844],
    [844, 390],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.getByRole('button', { name: 'Cube notation', exact: true }).click();
    const modal = page.getByRole('dialog', { name: 'Cube notation', exact: true });
    const box = (await modal.boundingBox())!;
    expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(1);
    expect(Math.abs(box.y + box.height / 2 - height / 2)).toBeLessThan(1);
    await expect(modal.getByRole('button', { name: 'Close dialog', exact: true })).toBeInViewport({
      ratio: 1,
    });
    await expect(modal.getByRole('button', { name: 'Back to lesson', exact: true })).toBeInViewport(
      { ratio: 1 },
    );
    expect(await modal.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(
      true,
    );
    if (height < 500)
      expect(
        await modal
          .locator('.modal-body')
          .evaluate((element) => element.scrollHeight > element.clientHeight),
      ).toBe(true);
    await modal.getByRole('button', { name: 'Close dialog', exact: true }).click();
    expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');
  }
});

test('opening notation pauses playback without resetting the example or resuming unexpectedly', async ({
  page,
}) => {
  await prepare(page);
  await chooseTechnique(page, 'adjacent');
  await page.clock.install();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.clock.runFor(400);
  await page.getByRole('button', { name: 'Cube notation', exact: true }).click();
  await page.clock.runFor(1500);
  const playback = page.getByTestId('cross-playback');
  await expect(playback).toHaveAttribute('data-playing', 'false');
  const moveIndex = await playback.getAttribute('data-move-index');
  await page.clock.runFor(5000);
  await expect(playback).toHaveAttribute('data-move-index', moveIndex!);
  await page.getByRole('button', { name: 'Back to lesson', exact: true }).click();
  await page.clock.runFor(5000);
  await expect(playback).toHaveAttribute('data-move-index', moveIndex!);
  await expect(playback).toHaveAttribute('data-playing', 'false');
});

test('changing examples during playback cancels the old turn and camera controls do not change the cube', async ({
  page,
}) => {
  await prepare(page);
  await page.clock.install();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.clock.runFor(400);
  await expect(page.getByTestId('cross-playback')).toHaveAttribute('data-turning', 'true');
  await chooseTechnique(page, 'adjacent');
  await page.clock.runFor(5000);
  await expect(page.getByTestId('cross-playback')).toHaveAttribute('data-move-index', '0');
  await expect(page.getByTestId('cross-playback')).toHaveAttribute('data-playing', 'false');
  const before = await page.locator('[data-target="true"]').getAttribute('style');
  await page.getByLabel('Cube view', { exact: true }).click();
  await page.getByRole('button', { name: 'Look underneath', exact: true }).click();
  await expect(page.locator('.cube-camera')).toHaveAttribute('style', /rotateX\(35deg\)/);
  await page.getByRole('button', { name: 'Look behind', exact: true }).click();
  await expect(page.locator('.cube-camera')).toHaveAttribute('style', /rotateY\(148deg\)/);
  await page.locator('.cube-viewport').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.cube-camera')).toHaveAttribute('style', /rotateY\(163deg\)/);
  expect(await page.locator('[data-target="true"]').getAttribute('style')).toBe(before);
});

test('all six primary colours stay on top, valid front choices persist, and CFOP settings stay separate', async ({
  page,
}) => {
  await prepare(page);
  const options = await openCrossOptions(page);
  for (const colour of ['white', 'yellow', 'blue', 'green', 'red', 'orange']) {
    await page.getByLabel('First-layer colour', { exact: true }).selectOption(colour);
    await expect(page.locator('[data-cubie="0,1,0"] .cube-sticker')).toHaveAttribute(
      'data-colour',
      colour,
    );
    await expect(
      page.getByLabel('First-layer front colour', { exact: true }).locator('option'),
    ).toHaveCount(4);
  }
  await page.getByLabel('First-layer colour', { exact: true }).selectOption('white');
  await page.getByLabel('First-layer front colour', { exact: true }).selectOption('green');
  await options.getByRole('button', { name: 'Done', exact: true }).click();
  await chooseTechnique(page, 'free');
  await page.reload();
  const savedOptions = await openCrossOptions(page);
  await expect(page.getByLabel('First-layer colour', { exact: true })).toHaveValue('white');
  await expect(page.getByLabel('First-layer front colour', { exact: true })).toHaveValue('green');
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem('afterlook.v2')!).beginner.cross.caseId,
    ),
  ).toBe('FR-F');
  await savedOptions.getByRole('button', { name: 'Done', exact: true }).click();
  const settings = await page.evaluate(
    () => JSON.parse(localStorage.getItem('afterlook.v2')!).settings,
  );
  expect(settings.lastLayerColor).toBe('blue');
  await page.getByRole('button', { name: 'Next step', exact: true }).click();
  await expect(
    page.getByRole('region', { name: 'Animated corner lesson', exact: true }),
  ).toBeVisible();
  await expect(page.locator('[data-cubie="0,1,0"] .cube-sticker')).toHaveAttribute(
    'data-colour',
    'white',
  );
});

test('the cross lesson reloads and plays completely offline under a repository subpath', async ({
  page,
  context,
}) => {
  const data = createDefaultData();
  data.beginner.active = true;
  await page.addInitScript((initial) => {
    if (!localStorage.getItem('afterlook.v2'))
      localStorage.setItem('afterlook.v2', JSON.stringify(initial));
  }, data);
  await page.goto('http://127.0.0.1:4181/caselook/');
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('animated-cube')).toBeVisible();
  await page.clock.install();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await finishPlayback(page, 2);
  await expect(page.getByTestId('cross-playback')).toHaveAttribute('data-edge-solved', 'true');
  await context.setOffline(false);
});

test('reduced-motion users can step through the lesson without animated face turns', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await prepare(page);
  await page.clock.install();
  await page.getByRole('button', { name: 'Next move', exact: true }).click();
  await page.clock.runFor(50);
  await expect(page.getByTestId('cross-playback')).toHaveAttribute('data-move-index', '1');
  await expect(page.locator('.cube-layer-pivot--turning')).toHaveCount(0);
  await expect(page.getByText('Reduced motion is on:', { exact: false })).toHaveCount(1);
});

test('a face turn visibly rotates its nine cubies, rather than swapping static diagrams', async ({
  page,
}) => {
  await prepare(page);
  await page.getByRole('button', { name: '2. Insert', exact: true }).click();
  await page.getByRole('button', { name: 'Next move', exact: true }).click();
  await expect(page.locator('.cube-layer-pivot--turning')).toHaveCount(9);
  await page.waitForFunction(() => {
    const pivot = document.querySelector('.cube-layer-pivot--turning');
    if (!pivot) return false;
    const matrix = new DOMMatrix(getComputedStyle(pivot).transform);
    return Math.abs(matrix.m12) > 0.2 && Math.abs(matrix.m12) < 0.9;
  });
  await page.screenshot({ path: '/tmp/opencode/caselook-cross-mid-turn.png', fullPage: false });
  await expect(page.getByTestId('cross-playback')).toHaveAttribute('data-edge-solved', 'true');
});

test('automatic multi-move playback completes in real time without a test clock', async ({
  page,
}) => {
  await prepare(page);
  await chooseTechnique(page, 'free');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByTestId('cross-playback')).toHaveAttribute('data-move-index', '4', {
    timeout: 12000,
  });
  await expect(page.getByTestId('cross-playback')).toHaveAttribute('data-edge-solved', 'true');
  await expect(page.getByTestId('cross-playback')).toHaveAttribute('data-playing', 'false');
});

for (const theme of ['light', 'dark'] as const) {
  test(`${theme} 3D lesson fits phones, landscape and desktop with touch-sized controls`, async ({
    page,
  }) => {
    await prepare(page, theme);
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [844, 390],
      [1440, 1000],
    ]) {
      await page.setViewportSize({ width, height });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await expect(page.getByRole('button', { name: 'Play', exact: true })).toHaveCSS(
        'min-height',
        '44px',
      );
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByTestId('animated-cube').scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `/tmp/opencode/caselook-cross-${theme}-mobile.png`,
      fullPage: false,
    });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.getByTestId('animated-cube').scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `/tmp/opencode/caselook-cross-${theme}-desktop.png`,
      fullPage: false,
    });
  });
}
