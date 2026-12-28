// Offline storage (service worker): new versions take over at once, pages come from the network when
// online (so the newest app shows), and the app still opens offline.
import { test, expect } from '@playwright/test';

test('the app installs its offline copy, takes over at once and opens offline', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'service-worker control is checked in Chromium');
  test.setTimeout(60_000);
  await page.goto('/');
  // The worker activates without waiting for this window to close.
  await page.waitForFunction(() => navigator.serviceWorker.ready.then(() => true), null, { timeout: 30_000 });
  const waiting = await page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()).waiting);
  expect(waiting).toBe(false);
  await page.reload();
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  // Online: the page is the current app, not an old redirect.
  await expect(page.getByRole('button', { name: 'Tap to play' })).toBeVisible();
  // Offline: it still opens.
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Tap to play' })).toBeVisible();
  await context.setOffline(false);
});
