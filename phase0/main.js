// Phase 0 test page (SPEC section 17). A grown-up tool: each check explains what to do,
// shows live readings, and records Adam's result. "Copy results" gives a Markdown summary
// to paste back to Claude Code for docs/PHASE0-FINDINGS.md.
import { VERSION } from '../src/version.js';
import { toMidi, toName, isBlack, pitchClass } from '../src/audio/notes.js';
import { createSynth, setAudioSession, restartContext } from '../src/audio/synth.js';
import { createVoice } from '../src/audio/voice.js';
import { createMic } from '../src/audio/mic.js';
import { candidateSet } from '../src/audio/detect/pitch.js';
import { openStore } from '../src/state/idb.js';

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  for (const k of kids.flat()) if (k != null) e.append(k);
  return e;
};
const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.floor(s.length / 2)] : null;
};
const fmt = (n, d = 0) => (n == null || Number.isNaN(n) ? '–' : n.toFixed(d));
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

/* ---------- state kept between launches ---------- */
const RKEY = 'phase0-results';
let results = {};
try {
  results = JSON.parse(localStorage.getItem(RKEY) || '{}');
} catch {
  results = {};
}
const saveResults = () => {
  try {
    localStorage.setItem(RKEY, JSON.stringify(results));
  } catch {
    /* storage full: keep in memory */
  }
};
const measured = (results._measured ??= {});
const store = openStore('piano-pals-phase0');

/* ---------- audio, voice, mic ---------- */
let synth;
try {
  synth = createSynth();
} catch (e) {
  document.body.prepend(el('p', { className: 'banner', textContent: 'Could not load sound: ' + e.message }));
}
const voice = createVoice();
let mic = null;
const audioLog = [];
const logAudio = (msg) => {
  audioLog.push(`${new Date().toLocaleTimeString()}  ${msg}`);
  if (audioLog.length > 60) audioLog.shift();
  const box = $('#audio-log');
  if (box) box.textContent = audioLog.join('\n');
};

/* ---------- keyboard ---------- */
const LOW = toMidi('C3');
const HIGH = toMidi('C5');
const kbd = $('#kbd');
const keyEls = new Map();
let whiteIndex = 0;
for (let m = LOW; m <= HIGH; m++) {
  if (isBlack(m)) continue;
  const name = toName(m);
  const w = el('div', { className: 'w' }, el('span', { textContent: name[0] }));
  if (m === 60) w.prepend(el('span', { className: 'star', textContent: '★', title: 'Middle C' }));
  w.dataset.midi = m;
  kbd.append(w);
  keyEls.set(m, w);
  whiteIndex++;
  if (m < HIGH && isBlack(m + 1)) {
    const b = el('div', { className: 'b' });
    b.dataset.midi = m + 1;
    b.dataset.after = whiteIndex;
    kbd.append(b);
    keyEls.set(m + 1, b);
  }
}
const whiteCount = whiteIndex;
function placeBlackKeys() {
  const kw = kbd.scrollWidth;
  for (const b of kbd.querySelectorAll('.b')) b.style.left = `${(kw * Number(b.dataset.after)) / whiteCount}px`;
}
new ResizeObserver(placeBlackKeys).observe(kbd);

function flash(midi, cls = 'lit', ms = 220) {
  const k = keyEls.get(midi);
  if (!k) return;
  k.classList.add(cls);
  clearTimeout(k[`_${cls}`]);
  k[`_${cls}`] = setTimeout(() => k.classList.remove(cls), ms);
}

