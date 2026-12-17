import { describe, it, expect } from 'vitest';
import { goertzel } from '../../src/audio/detect/goertzel.js';
import { createOnsetDetector, noiseFloorFrom, rms } from '../../src/audio/detect/onset.js';
import { detectPitch, candidateSet } from '../../src/audio/detect/pitch.js';
import { midiToHz, toMidi, toName } from '../../src/audio/notes.js';
import { pianoTone, mulberry32 } from '../helpers/synth.js';

const SR = 48000;

describe('goertzel', () => {
  it('finds a pure tone and ignores others', () => {
    const n = 4096;
    const x = new Float32Array(n).map((_, i) => Math.sin((2 * Math.PI * 440 * i) / SR));
    expect(goertzel(x, SR, 440)).toBeGreaterThan(100 * goertzel(x, SR, 523.25));
    expect(goertzel(x, SR, 30000)).toBe(0);
  });
});

describe('onset', () => {
  it('fires on a strike, not on steady noise', () => {
    const d = createOnsetDetector({ noiseFloor: 0.01 });
    const hits = [];
    for (let t = 0; t < 1000; t += 16) {
      const level = t === 400 ? 0.2 : t > 400 ? 0.2 * Math.exp(-(t - 400) / 300) : 0.012;
      if (d.push(level, t)) hits.push(t);
    }
    expect(hits).toEqual([400]);
  });
  it('ignores loud but steady sound (TV)', () => {
    const d = createOnsetDetector({ noiseFloor: 0.01 });
    let hits = 0;
    d.push(0.01, 0);
    for (let t = 16; t < 2000; t += 16) hits += d.push(0.05 + 0.005 * Math.sin(t), t) ? 1 : 0;
    expect(hits).toBeLessThanOrEqual(1); // the TV switching on may count once
  });
  it('computes noise floor and rms', () => {
    expect(noiseFloorFrom([0.01, 0.01, 0.02, 0.5])).toBeGreaterThanOrEqual(0.02);
    expect(rms(new Float32Array([1, -1]))).toBe(1);
  });
});

describe('detectPitch on synthetic piano tones', () => {
  const rand = mulberry32(42);
  const keys = [];
  for (let m = toMidi('C3'); m <= toMidi('C6'); m++) keys.push(m);

  function run({ ms = 85, noise = 0.01, detuneCents = 0 } = {}) {
    let hits = 0;
    let wrong = 0;
    const misses = [];
    for (const m of keys) {
      const x = pianoTone(m, { ms, noise, detuneCents, rand });
      const { midi } = detectPitch(x, SR, candidateSet([m], { spread: 7 }));
      if (midi === m) hits++;
      else if (midi !== null) {
        wrong++;
        misses.push(`${toName(m)}->${toName(midi)}`);
      }
    }
    return { hitRate: hits / keys.length, wrongRate: wrong / keys.length, misses };
  }

  it('meets the Phase 2 bar (9/10 hits, <1/20 wrong) in a quiet room', () => {
    const r = run();
    console.log('quiet', r);
    expect(r.hitRate).toBeGreaterThanOrEqual(0.9);
    expect(r.wrongRate).toBeLessThan(0.05);
  });
  it('stays safe on a slightly out-of-tune piano (wrong < 1/20)', () => {
    const r = run({ detuneCents: 25, noise: 0.03 });
    console.log('detuned+noisy', r);
    expect(r.wrongRate).toBeLessThan(0.05);
  });
  it('does not confuse octaves for low notes', () => {
    const x = pianoTone(toMidi('C3'), { rand });
    expect(detectPitch(x, SR, candidateSet([48, 60], { spread: 2 })).midi).toBe(48);
    const y = pianoTone(toMidi('C4'), { rand });
    expect(detectPitch(y, SR, candidateSet([48, 60], { spread: 2 })).midi).toBe(60);
  });
  it('says "not sure" for silence-level noise', () => {
    const x = new Float32Array(4096).map(() => (rand() * 2 - 1) * 0.01);
    expect(detectPitch(x, SR, candidateSet([60], { spread: 7 })).midi).toBeNull();
  });
  it('uses frequency of the fundamental', () => {
    expect(midiToHz(60)).toBeCloseTo(261.63, 1);
  });
});
