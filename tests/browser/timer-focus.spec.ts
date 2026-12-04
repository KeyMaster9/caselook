import { expect, test, type Page } from '@playwright/test';
import { createDefaultData } from '../../src/lib/state';

test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

async function prepare(page: Page, accuracy = false, randomState = false) {
  const data = createDefaultData();
  data.settings.timerEnabled = true;
  data.settings.scrambleStyle = randomState ? 'random-state' : 'quick';
  data.settings.theme = 'dark';
  for (const [id, progress] of Object.entries(data.sets['333-cfop-oll'].cases))
    progress.selected = id === '5';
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
  if (accuracy) {
    await page.getByRole('button', { name: 'Accuracy practice', exact: true }).click();
    await page.getByLabel('Successes per case', { exact: true }).fill('1');
    await page.getByRole('button', { name: 'Start accuracy session', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Completed OLL', exact: true })).toBeEnabled();
  }
  await page.clock.install();
}
async function start(page: Page) {
  await page.locator('h1').click();
  await page.keyboard.down('Space');
  await page.clock.runFor(350);
  await expect(page.locator('body')).toHaveAttribute('data-timer-focus', 'true');
  await page.keyboard.up('Space');
  await expect(page.locator('body')).toHaveAttribute('data-timer-focus', 'true');
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).toBeVisible();
}
async function saved(page: Page) {
  return page.evaluate(
    () => JSON.parse(localStorage.getItem('afterlook.v2')!).sets['333-cfop-oll'],
  );
}

test('running focus shows only the time, hiding the scramble, controls, hints and statistics', async ({
  page,
}) => {
  await prepare(page);
  await page.getByRole('button', { name: 'Show cube', exact: true }).click();
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  const scramble = await page.getByTestId('scramble').innerText();
  const solution = await page.getByTestId('algorithm-answer').innerText();
  await start(page);
  for (const selector of [
    '.sidebar',
    '.topbar',
    '.mobile-nav',
    '.practice-mode-toolbar',
    '.focused-practice-heading',
    '.scramble-meta',
    '.practice-hints',
    '.timer-heading',
    '.timer-saved-summary',
    '.timer-footer',
    '.practice-bottom-row',
    '.practice-control-dock',
    '.timer-recent',
  ]) {
    await expect(page.locator(selector)).not.toBeVisible();
  }
  await expect(page.getByTestId('timer-value')).toBeVisible();
  await expect(page.getByTestId('scramble')).not.toBeVisible();
  await expect(page.getByTestId('scramble')).toHaveText(scramble);
  await expect(page.getByRole('button', { name: 'Hide cube', exact: true })).not.toBeVisible();
  await expect(page.locator('.next-button')).toBeDisabled();
  await page.clock.runFor(1450);
  expect(Number(await page.getByTestId('timer-value').innerText())).toBeGreaterThanOrEqual(1.45);
  expect((await saved(page)).execution['5'].times).toHaveLength(0);
  await page.screenshot({ path: '/tmp/opencode/caselook-solve-focus-mobile.png', fullPage: false });
  await page.touchscreen.tap(8, 8);
  await expect(page.locator('body')).not.toHaveAttribute('data-timer-focus');
  await expect(page.getByTestId('scramble')).toHaveText(scramble);
  await expect(page.getByTestId('algorithm-answer')).toBeVisible();
  await expect(page.getByTestId('algorithm-answer')).toHaveText(solution);
  await expect(page.locator('.topbar')).toBeVisible();
  expect((await saved(page)).execution['5'].times).toHaveLength(1);
});

test('tapping any screen corner stops once without navigating, changing case or restarting', async ({
  page,
}) => {
  await prepare(page);
  const scramble = await page.getByTestId('scramble').innerText();
  for (const [index, [x, y]] of [
    [8, 8],
    [382, 8],
    [8, 834],
    [382, 834],
    [195, 40],
    [195, 380],
  ].entries()) {
    await start(page);
    await page.clock.runFor(1100);
    await page.touchscreen.tap(x, y);
    await expect(
      page.getByRole('button', { name: 'Hold to start timer', exact: true }),
    ).toBeVisible();
    await page.clock.runFor(500);
    await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).not.toBeVisible();
    await expect(page.getByTestId('scramble')).toHaveText(scramble);
    expect(new URL(page.url()).hash).toBe('');
    expect((await saved(page)).execution['5'].times).toHaveLength(index + 1);
    await expect(page.getByRole('dialog')).not.toBeVisible();
  }
});

