import { expect, test, type Page } from '@playwright/test';
import { createDefaultData } from '../../src/lib/state';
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

async function changeSet(page: Page, id: string) {
  await page.getByRole('button', { name: 'Configure puzzle and practice', exact: true }).click();
  await page.getByLabel('Algorithm set', { exact: true }).selectOption(id);
  await page.getByRole('button', { name: 'Done', exact: true }).click();
}

test('generates a local random-state scramble, reveals it, and repeats the same case', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const external: string[] = [];
  page.on('request', (request) => {
    if (
      !request.url().startsWith('http://127.0.0.1:4180') &&
      !request.url().startsWith('blob:') &&
      !request.url().startsWith('data:')
    ) {
      external.push(request.url());
    }
  });
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toHaveAttribute(
    'aria-busy',
    'false',
    { timeout: 30000 },
  );
  await expect(page.getByTestId('scramble')).toHaveText(/^[URFDLB][\s\S]+/);
  await expect(page.locator('.current-case-number')).toHaveText('Mystery case');
  await expect(page.locator('.practice-cube .case-diagram')).toHaveCount(0);
  await expect(page.locator('.mix-case--current')).toHaveCount(0);
  const scramble = await page.getByTestId('scramble').innerText();
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  const id = await page.locator('.current-case-number').innerText();
  await expect(page.getByTestId('algorithm-answer')).toBeVisible();
  await page.getByRole('button', { name: /^Again/ }).click();
  await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toHaveAttribute(
    'aria-busy',
    'false',
  );
  await expect(page.locator('.current-case-number')).toHaveText('Mystery case');
  await expect(page.getByTestId('scramble')).not.toHaveText(scramble);
  await expect(page.getByTestId('algorithm-answer')).not.toBeVisible();
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  await expect(page.locator('.current-case-number')).toHaveText(id);
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});

