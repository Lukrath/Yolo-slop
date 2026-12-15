"""Usage: python3 tools/clodhop_play.py   Plays Clodhop's rules in a real browser: walking, climbing, digging, building, bouncing, flying, swimming, falling, saving, touch."""
import sys
from playwright.sync_api import sync_playwright
from _site import serve, open_game, OUT
JS = """() => { const k = __k, G = k.G, P = k.P, w = k.world, o = {}, run = (s, keys = {}) => { G.keys = keys; for (let i = 0; i < s * 60; i++) k.tick(1 / 60); G.keys = {}; }, put = (x, y, z, yaw = 0, pitch = 0) => { P.pos.set(x, y, z); P.vx = P.vy = P.vz = P.lag = 0; P.fly = false; P.yaw = yaw; P.pitch = pitch; run(.05); };
  for (let x = 80; x < 112; x++) for (let z = 80; z < 112; z++) for (let y = 57; y < 64; y++) w.set(x, y, z, y === 57 ? 3 : 0);          // a flat test deck in the sky
  put(96.5, 58, 100.5); run(2, { KeyW: 1 }); o.walkSpeed = +((100.5 - P.pos.z) / 2).toFixed(2); o.staysOnDeck = Math.abs(P.pos.y - 58) < .01;
  put(96.5, 58, 100.5); let top = 0; G.keys = { Space: 1 }; for (let i = 0; i < 40; i++) { k.tick(1 / 60); top = Math.max(top, P.pos.y); if (i > 5) G.keys = {}; } o.jumpHeight = +(top - 58).toFixed(2);
  for (let x = 94; x < 100; x++) k.apply(x, 58, 96, 3); put(96.5, 58, 99.5); run(.9, { KeyW: 1 }); o.climbsOne = P.pos.y > 58.9; for (let x = 94; x < 100; x++) k.apply(x, 59, 96, 3); put(96.5, 58, 99.5); run(1, { KeyW: 1 }); o.twoHighBlocks = P.pos.z > 97.2 && P.pos.y < 58.1;
  put(96.5, 58, 98.5, 0, -.2); o.digs = k.dig() && !w.get(96, 59, 96); P.pitch = -.6; run(.05); o.reaches = !!k.look(); G.sel = 1; o.builds = k.build(); put(96.5, 58, 104.5, 0, -1.5); o.notInsideMe = !k.build();
  P.pitch = -1.5; G.keys = { Space: 1 }; G.mouse2 = true; for (let i = 0; i < 200; i++) k.tick(1 / 60); G.mouse2 = false; G.keys = {}; run(1); o.pillarJump = P.pos.y > 59.9;
  const boing = h => { for (let y = 0; y < 5; y++) k.apply(90, 57 - y, 90, y < h ? 12 : 3); put(90.5, 60, 90.5); P.pos.y = 60; let t = 0; for (let i = 0; i < 150; i++) { k.tick(1 / 60); if (i > 30) t = Math.max(t, P.pos.y); } return +(t - 58).toFixed(1); }; o.bounce1 = boing(1); o.bounce4 = boing(4); o.higherStack = o.bounce4 > o.bounce1 + 3;
  put(100.5, 58, 100.5); run(.08, { Space: 1 }); run(.08); run(.08, { Space: 1 }); o.flies = P.fly; run(1, { Space: 1 }); const y = P.pos.y; run(1); o.hovers = P.fly && y > 62 && Math.abs(P.pos.y - y) < 1.2; run(3, { ShiftLeft: 1 }); o.landsFromFlying = !P.fly && Math.abs(P.pos.y - 58) < .02;
  put(4.5, 40, 4.5); run(8); o.fallsHome = P.pos.y > 20; let wx; for (let i = 0; i < 192 * 192 && !wx; i++) { const x = i % 192, z = i / 192 | 0; if (w.get(x, 26, z) === 13 && w.get(x, 23, z) === 13) wx = [x, z]; } put(wx[0] + .5, 26, wx[1] + .5); run(.5); o.wet = P.wet; put(wx[0] + .5, 28, wx[1] + .5, 0, -.9); P.fly = true; run(.05); G.sel = 1; o.buildsOnWater = k.build() && k.look().hit[1] === 26; put(wx[0] + .5, 26, wx[1] + .5); run(3, { Space: 1 }); o.floats = P.pos.y > 25.2 && P.pos.y < 28.5;
  let worst = 0; const T = performance.now(); for (let i = 0; i < 60; i++) { const t = performance.now(); k.apply(80 + i % 30, 20 + i % 20, 90 + i % 7, i % 2 ? 10 : 8); worst = Math.max(worst, performance.now() - t); } o.msPerEdit = +((performance.now() - T) / 60).toFixed(1); o.msWorst = +worst.toFixed(1);
  put(96.5, 58, 100.5, 1, .2); o.saved = k.save(); o.saveLetters = localStorage.getItem('clodhop-isle-' + k.isle.id).length; window.__sum = () => { let h = 0; for (const v of k.world.b) h = (h * 31 + v) | 0; return h; }; o.sum = __sum(); return o; }"""
