// The lesson screen (ST-006 to ST-009): runs any lesson from data/lessons.json through the lesson engine
// and draws its frames on the keyboard, with Pip's voice. No lesson-specific code lives here.
import { createLesson } from '../engine/lesson-engine.js';

/**
 * @param {object} o
 * @param {object} o.keyboard   the lesson keyboard (src/ui/keyboard.js)
 * @param {object} o.audio      synth or fake: play(midi, {velocity, dur})
 * @param {(id:string, opts?:object)=>Promise} o.say   Pip says a script line (bubble + voice)
 * @param {(p:string)=>void} o.pose
 * @param {(songId:string)=>object} o.songs
 * @param {HTMLElement} o.dots      progress dots
 * @param {HTMLElement} o.next      the big "keep going" button (for taps between parts)
 * @param {(ms:number)=>Promise} [o.wait]
 * @param {(summary:object)=>void} o.onFinish
 */
export function createLessonUI(o) {
  const wait = o.wait ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  let eng = null;
  let lesson = null;
  let run = 0; // bumps on close, so an old lesson's pending steps stop
  let labels = null;
  let chain = Promise.resolve();
  let onNext = null;
  let tempo = null; // the lesson's song tempo, for Pip's demo
  let frame = null; // the frame on screen (for tests)
  let waiting = null; // what the screen waits for now: 'input' | 'demo' | 'tap' | null

  function setLabels(on) {
    const style = on ? 'letters' : 'none';
    if (style !== labels) o.keyboard.setLabels(style);
    labels = style;
  }
  function drawDots(p) {
    o.dots.replaceChildren(
      ...Array.from({ length: p.total }, (_, i) => {
        const d = document.createElement('span');
        d.className = `dot${i < p.index ? ' done' : i === p.index ? ' now' : ''}`;
        return d;
      }),
    );
  }

  /** Pip plays a pattern or a song: notes sound, and light up when `lights`. */
  async function demo(notes, lights, beatMs, my) {
    o.keyboard.glow([]);
    o.pose('talk');
    let t = 0;
    for (const n of notes) {
      const at = n.at * beatMs;
      if (at > t) await wait(at - t);
      if (my !== run) return;
      t = at;
      o.audio.play(n.midi, { velocity: 0.7, dur: Math.max(0.3, (n.beats * beatMs) / 1000) });
      if (lights) o.keyboard.flash(n.midi, Math.min(500, n.beats * beatMs * 0.9));
    }
    const last = notes.at(-1);
    if (last) await wait(last.beats * beatMs);
    o.pose('idle');
  }

  async function draw(f, my) {
    if (!f || my !== run) return;
    if (f.result === 'right') {
      o.pose('cheer');
      wait(600).then(() => my === run && o.pose('idle'));
    }
    if (f.before) await o.say(f.before, { target: f.vars?.target });
    if (my !== run) return;
    if (f.finished) {
      const summary = { lessonId: lesson.id, passed: f.passed, stars: f.stars, scores: f.scores };
      eng = null;
      o.onFinish(summary);
      return;
    }
    frame = f;
    waiting = f.wait === 'demo' ? 'demo' : null;
    drawDots(f.progress);
    setLabels(f.labels);
    o.keyboard.glow(f.wait === 'input' ? (f.glow ?? []) : []);
    o.next.hidden = f.wait !== 'tap';
    if (f.say) {
      // While she plays, Pip talks alongside; before a demo or a tap, Pip finishes first.
      const said = o.say(f.say, { target: f.vars?.target });
      if (f.wait !== 'input') await said;
    }
    if (my !== run) return;
    if (f.wait === 'input') waiting = 'input';
    if (f.wait === 'demo') {
      const beatMs = f.phaseType === 'song' || f.phaseType === 'listen' ? 60000 / (tempo ?? 90) : 650;
      await demo(f.demo ?? [], f.lights, beatMs, my);
      if (my === run) await draw(eng?.ack(), my);
    } else if (f.wait === 'tap') {
      waiting = 'tap';
      onNext = () => {
        onNext = null;
        o.next.hidden = true;
        queue(eng?.ack());
      };
    }
  }

  function queue(f) {
    const my = run;
    chain = chain.then(() => draw(f, my)).catch((e) => console.warn('lesson step failed', e));
    return chain;
  }

  return {
    /** Start (or resume) a lesson. `resume` is a saved `state` from an earlier visit. */
    start(l, { resume, seed = Date.now() % 100000, range } = {}) {
      run++;
      lesson = l;
      labels = null;
      const songPhase = l.phases.find((p) => p.song);
      tempo = songPhase ? (o.songs(songPhase.song)?.tempo ?? null) : null;
      eng = createLesson(l, {
        songs: o.songs,
        seed,
        range,
        resume: resume?.lessonId === l.id ? resume : undefined,
      });
      return queue(eng.start());
    },
    /** She played a key (the keyboard already sounded it). */
    input(midi) {
      if (!eng) return;
      const f = eng.input(midi);
      if (f) queue(f);
    },
    /** The big button between parts. */
    next() {
      onNext?.();
    },
    /** Close mid-lesson: returns her place, to resume next time. */
    close() {
      run++;
      onNext = null;
      o.next.hidden = true;
      o.keyboard.glow([]);
      const state = eng && !eng.finished ? eng.state : null;
      eng = null;
      waiting = null;
      return state;
    },
    get active() {
      return !!eng;
    },
    /** What she is asked for now (a target like {side:'high'}), for tests. */
    get target() {
      return eng ? (frame?.vars?.target ?? null) : null;
    },
    /** 'input' | 'demo' | 'tap' | null: what the lesson waits for right now. */
    get waiting() {
      return eng ? waiting : null;
    },
    /** Settles when every queued step has been drawn (for tests). */
    idle: () => chain,
  };
}