test('a stop tap where controls were displayed never clicks through to a restored control', async ({
  page,
}) => {
  await prepare(page);
  const hint = (await page
    .getByRole('button', { name: 'Show algorithm', exact: true })
    .boundingBox())!;
  await start(page);
  await page.clock.runFor(1000);
  await page.touchscreen.tap(hint.x + hint.width / 2, hint.y + hint.height / 2);
  await expect(page.getByTestId('algorithm-answer')).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Show algorithm', exact: true })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  await expect(page.getByTestId('algorithm-answer')).toBeVisible();
  const scramble = await page.getByTestId('scramble').innerText();
  const next = (await page.getByRole('button', { name: /^Next case/ }).boundingBox())!;
  await start(page);
  await page.clock.runFor(1000);
  await page.touchscreen.tap(next.x + next.width / 2, next.y + next.height / 2);
  await expect(page.getByTestId('scramble')).toHaveText(scramble);
  await expect(page.getByTestId('algorithm-answer')).toBeVisible();
  expect((await saved(page)).execution['5'].times).toHaveLength(2);
  await page.getByRole('button', { name: /^Next case/ }).click();
  await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toHaveAttribute(
    'aria-busy',
    'false',
  );
  await expect(page.getByTestId('algorithm-answer')).not.toBeVisible();
});

test('touch release starts focus without a ghost stop and the next touch saves exactly one time', async ({
  page,
}) => {
  await prepare(page);
  const button = page.getByRole('button', { name: 'Hold to start timer', exact: true });
  await button.scrollIntoViewIfNeeded();
  const box = (await button.boundingBox())!;
  const client = await page.context().newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 }],
  });
  await page.clock.runFor(350);
  await expect(page.locator('body')).toHaveAttribute('data-timer-focus', 'true');
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('body')).toHaveAttribute('data-timer-focus', 'true');
  await page.clock.runFor(1230);
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).toBeVisible();
  expect((await saved(page)).execution['5'].times).toHaveLength(0);
  await page.touchscreen.tap(15, 800);
  await expect(page.locator('body')).not.toHaveAttribute('data-timer-focus');
  const after = await saved(page);
  expect(after.execution['5'].times).toHaveLength(1);
  expect(after.execution['5'].times[0].milliseconds).toBeGreaterThanOrEqual(1230);
});

