// Kitebound: elements, reactions, 24 original heroes, block rigs.
const EL = {
  ember: { n: 'Ember', c: '#ff7a3d' }, tide: { n: 'Tide', c: '#3fb4ee' }, frost: { n: 'Frost', c: '#a6ecff' },
  spark: { n: 'Spark', c: '#c08bff' }, moss: { n: 'Moss', c: '#8bdc4a' }, stone: { n: 'Stone', c: '#f0bd4c' }
};
// what happens when two elements meet on a target
const REACT = {
  'ember+tide': ['Steamburst', 'Heavy hit, staggers'], 'ember+frost': ['Coldsnap', 'Huge single hit'], 'ember+spark': ['Powderkeg', 'Explosion, knocks back'],
  'ember+moss': ['Wildfire', 'Burns over time, spreads'], 'frost+tide': ['Icebound', 'Freezes solid'], 'spark+tide': ['Live Wire', 'Chains to nearby foes'],
  'moss+tide': ['Dewfall', 'Damages and heals you'], 'frost+spark': ['Brittle', 'Target takes 40% more damage'], 'frost+moss': ['Rimeroot', 'Roots in place'], 'moss+spark': ['Seedpop', 'Scatters exploding pods']
};
const reactKey = (a, b) => [a, b].sort().join('+');
const WPN = { // reach used for picking a target; the real hitbox is the weapon itself, see anim.js
  blade: { n: 'Sword', r: 7 }, great: { n: 'Greatsword', r: 7 }, hammer: { n: 'Hammer', r: 7 }, spear: { n: 'Spear', r: 8 },
  bow: { n: 'Bow', r: 30, shot: 42 }, staff: { n: 'Staff', r: 18, shot: 22, el: 1 }, claw: { n: 'Claws and tail', r: 10, el: 1, leap: 5.5 }
};
const SKILL = {
  dash: ['Rushline', 'Streak forward, cutting everything on the way', 6], nova: ['Ringbreak', 'Burst around you', 7], totem: ['Lantern Post', 'Plant a post that pulses for 8s', 11], volley: ['Scattershot', 'Five homing bolts', 7], breath: ['Dragon Breath', 'Breathe a wave of fire that keeps burning', 8],
  leap: ['Skyfall', 'Leap up and slam down', 8], ward: ['Bulwark', 'Damaging pulse and a shield', 11], mend: ['Wellspring', 'Healing ring that also strikes', 13], orbit: ['Whirligig', 'Three blades circle you for 7s', 10]
};
const ULT = {
  storm: ['Hundred Strikes', 'Bolts rain around you for 6s'], beam: ['Long Light', 'A sweeping beam'], quake: ['Groundswell', 'One colossal blast'],
  infuse: ['Second Wind', 'Attacks gain your element, speed and power for 10s'], vortex: ['Undertow', 'Drags foes into a grinding eye'], comet: ['Fallen Star', 'A comet lands on your target'],
  thunder: ['Thunderhead', 'Three rods trap your foes, the sky goes dark, then the whole storm lands at once']
};
// name, epithet, element, weapon, skill, ult, hairstyle, skin, hair, coat, trim, extra
const HEROES = [
  ['Cindra Vale', 'Chimney runner', 'ember', 'blade', 'dash', 'infuse', 'pony', '#e8b48c', '#8c2f2a', '#3a3440', '#ff7a3d', 'scarf'],
  ['Brannoch', 'Retired bellfounder', 'ember', 'hammer', 'leap', 'quake', 'bald', '#b87a54', '#d9d2c4', '#7a3b2a', '#e0a04a', 'beard'],
  ['Sooty Pell', 'Half dragon, all fireworks', 'ember', 'claw', 'breath', 'comet', 'long', '#e8b08a', '#2d2a33', '#a8322c', '#ffc24a', 'dragon'],
  ['Maribel Ash', 'Night-shift baker', 'ember', 'staff', 'totem', 'storm', 'bun', '#8a5a3e', '#3a2320', '#f1e4d0', '#d8503a', 'skirt'],
  ['Nerith', 'Pearl diver', 'tide', 'spear', 'orbit', 'vortex', 'long', '#c98f66', '#1f5f78', '#1f7f9c', '#f3ead2', 'skirt'],
  ['Captain Dov', 'Ferry with no river', 'tide', 'great', 'ward', 'quake', 'hat', '#e0a883', '#6b6f78', '#28406e', '#e8c04a', 'beard'],
  ['Wrenna Shoal', 'Reads the weather', 'tide', 'bow', 'mend', 'storm', 'twin', '#f2cfae', '#7ec7d8', '#e6eef0', '#2f8fc0', 'cape'],
  ['Old Murk', 'Pond philosopher', 'tide', 'staff', 'nova', 'beam', 'hood', '#9c6b4c', '#cfd8d4', '#3c5a58', '#7ec7d8', 'beard'],
  ['Ysmay', 'Glassblower in exile', 'frost', 'blade', 'nova', 'storm', 'long', '#f6ddc8', '#e8f2fa', '#5a6fa8', '#d8f2ff', 'cape'],
  ['Halvar Pike', 'Snowline courier', 'frost', 'spear', 'dash', 'infuse', 'short', '#e2b08c', '#c8a060', '#3f5878', '#f0f4f8', 'scarf'],
  ['Pip Flurry', 'Undefeated at snowballs', 'frost', 'bow', 'volley', 'comet', 'hood', '#8a5a3e', '#2a2020', '#8fd0e8', '#ffffff', 'scarf'],
  ['Agna Drift', 'Carves the ice doors', 'frost', 'great', 'ward', 'vortex', 'braid', '#eec0a0', '#d8784a', '#6f86a0', '#c8ecff', 'pads'],
  ['Jolt Okoro', 'Lamp district champion', 'spark', 'blade', 'dash', 'storm', 'spiky', '#6b432f', '#2a2030', '#5a3a9c', '#ffe04a', 'scarf'],
  ['Tamsin Wick', 'Lightning-rod mender', 'spark', 'spear', 'leap', 'beam', 'bun', '#f0c4a0', '#a8502f', '#4a4560', '#c08bff', 'goggles'],
  ['Zuri Filament', 'Keeps a storm in a lamp', 'spark', 'staff', 'orbit', 'thunder', 'crown', '#7a4c34', '#4a2a20', '#1f3a4c', '#e8b23a', 'storm'],
  ['Bexley', 'Professional eavesdropper', 'spark', 'bow', 'totem', 'infuse', 'hat', '#e6b896', '#3a3a48', '#6a3f78', '#ffd25a', 'cape'],
  ['Fennimore', 'Talks to turnips', 'moss', 'staff', 'mend', 'vortex', 'hat', '#d8a078', '#c8803a', '#5a7a3a', '#f0d080', 'scarf'],
  ['Thistle', 'Hedge duellist', 'moss', 'spear', 'nova', 'infuse', 'pony', '#c48a60', '#b04a8c', '#3f6a48', '#d88ac0', 'cape'],
  ['Oakley Burr', 'Moves the old trees', 'moss', 'hammer', 'leap', 'quake', 'short', '#7c4e36', '#3f5a2a', '#6b4a30', '#8bdc4a', 'pads'],
  ['Lio Sorrel', 'Orchard thief, reformed', 'moss', 'blade', 'orbit', 'comet', 'spiky', '#f0c090', '#e0b03a', '#8a9c3a', '#e85a4a', 'scarf'],
  ['Garnet Holm', 'Quarry foreman', 'stone', 'hammer', 'ward', 'quake', 'bun', '#8a5638', '#7a1f30', '#8c5a3a', '#f0bd4c', 'pads'],
  ['Tessera', 'Lays floors no one sees', 'stone', 'blade', 'totem', 'beam', 'long', '#f2d0b0', '#4a4a52', '#c8b89a', '#3f8f8a', 'skirt'],
  ['Cobb', 'Wall walker', 'stone', 'great', 'leap', 'storm', 'bald', '#a0683f', '#5a4030', '#5f6470', '#e0903a', 'beard'],
  ['Marl', 'Listens to gravel', 'stone', 'staff', 'nova', 'comet', 'hood', '#e8bc98', '#f0e0b0', '#a07840', '#fff0c8', 'cape']
].map((a, id) => ({ id, name: a[0], sub: a[1], el: a[2], wpn: a[3], skill: a[4], ult: a[5], hair: a[6], skin: a[7], hc: a[8], coat: a[9], trim: a[10], extra: a[11] }));

