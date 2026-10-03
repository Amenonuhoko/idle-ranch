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
