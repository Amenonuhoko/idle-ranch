# D035: Test the rails on the iPhone X through a pushed branch and the Vercel link
- **Decision:** Card c_20261003162920_idle_ranch_m001_rails_built_ho: owner picked A, push the branch claude/vibrant-northcutt-0c5e4c (not main) and test on the Vercel link. Note: the repeated rails picture on every option was wasted tokens (feedback left on the wall).
- **Status:** Push NOT done. The permission classifier denied `git push -u origin claude/vibrant-northcutt-0c5e4c` (no reason given), so the Lead did not retry or route around it. The owner has to allow it (a Bash permission rule for that push, or run it in their own terminal). origin/main is 14 commits behind this branch with no divergence, so a branch push is clean.
- **Vercel:** project idle-ranch exists (prj_GhP5mQ4GsvM9bGWW8qikdLIKgqqC, team amenonuhokos-projects). The Vercel connector returned 403 for deployments (needs re-auth to that team), so whether the preview builds is unconfirmed.
- **Date:** 2026-10-03