const ELOOK = { // palette, particle motion: [speed, lift, gravity, life, size]
  ember: { p: ['#ffe27a', '#ff9a34', '#e8451c', '#7a1f14'], m: [.7, 1.3, -5, 1, 1.1] }, tide: { p: ['#eafcff', '#6fd2f7', '#2f97e0', '#1c5cae'], m: [1.1, 1.5, 18, 1, .85] },
  frost: { p: ['#ffffff', '#d2f4ff', '#8fd0f2', '#5a9fd6'], m: [1, .7, 7, 1.2, .9] }, spark: { p: ['#fffbd0', '#e0b8ff', '#a866ff', '#5b2fd0'], m: [1.9, 1, 0, .45, .7] },
  moss: { p: ['#d9f08c', '#86d043', '#4a8a2c', '#7a5230'], m: [.75, 1.1, 2.5, 1.7, 1] }, stone: { p: ['#f2d38c', '#c08f4c', '#8a6a4a', '#5d4c42'], m: [.9, 1.5, 24, 1.1, 1.55] } };
const elOf = {}; for (const k in EL) elOf[EL[k].c] = k;
const elTex = {}, elTexOf = e => elTex[e] || (elTex[e] = pixelTex(8, (x, y) => { const P = ELOOK[e].p, n = hash(x, y, e.length * 7 + e.charCodeAt(0)); // each pattern suggests its material
  return e === 'ember' ? P[Math.min(3, Math.floor(y / 2.4 + n * 1.6))] : e === 'tide' ? P[(y + (x >> 1) + (n > .7 ? 1 : 0)) % 3] : e === 'frost' ? P[(x + y) % 5 === 0 ? 0 : n > .6 ? 1 : 2] : e === 'spark' ? P[Math.abs((x * 2 + (y & 2 ? 3 : 0)) % 8 - y) < 2 ? 0 : n > .5 ? 2 : 3] : e === 'moss' ? P[n > .8 ? 0 : n > .45 ? 1 : n > .15 ? 2 : 3] : P[(y + (hash(x >> 1, 4) * 3 | 0)) % 4 === 0 ? 3 : n > .86 ? 0 : n > .4 ? 1 : 2]; }));
