// Kitebound: terrain, scenery, sky. Everything is generated from a seed.
const T = THREE, N = 256, SEA = 10;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rngOf = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = (x, z, s = 0) => { let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function vn(x, z, s) { const i = Math.floor(x), j = Math.floor(z), u = ss(0, 1, x - i), v = ss(0, 1, z - j); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); }
const fbm = (x, z, s) => vn(x, z, s) * .55 + vn(x * 2.1, z * 2.1, s + 1) * .29 + vn(x * 4.3, z * 4.3, s + 2) * .16;
const gauss = (x, z, cx, cz, r) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (2 * r * r));

const ARENA = { x: 128, z: 122, r: 18, h: 22 };
// x, z, radius, height of flattened clearings
const PADS = [[128, 208, 11, 15], [190, 72, 13, 22], [62, 170, 12, 13], [204, 162, 8, 31], [150, 196, 5, 15], [92, 104, 9, 27], [165, 130, 7, 20], [96, 190, 8, 14], [226, 128, 8, 16], [165, 66, 5, 21], [160, 222, 7, 13]];
const ISLES = [{ x: 148, z: 58, r: 10, top: 50 }, { x: 124, z: 44, r: 8, top: 58 }, { x: 100, z: 52, r: 11, top: 66 }];
const HT = new Int16Array(N * N), OBS = new Int16Array(N * N), MAT = new Uint8Array(N * N), BIO = new Uint8Array(N * N), SKT = new Int16Array(N * N), SKB = new Int16Array(N * N);
const B_MEADOW = 0, B_SNOW = 1, B_CRIMSON = 2, B_DUNE = 3, B_MARSH = 4, B_BEACH = 5, B_ARENA = 6, B_SKY = 7;
const BIOME_NAME = ['Larkmeadow', 'Hushpeak', 'Russet Wood', 'Saltlick Mesas', 'Toadlamp Fen', 'The Shore', 'The Mooring', 'The Skerries'];

function rawHeight(x, z) {
  const d = Math.hypot(x - 128, z - 128) / 121 + (fbm(x * .022, z * .022, 3) - .5) * .32, isl = ss(1, .74, d);
  const n = fbm(x * .018, z * .018, 11), n2 = fbm(x * .055, z * .055, 21);
  let h = SEA - 7 + isl * (10.5 + n * 9 + n2 * 3);
  const g = gauss(x, z, 70, 76, 24), cr = gauss(x, z, 190, 70, 30), du = gauss(x, z, 204, 160, 27), ma = gauss(x, z, 58, 170, 25);
  h += g * 42 * (.75 + .5 * n2) * isl;
  h += cr * 9 * n2 * isl;
  h += du * isl * 11 * ss(.49, .53, fbm(x * .05, z * .05, 41)) * 1.2;
  h -= ma * isl * (5 + 4 * ss(.5, .6, fbm(x * .06, z * .06, 51)));
  const a = clamp(g * 2.4 + cr * .9, 0, 1), t = h / 5, th = 5 * (Math.floor(t) + ss(.6, .95, t - Math.floor(t)));
  h = lerp(h, th, a * (h > SEA + 3 ? 1 : 0));
  const r = Math.hypot(x - ARENA.x, z - ARENA.z);
  if (r < 46) {
    const ang = Math.atan2(z - ARENA.z, x - ARENA.x), gap = Math.abs(Math.sin(ang * 2)) < .2;
    if (r < ARENA.r) h = ARENA.h; else if (r < ARENA.r + 5) h = gap ? ARENA.h : ARENA.h + 7 + Math.floor(hash(Math.floor(ang * 9), 5) * 4);
    else h = lerp(ARENA.h, h, ss(ARENA.r + 5, 46, r));
  }
  for (const [px, pz, pr, ph] of PADS) { const q = Math.hypot(x - px, z - pz); if (q < pr * 2) h = lerp(ph, h, ss(pr, pr * 2, q)); }
  return h;
}
function genTerrain() {
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = i + j * N, h = Math.max(1, Math.floor(rawHeight(i, j))); HT[k] = h;
    const w = (fbm(i * .07, j * .07, 61) - .5) * 22, D = (x, z) => Math.hypot(i - x, j - z) + w;
    let b = B_MEADOW;
    if (D(70, 76) < 42) b = h > 25 ? B_SNOW : B_MEADOW; else if (D(190, 68) < 46) b = B_CRIMSON; else if (D(206, 158) < 46) b = B_DUNE; else if (D(58, 170) < 40) b = B_MARSH;
    if (Math.hypot(i - ARENA.x, j - ARENA.z) < ARENA.r + 5) b = B_ARENA;
    if (h <= SEA + 1 && b !== B_MARSH) b = B_BEACH;
    BIO[k] = b;
  }
  const col = (x, z, h) => { const k = x + z * N; HT[k] = h; MAT[k] = 1; };
  // lookout tower near the start: climb it, jump, glide
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) col(150 + i, 196 + j, 15 + (Math.abs(i) === 2 && Math.abs(j) === 2 ? 19 : 17));
  // broken walls in the fen ruin and scattered ruins
  for (const [cx, cz, r, y] of [[62, 170, 10, 13], [96, 190, 6, 14], [165, 130, 6, 20], [226, 128, 7, 16]])
    for (let a = 0; a < 64; a++) { const x = Math.round(cx + Math.cos(a / 64 * 6.283) * r), z = Math.round(cz + Math.sin(a / 64 * 6.283) * r), q = hash(a >> 2, cx); if (q > .45) col(x, z, y + 1 + Math.floor(q * 5)); }
  for (const s of ISLES) for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) {
    const x = s.x + i, z = s.z + j, d = Math.hypot(i, j) + (vn(x * .3, z * .3, 71) - .5) * 4; if (d > s.r) continue;
    const k = x + z * N; SKT[k] = s.top; SKB[k] = s.top - 2 - Math.floor((1 - d / s.r) * 9 + hash(x, z, 9) * 2);
  }
}
const cell = (x, z) => { const i = Math.floor(x), j = Math.floor(z); return i < 0 || j < 0 || i >= N || j >= N ? -1 : i + j * N; };
// height of the surface a body at height y would stand on, or be blocked by
function surf(x, z, y) { const k = cell(x, z); if (k < 0) return 1; if (SKT[k] && y + 1.6 > SKB[k]) return SKT[k]; return Math.max(HT[k], OBS[k]); }
const groundAt = (x, z) => { const k = cell(x, z); return k < 0 ? 1 : HT[k]; };

