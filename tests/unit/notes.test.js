import { describe, it, expect } from 'vitest';
import { toMidi, toName, hz, pitchClass, isBlack, range } from '../../src/audio/notes.js';

describe('notes', () => {
  it('converts names to MIDI and back', () => {
    expect(toMidi('C4')).toBe(60);
    expect(toMidi('A4')).toBe(69);
    expect(toMidi('Bb3')).toBe(58);
    expect(toMidi('F#5')).toBe(78);
    expect(toName(61)).toBe('C#4');
    expect(toName(61, { flats: true })).toBe('Db4');
    expect(toName(36)).toBe('C2');
  });
  it('rejects bad names', () => {
    expect(() => toMidi('H4')).toThrow();
    expect(() => toMidi('C')).toThrow();
  });
  it('computes frequencies', () => {
    expect(hz('A4')).toBeCloseTo(440);
    expect(hz('C4')).toBeCloseTo(261.63, 1);
  });
  it('gives the pitch class for any octave', () => {
    expect(pitchClass('C2')).toBe('C');
    expect(pitchClass('Db4')).toBe('C#');
  });
  it('knows black keys and ranges', () => {
    expect(isBlack(61)).toBe(true);
    expect(isBlack(60)).toBe(false);
    expect(range('C2', 'C7')).toHaveLength(61);
  });
});
