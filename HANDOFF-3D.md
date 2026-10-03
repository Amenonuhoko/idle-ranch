# Handoff: a big batch of 3D work on Idle Ranch (for Fable)

You are picking up a working game. This file is self-contained: read it, then `README.md`, `DECISIONS.md` (the why, newest decisions last) and `DESIGN.md` appendices I to K. Your job is a large batch of 3D work, listed in section 5. The owner reviews by phone through the Approval Wall, so the batch is built to be shown and judged in screenshots, one item at a time.

Last commit when this was written: `299b733 Start on the Corner view`. Everything is committed locally; **nothing has been pushed** and no GitHub repo or Cloudflare project exists yet.

## 1. What the game is

Idle Ranch: a cozy phone PWA. A 3D grassy field where mythical creatures (slime, Ember Drake, Pearl Unicorn, Cinder Phoenix) wander and earn coins; the Shop sells **land plots** and you plant **flowers and fruit** (Daisy, Strawberry, Pumpkin, Sunflower) that you tap to harvest or that auto-harvest and replant. Offline earnings (cap 12 h) show a welcome-back sheet. Owner taste: Animal Crossing, Rusty's Retirement, Monster Rancher, Pokemon; collecting, discovering, relaxing; **hates Cookie Clicker** (no tap-spam, no pressure, nothing is ever lost). Solo project, phone first, portrait, installable, works offline.

## 2. Hard constraints (do not break these)

1. **Mobile performance is the top technical priority.** The owner said "graphics is really big for idle games so we need it running well on mobile." Budget: 30 fps cap, pixel ratio at most 2, no per-frame allocation in hot loops, instanced or merged geometry for anything repeated, draw calls kept low (check `renderer.info.render.calls`), no post-processing passes, first load under about 2 MB precached (currently 175 KB script gzipped, 728 KB precached). The quality ladder in `world.ts` (shadows off, then 1x resolution) must keep working. Every new feature gets a cheap fallback or switches off at lower quality.
2. **Look**: peach and lavender palette (`design/tokens.json`), three-band cel shading (`toon.ts`), warm brown inked outlines (inverted hull, `ink` material), cute and round. New things must look like they belong.
   - **Owner note (2026-10-03): the models should be "less Play-Doh looking".** My reading, for the modeler and for `SPECS` alike: not soft blobs of one even matte colour pressed together. Give each creature a firm silhouette, a few crisp edges and flat planes where a form turns (brow, jaw, horn base, wing edge, hooves), features that are their own shapes attached to the body rather than lumps grown out of it, tapering to a real point or edge, and some variety across the surface (a lighter belly or darker back, a glint, a sharper toon band) instead of one tone. Still cute and rounded in proportion, still inside the triangle budgets. When a choice is taste, post a side-by-side on the wall instead of guessing.
