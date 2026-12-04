import { expect, test, type Page } from '@playwright/test';
import { createDefaultData } from '../../src/lib/state';
import { lastCrossCases, type LastCrossCaseId } from '../../src/training/lastLayer';
import type { BeginnerStepId } from '../../src/training/beginner';

const lastLayerSteps = ['last-cross', 'last-edges', 'last-corners', 'twist-corners'] as const;
type Step = (typeof lastLayerSteps)[number];

const regionNames: Record<Step, string> = {
  'last-cross': 'Animated last-layer cross lesson',
  'last-edges': 'Animated position last-layer edges lesson',
  'last-corners': 'Animated position last-layer corners lesson',
  'twist-corners': 'Animated twist last-layer corners lesson',
};

/** One page load per test: addInitScript stacks up, so a second goto would replay stale state. */
async function prepare(page: Page, step: BeginnerStepId, crossCase: LastCrossCaseId = 'dot') {
  const data = createDefaultData();
  data.beginner.active = true;
  data.beginner.stepId = step;
  data.beginner.lastLayer.crossCase = crossCase;
  data.beginner.cross.speed = 'normal';
  data.settings.theme = 'dark';
  await page.addInitScript((saved) => {
    localStorage.setItem('afterlook.v2', JSON.stringify(saved));
  }, data);
  await page.goto('/');
  await expect(
    page.getByRole('region', { name: regionNames[step as Step], exact: true }),
  ).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  return page.getByTestId(`${step}-playback`);
}

/** Seeks straight to the final position: deterministic, and this suite asserts end state. */
async function seekToEnd(playback: ReturnType<Page['getByTestId']>) {
  const chips = playback.locator('.cross-move-chip');
  const length = await chips.count();
  await chips.nth(length - 1).click();
  await expect(playback).toHaveAttribute('data-move-index', String(length));
  return length;
}

for (const step of lastLayerSteps) {
  test(`${step} is a real lesson, not an overview`, async ({ page }) => {
    const playback = await prepare(page, step);
    await expect(page.locator('.beginner-build-note')).toHaveCount(0);
    await expect(playback).toBeVisible();
    await expect(playback).toHaveAttribute('data-last-layer-below', '12');
  });
}

test('the last layer is held on top with the first layer underneath', async ({ page }) => {
  await prepare(page, 'last-cross');
  await expect(page.locator('[data-cubie="0,-1,0"] .cube-sticker')).toHaveAttribute(
    'data-colour',
    'white',
  );
  await expect(page.locator('[data-cubie="0,1,0"] .cube-sticker')).toHaveAttribute(
    'data-colour',
    'yellow',
  );
});

for (const entry of lastCrossCases) {
  const expected = entry.id === 'dot' ? 'l-shape' : entry.id === 'l-shape' ? 'bar' : 'cross';
  test(`the ${entry.id} case starts on its shape and becomes a ${expected}`, async ({ page }) => {
    const playback = await prepare(page, 'last-cross', entry.id);
    await expect(playback).toHaveAttribute('data-last-layer-shape', entry.id);
    await seekToEnd(playback);
    await expect(playback).toHaveAttribute('data-last-layer-shape', expected);
    await expect(playback).toHaveAttribute('data-last-layer-below', '12');
  });
}

test('the cross shapes can be chosen from the shapes dialog', async ({ page }) => {
  await prepare(page, 'last-cross');
  await page.getByRole('button', { name: 'Choose last-layer cross case', exact: true }).click();
  const modal = page.getByRole('dialog', {
    name: 'The three last-layer cross shapes',
    exact: true,
  });
  await expect(modal.locator('[data-technique-id]')).toHaveCount(3);
  await modal.locator('[data-technique-id="bar"]').click();
  await expect(modal).toHaveCount(0);
  await expect(page.getByTestId('last-cross-playback')).toHaveAttribute(
    'data-last-layer-shape',
    'bar',
  );
});

test('positioning edges keeps the cross and finishes the cube', async ({ page }) => {
  const playback = await prepare(page, 'last-edges');
  await seekToEnd(playback);
  await expect(playback).toHaveAttribute('data-last-layer-shape', 'cross');
  await expect(playback).toHaveAttribute('data-last-layer-edges-placed', '4');
  await expect(playback).toHaveAttribute('data-cube-solved', 'true');
});

