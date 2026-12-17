# Piano Pals — Build Spec (v2.1)

> v2.1 (17 Dec 2026): agreed review fixes D-001 to D-008 (see `docs/DECISIONS.md`) and the Phase 1a/1b split. Plan: `docs/PLAN.md`.

A free, offline piano-learning web app for kids aged **4–8**, played on an iPad sitting on a real piano. Short, voice-led lessons on a "hop across the stones" level map, guided by a friendly songbird named Pip. The app listens to the real piano and lights up the keys the child plays.

Owner and final decision-maker: **Adam (parent)**. The agent team in section 1 proposes; Adam approves.

---

# Part 0 — Team and workflow

## 1. Agent team

Four Claude Code agents live in `.claude/agents/`. Each owns specific files and decisions.

| Agent             | Focus                                                                                                    | Owns                                                                               |
| ----------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `piano-teacher`   | Curriculum: lessons, scope of each lesson, how skills build, song backlog, melody accuracy               | `docs/curriculum/`, `data/lessons.json`, `data/songs.json`, `docs/SONG-BACKLOG.md` |
| `ux-pip`          | UI/UX, themes (world, season, time of day), Pip's personality and script, encouragement and guidance     | `docs/ux/`, `data/script.json`, `data/themes.json`, all visual design options      |
| `product-analyst` | Adam's proxy: user stories, backlog, prioritizing, proposing new ideas, checking that stories were met   | `docs/BACKLOG.md`, `docs/PROPOSALS.md`, `docs/USAGE.md` (summaries)                |
| `tech-lead`       | Architecture, code, performance, quality, testing, CI/CD, extensibility, adoption (install, reliability) | `src/`, `tests/`, `tools/`, CI, `docs/DECISIONS.md`, `docs/TESTING.md`             |

## 2. How work flows

