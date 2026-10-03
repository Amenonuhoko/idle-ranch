---

# Part 2: Supporting material

## Appendix A: Architecture (proposed defaults)

Assumes the lazy default: plain ES modules, no build. Revisit if the stack answer differs.

```
idle-ranch/
  index.html            shell, <link rel=manifest>, registers the service worker
  manifest.webmanifest  name, icons, display=standalone, orientation, theme_color
  sw.js                 cache-first for app shell, versioned cache name, update flow
  src/
    main.js             boot: load save, catch up offline time, start loop, mount UI
    state.js            the one mutable state object + save/load + version migrations
    loop.js             fixed-step tick, requestAnimationFrame render, visibility handling
    content/            data only: animals.json, upgrades.json, events.json, strings.json
    systems/            production.js, upgrades.js, orders.js, prestige.js, events.js
    ui/                 one file per screen or sheet; renders from state, no game logic
    audio.js            WebAudio unlock on first tap, buses (music, sfx), mute rules
    format.js           number formatting (K, M, B, T or e-notation), time formatting
  assets/               svg, png, audio (hashed names for cache busting)
  design/               this document and its tooling
```

### Game loop

- Simulation runs at a fixed step (for example 10 ticks per second) from a time accumulator, independent of render rate.
- Rendering runs on `requestAnimationFrame`, reads state, never mutates it.
- When the page is hidden, the loop stops. On return, one **catch-up** call advances the simulation by the elapsed time in coarse steps (not one tick at a time), capped by the offline limit.
- All production is expressed as **rates** (units per second) so catch-up is a multiplication, not a replay. Anything that cannot be a rate (random events) is rolled once per catch-up.

### Save format

```json
{ "v": 1, "t": 1760000000000, "coins": 120, "owned": {"chicken": 12}, "upgrades": ["feed1"],
  "prestige": {"legacy": 0, "count": 0}, "stats": {}, "settings": {"music": 0, "sfx": 0.6}, "seen": {} }
```

- `v` is the schema version; `migrations[v]` upgrades older saves on load. Never delete a migration.
- Save on a timer (every 10 s), on `visibilitychange`, and after any purchase.
- Export/import is the same JSON, base64 encoded, with a checksum so typos are caught.

### Numbers

Plain JS doubles hold up to about 1e308 with 15 digits of precision, which is plenty for any readable idle game. Use a
big-number library only if the economy answer is "classic exponential" with values beyond e300.

### PWA

- Manifest: `display: standalone`, `orientation` per your answer, maskable icons 192 and 512, `theme_color` and `background_color` from the palette.
- Service worker: pre-cache the shell and content, versioned cache name, `skipWaiting` plus a small "update ready" toast.
- Audio unlock on first tap; haptics via `navigator.vibrate` where available (not iOS Safari).
- iOS notes: add `apple-touch-icon`, safe-area insets (`env(safe-area-inset-*)`), no `100vh` bugs (use `dvh`).

## Appendix B: Economy primer

The classic model (used by AdVenture Capitalist and its descendants):

```
cost(n)        = baseCost * growth^n                 // price of the (n+1)th unit, growth about 1.07 to 1.15
income(owned)  = owned * baseRate * multipliers      // per second
timeToBuy      = cost(owned) / totalIncome           // the "wait" the player feels
bulkCost(n,k)  = baseCost * growth^n * (growth^k - 1) / (growth - 1)
maxAffordable  = floor( log( coins*(growth-1)/(baseCost*growth^n) + 1 ) / log(growth) )
```

- **Milestone multipliers**: at owned = 25, 50, 100, 200 ... the unit's income doubles. Powerful feeling, cheap to implement.
- **Tier ratio**: each next producer costs about 10x to 12x the previous one and yields about 8x to 10x its income, so the new one is exciting but the old ones stay useful.
- **Wait target**: the first few purchases take 2 to 10 s, mid-game purchases take 30 s to 5 min, late-game 5 to 60 min.
- **Offline**: `earned = min(elapsed, cap) * incomeRate * offlineEfficiency` with efficiency around 0.5 to 1.0. Show it as a "welcome back" summary, never silently.
- **Prestige**: `legacy = floor( (lifetimeCoins / threshold)^0.5 )`, each legacy point giving +1% to +5% income. Sub-linear exponents keep the reset from running away.

### Worked pacing table (illustrative, growth 1.12, tier x11)

| Tier | Producer | Base cost | Base income/s | First purchase wait |
|---|---|---|---|---|
| 1 | Chicken | 10 | 0.2 | about 5 s (by tapping) |
| 2 | Goat | 110 | 2 | about 1 min |
| 3 | Cow | 1,200 | 22 | about 8 min |
| 4 | Orchard | 13,000 | 240 | about 1 h |
| 5 | Creamery | 145,000 | 2,640 | about 6 h |

These are placeholders to be tuned in a spreadsheet and then in play. Content lives in JSON so tuning never touches code.

## Appendix C: Art pipeline

