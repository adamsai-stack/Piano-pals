// Song checks shared by the dry-run tool (npm run songs:check) and, later, the song editor.
// Pure: takes song data, returns problems. See SPEC section 15.
import { toMidi, pitchClass } from '../audio/notes.js';

/** Note names a child knows by the end of each world (any octave: SPEC decision D-002). */
export const WORLD_KNOWS = {
  1: ['C#', 'D#', 'F#', 'G#', 'A#'],
  2: ['C', 'D', 'E'],
  3: ['F', 'G'],
  4: ['A', 'B'],
};
export function knownBy(world) {
  if (world >= 5) return null; // everything
  const out = new Set();
  for (let w = 1; w <= world; w++) WORLD_KNOWS[w]?.forEach((n) => out.add(n));
  return out;
}

const sum = (pairs) => pairs.reduce((t, [, d]) => t + d, 0);

/**
 * @param {object} song one entry of data/songs.json
 * @param {{low:string, high:string}} keyboard the configured keyboard range
 * @returns {{errors:string[], warnings:string[], stats:object}}
 */
export function checkSong(song, keyboard = { low: 'C2', high: 'C7' }) {
  const errors = [];
  const warnings = [];
  const pitched = song.notes.filter(([n]) => n !== 'rest');
  let midis = [];
  try {
    midis = pitched.map(([n]) => toMidi(n));
  } catch (e) {
    errors.push(e.message);
  }

  // keysNeeded must list exactly the keys the melody uses.
  const used = [...new Set(pitched.map(([n]) => n))].sort();
  const listed = [...song.keysNeeded].sort();
  if (used.join() !== listed.join())
    errors.push(`keysNeeded ${listed.join(' ')} does not match notes used ${used.join(' ')}`);

  // Rhythm: after any pickup, the melody fills whole bars, and the chords last as long as the melody.
  const beats = sum(song.notes);
  const bar = song.beatsPerBar ?? 4;
  const afterPickup = beats - (song.pickupBeats ?? 0);
  if (Math.abs(afterPickup / bar - Math.round(afterPickup / bar)) > 1e-9)
    warnings.push(`melody is ${beats} beats, not whole bars of ${bar}`);
  if (song.chords?.length && Math.abs(sum(song.chords) - beats) > 1e-9)
    errors.push(`chords last ${sum(song.chords)} beats but the melody lasts ${beats}`);

  // Range: fits the keyboard?
  const lo = Math.min(...midis);
  const hi = Math.max(...midis);
  if (midis.length && (lo < toMidi(keyboard.low) || hi > toMidi(keyboard.high)))
    warnings.push(`needs ${keyboard.low}–${keyboard.high} to be shifted an octave (range ${lo}–${hi})`);

  // Teaching: are all note names taught by the song's world?
  const known = knownBy(song.world);
  if (known) {
    const missing = [...new Set(pitched.map(([n]) => pitchClass(n)))].filter((p) => !known.has(p));
    if (missing.length) errors.push(`world ${song.world} has not taught ${missing.join(' ')}`);
  }

  const leaps = midis.slice(1).map((m, i) => Math.abs(m - midis[i]));
  const stats = {
    notes: pitched.length,
    beats,
    bars: afterPickup / bar,
    range: midis.length ? hi - lo : 0,
    seconds: Math.round((beats * 60) / (song.tempo || 90)),
    // Rough difficulty: length, distinct keys, leaps, short notes.
    difficulty: Math.round(
      pitched.length / 8 +
        used.length * 1.5 +
        leaps.filter((l) => l > 2).length +
        song.notes.filter(([, d]) => d < 1).length / 4,
    ),
  };
  return { errors, warnings, stats };
}
