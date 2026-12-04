import { expect, test, type Page } from '@playwright/test';
import { createDefaultData } from '../../src/lib/state';

async function seed(page: Page, ids = [5], randomState = false) {
  const data = createDefaultData();
  data.settings.scrambleStyle = randomState ? 'random-state' : 'quick';
  data.settings.theme = 'light';
  for (const [id, progress] of Object.entries(data.sets['333-cfop-oll'].cases))
    progress.selected = ids.includes(Number(id));
  await page.addInitScript((saved) => {
    if (!localStorage.getItem('afterlook.v2'))
      localStorage.setItem('afterlook.v2', JSON.stringify(saved));
  }, data);
  await page.goto('/');
  await page.getByRole('button', { name: 'Accuracy practice', exact: true }).click();
}
async function start(page: Page, target = 3, rule = 'consecutive') {
  await page.getByLabel('Successes per case', { exact: true }).fill(String(target));
  await page.getByLabel('Success counting rule', { exact: true }).selectOption(rule);
  await page.getByRole('button', { name: 'Start accuracy session', exact: true }).click();
  await ready(page);
}
async function ready(page: Page) {
  await expect(
    page.getByRole('region', { name: 'OLL accuracy practice', exact: true }),
  ).toHaveAttribute('aria-busy', 'false', { timeout: 30000 });
  await expect(page.getByRole('button', { name: 'Completed OLL', exact: true })).toBeEnabled();
}
async function saved(page: Page) {
  return page.evaluate(
    () => JSON.parse(localStorage.getItem('afterlook.v2')!).sets['333-cfop-oll'],
  );
}

