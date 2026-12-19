'use strict';
// Controls, movement, digging and building, saving, screens. Every block change goes through apply(), which is what a second player will plug into.
const $ = s => document.querySelector(s), V3 = THREE.Vector3;
const META = 'clodhop-save-1', ISLE_KEY = 'clodhop-isle-', STARTER = 42, HW = .3, TALL = 1.7, EYE = 1.52, REACH = 7;
const G = { mode: 'load', keys: {}, mouse: false, mouse2: false, t: 0, manual: false, free: false, sel: 0, bar: [1, 3, 7, 8, 9, 10, 12, 16, 20], clock: .3, dirty: false, saveT: 0, dug: 0, put: 0, aim: null };
const P = { pos: new V3(), vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, ground: false, wet: false, fly: false, lag: 0, safe: null, stride: 0, swing: 0 };
let touch = matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches; const setTouch = v => { touch = v; document.documentElement.classList.toggle('touch', v); };

// ---------- saves ----------
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const meta = Object.assign({ v: 1, cur: null, list: [] }, read(META)); meta.set = Object.assign({ vol: 70, look: 50, music: true, step: true, time: 'auto' }, meta.set); const set = meta.set;
let isle = null, world = null, saveWarned = false;
const newIsle = (seed, recipe = 2) => ({ v: 1, recipe, id: Date.now().toString(36) + (seed >>> 0).toString(36), seed, name: isleName(seed), edits: '', t: 0 });
function snapshot() { return Object.assign(isle, { edits: world.pack(), n: world.edits.size, t: Date.now(), p: [P.pos.x, P.pos.y, P.pos.z, P.yaw, P.pitch].map(v => +v.toFixed(2)), fly: P.fly, bar: G.bar, sel: G.sel, clock: +G.clock.toFixed(3) }); }
function save() {
  if (!isle || !world) return true; snapshot(); const good = write(ISLE_KEY + isle.id, isle), row = { id: isle.id, name: isle.name, t: isle.t, n: isle.n }; meta.list = [row, ...meta.list.filter(l => l.id !== isle.id)]; meta.cur = isle.id;
  const ok = write(META, meta) && good; G.dirty = false; G.saveT = 0; if (!ok && !saveWarned) { saveWarned = true; say('This device has no room to save. Use "Save a copy" in the menu.', 8); } return ok;
}
async function copyOut() {
  save(); const f = new File([JSON.stringify(isle)], isle.name.replace(/\W+/g, '-') + '.clodhop.json', { type: 'application/json' });
  if (touch && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function copyIn(file) {
  try {
    const d = JSON.parse(await file.text()); if (d.v !== 1 || !RECIPES[d.recipe] || !Number.isInteger(d.seed) || typeof d.edits !== 'string') throw 0; unpackEdits(d.edits, RECIPES[d.recipe] ** 2 * H);
    const n = newIsle(d.seed, d.recipe); n.name = String(d.name || n.name).slice(0, 24); n.edits = d.edits; n.n = d.n | 0; n.t = Date.now(); if (Array.isArray(d.p) && d.p.length === 5 && d.p.every(Number.isFinite)) n.p = d.p; n.bar = d.bar; n.sel = d.sel; n.fly = !!d.fly; n.clock = d.clock;
    if (!write(ISLE_KEY + n.id, n)) throw 1; meta.list.unshift({ id: n.id, name: n.name, t: n.t, n: n.n }); meta.cur = n.id; write(META, meta); await open(n); showTitle();
  } catch (e) { $('#islemsg').textContent = e === 1 ? 'No room left on this device for another island.' : 'That file is not a Clodhop island.'; }
}

// ---------- drawing ----------
const canvas = $('#c'), gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); gl.autoClear = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(75, 1, .05, 900); cam.rotation.order = 'YXZ'; scene.add(cam, Art.sky);
const chunks = [], ball = () => new THREE.Sphere(new V3(8, 32, 8), 35); let drawn = new Uint8Array(0), FAR = 99; let todo = new Set(), sharp = Math.min(devicePixelRatio || 1, 2), slow = 0;
const hand = new THREE.Mesh(Art.cube(1), Art.held); hand.renderOrder = 20; hand.frustumCulled = false; hand.onBeforeRender = r => r.clearDepth(); cam.add(hand);
const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006, 1.006, 1.006)), new THREE.LineBasicMaterial({ color: '#2d1636', transparent: true, opacity: .75 })); frame.visible = false; scene.add(frame);
const crumbs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 120), bits = []; crumbs.frustumCulled = false; crumbs.count = 0; crumbs.setColorAt(0, new THREE.Color('#fff')); scene.add(crumbs); let nextBit = 0;
function drawChunk(n) {
  const cx = n % NC, cz = Math.floor(n / NC), [a, b] = world.mesh(cx, cz), C = chunks[n] || (chunks[n] = [null, null]);
  drawn[n] = 1; [a, b].forEach((bytes, i) => { let m = C[i]; if (m) m.geometry.dispose(); if (!bytes.length) { if (m) { scene.remove(m); C[i] = null; } return; } const g = Art.geo(bytes, ball()); if (m) m.geometry = g; else { m = C[i] = new THREE.Mesh(g, i ? Art.clear : Art.solid); m.position.set(cx * CH, 0, cz * CH); m.updateMatrix(); m.matrixAutoUpdate = false; m.renderOrder = i; scene.add(m); } });
}
function undraw(n) { const C = chunks[n]; drawn[n] = 0; if (C) for (const m of C) if (m) { scene.remove(m); m.geometry.dispose(); } chunks[n] = null; }
// Only the land near you is drawn: the nearest missing chunk first, a few milliseconds each frame. Far chunks are let go.
let ORDER = []; function rings(r) { ORDER = []; for (let z = -r; z <= r; z++) for (let x = -r; x <= r; x++) if (x * x + z * z <= r * r + r) ORDER.push([x, z]); ORDER.sort((a, b) => a[0] * a[0] + a[1] * a[1] - b[0] * b[0] - b[1] * b[1]); }
function stream(ms, x = P.pos.x, z = P.pos.z) {
  const t = performance.now(), cx = Math.floor(x / CH), cz = Math.floor(z / CH); let left = false;
  for (const [a, b] of ORDER) { const X = cx + a, Z = cz + b; if (X < 0 || Z < 0 || X >= NC || Z >= NC) continue; const n = X + Z * NC; if (drawn[n]) continue; if (performance.now() - t > ms) { left = true; break; } drawChunk(n); }
  if (G.t % 1 < .02) for (let n = 0; n < NC * NC; n++) if (drawn[n] && ((n % NC) - cx) ** 2 + (Math.floor(n / NC) - cz) ** 2 > (FAR + 2) ** 2) undraw(n);
  return !left;
}
// first look at a new island: face the way that is open the furthest
function openView(w) { let best = -1, yaw = 0; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; let far = 99; for (const s of [-.35, 0, .35]) { const h = w.ray([w.spawn[0], w.spawn[1] + EYE, w.spawn[2]], [-Math.sin(a + s), .02, -Math.cos(a + s)], 60); if (h) far = Math.min(far, h.dist); } const mid = Math.cos(a - Math.atan2(w.spawn[0] - w.W / 2, w.spawn[2] - w.W / 2)) * 12; if (far + mid > best) { best = far + mid; yaw = a; } } return yaw; }
const wait = () => new Promise(r => setTimeout(r, 0));
async function open(data) {
  if (!Net.entering) Net.stop(true);
  G.mode = 'load'; $('#go').hidden = true; $('#load').hidden = false; $('#load').textContent = 'Growing ' + data.name + '…'; $('#isles').hidden = true; $('#title').hidden = false; await new Promise(r => setTimeout(r, 30));
  for (let n = 0; n < chunks.length; n++) if (chunks[n]) undraw(n); world = null; G.placing = null; G.undo = null;
  const w = new World(data.seed, data.recipe || 1), tell = f => { $('#load').textContent = `Growing ${data.name}… ${Math.round(f * 100)}%`; }; let lost = false, t = performance.now();
  for (const f of w.terrain()) if (performance.now() - t > 120) { tell(f); await wait(); t = performance.now(); }
  try { w.unpack(data.edits); } catch { lost = true; } for (const f of w.glow()) if (performance.now() - t > 120) { tell(f); await wait(); t = performance.now(); }
  world = w; isle = data; todo.clear(); chunks.length = NC * NC; chunks.fill(null); drawn = new Uint8Array(NC * NC); FAR = w.recipe === 1 ? 14 : touch ? 9 : 12; rings(FAR);
  Art.U.uFar.value.set(w.recipe === 1 ? 110 : FAR * 16 * .45, w.recipe === 1 ? 290 : FAR * 16 - 10);
  const p = data.p; P.pos.set(...(p ? p.slice(0, 3) : w.spawn)); P.yaw = p ? p[3] : openView(w); P.pitch = p ? p[4] : -.08; P.vx = P.vy = P.vz = P.lag = 0; P.fly = !!data.fly; P.safe = w.spawn.slice(); G.clock = data.clock ?? .3;
  if (Array.isArray(data.bar) && data.bar.length === 9 && data.bar.every(v => BLOCKS[v])) G.bar = data.bar.slice(); G.sel = data.sel >= 0 && data.sel < 9 ? data.sel | 0 : 0; unstick();
  const [vx, , vz] = titleSpot(); while (!stream(60, vx, vz)) { tell(1); await wait(); } $('#old').hidden = w.recipe !== 1; drawBar(); $('#load').hidden = true; $('#go').hidden = false; $('#where').textContent = data.name; G.mode = 'title';
  if (lost) { isle = newIsle(data.seed); $('#where').textContent = data.name + ' could not be read. This is a fresh copy; the old save is untouched.'; }
}

