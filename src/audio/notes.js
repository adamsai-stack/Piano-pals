// Note names, MIDI numbers and frequencies. Pure: no DOM, no audio.
const STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

/** "C4" -> 60, "Bb3" -> 58, "F#5" -> 78. Throws on bad input. */
export function toMidi(name) {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`Bad note name: ${name}`);
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return 12 * (Number(m[3]) + 1) + STEPS[m[1]] + acc;
}

/** 60 -> "C4". Black keys use sharps unless flats=true. */
export function toName(midi, { flats = false } = {}) {
  const names = flats ? FLAT_NAMES : SHARP_NAMES;
  return names[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
}

/** Equal-tempered frequency, A4 = 440 Hz. */
export const midiToHz = (midi, a4 = 440) => a4 * 2 ** ((midi - 69) / 12);
export const hz = (name, a4) => midiToHz(toMidi(name), a4);

/** Letter name without octave ("C#4" -> "C#"), used for "knows the note C" in any octave. */
export const pitchClass = (name) => toName(toMidi(name)).replace(/-?\d+$/, '');

export const isBlack = (midi) => [1, 3, 6, 8, 10].includes(((midi % 12) + 12) % 12);

/** Inclusive list of MIDI numbers between two note names. */
export function range(low, high) {
  const out = [];
  for (let m = toMidi(low); m <= toMidi(high); m++) out.push(m);
  return out;
}
