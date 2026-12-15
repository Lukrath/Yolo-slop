# YOLO Slop: notes for Claude

Small browser games made for fun. Static files only, no build step. Hosted on GitHub Pages from `main`.
This repository is public: no personal details, keys or private business content, ever.

## Layout
- `index.html` front page. Every game gets a card here with a `cover.jpg`.
- `<game>/` one self-contained folder per game, using relative paths only.
- `docs/FLOW.md` flowcharts of how work moves and how a hit resolves.
- `tools/` smoke.py (errors), layout.py (phone overlaps), film.py (attack frames), voices.py (hero lines), hushwater_play.py (Hushwater's rules end to end), hunt.js (Hushwater difficulty).

## Status lives in a Google Sheet, not here
Sheet "YOLO Slop status" in the Drive folder `yolo-slop`. Its ID is in the Claude project doc `claude/status-sheet.md`; never write the ID or an account name in this repository.
- Start with `Now!A1:B13` only. For one item, read the IDs in `Items!A2:A300`, then just that row.
- Change Status and Updated on the existing row. New items take the next ID on the next empty row. One `Log` row per release.
- If the sheet cannot be opened, say so and carry on. Do not recreate it or start a status file here.

## Skills (`.claude/skills/`)
Use the matching one without being asked: `new-game`, `feel`, `voices`, `ship`, `handoff`.

## House rules
- Every game is original: own name, characters, world, art, music and lines. Other games can inspire a mechanic or a feeling, nothing more.
- Players include a child. Hushwater is the exception for teens and up: scary is fine, gore is not, and its card and title screen must keep the age note. Cartoon action only: no gore, chat, ads, purchases or tracking.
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

## Hushwater (`hushwater/`)
First-person horror. Loaded in this order: three.min.js, map.js, brain.js, world.js, body.js, sound.js, game.js.
- `map.js` the building as a grid of 2 m cells (rooms, doors, crawl gaps `G`, tables `T`, crates `K`, lockers `L`, water `~`), plus `sees`, `flood` (path distance) and `light`. Pure logic.
- `brain.js` class Lank. It only knows what it sees, hears and smells. `b` is its guess of where you are, spread and narrowed five times a second. Tuning numbers are in HUSH. Pure logic, so `node tools/hunt.js 60` can simulate it. The one nudge: after 40 quiet seconds it gets a vague hunch of your area.
- `world.js` painted textures, lamps baked into mesh corners, doors, wheels. `body.js` the creature and its poses. `sound.js` all sound is generated.
- `game.js` controls, rules, screens. Same `window.__k` test hooks, plus `G.freeze` to stop the Lank.
- Difficulty target: hunt.js smart player escapes 45 to 65%, `dumb` player 20 to 35%. Re-run it after any change to brain.js, map.js or player speeds.
- Save key: `hushwater-save-1` (best times, settings, and `habits`: which hiding places you favour; it checks those more).
