# PROCESS.md  (v0.3.0)

The repo is the memory. Owner is product owner. The Lead is the team lead.
Workers are sub-agents with one job each. Nobody grades their own work.

## Roles
- Owner: picks topics, answers questions, makes decisions, reviews builds. No design, no code.
- Lead: researches, designs, plans, briefs workers, gates, merges, archives. The chat session, high effort. One Lead at a time; board/STATE.md is the lock.
- Researcher: one topic, one folder, facts and options only. Sonnet, medium.
- Tester: writes tests from the design before code exists. Sonnet, medium.
- Implementer: one work package, one branch, makes tests pass. the model the owner has enabled (tokens are tight; ask before using a bigger one), medium.
- Reviewer: checks the build against the design, not against the implementer's notes. the model the owner has enabled (tokens are tight; ask before using a bigger one), medium.

## Where things live
- docs/DESIGN.md is the design index. The detail stays at the repo root: DESIGN.md (generated from design/*, never hand-edited), GAMEPLAY.md (system spec), HANDOFF-3D.md (contracts with the 3D session). DECISIONS.md is the frozen build log.
-  docs/decisions/D###-<slug>.md the decisions (the only home of an answer).
- KNOWN_ISSUES.md is the open debt list. Audits start from it.
- board/ is state: STATE.md, milestones/, TIMELOG.md. inbox/ holds open questions and proposals. research/ is facts per topic.
- process/FINDINGS.md: what worked and what did not, with evidence. Updated at each optimisation round.

## The loop (one milestone)
1. TOPIC      Owner names it in chat or in inbox/TODO-Owner.md under "Next topic".
2. RESEARCH   Lead spawns Researcher(s). Output: research/<topic>/SUMMARY.md with options and open questions. When options differ in scope, options first, details only for the chosen one.
3. DECIDE     Lead posts each question as an Approval Wall card (rec marked; images or clips for anything visual or in motion), lists it under Open questions, waits. Each answer becomes docs/decisions/D###-<slug>.md and the open line is removed. Shape card only at a real fork; otherwise "going with A" in STATE.md. Questions for work more than one milestone away wait.
4. DESIGN     Lead revises docs/DESIGN.md (bump the revision, change only what the decisions changed) and writes board/milestones/M###-<slug>.md: Kind, Goal, Done criteria, public types, work packages, out of scope.
5. TESTS      WP0 skeleton (types and method stubs, compiling, no behaviour): under about 20 lines the Tester adds it, larger gets an Implementer. Tester writes tests against it. Tests may fail; the project must compile. Probes get no Tester unless a test guards committed settings.
6. BUILD      Implementer on branch m###-<slug>, one work package at a time. Tests must pass on the scratch copy.
7. REVIEW     After the last work package only. Reviewer reads DESIGN.md and the milestone, then the diff, then the handoff last. PASS or FAIL, non-blocking notes capped at 5. Diffs under about 50 production lines with no behaviour change: the Lead ticks the done criteria instead.
8. GATE       Lead merges into main only if tests green AND review PASS. Otherwise back to 6 with the review as the brief.
9. OWNER      Lead posts "Build ready" as a card: what to run, what to look at. Owner's notes become candidate topics.
10. ARCHIVE   10-line summary in the milestone file, STATE.md, TIMELOG.md, KNOWN_ISSUES.md, one wall feedback item on the process.

## Hard rules
- No code before step 3 is complete. Tests before behaviour. Reviewer is never the Implementer.
- One Implementer branch at a time per project copy. Text-only workers may run in parallel (max 4). Never commit to main; the Lead merges.
- CLAUDE.md stays under 30 lines. Role files carry the detail.
- Every milestone ends with STATE.md updated. "continue" must work from a cold start. Before resting, write the exact next command into STATE.md and leave no background waiter.
- Every decision that needs Owner's taste is a wall card with options; a one-line chat answer still gets a D### file.
- After every redo or reject on a card, leave one feedback item on the wall saying what would have avoided it. Read accepted feedback before designing a card.
- Every 3rd milestone is an OPTIMISATION round: one Researcher, last 3 milestone files and the time log, one lens: what cost tokens, time or Owner's attention for no gain. Proposals go to inbox/PROPOSALS.md and one keep-or-discard card; kept ones are applied the same day.
- Tokens are budget. Workers grep their own logs and return numbers, not logs. Nobody re-reads a file they just wrote. One home per fact.
- When a new model drops: COMPARISON round. Same work package, new model, two effort levels. Result goes to research/models/.

## Verification (the only way tests count)
One scratch copy per milestone, .claude/worktrees/scratch, shared by Tester, Implementer and Reviewer; refresh it, do not recreate it.
The scratch copy is a detached git worktree, not a directory copy (node_modules is large). Refresh it with:

    git -C .claude/worktrees/scratch checkout --detach <branch>
    npm ci        (only when package-lock.json changed)

Both commands below ran green on 2026-10-03 (main at ed7e46d):

    npm test         (tsc --noEmit, economy-test, check-models, a 5-minute walk-sim; about 1 minute; ends with "OK")
    npm run build    (vite build into dist/; ends with "files generated")

Run them inside the scratch copy. The tests are assert scripts, so the worker reports: tsc error count, which of the four steps passed, and the log path (logs go to the OS temp folder, never into the repo). The Lead spot-checks one grep before the gate.
A fresh-clone proof (clone, bootstrap, tests) runs only when a milestone changes setup or committed settings.

## The upgrade subroutine
Any existing product enters the loop with this fixed first topic:
"Audit the current build against docs/DESIGN.md and its stated goal. Report gaps, debt and three candidate improvements. No code."
That is milestone M000. Everything after it is the normal loop.

## Time log
board/TIMELOG.md: one line per milestone. Started, gated, owner-reviewed, wall-clock hours, tokens (sum of worker sessions).

## Idle Ranch specifics
- Peers: the 3D session (branch 3d-batch, owns src/scene visuals) and the pathing session (ai-pathing) are Implementers on their own branches. Contracts are in HANDOFF-3D.md. Only the Lead merges into main. Do not edit src/scene/walker.ts until the owner says the walking is settled.
- Live build: a push to main redeploys on Vercel. The Lead asks before every push (D025). Before writing a push card: git fetch, then compare main with origin/main.
- Real device: the owner tests on an iPhone. Each of M001 to M003 includes one run on the real phone, written into M###-MANUAL.md, because the preview does not show what the phone does.
- Preview: config idle-ranch-dev in .claude/launch.json (port 5174). The pane is hidden, so frames are driven by hand: window.__ranch.world.stop(), then world.step(dt, t, false). ?hour=23, ?season=, ?shot=, ?demo, ?stats, ?gallery are the test switches (README.md).
- Code rules from the 3D session: the two per-frame loops in src/main.ts stay plain for loops; no allocation per frame in scene code.
- Wall: project idle-ranch. Card helper: design/mockups/wall_post.py. Option picks are tick-boxes (D016). Answer before coding (D021).