1. Pick style and palette from the wall mockups.
2. Define a **style sheet**: palette tokens, outline weight, corner radius, shading rule, animal construction rules (head ratio, eye style).
3. Build one animal and one building end to end as the **style anchor**, then review on the wall at real phone size.
4. Produce the rest as SVG (or pixel data) generated or authored in code; one file per asset, hashed names.
5. Animate with CSS transforms and small sprite swaps; particles only where the juice answer allows.
6. QA on the wall with image cards; pins for anything off; fix; repeat.

## Appendix D: Audio pipeline

- **UI and reward sounds**: synthesised, tweaked with the knob panel until they feel right; export to small WAV or generate live with WebAudio.
- **Foley and ambience**: generated in batches with Stable Audio Open, auditioned on the wall (A/B), finalised to named WAVs.
- **Music**: loops of 60 to 120 s, crossfaded; if adaptive, stems of equal length that fade in with progression.
- **Budget**: aim for under 3 MB of audio in total so first load stays quick; compress to OGG or MP3 for shipping.
- Game rules: unlock on first tap, duck music under UI chimes, pause on background, respect mute and reduce-motion where relevant.

## Appendix E: Roadmap

| Milestone | Goal | Done when |
|---|---|---|
| M0 | Decisions | All wall cards answered and this document updated |
| M1 | Ugly playable loop | Produce, spend, upgrade, save, offline, installable on your phone |
| M2 | Feel pass | Juice, sound effects, first real art, tutorial |
| M3 | Depth | Second system (crafting or orders), events, achievements, prestige |
| M4 | Content | The planned animals, upgrades and writing in place |
| M5 | Polish and share | Accessibility pass, icons, onboarding, hosting decision |

Each milestone ends in a wall card (accept, redo or reject) before the next begins.

## Appendix F: Risks and mitigations

| Risk | Why it matters | Mitigation |
|---|---|---|
| Scope creep | Many systems, one author | Pillars as tiebreaker; milestone cards; the "worth doing?" format for extras |
| Balance drift | Idle games break on one bad number | Content in JSON, tuning spreadsheet, a headless sim script that plays N hours in seconds |
| Save corruption | Losing a ranch ends the fun | Versioned saves, checksum, export code, back-up slot |
| Art inconsistency | Piecemeal assets look unrelated | Style sheet and style anchor first |
| iOS PWA quirks | No vibration, push only when installed, audio unlock | Feature-detect, graceful fallbacks, test on a real phone |
| Offline abuse or bugs | Clock changes, long gaps | Clamp negative time, cap gaps, log the adjustment |
| Audio licensing | Packs have varied licences | Prefer generated or synthesised; record the source of every file |

## Appendix G: Glossary

- **Idle / incremental game**: progress happens over time without input; the player makes spending decisions.
- **Producer**: something that generates currency per second.
- **Milestone multiplier**: a bonus at a count threshold (25, 50, 100 owned).
- **Prestige**: voluntarily resetting for a permanent bonus.
- **Offline progress**: calculating what happened while the app was closed.
- **Juice**: feedback polish that makes actions feel good (bounce, particles, sound).
- **Vertical slice**: one small part of the game finished to final quality, used to set the bar.
- **PWA**: a website with a manifest and a service worker that can install and run offline.
- **Style anchor**: the first fully finished asset that all others are matched to.

## Appendix H: Decision log

Generated from the wall by `build.py answers`. Open items show the recommendation that applies by default.

## Appendix I: Locked 2D art direction (confirmed on the wall, 2026-10-02; superseded by appendix J)

| Decision | Value |
|---|---|
| View and style | Top-down flat vector, drawn in code, rasterised to textures for PixiJS |
| Ranch layout | Winding path with circular plot stops; scrolls down as you unlock new stops |
| Creature style | Inked: warm brown outline `#5b4636`, about 3.4 px at a 120 px sprite, flat fills, blush cheeks, dot eyes |
| Palette | Peach and lavender (values in `design/tokens.json`) |
| Time of day | Real-time day and night; night is a blue multiply overlay (`#3a4fa8` at 60%) with warm lit windows |
| UI | Flat, light chrome that stays light at night; bottom tabs: Ranch, Creatures, Breed, Skills, Shop |
| Font | Open: placeholder Segoe UI until the font card (rounded web font to be bundled) |
| Creature Book | Grid of cards (3 columns, silhouettes for unfound); tapping opens a field-guide page with breeding hints |

Reference mockups: `design/mockups/out/ranch-day.png`, `ranch-night.png`. Source: `design/mockups/gen.py`.

## Appendix J: 3D grassy field (supersedes appendix I, 2026-10-02)

The ranch is now a 3D scene. The flat path map and the Pixi renderer are retired. Reasoning and the running log are in `DECISIONS.md`.

