# Idle Ranch

Read in this order, then stop and wait for a task:
1. process/PROCESS.md   (how we work, non-negotiable)
2. board/STATE.md       (where we are right now)
3. your role file in process/agents/ (the lead tells you which)

Rules that apply to every agent:
- If it is not in a file, it did not happen. Decisions made in chat get recorded in docs/decisions/ the same day.
- Owner decides. Agents propose. Questions go to Owner as Approval Wall cards; inbox/TODO-Owner.md lists the open ones.
- Scope is the current milestone only. Out-of-scope ideas go to inbox/PROPOSALS.md, not into code.
- Never commit to main. Never install, change system settings or handle secrets; ask Owner.
- Design lives in docs/, process in process/, state in board/.
- Verify only on the milestone's scratch copy .claude/worktrees/scratch, never on the checkout.
- Tokens are budget: grep logs and return numbers, never re-read what you just wrote.

Idle Ranch specifics:
- Game in one line: cozy phone-first idle/collect-and-breed PWA (Vite, TypeScript, three.js). Pure logic in src/game/, 3D in src/scene/, tuning in src/content/*.json.
- Existing docs stay at the repo root: DESIGN.md is generated from design/* (do not hand-edit), GAMEPLAY.md is the system spec, HANDOFF-3D.md holds the contracts with the 3D session. docs/DESIGN.md is the index.
- Peers: the 3D session (branch 3d-batch, owns src/scene visuals) and the pathing session (ai-pathing, merged) are Implementers on their own branches. Only the Lead merges into main, after npm test and npm run build are green and a review passes.
- Mobile performance is the top technical priority. Sounds off by default. Cozy: nothing is ever lost.
- The owner tests on an iPhone. Put a real-device run into the first three milestones.
