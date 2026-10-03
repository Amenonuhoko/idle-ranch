# STATE.md

Process version: 0.3.0
Lead: the Opus session on branch claude/funny-diffie-b86860 (worktree .claude/worktrees/funny-diffie-b86860). Owner 2026-10-03: asked for a handoff to Opus (inbox/HANDOFF-OPUS.md), then "continue here" in this session, and confirmed in chat: "yes opus lead". The Fable session (claude/reverent-curran-22b001, last head 84ac0d5) stands down; one Lead at a time.
Current milestone: M004 menu review (D043, D046), built and reviewed; waiting on the owner. M003 balance closed (Gate PASS, not pushed).
Current step: M004 WP1-WP7 done (portraits from 3D, Barn machine, Codex journal + Barnaby lore, Daily gift box, Shop catalogue, Ranch/Plot restyle, review fixes) at 3aae05e; npm test and build green on scratch at 3aae05e; review PASS with notes (board/milestones/M004/M004-REVIEW.md). Before/after card c_20261003212102 on the wall. Renders: design/mockups/out/m004after/ via headless Edge helper scratch/public/m004shot.html (untracked, scratch only; the browser pane went too narrow to screenshot).
On continue: (1) Read answers on c_20261003212102; fix what the owner names, re-render, re-card. (2) When kept: archive M004, one batch push card (M003 + M004) and chat "push it", then push main (D040). (3) M005 optimisation round. (4) Ask the owner to start a modeler session (inbox/MODELER-BRIEF.md). Parallel agents: commit by path; the Lead switches worktrees only when no agent runs (memory subagent-worktrees-sequential).
Open questions for Owner: c_20261003212102 (keep each new menu? Barnaby greetings). Pending from the owner: one save code copied on the phone.
Blocked: Vercel connector 403 (cannot read deployments); the owner must reconnect it.
Last gated milestone: M003 (balance fast track)

## Peers (Implementers on their own branches; only the Lead merges into main)
- 3D session: branch `3d-batch`, worktree `.claude/worktrees/3d-batch`, port 5175. Owns `src/scene/*` visuals. One commit not on main: e017bed (sculpted creature set behind `?sculpt`).
- Pathing session: branch `ai-pathing`, merged into main at 2fc8ded. Do not edit `src/scene/walker.ts` until the owner says the walking is settled.
- Modeler: project model-pipeline (wall project idle-ranch-models). Brief in inbox/MODELER-BRIEF.md. No session running at 2026-10-03.

## The march (D030)
- Model track (F, D028): parallel from now. Dragon line, then phoenix line.
- M001 A + side rails (D026, D027, D031).
- M002 save survival (D036, pulled forward from D).
- M003 B balance pass, fast-tracked, with a pacing check in npm test (D041, D044).
- M004 menu review (D043).
- M005 OPTIMISATION round.
- Then C Retirement and villages (D029), E weekly challenge.
