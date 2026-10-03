# D036: Saves must survive new builds: save code, one fixed address, and a hardened device copy
- **Decision:** All three: (A) a save code the player can copy out and paste back in Settings, (B) one fixed address for playing (https://idle-ranch.vercel.app/), (C) harden the copy on the device (backup key, a message when a write fails, ask the browser for persistent storage). Built with a test, ahead of its place in the march (item D of D030).
- **Why:** Owner's phone build restarted with no save. Owner picked "D. all" on wall card c_20261003164432_idle_ranch_why_the_phone_resta. A save lives in the browser for one exact address, so every other link starts an empty game.
- **Supersedes:** none (pulls march item D forward).
- **Date:** 2026-10-03