const keyListeners = new Set();
const tapTimes = [];
function onKey(midi, source, eventTime) {
  const at = synth.play(midi);
  if (eventTime != null) {
    tapTimes.push(at - eventTime);
    if (tapTimes.length > 20) tapTimes.shift();
    measured.touchToScheduleMs = median(tapTimes);
    $('#tap-ms').textContent = `tap→sound start: ${fmt(measured.touchToScheduleMs, 1)} ms (+ output ${fmt(
      (synth.latency().output ?? synth.latency().base ?? 0) * 1000,
    )} ms)`;
  }
  keyListeners.forEach((fn) => fn(midi, source));
}
synth?.onPlay((m) => flash(m));
const held = new Map();
kbd.addEventListener('pointerdown', (e) => {
  const k = e.target.closest('[data-midi]');
  if (!k) return;
  e.preventDefault();
  try {
    k.releasePointerCapture(e.pointerId);
  } catch {
    /* not captured */
  }
  held.set(e.pointerId, k);
  onKey(Number(k.dataset.midi), 'touch', e.timeStamp);
});
kbd.addEventListener('pointerover', (e) => {
  if (!held.has(e.pointerId)) return;
  const k = e.target.closest('[data-midi]');
  if (k && held.get(e.pointerId) !== k) {
    held.set(e.pointerId, k);
    onKey(Number(k.dataset.midi), 'touch', e.timeStamp);
  }
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => held.delete(e.pointerId));

$('#engine').addEventListener('change', (e) => {
  synth.engine = e.target.value;
  updateStatus();
});

/* ---------- blocked gestures (check 11) ---------- */
const blocked = { pinch: 0, doubleTap: 0 };
document.addEventListener('gesturestart', (e) => {
  e.preventDefault();
  blocked.pinch++;
  refreshBlocked();
});
document.addEventListener(
  'touchmove',
  (e) => {
    if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault();
  },
  { passive: false },
);
let lastTouchEnd = 0;
document.addEventListener(
  'touchend',
  (e) => {
    const now = performance.now();
    if (now - lastTouchEnd < 300 && !e.target.closest('textarea,select')) {
      e.preventDefault();
      blocked.doubleTap++;
      refreshBlocked();
    }
    lastTouchEnd = now;
  },
  { passive: false },
);
document.addEventListener('dblclick', (e) => e.preventDefault());
function refreshBlocked() {
  const b = $('#blocked');
  if (b) b.textContent = `Blocked so far: ${blocked.pinch} pinch, ${blocked.doubleTap} double-tap`;
}

/* ---------- status, interruption (check 2) ---------- */
function updateStatus() {
  if (!synth) return;
  const s = synth.context.state;
  const eng = synth.engine === 'sampler' ? (synth.ready ? 'piano samples' : 'loading samples…') : 'simple synth';
  $('#status').textContent = `Sound: ${s} · ${eng} · ${standalone ? 'Home Screen app' : 'Safari tab'} · v${VERSION}`;
}
let started = false;
// True while we suspend/resume on purpose (mic on/off); those state changes are not interruptions.
let restarting = false;
async function restartAudio() {
  restarting = true;
  try {
    await restartContext(synth.context);
  } finally {
    restarting = false;
    checkAudioAlive('after restart');
  }
}
function checkAudioAlive(reason) {
  updateStatus();
  if (!started || restarting) return;
  const s = synth.context.state;
  logAudio(`${reason}: audio is ${s}`);
  if (s !== 'running' && document.visibilityState === 'visible') $('#resume').hidden = false;
}
if (synth) synth.context.onstatechange = () => checkAudioAlive('state change');
document.addEventListener('visibilitychange', () => {
  logAudio(`page ${document.visibilityState}`);
  if (document.visibilityState === 'visible') setTimeout(() => checkAudioAlive('back'), 300);
});
addEventListener('pageshow', () => checkAudioAlive('page shown'));
$('#resume-btn').addEventListener('click', async () => {
  try {
    await synth.unlock();
  } catch {
    /* tried */
  }
  logAudio(`tapped to continue: audio is ${synth.context.state}`);
  $('#resume').hidden = synth.context.state === 'running';
  if (synth.context.state === 'running') synth.play(72);
  results._resumeWorked = synth.context.state === 'running';
  saveResults();
  updateStatus();
});

/* ---------- start gate ---------- */
$('#mode').textContent = standalone
  ? 'Running as the Home Screen app.'
  : 'Running in a Safari tab. Some checks need the Home Screen version (Share → Add to Home Screen).';
$('#start').addEventListener('click', async () => {
  measured.sessionType = setAudioSession('playback');
  try {
    await synth.unlock();
  } catch (e) {
    logAudio('unlock failed: ' + e.message);
  }
  voice.say(' '); // iOS: first speech must come from a tap
  $('#gate').hidden = true;
  started = true;
  updateStatus();
  logAudio(`started: audio is ${synth.context.state}`);
  const t0 = performance.now();
  synth
    .loadSampler()
    .then(() => {
      measured.sampleLoadMs = Math.round(performance.now() - t0);
      updateStatus();
    })
    .catch(() => {
      logAudio('samples failed to load, using simple synth');
      synth.engine = 'simple';
      $('#engine').value = 'simple';
      updateStatus();
    });
  const visits = ((await store.get('visits')) ?? 0) + 1;
  await store.set('visits', visits);
  if (!(await store.get('firstSaved'))) await store.set('firstSaved', new Date().toISOString());
  await store.set('lastOpen', new Date().toISOString());
  render();
});

/* ---------- result recorder ---------- */
function recorder(id) {
  const r = (results[id] ??= { result: '', notes: '' });
  const btn = (val, label) => {
    const b = el('button', { className: val, textContent: label });
    b.setAttribute('aria-pressed', String(r.result === val));
    b.addEventListener('click', () => {
      r.result = r.result === val ? '' : val;
      r.at = new Date().toISOString();
      saveResults();
      renderNav();
      render();
    });
    return b;
  };
  const notes = el('textarea', {
    id: `notes-${id}`,
    placeholder: 'Notes (what you saw, numbers, anything odd)',
    value: r.notes,
  });
  notes.addEventListener('input', () => {
    r.notes = notes.value;
    saveResults();
  });
  return el(
    'div',
    { className: 'box record' },
    el('h3', { textContent: 'Your result' }),
    el('div', { className: 'row' }, btn('pass', 'Pass'), btn('fail', 'Fail'), btn('unsure', 'Not sure')),
    notes,
  );
}

const steps = (...items) =>
  el(
    'ol',
    {},
    items.map((t) => el('li', { textContent: t })),
  );
const box = (title, ...kids) => el('div', { className: 'box' }, el('h3', { textContent: title }), ...kids);
const button = (label, fn, cls = '') => {
  const b = el('button', { textContent: label, className: cls });
  b.addEventListener('click', fn);
  return b;
};

/* ---------- mic helpers ---------- */
// Way A: tell iPadOS "play-and-record". Way B: let Safari choose ("auto").
// Both restart the audio context afterwards: v0.0.1 went silent with the mic on (check 6).
let micWay = 'A';
async function ensureMic() {
  if (mic?.running) return mic;
  measured.sessionType = setAudioSession(micWay === 'A' ? 'play-and-record' : 'auto');
  mic = createMic(synth.context, { isSelfSounding: () => synth.isSounding(300) });
  const t0 = performance.now();
  await mic.start();
  await restartAudio();
  measured.micStartMs = Math.round(performance.now() - t0);
  measured.micWay = micWay;
  const visits = (await store.get('visits')) ?? 0;
  measured.micGrantedOnVisit = visits;
  mic.on('note', (n) => {
    if (n.midi != null) flash(n.midi, 'heard', 400);
    keyListeners.forEach((fn) => n.midi != null && fn(n.midi, 'mic', n));
  });
  logAudio('mic on');
  return mic;
}
function stopMic() {
  mic?.stop();
  mic = null;
  measured.sessionType = setAudioSession('playback');
  restartAudio();
  logAudio('mic off');
}
function micError(e) {
  return el('p', { className: 'q', textContent: `Microphone not available: ${e.name || e.message}` });
}

/* ---------- the checks ---------- */
const PIP_LINES = [
  ['greet', 'Hi friend! Ready to make music with me?'],
  ['highlow', 'Little birds sing up high. Big bears sing down low!'],
  ['find', 'Can you find the bunny ears?'],
  ['right', 'Yes! You found it!'],
  ['miss', 'Ooh, close! Look for two black keys together.'],
  ['bye', 'Pip is getting sleepy. See you tomorrow!'],
];

const CHECKS = [
  {
    id: 'q1',
    title: '1. Tap-to-sound speed',
    q: 'Does sound feel instant when she taps a key?',
    view() {
      const lat = synth.latency();
      const out = el('div', { className: 'readout', textContent: fmt(measured.loopbackMs) + ' ms' });
      const runLoopback = async () => {
        try {
          const m = await ensureMic();
          m.setSelfMute(false);
          await m.measureNoise(800);
          const times = [];
          for (let i = 0; i < 6; i++) {
            const done = new Promise((resolve) => {
              const off = m.on('onset', (t) => {
                off();
                resolve(t);
              });
              setTimeout(() => {
                off();
                resolve(null);
              }, 500);
            });
            const sent = synth.click();
            const heard = await done;
            if (heard) times.push(heard - sent);
            await new Promise((r) => setTimeout(r, 400));
          }
          m.setSelfMute(true);
          measured.loopbackMs = median(times);
          measured.loopbackSamples = times.map((t) => Math.round(t));
          render();
        } catch (e) {
          out.replaceWith(micError(e));
        }
      };
      return [
        el(
          'div',
          { className: 'cols' },
          box(
            'How to test',
            steps(
              'Play the keys below with one finger, then fast with several fingers.',
              'Switch "Sound" between Piano samples and Simple synth. Does either feel laggy?',
              'Tap "Measure" in a quiet room. The iPad clicks and listens to itself 6 times.',
            ),
            el('p', { className: 'small', textContent: 'Pass looks like: feels instant, under 50 ms.' }),
          ),
          box(
            'Readings',
            el('p', {}, 'Speaker → mic round trip (median):'),
            out,
            el('p', {
              className: 'small',
              textContent: `This includes the mic's own delay, so the real tap-to-sound is less. Samples: ${
                measured.loopbackSamples?.join(', ') ?? '–'
              }. Audio output latency ${fmt((lat.output ?? 0) * 1000)} ms, base ${fmt(
                (lat.base ?? 0) * 1000,
              )} ms, ${lat.sampleRate} Hz. Piano samples loaded in ${fmt(measured.sampleLoadMs)} ms.`,
            }),
            el('div', { className: 'row' }, button('Measure', runLoopback, 'primary')),
          ),
        ),
      ];
    },
  },
  {
    id: 'q2',
    title: '2. Sound after interruptions',
    q: 'Does sound come back after the app goes to the background, the screen locks, or another app plays audio?',
    view() {
      return [
        el(
          'div',
          { className: 'cols' },
          box(
            'How to test (Home Screen app)',
            steps(
              'Play a key so you know sound works.',
              'Swipe up to go home, wait 10 s, come back. Play a key.',
              'Lock the screen, wait 30 s, unlock. Play a key.',
              'Start a song in Music or YouTube, come back. Play a key.',
              'If a "Sound took a nap" screen appears, tap it. Does sound return?',
            ),
          ),
          box('Audio log', el('div', { id: 'audio-log', className: 'log', textContent: audioLog.join('\n') })),
        ),
      ];
    },
  },
  {
    id: 'q3',
    title: '3. Muted or quiet iPad',
    q: 'Does sound play with the iPad muted or the volume low?',
    view() {
      const sel = el('select', { id: 'session' });
      for (const t of ['playback', 'ambient', 'auto']) sel.append(el('option', { value: t, textContent: t }));
      sel.value = measured.sessionType && measured.sessionType !== 'unsupported' ? measured.sessionType : 'playback';
      sel.addEventListener('change', () => {
        measured.sessionType = setAudioSession(sel.value);
        render();
      });
      return [
        el(
          'div',
          { className: 'cols' },
          box(
            'How to test',
            steps(
              'Leave "Audio mode" on playback. Tap "Play tune" and turn the volume up until it is comfortable.',
              'Swipe down from the top-right corner to open Control Center. Tap the bell so it shows a line through it (that is Silent mode). Tap "Play tune". Do you hear it? Tap the bell again to undo.',
              'Press the volume-down button until the volume is very low but not off. Tap "Play tune". Can you hear it from where she sits?',
            ),
            el('p', {
              className: 'small',
              textContent:
                'Pass = you hear the tune in Silent mode. At volume 0 nothing can play; that is expected, and the app will show a "turn me up" picture at the start.',
            }),
          ),
          box(
            'Try it',
            el('div', { className: 'row' }, el('label', {}, 'Audio mode ', sel)),
            el('p', {
              className: 'small',
              textContent: `Audio mode support: ${navigator.audioSession ? 'yes' : 'no (older iPadOS)'}`,
            }),
            el(
              'div',
              { className: 'row' },
              button('Play tune', () => playTune(), 'primary'),
            ),
          ),
        ),
      ];
    },
  },
  {
    id: 'q4',
    title: '4. Pip’s voice',
    q: 'How does the built-in voice sound? Which voices exist? Does it need a tap first?',
    view() {
      const list = el('div', { className: 'voices', textContent: 'Loading voices…' });
      voice.ready().then((vs) => {
        list.textContent = '';
        measured.voiceCount = vs.length;
        measured.voice = voice.current;
        if (!vs.length) list.textContent = 'No English voices found.';
        for (const [i, v] of vs.slice(0, 8).entries()) {
          const b = el(
            'button',
            {},
            el('span', { textContent: `${v.name}${i < 3 ? ' ★' : ''}` }),
            el('span', { className: 'small', textContent: `${v.lang}${v.localService ? '' : ' · online'}` }),
          );
          b.setAttribute('aria-pressed', String(voice.current.voiceURI === v.voiceURI));
          b.addEventListener('click', () => {
            voice.set({ voiceURI: v.voiceURI });
            measured.voice = voice.current;
            saveResults();
            voice.say(PIP_LINES[0][1]);
            list.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
          });
          list.append(b);
        }
      });
      const slider = (label, key, min, max) => {
        const i = el('input', { type: 'range', min, max, step: 0.05, value: voice.current[key], id: `voice-${key}` });
        i.addEventListener('change', () => {
          voice.set({ [key]: Number(i.value) });
          measured.voice = voice.current;
          saveResults();
          voice.say(PIP_LINES[3][1]);
        });
        return el('label', { className: 'row' }, `${label} `, i);
      };
      return [
        el(
          'div',
          { className: 'cols' },
          box(
            'Best voices on this iPad (tap to hear; ★ = suggested)',
            list,
            el('p', {
              className: 'small',
              textContent:
                'Still not nice? Settings → Accessibility → Read & Speak (or Spoken Content) → Voices → English → tap "Samantha (Enhanced)" or "Ava (Premium)" to download it, then reopen this app. Robot-style voices are hidden.',
            }),
          ),
          box(
            'Tune it',
            slider('Speed', 'rate', 0.6, 1.3),
            slider('Pitch', 'pitch', 0.8, 1.8),
            el(
              'div',
              { className: 'row' },
              PIP_LINES.map(([id, t]) => button(id, () => voice.say(t, { id }))),
            ),
            el('p', { className: 'small', textContent: `Speech supported: ${voice.supported ? 'yes' : 'no'}` }),
          ),
        ),
      ];
    },
  },
  {
    id: 'q5',
    title: '5. Mic permission',
    q: 'Does the mic work in the Home Screen version? Does it re-ask permission every launch?',
    view() {
      const state = el('span', { textContent: '…' });
      navigator.permissions
        ?.query({ name: 'microphone' })
        .then((p) => (state.textContent = p.state))
        .catch(() => (state.textContent = 'unknown'));
      return [
        el(
          'div',
          { className: 'cols' },
          box(
            'How to test (Home Screen app)',
            steps(
              'Tap "Turn on mic" and allow it.',
              'Close the app fully (swipe it away in the app switcher), reopen it, tap "Turn on mic" again.',
              'Note whether iPadOS asked again.',
            ),
          ),
          box(
            'Readings',
            el('p', {}, 'Permission state: ', state),
            el('p', {
              className: 'small',
              textContent: `Mic started in ${fmt(measured.micStartMs)} ms. Mic on now: ${mic?.running ? 'yes' : 'no'}.`,
            }),
            el(
              'div',
              { className: 'row' },
              button(
                'Turn on mic',
                async () => {
                  try {
                    await ensureMic();
                  } catch (e) {
                    measured.micError = e.name;
                  }
                  render();
                },
                'primary',
              ),
              button('Turn off mic', () => {
                stopMic();
                render();
              }),
            ),
          ),
        ),
      ];
    },
  },
  {
    id: 'q6',
    title: '6. Volume with mic on',
    q: 'When the mic is on, does the iPad get quieter or switch speakers?',
    view() {
      return [
        el(
          'div',
          { className: 'cols' },
          box(
            'How to test',
            steps(
              'With the mic off, tap "Play tune". Remember how loud it is.',
              'Way A is picked. Tap "Turn on mic", then "Play tune". Note: loud, quiet or silent? Tap "Turn off mic".',
              'Tap "Way B" and do the same. Note which way sounds right.',
            ),
            el('p', {
              className: 'small',
              textContent: 'In the notes, write e.g. "A silent, B loud". Version 0.0.1 was silent with the mic on.',
            }),
          ),
          box(
            'Try it',
            el(
              'p',
              {},
              `Mic is ${mic?.running ? 'ON' : 'off'}. Way ${micWay}. Audio mode: ${measured.sessionType ?? '–'}`,
            ),
            el(
              'div',
              { className: 'row' },
              ['A', 'B'].map((w) => {
                const b = button(`Way ${w}`, () => {
                  stopMic();
                  micWay = w;
                  render();
                });
                b.setAttribute('aria-pressed', String(micWay === w));
                return b;
              }),
            ),
            el(
              'div',
              { className: 'row' },
              button('Play tune', () => playTune(), 'primary'),
              button(mic?.running ? 'Turn off mic' : 'Turn on mic', async () => {
                if (mic?.running) stopMic();
                else
                  try {
                    await ensureMic();
                  } catch {
                    /* shown on q5 */
                  }
                render();
              }),
            ),
          ),
        ),
      ];
    },
  },
  {
    id: 'q7',
    title: '7. Hearing her piano',
    q: 'Can the mic hear her piano clearly from the music stand?',
    view() {
      const meter = el('i');
      const heard = el('div', { className: 'readout', textContent: '–' });
      const target = el('div', {
        className: 'target',
        textContent: detectGame.target ? toName(detectGame.target) : '–',
      });
      const tally = el('p', {});
      const showTally = () => {
        const g = detectGame;
        const total = g.hit + g.wrong + g.unsure;
        tally.textContent = `Right ${g.hit} · wrong key ${g.wrong} · not sure ${g.unsure} · no reaction ${g.none}  (of ${total + g.none})`;
        measured.detection = { ...g, target: undefined, range: g.range };
      };
      showTally();
      const log = el('div', { className: 'log', textContent: detectGame.log.join('\n') });
      const rangeSel = el('select', { id: 'det-range' });
      for (const [v, l] of [
        ['mid', 'Middle C area (F3–G4)'],
        ['wide', 'C3 to C6, one at a time'],
      ])
        rangeSel.append(el('option', { value: v, textContent: l }));
      rangeSel.value = detectGame.range;
      rangeSel.addEventListener('change', () => {
        detectGame.range = rangeSel.value;
        nextTarget();
        render();
      });
      const nextTarget = () => {
        const [lo, hi] = detectGame.range === 'mid' ? [toMidi('F3'), toMidi('G4')] : [toMidi('C3'), toMidi('C6')];
        detectGame.target = lo + Math.floor(Math.random() * (hi - lo + 1));
        mic?.setCandidates(candidateSet([detectGame.target], { spread: 7 }));
        target.textContent = toName(detectGame.target);
      };
      const start = async () => {
        try {
          const m = await ensureMic();
          heard.textContent = 'Shh… measuring room';
          const floor = await m.measureNoise(2000);
          measured.noiseFloor = Number(floor.toFixed(4));
          heard.textContent = 'Play the key shown';
          nextTarget();
          detectGame.off?.();
          const offs = [
            m.on('level', (l) => (meter.style.width = `${Math.min(100, Math.sqrt(l) * 220)}%`)),
            m.on('note', (n) => {
              const ms = Math.round(n.detectedAt - n.at);
              detectGame.latencies.push(ms);
              const name = n.midi == null ? 'not sure' : toName(n.midi);
              heard.textContent = `Heard: ${name}`;
              if (!detectGame.target) return;
              if (n.midi === detectGame.target) detectGame.hit++;
              else if (n.midi == null) detectGame.unsure++;
              else detectGame.wrong++;
              detectGame.log.unshift(`${toName(detectGame.target)} → ${name}  (+${ms} ms)`);
              log.textContent = detectGame.log.slice(0, 40).join('\n');
              measured.detectMs = median(detectGame.latencies);
              showTally();
              if (n.midi === detectGame.target) setTimeout(nextTarget, 500);
            }),
          ];
          detectGame.off = () => offs.forEach((o) => o());
        } catch (e) {
          heard.replaceWith(micError(e));
        }
      };
      return [
        el(
          'div',
          { className: 'cols' },
          box(
            'How to test',
            steps(
              'Put the iPad on the music stand where she will use it. Quiet room.',
              'Tap "Start", stay quiet for 2 seconds.',
              'Play the key shown, at a normal loudness. Play 20 keys.',
              'Tap "It didn’t react" when nothing happens.',
              'Then repeat with the TV on or people talking.',
            ),
            el('div', { className: 'row' }, el('label', {}, 'Keys ', rangeSel)),
          ),
          box(
            'Live',
            el('div', { className: 'meter' }, meter),
            el(
              'div',
              { className: 'row' },
              el('div', {}, el('p', { className: 'small', textContent: 'Play' }), target),
              el('span', { className: 'spacer' }),
              heard,
            ),
            tally,
            el('p', {
              className: 'small',
              textContent: `Noise floor ${fmt(measured.noiseFloor, 4)} · detection time ${fmt(measured.detectMs)} ms after the strike`,
            }),
            el(
              'div',
              { className: 'row' },
              button('Start', start, 'primary'),
              button('It didn’t react', () => {
                detectGame.none++;
                showTally();
                saveResults();
              }),
              button('Skip key', () => nextTarget()),
              button('Reset', () => {
                Object.assign(detectGame, { hit: 0, wrong: 0, unsure: 0, none: 0, log: [], latencies: [] });
                render();
              }),
            ),
            log,
          ),
        ),
      ];
    },
  },
  {
    id: 'q8',
    title: '8. Saved progress',
    q: 'Does saved progress survive closing the app, restarting the iPad, and a week of not using it?',
    view() {
      const info = el('p', { textContent: 'Reading…' });
      Promise.all([store.get('visits'), store.get('firstSaved'), store.get('lastOpen'), store.persistent()]).then(
        ([v, f, l, p]) => {
          measured.storage = { visits: v, firstSaved: f, persisted: p };
          info.textContent = `Opened ${v ?? 0} times. First saved ${f ? new Date(f).toLocaleString() : 'never'}. Last opened ${
            l ? new Date(l).toLocaleString() : '–'
          }. Protected storage: ${p == null ? 'not supported' : p ? 'yes' : 'no'}.`;
        },
      );
      return [
        el(
          'div',
          { className: 'cols' },
          box(
            'How to test (Home Screen app)',
            steps(
              'Note the "first saved" date below.',
              'Close the app, reopen: the open count goes up by one.',
              'Restart the iPad, reopen: same first-saved date.',
              'Leave it a week (8 days is best), reopen: same first-saved date.',
            ),
          ),
          box(
            'Readings',
            info,
            el(
              'div',
              { className: 'row' },
              button('Ask iPad to protect data', async () => {
                measured.persistGranted = await store.askPersist();
                render();
              }),
            ),
          ),
        ),
      ];
    },
  },
  {
    id: 'q9',
    title: '9. Offline and updates',
    q: 'Does the app load offline, and do updates arrive when online?',
    view() {
      const info = el('p', { textContent: swInfo() });
      return [
        el(
          'div',
          { className: 'cols' },
          box(
            'How to test (Home Screen app)',
            steps(
              'Open the app once online and wait until it says "ready offline" below.',
              'Turn on Airplane Mode. Close and reopen the app. Does it load, with sound?',
              'Turn Airplane Mode off. When Claude ships a new version, reopen the app: a "New version ready" bar should appear.',
            ),
          ),
          box(
            'Readings',
            info,
            el(
              'div',
              { className: 'row' },
              button('Check for update', () => swReg?.update().then(() => (info.textContent = swInfo()))),
            ),
          ),
        ),
      ];
    },
  },
  {
    id: 'q10',
    title: '10. Guided Access',
    q: 'Optional: skip it if you don’t plan to lock her into the app. Does Guided Access keep her inside the app?',
    view() {
      return [
        box(
          'How to test',
          steps(
            'Settings → Accessibility → Guided Access → turn on, set a passcode.',
            'Open the Piano Pals Home Screen app.',
            'Triple-click the top (or Home) button → Start.',
            'Try to swipe home or open Control Center. She should not be able to leave.',
            'Triple-click and enter the passcode to end it.',
          ),
        ),
      ];
    },
  },
  {
    id: 'q11',
    title: '11. No accidental zoom',
    q: 'Are pinch-zoom, swipe-back and double-tap-zoom blocked?',
    view() {
      return [
        el(
          'div',
          { className: 'cols' },
          box(
            'How to test',
            steps(
              'Pinch on the page and on the keys.',
              'Double-tap quickly anywhere.',
              'Swipe in from the left edge.',
              'Bang several keys at once with a flat hand.',
            ),
            el('p', { className: 'small', textContent: 'Pass looks like: nothing zooms, scrolls away or goes back.' }),
          ),
          box('Readings', el('p', { id: 'blocked' })),
        ),
      ];
    },
    after: refreshBlocked,
  },
  {
    id: 'lesson',
    title: 'Mini-lesson: Find C',
    q: 'One tiny lesson to try with her (touch or mic). Watch: can she follow Pip without your help?',
    view: lessonView,
  },
  {
    id: 'summary',
    title: 'Results',
    q: 'Your results so far. Copy them and paste them to Claude Code.',
    view: summaryView,
  },
];

const detectGame = { range: 'mid', target: null, hit: 0, wrong: 0, unsure: 0, none: 0, log: [], latencies: [] };

function playTune() {
  const tune = ['C4', 'E4', 'G4', 'C5', 'G4', 'E4', 'C4'];
  tune.forEach((n, i) => setTimeout(() => synth.play(toMidi(n)), i * 260));
}

/* ---------- mini-lesson: Find C (any C counts: note names, not exact keys) ---------- */
const lesson = { round: 0, misses: 0, stars: 0, active: false };
const LESSON_LINES = {
  intro: ['C lives left of the two black keys. Can you find C?'],
  prompt: ['Find C!', 'Where is C?', 'Can you find another C?'],
  right: ['Yes! You found C!', 'Wow, you’re fast!', 'That’s it! Pip is so happy!'],
  miss: ['Ooh, close! C is left of the two black keys.', 'Let’s try again. You can do it!'],
  help: ['I’ll help! Look where it’s glowing.'],
  done: ['You found C five times! Let’s dance!'],
};
let lastLine = '';
function pick(kind) {
  const opts = LESSON_LINES[kind].filter((l) => l !== lastLine);
  lastLine = opts[Math.floor(Math.random() * opts.length)] ?? LESSON_LINES[kind][0];
  return lastLine;
}
function clearGlow() {
  keyEls.forEach((k) => k.classList.remove('glow'));
}
function glowCs() {
  for (const m of [48, 60, 72]) keyEls.get(m)?.classList.add('glow');
}
function lessonSay(text) {
  const b = $('#bubble');
  if (b) b.textContent = text;
  return voice.say(text);
}
async function lessonRound() {
  clearGlow();
  if (lesson.round >= 5) {
    lesson.active = false;
    await lessonSay(pick('done'));
    render();
    return;
  }
  // Hints fade: rounds 1-2 glow, 3-5 nothing (labels stay on the on-screen keys).
  if (lesson.round < 2) glowCs();
  lesson.misses = 0;
  lessonSay(lesson.round === 0 ? LESSON_LINES.intro[0] : pick('prompt'));
}
keyListeners.add(async (midi) => {
  if (!lesson.active) return; // a tap interrupts Pip: say() cancels the current line
  if (pitchClass(toName(midi)) === 'C') {
    lesson.stars += lesson.misses === 0 ? 1 : 0;
    lesson.round++;
    clearGlow();
    await lessonSay(pick('right'));
    lessonRound();
    render();
  } else {
    lesson.misses++;
    if (lesson.misses >= 2) {
      glowCs();
      lessonSay(pick('help'));
    } else lessonSay(pick('miss'));
  }
});
function lessonView() {
  const pip = pipSvg();
  return [
    el(
      'div',
      { className: 'lesson' },
      pip,
      el('div', {
        id: 'bubble',
        className: 'bubble',
        textContent: lesson.active ? '…' : 'Tap Start lesson, then hand her the iPad.',
      }),
    ),
    el('p', { className: 'stars', textContent: '★'.repeat(lesson.stars) + '☆'.repeat(5 - lesson.stars) }),
    el(
      'div',
      { className: 'row' },
      button(
        lesson.active ? 'Restart lesson' : 'Start lesson',
        () => {
          Object.assign(lesson, { round: 0, misses: 0, stars: 0, active: true });
          render();
          lessonRound();
        },
        'primary',
      ),
      button(mic?.running ? 'Mic is on' : 'Use mic too', async () => {
        try {
          const m = await ensureMic();
          await m.measureNoise(1500);
          m.setCandidates(candidateSet([48, 60, 72], { spread: 4 }));
        } catch {
          /* touch still works */
        }
        render();
      }),
    ),
    el('p', {
      className: 'small',
      textContent:
        'Any C counts (C3, C4 or C5). Rounds 1–2 glow, rounds 3–5 do not. After two misses the C keys glow again. One star per round found without a miss.',
    }),
  ];
}
function pipSvg() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 120 120');
  svg.setAttribute('class', 'pip');
  svg.setAttribute('aria-label', 'Pip the songbird (placeholder)');
  const shapes = [
    ['ellipse', { cx: 60, cy: 70, rx: 38, ry: 34, fill: '#2bb3a8' }],
    ['ellipse', { cx: 66, cy: 80, rx: 22, ry: 18, fill: '#ffe08a' }],
    ['path', { d: 'M26 64 Q8 60 14 82 Q24 78 30 74Z', fill: '#1d8f86' }],
    ['circle', { cx: 72, cy: 56, r: 9, fill: '#fff' }],
    ['circle', { cx: 74, cy: 56, r: 5, fill: '#23201a' }],
    ['path', { d: 'M92 62 L110 66 L92 72Z', fill: '#ff9f1c' }],
    [
      'path',
      { d: 'M50 38 Q56 22 66 36', stroke: '#1d8f86', 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' },
    ],
  ];
  for (const [tag, attrs] of shapes) {
    const s = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
    svg.append(s);
  }
  return svg;
}

/* ---------- summary ---------- */
function deviceInfo() {
  const lat = synth?.latency() ?? {};
  return {
    version: VERSION,
    userAgent: navigator.userAgent,
    standalone,
    screen: `${screen.width}x${screen.height} @${devicePixelRatio}x`,
    sampleRate: lat.sampleRate,
    outputLatencyMs: lat.output != null ? Math.round(lat.output * 1000) : null,
    baseLatencyMs: lat.base != null ? Math.round(lat.base * 1000) : null,
    audioSession: navigator.audioSession ? 'supported' : 'not supported',
    ...measured,
  };
}
function summaryMarkdown() {
  const lines = [`# Phase 0 results (v${VERSION}, ${new Date().toLocaleString()})`, ''];
  for (const c of CHECKS.filter((c) => /^q\d/.test(c.id))) {
    const r = results[c.id] ?? {};
    lines.push(`- **${c.title}**: ${r.result || 'not done'}${r.notes ? ` — ${r.notes.replace(/\n/g, ' ')}` : ''}`);
  }
  const l = results.lesson ?? {};
  lines.push(`- **Mini-lesson**: ${l.result || 'not done'}${l.notes ? ` — ${l.notes.replace(/\n/g, ' ')}` : ''}`);
  lines.push('', '```json', JSON.stringify(deviceInfo(), null, 2), '```');
  return lines.join('\n');
}
function summaryView() {
  const text = summaryMarkdown();
  const pre = el('div', { className: 'log', textContent: text });
  pre.style.maxHeight = '340px';
  const note = el('span', { className: 'small' });
  return [
    el(
      'div',
      { className: 'row' },
      button(
        'Copy results',
        async () => {
          try {
            await navigator.clipboard.writeText(summaryMarkdown());
            note.textContent = 'Copied. Paste it into the chat with Claude Code.';
          } catch {
            note.textContent = 'Copy was blocked: press and hold the text below to select it.';
            pre.style.userSelect = 'text';
          }
        },
        'primary',
      ),
      navigator.share
        ? button('Share…', () =>
            navigator.share({ title: 'Piano Pals Phase 0', text: summaryMarkdown() }).catch(() => {}),
          )
        : null,
      note,
    ),
    pre,
  ];
}

/* ---------- service worker (check 9) ---------- */
let swReg = null;
let swState = 'not registered';
function swInfo() {
  return `Service worker: ${swState}. Cache version: ${VERSION}. ${navigator.onLine ? 'Online' : 'Offline'}.`;
}
if ('serviceWorker' in navigator && !/[?&]nosw/.test(location.search)) {
  navigator.serviceWorker
    .register('../sw.js', { scope: '../' })
    .then((reg) => {
      swReg = reg;
      swState = reg.active ? 'ready offline' : 'installing';
      navigator.serviceWorker.ready.then(() => (swState = 'ready offline'));
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w?.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) $('#update').hidden = false;
        });
      });
    })
    .catch((e) => (swState = 'failed: ' + e.message));
  $('#reload').addEventListener('click', () => location.reload());
}

