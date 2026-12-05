import { expect, test, type Page } from '@playwright/test';
import { createDefaultData } from '../../src/lib/state';

/** A layout where nothing is home: every edge still needs solving. */
const LAYOUT = {
  '0,1,1': { slot: 'DF', facing: 'F' },
  '1,1,0': { slot: 'FR', facing: 'R' },
  '0,1,-1': { slot: 'DB', facing: 'D' },
  '-1,1,0': { slot: 'BL', facing: 'L' },
} as const;

async function open(page: Page, placement: unknown = LAYOUT) {
  const data = createDefaultData();
  data.beginner.active = true;
  data.beginner.stepId = 'first-cross';
  data.beginner.cross.speed = 'normal';
  data.beginner.crossPlacement = placement as typeof data.beginner.crossPlacement;
  data.settings.theme = 'dark';
  // Only seed once: this runs on every navigation, so a reload must keep what the app saved.
  await page.addInitScript((s) => {
    if (!localStorage.getItem('afterlook.v2'))
      localStorage.setItem('afterlook.v2', JSON.stringify(s));
  }, data);
  await page.goto('/');
  await expect(
    page.getByRole('region', { name: 'Animated cross lesson', exact: true }),
  ).toBeVisible();
}

test('the main lesson is about your cube once you have described one', async ({ page }) => {
  await open(page);
  const banner = page.getByTestId('cross-own-banner');
  await expect(banner).toBeVisible();
  await expect(banner).toContainText('Your cube');
  await expect(banner).toContainText('4 edges left to do');
  // The player is driven by the layout, not the canned example.
  const playback = page.getByTestId('cross-playback');
  await expect(playback.locator('.cross-stage').nth(1)).toContainText(
    /Matching insertion|Adjacent insertion/,
  );
});

test('taking an answer moves the lesson on to the next edge', async ({ page }) => {
  await open(page);
  const banner = page.getByTestId('cross-own-banner');
  const first = await banner.innerText();
  await page.getByTestId('cross-take-answer').click();
  await expect(banner).not.toHaveText(first);
  await expect(banner).toContainText('3 edges left to do');
});

test('working through every edge finishes your cross', async ({ page }) => {
  await open(page);
  await expect(page.getByTestId('cross-own-banner')).toContainText('4 edges left to do');
  for (let round = 0; round < 4; round += 1) {
    const take = page.getByTestId('cross-take-answer');
    if ((await take.count()) === 0) break;
    await take.click();
  }
  await expect(page.getByTestId('cross-own-banner')).toContainText(
    'every edge you told me about is finished',
  );
});

test('your layout survives leaving the lesson and coming back', async ({ page }) => {
  await open(page);
  await expect(page.getByTestId('cross-own-banner')).toContainText('4 edges left to do');
  await page.getByTestId('cross-take-answer').click();
  await expect(page.getByTestId('cross-own-banner')).toContainText('3 edges left to do');
  await page.getByRole('button', { name: 'View all seven steps', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your first solve.');
  await page.getByRole('button', { name: 'First-layer cross', exact: false }).first().click();
  await expect(page.getByTestId('cross-own-banner')).toContainText('3 edges left to do');
  // And a full reload, because it is saved rather than held in the page.
  await page.reload();
  await expect(page.getByTestId('cross-own-banner')).toContainText('3 edges left to do');
});

test('clearing goes back to the worked examples', async ({ page }) => {
  await open(page);
  await page.getByTestId('cross-clear-own').click();
  await expect(page.getByTestId('cross-own-banner')).toHaveCount(0);
  await expect(page.getByTestId('cross-playback')).toBeVisible();
});

test('no layout means the lesson behaves exactly as it did', async ({ page }) => {
  await open(page, {});
  await expect(page.getByTestId('cross-own-banner')).toHaveCount(0);
  await expect(page.getByTestId('cross-playback')).toBeVisible();
});

test('a nonsense saved layout is dropped rather than breaking the app', async ({ page }) => {
  // Two edges in one slot cannot happen on a real cube.
  await open(page, { '0,1,1': { slot: 'DF', facing: 'F' }, '1,1,0': { slot: 'DF', facing: 'F' } });
  await expect(page.getByTestId('cross-playback')).toBeVisible();
});
