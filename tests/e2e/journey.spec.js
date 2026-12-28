// A child's first session, start to finish, with real touch taps at iPad size. The rule this guards:
// she can't read, so every screen must always show one obvious thing to tap next (no dead ends).
import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 1180, height: 820 }, hasTouch: true });

const tapCenter = async (page, locator) => {
  const b = await locator.boundingBox();
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
};

test("first session: egg, Pip's hello, a glowing key, play, play more", async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?testmode=1');
  const played = () => page.evaluate(() => window.__pianoPals.audio.played.slice());

  // 1. The only thing on screen is the egg.
  const egg = page.getByRole('button', { name: 'Tap to play' });
  await expect(egg).toBeVisible();
  await tapCenter(page, egg);

  // 2. Chime and Pip's hello, out loud.
  await expect.poll(played).toEqual([60, 64, 67]);
  await expect.poll(() => page.evaluate(() => window.__pianoPals.voice.said)).toContain('hello.0');
  await expect(page.locator('#bubble')).toBeVisible();

  // 3. No dead end: something glows to tap, and it is on screen and big enough.
  const next = page.locator('#home-kb .key.glow');
  await expect(next).toHaveCount(1);
  const box = await next.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(60);
  expect(box.y + box.height).toBeLessThanOrEqual(820);

  // 4. She taps it: it sounds, the glow moves on, Pip cheers.
  await tapCenter(page, next);
  await expect.poll(played).toEqual([60, 64, 67, 60]);
  await expect(next).toHaveCount(0);

  // 5. Free play: any key she taps sounds, and tapping Pip repeats a hello.
  for (const m of [62, 64, 65, 67]) await tapCenter(page, page.locator(`#home-kb .key[data-midi="${m}"]`));
  await expect.poll(played).toEqual([60, 64, 67, 60, 62, 64, 65, 67]);
  await tapCenter(page, page.locator('#pip'));
  await expect.poll(() => page.evaluate(() => window.__pianoPals.voice.said)).toContain('hello.2');

  expect(errors).toEqual([]);
});

test('the real app (real sound, offline copy) gets past hello to the glowing key with no errors', async ({ page }) => {
  test.setTimeout(60_000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/');
  await tapCenter(page, page.getByRole('button', { name: 'Tap to play' }));
  await expect(page.locator('#s-home')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('#home-kb .key.glow')).toHaveCount(1, { timeout: 20_000 });
  // What is on screen right now (printed so a CI failure says why).
  const at = await page.evaluate(() => {
    const k = document.querySelector('#home-kb .key.glow').getBoundingClientRect();
    const top = document.elementFromPoint(k.x + k.width / 2, k.y + k.height / 2);
    return {
      screen: document.querySelector('#stage').dataset.screen,
      gate: getComputedStyle(document.querySelector('#resume')).display,
      underFinger: top && (top.id || top.className?.baseVal || top.className),
    };
  });
  console.log('before the key tap:', JSON.stringify(at), 'errors:', JSON.stringify(errors));
  await page.evaluate(() => {
    window.__events = [];
    for (const t of ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'pointercancel', 'mousedown', 'click'])
      document.addEventListener(
        t,
        (e) => window.__events.push(`${t}:${e.target.className?.baseVal ?? e.target.className}`),
        true,
      );
  });
  await tapCenter(page, page.locator('#home-kb .key.glow'));
  await page.waitForTimeout(300);
  console.log(
    'during the key tap:',
    JSON.stringify(await page.evaluate(() => window.__events)),
    'glowing now:',
    await page.locator('#home-kb .key.glow').count(),
    'errors:',
    JSON.stringify(errors),
  );
  await expect(page.locator('#home-kb .key.glow')).toHaveCount(0);
  expect(errors).toEqual([]);
});
