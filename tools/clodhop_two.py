"""Usage: python3 tools/clodhop_two.py   Two real browser players on one island: joining, clashes, drops, saves.
Needs a local meeting server: npm install peer in some folder, then set PEER_BIN to its node_modules/.bin/peerjs"""
import os, random, subprocess, sys, time
from playwright.sync_api import sync_playwright
from _site import serve, OUT
bad = []; port = serve(); srv = subprocess.Popen([os.environ.get('PEER_BIN', 'peerjs'), '--host', '127.0.0.1', '--port', '9123', '--path', '/', '--alive_timeout', '4000'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(2)
def ok(n, v, x=''):
    print('ok  ' if v else 'FAIL', n, x); bad.extend([] if v else [n])
SUM = "() => { let h = 0; for (const v of __k.world.b) h = (h * 31 + v) | 0; return h; }"
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-features=WebRtcHideLocalIpsWithMdns']); errs = []
    def page(w, h, touch):
        pg = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch).new_page(); pg.on('pageerror', lambda e: errs.append(str(e) + ' ' + (e.stack or '')[:700])); boot(pg); return pg
    def boot(pg):
        pg.goto(f'http://127.0.0.1:{port}/clodhop/'); pg.wait_for_function("window.__k && !document.querySelector('#go').hidden", timeout=90000); pg.evaluate("() => { const k = __k; k.G.manual = k.G.free = true; k.Net.opts = { host: '127.0.0.1', port: 9123, path: '/', secure: false, config: { iceServers: [] } }; k.Net.quiet = 4; }")
    run = lambda pg, n=30: pg.evaluate(f'for (let i = 0; i < {n}; i++) __k.tick(1 / 60)')
    def same(n):
        for _ in range(40):
            a, c = A.evaluate(SUM), B.evaluate(SUM)
            if a == c and B.evaluate('__k.Net.test.pending') == 0: break
            time.sleep(.1)
        ok(n, a == c and B.evaluate('__k.Net.test.pending') == 0, f'{a} {c}')
    def shot(pg, n): run(pg, 2); pg.evaluate('__k.render()'); pg.screenshot(path=str(OUT / f'two-{n}.png'), timeout=90000)
    D = page(640, 400, False); D.evaluate('__k.Net.opts.port = 9; __k.Net.join("123456")'); D.wait_for_function("__k.Net.state === 'off' && __k.Net.note", timeout=30000); ok('no internet is explained (join)', 'Could not reach' in D.evaluate('__k.Net.note'), D.evaluate('__k.Net.note')); D.evaluate('__k.Net.host()'); D.wait_for_function("__k.Net.state === 'off' && __k.Net.note", timeout=30000); ok('no internet is explained (share)', 'Could not reach' in D.evaluate('__k.Net.note')); D.context.close()
    A = page(1280, 720, False); B = page(844, 390, True); C = page(640, 400, False)
    A.click('#go'); run(A); A.evaluate("() => { const [x, y, z] = __k.world.spawn.map(Math.floor); window.O = [x, y, z]; for (let i = 0; i < 40; i++) __k.apply(x - 4 + i % 8, y + 4, z - 4 + (i >> 3), 16 + i % 9); }")
    A.keyboard.press('p'); A.click('#pMate'); shot(A, 'idle'); A.click('#share'); A.wait_for_function("__k.Net.state === 'waiting'", timeout=20000); code = A.inner_text('#mCode'); ok('code', len(code) == 6 and code.isdigit(), code); shot(A, 'code')
    B.tap('#toMate'); B.fill('#code', '111111' if code != '111111' else '222222'); B.tap('#joinGo'); B.wait_for_function("__k.Net.state === 'off' && __k.Net.note", timeout=20000); ok('wrong code is explained', 'Check the code' in B.inner_text('#mNote'), B.inner_text('#mNote')); shot(B, 'wrong')
    B.fill('#code', code); B.tap('#joinGo'); B.wait_for_function("__k.Net.state === 'live'", timeout=60000); ok('joined', A.evaluate('__k.Net.live()')); same('islands equal after joining')
    C.click('#toMate'); C.fill('#code', code); C.click('#joinGo'); C.wait_for_function("__k.Net.state === 'off' && __k.Net.note", timeout=20000); ok('a third device is turned away', 'Two are already' in C.inner_text('#mNote') and A.evaluate('__k.Net.live()')); C.close()
    B.tap('#go'); A.click('#mPlay'); time.sleep(.4); run(A); run(B); ok('both see each other', A.evaluate('__k.Net.friend.on') and B.evaluate('__k.Net.friend.on'))
    # both change the same few spots at the same moment, many times
    for r in range(25):
        for pg in (A, B): pg.evaluate("s => { let r = s; const n = k => (r = Math.imul(r, 48271) >>> 0, r % k); for (let i = 0; i < 12; i++) __k.apply(60 + n(3), 50 + n(3), 60 + n(2), n(4) ? 1 + n(20) : 0); }", random.randrange(1, 1 << 30))
    same('600 clashing changes end up equal')
    # blocks are never placed inside the other player by the host's rule
    A.evaluate("() => { const [x, y, z] = O; __k.P.pos.set(x + .5, y, z + .5); __k.P.vy = 0; }"); t = B.evaluate("([x, y, z]) => { __k.apply(x, y, z, 3); return __k.world.get(x, y, z); }", A.evaluate('O')); time.sleep(.4); ok('no block inside the other player', A.evaluate('__k.world.get(...O)') == 0 and B.evaluate('o => __k.world.get(...o)', A.evaluate('O')) == 0); same('and both agree')
    # pictures: the friend close by, and the badge when far
    A.evaluate("() => { const k = __k, w = k.world, [x, y, z] = O; for (let a = -8; a < 9; a++) for (let b = -8; b < 9; b++) for (let c = 0; c < 8; c++) k.apply(x + a, 56 + c, z + b, c ? 0 : 1); k.P.pos.set(x + .5, 57, z + 2.5); k.P.yaw = 0; k.P.pitch = -.12; k.P.vy = 0; }"); same('a big build arrives whole')
    B.evaluate("([x, y, z]) => { const P = __k.P; P.pos.set(x + 1.2, 57, z - 1.5); P.yaw = Math.PI + .3; P.pitch = 0; P.vy = 0; }", A.evaluate('O')); run(B, 10); run(A, 10); time.sleep(.4); run(A, 40); run(B, 40); shot(A, 'near'); shot(B, 'nearphone'); A.evaluate('__k.P.yaw = 2.4'); run(A, 5); ok('badge shows when the friend is out of view', A.is_visible('#pal')); shot(A, 'badge')
    B.evaluate('__k.P.pos.set(30, 60, 30); __k.P.fly = true'); time.sleep(.3); run(A, 60); A.keyboard.press('p'); A.click('#visit'); run(A, 2); ok('go to friend', abs(A.evaluate('__k.P.pos.x') - 30) < 1)
    # builds: the phone places a castle, the laptop a big house at the same time, then the phone takes its castle away again
    n0 = A.evaluate('__k.world.edits.size'); B.evaluate("([x, y, z]) => { const k = __k; k.P.pos.set(x + .5, 57, z + 12.5); k.P.yaw = 0; k.P.pitch = -.5; k.P.fly = true; k.tick(1 / 60); k.startBuild(4); k.tick(1 / 60); k.placeBuild(); }", A.evaluate('O'))
    A.evaluate("() => { const k = __k, [x, y, z] = O; k.P.pos.set(x - 20.5, 57, z + 12.5); k.P.yaw = 0; k.P.pitch = -.5; k.P.fly = true; k.tick(1 / 60); k.startBuild(1); k.tick(1 / 60); k.placeBuild(); }")
    same('two builds at once arrive whole on both'); ok('the castle reached the laptop', A.evaluate('__k.world.edits.size') > n0 + 1500, A.evaluate('__k.world.edits.size') - n0)
    B.evaluate('__k.undoBuild()'); same('undo reaches the other device')
    # the connection drops while both keep building, then comes back by itself
    B.evaluate('__k.Net.test.cut()'); B.wait_for_function("__k.Net.state === 'lost'"); A.wait_for_function("__k.Net.state === 'waiting'", timeout=10000)
    A.evaluate('for (let i = 0; i < 30; i++) __k.apply(40 + i, 58, 40, 8)'); B.evaluate('for (let i = 0; i < 30; i++) __k.apply(40 + i, 60, 40, 12)'); B.wait_for_function("__k.Net.state === 'live'", timeout=40000); same('both builds survive a dropped connection'); ok('nothing lost', A.evaluate('__k.world.get(50, 58, 40) === 8 && __k.world.get(50, 60, 40) === 12'))
    # reload the phone: its own saved copy is updated, not duplicated
    B.evaluate('__k.save()'); boot(B); ok('phone kept the island', A.evaluate(SUM) == B.evaluate(SUM)); B.tap('#toMate'); ok('code remembered', B.input_value('#code') == code); A.evaluate('__k.apply(20, 60, 20, 9)'); B.tap('#joinGo'); B.wait_for_function("__k.Net.state === 'live'", timeout=60000); same('rejoined after a reload'); ok('one copy on the phone', B.evaluate('__k.meta.list.length') == 1)
    # host leaves; phone carries on alone, then joins again: the version changed alone is kept as a separate island
    A.keyboard.press('p'); A.click('#quit'); B.wait_for_function("__k.Net.state === 'off'", timeout=20000); B.evaluate('__k.apply(22, 60, 22, 10); __k.save()'); time.sleep(1); A.click('#toMate'); A.click('#share'); A.wait_for_function("__k.Net.state === 'waiting'", timeout=40000); ok('same code next time', A.inner_text('#mCode') == code, A.inner_text('#mCode'))
    B.evaluate("() => { document.querySelector('#toMate').click(); }"); B.tap('#joinGo'); B.wait_for_function("__k.Net.state === 'live'", timeout=60000); l = B.evaluate("__k.meta.list.map(r => r.name)"); ok('solo version kept beside the shared one', len(l) == 2 and any('(mine)' in n for n in l), l); same('equal again'); ok('solo block still in the kept copy', B.evaluate("() => { const r = __k.meta.list.find(r => /mine/.test(r.name)), d = JSON.parse(localStorage.getItem('clodhop-isle-' + r.id)); return unpackEdits(d.edits).some(([i, v]) => i === id(22, 60, 22) && v === 10); }"))
    B.evaluate("() => { for (const m of [5, { k: 'b', i: -1, v: 3 }, { k: 'b', i: 5, v: 99 }, { k: 'p', p: [NaN, 1, 2, 3, 4] }, { k: 'p' }, { k: 'part' }]) __k.Net.test.conn.send(m); }"); time.sleep(.5); ok('nonsense messages are ignored', A.evaluate('__k.Net.live()')); same('still equal')
    b.close()
srv.kill(); bad += errs; print('FAILED ' + str(bad) if bad else 'ok'); sys.exit(bool(bad))
