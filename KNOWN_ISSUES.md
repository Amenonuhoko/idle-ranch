# Known issues (open debt; audits start here)

## Bugs
- **iPhone: part of the screen went blank after the first planting.** Owner's phone test. Not reproduced in the phone-sized preview. Suspect: the WebGL canvas losing its context on iOS. Needs the iOS version and a screenshot, or a recovery step on `webglcontextlost`.
- **Crowd clipping.** On a crowded farm a creature sent to the barn can stand partly inside another for a few seconds (D020).
- **Storybook drake (option B) tail** dips about 10 cm under the ground when it yawns. Fix if that option is picked.

## Open owner questions (ask when the work is next)
- Real `.glb` models through the model pipeline: all 12 creatures, the four originals first, or crops and flowers first. No pick yet.
- Ember Drake silhouette: options A chibi, B storybook, C gumdrop are temporary species in `creatures.ts`. The 3D branch has a newer sculpted set behind `?sculpt` (commit e017bed, not on main).
- Making the live site public (it is behind the Vercel login).

## Not built
- Retirement and outside villages (GAMEPLAY 9). Weekly challenge and seasonal crop bonus (GAMEPLAY 10). Plantable orchard plots. Balance pass (every number is a placeholder).

## Not measured or not verified
- Frame rate and memory on a real phone after the 3D batch (owner rated smoothness 4 of 5 before it).
- Sounds by ear on the phone; the haptic tick on the camera button.
- A real Blender export through `npm test` and `?shot=corner-day`.

## Docs out of step
- `README.md`: the Hosting section still says Cloudflare, not connected (it is Vercel, D006); it says DECISIONS.md is newest first (it is oldest first); the file map misses the newer `src/game` files.
- `GAMEPLAY.md` status table: row 10 is empty although season visuals are built.
- `HANDOFF-LEADLOOP.md` says `ai-pathing` is not merged; main has the merge (2fc8ded), pushed 2026-10-03.
- Fire Chick and Ember Rooster reuse the phoenix portrait in the Book.

## Tooling
- The Vercel connection returned 403 in the last session; the owner needs to reconnect it before an agent can read deployments.
- `wrangler.jsonc` and the Cloudflare workflow are unused.
