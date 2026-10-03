# Known issues (open debt; audits start here)

## Bugs
- **iPhone: part of the screen went blank after the first planting.** Owner's phone test. Not reproduced in the phone-sized preview. Suspect: the WebGL canvas losing its context on iOS. Owner phone: iPhone 10 (iPhone X), Safari, what stayed visible unknown (D031). No `webglcontextlost` handler (M001 adds log, toast, Reload view). Other suspects: first-planting shader compile stall, quality-ladder recompile.
- **Crowd clipping.** On a crowded farm a creature sent to the barn can stand partly inside another for a few seconds (D020).
- **Storybook drake (option B) tail** dips about 10 cm under the ground when it yawns. Fix if that option is picked.
- **Import then a blocked reload.** After a save code loads, saving is paused until the page reloads; if the reload is blocked or slow, later play is not saved and no message shows. The imported ranch is safe; a reload fixes it (M002 review note 2).
- **Import while storage is failing** can write the replaced-ranch key and then fail on the main key. The main save is untouched (M002 review note 4).

## Open owner questions (ask when the work is next)
- Models (D028): dragon line and phoenix line first as real `.glb`; one silhouette pick per line on the wall before modelling. Brief: inbox/MODELER-BRIEF.md. The 3D branch's sculpted set behind `?sculpt` (e017bed, not on main) is code-built and stays a fallback.
- Endgame (D029): endless tiers chosen; Retirement as the refresh mechanism and the balance pass are confirmed on their own milestone cards.
- Side rails (D026): mockups on the wall before code.
- Making the live site public (it is behind the Vercel login).

## Not built
- Retirement and outside villages (GAMEPLAY 9). Weekly challenge and seasonal crop bonus (GAMEPLAY 10). Plantable orchard plots. Balance pass (every number is a placeholder).
- No screen to bring back a ranch replaced by a save code; the replaced ranches are kept on the device under `idle-ranch-save-replaced` keys (M002 out of scope).
- Save: two tabs can overwrite each other; saved fields are not type-checked.

## Not measured or not verified
- Frame rate and memory on a real phone after the 3D batch (owner rated smoothness 4 of 5 before it). A Pixel 9a is connected over adb (D027) but is much stronger than the owner's iPhone X (D031).
- Sounds by ear on the phone; the haptic tick on the camera button.
- A real Blender export through `npm test` and `?shot=corner-day`.
- Save code on a real iPhone (paste, clipboard, whether Safari grants persistent storage); the failed-write toast in a browser; the context-loss fix against a real context loss (M002).

## Docs out of step
- `README.md`: the Hosting section still says Cloudflare, not connected (it is Vercel, D006); it says DECISIONS.md is newest first (it is oldest first); the file map misses the newer `src/game` files.
- `GAMEPLAY.md` status table: row 10 is empty although season visuals are built.
- `HANDOFF-LEADLOOP.md` says `ai-pathing` is not merged; main has the merge (2fc8ded), pushed 2026-10-03.
- Fire Chick and Ember Rooster reuse the phoenix portrait in the Book.

## Tooling
- The Vercel connection returned 403 in the last session; the owner needs to reconnect it before an agent can read deployments.
- `wrangler.jsonc` and the Cloudflare workflow are unused.
