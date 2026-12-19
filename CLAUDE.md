# YOLO Slop: notes for Claude

Small browser games made for fun. Static files only, no build step. Hosted on GitHub Pages from `main`.
This repository is public: no personal details, keys or private business content, ever.

## Layout
- `index.html` front page. Every game gets a card here with a `cover.jpg`.
- `<game>/` one self-contained folder per game, using relative paths only.
- `docs/FLOW.md` flowcharts of how work moves and how a hit resolves.
- `tools/` smoke.py (errors), layout.py (phone overlaps), film.py (attack frames), voices.py (hero lines), hushwater_play.py (Hushwater's rules end to end), clodhop_world.js (island, light, saves), clodhop_play.py (Clodhop in a browser, with touches), clodhop_two.py (two players), hunt.js (Hushwater difficulty), rain_play.js (Rainbreaker's jumps, cancels and boss difficulty), rain_screens.py (its screens by touch), rain_pad.py (its controller support), rain_film.py (its pose sheets), rain_cover.py (its cover and icons), clatter_play.js (whole Clatterfield battles without a screen), clatter_touch.py (its thumbs), clatter_film.py (its attacks as strips of frames).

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

## Clodhop (`clodhop/`)
Block sandbox for children: no goals, harm or monsters. Loaded in this order: three.min.js, world.js, art.js, sound.js, builds.js, net.js, game.js (peerjs.min.js loads only when someone presses Together).
- `world.js` pure logic, runs in node: BLOCKS, terrain from a seed, light, chunk surfaces, `ray`, save packing. Each island has a recipe: 1 is 192 x 192 x 64 (older saves), 2 is 960 x 960 x 64 (new islands). `useSize` sets W and friends for the open island. Recipe 2 grows with `terrain()` then `glow()` (light in 32-wide strips, equal to lighting all at once), a slice at a time. `set` relights the 17 x 17 columns around a change, `setMany` a whole build at once. Don't allocate inside `set` or `mesh`: they run thousands of times.
- Only chunks within `FAR` of the player are drawn (`stream` in game.js, nearest first); far ones are let go. Phones draw 9 chunks out, laptops 12.
- Block numbers are saved: add new ones at the end only. Terrain recipes 1 and 2 must never change, because saves hold only the seed and the changes. For new terrain add a recipe 2. `tools/clodhop_world.js` guards recipe 1, and checks recipe 2 is the same twice. No sin, pow or exp in terrain: every device must grow the same island.
- `art.js` paints the 16 x 16 pixel tiles (our own patterns, a classic blocky look) and holds the shaders.
- `builds.js` BUILDS: ready-made builds as small grids (0 means air, so placing clears the space). Front is z = 0, facing the player. Keep widths and depths odd. game.js shows a see-through ghost, R or Turn rotates, placing goes through `applyMany` and can be undone. `sound.js` generates all sound.
- `game.js` `apply(x, y, z, block, who)` is the only way blocks change in play. The friend's changes go through it too.
- `net.js` two players. The host has the last word and echoes every change; the guest ignores echoes for cells it is still waiting on. Raise PROTO if the messages change (now 2: batches `m` carry builds). A copy changed alone (`solo`) is never overwritten: it is kept as "(mine)". `share` marks copies of the same island. Never add text, names or chat.
- Save keys: `clodhop-save-1` (settings and the list of islands) and `clodhop-isle-<id>` (one island each).
- Next: blocks that react (flowing water, falling sand, balloon blocks).

