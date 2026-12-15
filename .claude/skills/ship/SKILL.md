---
name: ship
description: Test, push and verify a YOLO Slop change. Use when work on a game is finished, or when asked to ship, publish, deploy or put it live.
---
1. `python3 tools/smoke.py <game>` must print `ok`.
2. If anything on screen moved: `python3 tools/layout.py <game>` must print `ok`. Look at the screenshots it saves.
3. Check the diff for personal details or business content. The repository is public.
4. If saved data changed shape, load an old save and confirm it still works. Ask before any change that would lose progress.
5. Raise the `?v=` number on the script tags in the game's `index.html`, all to the same new number. Browsers reuse saved files for 10 minutes, and without this players can get a mix of old and new. Then commit to `main` with a plain one-line message and push.
6. Wait about a minute, then open the live page and confirm the new version is being served.
7. In the status sheet: add one `Log` row with the commit, and set Status and Updated on each item this touched. Use `To check` until the user has played it, then `Done`.
8. Report: what changed, what to try first, and what could not be checked (real iPhone, sound, how it feels).
