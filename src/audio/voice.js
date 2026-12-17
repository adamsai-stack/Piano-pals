// Voice adapter. Web Speech API for now; recorded clips can replace it later (lines have IDs).
export function createVoice({ synth = globalThis.speechSynthesis } = {}) {
  let voice = null;
  let rate = 1;
  let pitch = 1.3;
  const supported = !!synth && typeof SpeechSynthesisUtterance !== 'undefined';

  function voices() {
    if (!supported) return [];
    return synth.getVoices().filter((v) => /^en/i.test(v.lang));
  }
  /** Voices load late on iOS; resolves when the list is non-empty or after 2 s. */
  function ready() {
    if (!supported) return Promise.resolve([]);
    if (voices().length) return Promise.resolve(voices());
    return new Promise((resolve) => {
      const done = () => resolve(voices());
      synth.addEventListener?.('voiceschanged', done, { once: true });
      setTimeout(done, 2000);
    });
  }
  return {
    supported,
    voices,
    ready,
    set({ voiceURI, rate: r, pitch: p } = {}) {
      if (voiceURI !== undefined) voice = voices().find((v) => v.voiceURI === voiceURI) ?? null;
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
