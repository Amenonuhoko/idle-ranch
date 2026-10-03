# D037: Builds for the owner's phone go to main, so the one fixed address updates
- **Decision:** A build the owner should test is merged into main and pushed, so Vercel updates https://idle-ranch.vercel.app/. No preview links and no branch addresses for testing. Each push is still asked first (D025).
- **Why:** Owner in chat, 2026-10-03: "vercel should update on main". A preview address has its own empty save (D036), so testing there loses the owner's ranch.
- **Supersedes:** D035 (test route A: push the branch for a Vercel preview link).
- **Date:** 2026-10-03