test('accuracy setup defaults to three consecutive successes and rejects empty selections', async ({
  page,
}) => {
  await seed(page, []);
  await expect(page.getByLabel('Successes per case', { exact: true })).toHaveValue('3');
  await expect(page.getByLabel('Success counting rule', { exact: true })).toHaveValue(
    'consecutive',
  );
  await expect(
    page.getByRole('button', { name: 'Start accuracy session', exact: true }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Choose cases', exact: true }).click();
  await page.getByRole('button', { name: 'Add OLL 5 to case set', exact: true }).click();
  await page.getByRole('button', { name: 'Start practising', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Start accuracy session', exact: true }),
  ).toBeEnabled();
});

test('consecutive targets reset on mistakes, require recovery, resume exactly and finish with accurate results', async ({
  page,
}) => {
  await seed(page);
  const before = (await saved(page)).cases;
  await start(page, 2);
  await page.getByRole('button', { name: 'Completed OLL', exact: true }).click();
  await ready(page);
  await expect(page.getByTestId('accuracy-case-progress')).toHaveText('1/2 in a row');
  await page.getByRole('button', { name: 'Made a mistake', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Cube recovery', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Completed OLL', exact: true })).not.toBeVisible();
  await expect(page.getByTestId('accuracy-case-progress')).toHaveText('0/2 in a row');
  const scramble = await page.getByTestId('scramble').innerText();
  await page.reload();
  await expect(page.getByRole('region', { name: 'Cube recovery', exact: true })).toBeVisible();
  await expect(page.getByTestId('scramble')).toHaveText(scramble);
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  await expect(page.getByTestId('algorithm-answer')).toBeVisible();
  expect((await saved(page)).accuracy.session.stats['5']).toMatchObject({
    correct: 1,
    mistakes: 1,
    hinted: 0,
  });
  await page.getByRole('button', { name: 'Cube solved — continue', exact: true }).click();
  await ready(page);
  await page.getByRole('button', { name: 'Completed OLL', exact: true }).click();
  await ready(page);
  await page.getByRole('button', { name: 'Completed OLL', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Every case cleared.', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('region', { name: 'Accuracy results', exact: true })).toContainText(
    '75%',
  );
  const row = page.getByRole('row', { name: /OLL 5/ });
  await expect(row.getByRole('cell')).toHaveText(['4', '3', '1', '75%', '0', '2/2']);
  expect((await saved(page)).cases).toEqual(before);
  await page.getByRole('button', { name: 'Practise mistakes again', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Practise your mistakes.', exact: true }),
  ).toBeVisible();
  await start(page, 1);
  const after = await saved(page);
  expect(after.accuracy.session.caseIds).toEqual([5]);
  expect(after.accuracy.history).toHaveLength(1);
  expect(after.accuracy.history[0].phase).toBe('complete');
  expect(after.cases).toEqual(before);
});

test('total successes accumulate and hint use is counted once without revealing the cube', async ({
  page,
}) => {
  await seed(page);
  await start(page, 2, 'total');
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  await expect(
    page.getByRole('region', { name: 'Cube orientation', exact: true }),
  ).not.toBeVisible();
  await page.getByRole('button', { name: 'Hide algorithm', exact: true }).click();
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  await page.getByRole('button', { name: 'Completed OLL', exact: true }).click();
  await ready(page);
  await expect(page.getByTestId('algorithm-answer')).not.toBeVisible();
  await page.getByRole('button', { name: 'Made a mistake', exact: true }).click();
  await expect(page.getByTestId('accuracy-case-progress')).toHaveText('1/2 correct');
  await page.getByRole('button', { name: 'Cube solved — continue', exact: true }).click();
  await ready(page);
  await page.getByRole('button', { name: 'Completed OLL', exact: true }).click();
  await expect(page.getByRole('row', { name: /OLL 5/ }).getByRole('cell')).toHaveText([
    '3',
    '2',
    '1',
    '67%',
    '1',
    '2/2',
  ]);
});

test('cleared cases leave only the session mix and library changes do not alter its snapshot', async ({
  page,
}) => {
  await seed(page, [5, 6]);
  await start(page, 1);
  const initial = (await saved(page)).accuracy.session;
  const cleared = initial.currentCaseId;
  await page.getByRole('button', { name: 'Completed OLL', exact: true }).click();
  await ready(page);
  const current = (await saved(page)).accuracy.session;
  expect(current.currentCaseId).not.toBe(cleared);
  const currentScramble = await page.getByTestId('scramble').innerText();
  await page.getByRole('link', { name: 'Case library 57', exact: true }).click();
  await page.getByRole('button', { name: 'Remove all shown', exact: true }).click();
  await page.getByRole('button', { name: 'Add OLL 7 to case set', exact: true }).click();
  await page.getByRole('button', { name: 'Start practising', exact: true }).click();
  await ready(page);
  await expect(page.getByTestId('scramble')).toHaveText(currentScramble);
  expect((await saved(page)).accuracy.session.caseIds).toEqual(initial.caseIds);
  expect((await saved(page)).accuracy.session.algorithms).toEqual(initial.algorithms);
  await page.getByRole('button', { name: 'Completed OLL', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Every case cleared.', exact: true }),
  ).toBeVisible();
  const after = await saved(page);
  expect(
    Object.entries(after.cases)
      .filter(([, progress]) => (progress as { selected: boolean }).selected)
      .map(([id]) => id),
  ).toEqual(['7']);
  expect(after.accuracy.session.stats[String(cleared)].correct).toBe(1);
});

test('unreported attempts are not scored, partial results show untouched cases and pause survives reload', async ({
  page,
}) => {
  await seed(page, [5, 6]);
  await start(page);
  const setup = await page.getByTestId('scramble').innerText();
  await page.getByRole('button', { name: 'Free practice', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'OLL practice', exact: true })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Accuracy practice', exact: true }).click();
  await ready(page);
  await expect(page.getByTestId('scramble')).toHaveText(setup);
  await page.getByRole('button', { name: 'Finish session', exact: true }).click();
  await page.getByRole('button', { name: 'Finish and see results', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Session results', exact: true })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Practise mistakes again', exact: true }),
  ).toBeDisabled();
  for (const id of [5, 6])
    await expect(
      page.getByRole('row', { name: new RegExp(`OLL ${id}`) }).getByRole('cell'),
    ).toHaveText(['0', '0', '0', '—', '0', '0/3']);
  await page.getByLabel('Sort accuracy results').selectOption('accuracy');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Session results', exact: true })).toBeVisible();
});

test('rapid result activation cannot count the same attempt twice', async ({ page }) => {
  await seed(page);
  await start(page, 3);
  await page.getByRole('button', { name: 'Completed OLL', exact: true }).evaluate((element) => {
    (element as HTMLButtonElement).click();
    (element as HTMLButtonElement).click();
  });
  await ready(page);
  expect((await saved(page)).accuracy.session.stats['5'].correct).toBe(1);
  await page.getByRole('button', { name: 'Made a mistake', exact: true }).evaluate((element) => {
    (element as HTMLButtonElement).click();
    (element as HTMLButtonElement).click();
  });
  expect((await saved(page)).accuracy.session.stats['5'].mistakes).toBe(1);
});

test('accuracy sessions reload and generate fresh random-state setups offline', async ({
  page,
  context,
}) => {
  await seed(page, [5], true);
  await start(page, 2);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await ready(page);
  const setup = await page.getByTestId('scramble').innerText();
  await context.setOffline(true);
  await page.reload();
  await ready(page);
  await expect(page.getByTestId('scramble')).toHaveText(setup);
  await page.getByRole('button', { name: 'Made a mistake', exact: true }).click();
  await page.getByRole('button', { name: 'Cube solved — continue', exact: true }).click();
  await ready(page);
  await page.getByRole('button', { name: 'Completed OLL', exact: true }).click();
  await ready(page);
  expect((await saved(page)).accuracy.session.stats['5']).toMatchObject({
    correct: 1,
    mistakes: 1,
  });
});

test('mobile accuracy controls, recovery, results and configuration have no horizontal page overflow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page);
  await page.screenshot({
    path: '/tmp/opencode/caselook-accuracy-setup-mobile.png',
    fullPage: true,
  });
  await start(page, 1);
  await page.getByRole('button', { name: 'Show cube', exact: true }).click();
  await expect(page.getByTestId('algorithm-answer')).not.toBeVisible();
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  const navigation = await page
    .getByRole('navigation', { name: 'Mobile navigation' })
    .boundingBox();
  for (const name of ['Made a mistake', 'Completed OLL']) {
    const box = await page.getByRole('button', { name, exact: true }).boundingBox();
    expect(box!.y + box!.height).toBeLessThanOrEqual(navigation!.y);
  }
  await page.screenshot({ path: '/tmp/opencode/caselook-accuracy-mobile.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole('button', { name: 'Made a mistake', exact: true }).click();
  await page.screenshot({
    path: '/tmp/opencode/caselook-accuracy-recovery-mobile.png',
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Cube solved — continue', exact: true }).click();
  await ready(page);
  await page.getByRole('button', { name: 'Completed OLL', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Accuracy results', exact: true })).toBeVisible();
  await page.screenshot({
    path: '/tmp/opencode/caselook-accuracy-results-mobile.png',
    fullPage: true,
  });
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }
});

test('optional hold timer and hints work without bypassing accuracy reporting', async ({
  page,
}) => {
  await seed(page);
  await start(page, 1);
  await page.getByRole('button', { name: 'Timer off', exact: true }).click();
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  await page.clock.install();
  await page.getByRole('heading', { name: 'OLL accuracy', exact: true }).click();
  await page.keyboard.down('Space');
  await page.clock.runFor(350);
  await page.keyboard.up('Space');
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).toBeVisible();
  await expect(page.getByTestId('algorithm-answer')).not.toBeVisible();
  await page.clock.runFor(1200);
  await page.mouse.click(10, 10);
  await expect(page.getByTestId('algorithm-answer')).toBeVisible();
  expect((await saved(page)).accuracy.session.phase).toBe('attempt');
  await page.getByRole('button', { name: 'Completed OLL', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Every case cleared.', exact: true }),
  ).toBeVisible();
  expect((await saved(page)).accuracy.session.stats['5']).toMatchObject({ correct: 1, hinted: 1 });
});

test('backup export and restore preserve the exact active setup and algorithm-hint history', async ({
  page,
}, testInfo) => {
  await seed(page);
  await start(page, 2);
  await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
  const original = (await saved(page)).accuracy.session;
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export backup', exact: true }).click();
  const path = testInfo.outputPath('accuracy-backup.json');
  await (await download).saveAs(path);
  await page.getByRole('link', { name: 'Practice', exact: true }).click();
  await ready(page);
  await page.getByRole('button', { name: 'Completed OLL', exact: true }).click();
  await ready(page);
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.getByLabel('Import a Caselook backup').setInputFiles(path);
  await page.getByRole('button', { name: 'Restore backup', exact: true }).click();
  await page.getByRole('link', { name: 'Practice', exact: true }).click();
  await ready(page);
  expect((await saved(page)).accuracy.session).toEqual(original);
  await page.getByRole('button', { name: 'Completed OLL', exact: true }).click();
  await ready(page);
  expect((await saved(page)).accuracy.session.stats['5']).toMatchObject({ correct: 1, hinted: 1 });
});

test('PLL accuracy uses its own pool, completion label and saved session, without changing OLL', async ({
  page,
}) => {
  await seed(page);
  await start(page, 2);
  const original = (await saved(page)).accuracy.session;
  async function changeSet(id: string) {
    await page.getByRole('button', { name: 'Configure puzzle and practice', exact: true }).click();
    await page.getByLabel('Algorithm set', { exact: true }).selectOption(id);
    await page.getByRole('button', { name: 'Done', exact: true }).click();
  }
  await changeSet('333-cfop-pll');
  await page.getByRole('button', { name: 'Accuracy practice', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Start accuracy session', exact: true }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Choose cases', exact: true }).click();
  await page.getByRole('button', { name: 'Add PLL T to case set', exact: true }).click();
  await page.getByRole('button', { name: 'Start practising', exact: true }).click();
  await page.getByLabel('Successes per case', { exact: true }).fill('1');
  await page.getByRole('button', { name: 'Start accuracy session', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Completed PLL', exact: true })).toBeEnabled({
    timeout: 30000,
  });
  await page.getByRole('button', { name: 'Completed PLL', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Every case cleared.', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('row', { name: /PLL T/ }).getByRole('cell')).toHaveText([
    '1',
    '1',
    '0',
    '100%',
    '0',
    '1/1',
  ]);
  await changeSet('333-cfop-oll');
  await ready(page);
  expect((await saved(page)).accuracy.session).toEqual(original);
});