const C = h => new T.Color(h);
const TOPC = [['#79b94a', '#8cc653'], ['#eef5fb', '#dfeaf5'], ['#c9803a', '#d6924a'], ['#e3bf7a', '#dcb268'], ['#5d8a56', '#6b9a5a'], ['#ecd9a0', '#e5cf92'], ['#8d8a9c', '#9a97a8'], ['#7cc98a', '#8bd597']].map(a => a.map(C));
const SIDEC = ['#8a6242', '#9fb2c6', '#7d4c36', '#cf8a55', '#5b5040', '#d8c08a', '#6c6980', '#8c7a6a'].map(C), DEEPC = ['#7c7f86', '#7b8ba3', '#6e5c63', '#b9653f', '#55605c', '#a89878', '#5a5770', '#8b8fa6'].map(C);
const STRATA = ['#cf8a55', '#b9653f', '#dba56c', '#a5533a'].map(C), BRICK = [C('#a7a59a'), C('#94938a')];
function pixelTex(size, fn, rep) { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { g.fillStyle = fn(x, y); g.fillRect(x, y, 1, 1); } const t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.minFilter = T.NearestMipmapLinearFilter; t.colorSpace = T.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
let grainTex, boxGeo = new T.BoxGeometry(1, 1, 1);

function buildTerrain(scene) {
  grainTex = pixelTex(16, (x, y) => { const v = 226 + Math.floor(hash(x, y, 5) * 4) * 9; return `rgb(${v},${v},${v})`; });
  const mat = new T.MeshLambertMaterial({ vertexColors: true, map: grainTex });
  for (let cj = 0; cj < N; cj += 32) for (let ci = 0; ci < N; ci += 32) {
    const P = [], Q = [], U = [], K = [], I = []; let n = 0;
    const quad = (a, b, c, d, nx, ny, nz, col, s) => { P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) { Q.push(nx, ny, nz); K.push(col.r * s[i], col.g * s[i], col.b * s[i]); } U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; };
    const one = [1, 1, 1, 1];
    const side = (x, z, d, y0, y1, col, s) => {
      if (d === 0) quad([x + 1, y0, z + 1], [x + 1, y0, z], [x + 1, y1, z], [x + 1, y1, z + 1], 1, 0, 0, col, s);
      else if (d === 1) quad([x, y0, z], [x, y0, z + 1], [x, y1, z + 1], [x, y1, z], -1, 0, 0, col, s);
      else if (d === 2) quad([x, y0, z + 1], [x + 1, y0, z + 1], [x + 1, y1, z + 1], [x, y1, z + 1], 0, 0, 1, col, s);
      else quad([x + 1, y0, z], [x, y0, z], [x, y1, z], [x + 1, y1, z], 0, 0, -1, col, s);
    };
    const DX = [1, -1, 0, 0], DZ = [0, 0, 1, -1];
    const column = (x, z, A, top, bottomOf, b, brick, under) => {
      const at = (i, j) => { const k = cell(i, j); return k < 0 ? 0 : A[k]; };
      const ao = (a, b2, c) => 1 - .13 * ((at(...a) > top) + (at(...b2) > top) + (at(...c) > top));
      const m = hash(x, z, 1), tc = (brick ? BRICK : TOPC[b])[m > .5 ? 1 : 0].clone().multiplyScalar(.93 + hash(x, z, 2) * .12);
      if (b === B_ARENA && !brick && (Math.floor(Math.hypot(x - 128, z - 122)) % 6 === 0)) tc.multiplyScalar(.75);
      quad([x, top, z + 1], [x + 1, top, z + 1], [x + 1, top, z], [x, top, z], 0, 1, 0, tc, [ao([x - 1, z + 1], [x - 1, z], [x, z + 1]), ao([x + 1, z + 1], [x + 1, z], [x, z + 1]), ao([x + 1, z - 1], [x + 1, z], [x, z - 1]), ao([x - 1, z - 1], [x - 1, z], [x, z - 1])]);
      for (let d = 0; d < 4; d++) {
        const lo = bottomOf(x + DX[d], z + DZ[d]);
        for (let y = top - 1; y >= lo; y--) {
          let c = brick ? BRICK[(x + y + z) & 1] : b === B_DUNE ? STRATA[(y >> 1) & 3] : top - y > 3 ? DEEPC[b] : SIDEC[b];
          c = c.clone().multiplyScalar(.9 + hash(x + y * 7, z + y * 13, 3) * .16);
          const dk = y === lo ? .68 : 1, s = [dk, dk, 1, 1];
          if (y === top - 1 && !brick && b !== B_ARENA) { side(x, z, d, y, y + .72, c, s); side(x, z, d, y + .72, y + 1, tc, one); } else side(x, z, d, y, y + 1, c, s);
        }
      }
      if (under != null) quad([x, under, z], [x + 1, under, z], [x + 1, under, z + 1], [x, under, z + 1], 0, -1, 0, DEEPC[b], one);
    };
    for (let z = cj; z < cj + 32; z++) for (let x = ci; x < ci + 32; x++) {
      const k = x + z * N;
      if (HT[k] > 2) column(x, z, HT, HT[k], (i, j) => { const q = cell(i, j); return Math.max(2, q < 0 ? 2 : HT[q]); }, BIO[k], MAT[k] === 1);
      if (SKT[k]) { const bt = SKB[k]; column(x, z, SKT, SKT[k], (i, j) => { const q = cell(i, j); return q >= 0 && SKT[q] ? Math.max(bt, SKB[q] > bt ? bt : SKT[k]) : bt; }, B_SKY, false, bt); }
    }
    if (!n) continue;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setIndex(I);
    const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; scene.add(m);
  }
}

