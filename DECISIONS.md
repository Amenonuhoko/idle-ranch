# Decisions (build log, frozen 2026-10-03)

**New decisions do not go here.** Every pick is one file in `docs/decisions/` (D001 to D024 distil this log). This file stays as the history of what was built, verified and measured.

A running log of what was decided while building Idle Ranch, in the order they happened (the 3D pivot is the first section, later sections follow), with the reason. Design intent lives in `DESIGN.md`; this file records what changed and why. Tuning numbers live in `src/content/*.json`.

## 2026-10-02: the ranch becomes a 3D grassy field (supersedes the flat 2D path map)

The owner asked to turn the ranch into a 3D scene of a grassy field, with 3D animals walking around it, a shop to buy plots of land to plant fruits and flowers, tap to harvest else auto harvest, and documentation as we go.

- **Engine: three.js replaces PixiJS.** Pixi is a 2D renderer; real 3D models need a 3D engine. three.js is already used in the owner's `feather` project (same version, 0.186.1), so the toolchain is familiar. Pixi was removed from dependencies.
- **Look carries over.** Peach and lavender palette, inked outlines (drawn in code by pushing back faces along their normals), flat toon shading with three light bands, real-time day and night. The winding path map is retired; the locked art in `DESIGN.md` appendix I is superseded by appendix J.
- **Creatures are procedural placeholders first.** Built in code from low-poly primitives merged into one mesh each (small, no downloads). Real Blender models are being made in a separate session (project `model-pipeline`); the game loads `public/models/<id>.glb` when present and falls back to the procedural model. Contract for those files: +Y up, facing +Z, feet at the origin, named nodes `leg_*` and `wing_*` with pivots at the joints, no textures.
- **Mobile budget stays the priority.** 30 fps cap, no shadow maps (blob shadows), pixel ratio capped at 2, at most 3 visible creatures per kind, crops share geometry (one mesh per plant), instanced grass and trees, rendering stops when the app is hidden.
- **Camera.** Fixed tilted 3/4 view that fits a plot grid across the phone width; drag pans a little. Tapping uses raycasts (plots, creatures).

## 2026-10-02: land plots and crops

- **Shop** has two tabs: Land (buy the next plot) and Creatures (buy producers, as before).
- **Plots** cost `50 x 1.5^n` coins for the nth plot, up to 12. A new plot opens its planting sheet straight away.
- **Crops** (placeholder numbers, tune later): Daisy (flower, seed 5, 20 s, yields 8), Strawberry (fruit, seed 60, 40 s, yields 110), Pumpkin (fruit, seed 700, 80 s, yields 1,500), Sunflower (flower, seed 8,000, 150 s, yields 30,000).
- **Harvest.** A ripe crop can be tapped for an instant harvest worth 25% more. If you do nothing, it is harvested automatically 10 s after ripening at the base yield, and replanted for free, so the field keeps working with the app closed. Offline, whole cycles are credited (capped by the 12 h offline limit).
- **Changing a crop** costs the new seed and restarts growth. Seeds are paid once per planting choice, not per cycle (the plot replants itself), so a crop is effectively a per-plot upgrade.
- **Saves** stay version 1: `plots` is an additive field, old saves load with no plots.

## 2026-10-02: earlier decisions (summary)

- Hosting: GitHub repo built by Cloudflare, same pipeline as `feather` (no repo created or pushed yet).
- Stack: Vite, TypeScript, `vite-plugin-pwa`, vanilla DOM sheets (Preact still deferred until the menus get complex).
- Economy: producers cost `base x 1.12^n`, milestone doubles at 25/50/100 owned, offline cap 12 h at full rate, clock moved back earns nothing.
- Core loop: collect and breed creatures (breeding not built yet), cozy, endless with a "Retirement" prestige later.

## 2026-10-02: first 3D build, verified in the browser at phone size

- Bought a plot from the dashed square, planted a daisy, watched it ripen (gold star), tapped it: instant harvest and the crop restarted. Day and night both render (lanterns light at night).
- Fixed on the way: the octahedron used for the slime's star was not indexed like the other shapes, so merging failed; the first lighting was too dark and the ground texture had visible seams (patches are now drawn wrapped so it tiles).
- The camera tilt is 40 degrees; the first try (52) looked almost straight down.
- The economy phone-test card from before the pivot was rejected with no note; treated as superseded by this change.
- A separate 3D modeler session was set up in `model-pipeline` (chip offered to the owner) to make the `.glb` files; the game already swaps to them when they exist.

## 2026-10-02: the 3D view pass (camera, harvest effects, richer field, creature life, night, weather, light)

Scope chosen by the owner on the wall: camera, harvest effects, richer field, creature life, night magic, weather and soft shadows, with the note "I want to try rotating different camera angles". Not chosen: a quality setting, swapping in real models, photo mode.

- **Camera** (`src/scene/camera.ts`). One finger orbits (with a little coasting after a flick), two fingers pinch to zoom, twist to turn and drag to pan; mouse wheel zooms, shift-drag pans. Limits: tilt 14 to 78 degrees, zoom 0.45x to 1.35x, and the pan is clamped so you cannot lose the field. A round button (top right) cycles four presets that glide in: Front, Corner, Top down, Low; double-tap it to go back to the Corner view (the default).
- **Harvest effects.** Petals (flowers) or berry bits (fruit) burst from the plot, the plants swell then drop back to sprouts, a number floats up, and coins fly into the counter. Auto harvests get a smaller version.
- **Richer field** (`src/scene/env.ts`). Wildflowers in three colours, a wooden fence with a front gate, stepping stones, a barn and a windmill (blades turn, faster in rain), drifting clouds, pond ripples, grass that sways in the wind. Everything repeated is instanced so the draw-call count stays small.
- **Creature life** (`src/scene/walker.ts`). They graze (head down, nibbling), watch a neighbour when close, look toward a tap on the field (and sometimes hop), leave footprints that shrink away, and fall asleep at night with floating Zs, waking when the sun is well up.
- **Night.** A sky dome that goes from peach and lavender to deep blue, stars and a moon, fireflies, and lanterns that glow with a halo and a pool of light on the ground.
- **Weather.** Every 8 to 16 minutes there is a 35% chance of a minute or two of rain: grey light, shorter fog, rain streaks, puddles that collect and dry slowly, faster wind and windmill. A rainbow appears afterwards for about 100 seconds. Test with `?weather=rain` or `?weather=rainbow`.
- **Soft shadows.** One sun with a 1024 shadow map (PCF soft) lights creatures, plants, fence, trees and buildings.
- **Bloom is faked.** Real post-processing bloom costs fill-rate on phones, so bright things (lanterns, ripe star, fireflies, moon) get additive glow sprites instead.
- **Quality adjusts itself.** Even though a quality setting was not chosen, the game protects low-end phones: if frames keep taking longer than about 45 ms it turns the shadows off, then drops to 1x resolution. `?q=0|1|2` forces a level for testing.
- **Verified at phone size in the browser:** orbit drag, the preset button (toast shows the view name), day, night with lanterns and sleeping creatures, rain turning the light grey, harvest popup and flying coins. The petal burst is a WebGL effect that the preview cannot capture in time, so it is checked by the code path only. A first load on the dev server takes several seconds because it compiles on demand; the production build is faster.
- **Size:** 175 KB of script gzipped, 728 KB precached in total.

