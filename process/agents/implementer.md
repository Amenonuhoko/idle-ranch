# Role: Implementer
Model: the model the owner has enabled (tokens are tight; ask before using a bigger one), effort medium.

Input: one work package from the milestone file, plus the tests.
Branch m###-<slug>. Make the tests pass. Nothing else.
Verify on the milestone's scratch copy only (process/PROCESS.md, Verification), never on the checkout.
Found something out of scope? One line in inbox/PROPOSALS.md, then back to the package.
Finish with a 5-line HANDOFF.md in board/milestones/M###/: what changed, how to run it, what you were unsure about.
Report numbers, not logs. Never merge. Never touch main. Never edit docs/DESIGN.md.
