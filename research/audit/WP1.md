# WP1 Systems audit
## Question
How does the current build (main, 2026-10-03) compare with GAMEPLAY.md sections 1 to 11, system by system, and where do the numbers look wrong? Read-only; balance figures come from the JSON and from a greedy bot I ran in the scratchpad (auto-harvest only, no goals or taps, not in the repo). Every number marked (est) is an estimate, not a playtest.

## Findings
| System | Status | Evidence | Note |
|---|---|---|---|
| 1 Level + rep | Built, differs | progress.ts:5-7, achievements.ts:6, levels.json | Formula, cap 50, unlocks and plot cap match. Achievement XP is 25, spec says 50. Nothing unlocks after L15 (L11 to 50 give +1 rep only). |
| 2 Goals | Built, differs | goals.json, goals.ts:99-124 | 10 templates. Missing from spec: harvest one crop, own N of one creature, discover a creature (stat exists at goals.ts:93, no template). Rewards (90 s income, 1 rep, XP) match. |
| 3 Book | Built | book.ts, ui/book.ts:93-103 | 12 species. "Breeds with" shows partner names or "???" per partner, not "mystery until bred". No XP-plus-sparkle on a bought discovery (toast and XP only, progress-ui.ts:143-151). |
| 4 Guided start | Built | tutorial.ts:5-11 | 5 steps as spec; returning saves skip it. |
| 5 Stickers | Built, differs | achievements.json (30) | "Full Barn" sticker not present (Full Field is). |
| 6 Daily gift | Built, differs | daily.ts:11,23 | Streak softening and 5 min gift match. Day 7 is a flat cap: no "seed or sticker" after it. |
| 7 Skills | Built, differs | skills.json:2-13 | 11 skills, 51 ranks. Dropped: cheaper purchases, offline efficiency, bigger welcome-back gift. Added: bigger barn, warm nest, good plans. |
| 8 Breeding | Built, differs | breeding.ts:49-69, breeding.json | Slots, egg time (60 s x rarity) and offline hatching match. Extra: unrelated pair gives a baby of one parent 50/50 (breeding.ts:38). Parents are never consumed or paid for. |
| 9 Retirement + villages | Missing | types.ts:42-44 fields only | No logic or UI. Level 15 still advertises it (levels.json:4, progress-ui.ts:77,91). |
| 10 Seasons + weekly | Missing (visuals only) | scene/season.ts | No crop bonus, no weekly challenge. GAMEPLAY status rows 9 and 10 are blank. |
| 11 Reward feel | Built, differs | audio.ts, progress-ui.ts:95,241,256 | Sound off by default (audio.ts:9). Haptics on level-up, claim, hatch, discovery, gift. Harvest has none (no haptic call in main.ts harvestFx, 168-177). |

Not in the spec:
- Bug report menu (bugreport.ts) and a Settings sheet with sound and vibration toggles (main.ts:350-360).
- Orchard preview, not plantable (env.ts:254, plants.ts:81,178).
- 8 bred species and 8 recipes, including Fire Chick and Ember Rooster (breeding.json:35-44). Their art reuses the phoenix (KNOWN_ISSUES).
- Rose Slime, Moss Drake and Ash Phoenix are breedable now; spec 9 makes them village exclusives.
- Ranch tree in the field, barn tap and creature petting (main.ts:325-329, D013).
- Weather, wildlife and a day/night clock (D018).
- `?shot`, `?demo` and `?gallery` harnesses.

