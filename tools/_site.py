"""Shared by the test tools: serves the repository locally and opens a game in a real browser."""
import threading, functools, http.server, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = ROOT / '.out'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def serve():
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT))); threading.Thread(target=s.serve_forever, daemon=True).start(); OUT.mkdir(exist_ok=True); return s.server_port
def open_game(p, port, game, w, h, touch):
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); pg = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch).new_page()
    pg.goto(f'http://127.0.0.1:{port}/{game}/'); pg.wait_for_function("window.__k && !document.querySelector('#go').hidden", timeout=90000); pg.evaluate('__k.G.manual = true'); (pg.tap if touch else pg.click)('#go'); pg.evaluate('__k.G.free = true; for (let i = 0; i < 30; i++) __k.tick(1 / 60)'); return b, pg
