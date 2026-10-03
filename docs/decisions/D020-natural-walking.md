# D020: Creatures walk the way they face, amble, path round plots and give way; the livelier setting
- **Decision:** The pathing rewrite in `src/scene/walker.ts` is merged into main (2fc8ded). `npm test` runs a 5-minute crowded walk simulation with `--strict`. Known limit: some clipping in a crowd.
- **Why:** Owner asked to "make them feel natural, get rid of all the unnatural movement", watched the first version and picked "livelier" (feel 4 of 5).
- **Supersedes:** The first walker
- **Date:** 2026-10-02