// The title screen circles the old small island from outside, or the start of a big one from above.
function titleSpot() { const s = world.spawn; return world.recipe === 1 ? [96, 26, 96, 118, 72] : [s[0], s[1], s[2], 46, s[1] + 26]; }

// ---------- blocks ----------
const colour = new THREE.Color();
function crumble(x, y, z, v, n) { for (let i = 0; i < n; i++) { const b = bits[nextBit] = { x: x + Math.random(), y: y + Math.random(), z: z + Math.random(), a: (Math.random() - .5) * 4, b: Math.random() * 4 + 1, c: (Math.random() - .5) * 4, t: .5 + Math.random() * .3, s: .08 + Math.random() * .1 }; crumbs.setColorAt(nextBit, colour.set(BLOCKS[v].c)); nextBit = (nextBit + 1) % 120; } crumbs.instanceColor.needsUpdate = true; }
// who: 'me', 'friend' (the second player), or 'catchup' (many at once after a lost connection, so no sound)
function apply(x, y, z, v, who = 'me') {
  const old = world.get(x, y, z); if (!inside(x, y, z) || old === v) return false; const d = world.set(x, y, z, v), own = (x >> 4) + (z >> 4) * NC; if (who !== 'catchup' && d.delete(own) && drawn[own]) drawChunk(own); for (const c of d) if (drawn[c]) todo.add(c);
  G.dirty = true; if (who !== 'me' && SOLID[v] && inBody(x, y, z)) unstick();
  if (who === 'me' || who === 'friend' && Math.hypot(x - P.pos.x, y - P.pos.y, z - P.pos.z) < 26) { if (v) { Snd.put(BLOCKS[v].s); crumble(x, y, z, v, 4); } else { Snd.dig(BLOCKS[old].s); crumble(x, y, z, old, 12); } }
  if (who === 'me') { P.swing = 1; v ? G.put++ : G.dug++; Net.edit(x, y, z, v); } return true;
}
// Many blocks at once: a whole build, an undo, or a friend's build. list: [[x, y, z, block], ...]. Returns how to put it all back.
function applyMany(list, who = 'me') {
  const back = [], go = []; for (const [x, y, z, v] of list) { if (!inside(x, y, z)) continue; const old = world.get(x, y, z); if (old === v) continue; back.push([x, y, z, old]); go.push([x, y, z, v]); }
  if (!go.length) return back; for (const c of world.setMany(go)) if (drawn[c]) todo.add(c); G.dirty = true;
  if (who !== 'me' && go.some(([x, y, z, v]) => SOLID[v] && inBody(x, y, z))) unstick();
  const [x, y, z, v] = go[go.length >> 1]; if (who === 'me' || Math.hypot(x - P.pos.x, y - P.pos.y, z - P.pos.z) < 40) { Snd.put(BLOCKS[v || 3].s); Snd.play('home'); for (let i = 0; i < 6; i++) { const c = go[Math.floor(Math.random() * go.length)]; if (c[3]) crumble(c[0], c[1], c[2], c[3], 3); } }
  if (who === 'me') { P.swing = 1; G.put += go.length; Net.editMany(go); } return back;
}
const ndc = new V3(); function look(sx, sy, wet) { cam.updateMatrixWorld(); const o = cam.position, d = sx == null ? cam.getWorldDirection(ndc) : ndc.set(sx / innerWidth * 2 - 1, 1 - sy / shown * 2, .5).unproject(cam).sub(o).normalize(); return world.ray([o.x, o.y, o.z], [d.x, d.y, d.z], REACH, wet); }
const inBody = (x, y, z) => x < P.pos.x + HW && x + 1 > P.pos.x - HW && z < P.pos.z + HW && z + 1 > P.pos.z - HW && y < P.pos.y + TALL && y + 1 > P.pos.y + .001;
function dig(sx, sy) { const h = look(sx, sy); return !!h && apply(...h.hit, 0); }
function build(sx, sy) { const v = G.bar[G.sel], h = look(sx, sy, v !== 13); if (!h) return false; if (h.v === 13) h.front = h.hit; if (!inside(...h.front)) { say('That is as far as the island goes.', 2); Snd.play('no'); return false; } if (SOLID[v] && (inBody(...h.front) || Net.inFriend(...h.front))) return false; return apply(...h.front, v); }

