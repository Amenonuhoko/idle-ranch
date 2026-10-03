# D004: Plots replant themselves; tap for +25%, else auto-harvest after 10 s
- **Decision:** Plots cost `50 x 1.5^n`, up to 12. Seeds are paid once per planting choice. A ripe crop tapped pays 25% more; untouched it harvests itself 10 s after ripening and replants for free. Offline, whole cycles are credited inside the offline cap.
- **Why:** The owner asked for "tap to harvest else auto harvest". A crop is in effect a per-plot upgrade, so the field keeps working with the app closed.
- **Supersedes:** none
- **Date:** 2026-10-02
