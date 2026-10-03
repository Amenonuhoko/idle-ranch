# Handoff to the Opus session (written 2026-10-03 by the Fable Lead)

Read first, in this order: `CLAUDE.md`, `process/PROCESS.md`, `board/STATE.md`, `process/agents/lead.md`. STATE.md is the lock and the truth; if this file and STATE disagree, STATE wins.

## Where things stand
- Live: https://idle-ranch.vercel.app/ serves main = origin/main = `bcaa455` (floating wooden menus D038, plank headers on every menu, save code and backup save D036).
- Lead branch `claude/reverent-curran-22b001` (worktree `.claude/worktrees/reverent-curran-22b001`) is ahead of main by docs-only commits (STATE, M002 archive, D039, this file). They go to main with the next push.
- M002 save survival: archived. M001: open only for the owner's iPhone X run. No milestone is in progress.
- No sub-agents are running. The wall watcher is not running; arm it when a card is open.

## To do, in order
1. **Field tap opens rails (D039, owner picked B). Small, not started.**
   - Where: `src/main.ts`, the `host` `pointerup` handler (about line 340). The `if (!hit)` branch is a tap on empty ground: call `railOpen(true)` there for a single tap; keep the double-tap zoom. `railOpen` is defined about line 228.
   - Tester first if a test is practical (it is DOM wiring, so a render check may be all there is), then an Implementer; the Lead does not write production code. Behaviour change, so a short Reviewer pass.
   - Verify on `.claude/worktrees/scratch` only: `npm test`, `npm run build`, then render at 375 x 812 (preview config `idle-ranch-scratch`, port 5176): tap empty grass opens both rails; a tap on a creature, plot, barn, tree or sign does not; rails close after 4 s.
   - Then its own push card on the wall, and ask in chat too (see Rules).
2. **Owner's iPhone X run (waiting on the owner).** Rails, one planting, the address once with `?stats&demo`, and copying a save code in Settings. When reported: record it in the M001 milestone file, fix findings, archive M001.
3. **M003 optimisation round.** Do not open it before the iPhone run says whether the screen still blanks at a planting. Inputs: `research/audit/WP2.md`, `KNOWN_ISSUES.md` (shader compile at first planting, quality ladder).
4. **M004 balance pass** with a pacing check in `npm test`. Then Retirement and villages (D029), then the weekly challenge.
5. **Model track (D028), parallel.** No modeler session runs. Brief is ready in `inbox/MODELER-BRIEF.md`; ask the owner to start one.

## Rules that bite
- Options and a recommendation before building; the owner decides. Decisions go to `docs/decisions/` the same day; questions go to the Approval Wall (project `idle-ranch`), guide at `http://127.0.0.1:8798/agents`. Read accepted feedback before designing a card.
- Pushes (D025, D037): ask every time; test builds go to main. A wall yes alone did not pass the session's permission check on 2026-10-03; the owner's chat message "push it" did. Ask on the wall and in chat. Never route around a refusal.
- Never edit `src/scene/walker.ts`. Never commit to main directly; main only moves by fast-forward from the Lead branch after tests, build and review.
- Never install anything or handle secrets. Verify only on the scratch worktree, never on the checkout.
- Look changes must be rendered by the Lead before a push card; Implementers cannot render. Wait about 600 ms after a menu opens before measuring (the pop animation scales it).
- Owner taste: phone-first, mobile performance first, sounds off by default, cozy (nothing is ever lost), systems in the world rather than menus, short replies, tokens tight.

## Open or unverified
- Not checked on a real iPhone: save code copy and paste, persistent storage, the blank screen after a planting.
- Not checked in a browser: the failed-write toast; the context-loss fix against a real context loss.
- Vercel connector returns 403; the owner must reconnect it. Live checks use `curl` on the address instead.
- Owner rule of 2026-10-03: "the Lead always stays in the Fable session". If this session is to become the Lead, get the owner's word for it and change the `Lead:` line in `board/STATE.md` first; otherwise work as an Implementer and hand results back to the Lead.
