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