test('selects exact cases, keeps learned cases in the pool, and persists across reloads', async ({
  page,
}) => {
  await page.goto('/#cases');
  await page.getByRole('button', { name: 'Remove all shown', exact: true }).click();
  await page.getByRole('button', { name: 'Add OLL 5 to case set', exact: true }).click();
  await page.getByRole('button', { name: 'Add OLL 6 to case set', exact: true }).click();
  await page.getByRole('button', { name: 'Open OLL 5: Square', exact: true }).click();
  await page.getByLabel('Learning status (optional)').selectOption('known');
  await page.getByRole('button', { name: 'Save case', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Remove OLL 5 from case set', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Start practising' }).click();
  await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toHaveAttribute(
    'aria-busy',
    'false',
    { timeout: 30000 },
  );
  for (let draw = 0; draw < 5; draw += 1) {
    await expect(page.locator('.current-case-number')).toHaveText('Mystery case');
    await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
    await expect(page.locator('.current-case-number')).toHaveText(/OLL\s+0[56]/);
    await page.getByRole('button', { name: /^Next case/ }).click();
    await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toHaveAttribute(
      'aria-busy',
      'false',
    );
  }
  await page.reload();
  await expect(page.locator('.practice-selection-count')).toHaveText(
    '2 cases selected for practice',
  );
  await page.getByRole('link', { name: 'Case library 57' }).click();
  await expect(
    page.getByRole('button', { name: 'Remove OLL 5 from case set', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Open OLL 5: Square', exact: true }).click();
  await expect(page.getByLabel('Learning status (optional)')).toHaveValue('known');
  await page.getByRole('button', { name: 'Close dialog', exact: true }).click();
  await page.getByRole('button', { name: 'Remove OLL 6 from case set', exact: true }).click();
  await page.getByRole('button', { name: 'Start practising', exact: true }).click();
  await expect(page.getByTestId('scramble')).toHaveText(/^[URFDLB][\s\S]+/, { timeout: 30000 });
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  await expect(page.locator('.current-case-number')).toHaveText(/OLL\s+05/);
});

test('validates a custom algorithm before saving', async ({ page }) => {
  await page.goto('/#cases');
  await page.getByRole('button', { name: 'Open OLL 45: T shape', exact: true }).click();
  await page.getByLabel('Preferred algorithm').fill('R');
  await page.getByRole('button', { name: 'Save case' }).click();
  await expect(page.getByRole('alert')).toContainText('does not match OLL 45');
  await page.getByLabel('Preferred algorithm').fill("F (R U R' U') F'");
  await page.getByRole('button', { name: 'Save case' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Open OLL 45: T shape', exact: true }).click();
  await expect(page.getByLabel('Preferred algorithm')).toHaveValue("F (R U R' U') F'");
});

test('handles an empty practice set without generating unrelated cases', async ({ page }) => {
  await page.goto('/#cases');
  await page.getByRole('button', { name: 'Remove all shown', exact: true }).click();
  await page.getByRole('link', { name: 'Practice', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Choose your practice cases.' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Next case/ })).toBeDisabled();
});

test('works offline after installation, including a fresh solver worker', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toHaveAttribute(
    'aria-busy',
    'false',
    { timeout: 30000 },
  );
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toHaveAttribute(
    'aria-busy',
    'false',
    { timeout: 30000 },
  );
  await expect(page.getByTestId('scramble')).toHaveText(/^[URFDLB][\s\S]+/);
  await page.getByRole('button', { name: /^Next case/ }).click();
  await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toHaveAttribute(
    'aria-busy',
    'false',
  );
  await expect(page.getByRole('heading', { name: 'Let’s try that again.' })).not.toBeVisible();
});

test('mobile layout has no horizontal overflow and supports case selection and settings', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toHaveAttribute(
    'aria-busy',
    'false',
    { timeout: 30000 },
  );
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.screenshot({ path: '/tmp/opencode/afterlook-mobile.png', fullPage: true });
  await page
    .getByRole('navigation', { name: 'Mobile navigation' })
    .getByRole('link', { name: 'Cases', exact: true })
    .click();
  await page.getByRole('button', { name: 'Add OLL 5 to case set', exact: true }).click();
  await page.getByRole('button', { name: 'Open OLL 5: Square', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page
    .getByRole('navigation', { name: 'Mobile navigation' })
    .getByRole('link', { name: 'Settings', exact: true })
    .click();
  await page.getByRole('switch', { name: /Show cube automatically/ }).uncheck();
  await page
    .getByRole('navigation', { name: 'Mobile navigation' })
    .getByRole('link', { name: 'Practice', exact: true })
    .click();
  await expect(page.locator('.current-case-number')).toHaveText('Mystery case');
  await page.getByRole('button', { name: 'Show cube', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Cube orientation', exact: true })).toBeVisible();
  await expect(page.getByTestId('algorithm-answer')).not.toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test('desktop visual layout and backup export', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toHaveAttribute(
    'aria-busy',
    'false',
    { timeout: 30000 },
  );
  await page.screenshot({ path: '/tmp/opencode/afterlook-desktop.png', fullPage: true });
  await page.getByRole('link', { name: 'Case library 57' }).click();
  await page.screenshot({ path: '/tmp/opencode/afterlook-library.png', fullPage: true });
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export backup' }).click();
  const backup = await download;
  expect(backup.suggestedFilename()).toContain('caselook-backup-');
});

test('restores a backup and rejects invalid imports without overwriting progress', async ({
  page,
}, testInfo) => {
  await page.goto('/#cases');
  await page.getByRole('button', { name: 'Add OLL 5 to case set', exact: true }).click();
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export backup' }).click();
  const file = await downloaded;
  const path = testInfo.outputPath('backup.json');
  await file.saveAs(path);
  await page.getByRole('link', { name: 'Case library 57' }).click();
  await page.getByRole('button', { name: 'Remove OLL 5 from case set', exact: true }).click();
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.getByLabel('Import a Caselook backup').setInputFiles(path);
  await expect(page.getByRole('dialog')).toContainText('10 cases selected for practice');
  await page.getByRole('button', { name: 'Restore backup' }).click();
  await page.getByRole('link', { name: 'Case library 57' }).click();
  await expect(
    page.getByRole('button', { name: 'Remove OLL 5 from case set', exact: true }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.getByLabel('Import a Caselook backup').setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":99}'),
  });
  await expect(page.getByRole('alert')).toContainText('not a Caselook backup');
  await page.getByRole('link', { name: 'Case library 57' }).click();
  await expect(
    page.getByRole('button', { name: 'Remove OLL 5 from case set', exact: true }),
  ).toBeVisible();
});

test('works at a GitHub Pages-style repository subpath, including offline', async ({
  page,
  context,
}) => {
  await page.goto('http://127.0.0.1:4181/caselook/');
  await expect(page.getByTestId('scramble')).toHaveText(/^[URFDLB][\s\S]+/, { timeout: 30000 });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller?.scriptURL))
    .toBe('http://127.0.0.1:4181/caselook/sw.js');
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('scramble')).toHaveText(/^[URFDLB][\s\S]+/, { timeout: 30000 });
});

test('keyboard shortcuts reveal, advance and search with the timer enabled', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('scramble')).toHaveText(/^[URFDLB][\s\S]+/, { timeout: 30000 });
  await page.locator('h1').click();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('algorithm-answer')).toBeVisible();
  const previous = await page.getByTestId('scramble').innerText();
  await page.keyboard.press('n');
  await expect(page.getByTestId('scramble')).not.toHaveText(previous);
  await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toHaveAttribute(
    'aria-busy',
    'false',
  );
  await expect(page.getByTestId('algorithm-answer')).not.toBeVisible();
  await page.getByRole('link', { name: 'Case library 57' }).click();
  await page.keyboard.press('/');
  await expect(page.getByRole('searchbox', { name: 'Search cases' })).toBeFocused();
  await page.keyboard.type('Sune');
  await expect(page.locator('.library-case')).toHaveCount(2);
});

test('timer requires a hold and release, records time and resets for the next setup', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('scramble')).toHaveText(/^[URFDLB][\s\S]+/, { timeout: 30000 });
  await page.getByRole('button', { name: 'Timer off', exact: true }).click();
  await page.clock.install();
  await page.locator('h1').click();
  const scramble = await page.getByTestId('scramble').innerText();
  await page.keyboard.down('Space');
  await page.clock.runFor(100);
  await page.keyboard.up('Space');
  await expect(page.getByTestId('timer-value')).toHaveText('0.00');
  await expect(
    page.getByRole('button', { name: 'Hold to start timer', exact: true }),
  ).toBeVisible();
  await page.keyboard.down('Space');
  await page.keyboard.down('Space');
  await page.clock.runFor(350);
  await expect(page.getByRole('region', { name: 'Practice timer' }).getByRole('status')).toHaveText(
    'Release to start',
  );
  await expect(page.getByRole('button', { name: /^Next case/ })).toBeDisabled();
  await page.keyboard.up('Space');
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).toBeVisible();
  await page.clock.runFor(1230);
  await page.keyboard.press('Space');
  const recorded = await page.getByTestId('timer-value').innerText();
  expect(Number(recorded) * 1000).toBeGreaterThanOrEqual(1230);
  expect(Number(recorded) * 1000).toBeLessThan(1600);
  await expect(page.getByRole('list', { name: 'Recent times' })).toContainText(recorded);
  await expect(page.getByTestId('scramble')).toHaveText(scramble);
  await page.keyboard.press('n');
  await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toHaveAttribute(
    'aria-busy',
    'false',
  );
  await expect(page.getByTestId('timer-value')).toHaveText('0.00');
  await page.getByRole('button', { name: /^Next case/ }).click();
  await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toHaveAttribute(
    'aria-busy',
    'false',
  );
  await page.keyboard.down('Space');
  await page.clock.runFor(350);
  await page.keyboard.up('Space');
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).toBeVisible();
});

