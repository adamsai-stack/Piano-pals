// Keyboard geometry (SPEC 4): any range from lowest to highest note, a zoomed window of about 1.5
// octaves around the notes in use, and positions for drawing. Pure: no DOM.
import { isBlack } from '../audio/notes.js';

export const DEFAULT_RANGE = { low: 36, high: 96 }; // 61 keys, C2–C7 (SPEC 4.1)
export const WINDOW_WHITES = 11; // about 1.5 octaves of white keys
export const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const STANDARD_COLORS = {
  0: '#E5533C', // C red
  2: '#F08A35', // D orange
  4: '#F2C230', // E yellow
  5: '#9CCB5A', // F light green
  7: '#3FB3A7', // G teal
  9: '#8C6CC9', // A purple
  11: '#E27BB0', // B pink
};

export const whites = (low, high) => {
  const out = [];
  for (let m = low; m <= high; m++) if (!isBlack(m)) out.push(m);
  return out;
};

/**
 * The window to show: `count` white keys, centred on the notes in use, kept inside the keyboard.
 * Starts and ends on white keys. Notes outside the keyboard are ignored.
 */
export function windowFor(notes, { low = DEFAULT_RANGE.low, high = DEFAULT_RANGE.high, count = WINDOW_WHITES } = {}) {
  const all = whites(low, high);
  if (all.length <= count) return { lo: all[0], hi: all[all.length - 1] };
  const inRange = notes.filter((m) => m >= low && m <= high);
  const mid = inRange.length ? (Math.min(...inRange) + Math.max(...inRange)) / 2 : 64; // around middle C
  // The white key nearest the middle sits in the middle of the window.
  let c = 0;
  all.forEach((m, i) => Math.abs(m - mid) < Math.abs(all[c] - mid) && (c = i));
  let start = Math.round(c - (count - 1) / 2);
  start = Math.max(0, Math.min(all.length - count, start));
  // If the window misses a note in use, slide it until it fits (when the notes span less than the window).
  const lo = Math.min(...inRange);
  const hi = Math.max(...inRange);
  if (inRange.length) {
    while (all[start] > lo && start > 0) start--;
    while (all[start + count - 1] < hi && start + count < all.length) start++;
  }
  return { lo: all[start], hi: all[start + count - 1] };
}

/** Key positions in percent of the width: white keys side by side, black keys over the gaps. */
export function layout(lo, hi) {
  const ws = whites(lo, hi);
  const w = 100 / ws.length;
  const keys = [];
  ws.forEach((m, i) => {
    keys.push({ midi: m, black: false, x: i * w, w });
    if (m + 1 <= hi && isBlack(m + 1)) keys.push({ midi: m + 1, black: true, x: (i + 1) * w - w * 0.31, w: w * 0.62 });
  });
  return keys;
}

/** What a key shows for each label style (SPEC 4.3). */
export function labelFor(midi, style = 'letters') {
  const pc = midi % 12;
  const letter = isBlack(midi) ? null : NAMES[pc];
  const color = STANDARD_COLORS[pc] ?? null;
  return {
    text: style === 'letters' || style === 'letters+colors' ? letter : null,
    color: style === 'colors' || style === 'letters+colors' ? color : null,
  };
}