## 2026-10-02: gamification, part 1 (ranch level, reputation, goals)

Chosen on the wall: goals, ranch level and reputation, Creature Book, guided start, achievements, daily gift, skill tree, breeding, Retirement, seasons and weekly challenge, reward feel (not villager orders). The owner added: **outside villages are the prestige rewards.** The whole plan, numbers and build order are in `GAMEPLAY.md`.

- **State.** The save gained `xp`, `rep`, `stats`, `goals`, `goalSeq`, `achieved`, `discovered`, `daily`, `skills`, `retired`, `legacy`, `villages`, `tutorial`, `eggs` (types in `src/game/types.ts`). Still save version 1: loading deep-merges the saved data over fresh defaults, so old saves (and saves from later versions with fewer fields) keep working. Tested.
- **Ranch level** (`src/game/progress.ts`): XP per harvest (crop XP in `crops.json`), per plot bought, per creature bought, per goal. `xpForLevel(n) = 40 * 1.35^(n-1)`, cap 50. Each level pays 1 reputation. Level unlocks live in `src/content/levels.json`: crops (Daisy 1, Strawberry 3, Pumpkin 6, Sunflower 10), creatures (Slime 1, Drake 2, Unicorn 5, Phoenix 9), plot cap (4 at level 1, +1 per level), feature levels for the later systems. Locked things show greyed in the shop with the level that unlocks them, so there is always a next thing. Things you already own are never taken away.
- **Goals** (`src/game/goals.ts`, templates in `src/content/goals.json`): three at a time, no deadlines. "Do N more" goals count from when they appeared; "reach N" goals count the total. A finished goal waits to be claimed (coins worth about 90 s of income, 1 reputation, XP), then a new one appears, never the same kind as another active one. The next goal comes from a seeded generator so a save always gets the same sequence. Goals the player has outgrown (own 2 plots when they own 6) are skipped. The wording handles "1 crop" and "5 crops".
- **UI** (`src/progress-ui.ts`, kept out of `main.ts` so the wiring there is a handful of hooks): a level pill with an XP bar and a goals chip under the coin counters (the chip turns accent-coloured and pulses gently when a goal is ready), a goals sheet with progress bars and Claim buttons, a level sheet showing the next unlocks, toasts, and a level-up fanfare listing what unlocked, with a light vibration where supported.
- **Hooks in main.ts:** harvest (tap and auto) records stats and XP, planting, plot and creature purchases, goal claims, and a once-a-night "watched your creatures sleep" counter. `autoHarvest` now returns `{ coins, cycles }`.
- **Verified in the browser at phone size:** HUD layout, goals sheet, claiming a finished goal (+100 coins, +1 rep, level 2, fanfare listing Ember Drake, Creature Book and one more plot), locked shop rows. `npm test` covers levels, XP, unlocks, plot cap, harvest stats, goal generation, progress, claiming, outgrown goals, plural text and the save merge.
- **Working alongside the 3D batch:** a second session builds the 3D work in its own worktree (`3d-batch`) and merges main in at the end, so gamification stays in `src/game/`, `src/content/`, `src/progress-ui.ts` and small hooks in `main.ts`, `views.ts` and `index.html`.

## 2026-10-02: gamification, part 2 (Creature Book, guided start, stickers, daily gift)

- **Creature data** is `src/content/creatures.json`, shared with the 3D session (agreed over a message): ids are the four producer kinds (slime, dragon, unicorn, phoenix) plus frost_drake, moss_drake, sun_unicorn, ash_phoenix, mint_slime, rose_slime; fields id, name, builder, art (SVG portrait), rarity 1 to 3, producer (only for the four bought ones), habitat, blurb, hints. The 3D session adds palette, shape, size and model later. The Book reads only the fields above.
- **Creature Book** (`src/game/book.ts`, `src/ui/book.ts`): behind the Creatures tab, unlocks at ranch level 2. A grid of cards; creatures you have met show their art, the rest are silhouettes with their rarity dots (a teaser, not a spoiler of the name). Tap one for its field-guide page: portrait, habitat, blurb, how many you own, "said to breed with" (names appear once those are discovered). Owning a bought species discovers it (+25 XP, a toast). Bred species will be discovered at hatching when breeding is built.
- **Stickers** (`src/game/achievements.ts`, `src/content/achievements.json`, `src/ui/stickers.ts`): 30 milestone stickers in a second segment of the Creatures tab, drawn in code (a white-bordered disc with a simple symbol). They are earned silently with a toast and 25 XP each; unearned ones show as a grey outline with their hint. Stats added for them: rain watched, rainbows seen, creatures petted, goals claimed.
- **Daily gift** (`src/game/daily.ts`): the first time you open the ranch on a new local day, after a short pause and only once the tutorial is done, a sheet offers coins worth about 5 minutes of income, +25% per streak day up to day 7. A missed day steps the streak back by one and never to zero. Tested across month and year boundaries.
- **Guided first minutes** (`src/game/tutorial.ts`): five prompts in a bubble under the HUD (buy a plot, plant a daisy, harvest, welcome a creature, open Goals), each disappears when done, with a Skip button, hidden while a sheet is open. A save that already has progress skips it; this is decided once (`tutorial.seen`) so a new player who reloads mid-way keeps their steps. New games now start with 80 coins (was 15) so the first plot and daisy are affordable straight away.
- **Tuning noted:** discovery 25 XP, sticker 25 XP, so the first levels arrive within a couple of minutes (level 1 takes 40 XP). All numbers are placeholders for the balance pass.
- **Verified in the browser at phone size:** a new game shows the tutorial; buying a plot and planting advanced it and earned the Landowner sticker and a goal; the Creature Book showed the discovered creatures, silhouettes and a field-guide page; the sticker book; the daily gift appeared after Skip and paid out. `npm test` covers the book, achievements, daily gift and tutorial logic.

## 2026-10-02: gamification, part 3 (breeding)

Owner approved parts 1 and 2 (pacing 4 of 5, "yes talk to fable running 3d design") and picked breeding next.

- **The barn** (Breed tab, unlocks at ranch level 8): pick two creatures you own, "Pair them", and an egg starts. Your creatures stay with you (nothing is consumed). One egg at a time for now (`barnSlots`, the skill tree will add more). The child is decided when you pair (so a reload cannot reroll it) and revealed at hatching. Time to hatch is 60 s times the child's rarity, offline time counts, and a toast announces a ready egg. Tap Hatch: one more of that species, a Book discovery (+25 XP if new), a burst at the barn.
- **Rules** (`src/game/breeding.ts`, data in `src/content/breeding.json`): six cross-species recipes (dragon + slime = Frost Drake, dragon + unicorn = Moss Drake, unicorn + phoenix = Sun Unicorn, phoenix + slime = Ash Phoenix, slime + unicorn = Mint Slime, phoenix + dragon = Rose Slime). Two of the same species make a baby of that species with a 25% chance of one of its colour variants. Any other pair (such as a variant with a base) gives a baby like one parent. The Book's "said to breed with" line is now derived from the recipes, so the `hints` field in `creatures.json` was removed.
- **Bred creatures earn.** They are rows in `producers.json` with `kind` equal to the species id and `bred: true` (hidden from the shop, income about 1x to 2x the tier they belong to). Owned counts live in `state.owned` under the species id; bought species stay under their shop producer id. A species id that the model builders do not know yet falls back to the builder it varies (a safety net while the 3D branch lands).
- **Agreed with the 3D session:** it supplies `new Walker(id)` for any `creatures.json` id, `userData.barn`, `world.barnPoint`, `world.barnHop()`, `world.setBarnEggs(total, ready)` and `fx.hatch(at)`. I use `fx.burst` at a placeholder door position until its branch is merged.
- **Verified in the browser at phone size** with an injected level-9 save: the barn lists owned creatures, pairing dragon + slime started a 2:00 egg, a ready egg showed Hatch, hatching produced "Frost Drake" with a discovery toast and a new creature in the field, the Book shows it. `npm test` covers recipes, same-species and unrelated pairs, who can be paired, the single-egg limit, timing, hatching (once, and "new to the Book" only the first time) and a missing egg.

