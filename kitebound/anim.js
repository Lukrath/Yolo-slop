// Kitebound: weapon moves. One description drives the pose, the trail AND the hitbox,
// so what you see the weapon touch is what gets hit.
//
// Directions are in body space: yaw 0 = straight ahead, + = hero's left, - = hero's right.
// pitch 0 = level, 1.57 = straight up, above that = back over the head.
// key: [time 0..1, yaw, pitch, reach, body twist, lean, step forward, hop]
// a..b is the part of the move where the weapon is live. roll turns the edge into the cut.
const REACH = { blade: 1.5, great: 2.3, spear: 2, hammer: 1.75, staff: 1.3, bow: .6, claw: 1.2 };
const MOVES = {
  blade: [
    { n: 'forehand cut', t: .38, m: .85, a: .22, b: .52, roll: 0, k: [[.22, -2, .45, .5, -.6, 0, -.05, 0], [.52, 1.7, -.1, .58, .6, .15, .14, 0], [1, 1.9, -.2, .45, .35, .06, .05, 0]] },
    { n: 'backhand cut', t: .36, m: .85, a: .2, b: .52, roll: 0, k: [[.2, 2, -.1, .5, .55, .1, 0, 0], [.52, -1.7, .35, .58, -.6, .1, .14, 0], [1, -1.9, .4, .45, -.35, .04, .05, 0]] },
    { n: 'rising cut', t: .42, m: 1, a: .26, b: .54, roll: 1.1, k: [[.26, -1.2, -.75, .48, -.6, .35, 0, -.1], [.54, .7, 1.25, .62, .45, -.12, .16, .08], [1, .9, 1.5, .5, .2, -.04, .05, 0]] },
    { n: 'spinning cut', t: .62, m: 1.5, a: .24, b: .66, roll: 0, spin: 1, last: 1, k: [[.24, -1.5, .1, .5, -1, .1, 0, -.1], [.66, -1.2, 0, .68, 5.7, .08, .12, .12], [1, -1.2, -.15, .5, 6.2832, 0, 0, 0]] }],
  great: [
    { n: 'wide sweep', t: .78, m: 1.9, a: .36, b: .62, roll: 0, two: -.3, k: [[.36, -2.2, .25, .48, -.85, -.06, -.1, -.04], [.62, 1.7, -.08, .62, .85, .26, .24, -.06], [1, 2, -.15, .5, .6, .14, .1, 0]] },
    { n: 'return sweep', t: .74, m: 1.9, a: .34, b: .62, roll: 0, two: -.3, k: [[.34, 2.2, -.05, .48, .85, .08, 0, -.04], [.62, -1.7, .12, .62, -.85, .24, .24, -.06], [1, -2, .3, .5, -.6, .1, .1, 0]] },
    { n: 'overhead cleave', t: 1.02, m: 3.2, a: .42, b: .57, roll: 1.5708, two: -.3, last: 1, slam: 2.3, k: [[.4, -.1, 2.45, .6, -.1, -.28, -.12, .22], [.57, 0, -.22, .68, 0, .5, .34, -.12], [.8, 0, -.24, .66, 0, .5, .34, -.12], [1, -.4, .1, .5, -.2, .15, .1, 0]] }],
  hammer: [
    { n: 'side smash', t: .82, m: 2.5, a: .4, b: .64, roll: 1.5708, two: -.35, k: [[.4, -2.1, .5, .46, -.9, -.08, -.1, 0], [.64, 1.3, -.2, .62, .8, .3, .22, -.08], [1, 1.6, -.25, .5, .5, .18, .1, 0]] },
    { n: 'uppercut', t: .8, m: 2.6, a: .38, b: .62, roll: 0, two: -.35, lift: 5, k: [[.38, -1.5, -.6, .45, -.8, .42, 0, -.16], [.62, .4, 1.45, .66, .4, -.22, .16, .14], [1, .5, 1.7, .5, .2, -.08, .05, 0]] },
    { n: 'ground pound', t: 1.08, m: 4.2, a: .44, b: .58, roll: 0, two: -.35, last: 1, slam: 3, k: [[.42, 0, 2.5, .6, 0, -.32, -.1, .5], [.58, 0, -.3, .66, 0, .55, .32, -.16], [.82, 0, -.32, .64, 0, .55, .32, -.16], [1, -.4, .2, .5, -.2, .15, .1, 0]] }],
  spear: [
    { n: 'thrust', t: .34, m: .7, a: .3, b: .56, roll: 0, th: 1, two: .55, k: [[.3, .6, .04, -.3, -.6, .04, -.14, -.03], [.54, -.4, 0, .66, .4, .2, .32, -.06], [.68, -.4, 0, .6, .4, .18, .28, -.05], [1, 0, .05, .05, 0, .04, 0, 0]] },
    { n: 'high thrust', t: .32, m: .72, a: .3, b: .56, roll: 0, th: 1, two: .55, k: [[.3, .55, -.06, -.3, -.6, .04, -.1, -.03], [.54, -.3, .16, .68, .4, .1, .34, 0], [.68, -.3, .16, .6, .4, .1, .3, 0], [1, 0, .05, .05, 0, .04, 0, 0]] },
    { n: 'sweeping cut', t: .5, m: .95, a: .28, b: .58, roll: 0, two: -.45, k: [[.28, -1.8, .1, .42, -.7, .05, 0, -.04], [.58, 1.5, -.1, .58, .7, .18, .16, -.04], [1, 1.8, -.1, .45, .4, .08, .05, 0]] },
    { n: 'return cut', t: .46, m: .95, a: .24, b: .56, roll: 0, two: -.45, k: [[.24, 1.8, -.15, .42, .6, .08, 0, -.04], [.56, -1.5, .1, .58, -.7, .14, .16, -.04], [1, -1.8, .1, .45, -.4, .06, .05, 0]] },
    { n: 'lunge', t: .66, m: 1.7, a: .38, b: .6, roll: 0, th: 1, two: .55, last: 1, dash: 4, k: [[.38, .8, .06, -.45, -.8, -.02, -.26, -.12], [.56, -.5, 0, .78, .5, .34, .55, -.16], [.76, -.5, 0, .74, .5, .32, .5, -.15], [1, 0, .05, .05, 0, .05, 0, 0]] }],
  staff: [
    { n: 'flick', t: .48, m: .75, shot: .46, roll: 0, two: -.35, k: [[.3, -.5, 2, .42, -.5, -.12, -.05, .03], [.46, .1, .3, .64, .25, .22, .12, 0], [.62, .1, .25, .62, .25, .2, .12, 0], [1, 0, 1, .4, 0, 0, 0, 0]] },
    { n: 'side wave', t: .48, m: .8, shot: .46, roll: 0, two: -.35, k: [[.3, 1.7, .8, .44, .6, 0, 0, .02], [.46, 0, .25, .62, -.15, .18, .1, 0], [.62, -.3, .25, .6, -.2, .16, .1, 0], [1, -.2, 1, .4, 0, 0, 0, 0]] },
    { n: 'twirl', t: .76, m: 1.25, shot: .64, roll: 0, two: -.35, last: 1, k: [[.14, -.6, 1, .5, -.2, -.05, 0, .05], [.5, 5.9, .95, .62, -.3, -.1, -.06, .12], [.64, 6.2832, .12, .74, .2, .24, .2, 0], [.8, 6.2832, .1, .72, .2, .22, .2, 0], [1, 6.2832, 1, .4, 0, 0, 0, 0]] }],
  // left = the left hand leads, both = both hands, tail = the tail is the weapon and points backwards, len = its own reach
  claw: [
    { n: 'right rake', t: .36, m: .8, a: .2, b: .5, roll: 0, k: [[.2, -1.7, .75, .4, -.7, -.04, -.05, .02], [.5, 1.2, -.45, .52, .6, .28, .22, -.06], [1, 1.3, -.5, .4, .3, .14, .08, 0]] },
    { n: 'left rake', t: .35, m: .85, a: .2, b: .5, roll: 0, left: 1, k: [[.2, 1.7, .75, .4, .7, .04, 0, .02], [.5, -1.2, -.45, .52, -.6, .28, .24, -.06], [1, -1.3, -.5, .4, -.3, .14, .08, 0]] },
    { n: 'tail whip', t: .62, m: 1.35, a: .22, b: .66, roll: 0, spin: 1, tail: 1, len: 2.3, k: [[.22, 3.1416, -.1, .2, -.8, .1, -.05, -.1], [.66, 3.1416, -.06, .2, 5.6, .12, .14, .1], [1, 3.1416, -.1, .2, 6.2832, .04, 0, 0]] },
    { n: 'pounce', t: .66, m: 1.7, a: .34, b: .56, roll: 0, both: 1, last: 1, k: [[.34, 0, 1.9, .5, 0, -.25, -.1, .2], [.56, 0, -.4, .62, 0, .45, .35, -.1], [1, 0, -.4, .4, 0, .1, .1, 0]] }],
  bow: [
    { n: 'quick shot', t: .46, m: .85, shot: .52, draw: .5 }, { n: 'quick shot', t: .44, m: .9, shot: .52, draw: .5 }, { n: 'full draw', t: .78, m: 1.6, shot: .66, draw: .66, last: 1 }]
};
// Signature finishers: these heroes, by number in HEROES, end their combo with a move of their own.
// sig names the effect in game.js, charge is when the build-up peaks, shot is when it lands or leaves.
const SIG = {
  2: { n: 'Parade Dragon', d: 'A firework dragon chases your target and bursts', sig: 'drake', t: .96, m: 1.9, charge: .3, shot: .56, roll: 0, both: 1, last: 1, k: [[.28, 0, 1.1, .3, 0, -.28, -.16, .02], [.46, 0, 1.2, .24, 0, -.38, -.22, -.04], [.56, 0, 0, .62, 0, .36, .42, -.08], [.8, 0, -.04, .6, 0, .34, .4, -.08], [1, 0, -.5, .35, 0, .05, .05, 0]] },
  14: { n: 'One Bright Moment', d: 'A single bolt splits the ground ahead', sig: 'verdict', t: 1, m: 2.1, charge: .32, shot: .54, roll: 0, two: -.35, last: 1, k: [[.2, -.1, 1.5, .55, -.1, -.04, 0, .03], [.32, 0, 1.57, .74, 0, -.1, -.02, .1], [.46, 0, 1.75, .72, 0, -.14, -.04, .12], [.54, 0, -.12, .78, 0, .36, .3, -.1], [.8, 0, -.14, .76, 0, .36, .3, -.1], [1, 0, 1, .4, 0, 0, 0, 0]] }
};
const COMBO = {}, movesOf = h => COMBO[h.id] || (COMBO[h.id] = SIG[h.id] ? [...MOVES[h.wpn].slice(0, -1), SIG[h.id]] : MOVES[h.wpn]);
// how each weapon is carried: grip, yaw, pitch, roll, which hand
const REST = {
  blade: { g: [-.44, .06, .12], y: -.12, p: -.42, r: 1.57 }, great: { g: [-.3, .34, .3], y: .25, p: 2.45, r: 1.57 }, hammer: { g: [-.3, .32, .3], y: .25, p: 2.4, r: 0 },
  spear: { g: [-.46, .2, .14], y: -.1, p: 1.2, r: 0 }, staff: { g: [-.46, .22, .22], y: -.1, p: 1.42, r: 0 }, bow: { g: [.46, .02, .16], y: .25, p: -.5, r: 0 }, claw: { g: [-.44, .06, .16], y: -.1, p: -.7, r: 0 }
};
const SH_R = new T.Vector3(-.34, .52, 0), SH_L = new T.Vector3(.34, .52, 0), DOWN = new T.Vector3(0, -1, 0), aV = new T.Vector3(), aW = new T.Vector3(), aE = new T.Euler(0, 0, 0, 'YXZ'), aQ = new T.Quaternion(), aM = new T.Matrix4();
const dirOf = (y, p, o) => o.set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p));
// the body's state at moment k of a move
function sampleMove(mv, k, out) {
  const K = mv.k; let i = 0; while (i < K.length - 1 && K[i + 1][0] <= k) i++;
  const A = K[i], B = K[Math.min(i + 1, K.length - 1)], f = B === A || k <= A[0] ? 0 : ss(A[0], B[0], k), v = j => A[j] + (B[j] - A[j]) * f;
  out.yaw = v(1); out.pitch = v(2); out.twist = v(4); out.lean = v(5); out.step = v(6); out.hop = v(7); const r = v(3);
  if (mv.th) { dirOf(out.yaw, out.pitch, aV); out.g.set(-.2, .34, .08).addScaledVector(aV, r); } else { dirOf(out.yaw * (Math.abs(out.yaw) > 3 ? 1 : .8), out.pitch * .7, aV); out.g.set(-.1, .42, .08).addScaledVector(aV, r); }
  if (mv.left) out.g.x += .2; if (mv.both) out.g.x += .1; if (mv.tail) out.g.y -= .34; out.roll = mv.roll; return out;
}
const newPose = () => ({ g: new T.Vector3(), yaw: 0, pitch: 0, roll: 0, twist: 0, lean: 0, step: 0, hop: 0 });
// world position of a point s metres along the weapon
function weaponPoint(st, s, px, py, pz, yaw, o) {
  dirOf(st.yaw, st.pitch, aW); o.copy(st.g).addScaledVector(aW, s); aE.set(st.lean, st.twist, 0, 'XYZ'); o.applyEuler(aE); o.y += .68 + st.hop; o.z += st.step; o.multiplyScalar(st.s || 1);
  const c = Math.cos(yaw), n = Math.sin(yaw), x = o.x * c + o.z * n, z = -o.x * n + o.z * c; return o.set(px + x, py + o.y, pz + z);
}
function aimArm(arm, sh, at) { aV.copy(at).sub(sh); const d = aV.length() || 1; arm.quaternion.setFromUnitVectors(DOWN, aV.multiplyScalar(1 / d)); arm.scale.y = clamp(d / .52, .75, 1.45); }
function setWeapon(r, g, y, p, roll) { r.wpn.position.copy(g); r.wpn.rotation.set(-p, y, roll, 'YXZ'); }
function drawBow(r, d) { // string and arrow follow the drawing hand
  if (!r.str) return; const e = .62, z = -.1, n = z - d, L = Math.hypot(e, d), a = Math.atan2(d, e); r.str[0].position.set(0, e / 2, (z + n) / 2); r.str[0].scale.set(.025, L, .025); r.str[0].rotation.x = a; r.str[1].position.set(0, -e / 2, (z + n) / 2); r.str[1].scale.set(.025, L, .025); r.str[1].rotation.x = -a; r.arrow.visible = d > .04; r.arrow.position.z = n + .5;
}