test('positioning corners restores the layers underneath and leaves the edges alone', async ({
  page,
}) => {
  const playback = await prepare(page, 'last-corners');
  // The R and L turns lift lower-layer pieces mid-sequence; what matters is the finished position.
  await expect(playback).toHaveAttribute('data-last-layer-below', '12');
  await expect(playback).toHaveAttribute('data-last-layer-edges-placed', '4');
  await seekToEnd(playback);
  await expect(playback).toHaveAttribute('data-last-layer-below', '12');
  await expect(playback).toHaveAttribute('data-last-layer-edges-placed', '4');
  await expect(playback).toHaveAttribute('data-cube-solved', 'true');
});

test('twisting corners hands the lower layers back after each half', async ({ page }) => {
  const playback = await prepare(page, 'twist-corners');
  await expect(playback).toHaveAttribute('data-last-layer-below', '12');
  // The right-hand sequence is seven moves; its mirror finishes the job.
  await playback.locator('.cross-move-chip').nth(6).click();
  await expect(playback).toHaveAttribute('data-last-layer-below', '12');
  await expect(playback).toHaveAttribute('data-cube-solved', 'false');
  await seekToEnd(playback);
  await expect(playback).toHaveAttribute('data-last-layer-below', '12');
  await expect(playback).toHaveAttribute('data-cube-solved', 'true');
});

test('the edges lesson explains and animates the opposite-pair case', async ({ page }) => {
  await prepare(page, 'last-edges');
  await page.getByRole('button', { name: 'Try on cube', exact: true }).click();
  await page.getByRole('button', { name: 'Animate two opposite edges needing a swap' }).click();
  const opposite = page.getByTestId('last-edges-opposite-playback');
  await expect(opposite).toBeVisible();
  await expect(opposite).toHaveAttribute('data-last-layer-shape', 'cross');
  await expect(opposite).toHaveAttribute('data-last-layer-edges-placed', '2');
  await seekToEnd(opposite);
  // One run cannot finish an opposite pair; it only breaks it into a readable case.
  await expect(opposite).not.toHaveAttribute('data-last-layer-edges-placed', '4');
  await expect(opposite).toHaveAttribute('data-last-layer-shape', 'cross');
});

test('the corners lesson explains and animates the stuck case', async ({ page }) => {
  await prepare(page, 'last-corners');
  await page.getByRole('button', { name: 'Try on cube', exact: true }).click();
  await page.getByRole('button', { name: 'Animate a cube with no corner in place' }).click();
  const stuck = page.getByTestId('last-corners-stuck-playback');
  await expect(stuck).toBeVisible();
  await expect(stuck).toHaveAttribute('data-last-layer-corners-placed', '0');
  await seekToEnd(stuck);
  await expect(stuck).toHaveAttribute('data-last-layer-corners-placed', '1');
});

test('the cross lesson can animate the whole dot-to-cross journey', async ({ page }) => {
  await prepare(page, 'last-cross');
  await page.getByRole('button', { name: 'Try on cube', exact: true }).click();
  await page.getByRole('button', { name: 'Animate dot all the way to cross' }).click();
  const chain = page.getByTestId('last-cross-full-chain-playback');
  await expect(chain).toBeVisible();
  await expect(chain).toHaveAttribute('data-last-layer-shape', 'dot');
  await seekToEnd(chain);
  await expect(chain).toHaveAttribute('data-last-layer-shape', 'cross');
  await expect(chain).toHaveAttribute('data-cube-solved', 'true');
});

test('the lesson animates when played', async ({ page }) => {
  const playback = await prepare(page, 'last-edges');
  // Install only once the page has loaded: a frozen clock stalls the font-ready wait in prepare.
  await page.clock.install();
  await expect(playback).toHaveAttribute('data-move-index', '0');
  const length = await playback.locator('.cross-move-chip').count();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.clock.runFor(400);
  await expect(playback).toHaveAttribute('data-playing', 'true');
  for (let tick = 0; tick < length + 3; tick++) {
    await page.clock.runFor(1500);
    if ((await playback.getAttribute('data-move-index')) === String(length)) break;
  }
  await expect(playback).toHaveAttribute('data-move-index', String(length));
  await expect(playback).toHaveAttribute('data-cube-solved', 'true');
});

test('the last step offers Finish rather than a next step', async ({ page }) => {
  await prepare(page, 'twist-corners');
  await expect(page.getByRole('button', { name: 'Finish', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next step', exact: true })).toHaveCount(0);
});
