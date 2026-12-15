'use strict';
// Everything you see is painted here: block tiles, the block shader, sky and cloud sea, and the little block pictures in the bar.
const Art = (() => {
  const S = 64, A = {}, tiles = []; let seed = 5; const R = () => (seed = Math.imul(seed, 48271) & 0x7fffffff) / 0x7fffffff;
  const tint = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.round(Math.max(0, Math.min(255, k > 0 ? v + (255 - v) * k : v * (1 + k)))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
  const tile = (base, draw) => { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); if (base) { g.fillStyle = base; g.fillRect(0, 0, S, S); } g.lineCap = g.lineJoin = 'round'; draw(g); tiles.push(c); };
  // blobs that wrap round the edges, so neighbouring blocks join up
  const blob = (g, x, y, rx, ry, a, col) => { g.fillStyle = col; for (const i of [-S, 0, S]) for (const j of [-S, 0, S]) { g.beginPath(); g.ellipse(x + i, y + j, rx, ry, a, 0, 7); g.fill(); } };
  const many = (g, n, r0, r1, cols, flat = .7) => { for (let i = 0; i < n; i++) { const r = r0 + R() * (r1 - r0); blob(g, R() * S, R() * S, r, r * flat, R() * 3, cols[i % cols.length]); } };
  const box = (g, x, y, w, h, r, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const rim = (g, k = .16) => { g.lineWidth = 3; g.strokeStyle = `rgba(255,255,255,${k})`; g.strokeRect(1.5, 1.5, S - 3, S - 3); };
  const moss = g => many(g, 46, 3, 7, ['#3cc4a6', '#2fae93', '#4ad0b0', '#2a9f8a'], .55), soil = g => { many(g, 14, 4, 9, ['#96546f', '#7d4059'], .7); many(g, 5, 2, 4, ['#b9788c'], .8); };
  tile('#34b79b', g => { moss(g); many(g, 4, 1.5, 2.2, ['#fff3c9', '#ffb3a1'], 1); });
  tile('#8a4a63', g => { soil(g); g.fillStyle = '#34b79b'; g.beginPath(); g.moveTo(0, 0); g.lineTo(S, 0); g.lineTo(S, 14); for (let i = 4; i > 0; i--) g.quadraticCurveTo(i * 16 - 8, i % 2 ? 34 : 25, i * 16 - 16, 14); g.fill(); g.save(); g.clip(); moss(g); g.restore(); });
  tile('#8a4a63', soil);
  tile('#918db3', g => { many(g, 9, 9, 16, ['#9b97bd', '#8783aa', '#a29ec4'], .6); g.strokeStyle = '#77729b'; g.lineWidth = 2.5; for (const [a, b, c, d] of [[8, 14, 22, 19], [40, 8, 52, 15], [30, 40, 46, 36], [10, 50, 20, 46]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } });
  tile('#ffdf9e', g => { g.strokeStyle = '#f3c983'; g.lineWidth = 2.5; for (let y = 8; y < S; y += 16) { g.beginPath(); g.moveTo(-4, y); for (let x = 0; x <= S; x += 16) g.quadraticCurveTo(x + 4, y + 5, x + 12, y); g.stroke(); } many(g, 10, 1, 2, ['#fff0c8', '#e8b871'], 1); });
  tile('#7a5146', g => { [['#e6b582', 27], ['#cf9667', 21], ['#e6b582', 16], ['#cf9667', 11], ['#e6b582', 6]].forEach(([c, r]) => blob(g, 32, 32, r, r, 0, c)); });
  tile('#7a5146', g => { g.lineWidth = 4; for (let i = 0; i < 5; i++) { g.strokeStyle = i % 2 ? '#68423a' : '#8d6254'; const x = 6 + i * 13; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 5, 20, x - 5, 44, x, S); g.stroke(); } });
  const leaf = (a, b, c) => g => { for (let i = 0; i < 40; i++) blob(g, R() * S, R() * S, 8, 4.5, R() * 3, [a, b, c][i % 3]); };
  tile('#ef6f63', leaf('#ff8673', '#f2705f', '#ffa08a'));
  tile('#e0a468', g => { for (let i = 0; i < 4; i++) { box(g, 1, i * 16 + 1, S - 2, 14, 4, i % 2 ? '#eab47b' : '#dd9f62'); g.strokeStyle = '#c48750'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(10, i * 16 + 8); g.quadraticCurveTo(30, i * 16 + 5, 54, i * 16 + 9); g.stroke(); } });
  tile('#efc9b1', g => { for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) box(g, i * 32 + (j % 2) * 16 + 1.5, j * 16 + 1.5, 29, 13, 4, ['#c9564f', '#d7685c', '#bd4a48'][(i + j * 2 + 3) % 3]); });
  tile(null, g => { g.fillStyle = 'rgba(200,240,255,.2)'; g.fillRect(0, 0, S, S); g.lineWidth = 6; g.strokeStyle = 'rgba(240,253,255,.95)'; g.strokeRect(3, 3, S - 6, S - 6); g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.moveTo(16, 30); g.lineTo(30, 16); g.moveTo(18, 42); g.lineTo(42, 18); g.stroke(); });
  tile('#ffd85f', g => { box(g, 5, 5, 54, 54, 16, '#ffe98f'); box(g, 13, 13, 38, 38, 14, '#fff6c4'); rim(g, .5); });
  tile('#fbf6ff', g => { many(g, 12, 9, 15, ['#ffffff', '#efe6fa', '#ffffff'], .8); });
  tile('#ff5fa8', g => { blob(g, 32, 32, 27, 27, 0, '#ff86bf'); blob(g, 32, 32, 18, 18, 0, '#ffd0e6'); blob(g, 32, 32, 9, 9, 0, '#ff5fa8'); });
  tile('#ff5fa8', g => { g.lineWidth = 8; g.strokeStyle = '#ffd0e6'; for (const y of [13, 33, 53]) { g.beginPath(); g.moveTo(6, y - 4); g.bezierCurveTo(22, y + 9, 42, y - 13, 58, y + 4); g.stroke(); } });
  tile(null, g => { g.fillStyle = 'rgba(70,190,225,.68)'; g.fillRect(0, 0, S, S); g.lineWidth = 3; g.strokeStyle = 'rgba(215,250,255,.55)'; for (const [x, y] of [[6, 14], [36, 30], [12, 48]]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 9, y - 6, x + 18, y); g.stroke(); } });
  tile('#f2f6ff', g => many(g, 14, 5, 11, ['#ffffff', '#e2eafb'], .6));
  tile('#f5b13c', leaf('#ffc24d', '#f2a93a', '#ffd675'));
  for (const B of BLOCKS.slice(16)) tile(B.c, g => { box(g, 4, 4, 56, 56, 12, tint(B.c, .1)); g.setLineDash([7, 7]); g.lineWidth = 3; g.strokeStyle = tint(B.c, B.n[0] === 'W' ? -.18 : .42); g.beginPath(); g.roundRect(9, 9, 46, 46, 9); g.stroke(); g.setLineDash([]); g.lineWidth = 4; g.strokeStyle = tint(B.c, -.14); g.beginPath(); g.moveTo(27, 27); g.lineTo(37, 37); g.moveTo(37, 27); g.lineTo(27, 37); g.stroke(); });
  const px = new Uint8Array(S * S * 4 * TILES); tiles.forEach((c, i) => { const d = c.getContext('2d').getImageData(0, 0, S, S).data; for (let y = 0; y < S; y++) px.set(d.subarray(y * S * 4, (y + 1) * S * 4), (i * S + S - 1 - y) * S * 4); });
  const tex = new THREE.DataArrayTexture(px, S, S, TILES); tex.format = THREE.RGBAFormat; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.needsUpdate = true;

  const U = A.U = { uTex: { value: tex }, uSun: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uTop: { value: new THREE.Color() }, uFar: { value: new THREE.Vector2(110, 290) }, uT: { value: 0 }, uNight: { value: 0 } };
  const V = `precision highp float; in vec4 position; in vec4 b; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float uT; out vec3 vT; out vec3 vL; out float vD;
    void main() { float q = floor(b.w / 4.), c = b.w - q * 4.; vT = vec3(c == 1. || c == 2. ? 1. : 0., c > 1.5 ? 1. : 0., q); vL = vec3(b.xyz) / vec3(248., 248., 255.);
      vec4 w = modelMatrix * vec4(position.xyz, 1.); if (position.w > .5) w.y += -.14 + .04 * sin(w.x * .9 + uT * 1.6) * cos(w.z * .8 + uT * 1.2); vec4 e = viewMatrix * w; vD = length(e.xyz); gl_Position = projectionMatrix * e; }`;
  const F = `precision highp float; precision highp sampler2DArray; uniform sampler2DArray uTex; uniform vec3 uSun, uFog; uniform vec2 uFar; in vec3 vT; in vec3 vL; in float vD; out vec4 o;
    void main() { vec4 c = texture(uTex, vec3(vT.xy, floor(vT.z + .5))); float l = min(vL.y, 1.); vec3 k = uSun * pow(vL.x, 1.5) + vec3(1.05, .84, .56) * pow(l, 1.6) + vec3(.085, .075, .12);
      o = vec4(mix(c.rgb * min(k, vec3(1.12)) * vL.z, uFog, smoothstep(uFar.x, uFar.y, vD) * .8), c.a); }`;
  const mat = (o, u = U) => new THREE.RawShaderMaterial({ vertexShader: V, fragmentShader: F, uniforms: u, glslVersion: THREE.GLSL3, ...o });
  A.solid = mat({}); A.clear = mat({ transparent: true, depthWrite: false }); A.heldSun = { value: new THREE.Color() }; A.held = mat({ transparent: true }, { ...U, uSun: A.heldSun });
  A.geo = (bytes, size) => { const g = new THREE.BufferGeometry(), n = bytes.length / 8, q = n / 4, ix = n > 65535 ? new Uint32Array(q * 6) : new Uint16Array(q * 6), ib = new THREE.InterleavedBuffer(bytes, 8); for (let i = 0, k = 0, v = 0; i < q; i++, v += 4) { ix[k++] = v; ix[k++] = v + 1; ix[k++] = v + 2; ix[k++] = v; ix[k++] = v + 2; ix[k++] = v + 3; }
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

  A.icon = (c, v) => { const n = c.width, g = c.getContext('2d'), k = n / 2, T = BLOCKS[v].t; g.clearRect(0, 0, n, n); const face = (t, a, b, cc, d, e, f, dark) => { g.setTransform(a / S, b / S, cc / S, d / S, e, f); if (BLOCKS[v].see) { g.fillStyle = '#8fd0e6'; g.fillRect(0, 0, S, S); } g.drawImage(tiles[t], 0, 0); if (dark) { g.fillStyle = `rgba(42,18,52,${dark})`; g.fillRect(0, 0, S, S); } }, w = k * .86, h = w * .5, x = k, y = n * .04, u = n * .92 - 2 * h;
    face(T[1], w, h, 0, u, x - w, y + h, .1); face(T[1], w, -h, 0, u, x, y + 2 * h, .26); face(T[0], w, h, -w, h, x, y, 0); g.setTransform(1, 0, 0, 1, 0, 0); };
  return A;
})();
