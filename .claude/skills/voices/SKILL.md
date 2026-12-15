---
name: voices
description: Record, change or add spoken hero lines. Use when a voice does not fit, a line changes, or a new hero needs lines.
---
Lines, speakers, pitch and language live in `tools/voice_lines.py`. Recorder: `tools/voices.py` (Supertonic 3, MIT, about 130 MB, downloaded on first use).

1. Edit the hero's entry. Speakers 0 to 4 are female, 5 to 9 male. Pitch under 1 is deeper. Lower speed is clearer.
2. Write original lines. Use real words in the hero's language, not a mock accent. Elves speak an invented language made for this game.
3. `python3 tools/voices.py 12 15` re-records heroes 12 and 15 and updates `kitebound/voice.js`. Add `--check` to hear back what speech recognition understands (about 640 MB more). Garbled means slow it down.
4. Claude cannot hear the result. Say so and ask for a listen.
