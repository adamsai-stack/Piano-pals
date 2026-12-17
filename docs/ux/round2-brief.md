# Piano Pals: style round 2 brief

Owner: `ux-pip` · For: Claude (mockup builder) and Adam (decides) · Status: draft, 2026-12-17

Adam's round 1 feedback: none of A, B, C felt polished ("rough around the edges"). Keep **Pip 3** (yellow
songbird, music-note crest, red scarf). Not B: the colours were hard on the eyes. This brief is the input for
three new mockups in `docs/ux/options/style-r2/index.html`, built like round 1 (map + lesson screen per
direction, Pip in idle, cheer, sleepy).

---

## 1. What polished kids' apps do (survey)

"Sourced" = stated in the linked article. "Observed" = my reading of the app's store screenshots and
general familiarity; not re-checked this session. We take principles only, never characters, art, layouts
or branding.

| App                                                            | What makes it look polished                                                                                                                                                                                                                                                         | Avoid / lesson for us                                                                                                        |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| **Pok Pok** (ADA 2021, Delight and Fun)                        | Sourced: started from a 3-colour constraint, still only ~11 colours as shared variables; minimal palette "helps children feel calm"; deliberately "quieter", no jingles; hand-drawn, hand-animated art; a house style so consistent the team can tell if something is "Pok Pok-y".  | Hand-drawn texture is expensive to fake in code. Take the **colour budget** and **calm audio/visual tone**, not the texture. |
| **Sago Mini**                                                  | Sourced: founder criticised the field's reliance on bright primaries; parents asked for "no rainbow palette", a more contemporary style; wordless design. Show art is flat and crisp. Observed: no black outlines, soft rounded animals, flat shapes with one shade tone.           | Wordless, flat, crisp. Proof that pre-readers do not need loud colour.                                                       |
| **Khan Academy Kids** (Duck Duck Moose team)                   | Sourced: "whimsical", bold colours, slightly crooked lines, familiar plus fantastical; small cast of original animals; collectible accessories. Observed: bright but on white/cream backgrounds, so colour never fills the whole screen.                                            | Bold colour works when it is **small objects on a calm field**, never full-bleed.                                            |
| **Duolingo (ABC, Kids, Music)**                                | Sourced: kids work drove a rounder, friendlier style; fewest shapes possible; head and body from 1–2 basic shapes; repeat shapes for a cohesive shape language; geometric eyes; few colours so art reads small; flat perspective. Music lessons sit on an on-screen piano keyboard. | Their bright green brand is loud at full screen; take the **shape economy**, not the palette.                                |
| **Monument Valley** (ADA 2014)                                 | Sourced: palettes tweaked freely but within a strict 3-tone-per-object limit; "removed tools from the artist's toolbox"; nothing included "just to look pretty"; every frame worth hanging on a wall; warm pinks and turquoises, soft pastels.                                      | Calm comes from **restraint and one light direction**, not from removing colour.                                             |
| **Toca Boca**                                                  | Sourced: characters designed in 3D but given a deliberate flat-shaded look. Observed: flat fills with one hard shade shape per form, quirky proportions, generous empty space around props.                                                                                         | Shows cel shading (1 shade shape) reads as finished without gradients.                                                       |
| **Simply Piano**                                               | Sourced: a unified illustration system built to animate in Lottie; Tune Trek case study calls its interface complex for young kids. Observed: dark UI, neon accents.                                                                                                                | Animation-ready, consistent assets. Avoid dark/neon adult UI for a 5-year-old.                                               |
| **Piano Maestro**                                              | Sourced: reviewers call it silly, colourful, playful, "not too distracting"; stars for accuracy; mic feedback. Observed: busy cartoon backgrounds behind notation.                                                                                                                  | Instant feedback is good; busy art behind the notes is what we must avoid.                                                   |
| **Endless Alphabet / Reader** (Originator)                     | Sourced: hand-drawn monsters still look polished a decade later; App of the Year runner-up. Observed: plain pale background, characters carry all the colour and motion.                                                                                                            | **Character carries the delight, background stays quiet.** Our Pip rule.                                                     |
| **Lingokids**                                                  | Sourced: rebrand put characters at the centre of the product ("cute characters, mysterious backgrounds"). Observed: soft 3D-ish shaded characters, rounded UI cards.                                                                                                                | Characters-first. Avoid their licensed-IP clutter and ad-like density.                                                       |
| **Busy Shapes** (Edoki)                                        | Sourced: play area never blocked, menu neatly hidden away; forgiving touch handling. Observed: pale backgrounds, a few clear objects.                                                                                                                                               | One thing to do on screen; chrome hidden.                                                                                    |
| **Sago Mini Jinja's Garden** (Apple Design Award, Interaction) | Sourced: interactions designed with no spoken or written words; tested heavily with 4-year-olds.                                                                                                                                                                                    | Every affordance must read without words.                                                                                    |

