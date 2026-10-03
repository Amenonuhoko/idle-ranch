# M001 phone-run-and-rails
Kind: build
Goal: (1) Make the iPhone blank screen visible and recoverable, and get a rough graphics ceiling from the Pixel 9a (divided for the iPhone X). (2) Replace the bottom tab bar with hidden edge rails that look pretty.
Decisions: D026 rails, D027 readings, D031 phone.
Done criteria (testable):
- A `webglcontextlost` event is written into the bug report, shows a toast, and "Reload view" restores the scene. `npm test` passes; a scripted context loss on the scratch copy recovers.
- `?stats` readings (fps, draw calls, triangles, frame ms) taken on the Pixel 9a over adb are filed in research/phone/pixel9a.md with the divide-down used for the iPhone X (D031).
- Rails: look picked on a wall card before code. Left rail Ranch, Creatures, Breed; right rail Skills, Shop; a slim handle at rest; first tap opens both; both close after about 4 s idle; the wiring in src/main.ts:203-217 is unchanged in behaviour. The phone-sized preview shows no overlap with the HUD.
- Owner runs the build on the iPhone X (real-device rule) and reports it on the wall.
Public types introduced (WP0 skeleton): none
Work packages (one per Implementer):
- WP1 Context loss: handler, bug-report line, toast, reload view (src/scene/world.ts, src/ui).
- WP2 Pixel run: DONE 2026-10-03 (research/phone/pixel9a.md). Context loss recovers by itself on Android, so WP1 is a log and toast, not a fix.
- WP1 DONE 2026-10-03 (300e29a). WP3 DONE 2026-10-03 (5fa6e50, 5d77b46), awaiting iPhone X run.
- WP3 Rails: look B wooden signs (D034). Mockup: scratchpad rails/gen.py look B.
Out of scope: src/scene/walker.ts; the 3d-batch branch; raising any model budget; balance.
--- filled in by Lead at archive ---
Summary (10 lines max):
- WP1: the blank screen is made visible and recoverable (context-loss view with a reload button; it no longer closes another open sheet, M002).
- Pixel 9a readings filed in research/phone/pixel9a.md with the iPhone X divide-down (D031).
- WP3: the bottom tab bar is replaced by edge rails with wooden signs (D026, D034); the handle or a tap on empty ground opens them (D039, review PASS in M001/M001-D039-REVIEW.md).
- Owner's iPhone X run on the live build (bcaa455), 2026-10-03: passes, no blank screen reported. No ?stats numbers were sent.
- Not on a real iPhone yet: the empty-ground tap (it ships with this batch).
Gate: PASS, 2026-10-03 (owner's iPhone X run passes; tests and build green on scratch at 1938602).
