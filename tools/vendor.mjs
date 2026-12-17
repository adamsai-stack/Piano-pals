// Copies Tone.js into vendor/ and downloads the Salamander piano samples we use.
// Run once with `npm run vendor`; the results are committed so the app needs no network.
import { copyFile, writeFile, mkdir, access } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const tonePkg = require('tone/package.json');
const toneBuild = require.resolve('tone/build/Tone.js');
await mkdir('vendor', { recursive: true });
await copyFile(toneBuild, 'vendor/Tone.js');
console.log(`vendor/Tone.js <- tone@${tonePkg.version}`);

// Salamander Grand Piano V3 by Alexander Holm, CC-BY 3.0, via the Tone.js audio repo.
// One sample every minor third from C2 to C7 covers the default 61-key range.
const BASE = 'https://raw.githubusercontent.com/Tonejs/audio/master/salamander/';
const names = [];
for (let o = 2; o <= 6; o++) names.push(`C${o}`, `Ds${o}`, `Fs${o}`, `A${o}`);
names.push('C7');
const dir = 'assets/samples/salamander/';
await mkdir(dir, { recursive: true });
for (const n of names) {
  const file = `${dir}${n}.mp3`;
  try {
    await access(file);
    continue;
  } catch {
    /* not downloaded yet */
  }
  const res = await fetch(BASE + n + '.mp3');
  if (!res.ok) throw new Error(`${n}: HTTP ${res.status}`);
  await writeFile(file, Buffer.from(await res.arrayBuffer()));
  console.log('downloaded', file);
}
