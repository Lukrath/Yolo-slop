'use strict';
// Two players. One device shares its island and gets a six-digit code (numbers, so it can never spell anything), the other types it in. After that the devices talk directly.
// The sharing device ("host") has the last word: it passes every change back in its own order, so both islands always end up equal.
// Messages are only block changes, positions and the time of day. There is no text, name or chat in here, on purpose.
const Net = (() => {
  const PROTO = 2, PRE = 'clodhop-isle-v1-', N = { role: null, state: 'off', code: '', note: '', entering: false, opts: {}, sky: null, quiet: 8 };
  const rnd = n => { const a = crypto.getRandomValues(new Uint32Array(n)); return [...a]; }, newCode = () => rnd(6).map(v => v % 10).join(''), newId = () => rnd(3).map(v => v.toString(36)).join('');
  let peer = null, conn = null, ready = false, heard = 0, tries = 0, until = 0, again = 0, parts = [], met = false, held = null, mate = null, swings = 0, lib = null; const pending = new Map(), offline = new Map();
  const F = N.friend = { on: false, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, t: null, skin: 6, hold: 1, sw: 0, punch: 0, step: 0, fly: false };
  N.live = () => ready && !!conn;
  const note = t => { N.note = t; ui(); }, send = m => { if (conn && conn.open) conn.send(m); }, load = () => lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'peerjs.min.js'; s.onload = ok; s.onerror = () => { lib = null; no(); }; document.head.append(s); }));
  const drop = () => { const p = peer; peer = null; if (p) try { p.destroy(); } catch { } };
  N.stop = bye => { if (!N.role) return; if (bye) send({ k: 'bye' }); const p = peer; peer = null; if (p) setTimeout(() => { try { p.destroy(); } catch { } }, bye ? 400 : 0); conn = null; ready = false; held = null; N.role = null; N.state = 'off'; N.note = ''; N.sky = null; F.on = false; pending.clear(); offline.clear(); ui(); };

  N.host = async () => { if (N.role) return; N.role = 'host'; N.state = 'opening'; tries = 0; until = performance.now() + 20000; N.code = meta.room && /^\d{6}$/.test(meta.room) ? meta.room : newCode(); note('Getting a code…'); isle.share ||= newId(); save(); try { await load(); } catch { return fail(); } if (N.role === 'host') raise(); };
  const fail = () => { N.stop(); note('Could not reach the meeting service. Check the internet and try again.'); };
  function raise() {
    drop(); const p = peer = new Peer(PRE + N.code, { debug: 0, ...N.opts });
    p.on('open', () => { if (p !== peer) return; meta.room = N.code; write(META, meta); if (!conn) N.state = 'waiting'; note(''); });
    p.on('connection', c => { if (p !== peer) return; const who = c.metadata && c.metadata.g; if (conn && who !== mate) { c.on('open', () => { c.send({ k: 'full' }); setTimeout(() => c.close(), 500); }); return; } const old = conn; ready = false; mate = who; take(c); if (old) old.close(); });
    p.on('disconnected', () => setTimeout(() => { if (p === peer && !p.destroyed && p.disconnected) p.reconnect(); }, 2500));
    p.on('error', e => { if (p !== peer) return; if (e.type === 'unavailable-id') { if (++tries > 3 && N.state === 'opening') N.code = newCode(); setTimeout(() => { if (p === peer) raise(); }, 1500); } else if (p.destroyed || p.disconnected) { if (N.state === 'opening') fail(); else if (p.destroyed) setTimeout(() => { if (p === peer) raise(); }, 3000); } });
  }
  N.join = async code => { code = String(code).replace(/\D/g, ''); if (code.length !== 6) return note('A code has six numbers.'); N.stop(); N.role = 'guest'; N.state = 'joining'; N.code = code; meta.me ||= newId(); meta.last = code; write(META, meta); met = false; note('Looking for that island…'); until = performance.now() + 15000; try { await load(); } catch { return fail(); } if (N.role === 'guest') dial(); };
  function dial() {
    again = performance.now() + 6000; drop(); const p = peer = new Peer({ debug: 0, ...N.opts });
    p.on('open', () => { if (p === peer) { met = true; const c = p.connect(PRE + N.code, { reliable: true, serialization: 'json', metadata: { g: meta.me } }); if (c) take(c); } });
    p.on('error', e => { if (p !== peer || N.state !== 'joining') return; if (e.type === 'peer-unavailable') { N.stop(); note('No way through. Check the code, that the other device is still sharing, and that both are on the same Wi-Fi.'); } else if (p.destroyed || p.disconnected) fail(); });
  }
  function take(c) {
    conn = c; heard = performance.now(); parts = [];
    c.on('open', () => { if (c === conn && N.role === 'guest') send({ k: 'hi', v: PROTO }); });
    c.on('data', m => { if (c !== conn || !m || typeof m !== 'object') return; heard = performance.now(); try { hear(m); } catch (e) { console.warn('ignored message', e); } });
    c.on('close', () => { if (c === conn) lost(); });
  }
  function lost() {
    const was = ready; conn = null; ready = false; F.on = false; parts = []; if (!N.role) return;
    if (N.role === 'host') { N.state = 'waiting'; if (was) say('Your friend dropped out. The same code lets them back in.', 5); }
    else if (was || N.state === 'lost') { if (was) { N.state = 'lost'; until = performance.now() + 180000; again = 0; for (const [i] of pending) offline.set(i, world.get(...unid(i))); pending.clear(); say('Lost the other device. Trying to get back…', 5); } }
    ui();
  }
  const num = v => Number.isFinite(v) && Math.abs(v) < 1e4, block = v => v === 0 || Number.isInteger(v) && !!BLOCKS[v], cell = i => Number.isInteger(i) && i >= 0 && i < W * W * H;
  function hear(m) {
    if (held && m.k !== 'bye') { held.push(m); return; }
    if (m.k === 'hi' && N.role === 'host') { if (m.v !== PROTO) { send({ k: 'old' }); return note('The two devices have different versions. Reload the page on both.'); } const s = world.pack(); for (let i = 0; i < s.length; i += 8000) send({ k: 'part', s: s.slice(i, i + 8000) }); send({ k: 'isle', v: PROTO, seed: isle.seed, recipe: isle.recipe, name: isle.name, share: isle.share, clock: G.clock, p: [P.pos.x, P.pos.y, P.pos.z] }); ready = true; N.state = 'live'; isle.solo = false; G.dirty = true; Snd.play('home'); say('Your friend is here!', 4); ui(); }
    else if (m.k === 'part' && N.role === 'guest' && typeof m.s === 'string') parts.push(m.s);
    else if (m.k === 'isle' && N.role === 'guest') arrive(m);
    else if (m.k === 'b' && ready && cell(m.i) && block(m.v)) change(m.i, m.v);
    else if (m.k === 'm' && ready && Array.isArray(m.l) && m.l.length % 2 === 0 && m.l.length <= 1200) { const l = []; for (let j = 0; j < m.l.length; j += 2) if (cell(m.l[j]) && block(m.l[j + 1])) l.push([m.l[j], m.l[j + 1]]); many(l); }
    else if (m.k === 'p' && ready && Array.isArray(m.p) && m.p.length === 5 && m.p.every(num)) { F.t = m.p; if (!F.on) { [F.x, F.y, F.z, F.yaw, F.pitch] = m.p; F.on = true; } if (BLOCKS[m.s]) F.skin = m.s; if (BLOCKS[m.h]) F.hold = m.h; F.fly = !!m.f; if (m.w !== F.sw) { F.sw = m.w; F.punch = 1; } if (N.role === 'guest' && num(m.c)) N.sky = { clock: m.c, time: m.m }; }
    else if (m.k === 'full') { N.stop(); note('Two are already on that island.'); } else if (m.k === 'old') { N.stop(); note('The two devices have different versions. Reload the page on both.'); }
    else if (m.k === 'bye') { const was = ready; if (N.role === 'host') { conn = null; ready = false; F.on = false; N.state = 'waiting'; } else N.stop(); if (was) say('Your friend left. The island is saved here too.', 5); ui(); }
  }
  function change(i, v) {
    const p = unid(i);
    if (N.role === 'host') { if (!(SOLID[v] && inBody(...p))) apply(...p, v, 'friend'); send({ k: 'b', i, v: world.get(...p) }); return; }   // always answer with what is really there now
    if (pending.has(i)) { const n = pending.get(i) - 1; if (n > 0) { pending.set(i, n); return; } pending.delete(i); }
    apply(...p, v, 'friend');
  }
  // A batch (a build or an undo). The host applies it and answers with what is really there; the guest skips cells it is still waiting on.
  function many(l) {
    if (N.role === 'host') { const go = l.map(([i, v]) => { const p = unid(i); return [...p, SOLID[v] && inBody(...p) ? world.get(...p) : v]; }); applyMany(go, 'friend'); sendMany(l.map(([i]) => [i, world.get(...unid(i))])); return; }
    const go = []; for (const [i, v] of l) { if (pending.has(i)) { const n = pending.get(i) - 1; if (n > 0) { pending.set(i, n); continue; } pending.delete(i); } go.push([...unid(i), v]); } applyMany(go, 'friend');
  }
  const sendMany = l => { for (let j = 0; j < l.length; j += 500) send({ k: 'm', l: l.slice(j, j + 500).flat() }); };
  N.editMany = list => { swings++; const l = list.map(([x, y, z, v]) => [id(x, y, z), v]); if (N.live()) { if (N.role === 'guest') for (const [i] of l) pending.set(i, (pending.get(i) || 0) + 1); sendMany(l); } else if (N.state === 'lost') for (const [i, v] of l) offline.set(i, v); else if (isle.share) isle.solo = true; };
  N.edit = (x, y, z, v) => { const i = id(x, y, z); swings++; if (N.live()) { if (N.role === 'guest') pending.set(i, (pending.get(i) || 0) + 1); send({ k: 'b', i, v }); } else if (N.state === 'lost') offline.set(i, v); else if (isle.share) isle.solo = true; };
  async function arrive(m) {
    const edits = parts.join(''); parts = []; if (m.v !== PROTO || !RECIPES[m.recipe] || !Number.isInteger(m.seed) || typeof m.share !== 'string' || !m.p.every(num)) { N.stop(); return note('That island could not be opened.'); }
    if (N.state === 'lost' && isle.share === m.share) {                                   // back after a drop: take what changed there, then send what changed here
      for (const [i, v] of unpackEdits(edits)) if (!offline.has(i)) apply(...unid(i), v, 'catchup'); ready = true; N.state = 'live'; for (const [i, v] of offline) { pending.set(i, 1); send({ k: 'b', i, v }); } offline.clear(); isle.solo = false; G.dirty = true; say('Back together!', 3); return ui();
    }
    held = []; N.entering = true; const d = newIsle(m.seed, m.recipe); Object.assign(d, { name: String(m.name).slice(0, 24), share: m.share, edits, clock: clamp(+m.clock || 0, 0, 1), p: [...m.p, P.yaw, 0], bar: G.bar, sel: G.sel, fly: false });
    for (const r of meta.list) { const o = read(ISLE_KEY + r.id); if (!o || o.share !== m.share) continue; if (!o.solo) { d.id = o.id; d.bar = o.bar; } else { o.name = r.name = (o.name + ' (mine)').slice(0, 30); delete o.share; write(ISLE_KEY + o.id, o); } }   // a copy changed on its own is kept as a separate island
    $('#mate').hidden = true; await open(d); N.entering = false; if (N.role !== 'guest') { held = null; return; } isle.solo = false; save(); ready = !!conn; N.state = ready ? 'live' : 'lost'; if (!ready) until = performance.now() + 180000; const q = held; held = null; q.forEach(hear); note(''); $('#where').textContent = isle.name + '. Your friend is already there!';
  }
  setInterval(() => {
    if (!N.role) return; const t = performance.now(); if (conn && ready && t - heard > N.quiet * 1000) { const c = conn; lost(); try { c.close(); } catch { } }
    if (N.state === 'opening' && t > until || N.state === 'joining' && !met && t > until) return fail();
    if (N.state === 'joining' && t > until && !held) { N.stop(); return note('No way through. Check the code, that the other device is still sharing, and that both are on the same Wi-Fi.'); }
    if (N.state === 'lost' && !conn && !N.entering) { if (t > until) { for (const _ of offline) { isle.solo = true; break; } N.stop(); say('The other device is gone. The island is saved here too.', 6); } else if (t > again) dial(); } else if (N.state === 'lost' && conn && !ready && t > again + 4000) { conn = null; }
    if (ready && conn) { const m = { k: 'p', p: [P.pos.x, P.pos.y, P.pos.z, P.yaw, P.pitch].map(v => +v.toFixed(3)), s: set.skin || (N.role === 'host' ? 1 : 6), h: G.bar[G.sel], f: P.fly ? 1 : 0, w: swings }; if (N.role === 'host') { m.c = +G.clock.toFixed(4); m.m = set.time; } send(m); }
  }, 80);

  // ---------- the friend you see: a block with eyes and two stubby feet ----------
  let body = null, skin = 0, hold = 0; const M = {};
  function make() {
    body = new THREE.Group(); M.sun = { value: new THREE.Color() }; const mat = Art.solid.clone(), see = Art.clear.clone(); mat.uniforms = see.uniforms = { ...Art.U, uSun: M.sun }; M.mat = mat; M.see = see; M.cube = new THREE.Mesh(Art.cube(1), mat); M.cube.position.set(-.5, -.5, -.5); M.top = new THREE.Group(); M.top.add(M.cube); M.top.position.y = .88; body.add(M.top); const b = c => new THREE.MeshBasicMaterial({ color: c }), eye = new THREE.SphereGeometry(1, 14, 10); M.eyes = [b('#fff6e6'), b('#2d1636')]; M.base = M.eyes.map(e => e.color.clone());
    for (const s of [-1, 1]) { const w = new THREE.Mesh(eye, M.eyes[0]), q = new THREE.Mesh(eye, M.eyes[1]); w.scale.set(.15, .19, .07); w.position.set(s * .21, .08, -.5); q.scale.set(.075, .1, .05); q.position.set(s * .19, .07, -.55); M.top.add(w, q); const f = new THREE.Mesh(new THREE.BoxGeometry(.27, .38, .36), M.eyes[1]); f.position.set(s * .23, .19, 0); body.add(f); M[s] = f; }
    M.hold = new THREE.Mesh(Art.cube(1), mat); M.hold.scale.setScalar(.36); M.hold.position.set(.5, -.35, -.62); M.top.add(M.hold); body.visible = false; scene.add(body);
  }
  const at3 = new THREE.Vector3(), pal = () => $('#pal');
  N.frame = dt => {
    if (!F.on || !F.t || !world) { if (body) body.visible = false; pal().hidden = true; return; } if (!body) make(); const k = 1 - Math.exp(-dt * 13), ox = F.x, oz = F.z; if (Math.hypot(F.t[0] - F.x, F.t[1] - F.y, F.t[2] - F.z) > 12) [F.x, F.y, F.z] = F.t; F.x += (F.t[0] - F.x) * k; F.y += (F.t[1] - F.y) * k; F.z += (F.t[2] - F.z) * k; let a = F.t[3] - F.yaw; a -= Math.round(a / 6.2832) * 6.2832; F.yaw += a * k; F.pitch += (F.t[4] - F.pitch) * k;
    const v = Math.min(Math.hypot(F.x - ox, F.z - oz) / Math.max(dt, .001), 12); F.step += v * dt * 2.6; F.punch = Math.max(0, F.punch - dt * 5); const go = Math.min(1, v / 3), hop = F.fly ? 0 : Math.abs(Math.sin(F.step)) * .16 * go; body.visible = G.mode !== 'title' && G.mode !== 'load'; body.position.set(F.x, F.y, F.z); body.rotation.y = F.yaw; M.top.position.y = .88 + hop; M.top.rotation.x = F.pitch * .45; M.top.scale.set(1 + (.16 * go - hop) * .25, 1 - (.16 * go - hop) * .35, 1);
    for (const s of [-1, 1]) { M[s].position.z = Math.sin(F.step + (s > 0 ? 3.14 : 0)) * .2 * go; M[s].position.y = .19 + hop * .5; } M.hold.position.z = -.62 - Math.sin(F.punch * 3.14) * .35; M.hold.position.y = -.35 + Math.sin(F.punch * 3.14) * .2;
    if (skin !== F.skin) { skin = F.skin; M.cube.geometry.dispose(); M.cube.geometry = Art.cube(skin); M.cube.material = BLOCKS[skin].see ? M.see : M.mat; Art.icon(pal().firstElementChild, skin); } if (hold !== F.hold) { hold = F.hold; M.hold.geometry.dispose(); M.hold.geometry = Art.cube(hold); M.hold.material = BLOCKS[hold].see ? M.see : M.mat; }
    const c = [Math.floor(F.x), Math.floor(F.y + 1), Math.floor(F.z)], here = inside(...c), l = here ? Math.max(.12, (world.sun[at(...c)] / FULL) ** 1.5) : 1, g = here ? world.lamp[at(...c)] / FULL : 0; M.sun.value.copy(Art.U.uSun.value).multiplyScalar(l); M.sun.value.r += g * .9; M.sun.value.g += g * .7; M.sun.value.b += g * .45; const lum = Math.min(1, (M.sun.value.r + M.sun.value.g + M.sun.value.b) / 2.6); M.eyes.forEach((e, i) => e.color.copy(M.base[i]).multiplyScalar(.25 + lum * .75));
    // a small badge at the screen edge (or over their head when far away) so you can always find each other
    const far = Math.hypot(F.x - P.pos.x, F.y - P.pos.y, F.z - P.pos.z); at3.set(F.x, F.y + 2.1, F.z).applyMatrix4(cam.matrixWorldInverse); const behind = at3.z > 0; at3.applyMatrix4(cam.projectionMatrix); let x = at3.x, y = at3.y; if (behind) { x = -x; y = -1; x = Math.sign(x || 1) * Math.max(Math.abs(x), 1); } const off = behind || Math.abs(x) > .95 || Math.abs(y) > .9; pal().hidden = G.mode !== 'play' || !(off || far > 14); if (!pal().hidden) { const w = innerWidth, h = shown || innerHeight; pal().style.transform = `translate(${clamp((x + 1) / 2 * w, 44, w - 44)}px,${clamp((1 - y) / 2 * h, 84, h * .52)}px) translate(-50%,-50%)`; pal().lastElementChild.textContent = Math.round(far); }
  };
  N.visit = () => { if (!F.on) return; P.pos.set(F.x, F.y + .05, F.z); P.vx = P.vy = P.vz = 0; P.fly = F.fly; unstick(); tellFly(); Snd.play('home'); };
  N.inFriend = (x, y, z) => F.on && x < F.x + HW && x + 1 > F.x - HW && z < F.z + HW && z + 1 > F.z - HW && y < F.y + TALL && y + 1 > F.y + .001;

  // ---------- the Together screen ----------
  function ui() { const s = N.state, host = N.role === 'host'; $('#mIdle').hidden = s !== 'off' && s !== 'joining'; $('#mHost').hidden = !host || s === 'opening'; $('#mLive').hidden = s !== 'live' && s !== 'lost' || host; $('#mNote').textContent = N.note; $('#mCode').textContent = N.code; $('#mWait').textContent = s === 'live' ? 'Your friend is here.' : 'Waiting for the other device…'; $('#joinGo').disabled = $('#share').disabled = s === 'joining' || s === 'opening'; $('#mStop').hidden = $('#mPlay').hidden = !N.role || s === 'opening' || s === 'joining'; $('#visit').hidden = !N.live(); $('#mIsle').textContent = isle ? isle.name : ''; $('#mLiveT').textContent = s === 'lost' ? 'Trying to get back to the other device…' : 'You are on the same island. Whatever you build is saved on both devices.'; }
  N.ui = ui; N.test = { cut: () => { const c = conn; if (c) c.close(); }, get conn() { return conn; }, get pending() { return pending.size; } }; return N;
})();
