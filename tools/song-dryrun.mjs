// npm run songs:check — validates every song and renders a WAV preview of each to tools/out/.
// Exits non-zero on any error (used by CI). See SPEC section 15.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import Ajv from 'ajv';
import { checkSong } from '../src/engine/song-check.js';
import { toMidi, midiToHz } from '../src/audio/notes.js';

const data = JSON.parse(readFileSync('data/songs.json', 'utf8'));
const schema = JSON.parse(readFileSync('data/schemas/songs.schema.json', 'utf8'));
const ajv = new Ajv({ allErrors: true, strictTuples: false });
const validate = ajv.compile(schema);
let failed = false;
if (!validate(data)) {
  failed = true;
  for (const e of validate.errors) console.error(`schema: ${e.instancePath} ${e.message}`);
}

const ids = new Set();
const rows = [];
for (const song of data.songs ?? []) {
  if (ids.has(song.id)) {
    console.error(`duplicate id ${song.id}`);
    failed = true;
  }
  ids.add(song.id);
  const { errors, warnings, stats } = checkSong(song);
  if (errors.length) failed = true;
  rows.push({ song, errors, warnings, stats });
}

const pad = (s, n) => String(s).padEnd(n);
console.log(
  `\n${pad('song', 30)}${pad('world', 7)}${pad('status', 13)}${pad('notes', 7)}${pad('bars', 6)}${pad('secs', 6)}diff`,
);
for (const { song, errors, warnings, stats } of rows) {
  console.log(
    `${pad(song.id, 30)}${pad(song.world, 7)}${pad(song.status, 13)}${pad(stats.notes, 7)}${pad(stats.bars, 6)}${pad(stats.seconds, 6)}${stats.difficulty}`,
  );
  errors.forEach((e) => console.log(`   ✗ ${e}`));
  warnings.forEach((w) => console.log(`   ! ${w}`));
}

// WAV preview: melody plus soft chords, so Adam can verify by ear before marking a song "verified".
const CHORD = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11] };
function render(song, sr = 22050) {
  const spb = 60 / song.tempo;
  const total = song.notes.reduce((t, [, d]) => t + d, 0) * spb + 1.5;
  const buf = new Float32Array(Math.ceil(total * sr));
  const tone = (f, start, dur, amp) => {
    const s0 = Math.floor(start * sr);
    const n = Math.floor((dur + 0.6) * sr);
    for (let i = 0; i < n && s0 + i < buf.length; i++) {
      const t = i / sr;
      const env = Math.min(1, t / 0.005) * Math.exp(-t * (t < dur ? 2.5 : 9));
      buf[s0 + i] += amp * env * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t));
    }
  };
  let t = 0;
  for (const [n, d] of song.notes) {
    if (n !== 'rest') tone(midiToHz(toMidi(n)), t, d * spb * 0.95, 0.35);
    t += d * spb;
  }
  t = 0;
  for (const [c, d] of song.chords ?? []) {
    const m = /^([A-G][b#]?)(.*)$/.exec(c);
    const root = toMidi(`${m[1]}3`);
    for (const iv of CHORD[m[2]] ?? CHORD['']) tone(midiToHz(root + iv), t, d * spb * 0.9, 0.07);
    t += d * spb;
  }
  const out = Buffer.alloc(44 + buf.length * 2);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + buf.length * 2, 4);
  out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(sr, 24);
  out.writeUInt32LE(sr * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(buf.length * 2, 40);
  for (let i = 0; i < buf.length; i++) out.writeInt16LE(Math.max(-1, Math.min(1, buf[i])) * 32767, 44 + i * 2);
  return out;
}
if (!process.argv.includes('--no-audio')) {
  mkdirSync('tools/out', { recursive: true });
  for (const { song, errors } of rows) if (!errors.length) writeFileSync(`tools/out/${song.id}.wav`, render(song));
  console.log('\nWAV previews in tools/out/');
}
console.log(failed ? '\nSong check FAILED' : `\nSong check passed (${rows.length} songs)`);
process.exit(failed ? 1 : 0);
