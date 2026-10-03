# Proposals (out of scope ideas, one line each, Lead triages at archive)

## Floating squids: a new creature tree (owner, 2026-10-03, D033)
From the phoenix silhouette card: silhouette B (rising wings, fanned tail) becomes "a new tree of floating squids". Needs a card: how many creatures, tiers, how they breed, floating look (bob, no legs), which habitat. Not in M001. Model after the dragon and phoenix batches.

## From M001 WP3 (Implementer, 2026-10-03)
- Restyle the bottom sheets, buttons and toasts to the wooden-sign look (D034 says each restyle gets its own card).
- Add the wood tones to design/tokens.json (single colour source) once the look is confirmed on the iPhone; today they are CSS variables in index.html.
- The camera framing may still leave room for the old 78px bottom bar; check whether the field can use that space now.

## From M003 WP4 (Implementer, 2026-10-03)
- Pacing bot (scripts/pacing-test.ts) cannot progress watch_night (sleepSeconds) or plant_crops once plots hold their best crop, nor harvest_fruit on all-flower plots: all 3 goal slots stall from 5.5 h to 130 h. Teach the bot those goals (Tester) and retune goal XP against it; `node research/balance/sim.ts --allgoals 1` is the what-if. Real players can also get stuck on plant_crops/harvest_fruit (no swap).
- 2026-10-03 (M003 review): late-game coin sink. By day 30 a casual player holds about 3 days of income (7.8e10) with nothing worth buying. Needs something to spend on (Retirement, villages, decorations).
- 2026-10-03 (M003 review): goals cannot be rerolled; watch_night never finishes for a player who never opens after 20:30, and plant_crops is near-free XP that can ask for crop downgrades. Options: a free daily reroll, or drop watch_night/plant_crops from the pool after L15.
