// The Lank's mind. No graphics in here, so tools/hunt.js can run it hundreds of times.
// It never peeks at your real position. It keeps a map of where you COULD be and updates it from what it sees, hears and smells.
'use strict';
const HUSH = { roam: 2.2, search: 3.0, alert: 3.8, track: 5.3, hunt: 5.95, fov: 1.08, scentLife: 26, reach: 1.3, hunch: 40 };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

class Lank {
  constructor(M, habits, rnd = Math.random) {
    this.M = M; this.rnd = rnd; this.habits = habits || { L: 1, T: 1 }; const n = W * H;
    Object.assign(this, { x: 0, z: 0, dir: 0, look: 0, speed: 0, b: new Float32Array(n), b2: new Float32Array(n), heat: new Float32Array(n), scent: new Float32Array(n).fill(-99), from: new Float32Array(n), snd: new Float32Array(n), goalF: new Float32Array(n),
      conf: 0, notice: 0, mode: 'roam', t: 0, think: 0, wait: 0, goal: -1, goalT: 0, seenT: -99, lostT: -99, scentT: -99, evidT: 0, hunchT: 0, stall: 0, calm: 0, last: null, events: [], job: null, lurkT: 0, quiet: false, valves: [], final: false, grabbed: false, pathT: 0 });
    this.prior();
  }
  say(type, o) { this.events.push({ type, x: this.x, z: this.z, ...o }); }
  place(i) { this.x = midX(i); this.z = midZ(i); this.goal = -1; this.mode = 'roam'; this.conf = this.notice = this.speed = this.wait = 0; this.job = null; this.lostT = this.seenT = -99; this.scent.fill(-99); this.evidT = this.hunchT = this.t; this.calm = this.t + 10; this.grabbed = false; this.prior(); }
  prior() { // no clues: unopened valves, the way out, and places you have used before
    const { M, b } = this; for (let i = 0; i < b.length; i++) b[i] = M.open(i) ? 1 + Math.min(4, this.heat[i]) : 0;
    for (const v of this.valves) if (!v.done) this.blob(v.front, 2, 30); if (this.final) this.blob(M.exit.front, 2.5, 90); this.norm(); }
  norm() { let s = 0; const b = this.b; for (let i = 0; i < b.length; i++) s += b[i]; if (s < 1e-9) { if (!this._n) { this._n = 1; this.prior(); this._n = 0; } this.conf = 0; return; } for (let i = 0; i < b.length; i++) b[i] /= s; }
  blob(i, sd, mass) { const X = cx(i), Y = cy(i), R = Math.ceil(sd * 2); let s = 0, L = []; for (let y = Math.max(0, Y - R); y <= Math.min(H - 1, Y + R); y++) for (let x = Math.max(0, X - R); x <= Math.min(W - 1, X + R); x++) { const j = idx(x, y); if (!this.M.walk(j)) continue; const w = Math.exp(-((x - X) ** 2 + (y - Y) ** 2) / (2 * sd * sd)); L.push(j, w); s += w; } for (let k = 0; k < L.length; k += 2) this.b[L[k]] += mass * L[k + 1] / s; }
  believe(i, sd, trust, conf) { this.norm(); for (let j = 0; j < this.b.length; j++) this.b[j] *= 1 - trust; this.blob(i, sd, trust); this.norm(); this.conf = Math.max(this.conf, conf); this.evidT = this.t; this.goalT = 0; }

  hear(x, z, range, kind) { // range in cells, travelling round corners
    if (this.grabbed) return; const i = toCell(x, z), d = this.snd[i]; if (d > range || this.mode === 'hunt') return;
    const q = 1 - d / range, sd = .5 + d * .1, a = this.rnd() * 6.28, off = sd * this.rnd(); let X = Math.round(cx(i) + Math.cos(a) * off), Y = Math.round(cy(i) + Math.sin(a) * off); let e = idx(Math.max(0, Math.min(W - 1, X)), Math.max(0, Math.min(H - 1, Y))); if (!this.M.walk(e)) e = i;
    if (this.M.hideAt[e]?.kind === 'L') e = this.M.hideAt[e].front;
    const calm = this.conf < .4; this.believe(e, sd, .55 + .4 * q, .5 + .5 * q); if (calm) { this.say('alert'); this.wait = Math.max(this.wait, .55); this.lookAt = [midX(e), midZ(e)]; } if (this.mode !== 'check' || d < 4) { this.mode = 'search'; this.job = null; } this.lurkT = 0; }

