# YOLO Slop: notes for Claude

Small browser games made for fun. Static files only, no build step. Hosted on GitHub Pages from `main`.
This repository is public: no personal details, keys or private business content, ever.

## Layout
- `index.html` front page. Every game gets a card here with a `cover.jpg`.
- `<game>/` one self-contained folder per game, using relative paths only.
- `docs/FLOW.md` flowcharts of how work moves and how a hit resolves.
- `tools/` smoke.py (errors), layout.py (phone overlaps), film.py (attack frames), voices.py (hero lines).

## Status lives in a Google Sheet, not here
Sheet "YOLO Slop status" in the Drive folder `yolo-slop`. Its ID is in the Claude project doc `claude/status-sheet.md`; never write the ID or an account name in this repository.
- Start with `Now!A1:B13` only. For one item, read the IDs in `Items!A2:A300`, then just that row.
- Change Status and Updated on the existing row. New items take the next ID on the next empty row. One `Log` row per release.
- If the sheet cannot be opened, say so and carry on. Do not recreate it or start a status file here.

## Skills (`.claude/skills/`)
Use the matching one without being asked: `new-game`, `feel`, `voices`, `ship`, `handoff`.

## House rules
- Every game is original: own name, characters, world, art, music and lines. Other games can inspire a mechanic or a feeling, nothing more.
- Players include a child. Cartoon action only: no gore, chat, ads, purchases or tracking.
- Must work with keyboard and mouse AND touch, sideways and upright. Check 734x244 (iPhone Safari sideways, bars showing), 844x390 and 393x740. Controls must not overlap at any of them.
- Keep text short and captions on for spoken lines.
- Saves live in localStorage. Never rename a save key or drop a field without converting old saves.

## What makes it feel good (learned the hard way)
- Damage lands when the weapon visibly arrives. One description drives the pose, the trail and the hitbox.
- On contact: brief freeze, flinch away from the blow, knockback, camera kick along the swing, low thump. Scale it all by weight.
- Feedback like "feels cheap" is usually timing. Measure frames before adding effects.

## Kitebound (`kitebound/`)
Plain scripts sharing globals, loaded in this order: three.min.js (r160), world.js, data.js, anim.js, voice.js, game.js.
- `world.js` seeded terrain, scenery, sky. `surf(x, z, y)` is the height you stand on or bump into.
- `data.js` EL, REACT, SKILL, ULT, HEROES, FOE, and the block rigs. ELOOK holds each element's palette and particle motion.
- `anim.js` MOVES: keyframes as [time, yaw, pitch, reach, twist, lean, step, hop]; a..b is when the weapon is live.
- `SIG` in anim.js gives a hero, by number, their own last combo move; `SIGS` in game.js holds what it does. `movesOf(hero)` returns the full combo. Keep average damage close to the hero's weapon.
- `voice.js` + `voice/vNN.mp3` clip times and lines. Clip order: arrive, skill, skill, ultimate, hurt, down, then 3 shouts.
- `game.js` input, combat, quests, HUD. `window.__k` exposes state, `tick(dt)` and `render()` for tests; set `__k.G.manual = true` to step time by hand.
- Save key: `kitebound-save-1`. Heroes are saved by position in HEROES, so only add new ones at the end.
