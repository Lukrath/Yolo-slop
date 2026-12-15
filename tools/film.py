"""Usage: python3 tools/film.py 4   Saves every attack of hero number 4 as a strip of frames in .out/ (Kitebound only). Needs pillow."""
import sys, io
from PIL import Image
from playwright.sync_api import sync_playwright
from _site import serve, open_game, OUT
hero = int(sys.argv[1]) if len(sys.argv) > 1 else 0; port = serve()
with sync_playwright() as p:
    b, pg = open_game(p, port, 'kitebound', 900, 600, False)
    n = pg.evaluate("h => { const k = __k, rest = [0, 1, 2, 3, 5].filter(i => i !== h).slice(0, 3); k.setParty([h, ...rest]); document.querySelector('#hud').hidden = true; return MOVES[HEROES[h].wpn].length }", hero); S = Image.new('RGB', (5 * 320, n * 260))
    for c in range(n):
        pg.evaluate("c => { const k = __k, P = k.P; P.atkT = 0; P.pos.set(128, surf(128, 203, 99), 203); P.visY = P.pos.y; P.st = 'ground'; k.G.keys = {}; for (let i = 0; i < 30; i++) k.tick(1 / 60); Object.assign(k.G, { cp: .22, cd: 4.6, cy: -1.15 }); P.combo = c; P.comboW = 1; k.attack(); P.yaw = .1 }", c)
        for i, f in enumerate([.12, .3, .45, .58, .9]):
            pg.evaluate("f => { const k = __k, P = k.P; let n = 0; while (P.atkT > 0 && 1 - P.atkT / P.atkD < f && n++ < 300) { k.G.cy = -1.15; k.tick(1 / 120); P.yaw = .1 } k.render() }", f); S.paste(Image.open(io.BytesIO(pg.screenshot(timeout=90000))).convert('RGB').crop((194, 92, 706, 508)).resize((320, 260)), (i * 320, c * 260))
    S.save(OUT / f'attacks-{hero}.png'); b.close(); print('saved', OUT / f'attacks-{hero}.png')
