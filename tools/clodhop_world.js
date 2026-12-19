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
// Recipe 2: the big island. Same seed must give the same island; lighting it in strips must equal lighting it whole; a build relights correctly.
{ const M = require('../clodhop/world.js'), [a, ta] = time(() => new World(5, 2).growAll()), b = new World(5, 2).growAll(); ok(`big island ${M.W} wide, twice the same`, sum(a.b) === sum(b.b) && sum(a.sun) === sum(b.sun), `${ta} ms`);
  const strips = sum(a.sun) + sum(a.lamp); a.light(); const s1 = a.sun.slice(), l1 = a.lamp.slice(); let diff = 0; for (let i = 0; i < s1.length; i++) { const X = i % (M.W + 2), Z = Math.floor(i / (M.W + 2)) % (M.W + 2); if (X && Z && X <= M.W && Z <= M.W && (b.sun[i] !== s1[i] || b.lamp[i] !== l1[i])) diff++; } ok('  light in strips equals light all at once', diff === 0, diff);
  const B = []; for (let y = 30; y < 40; y++) for (let z = 470; z < 490; z++) for (let x = 470; x < 486; x++) B.push([x, y, z, (x + y + z) % 3 ? 0 : (x + z) % 2 ? 28 : 10]);
  const [, tb] = time(() => b.setMany(B)), ps = b.sun.slice(), pl = b.lamp.slice(); b.light(); let bd = 0; for (let i = 0; i < ps.length; i++) { const X = i % (M.W + 2), Z = Math.floor(i / (M.W + 2)) % (M.W + 2); if (X && Z && X <= M.W && Z <= M.W && (ps[i] !== b.sun[i] || pl[i] !== b.lamp[i])) bd++; } ok('  a whole build relights the same as from scratch', bd === 0, `${bd} differ; ${tb} ms for ${B.length} blocks`);
  const c = new World(5, 2).growAll(b.pack()); ok('  big island saves and loads', sum(c.b) === sum(b.b));
  const n = {}; for (let i = 0; i < a.b.length; i += 5) n[a.b[i]] = (n[a.b[i]] || 0) + 1; ok('  has grass, sand, snow, water, trees, lamps', n[1] > 9000 && n[4] > 9000 && n[14] > 300 && n[13] > 9000 && n[5] > 400 && n[10] > 50, JSON.stringify(n));
  ok('  start spot is clear grass', a.get(Math.floor(a.spawn[0]), a.spawn[1] - 1, Math.floor(a.spawn[2])) === 1, a.spawn.join()); }
const RECIPE1 = '4b5e96b4fb', r1 = new World(42); ok('terrain recipe 1 is unchanged', sum(r1.b) === RECIPE1, sum(new World(42).b));
console.log(bad ? 'FAILED' : 'ok'); process.exit(bad ? 1 : 0);
