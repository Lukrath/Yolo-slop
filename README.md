# YOLO Slop

Browser games made for fun. First up:

## Kitebound

An original blocky action adventure that runs in the browser: 24 heroes, six elements, one kite.
There is nothing to build: `index.html` is the front page and each game lives in its own folder.

## Hushwater

First-person hide-and-run horror for teens and up. Open three wheels in a flooded pump station and get out while the Lank hunts you. You have no weapons, on purpose.

## Clodhop

A block-building sandbox on a floating island. Dig, build, bounce and fly, with no goals and nothing that can hurt you. Two devices can share one island with a six-digit code. They meet through the free PeerJS service, then talk directly (PeerJS, MIT license in `peerjs-LICENSE.txt`).

## Rainbreaker

A hard 2D pixel-art action platformer with two heroes. Pim charges and shoots a lightning umbrella and knocks shots back. Ketch fights up close with a blade and can cancel swings into dashes and jumps. Everything on screen and every sound is made by code.

## Clatterfield

One cook against hundreds of enchanted kettles, in 3D. Six finishers, five hearths to relight, three officers and a turnip army on your side. All models and sounds are made by code. Fonts: Bowlby One and Alegreya Sans (SIL Open Font License, in `font-LICENSE.txt`).

## Put it online with GitHub Pages
Settings > Pages > Deploy from a branch > `main`, folder `/ (root)`.

## Full screen on a phone
Open the game (`/kitebound/`) in Safari, then Share > Add to Home Screen, with "Open as Web App" on. Start it from the icon.

## Working on it
Notes for AI helpers are in `CLAUDE.md`. Run `python3 tools/smoke.py` before pushing.

## Files in `kitebound/`
- `world.js` terrain and sky
- `data.js` heroes, elements, enemies
- `anim.js` weapon moves and hitboxes
- `game.js` controls, combat, quests
- `voice.js`, `voice/` hero lines (AI-generated with Supertonic)
- `three.min.js` 3D library, MIT license in `three-LICENSE.txt`
