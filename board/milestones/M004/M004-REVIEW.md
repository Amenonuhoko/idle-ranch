# M004 review (08f7a8b..a62224a): PASS with notes
Holds: portraits on the game renderer, one per frame, target disposed, state restored; WebGL2 + readRenderTargetPixelsAsync and :has fine on iOS 16; 4 Hz patching keeps animations single-run, one turntable timer that stops; buy/plot/breed/daily/Book behaviour intact; Plots row and Sunflower picture fixed; stylesheets scoped.
1. minor book.ts:51 turntable spins under reduced motion: frame 0, drag only. (WP7)
2. minor portraits.ts:99-104,120 failed shot cached forever: delete on reject. (WP7)
3. minor perf portraits.ts:28-35 vs world.ts:66 studio scene compiles new shader variants on first open (no fog): match fog or compileAsync warm-up. (WP7)
4. minor breeding-ui.ts:145-158 seat/unseat during the 520 ms lever; close only if the Barn is still open. (WP7)
5. minor book.css:74 Codex back button 36 px: make it 44. (WP7)
6-9 notes: blob URLs never revoked (fine at 12 species); stats overlay counts portrait renders; dead CSS .prod .chip .streak .collect.pair in index.html; emoji icons differ per platform (check on iPhone).
