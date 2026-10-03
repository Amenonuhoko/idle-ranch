# WP2 Phone readiness and debt
## Question
What in the current build is most likely to go wrong on a real iPhone, and what debt should be paid before new features? (Read-only audit of the checkout at .claude/worktrees/reverent-curran-22b001; nothing run, built or changed, so no dist/ output was inspected. walker.ts not reviewed.)

## Findings: Blank screen suspects (ranked)
KNOWN_ISSUES.md:4 says the bug is "part of the screen", reproduced only on the owner's iPhone. If the HUD and tab bar stayed and only the 3D area went blank, that fits a dead canvas, because the HUD is plain DOM (index.html:169-183). Ask the owner (see the open questions).

| # | Suspect | Likelihood | Evidence | Confirm on phone |
|---|---|---|---|---|
| 1 | WebGL context lost, with no app-level recovery or logging | high (best fit for the symptom; the trigger "first planting" is unexplained) | The app registers no webglcontextlost/restored handler (grep of src finds none). Renderer: `antialias:true, powerPreference:'low-power'`, DPR up to 2, world.ts:57-59. three r0.186.1 does handle it internally: it calls preventDefault and skips render while lost (three.module.js:17150-17165, :17683), and re-inits only if the browser fires `restored`. If iOS never fires it, the canvas stays blank until reload. The bug report records no loss: its "Errors this visit" only hears window errors (bugreport.ts:30-36). | After a blank, Settings > Report a bug > Copy; check "Graphics" and "quality". Better: add a temporary `webglcontextlost` toast. |
| 2 | First planting is the first moment two never-compiled shader programs are needed (instanced toon, and the instanced shadow-depth program). `plants.visible=false` until a crop exists (plants.ts:135), so before then neither is used; at planting `castShadow=true` (plants.ts:136) joins the shadow pass, and plot soil has a per-plot `toon.clone()` (plants.ts:121). three compiles synchronously inside `renderer.render` (world.ts:117). A long stall on a weak GPU can hit the iOS GPU watchdog and cause suspect 1. | med | plants.ts:120,135-136,159; main.ts:198 (planting path: `plant()`, `prog.planted()`, `plantFx`) | Open `?demo` on the phone (main.ts:44): it shows 12 planted plots at once with no planting step. If `?demo` blanks too, it is the instanced path; if only a real planting blanks, look at DOM/sheet. |
| 3 | Quality ladder recompiles every material at once when it drops a level | med (triggers only when the phone already struggles) | `setLevel` runs `scene.traverse(... m.needsUpdate = true)` and `place()` (world.ts:99-107), which resizes and clears the canvas. | `?stats` shows `q0/q1/q2`; try `?q=0` and `?q=1` to see whether the blank follows the level. |
| 4 | An exception inside the frame tick: no try/catch, so the canvas freezes on a stale frame (not a blank) | low-med | world.ts:112-118 and main.ts:396-416; `geoOf` indexes `PLANTS[id][stage]()` (plants.ts:97). All 4 crop ids exist in PLANTS today. A throw is captured by watchErrors. | The bug report's "Errors this visit" section. |
| 5 | iOS Safari CSS and compositing. Composited sheet animation over the canvas (index.html:36-38); an infinite `nudge` transform animation on `#goalsChip.ready` (index.html:78-79), which likely appears when the first goal completes at planting (progress-ui.ts:222 `checkGoals`; not verified). `color-mix()` needs iOS 16.2 or later (index.html:20, 66, 75 and others): on older iOS the pills lose their backgrounds. `100dvh` needs iOS 15.4 or later (index.html:15). | low-med | as listed; the resize path `ResizeObserver -> place()` also fires when Safari's toolbar collapses (world.ts:88-95) | Ask for the iOS version; compare Safari tab vs installed app. |
| 6 | GPU memory pressure on an older iPhone. Estimate (my arithmetic, not measured): MSAA 4x on a 960x1700 canvas is roughly 50 MB, plus a 1024x1024 shadow map (world.ts:71). Texture and geometry counts are small and mostly shared (soil materials are cloned per plot, at most 12). | low-med | world.ts:57-71; the `info()` readout exists (world.ts:170, `?stats`) but has never been read on a phone (KNOWN_ISSUES.md:17) | `?stats` after planting: look at tex/geo counts and fps. |

### Guards (all confirmed in code)
- 30 fps cap: `if (now - last < 33) return` (world.ts:121). The margin is thin (33 vs a 33.3 ms frame at 60 Hz); a skipped frame becomes a 50 ms frame, which counts as "slow".
- Pixel ratio: `min(devicePixelRatio, 2)` (world.ts:58); level 0 uses 1 (world.ts:104). Visible creatures are capped at 3 per kind plus skills (main.ts:33, 112).
- Pause when hidden: world.ts:131 cancels rAF; audio suspends (audio.ts:100); main.ts:437-438 saves on hide/pagehide.
- Quality ladder: a frame over 45 ms adds 1, a good frame subtracts 2, and above 90 steps down one level (world.ts:122-124). Level 2 has shadows, level 1 has none, level 0 uses DPR 1 (world.ts:99-105). Gaps: it never goes back up (no level+1 anywhere), and it restarts at level 2 on every launch (world.ts:98), so a slow phone repeats the descent and the recompile each time. D003 says "no quality setting", which matches.
- Per-frame allocation (small, GC-only): `fxs()` builds a new Effects object (skills.ts:43-45) 2 to 3 times per frame (main.ts:299, 408); `hourNow()` makes a `Date` every frame (main.ts:64-69, 401); `onPlot` builds an `Array.from` per call (plants.ts:11-12) and is used by the creature `blocked` callback (main.ts:98; walker caching not reviewed); the open sheet rebuilds its HTML 4x per second (main.ts:414, sheet.ts:44-49). fx.ts uses pre-allocated temps (fx.ts:20). Nobody has measured it on the phone; `__ranch.alloc` is dev-only (debug.ts).