test('timer supports pointer holds on mobile and disabling it restores untimed Space behaviour', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByTestId('scramble')).toHaveText(/^[URFDLB][\s\S]+/, { timeout: 30000 });
  await page.getByRole('button', { name: 'Timer off', exact: true }).click();
  await page.clock.install();
  const timer = page.getByRole('button', { name: 'Hold to start timer', exact: true });
  await timer.scrollIntoViewIfNeeded();
  const box = await timer.boundingBox();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await page.clock.runFor(350);
  await page.mouse.up();
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).toBeVisible();
  await page.clock.runFor(2010);
  await page.getByRole('button', { name: 'Stop timer', exact: true }).click();
  // Tap actionability can advance the mocked clock by a few animation frames.
  const milliseconds = Number(await page.getByTestId('timer-value').innerText()) * 1000;
  expect(milliseconds).toBeGreaterThanOrEqual(2010);
  expect(milliseconds).toBeLessThan(2300);
  await page.getByRole('button', { name: 'Timer on', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Practice timer', exact: true })).not.toBeVisible();
  const previous = await page.getByTestId('scramble').innerText();
  await page.locator('h1').click();
  await page.keyboard.press('Space');
  await expect(page.getByTestId('scramble')).not.toHaveText(previous);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Timer off', exact: true })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});

test('case library separates shapes and selects only the chosen group', async ({ page }) => {
  await page.goto('/#cases');
  await expect(page.locator('.case-group')).toHaveCount(15);
  await expect(page.locator('.library-case')).toHaveCount(57);
  const square = page.getByRole('region', { name: 'Square cases', exact: true });
  await expect(square.locator('.library-case')).toHaveCount(2);
  await square.getByRole('button', { name: 'Add shown Square cases to case set' }).click();
  await expect(
    square.getByRole('button', { name: 'Remove OLL 5 from case set', exact: true }),
  ).toBeVisible();
  await expect(
    square.getByRole('button', { name: 'Remove OLL 6 from case set', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Add OLL 7 to case set', exact: true }),
  ).toBeVisible();
  await page.getByRole('searchbox', { name: 'Search cases' }).fill('Sune');
  await expect(page.locator('.case-group')).toHaveCount(1);
  await expect(
    page.getByRole('region', { name: 'Cross cases', exact: true }).locator('.library-case'),
  ).toHaveCount(2);
});

test('reference mode is optional and its preference survives reload', async ({ page }) => {
  await page.goto('/#settings');
  await page.getByRole('switch', { name: /Hide case name until reveal/ }).uncheck();
  await page.getByRole('switch', { name: /Show cube automatically/ }).check();
  await page.getByRole('button', { name: 'Back to practice' }).click();
  await expect(page.getByTestId('scramble')).toHaveText(/^[URFDLB][\s\S]+/, { timeout: 30000 });
  await expect(page.locator('.current-case-number')).toHaveText(/OLL\s+\d+/);
  await expect(page.locator('.practice-cube .case-diagram')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('.current-case-number')).toHaveText(/OLL\s+\d+/, { timeout: 30000 });
});

test('all three screens fit narrow phones, tablets and desktops', async ({ page }) => {
  for (const screen of ['practice', 'cases', 'settings']) {
    await page.goto(`/#${screen}`);
    for (const width of [320, 360, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        `${screen} should fit a ${width}px viewport`,
      ).toBe(true);
    }
  }
});

test('training path defaults to 3×3 CFOP OLL and keeps F2L/OLL/PLL progress separate', async ({
  page,
}) => {
  await page.goto('/#cases');
  await page.getByRole('button', { name: 'Configure puzzle and practice', exact: true }).click();
  await expect(page.getByLabel('Puzzle', { exact: true }).locator('option')).toHaveText([
    '3×3',
    'FTO',
    'Pyraminx',
  ]);
  await expect(page.getByLabel('Method', { exact: true }).locator('option')).toHaveText([
    'CFOP',
    'Beginner’s method',
  ]);
  await expect(page.getByLabel('Algorithm set', { exact: true }).locator('option')).toHaveText([
    'F2L · 41 cases',
    'OLL · 57 cases',
    'PLL · 21 cases',
  ]);
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await page.getByRole('button', { name: 'Add OLL 5 to case set', exact: true }).click();
  await changeSet(page, '333-cfop-pll');
  await expect(page.locator('.library-case')).toHaveCount(21);
  await expect(page.locator('.case-group')).toHaveCount(5);
  await page.getByRole('button', { name: 'Add PLL T to case set', exact: true }).click();
  await page.getByRole('button', { name: 'Open PLL T: T perm' }).click();
  await page.getByLabel('Preferred algorithm').fill("(R U R' U' R' F R2 U' R' U' R U R' F')");
  await page.getByRole('button', { name: 'Save case' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await changeSet(page, '333-cfop-oll');
  await expect(
    page.getByRole('button', { name: 'Remove OLL 5 from case set', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Add OLL 8 to case set', exact: true }),
  ).toBeVisible();
  await changeSet(page, '333-cfop-pll');
  await page.reload();
  await expect(
    page.getByRole('button', { name: 'Configure puzzle and practice', exact: true }),
  ).toContainText('PLL');
  await page.getByRole('button', { name: 'Open PLL T: T perm' }).click();
  await expect(page.getByLabel('Preferred algorithm')).toHaveValue(
    "(R U R' U' R' F R2 U' R' U' R U R' F')",
  );
});

test('PLL drills reveal coloured diagrams and work offline without leaking the answer', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#cases');
  await changeSet(page, '333-cfop-pll');
  await page.getByRole('button', { name: 'Add PLL T to case set', exact: true }).click();
  await page
    .getByRole('navigation', { name: 'Mobile navigation' })
    .getByRole('link', { name: 'Practice', exact: true })
    .click();
  await expect(page.getByTestId('scramble')).toHaveText(/^[URFDLB][\s\S]+/, { timeout: 30000 });
  await expect(page.locator('.current-case-number')).toHaveText('Mystery case');
  await expect(page.locator('.practice-cube .case-diagram')).toHaveCount(0);
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  await page.getByRole('button', { name: 'Show cube', exact: true }).click();
  await expect(page.locator('.current-case-number')).toHaveText(/PLL\s+T/);
  await expect(page.locator('.practice-cube .sticker--blue')).toHaveCount(9);
  await expect(page.locator('.practice-cube .sticker--white')).toHaveCount(3);
  await page.screenshot({ path: '/tmp/opencode/afterlook-pll-mobile.png', fullPage: true });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('scramble')).toHaveText(/^[URFDLB][\s\S]+/, { timeout: 30000 });
  await expect(page.locator('.current-case-number')).toHaveText('Mystery case');
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  await expect(page.locator('.current-case-number')).toHaveText(/PLL\s+T/);
});

for (const [setId, code] of [
  ['333-cfop-oll', '45'],
  ['333-cfop-pll', 'T'],
]) {
  const set = getAlgorithmSet(setId);
  const definition = set.cases.find((entry) => entry.code === code)!;
  test(`${set.name} alternatives are selectable and become the saved practice algorithm`, async ({
    page,
  }) => {
    await page.goto('/#cases');
    if (set.name === 'PLL') await changeSet(page, setId);
    const open = page.getByRole('button', {
      name: `Open ${definition.label}: ${definition.name}`,
      exact: true,
    });
    await open.click();
    const dialog = page.getByRole('dialog', { name: definition.label, exact: true });
    const choices = dialog
      .getByRole('group', { name: `${set.name} algorithm choices` })
      .getByRole('button');
    const preferred = definition.variants![1].algorithm;
    await expect(choices).toHaveCount(definition.variants!.length);
    await expect(choices.first()).toContainText('Default');
    await expect(dialog.getByLabel('Preferred algorithm')).toHaveValue(definition.algorithm);
    await choices.nth(1).click();
    await dialog.getByRole('button', { name: 'Save case', exact: true }).click();
    await expect(dialog).not.toBeVisible();
    await page.reload();
    await open.click();
    await expect(choices.nth(1)).toHaveAttribute('aria-pressed', 'true');
    await expect(dialog.getByLabel('Preferred algorithm')).toHaveValue(preferred);
    await dialog.getByRole('button', { name: 'Practise current algorithm', exact: true }).click();
    await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
    await expect(page.getByTestId('algorithm-answer')).toContainText(preferred);
  });
}

test('migrates the existing OLL browser save without deleting it', async ({ page }) => {
  const defaults = createDefaultData();
  const legacy = {
    version: 1,
    ...defaults.sets['333-cfop-oll'],
    cases: Object.fromEntries(
      Object.entries(defaults.sets['333-cfop-oll'].cases).map(
        ([id, { selected: _selected, ...saved }]) => [id, saved],
      ),
    ),
    settings: { ...defaults.settings, includeLearning: true, includeKnown: true },
  };
  legacy.cases[5].status = 'learning';
  legacy.cases[45].algorithm = "F (R U R' U') F'";
  legacy.settings.timerEnabled = false;
  const original = JSON.stringify(legacy);
  await page.addInitScript((text) => {
    // This test is specifically about migrating a v1 save, so drop the seeded v2 default first.
    localStorage.removeItem('afterlook.v2');
    if (!localStorage.getItem('afterlook.v1')) localStorage.setItem('afterlook.v1', text);
  }, original);
  await page.goto('/#cases');
  await expect(
    page.getByRole('button', { name: 'Remove OLL 5 from case set', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Open OLL 45: T shape', exact: true }).click();
  await expect(page.getByLabel('Preferred algorithm')).toHaveValue("F (R U R' U') F'");
  await page.getByRole('button', { name: 'Close dialog' }).click();
  expect(await page.evaluate(() => localStorage.getItem('afterlook.v1'))).toBe(original);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('afterlook.v2')!));
  expect(saved.version).toBe(2);
  expect(saved.settings.timerEnabled).toBe(false);
  expect(saved.sets['333-cfop-oll'].cases['5'].status).toBe('learning');
  expect(saved.sets['333-cfop-oll'].cases['5'].selected).toBe(true);
  expect(saved.sets['333-cfop-pll'].cases['1'].status).toBe('new');
  await page.reload();
  await expect(
    page.getByRole('button', { name: 'Remove OLL 5 from case set', exact: true }),
  ).toBeVisible();
});

test('switching sets cancels the running timer and resets the practice state', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('scramble')).toHaveText(/^[URFDLB][\s\S]+/, { timeout: 30000 });
  await page.getByRole('button', { name: 'Timer off', exact: true }).click();
  await page.clock.install();
  await page.locator('h1').click();
  await page.keyboard.down('Space');
  await page.clock.runFor(350);
  await page.keyboard.up('Space');
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).toBeVisible();
  await page.evaluate(() => {
    window.location.hash = 'cases';
  });
  await changeSet(page, '333-cfop-pll');
  await page.getByRole('link', { name: 'Practice', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Choose your practice cases.' })).toBeVisible();
  await expect(page.getByTestId('timer-value')).not.toBeVisible();
  await changeSet(page, '333-cfop-oll');
  await expect(page.getByTestId('scramble')).toHaveText(/^[URFDLB][\s\S]+/, { timeout: 30000 });
  await expect(page.getByTestId('timer-value')).toHaveText('0.00');
  await expect(page.getByRole('list', { name: 'Recent times' })).not.toBeVisible();
});

test('selection filters only change the library view and bulk actions affect shown cases only', async ({
  page,
}) => {
  await page.goto('/#cases');
  await page.getByRole('button', { name: 'Remove all shown', exact: true }).click();
  await page.getByRole('button', { name: 'Add OLL 5 to case set', exact: true }).click();
  await page.getByRole('button', { name: 'Add OLL 6 to case set', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Search cases' }).fill('Sune');
  await page.getByRole('button', { name: 'Add all shown', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Remove OLL 26 from case set', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Remove OLL 27 from case set', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Remove all shown', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Search cases' }).fill('');
  await page.getByRole('button', { name: 'In practice 2', exact: true }).click();
  await expect(page.locator('.library-case')).toHaveCount(2);
  await page.getByRole('button', { name: 'Remove OLL 5 from case set', exact: true }).click();
  await expect(page.locator('.library-case')).toHaveCount(1);
  await page.getByRole('button', { name: 'All cases 57', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Add OLL 5 to case set', exact: true }),
  ).toBeVisible();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('afterlook.v2')!));
  expect(
    Object.values(saved.sets['333-cfop-oll'].cases).filter(
      (entry) => (entry as { selected: boolean }).selected,
    ),
  ).toHaveLength(1);
  expect(saved.sets['333-cfop-oll'].cases['6'].selected).toBe(true);
  expect(saved.sets['333-cfop-oll'].cases['6'].status).toBe('new');
});

test('case cards have separate case-set and learnt controls with independent progress bars', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#cases');
  const total = page.getByRole('progressbar', { name: 'Total cases', exact: true });
  const inProgress = page.getByRole('progressbar', { name: 'In progress', exact: true });
  const complete = page.getByRole('progressbar', { name: 'Complete', exact: true });
  await expect(total).toHaveAttribute('aria-valuenow', '57');
  await expect(total).toHaveAttribute('aria-valuemax', '57');
  await expect(inProgress).toHaveAttribute('aria-valuenow', '0');
  await expect(complete).toHaveAttribute('aria-valuenow', '9');
  await expect(page.getByText('For later', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Remove all shown', exact: true }).click();
  await expect(complete).toHaveAttribute('aria-valuenow', '9');
  await page.getByRole('button', { name: 'Start learning OLL 5', exact: true }).click();
  await expect(inProgress).toHaveAttribute('aria-valuenow', '1');
  await expect(
    page.getByRole('button', { name: 'Add OLL 5 to case set', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Mark OLL 5 as learnt', exact: true }).click();
  await expect(inProgress).toHaveAttribute('aria-valuenow', '0');
  await expect(complete).toHaveAttribute('aria-valuenow', '10');
  await expect(page.getByRole('button', { name: 'Add OLL 5 to case set', exact: true })).toHaveText(
    'Add to case set',
  );
  await page.getByRole('button', { name: 'Add OLL 5 to case set', exact: true }).click();
  await expect(complete).toHaveAttribute('aria-valuenow', '10');
  await expect(
    page.getByRole('button', { name: 'Remove OLL 5 from case set', exact: true }),
  ).toHaveText('Remove from case set');
  await page
    .getByRole('region', { name: 'Square cases', exact: true })
    .screenshot({ path: '/tmp/opencode/afterlook-case-controls-mobile.png' });
  await page.reload();
  await expect(complete).toHaveAttribute('aria-valuenow', '10');
  await expect(
    page.getByRole('button', { name: 'Remove OLL 5 from case set', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Remove OLL 5 from case set', exact: true }).click();
  await expect(complete).toHaveAttribute('aria-valuenow', '10');
  await page.getByRole('button', { name: 'Mark OLL 5 as in progress', exact: true }).click();
  await expect(inProgress).toHaveAttribute('aria-valuenow', '1');
  await expect(complete).toHaveAttribute('aria-valuenow', '9');
  await page.getByRole('button', { name: 'Reset progress for OLL 5', exact: true }).click();
  await expect(inProgress).toHaveAttribute('aria-valuenow', '0');
  await expect(total).toHaveAttribute('aria-valuenow', '57');
  await expect(
    page.getByRole('button', { name: 'Add OLL 5 to case set', exact: true }),
  ).toBeVisible();
});

test('small case groups share available columns and reflow without losing cases', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto('/#cases');
  const layout = page.locator('.case-groups');
  await expect(layout).toHaveAttribute('data-columns', '6');
  await expect(page.locator('.library-case')).toHaveCount(57);
  await expect(page.locator('.case-group')).toHaveCount(15);
  expect(await page.locator('.case-group-row').count()).toBeLessThan(15);
  const square = page.getByRole('region', { name: 'Square cases', exact: true });
  const row = page.locator('.case-group-row').filter({ has: square });
  await expect(row.locator('.case-group')).toHaveCount(3);
  const squareBox = await square.boundingBox();
  const layoutBox = await layout.boundingBox();
  expect(squareBox!.width).toBeLessThan(layoutBox!.width / 2);
  expect(
    await page
      .locator('.case-group')
      .evaluateAll((groups) => groups.every((group) => group.scrollWidth <= group.clientWidth + 1)),
  ).toBe(true);
  expect(
    await page
      .locator('.library-case')
      .evaluateAll((cards) => cards.every((card) => card.getBoundingClientRect().width >= 150)),
  ).toBe(true);
  await row.screenshot({ path: '/tmp/opencode/afterlook-packed-groups-desktop.png' });

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(layout).toHaveAttribute('data-columns', '2');
  await expect(page.locator('.case-group-row')).toHaveCount(15);
  expect(
    await page
      .locator('.case-group-row')
      .evaluateAll((rows) => rows.every((row) => row.children.length === 1)),
  ).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await expect(page.locator('.library-case')).toHaveCount(57);

  await page.setViewportSize({ width: 1600, height: 1000 });
  await expect(layout).toHaveAttribute('data-columns', '6');
  await page.getByRole('searchbox', { name: 'Search cases' }).fill('Sune');
  await expect(page.locator('.case-group-row')).toHaveCount(1);
  await expect(page.locator('.case-group')).toHaveCount(1);
  await expect(page.locator('.library-case')).toHaveCount(2);
  await page.getByRole('searchbox', { name: 'Search cases' }).fill('');
  await expect(row.locator('.case-group')).toHaveCount(3);
  await expect(page.locator('.library-case')).toHaveCount(57);
});

test('defaults to blue last layer for green cross and offers all six saved colour choices', async ({
  page,
}) => {
  await page.goto('/#settings');
  const choices = page.getByRole('group', { name: 'Last-layer colour', exact: true });
  await expect(choices.getByRole('radio')).toHaveCount(6);
  await expect(choices.getByRole('radio', { name: 'Blue', exact: true })).toBeChecked();
  await expect(page.locator('.cube-color-preview')).toContainText('Blue on top · White in front');
  await expect(page.locator('.cube-color-preview')).toContainText('Green cross on the bottom');
  const savedBefore = await page.evaluate(
    () => JSON.parse(localStorage.getItem('afterlook.v2')!).sets,
  );
  for (const color of ['White', 'Yellow', 'Blue', 'Green', 'Red', 'Orange']) {
    await choices.getByRole('radio', { name: color, exact: true }).check();
    await expect(page.locator('.cube-color-preview .case-diagram')).toHaveAttribute(
      'data-last-layer-color',
      color.toLowerCase(),
    );
    await expect(page.locator(`.cube-color-preview .sticker--${color.toLowerCase()}`)).toHaveCount(
      9,
    );
  }
  await choices.getByRole('radio', { name: 'White', exact: true }).check();
  await page.reload();
  await expect(choices.getByRole('radio', { name: 'White', exact: true })).toBeChecked();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('afterlook.v2')!).sets)).toEqual(
    savedBefore,
  );
  await page.getByRole('link', { name: 'Case library 57' }).click();
  await expect(page.locator('.case-diagram').first()).toHaveAttribute(
    'data-last-layer-color',
    'white',
  );
  await page.getByRole('button', { name: 'Open OLL 5: Square', exact: true }).click();
  await expect(page.getByRole('dialog').locator('.case-diagram')).toHaveAttribute(
    'data-last-layer-color',
    'white',
  );
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await changeSet(page, '333-cfop-pll');
  await page.getByRole('button', { name: 'Add PLL T to case set', exact: true }).click();
  await page.getByRole('button', { name: 'Start practising' }).click();
  await expect(page.getByTestId('scramble')).toHaveText(/^[URFDLB][\s\S]+/, { timeout: 30000 });
  await expect(page.locator('.scramble-footnote')).toContainText('White on top');
  await expect(page.locator('.scramble-footnote')).toContainText('Green in front');
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  await page.getByRole('button', { name: 'Show cube', exact: true }).click();
  await expect(page.locator('.practice-cube .sticker--white')).toHaveCount(9);
  await expect(page.locator('.practice-cube .sticker--red')).toHaveCount(3);
});

test('neutral light and dark modes are saved independently of blue cube colours', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/#settings');
  const theme = page.getByRole('combobox', { name: 'App theme', exact: true });
  await expect(theme).toHaveValue('system');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('afterlook.v2')!).sets);
  await theme.selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(
    await page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--background').trim(),
    ),
  ).toBe('#101010');
  await expect(page.locator('.cube-color-preview .sticker--blue')).toHaveCount(9);
  await theme.selectOption('light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.reload();
  await expect(theme).toHaveValue('light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await page.locator('meta[name="theme-color"]').getAttribute('content')).toBe('#f6f6f6');
  await expect(page.getByRole('radio', { name: 'Blue', exact: true })).toBeChecked();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('afterlook.v2')!).sets)).toEqual(
    before,
  );
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.getByRole('link', { name: 'Case library 57' }).click();
  await page.screenshot({ path: '/tmp/opencode/afterlook-neutral-light.png', fullPage: false });
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await theme.selectOption('dark');
  await page.getByRole('link', { name: 'Case library 57' }).click();
  await page.screenshot({ path: '/tmp/opencode/afterlook-neutral-dark.png', fullPage: false });
});

test('device theme follows OS changes but manual themes do not', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/#settings');
  const theme = page.getByRole('combobox', { name: 'App theme', exact: true });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await theme.selectOption('light');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await theme.selectOption('system');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('saved light theme applies before the main app bundle loads', async ({ page }) => {
  const saved = createDefaultData();
  saved.settings.theme = 'light';
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(
    (data) => localStorage.setItem('afterlook.v2', JSON.stringify(data)),
    saved,
  );
  await page.route('**/assets/index-*.js', (route) => route.abort());
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('#root')).toBeEmpty();
  expect(await page.locator('meta[name="theme-color"]').getAttribute('content')).toBe('#f6f6f6');
});

test('mobile practice puts setup behind the puzzle icon and keeps the core controls on screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByTestId('scramble')).toHaveText(/^[URFDLB][\s\S]+/, { timeout: 30000 });
  await expect(page.getByRole('region', { name: 'Training path' })).not.toBeVisible();
  await expect(page.getByRole('region', { name: 'Practice timer' })).not.toBeVisible();
  await expect(page.getByText('Make it feel familiar.')).not.toBeVisible();
  const icon = page.getByRole('button', { name: 'Configure puzzle and practice', exact: true });
  await expect(icon).toContainText('3×3');
  await expect(icon).toContainText('OLL');
  const iconBox = await icon.boundingBox();
  expect(iconBox!.x).toBeLessThan(30);
  expect(iconBox!.y).toBeLessThan(30);
  const navigation = await page
    .getByRole('navigation', { name: 'Mobile navigation' })
    .boundingBox();
  for (const name of ['Show cube', 'Show algorithm', 'Next case']) {
    const button = page.getByRole('button', { name, exact: true });
    const box = await button.boundingBox();
    expect(box!.y + box!.height).toBeLessThan(navigation!.y);
  }
  await page.screenshot({ path: '/tmp/opencode/afterlook-focused-mobile.png', fullPage: false });
  await icon.click();
  const sheet = page.getByRole('dialog', { name: 'Practice setup' });
  await expect(sheet.getByLabel('Puzzle', { exact: true })).toHaveValue('333');
  await expect(sheet.getByLabel('Method', { exact: true })).toHaveValue('cfop');
  await sheet.getByLabel('Algorithm set', { exact: true }).selectOption('333-cfop-pll');
  await sheet.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(icon).toContainText('PLL');
  await expect(page.getByRole('heading', { name: 'Choose your practice cases.' })).toBeVisible();
  await icon.click();
  await sheet.getByRole('button', { name: 'Choose cases', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Add PLL T to case set', exact: true }),
  ).toBeVisible();
});

test('cube orientation and algorithm hints toggle independently and reset on the next case', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByTestId('scramble')).toHaveText(/^[URFDLB][\s\S]+/, { timeout: 30000 });
  await page.getByRole('button', { name: 'Show cube', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Cube orientation', exact: true })).toBeVisible();
  await expect(page.getByTestId('algorithm-answer')).not.toBeVisible();
  await expect(page.locator('.current-case-number')).toHaveText('Mystery case');
  await page.getByRole('button', { name: 'Hide cube', exact: true }).click();
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  await expect(page.getByTestId('algorithm-answer')).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Cube orientation', exact: true }),
  ).not.toBeVisible();
  await page.getByRole('button', { name: 'Show cube', exact: true }).click();
  await page.getByRole('button', { name: 'Hide algorithm', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Cube orientation', exact: true })).toBeVisible();
  await expect(page.getByTestId('algorithm-answer')).not.toBeVisible();
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  await page.screenshot({
    path: '/tmp/opencode/afterlook-focused-hints-mobile.png',
    fullPage: true,
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole('button', { name: 'Next case', exact: true }).click();
  await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toHaveAttribute(
    'aria-busy',
    'false',
  );
  await expect(page.getByTestId('algorithm-answer')).not.toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Cube orientation', exact: true }),
  ).not.toBeVisible();
});

test('timer holds cancel safely and the first hint tap stops without revealing the answer', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('scramble')).toHaveText(/^[URFDLB][\s\S]+/, { timeout: 30000 });
  await page.getByRole('button', { name: 'Timer off', exact: true }).click();
  await page.clock.install();
  await page.locator('h1').click();
  await page.keyboard.down('Space');
  await page.clock.runFor(350);
  await page.keyboard.press('Escape');
  await page.keyboard.up('Space');
  await expect(
    page.getByRole('button', { name: 'Hold to start timer', exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId('timer-value')).toHaveText('0.00');
  await expect(page.getByRole('list', { name: 'Recent times' })).not.toBeVisible();
  await page.keyboard.down('Space');
  await page.clock.runFor(350);
  await page.keyboard.up('Space');
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).toBeVisible();
  await page.mouse.click(10, 10);
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).not.toBeVisible();
  await expect(page.getByTestId('algorithm-answer')).not.toBeVisible();
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  await page.getByRole('button', { name: 'Show cube', exact: true }).click();
  await expect(page.getByTestId('algorithm-answer')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Cube orientation', exact: true })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Recent times' })).toBeVisible();
});

test('groups collapse independently, keep their bulk actions, and remember the layout per set', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#cases');
  await page.getByRole('button', { name: 'Mark OLL 5 as learnt', exact: true }).click();
  const layout = page.locator('.case-groups');
  const expanded = await layout.boundingBox();
  await page.getByRole('button', { name: 'Collapse all', exact: true }).click();
  await expect(page.locator('.case-grid:visible')).toHaveCount(0);
  const collapsed = await layout.boundingBox();
  expect(collapsed!.height).toBeLessThan(expanded!.height / 2);
  const square = page.getByRole('region', { name: 'Square cases', exact: true });
  await square
    .getByRole('button', { name: 'Mark all Square cases as learning', exact: true })
    .click();
  await expect(
    square.getByRole('button', { name: 'Expand Square group', exact: true }),
  ).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('progressbar', { name: 'In progress', exact: true })).toHaveAttribute(
    'aria-valuenow',
    '1',
  );
  await expect(page.getByRole('progressbar', { name: 'Complete', exact: true })).toHaveAttribute(
    'aria-valuenow',
    '10',
  );
  await square
    .getByRole('button', { name: 'Add shown Square cases to case set', exact: true })
    .click();
  await expect(
    square.getByRole('button', { name: 'Expand Square group', exact: true }),
  ).toBeVisible();
  await square.getByRole('button', { name: 'Expand Square group', exact: true }).click();
  const toggle = square.getByRole('button', { name: 'Collapse Square group', exact: true });
  await expect(toggle).toBeFocused();
  await expect(
    square.getByRole('button', { name: 'Remove OLL 5 from case set', exact: true }),
  ).toBeVisible();
  await expect(
    square.getByRole('button', { name: 'Remove OLL 6 from case set', exact: true }),
  ).toBeVisible();
  await toggle.press('Enter');
  await expect(
    square.getByRole('button', { name: 'Expand Square group', exact: true }),
  ).toBeFocused();
  await square.getByRole('button', { name: 'Expand Square group', exact: true }).press('Space');
  await page.reload();
  await expect(
    square.getByRole('button', { name: 'Collapse Square group', exact: true }),
  ).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('button', { name: 'Expand Dot group', exact: true })).toBeVisible();
  await changeSet(page, '333-cfop-pll');
  await expect(page.locator('.case-grid:visible')).toHaveCount(5);
  await page.getByRole('button', { name: 'Collapse all', exact: true }).click();
  await changeSet(page, '333-cfop-oll');
  await expect(
    square.getByRole('button', { name: 'Collapse Square group', exact: true }),
  ).toBeVisible();
  await expect(page.locator('.case-grid:visible')).toHaveCount(1);
  await page.getByRole('button', { name: 'Expand all', exact: true }).click();
  await expect(page.locator('.case-grid:visible')).toHaveCount(15);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('afterlook.v2')!));
  expect(saved.sets['333-cfop-oll'].cases['5'].status).toBe('known');
  expect(saved.sets['333-cfop-oll'].cases['6'].status).toBe('learning');
  expect(saved.sets['333-cfop-oll'].cases['5'].selected).toBe(true);
  expect(saved.sets['333-cfop-oll'].collapsedGroups).toEqual([]);
  expect(saved.sets['333-cfop-pll'].collapsedGroups).toHaveLength(5);
});

