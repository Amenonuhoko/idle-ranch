# STATE.md

Process version: 0.3.0
Lead: the Fable lead-loop session (branch claude/reverent-curran-22b001). Owner rule 2026-10-03: the Lead always stays in this session; the fork (claude/vibrant-northcutt-0c5e4c) led from 15:55 to 16:44 and its work is fast-forwarded in at 27f5372. Other sessions are workers.
Current milestone: M001 (iPhone blank screen evidence and recovery + side rails), board/milestones/M001-*.md
Current step: 8 GATE passed for the merge (tests green on scratch, review PASS in board/milestones/M001/M001-REVIEW.md). Merged into main and pushed on the owner's word ("vercel should update on main", D037). 9 OWNER: waiting for the iPhone X run at https://idle-ranch.vercel.app/ (rails, a planting, ?stats&demo reading). M001 is archived only after that run.
On continue: (1) if the owner has reported the iPhone run, record it, fix what it found, archive M001. (2) Save survival (D036, owner picked all): write board/milestones/M002-save-survival.md (save code in Settings, backup key, failed-write message, persistent storage), Tester first, then Implementer, Reviewer, gate, ask before the push (D025). The balance pass becomes the milestone after it. (3) Review notes 1 and 2 in M001-REVIEW.md: note 1 goes into the save milestone, note 2 is a question for the owner when rails are next touched. (4) Model track: no modeler session runs; inbox/MODELER-BRIEF.md is ready, ask the owner to start one.
Open questions for Owner: none on the wall. Pending from the owner: the iPhone X run.
Blocked: Vercel connector 403 (cannot read deployments); the owner must reconnect it.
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
