// Rainbreaker's rules: level, hero, foes, bosses. Pure logic, no drawing, so tools/rain_play.js can run it in node.
// Distances are pixels, times are 60ths of a second. x is the middle of a body, y is its feet.
'use strict';
const T = 16;
// Ketch's cuts. The blade is live from frame a to b, the next cut may start at link, and it is over at n.
// From frame a+1 a dash, jump or rising cut may CANCEL what is left. arc = blade angle from..to, box = reach [back, front, top, bottom].
const BUCK = { n: 36, live: 16, w: 38, tall: 120 }; // a boss's answer to pogoing: warns for n - live frames, then shocks the space above it
const CUT = {
  c1: { a: 3, b: 7, n: 18, link: 9, dmg: 2, arc: [-135, 48], box: [-8, 41, -38, 2] }, c2: { a: 3, b: 7, n: 19, link: 10, dmg: 2, arc: [70, -112], box: [-8, 43, -42, 2] }, c3: { a: 6, b: 11, n: 32, link: 99, dmg: 5, arc: [-215, 62], box: [-14, 52, -54, 4], heavy: 1 },
  dash: { a: 2, b: 8, n: 17, link: 10, dmg: 3, arc: [-178, 22], box: [-10, 50, -32, 2] }, air: { a: 2, b: 8, n: 15, link: 12, dmg: 2, arc: [-150, 85], box: [-14, 41, -46, 14] }, wall: { a: 2, b: 7, n: 14, link: 12, dmg: 2, arc: [-150, 50], box: [-4, 42, -40, 6] },
  rise: { a: 1, b: 18, n: 27, link: 99, dmg: 4, arc: [110, -88], box: [-8, 33, -60, 0], heavy: 1 }, dive: { a: 2, b: 999, n: 999, link: 999, dmg: 4, arc: [90, 90], box: [-11, 13, -12, 20], heavy: 1 }, stomp: { a: -1, b: -1, n: 12, link: 3, dmg: 0, arc: [90, 90], box: [0, 0, 0, 0] }
};
const TUNE = { run: 1.6, dash: 3.6, dashT: 22, airT: 18, jump: 5.1, grav: .25, fall: 5.6, slide: 1.2, kick: 4.9, kickT: 9, coyote: 5, buffer: 7, hp: 16, lives: 3, inv: 70, c1: 24, c2: 66, popLive: 11, popAll: 30, wallGrace: 8, tide: .75 };

// ---------- the level ----------
// codes: 1 concrete 2 red 3 teal 4 cream 5 steel | 10 thin platform | 20 spikes up, 21 on a right wall, 22 on a left wall, 23 hanging
const Lv = (() => {
  const W = 303, H = 50, g = new Uint8Array(W * H), L = { W, H, g, foes: [], movers: [], crumbles: [], crush: [], gusts: [], checks: [], items: [], hints: [], gates: [], sea: 47.6 * T };
  const B = (x, y, w, h, k = 1) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) g[j * W + i] = k; };
  const tower = (x, w, y, k = 1) => B(x, y, w, H - y, k), foe = (k, x, y) => L.foes.push({ k, x: x * T + 8, y: y * T }), item = (k, x, y) => L.items.push({ k, x: x * T + 8, y: y * T });
  // Pier Nine: learn to jump, dash-jump and wall-kick by needing to
  tower(0, 22, 44); B(13, 42, 3, 2, 3); foe('skiver', 19, 44);
  tower(25, 15, 44); B(30, 42, 4, 2, 2); B(34, 40, 3, 4, 3); foe('gull', 29, 37); foe('gull', 38, 36);
  tower(46, 18, 44); foe('skiver', 50, 44); B(54, 36, 3, 8, 2); foe('bollard', 61, 44);
  // Crane Row: moving loads, rotten planks
  tower(67, 3, 44, 5); foe('gull', 69, 37); L.movers.push({ x0: 72, x1: 77, y0: 43, y1: 43, w: 3, per: 230 });
  tower(81, 5, 41); foe('bollard', 84, 41); foe('gull', 88, 33); for (const [x, y] of [[87, 41], [90, 40], [93, 39]]) L.crumbles.push({ x, y, w: 2 });
  tower(96, 6, 38, 5); foe('lobber', 100, 38); foe('gull', 104, 33);
  // The stamping shed
  tower(106, 64, 44); B(112, 34, 26, 4, 5); item('life', 125, 34); foe('skiver', 109, 44);
  [[115, 0], [120, 70], [126, 30]].forEach(([x, ph]) => L.crush.push({ x, ph, w: 2, top: 38, floor: 44 })); g[43 * W + 118] = 20; B(123, 43, 2, 1, 20); foe('skiver', 130, 44); item('big', 134, 43);
  L.checks.push({ x: 2, y: 44 }, { x: 133, y: 44 });
  B(133, 34, 3, 4, 0); /* drop back in from the roof */ B(136, 0, 2, 38, 5); /* too tall to climb over */ B(138, 28, 22, 2, 5); B(158, 30, 2, 8, 5); L.gates.push({ x: 137, y0: 38, y1: 44 }, { x: 158, y0: 38, y1: 44 });
  item('ribs', 164, 44); L.checks.push({ x: 161, y: 44 });
  // The Blow: wide gaps, and wind that shoves you back
  tower(181, 6, 44); foe('bollard', 185, 44); foe('gull', 177, 35); L.gusts.push({ x0: 186, x1: 218, dir: -1 });
  tower(195, 3, 42, 5); foe('gull', 193, 35); tower(206, 4, 42); foe('lobber', 208, 42); foe('gull', 203, 34); L.movers.push({ x0: 212, x1: 212, y0: 44, y1: 37, w: 3, per: 200 });
  tower(217, 19, 40); L.checks.push({ x: 219, y: 40 }); item('big', 221, 39);
  // The Drain: climb, the sea is coming up behind you
  B(224, 0, 2, 37); /* low enough to grab with a plain jump */ B(220, 31, 4, 2, 5); /* awning: the way is in, not up the outside */ B(234, 14, 2, 36); B(226, 31, 2, 1, 5); B(232, 25, 2, 1, 5); B(226, 19, 2, 1, 5);
  L.shaft = { x0: 226, x1: 234, floor: 40, top: 14 };
  // Rooftops
  tower(234, 11, 14); item('big', 237, 13); foe('skiver', 241, 14); foe('gull', 246, 6); L.crumbles.push({ x: 248, y: 13, w: 2 });
  tower(253, 4, 13, 5); foe('bollard', 255, 13); L.gusts.push({ x0: 257, x1: 272, dir: -1 }); for (const [x, y] of [[260, 13], [264, 11]]) L.crumbles.push({ x, y, w: 2 }); foe('gull', 263, 4);
  tower(268, 35, 12); foe('lobber', 271, 12); L.checks.push({ x: 274, y: 12 }); item('big', 275, 11);
  B(278, 0, 2, 6, 5); B(300, 0, 3, 50, 5); L.gates.push({ x: 279, y0: 6, y1: 12 });
  L.mid = { x0: 138 * T, x1: 158 * T, floor: 44 * T }; L.end = { x0: 280 * T, x1: 300 * T, floor: 12 * T };
  L.hints = [[3, 'jump'], [14, 'charge'], [37, 'dash'], [49, 'wall'], [57, 'pop'], [112, 'stamp'], [187, 'wind'], [222, 'tide']];
  return L;
})();

