// The building: a grid of 2 m cells, plus the questions everyone asks about it (can I walk, can I see, how far).
'use strict';
const W = 43, H = 33, CELL = 2, idx = (x, y) => y * W + x, cx = i => i % W, cy = i => (i / W) | 0;
const toCell = (x, z) => idx(Math.max(0, Math.min(W - 1, Math.floor(x / CELL))), Math.max(0, Math.min(H - 1, Math.floor(z / CELL))));
const midX = i => (cx(i) + .5) * CELL, midZ = i => (cy(i) + .5) * CELL;
const DIRS = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };

// name, x, y, width, height, wet, ceiling
const ROOMS = [['Crew Room', 1, 1, 9, 6], ['Office', 11, 1, 8, 6], ['Pump Gallery', 20, 1, 11, 6], ['Stores', 32, 1, 10, 6],
  ['North Passage', 2, 8, 39, 2], ['West Passage', 2, 8, 2, 18], ['East Passage', 39, 8, 2, 18], ['South Passage', 2, 24, 39, 2],
  ['West Culvert', 2, 16, 11, 2, 1], ['East Culvert', 30, 16, 11, 2, 1],
  ['Drying Room', 5, 11, 7, 4], ['Workshop', 31, 11, 7, 4], ['Turbine Hall', 13, 11, 17, 12, 0, 6.4], ['Bunk Room', 5, 19, 7, 4], ['Valve Loft', 31, 19, 7, 4],
  ['Boiler Room', 1, 27, 9, 5], ['Coal Cellar', 11, 27, 8, 5], ['Settling Tanks', 20, 27, 11, 5, 1], ['Outfall', 32, 27, 10, 5]];

