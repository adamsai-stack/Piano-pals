// Synthetic piano-ish tones for DSP tests: decaying, slightly inharmonic partials plus noise.
// Real recordings of Adam's piano replace these as fixtures before Phase 2.
import { midiToHz } from '../../src/audio/notes.js';

export function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * @param {number} midi
 * @param {object} [o]
 * @param {number} [o.sampleRate=48000]
 * @param {number} [o.ms=85]
 * @param {number} [o.noise=0.01] white-noise amplitude
 * @param {number} [o.detuneCents=0] whole-note detune (out-of-tune piano)
 * @param {number[]} [o.partials] relative partial amplitudes; low notes have weak fundamentals
 * @param {() => number} [o.rand]
 */
export function pianoTone(midi, o = {}) {
  const { sampleRate = 48000, ms = 85, noise = 0.01, detuneCents = 0, rand = Math.random } = o;
  const partials = o.partials ?? (midi < 52 ? [0.5, 1, 0.7, 0.4, 0.3] : [1, 0.5, 0.3, 0.15, 0.08]);
  const f0 = midiToHz(midi) * 2 ** (detuneCents / 1200);
  const B = 0.0004; // inharmonicity
  const n = Math.round((sampleRate * ms) / 1000);
  const out = new Float32Array(n);
  partials.forEach((a, i) => {
    const k = i + 1;
    const f = f0 * k * Math.sqrt(1 + B * k * k);
    const phase = rand() * Math.PI * 2;
    for (let t = 0; t < n; t++)
      out[t] += 0.3 * a * Math.exp((-t / sampleRate) * (2 + k)) * Math.sin((2 * Math.PI * f * t) / sampleRate + phase);
  });
  for (let t = 0; t < n; t++) out[t] += noise * (rand() * 2 - 1);
  return out;
}
