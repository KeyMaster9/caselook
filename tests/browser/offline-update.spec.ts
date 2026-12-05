import { expect, test, type Page } from '@playwright/test';

/**
 * A cached shell names hashed files that the next deploy replaces. If the worker keeps serving
 * that shell, the device asks for files the server no longer has and renders nothing at all.
 */
async function installed(page: Page) {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true);
}

test('a navigation prefers the server, so a new deploy is never missed', async ({ page }) => {
  await installed(page);
  // Mark the copy the worker saved, then prove a reload does not serve that mark back.
  await page.evaluate(async () => {
    const keys = await caches.keys();
    const cache = await caches.open(keys.find((key) => key.startsWith('afterlook:'))!);
    await cache.put(
      new URL('index.html', location.href).href,
      new Response('<!doctype html><title>stale shell</title><body>STALE</body>', {
        headers: { 'content-type': 'text/html' },
      }),
    );
  });
  await page.reload();
  await expect(page).not.toHaveTitle('stale shell');
  await expect(page.locator('body')).not.toHaveText('STALE');
  await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toBeVisible({
    timeout: 30000,
  });
});

test('that stale copy is still good enough when there is no network', async ({ page, context }) => {
  await installed(page);
  await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toHaveAttribute(
    'aria-busy',
    'false',
    { timeout: 30000 },
  );
  await context.setOffline(true);
  await page.reload();
  // Offline the worker falls back to what it saved, which is the real app.
  await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toBeVisible({
    timeout: 30000,
  });
  await context.setOffline(false);
});

test('a missing uncached file does not take the whole page down', async ({ page, context }) => {
  await installed(page);
  await context.setOffline(true);
  const status = await page.evaluate(async () => {
    const response = await fetch(new URL('never-cached-file.json', location.href).href);
    return response.status;
  });
  // An empty 504 rather than a rejected promise: the app can handle a failure, a blank page cannot.
  expect(status).toBe(504);
  await expect(page.getByRole('region', { name: 'OLL practice', exact: true })).toBeVisible();
  await context.setOffline(false);
});