// ---- scenery: instanced boxes, split into map sectors so off-screen ones are skipped
function buildScenery(scene) {
  const R = rngOf(77), solid = new Map(), tufts = new Map();
  const put = (M, x, y, z, sx, sy, sz, c, ry = 0) => { const key = (x >> 6) + ',' + (z >> 6); if (!M.has(key)) M.set(key, []); M.get(key).push([x, y, z, sx, sy, sz, c, ry]); };
  const bx = (...a) => put(solid, ...a);
  const nearPad = (x, z) => PADS.some(p => Math.hypot(x - p[0], z - p[1]) < p[2] + 1) || Math.hypot(x - ARENA.x, z - ARENA.z) < ARENA.r + 7;
  const tree = (x, z, b, y) => {
    const k = x + z * N, cx = x + .5, cz = z + .5, s = R();
    if (b === B_MARSH) { const h = 4 + Math.floor(R() * 5), c = ['#d8577a', '#4fb3b0', '#e0a23c'][Math.floor(R() * 3)]; bx(cx, y + h / 2, cz, .8, h, .8, '#e9e0cc'); bx(cx, y + h + .4, cz, 4.4, .9, 4.4, c); bx(cx, y + h + 1.2, cz, 2.8, .8, 2.8, c); bx(cx + 1.3, y + h + .9, cz + .9, .7, .2, .7, '#fff4dc'); bx(cx - 1.1, y + h + .9, cz - 1.3, .6, .2, .6, '#fff4dc'); OBS[k] = y + h + 1; return; }
    if (b === B_DUNE) { const h = 2 + Math.floor(R() * 3); bx(cx, y + h / 2, cz, .8, h, .8, '#5f9a55'); bx(cx + .8, y + h * .6, cz, 1, .45, .45, '#5f9a55'); bx(cx + 1.15, y + h * .6 + .5, cz, .4, 1, .4, '#6aa85f'); bx(cx, y + h + .12, cz, .4, .25, .4, '#f0648c'); OBS[k] = y + h; return; }
    if (b === B_SNOW) { const h = 6 + Math.floor(R() * 4); bx(cx, y + h / 2, cz, .7, h, .7, '#5f4636'); for (let i = 0; i < 4; i++) { const w = 4.2 - i; bx(cx, y + 2.2 + i * 1.5, cz, w, 1, w, '#3c6b5c'); bx(cx, y + 2.8 + i * 1.5, cz, w * .92, .25, w * .92, '#f3f8fc'); } OBS[k] = y + h; return; }
    const h = 4 + Math.floor(s * 4), cr = b === B_CRIMSON, sk = b === B_SKY, cs = cr ? ['#b8402f', '#d65f33', '#e58a3a'] : sk ? ['#f2a7c3', '#f7c0d4', '#e78fb3'] : ['#4f9440', '#5fa648', '#74b653'];
    bx(cx, y + h / 2, cz, .75, h, .75, cr ? '#5a3a34' : '#7a5638');
    bx(cx, y + h + .3, cz, 4.4, 2, 4.4, cs[0]); bx(cx + .3, y + h + 1.8, cz - .2, 3, 1.6, 3.2, cs[1]); bx(cx - 1.4, y + h - .5, cz + 1.2, 2, 1.5, 2, cs[2]); bx(cx + 1.5, y + h - .2, cz + 1.1, 1.8, 1.4, 2, cs[1]);
    OBS[k] = y + h;
  };
  const dens = [.013, .016, .03, .006, .014, 0, 0, .05];
  for (let z = 6; z < N - 6; z++) for (let x = 6; x < N - 6; x++) {
    const k = x + z * N;
    if (SKT[k] && SKT[k - 2] && SKT[k + 2] && SKT[k - 2 * N] && SKT[k + 2 * N]) { if (R() < .03 && ISLES.every(s => Math.hypot(x - s.x, z - s.z) > 5)) { const y = SKT[k], h = 4; bx(x + .5, y + 2, z + .5, .7, h, .7, '#8a6a5a'); bx(x + .5, y + 4.4, z + .5, 3.8, 1.8, 3.8, '#f2a7c3'); bx(x + .8, y + 5.6, z + .3, 2.4, 1.2, 2.6, '#f7c0d4'); } else if (R() < .25) put(tufts, x + R(), SKT[k] + .2, z + R(), .09, .5, .09, ['#5fae70', '#fff1a8', '#f7c0d4'][Math.floor(R() * 3)], R() * 3); }
    const y = HT[k], b = BIO[k]; if (MAT[k] || y <= SEA) continue;
    const flat = HT[k - 1] === y && HT[k + 1] === y && HT[k - N] === y && HT[k + N] === y, r = R();
    const grove = ss(.35, .65, vn(x * .08, z * .08, 91)) * 1.8;
    if (flat && r < dens[b] * grove && !nearPad(x, z) && !OBS[k - 2] && !OBS[k + 2] && !OBS[k - 2 * N] && !OBS[k + 2 * N] && !OBS[k - N - 1] && !OBS[k + N + 1]) { tree(x, z, b, y); continue; }
    if (b === B_ARENA) continue;
    if (r > .985 && !nearPad(x, z)) { const s = .5 + R(); bx(x + .5, y + s * .3, z + .5, s, s * .7, s * .9, b === B_SNOW ? '#b9c8d8' : b === B_DUNE ? '#b9653f' : '#85878c', R() * 3); }
    const g = b === B_SNOW ? .02 : b === B_DUNE || b === B_BEACH ? .03 : .3;
    if (R() < g) for (let q = 0; q < 2; q++) { const fl = R() < .12, cs = b === B_CRIMSON ? ['#e0a04a', '#b96a30'] : b === B_MARSH ? ['#7fb06a', '#3f6f48'] : b === B_DUNE || b === B_BEACH ? ['#b9a25a', '#8f9a55'] : ['#8fd058', '#5f9f3c'], hh = .3 + R() * .4; put(tufts, x + R(), y + hh / 2, z + R(), .09, hh, .09, cs[q], R() * 3); if (fl) put(tufts, x + .5, y + .55, z + .5, .24, .2, .24, ['#ffffff', '#ffd84f', '#ef6f8e', '#8fa8ff'][Math.floor(R() * 4)], R() * 3); }
  }
  const wind = { value: 0 };
  const sway = new T.MeshLambertMaterial(); sway.onBeforeCompile = s => { s.uniforms.uT = wind; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat sw=(position.y+.5)*.9; transformed.x+=sin(uT*1.8+instanceMatrix[3].x*.4+instanceMatrix[3].z*.3)*sw;'); };
  const mk = (M, mat, shadow) => { const m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), col = new T.Color(); for (const a of M.values()) { const im = new T.InstancedMesh(boxGeo, mat, a.length); a.forEach((b, i) => { q.setFromAxisAngle(up, b[7]); m4.compose(new T.Vector3(b[0], b[1], b[2]), q, new T.Vector3(b[3], b[4], b[5])); im.setMatrixAt(i, m4); im.setColorAt(i, col.set(b[6]).multiplyScalar(.94 + hash(i, 3) * .12)); }); im.castShadow = shadow; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); } };
  mk(solid, new T.MeshLambertMaterial({ map: grainTex }), true); mk(tufts, sway, false);
  return wind;
}

