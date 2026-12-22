// The whole mic chain in a real browser, with no piano: a real recorded piano plays Hot Cross Buns
// in a simulated living room, Chromium feeds it in as the microphone, and the app's mic module
// (getUserMedia -> onset -> pitch) must hear the notes in order.
import { test, expect, chromium } from '@playwright/test';
import { writeFileSync, mkdirSync } from 'node:fs';
import { hear } from '../helpers/rooms.js';
import { toMidi } from '../../src/audio/notes.js';

const SR = 48000;
const SONG = 'E4 D4 C4 E4 D4 C4 C4 C4 D4 D4 E4 D4 C4'.split(' ');

function songWav(path, room) {
  const lead = 3.0; // quiet room first, so the mic can measure it
  const step = 0.6;
  const x = new Float32Array(Math.round(SR * (lead + step * SONG.length + 1)));
  SONG.forEach((n, i) => {
    const note = hear(toMidi(n), room, { seed: 100 + i });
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

for (const room of ['livingRoom', 'talking']) {
  test(`hears Hot Cross Buns from a real piano (${room})`, async ({ browserName, baseURL }, info) => {
    test.skip(browserName !== 'chromium', 'Chromium can feed a sound file in as the microphone');
    test.setTimeout(60_000);
    mkdirSync(info.outputDir, { recursive: true });
    const wav = info.outputPath(`hot-cross-buns-${room}.wav`);
    songWav(wav, room);
    const browser = await chromium.launch({
      ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}),
      args: [
        '--use-fake-device-for-media-stream',
        '--use-fake-ui-for-media-stream',
        `--use-file-for-fake-audio-capture=${wav}%noloop`,
        '--autoplay-policy=no-user-gesture-required',
      ],
    });
    const page = await (await browser.newContext({ permissions: ['microphone'] })).newPage();
    await page.goto(`${baseURL}/phase0/?nosw`);
    const heard = await page.evaluate(async (song) => {
      const { createMic } = await import('/src/audio/mic.js');
      const { candidateSet } = await import('/src/audio/detect/pitch.js');
      const { toMidi, toName } = await import('/src/audio/notes.js');
      const ctx = new AudioContext();
      await ctx.resume();
      const mic = createMic(ctx);
      const notes = [];
      mic.on('note', (n) => notes.push(n.midi == null ? '?' : toName(n.midi)));
      await mic.start();
      await mic.measureNoise(2000);
      mic.setCandidates(candidateSet([...new Set(song)].map(toMidi), { spread: 2 }));
      await new Promise((r) => setTimeout(r, 0.6 * song.length * 1000 + 2500));
      mic.stop();
      return notes;
    }, SONG);
    await browser.close();
    console.log(room, 'heard:', heard.join(' '));
    const wrong = heard.filter((n) => n !== '?' && !SONG.includes(n));
    expect(wrong).toEqual([]);
    // In order: how much of the song shows up as a subsequence of what was heard.
    let i = 0;
    for (const n of heard) if (n === SONG[i]) i++;
    expect(i / SONG.length).toBeGreaterThanOrEqual(0.9);
  });
}
