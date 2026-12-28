// Piano Pals app shell (ST-003): one big button unlocks sound and Pip says hello. If iPadOS pauses
// the sound later (a call, another app, the screen locking), a "tap to continue" screen brings it back.
import { readFlags, createClock, pickRandom } from './flags.js';
import { createFakeAudio, createFakeVoice, createFakeMic } from './fakes.js';
import { createSynth, setAudioSession, restartContext } from '../audio/synth.js';
import { createMic } from '../audio/mic.js';
import { candidateSet } from '../audio/detect/pitch.js';
import { createClipVoice } from '../audio/voice.js';
import { createScript } from '../voice/script.js';
import { openStore } from '../state/idb.js';
import { pipSVG } from '../ui/pip.js';
import { createKeyboard } from '../ui/keyboard.js';
import { createLessonUI } from './lesson-ui.js';
import { toMidi } from '../audio/notes.js';
import { meadowSVG } from '../ui/scene.js';
import { painter, PALETTE, star } from '../ui/clay.js';
import { VERSION } from '../version.js';

const flags = readFlags();
const clock = createClock(flags.test);
const random = pickRandom(flags.test);
const $ = (id) => document.getElementById(id);
document.documentElement.classList.toggle('no-anim', flags.noAnim);

// ---------- the outside world: real on the iPad, fakes in test mode ----------
const audio = flags.test ? createFakeAudio() : createSynth({ samplesUrl: 'assets/samples/salamander/' });
const ctx = audio.context;
const voice = flags.test ? createFakeVoice() : createClipVoice(ctx, { base: 'assets/voice/' });
const store = openStore();
// The real piano is how she plays (D-019): the iPad listens, ignoring its own sounds and Pip's voice.
const mic = flags.test
  ? createFakeMic({ deny: flags.micDeny })
  : createMic(ctx, { isSelfSounding: () => audio.isSounding(300) || voice.speaking });
let script = null;
const ready = fetch('data/script.json')
  .then((r) => r.json())
  .then((s) => {
    script = createScript(s, { random });
  });
if (!flags.test)
  audio.loadSampler().catch(() => {
    audio.engine = 'simple'; // samples failed to load: a plain tone is better than silence
  });

// ---------- the stage: 1180×820, scaled to fit any iPad ----------
const stage = $('stage');
function fit() {
  const s = Math.min(innerWidth / 1180, innerHeight / 820);
  stage.style.transform = `translate(${(innerWidth - 1180 * s) / 2}px, ${(innerHeight - 820 * s) / 2}px) scale(${s})`;
}
addEventListener('resize', fit);
fit();

const time = () => {
  const h = clock.now().getHours();
  return h >= 18 || h < 6 ? 'eve' : 'day';
};
$('scene').innerHTML = meadowSVG({ time: time() });
const pal = PALETTE[time()];
const stoneP = painter('st');
const stoneBody =
  stoneP.contact(590, 690, 150, pal.contact, 0.3) +
  stoneP.obj({ t: 'e', cx: 590, cy: 680, rx: 150, ry: 42 }, { fill: pal.stone, shade: pal.stoneShade });
$('stone').innerHTML = `<svg viewBox="420 620 340 120" aria-hidden="true">${stoneP.defs()}${stoneBody}</svg>`;

// ---------- Pip and her speech bubble ----------
const pipEl = $('pip');
function pose(p) {
  if (pipEl.dataset.pose === p) return;
  pipEl.dataset.pose = p;
  pipEl.innerHTML = pipSVG(p, { contact: pal.contact });
}
pose('idle');
$('resume-pip').innerHTML = pipSVG('sleep', { contact: '#1E302F' });

let lastLine = null;
function bubble(text) {
  $('btext').textContent = text ?? '';
  $('bubble').hidden = !text;
}
/** Pip says a line from data/script.json: the bubble shows it, the clip plays it. */
async function say(id, opts) {
  await ready;
  const line = script.line(id, opts);
  if (!line) return;
  lastLine = line;
  bubble(line.text);
  pose('talk');
  await voice.say(line);
  if (lastLine === line) pose('idle');
}
$('ear').addEventListener('click', () => lastLine && (pose('talk'), voice.say(lastLine).then(() => pose('idle'))));

// ---------- screens ----------
let screen = 'start';
function show(name, { keepBubble = false } = {}) {
  screen = name;
  stage.dataset.screen = name;
  for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === `s-${name}`);
  if (!keepBubble) bubble(null);
}

