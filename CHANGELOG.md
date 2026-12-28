# Changelog

## Unreleased

- **She plays her real piano (D-019, ST-019).** On the first Play the iPad asks for the mic; Pip says "Play on your real piano. I'm listening!" and an ear shows she is listening (dimmed while Pip talks or plays). Keys she plays light up on screen and count in the lesson. If the mic is refused, Pip says to tap the screen and lessons work by touch.
- Detection: a lower octave now wins at ≥5% of the winner's fundamental (D-020), so low notes are no longer heard an octave up. The real-piano test now offers both octaves, as in a lesson.
- Tests: a recorded piano in a simulated living room is fed in as the mic during Lesson 1, and the real app must light the keys it hears; a tapped key must make real sound at the speakers; the journey test plays a lesson by "real piano" and another with the mic refused.

- **Lessons (ST-006 to ST-009, ST-012).** A golden Play star on the home screen opens her next lesson. Lessons run from `data/lessons.json` with progress dots, "Find it!" rounds whose hints fade, echo rounds where she copies Pip, song mode, and a big "keep going" button between parts. Closing saves her place; finishing saves stars (replays never lose any) and the next Play opens the next lesson.
- Pip demonstrates high and low on keys that are on screen, so the lights show.
- Fix: the yellow start egg only appears once it responds, so an early tap on a slow iPad is never ignored.
- Fix: the progress dots no longer cover the close button.
- Tests: the journey test plays a whole lesson the way a child does (tap what glows, have a go when nothing does), checks it never leaves her with nothing to tap, and covers closing and resuming.

- Pip's moods (ST-005): idle, talking, cheering, hopping, thinking and sleepy. She hops three times for her first note; the ear button repeats her line; she never says the same line twice in a row.

- Pip's hello now tells her what to do ("Tap the star to play!") instead of asking a question she can't answer out loud.

- The on-screen piano (ST-004): about 1.5 octaves of big keys (60 px or more on any iPad) with letters and a star on middle C, a mini-map of the whole 61-key keyboard (tap it to move), and several fingers at once. For now it sits on the home screen under Pip, and after Pip's hello the star key (middle C) glows so there's always something to tap.
- Fix: changing which key glows no longer drops a key that a finger is holding.
- Tests: a full first-session walk-through with real touch taps at iPad size checks that every step has a next thing to tap.

- 0.1.0: the real app starts here (ST-003). The home page is now the Soft Clay start screen: one big yellow egg unlocks sound, a C–E–G chime plays and Pip says hello ("Hello again!" on a return visit). If iPadOS pauses the sound, sleepy Pip and one tap bring it back. Fredoka font bundled. The Phase 0 checks stay at `/phase0/`.

- Mic tests without a piano: real recorded piano notes in six simulated rooms, and a browser test that feeds a recorded Hot Cross Buns in as the microphone.

- Phase 0 v0.0.3: turning the mic on or off no longer covers the page with "Sound took a nap" (bug from v0.0.2); e2e test with a fake mic.

- Pip's voice re-recorded: pauses at every full stop and comma, warmer 70/30 Heart + Bella blend, a little slower (ST-011, D-017).

- Pip's script (`data/script.json`, 34 moments × 3 versions) recorded in the Heart voice (156 clips, 1.7 MB); line picker never repeats; clip player with built-in voice fallback (ST-011).

- Phase 0 v0.0.2: better voice for Pip (ranked, robot voices hidden, gentler pitch); audio restarts after the mic switches on (v0.0.1 went silent); clearer steps for checks 3, 4, 6; check 10 optional.

- Phase 0 iPad test page (`/phase0/`): 11 checks, Find C mini-lesson, copyable results (ST-001).
- Repo bootstrap: CI, PR template, offline service worker, manifest, Cloudflare headers (ST-002).
- Detection DSP (onset, Goertzel, candidate-set pitch) with synthetic-tone tests.
- Starter songs (7) with schema and `npm run songs:check`.
- Spec v2.1, project plan, backlog, assumptions and decisions.
