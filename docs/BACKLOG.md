# Backlog

Owner: product-analyst. Only Adam moves a story to `approved` or `parked`.
To approve: say "approve ST-003 to ST-013" (or any subset) in chat, or edit the status here.

ST-003 to ST-014 approved by Adam in chat on 17 Dec 2026. ST-005 (Pip) and ST-010 (map) wait for the round-2 look (D-012).
ST-015 to ST-018 approved by Adam in chat on 22 Dec 2026. Tappable prototype of the whole flow: `docs/ux/prototype/`.

## Phase 0 and bootstrap

```
ID: ST-001   Status: in review (A-002)
As a parent, I want a small test page I can run on her iPad so that we know sound, voice, mic, storage and
offline work before building lessons.
- Given the page is on the Home Screen, when I tap "Tap to start", then keys play with no noticeable lag.
- Given each of the 11 checks in SPEC 17, when I open it, then it tells me what to do and shows live readings.
- Given I've recorded results, when I tap "Copy results", then I get a Markdown summary to paste to Claude.
- Given the iPad is offline after one online visit, when I open the app, then it loads with sound.
Owner(s): tech-lead     Size: M
```

```
ID: ST-002   Status: in review (A-002)
As a parent, I want the repo, CI and preview links set up so that every change is checked and I can try it on
the iPad before merging.
- Given a PR, when CI runs, then lint, unit tests, song dry-run and WebKit end-to-end tests all run.
- Given a PR, when Cloudflare builds it, then it has its own preview URL.
Owner(s): tech-lead     Size: S
```

## Phase 1a — "First notes" (in build order)

```
ID: ST-003   Status: in review
As a 4–5 yr old, I want to tap one big button and hear Pip greet me so that I can start without reading.
- Given first launch, when she taps the big start button, then sound unlocks and Pip says hello.
- Given ?testmode=1, then animations are off, the clock and randomness are fixed, and audio/voice/mic are fakes.
- Given audio was interrupted, when she returns, then a Pip "tap to continue" screen appears and sound works after one tap.
Owner(s): tech-lead, ux-pip     Size: M
```

```
ID: ST-004   Status: in review
As a 4–5 yr old, I want big piano keys on screen that light up when I tap them so that I see and hear each note.
- Given the configured keyboard (default C2–C7), then the screen shows a window of about 1.5 octaves around the notes in use, keys ≥ 60px wide, with a mini-map of the whole keyboard.
- Given middle C is visible, then it has a small star.
- Given label style "letters", then white keys show their letter.
- When she taps a key, then it plays within the latency found in Phase 0 and lights up; several fingers at once all work.
Owner(s): tech-lead, ux-pip     Size: M
```

```
ID: ST-005   Status: done
As a 4–5 yr old, I want Pip to talk, cheer, think and hop so that she feels like a friend guiding me.
- Given the design Adam picked, then Pip is an SVG with idle, talking, cheering, thinking, hopping and sleepy states.
- When Pip speaks, then a speech bubble shows the line and the voice says it; the ear button says it again.
- Given the same moment repeats, then Pip never says the same line twice in a row.
Owner(s): ux-pip, tech-lead     Size: M     Needs: design pick (domino C1)
```

```
ID: ST-006   Status: done
As a 4–5 yr old, I want each lesson to be a short series of games so that I learn one new thing at a time.
- Given lessons.json, then the lesson engine runs the listed phases in order, shows progress dots, and finishes in 6–8 min for the 4–5 band.
- When she closes mid-lesson (X), then her place is saved and the lesson resumes at that phase.
- Given Lessons 1, 2, 6, 7 and 8 from piano-teacher, then all run from data with no lesson-specific code.
Owner(s): tech-lead, piano-teacher     Size: L
```

```
ID: ST-007   Status: done
As a 4–5 yr old, I want "Find it!" games where hints fade so that I learn to find keys on my own.
- Given 5 rounds, then hints go glow → label only → nothing, slowly (4–5 band).
- Given a miss, then the key she pressed lights gently, Pip gives a hint, and there is no buzzer or red X.
- Given two misses, then the target glows and she is cheered when she plays it.
- Given 3 of 5 rounds found without the glow, then the lesson's Find it gate passes (4–5 band).
- Given "find C", then any C counts (D-002).
Owner(s): tech-lead, piano-teacher, ux-pip     Size: M
```

```
ID: ST-008   Status: done
As a 4–5 yr old, I want to copy short patterns Pip plays so that I train my ear and memory.
- Given an echo round, then Pip plays 2–3 notes with lights, then she copies them.
- Given later rounds, then lights turn off and she copies by ear.
- Given 3 of 5 echoes right (4–5 band), then the Echo gate passes.
Owner(s): tech-lead, piano-teacher     Size: M
```

```
ID: ST-009   Status: in review
As a 4–5 yr old, I want to play a whole song with the next note glowing so that I feel like a real piano player.
- Given song mode at ★, then Pip plays the song first with lights, then the next note glows on her turn.
- When she plays the right note, then it sparkles and the song moves on; when she plays another note, the song waits with a soft hint.
- Given Hot Cross Buns, then she can finish it by touch, and stars are saved.
Owner(s): tech-lead, piano-teacher     Size: M
```