function makeWeapon(p, h) {
  const g = joint(p, 0, 0, 0), c = EL[h.el].c, w = h.wpn, steel = '#e4ebf0', wood = '#6a4a34', X = {};
  if (w === 'blade') { bx(g, .08, .08, .34, 0, 0, -.04, '#5a4030'); bx(g, .12, .12, .1, 0, 0, -.24, h.trim); bx(g, .38, .1, .09, 0, 0, .16, h.trim); bx(g, .15, .05, 1.1, 0, 0, .74, steel); bx(g, .09, .05, .18, 0, 0, 1.36, steel); bx(g, .04, .07, 1, 0, 0, .7, c, 0, .7); }
  if (w === 'great') { bx(g, .1, .1, .62, 0, 0, -.14, '#4a3830'); bx(g, .17, .17, .14, 0, 0, -.48, h.trim); bx(g, .7, .14, .13, 0, 0, .22, h.trim); bx(g, .36, .08, 1.5, 0, 0, 1.04, steel); bx(g, .26, .08, .26, 0, 0, 1.9, steel); bx(g, .13, .08, .2, 0, 0, 2.1, steel); bx(g, .09, .1, 1.5, 0, 0, 1.05, c, 0, .7); bx(g, .5, .09, .16, 0, 0, .42, '#aab4c0'); }
  if (w === 'hammer') { bx(g, .1, .1, 1.9, 0, 0, .5, wood); bx(g, .14, .14, .12, 0, 0, -.46, h.trim); bx(g, .62, 1, .58, 0, 0, 1.5, '#8a8f9a'); bx(g, .68, .2, .64, 0, .42, 1.5, '#6c7280'); bx(g, .68, .2, .64, 0, -.42, 1.5, '#6c7280'); bx(g, .66, .24, .3, 0, 0, 1.5, c, 0, .6); }
  if (w === 'spear') { bx(g, .075, .075, 2.7, 0, 0, .25, wood); bx(g, .1, .1, .16, 0, 0, -1.1, h.trim); bx(g, .13, .13, .14, 0, 0, 1.46, h.trim); bx(g, .24, .06, .32, 0, 0, 1.68, steel); bx(g, .13, .06, .26, 0, 0, 1.94, steel); bx(g, .06, .08, .46, 0, 0, 1.72, c, 0, .7); bx(g, .05, .3, .14, 0, -.16, 1.4, c); }
  if (w === 'staff') { bx(g, .08, .08, 2.1, 0, 0, .12, wood); X.gem = bx(g, .28, .28, .28, 0, 0, 1.3, c, 0, .9); for (const [x, y] of [[.2, 0], [-.2, 0], [0, .2], [0, -.2]]) bx(g, .07, .07, .4, x, y, 1.2, h.trim); bx(g, .46, .46, .07, 0, 0, 1.02, h.trim); }
  if (w === 'bow') { bx(g, .08, .44, .1, 0, 0, .06, h.trim); bx(g, .07, .36, .08, 0, .36, 0, wood).rotation.x = -.35; bx(g, .07, .36, .08, 0, -.36, 0, wood).rotation.x = .35; bx(g, .07, .12, .07, 0, .57, -.07, c, 0, .7); bx(g, .07, .12, .07, 0, -.57, -.07, c, 0, .7); X.str = [bx(g, .02, .6, .02, 0, .3, -.1, '#f4f0e0'), bx(g, .02, .6, .02, 0, -.3, -.1, '#f4f0e0')]; X.arrow = joint(g, 0, 0, 0); bx(X.arrow, .035, .035, 1, 0, 0, 0, '#e8dcc0'); bx(X.arrow, .09, .09, .14, 0, 0, .54, c, 0, .9); bx(X.arrow, .12, .03, .16, 0, 0, -.44, h.trim); X.arrow.visible = false; }
  g.userData = X; return g;
}
function restPose(r, wpn) { const R = REST[wpn]; aV.set(...R.g); const g = aV.clone(); setWeapon(r, g, R.y, R.p, R.r); aimArm(wpn === 'bow' ? r.armL : r.armR, wpn === 'bow' ? SH_L : SH_R, g); drawBow(r.wpn.userData, 0); }