const elMat = (e, o) => new T.MeshBasicMaterial({ map: elTexOf(e), ...o });
let roughTex; const rough = () => roughTex || (roughTex = pixelTex(8, (x, y) => { const v = 176 + Math.floor(hash(x, y, 33) * 5) * 19; return `rgb(${v},${v},${v})`; }));
const matCache = {};
const mat = (c, own, glow) => { const M = own || matCache, k = c + (glow || ''); return M[k] || (M[k] = (glow && elOf[c] ? new T.MeshLambertMaterial({ map: elTexOf(elOf[c]), emissive: '#ffffff', emissiveMap: elTexOf(elOf[c]), emissiveIntensity: glow * .8 }) : new T.MeshLambertMaterial({ color: C(c).multiplyScalar(1.12), map: rough(), emissive: glow ? c : '#000000', emissiveIntensity: glow || 0 }))); };
function bx(p, w, h, d, x, y, z, c, own, glow) { const m = new T.Mesh(boxGeo, mat(c, own, glow)); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; }
const joint = (p, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };
const shade = (c, k) => '#' + C(c).multiplyScalar(k).getHexString();

// A chunky little person, about 1.75 tall, facing +z
function makeHero(h) {
  const root = new T.Group(), hip = joint(root, 0, .68, 0), j = { root, hip }, dk = shade(h.coat, .62);
  bx(hip, .5, .56, .3, 0, .3, 0, h.coat); bx(hip, .52, .1, .32, 0, .08, 0, h.trim); bx(hip, .16, .5, .02, 0, .32, .155, shade(h.trim, .85)); bx(hip, .12, .12, .04, 0, .5, .17, EL[h.el].c, 0, .8);
  const hd = j.head = joint(hip, 0, .6, 0); bx(hd, .5, .48, .46, 0, .26, 0, h.skin);
  for (const s of [-1, 1]) { bx(hd, .1, .13, .02, s * .12, .23, .232, '#ffffff'); bx(hd, .07, .11, .02, s * .11, .225, .24, shade(EL[h.el].c, .45)); bx(hd, .12, .03, .02, s * .12, .33, .238, shade(h.hc, .6)); }
  bx(hd, .08, .025, .02, 0, .1, .235, shade(h.skin, .6));
  const H = (...a) => bx(hd, ...a, h.hc), hs = h.hair;
  if (hs !== 'bald') { H(.56, .16, .52, 0, .5, -.01); H(.56, .4, .14, 0, .34, -.22); H(.06, .28, .4, -.27, .38, -.03); H(.06, .28, .4, .27, .38, -.03); H(.22, .12, .06, -.14, .42, .24); H(.16, .09, .06, .12, .43, .24); }
  if (hs === 'long') { H(.54, .8, .12, 0, .0, -.26); H(.1, .5, .12, -.27, .05, .08); H(.1, .5, .12, .27, .05, .08); }
  if (hs === 'pony') { H(.18, .16, .16, 0, .5, -.34); j.tail = joint(hd, 0, .5, -.4); bx(j.tail, .16, .75, .14, 0, -.32, -.04, h.hc); }
  if (hs === 'twin') for (const s of [-1, 1]) { H(.14, .14, .14, s * .34, .46, -.08); H(.16, .7, .16, s * .4, .08, -.1); }
  if (hs === 'bun') { H(.28, .26, .26, 0, .68, -.1); bx(hd, .3, .05, .28, 0, .58, -.1, h.trim); }
  if (hs === 'spiky') for (const [x, y, z, r] of [[-.16, .62, .08, .4], [.08, .66, .02, -.2], [.2, .6, -.1, -.6], [-.1, .62, -.18, .3]]) H(.17, .26, .17, x, y, z).rotation.z = r;
  if (hs === 'braid') { H(.14, .6, .12, .2, 0, -.26); bx(hd, .18, .07, .16, .2, -.26, -.26, h.trim); H(.5, .09, .08, 0, .5, .22); }
  if (hs === 'hat') { bx(hd, .95, .07, .95, 0, .58, 0, h.trim); bx(hd, .5, .26, .5, 0, .72, 0, shade(h.trim, .85)); bx(hd, .53, .08, .53, 0, .64, 0, dk); }
  if (hs === 'hood') { bx(hd, .6, .2, .58, 0, .54, -.02, dk); bx(hd, .62, .6, .16, 0, .26, -.24, dk); bx(hd, .09, .55, .46, -.3, .28, -.04, dk); bx(hd, .09, .55, .46, .3, .28, -.04, dk); }
  if (hs === 'crown') { H(.66, .42, .56, 0, .7, -.12); H(.5, .16, .42, 0, .96, -.12); H(.16, .36, .42, -.36, .7, -.12); H(.16, .36, .42, .36, .7, -.12); H(.58, .34, .12, 0, .72, -.42); bx(hd, .12, .4, .05, .17, .74, .165, '#f6ecd0'); bx(hd, .6, .09, .56, 0, .5, 0, h.trim); for (const s of [-1, 1]) { const q = bx(hd, .06, .4, .06, s * .3, .68, .2, h.trim); q.rotation.z = -s * .3; } bx(hd, .14, .14, .07, 0, .52, .27, '#fff6c8', 0, .8); } // big rounded puff, brass band with two rods and a small lamp
  const X = h.extra;
  if (X === 'storm') { // long panelled coat and a lantern collar
    for (const s of [-1, 1]) { const q = bx(hip, .24, .62, .07, s * .2, -.24, -.17, h.coat); q.rotation.x = .12; bx(hip, .26, .06, .08, s * .2, -.53, -.21, h.trim); const c = bx(hip, .2, .26, .34, s * .27, .62, -.04, h.trim); c.rotation.z = -s * .35; }
    j.cape = joint(hip, 0, .5, -.19); bx(j.cape, .34, .95, .05, 0, -.46, -.02, '#f4f1e6'); bx(j.cape, .36, .08, .06, 0, -.92, -.02, h.trim); }
  if (X === 'dragon') { // horns, wings and a tail, and the test goggles pushed up out of the way
    const horn = '#f0dcb0', sc = shade(h.coat, .8), fire = '#ff9a34';
    for (const s of [-1, 1]) { const a = joint(hd, s * .2, .56, .02); a.rotation.set(-.55, 0, -s * .4); bx(a, .13, .26, .13, 0, .1, 0, horn); const b = joint(a, 0, .22, 0); b.rotation.x = -.5; bx(b, .09, .26, .09, 0, .1, 0, shade(horn, .85)); bx(hd, .05, .1, .12, s * .26, .2, .12, sc); bx(hd, .05, .07, .09, s * .26, .1, .06, fire); bx(hd, .1, .5, .13, s * .27, -.2, .08, fire); }
    bx(hd, .54, .16, .13, 0, -.4, -.26, fire); bx(hd, .57, .06, .5, 0, .45, .02, '#3a3030'); for (const s of [-1, 1]) bx(hd, .16, .12, .07, s * .13, .46, .28, h.trim, 0, .3);
    for (let i = 0; i < 3; i++) bx(hip, .34 - i * .05, .09, .05, 0, .46 - i * .12, .16, i % 2 ? '#f7cf86' : h.trim); // belly plates
    j.wings = [-1, 1].map(s => { const w = joint(hip, s * .12, .42, -.18); bx(w, .72, .09, .09, s * .36, .1, 0, sc); const e = joint(w, s * .7, .1, 0); bx(e, .62, .07, .07, s * .3, 0, 0, sc); bx(e, .09, .2, .09, 0, .12, 0, horn); for (let i = 0; i < 3; i++) { bx(w, .23, .62 - i * .06, .035, s * (.13 + i * .23), -.24 + i * .03, 0, i % 2 ? '#e8582c' : '#f07a34'); bx(e, .2, .52 - i * .13, .035, s * (.1 + i * .2), -.27 + i * .06, 0, i % 2 ? '#f07a34' : '#e8582c'); } w.userData = { s, e }; return w; });
    let t = joint(hip, 0, .02, -.16); j.dtail = [t]; for (let i = 0; i < 4; i++) { const w = .24 - i * .045; bx(t, w, w, .34, 0, 0, -.15, i % 2 ? h.coat : sc); bx(t, .06, .1, .12, 0, w / 2 + .03, -.15, h.trim); if (i < 3) { t = joint(t, 0, 0, -.29); j.dtail.push(t); } } bx(t, .3, .05, .22, 0, 0, -.4, fire, 0, .5); }
  if (X === 'beard') { H(.4, .24, .1, 0, .02, .24); H(.24, .16, .1, 0, -.14, .24); }
  if (X === 'goggles') { bx(hd, .57, .07, .5, 0, .47, .02, '#3a3030'); for (const s of [-1, 1]) bx(hd, .17, .14, .07, s * .13, .48, .28, h.trim, 0, .3); }
  if (X === 'scarf') { bx(hip, .42, .14, .4, 0, .58, 0, h.trim); j.cape = joint(hip, .1, .56, -.2); bx(j.cape, .14, .55, .06, 0, -.25, 0, h.trim); }
  if (X === 'cape') { j.cape = joint(hip, 0, .58, -.17); bx(j.cape, .6, .95, .05, 0, -.47, -.02, h.trim); bx(hip, .56, .1, .36, 0, .55, 0, h.trim); }
  if (X === 'skirt') { bx(hip, .6, .2, .42, 0, -.04, 0, h.coat); bx(hip, .68, .14, .5, 0, -.18, 0, h.trim); }
  const E = h.el, ec = ELOOK[E].p;
  if (h.name) { // the elder keeper is nobody's element
    if (E === 'ember') { for (let i = 0; i < 4; i++) bx(hip, .535, .045, .335, 0, .14 + i * .05, 0, [ec[0], '#2f8f8a', ec[2], '#f4e6c8'][i]); bx(hip, .12, .34, .04, -.2, -.08, .17, ec[2]); bx(hip, .12, .06, .045, -.2, -.24, .17, ec[0]); } // woven sash
    if (E === 'tide') { bx(hip, .56, .12, .36, 0, .54, 0, '#f2f6f8'); bx(hip, .4, .26, .05, 0, .44, -.17, '#f2f6f8'); bx(hip, .4, .04, .06, 0, .36, -.17, ec[3]); bx(hip, .12, .2, .06, 0, .42, .17, ec[2]); for (let i = 0; i < 3; i++) bx(hip, .51, .035, .31, 0, .16 + i * .09, 0, i % 2 ? ec[2] : '#f2f6f8'); } // sailor collar and stripes
    if (E === 'frost') { bx(hip, .64, .17, .46, 0, .55, 0, '#f4f0e8'); bx(hip, .56, .12, .37, 0, .02, 0, '#f4f0e8'); bx(hip, .1, .42, .03, 0, .3, .16, '#f4f0e8'); } // fur trim
    if (E === 'spark') { for (let i = 0; i < 4; i++) bx(hip, .54, .07, .34, 0, .12 + i * .115, 0, i % 2 ? '#2c2440' : ec[2]); bx(hip, .56, .06, .36, 0, .06, 0, ec[0]); if (h.hair !== 'hat') { bx(hd, .575, .07, .535, 0, .41, 0, '#f6f1e4'); bx(hd, .08, .06, .02, 0, .41, .272, ec[3]); for (const s of [-1, 1]) bx(hd, .07, .3, .03, s * .06, .28, -.3, '#f6f1e4').rotation.z = s * .25; } } // laced plates and headband
    if (E === 'moss') { for (const s of [-1, 1]) { const q = bx(hd, .3, .1, .07, s * .36, .29, -.02, h.skin); q.rotation.z = s * .45; const q2 = bx(hd, .12, .07, .05, s * .51, .37, -.02, h.skin); q2.rotation.z = s * .6; } for (let i = 0; i < 5; i++) bx(hip, .17, .16, .04, -.2 + i * .1, .0 - (i % 2) * .05, .17, ec[1 + i % 2]).rotation.z = .5; bx(hd, .14, .07, .1, .2, .52, .2, ec[1]).rotation.z = .5; } // long ears and leaves
    if (E === 'stone') { if (h.extra === 'beard' || h.id === 23) { H(.52, .3, .16, 0, .0, .24); H(.4, .22, .14, 0, -.22, .25); H(.2, .16, .12, 0, -.38, .25); bx(hd, .24, .06, .15, 0, -.3, .25, ec[0]); } else for (const s of [-1, 1]) { H(.13, .55, .13, s * .27, -.1, .14); bx(hd, .16, .07, .16, s * .27, -.3, .14, ec[0]); } bx(hip, .62, .5, .38, 0, .28, 0, h.coat); bx(hip, .65, .13, .41, 0, .1, 0, '#5a3c2a'); bx(hip, .2, .17, .05, 0, .1, .21, ec[0]); root.scale.setScalar(.86); } // short, broad and braided
  }
  for (const [s, k] of [[-1, 'armR'], [1, 'armL']]) { const a = j[k] = joint(hip, s * .34, .52, 0); bx(a, .17, .32, .2, 0, -.12, 0, h.coat); bx(a, .15, .24, .17, 0, -.4, 0, h.skin); bx(a, .19, .07, .21, 0, -.27, 0, h.trim); if (X === 'pads') bx(a, .3, .18, .32, s * .04, .06, 0, h.trim); if (h.name && E === 'spark') for (let i = 0; i < 3; i++) bx(a, .25, .09, .3, s * .06, .04 - i * .1, 0, i % 2 ? '#2c2440' : ec[2]); if (h.name && E === 'frost') bx(a, .23, .1, .25, 0, -.28, 0, '#f4f0e8'); }
  for (const [s, k] of [[-1, 'legR'], [1, 'legL']]) { const l = j[k] = joint(hip, s * .13, .02, 0); bx(l, .2, .4, .23, 0, -.2, 0, dk); bx(l, .22, .3, .27, 0, -.54, .02, shade(h.coat, .4)); }
  if (h.wpn === 'claw') for (const a of [j.armR, j.armL]) { bx(a, .23, .26, .26, 0, -.42, 0, shade(h.coat, .8)); bx(a, .26, .08, .29, 0, -.3, 0, h.trim); for (let i = -1; i < 2; i++) { bx(a, .07, .2, .08, i * .085, -.62, .03, '#f0dcb0'); bx(a, .05, .16, .06, i * .085, -.77, .05, '#ff9a34', 0, .7); } }
  j.wpn = makeWeapon(hip, h); restPose(j, h.wpn);
  const k = j.kite = joint(root, 0, 2.15, -.1), kc = EL[h.el].c; k.visible = false; // diamond paper kite
  for (const s of [-1, 1]) { const w = bx(k, 1.5, .05, 1, s * .78, .02, 0, kc); w.rotation.z = -s * .22; const w2 = bx(k, .9, .05, .5, s * .5, .1, -.7, h.trim); w2.rotation.z = -s * .2; bx(k, .04, .9, .04, s * .3, -.42, .1, '#f4efe0').rotation.z = s * .12; }
  bx(k, .08, .08, 2, 0, .2, -.15, '#6a4a34'); for (let i = 0; i < 4; i++) bx(k, .24, .04, .16, i % 2 ? .08 : -.08, .1 - i * .05, -1.3 - i * .34, i % 2 ? kc : h.trim);
  return j;
}