// ---------- moving ----------
const solid = (x, y, z) => SOLID[world.get(x, y, z)];
function hits(x, y, z) { for (let j = Math.floor(y + .001); j <= Math.floor(y + TALL); j++) for (let k = Math.floor(z - HW); k <= Math.floor(z + HW); k++) for (let i = Math.floor(x - HW); i <= Math.floor(x + HW); i++) if (solid(i, j, k)) return true; return false; }
function unstick() { for (let i = 0; i < H && hits(P.pos.x, P.pos.y, P.pos.z); i++) P.pos.y = Math.floor(P.pos.y) + 1; }
function slide(axis, d) {
  const p = P.pos; p[axis] += d; if (!hits(p.x, p.y, p.z)) return false;
  if (axis !== 'y' && set.step && !P.fly && (P.ground || P.wet)) { const y = Math.floor(p.y + .001) + 1; if (!hits(p.x, y, p.z)) { P.lag += y - p.y; p.y = y; return false; } }
  if (axis === 'y') p.y = d < 0 ? Math.floor(p.y) + 1 : Math.floor(p.y + TALL) - TALL - .002; else p[axis] = d > 0 ? Math.floor(p[axis] + HW) - HW - .001 : Math.floor(p[axis] - HW) + 1 + HW + .001; return true;
}
const stick = { x: 0, y: 0, id: null }, btn = { jump: false, down: false }; let lastJump = -9, heldJump = false;
function move(dt) {
  const K = G.keys, p = P.pos; let f = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0) - stick.y, s = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0) + stick.x; const m = Math.hypot(f, s); if (m > 1) { f /= m; s /= m; }
  const jump = K.Space || btn.jump, shift = K.ShiftLeft || K.ShiftRight, run = P.fly ? m > .95 && !shift : shift || Math.hypot(stick.x, stick.y) > .97, body = world.get(Math.floor(p.x), Math.floor(p.y + .7), Math.floor(p.z)), wasWet = P.wet; P.wet = !!BLOCKS[body]?.wet;
  if (P.wet && !wasWet && P.vy < -4) Snd.play('splash');
  if (jump && !heldJump) { if (G.t - lastJump < .32) { P.fly = !P.fly; P.vy = 0; lastJump = -9; Snd.play('fly'); tellFly(); } else lastJump = G.t; } const fresh = jump && !heldJump; heldJump = jump;
  const speed = P.fly ? (run ? 15 : 8) : P.wet ? 3.8 : run ? 8.6 : 5.6, sn = Math.sin(P.yaw), cs = Math.cos(P.yaw), k = 1 - Math.exp(-dt * (P.fly ? 7 : P.ground ? 16 : 8)); P.vx += ((-sn * f + cs * s) * speed - P.vx) * k; P.vz += ((-cs * f - sn * s) * speed - P.vz) * k;
  if (P.fly) P.vy += (((jump ? 1 : 0) - (shift || btn.down ? 1 : 0)) * 9 - P.vy) * (1 - Math.exp(-dt * 9));
  else if (P.wet) { P.vy += (jump ? 16 : -7) * dt; P.vy *= Math.exp(-dt * 2.6); if (jump && !world.get(Math.floor(p.x), Math.floor(p.y + 1.3), Math.floor(p.z)) && P.vy > 1) P.vy = 7.2; }
  else { P.vy = Math.max(-42, P.vy - 26 * dt); if (P.ground && (fresh || jump)) { P.vy = 8.5; P.ground = false; Snd.play('jump'); } }
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(P.vx), Math.abs(P.vy), Math.abs(P.vz)) * dt / .35)), q = dt / n; let ground = false;
  for (let i = 0; i < n; i++) {
    if (slide('x', P.vx * q)) P.vx = 0; if (slide('z', P.vz * q)) P.vz = 0;
    if (slide('y', P.vy * q)) { if (P.vy <= 0) { const fall = P.vy; P.vy = 0; ground = true; land(fall); } else P.vy = 0; }
  }
  P.ground = ground; P.lag *= Math.exp(-dt * 14); p.x = clamp(p.x, -50, W + 50); p.z = clamp(p.z, -50, W + 50); p.y = Math.min(p.y, H + 40);
  if (ground) { const v = Math.hypot(P.vx, P.vz); P.stride += v * dt; if (P.stride > 2.1) { P.stride = 0; Snd.play('step', BLOCKS[under()]?.s); } const bx = Math.floor(p.x), by = Math.floor(p.y - .5), bz = Math.floor(p.z); if (solid(bx, by, bz)) P.safe = [bx + .5, by + 1, bz + .5]; }
  if (p.y < -28) { p.set(...P.safe); P.vx = P.vy = P.vz = 0; P.fly = false; unstick(); tellFly(); Snd.play('home'); say('The clouds bounced you home.', 2.5); }
}
const under = () => world.get(Math.floor(P.pos.x), Math.floor(P.pos.y - .5), Math.floor(P.pos.z));
function land(v) {
  if (P.fly) { if (v < -2) { P.fly = false; tellFly(); } return; }
  if (v < -3 && under() === 12 && !G.keys.ShiftLeft) { let n = 1; const x = Math.floor(P.pos.x), y = Math.floor(P.pos.y - .5), z = Math.floor(P.pos.z); while (n < 5 && world.get(x, y - n, z) === 12) n++; P.vy = 11 + n * 3.4; Snd.play('bounce', n); return; }   // taller stacks throw higher
  if (v < -9) { Snd.play('land'); P.lag += Math.min(.35, -v * .014); }
}

