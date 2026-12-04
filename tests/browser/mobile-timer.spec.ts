import { expect, test, type Page } from '@playwright/test';
import { createDefaultData } from '../../src/lib/state';

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

async function prepare(page: Page) {
  const data = createDefaultData();
  data.settings.scrambleStyle = 'quick';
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
  const toggle = page.getByRole('button', { name: 'Timer off', exact: true });
  const box = await toggle.boundingBox();
  expect(box!.y).toBeLessThan(160);
  expect(box!.height).toBeGreaterThanOrEqual(44);
  await toggle.tap();
  await expect(page.getByRole('region', { name: 'Practice timer', exact: true })).toBeVisible();
}

async function touchTimer(page: Page) {
  const button = page.locator('.timer-display');
  await button.scrollIntoViewIfNeeded();
  const box = (await button.boundingBox())!;
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 };
  const client = await page.context().newCDPSession(page);
  return {
    button,
    box,
    point,
    down: () =>
      client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] }),
    up: () => client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }),
    cancel: () => client.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }),
    move: (x: number, y: number) =>
      client.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ ...point, x, y }],
      }),
  };
}

test('mobile execution timer is visible from the top toolbar and remembers its preference', async ({
  page,
}) => {
  await prepare(page);
  await expect(page.getByRole('button', { name: 'Timer on', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.reload();
  await expect(page.getByRole('region', { name: 'Practice timer', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Accuracy practice', exact: true }).tap();
  await expect(page.getByRole('button', { name: 'Timer on', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Start accuracy session', exact: true }).tap();
  await expect(page.getByRole('region', { name: 'Practice timer', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Timer on', exact: true }).tap();
  await expect(page.getByRole('region', { name: 'Practice timer', exact: true })).not.toBeVisible();
});

test('real touch holds require release to start and a tap stops without a ghost restart', async ({
  page,
}) => {
  await prepare(page);
  await page.clock.install();
  const touch = await touchTimer(page);
  expect(touch.box.height).toBeGreaterThanOrEqual(116);
  await touch.down();
  await page.clock.runFor(100);
  await touch.up();
  await expect(
    page.getByRole('button', { name: 'Hold to start timer', exact: true }),
  ).toBeVisible();
  await expect(page.getByTestId('timer-value')).toHaveText('0.00');
  await touch.down();
  await page.clock.runFor(350);
  await expect(
    page
      .getByRole('region', { name: 'Practice timer' })
      .getByRole('status', { includeHidden: true }),
  ).toHaveText('Release to start');
  await expect(page.getByTestId('timer-value')).toHaveText('0.00');
  await touch.up();
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).toBeVisible();
  await page.clock.runFor(1200);
  await touch.down();
  await touch.up();
  await expect(
    page.getByRole('button', { name: 'Hold to start timer', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('list', { name: 'Recent times' }).getByRole('listitem')).toHaveCount(
    1,
  );
  await page.clock.runFor(500);
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).not.toBeVisible();
});

test('long pressing timer digits cannot select text or open a menu, and does not disable copying elsewhere', async ({
  page,
}) => {
  await prepare(page);
  const touch = await touchTimer(page);
  await expect(touch.button).toHaveCSS('touch-action', 'none');
  await expect(page.getByTestId('timer-value')).toHaveCSS('user-select', 'none');
  await expect(page.locator('.timer-instruction')).toHaveCSS('user-select', 'none');
  await touch.down();
  await expect(
    page
      .getByRole('region', { name: 'Practice timer' })
      .getByRole('status', { includeHidden: true }),
  ).toHaveText('Release to start');
  // Keep a genuine touch held long enough for the browser's normal long-press gesture.
  await page.waitForTimeout(650);
  expect(await page.evaluate(() => window.getSelection()?.toString())).toBe('');
  const blocked = await page.getByTestId('timer-value').evaluate((element) => {
    return !element.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, cancelable: true }),
    );
  });
  expect(blocked).toBe(true);
  await expect(page.getByTestId('timer-value')).toHaveText('0.00');
  await touch.up();
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Stop timer', exact: true }).tap();
  await expect(page.getByTestId('scramble')).not.toHaveCSS('user-select', 'none');
  expect(
    await page
      .getByTestId('scramble')
      .evaluate((element) =>
        element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })),
      ),
  ).toBe(true);
  await expect(page.getByRole('button', { name: 'Copy scramble', exact: true })).toBeEnabled();
  await page.screenshot({
    path: '/tmp/opencode/caselook-mobile-execution-timer.png',
    fullPage: true,
  });
});

test('holding and moving inside the timer does not scroll the page', async ({ page }) => {
  await prepare(page);
  await page.clock.install();
  const touch = await touchTimer(page);
  const scroll = await page.evaluate(() => window.scrollY);
  await touch.down();
  await touch.move(touch.point.x, touch.point.y - 25);
  await page.clock.runFor(350);
  expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
  await touch.up();
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).toBeVisible();
});

test('cancelled touches, sliding off and losing focus never start a solve, and a fresh hold still works', async ({
  page,
}) => {
  await prepare(page);
  await page.clock.install();
  const touch = await touchTimer(page);
  await touch.down();
  await page.clock.runFor(350);
  await touch.cancel();
  await expect(page.getByRole('region', { name: 'Practice timer' }).getByRole('status')).toHaveText(
    'Hold to get ready',
  );
  await touch.down();
  await page.clock.runFor(350);
  await touch.move(touch.point.x, touch.box.y - 30);
  await touch.up();
  await expect(
    page.getByRole('button', { name: 'Hold to start timer', exact: true }),
  ).toBeVisible();
  await touch.down();
  await page.clock.runFor(350);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await touch.up();
  await expect(
    page.getByRole('button', { name: 'Hold to start timer', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('list', { name: 'Recent times' })).not.toBeVisible();
  await touch.down();
  await page.clock.runFor(350);
  await touch.up();
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).toBeVisible();
});

test('a secondary pointer cannot release or cancel the finger that is holding the timer', async ({
  page,
}) => {
  await prepare(page);
  await page.clock.install();
  const touch = await touchTimer(page);
  await touch.down();
  await page.clock.runFor(350);
  for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'lostpointercapture']) {
    await touch.button.dispatchEvent(type, {
      pointerId: 999,
      pointerType: 'touch',
      isPrimary: false,
      button: 0,
    });
  }
  await expect(page.getByRole('region', { name: 'Practice timer' }).getByRole('status')).toHaveText(
    'Release to start',
  );
  await touch.up();
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).toBeVisible();
});

test('mobile accuracy uses the same touch timer while result reporting remains separate', async ({
  page,
}) => {
  await prepare(page);
  await page.getByRole('button', { name: 'Accuracy practice', exact: true }).tap();
  await page.getByRole('button', { name: 'Start accuracy session', exact: true }).tap();
  await expect(page.getByRole('button', { name: 'Completed OLL', exact: true })).toBeEnabled();
  await page.clock.install();
  const touch = await touchTimer(page);
  await touch.down();
  await page.clock.runFor(350);
  await touch.up();
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).toBeVisible();
  await page.clock.runFor(1200);
  await page.getByRole('button', { name: 'Stop timer', exact: true }).tap();
  const before = await page.evaluate(
    () => JSON.parse(localStorage.getItem('afterlook.v2')!).sets['333-cfop-oll'].accuracy.session,
  );
  expect(
    Object.values(before.stats).every((stats) => (stats as { correct: number }).correct === 0),
  ).toBe(true);
  await page.getByRole('button', { name: 'Completed OLL', exact: true }).tap();
  await expect(page.getByRole('region', { name: 'OLL accuracy practice' })).toHaveAttribute(
    'aria-busy',
    'false',
  );
  const after = await page.evaluate(
    () => JSON.parse(localStorage.getItem('afterlook.v2')!).sets['333-cfop-oll'].accuracy.session,
  );
  expect(after.stats[String(before.currentCaseId)].correct).toBe(1);
});