Sources are listed in section 8.

---

## 2. Why round 1 felt rough

From `docs/ux/options/style/index.html`:

1. **Saturated primaries at full screen** (B): sky `#7fd4ff`, grass `#3fb02b`, red `#ff5b5b`, yellow `#ffd23f`
   all at full chroma. Nothing to rest the eye on, so nothing stands out.
2. **One thick dark outline on everything** (B): 6px navy on hills, clouds, sun, path and keys. Outlines on
   background shapes make the background as loud as the buttons.
3. **Crude primitives**: flowers are 5 circles, the tree is a lollipop, the barn an X in a box, sun rays are
   sticks. Each reads as "placeholder".
4. **Clutter around the action**: sun, 2 clouds, barn, 2 trees and 6 flowers compete with a 10-stone path. The
   lesson screen paints hills, a tree and flowers right behind Pip and the staff.
5. **Inconsistent light**: B shadows offset right (+6, +8); A blurred straight down; C uses a drop-shadow
   filter on some layers and not others. Shadows are flat grey-brown or navy, not tinted to the surface.
6. **Weak hierarchy on the map**: the current stone differs from done stones only by a faint glow (A, C); done
   stones in C are the same colour as the current stone. Locked locks are 55% ink, so they look smudged.
7. **Noise filters** (`feTurbulence` over the whole screen, A and C): muddy, and costly on an older iPad.
8. **Pip 3 is assembled, not drawn**: a round ellipse with a black stick-and-blob note glued on like an
   antenna, two flat scarf rectangles, white-ringed eyes, triangle beak, stroke feet. Red `#e8413a` + yellow
   `#ffd23f` is a pure-primary pair, and that red equals the "C" key-label red.
9. **Heavy keyboard**: a full-width dark slab under pure white keys and pure black (`#1d1a16`) black keys; the
   mini-map is 36 hairlines.
10. **Font mix**: Baloo 2, Fredoka, Patrick Hand and Nunito across one page; Patrick Hand is thin and hard to
    read.

Measured problem to design around: **yellow on light green has almost no luminance contrast** (Pip
`#F7C843` on grass `#93BC86` is 1.36:1; a yellow current stone 1.0–1.5:1). Hue alone does not separate them.
Every direction below separates Pip and the current stone by a **dark same-hue edge or contact shadow**
(≥3:1 against the stone), plus a light halo, never by fill alone.

---

## 3. Principles for round 2 (all directions)

1. **Colour budget.** Max ~12 colours per screen including tints. Tinted, slightly muted hues; no pure
   primaries; no full-bleed saturated colour. Saturation rises toward what she should touch.
2. **Value plan (squint test).** Sky lightest, ground mid, path and stones light, ink darkest. The
   interactive thing (current stone, glowing key, Pip) gets the strongest local contrast on screen.
