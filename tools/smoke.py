"""Usage: python3 tools/smoke.py [game]   Needs: pip install playwright && playwright install chromium
Loads the game at phone and desktop sizes, plays a few seconds and fails on any error or missing file."""
import sys, threading, functools, http.server, pathlib
from playwright.sync_api import sync_playwright
game = sys.argv[1] if len(sys.argv) > 1 else 'kitebound'
root = str(pathlib.Path(__file__).resolve().parent.parent)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=root)); threading.Thread(target=srv.serve_forever, daemon=True).start()
bad = []
with sync_playwright() as p:
    for w, h, touch in [(1280, 720, False), (734, 244, True), (393, 740, True)]:
        b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch).new_page()
        pg.on('pageerror', lambda e: bad.append(str(e))); pg.on('response', lambda r: bad.append(f'{r.status} {r.url}') if r.status >= 400 and '127.0.0.1' in r.url else None)
        pg.goto(f'http://127.0.0.1:{srv.server_port}/{game}/'); pg.wait_for_function("window.__k && !document.querySelector('#go').hidden", timeout=90000)
        pg.evaluate('__k.G.manual = true'); (pg.tap if touch else pg.click)('#go'); pg.evaluate('__k.G.free = true'); pg.wait_for_timeout(1500)
        s = pg.evaluate("""() => { const k = __k; if (k.two) { const x = k.P.x; k.G.keys = { KeyD: 1 }; for (let i = 0; i < 90; i++) k.tick(); const moved = (k.P.x - x) / 16; for (let i = 0; i < 240; i++) { k.G.keys = i % 20 < 10 ? { KeyX: 1, KeyC: 1 } : { Space: 1, KeyV: 1 }; k.tick(); } k.G.keys = {}; k.render(); return { moved, mode: k.G.mode }; } const x = k.P.pos.x, z = k.P.pos.z; k.G.keys = { KeyW: 1 }; for (let i = 0; i < 90; i++) k.tick(1 / 60); const moved = Math.hypot(x - k.P.pos.x, z - k.P.pos.z); if (k.B) k.G.freeze = false; k.G.keys = {}; k.G.mouse = true; for (let i = 0; i < 180; i++) k.tick(1 / 60); k.G.mouse = false; k.skill?.(); for (let i = 0; i < 60; i++) k.tick(1 / 60); k.render(); return { moved, mode: k.G.mode } }""")
        if s['moved'] < 3: bad.append(f'hero did not walk at {w}x{h}: {s}')
        print(f'{w}x{h}', s); b.close()
print('FAILED\n' + '\n'.join(bad) if bad else 'ok'); sys.exit(bool(bad))
