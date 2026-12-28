import { describe, it, expect } from 'vitest';
import { windowFor, layout, labelFor, whites, DEFAULT_RANGE, WINDOW_WHITES } from '../../src/ui/keyboard-layout.js';
import { isBlack } from '../../src/audio/notes.js';

describe('keyboard window (ST-004, SPEC 4.2)', () => {
  it('shows about 1.5 octaves around middle C by default', () => {
    const w = windowFor([]);
    expect(whites(w.lo, w.hi)).toHaveLength(WINDOW_WHITES);
    expect(w.lo).toBeLessThanOrEqual(60);
    expect(w.hi).toBeGreaterThanOrEqual(67);
  });
  it('contains every note in use and starts and ends on white keys', () => {
    for (const notes of [
      [60, 62, 64],
      [48, 50],
      [72, 76, 79],
      [61, 63],
      [55, 72],
    ]) {
      const w = windowFor(notes);
      for (const n of notes) {
        expect(n).toBeGreaterThanOrEqual(w.lo);
        expect(n).toBeLessThanOrEqual(w.hi);
      }
      expect(isBlack(w.lo) || isBlack(w.hi)).toBe(false);
    }
  });
  it('stays inside the keyboard at both ends', () => {
    expect(windowFor([36]).lo).toBe(DEFAULT_RANGE.low);
    expect(windowFor([96]).hi).toBe(DEFAULT_RANGE.high);
  });
  it('works for any keyboard size, including tiny ones', () => {
    const small = windowFor([60], { low: 53, high: 77 }); // 25 keys, F3–F5
    expect(small.lo).toBeGreaterThanOrEqual(53);
    expect(small.hi).toBeLessThanOrEqual(77);
    expect(windowFor([], { low: 60, high: 71 })).toEqual({ lo: 60, hi: 71 }); // 12 keys: show them all
  });
  it('lays white keys side by side and black keys over the gaps', () => {
    const keys = layout(60, 76);
    const ws = keys.filter((k) => !k.black);
    expect(ws).toHaveLength(10);
    expect(ws.at(-1).x + ws.at(-1).w).toBeCloseTo(100);
    expect(keys.filter((k) => k.black).map((k) => k.midi)).toEqual([61, 63, 66, 68, 70, 73, 75]);
  });
  it('makes keys at least 60 px on the narrowest iPad', () => {
    // 1024 px wide iPad: stage scale 1024/1180, keyboard inner width 1180 - 2*40 - 2*20.
    const px = ((1180 - 80 - 40) * (1024 / 1180)) / WINDOW_WHITES;
    expect(px).toBeGreaterThanOrEqual(60);
  });
});

describe('key labels (SPEC 4.3)', () => {
  it('follows the label style', () => {
    expect(labelFor(60, 'letters')).toEqual({ text: 'C', color: null });
    expect(labelFor(62, 'letters+colors')).toEqual({ text: 'D', color: '#F08A35' });
    expect(labelFor(64, 'colors')).toEqual({ text: null, color: '#F2C230' });
    expect(labelFor(65, 'none')).toEqual({ text: null, color: null });
    expect(labelFor(61, 'letters').text).toBeNull(); // black keys stay plain
  });
});
