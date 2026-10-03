# Pixel 9a reading (2026-10-03, Tester, M001 WP2)
Device: Pixel 9a, Tensor G4, Android 17, Chrome 154. WebGL 2.0, ANGLE (ARM, Mali-G715, OpenGL ES 3.2). Viewport 411x809 CSS px, DPR 2.625 (game caps at 2, so q2 renders 2x). Build: scratch a9bb67a, `npm run build` + `vite preview`, over adb reverse. URL `?stats&demo`. Thermal status 0, soc 54.2 C at the end.

| Metric | Run A (60 s) | Run B (60 s, fresh load) |
|---|---|---|
| fps (game cap 30) | 30.0 | 30.0 |
| frame interval mean / p95 / max | 33.3 / 36.2 / 44.2 ms | 33.3 / 36.9 / 45.6 ms |
| frames over 45 ms | 0 of 1982 | 1 of 1980 |
| CPU ms per frame (overlay) | 5.2 to 9.4 | 5.6 to 9.7 |
| draw calls | 157 to 200 | 174 to 194 |
| triangles | 95k to 109k | 97k to 108k |
| quality level | q2 throughout | q2 throughout |
| textures / geometries / heap | 6 / 93 / 9.5 MB | same |

Findings
- The Pixel holds the 30 fps cap at q2 with no step-down and no throttle over about 2 minutes. This proves 30 fps is held, not the real maximum: the cap hides headroom, and `ms` is CPU time only (GPU time not measured).
- Context-loss test (`WEBGL_lose_context`, loss 1.5 s then restore): `webglcontextlost` and `webglcontextrestored` fired, drawing resumed within 4 s (about 195 calls, 108k tris, 30 fps), geometries 93 to 83. three.js's own handler restored it with no game code. Not seen on screen (screenshot corrupted), so "not blank" is inferred. Synthetic: a real iOS Safari kill under memory pressure may differ.
- So the blank screen on the iPhone is NOT explained by a missing handler alone. Remaining suspects (WP2): first-planting shader compile stall, quality-ladder recompile, iOS memory pressure or compositing.

For the iPhone X (not measured)
- A11 GPU is much weaker than the Mali-G715 and DPR is 3 (cap 2). Treat the Pixel as an upper bound. Working estimate until a real iPhone X reading exists: budget at one quarter of the Pixel's draw calls and triangles (about 50 calls, 25k tris at q2). This is a guess, labelled as such.
- Method: Node WebSocket over CDP (adb forward 9222), draw-call hook via Page.addScriptToEvaluateOnNewDocument, overlay read every 5 s. A built preview has no `__ranch`; use the overlay or a rAF hook.
