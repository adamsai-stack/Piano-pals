# Flow prototype (ST-015 to ST-018)

A tappable, self-contained prototype of the whole flow in Soft Clay: opening (Pip flies in, notes vine loads,
egg button), first-run grown-ups' setup, Pip's Meadow home, a first lesson (bunny ears, meet C, find C with fading
hints, Hot Cross Buns with glowing keys and a backing band), stars, the map unlocking the next stone, a new meadow
flower, Pip's Stage free play, and the grown-ups' corner (3-second hold).

- `index.html` is the built page (real Salamander piano notes and Pip's Kokoro clips embedded as base64).
- `template.html` is its source; the build replaces `__ASSETS__` and `__LINES__`.
- `tools/prototype/walk.mjs` walks the whole flow in Chromium, tapping like a child (with a few wrong notes), and
  fails on any page error.

It is a design prototype, not app code: the real screens are built story by story in `src/`.
