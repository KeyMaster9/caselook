import { expect, test, type Page, type Locator } from '@playwright/test';
import { createDefaultData } from '../../src/lib/state';

/**
 * Only slots on the front face are tapped. In 3D a cubie further back can have its projected
 * centre covered by one in front, so tapping it would quietly land somewhere else.
 */
const FRONT_RING = {
  UF: '0,1,1',
  FR: '1,0,1',
  DF: '0,-1,1',
  FL: '-1,0,1',
} as const;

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
  const helper = page.getByTestId('cross-helper');
  await expect(helper).toBeVisible();
  return helper;
}

/** Pointer down and up in one spot is a tap; moving in between is a camera drag. */
async function tapSlot(page: Page, position: string) {
  const box = (await page
    .locator(`.cross-helper-cube [data-position="${position}"]`)
    .first()
    .boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.up();
}

async function hold(helper: Locator, id: string) {
  await helper.locator(`[data-piece="${id}"]`).click();
}

/**
 * Lays all four edges around the front face, which is the part always facing the camera. The
 * assignment is shifted so that none of them starts in its own home slot already solved.
 */
async function layOutFrontRing(page: Page, helper: Locator) {
  const ids = ['1,1,0', '0,1,-1', '-1,1,0', '0,1,1'];
  const slots = [FRONT_RING.UF, FRONT_RING.FR, FRONT_RING.DF, FRONT_RING.FL];
  for (let index = 0; index < ids.length; index += 1) {
    await hold(helper, ids[index]);
    await tapSlot(page, slots[index]);
  }
  await expect(helper).toHaveAttribute('data-ready', 'true');
}

test('starts with nothing placed and a cube to tap', async ({ page }) => {
  const helper = await openHelper(page);
  await expect(page.getByRole('dialog', { name: 'Lay out your cross' })).toBeVisible();
  await expect(helper).toHaveAttribute('data-ready', 'false');
  await expect(helper.locator('[data-piece]')).toHaveCount(4);
  await expect(helper.locator('[data-piece][data-placed]')).toHaveCount(0);
  // Nothing to solve until the whole layout has been described.
  await expect(helper.locator('[data-solve]')).toHaveCount(0);
});

test('places an edge where it is tapped and flips it when tapped again', async ({ page }) => {
  const helper = await openHelper(page);
  await hold(helper, '0,1,1');
  await tapSlot(page, FRONT_RING.FR);
  const piece = helper.locator('[data-piece="0,1,1"]');
  await expect(piece).toHaveAttribute('data-placed', 'true');
  const placed = await piece.innerText();
  // Tapping an occupied slot flips which way the cross colour points, without moving it.
  await tapSlot(page, FRONT_RING.FR);
  await expect(piece).not.toHaveText(placed);
  await expect(piece).toHaveAttribute('data-placed', 'true');
});

test('offers every unsolved edge once the layout is complete', async ({ page }) => {
  const helper = await openHelper(page);
  await layOutFrontRing(page, helper);
  await expect(helper.locator('[data-piece][data-placed]')).toHaveCount(4);
  await expect(helper.locator('[data-solve]')).toHaveCount(4);
});

test('an answer really solves the edge it was asked about', async ({ page }) => {
  const helper = await openHelper(page);
  await layOutFrontRing(page, helper);
  await helper.locator('[data-solve]').first().click();
  const playback = page.getByTestId('cross-helper-playback');
  await expect(playback).toBeVisible();
  const chips = playback.locator('.cross-move-chip');
  const length = await chips.count();
  expect(length).toBeGreaterThan(0);
  await chips.nth(length - 1).click();
  await expect(playback).toHaveAttribute('data-target-solved', 'true');
});

test('works through all four edges and finishes the cross', async ({ page }) => {
  const helper = await openHelper(page);
  await layOutFrontRing(page, helper);
  for (let round = 0; round < 4; round += 1) {
    const pending = helper.locator('[data-solve]');
    if ((await pending.count()) === 0) break;
    await pending.first().click();
    await expect(page.getByTestId('cross-helper-answer')).toBeVisible();
    await page.getByRole('button', { name: 'Done — next edge' }).click();
  }
  await expect(page.getByTestId('cross-helper-finished')).toBeVisible();
  await expect(helper.locator('[data-solve]')).toHaveCount(0);
});

test('start again clears the layout', async ({ page }) => {
  const helper = await openHelper(page);
  await hold(helper, '0,1,1');
  await tapSlot(page, FRONT_RING.DF);
  await expect(helper.locator('[data-piece][data-placed]')).toHaveCount(1);
  await helper.getByTestId('cross-helper-reset').click();
  await expect(helper.locator('[data-piece][data-placed]')).toHaveCount(0);
  await expect(helper).toHaveAttribute('data-ready', 'false');
});

test('dragging the cube looks around instead of placing a piece', async ({ page }) => {
  const helper = await openHelper(page);
  await hold(helper, '0,1,1');
  const box = (await page
    .locator(`.cross-helper-cube [data-position="${FRONT_RING.UF}"]`)
    .first()
    .boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(helper.locator('[data-piece][data-placed]')).toHaveCount(0);
});

test('says how many are still to place instead of showing nothing', async ({ page }) => {
  const helper = await openHelper(page);
  const progress = page.getByTestId('cross-helper-progress');
  await expect(progress).toContainText('0 of 4 placed');
  await hold(helper, '0,1,1');
  await tapSlot(page, FRONT_RING.DF);
  await expect(progress).toContainText('1 of 4 placed');
  await hold(helper, '1,1,0');
  await tapSlot(page, FRONT_RING.FR);
  await hold(helper, '0,1,-1');
  await tapSlot(page, FRONT_RING.FL);
  // One left: it should name the edge that is missing rather than list everything.
  await expect(progress).toContainText('3 of 4 placed');
  await expect(progress).toContainText('Put the');
  await hold(helper, '-1,1,0');
  await tapSlot(page, FRONT_RING.UF);
  await expect(page.getByTestId('cross-helper-progress')).toHaveCount(0);
});

test('shows an answer the moment the layout is complete, without asking', async ({ page }) => {
  const helper = await openHelper(page);
  await layOutFrontRing(page, helper);
  // No edge was chosen, yet the first one still to do is already worked out.
  const answer = page.getByTestId('cross-helper-answer');
  await expect(answer).toBeVisible();
  await expect(answer.locator('code').first()).not.toBeEmpty();
});

test('the answer names the insertion the lesson teaches', async ({ page }) => {
  const helper = await openHelper(page);
  await layOutFrontRing(page, helper);
  const stages = page.getByTestId('cross-helper-answer').locator('.cross-stage');
  await expect(stages).toHaveCount(2);
  await expect(stages.nth(1)).toContainText(/Matching insertion|Adjacent insertion/);
});

test('keeps the layout when the helper is closed and reopened', async ({ page }) => {
  const helper = await openHelper(page);
  await hold(helper, '0,1,1');
  await tapSlot(page, FRONT_RING.DF);
  await expect(helper.locator('[data-piece][data-placed]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Back to lesson', exact: true }).click();
  await expect(page.getByTestId('cross-helper')).toHaveCount(0);
  await page.getByRole('button', { name: 'Help with my piece', exact: true }).click();
  await expect(page.getByTestId('cross-helper').locator('[data-piece][data-placed]')).toHaveCount(
    1,
  );
});