// ---- foes. All built from blocks; each keeps its own materials so it can flash when hit
const FOE = {
  bobbin: { n: 'Bobbin', hp: 9, dmg: .8, spd: 4.2, r: .7, reach: 1.7, wind: .5, rest: 1.1, xp: 14, h: 1 }, wickling: { n: 'Wickling', hp: 8, dmg: .8, spd: 4, r: .5, reach: 15, wind: .7, rest: 1.7, xp: 18, h: 1.4, ranged: 1 },
  mauler: { n: 'Root Mauler', hp: 24, dmg: 1.6, spd: 3.6, r: 1, reach: 3, wind: .85, rest: 1.3, xp: 40, h: 2.6 }, bulwark: { n: 'Shellback', hp: 26, dmg: 1.4, spd: 2.8, r: 1.1, reach: 3.2, wind: .9, rest: 1.5, xp: 60, h: 2, ward: 12 }
};
function makeFoe(type, el) {
  const own = {}, root = new T.Group(), j = { root, own }, c = EL[el].c, b = (p, ...a) => bx(p, ...a.slice(0, 7), own, a[7]);
  const body = j.body = joint(root, 0, 0, 0);
  if (type === 'bobbin') { // a wound spool of element with a needle horn
    b(body, 1, .16, 1, 0, .1, 0, '#6a4a3a'); b(body, .8, .6, .8, 0, .45, 0, c, .25); b(body, .86, .08, .86, 0, .35, 0, shade(c, .6)); b(body, .86, .08, .86, 0, .58, 0, shade(c, .6)); b(body, 1, .16, 1, 0, .84, 0, '#7a5844'); b(body, .08, .5, .08, 0, 1.1, 0, '#d8dde4');
    for (const s of [-1, 1]) b(body, .14, .2, .05, s * .2, .5, .42, '#241c22');
  } else if (type === 'wickling') { // candle creature
    b(body, .6, .9, .6, 0, .6, 0, '#efe2c4'); b(body, .7, .16, .7, 0, 1.05, 0, '#fff5dc'); b(body, .14, .3, .08, .28, .8, .28, '#fff5dc'); j.flame = b(body, .26, .4, .26, 0, 1.4, 0, c, .9); for (const s of [-1, 1]) { b(body, .12, .16, .05, s * .15, .75, .31, '#2a2028'); b(body, .18, .18, .24, s * .17, .1, .04, '#8a6a4a'); }
    j.armR = joint(body, -.38, .8, 0); b(j.armR, .12, .4, .12, 0, -.16, 0, '#e0d0ac');
  } else if (type === 'mauler') { // walking stump
    b(body, 1.3, 1.3, 1, 0, 1.35, 0, '#6a4c38'); b(body, 1.36, .24, 1.06, 0, 1.95, 0, '#86a04a'); b(body, .9, .5, .7, 0, 2.2, .1, '#7a5a42'); b(body, .5, .14, .06, 0, 2.2, .48, c, .9); b(body, .3, .5, .3, .5, 2.4, -.2, '#5a4030'); b(body, .24, .7, .24, -.4, 2.5, -.2, '#5a4030'); b(body, .3, .24, .05, 0, 1.4, .52, c, .5);
    for (const [s, k] of [[-1, 'armR'], [1, 'armL']]) { const a = j[k] = joint(body, s * .85, 1.8, 0); b(a, .36, 1, .4, 0, -.45, 0, '#5f4432'); b(a, .6, .6, .6, 0, -1.1, 0, '#7a5a42'); } for (const s of [-1, 1]) b(body, .44, .7, .5, s * .38, .35, 0, '#4f3a2c');
  } else { // shellback
    b(body, 1.9, .9, 2, 0, 1, -.1, '#5a5f70'); b(body, 1.4, .5, 1.5, 0, 1.6, -.15, '#6c7284'); b(body, .6, .4, .6, 0, 1.95, -.2, c, .7); for (const [x, z] of [[-.7, .5], [.7, .5], [-.7, -.7], [.7, -.7]]) { b(body, .4, .6, .4, x, .3, z, '#9a8a6a'); b(body, .34, .3, .34, x, 1.5, z, c, .4); } const h = j.head = joint(body, 0, .9, 1); b(h, .7, .6, .7, 0, 0, .2, '#b5a27a'); for (const s of [-1, 1]) b(h, .12, .14, .05, s * .2, .1, .56, '#241c22'); b(h, .5, .2, .2, 0, -.2, .55, '#d8c89a');
  }
  return j;
}
// The boss: a living ship's anchor that pins the island to the seabed
function makeBoss() {
  const own = {}, root = new T.Group(), j = { root, own }, b = (p, ...a) => bx(p, ...a.slice(0, 7), own, a[7]), g = j.body = joint(root, 0, 0, 0), m = '#4a5468', l = '#626e86', r = '#9a5a3c';
  b(g, 1.1, 6, 1.1, 0, 4, 0, m); b(g, 1.3, .5, 1.3, 0, 2.4, 0, r); b(g, 4.4, .7, .8, 0, 6.2, 0, l); for (const s of [-1, 1]) { b(g, .9, .9, 1, s * 2.3, 6.2, 0, r); const f = joint(g, s * .5, 1.2, 0); f.rotation.z = s * .5; b(f, 2.4, 1, 1.1, s * 1.2, 0, 0, l); b(f, .9, 1.8, 1, s * 2.5, .7, 0, m); b(f, .6, 1, .7, s * 2.5, 1.9, 0, '#aab6c8'); }
  for (const [x, y, w, h] of [[0, 8.6, 1.9, .45], [0, 7.2, 1.9, .45], [-.95, 7.9, .45, 1.8], [.95, 7.9, .45, 1.8]]) b(g, w, h, .6, x, y, 0, l);
  j.core = b(g, 1.3, 1.3, 1.5, 0, 4.4, 0, '#ff5a6a', .9); b(g, .9, .3, .3, 0, 5.3, .55, '#ffe08a', 1);
  j.orb = joint(root, 0, 3.6, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; b(j.orb, .9, .7, .5, Math.cos(a) * 4, Math.sin(a * 2) * .6, Math.sin(a) * 4, i % 2 ? '#8a94a8' : r).rotation.y = -a; }
  return j;
}
