# STATE.md

Process version: 0.3.0
Lead: the "lead loop" session (branch claude/reverent-curran-22b001), since 2026-10-03
Current milestone: M000 Upgrade audit (not started)
Current step: structure landed on the Lead's branch, not pushed. Waiting for the owner's accept on the structure card.
On continue: read the structure card's answer on the wall (project idle-ranch). Accept: merge this branch into main, run `npm test` and `npm run build` on the scratch copy, push, then open M000 (write board/milestones/M000-upgrade-audit.md and brief two Researchers). Redo: apply the note, post a revised card with `revises`.
Open questions for Owner: wall card c_20261003153913_idle_ranch_accept_the_new_proj (accept the structure; push rule, to be recorded as D025)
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
