// Onset (key-strike) detection from successive short frames. Pure, stateful object.
// A strike is a sharp rise in loudness above the room's noise floor. Steady noise
// (TV, fan, talking at a constant level) does not trigger it.

export const rms = (frame) => {
  let sum = 0;
  for (let i = 0; i < frame.length; i++) sum += frame[i] * frame[i];
  return Math.sqrt(sum / (frame.length || 1));
};

/**
 * @param {object} opts
 * @param {number} opts.noiseFloor  RMS of the quiet room (from the 2 s measurement)
 * @param {number} [opts.rise=2.2]  how many times louder than the previous frame counts as a strike
 * @param {number} [opts.floorRatio=3] how many times louder than the noise floor a strike must be
 * @param {number} [opts.refractoryMs=90] ignore new strikes this soon after one
 */
export function createOnsetDetector({ noiseFloor, rise = 2.2, floorRatio = 3, refractoryMs = 90 }) {
  let prev = noiseFloor;
  let lastOnset = -Infinity;
  return {
    /** Feed one frame's RMS and its time in ms. Returns true on a strike. */
    push(level, timeMs) {
      const hit = level > noiseFloor * floorRatio && level > prev * rise && timeMs - lastOnset >= refractoryMs;
      // Track the previous level with a little smoothing so decays don't look like silence.
      prev = Math.max(level, prev * 0.85, noiseFloor);
      if (hit) lastOnset = timeMs;
      return hit;
    },
  };
}

/** Noise floor from a list of quiet-room RMS readings: a high percentile, so brief clicks don't count. */
export function noiseFloorFrom(levels) {
  if (!levels.length) return 0.001;
  const sorted = [...levels].sort((a, b) => a - b);
  return Math.max(sorted[Math.floor(sorted.length * 0.9)], 0.0005);
}