  canSee(p) { // how fast it notices you, 0 = not at all
    const dx = p.x - this.x, dz = p.z - this.z, d = Math.hypot(dx, dz), M = this.M, c = toCell(p.x, p.z); if (p.hide) return 0;
    const off = Math.abs(wrap(Math.atan2(dx, dz) - this.look)), under = M.g[c] === 'T'; if (off > (d < 4 ? 1.7 : HUSH.fov)) return 0;
    if (!M.sees(this.x, this.z, p.x, p.z, p.crouch)) return 0;
    const L = p.lamp ? 1 : Math.min(1, .05 + M.light[c]), range = (9 + 24 * L) * (p.crouch ? .75 : 1) * (this.mode === 'hunt' ? 1.5 : 1); if (d > range) return 0;
    let r = 3.4 * (.22 + L) * (p.crouch ? .5 : 1) * (p.still ? .55 : p.run ? 1.5 : 1) * (1 - d / range) ** .8 * (off > .6 ? .55 : 1) + (d < 3 ? 4 : 0); if (under && this.mode !== 'hunt') r = d < 5 ? r * .12 : 0; return r; }

  update(dt, p) {
    this.t += dt; if (this.grabbed) return; this.sense(dt, p); if (this.grabbed) return; this.think -= dt; if (this.think <= 0) { this.think = .2; this.ponder(p); } this.act(dt, p); }

  sense(dt, p) {
    const r = this.canSee(p), d = Math.hypot(p.x - this.x, p.z - this.z), c = toCell(p.x, p.z), M = this.M;
    if (r > 0) { this.notice += r * dt; if (this.mode === 'hunt') this.notice = 1.3; } else this.notice = Math.max(0, this.notice - dt * .3);
    if (r > 0 && (this.notice >= 1 || this.mode === 'hunt')) { if (this.mode !== 'hunt') { const fresh = this.t - this.seenT > 8; this.mode = 'hunt'; this.job = null; this.lurkT = 0; this.quiet = false; this.say('spotted', { fresh }); if (fresh) this.wait = .75; } this.seenT = this.t; }
    else if (r > 0 && this.notice > .3 && this.mode !== 'check') { if (this.conf < .75) { this.say('stare'); this.wait = Math.max(this.wait, .8); } this.lookAt = [p.x, p.z]; this.believe(c, 1.5, .6, .8); this.mode = 'search'; this.lurkT = 0; }
    if (this.mode === 'hunt') { // it keeps track of you for a moment after losing sight, like you would
      if (this.t - this.seenT < .6) { this.last = { x: p.x, z: p.z, vx: p.vx, vz: p.vz }; this.conf = 1; this.evidT = this.t; if (p.hide) { this.mode = 'check'; this.job = { h: p.hide, t: 0, sure: true }; this.habit(p.hide); } }
      else { this.b.fill(0); this.blob(toCell(this.last.x, this.last.z), .7, 1); this.norm(); this.lostT = this.t; this.mode = 'search'; this.goalT = 0; this.say('lost'); } }
    const under = M.g[c] === 'T' || M.g[c] === 'G'; if (this.mode === 'hunt' && this.wait <= 0 && d < (under ? 2.2 : HUSH.reach) && M.sees(this.x, this.z, p.x, p.z)) this.grab();
    if ((p.hide || p.still) && !p.breath && d < (p.puffed ? 4.5 : 2.4) && this.mode !== 'hunt') this.hear(p.x, p.z, p.puffed ? 3.5 : 2, 'breath');
  }
  grab() { this.grabbed = true; this.speed = 0; this.say('grab'); }
  habit(h) { const k = this.habits; k[h.kind] = Math.min(3, k[h.kind] + .35); const o = h.kind === 'L' ? 'T' : 'L'; k[o] = Math.max(.6, k[o] - .1); }

