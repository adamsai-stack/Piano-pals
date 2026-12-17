// Age bands, pass rules, stars and per-key accuracy (SPEC 6.3, 6.4). Pure.
import { targetKey } from './targets.js';

export const BANDS = {
  '4-5': { threshold: 3, findHints: ['glow', 'glow', 'label', 'label', 'none'], echoLights: 3 },
  '6-8': { threshold: 4, findHints: ['glow', 'label', 'none', 'none', 'none'], echoLights: 2 },
};
export const band = (id) => BANDS[id] ?? BANDS['4-5'];

/**
 * Did the lesson pass? `rule` comes from lessons.json; `scores` is { find: 3, echo: 4, song: 1 } (song = star level
 * finished, 0 if not). A rule value of "band" means the band's threshold.
 */
export function passed(rule, scores, bandId) {
  const t = band(bandId).threshold;
  return Object.entries(rule).every(([k, need]) => (scores[k] ?? 0) >= (need === 'band' ? t : need));
}

/** 0-3 stars: 1 for passing, more for doing it with little help. */
export function lessonStars(rule, scores, bandId, rounds = 5) {
  if (!passed(rule, scores, bandId)) return 0;
  const gates = Object.keys(rule).filter((k) => k !== 'song');
  if (!gates.length) return Math.min(3, scores.song ?? 1);
  const worst = Math.min(...gates.map((k) => scores[k] ?? 0));
  return worst >= rounds ? 3 : worst >= rounds - 1 ? 2 : 1;
}

/** Per-target accuracy, kept in the profile and used to pick warm-up keys (weakest first). */
export function createAccuracy(saved = {}) {
  const stats = structuredClone(saved);
  return {
    record(target, correct) {
      const k = targetKey(target);
      const s = (stats[k] ??= { right: 0, total: 0 });
      s.total++;
      if (correct) s.right++;
    },
    rate(target) {
      const s = stats[targetKey(target)];
      return s && s.total ? s.right / s.total : null;
    },
    /** The n weakest of `targets`; never-tried counts as weak (0.5). */
    weakest(targets, n) {
      return [...targets]
        .map((t, i) => ({ t, i, r: this.rate(t) ?? 0.5 }))
        .sort((a, b) => a.r - b.r || a.i - b.i)
        .slice(0, n)
        .map((x) => x.t);
    },
    toJSON: () => structuredClone(stats),
  };
}
