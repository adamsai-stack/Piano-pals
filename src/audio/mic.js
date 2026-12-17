// Microphone adapter: getUserMedia -> onset -> candidate-set pitch detection (SPEC section 9).
import { rms, createOnsetDetector, noiseFloorFrom } from './detect/onset.js';
import { detectPitch } from './detect/pitch.js';

/**
 * @param {AudioContext} ctx shared audio context
 * @param {object} opts
 * @param {() => boolean} [opts.isSelfSounding] true while the app's own sound plays (mic ignores it)
 */
export function createMic(ctx, { isSelfSounding = () => false } = {}) {
  let stream = null;
  let analyser = null;
  let buf = null;
  let raf = 0;
  let onset = null;
  let noiseFloor = 0.002;
  let candidates = [];
  let analysisMs = 85;
  let selfMute = true;
  const handlers = { level: new Set(), onset: new Set(), note: new Set() };
  const emit = (k, v) => handlers[k].forEach((h) => h(v));

  function frameLevel(n = 512) {
    analyser.getFloatTimeDomainData(buf);
    return rms(buf.subarray(buf.length - n));
  }

  function loop() {
    const now = performance.now();
    const level = frameLevel();
    emit('level', level);
    if (onset.push(level, now) && !(selfMute && isSelfSounding())) {
      emit('onset', now);
      if (candidates.length) {
        // Wait until the window holds mostly post-strike sound, then analyse it.
        setTimeout(() => {
          analyser.getFloatTimeDomainData(buf);
          const n = Math.min(buf.length, Math.round((ctx.sampleRate * analysisMs) / 1000));
          const res = detectPitch(buf.slice(buf.length - n), ctx.sampleRate, candidates);
          emit('note', { midi: res.midi, at: now, detectedAt: performance.now(), scores: res.scores.slice(0, 4) });
        }, analysisMs - 10);
      }
    }
    raf = requestAnimationFrame(loop);
  }

  return {
    get running() {
      return !!stream;
    },
    get noiseFloor() {
      return noiseFloor;
    },
    async start() {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      const src = ctx.createMediaStreamSource(stream);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      buf = new Float32Array(analyser.fftSize);
      src.connect(analyser); // never to the speakers: that would feed back
      onset = createOnsetDetector({ noiseFloor });
      raf = requestAnimationFrame(loop);
    },
    /** Measure the quiet room for `ms` and use it as the noise floor. */
    async measureNoise(ms = 2000) {
      const levels = [];
      const end = performance.now() + ms;
      while (performance.now() < end) {
        levels.push(frameLevel());
        await new Promise((r) => setTimeout(r, 20));
      }
      noiseFloor = noiseFloorFrom(levels);
      onset = createOnsetDetector({ noiseFloor });
      return noiseFloor;
    },
    setCandidates(list) {
      candidates = list;
    },
    setSelfMute(on) {
      selfMute = on;
    },
    on(kind, fn) {
      handlers[kind].add(fn);
      return () => handlers[kind].delete(fn);
    },
    stop() {
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      stream = null;
    },
  };
}
