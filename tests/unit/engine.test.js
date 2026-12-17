import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createLesson } from '../../src/engine/lesson-engine.js';
import { createSongPlayer } from '../../src/engine/song-player.js';
import { matches, keysFor } from '../../src/engine/targets.js';
import { passed, lessonStars, createAccuracy } from '../../src/engine/scoring.js';
import { toMidi } from '../../src/audio/notes.js';

const songs = JSON.parse(readFileSync('data/songs.json', 'utf8')).songs;
const songById = (id) => songs.find((s) => s.id === id);
const C = { pc: ['C'] };
const D = { pc: ['D'] };
const E = { pc: ['E'] };

describe('targets', () => {
  it('matches note names in any octave, groups and sides', () => {
    expect(matches(C, 48)).toBe(true);
    expect(matches(C, 72)).toBe(true);
    expect(matches(C, 62)).toBe(false);
    expect(matches({ group: 'bunny' }, toMidi('Eb4'))).toBe(true);
    expect(matches({ group: 'trees' }, toMidi('Bb3'))).toBe(true);
    expect(matches({ group: 'bunny' }, toMidi('F#4'))).toBe(false);
    expect(matches({ side: 'high' }, 72)).toBe(true);
    expect(matches({ side: 'low' }, 59)).toBe(true);
    expect(keysFor(C, 48, 72)).toEqual([48, 60, 72]);
  });
});

describe('scoring', () => {
  it('uses band thresholds: 3 of 5 for ages 4-5, 4 of 5 for 6-8', () => {
    expect(passed({ find: 'band' }, { find: 3 }, '4-5')).toBe(true);
    expect(passed({ find: 'band' }, { find: 3 }, '6-8')).toBe(false);
    expect(passed({ song: 1 }, { song: 0 }, '4-5')).toBe(false);
  });
  it('gives stars for mastery, not time', () => {
    expect(lessonStars({ find: 'band', echo: 'band' }, { find: 5, echo: 5 }, '4-5')).toBe(3);
    expect(lessonStars({ find: 'band', echo: 'band' }, { find: 5, echo: 4 }, '4-5')).toBe(2);
    expect(lessonStars({ find: 'band', echo: 'band' }, { find: 3, echo: 3 }, '4-5')).toBe(1);
    expect(lessonStars({ find: 'band' }, { find: 2 }, '4-5')).toBe(0);
  });
  it('tracks per-key accuracy and picks weakest first', () => {
    const a = createAccuracy();
    for (let i = 0; i < 4; i++) a.record(C, true);
    a.record(D, false);
    a.record(D, true);
    expect(a.weakest([C, D, E], 2)).toEqual([D, E]); // D 50%, E untried (0.5), C 100%
    expect(createAccuracy(a.toJSON()).rate(C)).toBe(1);
  });
});

describe('song player', () => {
  const hcb = songById('hot-cross-buns');
  it('waits for the right note and accepts any octave', () => {
    const p = createSongPlayer(hcb);
    expect(p.input(toMidi('E5')).result).toBe('right');
    expect(p.input(toMidi('C4')).result).toBe('other');
    expect(p.view().index).toBe(1); // still waiting for D
    expect(p.input(toMidi('D4')).result).toBe('right');
  });
  it('glows by star level, and after two misses at any level', () => {
    expect(createSongPlayer(hcb, { stars: 1 }).view().glow).toEqual([64]);
    const two = createSongPlayer(hcb, { stars: 2 });
    expect(two.view().glow).toEqual([64]);
    two.input(64);
    expect(two.view().glow).toEqual([]);
    const three = createSongPlayer(hcb, { stars: 3 });
    expect(three.view().glow).toEqual([]);
    three.input(70);
    three.input(70);
    expect(three.view().glow).toEqual([64]);
  });
  it('finishes and reports stars', () => {
    const p = createSongPlayer(hcb, { stars: 2 });
    let r;
    for (const n of p.notes) r = p.input(n.midi);
    expect(r.result).toBe('done');
    expect(p.starsEarned).toBe(2);
  });
});

/** Plays a lesson automatically. `skill` = chance of a right key; misses press a wrong key. */
function autoplay(lesson, { skill = 1, seed = 7, band = '4-5' } = {}) {
  let s = seed;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const attempts = [];
  const L = createLesson(lesson, { band, seed, songs: songById, known: [C], onAttempt: (a) => attempts.push(a) });
  let f = L.start();
  const frames = [f];
  let guard = 0;
  let wanted = null;
  while (!f.finished && guard++ < 1000) {
    if (f.wait === 'demo' || f.wait === 'tap') {
      wanted = f.demo ? f.demo.map((d) => d.midi).filter((m) => m != null) : null;
      f = L.ack();
    } else {
      const right = f.progressInSong?.next ?? f.glow?.[0] ?? wanted?.shift() ?? targetMidi(lesson, f);
      const key = rand() < skill ? right : right + 1;
      f = L.input(key) ?? L.ack();
    }
    frames.push(f);
  }
  return { f, frames, attempts, L };
}
function targetMidi(lesson, f) {
  const t = f.vars?.target ?? { pc: ['C'] };
  return keysFor(t, 48, 76)[0];
}