// ---------- start: one tap unlocks sound, then Pip says hello ----------
let started = false;
let restarting = false;
$('start').addEventListener('click', async () => {
  if (started) return;
  started = true;
  $('start').disabled = true;
  setAudioSession('playback'); // plays even with the silent switch on (D-010)
  try {
    await audio.unlock();
  } catch {
    /* the gate below offers another tap */
  }
  [60, 64, 67].forEach((m, i) => setTimeout(() => audio.play(m, { velocity: 0.55 }), i * 120));
  pose('cheer');
  const visits = (await store.get('visits')) ?? 0;
  store.set('visits', visits + 1);
  await new Promise((r) => setTimeout(r, flags.noAnim ? 0 : 450));
  await say('hello', { variant: visits ? 1 : 0 }); // "Hello again!" only for a returning player
  show('home', { keepBubble: true }); // the golden Play star bounces: always one next step
});

// ---------- the piano: one keyboard, shared by home (free play) and lessons ----------
let hopped = false;
const keyboard = createKeyboard($('kb'), {
  onKey: (midi) => {
    try {
      audio.play(midi); // a screen key makes the sound itself
    } catch (e) {
      console.warn('play failed', e);
    }
    heard(midi);
  },
  labels: 'letters',
});
/** She played a key: on the screen, or on her real piano (the mic). */
function heard(midi) {
  if (lessonUI.active) return lessonUI.input(midi);
  if (!hopped) {
    hopped = true;
    pose('hop'); // three happy hops for her first note
    setTimeout(() => pose('idle'), 1700);
  }
}
mic.on('note', (n) => {
  if (n.midi == null) return;
  keyboard.flash(n.midi, 450); // show her which key Pip heard
  heard(n.midi);
});
/** Listen for the keys on screen and a couple either side (the detector only weighs these). */
function listenTo(w) {
  mic.setCandidates(
    candidateSet(
      Array.from({ length: w.hi - w.lo + 1 }, (_, i) => w.lo + i),
      { spread: 3 },
    ),
  );
}
/** Turn on the mic (from a tap: iPadOS asks permission the first time). False if it can't. */
async function startListening() {
  if (mic.running) return true;
  try {
    restarting = true; // the sound engine restarts below; that's not an interruption
    setAudioSession('play-and-record'); // D-010
    await mic.start();
    await restartContext(ctx); // switching session can leave WebKit silent until a restart (Phase 0 check 6)
    $('listen').hidden = false;
    return true;
  } catch (e) {
    console.warn('mic not available', e);
    setAudioSession('playback');
    return false;
  } finally {
    restarting = false;
  }
}
// The ear dims while Pip talks or plays (the mic ignores that time) and brightens when it listens.
(function earLoop() {
  $('listen').classList.toggle('busy', mic.running && (audio.isSounding(300) || voice.speaking));
  requestAnimationFrame(earLoop);
})();
const HOME_NOTES = [60, 64, 67];
keyboard.show(HOME_NOTES);
pipEl.addEventListener('click', () => (screen === 'home' || screen === 'lesson') && say('hello', { variant: 2 }));

// ---------- lessons (ST-006 to ST-009) and progress (ST-012) ----------
const content = Promise.all([
  fetch('data/lessons.json').then((r) => r.json()),
  fetch('data/songs.json').then((r) => r.json()),
]).then(([l, s]) => ({ lessons: l.lessons, songs: new Map(s.songs.map((x) => [x.id, x])) }));
const emptyProgress = () => ({ schemaVersion: 1, lessons: {}, resume: null });
async function loadProgress() {
  try {
    const p = await store.get('progress');
    return p?.schemaVersion === 1 ? p : emptyProgress();
  } catch {
    return emptyProgress(); // storage unavailable: still works for this session
  }
}
async function saveProgress(p) {
  try {
    await store.set('progress', p);
  } catch (e) {
    console.warn('progress not saved', e);
  }
}
/** The first lesson she hasn't passed (or the last one, once she has passed them all). */
const nextLesson = (lessons, p) => lessons.find((l) => !p.lessons[l.id]?.passed) ?? lessons.at(-1);
/** The keys a lesson uses, so the keyboard shows the right part. */
function lessonNotes(l, songs) {
  const out = [];
  const add = (t) => {
    if (!t) return;
    if (t.midi != null) out.push(t.midi);
    else if (t.side) out.push(60);
    else if (t.group) out.push(t.group === 'bunny' ? 61 : 66);
    else if (t.pc) out.push(...t.pc.map((pc) => toMidi(`${pc}4`)));
  };
  for (const ph of l.phases) {
    (ph.targets ?? []).forEach(add);
    add(ph.target);
    (ph.patterns ?? []).flat().forEach(add);
    if (ph.song) out.push(...(songs.get(ph.song)?.notes ?? []).map(([n]) => toMidi(n)));
  }
  return out.length ? out : [60];
}

