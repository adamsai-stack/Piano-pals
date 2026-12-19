// Voice adapter. Web Speech API for now; recorded clips can replace it later (lines have IDs).

// Apple novelty and Eloquence voices: robotic or eerie, never right for Pip.
const NOVELTY =
  /\b(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley)\b/i;
// Warm, clear voices that ship on iPadOS (best first).
const FAVOURITES = ['samantha', 'karen', 'moira', 'tessa', 'serena', 'kate', 'ava', 'allison', 'susan', 'daniel'];

/** Score a voice for Pip; higher is better, -Infinity means never use it. */
export function scoreVoice(v) {
  const name = (v.name || '').toLowerCase();
  const uri = (v.voiceURI || '').toLowerCase();
  if (!/^en/i.test(v.lang || '') || NOVELTY.test(name)) return -Infinity;
  let s = 0;
  if (/premium/.test(uri) || /premium/.test(name)) s += 40;
  else if (/enhanced/.test(uri) || /enhanced/.test(name)) s += 30;
  if (/super-compact/.test(uri)) s -= 25;
  else if (/compact/.test(uri)) s -= 10;
  const fav = FAVOURITES.findIndex((f) => name.startsWith(f));
  if (fav >= 0) s += 20 - fav;
  if (/^en[-_](us|gb|au|ie|nz)/i.test(v.lang)) s += 8;
  if (v.localService) s += 4;
  return s;
}

/** English voices fit for Pip, best first. */
export function rankVoices(list) {
  return list
    .map((v) => [v, scoreVoice(v)])
    .filter(([, s]) => s > -Infinity)
    .sort((a, b) => b[1] - a[1])
    .map(([v]) => v);
}

export function createVoice({ synth = globalThis.speechSynthesis } = {}) {
  let voice = null;
  let chosen = false;
  let rate = 0.95;
  let pitch = 1.1;
  const supported = !!synth && typeof SpeechSynthesisUtterance !== 'undefined';

  function voices() {
    if (!supported) return [];
    return rankVoices(synth.getVoices());
  }
  function autoPick() {
    if (!chosen && !voice) voice = voices()[0] ?? null;
  }
  /** Voices load late on iOS; resolves when the list is non-empty or after 2 s. */
  function ready() {
    if (!supported) return Promise.resolve([]);
    if (voices().length) {
      autoPick();
      return Promise.resolve(voices());
    }
    return new Promise((resolve) => {
      const done = () => {
        autoPick();
        resolve(voices());
      };
      synth.addEventListener?.('voiceschanged', done, { once: true });
      setTimeout(done, 2000);
    });
  }
  return {
    supported,
    voices,
    ready,
    set({ voiceURI, rate: r, pitch: p } = {}) {
      if (voiceURI !== undefined) {
        voice = voices().find((v) => v.voiceURI === voiceURI) ?? null;
        chosen = true;
      }
      if (r !== undefined) rate = r;
      if (p !== undefined) pitch = p;
    },
    get current() {
      return { voiceURI: voice?.voiceURI ?? null, name: voice?.name ?? 'default', rate, pitch };
    },
    /** Speak a line. Resolves when finished (or at once if speech is unavailable). */
    say(text, { id } = {}) {
      if (!supported) return Promise.resolve({ id, spoken: false });
      return new Promise((resolve) => {
        synth.cancel();
        autoPick();
        const u = new SpeechSynthesisUtterance(text);
        if (voice) u.voice = voice;
        u.rate = rate;
        u.pitch = pitch;
        u.onend = () => resolve({ id, spoken: true });
        u.onerror = () => resolve({ id, spoken: false });
        synth.speak(u);
      });
    },
    get speaking() {
      return supported && synth.speaking;
    },
  };
}

/**
 * Pip's recorded voice (D-016): plays assets/voice/<clip>.mp3 through the Web Audio context so it follows
 * the same audio session as the piano. Falls back to speech synthesis if a clip is missing or fails.
 */
export function createClipVoice(
  ctx,
  { base = '/assets/voice/', fallback = createVoice(), fetchFn = globalThis.fetch } = {},
) {
  const cache = new Map();
  let playing = null;
  function load(clip) {
    if (!cache.has(clip)) {
      const p = fetchFn(`${base}${clip}.mp3`)
        .then((r) => {
          if (!r.ok) throw new Error(`clip ${clip}: ${r.status}`);
          return r.arrayBuffer();
        })
        .then((b) => ctx.decodeAudioData(b));
      p.catch(() => cache.delete(clip));
      cache.set(clip, p);
    }
    return cache.get(clip);
  }
  function stop() {
    try {
      playing?.stop();
    } catch {
      /* already stopped */
    }
    playing = null;
    fallback?.supported && globalThis.speechSynthesis?.cancel();
  }
  return {
    preload: (clips) => Promise.allSettled(clips.map(load)),
    stop,
    get speaking() {
      return !!playing || !!fallback?.speaking;
    },
    /** line = { id, text, clip } from voice/script.js. Resolves when finished. */
    async say(line) {
      stop();
      if (!line) return { spoken: false };
      try {
        const buf = await load(line.clip);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        playing = src;
        return await new Promise((resolve) => {
          src.onended = () => {
            if (playing === src) playing = null;
            resolve({ id: line.id, spoken: true, clip: true });
          };
          src.start();
        });
      } catch {
        if (!fallback) return { id: line.id, spoken: false };
        return fallback.say(line.text, { id: line.id });
      }
    },
  };
}
