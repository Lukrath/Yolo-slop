"""Usage: python3 tools/clatter_film.py [L1 H5 ...]   Saves Clatterfield attacks as strips of eight frames to .out/clatter-film.png"""
import sys, io
from PIL import Image
from playwright.sync_api import sync_playwright
from _site import serve, open_game, OUT
port = serve(); W, H, N = 300, 260, 8
with sync_playwright() as p:
    b, pg = open_game(p, port, 'clatterfield', W, H, False); moves = sys.argv[1:] or pg.evaluate("Object.keys(Sim.MOVES)"); pg.evaluate("document.querySelector('#hud').style.display = 'none'; __k.S.hearths.forEach(h => h.own = 1); __k.S.pats.forEach(h => h.done = 1)"); out = Image.new('RGB', (W * N, H * len(moves)))
    for r, m in enumerate(moves):
        pg.evaluate("""m => { const S = __k.S, p = S.p; Object.assign(p, { x: 0, z: 70, mv: null, combo: 0, ground: true, dash: 0, hurt: 0 }); __k.G.keys = {}; for (let i = 0; i < 40; i++) { p.face = Math.PI / 2; S.foes.length = 0; __k.tick(1 / 60); } Object.assign(p, { mv: m, t: 0, was: 0, ids: Sim.MOVES[m].hits.map((_, i) => 1e7 + i) }); if (Sim.MOVES[m].air) { p.ground = false; p.y += 2.2; p.vy = 2; } }""", m)
        for i in range(N):
            pg.evaluate("""k => { for (let i = 0; i < k; i++) { __k.S.foes.length = 0; __k.tick(1 / 60); } const P = __k.S.p; __k.cam.position.set(P.x + 1.5, P.y + 1.9, P.z + 6.4); __k.cam.lookAt(P.x + .6, World.h(P.x, P.z) + 1.5, P.z); __k.render(); }""", max(1, round(pg.evaluate("m => Sim.MOVES[m].dur", m) * 60 / N)))
            out.paste(Image.open(io.BytesIO(pg.screenshot())), (i * W, r * H))
    out.save(OUT / 'clatter-film.png'); b.close()
