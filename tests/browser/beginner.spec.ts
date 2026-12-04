import { expect, test, type Page } from '@playwright/test';
import { beginnerSteps } from '../../src/training/beginner';
import { createDefaultData } from '../../src/lib/state';
import { createAccuracySession } from '../../src/lib/accuracy';
import { getAlgorithmSet } from '../../src/training/catalog';

/**
 * These suites exercise someone who has already been set up. The first-run question that a brand
 * new browser sees has its own spec; seeding a default save keeps it out of the way here.
 */
test.beforeEach(async ({ page }) => {
  await page.addInitScript((saved) => {
    if (!localStorage.getItem('afterlook.v2') && !localStorage.getItem('afterlook.v1'))
      localStorage.setItem('afterlook.v2', JSON.stringify(saved));
  }, createDefaultData());
});

async function openSetup(page: Page) {
  await page.getByRole('button', { name: 'Configure puzzle and practice', exact: true }).click();
  return page.getByRole('dialog', { name: 'Practice setup', exact: true });
}
async function enterBeginner(page: Page) {
  const setup = await openSetup(page);
  await setup.getByLabel('Method', { exact: true }).selectOption('beginner');
  return setup;
}
async function saved(page: Page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('afterlook.v2')!));
}

test('setup defaults to 3×3 and offers a separate seven-step beginner path without fake CFOP practice', async ({
  page,
}) => {
  await page.goto('/');
  const setup = await enterBeginner(page);
  await expect(setup.getByLabel('Puzzle', { exact: true })).toHaveValue('333');
  await expect(setup.getByLabel('Learning step', { exact: true }).locator('option')).toHaveText(
    beginnerSteps.map((step, index) => `${index + 1}. ${step.name}`),
  );
  await expect(setup.getByLabel('Learning step', { exact: true })).toHaveValue('first-cross');
  await expect(setup.getByRole('checkbox', { name: 'Practice timer · hold to start' })).toHaveCount(
    0,
  );
  await setup.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('First-layer cross');
  await expect(
    page.getByRole('region', { name: 'Animated cross lesson', exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId('scramble')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Practice timer', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Previous step', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Next step', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('First-layer corners');
  await page.getByRole('button', { name: 'View all seven steps', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your first solve.');
  await expect(
    page.getByRole('list', { name: 'Beginner learning steps' }).getByRole('listitem'),
  ).toHaveCount(7);
  await page.getByRole('button', { name: 'Twist last-layer corners', exact: false }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Twist last-layer corners');
  // The final step closes the path with Finish instead of a dead-end Next.
  await expect(page.getByRole('button', { name: 'Next step', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Finish', exact: true })).toBeVisible();
});

test('beginner choices persist while CFOP selections, algorithms, sessions and timer preference stay untouched', async ({
  page,
}) => {
  const data = createDefaultData();
  data.activeSetId = '333-cfop-pll';
  data.settings.timerEnabled = true;
  data.sets['333-cfop-pll'].cases[1].selected = true;
  data.sets['333-cfop-pll'].cases[1].status = 'learning';
  data.sets['333-cfop-oll'].cases[45].algorithm = "F (R U R' U') F'";
  const oll = data.sets['333-cfop-oll'];
  oll.accuracy.session = createAccuracySession(
    getAlgorithmSet('333-cfop-oll'),
    [45],
    { 45: oll.cases[45].algorithm },
    { style: 'quick', randomAuf: true },
    { target: 3, rule: 'consecutive' },
  );
  oll.execution[45].times.push({
    id: 'preserved-time',
    recordedAt: Date.now(),
    milliseconds: 900,
    algorithm: oll.cases[45].algorithm,
    solution: oll.cases[45].algorithm,
    outcome: 'success',
    mode: 'free',
  });
  await page.addInitScript((initial) => {
    // Overwrite the seeded default once, then leave it alone so reloads keep what the test did.
    if (!sessionStorage.getItem('caselook.test-seeded')) {
      sessionStorage.setItem('caselook.test-seeded', '1');
      localStorage.setItem('afterlook.v2', JSON.stringify(initial));
    }
  }, data);
  await page.goto('/');
  const before = await saved(page);
  let setup = await enterBeginner(page);
  await setup.getByLabel('Learning step', { exact: true }).selectOption('last-corners');
  await setup.getByRole('button', { name: 'Done', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Position last-layer corners');
  expect((await saved(page)).sets).toEqual(before.sets);
  expect((await saved(page)).settings).toEqual(before.settings);
  setup = await openSetup(page);
  await setup.getByLabel('Method', { exact: true }).selectOption('cfop');
  await expect(setup.getByLabel('Algorithm set', { exact: true })).toHaveValue('333-cfop-pll');
  await expect(
    setup.getByRole('checkbox', { name: 'Practice timer · hold to start', exact: true }),
  ).toBeChecked();
  await setup.getByRole('button', { name: 'Choose cases', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Remove PLL Ua from case set', exact: true }),
  ).toBeVisible();
  expect((await saved(page)).sets).toEqual(before.sets);
  setup = await enterBeginner(page);
  await expect(setup.getByLabel('Learning step', { exact: true })).toHaveValue('last-corners');
  await setup.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your first solve.');
});

test('all seven steps are navigable and follow the configured colour scheme offline', async ({
  page,
  context,
}) => {
  await page.goto('/');
  const setup = await enterBeginner(page);
  await setup.getByRole('button', { name: 'Done', exact: true }).click();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  for (const [index, step] of beginnerSteps.entries()) {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(step.name);
    // Every step is an animated lesson. The first two build on top; from the middle layer
    // onwards the solved layers are held underneath, so white moves to the bottom.
    await expect(page.getByTestId('animated-cube')).toBeVisible();
    await expect(
      page.locator(`[data-cubie="0,${index <= 1 ? 1 : -1},0"] .cube-sticker`),
    ).toHaveAttribute('data-colour', 'white');
    if (index < beginnerSteps.length - 1)
      await page.getByRole('button', { name: 'Next step', exact: true }).click();
  }
  await page.getByRole('button', { name: 'Previous step', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Position last-layer corners');
  await context.setOffline(false);
});

test('beginner path survives backup export and restore', async ({ page }, testInfo) => {
  await page.goto('/');
  let setup = await enterBeginner(page);
  await setup.getByLabel('Learning step', { exact: true }).selectOption('middle-edges');
  await setup.getByRole('button', { name: 'More settings', exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export backup', exact: true }).click();
  const path = testInfo.outputPath('beginner-backup.json');
  await (await download).saveAs(path);
  setup = await openSetup(page);
  await setup.getByLabel('Method', { exact: true }).selectOption('cfop');
  await setup.getByRole('button', { name: 'Done', exact: true }).click();
  await page.getByLabel('Import a Caselook backup', { exact: true }).setInputFiles(path);
  await page.getByRole('button', { name: 'Restore backup', exact: true }).click();
  await page.getByRole('button', { name: 'Back to learning', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Middle-layer edges');
});

for (const theme of ['light', 'dark'] as const) {
  test(`${theme} beginner setup and overview fit narrow phones, tablets and desktops`, async ({
    page,
  }) => {
    const data = createDefaultData();
    data.settings.theme = theme;
    data.beginner = { ...data.beginner, active: true, stepId: 'twist-corners' };
    await page.addInitScript(
      (initial) => localStorage.setItem('afterlook.v2', JSON.stringify(initial)),
      data,
    );
    await page.goto('/');
    for (const [width, height] of [
      [320, 480],
      [390, 844],
      [844, 390],
      [768, 1024],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height });
      const setup = await openSetup(page);
      await expect(setup.getByRole('button', { name: 'Done', exact: true })).toBeInViewport({
        ratio: 1,
      });
      expect(await setup.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(
        true,
      );
      await setup.getByRole('button', { name: 'Done', exact: true }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'View all seven steps', exact: true }).click();
    await expect(page.getByRole('list', { name: 'Beginner learning steps' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.screenshot({
      path: `/tmp/opencode/caselook-beginner-${theme}-mobile.png`,
      fullPage: true,
    });
  });
}
