import { expect, test, type Page } from '@playwright/test';
import { createDefaultData } from '../../src/lib/state';
import { cornerTechniques, type CornerTechniqueId } from '../../src/training/corners';

async function prepare(page: Page, base = '/', theme: 'light' | 'dark' = 'dark') {
  const data = createDefaultData();
  data.beginner.active = true;
  data.beginner.stepId = 'first-corners';
  data.beginner.cross.caseId = 'FR-F';
  data.beginner.cross.speed = 'normal';
  data.settings.theme = theme;
  data.settings.lastLayerColor = 'yellow';
  await page.addInitScript((saved) => {
    if (!localStorage.getItem('afterlook.v2'))
      localStorage.setItem('afterlook.v2', JSON.stringify(saved));
  }, data);
  await page.goto(base);
  await expect(
    page.getByRole('region', { name: 'Animated corner lesson', exact: true }),
  ).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}
async function choose(page: Page, technique: CornerTechniqueId) {
  await page.getByRole('button', { name: 'Choose corner technique', exact: true }).click();
  const modal = page.getByRole('dialog', { name: 'Learn first-layer corners', exact: true });
  await modal.locator(`[data-technique-id="${technique}"]`).click();
  await expect(modal).toHaveCount(0);
}
async function finish(page: Page, length: number, testId = 'corner-playback') {
  for (let tick = 0; tick < length * 2 + 2; tick++) {
    await page.clock.runFor(1800);
    if ((await page.getByTestId(testId).getAttribute('data-move-index')) === String(length)) break;
  }
  await expect(page.getByTestId(testId)).toHaveAttribute('data-move-index', String(length));
}
async function options(page: Page) {
  await page.getByRole('button', { name: 'Configure puzzle and practice', exact: true }).click();
  const modal = page.getByRole('dialog', { name: 'Practice setup', exact: true });
  await modal.getByText('Lesson colours & speed', { exact: true }).click();
  return modal;
}