3. **Shape economy.** Every object from 1–3 rounded primitives; one corner-radius scale (8 / 16 / 24 / 999);
   decoration repeats a few shapes (round shrub, teardrop leaf, pebble) instead of drawing many things.
4. **One light, one shadow recipe.** Light from top-left. Every shadow falls down-right at the same angle, is
   tinted from the surface it lands on (never grey or black), and scales with height above ground.
5. **Outlines by rule, not habit.** Either none, or one weight, coloured as a darker shade of the object's own
   fill. Background shapes never get outlines.
6. **Quiet around the action.** Decoration lives in the outer ~15% of the map and above the horizon on the
   lesson screen, at lower contrast. Nothing decorative behind Pip, the bubble, the staff or the keys.
7. **Pip carries the delight.** Backgrounds move slowly or not at all; Pip moves with squash and stretch.
8. **One type family**, two weights. Big, rounded, generous spacing. Fonts are Google Fonts (OFL), vendored
   locally per D-008.
9. **No SVG filters at runtime** (no `feTurbulence`, `feGaussianBlur`, `feDropShadow`). Shadows are plain
   shapes with opacity; soft edges come from radial gradients. Keeps 60fps on an older iPad.
10. **Key labels stay sovereign.** Spec 4.3 colours keys C red … B pink. UI chrome avoids those exact hues on
    keys; the key glow is a halo + lift, so it works with letters, colours or neither.

---

## 4. Pip 3, refined (shared base)

Keep: yellow songbird, music-note crest, red scarf. Fix how she is built.

- **Silhouette:** one egg shape, slightly wider at the bottom, tilted ~8° forward (eager). No neck. Height ≈
  1.25 × width. Tail: one short rounded wedge up-left. Must read as a solid shape at 48px.
- **Face:** eyes are two dark vertical ovals at ~40% height, close together, each with one white highlight
  (top-left, matching the light). No white sclera ring. Small rounded beak (two soft lobes when talking).
  Cheek blush, low opacity.
- **Crest = the note:** grown from her head, not stuck on. A feather tuft forms the note head; the stem and
  flag are a curling feather in a deeper ochre of her body colour. Never black. Flag curls back like a quiff.
- **Scarf:** shift from primary red to a warm berry-coral so it is not the "C" key red. Wraps once, one tail
  that trails and swings (secondary motion). The scarf is her accent and the app's accent.
- **Wings:** one teardrop each, same shade as her side shading; open into 3 rounded feather scallops for
  cheer.
- **Feet:** two tiny rounded orange forks, mostly hidden.
- **Belly:** cream oval patch, lower front.
- **States** (spec 8.3): idle bob, talk, cheer, dance, think (head tilt + crest droops into a "?" curl),
  sleepy (eyes to arcs, crest flops), hop, pajamas (soft blue nightcap over the crest, tail of the cap is the
  note flag).
- **Pip colours (base):** body `#F7C843`, shade `#E0A934`, deep edge/crest `#B97F1F`, belly `#FFF1CC`, beak
  and feet `#F0903C`, eye `#2B2421`, blush `#F4A08A` at 50%, scarf `#D9534F` → `#B8433F` shade. Each direction
  below adjusts these slightly.

---

## 5. Three directions

### Direction 1: Soft Clay (recommended)

**Mood:** a sunny toy box; everything looks soft, squishy and pressable.

Rounded, slightly puffy forms like modelling clay or vinyl toys. Volume from one radial highlight and one
shade, no outlines. Stones look like smooth pebbles you could pick up; keys look like real keys.

