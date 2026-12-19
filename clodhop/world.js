'use strict';
// The island: block list, terrain, light, mesh building, ray and save packing. Pure logic, no drawing, so it also runs in node.
// Terrain uses only + - * / floor and sqrt, so a phone and a laptop always grow the same island from the same seed.
const H = 64, CH = 16, FULL = 8, SEA = 26, RECIPES = { 1: 192, 2: 960 };
// The island's width depends on its recipe: 1 is the first 192-wide island, 2 is five times wider. Only one island is open at a time.
let W, SX, SXZ, SIZE, NC;
function useSize(w) { W = w; SX = W + 2; SXZ = SX * SX; SIZE = SXZ * (H + 2); NC = W / CH; for (const F of FACES) { const S = [1, SXZ, SX]; F.d = F.n[0] + F.n[1] * SXZ + F.n[2] * SX; F.o = F.v.map(p => [0, 1, 2].filter(a => !F.n[a]).map(a => p[a] ? S[a] : -S[a])); } }

// Block numbers are stored in saves: only ever add to the end. t: [top, side, bottom] tile. see: light passes. c: crumb colour. s: sound.
const BLOCKS = [null,
  { n: 'Grass', t: [0, 1, 2], c: '#5ea83f', s: 'soft' },
  { n: 'Dirt', t: [2, 2, 2], c: '#8b5e3c', s: 'soft' },
  { n: 'Stone', t: [3, 3, 3], c: '#8d8d8d', s: 'hard' },
  { n: 'Sand', t: [4, 4, 4], c: '#e6d59a', s: 'soft' },
  { n: 'Log', t: [5, 6, 5], c: '#6b4c2e', s: 'wood' },
  { n: 'Leaves', t: [7, 7, 7], c: '#3f8f2e', s: 'soft' },
  { n: 'Planks', t: [8, 8, 8], c: '#b98c55', s: 'wood' },
  { n: 'Bricks', t: [9, 9, 9], c: '#a4523c', s: 'hard' },
  { n: 'Glass', t: [10, 10, 10], c: '#d5f5ff', s: 'glass', see: 1 },
  { n: 'Lamp', t: [11, 11, 11], c: '#ffe27a', s: 'glass', glow: 1 },
  { n: 'Cloud', t: [12, 12, 12], c: '#ffffff', s: 'soft' },
  { n: 'Boing', t: [13, 14, 14], c: '#ff5fa8', s: 'boing' },
  { n: 'Water', t: [15, 15, 15], c: '#58c7e8', s: 'water', see: 1, wet: 1 },
  { n: 'Snow', t: [16, 16, 16], c: '#f2f6ff', s: 'soft' },
  { n: 'Autumn leaves', t: [17, 17, 17], c: '#e08a2c', s: 'soft' },
  ...[['Red', '#e8473f'], ['Orange', '#f98a2c'], ['Yellow', '#ffd23e'], ['Green', '#4fb548'], ['Blue', '#3b78e0'], ['Violet', '#8a55d0'], ['Pink', '#ff8fc0'], ['White', '#f6f0e6'], ['Black', '#35303f']].map(([n, c], i) => ({ n: n + ' wool', t: [18 + i, 18 + i, 18 + i], c, s: 'soft' })),
  { n: 'Cobblestone', t: [27, 27, 27], c: '#7d7d7d', s: 'hard' },
  { n: 'Dark planks', t: [28, 28, 28], c: '#5e4128', s: 'wood' },
  { n: 'Roof tiles', t: [29, 29, 29], c: '#b8573a', s: 'hard' },
  { n: 'Stone bricks', t: [30, 30, 30], c: '#8a8a8a', s: 'hard' },
  { n: 'Bookshelf', t: [28, 31, 28], c: '#9a6b3e', s: 'wood' }];
const TILES = 32;
const OPAQUE = new Uint8Array(256), SOLID = new Uint8Array(256);
BLOCKS.forEach((b, i) => { if (b) { OPAQUE[i] = b.see ? 0 : 1; SOLID[i] = b.wet ? 0 : 1; } });

const at = (x, y, z) => (x + 1) + (z + 1) * SX + (y + 1) * SXZ;
const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < W && y < H && z < W;
const id = (x, y, z) => x + z * W + y * W * W;                       // position number used in saves and, later, between players
const unid = i => [i % W, Math.floor(i / (W * W)), Math.floor(i / W) % W];

