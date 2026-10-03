# M000 upgrade audit: summary (2026-10-03)

Sources: WP1.md (systems against GAMEPLAY.md), WP2.md (phone readiness and debt). Both are read-only audits by Researchers. Their statements are claims until a Tester or a scratch run confirms them. Lead's spot-check: no `webglcontextlost` handler in src (confirmed by grep); `navigator.vibrate` is the only haptic call (confirmed); the Welcome-back Collect button is at sheet.ts:67, not :212 as WP1 says.

## Where the build stands
- 9 of 11 systems in GAMEPLAY.md are built. Missing: Retirement and villages (9), weekly challenge and seasonal crop bonus (10).
- Small drift from the spec in 6 systems (achievement XP 25 not 50, three goal templates, three skills swapped, no day-7 gift extra, no harvest haptic, "Full Barn" sticker). Detail in WP1.

## Gaps and debt, most player-visible first
1. **iPhone blank screen.** Top suspect: the WebGL context is lost and never restored, and nothing logs it. The first planting is also the first time two shader programs compile, which can stall a weak GPU. No evidence trail exists (WP2 suspects 1 to 3).
2. **The game dead-ends at about level 15, about 1 hour in (estimate).** The fanfare says "Unlocked: Retirement" and nothing is there.
3. **Breeding is free and unlimited, so it bypasses the shop** from level 9 (a free Phoenix every 120 s; Ember Rooster 700 coins per second per egg).
4. **XP wall.** Harvests are the only real XP source: level 20 about 2.6 h, level 30 about 42 h, level 50 about 2 years (estimates). Sunflower dominates the other crops once unlocked.
5. **Save can be lost silently:** corrupt data falls back to a fresh game and is overwritten in 10 s; a failed write shows nothing; no backup or export. This breaks "nothing is ever lost" (D023).
6. **No rendering test.** Nothing in `npm test` proves the canvas draws after a planting. No pacing check either.
7. **Installed app and updates.** A deploy reaches an installed app one launch late; the Vercel login may block the app's update fetches (not verified). Vibration cannot work on an iPhone (not re-verified).
8. Quality ladder never climbs back and restarts at the top on every launch.
9. Stale docs: README and CI still say Cloudflare; GAMEPLAY status table.

## Candidate milestones (cost, risk)
- **A. iPhone blank screen: evidence and recovery.** Log context loss into the bug report, show a toast, offer "Reload view"; then a run on the owner's iPhone with `?demo` and `?stats`. Cost S. Risk low. Does not prevent the cause, it shows it.
- **B. Balance pass, data only, with a pacing check in `npm test`.** Breeding cost, a second XP source, bred incomes, crop ladder. Cost S to M. Risk: changes feel without a playtest.
- **C. Retirement and villages, first cut** (logic plus a card, 3D villages later). Cost M. Risk: thresholds rest on B's numbers, so B should come first.
- **D. Save safety.** Backup key, a message when a write fails, copy and paste the save in Settings. Cost M. Risk low.
- **E. Weekly challenge and seasonal crop bonus.** Cost M.
- **F. Real creature models** through the model pipeline. Needs the owner's pick of which first.

## Lead's recommended order
A, B, then the optimisation round (every third milestone), then C, D, E, F. A first because the owner cannot play past it on the phone; B before C because Retirement's thresholds depend on the numbers.

## Open questions
- Now (they order the march or feed A): the order; what was still visible when the screen blanked; which iPhone, iOS version, Safari tab or home-screen app.
- Later, each at its own milestone: breeding cost, XP wall, dropped skills, village exclusives, day-7 gift (B and C); export format (D); making the site public (when the installed app's updates are tested); which models first (F).
