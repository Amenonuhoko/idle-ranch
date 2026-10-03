# Brief for the modeler (model-pipeline session), 2026-10-03

From: the Idle Ranch Lead. Owner decision: D028 (wall card c_20261003155550_idle_ranch_your_three_directio).
Reads with: `C:\Users\Scy\Documents\Projects\model-pipeline\HANDOFF-idle-ranch-creatures.md` (2026-10-02, still valid: contract, palettes, taste, references).

## What the owner asked, in their words
- "dragons should look like dragons and phoenixes should look like phoenixes"
- "run models concurrently since it takes a while"
- "add documents to the process to improve the graphical pipeline and make a mental model of my preferences"

## Order of work
1. Dragon line: Ember Drake, Frost Drake, Moss Drake. Phoenix line: Cinder Phoenix, Ash Phoenix, Fire Chick, Ember Rooster. Unicorns and slimes later.
2. One silhouette pick per line on the wall (3 options each, project `idle-ranch-models`) before any modelling. Review each model in the wall's 3D viewer. Message the Lead once per accepted file.
3. Deliver to `assets/<name>/6_export/<id>.glb`. The Lead copies it to `public/models/` and runs `scripts/check-models.ts`.

## Contract (unchanged unless the Lead says so)
D002: +Y up, facing +Z, feet at the origin, nodes `leg_*`, `wing_*`, `tail`, `ear_*` with pivots at the joints, no textures, vertex or flat colours, 1,500 triangles per creature (the game adds toon shading and an outline). The Lead will raise the budget only from a Pixel 9a reading (D027); do not assume more yet. Ask for the new number before using it.

## Documents to add to the pipeline (the owner's request)
Put these in the model-pipeline repo, in the owner's words where they gave them:
- `docs/PREFERENCES.md`: a mental model of what the owner likes and rejects. Seed it from the handoff ("too busy", "ball with cones is too AI generated", strong silhouette first, Animal Crossing and Monster Rancher feel) and from every wall verdict on a model. Update it after each review, with the card id as the source.
- `docs/GRAPHICS-PIPELINE.md`: how a creature goes from brief to game (kit, stages, gates, export, game check), the triangle and node budgets, what failed before and why, and the checks a model must pass before it reaches the wall.
- A short "silhouette first" checklist: what makes a dragon read as a dragon at 64 px, a phoenix as a phoenix (plume count, neck, wings, crest), taken from the three reference PNGs.

## Not in scope
Nothing in the idle-ranch `src/` tree. The `3d-batch` branch and `src/scene/walker.ts` are not touched.

## Silhouette picks (2026-10-03)
- Dragons (D032): owner picked A storybook and wrote "use all". Ember Drake = A (four legs, big bat wing, arched neck, swept horns, spade tail). Frost Drake = B (eastern serpent, long S body, mane, antlers, whiskers, four small legs). Moss Drake = C (wyvern, two legs, wings as arms, long neck, barbed tail). Mapping of B and C is the Lead's default; the owner can swap it at review. Reference drawings: the Approval Wall card c_20261003161107_idle_ranch_dragons_which_kind.
- Phoenixes (D033): owner picked A firebird and said A and C are the phoenix line. Cinder and Ash Phoenix = A (slim body, long neck, swept crest, three trailing plumes). Fire Chick and Ember Rooster = C (chibi flame bird, round body, flame crest, flame tail tongues). A/C split is the Lead's default. Silhouette B (rising wings, fanned tail) is NOT a phoenix: the owner wants it as the start of a new tree of floating squids. Do not model it yet; a card for it comes later. Keep B in docs/PREFERENCES.md as liked.
