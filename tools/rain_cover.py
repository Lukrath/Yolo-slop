"""Usage: python3 tools/rain_cover.py   Redraws Rainbreaker's cover.jpg and icons from the game's own art."""
import base64, io
from PIL import Image
from playwright.sync_api import sync_playwright
from _site import serve, ROOT
JS = """() => { const k = __k; k.G.vw = 320; const c = document.querySelector('#c'); c.width = 320; k.begin({ who: 'ketch', check: 4, midDone: true, ribs: true }); k.S.foes = []; k.S.p.x = 285 * 16; k.S.arena = 2; k.S.boss = null; const m = k.cam(); k.G.vw = 320; for (let i = 0; i < 3; i++) { k.cam().snap = true; k.tick(); } k.S.p.inv = 1; k.G.mode = 'title'; const g = c.getContext('2d'), cam = k.cam(); cam.x = 280 * 16 - 0; cam.y = 12 * 16 - 170; k.S.p.x = -500; k.render();
 const b = { f: 1, fire: 0, pop: 0, hurt: 0, slide: 0, kick: 0, air: 0, ground: true, dash: 0, run: 0, land: 0, vy: 0, atk: null }; Art.foe(g, { k: 'hull', st: 'claw', t: 9, f: -1, hp: 120 }, 236, 170, 0); Art.hero(g, { ...b, fire: 9 }, 60, 170, 0, { who: 'pim', done: 0 }); Art.shot(g, { k: 'thunder', vx: 1 }, 128, 153, 2); Art.hero(g, { ...b, ground: false, atk: { k: 'air', t: 6 } }, 150, 112, 0, { who: 'ketch', done: 0 });
 const i = Art.mk(64, 64), h = i.getContext('2d'); h.drawImage(c, 250, 60, 64, 64, 0, 0, 64, 64); h.fillStyle = '#ffd9a0'; for (let y = -20; y <= 20; y++) { const w = Math.sqrt(400 - y * y) | 0; h.fillRect(32 - w, 30 + y, w * 2, 1); } h.imageSmoothingEnabled = false; h.save(); h.scale(2, 2); Art.hero(h, { ...b, run: 1 }, 16, 43, 0, { who: 'ketch', done: 0 }); h.restore(); return [c.toDataURL(), i.toDataURL()]; }"""
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_context(viewport={'width': 1280, 'height': 896}).new_page(); pg.on('pageerror', lambda e: print('ERROR', e)); pg.goto(f'http://127.0.0.1:{serve()}/rainbreaker/'); pg.wait_for_function('window.__k'); pg.evaluate('__k.G.manual = true'); cover, icon = [Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB') for u in pg.evaluate(JS)]; b.close()
d = ROOT / 'rainbreaker'; cover.crop((0, 22, 320, 202)).resize((1280, 720), 0).save(d / 'cover.jpg', quality=88)
for n in (180, 192, 512): icon.resize((n, n), 0).save(d / f'icon-{n}.png')