const L8 = {
  id: 'meet-e',
  pass: { find: 'band', song: 1 },
  phases: [
    { type: 'warmup', count: 2 },
    { type: 'meet', target: E, story: 'key.e' },
    { type: 'find', targets: [C, D, E] },
    { type: 'together', patterns: [[E, D, C]] },
    { type: 'echo', targets: [C, D, E] },
    { type: 'song', song: 'hot-cross-buns', demoFirst: true },
    { type: 'celebrate' },
  ],
};

describe('lesson engine', () => {
  it('a perfect player passes with 3 stars and visits every phase in order', () => {
    const { f, frames } = autoplay(L8, { skill: 1 });
    expect(f.finished).toBe(true);
    expect(f.passed).toBe(true);
    expect(f.stars).toBe(3);
    const seen = [...new Set(frames.map((x) => x.phaseType).filter(Boolean))];
    expect(seen).toEqual(['warmup', 'meet', 'find', 'together', 'echo', 'song', 'celebrate']);
  });

  it('a messy kid player always finishes, with no stuck states, at several seeds', () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const { f } = autoplay(L8, { skill: 0.6, seed });
      expect(f.finished, `seed ${seed}`).toBe(true);
    }
  });

  it('misses get a hint, then help with a glow after two misses (no failure screen)', () => {
    const L = createLesson(
      { id: 'f', pass: { find: 'band' }, phases: [{ type: 'find', targets: [D], hints: ['none'] }] },
      { songs: songById },
    );
    let f = L.start();
    expect(f.glow).toEqual([]);
    f = L.input(60);
    expect(f.say).toBe('find.miss');
    expect(f.glow).toEqual([]);
    f = L.input(60);
    expect(f.say).toBe('find.help');
    expect(f.glow).toEqual([50, 62, 74]);
    f = L.input(62);
    expect(f.result).toBe('right');
    expect(f.say).toBe('find.rightAfterHelp');
  });

  it('hints fade slowly for ages 4-5: glow, glow, label, label, none', () => {
    const L = createLesson({ id: 'f', pass: {}, phases: [{ type: 'find', targets: [C] }] }, { songs: songById });
    const shown = [];
    let f = L.start();
    for (let i = 0; i < 5; i++) {
      shown.push(f.glow.length ? 'glow' : f.labels ? 'label' : 'none');
      f = L.input(60);
    }
    expect(shown).toEqual(['glow', 'glow', 'label', 'label', 'none']);
  });

  it('failing the gate finishes the lesson without passing and without an error', () => {
    const { f } = autoplay({ id: 'x', pass: { find: 'band' }, phases: [{ type: 'find', targets: [C] }] }, { skill: 0 });
    expect(f.finished).toBe(true);
    expect(f.passed).toBe(false);
    expect(f.stars).toBe(0);
  });

  it('skips the warm-up when nothing is known yet', () => {
    const L = createLesson(
      { id: 'w', pass: {}, phases: [{ type: 'warmup' }, { type: 'celebrate' }] },
      { songs: songById },
    );
    expect(L.start().phaseType).toBe('celebrate');
  });

  it('ignores keys while Pip demonstrates', () => {
    const L = createLesson({ id: 'e', pass: {}, phases: [{ type: 'echo', patterns: [[C, D]] }] }, { songs: songById });
    expect(L.start().wait).toBe('demo');
    expect(L.input(60)).toBeNull();
    expect(L.ack().wait).toBe('input');
  });

  it('saves its place and resumes at the same phase with earlier scores', () => {
    const { L } = (() => {
      const L = createLesson(L8, { songs: songById, known: [C] });
      L.start();
      return { L };
    })();
    // finish the warm-up (2 rounds of C)
    L.input(60);
    L.input(60);
    const saved = L.state;
    expect(saved.phaseIndex).toBe(1);
    const R = createLesson(L8, { songs: songById, resume: saved });
    expect(R.start().phaseType).toBe('meet');
  });

  it('logs every key attempt for accuracy and usage', () => {
    const { attempts } = autoplay(L8, { skill: 1 });
    expect(attempts.length).toBeGreaterThan(20);
    expect(attempts[0]).toMatchObject({ lesson: 'meet-e', phase: 'warmup', correct: true });
  });
});

describe('data/lessons.json', () => {
  const data = JSON.parse(readFileSync('data/lessons.json', 'utf8'));
  it('matches its schema', async () => {
    const { default: Ajv } = await import('ajv');
    const schema = JSON.parse(readFileSync('data/schemas/lessons.schema.json', 'utf8'));
    const validate = new Ajv({ allErrors: true }).compile(schema);
    expect(validate(data), JSON.stringify(validate.errors)).toBe(true);
  });
  it('has the Phase 1a slice: lessons 1, 2, 6, 7, 8', () => {
    expect(data.lessons.map((l) => l.number)).toEqual([1, 2, 6, 7, 8]);
  });
  for (const lesson of data.lessons) {
    it(`${lesson.title}: perfect player passes, messy player always finishes`, () => {
      expect(autoplay(lesson, { skill: 1 }).f.passed).toBe(true);
      for (const seed of [11, 12, 13]) expect(autoplay(lesson, { skill: 0.5, seed }).f.finished).toBe(true);
    });
  }
});
