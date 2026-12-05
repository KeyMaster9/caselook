import { expect, test, type Page } from '@playwright/test';
import { createDefaultData } from '../../src/lib/state';

async function openHelper(page: Page) {
  const data = createDefaultData();
  data.beginner.active = true;
  data.beginner.stepId = 'first-cross';
  data.beginner.cross.speed = 'normal';
  data.settings.theme = 'dark';
  await page.addInitScript((saved) => {
    localStorage.setItem('afterlook.v2', JSON.stringify(saved));
  }, data);
  await page.goto('/');
  await expect(
    page.getByRole('region', { name: 'Animated cross lesson', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Help with my piece', exact: true }).click();
  await expect(page.getByTestId('cross-helper')).toBeVisible();
  return page.getByTestId('cross-helper');
}

test('the cross lesson offers help without digging through the lessons menu', async ({ page }) => {
  const helper = await openHelper(page);
  await expect(page.getByRole('dialog', { name: 'Where is your piece?' })).toBeVisible();
  // Twelve slots to choose from, and nothing computed until a choice is made.
  await expect(helper.locator('[data-slot]')).toHaveCount(12);
  await expect(page.getByTestId('cross-helper-answer')).toHaveCount(0);
});

test('solves the flipped-in-place case that a learner could not find before', async ({ page }) => {
  const helper = await openHelper(page);
  // Dad's case: the edge is in its slot, but the cross colour faces front instead of up.
  await helper.locator('[data-slot="UF"]').click();
  await helper.locator('[data-facing="F"]').click();
  const answer = page.getByTestId('cross-helper-answer');
  await expect(answer).toBeVisible();
  await expect(answer.locator('code')).not.toBeEmpty();
  await expect(page.getByTestId('cross-helper-playback')).toBeVisible();
});

test('recognises an edge that is already finished', async ({ page }) => {
  const helper = await openHelper(page);
  await helper.locator('[data-slot="UF"]').click();
  await helper.locator('[data-facing="U"]').click();
  await expect(page.getByTestId('cross-helper-answer')).toContainText('already finished');
  await expect(page.getByTestId('cross-helper-playback')).toHaveCount(0);
});

test('protects the edges the learner says are done, and the answer really solves theirs', async ({
  page,
}) => {
  const helper = await openHelper(page);
  for (const id of ['1,1,0', '0,1,-1', '-1,1,0'])
    await helper.locator(`[data-edge-id="${id}"]`).click();
  await helper.locator('[data-slot="BL"]').click();
  await helper.locator('[data-facing="B"]').click();
  const playback = page.getByTestId('cross-helper-playback');
  await expect(playback).toBeVisible();
  // Step to the end: the target edge is solved and the other three are back where they were.
  const chips = playback.locator('.cross-move-chip');
  const length = await chips.count();
  expect(length).toBeGreaterThan(0);
  await chips.nth(length - 1).click();
  await expect(playback).toHaveAttribute('data-move-index', String(length));
  await expect(playback).toHaveAttribute('data-target-solved', 'true');
  await expect(playback).toHaveAttribute('data-cross-complete', 'true');
});

test('explains when a ticked edge cannot really be finished', async ({ page }) => {
  const helper = await openHelper(page);
  await helper.locator('[data-edge-id="1,1,0"]').click();
  // The target is sitting in the right-hand cross slot, so that edge has been pushed out.
  await helper.locator('[data-slot="UR"]').click();
  await helper.locator('[data-facing="U"]').click();
  await expect(page.getByTestId('cross-helper-answer')).toContainText('pushed out');
});

test('finds a shorter answer when nothing else is finished yet', async ({ page }) => {
  const helper = await openHelper(page);
  await helper.locator('[data-slot="DR"]').click();
  await helper.locator('[data-facing="D"]').click();
  const free = await page.getByTestId('cross-helper-answer').locator('code').innerText();
  for (const id of ['1,1,0', '0,1,-1', '-1,1,0'])
    await helper.locator(`[data-edge-id="${id}"]`).click();
  const careful = await page.getByTestId('cross-helper-answer').locator('code').innerText();
  expect(free.split(' ').length).toBeLessThanOrEqual(careful.split(' ').length);
});
