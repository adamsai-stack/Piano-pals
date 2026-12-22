# Project plan

Owner: Adam. Drafted by Claude Code (all four agent roles), 17 Dec 2026.
Target child: one profile, age 5½, complete beginner (ages 4–5 band; turns to 6–8 later).

## The idea in one line

Get **a thin, real slice into her hands fast** (Phase 1a: five lessons by touch), learn from watching her play, then widen.

## Dominoes

Each domino falls when the ones it points to have fallen. **Bold** = needs Adam. Everything else Claude does
without waiting, logging guesses in [ASSUMPTIONS.md](ASSUMPTIONS.md).

```
 A. Bootstrap repo, CI, Phase 0 page ............ done (PR #1)
 A1. Create GitHub repo (done) + **connect Cloudflare, merge PR #1** (SETUP.md)
        │
        ├─► B. **Run Phase 0 checks on her iPad** (45 min now + 2 min in a week)
        │        └─► B2. Findings + decisions (PHASE0-FINDINGS.md) ─┐
        │                                                          │
 C. Round 1 looks: Pip 3 picked, styles rejected ─► C2. survey + round 2 ─► C3. **Pick one** ─┐
        │                                                          │
 D. Phase 1a stories ─► D1. Approved (17 Dec) ─► E. Engine: store, lesson engine,
        │                                               scoring, song player (pure, tested)
 F. Curriculum for the slice + Pip lines (Claude, now) ───────────┤
 G. **Listen to song previews, mark verified** (10 min) ──────────┤
                                                                  ▼
                                   H. Build Phase 1a UI (map, lesson screen, keyboard, Pip)
                                                                  ▼
                                   I. **Playtest 1: watch her play, don't help** (15 min)
                                                                  ▼
                                   J. Phase 1b: lessons 3–5, 9–10, profiles, themes, stickers,
                                      accompaniment, usage log  ─► K. **Playtest 2**
                                                                  ▼
 L. **Record her piano** (30 min, any time before M) ─► M. Phase 2: mic detection
```

**22 Dec:** ST-015 to ST-018 (opening, home meadow, grown-ups' setup and corner, Pip's Stage) approved and added to H.
Tappable prototype of the whole flow: `docs/ux/prototype/index.html`. L no longer blocks M: the mic is tested with
recorded piano notes in simulated rooms (PR #7, `docs/TESTING.md`).

Claude never waits on Adam while another domino can move. Order of work right now:
A (done) → D (done) → F → C → E (starts the moment D1 is approved) → H.

## Phase 1a — "First notes" (the thin slice)

**Done when:** on her iPad, by touch, she can go from tapping the app icon to finishing Lessons 1, 2, 6, 7 and 8 with
Pip, the map unlocks each stone, and her progress is still there the next day.

| Stone | Lesson                       | New idea                              | Why it is in the slice           |
| ----- | ---------------------------- | ------------------------------------- | -------------------------------- |
| 1     | High and low (Bird or bear?) | Right = high, left = low              | Instant fun, no right/wrong keys |
| 2     | Bunny ears                   | Groups of 2 black keys                | The landmark C, D, E hang on     |
| 3     | Meet C                       | C = cat, left of the bunny ears       | First real key name              |
| 4     | Meet D                       | D = dog, between the bunny ears       |                                  |
| 5     | Meet E                       | E = elephant, right of the bunny ears | First real song: Hot Cross Buns  |

Lessons 3 (three trees), 4 (bubble hands) and 5 (black-key song) come in Phase 1b. They don't block C-D-E.

**Out of the slice (Phase 1b or later):** several profiles, baby mode, themes, seasons, stickers, garden, songbook,
concert, accompaniment, usage export, grown-up area beyond a hidden "reset/skip".

## What each agent role does next

| Role            | Now                                                          | Next                                 |
| --------------- | ------------------------------------------------------------ | ------------------------------------ |
| tech-lead       | Phase 0 page, CI, repo (done)                                | Engine (E) once stories are approved |
| product-analyst | Phase 1a stories (done)                                      | Acceptance review of each PR         |
| ux-pip          | 3 directions + 3 Pips (C)                                    | Slice screens in the chosen look     |
| piano-teacher   | Slice lesson plans (F), starter songs (done, need ear check) | Lessons 3–5, 9–10                    |

## Risks

| Risk                          | Watch for       | Plan B                                      |
| ----------------------------- | --------------- | ------------------------------------------- |
| Built-in voice sounds robotic | Phase 0 check 4 | Record Adam's voice for the ~60 slice lines |
| Mic can't hear piano well     | Phase 0 check 7 | Touch-only Phase 1–2; mic as "bonus" mode   |
| Safari wipes saved data       | Phase 0 check 8 | Backup export earlier (Phase 1b)            |
| She finds lessons too long    | Playtest 1      | Shorter phases; 4-min lessons               |