  ponder(p) {
    const { M, b, b2 } = this, me = toCell(this.x, this.z), since = this.t - this.lostT, pc = toCell(p.x, p.z);
    M.flood(me, 'sound', this.snd); M.flood(me, 'beast', this.from);
    if (this.mode === 'hunt') { this.heat[pc] = Math.min(6, this.heat[pc] + .3); return; }
    this.conf *= Math.exp(-.2 / 30);
    // 1. you move: spread the guess through every gap you could fit in
    const v = since < 3 ? 4.6 : since < 12 ? 2.4 : 1.1, f = Math.min(.6, v * .2 / CELL * 1.25); b2.fill(0);
    for (let i = 0; i < b.length; i++) { const m = b[i]; if (m < 1e-7) continue; const h = M.hideAt[i]; if (h) { const out = m * .012; b2[i] += m - out; b2[h.front ?? this.nextTo(i)] += out; continue; }
      let s = 0, N = [], X = cx(i), Y = cy(i); for (const k in DIRS) { const [dx, dy] = DIRS[k], j = idx(X + dx, Y + dy), hj = M.hideAt[j]; let w = 0; if (hj) w = hj.kind === 'T' || hj.front === i ? .16 * this.habits[hj.kind] : 0; else if (M.walk(j)) w = M.shut(j) ? .5 : 1;
        if (w && since < 2.5 && this.last) { const sp = Math.hypot(this.last.vx, this.last.vz); if (sp > .5) w *= Math.max(.08, 1 + 1.3 * (dx * this.last.vx + dy * this.last.vz) / sp); } if (w) { N.push(j, w); s += w; } }
      const go = s ? m * f : 0; b2[i] += m - go; for (let k = 0; k < N.length; k += 2) b2[N[k]] += go * N[k + 1] / s; }
    b.set(b2);
    // 2. you are not where it is looking
    const R = 8; for (let y = Math.max(0, cy(me) - R); y <= Math.min(H - 1, cy(me) + R); y++) for (let x = Math.max(0, cx(me) - R); x <= Math.min(W - 1, cx(me) + R); x++) { const i = idx(x, y); if (b[i] < 1e-7 || M.hideAt[i]) continue; const X = midX(i), Z = midZ(i), d = Math.hypot(X - this.x, Z - this.z);
      if (d < 2.2 && M.sees(this.x, this.z, X, Z)) { b[i] *= .05; continue; } if (d > 15 || Math.abs(wrap(Math.atan2(X - this.x, Z - this.z) - this.look)) > HUSH.fov || !M.sees(this.x, this.z, X, Z)) continue; b[i] *= M.sees(this.x, this.z, X, Z, true) ? .35 + .4 * d / 15 : .85; }
    this.norm();
    // 3. smell: newer footprints lead to you. Water washes them away.
    let best = -1, bt = this.scentT; for (let y = cy(me) - 1; y <= cy(me) + 1; y++) for (let x = cx(me) - 1; x <= cx(me) + 1; x++) { const i = idx(x, y); if (this.scent[i] > bt && this.t - this.scent[i] < HUSH.scentLife && this.snd[i] < 2) { best = i; bt = this.scent[i]; } }
    if (best >= 0) { if (this.t - this.evidT > 4) this.say('sniff'); this.scentT = bt; const h = M.hideAt[best]; const at = h?.kind === 'L' ? h.front : best; this.believe(at, .6, .75, .75); if (!this.job) this.mode = 'search'; this.lurkT = 0; for (const q of M.hides) if (Math.abs(cx(q.i) - cx(at)) + Math.abs(cy(q.i) - cy(at)) <= 1) b[q.i] += .22 * this.habits[q.kind]; this.norm(); }
    // 4. pacing, so it neither camps on you forever nor forgets you exist
    if (this.snd[pc] < 7 && (p.hide || p.still) && this.mode !== 'check') this.stall += .2; else this.stall = Math.max(0, this.stall - .1);
    if (this.stall > 34) { this.stall = 0; this.calm = this.t + 18; this.conf = 0; this.mode = 'roam'; this.job = null; this.prior(); for (let i = 0; i < b.length; i++) if (this.from[i] < 14) b[i] *= .02; this.norm(); this.goal = -1; this.say('leave'); }
    if (this.t - this.evidT > HUSH.hunch && this.t > this.calm && this.t - this.hunchT > HUSH.hunch) { this.hunchT = this.t; const X = Math.round(cx(pc) + (this.rnd() - .5) * 14), Y = Math.round(cy(pc) + (this.rnd() - .5) * 14), j = idx(Math.max(1, Math.min(W - 2, X)), Math.max(1, Math.min(H - 2, Y))); this.blob(j, 4, 1.5); this.norm(); this.goal = -1; }
    if (this.mode === 'check') return;
    // 5. search done: go back to wandering, or pretend to
    if (this.mode === 'search' && this.conf < .3) { if (this.rnd() < .5) this.setLurk(); else { this.mode = 'roam'; this.say('leave'); for (let i = 0; i < b.length; i++) b[i] += .0004 * (M.open(i) ? 1 : 0); this.norm(); } }
    if (this.mode === 'lurk') { if (this.lurkT && this.t > this.lurkT) { this.mode = 'roam'; this.quiet = false; this.lurkT = 0; this.prior(); this.goal = -1; } return; }
    this.choose(me);
  }
  nextTo(i) { for (const k in DIRS) { const j = i + DIRS[k][0] + DIRS[k][1] * W; if (this.M.open(j)) return j; } return i; }
  choose(me) { // most likely spot for the least walking
    const { b, M, from } = this; if (this.goal >= 0 && this.t < this.goalT) return; let best = -1, bs = -1; const near = this.conf > .4 ? 3 : 9;
    for (let i = 0; i < b.length; i++) { if (b[i] < 1e-6) continue; const h = M.hideAt[i]; let s, stand = i;
      if (h) { if (this.conf < .3) continue; stand = h.kind === 'L' ? h.front : this.nearSide(i); s = b[i] * 2.6; } else { if (!M.open(i)) stand = this.nextTo(i); s = b[i]; if (i > W) s += .5 * (b[i - 1] + b[i + 1] + b[i - W] + b[i + W]); }
      if (from[stand] > 1e5) continue; s /= from[stand] + near; if (i === this.goal) s *= 1.35; if (s > bs) { bs = s; best = i; } }
    if (best < 0) { this.prior(); return; } this.goal = best; this.goalT = this.t + (this.conf > .4 ? .6 : 2.5); const h = M.hideAt[best]; this.stand = h ? (h.kind === 'L' ? h.front : this.nearSide(best)) : M.open(best) ? best : this.nextTo(best); }
  nearSide(i) { let r = this.nextTo(i), d = 1e9; for (const k in DIRS) { const j = i + DIRS[k][0] + DIRS[k][1] * W; if (this.M.open(j) && this.from[j] < d) { d = this.from[j]; r = j; } } return r; }
  setLurk() { // go quiet beside a spot you like to use, in the dark, and wait
    const { M, from } = this; let best = -1, bs = -1e9; for (let i = 0; i < W * H; i++) { if (!M.open(i) || from[i] < 4 || from[i] > 15 || M.doors[i]) continue; let walls = 0; for (const k in DIRS) if (!M.open(i + DIRS[k][0] + DIRS[k][1] * W)) walls++; let heat = 0; for (let dy = -2; dy < 3; dy++) for (let dx = -2; dx < 3; dx++) heat += this.heat[i + dx + dy * W] || 0; const s = heat * .6 + walls - M.light[i] * 3 + this.rnd() * 2.5; if (s > bs) { bs = s; best = i; } }
    if (best < 0) { this.mode = 'roam'; return; } this.mode = 'lurk'; this.quiet = true; this.goal = this.stand = best; this.lurkT = 0; this.say('leave'); }