3. **Cozy rules**: no fail states, no punishing timers, sound off by default.
4. **Offline and saves**: saves are `localStorage`, version 1, additive fields only (`parseSave` merges defaults). Do not break old saves.
5. **Approval Wall** (the owner's rule, also in `C:\Users\Scy\.claude\CLAUDE.md`): visual and taste decisions go to the wall as cards with screenshots; publishing, pushing, installing system software, deleting things the owner did not create all need a card first. The owner's chat message approves the task it names. Never decide a card for them. Before posting, read `http://127.0.0.1:8798/agents`, accepted feedback (`/api/feedback?status=accepted&brief=1`) and kept formats (`/api/processes?status=kept&brief=1`). Use project name `idle-ranch`. Helper: `design/mockups/wall_post.py` (`opt`, `img`, `post`). Leave feedback when something slows you down.
6. **Document as you go** (the owner asked for this): each item gets a dated entry in `DECISIONS.md` (what, why, limits, how it was verified), and `README.md` / `DESIGN.md` appendix J or a new appendix if behaviour changes. Update, do not rewrite history.
7. **Do not push or publish.** Local commits only, one per item, message ending with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` (or your own attribution line if the harness gives one).
8. Do not change the economy numbers (`src/content/*.json`) except where an item says so; they are placeholders awaiting a balance pass.

## 3. Run, test, verify

```bash
cd C:\Users\Scy\Documents\Projects\idle-ranch
npm install          # already done
npm test             # tsc --noEmit + node scripts/economy-test.ts (economy, crops, saves)
npm run build        # production build, prints bundle size
npm run dev          # http://localhost:5174 (launch config: .claude/launch.json, name idle-ranch-dev)
```

- The phone reaches the dev server at `http://100.105.136.73:5174/` (Tailscale) or `http://192.168.8.169:5174/` (Wi-Fi) while a session keeps it running.
- URL switches: `?hour=22` night, `?weather=rain`, `?weather=rainbow`, `?q=0|1|2` quality level.
- Verify in the built-in browser (`mcp__Claude_Browser__*`): `resize_window` preset `mobile` (375x812), `navigate`, wait, `screenshot`. Reset to `desktop` when done.

### Gotchas I hit (save yourself the time)

- **First load on the dev server takes several seconds** (compiles on demand). A blank green screenshot just means it is still loading; wait and shoot again.
- **After `npm install` or removing a dependency, restart the dev server** (`preview_stop` then `preview_start`); otherwise the console shows `504 Outdated Optimize Dep`.
- **WebGL screenshots lag.** A capture taken right after a tap can show the frame before it. To prove an effect happened, dispatch synthetic pointer events from JS and read the DOM or state (see how `.pop` and `.coinfly` were checked): `host.dispatchEvent(new PointerEvent('pointerdown', {clientX, clientY, pointerId: 7, pointerType: 'touch', bubbles: true, isPrimary: true}))` then `pointerup`. `setPointerCapture` throws for fake ids but the handlers still run.
- **Testing saves:** the app writes the save on `pagehide` and every 10 s, which overwrites a save you just edited. To inject a state: edit `localStorage['idle-ranch-save']`, then set `Storage.prototype.setItem = () => {}` in that page, then navigate (use the navigate tool, a JS `location.reload()` is unreliable).
- **Merging geometries** (`mergeGeometries`) needs every part to be indexed or none. `OctahedronGeometry` is not indexed; `toon.ts` wraps it with `mergeVertices`. Any new primitive must also carry `position`, `normal`, `uv` and the `color` attribute that `part()` adds.
- **Raycasting** goes through `world.pick`. Instanced meshes (grass, flowers, trees) are slow to raycast; they carry no `userData` keys so they are ignored, but they are still tested. If taps feel slow, set `raycast = () => {}` on decorative instanced meshes.
- **Windows shell**: use forward-slash paths in the Bash tool and in `Monitor` commands (`/c/Users/Scy/AppData/Local/Programs/Python/Python311/python.exe`). The wall watcher: `Monitor` with `/c/Users/Scy/AppData/Local/Programs/Python/Python311/python.exe /c/Users/Scy/Documents/Projects/approval-wall/wall_watch.py`, re-arm when it expires.
- **PowerShell scripts are blocked by policy.** Run render scripts as `powershell -NoProfile -ExecutionPolicy Bypass -File render.ps1` (per process only; never change the machine policy; the owner accepted this).
- Node 24 strips TypeScript types, so `node scripts/economy-test.ts` runs directly; imports in `src/game/*` therefore use explicit `.ts` extensions.
- Git warns about LF to CRLF on commit. Ignore it.

## 4. Architecture in one screen

```
src/main.ts          wiring: state, input (host pointer events -> camera rig), shop sheets, weather, harvest effects, per-frame loop
src/game/            pure logic, no DOM: economy.ts, crops.ts (plots, harvest, auto-harvest), save.ts, format.ts
src/scene/world.ts   renderer, lights, shadows, ground, loop (30 fps cap, quality ladder), pick(), toScreen()
src/scene/camera.ts  CameraRig: orbit, pinch, twist, pan, presets (Front, Corner (default), Top down, Low)
src/scene/env.ts     sky dome, stars, moon, grass (wind shader), wildflowers, fence, stones, trees, barn, windmill, clouds, pond, lanterns
src/scene/fx.ts      glow sprites, harvest burst, footprints, zzz, fireflies, rain, puddles, rainbow
src/scene/toon.ts    toon material, ink outline material, part()/merge()/inked()/face() helpers for building models from primitives
src/scene/creatures.ts  procedural creature specs (SPECS), shared shadow blob
src/scene/walker.ts  Walker: wander, graze, watch neighbours, notice taps, footprints, sleep at night, hop on tap, leg and wing animation
src/scene/plants.ts  plot layout (slotPos, ORDER, onPlot), plant models (PLANTS), PlotView (growth, pop, ripe star), for-sale marker
src/scene/models.ts  optional .glb loader (public/models/<id>.glb), dresses meshes in toon + outline, falls back to procedural when absent
src/ui/              sheet.ts (one bottom sheet), views.ts (shop, plot HTML)
src/content/         producers.json, crops.json, game.json (all tuning)
scripts/economy-test.ts   the tests npm test runs
design/              design doc sources (build.py renders DESIGN.md), mockups, tokens
```

Model conventions (creatures and plants): +Y up, facing +Z, feet at the origin, vertex colours, animated limbs are separate meshes named `leg_fl`, `leg_fr`, `leg_bl`, `leg_br` (or `leg_l`, `leg_r`) and `wing_l`, `wing_r` with pivots at the joints. `Walker` animates those names whether they come from `SPECS` or a `.glb`.

## 5. The batch (do in this order; commit and post screenshots after each item)

Each item lists the goal, where to work, and the acceptance check. Items 1 to 3 are the heart of the batch; stop and ask on the wall if a choice is pure taste.

### 1. Real models integration
- A separate session in the `model-pipeline` project was offered to make `public/models/{drake,unicorn,phoenix,slime,daisy,strawberry,pumpkin,sunflower}.glb` (Blender pipeline, spec in `DESIGN.md` appendix J and `DECISIONS.md`). Check whether files exist in `public/models/` and whether the modeler posted cards on the wall (project `idle-ranch-models`); the owner must accept models there before you use them.
- Creatures already load via `models.ts`. **Crops do not yet**: extend `PlotView` (`plants.ts`) to use a `.glb` per crop when present (clone per plant, keep the 0.15 to 1.0 growth scaling and the pop), falling back to `PLANTS`.
- Add a tiny model check script (or test) that loads each `.glb` headlessly if feasible, or at least logs triangle counts and missing node names in dev, so a bad export is obvious.
- Acceptance: with the files present all creatures and crops render, animate, cast shadows, sleep and graze correctly; with them removed the game is unchanged. Compare triangle counts against the budgets (creatures at most 1500, crops at most 400) and report the new draw-call count.

### 2. More creatures (the Creature Book needs 100+ eventually)
- Variants already designed in 2D (`design/mockups/gen.py` KIND): Frost Drake, Moss Drake, Sun Unicorn, Ash Phoenix, Mint Slime, Rose Slime. Add them as 3D variants by parameterising `SPECS` (colour sets, small shape changes: horn size, wing size, tail), not as copy-pasted builders.
- Make creature appearance data-driven: `src/content/creatures.json` (id, species builder, palette, size) feeding both `Walker` and the shop. Keep `producers.json` mapping working. Add a rarity field for the future Creature Book.
- Acceptance: at least 10 distinct creatures render side by side on a `?gallery` debug view (a turntable row, no UI needed), each readable at 50 px, none exceeding the draw-call or triangle budget.

### 3. Creature animation and personality
- Emotes: a happy hop-spin when a plot near it is harvested, a stretch after waking, a sit-and-yawn before sleeping, tail wag for drake and unicorn, wing ruffle for phoenix, slime jiggle. Keep them cheap (rotations and scales of existing nodes).
- Smooth leg and body motion: ease the gait, add slight body roll, ears and tail sway on the placeholder models (add small named nodes `tail`, `ear_l`, `ear_r` if useful, and honour them in `.glb` too).
- Acceptance: a 10 second capture of each species shows distinct, natural behaviour; no jitter when turning; no allocation per frame (check with a quick profile).

### 4. Crops and the field
- More plant models and states: a ripe look (fuller, brighter), a bare sprout stage, an apple tree as a larger "orchard" plot (a second plot type, see item 5).
- Plot visuals: soil darkens when recently harvested, a little water droplet or sparkle on planting, wet soil in rain.
- Acceptance: every crop has distinct sprout, growing and ripe silhouettes at the Corner view.

### 5. World expansion (visual only; unlocking logic comes later)
- Terrain that is not flat: gentle hills at the edges, a stream with a small bridge, a path from the gate, a second paddock area behind the fence marked "coming soon" (locked, fogged or roped off). Keep creatures and plots on flat ground; use hills only outside the playable area.
- A hub building you can tap (e.g. the barn) that will later open goals and the Creature Book: just a tappable object with a hover/hop reaction and a stub sheet.
- Acceptance: draw calls stay within +15% of today; shadows and quality ladder still work; Corner, Top down and Low views all look intentional (no clipping, no floating objects, no seams).

### 6. Visual QA and performance harness
- A `?shot=<name>` mode that freezes time, positions the camera on a named view and hides the HUD, so screenshots are repeatable (corner-day, corner-night, rain, low-sleep, harvest-burst frozen mid-air). Add a `?stats` overlay showing fps, draw calls, triangles, texture count.
- Measure and record in `DECISIONS.md`: draw calls, triangles, JS heap, frame time at each quality level, at the default view with 12 plots and 12 creatures. If anything exceeds the budget, fix it (merge, instance, cull, simplify) before finishing.
- Acceptance: a table of numbers in `DECISIONS.md`, and `npm test` still passes.

### 7. Camera polish
- Double-tap the field to focus and zoom on that spot, a smooth return; keep the camera out of the ground and inside the fence area limits; a soft haptic tick on preset change where supported; remember the last view between sessions (`localStorage`, wrapped in try/catch).
- Acceptance: no way to lose the field or clip under the ground at any pitch, zoom or pan; works with touch and mouse.

## 6. How to report back
- After each item: commit, update `DECISIONS.md`, take screenshots at phone size (day and, where relevant, night) and post **one wall card per item** (use the kept formats, e.g. `choose-direction` or `image-review`, with `fill` or your own `items`; every `approve` question needs a `showIf` text follow-up for a No). The owner answers on the phone; read answers from the watcher events or `GET /api/changes`.
- If you hit something that needs a taste decision (new creature designs, terrain look), post options as images on the wall instead of picking.
- Leave wall feedback for anything that slowed you down.
- At the end, write a short summary at the top of the newest `DECISIONS.md` section: what shipped, numbers, what is next.

## 7. Open threads you should know about

- The wall card **"Idle Ranch: how do we gamify it?"** is pending (goals, ranch level, Creature Book, onboarding, achievements, daily gift, breeding, skill tree, Retirement, orders, events, reward feel). Gamification is a separate batch; do not build it unless the owner's answers say so. Items 2 and 4 above deliberately prepare data (rarity, creature data file) for it.
- A modeler chip (task `task_493212e4`, project `model-pipeline`) may or may not have been started by the owner.
- A feedback thread asks whether the wall should get a "Superseded" outcome; that is a wall-project change, not part of this batch.
- Hosting is planned as GitHub then Cloudflare (same shape as the `feather` project: `wrangler.jsonc`, `.github/workflows/check.yml` already exist). Do not create the repo or push without a wall card.
- Fonts: still a placeholder system font stack. A rounded web font would need a download, which needs the owner's permission on the wall.

## 8. Definition of done for the whole batch

`npm test` and `npm run build` pass; the game starts on the Corner view, looks right at day, night and rain on a 375x812 viewport; old saves load; the numbers table is in `DECISIONS.md`; every item has a commit, docs and a wall card; nothing pushed.
