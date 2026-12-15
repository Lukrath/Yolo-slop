"""Usage: python3 tools/hushwater_play.py   Plays Hushwater's rules end to end in a real browser: doors, crawl holes, hiding, wheels, escape, capture."""
import sys
from playwright.sync_api import sync_playwright
from _site import serve, open_game
JS = """() => { const k = __k, G = k.G, P = k.P, out = {}, run = (s, keys = {}) => { G.keys = keys; for (let i = 0; i < s * 60; i++) k.tick(1 / 60); G.keys = {}; }, at = (x, y, yaw) => { P.pos.set(x * 2 + 1, 0, y * 2 + 1); P.vx = P.vz = 0; P.yaw = yaw; P.crouch = false; run(.05); }; const S = Math.PI, E = -Math.PI / 2;
  G.freeze = true; const quiet = () => { k.B.x = 73; k.B.z = 47; k.B.notice = 0; }; quiet();
  at(5, 6, S); run(2, { KeyW: 1 }); out.shutDoorBlocks = P.pos.z < 15; at(5, 6, S); k.use(); run(3, { KeyW: 1 }); out.openDoorPasses = P.pos.z > 16;
  at(9, 5, E); run(2, { KeyW: 1 }); out.gapBlocksStanding = P.pos.x < 20; at(9, 5, E); P.crouch = true; run(4, { KeyW: 1 }); out.gapFitsCrouched = P.pos.x > 22;
  at(2, 2, 0); k.use(); out.hid = !!P.hide; run(1, { ShiftLeft: 1 }); out.holdsBreath = P.breath; run(9, { ShiftLeft: 1 }); out.runsOutOfAir = !P.breath; k.use(); out.gotOut = !P.hide; P.charge = .2; P.lamp = false;
  at(7, 4, 0); run(.4); G.keys.KeyF = 1; G.lampHeld = 0; for (let i = 0; i < 120; i++) k.tick(1 / 60); G.keys = {}; out.lampWinds = P.charge > .5;
  for (const v of k.B.valves) { P.pos.set((v.front % 43 + .5) * 2, 0, (Math.floor(v.front / 43) + .5) * 2); P.yaw = Math.atan2(v.dx, v.dz); P.crouch = false; run(.1); run(10, { KeyE: 1 }); } out.wheels = k.B.valves.every(v => v.done); out.gateOpens = !!k.M.exit.open; at(39, 27, 0); at(40, 29, E); run(3, { KeyW: 1 }); out.escaped = G.mode === 'over' && k.save.wins === 1 && k.save.best.night > 0;
  k.begin(false); let n = 0; G.freeze = false; for (let j = 0; j < 3; j++) { run(1); k.B.x = P.pos.x; k.B.z = P.pos.z + (j ? -1.2 : 1.2); k.B.mode = 'hunt'; k.B.wait = 0; k.B.seenT = k.B.t; k.B.last = { x: P.pos.x, z: P.pos.z, vx: 0, vz: 0 }; k.B.dir = k.B.look = j ? 0 : Math.PI; for (let i = 0; i < 400 && G.mode === 'play'; i++) k.tick(1 / 60); if (G.mode === 'grab') n++; for (let i = 0; i < 200 && G.mode === 'grab'; i++) k.tick(1 / 60); } out.caughtThreeTimes = n === 3 && G.mode === 'over';
  k.begin(false); const t = performance.now(); run(20); out.msPerStep = +((performance.now() - t) / 1200).toFixed(2); k.render(); out.finite = isFinite(k.cam.position.x) && isFinite(k.body.headPos.y); return out; }"""
with sync_playwright() as p:
    b, pg = open_game(p, serve(), 'hushwater', 960, 540, False); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); r = pg.evaluate(JS); b.close()
bad = [k for k, v in r.items() if v is False] + errs; print(r); print('FAILED ' + str(bad) if bad else 'ok'); sys.exit(bool(bad))
