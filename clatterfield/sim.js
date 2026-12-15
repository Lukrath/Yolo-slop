// All the rules. Pure logic, runs in node (tools/clatter_play.js). game.js draws S and turns S.ev into sound and effects.
// Directions: an angle a points at (sin a, cos a) in x, z. In a swing, positive yaw is to the hero's left.
'use strict';
if (typeof require !== 'undefined' && typeof World === 'undefined') globalThis.World = require('./world.js');
const Sim = (() => {
  const D = Math.PI / 180, { clamp } = World, wrap = a => { a %= 6.2831853; return a > Math.PI ? a - 6.2831853 : a < -Math.PI ? a + 6.2831853 : a; };
  // One description of every swing drives the pose, the steam trail and the hit.
  // key: [time, yaw, pitch, reach, twist, lean, crouch, lift]  degrees for the first angles, metres for crouch and lift.
  // hits: arc = whatever the ladle passes through between a and b; blast = a circle of radius r, d metres ahead, at time a.
  const MOVES = {
    L1: { dur: .46, can: .25, go: [.05, .17, .9], key: [[0, -95, 8, .35, -38, 4, .1, 0], [.07, -125, 14, .3, -55, 2, .16, 0], [.2, 78, -2, .62, 40, 12, .14, 0], [.28, 118, 4, .5, 56, 8, .12, 0], [.46, 70, 10, .35, 25, 3, .06, 0]], hits: [{ a: .085, b: .23, r: 3.5, dmg: 10, push: 4.5, up: 0 }] },
    L2: { dur: .46, can: .24, go: [.05, .16, .9], key: [[0, 112, 6, .42, 50, 5, .12, 0], [.06, 130, 12, .34, 60, 2, .16, 0], [.19, -82, -4, .62, -42, 12, .16, 0], [.27, -118, 2, .5, -55, 8, .12, 0], [.46, -70, 10, .35, -25, 3, .06, 0]], hits: [{ a: .075, b: .22, r: 3.5, dmg: 10, push: 4.5, up: 0 }] },
    L3: { dur: .52, can: .29, go: [.06, .2, 1.2], key: [[0, -100, -4, .4, -45, 6, .2, 0], [.08, -140, -10, .35, -60, 12, .34, 0], [.24, 190, -8, .6, 60, 16, .34, 0], [.32, 236, 0, .5, 30, 8, .2, 0], [.52, 290, 8, .35, 0, 3, .08, 0]], spin: 1, hits: [{ a: .09, b: .28, r: 3.6, dmg: 11, push: 5, up: 1.5 }] },
    L4: { dur: .5, can: .28, go: [.07, .18, 1.3], key: [[0, 60, 30, .3, 30, 0, .05, 0], [.09, 70, 78, .3, 35, -8, 0, 0], [.2, -40, -18, .7, -30, 24, .28, 0], [.28, -62, -24, .6, -40, 20, .26, 0], [.5, -40, 5, .35, -15, 4, .06, 0]], hits: [{ a: .1, b: .24, r: 3.7, wide: 42, dmg: 12, push: 5.5, up: 1 }] },
    L5: { dur: .66, can: .4, go: [.08, .28, 1.6], key: [[0, -80, 10, .35, -40, 4, .2, 0], [.1, -150, 22, .3, -70, 0, .3, .1], [.3, 200, 2, .72, 60, 10, .05, .75], [.4, 260, -6, .6, 40, 12, .2, 0], [.66, 290, 8, .35, 0, 4, .08, 0]], spin: 1, hits: [{ a: .12, b: .37, r: 4.1, dmg: 15, push: 9, up: 4.5, big: 1 }] },
    // the heavy that follows 0, 1, 2 ... 5 lights
    H0: { name: 'Pan Down', dur: .78, can: .6, go: [.14, .3, 1.2], key: [[0, -20, 40, .3, -10, 0, .05, 0], [.16, -10, 118, .4, -8, -14, 0, .12], [.24, -6, 112, .42, -6, -16, 0, .2], [.34, 0, -22, .8, 0, 34, .42, 0], [.48, 0, -24, .78, 0, 32, .4, 0], [.78, -30, 8, .35, -15, 4, .06, 0]], hits: [{ a: .33, kind: 'blast', d: 2.4, r: 3, dmg: 30, push: 5, up: 7, big: 1 }] },
    H1: { name: 'Big Scoop', dur: .66, can: .36, go: [.06, .2, 1], key: [[0, -70, -10, .4, -40, 14, .3, 0], [.1, -100, -34, .45, -58, 22, .44, 0], [.24, 30, 40, .7, 25, -8, 0, .1], [.32, 60, 84, .55, 40, -14, 0, .1], [.66, 0, 30, .35, 0, 2, .05, 0]], hits: [{ a: .12, b: .27, r: 3.9, wide: 50, dmg: 14, push: 1.2, up: 11.5, big: 1 }] },
    H2: { name: 'Clear the Table', dur: .8, can: .58, go: [.1, .2, .3], key: [[0, -90, 4, .4, -45, 6, .2, 0], [.12, -170, 2, .4, -70, 10, .34, 0], [.46, 560, -4, .78, 40, 14, .26, 0], [.56, 620, 4, .6, 40, 8, .16, 0], [.8, 660, 10, .35, 0, 3, .06, 0]], spin: 1, hits: [{ a: .14, b: .3, r: 4.4, dmg: 12, push: 3, up: 1.5 }, { a: .3, b: .5, r: 4.8, dmg: 18, push: 14, up: 5.5, big: 1 }] },
    H3: { name: 'Stir Crazy', dur: 1.3, can: 1.12, steer: 5.4, key: [[0, -90, 4, .45, -20, 6, .16, 0], [.1, -120, -2, .6, -10, 10, .24, 0], [1.04, 1980, -4, .8, 10, 12, .24, 0], [1.12, 2080, 4, .6, 10, 8, .14, 0], [1.3, 2140, 10, .35, 0, 3, .06, 0]], spin: 1, hits: [.12, .27, .42, .57, .72].map(a => ({ a, b: a + .14, r: 3.9, dmg: 8, push: 1.5, up: 2.2, hold: 1 })).concat({ a: .87, b: 1.08, r: 4.4, dmg: 18, push: 11, up: 7, big: 1 }) },
    H4: { name: 'Boil Over', dur: .95, can: .74, go: [.1, .24, .8], key: [[0, 30, 40, .3, 15, 0, 0, 0], [.18, 10, 120, .4, 5, -16, 0, .35], [.26, 5, 112, .42, 3, -18, 0, .45], [.36, 0, -26, .8, 0, 36, .46, 0], [.62, 0, -26, .78, 0, 34, .44, 0], [.95, -30, 8, .35, -15, 4, .06, 0]], hits: [0, 1, 2, 3, 4].map(i => ({ a: .36 + i * .07, kind: 'blast', d: 2.6 + i * 2.6, r: 2.7 + i * .25, dmg: 20, push: 4, up: 10, big: 1, geyser: 1 })) },
    H5: { name: 'Full Helping', dur: 1.25, can: 1.05, go: [.12, .52, 4], key: [[0, 0, 20, .3, 0, 8, .4, 0], [.14, -10, 60, .35, -10, 0, .46, 0], [.34, -10, 125, .42, -8, -18, 0, 2.9], [.46, -5, 120, .42, -4, -20, 0, 3.1], [.6, 0, -30, .8, 0, 38, .5, 0], [.9, 0, -28, .78, 0, 36, .46, 0], [1.25, -30, 8, .35, -15, 4, .06, 0]], hits: [{ a: .59, kind: 'blast', d: 1.6, r: 7.2, dmg: 44, push: 11, up: 10.5, big: 2 }] },
    R1: { name: 'Elbow Room', dur: .58, can: .36, go: [0, .3, 5.2], key: [[0, 10, 0, .3, 30, 18, .3, 0], [.08, 0, -2, .85, -20, 26, .34, 0], [.3, 0, -2, .9, -25, 26, .34, 0], [.58, -40, 8, .35, -15, 4, .06, 0]], hits: [{ a: .04, b: .3, r: 3.7, wide: 34, dmg: 16, push: 10, up: 4, big: 1 }] },
    A1: { dur: .42, can: .24, air: 1, key: [[0, -90, 0, .4, -40, 8, .1, 0], [.06, -130, -10, .4, -55, 10, .16, 0], [.22, 170, -22, .66, 50, 14, .16, 0], [.42, 240, 0, .4, 10, 6, .1, 0]], spin: 1, hits: [{ a: .07, b: .25, r: 3.6, dmg: 11, push: 3, up: 5, hold: 1 }] },
    A2: { name: 'Lid On It', dur: .8, can: .62, air: 2, key: [[0, 0, 70, .35, 0, -8, 0, 0], [.12, 0, 124, .42, 0, -20, 0, 0], [.2, 0, -50, .8, 0, 30, .2, 0], [.5, 0, -28, .8, 0, 34, .46, 0], [.8, -30, 8, .35, -15, 4, .06, 0]], hits: [{ a: .3, land: 1, kind: 'blast', d: 1.4, r: 4.6, dmg: 28, push: 8, up: 8.5, big: 1 }] },
    U: { name: 'Rolling Boil', dur: 3.1, can: 3, steer: 3.4, key: [[0, -90, 10, .4, -30, 0, .3, 0], [.3, -150, 60, .4, -40, -10, .1, 0], [.45, -60, 0, .8, 0, 8, .2, 0], [2.3, 4600, 6, .85, 0, 6, .1, .5], [2.5, 4700, 120, .42, 0, -18, 0, 1.6], [2.62, 4680, -28, .8, 0, 38, .5, 0], [2.85, 4680, -28, .8, 0, 36, .46, 0], [3.1, 4650, 8, .35, -15, 4, .06, 0]], spin: 1, hits: Array.from({ length: 15 }, (_, i) => ({ a: .45 + i * .12, kind: 'blast', d: 0, r: 5.5, dmg: 9, push: -2, up: 3.2, hold: 1, quiet: 1 })).concat({ a: 2.61, kind: 'blast', d: 0, r: 13, dmg: 75, push: 15, up: 13, big: 2 }) },
  };
  const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
  const pose = (m, t, o = []) => { const K = m.key; let i = 1; while (i < K.length - 1 && t > K[i][0]) i++; const a = K[i - 1], b = K[i], u = clamp((t - a[0]) / (b[0] - a[0]), 0, 1), e = K.length > 4 && b[0] - a[0] > .5 ? u : ease(u); for (let j = 1; j < 8; j++) o[j] = a[j] + (b[j] - a[j]) * e; return o; };
  const OFF = [
    { id: 'perc', name: 'Sir Percolot', r: 1.1, hp: 1250, spd: 4.4, hello: 'A cook? I am a knight, madam. I have a lance. And a filter.', bye: 'I feel... quite... drained.', atks: ['lance', 'charge', 'ring'] },
    { id: 'skil', name: 'Dame Skillet', r: 1.25, hp: 1500, spd: 3.6, hello: 'Out of the fire, little chef. And into ME.', bye: 'Well. That has put a dent in my day.', atks: ['swing', 'slam', 'twirl'] },
    { id: 'samo', name: 'The Grand Samovar', r: 2.5, hp: 3800, spd: 2.3, hello: 'I have been simmering for ONE HUNDRED YEARS.', bye: 'Oh. Is it... supper time?', atks: ['stomp', 'jet', 'coals', 'call'] },
  ];
  const EASE = [{ dmg: .4, tok: 2, hp: .8, off: .7, wind: 1.35 }, { dmg: 1, tok: 4, hp: 1, off: 1, wind: 1 }, { dmg: 1.7, tok: 7, hp: 1.35, off: 1.35, wind: .8 }];
  // foe states
  const ST = { GO: 0, WIND: 1, STRIKE: 2, REST: 3, FLINCH: 4, AIR: 5, DOWN: 6, RISE: 7, POP: 8, DIZZY: 9 };
  const G = 24, CELL = 2.5, GX = 84, GZ = 102, head = new Int32Array(GX * GZ), next = new Int32Array(1024);
  let serial = 1;

  const fresh = o => {
    const S = { hard: o?.hard ?? 1, cap: o?.cap ?? 190, rnd: World.rng(o?.seed ?? 5), t: 0, ev: [], foes: [], tele: [], food: [], off: [], ko: 0, chain: 0, chainT: 0, best: 0, downs: 0, slow: 0, gate: false, over: 0, won: false, tok: 0,
      hearths: World.HEARTHS.map(h => ({ ...h, own: h.own || 0, left: h.heat || 0, capsLeft: h.caps || 0, seen: !!h.own, rush: 0 })), pats: World.PATROLS.map(p => ({ x: p[0], z: p[1], n: p[2], done: false })),
      p: { x: 0, y: 0, z: 88, vx: 0, vy: 0, vz: 0, face: Math.PI, hp: 100, max: 100, gauge: 30, mv: null, t: 0, was: 0, combo: 0, buf: '', bufT: 0, inv: 0, dash: 0, dashA: 0, ground: true, hurt: 0, down: 0, stop: 0, run: 0, ph: 0, air: 0, ids: [], flash: 0, dashCd: 0 } };
    S.p.y = World.h(0, 88); for (let i = 0; i < 26; i++) S.foes.push(soldier(S, 0, (S.rnd() - .5) * 16, 80 + S.rnd() * 12, 0)); return S;
  };
  const soldier = (S, team, x, z, kind) => ({ team, kind, x, y: World.h(x, z), z, vx: 0, vy: 0, vz: 0, face: team ? 0 : Math.PI, hp: team ? (kind ? 260 : 40) * EASE[S.hard].hp : 40, st: 0, t: S.rnd() * .5, rot: 0, ax: 0, spin: 0, ring: 2.7 + S.rnd() ** 1.4 * 7, side: S.rnd() < .5 ? -1 : 1, ph: S.rnd() * 6, spd: 3.1 + S.rnd() * 1.1, cd: .8 + S.rnd() * 2.5, hit: 0, frz: 0, flash: 0, tok: false, dead: false, tgt: null, look: S.rnd(), think: S.rnd() * .4, walk: 0, bounce: 0, hearth: -1, size: kind ? 1.65 : .92 + S.rnd() * .16, guard: 0, drop: 0, mine: false });
  const say = (S, who, text) => S.ev.push({ k: 'say', who, text }), banner = (S, a, b, kind) => S.ev.push({ k: 'banner', a, b, kind });
  const officer = (S, i, h) => { const d = OFF[i], hp = d.hp * EASE[S.hard].off; S.off.push({ ...d, i, hp, max: hp, hearth: h, x: S.hearths[h].x, z: S.hearths[h].z - 5, y: World.h(S.hearths[h].x, S.hearths[h].z - 5), face: 0, dent: 0, st: 'in', t: 1.6, atk: '', last: '', n: 0, frz: 0, flash: 0, hit: 0, ph: 0, walk: 0, dead: false, kx: 0, kz: 0, rage: false }); say(S, d.name, d.hello); S.ev.push({ k: 'officer', i }); };

  // ---- landing blows on the Clatter ----
  const knock = (S, f, dx, dz, h, dmg, mine) => {
    f.hp -= dmg; f.flash = 1; if (f.tok) { f.tok = false; S.tok--; } if (mine) f.mine = true;
    const l = Math.hypot(dx, dz) || 1, tough = f.kind === 1; let push = h.push, up = h.up; dx /= l; dz /= l;
    if (f.hp <= 0) { f.dead = true; up = Math.max(up, 4.5 + S.rnd() * 2.5); push = Math.max(push, 6); if (h.hold && push < 0) push = 2; }
    else if (tough) { f.guard += dmg; if (f.guard < 55 && !h.big) { f.st = f.st === ST.WIND ? f.st : ST.FLINCH; f.t = .16; f.vx = dx * push * .25; f.vz = dz * push * .25; return; } f.guard = 0; up *= .6; push *= .6; }
    const j = .8 + S.rnd() * .4; f.vx = dx * push * j; f.vz = dz * push * j;
    if (up > 2 || f.st === ST.AIR) { f.st = ST.AIR; f.vy = Math.max(up, f.st === ST.AIR ? 3.2 : 0) * (.85 + S.rnd() * .3); f.spin = (5 + S.rnd() * 9) * (S.rnd() < .5 ? -1 : 1) * (h.hold ? .5 : 1); f.ax = S.rnd() * 6.28; f.bounce = 1; f.y += .05; } else { f.st = ST.FLINCH; f.t = .42 + S.rnd() * .12; }
  };
  const land = (S, h, x, z, test, ang) => { // apply one hit to everything test() accepts; returns how many
    const p = S.p; let n = 0, ox = 0, oz = 0; const id = h.id;
    for (const f of S.foes) { if (!f.team || f.dead || f.st === ST.POP || f.hit === id || f.y - p.y > 5.5) continue; const dx = f.x - x, dz = f.z - z; if (!test(dx, dz, .45 * f.size, f.y)) continue; f.hit = id; n++; ox += f.x; oz += f.z;
      let kx = f.x - p.x, kz = f.z - p.z; if (h.kind === 'blast' && h.d < 3) { kx = dx || .1; kz = dz || .1; } else if (ang) { const l = Math.hypot(kx, kz) || 1; kx = kx / l + Math.sin(ang + (h.dir || 1) * 1.57) * .55; kz = kz / l + Math.cos(ang + (h.dir || 1) * 1.57) * .55; }
      knock(S, f, kx, kz, h, h.dmg, true); f.frz = h.quiet ? .02 : h.big ? .075 : .045; if (n < 9) S.ev.push({ k: 'hit', x: f.x, y: f.y + .8 * f.size, z: f.z, big: h.big || 0, dx: kx, dz: kz }); }
    for (const b of S.off) { if (b.dead || b.hit === id || b.st === 'in' || b.st === 'out') continue; const dx = b.x - x, dz = b.z - z; if (!test(dx, dz, b.r, b.y)) continue; b.hit = id; n++; const diz = b.st === 'dizzy'; b.hp -= h.dmg * (diz ? 1.8 : 1) * .8; b.flash = 1; b.frz = h.big ? .08 : .045; S.ev.push({ k: 'hit', x: b.x - dx / (Math.hypot(dx, dz) || 1) * b.r * .8, y: b.y + (b.i === 2 ? 1.7 : 1.4), z: b.z - dz / (Math.hypot(dx, dz) || 1) * b.r * .8, big: Math.max(1, h.big || 0), dx, dz, boss: 1 });
      if (!diz) { b.dent += h.big ? (h.quiet ? 2 : 10) : 3; if (b.dent >= 100) { b.dent = 100; b.st = 'dizzy'; b.t = 4.2; drop(S, b); S.ev.push({ k: 'dizzy', x: b.x, z: b.z }); banner(S, 'Dented!', b.name + ' is seeing stars', 'good'); } }
      if (b.hp <= 0) beat(S, b); }
    if (n) { S.chain += n; S.chainT = 2.4; S.best = Math.max(S.best, S.chain); if (!h.quiet) p.gauge = Math.min(100, p.gauge + Math.min(7, n * .55)); S.ev.push({ k: 'smack', n, big: h.big || 0, quiet: h.quiet || 0, x: ox / n, z: oz / n }); if (!h.quiet) p.stop = Math.max(p.stop, (h.big ? .075 : .04) + Math.min(.035, n * .003)); if (h.big && n >= 14) S.slow = Math.max(S.slow, .22); }
    return n; };
  const drop = (S, b) => { for (const t of S.tele) if (t.by === b) t.off = true; };
  const beat = (S, b) => { b.dead = true; b.st = 'out'; b.t = 0; drop(S, b); S.ko++; S.slow = .9; say(S, b.name, b.bye); S.ev.push({ k: 'beat', i: b.i, x: b.x, y: b.y, z: b.z }); const h = S.hearths[b.hearth]; banner(S, b.name + ' clonked!', '', 'good'); for (let i = 0; i < 3; i++) feed(S, b.x + Math.sin(i * 2.1) * 2.5, b.z + Math.cos(i * 2.1) * 2.5); take(S, h); };
  const feed = (S, x, z) => { const o = World.solid(x, z, .5, S.gate); S.food.push({ x: o.x, z: o.z, y: World.h(o.x, o.z), t: 0 }); };
  const take = (S, h) => { if (h.own) return; h.own = 1; h.left = 0; S.ev.push({ k: 'take', x: h.x, z: h.z, y: World.h(h.x, h.z) }); S.p.hp = Math.min(S.p.max, S.p.hp + 35);
    for (const f of S.foes) { const dx = f.x - h.x, dz = f.z - h.z, d = Math.hypot(dx, dz); if (f.team && !f.dead && d < 34) { knock(S, f, dx, dz, { push: 9, up: 9 }, 999, true); f.frz = d * .018; } }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; S.foes.push(soldier(S, 0, h.x + Math.cos(a) * 4, h.z + Math.sin(a) * 4, 0)); }
    const last = h === S.hearths[5]; if (last) { S.won = true; S.over = .01; } else { banner(S, h.name, 'is cooking again!', 'take'); if (!S.gate && S.hearths[2].own && S.hearths[3].own && S.hearths[4].own) { S.gate = true; S.ev.push({ k: 'gate' }); S.gateT = 2.5; } } };

  // ---- the hero ----
  const startMove = (S, id, I) => { const p = S.p, m = MOVES[id]; p.mv = id; p.t = 0; p.was = 0; p.ids = m.hits.map(() => serial++); p.buf = ''; let a = p.face; const l = Math.hypot(I.mx, I.mz); if (l > .2) a = Math.atan2(I.mx, I.mz);
    let best = 1e9, to = a; for (const f of S.foes.concat(S.off)) { if (f.team === 0 || f.dead) continue; const dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz); if (d > 5.5) continue; const w = Math.abs(wrap(Math.atan2(dx, dz) - a)); if (w > (l > .2 ? .6 : 1.1)) continue; const c = d + w * 2.5 - (f.max ? 2 : 0); if (c < best) { best = c; to = Math.atan2(dx, dz); } } p.face = to; p.vx *= .2; p.vz *= .2; if (id === 'U') { p.gauge = 0; p.inv = 3.3; S.ev.push({ k: 'ult' }); } if (m.air) p.air++; S.ev.push({ k: 'swing', id, big: id[0] === 'H' || id === 'R1' || id === 'A2' ? 1 : 0 }); };
  const wound = (S, dmg, x, z, hard) => { const p = S.p; if (p.inv > 0 || p.down > 0 || S.over) return false; p.hp -= dmg * EASE[S.hard].dmg; p.flash = 1; S.ev.push({ k: 'hurt', hard, x: p.x, y: p.y + 1, z: p.z }); p.gauge = Math.min(100, p.gauge + 3); const a = Math.atan2(p.x - x, p.z - z);
    if (p.hp <= 0) { p.hp = 0; p.down = 2.6; p.mv = null; S.downs++; p.vx = Math.sin(a) * 6; p.vz = Math.cos(a) * 6; p.vy = 6; p.ground = false; banner(S, 'Clonked!', 'Dust yourself off', 'bad'); S.ev.push({ k: 'down' }); }
    else if (hard) { p.mv = null; p.hurt = .5; p.vx = Math.sin(a) * 9; p.vz = Math.cos(a) * 9; p.vy = 5; p.ground = false; p.inv = 1.1; p.face = a + Math.PI; } else { p.inv = .35; if (!p.mv || p.mv[0] === 'L') { if (!p.mv) { p.hurt = .2; p.vx = Math.sin(a) * 3; p.vz = Math.cos(a) * 3; } } } return true; };
  const hero = (S, dt, I) => { const p = S.p; p.flash = Math.max(0, p.flash - dt * 4); p.inv = Math.max(0, p.inv - dt); p.dashCd = Math.max(0, p.dashCd - dt); p.bufT -= dt; if (p.bufT < 0) p.buf = '';
    for (const k of ['light', 'heavy', 'jump', 'dodge', 'ult']) if (I[k]) { p.buf = k; p.bufT = .4; }
    if (p.stop > 0) { p.stop -= dt; return; }
    let want = Math.hypot(I.mx, I.mz), gx = 0, gz = 0; if (want > 1) { I.mx /= want; I.mz /= want; want = 1; }
    if (S.over) { I = { mx: 0, mz: 0 }; want = 0; p.buf = ''; }
    if (p.down > 0) { p.down -= dt; if (p.down <= 0) { p.hp = p.max * .7; p.inv = 2.5; p.gauge = Math.max(p.gauge, 50); S.ev.push({ k: 'up' }); for (const f of S.foes) { const dx = f.x - p.x, dz = f.z - p.z; if (f.team && !f.dead && Math.hypot(dx, dz) < 7) knock(S, f, dx, dz, { push: 10, up: 6 }, 5, false); } } }
    else if (p.hurt > 0) { p.hurt -= dt; if (p.buf === 'dodge' && p.ground) p.hurt = 0; }
    else {
      const m = p.mv && MOVES[p.mv], open = !m || p.t >= m.can, b = p.buf;
      if (b === 'ult' && p.gauge >= 100 && p.ground && p.mv !== 'U') startMove(S, 'U', I);
      else if (b === 'dodge' && p.dashCd <= 0 && p.mv !== 'U' && (!m || p.t > .1) && p.mv !== 'H5' && p.mv !== 'A2') { p.mv = null; p.combo = 0; p.dash = .3; p.dashCd = .42; p.dashA = want > .2 ? Math.atan2(I.mx, I.mz) : p.face; p.face = p.dashA; p.inv = Math.max(p.inv, .32); p.buf = ''; S.ev.push({ k: 'dodge' }); }
      else if (b === 'jump' && open && p.ground && p.dash <= 0) { p.mv = null; p.combo = 0; p.vy = 9.6; p.ground = false; p.air = 0; p.buf = ''; S.ev.push({ k: 'jump' }); }
      else if ((b === 'light' || b === 'heavy') && open) {
        if (!p.ground) { if (b === 'heavy') { startMove(S, 'A2', I); } else if (p.air < 3) { startMove(S, 'A1', I); p.vy = Math.max(p.vy, 3.6); } }
        else if (p.dash > 0) { p.dash = 0; startMove(S, 'R1', I); p.combo = 0; }
        else if (b === 'heavy') { const n = m && p.mv[0] === 'L' ? p.combo : 0; startMove(S, 'H' + n, I); p.combo = 0; } else { p.combo = m && p.mv[0] === 'L' && p.combo < 5 ? p.combo + 1 : 1; startMove(S, 'L' + p.combo, I); } } }
    if (p.mv) { const m = MOVES[p.mv]; p.was = p.t; p.t += dt; const t0 = p.was, t1 = p.t;
      if (p.mv === 'A2' && !p.ground) { if (t1 > .2) { p.vy = -26; p.t = Math.min(p.t, .29); } else p.vy = Math.max(p.vy, 2); p.vx *= .9; p.vz *= .9; }
      if (m.go && t0 < m.go[1] && t1 > m.go[0]) { const v = m.go[2] / (m.go[1] - m.go[0]); let k = 1; for (const b of S.off) if (!b.dead && Math.hypot(b.x - p.x - Math.sin(p.face) * .5, b.z - p.z - Math.cos(p.face) * .5) < b.r + .9) k = 0; gx = Math.sin(p.face) * v * k; gz = Math.cos(p.face) * v * k; }
      if (m.steer && t1 < m.can) { gx = I.mx * m.steer; gz = I.mz * m.steer; }
      if (!m.steer && want > .2 && t1 < .08) p.face += clamp(wrap(Math.atan2(I.mx, I.mz) - p.face), -6 * dt, 6 * dt);
      const A = pose(m, t0), y0 = A[1], B = pose(m, Math.min(t1, m.dur)), y1 = B[1];
      m.hits.forEach((h, i) => { h.id = p.ids[i]; if (h.kind === 'blast') { if (h.land ? (p.ground && !p.ids['l' + i]) : (t0 < h.a && t1 >= h.a)) { p.ids['l' + i] = 1; const x = p.x + Math.sin(p.face) * h.d, z = p.z + Math.cos(p.face) * h.d; S.ev.push({ k: 'blast', x, z, y: World.h(x, z), r: h.r, big: h.big || 0, geyser: h.geyser, quiet: h.quiet }); land(S, h, x, z, (dx, dz, r) => dx * dx + dz * dz < (h.r + r) ** 2); if (p.mv === 'U' && h.quiet) for (const f of S.foes) { const dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz); if (f.team && !f.dead && d > 3 && d < 13) { f.vx = dx / d * 8; f.vz = dz / d * 8; if (f.st < 4 || f.st === ST.DIZZY) { f.st = ST.FLINCH; if (f.tok) { f.tok = false; S.tok--; } } f.t = .3; } } } }
        else if (t1 > h.a && t0 < h.b) { const m0 = (Math.min(y0, y1) - (h.wide || 14)) * D, m1 = (Math.max(y0, y1) + (h.wide || 14)) * D; h.dir = y1 >= y0 ? 1 : -1; land(S, h, p.x, p.z, (dx, dz, r) => { const d = Math.hypot(dx, dz); if (d > h.r + r) return false; if (d < 1) return true; let a = wrap(Math.atan2(dx, dz) - p.face); a += Math.ceil((m0 - a) / 6.2831853) * 6.2831853; return a <= m1; }, p.face + y1 * D); } });
      if (p.t >= m.dur) { p.mv = null; p.combo = 0; } }
    if (p.dash > 0) { p.dash -= dt; const v = 15 * (.45 + p.dash / .3 * .75); p.vx = Math.sin(p.dashA) * v; p.vz = Math.cos(p.dashA) * v; }
    else if (p.mv) { if (p.ground || gx || gz) { p.vx = gx; p.vz = gz; } }
    else if (p.hurt <= 0 && p.down <= 0) { const v = p.ground ? 7.6 : 6.8, k = 1 - Math.exp(-dt * (p.ground ? 16 : 5)); p.vx += (I.mx * v - p.vx) * k; p.vz += (I.mz * v - p.vz) * k; if (want > .15) p.face += wrap(Math.atan2(I.mx, I.mz) - p.face) * (1 - Math.exp(-dt * 14)); } else if (p.ground) { p.vx *= Math.exp(-dt * 6); p.vz *= Math.exp(-dt * 6); }
    const o = World.solid(p.x + p.vx * dt, p.z + p.vz * dt, .5, S.gate, p.ground); p.x = o.x; p.z = o.z;
    for (const b of S.off) if (!b.dead) { const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz), R = b.r + .45; if (d < R && d > .01) { p.x = b.x + dx / d * R; p.z = b.z + dz / d * R; } }
    const g = World.h(p.x, p.z); if (!p.ground) { p.vy -= G * dt * (p.mv === 'A1' ? .45 : 1); p.y += p.vy * dt; if (p.y <= g) { p.y = g; p.ground = true; p.vy = 0; if (p.mv === 'A1') p.mv = null; S.ev.push({ k: 'land', hard: p.mv === 'A2' }); } } else p.y = g;
    p.run = Math.hypot(p.vx, p.vz); p.ph += p.run * dt * 1.25;
    for (const f of S.food) if (!f.eaten && Math.hypot(f.x - p.x, f.z - p.z) < 1.5 && p.hp < p.max) { f.eaten = 1; p.hp = Math.min(p.max, p.hp + 28); S.ev.push({ k: 'eat', x: f.x, y: f.y + .5, z: f.z }); } S.food = S.food.filter(f => !f.eaten); };

  // ---- the crowd ----
  const grid = S => { head.fill(-1); S.foes.forEach((f, i) => { if (i > 1023) return; const c = (Math.floor((f.x + 105) / CELL)) + Math.floor((f.z + 140) / CELL) * GX; f.c = c; next[i] = head[c]; head[c] = i; }); };
  const near = (S, x, z, r, fn) => { const x0 = Math.max(0, Math.floor((x - r + 105) / CELL)), x1 = Math.min(GX - 1, Math.floor((x + r + 105) / CELL)), z0 = Math.max(0, Math.floor((z - r + 140) / CELL)), z1 = Math.min(GZ - 1, Math.floor((z + r + 140) / CELL)); for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) for (let n = head[i + j * GX]; n >= 0; n = next[n]) fn(S.foes[n]); };
  const crowd = (S, dt) => { const p = S.p, E = EASE[S.hard]; grid(S);
    for (const f of S.foes) { f.flash = Math.max(0, f.flash - dt * 9); if (f.frz > 0) { f.frz -= dt; continue; } f.t -= dt;
      const far = Math.hypot(p.x - f.x, p.z - f.z);
      if (f.st === ST.AIR) { f.vy -= G * .85 * dt; f.x += f.vx * dt; f.z += f.vz * dt; f.y += f.vy * dt; f.rot += f.spin * dt; const g = World.h(f.x, f.z), v = Math.hypot(f.vx, f.vz);
        if (f.team && v > 6.5 && f.y - g < 1.4) near(S, f.x, f.z, 1.2, o => { if (o !== f && o.team && !o.dead && o.st < 4 && o.kind === 0 && Math.hypot(o.x - f.x, o.z - f.z) < 1.1) { knock(S, o, f.vx, f.vz, { push: v * .6, up: 3.4 }, 9, f.mine); o.frz = .02; f.vx *= .75; f.vz *= .75; S.ev.push({ k: 'bowl', x: o.x, y: o.y + .6, z: o.z }); } });
        if (f.y <= g && f.vy < 0) { f.y = g; if (f.bounce > 0 && f.vy < -5) { f.bounce--; f.vy *= -.38; f.vx *= .55; f.vz *= .55; f.spin *= .7; S.ev.push({ k: 'clank', x: f.x, y: g, z: f.z }); } else if (f.dead) { f.st = ST.POP; f.t = .28; S.ev.push({ k: 'pop', x: f.x, y: g + .5, z: f.z, kind: f.kind }); if (f.mine && f.team) clonk(S, f); } else { f.st = ST.DOWN; f.t = .55 + S.rnd() * .5; f.vx = f.vz = 0; f.rot = 1.5; } }
        const o = World.solid(f.x, f.z, .3, S.gate); f.x = o.x; f.z = o.z; continue; }
      if (f.st === ST.POP) { if (f.t <= 0) f.gone = true; continue; }
      if (f.st === ST.DOWN) { if (f.t <= 0) { f.st = ST.RISE; f.t = .35; } continue; }
      if (f.st === ST.RISE) { f.rot = Math.max(0, f.t / .35) * 1.5; if (f.t <= 0) { f.st = 0; f.rot = 0; } continue; }
      if (f.st === ST.FLINCH) { f.vx *= Math.exp(-dt * 7); f.vz *= Math.exp(-dt * 7); if (f.t <= 0) f.st = 0; }
      else if (f.st === ST.WIND) { f.vx = f.vz = 0; const T = f.tgt || p, dx = T.x - f.x, dz = T.z - f.z; f.face += wrap(Math.atan2(dx, dz) - f.face) * Math.min(1, dt * 5); if (f.t <= 0) { f.st = ST.STRIKE; f.t = .16; f.vx = Math.sin(f.face) * 3.5; f.vz = Math.cos(f.face) * 3.5; } }
      else if (f.st === ST.STRIKE) { if (f.t <= 0) { const T = f.tgt || p, dx = T.x - f.x, dz = T.z - f.z, R = f.kind ? 3.1 : 2; if (Math.hypot(dx, dz) < R && Math.abs(wrap(Math.atan2(dx, dz) - f.face)) < .8 && T.y - f.y < 1.1) { if (T === p) wound(S, f.kind ? 12 : 4.5, f.x, f.z, f.kind === 1); else if (T.team !== undefined && !T.dead && T.st !== ST.AIR) knock(S, T, dx, dz, { push: 3.5, up: f.team ? 4 : S.rnd() < .4 ? 4 : 0 }, f.team ? 0 : 7, false); } f.st = ST.REST; f.t = .5 + S.rnd() * .4; f.vx = f.vz = 0; } }
      else if (f.st === ST.REST) { if (f.t <= 0) { f.st = 0; f.cd = f.team ? 1.4 + S.rnd() * 2.2 : .5 + S.rnd(); if (f.tok) { f.tok = false; S.tok--; } } }
      else { // on its feet and choosing
        f.cd -= dt; f.think -= dt; if (f.think <= 0) { f.think = .3 + S.rnd() * .25; let b = null, bd = f.team ? (far < 12 ? 0 : 7) : 13; if (bd) near(S, f.x, f.z, bd, o => { if (o.team === f.team || o.dead || o.st > 4) return; const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < bd) { bd = d; b = o; } }); if (!f.team) for (const o of S.off) if (!o.dead && Math.hypot(o.x - f.x, o.z - f.z) < 9 && !b) b = o; f.tgt = b; }
        if (f.tgt && (f.tgt.dead || f.tgt.gone)) f.tgt = null;
        let tx, tz, keep; const H = f.hearth >= 0 ? S.hearths[f.hearth] : null;
        if (f.tgt) { tx = f.tgt.x; tz = f.tgt.z; keep = f.tgt.max ? f.tgt.r + 1 : 1.5; } else if (!f.team) { const a = f.look * 6.28; tx = p.x - Math.sin(p.face) * 3 + Math.cos(a) * (2.5 + f.ring * .5); tz = p.z - Math.cos(p.face) * 3 + Math.sin(a) * (2.5 + f.ring * .5); keep = .6; }
        else if (far < 30 || !H) { tx = p.x; tz = p.z; keep = f.tok ? (f.kind ? 2.3 : 1.5) : f.ring; } else { const a = f.look * 6.28; tx = H.x + Math.cos(a) * f.ring * 1.4; tz = H.z + Math.sin(a) * f.ring * 1.4; keep = .8; }
        const dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz) || 1, aim = Math.atan2(dx, dz); let vx = 0, vz = 0;
        const sp = f.spd * (f.team ? (d > 11 ? 1.45 : 1) : (d > 5 ? 2 : 1.3)) * (f.kind ? .85 : 1);
        if (d > keep + .25) { const k = Math.min(1, (d - keep) / 1.2); vx = dx / d * sp * k; vz = dz / d * sp * k; } else if (f.team && !f.tok && d < keep - .9) { vx = -dx / d * sp * .55; vz = -dz / d * sp * .55; }
        if (f.team && !f.tgt && far < 11 && !f.tok) { vx += dz / d * f.side * .9; vz -= dx / d * f.side * .9; if (S.rnd() < dt * .25) f.side *= -1; }
        const k = 1 - Math.exp(-dt * 8); f.vx += (vx - f.vx) * k; f.vz += (vz - f.vz) * k; f.face += wrap((d < 14 || !f.team ? aim : Math.atan2(f.vx, f.vz)) - f.face) * (1 - Math.exp(-dt * 8));
        if (f.cd <= 0 && p.down <= 0 && !S.over) { if (f.tgt) { if (d < keep + .5) { f.st = ST.WIND; f.t = .4; } } else if (f.team) { if (f.tok) { if (d < keep + .45) { f.st = ST.WIND; f.t = (f.kind ? .85 : .6) * E.wind; S.ev.push({ k: 'wind', x: f.x, y: f.y + 1.3 * f.size, z: f.z, kind: f.kind }); } } else if (far < 5.5 && S.tok < E.tok) { f.tok = true; S.tok++; } } } 
        if (f.tok && far > 8) { f.tok = false; S.tok--; } }
      // elbow room
      let sx = 0, sz = 0; near(S, f.x, f.z, 1.3, o => { if (o === f || o.st === ST.AIR || o.st === ST.POP) return; const dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz), R = .5 * (f.size + o.size) + .12; if (d < R && d > .001) { const u = (R - d) / d * .5; sx += dx * u; sz += dz * u; } });
      const qx = f.x - p.x, qz = f.z - p.z, qd = Math.hypot(qx, qz), R = .45 + .42 * f.size; if (qd < R && qd > .01 && p.y - f.y < 1.2) { const u = (R - qd) / qd; sx += qx * u; sz += qz * u; }
      f.x += f.vx * dt + clamp(sx, -.12, .12); f.z += f.vz * dt + clamp(sz, -.12, .12); const o = World.solid(f.x, f.z, .4 * f.size, S.gate); f.x = o.x; f.z = o.z; f.y = World.h(f.x, f.z); const v = Math.hypot(f.vx, f.vz); f.walk += (Math.min(1, v / 2.5) - f.walk) * Math.min(1, dt * 10); f.ph += v * dt * 2.6 / f.size; if (f.st < 4 && f.guard) f.guard = Math.max(0, f.guard - dt * 8); }
    const n = S.foes.length; S.foes = S.foes.filter(f => { if (f.gone) return false; const d = Math.hypot(f.x - p.x, f.z - p.z); if (f.team ? (d > 72 && f.kind === 0) : d > 60) { if (f.tok) S.tok--; return false; } return true; }); };
  const clonk = (S, f) => { S.ko++; const p = S.p; p.gauge = Math.min(100, p.gauge + .5); S.ev.push({ k: 'ko', n: S.ko }); if (f.kind) feed(S, f.x, f.z); else if (S.rnd() < .012) feed(S, f.x, f.z);
    let h = null, bd = 34; for (const q of S.hearths) { const d = Math.hypot(q.x - f.x, q.z - f.z); if (!q.own && d < bd) { bd = d; h = q; } } if (h) { if (f.kind && f.hearth >= 0 && S.hearths[f.hearth] === h) h.capsLeft--; h.left = Math.max(0, h.left - (f.kind ? 8 : 1)); ready(S, h); } };
  const ready = (S, h) => { if (h.left > 0 || h.capsLeft > 0 || h.own) return; if (h.boss === undefined) take(S, h); else if (!h.called) { h.called = true; officer(S, h.boss, S.hearths.indexOf(h)); } };
  // keep the field full near you: garrisons around their hearth, patrols on the roads
  const muster = (S, dt) => { const p = S.p; S.musterT = (S.musterT || 0) - dt; if (S.musterT > 0 || S.over) return; S.musterT = .25; let team = 0, pals = 0; for (const f of S.foes) f.team ? f.dead || team++ : pals++;
    const add = (x, z, kind, hearth) => { const o = World.solid(x, z, .5, S.gate); const f = soldier(S, 1, o.x, o.z, kind); f.hearth = hearth; f.face = Math.atan2(p.x - x, p.z - z); S.foes.push(f); team++; };
    S.hearths.forEach((h, i) => { if (h.own || (i === 5 && !S.gate)) return; const d = Math.hypot(p.x - h.x, p.z - h.z); if (d > 50) return; if (!h.seen) { h.seen = true; banner(S, h.name, h.boss === undefined ? 'Clonk its captain and its garrison' : 'Clonk the garrison to call out its officer', 'foe'); for (let c = 0; c < h.caps; c++) add(h.x + (c - .5) * 5, h.z - 3, 1, i); }
      let here = 0, caps = 0; for (const f of S.foes) if (f.team && !f.dead && f.hearth === i) { here++; if (f.kind) caps++; } for (; caps < h.capsLeft; caps++) add(h.x + (caps - .5) * 5, h.z - 4, 1, i); const want = Math.min(h.men, h.called ? 26 : Math.max(12, h.left + 14)), first = !h.full; h.full = true;
      for (let n = Math.min(want - here, first ? 99 : 7); n > 0 && team < S.cap; n--) { const a = Math.atan2(h.x - p.x, h.z - p.z) + (S.rnd() - .5) * (first ? 6.28 : 2.6), r = first ? 3 + S.rnd() * 11 : 17 + S.rnd() * 5; add(h.x + Math.sin(a) * r, h.z + Math.cos(a) * r, 0, i); } });
    for (const q of S.pats) { if (q.done || (q.z < World.GATE && !S.gate) || Math.hypot(p.x - q.x, p.z - q.z) > 44 || team + q.n > S.cap + 20) continue; q.done = true; const a = Math.atan2(p.x - q.x, p.z - q.z); for (let n = 0; n < q.n; n++) { const u = (n % 8 - 3.5) * 1.35, v = Math.floor(n / 8) * 1.4; add(q.x + Math.cos(a) * u - Math.sin(a) * v, q.z - Math.sin(a) * u - Math.cos(a) * v, 0, -1); } }
    if (pals < 22) { let h = null, bd = 48; for (const q of S.hearths) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (q.own && d < bd && d > 12) { bd = d; h = q; } } if (h) for (let i = 0; i < 2; i++) S.foes.push(soldier(S, 0, h.x + S.rnd() * 4 - 2, h.z + S.rnd() * 4 - 2, 0)); } };

  // ---- officers ----
  // A warning is painted on the ground first and the blow lands when it fills. shape: circle r, cone r+ang, line r long and w wide.
  const warn = (S, b, o) => S.tele.push({ t: 0, x: b.x, z: b.z, face: b.face, by: b, dmg: 16, ...o });
  const ATK = {
    lance: (S, b, w) => { for (let i = 0; i < 3; i++) warn(S, b, { shape: 'line', r: 6.5, w: 1.1, face: b.face + (i - 1) * .3, dur: (.75 + i * .22) * w, dmg: 13 }); return (.75 + .44) * w + .7; },
    charge: (S, b, w) => { warn(S, b, { shape: 'line', r: 15, w: 1.6, dur: 1 * w, dmg: 22, rush: 15 }); return 1 * w + 1.1; },
    ring: (S, b, w) => { warn(S, b, { shape: 'circle', r: 5, dur: .95 * w, dmg: 15 }); return .95 * w + .8; },
    swing: (S, b, w) => { warn(S, b, { shape: 'cone', r: 5.2, ang: 1.25, dur: .7 * w, dmg: 16 }); if (b.rage) warn(S, b, { shape: 'cone', r: 5.6, ang: 1.25, dur: 1.25 * w, dmg: 16 }); return (b.rage ? 1.25 : .7) * w + .75; },
    slam: (S, b, w) => { for (let i = 0; i < 3; i++) warn(S, b, { shape: 'circle', x: b.x + Math.sin(b.face) * (3 + i * 3.4), z: b.z + Math.cos(b.face) * (3 + i * 3.4), r: 2.4 + i * .4, dur: (1 + i * .16) * w, dmg: 22 }); return 1.32 * w + 1; },
    twirl: (S, b, w) => { for (let i = 0; i < 4; i++) warn(S, b, { shape: 'circle', r: 4, dur: (.8 + i * .42) * w, dmg: 11, follow: 1 }); b.chase = (.8 + 3 * .42) * w; return (.8 + 3 * .42) * w + 1.2; },
    stomp: (S, b, w) => { warn(S, b, { shape: 'circle', r: 6.5, dur: 1.05 * w, dmg: 20 }); if (b.rage) warn(S, b, { shape: 'circle', r: 10, dur: 1.75 * w, dmg: 20 }); return (b.rage ? 1.75 : 1.05) * w + .9; },
    jet: (S, b, w) => { const s = S.rnd() < .5 ? 1 : -1; for (let i = 0; i < 5; i++) warn(S, b, { shape: 'cone', r: 12, ang: .3, face: b.face + (i - 2) * .5 * s, dur: (.9 + i * .2) * w, dmg: 15 }); return (.9 + .8) * w + 1; },
    coals: (S, b, w) => { for (let i = 0; i < (b.rage ? 11 : 7); i++) { const a = S.rnd() * 6.28, r = i ? 2.5 + S.rnd() * 7 : 0; warn(S, b, { shape: 'circle', x: S.p.x + Math.sin(a) * r, z: S.p.z + Math.cos(a) * r, r: 2.3, dur: (1.1 + i * .11) * w, dmg: 14, coal: 1 }); } return 1.9 * w + .7; },
    call: (S, b) => { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28, f = soldier(S, 1, b.x + Math.sin(a) * 5, b.z + Math.cos(a) * 5, 0); f.st = ST.AIR; f.vy = 8; f.vx = Math.sin(a) * 4; f.vz = Math.cos(a) * 4; f.spin = 6; f.hearth = b.hearth; S.foes.push(f); } S.ev.push({ k: 'call', x: b.x, z: b.z }); return 1.6; } };
  const officers = (S, dt) => { const p = S.p, w = EASE[S.hard].wind;
    for (const b of S.off) { b.flash = Math.max(0, b.flash - dt * 6); if (b.frz > 0) { b.frz -= dt; continue; } b.t -= dt; const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || 1, aim = Math.atan2(dx, dz); b.walk *= Math.exp(-dt * 8);
      if (b.dead) continue; b.rage = b.hp < b.max * .45;
      if (b.st === 'in') { b.face += wrap(aim - b.face) * Math.min(1, dt * 4); if (b.t <= 0) { b.st = 'go'; b.t = .6; } continue; }
      if (b.st === 'dizzy') { if (b.t <= 0) { b.st = 'go'; b.t = .4; b.dent = 0; } continue; }
      if (b.st === 'atk') { if (b.chase > 0) { b.chase -= dt; b.face += wrap(aim - b.face) * Math.min(1, dt * 3); mv(S, b, Math.sin(b.face) * 5 * dt, Math.cos(b.face) * 5 * dt); } if (b.rush > 0) { const v = Math.min(b.rush, 42 * dt); b.rush -= v; mv(S, b, Math.sin(b.face) * v, Math.cos(b.face) * v); b.walk = 1; b.ph += v * 2; } if (b.t <= 0) { b.st = 'go'; b.t = (b.rage ? .35 : .8) * w + S.rnd() * .5; } continue; }
      b.face += wrap(aim - b.face) * (1 - Math.exp(-dt * 5)); const keep = b.r + (b.i === 0 ? 3 : 1.6);
      if (d > keep) { const v = b.spd * (b.rage ? 1.25 : 1) * dt; mv(S, b, dx / d * v, dz / d * v); b.walk = 1; b.ph += b.spd * dt * 2 / b.r; }
      if (b.t <= 0 && d < (b.i === 2 ? 15 : 11) && !S.over && p.down <= 0) { let c = b.atks.filter(a => a !== b.last && !(d > 6.5 && (a === 'ring' || a === 'swing' || a === 'lance' || a === 'stomp')) && !(a === 'call' && S.foes.filter(f => f.team).length > 45)); if (!c.length) c = b.atks; b.atk = b.last = c[Math.floor(S.rnd() * c.length)]; b.face = aim; b.st = 'atk'; b.n = 0; b.t0 = b.t = ATK[b.atk](S, b, w); S.ev.push({ k: 'atk', a: b.atk, i: b.i, x: b.x, z: b.z }); } } 
    for (const t of S.tele) { if (t.off) continue; const b = t.by; if (b.frz > 0) continue; t.t += dt; if (t.follow) { t.x = b.x; t.z = b.z; } if (t.t < t.dur) continue; t.off = true; b.n++; b.blow = S.t; const dx = p.x - t.x, dz = p.z - t.z; S.ev.push({ k: 'boom', shape: t.shape, x: t.x, z: t.z, y: World.h(t.x, t.z), r: t.r, face: t.face, coal: t.coal, ang: t.ang }); if (t.rush) b.rush = t.rush - 2; if (inside(t, dx, dz, .35) && p.y - World.h(p.x, p.z) < 1.3) wound(S, t.dmg, t.x, t.z, true);
      for (const f of S.foes) if (!f.dead && f.st < 5 && inside(t, f.x - t.x, f.z - t.z, .2) && (!f.team || S.rnd() < .25)) knock(S, f, f.x - t.x, f.z - t.z, { push: 6, up: 6 }, 0, false); }
    S.tele = S.tele.filter(t => !t.off); };
  const mv = (S, b, dx, dz) => { const o = World.solid(b.x + dx, b.z + dz, b.r * .8, S.gate); b.x = o.x; b.z = o.z; b.y = World.h(b.x, b.z); };
  const inside = (t, dx, dz, r) => { const d = Math.hypot(dx, dz); if (t.shape === 'circle') return d < t.r + r; if (t.shape === 'cone') return d < t.r + r && Math.abs(wrap(Math.atan2(dx, dz) - t.face)) < t.ang + r / (d + .5); const f = dx * Math.sin(t.face) + dz * Math.cos(t.face), s = Math.abs(dx * Math.cos(t.face) - dz * Math.sin(t.face)); return f > -.5 && f < t.r + r && s < t.w + r; };

  const step = (S, dt, I) => { S.ev.length = 0; dt = Math.min(dt, 1 / 24); S.real = dt; if (S.slow > 0) { S.slow -= dt; dt *= .32; } S.t += dt; if (S.over) S.over += S.real; if (S.chainT > 0 && (S.chainT -= dt) <= 0) S.chain = 0; if (S.gateT > 0) S.gateT -= dt;
    hero(S, dt, I); crowd(S, dt); officers(S, dt); muster(S, dt); };
  const goal = S => { const H = S.hearths; if (S.over) return ['Supper is served', null]; const b = S.off.find(b => !b.dead); if (b) return ['Clonk ' + b.name, b]; if (!H[1].own) return ['Take back Pickle Farm', H[1]]; const L = [2, 3, 4].filter(i => !H[i].own); if (L.length) { let k = L[0]; for (const i of L) if (Math.hypot(H[i].x - S.p.x, H[i].z - S.p.z) < Math.hypot(H[k].x - S.p.x, H[k].z - S.p.z)) k = i; return ['Light ' + L.length + ' more hearth' + (L.length > 1 ? 's' : '') + ' to open the gate', H[k]]; } return [S.p.z > World.GATE ? 'Go through the north gate' : 'Storm the Kettleworks', H[5]]; };
  const rank = S => { const t = S.t / 60, s = (S.ko >= 450) + (S.best >= 150) + (S.downs === 0) + (t < 11) ; return ['Tin', 'Copper', 'Silver', 'Gold', 'Golden Ladle'][s]; };
  return { MOVES, OFF, ST, pose, fresh, step, goal, rank, wrap, D };
})();
if (typeof module !== 'undefined') module.exports = Sim;
