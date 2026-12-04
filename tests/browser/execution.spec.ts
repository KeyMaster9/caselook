import { expect, test, type Page } from '@playwright/test';
import { createDefaultData } from '../../src/lib/state';
import { executionAlgorithmKey, type ExecutionTime } from '../../src/lib/execution';

async function prepare(page: Page, milliseconds: number[] = []) {
  const data = createDefaultData();
  data.settings.timerEnabled = true;
  data.settings.scrambleStyle = 'quick';
  data.settings.theme = 'light';
  for (const [id, progress] of Object.entries(data.sets['333-cfop-oll'].cases))
    progress.selected = id === '5';
  const algorithm = data.sets['333-cfop-oll'].cases[5].algorithm;
  data.sets['333-cfop-oll'].execution[5].times = milliseconds.map((ms, index): ExecutionTime => ({
    id: `seed-${index}`,
    recordedAt: Date.now() + index,
    milliseconds: ms,
    algorithm,
    solution: algorithm,
    mode: 'free',
    outcome: 'success',
  }));
  await page.addInitScript((saved) => {
    if (!localStorage.getItem('afterlook.v2'))
      localStorage.setItem('afterlook.v2', JSON.stringify(saved));
  }, data);
  await page.goto('/');
  await ready(page);
}
async function ready(page: Page) {
  await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toHaveAttribute(
    'aria-busy',
    'false',
    { timeout: 30000 },
  );
}
async function stored(page: Page) {
  return page.evaluate(
    () => JSON.parse(localStorage.getItem('afterlook.v2')!).sets['333-cfop-oll'],
  );
}
async function run(page: Page, milliseconds: number, stop = true) {
  await page.locator('h1').click();
  await page.keyboard.down('Space');
  await page.clock.runFor(350);
  await page.keyboard.up('Space');
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).toBeVisible();
  await page.clock.runFor(milliseconds);
  if (stop) await page.keyboard.press('Space');
}
async function openCase(page: Page) {
  await page.getByRole('link', { name: 'Case library 57', exact: true }).click();
  await page.getByRole('button', { name: 'Open OLL 5: Square', exact: true }).click();
}

test('stopped executions persist per algorithm, show means and a trend, and survive reload', async ({
  page,
}) => {
  await prepare(page);
  await page.clock.install();
  const before = (await stored(page)).cases;
  for (const milliseconds of [1600, 1400, 1200, 1000, 800, 700, 600]) {
    await run(page, milliseconds);
    await page.getByRole('button', { name: /^Again/ }).click();
    await ready(page);
  }
  const saved = await stored(page);
  expect(saved.execution['5'].times).toHaveLength(7);
  expect(saved.cases).toEqual(before);
  await expect(page.getByRole('group', { name: 'Saved execution statistics' })).toContainText(
    '7 saved',
  );
  await page.reload();
  await ready(page);
  expect((await stored(page)).execution['5'].times).toEqual(saved.execution['5'].times);
});

test('case details show PB, averages, goal progress and an accessible chart', async ({ page }) => {
  await prepare(page, [1600, 1400, 1200, 1000, 800, 700, 600]);
  await page.getByRole('button', { name: 'Execution history', exact: true }).click();
  const history = page.getByRole('region', { name: 'OLL 5 execution history', exact: true });
  await expect(history).toContainText('1.04 s');
  await expect(history).toContainText('0.60 s');
  await expect(history).toContainText('0.86 s');
  await expect(history.locator('.execution-stat-ao12')).toContainText('—');
  await expect(history.locator('.execution-stat-ao12')).toContainText('7/12 successful timings');
  await expect(history).toContainText('At goal:');
  await expect(
    history.getByRole('img', { name: /execution trend: latest 7 successful times/ }),
  ).toBeVisible();
  await expect(history.locator('.execution-trend-line')).toHaveCount(1);
  await history.getByLabel('Execution target in seconds', { exact: true }).fill('0.8');
  await history.getByRole('button', { name: 'Save target', exact: true }).click();
  await expect(history.getByRole('status')).toHaveText('Target saved');
  await expect(history).toContainText('Keep practising:');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.reload();
  expect((await stored(page)).execution['5'].targetMs).toBe(800);
  expect((await stored(page)).execution['5'].times).toHaveLength(7);
});

