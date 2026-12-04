import { expect, test, type Page } from '@playwright/test';
import { createDefaultData } from '../../src/lib/state';

async function prepare(page: Page, accuracy = false) {
  const data = createDefaultData();
  data.settings.timerEnabled = true;
  data.settings.scrambleStyle = 'quick';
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
    await page.getByRole('button', { name: 'Start accuracy session', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Completed OLL', exact: true })).toBeEnabled();
  }
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await page.clock.install();
}
async function anchors(page: Page) {
  return page.evaluate(() => ({
    scramble: document.querySelector('[data-testid="scramble"]')!.getBoundingClientRect().toJSON(),
    timer: document.querySelector('.timer-display')!.getBoundingClientRect().toJSON(),
    digits: document.querySelector('[data-testid="timer-value"]')!.getBoundingClientRect().toJSON(),
    font: getComputedStyle(document.querySelector('[data-testid="timer-value"]')!).fontSize,
    width: document.documentElement.clientWidth,
    scroll: window.scrollY,
  }));
}

for (const accuracy of [false, true]) {
  for (const width of [390, 1440]) {
    test(`${accuracy ? 'accuracy' : 'free'} timing at ${width}px never repositions or resizes the scramble and timer`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await prepare(page, accuracy);
      await page.getByRole('button', { name: 'Show cube', exact: true }).click();
      await page.getByRole('button', { name: 'Show algorithm', exact: true }).click();
      await page.locator('h1').click();
      const before = await anchors(page);
      await page.keyboard.down('Space');
      await page.clock.runFor(100);
      await expect(page.locator('body')).not.toHaveAttribute('data-timer-focus');
      await expect(page.getByTestId('scramble')).toBeVisible();
      await page.clock.runFor(250);
      await expect(page.locator('.practice-timer')).toHaveClass(/practice-timer--armed/);
      await expect(page.locator('body')).toHaveAttribute('data-timer-focus', 'true');
      await expect(page.getByTestId('scramble')).not.toBeVisible();
      await expect(page.getByTestId('timer-value')).toBeVisible();
      await expect(page.getByTestId('timer-value')).toHaveText('0.00');
      expect(await anchors(page)).toEqual(before);
      await page.evaluate(() => {
        const observer = new MutationObserver((records) => {
          document.body.dataset.focusChanges = String(records.length);
        });
        observer.observe(document.body, {
          attributes: true,
          attributeFilter: ['data-timer-focus'],
        });
      });
      await page.keyboard.up('Space');
      await expect(page.locator('body')).toHaveAttribute('data-timer-focus', 'true');
      await expect(page.locator('body')).not.toHaveAttribute('data-focus-changes');
      expect(await anchors(page)).toEqual(before);
      await expect(page.locator('.practice-control-dock')).not.toBeVisible();
      expect(
        await page
          .locator('.practice-control-dock')
          .evaluate((element) => (element as HTMLElement).inert),
      ).toBe(true);
      await page.mouse.wheel(0, 500);
      await page.keyboard.press('ArrowDown');
      expect(await anchors(page)).toEqual(before);
      await page.clock.runFor(1000);
      await page.keyboard.press('Space');
      await expect(page.locator('body')).not.toHaveAttribute('data-timer-focus');
      await expect(page.getByTestId('scramble')).toBeVisible();
      expect(await anchors(page)).toEqual(before);
      expect(
        await page
          .locator('.practice-control-dock')
          .evaluate((element) => (element as HTMLElement).inert),
      ).toBe(false);
      await expect(page.getByTestId('algorithm-answer')).toBeVisible();
    });
  }
}

test('cancelling a ready hold restores the scramble and controls without recording a time', async ({
  page,
}) => {
  await prepare(page);
  const button = page.getByRole('button', { name: 'Hold to start timer', exact: true });
  await button.focus();
  const before = await anchors(page);
  await page.keyboard.down('Enter');
  await page.clock.runFor(350);
  await expect(page.locator('body')).toHaveAttribute('data-timer-focus', 'true');
  await expect(page.getByTestId('scramble')).not.toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.up('Enter');
  await expect(page.locator('body')).not.toHaveAttribute('data-timer-focus');
  await expect(page.getByTestId('scramble')).toBeVisible();
  await expect(page.locator('.practice-control-dock')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Stop timer', exact: true })).not.toBeVisible();
  expect(await anchors(page)).toEqual(before);
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem('afterlook.v2')!).sets['333-cfop-oll'].execution['5'].times,
    ),
  ).toHaveLength(0);
});

test('surrounding UI has a real opacity fade in both directions without moving the anchors', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await prepare(page);
  const before = await anchors(page);
  const samples = await page.evaluate(() => {
    const element = document.querySelector('.practice-mode-toolbar')!;
    const sample = () => {
      const animations = element.getAnimations();
      const opacity = animations.find(
        (animation) => (animation as CSSTransition).transitionProperty === 'opacity',
      );
      for (const animation of animations) {
        animation.pause();
        animation.currentTime = 90;
      }
      const value = Number(getComputedStyle(element).opacity);
      for (const animation of animations) animation.finish();
      return {
        opacity: value,
        animated: Boolean(opacity),
        duration: opacity?.effect?.getTiming().duration,
      };
    };
    // Resolve the initial state, then inspect the same data attribute used by the timer.
    getComputedStyle(element).opacity;
    document.body.setAttribute('data-timer-focus', 'true');
    const out = sample();
    document.body.removeAttribute('data-timer-focus');
    const into = sample();
    return { out, into };
  });
  for (const sample of [samples.out, samples.into]) {
    expect(sample.animated).toBe(true);
    expect(sample.duration).toBe(180);
    expect(sample.opacity).toBeGreaterThan(0);
    expect(sample.opacity).toBeLessThan(1);
  }
  expect(samples.into.opacity).toBeGreaterThan(samples.out.opacity);
  expect(await anchors(page)).toEqual(before);
});

test('reduced motion hides and restores surrounding UI without animation or layout movement', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await prepare(page);
  await page.locator('h1').click();
  const before = await anchors(page);
  await page.keyboard.down('Space');
  await page.clock.runFor(350);
  await page.keyboard.up('Space');
  await expect(page.locator('.practice-mode-toolbar')).toHaveCSS('opacity', '0');
  await expect(page.locator('.practice-mode-toolbar')).toHaveCSS('transition-property', 'none');
  expect(await anchors(page)).toEqual(before);
  await page.keyboard.press('Space');
  await expect(page.locator('.practice-mode-toolbar')).toHaveCSS('opacity', '1');
  expect(await anchors(page)).toEqual(before);
});