## 2026-10-02: the big 3D batch (branch `3d-batch`, from `HANDOFF-3D.md`)

Seven items, one commit and one wall card each. Built on a separate branch and folder (`.claude/worktrees/3d-batch`, dev server on port 5175) because the gamification work was being built in the main folder at the same time. 
**Summary (written at the end).** All seven items shipped, one commit and one wall card each, plus work the owner or the gamification session asked for on the way.
1. Models: crops load from `.glb` like creatures, a model check runs in `npm test`. No real models were delivered, so the game still shows placeholders.
2. Twelve creatures from `creatures.json` (palette, shape, size), `?gallery`, and much lighter shapes.
3. Emotes and smoother walking; no per-frame allocation in the scene code.
4. Crops grow in three stages; soil reacts to harvest, planting and rain; an apple tree and orchard plots (preview only).
5. Hills, a stream with a bridge and a path, a roped-off second paddock, a tappable barn and a ranch tree that grows in six stages.
6. Repeatable shots, stats, and the numbers table below: draw calls 277 to 177, triangles 658,000 to 100,000.
7. Double-tap focus, camera limits, a haptic tick, the last view remembered.
Extras: barn eggs and hatch, in-world breeding hooks (select, walk to the barn through a new back gate, hearts, hatchlings), the phoenix redesign the owner asked for (they chose the firebird and kept all three birds).
Owner verdicts on the wall so far: item 1 approved, item 2 "tweak" (the phoenix shapes, since redone), item 3 approved (feel 4 of 5, "the more the better"), item 4 keep, item 5 keep ("add more"), item 6 approved (smoothness on the phone 4 of 5, the same as before the batch), item 7 approved (double-tap feel 4 of 5), phoenix result approved.
**Next.** Real models when the modeler delivers; more world detail (a scope card is on the wall); obtaining the Fire Chick and Ember Rooster; the ranch tree wired to skills and the orchard made plantable (gamification and balance); a frame-rate check on the phone.

### Review harness (groundwork, used by every item)

- **What.** `?shot=<name>` shows a frozen, repeatable picture: fixed random seed, a demo ranch (12 plots, every crop at every stage, 3 of each creature), a named camera view, no HUD, drawn at 2x. Names: `corner-day`, `corner-night`, `rain`, `front-day`, `top-day`, `low-day`, `low-sleep`, `harvest-burst`. `?demo` is the same ranch, live and never saved. `?stats` shows fps, draw calls, triangles, textures and JS heap.
- **Why.** WebGL screenshots from the preview lag behind and creatures spawn at random, so two screenshots were never comparable. Wall cards need the same picture before and after.
- **How.** The frame loop gained `step` and `stop`; a shot simulates 20 seconds without drawing, then draws one frame. On the dev server only, `__ranch.snap('name')`, `__ranch.rec('name', seconds)` and `__ranch.bench()` save a PNG, a video or frame timings into `design/shots/` (not committed) through a small local-only endpoint in `vite.config.ts`. None of it is in the production build.
- **Baseline before the batch** (demo ranch, Corner view, 375x812): 277 draw calls and 658,000 triangles with shadows; about 160 calls and 490,000 triangles without.

### Item 1: real models, creatures and now crops

- **State of the models.** `public/models/` does not exist: the modeler session has not delivered anything, and no model cards were accepted on the wall. So the game still shows the placeholders. This item makes the swap ready and proven.
- **Crops load from `.glb` too.** `loadPlantGeometry` (`src/scene/models.ts`) flattens a crop model into one vertex-coloured geometry (node transforms and material colours baked in) and `usePlantModel` puts it where the placeholder was. A plot then draws it exactly like a placeholder: one shared geometry, one draw call per plant, the same growth from 0.15 to 1.0 and the same harvest pop. Crops get no outline, same as the placeholders.
- **Model check.** `scripts/check-models.ts` (part of `npm test`) reads every `public/models/*.glb` and reports triangles against the budget (creatures 1500, crops 400), the moving parts it found (`leg_*`, `wing_*`, `ear_*`, `tail`), required compression extensions (not supported) and textures (ignored). Over budget or no legs fails the test.
- **Offline.** `.glb` files are now precached by the service worker.
- **Verified.** The eight placeholders were exported as `.glb` (tinted pink, crops 1.6x wide, so the swap is visible), dropped into `public/models/`: all four creatures and four crops rendered, walked with moving legs and wings, cast shadows, slept at night; draw calls went from 277 to 290 (each leg and wing gets an outline). The check correctly failed them for size (placeholders were 1,000 to 4,100 triangles). With the files removed the frozen shot is identical to the baseline (277 calls, 658,262 triangles).
- **Limit.** Not tested with a real Blender export yet; the first real model should go through `npm test` and a `?shot=corner-day` look.

### Item 2: more creatures, data-driven, and a gallery

