// Goertzel power at one frequency. Pure DSP on a Float32Array.
// `window` is an optional precomputed window of the same length (see hann()).

/** Hann window of length n, cached by length. */
const hannCache = new Map();
export function hann(n) {
  if (!hannCache.has(n)) {
    const w = new Float32Array(n);
    for (let i = 0; i < n; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1));
    hannCache.set(n, w);
  }
  return hannCache.get(n);
}

/** Normalised power of `freq` in `samples` (0 when freq is at or above Nyquist). */
export function goertzel(samples, sampleRate, freq, window = null) {
  const n = samples.length;
  if (freq <= 0 || freq >= sampleRate / 2 || n === 0) return 0;
  const coeff = 2 * Math.cos((2 * Math.PI * freq) / sampleRate);
  let s1 = 0;
  let s2 = 0;
  for (let i = 0; i < n; i++) {
    const x = window ? samples[i] * window[i] : samples[i];
    const s0 = x + coeff * s1 - s2;
    s2 = s1;
    s1 = s0;
  }
  const power = s1 * s1 + s2 * s2 - coeff * s1 * s2;
  return power / (n * n);
}