port = serve(); errs = []; bad = []
with sync_playwright() as p:
    b, pg = open_game(p, port, 'clodhop', 960, 540, False); pg.on('pageerror', lambda e: errs.append(str(e))); r = pg.evaluate(JS); print(r)
    if not (4 < r['walkSpeed'] < 5 and 1.2 < r['jumpHeight'] < 1.6): bad.append('speeds')
    pg.reload(); pg.wait_for_function("window.__k && !document.querySelector('#go').hidden", timeout=90000); a = pg.evaluate("() => { let h = 0; for (const v of __k.world.b) h = (h * 31 + v) | 0; return [h, __k.P.pos.x, __k.meta.list.length, __k.isle.name]; }"); print('after reload', a)
    if a[0] != r['sum'] or abs(a[1] - 96.5) > .02 or a[2] != 1: bad.append('reload lost the island')
    # copy out, load it back as a second island, start a third, delete one
    pg.evaluate('__k.G.free = true'); pg.click('#go'); pg.keyboard.press('p')
    with pg.expect_download() as d: pg.click('#copy')
    f = str(OUT / 'copy.json'); d.value.save_as(f); pg.click('#quit'); pg.click('#toIsles'); pg.set_input_files('#file', f); pg.wait_for_function("__k.meta.list.length === 2 && __k.G.mode === 'title'", timeout=60000)
    if pg.evaluate("() => { let h = 0; for (const v of __k.world.b) h = (h * 31 + v) | 0; return h; }") != r['sum']: bad.append('copy differs')
    pg.click('#toIsles'); pg.screenshot(path=str(OUT / 'clodhop-isles.png')); open(OUT / 'junk.json', 'w').write('{"v":1}'); pg.set_input_files('#file', str(OUT / 'junk.json')); pg.wait_for_timeout(1500)
    if 'not a Clodhop' not in pg.inner_text('#islemsg'): bad.append('junk file not refused')
    pg.click('#fresh'); pg.wait_for_function("__k.G.mode === 'title' && __k.isle.seed !== 42", timeout=60000); pg.click('#go'); pg.keyboard.press('e'); pg.screenshot(path=str(OUT / 'clodhop-bag.png')); pg.click('#all button:nth-child(20)'); pg.keyboard.press('p'); pg.screenshot(path=str(OUT / 'clodhop-pause.png')); pg.click('#quit'); pg.click('#toIsles')
    n = pg.evaluate('__k.meta.list.length'); pg.click('.del >> nth=2'); mid = pg.evaluate('__k.meta.list.length'); pg.click('.del >> nth=2'); pg.wait_for_timeout(300); end = pg.evaluate('[__k.meta.list.length, Object.keys(localStorage).length]'); print('islands', n, mid, end)
    if [n, mid, end] != [3, 3, [2, 3]]: bad.append('delete')
    b.close()
    # real touches on a phone-sized screen
    b, pg = open_game(p, port, 'clodhop', 844, 390, True); pg.on('pageerror', lambda e: errs.append(str(e))); c = pg.context.new_cdp_session(pg); pt = lambda t, *a: c.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in a]}); step = lambda n: pg.evaluate(f'for (let i = 0; i < {n}; i++) __k.tick(1 / 60)')
    pg.evaluate("() => { const P = __k.P; P.pos.set(96.5, 59, 110.5); __k.apply(96, 57, 106, 3); for (let x = 90; x < 104; x++) for (let z = 98; z < 116; z++) for (let y = 57; y < 63; y++) __k.world.set(x, y, z, y === 57 ? 3 : 0); P.pos.y = 58; P.yaw = 0; P.pitch = -.7; __k.G.put = __k.G.dug = 0; __k.tick(1 / 60); }"); t = {}
    pt('touchStart', (1, 422, 195)); step(3); pt('touchEnd'); t['tap builds'] = pg.evaluate('[__k.G.put, __k.G.dug]') == [1, 0]
    pt('touchStart', (1, 422, 195)); step(22); pt('touchEnd'); t['hold digs'] = pg.evaluate('__k.G.dug') >= 1; was = pg.evaluate('[__k.G.put, __k.P.yaw]')
    pt('touchStart', (1, 500, 150)); [pt('touchMove', (1, 500 + i * 10, 150)) for i in range(1, 12)]; step(30); pt('touchEnd'); now = pg.evaluate('[__k.G.put, __k.P.yaw]'); t['drag only looks'] = now[0] == was[0] and abs(now[1] - was[1]) > .2
    z = pg.evaluate('__k.P.pos.toArray()'); s = pg.locator('#stick').bounding_box(); x, y = s['x'] + s['width'] / 2, s['y'] + s['height'] / 2; pt('touchStart', (1, x, y)); pt('touchMove', (1, x, y - 45)); j = pg.locator('#tJump').bounding_box(); pt('touchStart', (1, x, y - 45), (2, j['x'] + 30, j['y'] + 30)); step(6); t['move and jump together'] = pg.evaluate('__k.stick.y < -.5 && __k.btn.jump'); step(30); pt('touchEnd'); q = pg.evaluate('__k.P.pos.toArray()'); t['stick moved'] = abs(q[0] - z[0]) + abs(q[2] - z[2]) > 1; step(5); t['all let go'] = pg.evaluate('!__k.btn.jump && __k.stick.y === 0')
    print(t); bad += [k for k, v in t.items() if not v]; b.close()
bad += [k for k, v in r.items() if v is False] + errs; print('FAILED ' + str(bad) if bad else 'ok'); sys.exit(bool(bad))
