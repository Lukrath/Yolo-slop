---
name: new-game
description: Start a new YOLO Slop game from an idea. Use when asked for another game, a prototype or a clone-style idea.
---
1. If the idea names an existing game, keep the feeling or mechanic and invent everything else: name, characters, world, art, music, lines. Say so in the first sentence.
2. Say the one mechanic that has to be fun. Ask at most one question, only if a wrong guess wastes a lot of work.
3. Build the smallest playable version of that mechanic in `<game>/`. Static files, relative paths, keyboard and mouse plus touch from the start.
4. Expose `window.__k` with `G`, `P`, `tick(dt)`, `render()` and a `G.manual` switch, a `#go` start button, and the touch buttons listed in `tools/layout.py`, so the shared tools work. If the game differs, extend the tools.
5. Copy the full-screen setup from `kitebound/index.html`: web app tags, manifest, icons, safe-area variables.
6. Add a card and `cover.jpg` to the front page and a section to `CLAUDE.md`.
7. Run the `ship` skill, then ask for a playtest before adding more.
