// Listen-and-respond song mode (SPEC 6.2). Pure: no audio, no clock.
// The song waits for her: right note -> move on; other note -> gentle hint, wait.
import { toMidi, toName, pitchClass } from '../audio/notes.js';

/**
 * @param {object} song entry from data/songs.json
 * @param {object} [o]
 * @param {1|2|3} [o.stars=1] ★ every next note glows · ★★ only the first note · ★★★ none
 * @param {boolean} [o.exactOctave=false] false: the same note name in any octave counts (D-002)
 */
export function createSongPlayer(song, { stars = 1, exactOctave = false } = {}) {
  const notes = song.notes.filter(([n]) => n !== 'rest').map(([n, beats]) => ({ midi: toMidi(n), name: n, beats }));
  let index = 0;
  let missesHere = 0;
  let totalMisses = 0;
  const same = (midi, note) => (exactOctave ? midi === note.midi : pitchClass(toName(midi)) === pitchClass(note.name));

  function view() {
    const done = index >= notes.length;
    const next = done ? null : notes[index];
    // Glow rules; after two misses on one note it glows whatever the star level (SPEC 9 "forgiving").
    const glow = !done && (stars === 1 || (stars === 2 && index === 0) || missesHere >= 2) ? [next.midi] : [];
    return { index, total: notes.length, done, next: next?.midi ?? null, glow, missesHere, totalMisses };
  }

  return {
    notes,
    view,
    /** She played `midi`. Returns { result: 'right' | 'other' | 'done', ...view } */
    input(midi) {
      if (index >= notes.length) return { result: 'done', ...view() };
      if (same(midi, notes[index])) {
        const played = notes[index];
        index++;
        missesHere = 0;
        return { result: index >= notes.length ? 'done' : 'right', played, ...view() };
      }
      missesHere++;
      totalMisses++;
      return { result: 'other', ...view() };
    },
    /** Timings for "Pip plays it first": [{ midi, at (beats), beats }] */
    demo() {
      let at = 0;
      return song.notes.map(([n, beats]) => {
        const e = { midi: n === 'rest' ? null : toMidi(n), at, beats };
        at += beats;
        return e;
      });
    },
    get starsEarned() {
      return index >= notes.length ? stars : 0;
    },
  };
}