| Role                                 | Day                                       | Evening                                   |
| ------------------------------------ | ----------------------------------------- | ----------------------------------------- |
| Background (sky, top → bottom)       | `#F6F0E2` → `#EAF1E2`                     | `#2F3550` → `#454A6E`                     |
| Far hills                            | `#C9DDB8`                                 | `#3F4F66`                                 |
| Ground (mid)                         | `#93BC86`                                 | `#34504F`                                 |
| Path                                 | `#F3E6CC`, shade `#DCC9A6`                | `#6E6A62`, shade `#57544F`                |
| Stone (done)                         | `#FFF8EA`, shade `#E6D6B8`                | `#D8CFBD`, shade `#B3A994`                |
| Current stone                        | `#FFD66B`, edge `#C98A22`, halo `#FFF3C4` | `#F5C96A`, edge `#B88426`, halo `#F9E3A6` |
| Locked stone                         | `#DAD5CB`, lock `#8A8273`                 | `#7A7C8E`, lock `#4E5063`                 |
| Stars                                | `#F2B53A`, empty `#E6D6B8`                | `#F2C46D`, empty `#57544F`                |
| Keyboard frame                       | walnut `#6B4F3A`                          | `#2A2430`                                 |
| White / black keys                   | `#FFFDF8` / `#2E2A28`                     | `#F3EEE4` / `#17141A`                     |
| Key glow                             | halo `#FFC94D`, key tint `#FFF1C2`        | halo `#F2C46D`, tint `#F7E8C4`            |
| Text ink                             | `#3B3330`                                 | `#F4EBDD`                                 |
| Accent (scarf, ear button, progress) | `#D9534F` (ink-safe `#C2503E`)            | `#E07A6E`                                 |

Checked: ink on sky 10.9:1; keys on frame 7.4:1; glow halo on frame 4.9:1; done stone on ground 2.0:1;
Pip deep edge on stone 3.3:1; evening ink 10.2:1, evening stones 5.6:1. Locked stays ~1.5–2:1 on purpose
(recedes but still visible).

- **Shape language:** circles, pills, squircles; no straight edges except the keyboard. Corner radii
  generous (keys 14px bottom corners).
- **Depth recipe:** light top-left. Each object = base fill + top-left highlight (radial, white 35% → 0) +
  bottom-right shade (same hue, darker, ~20% of the shape) + contact shadow (ellipse, ground's darker tint
  `#5E7F57` at 35%, offset +6x/+8y, 0.3 height ratio). Pressed = highlight shrinks, object drops 4px,
  shadow tightens.
- **Outline rule:** none. Separation by shade edge and contact shadow.
- **Type:** Fredoka 600 (bubble, key letters, numbers), Nunito 700 (grown-up text). Fallback `ui-rounded,
"SF Pro Rounded", system-ui, sans-serif`.
- **Pip:** fully shaded clay version: radial body gradient `#FFE07A` (top-left) → `#F7C843` → `#E0A934`
  (bottom-right); scarf has a soft fold shade; eyes glossy with one highlight. Looks like a little toy.
- **Map:** vertical scroll. Path is a soft sand ribbon (100px wide) winding in an S through the middle 60%
  of the width; stones are 110 × 80px pebbles sitting proud of the path with contact shadows. Current
  stone at ~60% screen height so 2–3 upcoming stones are visible. Edges only: round clay shrubs, 2–3
  pebble flowers in one colour, one world landmark per screen-height (Music Meadow: a big round tree with a
  nest shaped like a drum). Sky has 2 puffy clay clouds, no sun outline. Bottom bar: floating cream pill
  (`#FFFDF8`, 92px tall) with 4 clay icon buttons (80px). Gear: small, top-right, 30% ink, no frame.
- **Lesson screen:** sky gradient only above a low horizon line at 45% height; a single soft hill, no props
  behind Pip. Top bar (72px, transparent): close X (64px clay button) left, 6 progress pebbles centre,
  "say it again" ear (64px, accent) right. Pip left third (~240px tall) standing on a pebble, bubble to her
  right (cream `#FFFDF8`, radius 28, soft shadow, 44px Fredoka text + speaker icon). Staff: 5 hairlines in
  ink at 30% on a cream strip (64px) directly above the keys, notes appear as clay dots. Mini-map: a 24px
  pill above the keyboard's right end, white/black key ticks with a rounded window frame in accent.
  Keyboard: bottom 38% (≈310px); ~11 white keys at ~100px wide, 14px gap-free with 2px seams; walnut
  frame lip 16px above keys with a soft highlight.
