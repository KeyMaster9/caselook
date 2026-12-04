import { expect, test, type Page } from '@playwright/test';
import { createDefaultData } from '../../src/lib/state';
import { middleEdgeTechniques, type MiddleEdgeTechniqueId } from '../../src/training/middleEdges';

async function prepare(page: Page, base = '/', theme: 'light' | 'dark' = 'dark') {
  const data = createDefaultData();
  data.beginner.active = true;
  data.beginner.stepId = 'middle-edges';
  data.beginner.cross.caseId = 'FR-F';
  data.beginner.cross.speed = 'normal';
  data.beginner.corners.technique = 'underneath';
  data.settings.theme = theme;
  await page.addInitScript((saved) => {
    if (!localStorage.getItem('afterlook.v2'))
      localStorage.setItem('afterlook.v2', JSON.stringify(saved));
  }, data);
  await page.goto(base);
  await expect(
    page.getByRole('region', { name: 'Animated middle-edge lesson', exact: true }),
  ).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}
async function choose(page: Page, technique: MiddleEdgeTechniqueId) {
  await page.getByRole('button', { name: 'Choose middle-edge technique', exact: true }).click();
  const modal = page.getByRole('dialog', { name: 'Learn middle-layer edges', exact: true });
  await modal.locator(`[data-technique-id="${technique}"]`).click();
  await expect(modal).toHaveCount(0);
}
async function finish(page: Page, length: number, testId = 'middle-edge-playback') {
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

test('middle edges has three visual lessons, a bottom first layer and an outlined edge, not an overview', async ({
  page,
}) => {
  await prepare(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Middle-layer edges');
  await expect(page.locator('.beginner-build-note')).toHaveCount(0);
  await expect(page.locator('[data-cubie="0,-1,0"] .cube-sticker')).toHaveAttribute(
    'data-colour',
    'white',
  );
  await expect(page.locator('[data-cubie="0,1,0"] .cube-sticker')).toHaveAttribute(
    'data-colour',
    'yellow',
  );
  await expect(page.locator('[data-target="true"]')).toHaveAttribute('data-cubie', '1,0,1');
  await expect(page.locator('.cube-sticker--target')).toHaveCount(2);
  await expect(page.locator('.cube-sticker--highlighted')).toHaveCount(34);
  await expect(
    page.locator('[data-bottom-first-layer="true"] .cube-sticker--highlighted'),
  ).toHaveCount(20);
  await expect(page.getByTestId('middle-edge-playback')).toHaveAttribute(
    'data-first-layer-pieces',
    '8',
  );
  await expect(page.getByTestId('middle-edge-playback')).toHaveAttribute(
    'data-other-middle-edges',
    '3',
  );
  await expect(page.getByRole('status')).toContainText('White underneath, Green in front');
  await page.getByRole('button', { name: 'Choose middle-edge technique', exact: true }).click();
  const modal = page.getByRole('dialog', { name: 'Learn middle-layer edges', exact: true });
  await expect(
    modal.getByRole('group', { name: 'Three middle-edge techniques' }).getByRole('button'),
  ).toHaveCount(3);
  await expect(modal.locator('.animated-cube--preview')).toHaveCount(3);
});

test('each complete demonstration restores the first layer and all four middle edges', async ({
  page,
}) => {
  await prepare(page);
  await page.clock.install();
  for (const lesson of middleEdgeTechniques) {
    await choose(page, lesson.id);
    const player = page.getByTestId('middle-edge-playback');
    await expect(player).toHaveAttribute('data-first-layer-pieces', '8');
    await expect(player).toHaveAttribute('data-target-solved', 'false');
    await page.getByRole('button', { name: 'Play', exact: true }).click();
    await finish(page, lesson.example.moves.length);
    await expect(player).toHaveAttribute('data-first-two-layers-complete', 'true');
    await expect(player).toHaveAttribute('data-target-solved', 'true');
    await expect(player).toHaveAttribute('data-first-layer-pieces', '8');
    await expect(player).toHaveAttribute('data-middle-edges', '4');
    await expect(page.getByRole('status')).toContainText('First two layers complete');
  }
});

test('left and right are selected after matching the side sticker, and extraction realigns the freed edge', async ({
  page,
}) => {
  await prepare(page);
  for (const id of ['right', 'left', 'free'] as const) {
    await choose(page, id);
    const lesson = middleEdgeTechniques.find((entry) => entry.id === id)!;
    await page.getByRole('button', { name: lesson.insertLabel, exact: true }).click();
    const target = page.locator('[data-target="true"]');
    await expect(target).toHaveAttribute('data-position', '0,1,1');
    await expect(target.locator('[data-home-face="F"]')).toHaveAttribute('data-face', 'F');
    await expect(target.locator(`[data-home-face="${id === 'left' ? 'L' : 'R'}"]`)).toHaveAttribute(
      'data-face',
      'U',
    );
    await expect(page.getByTestId('middle-edge-playback')).toHaveAttribute(
      'data-first-layer-pieces',
      '8',
    );
    await expect(page.getByTestId('middle-edge-playback')).toHaveAttribute(
      'data-other-middle-edges',
      '3',
    );
    await expect(page.getByRole('status')).toContainText(id === 'left' ? 'left' : 'right');
  }
});

test('temporary first-layer movement stays coloured and the remaining turns restore it', async ({
  page,
}) => {
  await prepare(page);
  await page.clock.install();
  await page.getByRole('button', { name: '2. Insert right', exact: true }).click();
  for (let index = 0; index < 2; index++) {
    await page.getByRole('button', { name: 'Next move', exact: true }).click();
    await page.clock.runFor(1500);
  }
  await expect(page.getByTestId('middle-edge-playback')).not.toHaveAttribute(
    'data-first-layer-pieces',
    '8',
  );
  await expect(
    page.locator('[data-bottom-first-layer="true"] .cube-sticker--highlighted'),
  ).toHaveCount(20);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await finish(page, 9);
  await expect(page.getByTestId('middle-edge-playback')).toHaveAttribute(
    'data-first-two-layers-complete',
    'true',
  );
});

test('physical-cube help explains flipped and wrong-slot recovery and animates both preparation and wrong-slot solving', async ({
  page,
}) => {
  await prepare(page);
  await choose(page, 'free');
  await page.clock.install();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.clock.runFor(400);
  await page.getByRole('button', { name: 'Try on cube', exact: true }).click();
  await page.clock.runFor(1500);
  const main = page.getByTestId('middle-edge-playback');
  const index = await main.getAttribute('data-move-index');
  const guide = page.getByRole('dialog', {
    name: 'Try this middle edge on your cube',
    exact: true,
  });
  await expect(guide).toContainText('White on the bottom');
  await expect(guide).toContainText('The same two-colour edge can need either insertion');
  await expect(guide).toContainText('side-facing sticker');
  await expect(guide).toContainText('temporary replacement');
  await guide.getByRole('button', { name: 'Animate example preparation', exact: true }).click();
  await finish(page, 17, 'middle-edge-example-setup-playback');
  await expect(page.getByTestId('middle-edge-example-setup-playback')).toHaveAttribute(
    'data-first-layer-pieces',
    '8',
  );
  await expect(page.getByTestId('middle-edge-example-setup-playback')).toHaveAttribute(
    'data-target-solved',
    'false',
  );
  await guide.getByRole('button', { name: 'Hide preparation animation', exact: true }).click();
  await guide
    .getByRole('button', { name: 'Animate an edge in the wrong slot', exact: true })
    .click();
  const wrong = page.getByTestId('middle-edge-wrong-slot-playback');
  await expect(wrong.locator('[data-target="true"]')).toHaveAttribute('data-position', '-1,0,1');
  await expect(wrong).toHaveAttribute('data-other-middle-edges', '2');
  await wrong.getByRole('button', { name: 'Play', exact: true }).click();
  await finish(page, 17, 'middle-edge-wrong-slot-playback');
  await expect(wrong).toHaveAttribute('data-first-two-layers-complete', 'true');
  await expect(main).toHaveAttribute('data-move-index', index!);
  await guide.getByRole('button', { name: 'Back to lesson', exact: true }).click();
  await expect(main).toHaveAttribute('data-playing', 'false');
});

test('notation uses the turned-over grip, shared colours remain saved and CFOP data is unchanged', async ({
  page,
}) => {
  await prepare(page);
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('afterlook.v2')!));
  const modal = await options(page);
  await expect(modal).toContainText('First-layer colour · underneath');
  await modal.getByLabel('First-layer colour', { exact: true }).selectOption('blue');
  await modal.getByLabel('First-layer front colour', { exact: true }).selectOption('white');
  await modal.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.locator('[data-cubie="0,-1,0"] .cube-sticker')).toHaveAttribute(
    'data-colour',
    'blue',
  );
  await page.getByRole('button', { name: 'Cube notation', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Cube notation', exact: true })).toContainText(
    'Hold Green on top and White in front',
  );
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Previous step', exact: true }).click();
  await expect(page.locator('[data-cubie="0,1,0"] .cube-sticker')).toHaveAttribute(
    'data-colour',
    'blue',
  );
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('afterlook.v2')!));
  expect(after.beginner.cross.primary).toBe('blue');
  expect(after.beginner.cross.caseId).toBe('FR-F');
  expect(after.beginner.corners.technique).toBe('underneath');
  expect(after.settings).toEqual(before.settings);
  expect(after.sets).toEqual(before.sets);
});

