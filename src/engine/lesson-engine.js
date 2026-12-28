// Lesson state machine (SPEC 6.1–6.3). Pure: no DOM, audio or clock.
//
// The UI drives it with three calls and draws whatever "frame" comes back:
//   start()      -> first frame
//   input(midi)  -> she played a key (touch or mic)
//   ack()        -> Pip finished a demo / the child tapped to continue
//
// A frame says what to show and say:
//   { phase, phaseType, progress: {index, total}, say: lineId, vars, glow: [midi], labels: bool,
//     demo: [{midi, at, beats}] | null, lights: bool, wait: 'input'|'demo'|'tap', result, finished }
// Line IDs refer to data/script.json (ux-pip owns the words).
import { band, passed, lessonStars } from './scoring.js';
import { matches, keysFor } from './targets.js';
import { createSongPlayer } from './song-player.js';
import { seeded } from './random.js';
import { toMidi } from '../audio/notes.js';

/** A key to play for a target when Pip demonstrates it (near middle C, on screen when a range is given). */
export function demoMidi(t, range) {
  if (t.midi != null) return t.midi;
  if (t.side && range) {
    // The outermost white key on that side of the visible keys, so the light shows.
    const ws = keysFor(t, range.low, range.high).filter((m) => ![1, 3, 6, 8, 10].includes(m % 12));
    if (ws.length) return t.side === 'high' ? ws.at(-1) : ws[0];
  }
  if (t.side) return t.side === 'high' ? 79 : 43;
  if (t.group) return t.group === 'bunny' ? 61 : 66;
  return toMidi(`${t.pc[0]}4`);
}

/* ---------- activities: one per phase type ---------- */

/** Misses on one round before Pip gently moves on (no stuck states). */
export const MAX_MISSES = 5;

function find(p, ctx) {
  const hints = p.hints ?? band(ctx.band).findHints;
  const rounds = p.rounds ?? 5;
  const order = [];
  while (order.length < rounds) order.push(...ctx.rng.shuffle(p.targets));
  let round = 0;
  let misses = 0;
  let found = 0;
  const target = () => order[round];
  const hint = () => (misses >= 2 ? 'glow' : hints[Math.min(round, hints.length - 1)]);
  const frame = (say, extra = {}) => ({
    say,
    vars: { target: target() },
    glow: hint() === 'glow' ? keysFor(target(), ctx.low, ctx.high) : [],
    labels: hint() !== 'none',
    wait: 'input',
    ...extra,
  });
  return {
    start: () => frame(p.prompt ?? 'find.prompt'),
    input(midi) {
      const t = target();
      const ok = matches(t, midi);
      ctx.attempt({ target: t, midi, correct: ok, hint: hint() });
      if (!ok) {
        misses++;
        // Never stuck: after MAX_MISSES Pip shows it and moves on; the round just doesn't count.
        if (misses >= MAX_MISSES) {
          round++;
          misses = 0;
          if (round >= rounds) return { done: true, score: found, say: 'find.moveOn', result: 'help' };
          return frame('find.moveOn', { result: 'help', missed: midi });
        }
        return frame(misses >= 2 ? 'find.help' : (p.missLine ?? 'find.miss'), {
          result: misses >= 2 ? 'help' : 'miss',
          missed: midi,
        });
      }
      if (misses < 2) found++;
      const helped = misses >= 2;
      round++;
      misses = 0;
      if (round >= rounds)
        return { done: true, score: found, say: helped ? 'find.rightAfterHelp' : 'find.right', result: 'right' };
      return frame(helped ? 'find.rightAfterHelp' : 'find.right', { result: 'right' });
    },
  };
}

function meet(p, ctx) {
  const times = p.times ?? 3;
  let count = 0;
  let misses = 0;
  const frame = (say, extra = {}) => ({
    say,
    vars: { target: p.target, count },
    glow: keysFor(p.target, ctx.low, ctx.high),
    labels: true,
    wait: 'input',
    ...extra,
  });
  return {
    start: () => frame(p.story),
    input(midi) {
      const ok = matches(p.target, midi);
      ctx.attempt({ target: p.target, midi, correct: ok, hint: 'glow' });
      if (!ok) {
        misses++;
        if (misses >= MAX_MISSES) return { done: true, say: 'meet.moveOn', result: 'help' };
        return frame('meet.miss', { result: 'miss', missed: midi });
      }
      count++;
      if (count >= times) return { done: true, say: 'meet.done', result: 'right' };
      return frame('meet.again', { result: 'right' });
    },
  };
}