- **Motion:** Pip idle bob 2.4s ease-in-out; hop = anticipation squash (120ms) → arc (450ms) → land
  squash (150ms) → settle. Pressed keys dip 6px with 80ms in / 160ms out. Unlock: lock wobbles twice,
  pops into 3 clay confetti dots. Clouds drift 60s loop. Reduced motion: fades only.
- **Evening:** lamp-lit dusk; stones lighter than ground, one warm glow per lit object (current stone
  halo, key glow), clouds become dim lavender, a few soft dots for stars. Pip in nightcap.

### Direction 2: Gouache Picture Book

**Mood:** a modern picture book on warm paper; quiet, crafted, grown-up-pleasing but still sunny.

Flat shapes, a strict limited palette, one hard-edged shade shape per form (cel shading). Subtle paper
grain baked into one static tile image used only on the sky and large ground shapes. No gradients except the
sky.

| Role                   | Day                                               | Evening                                  |
| ---------------------- | ------------------------------------------------- | ---------------------------------------- |
| Background (paper sky) | `#FBF3E4`, upper sky `#DCEBEA`                    | `#263445`, upper `#34485E`               |
| Far hills              | `#BFD5B0`                                         | `#2E4152`                                |
| Ground (mid)           | sage `#86AE84`, cel shade `#6F9A73`               | `#2F4B48`, shade `#263E3C`               |
| Path                   | `#EFDDBB`, cel edge `#D8C095`                     | `#6F6A5E`, edge `#5A564C`                |
| Stone (done)           | `#FAF0DC`, cel `#E0CBA5`                          | `#B9B2A3`, cel `#97907F`                 |
| Current stone          | marigold `#F4B942`, cel `#C98A22`, halo `#FCEBBE` | `#E9B24E`, cel `#B8862F`, halo `#F3DDA8` |
| Locked stone           | `#D3CCBF`, lock `#9C9384`                         | `#6A7380`, lock `#465060`                |
| Stars                  | `#F4B942`, empty `#E0CBA5`                        | `#F0C060`, empty `#5A564C`               |
| Keyboard frame         | deep teal slate `#3F5A63`                         | `#1F2A33`                                |
| White / black keys     | `#FFFBF2` / `#2B3236`                             | `#EFE9DC` / `#141B20`                    |
| Key glow               | halo `#F4B942`, tint `#FCEBBE`                    | halo `#F0C060`, tint `#F3E6C4`           |
| Text ink               | `#2F3A3D`                                         | `#F1EADB`                                |
| Accent                 | terracotta `#D9694A`                              | `#E48A6C`                                |

Checked: ink 10.6:1; keys on frame 7.1:1; glow on frame 4.2:1; done stone on ground 2.2:1; Pip edge on
stone 3.3:1; evening ink 10.6:1, evening stones 4.5:1.

- **Shape language:** organic rounded shapes with slightly irregular, hand-cut edges (drawn as smooth
  beziers with small asymmetries, not jitter). Leaves are teardrops, trees are layered blobs.
- **Depth recipe:** light top-left. One cel-shade shape per object on its bottom-right third, same hue
  ~12% darker. Contact shadow is a flat ellipse in `#6F9A73` (ground shade) at 100%, offset +5x/+6y. No
  highlights except Pip's eyes.
- **Outline rule:** none. Cel edges do the separating; Pip and the current stone get a 3px deep-ochre
  `#B07A1E` rim on their shade side only.
- **Type:** Andika 700 for bubble and key letters (literacy font with single-storey a and g, helps the
  6–8 band read), Grandstander 700 for titles and numbers only. Fallback `system-ui, sans-serif`.