```
ID: ST-010   Status: approved
As a 4–5 yr old, I want a map of stepping stones where Pip hops to the next stone when I pass a lesson so that I
see my progress and want to keep going.
- Given progress, then completed stones show 0–3 stars, the current stone has Pip, later stones are locked.
- When she passes a lesson, then the next lock shakes and pops and Pip hops over with a happy sound.
- Given a replayed stone, then it never re-locks anything.
- Given the grown-up gear, then it opens only after a 3-second hold.
Owner(s): ux-pip, tech-lead     Size: L     Needs: design pick (domino C1)
```

```
ID: ST-011   Status: in review
As a 4–5 yr old, I want Pip's words to be short, kind and specific so that I always know what to do next.
- Given script.json, then every slice moment has ≥ 3 variants with IDs, ≤ 8 words where possible.
- Given a miss, then lines help and never judge.
Owner(s): ux-pip, piano-teacher     Size: S
```

```
ID: ST-012   Status: done
As a parent, I want her progress kept on the iPad so that she never loses what she has done.
- Given progress in IndexedDB with schemaVersion 1, when the app is closed, restarted or unused for a week, then progress is still there.
- Given storage is full or unavailable, then the app still works for the session and does not crash.
Owner(s): tech-lead     Size: M
```

```
ID: ST-013   Status: approved
As a parent, I want the app to work offline and update itself so that it always opens, even without Wi-Fi.
- Given one online visit, when offline, then the app opens with sound.
- Given a new version, when online, then a grown-up "new version" prompt appears; kids are never interrupted mid-lesson.
Owner(s): tech-lead     Size: S
```

```
ID: ST-014   Status: approved
As a parent, I want every song simulated by a perfect player and a messy kid player so that no song can get stuck.
- Given `npm run songs:check`, then each song is played at every star level by both players with a fixed seed and finishes.
Owner(s): tech-lead     Size: S
```

## Phase 1a+ — "Feels like a real app" (approved 22 Dec 2026)

```
ID: ST-015   Status: approved
As a 4–5 yr old, I want a short, lively opening while the app gets ready so that I'm smiling before I play.
- Given the app opens, then the meadow fades in, Pip flies to her stone, and a vine of notes grows as sounds and voice load (real progress, no text).
- Given loading is done, then a big wobbling egg button appears; one tap unlocks sound, plays a C–E–G chime and Pip says hello.
- Given a returning visit, then Pip says a "hello again" line; given evening (18:00–06:00), the meadow is dusky and Pip wears her nightcap.
- Given 1 Dec – 6 Jan, then light snow falls (grown-ups can turn it off).
- The opening takes no more than about 3 s on her iPad before the egg appears.
Owner(s): ux-pip, tech-lead     Size: M     Extends: ST-003
```

```
ID: ST-016   Status: approved
As a 4–5 yr old, I want a home meadow with one giant Play button so that I can start my next lesson in one tap.
- Given home, then one giant Play button opens the next lesson; three picture doors open the map, Pip's Stage and the sticker book (locked until stickers ship).
- Given a finished lesson, then a new flower grows in the meadow and Pip cheers the next time home shows.
- Given the grown-up gear, then it opens only after a 3-second hold, with a ring filling up.
- Every button works without reading: picture, glow or bounce, plus Pip's voice where it helps.
Owner(s): ux-pip, tech-lead     Size: M
```

```
ID: ST-017   Status: approved
As a parent, I want a 30-second setup on first launch and a small grown-ups' corner so that the app fits our piano and I can see how she's doing.
- Given first launch, then three picture questions: age band, how many keys the piano has, real piano or screen. No account, no email.
- Given the grown-ups' corner, then it shows today in two lines (minutes, keys found, songs finished) and lets me change the setup answers.
- Nothing from setup or the corner leaves the iPad.
Owner(s): product-analyst, tech-lead     Size: S
```

```
ID: ST-018   Status: approved
As a 4–5 yr old, I want a stage where I can play anything and Pip dances so that I can just make music, with no lesson.
- Given Pip's Stage, then a wide keyboard plays every key; Pip dances and coloured notes float up from each key.
- There are no right or wrong notes, no stars and no voice prompts on the stage.
- Given the mic setting (when mic mode ships), then playing the real piano makes Pip dance too.
Owner(s): ux-pip, tech-lead     Size: S
```

```
ID: ST-019   Status: done (approved by Adam in chat, 28 Dec 2026: "the purpose is to play a real piano")
As a 4–5 yr old, I want to play my real piano and have Pip hear me so that I learn the instrument, not the screen.
- Given the first Play, then the iPad asks once for the mic, Pip says she's listening, and an ear shows she is.
- When she plays a key on her piano, then that key lights on screen and counts in the lesson, like a tap.
- Given Pip is talking or playing, then the mic ignores that sound, and the ear dims so she knows to wait.
- Given the mic is refused or missing, then Pip says to tap the screen, and lessons work by touch.
Owner(s): tech-lead, ux-pip     Size: M
```
