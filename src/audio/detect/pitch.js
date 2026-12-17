// Candidate-set pitch detection (SPEC section 9). Pure.
// Scores only the keys near the current activity and returns the strongest clear winner,
// or null for "not sure".
import { goertzel, hann } from './goertzel.js';
import { midiToHz } from '../notes.js';

const HARMONIC_WEIGHTS = [1, 0.6, 0.4, 0.25];

/**
 * Score one candidate key: weighted sum of power at its first harmonics.
 * `profile` (from calibration) can override the weights and the tuning of a key.
 */
function scoreKey(samples, sampleRate, midi, win, profile) {
  const f0 = profile?.f0 ?? midiToHz(midi);
  const weights = profile?.weights ?? HARMONIC_WEIGHTS;
  let score = 0;
  let fundamental = 0;
  for (let h = 0; h < weights.length; h++) {
    const p = goertzel(samples, sampleRate, f0 * (h + 1), win);
    if (h === 0) fundamental = p;
    score += weights[h] * p;
  }
  return { midi, score, fundamental };
}

/**
 * @param {Float32Array} samples  ~60-100 ms of audio starting just after a strike
 * @param {number} sampleRate
 * @param {number[]} candidates  MIDI numbers to consider (about 12-15 keys)
 * @param {object} [opts]
 * @param {number} [opts.clearRatio=1.6] winner must beat the runner-up by this factor
 * @param {number} [opts.octaveFundamental=0.15] a lower octave wins only if its own
 *   fundamental has at least this share of the winner's fundamental power
 * @param {Record<number,object>} [opts.profiles] per-key calibration profiles
 * @returns {{ midi: number|null, scores: {midi:number, score:number, fundamental:number}[] }}
 */
export function detectPitch(
  samples,
  sampleRate,
  candidates,
  { clearRatio = 1.6, octaveFundamental = 0.15, profiles = {} } = {},
) {
  const win = hann(samples.length);
  const scores = candidates
    .map((midi) => scoreKey(samples, sampleRate, midi, win, profiles[midi]))
    .sort((a, b) => b.score - a.score);
  let winner = scores[0];
  if (!winner || winner.score <= 0) return { midi: null, scores };
  // Octave check: a played C3 rings strongly at C4 (its 2nd harmonic). If the key an octave
  // below has a real fundamental of its own, it is the key that was played.
  const below = scores.find((s) => s.midi === winner.midi - 12);
  if (below && below.fundamental >= winner.fundamental * octaveFundamental) winner = below;
  // Rival: the best other key, ignoring the winner's own octave above (expected to ring).
  const rival = scores.find((s) => s !== winner && s.midi !== winner.midi + 12);
  const clear = !rival || winner.score >= rival.score * clearRatio;
  return { midi: clear ? winner.midi : null, scores };
}

/** Candidate set: the given keys plus `spread` neighbours on each side, inside the keyboard. */
export function candidateSet(midis, { spread = 2, low = 21, high = 108 } = {}) {
  const set = new Set();
  for (const m of midis) for (let d = -spread; d <= spread; d++) if (m + d >= low && m + d <= high) set.add(m + d);
  return [...set].sort((a, b) => a - b);
}
