// Usage: node tools/rain_play.js route        proves every jump and climb in Rainbreaker can be made, unhurt
//        node tools/rain_play.js mid|end [n]  plays a boss n times at three skill levels and prints how often it is beaten
//        node tools/rain_play.js skips        climbs everywhere it can and fails if a boss room or the Drain can be climbed over
//        node tools/rain_play.js tech         measures Ketch's cancels frame by frame, and fails if one stops working
//        node tools/rain_play.js pogo [n]     tries to beat both bosses with Ketch by doing nothing but diving on them; it must not work
//        node tools/rain_play.js level [n]    plays the stage between the bosses, foes included
//        add a hero name at the end (pim or ketch); pim if left out
// The bot looks ahead by copying the game and trying moves. Lower skill = it reacts late and sometimes does nothing.
const path = require('path'), { T, Lv, Sim, CUT } = require(path.join(__dirname, '../rainbreaker/core.js'));
const copy = S => { const c = JSON.parse(JSON.stringify({ ...S, ev: [], boss: null })); c.boss = S.boss ? c.foes.find(f => f.boss) : null; return c; };
const run = (S, I, n) => { for (let i = 0; i < n && !S.p.dead && !S.over; i++) { Sim.step(S, I); S.ev.length = 0; } return S; };
// how far along the stage: right, then up the Drain, then right again
const prog = S => { const p = S.p; if (p.x < 226 * T) return p.x; if (p.x < 234 * T && p.y > 14 * T + 1) return 226 * T + (40 * T - p.y) * 1.5 + 60; return p.x + 900; };
const mode = process.argv[2] || 'route', N = +process.argv[3] || 12, who = process.argv.includes('ketch') ? 'ketch' : 'pim', ket = who === 'ketch';
const MOVES = []; for (const d of [{ r: 1 }, { l: 1 }, {}]) for (const j of [0, 1]) for (const h of [0, 1]) MOVES.push({ ...d, jump: j, dash: h });

function route(check, goal, ribs, mid, at) {
  let beam = [{ S: Sim.fresh({ check, ribs, midDone: mid }) }], best = 0; const been = new Set(); beam[0].S.foes = []; if (at) { beam[0].S.p.x = at[0] * T; beam[0].S.p.y = at[1] * T; }
  for (let k = 0; k < 700; k++) {
    const seen = new Map(); for (const b of beam) for (const m of MOVES) { const S = run(copy(b.S), m, at ? 4 : 5); if (S.p.dead || S.p.hp < 16) continue; const v = prog(S); if (v >= goal) return { ok: true, secs: (S.t / 60).toFixed(1) }; const key = [S.p.x >> (at ? 2 : 3), S.p.y >> 3, at ? Math.round(S.p.vy) : Math.sign(S.p.vy), S.p.f, S.p.kick > 0, S.p.fast, S.p.airUsed, S.p.dash > 0, (S.t >> 5) % 8].join(); if (been.has(key)) continue; const o = seen.get(key); if (!o || o.v < v) seen.set(key, { S, v }); }
    for (const k of seen.keys()) been.add(k); beam = [...seen.values()].sort((a, b) => b.v - a.v); const spot = {}, keep = beam.filter(b => { const k = (b.S.p.x >> 4) + ',' + (b.S.p.y >> 4); return (spot[k] = (spot[k] || 0) + 1) <= (at ? 60 : 4); }).slice(0, at ? 1500 : 110); for (let i = 70; i < beam.length && keep.length < (at ? 1600 : 170); i += Math.ceil(beam.length / 60)) keep.push(beam[i]); beam = keep; if (!beam.length) return { ok: false, best: best / T }; best = Math.max(best, beam[0].v);
  } return { ok: false, best: (best / T).toFixed(1) };
}
const FIGHT = [], POGO = []; for (const d of [{}, { r: 1 }, { l: 1 }]) for (const a of [{}, { jump: 1 }, { pop: 1 }]) POGO.push({ ...d, ...a }); for (const d of [{}, { r: 1 }, { l: 1 }]) for (const a of [{}, { jump: 1 }, { dash: 1 }, { jump: 1, dash: 1 }, { pop: 1 }]) FIGHT.push({ ...d, ...a }); if (ket) for (const d of [{}, { r: 1 }, { l: 1 }]) for (const a of [{ fire: 1 }, { jump: 1, fire: 1 }, { dash: 1, fire: 1 }]) FIGHT.push({ ...d, ...a });
function play(S, skill, goal, secs, pogo) {
  let chain = 0, now = 0; const live = (S, I, n) => { for (let i = 0; i < n && !S.p.dead && !S.over; i++) { Sim.step(S, I); for (const e of S.ev) { if (e.k === 'bounce' || (e.k === 'gash' && e.c === 'dive')) chain = Math.max(chain, ++now); if (e.k === 'land' || e.k === 'stomp' || e.k === 'hurt') now = 0; } S.ev.length = 0; } };
  let rng = S.r * 7 + 1; const rnd = () => (rng = (Math.imul(rng, 1103515245) + 12345) >>> 0) / 4294967296; let cur = {}, stuck = 0, far = 0; const start = S.falls, gap = [4, 8, 12][skill], lapse = [0, .22, .4][skill], see = [44, 34, 26][skill];
  for (let t = 0; t < secs * 60; t += gap) {
    if (S.p.dead) return { chain, won: false, at: S.p.x / T, hits: S.hits, t: S.time / 60, boss: S.boss && S.boss.hp }; if (goal ? prog(S) >= goal : S.done || S.midDone && !S.ribs) return { chain, won: true, hits: S.hits, hp: S.p.hp, t: S.time / 60 };
    if (rnd() >= lapse) { let top = -1e9; for (const m of pogo ? POGO : FIGHT) { if (pogo && m.pop && S.p.ground) continue; const c = copy(S), h0 = S.p.hp; const I = { ...m, auto: 1 }; run(c, I, 3); I.fire = 0; run(c, I, 9); run(c, { ...m, pop: 0, dash: 0, jump: m.jump, auto: 1 }, see - 12); const bh = c.foes.reduce((n, f) => n + (f.on ? f.hp : 0), 0), dealt = ket ? S.foes.reduce((n, f) => n + (f.on ? f.hp : 0), 0) - bh : 0; let v = dealt * 9 -(h0 - c.p.hp) * 60 - (c.p.dead ? 5000 : 0) + rnd() * 2; if (goal) v += (prog(c) - prog(S)) * .25; const b = c.foes.filter(f => f.on).sort((a, e) => Math.abs(a.x - c.p.x) - Math.abs(e.x - c.p.x))[0]; if (b) { const D = Math.abs(b.x - c.p.x); v -= Math.abs(D - (pogo ? 0 : ket ? 46 : 90)) * (goal ? .02 : .12); if ((b.x - c.p.x) * c.p.f < 0) v -= 6; } if (m.pop) v -= 3; v += c.p.hp * 2; if (v > top) { top = v; cur = m; } } } else cur = { ...cur, pop: 0, jump: rnd() < .5 && cur.jump };
    const b = S.foes.filter(f => f.on && (f.x - S.p.x) * S.p.f > 0 && Math.abs(f.x - S.p.x) < 190 && S.p.y - 17 < f.y + 8 && S.p.y - 17 > f.y - Sim.FOE[f.k].h - 8)[0];
    const shot = pogo ? 0 : ket ? cur.fire : b && S.p.charge >= 66; if (pogo && S.p.ground) cur = { ...cur, pop: 0 }; live(S, { ...cur, fire: shot ? 1 : 0, auto: 1 }, 1); live(S, { ...cur, fire: 0, auto: 1 }, gap - 1);
    if (goal) { if (prog(S) > far + 8) { far = prog(S); stuck = 0; } else if ((stuck += gap) > 1500) return { won: false, stuck: true, at: S.p.x / T, hits: S.hits, t: S.time / 60 }; }
  } return { chain, won: false, at: S.p.x / T, slow: true, hits: S.hits, t: S.time / 60 };
}
let bad = false;
function tech() {
  const setup = () => { const S = Sim.fresh({ who: 'ketch', check: 4, ribs: true, midDone: true }); S.p.x = 287 * T; S.foes = [{ k: 'hull', i: 900, x: 287 * T + 46, y: 12 * T, hp: 9999, f: -1, t: 0, st: 'stun', on: true, flash: 0, boss: true }]; S.arena = 2; S.boss = S.foes[0]; return S; };
  const go = (S, plan, n, see) => { for (let i = 0; i < n; i++) { S.boss && (S.boss.t = 0); S.p.hp = 16; Sim.step(S, plan(i, S) || {}); see && see(i, S); while (S.stop > 0) Sim.step(S, plan(i, S) || {}); S.ev.length = 0; } return S; }, ok = (n, v, d) => { console.log(v ? 'ok  ' : 'FAIL', n, d); bad ||= !v; };
  let S = setup(), free = 0; S.foes = []; S.boss = null; go(S, i => ({ fire: i === 0, r: i > 2 }), 40, (i, s) => { if (!free && i > 2 && !s.p.atk) free = i; }); ok('a slash on its own roots you', free >= 16, `free again on frame ${free}`);
  S = setup(); S.foes = []; S.boss = null; let d = 0; go(S, i => ({ fire: i === 0, dash: i === 1, r: 1 }), 30, (i, s) => { if (!d && s.p.dash && !s.p.atk) d = i; }); ok('dash cancel, pressed early, waits for the hit then goes', d >= CUT.c1.a && d <= CUT.c1.a + 2, `dashing on frame ${d}`);
  S = setup(); S.foes = []; S.boss = null; let j = 0; go(S, i => ({ fire: i === 0, jump: i >= 2 }), 30, (i, s) => { if (!j && !s.p.ground) j = i; }); ok('jump cancel', j && j <= CUT.c1.a + 2, `in the air on frame ${j}`);
  S = setup(); S.foes = []; S.boss = null; let r = 0; go(S, i => ({ fire: i === 0, pop: i === 2 }), 30, (i, s) => { if (!r && s.p.atk && s.p.atk.k === 'rise') r = i; }); ok('rising cut cancels a slash', r && r <= CUT.c1.a + 2, `rising on frame ${r}`);
  S = setup(); S.foes = []; S.boss = null; let l = 0, g = 0; go(S, (i, s) => ({ jump: i < 2, fire: (s.p.vy > 2.5 && s.p.y > 12 * T - 22) || g && i === g + 1 }), 90, (i, s) => { if (i > 4 && s.p.ground && !g) g = i; if (g && !l && s.p.atk && s.p.atk.k === 'c1') l = i; }); ok('landing cancel: air slash, land, slash', l && l - g <= 3, `new slash ${l - g} frames after landing`);
  S = setup(); S.p.x += 20; S.p.y -= 70; S.p.ground = false; S.p.inv = 999; let b = 0, dv = 0; go(S, i => ({ pop: i === 0 }), 60, (i, s) => { if (s.p.atk && s.p.atk.k === 'dive') dv = 1; if (dv && s.p.vy < -3) b = 1; }); ok('dive bounces off what it hits', b, '');
  const rate = plan => { const S = setup(); let x0 = S.p.x, n = 0; for (let i = 0; i < 300; i++) { S.boss.t = 0; S.p.hp = 16; S.p.inv = 9; Sim.step(S, plan(i, S)); n++; if (Math.abs(S.p.x - x0) > 14) S.p.x = x0 + Math.sign(S.p.x - x0) * 14; S.ev.length = 0; } return ((9999 - S.boss.hp) / 5).toFixed(1); };
  const combo = rate(i => ({ fire: i % 2 })), loop = rate((i, s) => { const a = s.p.atk; return a ? { dash: a.hit.length > 0, fire: 0 } : { dash: 0, fire: 1 }; }), slow = rate(i => ({ fire: i % 24 < 2 })); ok('slash-dash-slash beats mashing', +loop > +combo, `damage a second: single slashes ${slow}, mashing the combo ${combo}, perfect dash cancels ${loop}`);
}
if (mode === 'route') { const legs = [['Pier Nine to the stamping shed', 0, 136 * T, false, false], ['The Blow', 2, 219 * T, true, true], ['The Drain, with the sea rising', 3, 234 * T + 900, true, true, [229, 40]], ['The rooftops', 3, 279 * T + 900, true, true, [236, 14]]]; for (const [n, c, g, r, m, at] of legs) { const o = route(c, g, r, m, at); console.log(n, o); bad ||= !o.ok; } console.log(bad ? 'FAILED' : 'ok'); }
else if (mode === 'skips') {
  // flood outward from a start, keeping every new place reached, and look for places nobody should be
  const flood = (name, o, x, y, wrong) => { const S0 = Sim.fresh(o); S0.foes = []; S0.p.x = x * T; S0.p.y = y * T; let q = [S0], found = null, top = 1e9, seen = new Set(); for (let k = 0; k < 160 && q.length && !found; k++) { const nx = []; for (const b of q) for (const m of MOVES) { const S = run(copy(b), m, 6); if (S.p.dead) continue; const p = S.p, key = [p.x >> 4, p.y >> 4, Math.sign(p.vy), p.airUsed, p.f, p.vy >> 1].join(); if (seen.has(key)) continue; seen.add(key); top = Math.min(top, p.y / T); if (wrong(S)) { found = [(p.x / T).toFixed(1), (p.y / T).toFixed(1)]; break; } nx.push(S); } q = nx.slice(0, 900); } console.log(found ? 'FAIL' : 'ok  ', name, found ? 'reached ' + found : `${seen.size} places tried, highest row ${top.toFixed(0)}`); bad ||= !!found; };
  for (const ribs of [false, true]) { flood(`over Old Clench's room${ribs ? ', with air dash' : ''}`, { ribs }, 130, 34, S => S.p.x > 138 * T && S.p.y < 30 * T); }
  flood('over the Drain wall', { ribs: true, midDone: true, check: 3 }, 222, 40, S => S.p.x > 224 * T && S.p.x < 234 * T && S.p.y < 34 * T && S.tide === null);
  const S = Sim.fresh(); S.foes = []; S.p.x = 120 * T; S.p.y = 34 * T; for (let i = 0; i < 400 && S.p.y < 43.9 * T; i++) run(S, { r: 1 }, 1); const ok = S.p.y > 43 * T && S.p.x > 132 * T; console.log(ok ? 'ok  ' : 'FAIL', 'walking on from the bonus life drops you back in by the lamp', (S.p.x / T).toFixed(0), (S.p.y / T).toFixed(0)); bad ||= !ok; console.log(bad ? 'FAILED' : 'ok');
}
else if (mode === 'pogo') for (const [n, c, x, o] of [['Old Clench', 1, 141, {}], ['Hullabaloo', 4, 283, { ribs: true, midDone: true }]]) {
  // the same looking-ahead player, but the only attack it may use is the dive
  for (const sk of [0, 1, 2]) { const R = []; for (let i = 0; i < N; i++) { const S = Sim.fresh({ who: 'ketch', check: c, r: 1000 + i * 977, ...o }); S.p.x = x * T; R.push(play(S, sk, 0, 150, true)); } const w = R.filter(r => r.won).length, a = k => (R.reduce((m, r) => m + (r[k] || 0), 0) / N).toFixed(1); console.log(`${n}, ${['sharp', 'decent', 'sloppy'][sk]}: pogo alone won ${w}/${N}, hits ${a('hits')}, seconds ${a('t')}, most bounces without landing ${Math.max(...R.map(r => r.chain))}`); if (Math.max(...R.map(r => r.chain)) > 12 || (n === 'Hullabaloo' && w > N * .25)) bad = true; }
  if (n === 'Hullabaloo') console.log(bad ? 'FAILED' : 'ok');
}
else if (mode === 'tech') { tech(); console.log(bad ? 'FAILED' : 'ok'); }
else for (const sk of [0, 1, 2]) {
  const legs = mode === 'mid' ? [[1, 0, {}, 141]] : mode === 'end' ? [[4, 0, { ribs: true, midDone: true }, 283]] : [[0, 136 * T, {}], [2, 219 * T, { ribs: true, midDone: true }], [3, 279 * T + 900, { ribs: true, midDone: true }]];
  for (const [c, goal, o, x] of legs) { const R = []; for (let i = 0; i < N; i++) { const S = Sim.fresh({ who, check: c, r: 1000 + i * 977, ...o }); if (x) S.p.x = x * T; R.push(play(S, sk, goal, 200)); } const w = R.filter(r => r.won), avg = (a, k) => (a.reduce((s, r) => s + (r[k] || 0), 0) / (a.length || 1)).toFixed(1); console.log(`${['sharp', 'decent', 'sloppy'][sk]} from ${c}: won ${w.length}/${N}, hits ${avg(R, 'hits')}, seconds ${avg(R, 't')}`, R.filter(r => !r.won).map(r => (r.stuck ? 'stuck@' : r.slow ? 'slow@' : '') + r.at.toFixed(0) + (r.boss ? ' boss hp ' + r.boss : '')).slice(0, 8).join(' | ')); }
}
process.exit(bad ? 1 : 0);