test('mistakes and excluded recordings do not improve execution statistics and corrections persist', async ({
  page,
}) => {
  await prepare(page, [900, 700, 500]);
  await openCase(page);
  const history = page.getByRole('region', { name: 'OLL 5 execution history', exact: true });
  await history.getByText('Recorded times (3)', { exact: true }).click();
  await history
    .getByRole('button', { name: 'Mark mistake for recording seed-2', exact: true })
    .click();
  await expect(history.locator('.execution-stats')).toContainText('0.80 s');
  await history.getByRole('button', { name: 'Exclude recording seed-1', exact: true }).click();
  await expect(history.locator('.execution-stats')).toContainText('0.90 s');
  await history
    .getByRole('button', { name: 'Count as correct for recording seed-2', exact: true })
    .click();
  await expect(history.locator('.execution-stats')).toContainText('0.50 s');
  await expect(history.locator('.execution-stats')).toContainText('0.70 s');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.reload();
  expect(
    (await stored(page)).execution['5'].times.map((time: ExecutionTime) => time.outcome),
  ).toEqual(['success', 'excluded', 'success']);
});

test('changing algorithms keeps old timings separate and makes earlier versions viewable', async ({
  page,
}) => {
  await prepare(page, [800]);
  const original = (await stored(page)).cases['5'].algorithm;
  await openCase(page);
  await page.getByLabel('Preferred algorithm', { exact: true }).fill(`${original} U U'`);
  await page.getByRole('button', { name: 'Save case', exact: true }).click();
  await page.getByRole('button', { name: 'Start practising', exact: true }).click();
  await ready(page);
  await expect(page.locator('.timer-saved-summary')).toContainText('0 saved');
  await page.getByRole('button', { name: 'Execution history', exact: true }).click();
  const history = page.getByRole('region', { name: 'OLL 5 execution history', exact: true });
  await expect(history).toContainText('0 successful');
  await history
    .getByLabel('Execution algorithm version', { exact: true })
    .selectOption(executionAlgorithmKey(original));
  await expect(history.locator('.execution-stats')).toContainText('0.80 s');
  await expect(history.locator('.execution-stats')).toContainText('1 successful');
});

test('single-case execution drills work even when unselected and never edit the practice pool', async ({
  page,
}) => {
  await prepare(page);
  await page.getByRole('link', { name: 'Case library 57', exact: true }).click();
  await page.getByRole('button', { name: 'Remove all shown', exact: true }).click();
  const before = (await stored(page)).cases;
  await page.getByRole('button', { name: 'Open OLL 5: Square', exact: true }).click();
  await page.getByRole('button', { name: 'Practise current algorithm', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'OLL 5 execution', exact: true })).toBeVisible();
  await ready(page);
  await page.clock.install();
  await run(page, 850);
  await page.getByRole('button', { name: /^Next case/ }).click();
  await ready(page);
  await expect(page.locator('.current-case-number')).toHaveText('OLL 05');
  expect((await stored(page)).cases).toEqual(before);
  expect((await stored(page)).execution['5'].times).toHaveLength(1);
  await page.getByRole('button', { name: 'Back to selected cases', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Choose your practice cases.', exact: true }),
  ).toBeVisible();
});

