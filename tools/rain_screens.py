"""Usage: python3 tools/rain_screens.py   Walks through Rainbreaker's screens on three phone sizes with real taps, both heroes, and checks the cancels work by thumb. Pictures go to .out/"""
import sys
from playwright.sync_api import sync_playwright
from _site import serve, OUT
bad = []
def need(ok, what): print('ok  ' if ok else 'FAIL', what); ok or bad.append(what)
with sync_playwright() as p:
    port = serve()
    for w, h, touch in [(734, 244, True), (844, 390, True), (393, 740, True), (1280, 720, False)]:
        n = f'{w}x{h}'; b = p.chromium.launch(); pg = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, device_scale_factor=2 if touch else 1).new_page(); pg.on('pageerror', lambda e: bad.append(str(e))); click = pg.tap if touch else pg.click
        shot = lambda k: pg.screenshot(path=str(OUT / f'rain-{n}-{k}.png')); pg.goto(f'http://127.0.0.1:{port}/rainbreaker/'); pg.wait_for_function('window.__k'); pg.wait_for_timeout(300); pg.evaluate('__k.G.manual = true'); click('#wketch'); shot('title')
        for s in ['#go', '#wpim', '#wketch']: r = pg.locator(s).bounding_box(); need(r['y'] >= 0 and r['y'] + r['height'] <= h and r['x'] + r['width'] <= w, f'{n} {s} on screen')
        click('#go'); step = lambda k: pg.evaluate('n => { for (let i = 0; i < n; i++) __k.tick(); __k.render(); }', k); step(30); need(pg.evaluate('__k.S.who') == 'ketch', f'{n} starts as Ketch')
        if touch:
            cd = pg.context.new_cdp_session(pg); mid = lambda s: (lambda r: {'x': r['x'] + r['width'] / 2, 'y': r['y'] + r['height'] / 2})(pg.locator(s).bounding_box())
            def hold(*ids): cd.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{**mid(s), 'id': i} for i, s in enumerate(ids)]})
            def lift(): cd.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            x = pg.evaluate('__k.P.x'); hold('#tRight'); step(30); need(pg.evaluate('__k.P.x') > x + 30, f'{n} thumb moves the hero'); hold('#tRight', '#tJump'); step(6); need(not pg.evaluate('__k.P.ground'), f'{n} two thumbs: run and jump'); shot('play'); lift(); step(60)
            hold('#tFire'); step(2); lift(); hold('#tDash'); step(5); k = pg.evaluate('[__k.P.dash, !!__k.P.atk]'); need(k[0] > 0 and not k[1], f'{n} slash then dash cancels by touch {k}'); lift(); step(40)
        else: shot('play')
        click('#tPause'); pg.wait_for_timeout(60); shot('pause'); need(pg.evaluate('__k.G.mode') == 'pause', f'{n} pauses'); click('#resume')
        pg.evaluate("""() => { const k = __k; k.S.lives = 0; k.P.hp = 1; k.P.inv = 0; k.P.y = 900; for (let i = 0; i < 100; i++) k.tick(); }"""); pg.wait_for_timeout(60); shot('over'); need(pg.evaluate('__k.G.mode') == 'over', f'{n} game over'); click('#cont'); step(10); need(pg.evaluate('__k.G.mode + __k.S.lives') == 'play3', f'{n} continue')
        pg.evaluate("""() => { const k = __k; k.begin({ check: 4, midDone: true, ribs: true }); k.G.practice = false; k.P.x = 284 * 16; for (let i = 0; i < 200; i++) { k.P.inv = 9; k.tick(); } k.render(); }"""); shot('boss'); need(pg.evaluate('!!__k.S.boss'), f'{n} boss arrives')
        pg.evaluate("""() => { const k = __k; k.S.boss.hp = 1; k.S.boss.iv = 0; k.S.boss.st = 'stun'; k.S.boss.t = 0; k.S.boss.x = k.P.x + 40; k.P.f = 1; for (let i = 0; i < 360; i++) { k.P.inv = 9; k.G.keys = i % 20 < 4 && i < 60 ? { KeyX: 1 } : {}; k.tick(); } }"""); pg.wait_for_timeout(60); shot('end'); need(pg.evaluate('__k.G.mode') == 'end', f'{n} win screen'); need(pg.evaluate("!!JSON.parse(localStorage.getItem('rainbreaker-save-1')).best.ketch"), f'{n} best time saved'); b.close()
print('FAILED\n' + '\n'.join(bad) if bad else 'ok'); sys.exit(bool(bad))
