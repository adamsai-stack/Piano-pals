// Offline cache. Bump CACHE_VERSION with src/version.js on every release:
// a changed sw.js is how the iPad learns a new version exists.
const CACHE_VERSION = '0.3.0';
const CACHE = `piano-pals-${CACHE_VERSION}`;
const SAMPLES = [];
for (let o = 2; o <= 6; o++)
  for (const n of ['C', 'Ds', 'Fs', 'A']) SAMPLES.push(`assets/samples/salamander/${n}${o}.mp3`);
SAMPLES.push('assets/samples/salamander/C7.mp3');
const FILES = [
  './',
  'index.html',
  'manifest.json',
  'src/app/main.js',
  'src/app/app.css',
  'src/app/flags.js',
  'src/app/fakes.js',
  'src/ui/clay.js',
  'src/ui/pip.js',
  'src/ui/scene.js',
  'src/ui/keyboard.js',
  'src/ui/keyboard-layout.js',
  'src/app/lesson-ui.js',
  'src/engine/lesson-engine.js',
  'src/engine/scoring.js',
  'src/engine/song-player.js',
  'src/engine/targets.js',
  'src/engine/random.js',
  'data/lessons.json',
  'data/songs.json',
  'src/voice/script.js',
  'data/script.json',
  'vendor/fonts/fredoka-latin.woff2',
  'assets/voice/hello.0.mp3',
  'assets/voice/hello.1.mp3',
  'assets/voice/hello.2.mp3',
  'phase0/',
  'phase0/index.html',
  'phase0/main.js',
  'phase0/phase0.css',
  'src/version.js',
  'src/audio/notes.js',
  'src/audio/synth.js',
  'src/audio/voice.js',
  'src/audio/mic.js',
  'src/audio/detect/goertzel.js',
  'src/audio/detect/onset.js',
  'src/audio/detect/pitch.js',
  'src/state/idb.js',
  'vendor/Tone.js',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/icons/apple-touch-icon.png',
  ...SAMPLES,
];

// A new version takes over at once instead of waiting until every window is closed (on an iPad
// Home Screen app that can be days). Lessons in progress are not interrupted: pages only change
// on their next load.
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(FILES))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith('piano-pals-') && k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

// Pages: network first, so opening the app online always gets the newest version; the saved copy
// is the offline fallback. Everything else: cache first (instant, works offline).
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(() => caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html'))),
    );
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(
      (hit) =>
        hit ||
        fetch(e.request).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        }),
    ),
  );
});
