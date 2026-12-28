// URL flags. ?testmode=1 makes the app predictable for tests: no animations, a fixed clock, seeded
// randomness, and fake audio, voice and mic (ST-003). ?nosw skips the service worker.

export function readFlags(search = globalThis.location?.search ?? '') {
  const q = new URLSearchParams(search);
  const test = q.get('testmode') === '1';
  return {
    test,
    noAnim: test || q.has('noanim'),
    noSw: test || q.has('nosw'),
    micDeny: test && q.get('mic') === 'deny', // test mode: act as if the mic was refused
  };
}

/** Small seeded random number generator (same seed, same numbers). */
export function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The app's clock. In test mode it is fixed at 10:00 on 15 Jan 2026 (local time) and only moves when told to. */
export function createClock(test) {
  if (!test) return { now: () => new Date() };
  let t = new Date(2026, 0, 15, 10, 0, 0).getTime();
  return { now: () => new Date(t), advance: (ms) => (t += ms) };
}

/** Everything the app needs from the outside world, real or fake. */
export function pickRandom(test) {
  return test ? mulberry32(7) : Math.random;
}