test('corners replaces its overview with a coloured solved cross, three solved corners and one outlined target', async ({
  page,
}) => {
  await prepare(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('First-layer corners');
  await expect(page.locator('.beginner-build-note')).toHaveCount(0);
  await expect(page.locator('.beginner-learning--cube-lesson > .page-heading')).toHaveCount(0);
  await expect(page.locator('.cube-cubie')).toHaveCount(26);
  await expect(page.locator('.cube-sticker')).toHaveCount(54);
  await expect(page.locator('.cube-sticker--highlighted')).toHaveCount(25);
  await expect(page.locator('.cube-sticker--target')).toHaveCount(3);
  await expect(page.locator('[data-target="true"]')).toHaveAttribute('data-cubie', '1,1,1');
  for (const id of ['1,1,-1', '-1,1,-1', '-1,1,1']) {
    const corner = page.locator(`[data-cubie="${id}"]`);
    await expect(corner).toHaveAttribute('data-position', id);
    await expect(corner.locator('.cube-sticker--highlighted')).toHaveCount(3);
    await expect(corner.locator('[data-home-face="U"]')).toHaveAttribute('data-face', 'U');
    await expect(corner.locator('[data-home-face="U"]')).toHaveAttribute('data-colour', 'white');
  }
  await expect(page.getByTestId('corner-playback')).toHaveAttribute('data-cross-edges', '4');
  await expect(page.getByTestId('corner-playback')).toHaveAttribute('data-other-corners', '3');
});

test('four simple orientation/extraction lessons animate to a complete first layer with all protected pieces restored', async ({
  page,
}) => {
  await prepare(page);
  await page.clock.install();
  for (const lesson of cornerTechniques) {
    await choose(page, lesson.id);
    const player = page.getByTestId('corner-playback');
    await expect(player).toHaveAttribute('data-move-index', '0');
    await expect(player).toHaveAttribute('data-cross-edges', '4');
    await expect(player).toHaveAttribute('data-other-corners', '3');
    await expect(player).toHaveAttribute('data-target-solved', 'false');
    await page.getByRole('button', { name: 'Play', exact: true }).click();
    await finish(page, lesson.example.moves.length);
    await expect(player).toHaveAttribute('data-first-layer-complete', 'true');
    await expect(player).toHaveAttribute('data-target-solved', 'true');
    await expect(player).toHaveAttribute('data-cross-edges', '4');
    await expect(player).toHaveAttribute('data-other-corners', '3');
    await expect(page.getByRole('status')).toContainText('First layer complete');
  }
});

test('the selector shows four techniques and phase jumps teach alignment, side restoration and reuse', async ({
  page,
}) => {
  await prepare(page);
  const opener = page.getByRole('button', { name: 'Choose corner technique', exact: true });
  await opener.click();
  const modal = page.getByRole('dialog', { name: 'Learn first-layer corners', exact: true });
  await expect(
    modal.getByRole('group', { name: 'Four corner techniques' }).getByRole('button'),
  ).toHaveCount(4);
  await expect(modal.locator('.animated-cube--preview')).toHaveCount(4);
  await modal.getByRole('button', { name: 'Learn Colour underneath', exact: true }).click();
  await expect(opener).toBeFocused();
  await expect(page.getByRole('button', { name: '1. Turn sideways', exact: true })).toContainText(
    "R' D2 R D",
  );
  await page.getByRole('button', { name: '2. Right insert', exact: true }).click();
  const player = page.getByTestId('corner-playback');
  await expect(player).toHaveAttribute('data-move-index', '4');
  await expect(player).toHaveAttribute('data-cross-edges', '4');
  await expect(player).toHaveAttribute('data-other-corners', '3');
  await expect(page.locator('[data-target="true"]')).toHaveAttribute('data-position', '1,-1,1');
  await expect(page.locator('[data-target="true"] [data-home-face="U"]')).toHaveAttribute(
    'data-face',
    'R',
  );
  await expect(page.getByRole('status')).toContainText('reuse');
  await choose(page, 'free');
  await page.getByRole('button', { name: '2. Front insert', exact: true }).click();
  await expect(player).toHaveAttribute('data-move-index', '3');
  await expect(player).toHaveAttribute('data-cross-edges', '4');
  await expect(player).toHaveAttribute('data-other-corners', '3');
  await expect(page.locator('[data-target="true"] [data-home-face="U"]')).toHaveAttribute(
    'data-face',
    'F',
  );
});

test('right insertion temporarily moves a cross edge and a solved corner, then restores both', async ({
  page,
}) => {
  await prepare(page);
  await page.clock.install();
  const player = page.getByTestId('corner-playback');
  await page.getByRole('button', { name: '2. Right insert', exact: true }).click();
  await expect(player).toHaveAttribute('data-move-index', '1');
  await expect(player).toHaveAttribute('data-cross-edges', '4');
  await page.getByRole('button', { name: 'Next move', exact: true }).click();
  await page.clock.runFor(1000);
  await expect(player).toHaveAttribute('data-move-index', '2');
  await expect(player).toHaveAttribute('data-cross-edges', '3');
  await expect(player).toHaveAttribute('data-other-corners', '2');
  await expect(page.locator('[data-cubie="1,1,-1"] .cube-sticker--highlighted')).toHaveCount(3);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await finish(page, 4);
  await expect(player).toHaveAttribute('data-first-layer-complete', 'true');
  await expect(player).toHaveAttribute('data-cross-edges', '4');
  await expect(player).toHaveAttribute('data-other-corners', '3');
});

test('shared colour preferences keep the chosen first-layer colour on top without changing CFOP settings', async ({
  page,
}) => {
  await prepare(page);
  const modal = await options(page);
  await modal.getByLabel('First-layer colour', { exact: true }).selectOption('blue');
  await modal.getByLabel('First-layer front colour', { exact: true }).selectOption('white');
  await modal.getByRole('button', { name: 'Done', exact: true }).click();
  const target = page.locator('[data-target="true"]');
  await expect(target.locator('[data-home-face="U"]')).toHaveAttribute('data-colour', 'blue');
  await expect(target.locator('[data-home-face="F"]')).toHaveAttribute('data-colour', 'white');
  await expect(target.locator('[data-home-face="R"]')).toHaveAttribute('data-colour', 'red');
  await page.getByRole('button', { name: 'Previous step', exact: true }).click();
  await expect(
    page.getByRole('region', { name: 'Animated cross lesson', exact: true }),
  ).toBeVisible();
  await expect(page.locator('[data-cubie="0,1,0"] .cube-sticker')).toHaveAttribute(
    'data-colour',
    'blue',
  );
  const data = await page.evaluate(() => JSON.parse(localStorage.getItem('afterlook.v2')!));
  expect(data.settings.lastLayerColor).toBe('yellow');
  expect(data.beginner.cross.caseId).toBe('FR-F');
});

test('corner selection persists independently, and cross/corner/path navigation keeps the correct lesson', async ({
  page,
}) => {
  await prepare(page);
  await choose(page, 'underneath');
  await page.reload();
  await expect(page.getByRole('button', { name: '1. Turn sideways', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Previous step', exact: true }).click();
  await expect(page.locator('.cross-current-case')).toHaveText('Free a stuck edge');
  await page.getByRole('button', { name: 'Next step', exact: true }).click();
  await expect(page.getByRole('button', { name: '1. Turn sideways', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'View all seven steps', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your first solve.');
  await page.getByRole('button', { name: 'First-layer corners', exact: false }).click();
  await expect(page.getByRole('button', { name: '1. Turn sideways', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Next step', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Middle-layer edges');
});

test('corner help, physical-cube setup and preparation animations live in modals and pause the main player', async ({
  page,
}) => {
  await prepare(page);
  await page.clock.install();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.clock.runFor(400);
  await page.getByRole('button', { name: 'Cube notation', exact: true }).click();
  await page.clock.runFor(1500);
  const player = page.getByTestId('corner-playback');
  const index = await player.getAttribute('data-move-index');
  await expect(page.getByRole('dialog', { name: 'Cube notation', exact: true })).toContainText(
    'Hold White on top and Green in front',
  );
  await page.clock.runFor(5000);
  await expect(player).toHaveAttribute('data-move-index', index!);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Cube notation', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Try on cube', exact: true }).click();
  const guide = page.getByRole('dialog', { name: 'Try this corner on your cube', exact: true });
  await expect(guide).toContainText('A corner has three stickers');
  await expect(guide).toContainText('Twisted or in the wrong top slot');
  await guide.getByRole('button', { name: 'Animate example preparation', exact: true }).click();
  await finish(page, 4, 'corner-example-setup-playback');
  await expect(page.getByTestId('corner-example-setup-playback')).toHaveAttribute(
    'data-cross-edges',
    '4',
  );
  await expect(page.getByTestId('corner-example-setup-playback')).toHaveAttribute(
    'data-other-corners',
    '3',
  );
  await guide.getByRole('button', { name: 'Back to lesson', exact: true }).click();
  await expect(player).toHaveAttribute('data-move-index', index!);
  await expect(player).toHaveAttribute('data-playing', 'false');
});

test('the longest corner lesson fits one screen and the active move stays visible in its scrolling strip', async ({
  page,
}) => {
  await prepare(page);
  await choose(page, 'underneath');
  await page.clock.install();
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.getByRole('button', { name: 'Reset example', exact: true }).click();
    for (let index = 0; index <= 7; index++) {
      expect(
        await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1),
      ).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      for (const locator of [
        page.getByRole('button', { name: 'Choose corner technique', exact: true }),
        page.getByRole('group', { name: 'Corner-solving stages' }),
        page.locator('.cube-viewport'),
        page.getByRole('group', { name: 'Animation controls' }),
        page.getByRole('group', { name: 'Insertion moves' }),
        page.getByRole('status'),
        page.getByRole('button', { name: 'Next step', exact: true }),
      ])
        await expect(locator).toBeInViewport({ ratio: 1 });
      if (index < 7) {
        await page.getByRole('button', { name: 'Next move', exact: true }).click();
        await page.clock.runFor(1500);
        await expect(page.getByTestId('corner-playback')).toHaveAttribute(
          'data-move-index',
          String(index + 1),
        );
      }
    }
    await expect(
      page.getByRole('button', { name: 'Show after move 7: R', exact: true }),
    ).toBeInViewport({ ratio: 1 });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: '/tmp/opencode/caselook-corners-one-screen-mobile.png',
    fullPage: false,
  });
});

test('corners reloads, selects lessons and animates offline under a repository subpath', async ({
  page,
  context,
}) => {
  await prepare(page, 'http://127.0.0.1:4181/caselook/');
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  await choose(page, 'front');
  await page.clock.install();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await finish(page, 4);
  await expect(page.getByTestId('corner-playback')).toHaveAttribute(
    'data-first-layer-complete',
    'true',
  );
  await context.setOffline(false);
});

test('corner selections roundtrip through exported backups', async ({ page }, testInfo) => {
  await prepare(page);
  await choose(page, 'underneath');
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export backup', exact: true }).click();
  const path = testInfo.outputPath('corners-backup.json');
  await (await download).saveAs(path);
  await page.getByRole('button', { name: 'Back to learning', exact: true }).click();
  await choose(page, 'front');
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.getByLabel('Import a Caselook backup', { exact: true }).setInputFiles(path);
  await page.getByRole('button', { name: 'Restore backup', exact: true }).click();
  await page.getByRole('button', { name: 'Back to learning', exact: true }).click();
  await expect(page.getByRole('button', { name: '1. Turn sideways', exact: true })).toBeVisible();
});

test('reduced motion steps corner turns instantly and a new lesson cancels old playback', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await prepare(page);
  await page.clock.install();
  await page.getByRole('button', { name: 'Next move', exact: true }).click();
  await page.clock.runFor(50);
  await expect(page.getByTestId('corner-playback')).toHaveAttribute('data-move-index', '1');
  await expect(page.locator('.cube-layer-pivot--turning')).toHaveCount(0);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.clock.runFor(400);
  await choose(page, 'free');
  await page.clock.runFor(5000);
  await expect(page.getByTestId('corner-playback')).toHaveAttribute('data-move-index', '0');
  await expect(page.getByTestId('corner-playback')).toHaveAttribute('data-playing', 'false');
});

for (const theme of ['light', 'dark'] as const) {
  test(`${theme} corners and its lesson selector remain readable on mobile`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await prepare(page, '/', theme);
    await page.screenshot({
      path: `/tmp/opencode/caselook-corners-${theme}-mobile.png`,
      fullPage: false,
    });
    await page.getByRole('button', { name: 'Choose corner technique', exact: true }).click();
    const modal = page.getByRole('dialog', { name: 'Learn first-layer corners', exact: true });
    await expect(modal.getByRole('button', { name: 'Back to lesson', exact: true })).toBeInViewport(
      { ratio: 1 },
    );
    await page.screenshot({
      path: `/tmp/opencode/caselook-corners-${theme}-lessons-mobile.png`,
      fullPage: false,
    });
  });
}