test('accuracy stop taps preserve the pending time without submitting a result', async ({
  page,
}) => {
  await prepare(page, true);
  const result = (await page
    .getByRole('button', { name: 'Completed OLL', exact: true })
    .boundingBox())!;
  await start(page);
  await page.clock.runFor(900);
  await expect(page.getByRole('button', { name: 'Completed OLL', exact: true })).not.toBeVisible();
  await page.touchscreen.tap(result.x + result.width / 2, result.y + result.height / 2);
  let current = await saved(page);
  expect(current.accuracy.session.phase).toBe('attempt');
  expect(current.accuracy.session.pendingTime.milliseconds).toBeGreaterThanOrEqual(900);
  expect(current.accuracy.session.stats['5'].correct).toBe(0);
  expect(current.execution['5'].times).toHaveLength(0);
  await page.getByRole('button', { name: 'Completed OLL', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Every case cleared.', exact: true }),
  ).toBeVisible();
  current = await saved(page);
  expect(current.execution['5'].times).toHaveLength(1);
  expect(current.accuracy.session.stats['5'].correct).toBe(1);
});

test('keyboard shortcuts cannot reveal hidden content mid-solve, Enter stops and Escape cancels', async ({
  page,
}) => {
  await prepare(page);
  await start(page);
  await page.clock.runFor(900);
  for (const key of ['c', 'n', 'r']) await page.keyboard.press(key);
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Show cube', exact: true })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await expect(page.getByRole('button', { name: 'Show algorithm', exact: true })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  expect((await saved(page)).execution['5'].times).toHaveLength(1);
  await start(page);
  await page.clock.runFor(900);
  await page.keyboard.press('Escape');
  await expect(page.locator('body')).not.toHaveAttribute('data-timer-focus');
  await expect(page.getByTestId('timer-value')).toHaveText('0.00');
  expect((await saved(page)).execution['5'].times).toHaveLength(1);
});

test('focus keeps original timer and scramble positions across screen sizes and cleans up on navigation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await prepare(page, false, true);
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [844, 390],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.locator('h1').click();
    const beforeScramble = (await page.getByTestId('scramble').boundingBox())!;
    const beforeTime = (await page.getByTestId('timer-value').boundingBox())!;
    await start(page);
    await expect(
      page.getByRole('group', { name: 'Practice controls', exact: true }),
    ).not.toBeVisible();
    const scramble = await page.getByTestId('scramble').evaluate((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x, y, width, height };
    });
    const time = (await page.getByTestId('timer-value').boundingBox())!;
    expect(scramble).toEqual(beforeScramble);
    expect(time).toEqual(beforeTime);
    expect(scramble.y + scramble.height).toBeLessThan(time.y);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    if (width !== 1440) {
      await page.keyboard.press('Space');
      await expect(page.locator('body')).not.toHaveAttribute('data-timer-focus');
    }
  }
  await page.screenshot({
    path: '/tmp/opencode/caselook-solve-focus-desktop.png',
    fullPage: false,
  });
  const completed = (await saved(page)).execution['5'].times.length;
  await page.evaluate(() => {
    window.location.hash = 'cases';
  });
  await expect(page.locator('body')).not.toHaveAttribute('data-timer-focus');
  expect(await page.evaluate(() => document.documentElement.style.overflow)).not.toBe('hidden');
  await expect(
    page.getByRole('button', { name: 'Remove OLL 5 from case set', exact: true }),
  ).toBeVisible();
  expect((await saved(page)).execution['5'].times).toHaveLength(completed);
});

test('focused timer keyboard holds do not stop on their starting key release', async ({ page }) => {
  await prepare(page);
  await page.getByRole('button', { name: 'Hold to start timer', exact: true }).focus();
  await page.keyboard.down('Enter');
  await page.clock.runFor(350);
  await page.keyboard.up('Enter');
  await expect(page.locator('body')).toHaveAttribute('data-timer-focus', 'true');
  await page.clock.runFor(1000);
  await page.keyboard.press('Enter');
  await expect(page.locator('body')).not.toHaveAttribute('data-timer-focus');
  await page.clock.runFor(350);
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).not.toBeVisible();
  expect((await saved(page)).execution['5'].times).toHaveLength(1);
});

test('stopping restores the scrolled practice layout without a jump', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await prepare(page);
  await page.getByRole('button', { name: 'Show cube', exact: true }).click();
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  const button = page.getByRole('button', { name: 'Hold to start timer', exact: true });
  await button.evaluate((element) =>
    element.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  const box = (await button.boundingBox())!;
  const previousScroll = await page.evaluate(() => window.scrollY);
  expect(previousScroll).toBeGreaterThan(0);
  const client = await page.context().newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 }],
  });
  await page.clock.runFor(350);
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(page.locator('body')).toHaveAttribute('data-timer-focus', 'true');
  await page.clock.runFor(1000);
  await page.touchscreen.tap(10, 10);
  await expect(page.locator('body')).not.toHaveAttribute('data-timer-focus');
  expect(await page.evaluate(() => window.scrollY)).toBe(previousScroll);
});
