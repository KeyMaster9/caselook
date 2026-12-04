import { expect, test, type Page } from '@playwright/test';
import { createDefaultData } from '../../src/lib/state';

async function openPractice(page: Page, theme: 'light' | 'dark' = 'dark') {
  const data = createDefaultData();
  data.settings.theme = theme;
  for (const [id, progress] of Object.entries(data.sets['333-cfop-oll'].cases))
    progress.selected = [21, 22, 23, 24, 25, 26].includes(Number(id));
  await page.addInitScript((saved) => {
    if (!localStorage.getItem('afterlook.v2'))
      localStorage.setItem('afterlook.v2', JSON.stringify(saved));
  }, data);
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toHaveAttribute(
    'aria-busy',
    'false',
    { timeout: 30000 },
  );
}

for (const theme of ['dark', 'light'] as const) {
  test(`${theme} mobile practice uses pills, a compact timer toggle and an unboxed centred scramble`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openPractice(page, theme);
    await expect(page.locator('.practice-card')).toHaveCount(0);
    await expect(page.locator('.scramble-heading')).toHaveCount(0);
    await expect(page.getByText(/OLL SCRAMBLE/)).not.toBeVisible();
    const stage = page.getByRole('region', { name: 'OLL practice', exact: true });
    await expect(stage).toHaveCSS('border-top-width', '0px');
    await expect(stage).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    const modes = page.getByRole('group', { name: 'Practice mode', exact: true });
    await expect(modes).toHaveCSS('border-top-width', '0px');
    await expect(modes).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(modes.getByRole('button', { name: 'Free practice', exact: true })).toHaveCSS(
      'border-radius',
      '999px',
    );
    const timer = page.getByRole('button', { name: 'Timer off', exact: true });
    const timerBox = (await timer.boundingBox())!;
    expect(timerBox.width).toBe(44);
    expect(timerBox.height).toBe(44);
    expect(await timer.innerText()).toBe('');
    const scramble = (await page.getByTestId('scramble').boundingBox())!;
    expect(Math.abs(scramble.x + scramble.width / 2 - 195)).toBeLessThan(1);
    const grip = (await page.locator('.scramble-meta').boundingBox())!;
    expect(grip.y).toBeGreaterThanOrEqual(scramble.y + scramble.height);
    expect(grip.y - scramble.y - scramble.height).toBeLessThan(20);
    const dock = (await page
      .getByRole('group', { name: 'Practice controls', exact: true })
      .boundingBox())!;
    const nav = (await page
      .getByRole('navigation', { name: 'Mobile navigation', exact: true })
      .boundingBox())!;
    expect(dock.y).toBeGreaterThan(844 * 0.65);
    expect(dock.y + dock.height).toBeLessThan(nav.y);
    await page.screenshot({
      path: `/tmp/opencode/caselook-open-practice-${theme}-mobile.png`,
      fullPage: false,
    });
    await page.getByRole('button', { name: 'Show cube', exact: true }).click();
    await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
    const openDock = (await page
      .getByRole('group', { name: 'Practice controls', exact: true })
      .boundingBox())!;
    expect(Math.abs(openDock.y - dock.y)).toBeLessThan(2);
    await expect(page.getByRole('region', { name: 'Cube orientation', exact: true })).toBeVisible();
    await expect(page.getByTestId('algorithm-answer')).toBeVisible();
    await page.screenshot({
      path: `/tmp/opencode/caselook-open-hints-${theme}-mobile.png`,
      fullPage: false,
    });
  });
}

test('bottom practice controls remain accessible on short phones, tablets and desktops', async ({
  page,
}) => {
  await openPractice(page);
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    const dock = (await page
      .getByRole('group', { name: 'Practice controls', exact: true })
      .boundingBox())!;
    const limit =
      width <= 760
        ? (await page
            .getByRole('navigation', { name: 'Mobile navigation', exact: true })
            .boundingBox())!.y
        : height;
    expect(dock.y).toBeGreaterThan(0);
    expect(dock.y + dock.height).toBeLessThan(limit);
    for (const name of ['Show cube', 'Show algorithm', 'Again', 'Next case']) {
      await expect(page.getByRole('button', { name: new RegExp(`^${name}`) })).toBeInViewport();
    }
  }
  await page.screenshot({
    path: '/tmp/opencode/caselook-open-practice-desktop.png',
    fullPage: false,
  });
});

test('timer and long hints still work with bottom controls and do not cover navigation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPractice(page);
  await page.getByRole('button', { name: 'Timer off', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Practice timer', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Show cube', exact: true }).click();
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  const dock = (await page
    .getByRole('group', { name: 'Practice controls', exact: true })
    .boundingBox())!;
  const nav = (await page
    .getByRole('navigation', { name: 'Mobile navigation', exact: true })
    .boundingBox())!;
  expect(dock.y + dock.height).toBeLessThan(nav.y);
  await expect(page.getByRole('button', { name: 'Hide cube', exact: true })).toBeInViewport();
  await expect(page.getByRole('button', { name: 'Hide algorithm', exact: true })).toBeInViewport();
  await page.getByRole('button', { name: 'Hide algorithm', exact: true }).click();
  await expect(page.getByTestId('algorithm-answer')).not.toBeVisible();
  await page.getByRole('button', { name: 'Timer on', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Practice timer', exact: true })).not.toBeVisible();
});