// ---------- each frame ----------
const day = new THREE.Color('#fff3df'), moon = new THREE.Color('#4a4f86'), gold = new THREE.Color('#ffb98a'), tmp = new THREE.Color(), col = h => new THREE.Color().setHex(parseInt(h, 16), THREE.LinearSRGBColorSpace), FOG = [col('d4e8fa'), col('2c3156')], TOP = [col('5d9ef0'), col('12163a')]; [day, moon, gold].forEach((c, i) => c.copy(col(['fff6e8', '565c9a', 'ffc49a'][i])));
function sky(dt) {
  if (set.time === 'auto') G.clock = (G.clock + dt / 720) % 1; const S = Net.sky, when = S ? S.time : set.time; if (S && Math.abs(S.clock - G.clock) > .004) G.clock = S.clock; const c = when === 'day' ? .3 : when === 'night' ? .86 : G.clock, up = c < .72 ? Math.sin(c / .72 * Math.PI) : -Math.sin((c - .72) / .28 * Math.PI), n = 1 - ease(clamp((up + .12) / .3, 0, 1)), low = (1 - Math.min(1, Math.abs(up) * 3.2)) * .7, U = Art.U;
  U.uNight.value = n; U.uT.value = G.t; U.uFog.value.copy(FOG[0]).lerp(FOG[1], n); U.uTop.value.copy(TOP[0]).lerp(TOP[1], n); U.uSun.value.copy(day).lerp(gold, low).lerp(moon, n); const a = c / .72 * Math.PI; Art.sky.material.uniforms.uDir.value.set(Math.cos(a), Math.max(-.3, up), .35).normalize();
}
let sayT = 0; function say(t, s = 3) { const e = $('#say'); e.textContent = t; e.classList.add('on'); sayT = s; }
function tellFly() { document.documentElement.classList.toggle('fly', P.fly); }
function placeCam() { cam.position.set(P.pos.x, P.pos.y + EYE - P.lag, P.pos.z); cam.rotation.set(P.pitch, P.yaw, 0); cam.updateMatrixWorld(); }
let digT = 0, putT = 0; const finger = { id: null };
function tick(dt) {
  dt = Math.min(dt, 1 / 20); G.t += dt; if (!world) return; sky(dt); if (G.mode !== 'play') Net.frame(dt); if (sayT > 0 && (sayT -= dt) <= 0) $('#say').classList.remove('on');
  if (todo.size) { const t = performance.now(); for (const c of todo) { todo.delete(c); if (drawn[c]) drawChunk(c); if (performance.now() - t > 5) break; } }
  if (G.mode === 'title') { const [x, y, z, r, h] = titleSpot(), a = G.t * .05 + .6; cam.position.set(x + Math.cos(a) * r, h, z + Math.sin(a) * r); cam.lookAt(x, innerWidth > innerHeight || world.recipe === 2 ? y : 8, z); cam.rotation.z = 0; cam.updateMatrixWorld(); stream(3, x, z); }
  else stream(touch ? 3 : 5);
  if (G.mode !== 'play') { hand.visible = G.mode === 'pause' || G.mode === 'bag' || G.mode === 'builds'; frame.visible = false; return; }
  hand.visible = true; move(dt); placeCam(); Net.frame(dt);
  if (finger.id !== null && !finger.digging && !G.placing && finger.far < 12 && G.t - finger.t > .26) { finger.digging = true; digT = 0; }
  if (G.placing) { aimBuild(); G.mouse = G.mouse2 = false; finger.digging = false; }
  const digging = G.mouse || finger.digging, sx = finger.digging ? finger.x : undefined; digT -= dt; putT -= dt;
  if (digging) { if (digT <= 0) digT = dig(sx, finger.y) ? .2 : .05; } else digT = 0; if (G.mouse2) { if (putT <= 0) putT = build() ? .22 : .05; } else putT = 0;
  if (G.undo && (G.undo.t -= dt) <= 0) { G.undo = null; tellBuild(); }
  const h = !G.placing && (touch ? finger.digging && look(sx, finger.y) : look()); frame.visible = !!h; if (h) frame.position.set(h.hit[0] + .5, h.hit[1] + .5, h.hit[2] + .5);
  P.swing = Math.max(0, P.swing - dt * 6); const w = Math.sin(P.swing * Math.PI), as = cam.aspect; const hw = Math.tan(cam.fov * Math.PI / 360) * .95, tall = as < 1; hand.scale.setScalar(tall ? .15 : touch ? .17 : .19); hand.position.set(hw * as * (tall ? .5 : .62) - w * .16, (tall ? -.36 : touch ? -.4 : -.46) + Math.sin(P.stride * 3) * .012 + w * .05, -.95 - w * .18); hand.rotation.set(-w * .7, .62, 0);
  const i = [Math.floor(cam.position.x), Math.floor(cam.position.y), Math.floor(cam.position.z)], lit = inside(...i) ? Math.max(world.sun[at(...i)] / FULL, .12) : 1, lamp = inside(...i) ? world.lamp[at(...i)] / FULL : 0; Art.heldSun.value.copy(Art.U.uSun.value).multiplyScalar(lit).add(tmp.setRGB(lamp * .8, lamp * .65, lamp * .42));
  $('#wet').hidden = world.get(...i) !== 13;
  G.saveT += dt; if (G.saveT > 5 && G.dirty || G.saveT > 30) save();
  const M = crumbMatrix; let last = 0; bits.forEach((b, j) => { if (b.t > 0) { b.t -= dt; b.b -= 16 * dt; b.x += b.a * dt; b.y += b.b * dt; b.z += b.c * dt; } const s = b.t > 0 ? b.s * Math.min(1, b.t * 5) : 0; M.makeScale(s, s, s).setPosition(b.x, b.y, b.z); crumbs.setMatrixAt(j, M); if (s) last = j + 1; }); crumbs.count = last; crumbs.instanceMatrix.needsUpdate = true;
}
const crumbMatrix = new THREE.Matrix4();
// iPhone Safari can hide its toolbar but keep pinning fixed things to the shorter screen, leaving a strip at the bottom.
// So everything hangs from the top and takes its height from here: the tallest the browser says is visible.
let shown = 0; function screenH() { const v = window.visualViewport; return Math.ceil(Math.max(innerHeight, v ? v.height : 0)); }
function size() { const h = screenH(); if (h !== shown) { shown = h; document.documentElement.style.setProperty('--vh', h + 'px'); } if (scrollY || scrollX) scrollTo(0, 0); gl.setPixelRatio(sharp); gl.setSize(innerWidth, h, false); cam.aspect = innerWidth / h; cam.fov = cam.aspect < 1 ? 82 : 72; cam.updateProjectionMatrix(); }
function render() { Art.sky.position.copy(cam.position); gl.clear(); gl.render(scene, cam); }
addEventListener('resize', size); window.visualViewport?.addEventListener('resize', size); addEventListener('orientationchange', () => [100, 400, 900].forEach(t => setTimeout(size, t))); addEventListener('pageshow', size); size(); let then = 0;
function loop(now) { requestAnimationFrame(loop); const raw = (now - then) / 1000; then = now; if (G.manual) return; tick(Math.max(0, raw)); render(); Snd.frame();
  if (G.mode === 'play' && raw < .2) { slow = slow * .97 + (raw > 1 / 42 ? .03 : 0); if (slow > .6 && sharp > 1) { sharp = Math.max(1, sharp - .25); slow = 0; size(); } } }   // softens the picture a little if the device cannot keep up

