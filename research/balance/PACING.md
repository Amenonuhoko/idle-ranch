# Pacing research for M003 balance pass (2026-10-03)

Method: `research/balance/sim.ts` runs the real `src/game/*` logic and `src/content/*.json` (node 24 strips types: `node research/balance/sim.ts --sessions 5 --min 5 --days 60`, 0.7 s per 30 days). The simulated player buys by shortest payback, taps every ripe plot at once, claims goals and the daily gift, spends rep, breeds the best recipe. Baseline "casual" = 5 sessions a day of 5 min (07:30 10:30 13:00 17:30 21:00), offline otherwise. It is a perfect player: a human is slower early, not later.

## 1. How the economy works today
- Start: 80 coins, 1 Moon Slime, no plots (game.json). Coins come from creatures (continuous) and crops (per harvest).
- Creatures: cost `baseCost*1.12^owned` (economy.ts:30), income `owned*baseIncome*2^milestones` with doublings at 25/50/100/200/400/800 owned (economy.ts:27,48). Base payback is about 50 s for all four shop creatures (10/0.2, 110/2, 1200/22, 13000/240).
- Crops: a plot replants itself; rate `yield/(growSec+10 s)` (crops.ts:88-90). Seed is a one-off price to replace the crop. Plot price `50*1.5^n` (crops.ts:86). Tap pays x1.25 and skips the 10 s wait (crops.ts:78,112). Payback of each crop incl. plot is also about 50 s.
- Bred creatures: not for sale, hatched free in the barn, one egg at a time, `60 s * rarity` (breeding.ts:255,282; rarity 1 to 3). Same income model as bought ones, baseIncome up to 700/s (producers.json).
- XP: level n to n+1 costs `40*1.35^(n-1)` (progress.ts:144), cap 50. Sources: harvest `crop.xp` (2/6/20/60), plot bought 10 x plots owned, creature bought 2, discovery 25, sticker 25, goal 8+2L (progress-ui.ts:223,224; book.ts:14; achievements.ts:5). Rep +1 per level and per goal; all 11 skills cost about 232 rep (skills.ts:320).
- Unlock gates (levels.json): crops L1/3/6/10, shop creatures L1/2/5/9, plots 4 at L1 then +1 per level (12 at L9), Book L2, Skills L5, Breeding L8, Retirement L15 (not built).
- Offline (main.ts:325-332): gap over 5 s counts as offline; creatures and every plot pay at efficiency 1.0, capped at 12 h (+2 h per Long Naps rank, max 24 h). Offline harvests also pay XP. Daily gift and goals pay 300 s and 90 s of current income (daily.ts:12, goals.ts:17).
- Already tested (`scripts/economy-test.ts`): maths of one formula at a time on hand-made fixtures. Nothing reads src/content or checks time-to-anything.

## 2. Measured timeline, casual player (5 x 5 min a day)
Wall time from first launch, play time = minutes in session.
| Event | Wall | Play |
|---|---|---|
| first plot / drake and L5 / pumpkin (L6) | 0.8 / 1.4 / 2.8 min | same |
| unicorn / 8 plots and first egg (L8) / phoenix (L9) | 3.0 / 3.5 / 4.4 min | same |
| L10 sunflower, 12 plots, L15, Retirement eligible (5e6 coins) | 3.0 h | 5 min (L10 to L19 land in one welcome-back) |
| all 8 bred creatures hatched | 10 h | 17 min |
| L20 / L25 / L26 | 5.5 h / 10 h / 13.5 h | 10 / 15 / 20 min |
| L30 / L35 / L40 / L45 | 1.6 d / 6.6 d / 29 d / 128 d | 45 min / 2.8 h / 12 h / 53 h |
| L48 (day 365; L50 about 1.5 years by the formula) | | |
Income: end of day 1 L26, 1.6e5 coins/s, 4e9 lifetime. Day 30: 1.5e7/s, 1e13 lifetime. Day 365: 3.7e8/s, 5.8e15 lifetime.
First hour of continuous play: L15 and Retirement eligibility at 21 min, all 12 creatures discovered at 18.5 min, L18 at 60 min.
**Rush:** every shop item, all 4 crops and 12 plots unlock inside 5 min of play; ten levels (L10 to L19) in one return after 3 h away. **Dead zone:** nothing at all unlocks after L15 (Retirement button does not exist yet); L36 to L40 takes 22 days, each level 2 to 10 days.

