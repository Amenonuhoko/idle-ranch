# M003 balance-fast-track
Kind: build
Goal: Pace the game to target B "week arc" (D044, research/balance/PACING.md section 4) and keep it there with a pacing check in `npm test`. Cozy rule stays: nothing is lost; offline keeps efficiency 1.0 and the 12 h cap.

Profiles (from research/balance/sim.ts): casual = 5 sessions of 5 min a day (07:30 10:30 13:00 17:30 21:00), light = 2 x 5 min, keen = 8 x 10 min. Times are wall time from first launch.

Done criteria (testable):
1. `src/content/pacing.json` holds the target rows below; `scripts/pacing-test.ts` reads it and every `src/content/*.json` with `readFileSync`, plain node, no new dependencies, seeded and deterministic, under 3 s.
2. Casual profile, each event inside its window (hours): L2 within 0 to 0.1 (first session still gives something); L5 within 2 to 24; first egg laid within 24 to 120; L10 within 24 to 72; all 12 plots owned within 72 to 144; sunflower planted within 96 to 192; L15 within 120 to 216; L20 within 600 to 1080.
3. Invariants, casual: no gap over 96 h between two new things (level-gated unlock, new crop, new creature, first egg of a species) until L15; at most 3 new things inside any 10 min of play after the first 15 min of play; bred creatures earn at most 60% of income at day 30.
4. Light reaches L15 within 2.5 x the wall time keen needs.
5. Goal `own_plots` never asks for more plots than the plot cap at that level (a check in the test over L1 to L50).
6. On fail the test prints the measured value and the window; on pass it prints one table of event times.
7. `npm test` and `npm run build` green; `src/scene/*` untouched; nothing added per frame.

Work packages (run in parallel, separate files):
- WP1 Tester: `scripts/pacing-test.ts` and `src/content/pacing.json` for criteria 1 to 6, built from research/balance/sim.ts (copy its loop; a `ponytail:` note that it copies `advance` from main.ts and that moving `advance` into src/game is the upgrade). Red is expected against today's numbers. Does not touch package.json or other content files.
- WP2 Implementer: retune `src/content/*.json` (not pacing.json) and, only where a number is hard-coded, move it into content JSON. Levers from PACING.md: crop and creature income, harvest/plot/discovery XP, unlock levels in levels.json spread over the first week, `eggSecondsPerRarity` (or a breeding cost), the own_plots goal growth. Measures with `node research/balance/sim.ts` against the windows above. Then adds `node scripts/pacing-test.ts` to the `test` script once WP1 lands.
- Reviewer after WP2. Lead: tests and build on scratch, the timeline table on one wall card.

Out of scope: Retirement (unbuilt; its legacy formula is noted in PACING.md 3.8), offline efficiency or cap changes, the light/keen tap tuning, moving `advance` out of main.ts, menu wording (M004).
--- filled in by Lead at archive ---
Summary (10 lines max):
- Target B week arc (D044), owner kept it and picked taps coin-only + goals carry the XP (D045).
- scripts/pacing-test.ts in npm test: 16 rows, casual/light/keen bots that do their goals, under 1.5 s.
- Casual: L2 first minute, L5 3 h, L10 and first egg 34 h, 12 plots 86 h, sunflower 144 h, L15 192 h, L20 610 h.
- Goals: XP = 0.0375 of the level need, targets grow per level with caps; no goal open over 48 h after L15.
- Unlocks spread over the week; eggs 2 h per rarity; producer growth 1.18; bred share 46% at day 30.
- Egg timers in hours; impossible saved plot goals dropped; goal XP shown with fmt.
- Four review passes (board/milestones/M003/M003-REVIEW.md); notes and proposals carried to inbox/PROPOSALS.md.
Gate: PASS, 2026-10-03 (owner kept the pacing on c_20261003200721; review pass 4 PASS with notes)