## Rainbreaker (`rainbreaker/`)
2D pixel-art action platformer, hard on purpose. Canvas 2D, loaded in this order: core.js, art.js, sound.js, game.js.
- `core.js` all rules at a fixed 60 steps a second. Pure logic: `Sim.fresh({who, check, ribs, midDone})`, `Sim.step(S, input)`. `TUNE` is movement, `Lv` builds the stage from 16 px tiles, `AI` holds foes and both bosses. What happened each step is listed in `S.ev`; game.js turns that into sound and effects.
- Heroes: `pim` (charge shot, Pop sends shots back and fills the charge) and `ketch` (blade). Both move identically, so one route proof covers both.
- `CUT` is the one description of every Ketch swing: live frames, cancel point, reach and arc drive the pose, the smear and the hit. A dash, jump or rising cut may cancel from frame a+1; landing cancels air cuts. Presses are buffered, so early ones wait for the hit. Slash while dashing with a direction held slides; with none held it plants.
- Pogo: Ketch's dive bounces freely off ordinary foes. Bosses allow two bounces, then the dive is spent until he lands (`p.spent`), whatever state they are in; they also shock the space above them after the second (`BUCK`), except while dizzy, stunned or resting. The cap is the real lock: safe frames from fast re-dives once outran the shock. A shut shell throws him off with no safe frames and no second dive until he lands. `rain_play.js pogo` must keep failing to beat Hullabaloo.
- Boss rooms start only when the hero is inside, not above. Walls beside a section that must not be skipped run up to row 0. After moving walls: `rain_play.js skips`.
- `art.js` draws every sprite in code and remembers it. `sound.js` makes all sound and both tunes.
- After changing movement or the stage: `node tools/rain_play.js route`. After touching `CUT` or the blade: `node tools/rain_play.js tech`; perfect dash cancels must out-damage mashing. After changing a boss: `mid` and `end`, for both heroes. Target for `end`: sharp 85% or more, sloppy 5 to 40%.
- Wall kicks still work `TUNE.wallGrace` frames after leaving a wall, because people steer off and jump together. The Drain's sea costs 3 health and throws the hero up; it does not kill outright. After touching either: `rain_play.js climb` (average must make it half the time or more).
- Controllers: `gamepad()` in game.js plays and works every menu; `data-pad` labels follow the pad in use. Any key, click or touch switches back. Test with `python3 tools/rain_pad.py`.
- `?boss` or `?sea` on the address shows a button straight to the boss or the sea climb. Painted arrows in the Drain show the wall-to-wall way; its hanging wall must stay low enough to grab with a plain jump.
- Test hooks: `window.__k` with `two: true` (2D), `tick()` is one step, `S` is the live state.
- Save key: `rainbreaker-save-1` (best time and rank per hero, chosen hero, settings, whether the boss was reached).

## Clatterfield (`clatterfield/`)
3D one-against-hundreds battle. Loaded in this order: three.min.js, world.js, sim.js, body.js, sound.js, game.js.
- `world.js` the valley (north is -z): hearths, patrols, roads, solid things. `sim.js` all rules. Both are pure logic and run in node. What happened each step is in `S.ev`; game.js turns that into sound and effects.
- `MOVES` in sim.js is the one description of each swing: pose keys, hits, cancel time. body.js draws the pose and the steam trail from it and the sim lands the hit from it. `H0` to `H5` are the finishers after 0 to 5 swings. Spinning moves carry on past 360 degrees and the body turns with them (`spin`).
- Crowd: only `EASE.tok` kettles may attack at once, the rest circle. Flying kettles knock over others. Grunts die on landing, not on the hit, so the count goes up as they clatter down.
- Officers (`OFF`, `ATK`): every blow is painted on the ground first (`S.tele`) and lands when it fills. The blue bar under their health fills with hits; full means dizzy and 1.8 times damage.
- `body.js`: one material, colours and shine live in the mesh corners. The crowd is two instanced meshes moved on the graphics chip. `Body.lod` thins out crowd models (phones use less). Phones also get fewer kettles (`CAP`) and the picture gets coarser by itself if it runs slowly.
- Hearth fires and flags stand at `W.FIRE`, off to one side, so they never hide a fight.
- After changing rules: `node tools/clatter_play.js 6`. Every battle must be won. The bot is faster than a person; Boil takes it 5 to 6 minutes. A masher should be knocked out 0 times on Simmer.
- Save key: `clatterfield-save-1` (settings, chosen heat, best rank per heat).