function buildSky(scene) {
  const u = { top: { value: C('#3f8fd8') }, bot: { value: C('#cfe8f0') }, sun: { value: new T.Vector3(0, 1, 0) }, night: { value: 0 }, glow: { value: C('#ffd9a0') } };
  const dome = new T.Mesh(new T.SphereGeometry(480, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 top,bot,sun,glow;uniform float night;
float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
void main(){vec3 n=normalize(d);float y=clamp(n.y,0.,1.);vec3 c=mix(bot,top,pow(y,.55));float s=max(dot(n,sun),0.);c+=glow*pow(s,6.)*.3;
vec3 r=normalize(cross(sun,vec3(0.,0.,1.))),t=cross(r,sun);vec2 q=vec2(dot(n,r),dot(n,t));
if(s>0.&&max(abs(q.x),abs(q.y))<.05)c=vec3(1.6,1.4,1.);float m=-dot(n,sun);if(m>0.&&max(abs(q.x),abs(q.y))<.035)c=vec3(.9,.95,1.1);
vec3 g=floor(n*140.);if(n.y>.02&&h(g)>.9965)c+=vec3(night*.9);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` })); dome.renderOrder = -1; dome.frustumCulled = false; scene.add(dome);
  const R = rngOf(5), boxes = []; for (let i = 0; i < 34; i++) { const x = R() * 560 - 150, z = R() * 560 - 150, y = 92 + R() * 16; for (let j = 0; j < 4; j++) boxes.push([x + R() * 20, y + R() * 2, z + R() * 14, 12 + R() * 16, 3 + R() * 2, 9 + R() * 10]); }
  const cl = new T.InstancedMesh(boxGeo, new T.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: .82, emissive: '#8899aa', emissiveIntensity: .35 }), boxes.length), m = new T.Matrix4(); boxes.forEach((b, i) => { m.makeScale(b[3], b[4], b[5]); m.setPosition(b[0], b[1], b[2]); cl.setMatrixAt(i, m); }); cl.frustumCulled = false; scene.add(cl);
  const wt = pixelTex(32, (x, y) => { const v = vn(x / 4, y / 4, 8) > .62 ? 255 : 214 + Math.floor(hash(x, y, 4) * 3) * 8; return `rgb(${v},${v},${v})`; }, true); wt.repeat.set(110, 110);
  const water = new T.Mesh(new T.PlaneGeometry(900, 900), new T.MeshPhongMaterial({ color: '#2f9fb5', map: wt, transparent: true, opacity: .76, shininess: 60, specular: '#557788' })); water.rotation.x = -Math.PI / 2; water.position.set(128, SEA - .2, 128); water.receiveShadow = true; scene.add(water);
  const bed = new T.Mesh(new T.PlaneGeometry(900, 900), new T.MeshLambertMaterial({ color: '#2b7f8c' })); bed.rotation.x = -Math.PI / 2; bed.position.set(128, 1.9, 128); scene.add(bed);
  return { u, dome, cl, wt };
}