### PWA
- vite.config.ts:36-50: `registerType:'autoUpdate'`, standalone, portrait; precache globs `js,css,html,svg,png,json,webmanifest,glb`. A future `.glb` will be precached and workbox skips files over 2 MiB by default (not verified).
- Update path: there is no `virtual:pwa-register` import and no `serviceWorker` call in src (grep), so the plugin's auto-injected register script is used. With autoUpdate the new worker activates itself but the open page is not reloaded. So a deploy reaches an installed PWA only on the next launch after the worker has downloaded: the first launch after a deploy can still run old code. Not verified in a build.
- Vercel login (D006) may break manifest and `sw.js` fetches from the installed app (protected deployments often return 401 to credential-less requests). Plausible, not verified, so ask the owner.
- iOS details: `apple-touch-icon` points at the 192 px icon (index.html:8; iOS wants 180); the 512 px icon is `purpose:'any maskable'` in one entry (vite.config.ts:44); there is no `apple-mobile-web-app-capable` meta (grep), so older iOS may not run standalone; viewport has `viewport-fit=cover` and safe-area insets are used (index.html:5, 11, 24, 37).
- Audio unlock is right: the context is created in a tap, a silent buffer plays, and it resumes on pointerdown (audio.ts:19-34, 98). Sound is off by default.
- Haptics: `navigator.vibrate` is not implemented on iOS Safari (from memory, not re-verified), so the vibration switch and the "haptic tick" in KNOWN_ISSUES.md:18 cannot work on an iPhone.
- Docs and CI still say Cloudflare (README.md Hosting, .github/workflows/check.yml:3, wrangler.jsonc).

### Tests
`npm test` (package.json:11) runs tsc, scripts/economy-test.ts (economy, crops, progress, goals, book, breeding, skills, achievements, daily, tutorial, `parseSave`: lines 68-70, 228, 235), check-models.ts (vacuous now: no .glb files) and walk-sim.ts (headless walker simulation). Not covered, most valuable first:
1. Anything that renders: no browser or WebKit smoke test, so nothing proves "canvas non-blank after planting". A `?demo` screenshot pixel check would have caught class 2.
2. PWA output: CI runs `npm run build` but nothing checks the manifest, the precache list or update behaviour.
3. Save robustness and wiring in main.ts: no test of corrupt-but-valid JSON with wrong types, quota failure, two tabs or the sheet's `patch` redraw.

### Save (src/game/save.ts)
- Corrupt JSON: falls back to a fresh game silently (save.ts:14-22), and the next autosave (every 10 s, main.ts:415) overwrites the bad blob, so it is unrecoverable and there is no backup key.
- Valid JSON with wrong field types passes `mergeDefaults` unchecked (save.ts:7-11, 17), which could crash later.
- Quota or blocked storage: swallowed with no message (save.ts:29); the player keeps playing and loses progress on the next restart.
- Two tabs: no `storage` event listener (grep); last writer wins, and a stale tab's saves on hide/pagehide (main.ts:437-438) can overwrite newer progress.
- No export, import or backup anywhere (grep). No `navigator.storage.persist()`. Safari tabs (not installed apps) cap script-written storage at 7 days without use (WebKit ITP; from memory, not re-verified).

## Gaps and debt (ranked)
1. No evidence trail for the blank: context loss is invisible (not logged in the bug report).
2. Save has no backup, export or user-visible failure; one bad write loses everything.
3. Ladder never recovers and restarts at level 2 every launch; the recompile on step-down is a stall.
4. No rendering or PWA test; "works on iPhone" has no automatic check.
5. Update path is passive; protected Vercel deployment may break installs (not verified).
6. Vibration cannot work on iPhone; docs and CI text are stale (Cloudflare).
7. Small per-frame allocations (fxs, Date, onPlot); measure before changing.

## Three candidate improvements
1. (rec) Evidence and recovery for the blank: log `webglcontextlost`/`restored` into the bug report's error list and a toast, and on loss without restore after a few seconds offer a "Reload view" button (re-create the renderer or reload the page; the save is already written). Cost S. Risk: low; it shows what happened but does not prevent it. It also unblocks suspects 1 to 3.
2. Save safety: keep the previous save under a second key, show a toast when a write fails, request persistent storage, and add Settings > Copy save / Paste save. Cost M. Risk: low; touches save.ts and the settings sheet, with an edge case where an old tab overwrites a newer one.
3. Warm up the shaders and make the ladder gentler: pre-compile the instanced plant programs at startup (render one hidden planted plot once) and persist the quality level for the session. Cost M. Risk: med; it changes the render path and may hide the real cause if suspect 1 is the actual one.

## Open questions for the owner
- Which iPhone and iOS version, and Safari tab or home-screen app? Options: tell me both numbers / open Settings > Report a bug on the phone and copy it here / not sure.
- When it blanked, what was still visible (top bar, bottom tabs)? Options: only the 3D field was blank / the whole screen was blank / a strip or corner was blank (which one).
- Please try `?demo` and `?stats` on the phone (add them to the address). Options: `?demo` also blanks / only a real planting blanks / neither blanks; and tell me the fps and "tex/geo" numbers shown.
- Do you want an Export/Import save button in Settings? Options: copy/paste text / a downloaded file / not now.
- Should the Vercel site go public so the installed app can update and cache reliably (D006)? Options: public now / keep login for now / use another host.