function makeMap() {
  const g = new Array(W * H).fill('#'), room = new Int8Array(W * H).fill(-1), M = { g, room, doors: {}, lockers: [], tables: [], hideAt: {} };
  const put = (c, list) => { for (const [x, y] of list) g[idx(x, y)] = c; };
  ROOMS.forEach((r, n) => { for (let y = r[2]; y < r[2] + r[4]; y++) for (let x = r[1]; x < r[1] + r[3]; x++) { g[idx(x, y)] = r[5] ? '~' : '.'; room[idx(x, y)] = n; } });
  for (let x = 13; x < 30; x++) put('~', [[x, 16], [x, 17]]);                                              // channel through the hall
  put('#', [[12, 8], [30, 9], [12, 25], [30, 24], [2, 15], [40, 15], [2, 18], [40, 18]]);                    // bulkheads break up the long passages
  put('.', [[19, 3], [21, 7], [30, 12], [30, 20], [9, 18], [19, 30]]); put('~', [[24, 26]]);               // open archways
  put('G', [[10, 5], [31, 5], [12, 13], [7, 15], [38, 13], [12, 21], [33, 18], [10, 29]]);                  // crawl gaps: you fit, it does not
  for (const [x, y] of [[12, 9], [30, 8], [12, 24], [30, 25], [5, 7], [10, 2], [15, 7], [25, 7], [36, 7], [8, 10], [4, 12], [34, 10], [35, 15], [17, 10], [25, 10], [17, 23], [25, 23], [4, 20], [8, 23], [34, 23], [38, 21], [4, 26], [8, 26], [14, 26], [31, 29], [36, 26]]) {
    const i = idx(x, y); g[i] = '.'; M.doors[i] = { i, open: false, swing: 0, ns: g[idx(x - 1, y)] === '#' && g[idx(x + 1, y)] === '#' }; }
  put('T', [[5, 3], [6, 3], [13, 3], [16, 3], [16, 4], [40, 3], [9, 13], [32, 13], [33, 13], [28, 14], [6, 21], [10, 20], [36, 22], [12, 31], [9, 31]]);
  put('K', [[1, 6], [18, 6], [25, 5], [34, 2], [34, 3], [34, 4], [37, 3], [37, 4], [37, 5], [39, 1], [6, 12], [36, 12], [14, 12], [19, 12], [23, 12], [28, 21], [14, 21], [19, 21], [33, 20],
    [1, 27], [13, 28], [13, 29], [16, 29], [16, 30], [24, 30], [28, 28], [34, 29], [35, 29], [38, 28], [38, 29], [15, 25], [23, 9], [39, 11], [27, 24]]);
  const tank = (x, y, w, h) => { for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) g[idx(a, b)] = 'O'; }; M.tanks = [[23, 3, 1, 2], [27, 3, 1, 2], [16, 13, 2, 2], [21, 13, 2, 2], [25, 13, 2, 2], [16, 19, 2, 2], [21, 19, 2, 2], [25, 19, 2, 2], [35, 20, 1, 1], [2, 29, 2, 2], [6, 29, 2, 2], [22, 28, 1, 2], [26, 28, 1, 2]]; M.tanks.forEach(t => tank(...t));
  for (const [x, y, d] of [[2, 1, 's'], [3, 1, 's'], [7, 6, 'n'], [12, 1, 's'], [11, 6, 'n'], [30, 1, 's'], [41, 6, 'n'], [11, 11, 's'], [37, 11, 's'], [13, 11, 's'], [29, 22, 'n'], [5, 19, 's'], [11, 22, 'n'], [31, 19, 's'], [9, 27, 's'], [18, 27, 's'], [33, 31, 'n'], [28, 8, 's'], [10, 25, 'n'], [39, 20, 'e'], [2, 13, 'e']]) {
    const i = idx(x, y), v = DIRS[d]; g[i] = 'L'; M.lockers.push(M.hideAt[i] = { i, kind: 'L', front: idx(x + v[0], y + v[1]), dx: v[0], dz: v[1] }); }
  g.forEach((c, i) => { if (c === 'T') M.tables.push(M.hideAt[i] = { i, kind: 'T' }); });
  M.hides = [...M.lockers, ...M.tables];
  M.valveSpots = [[25, 0, 's'], [42, 2, 'w'], [15, 0, 's'], [6, 10, 's'], [32, 10, 's'], [10, 18, 's'], [36, 18, 's'], [5, 32, 'n'], [15, 32, 'n'], [27, 32, 'n'], [20, 10, 's'], [21, 23, 'n']]
    .map(([x, y, d]) => ({ i: idx(x, y), front: idx(x + DIRS[d][0], y + DIRS[d][1]), dx: DIRS[d][0], dz: DIRS[d][1], turn: 0, done: false }));
  M.exit = { i: idx(42, 29), front: idx(41, 29) }; M.start = idx(4, 5);
  // lamps that still work: x, y, colour, strength, flicker. The light you see is also the light it sees you by.
  M.lamps = [[4, 2, 'amber', .8, 1], [14, 8, 'red', .9, 0], [26, 9, 'red', .8, 0], [38, 8, 'red', .9, 1], [2, 11, 'red', .7, 0], [3, 22, 'red', .9, 0], [40, 22, 'red', .9, 0], [8, 24, 'red', .8, 1], [22, 25, 'red', .9, 0], [37, 25, 'red', .7, 0],
    [19, 14, 'moon', 1.5, 0], [24, 18, 'moon', 1.6, 0], [14, 19, 'moon', .9, 0], [25, 3, 'amber', .9, 1], [15, 5, 'moon', .7, 0], [35, 12, 'amber', .9, 0], [4, 28, 'ember', 1.2, 1], [25, 31, 'moon', .9, 0], [40, 29, 'moon', 1.3, 0], [33, 22, 'amber', .6, 1], [7, 16, 'moon', .5, 0], [35, 17, 'moon', .5, 0]];

  M.open = i => { const c = g[i]; return c === '.' || c === '~'; };                        // it can stand here
  M.walk = i => { const c = g[i]; return c === '.' || c === '~' || c === 'G' || c === 'T'; }; // you can, though G and T mean crawling
  M.shut = i => { const d = M.doors[i]; return !!d && !d.open; };
  // Straight line between two points. low: is the target below table height?
  M.sees = (ax, az, bx, bz, low) => {
    const a = toCell(ax, az), b = toCell(bx, bz), n = Math.ceil(Math.hypot(bx - ax, bz - az) / .3); let last = -1;
    for (let k = 1; k < n; k++) { const i = toCell(ax + (bx - ax) * k / n, az + (bz - az) * k / n); if (i === last || i === a || i === b) continue; last = i; const c = g[i];
      if (c === '#' || c === 'O' || c === 'L' || c === 'G' || M.shut(i) || (low && (c === 'K' || c === 'T'))) return false; }
    return true; };
  // Distance in cells from one cell to everywhere. who: 'beast' | 'you' | 'sound'
  const buckets = []; M.flood = (src, who, out = new Float32Array(W * H)) => {
    out.fill(1e6); out[src] = 0; let top = 0; (buckets[0] ||= []).push(src);
    for (let d = 0; d <= top; d++) { const q = buckets[d]; if (!q) continue;
      for (let n = 0; n < q.length; n++) { const i = q[n]; if (out[i] * 10 < d - .5) continue; const x = cx(i), y = cy(i);
        for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = idx(X, Y);
          const ok = who === 'beast' ? M.open : M.walk; if (!ok(j) && !(who === 'sound' && 'KL'.includes(g[j]))) continue;
          if (dx && dy && (!ok(idx(x, Y)) || !ok(idx(X, y)))) continue;
          let c = dx && dy ? 14 : 10; if (M.shut(j)) c += who === 'sound' ? 30 : who === 'beast' ? 20 : 5; if (g[j] === 'G') c += 10;
          const nd = d + c; if (nd < out[j] * 10 - .5) { out[j] = nd / 10; (buckets[nd] ||= []).push(j); if (nd > top) top = nd; } } }
      q.length = 0; } return out; };
  // Push a circle out of solid cells. solid(i) decides what counts.
  M.slide = (p, r, solid) => { for (let pass = 0; pass < 2; pass++) { const X = Math.floor(p.x / CELL), Y = Math.floor(p.z / CELL);
    for (let y = Y - 1; y <= Y + 1; y++) for (let x = X - 1; x <= X + 1; x++) { if (x < 0 || y < 0 || x >= W || y >= H || !solid(idx(x, y))) continue;
      const nx = Math.max(x * CELL, Math.min(p.x, (x + 1) * CELL)), nz = Math.max(y * CELL, Math.min(p.z, (y + 1) * CELL)), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz);
      if (d >= r) continue; if (d > 1e-5) { p.x = nx + dx / d * r; p.z = nz + dz / d * r; } else { const mx = (x + .5) * CELL, mz = (y + .5) * CELL; if (Math.abs(p.x - mx) > Math.abs(p.z - mz)) p.x = mx + Math.sign(p.x - mx || 1) * (1 + r); else p.z = mz + Math.sign(p.z - mz || 1) * (1 + r); } } } };
  M.light = new Float32Array(W * H); for (const [x, y, col, s] of M.lamps) for (let i = 0; i < W * H; i++) { if (g[i] === '#') continue; const d = Math.hypot(cx(i) - x, cy(i) - y) * CELL; if (d < 13 && M.sees((x + .5) * 2, (y + .5) * 2, midX(i), midZ(i))) M.light[i] += s * (1 - d / 13) ** 2 * .8; }
  return M;
}
