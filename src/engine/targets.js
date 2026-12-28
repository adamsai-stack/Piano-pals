// What counts as "the right key". Pure.
// A target is one of:
//   { pc: ['C'] }            any key with that note name, any octave (D-002)
//   { group: 'bunny' }       either key of any group of 2 black keys
//   { group: 'trees' }       any key of any group of 3 black keys
//   { side: 'high' | 'low' } right or left of middle C
//   { midi: 60 }             one exact key
import { pitchClass, toName } from '../audio/notes.js';

const GROUPS = { bunny: ['C#', 'D#'], trees: ['F#', 'G#', 'A#'] };

export function matches(target, midi) {
  if (target.midi != null) return midi === target.midi;
  if (target.side) return target.side === 'high' ? midi >= 60 : midi < 60;
  const pc = pitchClass(toName(midi));
  if (target.group) return GROUPS[target.group].includes(pc);
  if (target.pc) return target.pc.map((p) => pitchClass(`${p}4`)).includes(pc);
  return false;
}

/** Keys to light up for a target, within a visible range. */
export function keysFor(target, low, high) {
  const out = [];
  for (let m = low; m <= high; m++) if (matches(target, m)) out.push(m);
  return out;
}

/** Stable key for per-target accuracy ("C", "group:bunny", "side:high"). */
export function targetKey(t) {
  if (t.midi != null) return toName(t.midi);
  if (t.side) return `side:${t.side}`;
  if (t.group) return `group:${t.group}`;
  return t.pc.join('/');
}