// ---------- screens ----------
const panels = { pause: $('#ppause'), bag: $('#bag'), mate: $('#mate'), builds: $('#builds') }; const lockOn = () => { if (!touch && !G.free) { try { canvas.requestPointerLock()?.catch?.(() => { }); } catch { } } };
function letGo() { G.keys = {}; G.mouse = G.mouse2 = btn.jump = btn.down = false; finger.id = null; finger.digging = false; stick.x = stick.y = 0; stick.id = null; $('#stick i').style.transform = ''; }
function go(mode) { G.mode = mode; letGo(); for (const k in panels) panels[k].hidden = k !== mode; $('#title').hidden = true; $('#isles').hidden = true; $('#hud').hidden = mode !== 'play'; if (mode !== 'play') $('#say').classList.remove('on'); if (mode === 'play') { document.activeElement?.blur(); lockOn(); } else { if (document.pointerLockElement) document.exitPointerLock(); save(); } }
let told = false; function play() { Snd.start(); Snd.set(set.vol / 100, set.music); tellFly(); go('play'); if (!told) { told = true; say(touch ? 'Tap to build. Hold to dig. Jump twice to fly.' : 'Left button digs, right button builds. Jump twice to fly.', 7); } }
function showTitle() { if (G.mode !== 'load') G.mode = 'title'; letGo(); for (const k in panels) panels[k].hidden = true; $('#hud').hidden = true; $('#isles').hidden = true; $('#title').hidden = false; }
function showIsles() {
  const L = $('#list'); L.textContent = ''; $('#islemsg').textContent = ''; $('#title').hidden = true; $('#isles').hidden = false;
  for (const r of meta.list) { const li = document.createElement('li'), a = document.createElement('button'), x = document.createElement('button'); a.className = 'isle'; a.innerHTML = '<b></b><span></span>'; a.firstChild.textContent = r.name; a.lastChild.textContent = `${(r.n || 0).toLocaleString()} block${r.n === 1 ? '' : 's'} changed, ${new Date(r.t).toLocaleDateString()}`; if (r.id === isle?.id) a.setAttribute('aria-current', 'true');
    a.onclick = async () => { if (r.id !== isle?.id) { const d = read(ISLE_KEY + r.id); if (!d) { $('#islemsg').textContent = 'That island could not be read.'; return; } meta.cur = r.id; write(META, meta); await open(d); } showTitle(); };
    x.textContent = 'Delete'; x.className = 'del'; x.onclick = async () => { if (!x.classList.contains('sure')) { x.classList.add('sure'); x.textContent = 'Delete for good?'; setTimeout(() => { x.classList.remove('sure'); x.textContent = 'Delete'; }, 4000); return; } try { localStorage.removeItem(ISLE_KEY + r.id); } catch { } meta.list = meta.list.filter(l => l.id !== r.id); if (r.id === isle?.id) { const d = meta.list[0] && read(ISLE_KEY + meta.list[0].id); meta.cur = d ? d.id : null; write(META, meta); isle = null; await open(d || newIsle(STARTER)); } else write(META, meta); showIsles(); }; li.append(a, x); L.append(li); }
  $('#none').hidden = meta.list.length > 0;
}
const barEl = $('#bar'); for (let i = 0; i < 9; i++) { const b = document.createElement('button'); b.innerHTML = '<canvas width="72" height="72"></canvas>'; b.addEventListener('pointerdown', e => { e.preventDefault(); if (G.mode === 'play' && G.sel === i && touch) go('bag'); else pick(i); }); barEl.append(b); }
function drawBar() { [...barEl.children].forEach((b, i) => { Art.icon(b.firstChild, G.bar[i]); b.setAttribute('aria-label', BLOCKS[G.bar[i]].n); b.classList.toggle('on', i === G.sel); }); hand.geometry.dispose(); hand.geometry = Art.cube(G.bar[G.sel]); }
function pick(i) { G.sel = (i + 9) % 9; drawBar(); Snd.play('pick'); }
BLOCKS.forEach((B, v) => { if (!B) return; const b = document.createElement('button'); b.innerHTML = '<canvas width="96" height="96"></canvas><span></span>'; b.lastChild.textContent = B.n; Art.icon(b.firstChild, v); b.onclick = () => { const i = G.bar.indexOf(v); if (i >= 0) G.sel = i; else G.bar[G.sel] = v; drawBar(); G.dirty = true; go('play'); }; $('#all').append(b); });

