# STATE.md

Process version: 0.3.0
Lead: the Fable lead-loop session (branch claude/reverent-curran-22b001). Owner rule 2026-10-03: the Lead always stays in this session; the fork (claude/vibrant-northcutt-0c5e4c) led from 15:55 to 16:44 and its work is fast-forwarded in at 27f5372. Other sessions are workers.
Current milestone: M002 save survival (D036), board/milestones/M002-save-survival.md. M001 stays open only for the owner's iPhone X run.
Current step: M002 at 8 GATE passed for the merge (db5a12d: npm test with save-test and build green on scratch, review PASS in board/milestones/M002/M002-REVIEW.md, Lead rendered Settings and ran copy, bad code, good code). 9 OWNER: both push cards answered yes on the wall (c_20261003190620, c_20261003191139; checked via /api/changes). The push itself was refused by the session's permission check (production deploy), so main is still fd3b720; the owner runs the push or allows it.
On continue: (1) the push is approved but not done: main must be fast-forwarded to bcaa455 and pushed (owner runs it, or allows the Lead); do not retry it another way. After it: confirm live with curl, ask the owner to copy a save code on the phone, archive M002 (summary, TIMELOG, KNOWN_ISSUES, one wall feedback item). (2) If the owner reports the iPhone run: record it, fix findings, archive M001. (3) Next milestone M003 OPTIMISATION round (shader compile at first planting, quality ladder, see research/audit/WP2.md), then M004 balance. (4) M001 review note 2 (field tap opens rails?) is still a question for the owner. (5) Model track: no modeler session runs; inbox/MODELER-BRIEF.md is ready, ask the owner to start one.
Open questions for Owner: none on the wall. Pending from the owner: run the approved push (or allow it), the iPhone X run.
Blocked: the approved push to main (permission check refused it); Vercel connector 403 (cannot read deployments); the owner must reconnect it.
Last gated milestone: M000

## Peers (Implementers on their own branches; only the Lead merges into main)
- 3D session: branch `3d-batch`, worktree `.claude/worktrees/3d-batch`, port 5175. Owns `src/scene/*` visuals. One commit not on main: e017bed (sculpted creature set behind `?sculpt`).
- Pathing session: branch `ai-pathing`, merged into main at 2fc8ded. Do not edit `src/scene/walker.ts` until the owner says the walking is settled.
- Modeler: project model-pipeline (wall project idle-ranch-models). Brief in inbox/MODELER-BRIEF.md. No session running at 2026-10-03.

## The march (D030)
- Model track (F, D028): parallel from now. Dragon line, then phoenix line.
- M001 A + side rails (D026, D027, D031).
- M002 save survival (D036, pulled forward from D).
- M003 OPTIMISATION round.
- M004 B balance pass with a pacing check in npm test.
- Then C Retirement and villages (D029), E weekly challenge.
