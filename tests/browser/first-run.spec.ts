import { expect, test, type Page } from '@playwright/test';
import { createDefaultData } from '../../src/lib/state';

/** A browser that has never run Caselook: no saved progress at all. */
async function fresh(page: Page) {
  await page.goto('/');
  await expect(page.getByTestId('first-run-question')).toBeVisible();
}

test('a brand new browser is asked whether it is new to cubes', async ({ page }) => {
  await fresh(page);
  await expect(page.getByRole('dialog', { name: 'Welcome to Caselook' })).toBeVisible();
  await expect(page.getByText('Are you new to cubes?')).toBeVisible();
  await expect(page.locator('[data-choice="beginner"]')).toBeVisible();
  await expect(page.locator('[data-choice="experienced"]')).toBeVisible();
});

test('choosing "new to cubes" starts the beginner path on a white first layer', async ({
  page,
}) => {
  await fresh(page);
  await page.locator('[data-choice="beginner"]').click();
  await expect(page.getByTestId('first-run-question')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('First-layer cross');
  await expect(
    page.getByRole('region', { name: 'Animated cross lesson', exact: true }),
  ).toBeVisible();
  await expect(page.locator('[data-cubie="0,1,0"] .cube-sticker')).toHaveAttribute(
    'data-colour',
    'white',
  );
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('afterlook.v2') ?? '{}'));
  expect(saved.settings.setupComplete).toBe(true);
  expect(saved.beginner.active).toBe(true);
  expect(saved.beginner.stepId).toBe('first-cross');
  expect(saved.beginner.cross.primary).toBe('white');
});

test('choosing "already solve one" offers the puzzle and method picker instead', async ({
  page,
}) => {
  await fresh(page);
  await page.locator('[data-choice="experienced"]').click();
  await expect(page.getByTestId('first-run-choose')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Training path' })).toBeVisible();
  await page.getByRole('button', { name: 'Start practising' }).click();
  await expect(page.getByTestId('first-run-choose')).toHaveCount(0);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('afterlook.v2') ?? '{}'));
  expect(saved.settings.setupComplete).toBe(true);
  expect(saved.beginner.active).toBe(false);
});

test('the picker can be backed out of to the first question', async ({ page }) => {
  await fresh(page);
  await page.locator('[data-choice="experienced"]').click();
  await expect(page.getByTestId('first-run-choose')).toBeVisible();
  await page.getByRole('button', { name: 'Back to the first question' }).click();
  await expect(page.getByTestId('first-run-question')).toBeVisible();
});

test('the question is asked once and never again after answering', async ({ page }) => {
  await fresh(page);
  await page.locator('[data-choice="beginner"]').click();
  await expect(page.getByTestId('first-run-question')).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId('first-run-question')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('First-layer cross');
});

test('an existing save is never interrupted by the question', async ({ page }) => {
  const data = createDefaultData();
  await page.addInitScript((saved) => {
    localStorage.setItem('afterlook.v2', JSON.stringify(saved));
  }, data);
  await page.goto('/');
  await expect(page.getByTestId('first-run-question')).toHaveCount(0);
});

test('a save written before this feature existed counts as already set up', async ({ page }) => {
  const data = createDefaultData() as unknown as Record<string, unknown>;
  const settings = { ...(data.settings as Record<string, unknown>) };
  delete settings.setupComplete;
  await page.addInitScript(
    (saved) => {
      localStorage.setItem('afterlook.v2', JSON.stringify(saved));
    },
    { ...data, settings },
  );
  await page.goto('/');
  await expect(page.getByTestId('first-run-question')).toHaveCount(0);
});
