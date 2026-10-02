# Decisions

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