- **Pip:** flat body `#F5C442`, one cel shade `#DDA436` on belly-side, crest and tail tip `#B07A1E`,
  scarf terracotta-red `#CF5A45` with one fold shape. Eyes simple dark ovals. Looks painted.
- **Map:** vertical scroll on paper. Path is a pale sandy lane edged by a thin cel line; stones are flat
  rounded pebbles, slightly different shapes (hand-placed feel). Large calm colour fields: far hills,
  mid-meadow, a stream of `#BCD8D6` crossing once per world. Decoration at the edges only: layered blob
  trees, tall grasses as 3-stroke tufts, one landmark per world. Bottom bar: 4 round icon buttons (80px)
  on a paper strip `#FBF3E4` with a cel shadow line above.
- **Lesson screen:** paper background with a broad low hill band; Pip on a small mound left; bubble is a
  paper card (`#FFFBF2`, radius 24, flat shadow offset +5/+6 in `#E0CBA5`). Top bar icons as flat paper
  circles. Staff on a cream band above the keys, notes as terracotta dots. Keyboard frame is a flat slate
  band with a 4px lighter lip; keys flat with a 6px cel shade at the bottom.
- **Motion:** "stop-motion" feel: Pip animates at 12fps steps for idle (subtle wobble), smooth 60fps for
  hops and key presses so feedback stays instant. Leaves sway 3° on a 4s loop at the edges only. Unlock: lock
  falls open, 3 paper petals flutter.
- **Evening:** inky blue paper, cream moon disc, stars as tiny 4-point crosses in `#F3E6C4` at 60%;
  palette drops saturation ~15%. Pip in a soft blue cap.

### Direction 3: Sunny Linework

**Mood:** crisp, airy and cheerful, like a well-made sticker sheet on a bright morning.

Flat pastel fills with **one** thin outline weight (3px on objects, 2px on small icons) coloured as a
darker shade of each object's own fill. White sticker borders on reward items. The most graphic and
"designed" of the three, and the easiest to read at a glance.

| Role               | Day                                                             | Evening                                   |
| ------------------ | --------------------------------------------------------------- | ----------------------------------------- |
| Background (sky)   | `#EAF6FB` → `#FFF9EE`                                           | `#2B2F55` → `#3D3A6B`                     |
| Far hills          | `#CDEBD5`, line none                                            | `#34486A`                                 |
| Ground (mid)       | mint `#86C59B`, line `#3F7A5A` (front edge only)                | `#3A5A6A`                                 |
| Path               | `#FFFFFF`, line `#9CC5D6`                                       | `#C9CCE2`, line `#8F93B8`                 |
| Stone (done)       | `#FFFFFF`, line `#6F97AB`                                       | `#D9DDF0`, line `#9EA4CC`                 |
| Current stone      | `#FFD45E`, line `#A8741A`, halo `#FFF6CF`, pulse ring `#FFD45E` | `#FFD87A`, line `#B9862A`, halo `#FFEFB8` |
| Locked stone       | `#E3E7EE`, line `#B7C0CF`, lock `#9AA5B5`                       | `#6D7499`, line `#565C82`, lock `#3E4468` |
| Stars              | `#FFD45E` with `#A8741A` line                                   | `#FFD87A` with `#B9862A` line             |
| Keyboard frame     | soft indigo `#4F5B93`                                           | `#1F2242`                                 |
| White / black keys | `#FFFFFF` / `#2D3350` (line `#C9D0E6` on whites)                | `#ECEBFA` / `#14162B`                     |
| Key glow           | halo `#FFD45E`, tint `#FFF3C2`                                  | halo `#FFD87A`, tint `#F4EBC8`            |
| Text ink           | `#2D3350`                                                       | `#F2F0FF`                                 |
| Accent             | soft coral `#FF8A7A` (ink-safe `#D9574A`)                       | `#FF9E8F`                                 |

