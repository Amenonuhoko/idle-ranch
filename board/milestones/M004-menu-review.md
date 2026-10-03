# M004 menu-review
Kind: build
Goal: Every menu reads well at phone size and does what it says (D043). The owner pins what to change on wall card c_20261003201229; those pins become the fix list.

Done criteria (testable):
1. Every pin and comment on c_20261003201229 is fixed, or answered on the wall with a reason it is not.
2. Ranch overview Plots row never reads more owned than exist ("12 of 9 owned" in ?demo, D042).
3. The locked Sunflower row in the Plot sheet shows its picture, not a broken image.
4. Welcome back: not captured. Investigation (code trace): the test, not the game; the running tab's own save (pagehide, hide, 10 s autosave, main.ts:465-488) overwrote the edited timestamp. Offline gain and the sheet run at main.ts:441. Render it with the fixes if a pin touches it.
5. Each changed menu re-rendered at 375 x 812 on scratch; `npm test` and `npm run build` green; Reviewer after the last WP.

Renders: design/mockups/out/m004-*.jpg (gitignored), level 12 test ranch made by editing the save on the scratch dev server.

Owner's notes on c_20261003201229 (2026-10-03), verbatim:
- Ranch overview: "more style dont be drab"
- Shop, Land: "bring it to life"
- Shop, Creatures: "update the art for the creatures and make the buttons more fun to press" (pin on the Moon Slime icon)
- Book: "update creature icons"
- Creature page: "make it a 3d model and give it fun facts add the lore give the creature a reason to exist make it kinda funny kinda strange"
- Barn: "this needs a big big upgrade make this menu very fun"
- Plot: "icons fun buttons make the maths of it fun too"
- Daily gift: "give it some fanfare"
- "okay for now": Skills, Level, Goals, Settings, Report a bug, The view stopped.

Plan: one this-or-that round (game-ui-lexicon process: research gameuidatabase, two directions per concept rendered in our game) covering shop, collection/creature page, breeding, daily reward, creature icons, plus a lore tone pick; then WPs per menu.

Directions (D046, card c_20261003203233): Barn matchmaker machine menu; Shop chunky catalogue with a talking merchant; Codex page = journal page with a 3D turntable, lore, fun facts; Daily gift box reveal with a 7-day row; creature icons rendered from the 3D models; lore in the merchant's voice. Mockups: design/mockups/out/m004dir/*_menu.png, icons_3d.png, lore_merchant.png.

Work packages (sequential in the Lead worktree; one Implementer each; Lead renders each at 375 x 812 on scratch):
- WP1 Writer: lore + 3 fun facts per creature in the merchant's voice, drafted to design/mockups/out/m004-lore.md; owner taste card before it goes into src/content.
- WP2 Portraits: render creature icons from the 3D models once per species (one-time render on the existing renderer, cached; plus N turntable frames for the Codex page), no second WebGL context, nothing per frame. Replaces the 2D icons in Shop, Book, Barn.
- WP3 Barn matchmaker machine (breeding-ui.ts), per barn_menu.png.
- WP4 Shop catalogue + merchant quips + 3D-press buttons + coin burst; Land tab brought to life.
- WP5 Codex page journal (turntable frames from WP2, lore and facts from WP1).
- WP6 Daily gift box reveal + 7-day row; Ranch overview and Plot in the same style (icons, fun buttons, "maths made fun"); D042 Plots-row fix; broken Sunflower picture fix.
- Reviewer after WP6; then the before/after card and the batch push card (M003 + M004).

Out of scope: new menus or features, balance numbers (M003), 3D (src/scene).
--- filled in by Lead at archive ---
Summary (10 lines max):
- Owner review round on every menu (c_20261003201229), then one direction round (D046, c_20261003203233) and the lore (c_20261003203745).
- Creature pictures rendered from the 3D models on the game renderer (src/scene/portraits.ts), cached, SVG fallback.
- Barn matchmaker machine; Shop catalogue with Barnaby and press buttons; Codex journal with turntable, lore, 3 facts, quip.
- Daily gift box reveal and 7-day row; Ranch overview and Plot restyled; Plots row and Sunflower picture fixed.
- Review PASS with notes, five fixes in WP7 (board/milestones/M004/M004-REVIEW.md).
- Owner kept every menu and Barnaby's lines on c_20261003212102.
Gate: PASS, 2026-10-03 (owner kept all on c_20261003212102; review PASS with notes)
