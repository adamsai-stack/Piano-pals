import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { checkSong, knownBy } from '../../src/engine/song-check.js';

const base = {
  id: 't',
  title: 'T',
  world: 2,
  tempo: 80,
  beatsPerBar: 4,
  keysNeeded: ['C4', 'D4', 'E4'],
  notes: [
    ['E4', 1],
    ['D4', 1],
    ['C4', 2],
  ],
  chords: [['C', 4]],
};

describe('checkSong', () => {
  it('passes a correct song', () => {
    const r = checkSong(base);
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([]);
    expect(r.stats.bars).toBe(1);
  });
  it('catches keysNeeded that do not match the notes', () => {
    expect(checkSong({ ...base, keysNeeded: ['C4', 'D4'] }).errors[0]).toMatch(/keysNeeded/);
  });
  it('warns about part bars and catches chord length mismatch', () => {
    const r = checkSong({ ...base, notes: [...base.notes, ['C4', 1]] });
    expect(r.warnings[0]).toMatch(/whole bars/);
    expect(r.errors[0]).toMatch(/chords/);
  });
  it('flags notes the world has not taught yet (any octave counts)', () => {
    const r = checkSong({ ...base, notes: [['G4', 4]], keysNeeded: ['G4'] });
    expect(r.errors[0]).toMatch(/not taught G/);
    expect(checkSong({ ...base, notes: [['C5', 4]], keysNeeded: ['C5'] }).errors).toEqual([]);
  });
  it('treats flats and sharps as the same black key', () => {
    expect(knownBy(1).has('A#')).toBe(true);
    expect(checkSong({ ...base, world: 1, notes: [['Bb4', 4]], keysNeeded: ['Bb4'], chords: [] }).errors).toEqual([]);
  });
  it('warns when a song is outside the keyboard', () => {
    expect(checkSong(base, { low: 'F4', high: 'C5' }).warnings[0]).toMatch(/shifted/);
  });
  it('all bundled songs pass', () => {
    const { songs } = JSON.parse(readFileSync('data/songs.json', 'utf8'));
    for (const s of songs) expect(checkSong(s).errors, s.id).toEqual([]);
  });
});

describe('release plumbing', () => {
  it('sw.js cache version matches src/version.js', async () => {
    const { VERSION } = await import('../../src/version.js');
    const sw = readFileSync('sw.js', 'utf8');
    expect(sw).toContain(`const CACHE_VERSION = '${VERSION}'`);
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    expect(pkg.version).toBe(VERSION);
  });
  it('every file the service worker precaches exists', async () => {
    const { existsSync } = await import('node:fs');
    const sw = readFileSync('sw.js', 'utf8');
    const list = [...sw.matchAll(/'((?:phase0|src|vendor|assets)\/[^']+)'/g)].map((m) => m[1]);
    expect(list.length).toBeGreaterThan(10);
    for (const f of list) expect(existsSync(f.endsWith('/') ? f + 'index.html' : f), f).toBe(true);
  });
});
