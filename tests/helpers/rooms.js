// Real piano notes (Salamander fixtures) played into simulated rooms, so the mic pipeline can be
// tested without a piano. Each "room" changes the sound the way a real setup would.
import { readFileSync } from 'node:fs';
import { mulberry32 } from './synth.js';

const FIX_SR = 32000;
const SAMPLED = { C: 0, Ds: 3, Fs: 6, A: 9 };
const cache = new Map();

function loadFixture(name) {
  if (!cache.has(name)) {
    const b = readFileSync(new URL(`../fixtures/piano/${name}.pcm`, import.meta.url));
    const out = new Float32Array(b.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = b.readInt16LE(i * 2) / 32768;
    cache.set(name, out);
  }
  return cache.get(name);
}

/** The nearest recorded key, like Tone.Sampler does. */
function nearest(midi) {
  let best = null;
  for (let oct = 2; oct <= 7; oct++)
    for (const [n, pc] of Object.entries(SAMPLED)) {
      if (oct === 7 && n !== 'C') continue;
      const m = 12 * (oct + 1) + pc;
      if (!best || Math.abs(m - midi) < Math.abs(best.m - midi)) best = { m, name: `${n}${oct}` };
    }
  return best;
}

/** A real piano note at `sampleRate`, pitch-shifted from the nearest recording (and optionally detuned). */
export function realNote(midi, { sampleRate = 48000, ms = 500, detuneCents = 0 } = {}) {
  const { m, name } = nearest(midi);
  const src = loadFixture(name);
  const ratio = 2 ** ((midi - m + detuneCents / 100) / 12) * (FIX_SR / sampleRate);
  const n = Math.min(Math.round((sampleRate * ms) / 1000), Math.floor((src.length - 2) / ratio));
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = i * ratio;
    const j = Math.floor(x);
    out[i] = src[j] + (src[j + 1] - src[j]) * (x - j);
  }
  return out;
}

const biquad = (x, sr, type, f, q = 0.707) => {
  const w = (2 * Math.PI * f) / sr;
  const a = Math.sin(w) / (2 * q);
  const c = Math.cos(w);
  const [b0, b1, b2] = type === 'lp' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : [(1 + c) / 2, -(1 + c), (1 + c) / 2];
  const [a0, a1, a2] = [1 + a, -2 * c, 1 - a];
  const y = new Float32Array(x.length);
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1;
    x1 = x[i];
    y2 = y1;
    y1 = v;
    y[i] = v;
  }
  return y;
};

/** Sparse room reverb: early reflections plus a decaying tail (RT60 about `rt60` seconds). */
function reverb(x, sr, rand, { rt60 = 0.5, wet = 0.45 } = {}) {
  const taps = [];
  for (let k = 0; k < 500; k++) {
    const t = 0.004 + rand() ** 1.6 * rt60;
    taps.push([Math.round(t * sr), (rand() * 2 - 1) * 10 ** ((-3 * t) / rt60) * 0.09]);
  }
  const y = Float32Array.from(x);
  for (const [d, g] of taps) for (let i = d; i < x.length; i++) y[i] += wet * g * x[i - d];
  return y;
}

function pinkNoise(n, rand, amp) {
  const y = new Float32Array(n);
  let b0 = 0,
    b1 = 0,
    b2 = 0;
  for (let i = 0; i < n; i++) {
    const w = rand() * 2 - 1;
    b0 = 0.997 * b0 + w * 0.029591;
    b1 = 0.985 * b1 + w * 0.032534;
    b2 = 0.95 * b2 + w * 0.048056;
    y[i] = (b0 + b1 + b2 + w * 0.1848) * amp;
  }
  return y;
}

/** Talking or a TV in the next room: noise shaped like speech (300–3000 Hz) with a syllable rhythm. */
function babble(n, sr, rand, amp) {
  let y = biquad(biquad(pinkNoise(n, rand, 1), sr, 'hp', 300), sr, 'lp', 3000);
  const rate = 4 + rand() * 2;
  const ph = rand() * 6;
  return y.map((v, i) => v * amp * (0.35 + 0.65 * Math.max(0, Math.sin((2 * Math.PI * rate * i) / sr + ph))));
}

const mix = (a, b) => a.map((v, i) => v + (b[i] ?? 0));

/** The rooms each test runs through. */
export const ROOMS = {
  studio: { label: 'Quiet room, mic close', make: (x) => x },
  livingRoom: { label: 'Living room echo', make: (x, sr, r) => reverb(x, sr, r) },
  keyboard: {
    label: 'Digital keyboard speaker',
    make: (x, sr) => biquad(biquad(x, sr, 'hp', 160), sr, 'lp', 5500).map((v) => Math.tanh(v * 2.5) / 2.5),
  },
  quiet: {
    label: 'Playing softly, iPad far away',
    make: (x, sr, r) =>
      mix(
        reverb(
          x.map((v) => v * 0.12),
          sr,
          r,
        ),
        pinkNoise(x.length, r, 0.002),
      ),
  },
  talking: {
    label: 'Someone talking nearby',
    make: (x, sr, r) => mix(reverb(x, sr, r), babble(x.length, sr, r, 0.05)),
  },
  outOfTune: {
    label: 'Home piano a bit out of tune (+20 cents)',
    detuneCents: 20,
    make: (x, sr, r) => reverb(x, sr, r),
  },
  // Known limit: a badly out-of-tune piano needs the per-key calibration planned for Phase 2 (SPEC 9).
  badlyOutOfTune: {
    label: 'Badly out-of-tune piano (+35 cents)',
    detuneCents: 35,
    reportOnly: true,
    make: (x, sr, r) => reverb(x, sr, r),
  },
};

/** A note as the iPad mic would hear it in `room`. Seeded, so tests are repeatable. */
export function hear(midi, room, { sampleRate = 48000, seed = midi * 7919, leadMs = 0 } = {}) {
  const r = mulberry32(seed);
  const spec = ROOMS[room];
  const note = realNote(midi, { sampleRate, detuneCents: spec.detuneCents ?? 0 });
  const lead = Math.round((sampleRate * leadMs) / 1000);
  const x = new Float32Array(lead + note.length);
  x.set(note, lead);
  return spec.make(x, sampleRate, r);
}
