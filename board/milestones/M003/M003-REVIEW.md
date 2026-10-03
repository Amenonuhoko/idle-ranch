# M003 review (Reviewer, 2026-10-03, diff ce34d2e..6600f1b)
Verdict: PASS with notes. pacing-test 14/14 ok in 974 ms; src/scene untouched; nothing per frame.
1. economy-test.ts:218 change still meaningful; goals.ts:53 empty pool would crash, cannot happen with 10 templates.
2. book.ts/achievements.ts XP from levels.json: same behaviour, save shape unchanged.
3. pacing-test.ts:75,82 copy plot XP 10*n and buy XP 2*k from progress-ui.ts:223-224 (drift risk; move to the levels.json xp block later).
4. Criteria tested as written; a "new thing" is counted once per subject.
5. Light vs keen L15 1.02x: playing more barely speeds levels; XP is wall-clock. Owner question.
6. Egg timers read "359:59 left" (breeding-ui.ts mmss). Fixed in WP3.
7. Fractional crop XP never shows as text; a tap is worth about 0.03% of the L10 bar.
8. plant_crops goal counts crop swaps: late it asks to downgrade crops. Carried to a balance follow-up.
9. Old saves: nothing removed; L9 owners see the phoenix row locked with its count hidden (views.ts:24); L8-9 lose the Barn sheet until L10; 1.18 growth makes the next price jump; impossible saved own_plots goals stay stuck (fixed in WP3).
10. Rooster income and other goal targets retuned: content JSON, in scope.

# Second pass (diff 91f0fd0..834aa7d): FAIL, one blocker
1. BLOCKER: the bot has no flower rule (pacing-test.ts:76-91); all-pumpkin plots stall harvest_flower goals, and creature goals grow 1.4x/level against 1.18x prices, so slots sit dead 36-126 h. That, not play time, makes keen (216 h) slower than light (180 h). Fix: flower rule + guard plantBest on -1; criterion 4b keen L15 <= light L15; retune (goalShareOfLevel about 0.08, re-measure).
2. MAJOR: goal targets grow exponentially after 12 plots stop throughput (about L12): own_creatures 794, harvest_fruit 8867 open at day 45; goals 12% of XP at L15 in sim.ts. Fix: optional `max` per goal template in targetFor (goals.ts:33), about the L13 target; stop own_creatures inflating to 1.4x owned (goals.ts:58).
3. MINOR: progress-ui.ts:118 prints raw goal XP (1,794 at L20, 14.6M at L50): use fmt.
4. Note: bot night/fruit/replant rules match the app; plant_crops can still downgrade a crop.

# Third pass (diff 834aa7d..545a77a): FAIL, one blocker
Keen 146 h vs light 228 h to L15 (fixed); goals 41% of XP at L15.
1. BLOCKER: welcome_creatures max 60 stays open 658-912 h after L15 (late game adds 2-3 creatures a day). Max about 10; add a check: no goal open over 48 h after L15 (casual).
2. MAJOR: own_creatures = owned + 10 takes a median 82 h after L15. Step about 3-5.
3. MAJOR: watch_night grows to 1500 s (25 min screen-on at night). Max about 300.
4. MINOR: tap_harvest max 400 and plant_crops max 100 (17 min of swapping, forces downgrades) too high.
5. MINOR: goals.ts:16 comment says caps sit near L13; most do not.
6. OK: old saves safe, no NaN or loop; fmt fix correct; bot flower rule correct.
7. Note to PROPOSALS: by day 30 a casual player holds about 3 days of income with nothing worth buying.

# Fourth pass (22f7105..a674a1f): PASS with notes
1. Third-pass findings 1-5 fixed; longest goal open after L15 38 h (limit 48); medians 28.5 h or less.
2. welcome_creatures counts creaturesTotal (buy and hatch); old open welcome goals complete once, harmless. A future sell/retire must not lower `owned` under an open goal. growth 1.4 is dead (max = n0).
3. MINOR: L20 (610 h) sits 10 h over its 600 h floor; goalShareOfLevel 0.04 or sunflower XP +10% fails it. Fails safe (too fast). Retune to about 0.036 or widen the floor at the next balance touch.
4. Goals 40% vs crops 37% of XP at L15: largest, but only just.
5. To PROPOSALS: watch_night cannot finish for players who never open after 20:30 and goals cannot be rerolled; plant_crops is near-free XP and can ask for downgrades.
