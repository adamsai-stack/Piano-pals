// The real app hears her real piano (D-019): a recorded piano in a simulated living room is fed in as
// the microphone, and during Lesson 1 the app must light the keys it hears and count them in the lesson.
import { test, expect, chromium } from '@playwright/test';
import { writeFileSync, mkdirSync } from 'node:fs';
import { hear } from '../helpers/rooms.js';

const SR = 48000;

/** Quiet first (Pip's hello and intro), then a high G and a low A, again and again. */
function lessonWav(path) {
  const lead = 8;
  const notes = Array.from({ length: 14 }, (_, i) => (i % 2 ? 57 : 67));
  const step = 3.2; // a note, Pip answers, the next note
  const x = new Float32Array(Math.round(SR * (lead + step * notes.length + 1)));
  notes.forEach((m, i) => {
    const note = hear(m, 'livingRoom', { seed: 300 + i });
    const at = Math.round(SR * (lead + i * step));
    for (let k = 0; k < note.length && at + k < x.length; k++) x[at + k] += note[k];
  });
  const b = Buffer.alloc(44 + x.length * 2);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + x.length * 2, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24);
  b.writeUInt32LE(SR * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write('data', 36);
  b.writeUInt32LE(x.length * 2, 40);
  x.forEach((v, i) => b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32767))), 44 + i * 2));
  writeFileSync(path, b);
}

test('in a lesson, the real app hears her real piano and lights the keys it hears', async ({
  browserName,
  baseURL,
}, info) => {
  test.skip(browserName !== 'chromium', 'Chromium can feed a sound file in as the microphone');
  test.setTimeout(90_000);
  mkdirSync(info.outputDir, { recursive: true });
  const wav = info.outputPath('lesson-piano.wav');
  lessonWav(wav);
  const browser = await chromium.launch({
    ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}),
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      `--use-file-for-fake-audio-capture=${wav}%noloop`,
    ],
  });
  try {
    const page = await (
      await browser.newContext({ permissions: ['microphone'], viewport: { width: 1180, height: 820 }, hasTouch: true })
    ).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${baseURL}/?nosw`);
    const tap = async (loc) => {
      const b = await loc.boundingBox();
      await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    };
    await expect(page.getByRole('button', { name: 'Tap to play' })).toBeVisible();
    await tap(page.getByRole('button', { name: 'Tap to play' }));
    const play = page.getByRole('button', { name: 'Play', exact: true });
    await expect(play).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(500);
    // Record every key that lights up without a finger on the screen: that's the mic.
    await page.evaluate(() => {
      window.__lit = [];
      new MutationObserver((ms) => {
        for (const m of ms) if (m.target.classList?.contains('lit')) window.__lit.push(Number(m.target.dataset.midi));
      }).observe(document.querySelector('#kb'), { subtree: true, attributes: true, attributeFilter: ['class'] });
    });
    await tap(play);
    await expect(page.locator('#listen')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('#bubble')).toContainText("I'm listening");
    // The lesson moves on because of what it hears: a dot fills, or Pip answers a note.
    await expect
      .poll(() => page.evaluate(() => [...new Set(window.__lit)].sort()), { timeout: 45_000 })
      .toEqual(expect.arrayContaining([57, 67]));
    expect(errors).toEqual([]);
  } finally {
    await browser.close();
  }
});