/* ---------- navigation ---------- */
let current = localStorage.getItem('phase0-current') || 'q1';
function renderNav() {
  const nav = $('#nav');
  nav.textContent = '';
  for (const c of CHECKS) {
    const r = results[c.id]?.result;
    const b = el('button', {}, el('span', { className: `dot ${r || ''}` }), c.title);
    b.setAttribute('aria-current', String(c.id === current));
    b.addEventListener('click', () => {
      current = c.id;
      try {
        localStorage.setItem('phase0-current', current);
      } catch {
        /* fine */
      }
      renderNav();
      render();
    });
    nav.append(b);
  }
}
function render() {
  const c = CHECKS.find((x) => x.id === current) ?? CHECKS[0];
  const panel = $('#panel');
  panel.textContent = '';
  panel.append(
    el('h2', { textContent: c.title }),
    el('p', { className: 'q', textContent: c.q }),
    ...(started ? c.view() : []),
  );
  if (c.id !== 'summary') panel.append(recorder(c.id));
  c.after?.();
  saveResults();
}
renderNav();
render();
updateStatus();

// Test hook (SPEC 14.4 seed): lets Playwright feed "she played" events without a mic.
if (/[?&]testmode=1/.test(location.search)) {
  window.__pianoPals = { play: (name) => onKey(toMidi(name), 'test'), results, lesson };
}
