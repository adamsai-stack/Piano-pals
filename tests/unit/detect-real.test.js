// The mic pipeline on real recorded piano notes in simulated rooms (no piano needed).
// Bar from SPEC Phase 2: 9 in 10 notes heard, fewer than 1 in 20 heard as the wrong key.
import { describe, it, expect } from 'vitest';
import { detectPitch, candidateSet } from '../../src/audio/detect/pitch.js';
import { createOnsetDetector, rms, noiseFloorFrom } from '../../src/audio/detect/onset.js';
import { toMidi, toName } from '../../src/audio/notes.js';
import { hear, ROOMS } from '../helpers/rooms.js';

const SR = 48000;
const WIN = Math.round(SR * 0.085); // the mic's 85 ms window
const KEYS = [];
for (let m = toMidi('C3'); m <= toMidi('C6'); m++) KEYS.push(m);

/** Like the mic: find the strike with the onset detector, then analyse 85 ms that starts just before it. */
function listen(x) {
  const frame = 512;
  const levels = [];
  for (let i = 0; i + frame <= x.length; i += frame) levels.push(rms(x.subarray(i, i + frame)));
  const det = createOnsetDetector({ noiseFloor: Math.max(0.0005, noiseFloorFrom(levels.slice(0, 1)) * 0.5) });
  let at = -1;
  levels.forEach((l, k) => at < 0 && det.push(l, k * ((frame / SR) * 1000)) && (at = k * frame));
  return at;
}

function run(room) {
  let hits = 0;
  let wrong = 0;
  let missedStrike = 0;
  const errors = [];
  for (const m of KEYS) {
    // A quarter second of the room (noise, talking) before the key is struck, then the note.
    const x = hear(m, room, { leadMs: 250 });
    const at = listen(x);
    if (at < 0) {
      missedStrike++;
      errors.push(`${toName(m)}: no strike`);
      continue;
    }
    const start = Math.max(0, at - 480);
    const { midi } = detectPitch(x.slice(start, start + WIN), SR, candidateSet([m], { spread: 13 })); // both octaves on offer, as in a lesson;
    if (midi === m) hits++;
    else if (midi !== null) {
      wrong++;
      errors.push(`${toName(m)}→${toName(midi)}`);
    }
  }
  return { hitRate: hits / KEYS.length, wrongRate: wrong / KEYS.length, missedStrike, errors };
}

describe('hearing a real piano without a piano', { timeout: 60_000 }, () => {
  const report = {};
  for (const [room, { label, reportOnly }] of Object.entries(ROOMS)) {
    it(`${label}: ${reportOnly ? 'report only' : '9 in 10 heard, no wrong keys'}`, () => {
      const r = run(room);
      report[label] =
        `${Math.round(r.hitRate * 100)}% heard, ${Math.round(r.wrongRate * 100)}% wrong` +
        (r.errors.length ? ` (${r.errors.slice(0, 6).join(', ')})` : '');
      console.log(`${label}: ${report[label]}`);
      if (reportOnly) return;
      expect(r.hitRate).toBeGreaterThanOrEqual(0.9);
      expect(r.wrongRate).toBeLessThan(0.05);
    });
  }
});
