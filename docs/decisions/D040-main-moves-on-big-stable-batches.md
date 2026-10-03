# D040: Main moves only on big, stable batches
- **Decision:** Small finished changes wait on the Lead branch. Main (and so https://idle-ranch.vercel.app/) moves only when a big, stable batch is ready: tests, build, review and the Lead's render all green for everything in it. Each push is still asked first, on the wall and in chat (D025). A batch is one finished milestone: main moves once, at the milestone's archive, and small fixes ride along (owner pick A on c_20261003193025).
- **Why:** Owner on wall card c_20261003192857 (push the rails tap), answer No with the note "do main on big stable batches" (2026-10-03).
- **Supersedes:** the per-change pushes of D037. Kept from D037: builds for the phone go to main, one fixed address, no preview links.
- **Date:** 2026-10-03