Checked: ink 11.2:1; keys on frame 6.5:1; glow on frame 4.6:1; stone line on white 3.1:1; Pip line on
stone 4.1:1; evening ink 11.4:1, evening stones 5.5:1.

- **Shape language:** geometric-rounded: perfect circles, pills and rounded rectangles; consistent 3px
  line; small sparkle and dot motifs as the only decoration.
- **Depth recipe:** light top-left. Flat fills; depth from a 6px solid "base" offset straight down in the
  object's line colour at 25% (like a sticker lifted off the page) plus a 2px white inner highlight arc on
  the top-left of round objects. Same offset everywhere.
- **Outline rule:** objects you can touch or that move (stones, Pip, icons, keys, bubble) get the 3px
  self-tinted line. Background shapes (sky, hills, ground) never do, except the ground's front edge.
- **Type:** Lexend 600 (designed for reading ease; crisp, matches linework). Fallback `system-ui,
sans-serif`.
- **Pip:** flat `#F7CB45` body, `#A8741A` 3px line, belly `#FFF4D1`, one flat shade shape `#E9B23A`,
  crest note in `#A8741A` with a white highlight dot, scarf coral-red `#E8605A` line `#A9403B`. Reads like a
  premium sticker.
- **Map:** vertical scroll; path drawn as a white dotted trail (rounded dashes) linking white stone
  circles (96px). Calm mint ground with 3 shades of rounded-rectangle hedges at the edges, small sparkle
  dots near completed stones. One landmark per world in the same line style. Bottom bar: 4 white rounded
  squares (84px) with the sticker base shadow.
- **Lesson screen:** near-white sky, a single mint band at 45% height; Pip on a white disc; bubble white
  with 3px `#C9D0E6` line, radius 28, sticker base. Top bar buttons are white circles with lines. Staff
  on white, notes as indigo dots. Keyboard frame indigo with a 4px lighter lip; white keys with hairline
  seams.
- **Motion:** snappy and springy: overshoot easing (`cubic-bezier(.34,1.56,.64,1)`) on pops, 200–300ms.
  Pip idle is a bounce every 3s rather than a constant bob. Unlock: lock pops into 5 sparkles.
- **Evening:** dusky periwinkle, lines lighten and soften, sparkles become stars, current stone gets a
  warm lantern halo. Pip in nightcap with a line-drawn pompom.

---

## 6. Recommendation: Direction 1, Soft Clay

- **Clearest affordances for a pre-reader.** Things she can touch look physically pressable (stones,
  keys, buttons pop up and squish down). Spec 5 relies on "tap Pip's stone", "tap the keys".
- **Fixes every round 1 complaint at once:** no outlines, muted cream and sage field, saturation saved for
  Pip, the current stone and the key glow.
- **Best match to a real piano.** Walnut frame and soft keys echo the instrument she sits at, which helps
  her map screen keys to real keys.
- **Feels premium to the parent** without textures or filters: radial gradients and plain shadow shapes
  are cheap in SVG and animate at 60fps.
- **Natural evening theme** (lamp-lit dusk) and seasonal props (clay snow, clay eggs) are easy to make
  consistent.

Risk and mitigation: gradients can look "dated web 2.0" if overdone. Rule: max one highlight + one shade
per object, highlight ≤35% white, never a gradient stroke, never more than 3 stops.

Runner-up: Direction 3 if Adam wants maximum crispness; Direction 2 if he wants the calmest, most
"bookish" look.

---

## 7. Build notes for the mockups

- Same harness as round 1: tabs for 1, 2, 3; map + lesson per direction at 1180 × 820; a Day/Evening
  toggle per direction (new); Pip card row shows idle, cheer, sleepy (pajamas) for the selected direction.
- Use real 1.5-octave keyboard (C4–F5, 11 white keys) per spec 4.2, middle C star, letters on keys (A-006),
  plus a toggle for spec 4.3 standard key colours to prove the glow still reads.
