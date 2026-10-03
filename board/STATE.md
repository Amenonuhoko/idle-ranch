# STATE.md

Process version: 0.3.0
Lead: the "lead loop" session (branch claude/reverent-curran-22b001), since 2026-10-03
Current milestone: M000 Upgrade audit (not started)
Current step: structure accepted by the owner (card c_20261003153913). Push is on hold: local main and origin/main have diverged (origin has 6669b2a and 2a4b671, the bug report menu and the sheet fix; local has the unpushed walking merge). A trial merge of both plus this branch is on branch lead/trial-merge (7ea1c90), tests and build green.
On continue: read the answer on wall card c_20261003154328_idle_ranch_the_push_is_not_doc. A: add this branch's newer commits to lead/trial-merge, re-run npm test and npm run build on the scratch copy, fast-forward main to it, push, check the live site, open M000. B: cherry-pick the structure commits onto origin/main on a new branch and push that to main; leave local main alone. C: push nothing, open M000 locally.
Open questions for Owner: wall card c_20261003154328_idle_ranch_the_push_is_not_doc (what to push to main)
Blocked: nothing
Last gated milestone: none

## Peers (Implementers on their own branches; only the Lead merges into main)
- 3D session: branch `3d-batch`, worktree `.claude/worktrees/3d-batch`, port 5175. Owns `src/scene/*` visuals. One commit not on main: e017bed (sculpted creature set behind `?sculpt`).
- Pathing session: branch `ai-pathing`, merged into main at 2fc8ded. Do not edit `src/scene/walker.ts` until the owner says the walking is settled.

## The march (each milestone gets its own decision round first; the M000 answers set the order)
- M000 Upgrade audit: Researchers audit the build against GAMEPLAY.md and docs/DESIGN.md. No code. Output: gaps, debt, three candidate improvements, one batched question card.
- M001 candidate: the iPhone blank-screen bug, with a run on the owner's iPhone.
- M002 candidate: the models decision, or Retirement and villages.
- M003 OPTIMISATION round.
- Later candidates: weekly challenge, balance pass.