test('middle-edge selection persists separately through navigation, reload and backup restore', async ({
  page,
}, testInfo) => {
  await prepare(page);
  await choose(page, 'left');
  await page.reload();
  await expect(page.getByRole('button', { name: '2. Insert left', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Previous step', exact: true }).click();
  await expect(page.getByRole('button', { name: '1. Turn sideways', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Next step', exact: true }).click();
  await expect(page.getByRole('button', { name: '2. Insert left', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'View all seven steps', exact: true }).click();
  await page.getByRole('button', { name: 'Middle-layer edges', exact: false }).click();
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export backup', exact: true }).click();
  const path = testInfo.outputPath('middle-edges-backup.json');
  await (await download).saveAs(path);
  await page.getByRole('button', { name: 'Back to learning', exact: true }).click();
  await choose(page, 'free');
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.getByLabel('Import a Caselook backup', { exact: true }).setInputFiles(path);
  await page.getByRole('button', { name: 'Restore backup', exact: true }).click();
  await page.getByRole('button', { name: 'Back to learning', exact: true }).click();
  await expect(page.getByRole('button', { name: '2. Insert left', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Next step', exact: true }).click();
  // The last-layer cross is a guided lesson now, not the overview placeholder it used to be.
  await expect(
    page.getByRole('region', { name: 'Animated last-layer cross lesson', exact: true }),
  ).toBeVisible();
});

test('all techniques fit one screen through every move on phones, compact landscape and desktop', async ({
  page,
}) => {
  test.setTimeout(90000);
  await prepare(page);
  await page.clock.install();
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    for (const lesson of middleEdgeTechniques) {
      await choose(page, lesson.id);
      for (let index = 0; index <= lesson.example.moves.length; index++) {
        expect(
          await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1),
        ).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        );
        for (const locator of [
          page.getByRole('button', { name: 'Choose middle-edge technique', exact: true }),
          page.getByRole('group', { name: 'Middle-edge solving stages' }),
          page.locator('.cube-viewport'),
          page.getByRole('group', { name: 'Animation controls' }),
          page.getByRole('status'),
          page.getByRole('button', { name: 'Next step', exact: true }),
        ])
          await expect(locator).toBeInViewport({ ratio: 1 });
        if (index > 0)
          await expect(
            page.getByRole('button', {
              name: `Show after move ${index}: ${lesson.example.moves[index - 1]}`,
              exact: true,
            }),
          ).toBeInViewport({ ratio: 1 });
        if (index < lesson.example.moves.length) {
          await page.getByRole('button', { name: 'Next move', exact: true }).click();
          await page.clock.runFor(1500);
          await expect(page.getByTestId('middle-edge-playback')).toHaveAttribute(
            'data-move-index',
            String(index + 1),
          );
        }
      }
    }
  }
});

test('middle edges works offline at a GitHub Pages-style repository subpath', async ({
  page,
  context,
}) => {
  await prepare(page, 'http://127.0.0.1:4181/caselook/');
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  await choose(page, 'left');
  await page.clock.install();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await finish(page, 9);
  await expect(page.getByTestId('middle-edge-playback')).toHaveAttribute(
    'data-first-two-layers-complete',
    'true',
  );
  await context.setOffline(false);
});

test('reduced-motion stepping is instant and switching lessons cancels old playback', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await prepare(page);
  await page.clock.install();
  await page.getByRole('button', { name: 'Next move', exact: true }).click();
  await page.clock.runFor(50);
  await expect(page.getByTestId('middle-edge-playback')).toHaveAttribute('data-move-index', '1');
  await expect(page.locator('.cube-layer-pivot--turning')).toHaveCount(0);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.clock.runFor(400);
  await choose(page, 'left');
  await page.clock.runFor(5000);
  await expect(page.getByTestId('middle-edge-playback')).toHaveAttribute('data-move-index', '0');
  await expect(page.getByTestId('middle-edge-playback')).toHaveAttribute('data-playing', 'false');
});

test('a complete middle-edge sequence plays in real time without a test clock', async ({
  page,
}) => {
  await prepare(page);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByTestId('middle-edge-playback')).toHaveAttribute(
    'data-first-two-layers-complete',
    'true',
    { timeout: 15000 },
  );
});

for (const theme of ['light', 'dark'] as const) {
  test(`${theme} middle-edge lesson and selector fit mobile`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await prepare(page, '/', theme);
    await page.getByRole('button', { name: '2. Insert right', exact: true }).click();
    await page.screenshot({
      path: `/tmp/opencode/caselook-middle-edges-${theme}-mobile.png`,
      fullPage: false,
    });
    await page.getByRole('button', { name: 'Choose middle-edge technique', exact: true }).click();
    const modal = page.getByRole('dialog', { name: 'Learn middle-layer edges', exact: true });
    await expect(modal.getByRole('button', { name: 'Back to lesson', exact: true })).toBeInViewport(
      { ratio: 1 },
    );
    await page.screenshot({
      path: `/tmp/opencode/caselook-middle-edges-${theme}-lessons-mobile.png`,
      fullPage: false,
    });
  });
}
