"""Usage: python3 tools/layout.py [game]   Fails if fixed touch controls overlap or leave the screen. Screenshots go to .out/"""
import sys
from playwright.sync_api import sync_playwright
from _site import serve, open_game, OUT
game = sys.argv[1] if len(sys.argv) > 1 else 'kitebound'; port = serve(); bad = []
JS = """() => { const ids = ['#mini', '#q', '#party', '#tPause', '#tAtk', '#tJump', '#tDash', '#sk', '#ul', '#stick', '#low', '#tUse', '#tCrouch', '#tLamp', '#tBreath', '#tPlan', '#wheels', '#tBag', '#tDown', '#bar', '#pad', '#tFire', '#tPop', '#ko'], R = {}, o = [];
for (const s of ids) { const e = document.querySelector(s); if (!e) continue; const r = e.getBoundingClientRect(); if (r.width) R[s] = r; }
const k = Object.keys(R); k.forEach((a, i) => { const A = R[a]; if (A.left < -1 || A.top < -1 || A.right > innerWidth + 1 || A.bottom > innerHeight + 1) o.push(a + ' is off screen'); for (const b of k.slice(i + 1)) { const B = R[b]; if (Math.min(A.right, B.right) - Math.max(A.left, B.left) > 2 && Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > 2) o.push(a + ' overlaps ' + b); } }); return o; }"""
with sync_playwright() as p:
    for w, h in [(734, 244), (667, 210), (844, 390), (393, 560), (393, 740)]:
        b, pg = open_game(p, port, game, w, h, True); pg.evaluate("document.documentElement.classList.add('fly')"); r = pg.evaluate(JS); pg.evaluate('__k.render()'); pg.screenshot(path=str(OUT / f'{game}-{w}x{h}.png'), timeout=90000); print(f'{w}x{h}', r or 'fits'); bad += r; b.close()
print('FAILED' if bad else 'ok'); sys.exit(bool(bad))