/** Echo (scored) and "put it together" (always lit, not scored). */
function echo(p, ctx, { scored = true } = {}) {
  const rounds = p.rounds ?? p.patterns?.length ?? 5;
  const lightsUntil = scored ? (p.lightsRounds ?? band(ctx.band).echoLights) : Infinity;
  const patterns =
    p.patterns ??
    Array.from({ length: rounds }, (_, i) => Array.from({ length: i < 2 ? 2 : 3 }, () => ctx.rng.pick(p.targets)));
  let round = 0;
  let pos = 0;
  let tries = 0;
  let good = 0;
  const lights = () => round < lightsUntil || tries > 0;
  const demo = () => ({
    say: tries ? 'echo.again' : scored ? 'echo.listen' : 'together.listen',
    demo: patterns[round].map((t, i) => ({ midi: demoMidi(t, ctx), at: i, beats: 1 })),
    lights: lights(),
    glow: [],
    labels: true,
    wait: 'demo',
  });
  const yourTurn = (extra = {}) => ({
    say: 'echo.yourTurn',
    glow: lights() ? keysFor(patterns[round][pos], ctx.low, ctx.high) : [],
    labels: true,
    wait: 'input',
    ...extra,
  });
  let waitingDemo = true;
  return {
    start: () => ((waitingDemo = true), demo()),
    ack() {
      waitingDemo = false;
      return yourTurn();
    },
    input(midi) {
      if (waitingDemo) return null; // ignore keys while Pip plays
      const t = patterns[round][pos];
      const ok = matches(t, midi);
      ctx.attempt({ target: t, midi, correct: ok, hint: lights() ? 'glow' : 'none' });
      if (ok) {
        pos++;
        if (pos < patterns[round].length) return yourTurn({ result: 'right', say: null });
        good++;
        round++;
        pos = 0;
        tries = 0;
        if (round >= patterns.length) return { done: true, score: good, say: 'echo.right', result: 'right' };
        waitingDemo = true;
        return { ...demo(), result: 'right', say: 'echo.right' };
      }
      // Wrong key: hear it again once, then move on (no failure, just the next pattern).
      pos = 0;
      if (tries === 0) {
        tries = 1;
        waitingDemo = true;
        return { ...demo(), result: 'miss', missed: midi };
      }
      round++;
      tries = 0;
      if (round >= patterns.length) return { done: true, score: good, say: 'echo.nextOne', result: 'miss' };
      waitingDemo = true;
      return { ...demo(), result: 'miss', missed: midi, say: 'echo.nextOne' };
    },
  };
}

function listen(p, ctx) {
  const player = createSongPlayer(ctx.song(p.song));
  return {
    start: () => ({ say: 'song.listenFirst', demo: player.demo(), lights: true, glow: [], labels: true, wait: 'demo' }),
    ack: () => ({ done: true }),
    input: () => null,
  };
}

function song(p, ctx) {
  const stars = p.stars ?? 1;
  const player = createSongPlayer(ctx.song(p.song), { stars });
  let demoDone = !p.demoFirst;
  const turn = (extra = {}) => {
    const v = player.view();
    return { say: 'song.yourTurn', glow: v.glow, labels: true, wait: 'input', progressInSong: v, ...extra };
  };
  return {
    start: () =>
      demoDone
        ? turn()
        : { say: 'song.listenFirst', demo: player.demo(), lights: true, glow: [], labels: true, wait: 'demo' },
    ack() {
      demoDone = true;
      return turn();
    },
    input(midi) {
      if (!demoDone) return null;
      const r = player.input(midi);
      ctx.attempt({
        target: { midi: r.next ?? midi },
        midi,
        correct: r.result !== 'other',
        hint: r.glow.length ? 'glow' : 'none',
      });
      if (r.result === 'done') return { done: true, score: stars, say: 'song.done', result: 'right' };
      if (r.result === 'other')
        return turn({ say: r.missesHere >= 2 ? 'song.help' : 'song.hint', result: 'miss', missed: midi });
      return turn({ say: null, result: 'right', sparkle: midi });
    },
  };
}

