import { expect, test, type Page } from '@playwright/test';
import { createDefaultData } from '../../src/lib/state';

async function openSetup(page: Page) {
  await page.getByRole('button', { name: 'Configure puzzle and practice' }).click();
  return page.getByRole('dialog', { name: 'Practice setup' });
}

async function enterFto(page: Page, step = 'turns') {
  const dialog = await openSetup(page);
  await dialog.getByLabel('Puzzle', { exact: true }).selectOption('fto');
  await dialog.getByLabel('Learning step').selectOption(step);
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  const data = createDefaultData();
  data.activeSetId = '333-cfop-pll';
  await page.addInitScript((saved) => {
    if (!localStorage.getItem('afterlook.v2'))
      localStorage.setItem('afterlook.v2', JSON.stringify(saved));
  }, data);
});

test('FTO teaches turns and the colour-order fix on a narrow phone and restores the previous 3×3 mode', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await enterFto(page);
  await expect(page.getByRole('heading', { name: 'Grip and turns' })).toBeVisible();
  await expect(page.locator('[data-notation-face="F"]')).toBeVisible();
  await page.getByRole('button', { name: 'BR', exact: true }).click();
  await expect(page.getByRole('img', { name: 'Rear view of the FTO' })).toBeVisible();
  await page.getByRole('button', { name: 'Reverse turn direction' }).click();
  await expect(page.getByText(/counterclockwise as seen/)).toBeVisible();
  const viewer = page.getByTestId('fto-viewer');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(viewer).toHaveAttribute('data-step', '1');
  await enterFto(page, 'parity');
  await expect(page.locator('polygon[data-face="L"][data-target]')).toHaveCount(2);
  await page.getByRole('button', { name: 'Animate setup from solved' }).click();
  await expect(page.locator('[aria-label="Setup moves"]')).toBeVisible();
  await page.getByRole('button', { name: 'Show solution' }).click();
  await page.getByRole('button', { name: 'Next move' }).click();
  await expect(viewer).toHaveAttribute('data-step', '1');
  await page.getByRole('button', { name: 'Notation & grip' }).click();
  await expect(page.getByRole('dialog', { name: 'FTO notation & grip' })).toBeVisible();
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Orange / grey colour-order fix' })).toBeVisible();
  const dialog = await openSetup(page);
  await dialog.getByLabel('Puzzle', { exact: true }).selectOption('333');
  await expect(dialog.getByLabel('Algorithm set')).toHaveValue('333-cfop-pll');
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'PLL practice' })).toBeVisible();
});

