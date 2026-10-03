# M001 review
Verdict: PASS (Reviewer sub-agent, read-only, diff a9bb67a..bbcd9a7: index.html, src/bugreport.ts, src/main.ts; 2026-10-03)
Lead's check: `npm test` (0 tsc errors, ends OK) and `npm run build` green on the scratch copy at bbcd9a7.

Done criteria:
1. Context loss: met in code. `webglcontextlost` writes a line into the bug report, saves, toasts and opens a sheet with "Reload view" (save, then `location.reload()`); `webglcontextrestored` notes, toasts and closes the sheet. No per-frame work added. A scripted loss on the scratch copy was not re-run by the Reviewer.
2. Pixel 9a readings: met (research/phone/pixel9a.md). The iPhone X figure is a labelled guess, not measured.
3. Rails: met in code. Left rail Ranch, Creatures, Breed; right rail Skills, Shop; slim handle; a handle tap opens both; one 4 s timer closes them. Old tab wiring untouched. Overlap with the HUD at 375 px not checked in a render (by arithmetic it holds).
4. Owner's iPhone X run: pending.

Blocking issues: none.

Non-blocking notes:
1. src/bugreport.ts:94-100: the loss sheet replaces any sheet the player has open (a half-typed bug report, Welcome back), and the restore handler (line 106) closes whatever sheet is open. Cheap fix: only close if the sheet still shows the loss view.
2. D026 says "first tap on the field"; the build opens the rails only from the handle (main.ts:228). Confirm with the owner whether a field tap should open them.
3. Accessibility: the 4 s auto-close is short for screen-reader and keyboard users; a focused sign loses focus when the signs hide; `aria-controls="tabs"` points at the nav that contains the handle.
4. `color-mix()` (5 uses, all older than M001) is dropped on iOS 16.1 and older: pills and chips go transparent there. Matters if the iPhone X is on 16.0 or 16.1.
5. No automated test covers the loss handler or the rails; `npm test` has no browser layer. A headless-browser check needs a new dependency: ask the owner first.

Scope: clean. Nothing under src/scene changed (walker.ts untouched); per-frame loops still plain `for`; no generated output tracked; tap targets at least 44 px; safe-area insets on both rails and handles.

Not verified: real iPhone X Safari behaviour (whether iOS fires `restored`, notch and home-bar rendering, the left handle against Safari's back-swipe); rail and HUD overlap in a real render; whether the blank screen is a context loss at all (shader compile and memory remain suspects); the wood look (owner's call).
