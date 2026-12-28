// The on-screen piano (ST-004).
import { test, expect } from '@playwright/test';

async function home(page) {
  await page.goto('/?testmode=1');
  await page.getByRole('button', { name: 'Tap to play' }).click();
  await expect.poll(() => page.evaluate(() => window.__pianoPals.screen)).toBe('home');
  await expect.poll(() => page.evaluate(() => window.__pianoPals.audio.played.length)).toBe(3); // the start chime is done
}

test('big keys with letters, a star on middle C and a mini-map', async ({ page }) => {
  await home(page);
  const whites = page.locator('#home-kb .key.w');
  await expect(whites).toHaveCount(11);
  for (const k of await whites.all()) expect((await k.boundingBox()).width).toBeGreaterThanOrEqual(60);
  await expect(page.locator('#home-kb .key[data-midi="60"] .kb-star')).toHaveCount(1);
  await expect(page.locator('#home-kb .key[data-midi="62"] .lab')).toHaveText('D');
  await expect(page.locator('#home-kb .kb-mini rect.win')).toHaveCount(1);
});

test('a tap plays the key and lights it', async ({ page }) => {
  await home(page);
  const c4 = page.locator('#home-kb .key[data-midi="60"]');
  await c4.dispatchEvent('pointerdown', { pointerId: 1, isPrimary: true });
  await expect(c4).toHaveClass(/lit/);
  await c4.dispatchEvent('pointerup', { pointerId: 1, isPrimary: true });
  await expect(c4).not.toHaveClass(/lit/);
  expect((await page.evaluate(() => window.__pianoPals.audio.played)).at(-1)).toBe(60);
});

test('several fingers at once all play', async ({ page }) => {
  await home(page);
  const before = (await page.evaluate(() => window.__pianoPals.audio.played)).length;
  for (const [id, m] of [
    [1, 60],
    [2, 64],
    [3, 67],
  ])
    await page
      .locator(`#home-kb .key[data-midi="${m}"]`)
      .dispatchEvent('pointerdown', { pointerId: id, isPrimary: id === 1 });
  await expect(page.locator('#home-kb .key.lit')).toHaveCount(3);
  expect((await page.evaluate(() => window.__pianoPals.audio.played)).slice(before)).toEqual([60, 64, 67]);
});

test('tapping the mini-map moves the window', async ({ page }) => {
  await home(page);
  const before = await page.evaluate(() => window.__pianoPals.keyboard.window);
  const box = await page.locator('#home-kb .kb-mini').boundingBox();
  await page.mouse.click(box.x + box.width * 0.95, box.y + box.height / 2);
  const after = await page.evaluate(() => window.__pianoPals.keyboard.window);
  expect(after.hi).toBeGreaterThan(before.hi);
  await expect(page.locator('#home-kb .key.w')).toHaveCount(11);
});

test('after hello, the star key glows so there is always a next step', async ({ page }) => {
  await home(page);
  const c4 = page.locator('#home-kb .key[data-midi="60"]');
  await expect(c4).toHaveClass(/glow/);
  await c4.dispatchEvent('pointerdown', { pointerId: 1, isPrimary: true });
  await expect(c4).not.toHaveClass(/glow/);
});