  act(dt, p) {
    const M = this.M; let want = 0, tx = this.x, tz = this.z, face = null;
    if (this.wait > 0) { this.wait -= dt; if (this.mode === 'hunt') face = [p.x, p.z]; else if (this.lookAt) face = this.lookAt; }
    else if (this.mode === 'hunt') { const L = this.last, d = Math.hypot(L.x - this.x, L.z - this.z), lead = Math.min(.5, d / 14); let X = L.x + L.vx * lead, Z = L.z + L.vz * lead; if (!M.walk(toCell(X, Z))) { X = L.x; Z = L.z; } want = HUSH.hunt;
      if (this.clear(X, Z)) { tx = X; tz = Z; } else [tx, tz] = this.route(this.standFor(toCell(L.x, L.z)), L); }
    else if (this.mode === 'check') { const h = this.job.h, s = h.kind === 'L' ? h.front : (this.job.s ??= this.nearSide(h.i)), sx = midX(s), sz = midZ(s); 
      if (Math.hypot(sx - this.x, sz - this.z) > .5) { want = this.job.sure ? HUSH.hunt : HUSH.search; [tx, tz] = this.clear(sx, sz) ? [sx, sz] : this.route(s); }
      else { face = [midX(h.i), midZ(h.i)]; this.inspect(dt, p); if (this.grabbed) return; } }
    else if (this.goal >= 0 && this.stand >= 0) { const s = this.stand, sx = midX(s), sz = midZ(s), d = Math.hypot(sx - this.x, sz - this.z);
      want = this.mode === 'lurk' ? HUSH.roam * .9 : this.t - this.lostT < 5 ? HUSH.track : this.conf > .85 ? HUSH.alert : this.conf > .3 ? HUSH.search : HUSH.roam; if (this.final) want *= 1.12;
      if (d < .6) { want = 0; if (this.mode === 'lurk') { if (!this.lurkT) { this.lurkT = this.t + 10 + this.rnd() * 9; } face = this.openSide(s); }
        else if (M.hideAt[this.goal]) { this.mode = 'check'; this.job = { h: M.hideAt[this.goal], t: 0 }; } else { this.goal = -1; if (this.conf < .3 || this.rnd() < .3) { this.wait = .6 + this.rnd() * 1.4; this.lookAt = [this.x + (this.rnd() - .5) * 8, this.z + (this.rnd() - .5) * 8]; } } }
      else [tx, tz] = this.clear(sx, sz) ? [sx, sz] : this.route(s); }
    // a shut door in the way
    if (want) { const a = Math.atan2(tx - this.x, tz - this.z), i = toCell(this.x + Math.sin(a) * 1.5, this.z + Math.cos(a) * 1.5), j = toCell(this.x + Math.sin(a) * .7, this.z + Math.cos(a) * .7), k = M.shut(i) ? i : M.shut(j) ? j : -1;
      if (k >= 0) { const hard = want > 5; this.wait = hard ? .7 : .5; M.doors[k].open = true; this.say(hard ? 'smash' : 'door', { door: k }); this.lookAt = [midX(k), midZ(k)]; want = 0; } }
    const moving = want > 0 && Math.hypot(tx - this.x, tz - this.z) > .05, a = face ? Math.atan2(face[0] - this.x, face[1] - this.z) : moving ? Math.atan2(tx - this.x, tz - this.z) : this.dir, da = wrap(a - this.dir);
    this.dir = wrap(this.dir + Math.sign(da) * Math.min(Math.abs(da), dt * (this.mode === 'hunt' ? 5 : 3.4)));
    const sweep = this.mode === 'hunt' || face ? 0 : Math.sin(this.t * 1.3) * .75; this.look = wrap(this.look + wrap(this.dir + sweep - this.look) * Math.min(1, dt * 6));
    const go = moving ? want * Math.max(.12, Math.cos(da)) * (M.g[toCell(this.x, this.z)] === '~' ? .85 : 1) : 0; this.speed += Math.max(-14 * dt, Math.min((this.mode === 'hunt' ? 7 : 5) * dt, go - this.speed)); if (this.speed < .02) this.speed = 0;
    if (moving) { const b = Math.atan2(tx - this.x, tz - this.z), m = Math.abs(da) < .9 ? b : this.dir; this.x += Math.sin(m) * this.speed * dt; this.z += Math.cos(m) * this.speed * dt; M.slide(this, .5, i => !M.open(i)); }
  }
  inspect(dt, p) { const j = this.job, h = j.h, here = p.hide === h || (h.kind === 'T' && toCell(p.x, p.z) === h.i); if (!j.t) { j.len = j.sure ? .35 : 1.9 + this.rnd() * 1.3; this.say(j.sure ? 'open' : 'rear', { hide: h }); } j.t += dt; this.speed = 0;
    if (here && !j.sure && j.t > .7 && (!p.breath || !p.still || p.lamp)) { j.sure = true; j.len = j.t + .3; }
    if (j.t < j.len) return; const pull = j.sure || this.b[h.i] > .34 || this.rnd() < .12 * this.habits[h.kind];
    if (pull) { if (!j.sure) this.say('open', { hide: h }); if (here) { this.habit(h); this.grab(); return; } this.b[h.i] = 0; } else this.b[h.i] *= .12; if (j.sure) this.conf *= .8; this.norm(); this.mode = 'search'; this.job = null; this.goal = -1; this.goalT = 0; this.wait = .3; }
  standFor(i) { return this.M.open(i) ? i : this.M.hideAt[i]?.front ?? this.gapSide(i); }
  gapSide(i) { return this.nearSide(i); }
  openSide(i) { let s = [this.x, this.z + 1], n = 0; for (const k in DIRS) { let c = 0, j = i; while (this.M.open(j += DIRS[k][0] + DIRS[k][1] * W) && c < 9) c++; if (c > n) { n = c; s = [this.x + DIRS[k][0] * 4, this.z + DIRS[k][1] * 4]; } } return s; }
  clear(X, Z) { const dx = X - this.x, dz = Z - this.z, d = Math.hypot(dx, dz); if (d < .1) return true; if (d > 24) return false; const n = Math.ceil(d / .4), ox = -dz / d * .48, oz = dx / d * .48, M = this.M; for (let k = 0; k <= n; k++) { const x = this.x + dx * k / n, z = this.z + dz * k / n; if (!M.open(toCell(x + ox, z + oz)) || !M.open(toCell(x - ox, z - oz)) || M.shut(toCell(x, z))) return false; } return true; }
  route(goal) { const M = this.M; if (goal !== this.rg || this.t > this.pathT) { M.flood(goal, 'beast', this.goalF); this.rg = goal; this.pathT = this.t + .5; } let i = toCell(this.x, this.z), aim = null;
    for (let n = 0; n < 8; n++) { let bj = -1, bd = this.goalF[i]; const x = cx(i), y = cy(i); for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const j = idx(x + dx, y + dy); if (!M.open(j) || (dx && dy && (!M.open(idx(x, y + dy)) || !M.open(idx(x + dx, y))))) continue; const c = this.goalF[j] + (dx && dy ? .4 : 0); if (c < bd) { bd = c; bj = j; } } if (bj < 0) break; i = bj; if (!aim) aim = i; else if (this.clear(midX(i), midZ(i))) aim = i; else break; if (M.shut(i)) break; }
    return aim ? [midX(aim), midZ(aim)] : [this.x, this.z]; }
}
