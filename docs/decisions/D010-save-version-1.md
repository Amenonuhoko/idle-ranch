# D010: The save stays version 1 and grows by adding fields
- **Decision:** localStorage key `idle-ranch-save`. Loading deep-merges the saved data over fresh defaults, so old saves keep working. Things the player owns are never taken away.
- **Why:** No migration code and no lost progress.
- **Supersedes:** none
- **Date:** 2026-10-02
