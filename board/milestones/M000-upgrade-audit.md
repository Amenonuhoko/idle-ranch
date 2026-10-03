# M000 upgrade-audit
Kind: research
Goal: Audit the current build against GAMEPLAY.md, docs/DESIGN.md and the stated goal (a cozy phone-first collect-and-breed idle game). Report gaps, debt and three candidate improvements. No code.
Done criteria (testable):
- research/audit/WP1.md and research/audit/WP2.md exist, each under 80 lines.
- research/audit/SUMMARY.md merges them: gaps, debt, three candidate improvements, open questions.
- One batched question card is posted; each answer is a D### file.
- The march in board/STATE.md is re-ordered from the answers; KNOWN_ISSUES.md is refreshed.
Public types introduced (WP0 skeleton): none
Work packages (one per Researcher):
- WP1 Systems: every system in GAMEPLAY.md sections 1 to 11 against src/game, src/content and the UI. What is built as specified, what differs, what is missing, what the spec does not cover (bug report menu, orchard). Balance red flags from the numbers in src/content/*.json.
- WP2 Phone readiness and debt: the iPhone blank-screen suspects (WebGL context loss, canvas and sheet layout on iOS Safari, memory), the performance guards, PWA and offline behaviour, what npm test does not cover, docs out of step.
Out of scope: any code change; src/scene/walker.ts; the 3d-batch branch; new features.
--- filled in by Lead at archive ---
Summary (10 lines max):
- 9 of 11 GAMEPLAY systems built; Retirement/villages and weekly challenge missing.
- Top gaps: iPhone blank screen (no evidence trail, no webglcontextlost handler), game dead-ends near level 15 (estimate), breeding free and unlimited.
- Candidates A to F in research/audit/SUMMARY.md; owner ordered F, A, B, C, D, E (D030).
- Owner phone: iPhone 10, Safari (D031). Three further directions recorded as D026 to D029.
Gate: PASS, 2026-10-03 (research milestone, reports filed, both question cards answered)
