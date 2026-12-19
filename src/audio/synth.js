// Sound adapter. Two engines behind one interface so Phase 0 can compare them:
//  - "sampler": Tone.js Sampler with local Salamander piano samples (the real app sound)
//  - "simple":  a plain Web Audio oscillator (the fallback if samples feel slow)
// Tone.js is loaded as a global from vendor/Tone.js by the page.
import { midiToHz, toName } from './notes.js';

const SAMPLE_NOTES = ['C', 'Ds', 'Fs', 'A'];

export function createSynth({ samplesUrl = '../assets/samples/salamander/', Tone = globalThis.Tone } = {}) {
  if (!Tone) throw new Error('Tone.js not loaded');
  // lookAhead 0: play the instant a key is tapped. Tone's default (0.1 s) adds 100 ms of lag.
  const ctx = new Tone.Context({ latencyHint: 'interactive', lookAhead: 0 });
  Tone.setContext(ctx);
  const raw = ctx.rawContext;
  const out = new Tone.Gain(0.8).toDestination();
  let engine = 'sampler';
  let sampler = null;
  let samplerReady = false;
  let soundUntil = 0; // performance.now() until which our own sound is still ringing
  const listeners = new Set();

  let loading = null;
  function loadSampler() {
    loading ??= new Promise((resolve, reject) => {
      const urls = {};
      for (let o = 2; o <= 6; o++) for (const n of SAMPLE_NOTES) urls[`${n.replace('s', '#')}${o}`] = `${n}${o}.mp3`;
      urls.C7 = 'C7.mp3';
      sampler = new Tone.Sampler({
        urls,
        baseUrl: samplesUrl,
        release: 1,
        onload: () => {
          samplerReady = true;
          resolve();
        },
        onerror: reject,
      }).connect(out);
    });
    return loading;
  }

  function simpleTone(midi, velocity, dur) {
    const t = raw.currentTime;
    const f = midiToHz(midi);
    const g = raw.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.35 * velocity, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(out.input);
    for (const [mult, type, amp] of [
      [1, 'triangle', 1],
      [2, 'sine', 0.3],
    ]) {
      const o = raw.createOscillator();
      const og = raw.createGain();
      o.type = type;
      o.frequency.value = f * mult;
      og.gain.value = amp;
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
  }

  return {
    context: raw,
    get engine() {
      return engine;
    },
    set engine(e) {
      engine = e;
    },
    get ready() {
      return engine === 'simple' || samplerReady;
    },
    loadSampler,
    /** Must be called from a tap: unlocks audio on iOS. */
    async unlock() {
      await Tone.start();
      if (raw.state !== 'running') await raw.resume();
    },
    /** Play a note now. Returns the time (performance.now) the sound was scheduled. */
    play(midi, { velocity = 0.8, dur = 1.2 } = {}) {
      if (raw.state !== 'running') raw.resume().catch(() => {});
      if (engine === 'sampler' && samplerReady) sampler.triggerAttackRelease(toName(midi), dur, undefined, velocity);
      else simpleTone(midi, velocity, dur);
      const now = performance.now();
      soundUntil = Math.max(soundUntil, now + dur * 1000);
      listeners.forEach((l) => l(midi));
      return now;
    },
    /** A short click, used by the loopback latency test. */
    click() {
      const t = raw.currentTime;
      const o = raw.createOscillator();
      const g = raw.createGain();
      o.frequency.value = 1500;
      g.gain.setValueAtTime(0.9, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
      o.connect(g).connect(out.input);
      o.start(t);
      o.stop(t + 0.05);
      const now = performance.now();
      soundUntil = Math.max(soundUntil, now + 50);
      return now;
    },
    /** True while our own sound (plus `tailMs`) is still playing: the mic ignores this time. */
    isSounding(tailMs = 300) {
      return performance.now() < soundUntil + tailMs;
    },
    onPlay(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    latency() {
      return { base: raw.baseLatency ?? null, output: raw.outputLatency ?? null, sampleRate: raw.sampleRate };
    },
  };
}

/**
 * Switching the session type while audio is running can leave WebKit silent until the context restarts
 * (Phase 0 check 6 on iPadOS 26). Suspend and resume the context to re-route output.
 */
export async function restartContext(ctx) {
  try {
    await ctx.suspend();
    await ctx.resume();
  } catch {
    /* ignore */
  }
  return ctx.state;
}

/** iPadOS 16.4+: choose how our audio mixes with the mute switch and the microphone. */
export function setAudioSession(type) {
  try {
    if (navigator.audioSession) navigator.audioSession.type = type;
    return navigator.audioSession?.type ?? 'unsupported';
  } catch {
    return 'unsupported';
  }
}