const Sim = (() => {
  const U = TUNE, { W, H, g } = Lv, rnd = S => (S.r = (Math.imul(S.r, 1664525) + 1013904223) >>> 0) / 4294967296, ev = (S, k, x, y, o) => S.ev.push({ k, x, y, ...o }), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const FOE = { gull: { hp: 2, w: 9, h: 14, dmg: 3 }, skiver: { hp: 4, w: 11, h: 17, dmg: 4 }, bollard: { hp: 6, w: 9, h: 24, dmg: 3 }, lobber: { hp: 6, w: 10, h: 24, dmg: 3 }, clench: { hp: 56, w: 21, h: 34, dmg: 4, boss: 1 }, hull: { hp: 120, w: 25, h: 42, dmg: 4, boss: 1 } };

  // ---------- starting and restarting ----------
  const fresh = o => place({ t: 0, r: 7, time: 0, hits: 0, falls: 0, conts: 0, who: 'pim', lives: U.lives, check: 0, ribs: false, midDone: false, taken: {}, ...o });
  function place(S) {
    const c = Lv.checks[S.check]; S.ev = []; S.shots = []; S.drops = []; S.foes = Lv.foes.map((f, i) => ({ ...f, i, hp: FOE[f.k].hp, f: -1, t: i * 13 % 40, st: 0, on: false, hx: f.x, hy: f.y, vx: 0, vy: 0, flash: 0 }));
    S.crumb = Lv.crumbles.map(() => 0); S.gate = [0, S.midDone ? 0 : 1, 0]; S.arena = 0; S.boss = null; S.tide = null; S.stop = 0; S.done = 0; S.over = false; S.q = {}; S.prev = {}; S.zaps = [];
    S.p = { x: c.x * T, y: c.y * T, vx: 0, vy: 0, f: 1, hp: U.hp, inv: 0, hurt: 0, dead: 0, ground: true, coy: 0, jb: 0, dash: 0, air: 0, airUsed: false, fast: false, kick: 0, wall: 0, slide: 0, charge: 0, fire: 0, pop: 0, atk: null, fb: 0, sb: 0, db: 0, float: false, mov: -1, land: 0, run: 0 }; return S;
  }
  const cont = S => { S.lives = U.lives; S.conts++; S.check = S.midDone ? 2 : 0; return place(S); };

  // ---------- solid things ----------
  const cell = (x, y) => x < 0 ? 1 : x >= W ? 1 : y >= H ? 0 : g[Math.max(0, y) * W + x];
  const solid = (S, x, y) => { const c = cell(x, y); if (c > 0 && c < 10) return true; for (let i = 0; i < 3; i++) { const q = Lv.gates[i]; if (S.gate[i] && x === q.x && y >= q.y0 && y < q.y1) return true; } return false; };
  const hitBox = (S, x, y, w, h) => { for (let j = Math.floor((y - h) / T); j <= Math.floor((y - .001) / T); j++) for (let i = Math.floor((x - w) / T); i <= Math.floor((x + w - .001) / T); i++) if (solid(S, i, j)) return true; return false; };
  const moverAt = (m, t) => { const k = .5 - .5 * Math.cos(t / m.per * Math.PI * 2); return { x: (m.x0 + (m.x1 - m.x0) * k) * T, y: (m.y0 + (m.y1 - m.y0) * k) * T, w: m.w * T }; };
  function move(S, o, w, h, hero) {
    const r = { wall: 0, ground: false, roof: false, mov: -1 }, py = o.y;
    if (o.vx) { o.x += o.vx; if (hitBox(S, o.x, o.y, w, h)) { const s = Math.sign(o.vx); o.x = s > 0 ? Math.floor((o.x + w - .001) / T) * T - w : (Math.floor((o.x - w) / T) + 1) * T + w; r.wall = s; } }
    o.y += o.vy;
    if (o.vy < 0) { if (hitBox(S, o.x, o.y, w, h)) { o.y = (Math.floor((o.y - h) / T) + 1) * T + h; r.roof = true; o.vy = 0; } }
    else {
      if (hitBox(S, o.x, o.y, w, h)) { o.y = Math.floor((o.y - .001) / T) * T; r.ground = true; }
      else if (hero) {
        Lv.crumbles.forEach((c, i) => { const top = c.y * T; if (S.crumb[i] < 26 && o.x + w > c.x * T && o.x - w < (c.x + c.w) * T && py <= top + .01 && o.y >= top) { o.y = top; r.ground = true; if (!S.crumb[i]) { S.crumb[i] = 1; ev(S, 'creak', o.x, top); } } });
        Lv.movers.forEach((m, i) => { const a = moverAt(m, S.t); if (o.x + w > a.x && o.x - w < a.x + a.w && py <= a.y + 3.5 && o.y >= a.y - .01) { o.y = a.y; r.ground = true; r.mov = i; } });
      }
      if (r.ground) o.vy = 0;
    }
    return r;
  }
  const spiked = p => { for (let j = Math.floor((p.y - 24) / T); j <= Math.floor((p.y - 1) / T); j++) for (let i = Math.floor((p.x - 5) / T); i <= Math.floor((p.x + 5) / T); i++) { const c = cell(i, j); if (c < 20) continue; const x = i * T, y = j * T, b = c === 20 ? [x + 2, y + 6, x + 14, y + 16] : c === 21 ? [x + 6, y, x + 16, y + 16] : c === 22 ? [x, y, x + 10, y + 16] : [x + 2, y, x + 14, y + 10]; if (p.x + 5 > b[0] && p.x - 5 < b[2] && p.y > b[1] && p.y - 24 < b[3]) return true; } return false; };
  const gustAt = (S, x) => { for (const q of Lv.gusts) if (x > q.x0 * T && x < q.x1 * T) { const k = S.t % 210; return { dir: q.dir, warn: k >= 80 && k < 115, on: k >= 115 }; } return null; };
  // stamper: waits, shakes, drops, rests, climbs. Returns how far down its face is (0..1) and whether it hurts
  const crushAt = (c, t) => { const k = (t + c.ph) % 150; return k < 55 ? { d: 0 } : k < 78 ? { d: 0, shake: true } : k < 86 ? { d: ((k - 77) / 8) ** 2, hot: true } : k < 108 ? { d: 1, hot: true, hit: k === 86 } : { d: 1 - (k - 108) / 42, hot: k < 120 }; };

  // ---------- the hero ----------
  const popLive = p => p.pop > U.popAll - U.popLive, tall = p => p.dash > 0 && p.ground ? 17 : 28;
  function die(S, how) { const p = S.p; if (p.dead || S.done) return; p.dead = 1; p.hp = 0; S.falls++; ev(S, 'die', p.x, p.y - 14, { how }); }
  function hurt(S, n, sx) { const p = S.p; if (p.inv || p.dead || S.done) return false; p.atk = null; p.hp -= n; S.hits++; p.inv = U.inv; p.hurt = 18; p.dash = p.air = p.pop = p.kick = 0; p.fast = false; p.f = sx > p.x ? 1 : -1; p.vy = -2.2; S.stop = 5; ev(S, 'hurt', p.x, p.y - 14); if (p.hp <= 0) die(S, 'hit'); return true; }
  const shoot = (S, o) => S.shots.push({ vx: 0, vy: 0, g: 0, own: 0, dmg: 3, r: 4, life: 200, k: 'bolt', ...o });
  function fire(S, lv) {
    const p = S.p; if (!lv && S.shots.filter(s => s.own && s.k === 'spark').length >= 3) return; const f = p.slide ? -p.f : p.f, y = p.y - (tall(p) < 20 ? 10 : 17);
    shoot(S, { own: 1, k: ['spark', 'zap', 'thunder'][lv], x: p.x + f * 16, y, vx: f * [5.6, 6, 6.4][lv], dmg: [1, 3, 7][lv], r: [4, 7, 12][lv], life: 70, hit: [] }); p.fire = 16; ev(S, 'fire', p.x + f * 24, y, { lv, f });
  }
  // ---------- Ketch's blade ----------
  const loose = p => !p.atk || p.atk.t > CUT[p.atk.k].a, rooted = p => p.atk && p.ground && !p.dash, swing = (S, k) => { S.p.atk = { k, t: 0, hit: [] }; S.p.fb = S.p.sb = 0; ev(S, 'slash', S.p.x, S.p.y - 16, { c: k }); };
  const cancel = S => { const p = S.p; if (p.atk && p.atk.t < CUT[p.atk.k].n - 2) ev(S, 'cancel', p.x, p.y - 14); p.atk = null; };
  function blade(S, q, dir) {
    const p = S.p; p.fb = q.fire ? 8 : Math.max(0, p.fb - 1); p.sb = q.pop ? 8 : Math.max(0, p.sb - 1); if (p.atk && ++p.atk.t >= CUT[p.atk.k].n) p.atk = null; const a = p.atk, c = a && CUT[a.k], on = p.ground || p.coy;
    if (p.sb && loose(p) && !(a && (a.k === 'rise' || a.k === 'dive'))) { if (on) { if (dir) p.f = dir; cancel(S); p.vy = -5.9; p.ground = false; p.coy = p.dash = 0; p.rise = false; p.mov = -1; swing(S, 'rise'); } else if ((!p.wall || !dir) && !p.spent) { cancel(S); p.air = p.kick = 0; p.fast = false; swing(S, 'dive'); } }
    if (q.pop && p.spent && !on) { p.sb = 0; ev(S, 'spent', p.x, p.y); }
    if (p.atk !== a) return;
    if (p.fb && (!a || a.t >= c.link)) { if (on) { if (dir) p.f = dir; if (p.dash && dir) swing(S, 'dash'); else { p.dash = 0; swing(S, a && a.k === 'c1' ? 'c2' : a && a.k === 'c2' ? 'c3' : 'c1'); } } else swing(S, p.slide0 ? 'wall' : 'air'); }
  }
  function cut(S) {
    const p = S.p, a = p.atk; if (!a) return; const c = CUT[a.k]; if (a.t < c.a || a.t > c.b) return; const f = a.k === 'wall' ? -p.f : p.f, x0 = p.x + (f > 0 ? c.box[0] : -c.box[1]), x1 = p.x + (f > 0 ? c.box[1] : -c.box[0]), y0 = p.y + c.box[2], y1 = p.y + c.box[3];
    for (const e of S.foes) { const d = FOE[e.k]; if (!e.on || e.gone || a.hit.includes(e.i) || e.x + d.w < x0 || e.x - d.w > x1 || e.y < y0 || e.y - d.h > y1) continue; if (e.boss && e.iv) continue; a.hit.push(e.i); const hx = clamp(p.x + f * 26, e.x - d.w, e.x + d.w), hy = clamp(p.y - (a.k === 'dive' ? 0 : 16), e.y - d.h, e.y), ok = strike(S, e, c.dmg, hx, hy, c.heavy, true); if (ok) { S.stop = Math.max(S.stop, c.heavy ? 5 : 3); e.stun = e.boss ? 0 : 12; ev(S, 'gash', hx, hy, { f, c: a.k }); }
      // a shut shell throws you off, with no safe frames and no second dive until you land
      if (a.k === 'dive' && e.boss && !ok) { const s = p.x < e.x ? -1 : 1; p.atk = null; p.vy = -3.2; p.vx = s * 2.9; p.kick = 18; p.f = -s; p.fast = false; p.spent = true; S.stop = Math.max(S.stop, 4); ev(S, 'clang', p.x, p.y, { f: s }); break; }
      // two bounces on a boss, then the dive is spent until you land, and the boss shocks the space above it
      if (a.k === 'dive' && e.boss) { p.streak = (p.streak || 0) + 1; if (p.streak >= 2 && !e.buck && !['dizzy', 'stun', 'rest'].includes(e.st)) { e.buck = BUCK.n; ev(S, 'bristle', e.x, e.y - d.h); } }
      if (a.k === 'dive') { p.vy = -4.7; p.atk = null; p.airUsed = false; p.bounce = 6; p.inv = Math.max(p.inv, e.boss ? 5 : 12); if (e.boss && p.streak >= 2) p.spent = true; break; } }
    for (const s of S.shots) if (!s.own && !s.solid && s.x + s.r > x0 && s.x - s.r < x1 && s.y + s.r > y0 && s.y - s.r < y1) { s.life = 0; if (s.k === 'claw' && S.boss) S.boss.off = false; ev(S, 'clip', s.x, s.y); S.stop = Math.max(S.stop, 2); }
  }
  function hero(S, I) {
    const ket = S.who === 'ketch';
    const p = S.p, q = S.q; S.q = {}; if (p.inv) p.inv--; if (p.fire) p.fire--; if (p.pop) p.pop--; if (p.land) p.land--; p.jb = q.jump ? U.buffer : Math.max(0, p.jb - 1);
    if (p.mov >= 0) { const m = Lv.movers[p.mov], a = moverAt(m, S.t - 1), b = moverAt(m, S.t); p.x += b.x - a.x; p.y = b.y; }
    const dir = p.hurt ? 0 : (I.r ? 1 : 0) - (I.l ? 1 : 0); let vy0 = p.vy; p.slide = 0;
    // charging. On touch (I.auto) it builds by itself, so one thumb can still jump and dash
    const lvl = () => p.charge >= U.c2 ? 2 : p.charge >= U.c1 ? 1 : 0;
    p.slide0 = p.wasSlide; p.wasSlide = 0; p.db = q.dash ? 7 : Math.max(0, p.db - 1); if (p.bounce) p.bounce--;
    if (!p.hurt) {
      if (ket) { q.dash = p.db > 0; if (p.atk && p.atk.k === 'dash' && loose(p) && q.dash) p.dash = 0; if (q.dash && !loose(p)) q.dash = false; }
      if (ket) {} else if (I.auto) { const b = lvl(); if (q.fire) { fire(S, b); p.charge = 0; } else p.charge++; }
      else { if (q.fire) { if (p.charge >= U.c2) { fire(S, 2); p.charge = 0; } else fire(S, 0); } if (I.fire) p.charge++; else { if (lvl()) { if (!p.gift || q.rel) { fire(S, lvl()); p.charge = 0; p.gift = false; } } else p.charge = 0; } }
      if (!ket && (p.charge === U.c1 || p.charge === U.c2)) ev(S, 'charged', p.x, p.y - 14, { lv: lvl() });
      if (!ket && q.pop && !p.pop) { p.pop = U.popAll; ev(S, 'pop', p.x, p.y - 16); }
      if (q.dash && !p.dash && !p.air) { if (dir) p.f = dir; if (p.ground || p.coy) { cancel(S); p.db = 0; p.dash = U.dashT; ev(S, 'dash', p.x, p.y); } else if (S.ribs && !p.airUsed && !p.kick && p.atk?.k !== 'dive') { cancel(S); p.db = 0; p.air = U.airT; p.airUsed = true; p.fast = true; ev(S, 'air', p.x, p.y - 14); } }
      if (ket) blade(S, q, dir);
    }
    if (p.hurt) { p.hurt--; p.vx = -p.f * 1.1; }
    else if (p.kick) { p.kick--; }
    else if (p.dash) { p.dash--; if (!p.atk && ((dir && dir !== p.f) || (!I.dash && p.dash < U.dashT - 8))) p.dash = 0; p.vx = p.f * U.dash; }
    else if (p.air) { p.air--; if (dir && dir !== p.f) p.air = 0; p.vx = p.f * U.dash; }
    else if (ket && rooted(p)) p.vx = p.atk.t < 5 && p.atk.k !== 'stomp' ? p.f * (dir ? 1.5 : .5) : 0;
    else { if (dir && !(p.atk && p.atk.k !== 'air')) p.f = dir; p.vx = dir * (p.fast ? U.dash : U.run); }
    // jumping
    const side = !p.ground && !p.hurt ? (hitBox(S, p.x + 3, p.y - 4, 6, 18) ? 1 : 0) - (hitBox(S, p.x - 3, p.y - 4, 6, 18) ? 1 : 0) : 0; p.wall = side; if (side) { p.wc = U.wallGrace; p.ws = side; } else if (p.wc) p.wc--; if (p.ground) p.wc = 0;
    if (p.jb && !p.hurt && (!ket || loose(p))) {
      if (p.ground || p.coy) { cancel(S); p.vy = -U.jump; p.jb = p.coy = 0; if (p.dash || (I.dash && p.fast)) p.fast = true; p.dash = 0; p.ground = false; p.rise = true; ev(S, 'jump', p.x, p.y); }
      else if (side || p.wc) { const side = p.wall || p.ws; p.wc = 0; p.atk = null; p.vy = -U.kick; p.jb = 0; p.kick = U.kickT; p.fast = !!I.dash; p.air = 0; p.airUsed = false; p.f = side; p.vx = -side * (I.dash ? 3.2 : 1.7); p.rise = true; ev(S, 'kick', p.x + side * 6, p.y - 4, { f: side }); }
    }
    if (p.rise && !I.jump && p.vy < -1.6) { p.vy = -1.6; p.rise = false; } if (p.vy >= 0) p.rise = false;
    if (p.air) p.vy = 0; else if (p.atk && p.atk.k === 'dive') p.vy = p.atk.t < 5 ? -.6 : 6.8; else { p.vy = Math.min(U.fall, p.vy + U.grav); if (popLive(p) && !p.ground && p.vy > .4 && !p.float) p.vy = .4; else if (p.pop === 1) p.float = !p.ground; }
    if (side && dir === side && p.vy > 0 && !p.kick && !p.air && p.atk?.k !== 'dive') { if (p.atk && p.atk.k !== 'wall') p.atk = null; p.wasSlide = 1; p.vy = Math.min(p.vy, U.slide); p.slide = side; p.f = side; p.fast = false; p.airUsed = false; }
    const w = gustAt(S, p.x), keep = p.vx; if (w && w.on && !p.slide) p.vx += w.dir * (p.ground ? .45 : .75);
    const was = p.ground, r = move(S, p, 6, p.hurt ? 26 : 28, true); p.vx = r.wall ? 0 : keep; p.mov = r.mov; if (r.wall && (p.air || p.dash)) p.air = p.dash = 0;
    p.ground = r.ground; if (r.ground) { if (!was && vy0 > 1) { p.land = 6; ev(S, 'land', p.x, p.y); } if (!was && p.atk) { if (p.atk.k === 'dive') { p.atk = { k: 'stomp', t: 0, hit: [] }; ev(S, 'stomp', p.x, p.y); } else if (p.atk.k === 'air' || p.atk.k === 'wall' || p.atk.k === 'rise') p.atk = null; } p.airUsed = p.float = p.spent = false; p.streak = 0; p.kick = 0; if (!p.dash) p.fast = false; p.coy = U.coyote; } else { if (was && p.dash) { p.fast = true; p.dash = 0; } if (p.coy) p.coy--; if (p.vy < 0) p.coy = 0; }
    p.run = p.ground && dir && !p.dash ? p.run + 1 : 0;
    if (S.arena) { const A = S.arena === 1 ? Lv.mid : Lv.end; p.x = clamp(p.x, A.x0 + 6, A.x1 - 6); } p.x = Math.max(8, p.x);
    if (p.y > Lv.sea + 22) die(S, 'sea'); else if (S.tide !== null && p.y > S.tide + 8) { // the rising sea hurts and throws you back up, and falls back a little
      p.inv = 0; if (hurt(S, 3, p.x + p.f)) { ev(S, 'splash', p.x, S.tide); if (!p.dead) { p.hurt = 5; p.vy = -7.2; p.y = S.tide; p.ground = false; p.airUsed = p.spent = false; S.tide += 56; } } } else if (spiked(p)) die(S, 'spike');
    for (const c of Lv.crush) { const k = crushAt(c, S.t); if (Math.abs(p.x - (c.x + c.w / 2) * T) > 400) continue; if (k.hit) ev(S, 'stamp', (c.x + 1) * T, c.floor * T); if (k.hot && p.x + 6 > c.x * T + 2 && p.x - 6 < (c.x + c.w) * T - 2 && p.y - tall(p) < (c.top + (c.floor - c.top) * k.d) * T) hurt(S, 6, p.x + p.f); }
  }

  // ---------- foes ----------
  const inBox = (f, x, y, r) => { const d = FOE[f.k]; return Math.abs(x - f.x) < d.w + r && y > f.y - d.h - r && y < f.y + r; };
  function strike(S, f, n, x, y, big, steel) {
    const shut = (f.k === 'bollard' && f.st === 0 && !(steel && big)) || (f.k === 'hull' && (f.st === 'roll' || f.st === 'tuck')) || f.safe;
    if (shut) { ev(S, 'ping', x, y); return false; } if (f.boss && f.iv) return false;
    f.hp -= n; f.flash = 6; if (f.boss && (big || steel)) f.iv = steel ? 8 : 14; ev(S, 'hit', x, y, { n }); if (big) S.stop = Math.max(S.stop, f.boss ? 4 : 3);
    if (f.hp <= 0) { f.gone = true; ev(S, f.boss ? 'bossdown' : 'boom', f.x, f.y - FOE[f.k].h / 2, { who: f.k }); if (f.boss) { S.shots = S.shots.filter(s => s.own); S.zaps = []; S.stop = 14; S.fall = { k: f.k, x: f.x, y: f.y, f: f.f, t: 0 }; S.boss = null; if (f.k === 'clench') { S.gate = [0, 0, 0]; S.arena = 0; S.midDone = true; S.p.hp = Math.min(U.hp, S.p.hp + 6); } else S.done = 1; } else { const r = rnd(S); if (r < .22) S.drops.push({ k: r < .04 ? 'big' : 'small', x: f.x, y: f.y - 8, vy: -2, t: 0 }); } }
    return true;
  }
  const aim = (S, x, y, v, o) => { const p = S.p, dx = p.x - x, dy = p.y - 14 - y, d = Math.hypot(dx, dy) || 1; shoot(S, { x, y, vx: dx / d * v, vy: dy / d * v, ...o }); };
  const lob = (S, x, y, tx, o) => { const t = 52; shoot(S, { x, y, vx: clamp((tx - x) / t, -3.4, 3.4), vy: -4.3, g: .17, k: 'pot', r: 5, ...o }); };
  const AI = {
    gull(S, f, p) { const dx = p.x - f.x; if (f.st === 0) { f.x = f.hx + Math.sin(f.t / 40) * 18; f.y = f.hy + Math.sin(f.t / 23) * 5; f.f = dx < 0 ? -1 : 1; if (f.t > 30 && Math.abs(dx) < 118 && p.y > f.y) { f.st = 1; f.t = 0; ev(S, 'caw', f.x, f.y); } } else if (f.st === 1) { f.x -= f.f * .4; f.y -= .3; if (f.t > 20) { f.st = 2; f.t = 0; const d = Math.hypot(dx, p.y - 12 - f.y) || 1; f.vx = dx / d * 3.3; f.vy = (p.y - 12 - f.y) / d * 3.3; } } else if (f.st === 2) { f.x += f.vx; f.y += f.vy; f.vy -= .055; if (f.t > 62 || f.y < f.hy - 20) { f.st = 3; f.t = 0; } } else { const ddx = f.hx - f.x, ddy = f.hy - f.y, d = Math.hypot(ddx, ddy); if (d < 4) { f.st = 0; f.t = 0; } else { f.x += ddx / d * 1.7; f.y += ddy / d * 1.7; } } },
    skiver(S, f, p) { const dx = p.x - f.x; const go = v => { const nx = f.x + v, e = Math.sign(v) * 11; if (hitBox(S, nx, f.y - 1, 10, 14) || !solid(S, Math.floor((nx + e) / T), Math.floor((f.y + 4) / T)) || (cell(Math.floor((nx + e) / T), Math.floor((f.y - 4) / T)) >= 20)) return false; f.x = nx; return true; };
      if (f.st === 0) { if (!go(f.f * .7)) f.f *= -1; if (f.t > 24 && Math.abs(dx) < 124 && Math.abs(p.y - f.y) < 40) { f.f = dx < 0 ? -1 : 1; f.st = 1; f.t = 0; ev(S, 'rev', f.x, f.y); } } else if (f.st === 1) { if (f.t > 20) { f.st = 2; f.t = 0; } } else if (f.st === 2) { if (!go(f.f * 3.1) || f.t > 56) { f.st = 3; f.t = 0; } } else if (f.t > 34) { f.st = 0; f.t = 0; } },
    bollard(S, f, p) { f.f = p.x < f.x ? -1 : 1; const near = Math.abs(p.x - f.x) < 168 && Math.abs(p.y - f.y) < 130; if (f.st === 0) { if (f.t > 58 && near) { f.st = 1; f.t = 0; ev(S, 'open', f.x, f.y); } } else { if (f.t === 24 || f.t === 38 || f.t === 52) { aim(S, f.x + f.f * 9, f.y - 19, 2.5, {}); ev(S, 'shot', f.x, f.y - 19); } if (f.t > 84) { f.st = 0; f.t = 0; } } },
    lobber(S, f, p) { f.f = p.x < f.x ? -1 : 1; if (f.t > 74 && Math.abs(p.x - f.x) < 176) { f.t = 0; lob(S, f.x, f.y - 24, p.x, {}); ev(S, 'lob', f.x, f.y - 24); } },
    // Old Clench, the crane claw
    clench(S, f, p) {
      const A = Lv.mid, top = A.floor - 122, mad = f.hp < f.max * .46, next = (s, o) => { f.st = s; f.t = 0; Object.assign(f, o); }; f.safe = f.st === 'in';
      if (f.st === 'in') { f.y = Math.min(top, f.y + 1.4); if (f.y >= top && f.t > 70) next('hover'); }
      else if (f.st === 'hover') { f.x += clamp(p.x - f.x, -1.9, 1.9); if (f.t > (mad ? 34 : 54)) { const o = ['slam', 'sweep', 'drip'].filter(k => k !== f.last), a = o[Math.floor(rnd(S) * o.length)]; f.last = a; if (a === 'slam') next('shake'); else if (a === 'sweep') next('side', { f: p.x < (A.x0 + A.x1) / 2 ? -1 : 1 }); else next('drip', { f: f.x < (A.x0 + A.x1) / 2 ? 1 : -1 }); } }
      else if (f.st === 'shake') { if (f.t === 1) ev(S, 'rev', f.x, f.y); if (f.t > (mad ? 15 : 21)) next('slam'); }
      else if (f.st === 'slam') { f.y += 7.5; if (f.y >= A.floor) { f.y = A.floor; next('rest'); S.stop = 3; ev(S, 'quake', f.x, f.y); for (const s of [-1, 1]) shoot(S, { x: f.x + s * 20, y: f.y - 7, vx: s * 2.7, k: 'wave', r: 7, solid: 1, life: 120 }); } }
      else if (f.st === 'rest') { if (f.t > 40) next('rise'); } else if (f.st === 'rise') { f.y -= 2.6; if (f.y <= top) { f.y = top; next('hover'); } }
      // it sweeps from the far side toward you
      else if (f.st === 'side') { const x = f.f < 0 ? A.x1 - 26 : A.x0 + 26; f.x += clamp(x - f.x, -3.4, 3.4); if (Math.abs(x - f.x) < 1) { f.y = Math.min(A.floor, f.y + 4.4); if (f.y >= A.floor) next('set'); } }
      else if (f.st === 'set') { if (f.t === 1) ev(S, 'rev', f.x, f.y); if (f.t > 24) next('sweep'); } else if (f.st === 'sweep') { f.x += f.f * (mad ? 4 : 3.4); if (f.f < 0 ? f.x < A.x0 + 24 : f.x > A.x1 - 24) { f.x = clamp(f.x, A.x0 + 24, A.x1 - 24); next('rise'); ev(S, 'quake', f.x, f.y); } }
      else if (f.st === 'drip') { f.x += f.f * 2.1; if (f.t % (mad ? 14 : 19) === 6) { shoot(S, { x: f.x, y: f.y + 4, vy: 1, g: .12, k: 'nut', r: 5 }); ev(S, 'shot', f.x, f.y); } if (f.f < 0 ? f.x < A.x0 + 26 : f.x > A.x1 - 26) next('hover'); }
    },
    // Hullabaloo, the hermit crab who lives in a shipping container
    hull(S, f, p) {
      const A = Lv.end, mad = f.hp <= f.max / 2, next = (s, o) => { f.st = s; f.t = 0; Object.assign(f, o); }, face = () => f.f = p.x < f.x ? -1 : 1, lo = A.x0 + 28, hi = A.x1 - 28; f.safe = f.st === 'in' || f.st === 'rage';
      const pick = () => { if (mad && !f.raged) { f.raged = true; next('rage'); ev(S, 'roar', f.x, f.y - 30); return; } const o = (mad ? ['claw', 'tuck', 'leap', 'spit', 'storm'] : ['claw', 'tuck', 'leap', 'spit']).filter(k => k !== f.last); next(f.last = o[Math.floor(rnd(S) * o.length)]); face(); if (f.st === 'claw') f.low = rnd(S) < .5; if (f.st === 'leap') f.n = mad ? 2 : 1; if (f.st === 'tuck') { f.n = mad ? 3 : 2; ev(S, 'rev', f.x, f.y); } };
      if (f.st === 'in') { f.y = Math.min(A.floor, f.y + 5); if (f.y === A.floor && !f.boomed) { f.boomed = true; S.stop = 4; ev(S, 'quake', f.x, f.y); ev(S, 'roar', f.x, f.y - 30); f.t = 0; } if (f.boomed && f.t > 80) next('idle'); }
      else if (f.st === 'rage') { if (f.t > 60) next('storm', { last: 'storm' }); }
      else if (f.st === 'idle') { face(); const d = p.x - f.x; if (Math.abs(d) > 70) f.x = clamp(f.x + f.f * .8, lo, hi); if (f.t > (mad ? 20 : 34)) pick(); }
      // claw: raised claw flies high and comes back low, lowered claw does the opposite
      else if (f.st === 'claw') { const w = mad ? 24 : 32; if (f.t === w) { shoot(S, { k: 'claw', x: f.x + f.f * 26, y: f.y - (f.low ? 9 : 39), vx: f.f * (mad ? 4.6 : 4), r: 8, dmg: 4, life: 400, low: f.low, home: f.i, out: 1 }); ev(S, 'lob', f.x, f.y - 20); f.off = true; } if (f.t > w && !f.off) next('idle'); }
      else if (f.st === 'stun') { if (f.t > 78) next('idle'); }
      else if (f.st === 'tuck') { if (f.t > (mad ? 22 : 30)) next('roll'); }
      else if (f.st === 'roll') { f.x += f.f * (mad ? 4.6 : 3.9); if (f.x < lo || f.x > hi) { f.x = clamp(f.x, lo, hi); f.f *= -1; S.stop = 2; ev(S, 'quake', f.x - f.f * 20, f.y); if (--f.n <= 0) next('dizzy'); } }
      else if (f.st === 'dizzy') { if (f.t > (mad ? 34 : 48)) next('idle'); }
      else if (f.st === 'leap') { const w = mad ? 16 : 24; if (f.t === w) { face(); f.vy = -6.6; f.vx = clamp((p.x - f.x) / 52, -4, 4); ev(S, 'jump', f.x, f.y); } if (f.t > w) { f.vy += .25; f.x = clamp(f.x + f.vx, lo, hi); f.y += f.vy; if (f.y >= A.floor) { f.y = A.floor; S.stop = 3; ev(S, 'quake', f.x, f.y); for (const s of [-1, 1]) shoot(S, { x: f.x + s * 24, y: f.y - 7, vx: s * (mad ? 3.3 : 2.8), k: 'wave', r: 7, solid: 1, life: 130 }); if (--f.n > 0) f.t = 0; else next('dizzy', { t: mad ? 16 : 22 }); } } }
      else if (f.st === 'spit') { const w = mad ? 20 : 28; if (f.t === w || (mad && f.t === w + 26)) { for (const s of [-.28, 0, .28]) { const a = Math.atan2(p.y - 14 - (f.y - 30), p.x - f.x) + s; shoot(S, { x: f.x + f.f * 20, y: f.y - 30, vx: Math.cos(a) * 2.8, vy: Math.sin(a) * 2.8, r: 4 }); } ev(S, 'shot', f.x, f.y - 30); } if (f.t > w + (mad ? 50 : 34)) next('idle'); }
      else if (f.st === 'storm') { if (f.t === 1 || f.t === 62 || f.t === 123) { const o = Math.floor(rnd(S) * 2) * 32 + (f.t === 62 ? 0 : 0), off = f.t === 1 ? (f.o = o) : (f.o = f.o ? 0 : 32); for (let i = 0; i < 5; i++) S.zaps.push({ x: A.x0 + 16 + off + i * 64, t: 0 }); ev(S, 'hum', f.x, f.y - 50); } if (f.t > 180) next('dizzy'); }
    }
  };
  function foes(S) {
    const p = S.p, d0 = p.dead;
    for (const f of S.foes) {
      if (f.gone) continue; const d = FOE[f.k], dx = Math.abs(p.x - f.x), dy = Math.abs(p.y - f.y); if (!f.on) { if (dx < 250 && dy < 230) { f.on = true; f.t = 0; } else continue; } if (!f.boss && (dx > 420 || dy > 420)) continue;
      f.t++; if (f.flash) f.flash--; if (f.iv) f.iv--; if (f.stun) { f.stun--; if (f.k !== 'bollard') f.t--; } else if (!d0) AI[f.k](S, f, p);
      if (f.buck) { f.buck--; if (f.buck === BUCK.live) ev(S, 'shock', f.x, f.y - d.h); if (f.buck < BUCK.live && !p.dead && Math.abs(p.x - f.x) < BUCK.w && p.y < f.y - d.h + 16 && p.y > f.y - d.h - BUCK.tall) hurt(S, 4, f.x); }
      if (!p.dead && !S.done && Math.abs(p.x - f.x) < d.w + 4 && p.y > f.y - d.h + 3 && p.y - tall(p) < f.y - 1) {
        if (popLive(p) && !f.boss) { if (!f.bumped) { f.bumped = true; ev(S, 'parry', p.x + p.f * 12, p.y - 16); S.stop = 5; p.inv = Math.max(p.inv, 16); p.charge = U.c2; p.gift = true; strike(S, f, 3, f.x, f.y - 8, true); } } else hurt(S, d.dmg, f.x);
      } else f.bumped = false;
    }
    S.foes = S.foes.filter(f => !f.gone);
  }
  function shots(S) {
    const p = S.p;
    for (const s of S.shots) {
      s.life--; if (s.k === 'claw' && !s.own) { const f = S.boss, A = Lv.end; if (!f) { s.life = 0; continue; } if (s.out && (s.x < A.x0 + 14 || s.x > A.x1 - 14)) { s.out = 0; s.turn = 14; } if (s.turn) { s.turn--; s.y += ((f.y - (s.low ? 39 : 9)) - s.y) / Math.max(1, s.turn); if (!s.turn) s.vx = Math.sign(f.x - s.x) * Math.abs(s.vx); } else s.x += s.vx; if (!s.out && !s.turn && Math.abs(s.x - f.x) < 24) { s.life = 0; f.off = false; } }
      else { s.vy += s.g; s.x += s.vx; s.y += s.vy; if (!(s.k === 'claw') && solid(S, Math.floor(s.x / T), Math.floor((s.y + (s.g ? s.r : 0)) / T))) { if (!(s.k === 'wave' && false)) { s.life = 0; ev(S, s.own ? 'fizz' : s.g ? 'splat' : 'fizz', s.x, s.y); } } }
      if (s.life <= 0) continue;
      if (s.own) { for (const f of S.foes) { if (f.gone || !f.on || s.hit?.includes(f) || !inBox(f, s.x, s.y, s.r)) continue; const ok = strike(S, f, s.dmg, s.x, s.y, s.dmg >= 3); if (ok && f.gone && s.k === 'thunder') { s.hit.push(f); continue; } s.life = 0; break; } }
      else if (!p.dead && !S.done) {
        const px = p.x, py = p.y - tall(p) / 2;
        if (popLive(p) && !s.solid && Math.abs(s.x - px) < 24 + s.r && Math.abs(s.y - py) < 24 + s.r) {
          ev(S, 'parry', s.x, s.y); S.stop = 5; p.charge = U.c2; p.gift = true; p.inv = Math.max(p.inv, 12); const f = S.boss;
          if (s.k === 'claw') { s.life = 0; if (f) { f.off = false; f.st = 'stun'; f.t = 0; f.y = Lv.end.floor; strike(S, f, 5, f.x, f.y - 20, true); } }
          else { const v = Math.max(4.6, Math.hypot(s.vx, s.vy) * 1.5); let tx = -s.vx, ty = -s.vy, best = 260; for (const e of S.foes) { const d = Math.hypot(e.x - s.x, e.y - 12 - s.y); if (e.on && d < best) { best = d; tx = e.x - s.x; ty = e.y - 12 - s.y; } } const d = Math.hypot(tx, ty) || 1; Object.assign(s, { own: 1, k: 'back', vx: tx / d * v, vy: ty / d * v, g: 0, dmg: 4, r: 6, life: 80, hit: [] }); }
        } else if (Math.abs(s.x - px) < 5 + s.r * .75 && Math.abs(s.y - py) < tall(p) / 2 - 2 + s.r * .75) { if (hurt(S, s.dmg, s.x) && s.k !== 'claw' && s.k !== 'wave') s.life = 0; }
      }
    }
    S.shots = S.shots.filter(s => s.life > 0);
    for (const z of S.zaps) { z.t++; if (z.t === 42) ev(S, 'strike', z.x, Lv.end.floor); if (z.t >= 42 && z.t < 52 && Math.abs(p.x - z.x) < 15) hurt(S, 4, z.x); } S.zaps = S.zaps.filter(z => z.t < 56);
  }
  function stuff(S) {
    const p = S.p; Lv.crumbles.forEach((c, i) => { if (S.crumb[i]) { S.crumb[i]++; if (S.crumb[i] === 26) ev(S, 'snap', (c.x + 1) * T, c.y * T); if (S.crumb[i] > 170) S.crumb[i] = 0; } });
    const grab = (k, x, y) => { if (k === 'life') { S.lives++; ev(S, 'life', x, y); } else if (k === 'ribs') { S.ribs = true; ev(S, 'ribs', x, y); } else { p.hp = Math.min(U.hp, p.hp + (k === 'big' ? 6 : 2)); ev(S, 'heal', x, y); } };
    if (p.dead) return; Lv.items.forEach((o, i) => { if (!S.taken[i] && Math.abs(p.x - o.x) < 15 && Math.abs(p.y - 10 - (o.y - 8)) < 24) { if (o.k === 'big' && p.hp === U.hp) return; S.taken[i] = 1; grab(o.k, o.x, o.y - 8); } });
    for (const d of S.drops) { d.t++; d.vy = Math.min(3, d.vy + .15); if (!hitBox(S, d.x, d.y + d.vy, 4, 8)) d.y += d.vy; else d.vy = 0; if (Math.abs(p.x - d.x) < 14 && Math.abs(p.y - 10 - d.y) < 22) { d.t = 999; grab(d.k, d.x, d.y); } } S.drops = S.drops.filter(d => d.t < 420);
    Lv.checks.forEach((c, i) => { if (i > S.check && p.x > c.x * T && Math.abs(p.y - c.y * T) < 80 && (i !== 2 || S.midDone)) { S.check = i; ev(S, 'check', c.x * T, c.y * T); } });
    if (!S.arena && !S.midDone && p.x > 140 * T && p.x < 158 * T && p.y > 30 * T) { S.arena = 1; S.gate[0] = 1; spawn(S, 'clench', Lv.mid.x0 + 220, Lv.mid.floor - 240); }
    if (!S.arena && p.x > 282 * T && p.y > 2 * T && !S.done) { S.arena = 2; S.gate[2] = 1; spawn(S, 'hull', Lv.end.x0 + 244, Lv.end.floor - 260); }
    const q = Lv.shaft; if (p.x > q.x0 * T && p.x < q.x1 * T && p.y < (q.floor + 1) * T) { if (S.tide === null) { S.tide = (q.floor + 7) * T; ev(S, 'tide', p.x, S.tide); } } else if (p.x > q.x1 * T) S.tideStop = true; if (S.tide !== null) { S.tide = Math.max((q.top + 3) * T, Math.min(S.tide - U.tide, p.x < q.x1 * T ? p.y + 200 : 1e9)); }
  }
  const spawn = (S, k, x, y) => { const f = { k, i: 900, x, y, hp: FOE[k].hp * (S.who === 'ketch' ? 1.6 : 1), max: FOE[k].hp * (S.who === 'ketch' ? 1.6 : 1), f: -1, t: 0, st: 'in', on: true, flash: 0, vx: 0, vy: 0, boss: true }; S.foes.push(f); S.boss = f; ev(S, 'boss', x, y, { who: k }); };

  function step(S, I) {
    const v = S.prev, q = S.q; for (const k of ['jump', 'fire', 'dash', 'pop']) if (I[k] && !v[k]) q[k] = true; if (!I.fire && v.fire) q.rel = true; S.prev = { ...I };
    if (S.over) return; if (S.stop > 0) { S.stop--; return; } S.t++; const p = S.p; if (!S.done) S.time++; if (S.fall && S.fall.t++ > 150) S.fall = null;
    if (S.done) { S.done++; S.q = {}; const r = { l: 0, r: 0 }; hero(S, r); p.charge = 0; return; }
    if (p.dead) { p.dead++; foes(S); shots(S); if (p.dead > 80) { if (S.lives <= 0) { S.over = true; ev(S, 'over', p.x, p.y); } else { S.lives--; const e = S.ev; place(S); S.ev = e; ev(S, 'again', S.p.x, S.p.y); } } return; }
    hero(S, I); if (!p.dead) { cut(S); foes(S); shots(S); stuff(S); }
  }
  const rank = S => { const n = S.falls * 3 + S.conts * 6 + S.hits * .5 + Math.max(0, S.time / 3600 - 4) * 2; return n <= 2 ? 'S' : n <= 8 ? 'A' : n <= 18 ? 'B' : n <= 36 ? 'C' : 'D'; };
  return { fresh, place, cont, step, moverAt, crushAt, gustAt, popLive, tall, rank, cell, FOE, solid };
})();
if (typeof module !== 'undefined') module.exports = { T, TUNE, CUT, BUCK, Lv, Sim };
