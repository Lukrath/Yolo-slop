"""Usage: python3 tools/rain_pad.py   Plays Rainbreaker with a pretend controller: menus, hero pick, every button, pause, unplugging."""
import sys
from playwright.sync_api import sync_playwright
from _site import serve, OUT
FAKE = """window.__pad = null; navigator.getGamepads = () => [window.__pad]; window.__plug = id => { window.__pad = { id, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), vibrationActuator: { playEffect: () => { window.__buzz = (window.__buzz || 0) + 1; return Promise.resolve(); } } }; }; window.__b = (i, on) => { const b = window.__pad.buttons[i]; b.pressed = on; b.value = on ? 1 : 0; };"""
bad = []
def need(ok, what): print('ok  ' if ok else 'FAIL', what); ok or bad.append(what)
with sync_playwright() as p:
    port = serve(); b = p.chromium.launch()
    for name, w, h, touch, idn in [('Xbox on a computer', 1280, 720, False, 'Xbox 360 Controller (XInput STANDARD GAMEPAD)'), ('PlayStation on a phone', 844, 390, True, 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)')]:
        pg = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch).new_page(); pg.on('pageerror', lambda e: bad.append(str(e))); pg.add_init_script(FAKE); pg.goto(f'http://127.0.0.1:{port}/rainbreaker/'); pg.wait_for_function('window.__k'); pg.wait_for_timeout(200)
        ev = pg.evaluate; ev('id => __plug(id)', idn)
        def tap(i, ms=70): ev('i => __b(i, true)', i); pg.wait_for_timeout(ms); ev('i => __b(i, false)', i); pg.wait_for_timeout(70)
        mode = lambda: ev('__k.G.mode')
        tap(15); sel = lambda: ev("document.querySelector('.sel')?.id"); need(sel() == 'go', f'{name}: Start is picked first ({sel()})')
        for _ in range(6):
            if sel() == 'wketch': break
            tap(14)
        tap(0); need(ev('__k.S.who') == 'ketch', f'{name}: pick Ketch'); pg.screenshot(path=str(OUT / f'rain-pad-{w}.png'))
        for _ in range(6):
            if sel() == 'go': break
            tap(15)
        tap(0); need(mode() == 'play', f'{name}: start'); pg.wait_for_timeout(150); need(ev('__k.P.ground'), f'{name}: the start press does not also jump')
        x = ev('__k.P.x'); ev('__pad.axes[0] = .9'); pg.wait_for_timeout(350); ev('__pad.axes[0] = 0'); need(ev('__k.P.x') > x + 15, f'{name}: stick moves')
        ev('__b(0, true)'); pg.wait_for_timeout(80); need(not ev('__k.P.ground'), f'{name}: jump'); ev('__b(0, false)'); pg.wait_for_timeout(800)
        ev('__b(2, true)'); pg.wait_for_timeout(50); need(ev('!!__k.P.atk'), f'{name}: slash'); ev('__b(2, false)'); ev('__b(1, true)'); pg.wait_for_timeout(110); need(ev('__k.P.dash > 0 && !__k.P.atk'), f'{name}: dash cancels it'); ev('__b(1, false)'); pg.wait_for_timeout(500)
        ev('__b(3, true)'); pg.wait_for_timeout(60); need(ev("__k.P.atk?.k") == 'rise', f'{name}: rising cut'); ev('__b(3, false)'); pg.wait_for_timeout(900)
        if touch: need(not pg.locator('#ctl').is_visible(), f'{name}: thumb buttons hide')
        tap(9); need(mode() == 'pause', f'{name}: pause'); t = pg.locator('.pd [data-pad=jump]').first.text_content(); need(t == ('Cross' if touch else 'A'), f'{name}: names its own buttons ({t})'); pg.screenshot(path=str(OUT / f'rain-pad-pause-{w}.png')); tap(9); need(mode() == 'play', f'{name}: carry on')
        ev("__k.P.inv = 0; __k.P.hp = 16; __k.S.foes.push({ k: 'lobber', i: 77, x: __k.P.x, y: __k.P.y, hp: 6, f: 1, t: 0, st: 0, on: true, flash: 0 })"); pg.wait_for_timeout(200); need(ev('window.__buzz > 0'), f'{name}: rumbles when hit')
        ev('window.__pad = null'); pg.wait_for_timeout(120); need(mode() == 'pause', f'{name}: unplugging pauses'); pg.close()
    b.close()
print('FAILED\n' + '\n'.join(bad) if bad else 'ok'); sys.exit(bool(bad))