| Decision | Value |
|---|---|
| Engine | three.js 0.186 (same version as the owner's `feather`), WebGL, no shadow maps |
| View | Fixed 3/4 camera, 40 degrees above the ground, field fitted to the phone width; drag pans slightly |
| Look | Peach and lavender palette, three-band cel shading, inked outlines (back faces pushed out along normals), blob shadows |
| Field | Grass plane with a tiling mottled texture, 520 instanced grass tufts, 12 instanced trees, a pond, four lanterns that light at night |
| Creatures | Placeholder models built from primitives (slime, drake, unicorn, phoenix). They wander, rest, hop when tapped; legs swing with distance walked, wings flap. Real `.glb` models from the modeler replace them by id (`public/models/<id>.glb`) |
| Land | Shop, Land tab: plots cost 50 x 1.5^n coins, up to 12, filled from the middle row outward. The next free slot shows a dashed "+" square; tapping it opens the shop |
| Crops | Daisy, Strawberry, Pumpkin, Sunflower (two fruits, two flowers), values in `src/content/crops.json` |
| Harvest | Tap a ripe plot for an instant harvest, 25% more. Untouched, a ripe crop is harvested automatically 10 s later and the plot replants itself, also while the app is closed (offline cap 12 h) |
| Mobile budget | 30 fps cap, pixel ratio at most 2, at most 3 visible creatures per kind, shared geometries, instanced grass and trees, render loop stops when hidden. First load about 170 KB of script gzipped, 706 KB precached in total |

### Model contract for the modeler (project `model-pipeline`)

`public/models/<id>.glb` for drake, unicorn, phoenix, slime, daisy, strawberry, pumpkin, sunflower. +Y up, facing +Z, feet at the origin, flat colours or vertex colours, no textures, uncompressed. Creatures: 1500 triangles or fewer; crops 400 or fewer. Animated nodes named `leg_fl`, `leg_fr`, `leg_bl`, `leg_br` (or `leg_l`, `leg_r` for the phoenix) and `wing_l`, `wing_r`, with pivots at the joints. Optional and animated when present: `tail`, `ear_l`, `ear_r`. `npm test` checks every file in `public/models/` against this contract. The game dresses them in toon shading and an outline itself. Look note from the owner (2026-10-03): the models should be **less Play-Doh looking**: firm silhouettes, a few crisp edges and planes where a form turns, features that read as their own shapes and taper to a real point or edge, and some surface variety instead of one even matte tone; still cute and round in proportion (the full reading is in `HANDOFF-3D.md`, Look).

### Not built yet (next candidates)

Breeding, the skill tree, the Creature Book screen, crop models from `.glb` (crops still use the placeholder shapes), a pinch-to-zoom camera, and the font choice.

## Appendix K: 3D view pass (2026-10-02)

Camera, harvest effects, richer field, creature life, night, weather and shadows were added on top of appendix J. Details, limits and the reasons are in `DECISIONS.md`; the controls are in `README.md`. Summary of the player-facing behaviour: orbit and pinch camera with four preset views; harvest bursts and flying coins; a fenced field with barn, windmill, wildflowers, pond and lanterns; creatures that graze, watch each other, notice taps, leave footprints and sleep at night; fireflies, stars and a moon; occasional rain with puddles and a rainbow; soft sun shadows that switch off by themselves on slow phones.

## Appendix L: the big 3D batch (2026-10-02)

Seven items on top of appendices J and K; the reasons, limits and measurements are in `DECISIONS.md` ("the big 3D batch").

| Area | What is in the game now |
|---|---|
| Models | Creatures and crops both load `public/models/<id>.glb` when present and fall back to the placeholders. `npm test` checks triangle budgets (creatures 1,500, crops 400) and the named moving parts |
| Creatures | Twelve, described in `src/content/creatures.json` (shared with the Creature Book): Moon, Mint and Rose Slime; Ember, Frost and Moss Drake; Pearl and Sun Unicorn; Cinder and Ash Phoenix (the firebird the owner chose); Fire Chick; Ember Rooster. A variant is a row of data: `builder`, `palette`, `shape`, `size` |
| Animation | Happy hop when a plot nearby is harvested, sit-and-yawn before sleep, stretch after waking, one idle fidget per species (wag, ruffle, jiggle), eased walking with body roll, swaying tails and ears |
| Crops | Three stages each: a shared sprout, a growing shape, a fuller and brighter ripe shape. Soil darkens after a harvest or a planting and in rain. An apple tree (three stages) for a future orchard plot |
| World | Hills on the horizon, a stream with a bridge, a path from the front gate, a roped-off second paddock with the orchard, a back gate to the barn. The barn (breeding) and the ranch tree (grows in six stages, for skills) are tappable |
| Camera | Double-tap the grass to zoom in and again to return; the last view is remembered; a haptic tick on view change |
| Review tools | `?shot=<name>` frozen repeatable pictures, `?demo`, `?stats`, `?gallery` (also `?gallery=id,id` for a close look) |
| Budget | Demo ranch, Corner view: 177 draw calls and 100,000 triangles with shadows (277 and 658,000 before the batch); 195 KB of script gzipped, 789 KB precached |
