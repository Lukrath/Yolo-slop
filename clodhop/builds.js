'use strict';
// Ready-made builds to drop onto the island and then change, block by block. Each is drawn into a small grid; 0 there means air,
// so placing one clears the space it stands in. The front (z = 0) faces the player when placed. Widths and depths are odd so a build turns about its middle.
const BUILDS = (() => {
  const B = { grass: 1, dirt: 2, stone: 3, sand: 4, log: 5, leaf: 6, plank: 7, brick: 8, glass: 9, lamp: 10, cloud: 11, boing: 12, water: 13, snow: 14, autumn: 15, red: 16, orange: 17, yellow: 18, green: 19, blue: 20, violet: 21, pink: 22, white: 23, black: 24, cobble: 25, dark: 26, roof: 27, sbrick: 28, books: 29 };
  function grid(n, w, h, d, found) {
    const a = new Uint8Array(w * h * d), ok = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < w && y < h && z < d;
    const g = { n, w, h, d, a, found, get: (x, y, z) => ok(x, y, z) ? a[x + z * w + y * w * d] : 0, set(x, y, z, v) { if (ok(x, y, z)) a[x + z * w + y * w * d] = v; return g; },
      fill(x0, y0, z0, x1, y1, z1, v) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) g.set(x, y, z, v); return g; },
      ring(x0, y0, z0, x1, y1, z1, v) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (x === x0 || x === x1 || z === z0 || z === z1) g.set(x, y, z, v); return g; } };
    return g;
  }
  // A roof sloping down to the left and right, ridge running front to back, gable ends filled with `wall` one block in from each end.
  function gable(g, x0, x1, z0, z1, y, wall) { for (let k = 0; x0 + k <= x1 - k; k++) { for (let z = z0; z <= z1; z++) { g.set(x0 + k, y + k, z, B.roof); g.set(x1 - k, y + k, z, B.roof); } if (wall) for (let x = x0 + k + 1; x < x1 - k; x++) { g.set(x, y + k, z0 + 1, wall); g.set(x, y + k, z1 - 1, wall); } } }
  const posts = (g, x0, z0, x1, z1, y0, y1, v) => { for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) g.fill(x, y0, z, x, y1, z, v); };

  function cottage() {
    const g = grid('Cottage', 9, 10, 9, B.cobble);
    g.fill(1, 0, 1, 7, 0, 7, B.cobble).ring(1, 1, 1, 7, 4, 7, B.plank); posts(g, 1, 1, 7, 7, 1, 4, B.log);
    g.fill(4, 1, 1, 4, 2, 1, 0).set(4, 0, 0, B.cobble);                                                     // door and step
    for (const [x, z] of [[2, 1], [6, 1], [1, 4], [7, 4], [4, 7]]) g.fill(x, 2, z, x, 3, z, B.glass);
    gable(g, 0, 8, 0, 8, 5, B.plank);
    g.set(6, 1, 6, B.red).set(6, 1, 5, B.white).fill(2, 1, 6, 3, 2, 6, B.books).set(2, 1, 3, B.dark).set(4, 4, 4, B.lamp);
    return g;
  }
  function house() {
    const g = grid('Big house', 11, 16, 11, B.cobble);
    g.fill(1, 0, 1, 9, 0, 9, B.cobble).ring(1, 1, 1, 9, 4, 9, B.sbrick).fill(1, 5, 1, 9, 5, 9, B.dark).ring(1, 6, 1, 9, 9, 9, B.plank); posts(g, 1, 1, 9, 9, 6, 9, B.log);
    g.fill(5, 1, 1, 5, 2, 1, 0).set(5, 0, 0, B.cobble);
    for (const [x, z] of [[3, 1], [7, 1], [1, 5], [9, 5], [5, 9]]) g.fill(x, 2, z, x, 3, z, B.glass);
    for (const [x, z] of [[3, 1], [7, 1], [5, 1], [1, 3], [1, 7], [9, 3], [9, 7], [5, 9]]) g.fill(x, 7, z, x, 8, z, B.glass);
    for (let j = 0; j <= 4; j++) g.fill(8, 1, 3 + j, 8, 1 + j, 3 + j, B.dark);                               // stairs up the right wall
    g.fill(8, 5, 3, 8, 5, 6, 0);                                                                             // hole in the floor above them
    gable(g, 0, 10, 0, 10, 10, B.plank);
    g.set(5, 4, 5, B.lamp).set(2, 6, 8, B.lamp).set(3, 6, 7, B.red).set(3, 6, 8, B.white).fill(2, 1, 8, 4, 2, 8, B.books).set(4, 1, 4, B.dark).set(6, 6, 3, B.blue).set(6, 6, 4, B.blue);
    return g;
  }
  function tower() {
    const g = grid('Tower', 7, 17, 7, B.sbrick), ring = [[2, 2], [3, 2], [4, 2], [4, 3], [4, 4], [3, 4], [2, 4], [2, 3]];
    g.fill(1, 0, 1, 5, 0, 5, B.sbrick).ring(1, 1, 1, 5, 15, 5, B.sbrick).fill(3, 1, 3, 3, 15, 3, B.log);
    g.fill(3, 1, 1, 3, 2, 1, 0).set(3, 0, 0, B.cobble);
    for (let k = 0; k <= 13; k++) { const [x, z] = ring[(k + 2) % 8]; g.set(x, 1 + k, z, B.sbrick); }       // steps winding up round the post
    g.fill(2, 15, 2, 4, 15, 4, B.sbrick).set(3, 15, 3, B.log); for (const k of [11, 12, 13]) { const [x, z] = ring[(k + 2) % 8]; g.set(x, 15, z, 0); }
    for (let z = 1; z <= 5; z++) for (let x = 1; x <= 5; x++) if ((x === 1 || x === 5 || z === 1 || z === 5) && (x + z) % 2 === 0) g.set(x, 16, z, B.sbrick);
    g.set(3, 16, 3, B.lamp); for (const [x, y, z] of [[3, 6, 5], [1, 9, 3], [5, 12, 3], [3, 11, 1]]) g.fill(x, y, z, x, y + 1, z, B.glass);
    return g;
  }
  function treehouse() {
    const g = grid('Treehouse', 11, 18, 11, B.dirt);
    g.fill(1, 8, 1, 9, 8, 9, B.plank).fill(5, 0, 5, 5, 12, 5, B.log).ring(3, 9, 3, 7, 11, 7, B.plank);
    g.fill(5, 9, 3, 5, 10, 3, 0); for (const [x, z] of [[3, 5], [7, 5], [5, 7]]) g.set(x, 10, z, B.glass);
    for (let z = 0; z < 11; z++) for (let y = 12; y < 18; y++) for (let x = 0; x < 11; x++) if ((x - 5) ** 2 + ((y - 14) * 1.35) ** 2 + (z - 5) ** 2 < 21 && !g.get(x, y, z)) g.set(x, y, z, (x * 7 + y * 3 + z * 5) % 9 ? B.leaf : B.autumn);
    for (let j = 0; j <= 8; j++) g.fill(0, 0, 1 + j, 0, j, 1 + j, B.plank);                                   // stairs up the left side
    posts(g, 1, 1, 9, 9, 9, 9, B.log); g.set(4, 9, 6, B.lamp).set(6, 9, 6, B.red).set(6, 9, 5, B.white);
    return g;
  }
  function castle() {
    const g = grid('Castle', 17, 10, 17, B.cobble);
    g.fill(1, 0, 1, 15, 0, 15, B.cobble).ring(1, 1, 1, 15, 5, 15, B.sbrick).ring(2, 5, 2, 14, 5, 14, B.plank);
    for (let z = 1; z <= 15; z++) for (let x = 1; x <= 15; x++) if ((x === 1 || x === 15 || z === 1 || z === 15) && (x + z) % 2 === 0) g.set(x, 6, z, B.sbrick);
    for (const [tx, tz] of [[0, 0], [14, 0], [0, 14], [14, 14]]) { g.fill(tx, 0, tz, tx + 2, 8, tz + 2, B.sbrick); for (const [a, b] of [[0, 0], [2, 0], [0, 2], [2, 2]]) g.set(tx + a, 9, tz + b, B.sbrick); g.set(tx + 1, 9, tz + 1, B.lamp); }
    g.fill(7, 1, 1, 9, 3, 1, 0).fill(7, 0, 0, 9, 0, 0, B.cobble); for (const x of [5, 11]) g.fill(x, 2, 0, x, 4, 0, B.red);
    for (let j = 0; j <= 3; j++) g.fill(3, 1, 4 + j, 3, 1 + j, 4 + j, B.cobble);                              // steps up to the wall walk
    g.ring(7, 1, 7, 9, 1, 9, B.cobble).set(8, 1, 8, B.water).set(8, 0, 8, B.water);                          // a well in the yard
    for (const [x, z] of [[2, 13], [13, 13], [13, 2]]) g.set(x, 1, z, B.lamp);
    return g;
  }
  function bounce() {
    const g = grid('Bounce park', 13, 12, 13, B.dirt), col = [B.red, B.orange, B.yellow, B.green, B.blue, B.violet, B.pink];
    g.fill(0, 0, 0, 12, 1, 12, B.dirt).fill(0, 2, 0, 12, 2, 12, B.grass);
    g.fill(5, 0, 5, 7, 2, 7, B.boing);                                                                       // three deep: a big bounce
    for (const [x, z, n] of [[2, 2, 1], [10, 2, 2], [2, 10, 2], [10, 10, 1]]) g.fill(x, 3 - n, z, x, 2, z, B.boing);
    [[1, 6, 2], [3, 8, 3], [6, 10, 4], [9, 8, 5], [11, 5, 6], [8, 3, 3]].forEach(([x, z, n], i) => { g.fill(x, 3, z, x, 2 + n, z, col[i % 7]); g.set(x, 3 + n, z, B.boing); });
    g.fill(8, 10, 0, 12, 10, 3, B.cloud).set(10, 11, 1, B.lamp);
    return g;
  }
  return [cottage(), house(), tower(), treehouse(), castle(), bounce()];
})();
