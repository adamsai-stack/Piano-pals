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