const lessonUI = createLessonUI({
  keyboard,
  audio,
  say,
  pose,
  songs: (id) => songsById?.get(id),
  dots: $('dots'),
  next: $('next'),
  onFinish: async (summary) => {
    const p = await loadProgress();
    const before = p.lessons[summary.lessonId];
    // Replaying never loses stars or re-locks anything.
    p.lessons[summary.lessonId] = {
      passed: !!(summary.passed || before?.passed),
      stars: Math.max(summary.stars ?? 0, before?.stars ?? 0),
    };
    p.resume = null;
    await saveProgress(p);
    goHome();
    reward(summary.stars ?? 0);
  },
});
let songsById = null;
let micTried = false;

async function startLesson() {
  const { lessons, songs } = await content;
  songsById = songs;
  const p = await loadProgress();
  const l = p.resume
    ? (lessons.find((x) => x.id === p.resume.lessonId) ?? nextLesson(lessons, p))
    : nextLesson(lessons, p);
  show('lesson');
  keyboard.setLabels('letters');
  keyboard.show(lessonNotes(l, songs));
  const w = keyboard.window;
  listenTo(w);
  const firstTime = !mic.running && !micTried;
  micTried = true;
  const listening = await startListening();
  if (firstTime) await say(listening ? 'listen.start' : 'listen.screen');
  lessonUI.start(l, { resume: p.resume, range: { low: w.lo, high: w.hi }, seed: flags.test ? 7 : undefined });
}
function goHome() {
  show('home');
  keyboard.glow([]);
  keyboard.setLabels('letters');
  keyboard.show(HOME_NOTES);
  listenTo(keyboard.window);
}
/** Stars for a finished lesson: they pop up over the meadow, and Pip hops. */
function reward(n) {
  const el = $('reward');
  el.innerHTML = Array.from(
    { length: 3 },
    (_, i) =>
      `<svg viewBox="-30 -30 60 60" class="${i < n ? 'won' : 'empty'}" aria-hidden="true">${star(0, 0, 26, i < n ? '#F2B53A' : '#D8CDB8')}</svg>`,
  ).join('');
  el.dataset.stars = String(n);
  el.hidden = false;
  pose('hop');
  [72, 76, 79, 84].forEach((m, i) => setTimeout(() => audio.play(m, { velocity: 0.5 }), i * 140));
  setTimeout(() => {
    el.hidden = true;
    pose('idle');
  }, 3200);
}
$('play').addEventListener('click', () => startLesson());
$('next').addEventListener('click', () => lessonUI.next());
$('close').addEventListener('click', async () => {
  const state = lessonUI.close();
  const p = await loadProgress();
  p.resume = state; // she comes back to this part next time
  await saveProgress(p);
  goHome();
});

// The egg appears only now that it answers a tap (on a slow iPad, an egg that ignores her is a dead end).
$('start').hidden = false;

// ---------- "Sound took a nap": iPadOS paused our audio ----------
function checkSound() {
  if (!started || restarting || document.visibilityState !== 'visible') return;
  if (ctx.state !== 'running') $('resume').hidden = false;
}
ctx.addEventListener?.('statechange', checkSound);
document.addEventListener('visibilitychange', () => setTimeout(checkSound, 300));
$('resume-btn').addEventListener('click', async () => {
  restarting = true;
  setAudioSession('playback');
  try {
    await audio.unlock();
  } catch {
    /* stays on the gate */
  }
  restarting = false;
  if (ctx.state === 'running') {
    $('resume').hidden = true;
    audio.play(72, { velocity: 0.5 });
  }
});

// ---------- offline ----------
if (!flags.noSw && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

// ---------- test hook (test mode only) ----------
if (flags.test)
  window.__pianoPals = {
    version: VERSION,
    flags,
    audio,
    voice,
    clock,
    get pose() {
      return pipEl.dataset.pose;
    },
    get screen() {
      return screen;
    },
    get started() {
      return started;
    },
    keyboard,
    lesson: lessonUI,
    mic,
    progress: loadProgress,
  };
