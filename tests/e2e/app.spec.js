// The app shell (ST-003): one big button, Pip says hello, and "tap to continue" after an interruption.
import { test, expect } from '@playwright/test';

function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}

test('one tap: sound unlocks, a chime plays and Pip says hello', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/?testmode=1');
  const start = page.getByRole('button', { name: 'Tap to play' });
  await expect(start).toBeVisible();
  const box = await start.boundingBox();
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(100); // a big target for small fingers
  await start.click();
  await expect(page.locator('#bubble')).toContainText('Hi friend!');
  await expect.poll(() => page.evaluate(() => window.__pianoPals.screen)).toBe('home');
  await expect.poll(() => page.evaluate(() => window.__pianoPals.audio.played)).toEqual([60, 64, 67]); // C-E-G chime
  expect(await page.evaluate(() => window.__pianoPals.voice.said)).toEqual(['hello.0']);
  expect(await page.evaluate(() => window.__pianoPals.audio.context.state)).toBe('running');
  expect(errors).toEqual([]);
});

test('a returning player hears "Hello again!"', async ({ page }) => {
  await page.goto('/?testmode=1');
  await page.getByRole('button', { name: 'Tap to play' }).click();
  await expect.poll(() => page.evaluate(() => window.__pianoPals.screen)).toBe('home');
  await page.reload();
  await page.getByRole('button', { name: 'Tap to play' }).click();
  await expect(page.locator('#bubble')).toContainText('Hello again!');
});

test("after iPadOS pauses the sound, one tap on Pip's screen brings it back", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/?testmode=1');
  await page.getByRole('button', { name: 'Tap to play' }).click();
  await expect.poll(() => page.evaluate(() => window.__pianoPals.screen)).toBe('home');
  await expect(page.locator('#resume')).toBeHidden();
  await page.evaluate(() => window.__pianoPals.audio.interrupt());
  await expect(page.locator('#resume')).toBeVisible();
  await page.getByRole('button', { name: 'Tap to continue' }).click();
  await expect(page.locator('#resume')).toBeHidden();
  expect(await page.evaluate(() => window.__pianoPals.audio.context.state)).toBe('running');
  expect(errors).toEqual([]);
});

test('test mode: nothing animates', async ({ page }) => {
  await page.goto('/?testmode=1');
  const anim = await page.locator('#start').evaluate((el) => getComputedStyle(el).animationName);
  expect(anim).toBe('none');
});

test('the real app (not test mode) starts with real sound and no errors', async ({ page }) => {
  const errors = watchErrors(page);
  const csp = [];
  await page.exposeFunction('__csp', (v) => csp.push(v));
  await page.addInitScript(() =>
    document.addEventListener('securitypolicyviolation', (e) => window.__csp(`${e.violatedDirective} ${e.blockedURI}`)),
  );
  await page.goto('/?nosw');
  await page.getByRole('button', { name: 'Tap to play' }).click();
  await expect(page.locator('#bubble')).toContainText(/Hi friend!|Hello again!/, { timeout: 15000 });
  await expect(page.locator('#s-home')).toBeVisible({ timeout: 15000 });
  expect(await page.evaluate(() => document.fonts.check('600 20px Fredoka'))).toBe(true);
  expect(csp).toEqual([]);
  expect(errors).toEqual([]);
});
