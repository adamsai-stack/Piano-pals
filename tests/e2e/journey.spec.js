// A child's sessions, start to finish, with real touch taps at iPad size. The rule this guards:
// she can't read, so every screen must always show one obvious thing to tap next (no dead ends).
import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 1180, height: 820 }, hasTouch: true });

const tapCenter = async (page, locator) => {
  const b = await locator.boundingBox();
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
};
const app = (page, fn, arg) => page.evaluate(fn, arg);
const said = (page) => app(page, () => window.__pianoPals.voice.said.slice());

async function firstTap(page, query = '') {
  await page.goto(`/?testmode=1${query}`);
  const egg = page.getByRole('button', { name: 'Tap to play' });
  await expect(egg).toBeVisible();
  await tapCenter(page, egg);
  await expect.poll(() => app(page, () => window.__pianoPals.screen)).toBe('home');
}

/**
 * Plays the lesson on screen the way a child does: tap what glows, tap the big button, and when
 * nothing glows, have a go (the leftmost key). Fails if the screen ever leaves her with nothing to
 * do for more than 8 seconds while Pip isn't busy.
 */
async function playLesson(page, { maxMs = 90_000, via = 'touch' } = {}) {
  // 'piano': she plays her real piano and the (test) mic hears it; 'touch': she taps the screen.
  const press = async (key) => {
    if (via === 'touch') return tapCenter(page, key);
    const midi = Number(await key.getAttribute('data-midi'));
    await app(page, (m) => window.__pianoPals.mic.hear(m), midi);
  };
  const start = Date.now();
  let stuckSince = null;
  let taps = 0;
  while (Date.now() - start < maxMs) {
    const s = await app(page, () => ({
      screen: window.__pianoPals.screen,
      waiting: window.__pianoPals.lesson.waiting,
      target: window.__pianoPals.lesson.target,
    }));
    if (s.screen === 'home') return taps;
    const next = page.locator('#next');
    const glow = page.locator('#kb .key.glow');
    if (await next.isVisible()) {
      await tapCenter(page, next);
    } else if (s.waiting === 'input' && (await glow.count())) {
      await press(glow.first());
    } else if (s.waiting === 'input' && s.target?.side) {
      // She has learnt high and low: right side for high, left side for low.
      await press(page.locator('#kb .key.w').nth(s.target.side === 'high' ? -1 : 0));
    } else if (s.waiting === 'input') {
      await press(page.locator('#kb .key.w').first()); // a guess
    } else {
      // Pip is talking or playing: nothing to tap yet, and that's fine for a little while.
      stuckSince ??= Date.now();
      expect(Date.now() - stuckSince, `nothing to tap (waiting=${s.waiting})`).toBeLessThan(8_000);
      await page.waitForTimeout(100);
      continue;
    }
    stuckSince = null;
    taps++;
    await page.waitForTimeout(120);
  }
  throw new Error('lesson did not finish');
}

test("first session: egg, Pip's hello, the Play star, a whole lesson, stars", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await firstTap(page);

  // 1. Chime and Pip's hello, out loud, telling her what to do.
  await expect.poll(() => app(page, () => window.__pianoPals.audio.played.slice(0, 3))).toEqual([60, 64, 67]);
  await expect.poll(() => said(page)).toContain('hello.0');
  await expect(page.locator('#bubble')).toContainText('Tap the star'); // Pip says what to do, never asks

  // 2. No dead end: the golden Play star is there, big and on screen.
  const play = page.getByRole('button', { name: 'Play', exact: true });
  await expect(play).toBeVisible();
  const box = await play.boundingBox();
  expect(box.width).toBeGreaterThanOrEqual(150);
  expect(box.y + box.height).toBeLessThanOrEqual(820);

  // 3. Free play first is fine: keys sound, and Pip hops for her first note.
  await tapCenter(page, page.locator('#kb .key[data-midi="60"]'));
  await expect.poll(() => app(page, () => window.__pianoPals.audio.played.at(-1))).toBe(60);
  await expect.poll(() => app(page, () => window.__pianoPals.pose)).toBe('hop');

  // 4. The ear button says Pip's line again.
  const before = (await said(page)).length;
  await tapCenter(page, page.locator('#ear'));
  await expect.poll(async () => (await said(page)).length).toBe(before + 1);

  // 5. Play: the iPad starts listening to her real piano, and Pip tells her so.
  await tapCenter(page, play);
  await expect.poll(() => app(page, () => window.__pianoPals.screen)).toBe('lesson');
  await expect(page.locator('#listen')).toBeVisible();
  await expect.poll(() => said(page)).toEqual(expect.arrayContaining([expect.stringMatching(/^listen\.start/)]));
  expect((await app(page, () => window.__pianoPals.mic.candidates)).length).toBeGreaterThan(10);

  // 6. Lesson 1 (high and low) from start to finish, played on her real piano.
  await expect(page.locator('#dots .dot')).toHaveCount(3);
  await expect.poll(() => said(page)).toEqual(expect.arrayContaining([expect.stringMatching(/^highlow\.prompt/)]));
  const taps = await playLesson(page, { via: 'piano' });
  expect(taps).toBeGreaterThan(5);

  // 7. Back home with stars, and Lesson 1 is saved as passed.
  await expect(page.locator('#reward')).toBeVisible();
  const p = await app(page, () => window.__pianoPals.progress());
  expect(p.lessons['high-and-low'].passed).toBe(true);
  expect(p.lessons['high-and-low'].stars).toBeGreaterThanOrEqual(1);
  expect(errors).toEqual([]);
});