Balance red flags:
- **Breeding is free and unlimited.** hatch() adds a creature and keeps both parents (breeding.ts:61-69). Ember Rooster earns 700/s for one 120 s egg; Phoenix earns 240/s and costs 13000 x 1.12^n coins. Phoenix + Phoenix gives a free Phoenix every 120 s. With 3 barn slots and 4 hatch ranks (x0.6) that is 3 eggs per 72 s. The shop curve is bypassed from L9 (est: 25 roosters in under an hour).
- **Crops are a strict ladder.** Coins per second per plot are 0.27, 2.2, 16.7, 187.5. Seed paybacks are 19, 27, 42 and 43 s, and the seed is one-time (crops.ts:30-38 replants free). Once Sunflower is unlocked (L10) the other three are dominated.
- **Pacing (est, bot).** L5 at 10 min, L10 at 27 min, 5e6 lifetime at 30 min, L15 at 59 min. Income then is about 60k/s. 1e9 lifetime at 4.3 h.
- **XP walls the late game.** The only real XP source is harvests, capped at 12 plots x 0.375 = 4.5 XP/s. L20 takes about 2.6 h (est). L30 needs 688k XP, about 42 h. L50 needs 2.8e8 XP, about 2 years. Coins pile up with nothing to buy.
- **Retirement is reachable too early.** The L15 plus 5e6 gate is met in about 1 h (est). 1e8 (second retire) is about 25 min later at 60k/s (est). legacy = floor(sqrt(5)) = 2 points = +10% income.
- **Reputation can pay for all 51 ranks, slowly.** The total cost is 232 rep (sum of ceil(base x 1.5^r)). Income is 1 per level plus 1 per goal: L15 gives 14, L30 gives 29, so about 200 goals remain. At roughly one goal per 3 to 5 min (est) that is 10 to 17 h of play.
- Bred Mint Slime (0.5/s), Rose Slime (1), Moss Drake (3) and Frost Drake (4) earn less than the shop tiers. Their only value is the Book.

## Gaps and debt (most player-visible first)
1. The game dead-ends at about L15 (about 1 h, est), and the fanfare says "Unlocked: Retirement" for something that does not exist.
2. Breeding makes the shop irrelevant once a Phoenix or an Ash Phoenix is owned.
3. No seasonal or weekly reason to return (GAMEPLAY 10 is entirely missing).
4. Promised skills dropped (cheaper purchases, offline efficiency, welcome-back gift). The only offline lever left is the cap (game.json offlineEfficiency is fixed at 1).
5. Spec drift: achievement XP 25 vs 50, three goal templates missing, "Full Barn" sticker, harvest haptic, day-7 seed or sticker.
6. The Welcome-back "Collect" button (sheet.ts:212) pays nothing; coins were already credited in advance() (main.ts:311).
7. Docs: the GAMEPLAY status table is stale (rows 9 and 10 blank, no rows for the bug report or orchard).
8. Dead code: `barnSlots()` returns a fixed 1 (breeding.ts:22) and the save fields retired, legacy and villages are unused.
9. `npm test` (scripts/economy-test.ts) has no pacing or progression check, so none of the balance flags above would be caught.

## Three candidate improvements
- (rec) A: Retirement logic plus a village card in the Skills tab, no 3D (GAMEPLAY 9). Cost M. Risk: thresholds rest on my pacing estimates, so fold the data-only fixes from B in first.
- B: Balance pass on data only: make breeding cost something, give XP a second source, lower the bred incomes, with a pacing sim added to `npm test`. Cost S to M. Risk: changes a live feel with no playtest; the numbers are placeholders anyway.
- C: Seasonal crop bonus plus the weekly challenge (GAMEPLAY 10). Cost M. Risk: needs new save fields and a Monday reset; the owner already wants nothing locked behind a season.

## Open questions for the owner
- Should breeding cost anything? (a) a parent rest timer, (b) a coin or seed cost per egg, (c) leave it free and lower the bred incomes.
- Retirement first cut? (a) logic plus a card, (b) with 3D villages (needs the 3D session), (c) defer.
- What to do about the XP wall after L10? (a) add creature or passive XP, (b) cap levels near 30, (c) leave it.
- The dropped skills? (a) restore them, (b) delete them from the spec, (c) replace with new ones.
- Rose Slime, Moss Drake and Ash Phoenix: (a) keep them breedable, (b) lock them behind villages, (c) give the villages different exclusives.
- Daily gift after day 7? (a) a sticker, (b) bigger coins, (c) drop it from the spec.
