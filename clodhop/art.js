'use strict';
// Everything you see is painted here: block tiles, the block shader, sky and cloud sea, and the little block pictures in the bar.
const Art = (() => {
  const S = 64, A = {}, tiles = []; let seed = 5; const R = () => (seed = Math.imul(seed, 48271) & 0x7fffffff) / 0x7fffffff;
  const tint = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.round(Math.max(0, Math.min(255, k > 0 ? v + (255 - v) * k : v * (1 + k)))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
  const tile = (base, draw) => { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); if (base) { g.fillStyle = base; g.fillRect(0, 0, S, S); } g.lineCap = g.lineJoin = 'round'; draw(g); tiles.push(c); };
  // Classic chunky pixel blocks, 16 x 16, drawn here from scratch (our own patterns, nothing copied), then blown up without blurring.
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const pix = f => tile(null, g => { const d = g.createImageData(16, 16); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const c = f(x, y), k = (x + y * 16) * 4; if (!c) continue; const [r, gg, b] = typeof c === 'string' ? hex(c) : c; d.data.set([r, gg, b, c.a ?? 255], k); } const t = document.createElement('canvas'); t.width = t.height = 16; t.getContext('2d').putImageData(d, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, S, S); });
  const pick = (...c) => c[Math.floor(R() * c.length)], shade = (h, k) => hex(h).map(v => Math.max(0, Math.min(255, Math.round(v * k)))), wob = (h, a = .1) => shade(h, 1 - a + R() * a * 2), alpha = (c, a) => Object.assign(c, { a });
  const GR = ['#5ea83f', '#67b346', '#559a38', '#6cba4c', '#4f9334'], DI = ['#8b5e3c', '#7c5233', '#94673f', '#6f4a2e', '#9a6e45'];
  const grass = () => wob(pick(...GR), .06), dirt = () => R() < .08 ? wob('#a8814f') : R() < .12 ? wob('#5f3f26') : wob(pick(...DI), .05);
  pix(grass);                                                                                                       // 0 grass top
  const lip = [...Array(16)].map(() => 2 + Math.floor(R() * 3)); pix((x, y) => y < lip[x] ? grass() : y === lip[x] && R() < .5 ? wob('#4f9334') : dirt());   // 1 grass side
  pix(dirt);                                                                                                        // 2 dirt
  const blobs = (n, w) => { const m = new Uint8Array(256); for (let i = 0; i < n; i++) { const cx = R() * 16, cy = R() * 16, r = 1 + R() * w; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let dx = Math.abs(x - cx), dy = Math.abs(y - cy); dx = Math.min(dx, 16 - dx); dy = Math.min(dy, 16 - dy); if (dx * dx + dy * dy * 1.6 < r * r) m[x + y * 16] = 1 + (i % 3); } } return m; };
  { const m = blobs(9, 2.2); pix((x, y) => m[x + y * 16] === 1 ? wob('#757575', .05) : m[x + y * 16] === 2 ? wob('#9e9e9e', .04) : wob('#8b8b8b', .06)); }   // 3 stone
  pix(() => R() < .1 ? wob('#cdbb7e') : wob(pick('#e6d59a', '#ead9a0', '#dfcd91'), .03));                                 // 4 sand
  pix((x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return d > 6.5 ? wob('#5a3f25', .08) : Math.floor(d) % 2 ? wob('#b38a55', .04) : wob('#9c7646', .04); });   // 5 log top
  { const st = [...Array(16)].map(() => R()); pix((x, y) => st[x] < .3 ? wob('#4f3720', .06) : (x + Math.floor(y / 5)) % 4 === 0 ? wob('#5d4128', .05) : wob('#6b4c2e', .07)); }   // 6 log side
  pix(() => { const r = R(); return r < .12 ? wob('#26601c', .05) : r < .5 ? wob('#3f8f2e', .06) : r < .8 ? wob('#4a9e35', .06) : wob('#357d27', .05); });   // 7 leaves
  const boards = (base, dark, seam) => pix((x, y) => { const row = Math.floor(y / 4), cut = (row % 2 ? 8 : 0) + (row === 2 ? 4 : 0); if (y % 4 === 3) return wob(dark, .04); if ((x + 16 - cut) % 16 === 0) return wob(seam, .04); return wob(base, .05 + (R() < .1 ? .08 : 0)); });
  boards('#b98c55', '#8a6638', '#9b7444');                                                                             // 8 planks
  pix((x, y) => { const row = Math.floor(y / 4), off = row % 2 ? 4 : 0; if (y % 4 === 3 || (x + off) % 8 === 7) return wob('#b9ab98', .05); return wob(pick('#a4523c', '#9a4a35', '#ad5a42'), .05); });   // 9 bricks
  pix((x, y) => x === 0 || y === 0 || x === 15 || y === 15 ? alpha(shade('#dff3f8', 1), 235) : (x - y === 3 || x - y === 4 || x - y === -7) && x > 1 && x < 14 ? alpha(shade('#ffffff', 1), 170) : alpha(shade('#cfeef8', 1), 40));   // 10 glass
  pix((x, y) => { const d = Math.abs(x - 7.5) + Math.abs(y - 7.5); return x % 5 === 0 || y % 5 === 0 ? wob('#c98a2a', .05) : d < 4 ? wob('#fff3b0', .03) : wob(pick('#ffd760', '#ffe27a', '#f5c94a'), .04); });   // 11 lamp
  pix(() => wob(pick('#ffffff', '#f4f6fa', '#eef1f7'), .01));                                                          // 12 cloud
  pix((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return d < 3 ? wob('#ffd0e6', .03) : d < 6 ? wob('#ff86bf', .04) : wob('#ff5fa8', .05); });   // 13 boing top
  pix((x, y) => (y + (x % 8 < 4 ? 0 : 1)) % 5 === 0 ? wob('#ffd0e6', .03) : wob('#ff5fa8', .05));                    // 14 boing side
  pix((x, y) => alpha((y + Math.floor(x / 4)) % 6 === 0 && x % 4 !== 3 ? shade('#8fd8f0', 1) : wob(pick('#3f8fd1', '#4597d8', '#3a86c6'), .04), 190));   // 15 water
  pix(() => wob(pick('#f4f8ff', '#ffffff', '#e5edf7'), .02));                                                          // 16 snow
  pix(() => { const r = R(); return r < .12 ? wob('#8c3f12', .05) : r < .5 ? wob('#e08a2c', .06) : r < .8 ? wob('#eda040', .06) : wob('#c86e20', .05); });   // 17 autumn leaves
  for (const B of BLOCKS.slice(16, 25)) pix((x, y) => (x + y) % 4 === 0 ? wob(B.c, .03).map(v => v * .88) : (x - y + 16) % 4 === 0 ? wob(B.c, .03).map(v => Math.min(255, v * 1.07)) : wob(B.c, .04));   // 18-26 wool
  { const m = new Uint8Array(256), cells = [[2, 2], [8, 1], [13, 3], [4, 7], [10, 7], [1, 12], [7, 12], [13, 11], [15, 7]]; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let a = 99, b = 99, k = 0; cells.forEach(([cx, cy], i) => { let dx = Math.abs(x - cx), dy = Math.abs(y - cy); dx = Math.min(dx, 16 - dx); dy = Math.min(dy, 16 - dy); const d = dx * dx + dy * dy; if (d < a) { b = a; a = d; k = i; } else if (d < b) b = d; }); m[x + y * 16] = Math.sqrt(b) - Math.sqrt(a) < 1 ? 0 : 1 + k % 3; }
    pix((x, y) => { const v = m[x + y * 16]; return !v ? wob('#545454', .05) : wob(['#8a8a8a', '#7a7a7a', '#969696'][v - 1], .05); }); }   // 27 cobblestone
  boards('#5e4128', '#3f2a18', '#4b3320');                                                                             // 28 dark planks
  pix((x, y) => { const row = Math.floor(y / 4), u = (x + (row % 2) * 2) % 4; return y % 4 === 3 && u !== 0 ? wob('#7a3322', .05) : u === 0 ? wob('#8f3b27', .05) : wob(y % 4 === 0 ? '#c9694a' : '#b8573a', .05); });   // 29 roof tiles
  pix((x, y) => { const off = Math.floor(y / 8) % 2 ? 8 : 0; return y % 8 === 7 || (x + off) % 16 === 15 ? wob('#5c5c5c', .04) : y % 8 === 0 || (x + off) % 16 === 0 ? wob('#a3a3a3', .03) : wob('#8a8a8a', .05); });   // 30 stone bricks
  { const books = [...Array(16)].map(() => pick('#a8322b', '#2f5fa8', '#3c8a3a', '#c99a2e', '#6c3f8f', '#7a4a2a')); pix((x, y) => y < 2 || y > 13 || y === 7 || y === 8 ? wob(y === 7 ? '#3f2a18' : '#5e4128', .04) : x === 0 || x === 15 ? wob('#4b3320', .04) : y < 7 ? wob(books[x], .07) : wob(books[(x * 7) % 16], .07)); }   // 31 bookshelf
  const px = new Uint8Array(S * S * 4 * TILES); tiles.forEach((c, i) => { const d = c.getContext('2d').getImageData(0, 0, S, S).data; for (let y = 0; y < S; y++) px.set(d.subarray(y * S * 4, (y + 1) * S * 4), (i * S + S - 1 - y) * S * 4); });
  const tex = new THREE.DataArrayTexture(px, S, S, TILES); tex.format = THREE.RGBAFormat; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;

  const U = A.U = { uTex: { value: tex }, uSun: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uTop: { value: new THREE.Color() }, uFar: { value: new THREE.Vector2(110, 290) }, uT: { value: 0 }, uNight: { value: 0 } };
  const V = `precision highp float; in vec4 position; in vec4 b; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uT; out vec3 vT; out vec3 vL; out float vD;
    void main() { float q = floor(b.w / 4.), c = b.w - q * 4.; vT = vec3(c == 1. || c == 2. ? 1. : 0., c > 1.5 ? 1. : 0., q); vL = vec3(b.xyz) / vec3(248., 248., 255.);
      vec4 w = modelMatrix * vec4(position.xyz, 1.); if (position.w > .5) w.y += -.14 + .04 * sin(w.x * .9 + uT * 1.6) * cos(w.z * .8 + uT * 1.2); vec4 e = viewMatrix * w; vD = length(e.xyz); gl_Position = projectionMatrix * e; }`;
  const F = `precision highp float; precision highp sampler2DArray; uniform sampler2DArray uTex; uniform vec3 uSun, uFog; uniform vec2 uFar; in vec3 vT; in vec3 vL; in float vD; out vec4 o;
    void main() { vec4 c = texture(uTex, vec3(vT.xy, floor(vT.z + .5))); float l = min(vL.y, 1.); vec3 k = uSun * pow(vL.x, 1.5) + vec3(1.05, .84, .56) * pow(l, 1.6) + vec3(.085, .075, .12);
      o = vec4(mix(c.rgb * min(k, vec3(1.12)) * vL.z, uFog, smoothstep(uFar.x, uFar.y, vD) * .8), c.a); }`;
  const mat = (o, u = U) => new THREE.RawShaderMaterial({ vertexShader: V, fragmentShader: F, uniforms: u, glslVersion: THREE.GLSL3, ...o });
  A.solid = mat({}); A.clear = mat({ transparent: true, depthWrite: false }); A.heldSun = { value: new THREE.Color() }; A.held = mat({ transparent: true }, { ...U, uSun: A.heldSun });
  // Every chunk uses the same corner order, so they all share one list of triangles instead of each making its own.
  let IX = new Uint32Array(0); const quads = q => { if (IX.length < q * 6) { IX = new Uint32Array(Math.max(q * 6, IX.length * 2)); for (let i = 0, k = 0, v = 0; k < IX.length; i++, v += 4) { IX[k++] = v; IX[k++] = v + 1; IX[k++] = v + 2; IX[k++] = v; IX[k++] = v + 2; IX[k++] = v + 3; } } return IX.subarray(0, q * 6); };
  A.geo = (bytes, size) => { const g = new THREE.BufferGeometry(), n = bytes.length / 8, q = n / 4, ix = quads(q), ib = new THREE.InterleavedBuffer(bytes, 8);
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 4, 0)); g.setAttribute('b', new THREE.InterleavedBufferAttribute(ib, 4, 4)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = size; return g; };
  const unit = new THREE.Sphere(new THREE.Vector3(.5, .5, .5), 1);
  A.cube = v => { const a = []; for (const f of FACES) f.v.forEach((p, c) => a.push(...p, 0, 248, v === 10 ? 248 : 0, f.s * 255, BLOCKS[v].t[f.k] * 4 + c)); return A.geo(new Uint8Array(a), unit); };

  // sky, sun and stars, with one cloud layer overhead and a sea of cloud far below
  A.sky = new THREE.Mesh(new THREE.SphereGeometry(400, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...U, uDir: { value: new THREE.Vector3(0, 1, 0) } }, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 uFog, uTop, uDir; uniform float uT, uNight; float h(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
    void main() { vec3 v = normalize(d); float y = v.y; vec3 c = mix(uFog, uTop, smoothstep(.0, .75, y)); float s = dot(v, uDir); c += (1. - uNight) * (vec3(1., .9, .6) * smoothstep(.9965, .9975, s) + vec3(.35, .2, .05) * pow(max(s, 0.), 24.)); c += uNight * vec3(1., .95, .85) * smoothstep(.9975, .998, dot(v, normalize(vec3(-.4, .6, .5))));
      if (uNight > .01 && y > 0.) { vec2 q = v.xz / (y + .35) * 60.; c += uNight * step(.985, h(floor(q))) * smoothstep(.35, .1, length(fract(q) - .5)) * .8; }
      vec2 p = v.xz / max(abs(y), .02) * (y > 0. ? 2.2 : 1.5) + uT * .012; float m = n(p) * .55 + n(p * 2.3) * .3 + n(p * 5.) * .15; vec3 w = mix(vec3(1., .97, .94), vec3(.3, .28, .48), uNight);
      if (y > 0.) c = mix(c, w, smoothstep(.56, .7, m) * smoothstep(.06, .3, y) * .75); else c = mix(uFog, mix(mix(uFog * .86, w, .25), w, smoothstep(.3, .7, m)), smoothstep(0., .2, -y)); gl_FragColor = vec4(c, 1.); }` }));
  A.sky.renderOrder = -10; A.sky.frustumCulled = false;

  A.icon = (c, v) => { const n = c.width, g = c.getContext('2d'), k = n / 2, T = BLOCKS[v].t; g.clearRect(0, 0, n, n); const face = (t, a, b, cc, d, e, f, dark) => { g.setTransform(a / S, b / S, cc / S, d / S, e, f); if (BLOCKS[v].see) { g.fillStyle = '#8fd0e6'; g.fillRect(0, 0, S, S); } g.imageSmoothingEnabled = false; g.drawImage(tiles[t], 0, 0); if (dark) { g.fillStyle = `rgba(42,18,52,${dark})`; g.fillRect(0, 0, S, S); } }, w = k * .86, h = w * .5, x = k, y = n * .04, u = n * .92 - 2 * h;
    face(T[1], w, h, 0, u, x - w, y + h, .1); face(T[1], w, -h, 0, u, x, y + 2 * h, .26); face(T[0], w, h, -w, h, x, y, 0); g.setTransform(1, 0, 0, 1, 0, 0); };
  return A;
})();
