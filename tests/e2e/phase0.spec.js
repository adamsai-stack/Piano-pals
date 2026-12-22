import { test, expect } from '@playwright/test';

test('Phase 0 page starts, plays by touch and runs the Find C mini-lesson', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/phase0/?testmode=1&nosw');
  await page.getByRole('button', { name: 'Tap to start' }).click();
  await expect(page.locator('#gate')).toBeHidden();
  await expect(page.locator('#status')).toContainText('Sound:');

  // Tap a key: it lights up.
  const c4 = page.locator('.w[data-midi="60"]');
  await c4.dispatchEvent('pointerdown', { pointerId: 1, isPrimary: true });
  await expect(c4).toHaveClass(/lit/);

  // Record a result: it shows in the nav and the summary.
  await page.getByRole('button', { name: 'Pass', exact: true }).click();
  await page.getByRole('button', { name: /Mini-lesson/ }).click();
  await page.getByRole('button', { name: 'Start lesson' }).click();
  await expect(page.locator('.w.glow')).toHaveCount(3); // every C glows in round 1
  for (let i = 0; i < 5; i++) {
    await page.evaluate(() => window.__pianoPals.play(['C3', 'C4', 'C5'][Math.floor(Math.random() * 3)]));
    await page.waitForTimeout(50);
  }
  await expect.poll(() => page.evaluate(() => window.__pianoPals.lesson.round)).toBe(5);
  await page.getByRole('button', { name: 'Results' }).click();
  await expect(page.locator('#panel .log')).toContainText('1. Tap-to-sound speed**: pass');
  expect(errors).toEqual([]);
});

test('manifest and offline files are in place', async ({ request }) => {
  const m = await request.get('/manifest.json');
  expect((await m.json()).display).toBe('standalone');
  expect((await request.get('/sw.js')).ok()).toBe(true);
  expect((await request.get('/assets/samples/salamander/C4.mp3')).ok()).toBe(true);
});

test('turning the mic on and off does not cover the page with "Sound took a nap"', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'needs the fake mic');
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/phase0/?testmode=1&nosw');
  await page.getByRole('button', { name: 'Tap to start' }).click();
  await page.getByRole('button', { name: /6\. Volume with mic on/ }).click();
  for (const way of ['Way A', 'Way B']) {
    await page.getByRole('button', { name: way }).click();
    await page.getByRole('button', { name: 'Turn on mic' }).click();
    await expect(page.locator('#panel')).toContainText('Mic is ON');
    await page.waitForTimeout(300);
    await expect(page.locator('#resume')).toBeHidden();
    await page.getByRole('button', { name: 'Play tune' }).click();
    await page.getByRole('button', { name: 'Turn off mic' }).click();
    await page.waitForTimeout(300);
    await expect(page.locator('#resume')).toBeHidden();
  }
  expect(await page.evaluate(() => window.__pianoPals?.synth?.context?.state ?? 'running')).toBe('running');
  expect(errors).toEqual([]);
});
