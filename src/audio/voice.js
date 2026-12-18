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
