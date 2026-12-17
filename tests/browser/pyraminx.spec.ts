import { expect, test } from '@playwright/test';
import { createDefaultData } from '../../src/lib/state';

test.beforeEach(async ({ page }) => {
  const data = createDefaultData();
  data.activeSetId = '333-cfop-pll';
  await page.addInitScript((saved) => {
    if (!localStorage.getItem('afterlook.v2'))
      localStorage.setItem('afterlook.v2', JSON.stringify(saved));
  }, data);
});

test('Pyraminx opens with five cases on green, steps the solution and restores saved choices', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  const setup = page.getByRole('button', { name: 'Configure puzzle and practice' });
  await setup.click();
  const dialog = page.getByRole('dialog', { name: 'Practice setup' });
  await dialog.getByLabel('Puzzle', { exact: true }).selectOption('pyram');
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Five beginner finishes' })).toBeVisible();
  await expect(page.getByLabel('V colour')).toHaveValue('green');
  await expect(page.getByLabel('Case', { exact: true }).locator('option')).toHaveCount(5);
  await page.getByRole('button', { name: 'Show solution' }).click();
  await page.getByRole('button', { name: 'Next move' }).click();
  await expect(page.getByTestId('pyram-player')).toHaveAttribute('data-step', '1');
  await page.getByRole('button', { name: 'Setup from solved' }).click();
  await expect(page.locator('[aria-label="Setup moves"]')).toBeVisible();
  await page.getByLabel('Section', { exact: true }).selectOption('full');
  await page.getByRole('button', { name: 'Browse diagrams' }).click();
  await expect(page.locator('.pyram-library .pyram-diagram')).toHaveCount(35);
  await page.getByRole('button', { name: 'Sledge', exact: true }).click();
  await expect(page.getByLabel('Case', { exact: true })).toHaveValue('sledge');
  await page.getByLabel('V colour').selectOption('blue');
  await page.getByLabel('Mark as learnt').check();
  await page.reload();
  await expect(page.getByLabel('Case', { exact: true })).toHaveValue('sledge');
  await expect(page.getByLabel('V colour')).toHaveValue('blue');
  await expect(page.getByLabel('Mark as learnt')).toBeChecked();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await setup.click();
  await dialog.getByLabel('Puzzle', { exact: true }).selectOption('333');
  await expect(dialog.getByLabel('Algorithm set')).toHaveValue('333-cfop-pll');
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'PLL practice' })).toBeVisible();
});

test('the Pyraminx V guide and all L4E diagrams work offline from a Pages-style subpath', async ({
  page,
  context,
}) => {
  await page.goto('http://127.0.0.1:4181/caselook/');
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Configure puzzle and practice' }).click();
  const dialog = page.getByRole('dialog', { name: 'Practice setup' });
  await dialog.getByLabel('Puzzle', { exact: true }).selectOption('pyram');
  await dialog.getByLabel('Learning step').selectOption('v');
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.getByRole('img', { name: 'Top view of the Pyraminx' })).toBeVisible();
  await page.getByRole('button', { name: 'Insert from the left' }).click();
  await page.getByRole('button', { name: 'Next move' }).click();
  await expect(page.getByTestId('pyram-player')).toHaveAttribute('data-step', '1');
  await page.getByLabel('Section', { exact: true }).selectOption('full');
  await page.getByRole('button', { name: 'Browse diagrams' }).click();
  await expect(page.locator('.pyram-library .pyram-diagram')).toHaveCount(35);
});
