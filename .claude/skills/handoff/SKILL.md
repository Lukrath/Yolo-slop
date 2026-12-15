---
name: handoff
description: Save the state of the work so a fresh chat can continue. Use at the end of a session, when a chat gets long, before starting a big new feature, or when asked for a handoff.
---
1. Push finished work. If something is half done, put it on a branch named `wip/<thing>` and never on `main`.
2. Rewrite `STATUS.md` so it is true right now. Replace old text, do not append a diary. Keep it under 50 lines.
3. Move anything learned for good into `CLAUDE.md`, and delete what is no longer true.
4. Give the user one paste-ready opening line for the next chat: what to build and which skill to start with.