function warmup(p, ctx) {
  const pool = ctx.weakest(ctx.known, p.count ?? 2);
  if (!pool.length) return null; // nothing to review yet: skip
  return find({ targets: pool, rounds: p.count ?? 2, hints: ['label'], prompt: 'warmup.prompt' }, ctx);
}

function celebrate() {
  return {
    start: () => ({ say: 'celebrate', wait: 'tap', glow: [], labels: true }),
    ack: () => ({ done: true }),
    input: () => null,
  };
}

const ACTIVITIES = {
  warmup,
  listen,
  meet,
  find,
  echo: (p, ctx) => echo(p, ctx),
  together: (p, ctx) => echo(p, ctx, { scored: false }),
  song,
  celebrate,
};

/* ---------- the lesson ---------- */

/**
 * @param {object} lesson one entry of data/lessons.json
 * @param {object} o
 * @param {string} [o.band='4-5']
 * @param {number} [o.seed=1]
 * @param {(id:string)=>object} o.songs look up a song by id
 * @param {object[]} [o.known] targets she already knows (for warm-ups)
 * @param {(targets:object[], n:number)=>object[]} [o.weakest] pick weakest known targets
 * @param {(a:object)=>void} [o.onAttempt] every key attempt, for accuracy and usage logging
 * @param {{low:number, high:number}} [o.range] visible keys, for glows
 * @param {{phaseIndex:number, scores:object}} [o.resume] saved place (closing mid-lesson)
 */
export function createLesson(lesson, o = {}) {
  const ctx = {
    band: o.band ?? '4-5',
    rng: seeded(o.seed ?? 1),
    low: o.range?.low ?? 48,
    high: o.range?.high ?? 76,
    known: o.known ?? [],
    weakest: o.weakest ?? ((ts, n) => ts.slice(0, n)),
    song: (id) => {
      const s = o.songs?.(id);
      if (!s) throw new Error(`Unknown song ${id}`);
      return s;
    },
    attempt: (a) => o.onAttempt?.({ lesson: lesson.id, phase: phases[index]?.type, ...a }),
  };
  const phases = lesson.phases;
  let index = o.resume?.phaseIndex ?? 0;
  const scores = { ...(o.resume?.scores ?? {}) };
  let act = null;
  let finished = false;

  const progress = () => ({ index, total: phases.length });
  const wrap = (f) => ({ ...f, phase: index, phaseType: phases[index]?.type, progress: progress(), finished });

  function enter() {
    while (index < phases.length) {
      act = ACTIVITIES[phases[index].type]?.(phases[index], ctx);
      if (act) return wrap(act.start());
      index++; // skipped phase (e.g. warm-up with nothing to review)
    }
    return finish();
  }
  function finish() {
    finished = true;
    act = null;
    return { ...summary(), say: null, wait: 'none', finished: true, progress: progress() };
  }
  function advance(res) {
    const type = phases[index].type;
    if (res.score != null) scores[{ find: 'find', echo: 'echo', song: 'song' }[type] ?? type] = res.score;
    index++;
    if (index >= phases.length) return finish();
    const next = enter();
    // Carry the outgoing line ("Yes! You found it!") so the UI can say it before the next prompt.
    return { ...next, before: res.say ?? null, result: res.result ?? next.result };
  }
  function step(res) {
    if (!res) return null;
    return res.done ? advance(res) : wrap(res);
  }
  function summary() {
    const ok = passed(lesson.pass, scores, ctx.band);
    return { passed: ok, stars: lessonStars(lesson.pass, scores, ctx.band), scores: { ...scores } };
  }

  return {
    start: enter,
    input: (midi) => (finished || !act ? null : step(act.input(midi))),
    ack: () => (finished || !act?.ack ? null : step(act.ack())),
    get finished() {
      return finished;
    },
    /** Save this to resume mid-lesson: the current phase restarts from its beginning. */
    get state() {
      return { lessonId: lesson.id, phaseIndex: Math.min(index, phases.length - 1), scores: { ...scores } };
    },
    summary,
  };
}