test('learning a whole group works through search and never changes practice selection', async ({
  page,
}) => {
  await page.goto('/#cases');
  await page.getByRole('button', { name: 'Mark OLL 9 as learnt', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Search cases' }).fill('OLL 9');
  await expect(page.locator('.library-case')).toHaveCount(1);
  const before = await page.evaluate(
    () => JSON.parse(localStorage.getItem('afterlook.v2')!).sets['333-cfop-oll'].cases,
  );
  await page.getByRole('button', { name: 'Mark all Fish cases as learning', exact: true }).click();
  const after = await page.evaluate(
    () => JSON.parse(localStorage.getItem('afterlook.v2')!).sets['333-cfop-oll'].cases,
  );
  expect(after['9'].status).toBe('known');
  for (const id of ['10', '35', '37']) expect(after[id].status).toBe('learning');
  for (const id of Object.keys(before)) {
    expect(after[id].selected).toBe(before[id].selected);
    expect(after[id].algorithm).toBe(before[id].algorithm);
    if (!['9', '10', '35', '37'].includes(id)) expect(after[id].status).toBe(before[id].status);
  }
  await expect(
    page.getByRole('button', { name: 'Mark all Fish cases as learning', exact: true }),
  ).toBeDisabled();
  await page.getByRole('searchbox', { name: 'Search cases' }).fill('');
  await page.getByRole('button', { name: 'Collapse all', exact: true }).click();
  await page
    .getByRole('button', { name: 'Expand Awkward group', exact: true })
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: '/tmp/opencode/afterlook-collapsed-groups.png', fullPage: false });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});
