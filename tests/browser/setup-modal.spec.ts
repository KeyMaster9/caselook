import { expect, test, type Page } from '@playwright/test';
import { createDefaultData } from '../../src/lib/state';

/**
 * This suite exercises someone who has already been set up. The first-run question that a brand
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
  const dialog = page.getByRole('dialog', { name: 'Practice setup', exact: true });
  await expect(dialog).toBeVisible();
  return dialog;
}

test('practice setup is centred with space on every side and keeps close and Done visible', async ({
  page,
}) => {
  await page.goto('/');
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [320, 480],
    [600, 400],
    [844, 390],
    [768, 1024],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    const dialog = await openSetup(page);
    const box = (await dialog.boundingBox())!;
    expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(1);
    expect(Math.abs(box.y + box.height / 2 - height / 2)).toBeLessThan(1);
    expect(box.x).toBeGreaterThanOrEqual(16);
    expect(box.y).toBeGreaterThanOrEqual(19);
    expect(width - box.x - box.width).toBeGreaterThanOrEqual(16);
    expect(height - box.y - box.height).toBeGreaterThanOrEqual(19);
    await expect(dialog).toHaveCSS('border-radius', '13px');
    for (const name of ['Close dialog', 'Done']) {
      const button = dialog.getByRole('button', { name, exact: true });
      await expect(button).toBeInViewport({ ratio: 1 });
      const bounds = (await button.boundingBox())!;
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
      expect(bounds.y + bounds.height).toBeLessThanOrEqual(height);
    }
    const sizes = await dialog.evaluate((element) => ({
      scroll: element.scrollWidth,
      client: element.clientWidth,
    }));
    expect(sizes.scroll).toBe(sizes.client);
    await dialog.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(dialog).not.toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Configure puzzle and practice', exact: true }),
    ).toBeFocused();
  }
});

test('short phone setup scrolls its body without moving the close button or footer', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto('/');
  const dialog = await openSetup(page);
  const close = (await dialog
    .getByRole('button', { name: 'Close dialog', exact: true })
    .boundingBox())!;
  const done = (await dialog.getByRole('button', { name: 'Done', exact: true }).boundingBox())!;
  const body = dialog.locator('.modal-body');
  expect(await body.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
  const pageScroll = await page.evaluate(() => window.scrollY);
  await body.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  expect(await body.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  expect(
    (await dialog.getByRole('button', { name: 'Close dialog', exact: true }).boundingBox())!.y,
  ).toBe(close.y);
  expect((await dialog.getByRole('button', { name: 'Done', exact: true }).boundingBox())!.y).toBe(
    done.y,
  );
  expect(await page.evaluate(() => window.scrollY)).toBe(pageScroll);
  await expect(dialog.getByRole('button', { name: 'Choose cases', exact: true })).toBeInViewport({
    ratio: 1,
  });
  await page.screenshot({
    path: '/tmp/opencode/caselook-setup-fixed-small-phone.png',
    fullPage: false,
  });
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');
});

test('setup retains path and timer controls and both navigation actions work on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const dialog = await openSetup(page);
  await page.screenshot({ path: '/tmp/opencode/caselook-setup-fixed-mobile.png', fullPage: false });
  await dialog.getByLabel('Algorithm set', { exact: true }).selectOption('333-cfop-pll');
  await dialog
    .getByRole('checkbox', { name: 'Practice timer · hold to start', exact: true })
    .check();
  await dialog.getByRole('button', { name: 'Choose cases', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Add PLL T to case set', exact: true }),
  ).toBeVisible();
  await openSetup(page);
  await expect(dialog.getByLabel('Algorithm set', { exact: true })).toHaveValue('333-cfop-pll');
  await expect(
    dialog.getByRole('checkbox', { name: 'Practice timer · hold to start', exact: true }),
  ).toBeChecked();
  await dialog.getByRole('button', { name: 'More settings', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your kind of practice.' })).toBeVisible();
});

test('setup closes with Escape, close button and backdrop but not with inside clicks', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Configure puzzle and practice', exact: true });
  let dialog = await openSetup(page);
  await dialog.getByRole('heading', { name: 'Practice setup', exact: true }).click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  dialog = await openSetup(page);
  await dialog.getByRole('button', { name: 'Close dialog', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  dialog = await openSetup(page);
  await page.mouse.click(195, 15);
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
});
