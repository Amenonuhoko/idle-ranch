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

Work packages: from the owner's pins (filled in after the card is answered).

Out of scope: new menus or features, balance numbers (M003), 3D (src/scene).
--- filled in by Lead at archive ---
Summary (10 lines max):
Gate:
