// The valley: heights, roads, hearths, things you bump into. Pure logic, runs in node.
// North is -z. You start at the inn in the south and fight your way up to the Kettleworks.
'use strict';
const World = (() => {
  const W = { x0: -100, x1: 100, z0: -136, z1: 112, GATE: -62 };
  W.rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const hash = (x, z) => { let h = Math.imul(x, 374761393) + Math.imul(z, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const sm = t => t * t * (3 - 2 * t), clamp = (v, a, b) => v < a ? a : v > b ? b : v, step = (a, b, v) => sm(clamp((v - a) / (b - a), 0, 1));
  W.noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = sm(x - i), v = sm(z - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
  W.step = step; W.clamp = clamp;
  // own: 1 ours, 0 theirs. heat: clonks needed. boss: index into Sim's officers. caps: captains guarding it.
  W.HEARTHS = [
    { name: 'The Last Good Inn', x: 0, z: 94, own: 1 },
    { name: 'Pickle Farm', x: 0, z: 46, heat: 60, men: 50, caps: 1 },
    { name: 'Crumb Quarry', x: -60, z: 6, heat: 95, men: 60, caps: 0, boss: 0 },
    { name: 'Plum Orchard', x: 60, z: 2, heat: 95, men: 60, caps: 0, boss: 1 },
    { name: 'Windmill Cross', x: 0, z: -20, heat: 110, men: 66, caps: 2 },
    { name: 'The Kettleworks', x: 0, z: -102, heat: 120, men: 64, caps: 2, boss: 2 },
  ];
  W.PATROLS = [[0, 72, 22], [-32, 28, 30], [32, 26, 30], [0, 14, 28], [-34, -12, 28], [34, -14, 28], [0, -46, 34], [0, -76, 34]];
  const ROADS = [[0, 104, 0, 46], [0, 46, -60, 6], [0, 46, 60, 2], [0, 46, 0, -20], [-60, 6, 0, -20], [60, 2, 0, -20], [0, -20, 0, -118]];
  W.road = (x, z) => { let d = 99; const w = (W.noise(x * .07 + 9, z * .07) - .5) * 9; for (const [a, b, c, e] of ROADS) { const l = (c - a) ** 2 + (e - b) ** 2, t = clamp(((x - a) * (c - a) + (z - b) * (e - b)) / l, 0, 1), bend = Math.sin(t * Math.PI) * w; d = Math.min(d, Math.hypot(x - a - (c - a) * t + bend, z - b - (e - b) * t + bend)); } for (const h of W.HEARTHS) d = Math.min(d, Math.hypot(x - h.x, z - h.z) - 9); return d; };
  // 0 in the open, rising to 1 in the hills around the edge
  W.edge = (x, z) => { const n = (W.noise(x * .05, z * .05) - .5) * 12; return Math.max(step(78, 100, Math.abs(x) + n), step(98, 118, z + n), step(-116, -138, z - n)); };
  W.h = (x, z) => { const roll = (W.noise(x * .022 + 3, z * .022 + 7) - .5) * 7 + (W.noise(x * .07, z * .07 + 40) - .5) * 1.6; let f = 1; for (const h of W.HEARTHS) f = Math.min(f, step(12, 34, Math.hypot(x - h.x, z - h.z))); f = Math.min(f, .35 + .65 * step(2, 14, W.road(x, z))); const e = W.edge(x, z); return roll * f + e * e * 24 + e * (W.noise(x * .12, z * .12) * 5); };
  // crops: 1 wheat, 2 cabbages, 0 meadow
  W.crop = (x, z) => { if (W.edge(x, z) > .1 || W.road(x, z) < 3.5) return 0; const i = Math.floor((x + 200) / 19), j = Math.floor((z + 200) / 15), v = hash(i * 7, j * 13); return z > -50 ? (v < .3 ? 1 : v < .42 ? 2 : 0) : 0; };
  W.FIRE = h => [h.x + 6, h.z - 8]; // the hearth itself stands off to one side so it never hides a fight
  const r = W.rng(77); W.THINGS = []; // [kind, x, z, radius, scale, turn]
  const free = (x, z, pad) => W.road(x, z) > pad && W.THINGS.every(t => Math.hypot(t[1] - x, t[2] - z) > t[3] + 2.5);
  for (const [k, x, z, rad, s, t] of [['inn', 0, 108, 6.5, 1, Math.PI], ['barn', -15, 52, 4, 1, 1.2], ['hut', 14, 38, 2.8, 1, -1], ['mill', 13, -29, 3.6, 1, -.7], ['hut', -14, -11, 2.8, 1.05, 1.9], ['works', 0, -124, 10, 1, 0], ['hut', 17, 88, 2.8, 1, -1.4]]) W.THINGS.push([k, x, z, rad, s, t]);
  for (const h of W.HEARTHS.slice(1)) W.THINGS.push(['hearth', ...W.FIRE(h), 2.3, 1, 0]);
  for (let i = 0; i < 26; i++) { const x = 60 + (i % 6 - 2.5) * 8.5 + r() * 2, z = 2 + (Math.floor(i / 6) - 2) * 10 + r() * 2; if (Math.hypot(x - 60, z - 2) > 13 && free(x, z, 2.5)) W.THINGS.push(['plum', x, z, .55, .85 + r() * .4, r() * 6]); }
  for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = 15 + r() * 20, x = -60 + Math.cos(a) * d, z = 6 + Math.sin(a) * d; if (Math.abs(x) < 92 && free(x, z, 3)) W.THINGS.push(['rock', x, z, 1.2, .7 + r() * 1.1, r() * 6]); if (W.THINGS.length > 51) break; }
  for (let i = 0; i < 500 && W.THINGS.length < 195; i++) { const x = -98 + r() * 196, z = -132 + r() * 240, e = W.edge(x, z); if (e > .85 || W.crop(x, z) || !free(x, z, 5) || (e < .12 && r() < .72) || Math.abs(z - W.GATE) < 6) continue; W.THINGS.push([z < -56 ? 'pine' : r() < .3 ? 'pine' : 'tree', x, z, .6, .8 + r() * .7, r() * 6]); }
  // a short fence of stakes either side of each hearth
  W.STAKES = []; for (const h of W.HEARTHS.slice(1)) for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, x = h.x + Math.cos(a) * 15, z = h.z + Math.sin(a) * 15; let near = 99; for (const [p, q, c, e] of ROADS) { const l = (c - p) ** 2 + (e - q) ** 2, t = clamp(((x - p) * (c - p) + (z - q) * (e - q)) / l, 0, 1); near = Math.min(near, Math.hypot(x - p - (c - p) * t, z - q - (e - q) * t)); } if (near > 6.5 && W.THINGS.every(t => Math.hypot(t[1] - x, t[2] - z) > t[3] + 1)) W.STAKES.push([x, z, a]); }
  // pushes something of radius rad out of anything solid; returns the corrected spot in W.o
  W.o = { x: 0, z: 0 };
  W.solid = (x, z, rad, gate, stakes) => { for (const t of W.THINGS) { const dx = x - t[1], dz = z - t[2], R = t[3] * t[4] + rad; if (dx > R || dx < -R || dz > R || dz < -R) continue; const d = Math.hypot(dx, dz); if (d < R && d > .001) { x = t[1] + dx / d * R; z = t[2] + dz / d * R; } }
    if (stakes) for (const t of W.STAKES) { const dx = x - t[0], dz = z - t[1], R = .75 + rad; if (dx > R || dx < -R || dz > R || dz < -R) continue; const d = Math.hypot(dx, dz); if (d < R && d > .001) { x = t[0] + dx / d * R; z = t[1] + dz / d * R; } }
    if (!gate || Math.abs(x) > 5.5 - rad * .5) { const g = W.GATE, s = 1.2 + rad; if (Math.abs(z - g) < s) z = z > g ? g + s : g - s; }
    for (let i = 0; i < 3 && W.edge(x, z) > .3; i++) { const gx = W.edge(x + 1, z) - W.edge(x - 1, z), gz = W.edge(x, z + 1) - W.edge(x, z - 1), l = Math.hypot(gx, gz) || 1; x -= gx / l * .25; z -= gz / l * .25; }
    W.o.x = clamp(x, -96, 96); W.o.z = clamp(z, -132, 108); return W.o; };
  return W;
})();
if (typeof module !== 'undefined') module.exports = World;
