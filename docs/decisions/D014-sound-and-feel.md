# D014: Sounds are synthesised, off by default, no music; vibration is a separate switch
- **Decision:** All sounds come from WebAudio (`src/audio.ts`), no audio files. The speaker button sits in the top-left row. Sound review cards carry the audio on the card (`design/mockups/render_sfx.py`, kept in step with `audio.ts`).
- **Why:** Owner chose sound off by default. Two rejected cards ("there is no sound to hear", "i cant see the sound review button here") led to the louder mix, the moved button and audio on the card.
- **Supersedes:** none
- **Date:** 2026-10-02
