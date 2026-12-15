// Usage: node tools/clodhop_world.js   Checks Clodhop's island rules without drawing: same seed same island, light after edits, saves, speed.
const { World, BLOCKS, W, H, FULL, at, id, isleName } = require('../clodhop/world.js'); const crypto = require('crypto');
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, x); }, sum = a => crypto.createHash('md5').update(a).digest('hex').slice(0, 10);
const time = f => { const t = performance.now(), r = f(); return [r, +(performance.now() - t).toFixed(1)]; };
for (const seed of [1, 42, 977, 31337]) {
  const [w, grow] = time(() => new World(seed)), [, lit] = time(() => w.light()); ok(`island ${seed} ${isleName(seed)}: twice the same`, sum(w.b) === sum(new World(seed).b), sum(w.b));
  const n = {}; for (const v of w.b) n[v] = (n[v] || 0) + 1; ok('  has moss, caves with lamps, water, trees', n[1] > 5000 && n[10] > 10 && n[13] > 300 && n[5] > 100, JSON.stringify(n));
  let spill = 0; for (let y = 1; y < H; y++) for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) if (w.get(x, y, z) === 13) for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]) if (!w.get(x + a, y + b, z + c)) spill++;
  ok('  no water hanging over air', spill < 1, spill);
  const s = w.spawn.map(Math.floor); ok('  start spot is clear ground', w.get(s[0], s[1] - 1, s[2]) === 1 && !w.get(...s) && !w.get(s[0], s[1] + 1, s[2]), s.join());
  const [f, mesh] = time(() => { let f = 0; for (let c = 0; c < 144; c++) f += w.mesh(c % 12, c / 12 | 0).reduce((a, m) => a + m.length / 32, 0); return f; }); console.log('     ms: grow', grow, 'light', lit, 'all surfaces', mesh, '| faces', f);
}
// Random digging and building: patched light must match light worked out from scratch
const w = new World(42); w.light(); let r = 7, rnd = n => (r = Math.imul(r, 48271) >>> 0, r % n), worst = 0, total = 0, redraw = 0;
for (let i = 0; i < 400; i++) { const x = 70 + rnd(40), z = 70 + rnd(40), y = 8 + rnd(40), v = [0, 0, 0, 3, 10, 9, 13][rnd(7)], [d, t] = time(() => w.set(x, y, z, v)); worst = Math.max(worst, t); total += t; redraw += d.size; }
for (let y = 5; y < 60; y++) w.set(90, y, 90, 0);
const a = sum(w.sun), b = sum(w.lamp); w.light(); ok('light patched after 455 edits equals a full relight', a === sum(w.sun) && b === sum(w.lamp)); console.log('     ms per edit', (total / 400).toFixed(2), 'worst', worst, '| chunks redrawn per edit', (redraw / 400).toFixed(1));
for (let x = 0; x < 2; x++) w.set(x * 191, x * 63, x * 191, 24);
const p = w.pack(), c = new World(42); c.unpack(p); ok('save and load gives the same island', sum(c.b) === sum(w.b) && c.edits.size === w.edits.size, `${w.edits.size} changes, ${p.length} letters`);
let threw = 0; try { new World(42).unpack(btoa('\x05\xc8')); } catch { threw = 1; } ok('damaged save is refused', threw);
// Recipe 1 must never change, or saved islands scramble
const RECIPE1 = '4b5e96b4fb'; ok('terrain recipe 1 is unchanged', sum(new World(42).b) === RECIPE1, sum(new World(42).b));
console.log(bad ? 'FAILED' : 'ok'); process.exit(bad ? 1 : 0);
