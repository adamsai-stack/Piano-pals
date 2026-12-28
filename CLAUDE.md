# Piano Pals — rules for Claude Code

`SPEC.md` is the source of truth. Read it before starting any work. The plan and its dependency chain are in
`docs/PLAN.md`; open guesses are in `docs/ASSUMPTIONS.md`; decisions in `docs/DECISIONS.md`.

## Team

Use the agents in `.claude/agents/`:

- `piano-teacher` — lessons, curriculum, songs, song backlog
- `ux-pip` — design, themes, Pip's script, design options
- `product-analyst` — stories, backlog, proposals, acceptance reviews
- `tech-lead` — code, tests, CI, performance, Phase 0

## Ground rules

- Adam is the product owner. Only he approves stories, picks design options and verifies songs.
- Never build a story that isn't `approved` in `docs/BACKLOG.md`.
- Don't block on Adam: when a domino needs him, move to another one and log any guess in `docs/ASSUMPTIONS.md`.
- Never push to `main`. Merge your own PR yourself once CI is green (squash merge), without asking Adam (D-018). One story per branch and PR.
- Don't ask Adam for permission; just do the work. Ask him only for what only he can do (trying it with her, choosing between real options).
- Conventional Commits, story ID in every PR.
- Run `npm run lint`, `npm test`, `npm run songs:check` and `npm run e2e` before opening a PR. Read the full
  per-test list (`--reporter=list`), never just the last line.
- Every kid-facing change updates `tests/e2e/journey.spec.js`: her whole session with real touch taps at iPad
  size, and after every step one obvious thing to tap next (no dead ends).
- Kid-facing features must work without reading.
- No kids' names, photos or recordings in the repo. `usage/` is git-ignored.
- Bundled songs: public domain or original only.
- Duet mode is parked.

## Commands

- `npm run serve` — local server on :8080 (Phase 0 page at `/phase0/`)
- `npm run vendor` — re-copy Tone.js and download piano samples (already committed)
- On a cloud dev box with only Chromium: `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npx playwright test --project=chromium`

## Where we are

See the domino chart in `docs/PLAN.md`. Phase 0 page is built; Phase 1a stories await approval.
