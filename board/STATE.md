# STATE.md

Process version: 0.3.0
Lead: the "lead loop" session (this fork, branch claude/vibrant-northcutt-0c5e4c), since 2026-10-03
Current milestone: M001 (A iPhone blank screen evidence and recovery + side rails). Not started: it needs its own decision round (rail mockups, Pixel run plan).
Current step: 3 DECIDE for M001. Rail look and dragon/phoenix silhouette cards posted 2026-10-03; Pixel 9a run (WP2) can start on the scratch copy meanwhile.
On continue: (1) done; (2) post the rail mockup card (wall-design-mockups skill, 3 looks, "make the rails pretty"); (3) post silhouette cards for the dragon line and the phoenix line (3 each); (4) hand inbox/MODELER-BRIEF.md to the modeler (model-pipeline project has no running session; ask the owner to start one or post it on the wall general channel); (5) read the Pixel 9a over adb (adb at %LOCALAPPDATA%\Android\Sdk\platform-tools, device 55271JEBF12195) for a rough estimate, divide for the iPhone X (D031). Local commits since a9bb67a are not pushed (D025: ask first, fetch and compare with origin before any push card).
Open questions for Owner: wall cards c_20261003160930_idle_ranch_rails_which_look_mo (rail look), c_20261003161107_idle_ranch_dragons_which_kind (dragon silhouette), c_20261003161107_idle_ranch_phoenixes_which_kin (phoenix silhouette)
Blocked: Pixel 9a run (M001 WP2): phone is locked (keyguard, UNTRUSTED). Owner must unlock it and keep the screen on, then re-run the Tester. Setup verified: scratch build green, vite preview on port 5190 plus adb reverse work; Chrome 154 on the phone. Facts for the run: ?stats overlay shows fps, q level, CPU ms, calls, triangles; ?demo seeds 12 plots; ?q=0|1|2 forces quality; loop capped at 30 fps; a built preview has no __ranch (read the overlay or hook requestAnimationFrame).
Last gated milestone: M000

## Peers (Implementers on their own branches; only the Lead merges into main)
- 3D session: branch `3d-batch`, worktree `.claude/worktrees/3d-batch`, port 5175. Owns `src/scene/*` visuals. One commit not on main: e017bed (sculpted creature set behind `?sculpt`).
- Pathing session: branch `ai-pathing`, merged into main at 2fc8ded. Do not edit `src/scene/walker.ts` until the owner says the walking is settled.
- Modeler: project model-pipeline (wall project idle-ranch-models). Brief in inbox/MODELER-BRIEF.md. No session running at 2026-10-03.

## The march (D030)
- Model track (F, D028): parallel from now. Dragon line, then phoenix line.
- M001 A + side rails (D026, D027, D031).
- M002 B balance pass with a pacing check in npm test.
- M003 OPTIMISATION round.
- Then C Retirement and villages (D029), D save safety, E weekly challenge.