test('mic refused: she taps the screen instead; closing mid-lesson resumes; next Play opens the next lesson', async ({
  page,
}) => {
  test.setTimeout(150_000);
  await firstTap(page, '&mic=deny');
  const play = page.getByRole('button', { name: 'Play', exact: true });
  await tapCenter(page, play);
  await expect.poll(() => app(page, () => window.__pianoPals.lesson.waiting)).toBe('input');
  await expect(page.locator('#listen')).toBeHidden();
  expect(await said(page)).toEqual(expect.arrayContaining([expect.stringMatching(/^listen\.screen/)]));

  // Close: home again, her place kept.
  await tapCenter(page, page.getByRole('button', { name: 'Close' }));
  await expect.poll(() => app(page, () => window.__pianoPals.screen)).toBe('home');
  expect((await app(page, () => window.__pianoPals.progress())).resume.lessonId).toBe('high-and-low');

  // Play again: the same lesson, then finish it.
  await tapCenter(page, play);
  await expect.poll(() => app(page, () => window.__pianoPals.screen)).toBe('lesson');
  await playLesson(page);
  expect((await app(page, () => window.__pianoPals.progress())).resume).toBeNull();

  // The next Play opens Lesson 2 (bunny ears).
  await page.waitForTimeout(300);
  await tapCenter(page, play);
  await expect.poll(() => app(page, () => window.__pianoPals.screen)).toBe('lesson');
  await expect(page.locator('#dots .dot')).toHaveCount(5); // Lesson 2 has five parts
});

test('the real app (real sound) gets from hello into a lesson with no errors', async ({ page }) => {
  test.setTimeout(60_000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/');
  const egg = page.getByRole('button', { name: 'Tap to play' });
  await expect(egg).toBeVisible();
  await tapCenter(page, egg); // the moment it shows, like an eager child
  const play = page.getByRole('button', { name: 'Play', exact: true });
  await expect(play).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(600); // a child's pause after Pip's hello

  // A key on screen makes real sound (measured at the speakers' input).
  await page.evaluate(() => {
    window.__meter = new window.Tone.Meter({ normalRange: true });
    window.Tone.getDestination().connect(window.__meter);
  });
  await tapCenter(page, page.locator('#kb .key[data-midi="60"]'));
  await expect.poll(() => page.evaluate(() => window.__meter.getValue()), { timeout: 5_000 }).toBeGreaterThan(0.001);

  await tapCenter(page, play);
  // Pip says she's listening to the real piano, or (no mic in this browser) to tap the screen.
  await expect(page.locator('#bubble')).toContainText(/listening|screen/, { timeout: 15_000 });
  await expect(page.locator('#dots .dot')).toHaveCount(3, { timeout: 20_000 });
  await expect(page.getByRole('button', { name: 'Close' })).toBeVisible();
  // The first part (find high or low) glows a key to tap.
  await expect(page.locator('#kb .key.glow').first()).toBeVisible({ timeout: 20_000 });
  await tapCenter(page, page.locator('#kb .key.glow').first());
  expect(errors).toEqual([]);
});
