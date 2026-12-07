import { expect, test, type Page } from '@playwright/test';
import { createDefaultData } from '../../src/lib/state';
import { getAlgorithmSet } from '../../src/training/catalog';
import { cubeOrientation } from '../../src/lib/colors';

async function seed(page: Page, url: string, selected = false) {
  const saved = createDefaultData();
  saved.sets['333-cfop-f2l'].cases[1].selected = selected;
  saved.activeSetId = selected ? '333-cfop-f2l' : '333-cfop-oll';
  saved.settings.randomAuf = false;
  await page.addInitScript((data) => {
    if (!localStorage.getItem('afterlook.v2'))
      localStorage.setItem('afterlook.v2', JSON.stringify(data));
  }, saved);
  await page.goto(url);
}

test('mobile F2L library offers ten choices, saves a preference, and uses it for practice', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page, '/#cases');
  await page.getByRole('button', { name: 'Configure puzzle and practice', exact: true }).click();
  await page.getByLabel('Algorithm set', { exact: true }).selectOption('333-cfop-f2l');
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.locator('.library-case')).toHaveCount(41);
  await expect(page.locator('.case-group')).toHaveCount(6);
  const libraryCubes = page.locator('.library-case [data-view="corner"]');
  await expect(libraryCubes).toHaveCount(41);
  for (const face of ['U', 'F', 'R']) {
    await expect(libraryCubes.first().locator(`[data-face="${face}"] rect`)).toHaveCount(9);
  }
  const { front, right } = cubeOrientation(createDefaultData().settings.lastLayerColor);
  for (const [face, colour, emptySlot] of [
    ['F', front, [5, 8]],
    ['R', right, [3, 6]],
  ] as const) {
    const stickers = libraryCubes.first().locator(`[data-face="${face}"] rect`);
    await expect(
      libraryCubes
        .first()
        .locator(`[data-face="${face}"] [data-solved-piece="true"].sticker--${colour}`),
    ).toHaveCount(3);
    for (const position of emptySlot) {
      await expect(stickers.nth(position)).toHaveClass('sticker sticker--muted');
    }
  }
  await expect(libraryCubes.first().locator('.diagram-f2l-slot')).toBeVisible();
  await page.getByRole('button', { name: 'Open F2L 1: Free pair', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'F2L 1', exact: true });
  await expect(dialog.locator('[data-view="corner"]')).toBeVisible();
  const choices = dialog.getByRole('group', { name: 'F2L algorithm choices' }).getByRole('button');
  const preferred = getAlgorithmSet('333-cfop-f2l').cases[0].variants![1].algorithm;
  await expect(choices).toHaveCount(10);
  await expect(choices.first()).toContainText('Suggested');
  await expect(choices.first()).toHaveAttribute('aria-pressed', 'true');
  await choices.nth(1).click();
  await expect(dialog.getByLabel('Preferred algorithm')).toHaveValue(preferred);
  await dialog.getByLabel('Include in my case set').check();
  await dialog.getByRole('button', { name: 'Save case', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Open F2L 1: Free pair', exact: true }).click();
  await expect(choices.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: 'Close dialog', exact: true }).click();
  await page
    .getByRole('navigation', { name: 'Mobile navigation' })
    .getByRole('link', { name: 'Practice', exact: true })
    .click();
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  await expect(page.getByTestId('algorithm-answer')).toContainText(preferred);
  await page.getByRole('button', { name: 'Show cube', exact: true }).click();
  await expect(page.locator('.practice-cube [data-view="corner"] rect')).toHaveCount(27);
  await expect(page.locator('.practice-cube .diagram-caption')).toContainText('CORNER VIEW');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('F2L accuracy reloads offline under a Pages subpath with the same scramble and diagram', async ({
  page,
  context,
}) => {
  await seed(page, 'http://127.0.0.1:4181/caselook/', true);
  await page.getByRole('button', { name: 'Accuracy practice', exact: true }).click();
  await page.getByRole('button', { name: 'Start accuracy session', exact: true }).click();
  const completed = page.getByRole('button', { name: 'Completed F2L', exact: true });
  await expect(completed).toBeEnabled({ timeout: 20000 });
  const scramble = await page.getByTestId('scramble').innerText();
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.reload();
  await expect(completed).toBeEnabled();
  await expect(page.getByTestId('scramble')).toHaveText(scramble);
  await page.getByRole('button', { name: 'Show cube', exact: true }).click();
  await expect(page.locator('.practice-cube [data-view="corner"]')).toBeVisible();
  await completed.click();
  await expect(page.getByTestId('accuracy-case-progress')).toHaveText('1/3 in a row');
});
