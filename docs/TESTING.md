# Testing

## Automated (CI on every PR)

| Step          | Command               | What it covers                                                                                     |
| ------------- | --------------------- | -------------------------------------------------------------------------------------------------- |
| Lint + format | `npm run lint`        | ESLint, Prettier                                                                                   |
| Unit          | `npm test`            | Notes, detection DSP (synthetic tones: hit rate and wrong-key rate), song checks, release plumbing |
| Songs         | `npm run songs:check` | Schema, keysNeeded, bars, chords, range, world teaching order, WAV previews in `tools/out/`        |
| End-to-end    | `npm run e2e`         | Phase 0 page in WebKit at iPad landscape: start, touch keys, mini-lesson, results                  |

Locally on a cloud dev box with only Chromium: `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npx playwright test --project=chromium`.

Detection is tested on synthetic piano tones today (100% hits C3–C6, 0% wrong keys). Adam's real recordings
replace them as fixtures before Phase 2 (SPEC 14.2).

Coming with Phase 1a: test mode (fixed clock, seed, fake audio/voice/mic), lesson engine and scoring unit tests,
visual snapshots of the map and lesson screen.

## Manual iPad checklist (each release, about 10 minutes)

1. Open the Home Screen app. It starts, Pip greets, keys play instantly.
2. Silent mode on: sound still plays.
3. Leave the app 1 minute and come back: sound works (or one tap brings it back).
4. Airplane Mode: close and reopen, the app loads with sound.
5. Play one lesson to the end: stars, unlock, Pip hops.
6. Close mid-lesson, reopen: it resumes.
7. Pinch, double-tap, swipe from the edge: nothing zooms or leaves.
8. Guided Access on: she can't leave.
9. Mic on (from Phase 2): play three notes, they light up.
10. Note anything odd in the PR.

## Testing the mic without a piano

No piano is needed for any test. Two layers:

1. **Unit (`tests/unit/detect-real.test.js`)**: real recorded grand-piano notes (Salamander, C3–C6) are played
   into simulated rooms (`tests/helpers/rooms.js`): quiet room, living-room echo, a digital keyboard's speaker,
   soft playing far away, someone talking nearby, and a slightly out-of-tune piano. Bar: 9 in 10 notes heard and
   fewer than 1 in 20 heard as the wrong key. A badly out-of-tune piano (+35 cents) is reported only: it needs
   the per-key calibration planned for Phase 2.
2. **Browser (`tests/e2e/mic-real-piano.spec.js`)**: the recorded piano plays Hot Cross Buns in a room and
   Chromium feeds it in as the microphone; the app's real mic module must hear every note in order.