1. **Idea:** from Adam, or proposed by `product-analyst` (from usage data, playtests, or other agents' suggestions).
2. **Story:** `product-analyst` writes a user story with acceptance criteria in `docs/BACKLOG.md`, status `proposed`.
3. **Approval:** Adam marks it `approved`, or says no. Nothing is built without approval.
4. **Design:** `piano-teacher` and/or `ux-pip` add the content or design needed. Anything visual gets **2–3 options** for Adam to pick.
5. **Build:** `tech-lead` builds it on a branch, with tests, and opens a PR.
6. **Review:** `product-analyst` checks the PR against the acceptance criteria. `piano-teacher`/`ux-pip` check their parts. Adam tries the preview link on the iPad and merges, or asks Claude Code to merge it.
7. **Learn:** after release, `product-analyst` reviews the usage summary and playtest notes and proposes the next stories.

**Story format:**

```
ID: ST-012   Status: proposed | approved | in progress | in review | done | parked
As a <4–5 yr old / 6–8 yr old / parent>, I want <thing> so that <reason>.
Acceptance criteria (Given / When / Then):
- Given ..., when ..., then ...
Owner(s): piano-teacher, ux-pip, tech-lead     Size: S / M / L
```

**Parked (on hold):** duet mode.

---

# Part 1 — Product

## 3. Goals and constraints

- **Free to use.** No accounts, ads, in-app purchases, third-party analytics or paid APIs.
- **Ages 4–8**, with two age bands (section 6.4).
- **Runs on iPad Safari**, installed with "Add to Home Screen" as a full-screen web app (PWA). Works offline once installed.
- **Kid-driven.** Pre-readers can use everything: spoken instructions plus icons. Text is for grown-ups only.
- **Learn the real key names.** The goal is that she knows C, D, E… on any piano. Colors and pictures are optional helpers.
- **Keep it simple.** Plain HTML, CSS and JavaScript (ES modules), no framework, no build step at runtime. Allowed runtime dependency: Tone.js, vendored locally.

## 4. Keyboard

### 4.1 Any size

- The keyboard is defined by **lowest note + highest note** (12 to 88 keys), never a hard-coded size. Layout, lessons and range checks all derive from that range.
- **Setup wizard (grown-up area):**
  1. Pick a common size (25 / 32 / 37 / 49 / 61 / 76 / 88).
  2. Enter a custom key count + lowest note, with a live preview to compare against the real piano.
  3. **Listen mode:** "Play your lowest key… now your highest key." The mic detects both. Confirm before saving.
- **Default until set:** 61 keys, C2–C7. Lessons stay around middle C (C4).
- Songs that need a note outside her range shift by an octave automatically. The song dry-run flags songs that can't fit.

### 4.2 On-screen display

- Zoomed window of about 1.5 octaves around the notes in use, with a mini-map of the full keyboard. Keys at least 60px wide. Middle C has a small star.

### 4.3 Key labels (parent setting, matches the physical overlay)

Adam has a key-label overlay on the real piano. The app's labels should match it.

- **Label style:** letters (default) / letters + colors / colors only / none.
- **Color scheme:** a standard scheme (C red, D orange, E yellow, F light green, G teal, A purple, B pink), or "match my overlay" where the parent picks each key's color.
- Coloring is suggested in setup but not required.
- **Labels fade with mastery**, per key: full label → faint → none. The goal is that she finds keys without help.
- Optional picture helpers per key (the cat, dog, elephant from the key stories) for kids who need more than color.

## 5. Screens

### 5.1 Profile picker

Picture tiles (animal avatars). Up to 4 profiles, each with an age band. A "baby mode" tile for toddlers.

### 5.2 Level map (home)

- A vertical, scrolling, winding path of stepping stones, one per lesson, through themed worlds.
- **Pip** sits on the current stone. Tap it, Pip hops there, and the lesson starts.
- Completed stones show 0–3 stars and can be replayed. Locked stones are grey with a lock.
- **Unlock moment:** after a passed lesson, the next lock shakes and pops, and Pip hops over with a cheerful sound.
- End of each world: treasure chest (certificate + Pip outfit).
- Bottom bar (icons only): Songbook, Garden, Sticker book, Concert.
- Grown-up gear: **hold for 3 seconds** to open.

### 5.3 Lesson screen (landscape)

- Top: close (X), progress dots for the lesson phases, a "say it again" ear button.
- Middle: Pip with a speech bubble (also spoken) and the activity area.
- A thin music staff above the keyboard shows notes as they're played (introduced properly in the 6–8 band).
- Bottom: the keyboard.
- Closing mid-lesson saves her place.

### 5.4 Songbook

Song tiles with pictures, filtered by theme (Nursery, Bible, Christmas, Pip's songs, Family requests).

- **Playable:** she knows every note name the song needs, in any octave (D-002). **Locked:** shows the keys still needed.
- Parent-requested songs show a small heart.
- 3 star levels per song.

### 5.5 Garden

A flower grows each day she plays. Missing a day takes nothing away. No streak counters.

### 5.6 Sticker book

Stickers earned from lessons and songs, placed freely on scenes.

### 5.7 Concert mode

Pick a learned song, a stage with a curtain, audio recording, applause, a "ticket." Recordings are kept in the grown-up area.

### 5.8 Grown-up area

Progress per child (keys known, weakest keys, songs, time played), keyboard setup, label settings, mic setup and calibration, session length, age band, theme overrides, unlock or skip any lesson, song requests and editor, concert recordings, usage summary export, backup export/import, credits.

### 5.9 Baby mode

Full-screen colorful keys. Each tap plays a note plus an animal sound and a bounce. No lessons. Exit only with the grown-up hold.

## 6. Lessons

### 6.1 Lesson template (6–8 min for ages 4–5, 8–12 min for ages 6–8)

1. **Wiggle warm-up:** finger stretches, then a quick review of 2–3 known keys, weakest first.
2. **Listen and sing:** Pip plays and sings the target song, she sings along.
3. **Meet the key:** the new key glows, Pip tells its landmark story, she plays it 3 times.
4. **Find it:** "Find D!" 5 rounds with hints fading (glow → label only → nothing).
5. **Clap the rhythm:** she taps a drum pad (or claps, if the mic is on) to the song's rhythm.
6. **Put it together:** short 2–4 note patterns mixing the new key with known keys.
7. **Echo game:** Pip plays 2–3 notes, she copies. Lights first, then by ear.
8. **Song time:** listen-and-respond song mode (6.2).
9. **Teach Pip:** she plays the song for Pip, and Pip learns it and dances.
10. **Celebrate:** sticker, stars, back to the map for the unlock.

Each lesson in `lessons.json` lists which phases it uses. Not every lesson needs all 10.

### 6.2 Song mode: listen and respond

1. **Pip plays it first** while the keys light up, so she hears the tune.
2. **Her turn:** the next note glows (depending on the star level). The app **listens** to the real piano.
3. **Whatever key she plays lights up on screen** in real time, so she sees what she pressed.
4. **Right note:** it sparkles, the accompaniment plays along, and the song moves to the next note. In mic mode the accompaniment is a short chord right after the correct note, and the mic listens again once it has died away; touch mode keeps full accompaniment (D-001).
5. **Different note:** that key lights gently (no buzzer), Pip gives a soft hint, and the song waits.
6. **The song waits for her.** No tempo pressure. A "play along at speed" mode unlocks in the 6–8 band.
7. **Touch fallback:** if the mic is off or misses, she can tap the screen keys and everything still works.

**Star levels:** ★ every next note glows · ★★ only the first note glows · ★★★ no glows (from memory). The song's stars are the best level finished.

### 6.3 Rules

- **One new idea per lesson.** Everything else is review.
- **No failure screens or buzzers.** Misses get a gentle hint and another try.
- **Mastery gate:** each lesson has its own pass rule in `lessons.json` (D-003). Usually: pass "Find it" and "Echo" at the band's threshold (6.4); song lessons pass by finishing the song at a set star level. If she doesn't pass, she gets the same skill again later with a different game or song.
- **Adaptive review:** track per-key accuracy and pull weak keys into warm-ups.
- **Session cap:** after the parent-set limit, Pip yawns and says goodbye.
- **Reward mastery, not time spent.**

### 6.4 Age bands (set per profile)

|                | Ages 4–5          | Ages 6–8                                                |
| -------------- | ----------------- | ------------------------------------------------------- |
| Lesson length  | 6–8 min           | 8–12 min                                                |
| Pass threshold | 3 of 5            | 4 of 5                                                  |
| Hints          | Fade slowly       | Fade faster                                             |
| Staff notation | Shown, not taught | Taught from World 4 on                                  |
| Tempo mode     | Off               | Unlocks after World 3                                   |
| Extra worlds   | —                 | Worlds 7+ (reading notes, both hands, sharps and flats) |

### 6.5 Lesson path

| World                | Lessons | New skills                                                                        | Songs                                                                                               |
| -------------------- | ------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 1. Music Meadow      | 1–5     | High/low, groups of 2 and 3 black keys, bubble hands, finger numbers, steady beat | Hot Cross Buns and Mary Had a Little Lamb on black keys                                             |
| 2. The Farm          | 6–10    | C, D, E                                                                           | Hot Cross Buns (white keys), Pip's Farm Song (original)                                             |
| 3. Noah's Ark        | 11–15   | F, G, five-finger C position                                                      | Mary Had a Little Lamb, Joyful Joyful We Adore Thee (Ode to Joy), Jingle Bells (chorus)             |
| 4. Bible Stories     | 16–21   | A, B, full octave                                                                 | Twinkle Twinkle, Jesus Loves Me, This Little Light of Mine, He's Got the Whole World, Old MacDonald |
| 5. Christmas Village | 22–25   | Every C on the piano, steps vs. skips, rests                                      | Joy to the World, Away in a Manger, Silent Night                                                    |
| 6. Both Hands        | 26–28   | One left-hand note under known songs                                              | Known songs with left-hand C and G                                                                  |
| 7+ (ages 6–8)        | backlog | Reading the staff, tempo play, sharps and flats                                   | `piano-teacher` proposes                                                                            |

### 6.6 Seed: lessons 1–10 (`piano-teacher` refines)

| #   | Title          | New idea                                                                                                      | Phases used          | Song / game                                         |
| --- | -------------- | ------------------------------------------------------------------------------------------------------------- | -------------------- | --------------------------------------------------- |
| 1   | High and low   | Right = high, left = low                                                                                      | 2, 4, 7, 10          | "Bird or bear?" (high keys = bird, low keys = bear) |
| 2   | Bunny ears     | Groups of 2 black keys                                                                                        | 1, 3, 4, 7, 10       | Find all the bunny ears                             |
| 3   | Three trees    | Groups of 3 black keys                                                                                        | 1, 3, 4, 6, 7, 10    | Find all the trees                                  |
| 4   | Bubble hands   | Finger numbers 1–5 (curved fingers coached, not scored; steady beat becomes a warm-up in every lesson, D-004) | 1, 3, 6, 7, 10       | Finger-number echo                                  |
| 5   | First song     | Play a song on 3 black keys                                                                                   | 1, 2, 5, 8, 9, 10    | Hot Cross Buns on Bb Ab Gb (fingers 4-3-2)          |
| 6   | Meet C         | C = cat left of the two black keys                                                                            | 1, 3, 4, 7, 10       | Find every C                                        |
| 7   | Meet D         | D = dog between the two black keys                                                                            | 1, 3, 4, 6, 7, 10    | C-D steps                                           |
| 8   | Meet E         | E = elephant right of the two black keys                                                                      | 1, 3, 4, 6, 7, 8, 10 | Hot Cross Buns (white keys)                         |
| 9   | Long and short | Long and short notes (up and down is in Lesson 7, D-004)                                                      | 1, 5, 6, 7, 8, 9, 10 | Pip's Farm Song                                     |
| 10  | Farm concert   | World 2 review                                                                                                | 1, 8, 9, 10          | Hot Cross Buns ★★★ + chest                          |

Mary Had a Little Lamb on black keys (World 1 bonus) uses the 3 black keys plus the next Db.

## 7. Songs and the song backlog

### 7.1 Song data

`data/songs.json`, durations in beats (1 = quarter note). Validated by JSON Schema.

```json
{
  "id": "hot-cross-buns",
  "title": "Hot Cross Buns",
  "theme": "nursery",
  "world": 2,
  "ageBand": "all",
  "source": "traditional",
  "status": "verified",
  "keysNeeded": ["C4", "D4", "E4"],
  "tempo": 80,
  "notes": [
    ["E4", 1],
    ["D4", 1],
    ["C4", 2],
    ["E4", 1],
    ["D4", 1],
    ["C4", 2],
    ["C4", 0.5],
    ["C4", 0.5],
    ["C4", 0.5],
    ["C4", 0.5],
    ["D4", 0.5],
    ["D4", 0.5],
    ["D4", 0.5],
    ["D4", 0.5],
    ["E4", 1],
    ["D4", 1],
    ["C4", 2]
  ],
  "chords": [
    ["C", 4],
    ["C", 4],
    ["C", 2],
    ["G", 2],
    ["C", 4]
  ]
}
```

**Starter melodies (C major, verify by ear):**

- **Hot Cross Buns:** as above.
- **Mary Had a Little Lamb:** E D C D | E E E(2) | D D D(2) | E G G(2) | E D C D | E E E E | D D E D | C(4)
- **Ode to Joy / Joyful, Joyful:** E E F G | G F E D | C C D E | E(1.5) D(0.5) D(2) | E E F G | G F E D | C C D E | D(1.5) C(0.5) C(2)
- **Jingle Bells (chorus, sung twice; the second time ends G G F D | C(4), D-007):** E E E(2) | E E E(2) | E G C(1.5) D(0.5) | E(4) | F F F(1.5) F(0.5) | F E E E(0.5) E(0.5) | E D D E | D(2) G(2)
- **Twinkle Twinkle:** C C G G | A A G(2) | F F E E | D D C(2) | G G F F | E E D(2) | G G F F | E E D(2) | then lines 1–2 again

### 7.2 Song backlog (`docs/SONG-BACKLOG.md`, owned by `piano-teacher`)

Every song has a status: `requested` → `transcribed` → `verified` (by ear, by Adam) → `shipped`, or `parked`.

- **Parent selection drives priority.** Adam adds requests (in chat, or with the "request a song" note in the grown-up area, which is included in the usage export). Requested songs jump the queue.
- `piano-teacher` places each song in the earliest world where the child knows all its keys, or simplifies it (an "easy version") so it fits earlier.
- Original "Pip's songs" fill gaps where no public-domain song fits a lesson's keys.
- **Copyright rule:** bundled songs must be public domain (traditional songs, old hymns) or original. Modern worship, Disney and pop songs are added only by the parent in the song editor for home use, never bundled.

### 7.3 Song editor (grown-up area)

Tap keys to enter notes, pick lengths (short / long / extra long), add a title and picture, pick a theme. Runs the same checks as the dry-run tool, plus a "listen first" preview, before saving.

## 8. Look and feel

### 8.1 Design options (owned by `ux-pip`, decided by Adam)

Before building screens, `ux-pip` produces **3 style directions** as clickable HTML mockups of the map and a lesson screen, for example:

- **Storybook:** soft painted textures, rounded shapes, warm colors
- **Bold cartoon:** flat bright colors, thick outlines, big friendly shapes
- **Paper cutout:** layered paper look, gentle shadows, crafty feel

Plus **3 Pip designs**. Adam picks one of each, or mixes. Later screens follow the chosen direction, with options offered for any new major screen.

### 8.2 Themes

- **World themes:** Music Meadow, The Farm, Noah's Ark, Bible Stories, Christmas Village, plus future worlds.
- **Time of day:** morning (bright), afternoon (normal), evening after 7pm (calm colors, softer sounds, slower voice, Pip in pajamas, lullaby songs suggested).
- **Seasons:** Christmas (December), Easter (spring), autumn/harvest, summer. Seasonal decorations on the map and Pip outfits.
- **Parent override:** pick a theme or turn automatic themes off.
- Themes are data (`data/themes.json`) so new ones need no code changes.

### 8.3 Pip

- An original songbird who lost her songs. The child helps find them.
- States: idle (bobbing), talking, cheering, dancing, thinking (during hints), sleepy (idle 30s), hopping, pajamas (evening).
- SVG with CSS animations. No copyrighted characters. Unlockable outfits. Renameable.

### 8.4 Pip's voice and script (`data/script.json`, owned by `ux-pip`)

**Rules:**

- Short sentences, 8 words or fewer where possible. One instruction at a time.
- Praise effort and specifics ("You found D all by yourself!"), not just "Good job."
- Misses get help, never judgment: "Ooh, close! D lives between the two black keys."
- Several variants per moment so it doesn't repeat. Never the same line twice in a row.
- Warm, playful, a little silly. Christian-friendly, but faith content stays in the Bible Stories world and song lyrics, not in general praise.
- Every line has an ID so it can later be swapped for a recorded parent voice.

**Seed lines (World 1):**

- Greet: "Hi friend! Ready to make music with me?"
- High/low intro: "Little birds sing up high. Big bears sing down low!"
- Find prompt: "Can you find the bunny ears?"
- Right: "Yes! You found it!" / "Wow, you're fast!" / "That's it! Pip is so happy!"
- Miss: "Ooh, close! Look for two black keys together." / "Let's try again. You can do it!"
- Second miss: "I'll help! Look where it's glowing."
- Song start: "Listen first, then it's your turn!"
- Celebrate: "You played a whole song! Let's dance!"
- Goodbye: "Pip is getting sleepy. See you tomorrow!"

## 9. Microphone and note detection

- `getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })`.
- **Noise floor:** measure 2 seconds of room sound when the mic starts.
- **Onset detection:** only evaluate when volume jumps sharply (a key strike). Steady TV, fan or talking noise is ignored.
- **Candidate-set detection:** to light up whatever key she played (6.2), check only the keys near the current activity (the song's notes plus neighbors, about 12–15 keys) using the Goertzel algorithm on each key's fundamental and 2nd/3rd harmonics. Pick the strongest clear winner, or "not sure."
- **Low notes:** telling semitones apart below C3 needs a longer window (~85 ms or more); fixture recordings go down to C2 if World 6 left-hand notes ship (D-005).
- **Calibration:** the parent plays each key in the lesson range once, and the app stores each key's sound profile. This covers out-of-tune pianos.
- **Self-mute:** ignore the mic while the app plays sound, plus 300ms after.
- **Forgiving:** after two misses, the target key pulses and she can tap the screen to keep going.
- **Mic test screen:** live meter plus "heard: C4" readout.
- Input mode per profile: touch only / mic + touch fallback.

---

# Part 2 — Engineering

## 10. Tech stack

| Area            | Choice                                                                                                  |
| --------------- | ------------------------------------------------------------------------------------------------------- |
| App             | Vanilla JS modules, `index.html`, CSS animations. No runtime build step                                 |
| Install/offline | `manifest.json` + hand-written service worker, cache versioned by app version                           |
| Piano sound     | Tone.js Sampler with a small set of Salamander Grand Piano samples stored locally (CC-BY 3.0, credited) |
| Accompaniment   | Tone.js soft chords under her melody                                                                    |
| Voice           | Web Speech API first, behind an adapter so recorded clips can replace it (see Phase 0)                  |
| Mic             | `getUserMedia` + Web Audio (section 9)                                                                  |
| Storage         | IndexedDB per profile, `schemaVersion` + migrations, JSON export/import                                 |
| Hosting         | Cloudflare Pages connected to the GitHub repo (section 13)                                              |
| Dev tools       | Node LTS, Vitest, Playwright, ESLint, Prettier, Ajv                                                     |

## 11. Architecture

```
/
├── index.html  manifest.json  sw.js
├── src/
│   ├── main.js               # boot, routing
│   ├── state/                # store, profiles, persistence, migrations
│   ├── engine/               # pure logic, no DOM or audio
│   │   ├── lesson-engine.js  # lesson state machine
│   │   ├── scoring.js        # mastery gate, stars, per-key accuracy, age bands
│   │   ├── song-player.js    # listen-and-respond logic, waits for notes
│   │   └── usage.js          # local usage events (section 16)
│   ├── audio/
│   │   ├── synth.js  voice.js
│   │   └── detect/           # onset, goertzel, calibration (pure DSP) + mic adapter
│   ├── ui/                   # screens + components
│   ├── themes/               # theme loader (world, season, time of day)
│   └── testmode.js           # see section 14.4
├── data/
│   ├── songs.json  lessons.json  script.json  themes.json
│   └── schemas/
├── assets/
├── tools/
│   ├── song-dryrun.mjs
│   └── make-test-audio.mjs
├── tests/  unit/  e2e/  fixtures/
├── docs/
│   ├── BACKLOG.md  PROPOSALS.md  USAGE.md  SONG-BACKLOG.md
│   ├── DECISIONS.md  TESTING.md  PHASE0-FINDINGS.md
│   ├── curriculum/  ux/
├── .claude/agents/           # the four agents
├── CLAUDE.md
└── CHANGELOG.md
```

**Design rules**

- Logic (lessons, scoring, song player, DSP) is pure and testable in Node.
- One central store with explicit actions.
- Audio, voice, mic, storage and clock sit behind adapters so tests can use fakes.
- Lessons, songs, script and themes are **data, not code.** New content needs no code changes.
- Every saved-data shape change ships with a migration and a test.
- Privacy: nothing leaves the device. Strict Content-Security-Policy (same-origin only), so fonts are vendored locally. Call `navigator.storage.persist()` on first run (D-008).

## 12. Performance and quality budgets

- Tap-to-sound latency under 50ms on her iPad.
- Mic note detected and key lit within 150ms of the strike.
- First load under 3 seconds on home Wi-Fi. Total offline download under 15 MB.
- Smooth animations (60fps) on the map and lesson screens.
- No console errors. No crashes if the mic is denied, the voice is missing, or storage is full: each falls back gracefully.

## 13. Repo, branching and hosting

### 13.1 One-time setup (Adam)

1. Create a GitHub repo named `piano-pals`. **Public or private?** See 13.3.
2. Install the GitHub CLI and sign in (`gh auth login`) so Claude Code can open PRs.
3. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git → pick `piano-pals`. Build command: none. Output directory: `/`. Production branch: `main`.
4. Cloudflare then deploys `main` to the live URL and gives **every PR its own preview URL** automatically.
5. On the iPad, open the live URL in Safari → Share → Add to Home Screen.

### 13.2 Branching (GitHub Flow)

- `main` is always releasable and deploys to production.
- Branches: `feat/…`, `fix/…`, `content/…` (songs, lessons, script), `design/…` (UI options), `chore/…`, `test/…`.
- Conventional Commits (`feat:`, `fix:`, `content:`, `test:`, `refactor:`, `docs:`, `chore:`).
- One story per branch and PR. PRs reference the story ID (`ST-012`). Small PRs, under about 400 changed lines where possible.
- PR template: story ID, what changed, screenshots for UI, test notes, preview link, "tried on iPad? yes/no."
- **Merging:** CI must be green. **Adam merges.** Claude Code never pushes to `main`, and merges a PR only when Adam asks for it in chat (D-014). Squash merge.
- SemVer tags (`v0.1.0` = Phase 1). `CHANGELOG.md` updated per release. The service worker cache name includes the version.

### 13.3 Branch protection note

On a free GitHub account, branch protection rules only work on **public** repos. Options:

- **Public repo (recommended):** full protection (PR required, CI must pass). Keep kids' names, photos and recordings out of the repo; they only live on the iPad.
- **Private repo:** no enforced protection on the free plan, so the rules above rely on `CLAUDE.md` and discipline. Upgrading to GitHub Pro adds enforcement.

## 14. Testing

### 14.1 Automated (CI on every PR, GitHub Actions)

1. Lint and format check
2. Schema validation of songs, lessons, script, themes
3. Unit tests with coverage reported
4. Song dry-run (section 15)
5. Playwright end-to-end tests (WebKit engine, iPad landscape, touch)
6. Visual snapshot comparison (14.3)

**Unit tests cover:** lesson engine transitions, skip and resume, session cap, mastery gate per age band, stars, unlocks (passing unlocks the next stone, replays never re-lock), song player (waits for the right note, handles wrong notes, touch fallback), per-key accuracy and weak-key selection, theme selection by date and time, persistence and every migration, usage event logging, and the detection DSP against generated and recorded fixtures (hit rate and false-hit rate are reported so detection can't quietly get worse).

**End-to-end tests cover:** first launch → tap to start → create profile → lesson 1 unlocked; complete lesson 1 by touch → stars → unlock → Pip hops; failing the gate leaves the lesson open with no error screen; leave mid-lesson and resume; songbook playable/locked states; grown-up gate needs a 3-second hold; offline reload works; evening theme appears at 8pm (fake clock).

**Coverage targets** (after Phase 1, not before): 90% on `engine/` and `audio/detect/`, 70% overall. Lighthouse checks are added after Phase 1.

### 14.2 What Adam needs to do (can't be automated)

| When           | Task                                                                                                                                                                                                                           | Why                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| Phase 0        | Run the Phase 0 checks on her actual iPad (section 17)                                                                                                                                                                         | The real device behaves differently from test browsers, especially audio                   |
| Phase 0        | Listen to the voice options and pick one                                                                                                                                                                                       | The built-in voice may sound robotic                                                       |
| Before Phase 2 | **Record her piano:** each key from C3 to C6 played once (about 3 seconds each), 5 short chords, the room silent for 10 seconds, and the room with TV/talking for 30 seconds. Use Voice Memos with the iPad in its usual spot. | Synthetic tones can't prove detection works on _her_ piano. These become the test fixtures |
| Before Phase 2 | Play one song badly on purpose (wrong notes, pauses) and record it                                                                                                                                                             | Tests forgiveness and wrong-note handling                                                  |
| Each new song  | Listen to the dry-run audio preview and mark it `verified`                                                                                                                                                                     | Confirms the melody is right                                                               |
| Each release   | Run `docs/TESTING.md` manual checklist on the iPad (about 10 minutes)                                                                                                                                                          | Install, sound, mic, offline, Guided Access                                                |
| Each release   | **Kid playtest:** watch one real session per child without helping. Note where they get stuck, bored or confused, and give the notes to `product-analyst`                                                                      | The most useful test of all                                                                |
| Each design    | Pick from the design options                                                                                                                                                                                                   | Taste is yours to decide                                                                   |

### 14.3 Visual snapshots (what they are)

The test robot takes a screenshot of key screens (map, lesson, songbook) at iPad size and compares it to an approved "golden" picture. If a code change accidentally moves, hides or breaks something, the pictures differ and the test fails. When a change is intentional, the new picture is reviewed in the PR and approved as the new golden.

### 14.4 Test mode (required for reliable tests)

Animations, real time and randomness make screenshots and tests flaky. The app needs a **test mode** (`?testmode=1`, ignored in production builds' UI) that:

- Turns off animations and transitions
- Freezes the clock at a set date and time (so themes are predictable)
- Uses a fixed random seed (so Pip's lines and the "kid player" simulation repeat exactly)
- Replaces sound, voice and mic with fakes that record what was asked of them
- Lets tests feed in "she played D4" events directly

## 15. Song dry-run tool

`npm run songs:check` (also in CI) runs every song through the real engine with no device:

- **Validates** schema, note names, durations, and that `keysNeeded` matches the notes used.
- **Range check:** fits the configured keyboard and the keys taught by the song's world. Reports songs that need octave shifting.
- **Rhythm check:** durations fill whole bars. Flags odd lengths.
- **Simulated play:** a "perfect player" and a "kid player" (seeded random wrong notes and pauses) play every song at every star level. Must finish without errors or stuck states.
- **Audio preview:** renders melody + accompaniment as a WAV in `tools/out/` for Adam to listen to.
- **Report:** per-song table (notes, range, length, difficulty score, warnings).

The song editor runs the same checks in the app.

## 16. Usage data (local only)

### 16.1 Why

1. **Adapt lessons:** know which keys she's weak on, to review them.
2. **Parent progress view:** what she's learned, what she plays.
3. **Product decisions:** where kids get stuck, bored or quit, so `product-analyst` can propose fixes.
4. **Mic quality:** how often detection misses and she falls back to tapping.

### 16.2 What is recorded (on the iPad only)

| Event        | Data                                                                       |
| ------------ | -------------------------------------------------------------------------- |
| Session      | profile ID, start/end time, minutes, theme                                 |
| Lesson       | lesson ID, phase reached, passed or not, stars, time per phase, quit point |
| Key attempts | target key, key played, correct or not, hint level, input (mic / touch)    |
| Songs        | song ID, star level, completed or not, picked from songbook or lesson      |
| Mic          | detections, "not sure" count, touch fallbacks                              |
| Parent       | song requests, setting changes                                             |

**Not recorded:** names, photos, audio (except concert recordings the child chooses to make), location, anything sent over the network.

### 16.3 How it's used

- Kept on the iPad for 90 days, then summarized and trimmed.
- Grown-up area → **Export usage summary** creates a small JSON file (via the iPad share sheet). Adam drops it into the repo's `usage/` folder (git-ignored) or gives it to Claude Code.
- `product-analyst` reads it and writes findings in `docs/USAGE.md`: top stuck points, weakest keys, most-loved songs, mic miss rate, then turns them into proposals.

## 17. Phase 0 — iPad investigations (do first)

Build a tiny test page (keyboard, one sound, one voice line, mic meter, one mini-lesson) and answer each question on her iPad. Results go in `docs/PHASE0-FINDINGS.md` with a decision for each.

| #   | Question                                                                                                 | Pass looks like                                | If it fails                                                             |
| --- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------- |
| 1   | Is tap-to-sound fast enough?                                                                             | Feels instant, under 50ms                      | Pre-load samples, try a lighter synth                                   |
| 2   | Does sound come back after the app goes to the background, the screen locks, or another app plays audio? | Sound resumes on return                        | Detect the interrupted audio state, show a "tap to continue" Pip screen |
| 3   | Does sound play with the iPad muted or volume low?                                                       | Clear hint shown when muted/quiet              | Add a "turn your sound up" check at start                               |
| 4   | How does the built-in voice sound? Which voices exist on her iPad? Does it need a tap first?             | Clear, friendly, consistent                    | Use recorded clips (parent voice or pre-made) as the main voice         |
| 5   | Does the mic work in the Home Screen version? Does it re-ask permission every launch?                    | Works, asks once                               | Ask only when a mic activity starts, with a friendly Pip explainer      |
| 6   | When the mic is on, does iPad audio get quieter or switch speakers?                                      | Volume and speaker unchanged                   | Pause the mic while the app plays, test settings                        |
| 7   | Can the mic hear her piano clearly from the music stand?                                                 | Single notes detected reliably in a quiet room | Try placement, gain, or start touch-only                                |
| 8   | Does saved progress survive closing the app, restarting the iPad, and a week of not using it?            | Progress kept                                  | Prompt for regular backup export                                        |
| 9   | Does offline work, and do updates arrive when online?                                                    | Loads offline, picks up new versions           | Fix the service worker update flow, add "new version" prompt            |
| 10  | Does Guided Access work with the Home Screen app?                                                        | Child can't leave the app                      | Document parent steps                                                   |
| 11  | Are pinch-zoom, swipe-back and double-tap-zoom blocked?                                                  | No accidental zooms or exits                   | Add viewport and touch settings                                         |

## 18. Build phases

**Phase 0 — iPad investigations (about 1 day):** section 17. Adam runs the checks. Decisions logged.

**Phase 1a — First notes (thin slice, D-006):** one profile, Lessons 1, 2, 6, 7, 8 by touch, map with 5 stones, Pip, voice, song mode at ★, progress saved, offline. _Done when:_ she plays all five by touch on her iPad and the map unlocks correctly. Details in `docs/PLAN.md`.

**Phase 1b — Touch MVP (the rest):** repo and CI, design options picked, profiles with age bands, keyboard setup and labels, level map with hopping and unlocks, Pip, lesson engine, lessons 1–10, song mode by touch, stars, stickers, voice, accompaniment, themes (world + time of day), offline install, local usage logging.
_Done when:_ both kids can play lessons 1–10 by touch on the iPad and the map unlocks correctly.

**Phase 2 — Real piano:** mic detection, calibration, keyboard listen-mode setup, listen-and-respond song mode, mic test screen. Uses Adam's recordings as fixtures.
_Done when:_ on her piano in the living room, at least 9 of 10 correct notes light up, and fewer than 1 in 20 strikes light the wrong key.

**Phase 3 — Full content:** Worlds 3–6, songbook, garden, concert mode, seasonal themes, outfits, certificates, usage export.

**Phase 4 — Family extras:** song editor, baby mode, recorded parent voice, backup export/import, Worlds 7+ for ages 6–8.

**Parked:** duet mode.

## 19. Definition of done (every PR)

- Story acceptance criteria met (checked by `product-analyst`)
- Tests written or updated, CI green, no new lint warnings or console errors
- Works offline and in iPad landscape, preview link tried
- Kid-facing changes need no reading
- `CHANGELOG.md` and `docs/DECISIONS.md` updated when relevant