## 3. Where it breaks (numbers)
1. **Prices barely matter, XP is the clock.** Dividing every income by 50 moved L20 only from 5.5 h to 13.5 h. Reinvestment at 50 s payback overshoots any price; only XP and unlock levels gate. Crop XP x0.1 puts L30 at 14 d instead of 1.6 d.
2. **Early levels are free.** The first 10 levels need about 1.6k XP; plots (780 total), 12 discoveries (300) and stickers come in minutes. Even crop XP x0.0005 with income /30 gives L10 at 13.5 h wall (20 min play).
3. **Harvest XP is unbounded offline.** 12 sunflowers give about 5.7 XP/s, so about 4.7e5 XP per day with no one tapping (measured: 1.4e7 XP by day 30); XP is time, not effort. Level time then grows 1.35x per level (log of time).
4. **Breeding bypasses the shop.** Bred share of income: 4% day 1, 89% day 14, 99% day 30; without breeding day 30 income is 4.5e5/s against 1.5e7/s (x34). It is free, grows with sessions (14 roosters a day at 5 sessions; 1191 roosters by day 30 at 8 x 10 min; 1 session a day gives 80 by day 30).
5. **Shop dies after day 2.** Bought-creature income is flat from day 7 (4.1e5/s) to day 30 (5.1e5/s): at about 150 each, 1.12^n costs make everything unaffordable-in-value. Slime and drake give 0.1% and 1% of bought income at day 365 (1.2e3 and 1.1e4 of 1.3e6). Daisy (0.27/s) and strawberry are replaced within 3 min. Crops are 3.6e3/s against 1.6e5/s at day 1 (2%): plots and tapping stop mattering after minute 10 (tap off: L25 not L26, 14% less lifetime at day 1, same at day 30).
6. **Offline is 98% of earnings** (5 x 5 min). With 12 h cap and efficiency 1.0, one session a day loses half of every 24 h; 5 sessions a day loses none. The cap discards time, which clashes with D023 (nothing is lost) if read strictly.
7. **Goal bugs seen:** `own_plots` target is 13 from L16 (goals.json: 2+0.7(L-1)) but the cap is 12, so that goal can never finish; the sim claimed only 11 goals in a year because 3 slots stuck (`watch_night` also needs a real night).
8. **Retirement as specified explodes.** GAMEPLAY 9: threshold 5e6 is met at minute 5; legacy `floor(sqrt(life/1e6))` x5% is x27 income at day 7 (lifetime 2.8e11), x165 at day 30. Unbuilt, but its numbers must be set with this pass.
9. **Display:** no overflow in a year (5.8e15; fmt handles to 1e36, format.ts:1). Doubles lose integer precision at 9e15, harmless at these gain sizes.
10. Dead data: bred producers carry `baseCost 1e6` and are never bought; xpForLevel (progress.ts:144) and the offline cap rules are in code, not JSON.

## 4. Pacing targets (casual player, 5 x 5 min a day)
All three keep L1 to L9 content inside the first session or two, as today; they differ in when the tier unlock arrives. Measured rows are from `--incx 30` (income /30) plus crop XP scaled; others are estimates.
| Target | L10 | L15 / Retire | L20 | What it means for numbers |
|---|---|---|---|---|
| A. Weekend (about 2 days) | 13 h, 20 min play (measured, crop XP x0.01) | 2 d (measured) | 7 d (measured) | smallest edit: crop XP /100, creature and crop income /30, breeding capped. Still a rush for L1 to L10 |
| B. Week (rec) | 13.5 h measured, day 2 if L1 to L9 XP is trimmed | day 6 (measured at crop XP x0.002) | 35 d (measured) | crop XP /500 and incomes /30, unlock levels spread (sunflower and phoenix later than L9/L10), plot XP and discovery XP trimmed so L1 to L10 takes about 2 days, breeding gets a cost or longer egg |
| C. Month | about day 5 (estimate) | day 20 (measured at x0.0005) | beyond 60 d (L17 at day 60, measured) | as B with a flatter level curve; roughly 1 new thing a day for 30 days |
**Recommend B.** One new crop, creature or feature per day for the first week fits 5-minute visits and gives Retirement a real arrival date; the owner's Monster Rancher taste is served by the breeding unlocks landing on days 3 to 5 instead of minute 4. C is more content than exists today (4 crops, 4 shop creatures, 8 bred) and risks dead days.

## 5. Spec: pacing check in `npm test`
- File `scripts/pacing-test.ts` (add to the `test` chain after economy-test), reads `src/content/*.json` with `readFileSync`, plain node, no dependencies. Target table `src/content/pacing.json` (data beside the numbers it judges; the Owner can edit it).
- Needs one code change first: pull `advance` (main.ts:325), the purchase policy and the per-step actions into `src/game/` (for example `sim.ts`) so the test and the app share one `advance`; today `research/balance/sim.ts` copies it and could drift.
- Simulates the casual profile for 30 days in 1 s session steps and 60 s offline (about 0.5 s); then light (2 x 5 min) and keen (8 x 10 min) for 14 days each. Total under 2 s. Deterministic (seeded rand).
- `pacing.json` rows: `{id, kind:level|crop|producer|plot|feature|species, at, minHours, maxHours, profile}` in wall hours for casual. Assert each time in its window; for target B examples: L5 within 4 to 24 h, L10 within 1 to 3 d, L15 within 5 to 9 d, sunflower planted within 4 to 8 d, 12 plots within 3 to 6 d.
- Invariants (fail with the measured number): no gap over 4 d between two "new things" until L15; at most 3 new things within any 10 min of play after the first 15 min; bred share of income at day 30 at most 60%; offline share of lifetime at most 95%; lifetime at day 365 below 1e30 (display); light profile reaches L15 within 2.5x of keen; casual with taps off within 20% of taps on (taps worth something or openly not).
- Output prints one table of times so the Lead can paste it into the review.

## Not measured
Real-human speed and tap accuracy (sim taps perfectly, human first 10 min will be slower), `watch_night` and `plant_crops` goals (sim cannot progress them), skill priority (a different order changes late numbers by tens of percent), Retirement itself (not built; section 3 item 8 is formula only), L50 time (extrapolated from the XP formula, 562 days at 5.7 XP/s), seasons and weekly challenge (not built).
