// Piano Pals app shell (ST-003): one big button unlocks sound and Pip says hello. If iPadOS pauses
// the sound later (a call, another app, the screen locking), a "tap to continue" screen brings it back.
import { readFlags, createClock, pickRandom } from './flags.js';
import { createFakeAudio, createFakeVoice } from './fakes.js';
import { createSynth, setAudioSession } from '../audio/synth.js';
import { createClipVoice } from '../audio/voice.js';
import { createScript } from '../voice/script.js';
import { openStore } from '../state/idb.js';
import { pipSVG } from '../ui/pip.js';
import { createKeyboard } from '../ui/keyboard.js';
import { meadowSVG } from '../ui/scene.js';
import { painter, PALETTE } from '../ui/clay.js';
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
  show('home', { keepBubble: true });
  keyboard.glow([60]); // always a next step: the star key glows until she plays
});

// Home is a placeholder until ST-016: Pip waits above the piano and chirps when tapped; every key plays.
let cheered = false;
const keyboard = createKeyboard($('home-kb'), {
  onKey: (midi) => {
    keyboard.glow([]); // the screen answers her finger first, even if sound has a problem
    try {
      audio.play(midi);
    } catch (e) {
      console.warn('play failed', e);
    }
    if (!cheered) {
      cheered = true;
      pose('hop'); // three happy hops for her first note
      setTimeout(() => pose('idle'), 1700);
    }
  },
  labels: 'letters',
});
keyboard.show([60, 64, 67]); // around middle C until lessons choose their notes
pipEl.addEventListener('click', () => screen === 'home' && say('hello', { variant: 2 }));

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
  };