// ---------- builds: pick one, see it where you look, turn it, place it, undo it ----------
const ghost = new THREE.InstancedMesh(new THREE.BoxGeometry(.94, .94, .94), new THREE.MeshBasicMaterial({ transparent: true, opacity: .5, depthWrite: false }), Math.max(...BUILDS.map(b => b.a.filter(v => v).length)));
ghost.frustumCulled = false; ghost.visible = false; ghost.renderOrder = 5; ghost.setColorAt(0, new THREE.Color()); scene.add(ghost); const gm = new THREE.Matrix4(), BIG = 48;
// Where each block of the build lands: the front row sits on the spot you look at, the rest stretches away from you, turned k quarter turns.
function layout(T, k, anchor, yaw) {
  const f0 = Math.abs(Math.sin(yaw)) > Math.abs(Math.cos(yaw)) ? [-Math.sign(Math.sin(yaw)), 0] : [0, -Math.sign(Math.cos(yaw))]; let f = f0; for (let i = 0; i < k; i++) f = [-f[1], f[0]];
  const r = [-f[1], f[0]], ext = k % 2 ? T.w : T.d, c = [anchor[0] + f0[0] * (ext - 1) / 2, anchor[2] + f0[1] * (ext - 1) / 2], cw = (T.w - 1) / 2, cd = (T.d - 1) / 2;
  return (x, z) => [c[0] + r[0] * (x - cw) + f[0] * (z - cd), c[1] + r[1] * (x - cw) + f[1] * (z - cd)];
}
function cellsOf(T, k, anchor, yaw) {
  const to = layout(T, k, anchor, yaw), out = [], y0 = anchor[1];
  for (let y = 0; y < T.h; y++) for (let z = 0; z < T.d; z++) for (let x = 0; x < T.w; x++) { const [X, Z] = to(x, z); out.push([X, y0 + y, Z, T.get(x, y, z)]); }
  for (let z = 0; z < T.d; z++) for (let x = 0; x < T.w; x++) if (T.get(x, 0, z)) { const [X, Z] = to(x, z); for (let y = y0 - 1; y >= Math.max(0, y0 - 12) && !SOLID[world.get(X, y, Z)]; y--) out.push([X, y, Z, T.found]); }   // fill down to the ground
  return out;
}
function aimBuild() {
  const B = G.placing, o = cam.position, d = cam.getWorldDirection(ndc), h = world.ray([o.x, o.y, o.z], [d.x, d.y, d.z], BIG); B.at = h ? h.front : null; ghost.visible = !!h; $('#pPlace').disabled = !h; if (!h) return;
  const key = h.front.join() + B.k + Math.round(P.yaw / (Math.PI / 2)); if (key === B.key) return; B.key = key; const T = BUILDS[B.i], to = layout(T, B.k, h.front, P.yaw); let n = 0;
  for (let y = 0; y < T.h; y++) for (let z = 0; z < T.d; z++) for (let x = 0; x < T.w; x++) { const v = T.get(x, y, z); if (!v) continue; const [X, Z] = to(x, z); ghost.setMatrixAt(n, gm.makeTranslation(X + .5, h.front[1] + y + .5, Z + .5)); ghost.setColorAt(n++, colour.set(BLOCKS[v].c)); }
  ghost.count = n; ghost.instanceMatrix.needsUpdate = true; ghost.instanceColor.needsUpdate = true;
}
function tellBuild() { const on = !!G.placing; document.documentElement.classList.toggle('placing', on); $('#placing').hidden = !on; $('#tUndo').hidden = on || !G.undo; ghost.visible = on && ghost.visible; }
function startBuild(i) { G.placing = { i, k: 0, at: null, key: '' }; G.undo = null; go('play'); tellBuild(); say(touch ? 'Look where it should go, then Place.' : 'Look where it should go. Click to place, R to turn, Esc to stop.', 5); }
function stopBuild() { G.placing = null; ghost.visible = false; tellBuild(); }
function placeBuild() {
  const B = G.placing; if (!B || !B.at) return false; const T = BUILDS[B.i], list = cellsOf(T, B.k, B.at, P.yaw).filter(([x, y, z, v]) => !(SOLID[v] && (inBody(x, y, z) || Net.inFriend(x, y, z))));
  const back = applyMany(list); stopBuild(); if (back.length) { G.undo = { list: back, t: 20 }; say(T.n + ' built! Change anything you like.', 3); } tellBuild(); return true;
}
function undoBuild() { if (!G.undo) return; applyMany(G.undo.list); G.undo = null; tellBuild(); say('Build taken away.', 2); }
function turnBuild() { if (G.placing) { G.placing.k = (G.placing.k + 1) % 4; Snd.play('pick'); } }
// little pictures of each build for the Builds screen
function sketch(T, c) {
  const g = c.getContext('2d'), cell = []; for (let y = 0; y < T.h; y++) for (let z = 0; z < T.d; z++) for (let x = 0; x < T.w; x++) { const v = T.get(x, y, z); if (v) cell.push([x, y, T.d - 1 - z, v]); }
  const sx = (x, z) => (x - z) * .5, sy = (x, y, z) => -(x + z) * .25 - y * .55; let a = 1e9, b = -1e9, e = 1e9, f = -1e9;
  for (const [x, y, z] of cell) { a = Math.min(a, sx(x, z) - .5); b = Math.max(b, sx(x, z) + .5); e = Math.min(e, sy(x, y, z) - .5); f = Math.max(f, sy(x, y, z) + .55); }
  const u = Math.min(c.width * .92 / (b - a), c.height * .92 / (f - e)), ox = (c.width - (b - a) * u) / 2 - a * u, oy = (c.height - (f - e) * u) / 2 - e * u;
  cell.sort((p, q) => p[0] + p[2] - q[0] - q[2] || p[1] - q[1]); g.clearRect(0, 0, c.width, c.height);
  for (const [x, y, z, v] of cell) { const X = ox + sx(x, z) * u, Y = oy + sy(x, y, z) * u, col = new THREE.Color(BLOCKS[v].c), fill = k => `rgb(${Math.min(255, col.r * k * 255) | 0},${Math.min(255, col.g * k * 255) | 0},${Math.min(255, col.b * k * 255) | 0})`;
    const poly = (pts, s) => { g.fillStyle = s; g.beginPath(); pts.forEach(([p, q], i) => i ? g.lineTo(X + p * u, Y + q * u) : g.moveTo(X + p * u, Y + q * u)); g.closePath(); g.fill(); };
    poly([[0, -.25], [.5, -.5], [0, -.75], [-.5, -.5]], fill(1.08)); poly([[-.5, -.5], [0, -.25], [0, .3], [-.5, .05]], fill(.84)); poly([[0, -.25], [.5, -.5], [.5, .05], [0, .3]], fill(.66)); }
}
BUILDS.forEach((T, i) => { const b = document.createElement('button'); b.innerHTML = '<canvas width="200" height="150"></canvas><span></span>'; b.lastChild.textContent = T.n; sketch(T, b.firstChild); b.onclick = () => startBuild(i); $('#plans').append(b); });
$('#tBuild').onclick = $('#pBuild').onclick = () => go('builds'); $('#buildsx').onclick = () => go('play'); $('#pPlace').onclick = placeBuild; $('#pTurn').onclick = turnBuild; $('#pCancel').onclick = stopBuild; $('#tUndo').onclick = undoBuild;