test('FTO generates and animates new scrambles offline under a Pages subpath', async ({
  page,
  context,
}) => {
  await page.goto('http://127.0.0.1:4181/caselook/');
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await enterFto(page, 'scramble');
  await page.getByRole('button', { name: 'New scramble' }).click();
  const scramble = page.getByTestId('fto-scramble');
  await expect(scramble).toHaveText(/^(?:(?:BR|BL|[UFRLBD])'?\s*){12,}$/, { timeout: 20_000 });
  const saved = await scramble.innerText();
  await page.getByRole('button', { name: 'Next move' }).click();
  await expect(page.getByTestId('fto-viewer')).toHaveAttribute('data-step', '1');
  await page.reload();
  await expect(scramble).toHaveText(saved);
  await page.getByRole('button', { name: 'New scramble' }).click();
  await expect(scramble).not.toHaveText(saved, { timeout: 20_000 });
  await enterFto(page, 'shapes');
  await expect(page.getByRole('heading', { name: 'Match one of the 15 shapes' })).toBeVisible();
  await expect(page.locator('.fto-shape svg')).toHaveCount(15);
});

test('FTO shows all fifteen shapes in both illustrated grips on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await enterFto(page, 'shapes');
  const rear = page.getByRole('img', { name: 'Rear view of the solved grip' });
  const front = page.getByRole('img', { name: 'Front view of the solved grip' });
  await expect(rear.locator('polygon[data-face="BL"][fill="#ffffff"]')).toHaveCount(9);
  await expect(rear.locator('polygon[data-face="BR"][fill="#44ee00"]')).toHaveCount(9);
  await expect(front.locator('polygon[data-face="R"][fill="#f4f400"]')).toHaveCount(9);
  const grid = page.getByRole('region', { name: 'Match one of the 15 shapes' });
  const cards = grid.getByRole('button');
  await expect(cards).toHaveCount(15);
  await expect(cards.locator('svg polygon')).toHaveCount(15 * 36);
  expect(
    await cards
      .locator('polygon:not([data-muted])')
      .evaluateAll((nodes) =>
        Array.from(new Set(nodes.map((node) => node.getAttribute('fill')))).sort(),
      ),
  ).toEqual(['#888888', '#f4f400', '#ff8000']);
  await page.getByLabel('Full colours').check();
  await expect(cards.locator('polygon[data-muted]')).toHaveCount(0);
  await page.getByLabel('Full colours').uncheck();
  const shape = (index: number) => cards.nth(index);
  const firstFill = await shape(0).locator('polygon[data-face="F"]').first().getAttribute('fill');
  await page.getByLabel('Which centre is parked on BR?').selectOption('grey');
  await expect(rear.locator('polygon[data-face="BR"][fill="#888888"]')).toHaveCount(9);
  await expect(front.locator('polygon[data-face="U"][fill="#44ee00"]')).toHaveCount(9);
  await expect(shape(0).locator('polygon[data-face="F"]').first()).not.toHaveAttribute(
    'fill',
    firstFill!,
  );
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(360);

  const caseButton = grid.getByRole('button', { name: /Case 05.*Wide insert with U′/ });
  const stickers = (selector: string) =>
    page
      .locator(selector)
      .evaluateAll((nodes) =>
        nodes.map((node) => `${node.getAttribute('points')}/${node.getAttribute('fill')}`).sort(),
      );
  const preview = await stickers('[data-fto-case="shape-4"] polygon');
  await caseButton.click();
  await expect(page.getByRole('heading', { name: 'Case 05 · Wide insert with U′' })).toBeFocused();
  expect(await stickers('.fto-viewer polygon')).toEqual(preview);
  expect(await page.locator('.fto-viewer polygon[data-muted]').count()).toBeGreaterThan(0);
  await expect(page.getByText(/grey on BR, green on U, orange on F/)).toBeVisible();
  await expect(page.locator('[aria-label="Solution algorithm"]')).toContainText("r R' U' R r'");
  await page.getByRole('button', { name: 'Back to all shapes' }).click();
  await expect(caseButton).toBeFocused();
  await expect(page.getByLabel('Which centre is parked on BR?')).toHaveValue('grey');
});

test('FTO centre shapes offer verified parity demos in a fixed grip', async ({ page }) => {
  await page.goto('/');
  await enterFto(page, 'shapes');
  await page.getByLabel('Which centre is parked on BR?').selectOption('grey');
  await page.getByText('Parity · centres solid, edge pairs swapped', { exact: true }).click();
  await expect(page.getByText('Only one orange edge looks wrong?')).toBeVisible();
  const orange = page.getByRole('button', { name: /Orange swapped, grey correct/ });
  const both = page.getByRole('button', { name: /Orange and grey both swapped/ });
  await expect(orange.locator('polygon[data-target]')).toHaveCount(4);
  await expect(both.locator('polygon[data-target]')).toHaveCount(4);
  await orange.click();
  await expect(
    page.getByRole('heading', { name: 'Parity · Orange swapped, grey correct' }),
  ).toBeFocused();
  await expect(page.getByText(/White on BL, green on BR, orange on U, grey on F/)).toBeVisible();
  await expect(page.locator('[aria-label="Solution algorithm"]')).toContainText("r' R U' R' U");
  await page.getByRole('button', { name: 'Rear', exact: true }).click();
  await expect(page.locator('.fto-viewer polygon[data-target]')).toHaveCount(3);
  await page.getByRole('button', { name: 'Animate setup from solved' }).click();
  await expect(page.locator('[aria-label="Setup moves"]')).toBeVisible();
  await page.getByRole('button', { name: 'Back to parity cases' }).click();
  await expect(orange).toBeFocused();
  await expect(both).toBeVisible();
});

test('FTO late-stage cases have independent setups and playable solutions', async ({ page }) => {
  await page.goto('/');
  await enterFto(page, 'bottom');
  await page.getByLabel('Choose a case').selectOption({ label: 'Insert the completed triple' });
  await expect(page.locator('[aria-label="Solution algorithm"]')).toContainText("D L R L' R' D'");
  await enterFto(page, 'triangles');
  await expect(page.getByLabel('Choose a case').locator('option')).toHaveCount(3);
  await page.getByLabel(/Front colour/).selectOption({ label: 'Blue' });
  await expect(page.getByText(/blue on F/)).toBeVisible();
  await page.getByRole('button', { name: 'Animate setup from solved' }).click();
  await expect(page.locator('[aria-label="Setup moves"]')).toBeVisible();
  await page.getByRole('button', { name: 'Show solution' }).click();
  await page.getByRole('button', { name: 'Next move' }).click();
  await expect(page.getByTestId('fto-viewer')).toHaveAttribute('data-step', '1');
});