- Draw the map as a vertical strip taller than the viewport (scrollable inside the iPad frame) so Adam sees
  the real scrolling feel; 10 stones, stone 5 current.
- No `<filter>` elements. Shadows = shapes with opacity; soft = radial gradients.
- One font per direction; load from Google Fonts in the mockup only (app vendors them, D-008).
- Pip drawn once as a parameterised SVG function with per-direction paint; states via transforms.
- Respect `prefers-reduced-motion`.
- One-line description per direction at the top (from the "Mood" lines above) and a "How to answer" box
  as in round 1: e.g., `1 + evening from 2`.

---

## 8. Sources

- Apple, 2021 Apple Design Award winners (Pok Pok Playroom, Delight and Fun):
  https://apple.com/newsroom/2021/06/apple-announces-winners-of-the-2021-apple-design-awards
- Apple Developer, Behind the Design: Pok Pok Playroom: https://developer.apple.com/news/?id=5bcex7xf
- Sketch, Pok Pok case study (11 colours, calm palette, "Pok Pok-y"): https://www.sketch.com/blog/pok-pok/
- Joan Ganz Cooney Center, Q&A with Sago Sago's Jason Krogh (no rainbow palette, wordless):
  https://joanganzcooneycenter.org/2014/11/14/qa-with-sago-sagos-jason-krogh/
- AWN, Sago Mini Friends (flat, crisp art):
  https://www.awn.com/animationworld/sago-mini-friends-helping-kids-appreciate-big-and-little-things-life
- Apple Developer, ADA Q&A: Sago Mini Jinja's Garden: https://developer.apple.com/news/?id=3t6o5jec
- Khan Academy blog, Supporting English Language Acquisition with Khan Academy Kids (whimsical, crooked
  lines): https://blog.khanacademy.org/supporting-english-language-acquisition-with-khan-academy-kids/
- Khan Kids help centre, characters:
  https://khankids.zendesk.com/hc/en-us/articles/360049358751-Learn-more-about-the-characters-inside-Khan-Academy-Kids
- Duolingo blog, Shape language: Duolingo's art style: https://blog.duolingo.com/shape-language-duolingos-art-style/
- Duolingo design guidelines, illustration and characters: https://design.duolingo.com/illustration ·
  https://design.duolingo.com/illustration/characters
- Fast Company, Duolingo will now teach you music: https://fastcompany.com/90965253/duolingo-will-now-teach-you-music
- Kill Screen, Monument Valley elegance: https://killscreen.com/monument-valley-elegance
- Creative Bloq, The making of Monument Valley: https://creativebloq.com/computer-arts/making-monument-valley-71412213
- The Ringer, Monument Valley at 10:
  https://www.theringer.com/2024/04/3/video-games/monument-valley-10-year-anniversary-ustwo-mobile-gaming-apple-ios
- Motionographer, The design process behind Toca Boca's apps:
  https://motionographer.com/2016/04/27/the-design-process-behind-toca-bocas-infectious-apps/
- Creativepool, Simply illustration system (Lottie-ready):
  https://creativepool.com/marta-mi/projects/simply-illustration-system-and-animations-for-simpy-
- Tune Trek case study (Simply Piano complex for young kids): https://vidhi-mishra.squarespace.com/projects/tunetrek
- Common Sense Media, Piano Maestro: https://www.commonsensemedia.org/app-reviews/piano-maestro-by-joytunes
- Screenwise, Endless Alphabet: https://screenwiseapp.com/media/endless-alphabet-app
- Lingokids, new brand identity: https://lingokids.com/blog/posts/lingokids-new-brand-identity-kids-entertainment
- App Store, Busy Shapes: https://apps.apple.com/us/app/busy-shapes/id722784048

Contrast ratios in section 5 computed with the WCAG 2 relative-luminance formula.
