# STATE.md

Process version: 0.3.0
Lead: the Opus session on branch claude/funny-diffie-b86860 (worktree .claude/worktrees/funny-diffie-b86860). Owner 2026-10-03: asked for a handoff to Opus (inbox/HANDOFF-OPUS.md), then "continue here" in this session, and confirmed in chat: "yes opus lead". The Fable session (claude/reverent-curran-22b001, last head 84ac0d5) stands down; one Lead at a time.
Current milestone: M003 menu review (D043), not opened yet: render every menu at 375 x 812, one wall round for the owner's notes, then fixes. M001 and M002 archived.
Current step: D042 Ranch sign built (8a4422f: Ranch glides the camera home and opens a Ranch overview); tests and build green on scratch; rendered. Fault found: the Plots row reads "12 of 9 owned" in ?demo (plotCap is the level cap, not owned); fix it inside M003. Not reviewed yet. Balance research done (c3eb044, research/balance/PACING.md + sim.ts, runs with plain node): everything unlocks in about 5 min of play, XP not price is the clock, breeding is free and 89-99% of income, offline is 98% of earnings, own_plots goal unreachable from L16. Recommended target B "week arc". Use it for M004.
On continue: (1) Open M003 menu review: list every sheet (Ranch overview, Shop, Book and species page, Breed/barn, Skills, Level, Goals, Plot, Settings with Save and Report a bug, Daily gift, Welcome back, The view stopped), render each at 375 x 812 on scratch (?demo pops a Daily gift first: close it), post them on the wall with a comment box per menu (owner taste), then brief fixes. Fold in the D042 Plots wording fix and its review. (2) M004 balance pass from research/balance/PACING.md. (3) M005 optimisation round. (4) Model track: ask the owner to start a modeler session (inbox/MODELER-BRIEF.md). Pushes: one per finished milestone (D040), wall yes plus chat "push it".
Open questions for Owner: none on the wall. Pending from the owner: the iPhone X run, one save code copied on the phone.
Blocked: Vercel connector 403 (cannot read deployments); the owner must reconnect it.
Last gated milestone: M001 (and M002)

## Peers (Implementers on their own branches; only the Lead merges into main)
- 3D session: branch `3d-batch`, worktree `.claude/worktrees/3d-batch`, port 5175. Owns `src/scene/*` visuals. One commit not on main: e017bed (sculpted creature set behind `?sculpt`).
- Pathing session: branch `ai-pathing`, merged into main at 2fc8ded. Do not edit `src/scene/walker.ts` until the owner says the walking is settled.
- Modeler: project model-pipeline (wall project idle-ranch-models). Brief in inbox/MODELER-BRIEF.md. No session running at 2026-10-03.

## The march (D030)
- Model track (F, D028): parallel from now. Dragon line, then phoenix line.
- M001 A + side rails (D026, D027, D031).
- M002 save survival (D036, pulled forward from D).
- M003 menu review (D043).
- M004 B balance pass with a pacing check in npm test (D041).
- M005 OPTIMISATION round.
- Then C Retirement and villages (D029), E weekly challenge.
