// Decode the Salamander piano samples (CC-BY 3.0, real recorded grand piano) into short raw PCM
// fixtures for detection tests: 32 kHz, mono, 16-bit little-endian, 0.5 s from the key strike.
// Usage: node tools/fixtures/make-piano-fixtures.mjs   (needs ffmpeg; output is committed)
import { execFileSync } from 'node:child_process';
import { readdirSync, writeFileSync, mkdirSync } from 'node:fs';

const SRC = 'assets/samples/salamander';
const OUT = 'tests/fixtures/piano';
const SR = 32000;
mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(SRC).filter((x) => x.endsWith('.mp3'))) {
  const pcm = execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-i',
    `${SRC}/${f}`,
    '-af',
    'silenceremove=start_periods=1:start_threshold=-45dB',
    '-t',
    '0.5',
    '-ac',
    '1',
    '-ar',
    String(SR),
    '-f',
    's16le',
    '-',
  ]);
  writeFileSync(`${OUT}/${f.replace('.mp3', '.pcm')}`, pcm);
  console.log(f, pcm.length);
}