test('accuracy times wait for a result, survive reload, and mistakes stay out of successful PBs', async ({
  page,
}) => {
  await prepare(page);
  await page.getByRole('button', { name: 'Accuracy practice', exact: true }).click();
  await page.getByLabel('Successes per case', { exact: true }).fill('2');
  await page.getByLabel('Success counting rule', { exact: true }).selectOption('total');
  await page.getByRole('button', { name: 'Start accuracy session', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Completed OLL', exact: true })).toBeEnabled();
  await page.clock.install();
  await run(page, 800);
  let current = await stored(page);
  expect(current.execution['5'].times).toHaveLength(0);
  expect(current.accuracy.session.pendingTime.milliseconds).toBeGreaterThanOrEqual(800);
  const pending = current.accuracy.session.pendingTime;
  await page.reload();
  await expect(page.getByText(/Saved to history when you report the result/)).toBeVisible();
  await page.getByRole('button', { name: 'Completed OLL', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Completed OLL', exact: true })).toBeEnabled();
  current = await stored(page);
  expect(current.execution['5'].times[0].id).toBe(pending.id);
  expect(current.execution['5'].times[0].outcome).toBe('success');
  await run(page, 500);
  await page.getByRole('button', { name: 'Made a mistake', exact: true }).click();
  current = await stored(page);
  expect(current.execution['5'].times).toHaveLength(2);
  expect(current.execution['5'].times[1].outcome).toBe('mistake');
  await page.getByRole('button', { name: 'Cube solved — continue', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Completed OLL', exact: true })).toBeEnabled();
  await expect(page.locator('.timer-saved-summary')).toContainText('1 saved');
  await run(page, 1000, false);
  await page.mouse.click(10, 10);
  expect((await stored(page)).accuracy.session.phase).toBe('attempt');
  await page.getByRole('button', { name: 'Completed OLL', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Every case cleared.', exact: true }),
  ).toBeVisible();
  current = await stored(page);
  expect(current.execution['5'].times).toHaveLength(3);
  expect(current.execution['5'].times[2].outcome).toBe('success');
  expect(current.accuracy.session.pendingTime).toBeNull();
});

test('reset and cancelled attempts do not create permanent timings', async ({ page }) => {
  await prepare(page);
  await page.clock.install();
  await run(page, 900, false);
  await page.keyboard.press('Escape');
  expect((await stored(page)).execution['5'].times).toHaveLength(0);
  await page.getByRole('button', { name: 'Accuracy practice', exact: true }).click();
  await page.getByRole('button', { name: 'Start accuracy session', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Completed OLL', exact: true })).toBeEnabled();
  await run(page, 900);
  await page.getByRole('button', { name: 'Reset timer', exact: true }).click();
  expect((await stored(page)).accuracy.session.pendingTime).toBeNull();
  await page.getByRole('button', { name: 'Completed OLL', exact: true }).click();
  expect((await stored(page)).execution['5'].times).toHaveLength(0);
});

test('execution goals show which selected cases reached their recent-mean target', async ({
  page,
}) => {
  await prepare(page, [800, 850, 900, 950, 999]);
  await page.getByRole('link', { name: 'Case library 57', exact: true }).click();
  await expect(page.locator('.execution-overview > summary')).toContainText(
    '1/1 selected cases at goal',
  );
  await expect(
    page
      .locator('.library-case')
      .filter({ has: page.getByRole('button', { name: 'Open OLL 5: Square', exact: true }) }),
  ).toContainText('At execution goal');
  await page.locator('.execution-overview > summary').click();
  await page.getByRole('button', { name: 'Drill OLL 5 execution', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'OLL 5 execution', exact: true })).toBeVisible();
});

test('execution history and targets are included in backups and charts fit narrow mobile screens', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await prepare(page, [1600, 1300, 1100, 900, 800]);
  await page.goto('/#settings');
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export backup', exact: true }).click();
  const path = testInfo.outputPath('execution-backup.json');
  await (await downloaded).saveAs(path);
  await page.getByLabel('Import a Caselook backup', { exact: true }).setInputFiles(path);
  await page.getByRole('button', { name: 'Restore backup', exact: true }).click();
  await page.goto('/#cases');
  await page.getByRole('button', { name: 'Open OLL 5: Square', exact: true }).click();
  const history = page.getByRole('region', { name: 'OLL 5 execution history', exact: true });
  await history.locator('.execution-chart').scrollIntoViewIfNeeded();
  await page.screenshot({
    path: '/tmp/opencode/caselook-execution-history-mobile.png',
    fullPage: false,
  });
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }
  expect((await stored(page)).execution['5'].times).toHaveLength(5);
});

test('Ao12 appears in the timer, case history and library and updates when a time is corrected', async ({
  page,
}) => {
  await prepare(page, [100, 10000, ...Array(10).fill(1250)]);
  await expect(page.locator('.timer-saved-summary')).toContainText('Ao12 1.25 s');
  await page.getByRole('button', { name: 'Execution history', exact: true }).click();
  const history = page.getByRole('region', { name: 'OLL 5 execution history', exact: true });
  await expect(history.locator('.execution-stat-ao12')).toContainText('1.25 s');
  await history.getByText('Recorded times (12)', { exact: true }).click();
  await history.getByRole('button', { name: 'Exclude recording seed-11', exact: true }).click();
  await expect(history.locator('.execution-stat-ao12')).toContainText('11/12 successful timings');
  await expect(history.locator('.execution-stat-ao12').locator('strong')).toHaveText('—');
  await history
    .getByRole('button', { name: 'Count as correct for recording seed-11', exact: true })
    .click();
  await expect(history.locator('.execution-stat-ao12')).toContainText('1.25 s');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.reload();
  await expect(page.locator('.timer-saved-summary')).toContainText('Ao12 1.25 s');
  await page.getByRole('link', { name: 'Case library 57', exact: true }).click();
  await expect(
    page
      .locator('.library-case')
      .filter({ has: page.getByRole('button', { name: 'Open OLL 5: Square', exact: true }) }),
  ).toContainText('Ao12: 1.25 s');
});
