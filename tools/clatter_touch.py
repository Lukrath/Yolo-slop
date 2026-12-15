"""Usage: python3 tools/clatter_touch.py   Plays Clatterfield with simulated thumbs and the real clock: run, swing while running, finisher, look, pause, resume, finish."""
from playwright.sync_api import sync_playwright
from _site import serve, OUT
port = serve(); bad = []
def need(ok, what): print('ok  ' if ok else 'BAD ', what); ok or bad.append(what)
with sync_playwright() as p:
    for w, h in [(844, 390), (393, 740), (734, 244)]:
        b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); pg = b.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True).new_page(); pg.on('pageerror', lambda e: bad.append(str(e)))
        pg.goto(f'http://127.0.0.1:{port}/clatterfield/'); pg.wait_for_function("window.__k && !document.querySelector('#go').hidden", timeout=60000); pg.tap('#go'); pg.wait_for_timeout(400); cd = pg.context.new_cdp_session(pg); T = {}
        def send(kind): cd.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'id': i, 'x': x, 'y': y} for i, (x, y) in T.items()]})
        mid = lambda s: (lambda r: (r['x'] + r['width'] / 2, r['y'] + r['height'] / 2))(pg.locator(s).bounding_box())
        z = pg.evaluate('__k.S.p.z'); sx, sy = mid('#stick'); T[0] = (sx, sy); send('touchStart'); T[0] = (sx, sy - 40); send('touchMove'); pg.wait_for_function(f'__k.S.p.z < {z} - 1.5', timeout=20000); need(True, f'{w}x{h} left thumb runs forward')
        T[1] = mid('#tAtk'); send('touchStart'); pg.wait_for_function("__k.S.p.combo >= 2", timeout=20000); need(True, 'holding Swing keeps swinging while running'); T.clear(); send('touchEnd'); T[0] = (sx, sy - 40); send('touchStart'); T[1] = mid('#sk'); send('touchStart')
        pg.wait_for_function("__k.S.p.mv && 'HL'.includes(__k.S.p.mv[0])", timeout=9000); need(True, 'Finish answers'); T.clear(); send('touchEnd'); T[0] = (sx, sy - 40); send('touchStart'); y = pg.evaluate('__k.G.yaw'); T[1] = (w * .6, h * .4); send('touchStart'); T[1] = (w * .6 + 60, h * .4); send('touchMove'); pg.wait_for_function(f'Math.abs(__k.G.yaw - {y}) > .1', timeout=9000); need(True, 'right thumb looks'); T.clear(); send('touchEnd')
        pg.tap('#tPause'); need(pg.evaluate("__k.G.mode") == 'pause', 'pause'); pg.wait_for_timeout(150); pg.screenshot(path=str(OUT / f'clat-pause-{w}.png')); pg.tap('#resume'); need(pg.evaluate("__k.G.mode") == 'play', 'resume')
        pg.evaluate("__k.finish()"); pg.wait_for_timeout(150); pg.screenshot(path=str(OUT / f'clat-end-{w}.png')); pg.tap('#again'); need(pg.evaluate("__k.G.mode") == 'play' and pg.evaluate("__k.S.ko") == 0, 'fight again starts fresh'); b.close()
print('FAILED ' + str(bad) if bad else 'ok'); raise SystemExit(bool(bad))