- **What.** Ten creatures now exist in 3D: Moon Slime, Ember Drake, Pearl Unicorn, Cinder Phoenix, plus the six variants designed in 2D (Frost Drake, Moss Drake, Sun Unicorn, Ash Phoenix, Mint Slime, Rose Slime). `?gallery` shows them all on turntables with names and triangle counts.
- **Data.** `src/content/creatures.json` is shared with the gamification work (which added it for the Creature Book: id, name, builder, art, rarity, habitat, blurb). The 3D side reads `builder` (species shape), and adds four optional fields: `palette` (species colour to this creature's colour), `shape` (`horn`, `wing`, `tail` as multipliers), `size`, and `model` (the `.glb` name when it is not the id; the Ember Drake uses `drake.glb`). A new variant is one row of JSON, no code. `rarity` is in the file for the Creature Book.
- **Code.** `SPECS` builders in `src/scene/creatures.ts` take a look (recolour function plus feature scales) instead of fixed colours; `specOf(id)` accepts any creature id. Moving parts are one list of named limbs (`leg_*`, `wing_*`, `tail`, `ear_*`), found by name the same way in a `.glb`. The shop portrait now comes from the creature row. Producers still map by `kind` = creature id.
- **Lighter shapes (the big saving).** The unit shapes were heavier than they needed to be: every eye, cheek and wildflower petal was a 252-triangle sphere. Now: big round things 168, small ones 48 (`dot`), petals and highlights 8 (`oct`), cones open underneath. Placeholder creatures went from 2,300 to 4,100 triangles down to 600 to 1,452 (budget 1,500); placeholder crops from 1,000 to 3,800 down to under 400. Only the body of a creature casts a shadow (limbs are small and each was a draw call in the shadow pass).
- **Numbers** (demo ranch, Corner view): triangles 658,000 to 94,000 with shadows, 498,000 to 65,000 without; draw calls 277 to 227 with shadows, 167 to 159 without. The picture is the same to the eye.
- **Limits.** The variants are not purchasable (no economy rows; breeding will bring them in). They are recolours with small shape changes, not new species. The gallery shows placeholders only, never `.glb` models.
- **Verified.** `?gallery` at 375x812: ten creatures, each about 45 to 50 px wide and readable; console lists every triangle count, none over 1,500. `?shot=corner-day` compared with the baseline picture.

### Barn hooks (for breeding, built early at the breeding session's request)

- The barn is tappable: its mesh carries `userData.barn`, a tap makes it bounce (`world.barnHop()`) and opens a stub sheet (one marked line in `main.ts` that the Breed sheet replaces). `world.barnPoint` is the door position for effects. `world.setBarnEggs(total, ready)` shows up to two eggs beside the door, glowing and wobbling when ready; `fx.hatch(at)` is the hatch burst.
- This is also the "hub building you can tap" from item 5, done ahead of the rest of that item. Cost: one draw call per visible egg plus its outline; nothing when there are no eggs.
- Verified: a synthetic tap on the barn in `?shot=front-day` opened the sheet; `world.pick` found the barn; eggs and hatch bits show in the picture.

### Item 3: creature animation and personality

- **Emotes.** A happy hop-spin when a plot close by is harvested (within 5 units for a tap, 3.2 for an automatic harvest, staggered so a group does not jump as one); a sit-and-yawn before sleeping (it sits back, puffs up, ears and tail drop, then settles); a stretch after waking (long and low, front legs forward, wings and tail up). Each species has an idle fidget every few seconds: drakes and unicorns wag the tail (the unicorn's ears flick too), the phoenix ruffles its feathers with a shiver, slimes jiggle.
- **Smoother motion.** Walking eases in and out (legs, bob and wing flaps scale with an eased amount instead of switching on and off), the body rolls slightly with each step (a waddle for the two-legged phoenix), tails sway behind the walk, wings and slimes breathe when idle.
- **New named parts.** `tail`, `ear_l`, `ear_r` join `leg_*` and `wing_*`; the placeholders have them (drake tail, unicorn tail and ears, phoenix tail feathers) and a `.glb` with nodes of those names is animated the same way. The model check lists them.
- **Cost.** Only rotations and scales of parts that already exist. Tails and ears are separate meshes now (tail with an outline), which is the reason draw calls did not fall further in item 2. No objects, arrays or closures are created per frame in `Walker.update`, `fx.update`, `env.update`, the world loop or the per-frame part of `main.ts` (closures became plain loops, colour clones became shared constants, array literals became indexed writes).
- **Quick profile.** A heap probe over 20,000 simulated frames shows about 0.9 KB per frame for 12 creatures by day, 0.35 KB asleep, 0.23 KB for effects in night rain, against 0.07 KB for an empty loop. What is left is the engine boxing numbers in code it has not optimised yet, not anything the source creates; at 30 fps that is under 30 KB per second. The same probe on the whole game shows about 1 KB per frame, dominated by the HUD text refresh four times a second.
- **Gallery reel.** `?gallery` plays the emotes on a 14 second loop (idle, hop at 2 s, fidget at 5 s, dusk and yawn at 8 s, sleep, wake and stretch at 12 s), so every species can be judged side by side.
- **Verified.** Still frames of the hop, fidget, yawn, sleep and stretch; a 14.5 s gallery video and an 11 s field video with a tap harvest (creatures next to the plot hop). No jitter when turning: turning is the same damped approach as before and walking stops before the target is reached.
- **Limits.** The yawn has no mouth (the placeholders have no jaw); it reads as a sit-back and puff. The fidget is one habit per species.

### Item 4: crops and the field

- **Three stages per crop.** Every crop now has a sprout (a shared two-leaf seedling, up to 22% grown), a growing shape (daisy: closed bud; strawberry: bush with white blossom; pumpkin: vine leaves round a small green gourd; sunflower: tall stem with a green bud) and a ripe shape that is fuller and brighter (daisy: two open blooms; strawberry: bigger bush with red berries; pumpkin: fat orange fruit; sunflower: the full golden head). The plants still scale up as they grow and still pop on harvest. A `.glb` crop model, when present, stands in for both grown stages; the sprout stays.
- **Apple tree and the orchard plot.** `PLANTS.apple` has sapling, young tree and fruiting tree; `orchardPreview()` shows three larger orchard plots with one tree each. They stand in the second paddock (item 5) as a preview of a second plot type. **Not plantable and no economy numbers yet**: the handoff said visual only and not to touch the economy, so buying orchard plots is for the balance pass.
- **Plot visuals.** Soil goes dark for about 7 seconds after a harvest; a new planting gets a splash of water droplets and the same dark, watered soil; in rain all soil turns wet and dark and dries when the rain stops. Each plot has its own copy of the toon material for this (same shader, so no extra compile).
- **Fewer draw calls.** The four plants of a plot are one instanced mesh instead of four meshes, in the main pass and the shadow pass. Demo ranch, Corner view: 154 draw calls with shadows (277 before the batch), 122 without (167 before); 88,000 triangles.
- **Limits.** The sprout is the same for every crop. The orchard is outside the sun's shadow area, so its trees cast no shadow. Growing plants are redrawn only when their size changes; ripe ones every frame (four small matrices per plot).
- **Verified.** `?shot=crops`, `?shot=corner-day` and `?shot=rain` at 375x812: each crop shows three clearly different silhouettes; wet soil reads at a glance.

### In-world breeding hooks (at the breeding session's request, after the owner said breeding was "too much in the menu and not in the game")

- `Walker.select(on)`: a gold ring under the creature and a small bounce. `Walker.goTo(x, z, onArrive?)`: it wakes, walks there at 1.5x speed (sliding round plots), waits, and calls back; `Walker.release()` lets it wander again. `Walker.emerge(from)`: a new creature grows from nothing at a point with a hop, then walks into the field. `fx.hearts(at)`: six hearts drifting up.
- **A back gate.** The back fence now has a gap in front of the barn door (`BACK_GATE`, with three stepping stones), and `FIELD.backGate` routes any walk that crosses the back fence through it, so creatures never walk through the fence on their way to the barn or back.
- The Zs and hearts share one small sprite-pool helper in `fx.ts`.
- Verified in `?demo`: two creatures sent to the barn door both arrived and called back; after `release` they walked back in through the gate; an `emerge` hatchling walked into the field.

### Phoenix redesign options (owner feedback on cards 2 and 3: "work on phoenix model its too ai generated", both phoenixes pinned)

- Three designs that differ in body shape, not size, are built as temporary species (`phoenix_a` fire chick, `phoenix_b` firebird, `phoenix_c` ember rooster) and posted as a choice card with front, back and turntable views. `?gallery=phoenix,phoenix_a,phoenix_b,phoenix_c` shows them. The pick replaces `SPECS.phoenix`; the other two are deleted. Until then the game still uses the old phoenix.

### Item 5: world expansion (visual only)

- **Hills.** Fourteen soft hills ring the ranch, 30 units or more from the centre and at most 8 high, one instanced draw call. They are always lower than the camera can go at that distance, so the camera never enters one, and they fade into the horizon fog.
- **Stream, path and bridge.** A stream runs past the front of the ranch (`streamZ`), a sandy path leaves the front gate, crosses it on a small wooden bridge and wanders off to the left. The owner wants outside villages as the prestige reward (their note on the gamification card), and this path is where the road to them starts. Stream, banks and path are one merged strip mesh (one draw call); the bridge is one outlined mesh.
- **Second paddock.** Behind and to the left of the field, where the Corner view looks: roped off (pale posts and two ropes, merged into the fence mesh, so free), with a "Coming soon" sign and the three orchard plots from item 4 inside. Nothing unlocks yet.
- **The barn is the hub** (done earlier, see barn hooks): tappable, bounces, opens the Barn sheet.
- **The ranch tree** (asked for by the gamification session, because the owner dislikes menu-only systems): a tree inside the fence at the back-left corner that grows through six stages (sapling to golden fruit) with `world.setRanchTree(0..5)`; tappable (`userData.tree`), wobbles (`world.treeHop()`), `world.treePoint` for effects. A stub sheet opens until the skill sheet replaces it.
- **Fixes on the way.** Clouds used to drift 15 to 22 units up, which is below the camera in most views, so a cloud could cover the field (seen in the Top down shot). They now circle far out beyond the hills. Creatures no longer walk into the pond or through the ranch tree's trunk. The pond is round instead of eight-sided. Grass and wildflowers keep off the water, the path and the tree. Six more trees for depth (same instanced mesh).
- **Numbers** (demo ranch, Corner view): 168 draw calls without shadows (167 before the batch, so +0.6%, inside the +15% limit) and 198 with shadows (277 before); 112,000 triangles with shadows (658,000 before). The quality ladder is untouched and still works (`?q=1` shot taken).
- **Limits.** The paddock and the far trees are outside the sun's shadow area (blob-less: they cast no shadow). The water does not move. The sign text is only readable when zoomed in; from the default view it reads as a sign.
- **Verified.** `?shot=corner-day`, `corner-night`, `front-day`, `top-day`, `low-day` at 375x812: nothing floats, clips or shows a seam; the tree is found by `world.pick(..., ['tree'])`; no creature stood in the pond after 20 simulated seconds.

### Phoenix: the owner's pick

- On the choice card the owner picked **B, the firebird**, wrote "use all", and asked the wall to allow choosing all or some (recorded as wall feedback, accepted). So the firebird is now the Cinder Phoenix (`SPECS.phoenix`), the Ash Phoenix variant follows it, and the other two designs stay as species of their own: **Fire Chick** (`builder: chick`) and **Ember Rooster** (`builder: rooster`), with rows in `creatures.json`. The old ball-with-cones phoenix is deleted.
- The two new birds have Book text and reuse the phoenix portrait for now. How they are obtained (breeding recipes) is the gamification side's call; until then they show in `?gallery` only.
- Verified: `?gallery` shows twelve creatures, 600 to 1,452 triangles each.

### Item 7: camera polish

- **Double-tap the grass** to glide in on that spot (zoom 0.5); double-tap again to glide back to where the view was. Works with touch and mouse (it is built on the same tap detection). A double-tap on a plot, creature, barn or tree does what a tap does.
- **Limits.** The pan was already clamped to the field and the tilt to 14 to 78 degrees; with the closest zoom that keeps the camera 4.3 units above the ground at its lowest. A hard floor of 2.5 was added as a guard, and the hills were sized so that the camera is always above them (item 5). A stored view is clamped to the same limits when restored.
- **Haptic tick** (8 ms) when the view button changes the view, where the browser supports it.
- **The last view is remembered** (`localStorage` key `idle-ranch-view`, written when the app is hidden or closed, wrapped in try/catch, not used in `?demo` or `?shot`).
- **Verified** with synthetic taps in the preview: focus set the zoom to 0.5 and the second double-tap returned it to 0.85; forcing tilt 0 and zoom 0.01 gave tilt 14 degrees, zoom 0.45 and a camera height of 4.28; the view chosen with the button came back after a reload. Not verified on a real phone: the haptic tick (the preview blocks vibration).

### Item 6: visual QA and performance harness, final numbers

- The harness was built first (see "Review harness"): `?shot=<name>`, `?demo`, `?stats`, `?gallery`, and the dev-only `__ranch.snap`, `rec`, `bench`, `alloc`. Shots added along the way: `crops`, `orchard`, `front-night`.
- **Numbers.** Demo ranch (12 plots, 12 creatures), Corner view, 375x812 at 2x. Draw calls and triangles are from the frozen `?shot=corner-day` (exact, repeatable; the shadow pass is included at quality 2). Frame time is CPU time per frame on this PC over 200 frames, median of five runs (the "before" timings were single runs and noisy; treat them as rough). The frame budget at 30 fps is 33 ms.

| | Before the batch | After |
|---|---|---|
| Draw calls, quality 2 (shadows) | 277 | 177 |
| Draw calls, quality 1 and 0 (no shadows) | 167 | 143 |
| Triangles, quality 2 | 658,262 | 100,528 |
| Triangles, quality 1 and 0 | 498,190 | 71,464 |
| Textures on the GPU (quality 2 / 1) | 5 / 3 | 6 / 4 |
| Geometries on the GPU | 50 | 66 |
| CPU ms per frame, quality 2 / 1 / 0 | about 9 / 1 / 6 (single runs) | 1.4 / 1.0 / 1.1 |
| JS heap on the dev server | 22 to 34 MB | 38 to 57 MB |
| Script, gzipped (production build) | 175 KB | 195 KB |
| Precached for offline (production build) | 728 KB | 789 KB |

- **Reading them.** Everything is inside the budget: draw calls fell by a third even though the world, the tails and ears, the paddock and the ranch tree were added; triangles fell to a sixth. The script and precache grew because the gamification code and data were merged into this branch meanwhile; both are far below the 2 MB first-load limit. The heap figure moves with garbage collection and includes the dev server's unminified modules and the gamification code; it was not investigated further and should be re-measured on a production build on a phone.
- **Not measured.** GPU time and real phone frame rate. The owner rated smoothness 4 of 5 on their phone before the batch; the scene now asks less of the GPU than it did then.
- `npm test` and `npm run build` pass.

### Creature model upgrade (owner, in chat: "use the base model as inspiration and add detail, keep it clean, consider clipping issues, make it cute, make it whimsical")

- **Same creatures, more character.** Each species keeps its base shape and palette and gains a few deliberate details:
  - Moon Slime: a skirt of soft drips where it meets the ground, a small happy mouth with a tongue, a second glint, and its star now bobs on a little stalk.
  - Ember Drake: a striped tummy, nostrils, one tooth showing, rounded paddle wings with a pale patch of skin, toe pads, and a tail with two spikes and a spade tip.
  - Pearl Unicorn: a neck, a candy band on the horn, a forelock, a mane of three curls, white ears with pink insides, a longer curled tail and a gold star on each flank.
  - Cinder Phoenix, Fire Chick, Ember Rooster: a bib of chest feathers each; otherwise as the owner approved them.
  - The six variants follow automatically (same builders, their own palettes).
- **Clean outlines.** The outline used to be the same mesh pushed out along its normals; at sharp tips and edges (cone points, feather rims, box corners) that shell tore open and looked scratchy. The outline now has its own copy of each shape with welded corners and one averaged normal per corner, lengthened at sharp corners (`hull` in `toon.ts`). Horns, spikes, feathers, fences and plots all outline cleanly. Cones on creatures are closed again; only grass blades and flower stems use the open kind. Wings are outlined now, like tails.
- **Clipping.** (1) Grazing, yawning and stretching used to tilt the whole creature about its feet, which pushed the front or back feet about 15 cm into the ground. The body now tilts about hip height (`Spec.hip`) and the legs stay planted. (2) The tail lifts as a creature leans back to yawn, so the phoenix's long plumes no longer dip under the ground. (3) Slimes no longer tilt at all (they have no hips), they only squash. (4) Design rule for parts: moving parts start at the body's surface and point away from it, and flat parts are thin plates in the plane they swing in. A first try at three-panel bat wings and fin ears on the drake broke that (flat diamonds read as clutter from the side) and was replaced by the rounded paddle wing; the fin ears were dropped.
- **Check.** In `?gallery`, `__ranch.lowest(14)` plays the whole emote loop and reports the lowest point each creature reaches: 0.6 to 2.4 cm below the ground for the legged ones (the rim of a tilted leg), 4 to 5 cm for slimes (their flat base, by design). Nothing visible.
- **Cost.** 1,032 to 1,456 triangles per creature (budget 1,500; a new 80-triangle `ball` shape pays for rounder snouts and wings). Demo ranch, Corner view: 178 draw calls with shadows (177 before the upgrade), 144 without (143 before), 110,000 triangles (100,000 before).
- **Verified.** Close-ups of every species from the front and back, the twelve-creature gallery, `?shot=corner-day` at game size, and a 14.5 s video of the emote loop.
- **Limits.** Still placeholders made from primitives, not sculpted models. Details such as the tooth and nostrils only show close up (Book, gallery), not at the 50 px game size.

### Creature models, second round: silhouettes first (owner's verdict on the detail pass: rethink, "too busy", "get a good silhouette", "go from low poly to high poly without actually going high poly")

- **What went wrong.** The detail pass stuck features onto the same ball-shaped bodies, so it added noise without improving the shapes.
- **Sculpting kit** (`toon.ts`): `lathe` (a body of revolution from a smoothed profile: pear, egg, teardrop), `tube` (a round tube along a smooth curve with a radius at each stop: tails, necks, legs and horns that bend and taper), `plate` (a thin plate cut to a smoothed outline: wings with a real edge). Smooth outlines from few triangles, which is the "looks high poly, is not" the owner asked for.
- **Three silhouette options for the Ember Drake** are on the wall as a tick-box card (the owner wants to be able to tick one, some or all): A chibi (huge head, tiny body, curled tail), B storybook (pear body, arched neck, swept horns, bat wings, long curving tail), C gumdrop (one smooth egg with small features). All under 1,500 triangles. A fourth choice on the card is real sculpted models through the Blender model pipeline. `?gallery=dragon,drake_a,drake_b,drake_c`, and `&sil` shows black silhouettes only.
- **Nothing replaces the current models until the owner picks.** Known issue to fix on the pick: option B's tail dips about 10 cm under the ground when it yawns.

### World additions the owner ticked: seasons, more weather, butterflies and birds ("start the next pass of visual upgrades")

- **Seasons** (`src/scene/season.ts`), by the real calendar, northern half: spring has blossom on every tree, more wildflowers and petals on the breeze; summer is the look so far; autumn has golden trees, yellowed grass, fewer flowers and falling leaves; winter has snow on the ground, trees and hills, no wildflowers, and rain falls as snow. `?season=spring|summer|autumn|winter` previews one. It is decided once at start-up (colours are baked into the shared meshes), so a season change shows on the next visit. Today's date gives autumn.
- **More weather.** Windy spells come and go on their own (about four in ten, a few minutes each; rain always brings wind): grass and windmill speed up and leaves drift across. Morning mist: the fog closes in from about 4:30, thickest at 6, gone by 9. Nights have nearly twice the stars and a shooting star every 15 to 40 seconds. `?weather=wind` and `?weather=mist` force them.
- **Life.** Ten butterflies potter about by day (not in rain, not in winter), five birds circle high over the ranch in a loose V, and an owl sits on the back-left fence post at night, slowly looking from side to side.
- **Cost.** One instanced draw call each for leaves, butterflies and birds, only while showing; two for the owl at night; one for a shooting star while it lasts. Demo ranch, Corner view: 197 to 210 draw calls by day depending on season (178 before this pass; 277 before the whole batch). No allocation per frame.
- **Limits.** Butterflies and birds are one flat shape that flaps by stretching, fine at game size, not for close-ups. The stream does not freeze in winter. Seasons follow the northern calendar only. The ranch tree and the orchard keep their own colours in every season.
- **Verified.** `?shot=corner-day` in each season, `?shot=rain&season=winter` (snow), `?weather=mist`, `?shot=corner-night`, and a 10 s video of a windy autumn day.

## 2026-10-02: owner feedback on breeding, skill tree, and publishing

- **Breeding feedback (wall card, rejected):** "its too much in the menu and not in the game". Breeding will become an in-world interaction: tap one creature (a ring and a bounce), tap a second, the two walk to the barn, hearts, an egg appears by the door, it glows when ready, tap the barn to hatch and the new creature pops out. The Breed tab shrinks to a small status note. The scene side (select ring, walk-to, hearts, emerge) is requested from the 3D session; the logic in `src/game/breeding.ts` stays. The pair-picking sheet in `src/breeding-ui.ts` stays until the world version replaces it. Egg wait scored 3 of 5 (about right).
- **Rejected:** a hidden test switch for levels and coins. Not built.
- **Skill tree** (`src/game/skills.ts`, `src/content/skills.json`): 11 skills in three branches. Farming: Green Thumb (+10% yield), Quick Roots (6% shorter growth), Helpful Breeze (auto-harvest 2 s sooner), Gentle Touch (+10% tap bonus). Creatures: Warm Hearts (+10% income), Bigger Barn (+1 egg slot), Warm Nest (10% faster eggs), Open Paddock (+1 visible creature per kind). Cosy: Long Naps (+2 h offline cap), Daily Cheer (+20% gift), Good Plans (+10% goal coins). Rank cost is `base * 1.5^rank` reputation rounded up; ranks are capped, and floors keep growth time at 40% or more and the auto-harvest delay at 2 s or more. Skills will survive Retirement.
- **How effects reach the game:** crop maths takes an optional `Mods` object (yield, growth, auto-harvest delay, tap bonus; defaults are the plain game, so old call sites and tests are unchanged). `main.ts` computes the effects once per use from the bought skills and passes them to harvest, ripeness, income, offline cap, visible creatures, goal claims, the daily gift and the egg timer. The Skills tab (unlocks at ranch level 5) shows a compact list for now. The owner dislikes menu-only systems, so the plan is a real ranch tree in the field that grows with the ranks bought (`totalRanks`), asked of the 3D session as `world.setRanchTree(stage)`.
- **Verified in the browser:** the Skills sheet lists all skills with costs, buying Warm Hearts twice spent 3 reputation and raised the income from 294 to 353 per second. `npm test` covers costs, buying limits, effect floors, crop modifiers, goal, gift and egg multipliers.
- **Publishing:** the owner asked (wall note) to get it "functional and up on vercel with a link". The owner's other apps (mini-mixer, froggy-and-fairy, jannah and others) are Vercel projects built from GitHub repos. A private GitHub repo `Amenonuhoko/idle-ranch` was created and `main` pushed. Creating the Vercel project was blocked by the session's permission check (it was not accepted as requested), so it is waiting for an explicit yes in chat. Nothing else was published.

## 2026-10-02: breeding moved into the world

Done after the owner rejected the menu version. The 3D session supplied the scene pieces (`Walker.select`, `goTo`, `release`, `emerge`, `fx.hearts`, a gate in the back fence), merged from `3d-batch`.

- **Flow:** tap one creature (a ring appears, a toast says to tap another), tap a second; the pair is checked (you own both; two of a kind need two creatures; the barn has a free egg slot; Breed is unlocked at level 8). Both walk to the barn door (`goTo`, through the back gate), and on arrival the egg starts (`startPair`), the barn hops, hearts float up and the egg shows by the door. Tapping the same creature again cancels. A 60 s safety timer releases them if they never arrive.
- **Hatching:** the egg glows when ready (and a toast says so); tap the barn to hatch it. The Book gets the new species, and the hatchling walks out of the barn door (`emerge`) with the hatch burst. Tapping the barn with nothing ready says what it is waiting for.
- **Nothing is consumed or lost.** The egg is only created on arrival, so closing the app mid-walk just sends the creatures back to wandering.
- **The Breed tab** is now a small status note (how to breed, the egg and its timer, a Hatch button as a fallback). The pair-picking chips are gone.
- **Verified in the browser** by driving the frames (the preview pane is hidden, so the game loop is paused there): two taps, the pair walked to the barn, "An egg appeared in the barn!", an egg in state; with the egg ready a tap on the barn gave "Hatched: Sun Unicorn!" plus the discovery toast and an eleventh walker. `npm test` passes.

## 2026-10-02: reward feel (sound, vibration, confetti)

The owner approved in-world breeding and picked reward feel next.

- **Sound** (`src/audio.ts`): every sound is synthesised with WebAudio, so there are no audio files to download. Sound is **off until the player turns it on** (as chosen earlier), the audio context starts only from a tap (browser rule), and it suspends while the app is in the background. Fourteen small sounds: click, plant, harvest, coin, buy, level up (arpeggio), claim, sticker, discovery, heart, hatch, egg ready (a bell), error and the daily gift. Each creature species has its own pentatonic note, so tapping creatures plays little tunes (the earlier "species as notes" idea). No music.
- **Vibration** is a separate switch (default on, only where the device supports it): short buzzes on level-ups, claims, discoveries, hatching, an egg becoming ready. Stored with the sound switch in `localStorage` (`idle-ranch-settings`, wrapped in try/catch).
- **Controls:** one round button under the camera button (a speaker, accent coloured when sound is on) opens a small "Sound and feel" sheet with the two switches. No sliders and no music, as chosen.
- **Confetti** (CSS only, no images): a burst on level-up, a smaller one when a goal is claimed, a hatch, and the daily gift. The level-up fanfare now also shows what unlocked.
- **Verified in the browser at phone size:** claiming a finished goal gave the level-up fanfare with 50 confetti pieces, the sound button turned accent-coloured when switched on, the setting persisted. Actual audio output cannot be heard in the preview, so the sounds themselves are untested by ear: please judge them on the phone.

## 2026-10-02: the ranch tree carries the skills

Merged the 3D session's world expansion (hills, stream and bridge, a roped-off second paddock with an orchard, the ranch tree).

- The **ranch tree** stands in the back-left corner of the field. Tapping it wobbles it and opens the Skills sheet; the Skills tab opens the same sheet. The tree's growth stage comes from the total ranks bought (`treeStage`: stages at 1, 6, 14, 26 and 42 ranks, 0 = sapling to 5 = golden fruit; 51 ranks exist in total) and is set with `world.setRanchTree`. The skill list remains a compact sheet, but the thing you tap and watch grow is in the world, as the owner prefers.
- Verified in the browser: tapping the tree opened "Skills", and a save with 14 ranks showed the grown tree. `npm test` covers the stage thresholds.

## 2026-10-02: fixing "there is no sound to hear"

The owner rejected the reward-feel card with that note. Causes found and fixed: the master volume was far too low (0.16, and the confirmation click was tiny) so on a phone speaker it was near-silent; the speaker button was easy to miss and sound is off by default, so nothing told the player where to switch it on; and iPhones only open web audio after a sound has been played from a tap and often put it to sleep. Fixes: master volume 0.7 through a compressor, a clear two-note chime when sound is switched on (so you know it works), a silent sample played at start-up and a resume on every tap (iOS), a one-time tip after the first harvest ("tap the speaker button to turn sound on"), and the sheet now says whether sound is on and to check the iPhone ringer switch. Verified in the browser that switching sound on creates a running audio context that is advancing; loudness itself cannot be heard in the preview, so the owner needs to confirm on the phone.

## 2026-10-02: the finished 3D batch merged, two phoenix relatives made obtainable

- Merged `3d-batch` (the owner's phoenix pick, double-tap camera zoom with the remembered view, world expansion, regrouped 3D docs). The owner chose phoenix design B (the firebird) and wrote "use all", so the other two designs became species: Fire Chick and Ember Rooster.
- **Breeding recipes added:** phoenix + Mint Slime makes a Fire Chick; Ash Phoenix + dragon makes an Ember Rooster (second-generation recipes, so you need a bred creature first). Two phoenixes can now also produce a Fire Chick as a colour-variant style surprise (variants for phoenix: Ash Phoenix, Fire Chick). Both are bred-only producers (80 and 700 coins per second at one owned) hidden from the shop. They use the placeholder phoenix portrait in the Book until their own art is drawn.
- **Standing rule from the owner (wall):** choice cards use tick-boxes so one, some or all can be picked; I use multi questions for option picks from now on.

## 2026-10-02: sound review on the wall, speaker button moved

The owner answered the sound-check card with "i cant see the sound review button here". Two lessons: I had asked them to find a small button in the game to judge something they could not hear on the wall, and the speaker button sat in the right-hand stack where it is easy to miss. Fixes: `design/mockups/render_sfx.py` renders every game sound (14 effects and the four creature notes) to WAV files from the same recipe as `src/audio.ts` (keep the two in step), and a wall card now lets the owner play each one and keep or discard it; the speaker button moved into the top-left row next to Level and Goals. Sound review cards from now on carry the audio on the card.

## 2026-10-02: test fixes after the owner's phone test

- **Sheets keep their scroll** when they redraw (they redraw four times a second); opening a sheet still starts at the top. Cause of "skills jumps to the top".
- **Sleep goal** (owner picked "keep night-only", noting it did not work): it now counts seconds spent watching creatures sleep at night (`stats.sleepSeconds`, 20 s) instead of one count per calendar night, which could be used up before the goal appeared. Goal text says "At night, watch your creatures sleep for 20 seconds".
- **Breeding menu** (owner picked the full menu to choose parents, reversing the earlier in-world-only call): the Breed tab now has two rows of species chips (first and second parent), a hint line that only names an outcome the player has already discovered, and "Send them to the barn", which walks one creature of each kind to the barn like the in-world pairing. Tapping two creatures on the ranch still works.
- **iPhone "part of the screen went blank after the first planting"** is not reproduced yet; waiting for details from the owner.

## 2026-10-02: creatures walk naturally (AI pathing rewrite, branch ai-pathing)
The owner asked to "work on ai pathing, make them feel natural, get rid of all the unnatural movement, have it monitored for a while". Measured first (`scripts/walk-sim.ts` runs the real `Walker` headless and counts what looks wrong on screen), then rewrote the locomotion in `src/scene/walker.ts`. Poses, emotes, sleep and the `goTo` / `release` / `emerge` hooks are unchanged.
- **Walks the way it faces.** It turns at a capped rate (2.6 rad/s) and turns on the spot first when the target is behind it, so it never slides sideways or backwards. Speed eases in (1.1 m/s²) and out (1.8 m/s²) and slows on arrival; the legs follow the real speed, and step when it turns in place.
- **Ambles.** The next spot is 1.8 to 5.5 m away, mostly ahead, never on top of another creature or where one is heading, with a lazy meander; rests are 0.8 to 2.8 s (grazing 40%). The owner watched the first version (a quarter of the daytime walking) and picked "livelier": now about 60% of the daytime on a farm with few plots and about 37% on a full one, where they share a narrow strip (the old walker: 72% everywhere, never resting).
- **Pathing.** A straight line if there is room (32 cm from plots, the pond and the tree), otherwise A* on a 0.4 m grid with the corners pulled tight; the back fence only through its gate. Grazing a corner slides along the edge for that step. A plot bought under a creature makes it get up and walk to the nearest open ground.
- **Gives way.** It steps round anyone in its way (on the side with room, kept until passed), slows before touching, stops short of one standing on its spot, and gives up after 1.5 s to rest instead. A creature sent to the barn asks a wandering one in its way to step aside. Two creatures left on top of each other: one shuffles aside (angled off if a fence or plot is behind it). A plot bought on a creature's target makes it choose somewhere else.
- **Cost.** Room checks are cached on a 0.2 m grid, dropped only when a 1 m fingerprint of the field changes (a plot was bought). At most two path searches per frame across all creatures. In the real game the whole frame update went from 0.042 to 0.046 ms; headless, the worst frame stays under 2 ms with 16 creatures.
- **Known limit: some clipping in a crowd.** On a crowded farm a creature sent to the barn can stand partly inside another for a few seconds while it waits for it to step aside (in the busiest headless runs, 25 to 80 s per creature-hour; a pile of sleepers is not counted). Tried and dropped: squeezing past (pushed creatures into plot edges: sliding and sudden stops went up), and solid bodies that never overlap (they locked up: walking fell to about 10% of the time and stuck moments went up). The breeding flow's 60 s safety still ends a trip that cannot finish.
- **Measured** (real game, 11 game-minutes, 12 creatures, per creature-hour, old -> new): sideways slides 582 -> 0, snap turns 763 -> 0, sudden starts or stops 1274 -> 0, stuck 4.5 -> 0, overlapping frames 29342 -> 508. Headless soak: 16 one-hour runs (8, 11 with plots being bought, 2 and 5 plots; 12 to 20 creatures; 4 seeds). `npm test` runs a 5-minute crowded farm with plots being bought, `--strict`.

## 2026-10-03: a bug report menu, and a note for the modeler

- **Bug report menu** (owner: "add a bug report menu"). The speaker button's sheet is now **Settings**: the sound and vibration switches as before, then a Help row, **Report a bug**, and the app version at the bottom. The report sheet (`src/bugreport.ts`) has a text box for what happened, **Share** (the phone's share sheet, so the report can go to whoever gave you the game, in any app) and **Copy** (the clipboard; the only button where the browser cannot share, such as Firefox or desktop Linux). Every report carries, and shows under "What is attached" before sending: the app version and build time (`__APP_VERSION__` and `__BUILD_TIME__`, set by `define` in `vite.config.ts`), installed or in the browser, any test switches in the address, the browser's user agent, screen size and pixel ratio, the graphics renderer as the browser names it, the quality level, draw calls, triangles and frame time, the time and time zone, how long the app has been open, ranch level, coins, reputation, plots and what grows in them, creatures owned, eggs and skill ranks, the last six script errors of this visit (`watchErrors` listens from the first script onward), and the save as JSON.
- **No server.** The game is static files; a report travels as text in whatever app the player picks, so nothing leaves the phone unless the player sends it. A GitHub issue link was not used because the repo is private, so only the owner could open one.
- **Placement.** Both HUD rows are full at 360 px wide (a fifth button in the top-left row would run into the camera button), so the entry lives in Settings instead of having its own button; the speaker keeps its icon and its on/off colour.
- **Typing survives redraws.** Sheets redraw four times a second while open, but only when their markup changes; the report sheet's markup is fixed from the moment it opens (the attached facts are captured then), so a redraw never wipes the text box. The report itself is built fresh when Share or Copy is pressed, so it has the latest errors and numbers.
- **Verified** in headless Chromium at 375x812 on the production build with `?demo`: the Settings sheet shows the two switches, the Help row and "Idle Ranch 0.1.0, built ...". Text typed in the box was still there after 1.2 s of redraws. Copy put the full report on the clipboard (note, build, device, screen, graphics, time, ranch summary, a deliberately thrown test error, the save) with the toast "Copied. Paste it to whoever gave you the game." Share (a stand-in `navigator.share`) received the same report titled "Idle Ranch bug report", the toast said "Shared. Thank you!" and the sheet closed. The back button returns to Settings. `npm test` and `npm run build` pass. Not tested: the real share sheet and the phone keyboard over the sheet; please try both on the phone.
- **Note for the modeler** (owner, in chat: "add a note for models to be less Play-Doh looking"): recorded in `HANDOFF-3D.md` (section 2, Look) and in the model contract in `DESIGN.md` appendix J (source `design/tail.md`). The reading written there is mine, not the owner's words: firm silhouettes, a few crisp edges and planes where a form turns, features that are their own shapes and taper to a real point or edge, some surface variety instead of one even matte tone, still cute and round in proportion; a taste call goes to the wall as a side-by-side.

## 2026-10-03: the plot sheet kept refreshing

- **Report** (owner, in chat): "when a plant grows and you click the plot it keeps refreshing".
- **Cause.** An open sheet redraws four times a second so its numbers stay live. Any change rebuilt the whole sheet, and the new panel replayed its slide-up (40 px and a fade, 0.18 s). A growing plot's sheet shows its percentage, which changes at almost every redraw (a Daisy gains 1% every 0.2 s), so the panel kept jumping, and a press held across a redraw landed on a button that had just been thrown away and was lost. The barn's egg countdown (every second) and goal progress had the same flaw, less often.
- **Fix** (`src/ui/sheet.ts`). Opening a sheet still builds it new: it slides up, scrolled to the top. A redraw of the open sheet now patches the panel in place: every element with the same tag in the same place is kept, and only the text and attributes that changed are written. Nothing replays, the scroll position stays without the old save-and-restore, and the button under a finger is still the same button when the finger lifts.
- **Verified** in headless Chromium at 375x812 on the production build with `?demo`, on a growing Pumpkin plot over 3 s: the panel was rebuilt twice before the fix and never after, the percentage kept counting up, and presses held for 180 ms on Switch landed 2 of 4 times before and 4 of 4 after. A pass over every sheet passed: daily gift, the Settings switches, the bug report (typed text and the open "What is attached" survive redraws), Shop tabs and buying, the plot sheet, goals and claiming, level, Book tabs and a species page, Skills, the Barn, and a scrolled plot sheet on a short screen keeping its scroll while its percentage counted up. Not exercised: the Barn's parent chips (breeding unlocks at level 8, above the demo ranch). `npm test` and `npm run build` pass.