$('#go').onclick = play; $('#toIsles').onclick = showIsles; $('#back').onclick = showTitle; $('#resume').onclick = () => go('play'); $('#bagx').onclick = () => go('play');
// Together screen: opened from the title or from the pause menu, and goes back to where it came from
let mateFrom = 'title'; function showMate() { mateFrom = G.mode === 'pause' ? 'pause' : 'title'; $('#title').hidden = true; $('#ppause').hidden = true; $('#mate').hidden = false; G.mode = 'mate'; if (!$('#code').value && meta.last) $('#code').value = meta.last; Net.ui(); }
$('#toMate').onclick = $('#pMate').onclick = showMate; $('#mback').onclick = () => mateFrom === 'pause' ? go('pause') : showTitle(); $('#share').onclick = () => Net.host(); $('#join').onsubmit = e => { e.preventDefault(); $('#code').blur(); Net.join($('#code').value); }; $('#mStop').onclick = () => Net.stop(true); $('#mPlay').onclick = play; $('#visit').onclick = () => { Net.visit(); go('play'); };
$('#skin').add(new Option('Any', 0)); BLOCKS.forEach((B, v) => { if (B) $('#skin').add(new Option(B.n, v)); }); $('#skin').value = set.skin || 0; $('#skin').onchange = e => { set.skin = +e.target.value; write(META, meta); };
$('#quit').onclick = () => { save(); Net.stop(true); $('#where').textContent = isle.name; showTitle(); }; $('#copy').onclick = copyOut; $('#fresh').onclick = async () => { const s = meta.list.length ? Math.floor(Math.random() * 1e9) : STARTER; await open(newIsle(s)); showTitle(); }; $('#file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) copyIn(f); }; $('#loadcopy').onclick = () => $('#file').click();
for (const [k, s] of [['vol', '#vol'], ['look', '#look']]) { $(s).value = set[k]; $(s).oninput = e => { set[k] = +e.target.value; Snd.set(set.vol / 100, set.music); write(META, meta); }; } for (const k of ['music', 'step']) { $('#' + k).checked = set[k]; $('#' + k).onchange = e => { set[k] = e.target.checked; Snd.set(set.vol / 100, set.music); write(META, meta); }; } $('#time').value = set.time; $('#time').onchange = e => { set.time = e.target.value; write(META, meta); };

// ---------- keyboard and mouse ----------
addEventListener('keydown', e => { if (e.repeat && G.mode === 'play') { e.preventDefault(); return; } if (G.mode === 'play') { if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault(); if (e.metaKey || e.ctrlKey) return; if (touch) setTouch(false); G.keys[e.code] = 1; if (/^Digit[1-9]$/.test(e.code)) pick(+e.code[5] - 1); if (e.code === 'KeyE') go('bag'); if (e.code === 'KeyB') go('builds'); if (e.code === 'KeyZ') undoBuild(); if (G.placing) { if (e.code === 'KeyR') turnBuild(); if (e.code === 'Enter' || e.code === 'KeyF') placeBuild(); if (e.code === 'Escape' || e.code === 'KeyX') { stopBuild(); return; } } else if (e.code === 'KeyF') G.mouse2 = true; if (e.code === 'KeyP' || e.code === 'Escape') go('pause'); } else if (G.mode === 'bag' && (e.code === 'KeyE' || e.code === 'Escape') || G.mode === 'builds' && (e.code === 'KeyB' || e.code === 'Escape')) go('play'); else if (G.mode === 'pause' && (e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) go('play'); });
addEventListener('keyup', e => { delete G.keys[e.code]; if (e.code === 'KeyF') G.mouse2 = false; });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && G.mode === 'play' && !touch && !G.free) go('pause'); });
document.addEventListener('pointerlockerror', () => { if (G.mode === 'play') say('Click to look around.', 4); });
addEventListener('mousemove', e => { if (document.pointerLockElement === canvas && G.mode === 'play') turn(e.movementX, e.movementY, .0011); });
addEventListener('wheel', e => { if (G.mode === 'play' && e.deltaY) { const t = performance.now(); if (t - wheelT > 70) { wheelT = t; pick(G.sel + Math.sign(e.deltaY)); } } }, { passive: true }); let wheelT = 0; addEventListener('contextmenu', e => e.preventDefault());
function turn(dx, dy, k) { k *= .35 + set.look / 50 * .95; if (Math.abs(dx) > 400 || Math.abs(dy) > 400) return; P.yaw -= dx * k; P.pitch = clamp(P.pitch - dy * k, -1.55, 1.55); }
// ---------- touch: drag looks, tap builds, hold digs ----------
canvas.addEventListener('pointerdown', e => {
  if (G.mode !== 'play') return; if (e.pointerType === 'mouse') { if (touch) setTouch(false); if (!document.pointerLockElement && !G.free) { lockOn(); return; } if (G.placing) { if (e.button === 0) placeBuild(); else if (e.button === 2) turnBuild(); return; } if (e.button === 0) G.mouse = true; else if (e.button === 2) G.mouse2 = true; else if (e.button === 1) { e.preventDefault(); const h = look(); if (h) { const i = G.bar.indexOf(h.v); if (i >= 0) pick(i); else { G.bar[G.sel] = h.v; pick(G.sel); } } } return; }
  if (!touch) setTouch(true); if (finger.id === null) { Object.assign(finger, { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, t: G.t, digging: false }); try { canvas.setPointerCapture(e.pointerId); } catch { } }
});
canvas.addEventListener('pointermove', e => { if (e.pointerId !== finger.id || e.pointerType === 'mouse') return; const dx = e.clientX - finger.x, dy = e.clientY - finger.y; finger.far += Math.hypot(dx, dy); finger.x = e.clientX; finger.y = e.clientY; if (finger.far > 6) turn(dx, dy, .0034); });
const lift = e => { if (e.pointerType === 'mouse') { if (e.button === 0) G.mouse = false; if (e.button === 2) G.mouse2 = false; return; } if (e.pointerId !== finger.id) return; if (e.type === 'pointerup' && !finger.digging && finger.far < 12 && G.mode === 'play' && !G.placing) build(finger.x, finger.y); finger.id = null; finger.digging = false; };
addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
const st = $('#stick'), knob = $('#stick i'), drag = e => { const r = st.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } knob.style.transform = `translate(${x * R * .72}px,${y * R * .72}px)`; const q = m < .12 ? 0 : 1; stick.x = x * q; stick.y = y * q; };
st.addEventListener('pointerdown', e => { e.preventDefault(); stick.id = e.pointerId; st.setPointerCapture(e.pointerId); drag(e); }); st.addEventListener('pointermove', e => { if (e.pointerId === stick.id) drag(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) st.addEventListener(n, e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; } });
for (const [s, k] of [['#tJump', 'jump'], ['#tDown', 'down']]) { const b = $(s); b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); btn[k] = true; b.classList.add('on'); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { btn[k] = false; b.classList.remove('on'); }); }
$('#tPause').onclick = () => go('pause'); $('#tBag').onclick = () => go('bag'); for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault()); document.addEventListener('touchmove', e => { if (!e.target.closest?.('.panel')) e.preventDefault(); }, { passive: false });
addEventListener('blur', () => { if (G.mode === 'play' && !G.manual) letGo(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (G.mode === 'play') go('pause'); Snd.hush(true); } else Snd.hush(false); }); addEventListener('pagehide', () => { if (G.mode === 'play' || G.dirty) save(); });

setTouch(touch); const first = meta.cur && read(ISLE_KEY + meta.cur); window.__k = { Net, G, P, applyMany, startBuild, placeBuild, undoBuild, turnBuild, cellsOf, BUILDS, stream, get drawn() { return drawn; }, cam, tick, render, save, apply, look, dig, build, go, play, open, newIsle, meta, stick, btn, unstick, get world() { return world; }, get isle() { return isle; }, THREE };
open(first || newIsle(STARTER)).then(() => { requestAnimationFrame(loop); });