function hash(x, y, z, s) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177) ^ Math.imul(s, 1103515245);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2246822519); return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
const ease = t => t * t * (3 - 2 * t), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function noise2(x, z, s) {
  const i = Math.floor(x), k = Math.floor(z), u = ease(x - i), v = ease(z - k);
  const a = hash(i, 0, k, s), b = hash(i + 1, 0, k, s), c = hash(i, 0, k + 1, s), d = hash(i + 1, 0, k + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, z, s) => noise2(x, z, s) * .55 + noise2(x * 2.1, z * 2.1, s + 1) * .3 + noise2(x * 4.3, z * 4.3, s + 2) * .15;
function noise3(x, y, z, s) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = ease(x - i), v = ease(y - j), w = ease(z - k);
  const f = (b, c) => { const p = hash(i, b, c, s); return p + (hash(i + 1, b, c, s) - p) * u; };
  const a = f(j, k), b = f(j + 1, k), c = f(j, k + 1), d = f(j + 1, k + 1);
  return (a + (b - a) * v) * (1 - w) + (c + (d - c) * v) * w;
}

class World {
  // Recipe 1 grows at once. Recipe 2 is big: run terrain() and then glow() through to the end, a slice at a time (see growAll).
  constructor(seed, recipe = 1) {
    if (!RECIPES[recipe]) throw Error('unknown recipe'); this.recipe = recipe; useSize(RECIPES[recipe]); this.W = W;
    this.seed = seed | 0; this.b = new Uint8Array(SIZE); this.sun = new Uint8Array(SIZE); this.lamp = new Uint8Array(SIZE);
    this.edits = new Map(); this.q = new Int32Array(1 << 21); if (recipe === 1) this.generate();
  }
  growAll(edits) { for (const _ of this.terrain()); if (edits) this.unpack(edits); for (const _ of this.glow()); return this; }
  // Light for the whole island. Recipe 2 is lit in strips, so a phone stays responsive; strips give exactly the same light (tools/clodhop_world.js checks).
  *glow() { if (this.recipe === 1) { this.light(); return; } for (let x = 0; x < W; x += 32) { this.light(x, 0, Math.min(W, x + 32) - 1, W - 1); yield .6 + .4 * (x + 32) / W; } this.sun.fill(FULL, 0, SXZ); this.sun.fill(FULL, SIZE - SXZ); }
  // Terrain recipe 2: the same ingredients as recipe 1, spread over an island five times wider, with deserts, forests and many more sky islets.
  // Like recipe 1, it must never change once islands have been saved with it.
  *terrain() {
    if (this.recipe !== 2) return; const s = this.seed, b = this.b, top = new Int16Array(W * W).fill(-1), C = W / 2;
    const put = (x, y, z, v) => { if (inside(x, y, z)) b[at(x, y, z)] = v; };
    for (let z = 0; z < W; z++) {
      for (let x = 0; x < W; x++) {
        const dx = x - C, dz = z - C, e = 1 - (Math.sqrt(dx * dx + dz * dz) / 445 + (fbm(x / 150, z / 150, s + 10) - .5) * .42); if (e <= 0) continue;
        const k = ease(clamp(e * 14, 0, 1)), roll = fbm(x / 64, z / 64, s + 20) * 13 - 4, hill = Math.max(0, fbm(x / 100, z / 100, s + 30) - .54) * 130, lake = Math.max(0, fbm(x / 80, z / 80, s + 40) - .57) * 75;
        const h = Math.floor(clamp(27.5 + k * (roll + hill - lake), 18, 55)), base = Math.max(1, Math.floor(24 - 21 * Math.sqrt(clamp(e * 4, 0, 1)) - fbm(x / 9, z / 9, s + 50) * 5 + 2)), desert = fbm(x / 170, z / 170, s + 100) > .63;
        top[x + z * W] = h; const skin = h <= SEA ? 4 : h >= 47 ? 14 : h >= 42 ? 3 : desert ? 4 : 1, dry = h > 30;
        for (let y = base; y <= h; y++) {
          let v = y === h ? skin : y > h - 4 ? (skin === 1 ? 2 : skin === 14 ? 3 : skin) : 3;
          if (y > base + 1 && y < (dry ? h + 1 : h - 6)) {
            const n = noise3(x / 15, y / 10, z / 15, s + 60) - .5;
            if (n < .055 && n > -.055) { const m = noise3(x / 17, y / 12, z / 17, s + 70) - .5; if (m < .075 && m > -.075) v = 0; }
          }
          b[at(x, y, z)] = v;
        }
        for (let y = h + 1; y <= SEA; y++) b[at(x, y, z)] = 13;
      }
      if (z % 24 === 23) yield .45 * z / W;
    }
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) for (let y = 1; y <= SEA; y++) { const i = at(x, y, z); if (b[i] === 13 && !(b[i + 1] && b[i - 1] && b[i + SX] && b[i - SX] && b[i - SXZ])) b[i] = 4; }
    yield .48;
    for (let z = 2; z < W - 2; z++) for (let x = 2; x < W - 2; x++) for (let y = 4, h = top[x + z * W]; y < h - 8; y++)
      if (!b[at(x, y, z)] && b[at(x, y - 1, z)] === 3 && hash(x, y, z, s + 80) < .022) put(x, y, z, 10);
    yield .52;
    for (let i = 0; i < 150; i++) {
      const cx = 40 + Math.floor(hash(i, 1, 0, s) * (W - 80)), cz = 40 + Math.floor(hash(i, 2, 0, s) * (W - 80)), cy = 50 + Math.floor(hash(i, 3, 0, s) * 6), r = 4 + hash(i, 4, 0, s) * 4;
      if (top[cx + cz * W] > 38) continue;
      for (let z = -9; z <= 9; z++) for (let x = -9; x <= 9; x++) { const d = Math.sqrt(x * x + z * z) / r; if (d < 1) for (let y = 0, n = 1 + Math.floor((1 - d) * r * .9); y < n; y++) put(cx + x, cy - y, cz + z, y ? y > 1 ? 3 : 2 : 1); }
      this.tree(cx, cy + 1, cz, s + i);
    }
    for (let gz = 0; gz < W / 6; gz++) for (let gx = 0; gx < W / 6; gx++) {
      const x = gx * 6 + Math.floor(hash(gx, 5, gz, s) * 5), z = gz * 6 + Math.floor(hash(gx, 6, gz, s) * 5), h = top[x + z * W];
      if (h > 0 && b[at(x, h, z)] === 1 && hash(gx, 7, gz, s) < fbm(x / 60, z / 60, s + 90) * 1.6 - .45) this.tree(x, h + 1, z, s + gx * 37 + gz);
    }
    yield .58;
    let best = 1e9; this.spawn = [C + .5, H, C + .5];
    for (let z = C - 150; z < C + 150; z++) for (let x = C - 150; x < C + 150; x++) { const h = top[x + z * W], d = (x - C) * (x - C) + (z - C - 14) * (z - C - 14); if (d < best && h > SEA && b[at(x, h, z)] === 1 && !b[at(x, h + 1, z)] && !b[at(x, h + 2, z)] && !b[at(x, h + 4, z - 2)] && !b[at(x, h + 2, z - 3)]) { best = d; this.spawn = [x + .5, h + 1, z + .5]; } }
  }
  get(x, y, z) { return inside(x, y, z) ? this.b[at(x, y, z)] : 0; }
  // Terrain recipe 1. Saves keep only the seed and the changes, so editing this recipe would scramble saved islands: add a recipe 2 instead.
  generate() {
    const s = this.seed, b = this.b, top = new Int16Array(W * W).fill(-1);
    const put = (x, y, z, v) => { if (inside(x, y, z)) b[at(x, y, z)] = v; };
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
      const dx = x - 96, dz = z - 96, e = 1 - (Math.sqrt(dx * dx + dz * dz) / 90 + (fbm(x / 30, z / 30, s + 10) - .5) * .42); if (e <= 0) continue;
      const k = ease(clamp(e * 4.5, 0, 1)), roll = fbm(x / 34, z / 34, s + 20) * 13 - 4, hill = Math.max(0, fbm(x / 46, z / 46, s + 30) - .53) * 130, lake = Math.max(0, fbm(x / 40, z / 40, s + 40) - .56) * 75;
      const h = Math.floor(clamp(27.5 + k * (roll + hill - lake), 18, 55)), base = Math.max(1, Math.floor(24 - 21 * Math.sqrt(clamp(e * 1.25, 0, 1)) - fbm(x / 9, z / 9, s + 50) * 5 + 2));
      top[x + z * W] = h; const skin = h <= SEA ? 4 : h >= 47 ? 14 : h >= 42 ? 3 : 1, dry = h > 30;
      for (let y = base; y <= h; y++) {
        let v = y === h ? skin : y > h - 4 ? (skin === 1 ? 2 : skin === 14 ? 3 : skin) : 3;
        if (y > base + 1 && y < (dry ? h + 1 : h - 6)) {
          const n = noise3(x / 15, y / 10, z / 15, s + 60) - .5;
          if (n < .055 && n > -.055) { const m = noise3(x / 17, y / 12, z / 17, s + 70) - .5; if (m < .075 && m > -.075) v = 0; }
        }
        b[at(x, y, z)] = v;
      }
      for (let y = h + 1; y <= SEA; y++) b[at(x, y, z)] = 13;
    }
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) for (let y = 1; y <= SEA; y++) { const i = at(x, y, z); if (b[i] === 13 && !(b[i + 1] && b[i - 1] && b[i + SX] && b[i - SX] && b[i - SXZ])) b[i] = 4; }   // sand banks so lakes never hang over the edge
    for (let z = 2; z < W - 2; z++) for (let x = 2; x < W - 2; x++) for (let y = 4, h = top[x + z * W]; y < h - 8; y++)   // glowing lumps on cave floors
      if (!b[at(x, y, z)] && b[at(x, y - 1, z)] === 3 && hash(x, y, z, s + 80) < .022) put(x, y, z, 10);
    for (let i = 0; i < 6; i++) {                                                                                          // little islets in the sky
      const cx = 30 + Math.floor(hash(i, 1, 0, s) * 132), cz = 30 + Math.floor(hash(i, 2, 0, s) * 132), cy = 50 + Math.floor(hash(i, 3, 0, s) * 6), r = 4 + hash(i, 4, 0, s) * 4;
      if (top[cx + cz * W] > 38) continue;
      for (let z = -9; z <= 9; z++) for (let x = -9; x <= 9; x++) { const d = Math.sqrt(x * x + z * z) / r; if (d < 1) for (let y = 0, n = 1 + Math.floor((1 - d) * r * .9); y < n; y++) put(cx + x, cy - y, cz + z, y ? y > 1 ? 3 : 2 : 1); }
      this.tree(cx, cy + 1, cz, s + i);
    }
    for (let gz = 0; gz < 32; gz++) for (let gx = 0; gx < 32; gx++) {
      const x = gx * 6 + Math.floor(hash(gx, 5, gz, s) * 5), z = gz * 6 + Math.floor(hash(gx, 6, gz, s) * 5), h = top[x + z * W];
      if (h > 0 && b[at(x, h, z)] === 1 && hash(gx, 7, gz, s) < fbm(x / 28, z / 28, s + 90) * 1.5 - .42) this.tree(x, h + 1, z, s + gx * 37 + gz);
    }
    // First clear dry spot, searching outwards from the middle
    let best = 1e9; this.spawn = [96.5, H, 96.5];
    for (let z = 20; z < W - 20; z++) for (let x = 20; x < W - 20; x++) { const h = top[x + z * W], d = (x - 96) * (x - 96) + (z - 110) * (z - 110); if (d < best && h > SEA && b[at(x, h, z)] === 1 && !b[at(x, h + 1, z)] && !b[at(x, h + 2, z)] && !b[at(x, h + 4, z - 2)] && !b[at(x, h + 2, z - 3)]) { best = d; this.spawn = [x + .5, h + 1, z + .5]; } }
  }
  tree(x, y, z, s) {
    const b = this.b, tall = 4 + Math.floor(hash(x, 8, z, s) * 4), r = 2.1 + hash(x, 9, z, s) * 1.1, leaf = hash(x, 10, z, s) < .7 ? 6 : 15;
    for (let i = 0; i < tall; i++) if (inside(x, y + i, z)) b[at(x, y + i, z)] = 5;
    for (let j = -3; j <= 3; j++) for (let k = -3; k <= 3; k++) for (let i = -3; i <= 3; i++) {
      const X = x + i, Y = y + tall + j, Z = z + k; if (i * i + j * j * 1.5 + k * k < r * r + hash(X, Y, Z, s) * 1.6 && inside(X, Y, Z) && !b[at(X, Y, Z)]) b[at(X, Y, Z)] = leaf;
    }
  }
  // Light: sun falls straight down at full strength and fades by one per step sideways. Lamps fade by one per step every way.
  light(x0 = 0, z0 = 0, x1 = W - 1, z1 = W - 1) {
    const { b, sun, lamp } = this, w = x1 - x0 + 1, low = new Int16Array(w * (z1 - z0 + 1)), all = w === W; let q = this.q, n = 0;
    const push = i => { if (n === q.length) { const r = new Int32Array(n * 2); r.set(q); this.q = q = r; } q[n++] = i; };
    if (all) sun.fill(FULL);
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      let l = FULL, y = H - 1, i = at(x, y, z), bottom = H;
      for (; y >= 0; y--, i -= SXZ) { const v = b[i]; if (OPAQUE[v]) l = 0; else if (v === 13 && l) l--; sun[i] = l; lamp[i] = v === 10 ? FULL : 0; if (l === FULL) bottom = y; }
      low[(x - x0) + (z - z0) * w] = bottom;
    }
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const p = (x - x0) + (z - z0) * w, m = low[p]; let t = m;                                                             // only sunny cells beside a shaded one can spread
      if (x > x0) t = Math.max(t, low[p - 1]); if (x < x1) t = Math.max(t, low[p + 1]); if (z > z0) t = Math.max(t, low[p - w]); if (z < z1) t = Math.max(t, low[p + w]);
      for (let y = 0; y < H && y <= t; y++) { const i = at(x, y, z); if (sun[i] > 1) push(i); }
    }
    if (!all) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x += (z === z0 || z === z1 || x1 === x0) ? 1 : x1 - x0) for (let y = 0, i = at(x, 0, z); y < H; y++, i += SXZ) if (sun[i] > 1) push(i);   // the edge also shines outwards
    let s0 = n; this.flood(sun, n, true); n = 0; q = this.q;
    if (!all) { this.rim(x0, z0, x1, z1, i => { if (sun[i] > 1) push(i); }); this.flood(sun, n, true); n = 0; q = this.q; this.rim(x0, z0, x1, z1, i => { if (lamp[i] > 1) push(i); }); }
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) for (let y = 0, i = at(x, 0, z); y < H; y++, i += SXZ) if (lamp[i] === FULL) push(i);
    this.flood(lamp, n, false); return s0;
  }
  rim(x0, z0, x1, z1, f) {
    const col = (x, z) => { if (x >= 0 && z >= 0 && x < W && z < W) for (let y = 0, i = at(x, 0, z); y < H; y++, i += SXZ) f(i); };
    for (let x = x0; x <= x1; x++) { col(x, z0 - 1); col(x, z1 + 1); } for (let z = z0; z <= z1; z++) { col(x0 - 1, z); col(x1 + 1, z); }
  }
  flood(a, n, sunny) {
    const b = this.b, D = [1, -1, SX, -SX, SXZ, -SXZ]; let q = this.q;
    for (let k = 0; k < n; k++) {
      const i = q[k], l = a[i]; if (l < 2) continue;
      for (let d = 0; d < 6; d++) {
        const j = i + D[d], v = b[j]; if (OPAQUE[v]) continue; const m = sunny && d === 5 && l === FULL && v !== 13 ? l : l - 1; if (a[j] >= m) continue;
        const X = j % SX, Z = Math.floor(j % SXZ / SX), Y = Math.floor(j / SXZ); if (!X || !Z || !Y || X > W || Z > W || Y > H) continue;
        a[j] = m; if (n === q.length) { const r = new Int32Array(n * 2); r.set(q); this.q = q = r; } q[n++] = j;
      }
    }
  }
  // The only way a block changes after the island is grown. Returns the set of chunk numbers to redraw.
  set(x, y, z, v) {
    const dirty = new Set(); if (!inside(x, y, z)) return dirty; const i = at(x, y, z); if (this.b[i] === v) return dirty;
    this.b[i] = v; this.edits.set(id(x, y, z), v);
    const x0 = Math.max(0, x - FULL), x1 = Math.min(W - 1, x + FULL), z0 = Math.max(0, z - FULL), z1 = Math.min(W - 1, z + FULL), w = x1 - x0 + 1, d = z1 - z0 + 1, old = this.old || (this.old = new Uint8Array((2 * FULL + 1) ** 2 * H)); let k = 0;
    for (let Y = 0; Y < H; Y++) for (let Z = z0; Z <= z1; Z++) for (let X = x0, p = at(x0, Y, Z); X <= x1; X++, p++) old[k++] = this.sun[p] * 16 + this.lamp[p];
    this.light(x0, z0, x1, z1); k = 0;
    const ch = this.chg || (this.chg = new Uint8Array((2 * FULL + 1) ** 2)); ch.fill(0); ch[(x - x0) + (z - z0) * w] = 1;   // which columns changed; no lists made here, it runs for every block
    for (let Y = 0; Y < H; Y++) for (let Z = z0; Z <= z1; Z++) for (let X = x0, p = at(x0, Y, Z); X <= x1; X++, p++) if (old[k++] !== this.sun[p] * 16 + this.lamp[p]) ch[(X - x0) + (Z - z0) * w] = 1;
    const add = (a, c) => { if (a >= 0 && c >= 0 && a < W && c < W) dirty.add((a >> 4) + (c >> 4) * NC); };
    for (let Z = z0; Z <= z1; Z++) for (let X = x0; X <= x1; X++) if (ch[(X - x0) + (Z - z0) * w]) { add(X - 1, Z - 1); add(X + 1, Z - 1); add(X - 1, Z + 1); add(X + 1, Z + 1); }
    return dirty;
  }
  // Many changes at once (a whole house): set them all, then relight once. list: [[x, y, z, block], ...]. Returns chunks to redraw.
  setMany(list) {
    const dirty = new Set(); let x0 = W, x1 = -1, z0 = W, z1 = -1;
    for (const [x, y, z, v] of list) { if (!inside(x, y, z)) continue; const i = at(x, y, z); if (this.b[i] === v) continue; this.b[i] = v; this.edits.set(id(x, y, z), v); if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    if (x1 < 0) return dirty; const a = Math.max(0, x0 - FULL), c = Math.max(0, z0 - FULL), e = Math.min(W - 1, x1 + FULL), f = Math.min(W - 1, z1 + FULL); this.light(a, c, e, f);
    for (let X = Math.max(0, a - 1) >> 4; X <= Math.min(W - 1, e + 1) >> 4; X++) for (let Z = Math.max(0, c - 1) >> 4; Z <= Math.min(W - 1, f + 1) >> 4; Z++) dirty.add(X + Z * NC);
    return dirty;
  }
  // Surface of one 16 x 16 column of blocks. Each corner is 8 bytes: x y z 0, sun lamp shade tile*4+corner.
  mesh(cx, cz) {
    const { b, sun, lamp } = this, out = this.grow || (this.grow = [new Grow(), new Grow()]); out[0].n = out[1].n = 0; const L = [0, 0, 0, 0], M = [0, 0, 0, 0], A = [0, 0, 0, 0];
    for (let y = 0; y < H; y++) for (let z = 0; z < CH; z++) for (let x = 0, i = at(cx * CH, y, cz * CH + z); x < CH; x++, i++) {
      const v = b[i]; if (!v) continue; const B = BLOCKS[v], g = out[B.see ? 1 : 0], vary = v < 16 ? .95 + (Math.imul(i, 2654435761) >>> 28) / 300 : 1;
      for (let f = 0; f < 6; f++) {
        const F = FACES[f], n = i + F.d, o = b[n]; if (OPAQUE[o] || o === v) continue; const tile = B.t[F.k], low = v === 13 && b[i + SXZ] !== 13;
        for (let c = 0; c < 4; c++) {
          const s = n + F.o[c][0], t = n + F.o[c][1], u = s + t - n, os = OPAQUE[b[s]], ot = OPAQUE[b[t]], ou = OPAQUE[b[u]]; let l = sun[n], m = lamp[n], k = 1;
          if (!os) { l += sun[s]; m += lamp[s]; k++; } if (!ot) { l += sun[t]; m += lamp[t]; k++; } if (!ou && !(os && ot)) { l += sun[u]; m += lamp[u]; k++; }
          L[c] = l / k; M[c] = m / k; A[c] = os && ot ? 0 : 3 - os - ot - ou;
        }
        const turn = A[0] + A[2] < A[1] + A[3] ? 1 : 0; g.room(32);
        for (let e = 0; e < 4; e++) { const c = (e + turn) & 3, p = F.v[c], a = g.a; let k = g.n; a[k++] = x + p[0]; a[k++] = y + p[1]; a[k++] = z + p[2]; a[k++] = low && p[1] ? 1 : 0; a[k++] = L[c] * 31; a[k++] = v === 10 ? 255 : M[c] * 31; a[k++] = F.s * vary * (v === 10 ? 1 : .52 + A[c] * .16) * 255; a[k++] = tile * 4 + c; g.n = k; }
      }
    }
    return out.map(g => g.a.slice(0, g.n));   // the working buffers are kept for the next chunk
  }
  // Walks block by block along a line. Returns the block hit and the empty spot in front of it.
  // With wet on, the surface of water seen from above counts as a hit too.
  ray(o, d, far, wet = false) {
    const p = o.map(Math.floor), st = d.map(Math.sign), dt = d.map(v => v ? Math.abs(1 / v) : 1e9), t = d.map((v, a) => v > 0 ? (p[a] + 1 - o[a]) * dt[a] : v < 0 ? (o[a] - p[a]) * dt[a] : 1e9); let last = null, r = 0;
    while (r <= far) { const v = this.get(...p); if (last && (SOLID[v] || wet && v === 13 && this.get(...last) !== 13)) return { hit: p, front: last, v, dist: r }; last = p.slice(); const a = t[0] < t[1] ? t[0] < t[2] ? 0 : 2 : t[1] < t[2] ? 1 : 2; r = t[a]; t[a] += dt[a]; p[a] += st[a]; }
    return null;
  }
  pack() {
    const k = [...this.edits.keys()].sort((a, b) => a - b), o = []; let p = 0;
    for (const i of k) { let d = i - p; p = i; while (d > 127) { o.push(d & 127 | 128); d >>>= 7; } o.push(d, this.edits.get(i)); }
    let s = ''; for (let i = 0; i < o.length; i += 8192) s += String.fromCharCode(...o.slice(i, i + 8192)); return btoa(s);
  }
  unpack(str) { for (const [p, v] of unpackEdits(str, W * W * H)) { this.edits.set(p, v); this.b[at(...unid(p))] = v; } }
}
function unpackEdits(str, max = W * W * H) {
    const s = atob(str || ''), out = []; let i = 0, p = 0;
    while (i < s.length) { let d = 0, h = 0, c; do { c = s.charCodeAt(i++); d |= (c & 127) << h; h += 7; } while (c > 127); p += d; const v = s.charCodeAt(i++); if (p >= max || (v && !BLOCKS[v])) throw Error('damaged save'); out.push([p, v]); }
    return out;
}
class Grow { constructor() { this.a = new Uint8Array(1 << 14); this.n = 0; } room(k) { if (this.n + k > this.a.length) { const r = new Uint8Array(this.a.length * 2); r.set(this.a); this.a = r; } } }
// v: four corners anticlockwise from outside, starting bottom left. o: the two neighbours that shade each corner. k: which tile. s: brightness.
const FACES = [
  { n: [0, 1, 0], k: 0, s: 1, v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] }, { n: [0, -1, 0], k: 2, s: .55, v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], k: 1, s: .84, v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] }, { n: [0, 0, -1], k: 1, s: .84, v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
  { n: [1, 0, 0], k: 1, s: .7, v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] }, { n: [-1, 0, 0], k: 1, s: .7, v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] }];
useSize(192);

const ISLE = [['Muddle', 'Biscuit', 'Wobble', 'Pickle', 'Noodle', 'Thimble', 'Pebble', 'Turnip', 'Button', 'Custard', 'Mitten', 'Doodle'], ['Rock', 'Perch', 'Top', 'Nook', 'Hill', 'Drift', 'Bump', 'Landing', 'Shelf', 'Meadow']];
const isleName = s => ISLE.map((l, i) => l[Math.floor(hash(s, i, 3, 77) * l.length)]).join(' ');
if (typeof module !== 'undefined') module.exports = { World, BLOCKS, RECIPES, H, FULL, at, id, unid, isleName, OPAQUE, unpackEdits, get W() { return W; }, get NC() { return NC; } };
