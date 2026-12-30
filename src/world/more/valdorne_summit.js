// The Last Hut: on the highest summit of the country, 2125 metres up. A terrace laid of stones, a hut of logs tied to the rock with cables,
// a horn eleven metres long, a telescope for everything else in this list, a star of lamps that is seen from the town, and in the hut five small beds.
import { atan2, hypot } from '../../core/exact.js';
import { rng } from '../../core/util.js';
import { KIND } from '../../game/fx.js';
import { Spot, steps } from './valdorne_kit.js';
import { boulder } from './valdorne_blob.js';
import { AT } from './valdorne_at.js';
import * as F from './valdorne_fine.js';
import * as Q from './valdorne_parts.js';
import * as P from './valdorne_pens.js';
import { TAU, ball, disc, hoop, tube, turned, sin, cos, lerp } from './valdorne_shapes.js';
import { marmot, placed } from './valdorne_animals.js';
import { guide, notice } from './valdorne_guide.js';
const { put } = Q, HUT = [0, -4.6], W = 8.4, D = 6, H = 2.7, RISE = 2.7, DOOR = [1.4, 1.2, 2.12];
// the edge of the terrace: sixteen corners, no two sides alike
const RIM = Array.from({ length: 16 }, (_, i) => { const a = (i + .5) / 16 * TAU, r = 11.5 + .32 * sin(i * 2.4 + 1); return [cos(a) * r, sin(a) * r]; });
const edge = a => { const k = Math.floor(((a / TAU * 16 - .5) % 16 + 16) % 16), p = RIM[k], q = RIM[(k + 1) % 16], c = cos(a), s = sin(a); return (p[0] * q[1] - p[1] * q[0]) / (c * (q[1] - p[1]) - s * (q[0] - p[0])); };

// ---- the terrace: rock below, laid stones above, a parapet with a coping, slabs in trodden snow
function terrace(b, R, full) {
  const n = full ? 72 : 24, m = full ? 14 : 5; F.skin(b, n, m, (u, v) => {
    const a = -u * TAU, y = -13 * (1 - v) ** 1.3 + (v === 1 ? .42 : 0), d = Math.max(0, -y), crag = F.smooth(1.6, 4.5, d), k = F.rough(cos(a) * 3 + 7, y * .32, sin(a) * 3), r = edge(a) + d * .16 + (k - .5) * lerp(.1, 3.2, crag); return [cos(a) * r, y, sin(a) * r];
  }, { round: 1, pen: (u, v) => { const d = 13 * (1 - v) ** 1.3; d > 2.4 + 2 * F.noise(cos(u * TAU) * 4, d, sin(u * TAU) * 4) ? P.granite(b, 0x8d8a84) : P.masonry(b, 0xa9a294); } });
  P.snowy(b, 0xe9eff5); disc(b, 0, -.045, 0, 11.2, full ? 32 : 16);
  P.masonry(b, 0xa9a294); F.skin(b, full ? 64 : 16, 1, (u, v) => { const a = u * TAU, r = edge(a) - .44; return [cos(a) * r, v * .43 - .04, sin(a) * r]; }, { round: 1 });
  if (!full) { P.snowy(b); F.skin(b, 32, 1, (u, v) => { const a = u * TAU, r = edge(a) + (v - 1) * .5 + .04; return [cos(a) * r, .55, sin(a) * r]; }, { round: 1 }); return; }
  for (let i = 0; i < 16; i++) {
    const p = RIM[i], q = RIM[(i + 1) % 16], L = hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], s = [-d[1], d[0]];
    for (let u = 0; u < L - .1;) { const l = .62 + R() * .5, z = Math.min(L, u + l), t = (u + z) / 2, w = .24 + R() * .04; P.granite(b, F.vary(0xa29c90, R, .13)); F.block(b, [p[0] + d[0] * t + s[0] * .2, .49 + (R() - .5) * .02, p[1] + d[1] * t + s[1] * .2], [d[0] * ((z - u) / 2 - .008), (R() - .5) * .02, d[1] * ((z - u) / 2 - .008)], [0, .07, 0], [s[0] * w, 0, s[1] * w], .022, 'y'); u = z; }
    if (R() < .72) { P.snowy(b); const a = R() * .2, c = 1 - R() * .2, A = [p[0] + d[0] * L * a + s[0] * -.02, .555, p[1] + d[1] * L * a + s[1] * -.02]; F.snow(b, A, [d[0] * L * (c - a), 0, d[1] * L * (c - a)], [s[0] * .4, 0, s[1] * .4], .13 + R() * .08, R, { n: 10, m: 6, over: .03 }); }
  }
  F.slabs(b, -11.6, -11.6, 11.6, 11.6, 0, R, { pen: () => P.granite(b, F.vary(0x9d988d, R, .12)), size: 1.2, inside: (x, z) => { const r = hypot(x, z), a = atan2(z, x); return r < edge(a) - 1.1 - F.noise(x * .7, z * .7, 4) * 2.4 && !(Math.abs(x) < W / 2 - .3 && Math.abs(z - HUT[1]) < D / 2 - .3); } });
  // snow blown against the parapet and the hut
  P.snowy(b); F.skin(b, 72, 5, (u, v) => { const a = u * TAU, x = cos(a), z = sin(a), k = F.noise(x * 3 + 2, z * 3, 5), r = lerp(8.4 + k * 1.2, edge(a) - .43, v); return [x * r, -.05 + (.12 + .5 * k) * v ** 2.1, z * r]; }, { round: 1 });
  for (const [x, z, l, w, h] of [[-4.75, HUT[1] - .4, 1.1, 5.4, .7], [4.6, HUT[1] - .6, 1, 5, .5], [0, HUT[1] - D / 2 - .5, 8.8, 1.3, 1]]) F.skin(b, 14, 10, (u, v) => { const X = lerp(-1, 1, u), Z = lerp(1, -1, v), k = Math.max(0, 1 - X * X) ** .6 * Math.max(0, 1 - Z * Z) ** .6; return [x + X * l * .62, -.05 + h * k * (.6 + .6 * F.noise(x + X * 2, Z * 2, 8)), z + Z * w * .62]; });
  // small tracks: four toes and a heel, from the steps to the door
  const walk = F.curve([[8.3, 6.6], [5.4, 4.2], [2.6, 2.4], [1.5, .4], [1.4, -1.2]], 9); b.s(0xa9bccd, .9); walk.forEach(([x, z], i) => { if (i % 2 && i < walk.length - 1) return; const n = walk[Math.min(i + 1, walk.length - 1)], a = atan2(n[0] - x, n[1] - z), s = i % 4 ? .07 : -.07; put(b, x + cos(a) * s, .014, z - sin(a) * s, a, () => { disc(b, 0, 0, 0, .026, 7); for (let k = 0; k < 4; k++) disc(b, (k - 1.5) * .02, 0, .04 - Math.abs(k - 1.5) * .006, .009, 5); }); });
}
// boulders that the summit is made of, with snow on their heads. g: the measured ground; each is sunk in so far that no side of it hangs in the air
function rocks(b, g, full, from = 0, to = 17) {
  for (let i = from; i < to; i++) {
    const q = rng(900 + i), a = i / 17 * TAU + q() * .2, r = 13.6 + q() * 3.6, s = 1.5 + q() * 2, c = F.vary(0x8d8a83, q, .12), x = cos(a) * r, z = sin(a) * r, l = [s * (1 + q() * .4), s * (.75 + q() * .5), s * (.8 + q() * .3)];
    let y = 1e9; for (let k = 0; k < 8; k++) { const t = k / 8 * TAU; y = Math.min(y, g(x + cos(t) * l[0] * .8, z + sin(t) * l[0] * .8)); }
    boulder(b, [x, y + l[1] * .3, z], l, 40 + i, { turn: a, cell: s * (full ? .17 : .42), snow: .2 + q() * .16, stone: () => P.granite(b, c), white: () => P.snowy(b) });
  }
}

// ---- the hut
const atHut = f => (b, R) => put(b, HUT[0], 0, HUT[1], 0, () => f(b, R)), hut = [
  atHut((b, R) => {
    P.masonry(b, 0x9d978a); b.box(-W / 2 - .02, -.1, -D / 2 - .02, W / 2 + .02, .12, D / 2 + .02, 'b');
    Q.loghouse(b, W, D, H, R, { k: RISE / (D / 2), holes: [['f', DOOR[0], 0, DOOR[1], DOOR[2]], ['f', -1.9, .95, 1.1, 1.05], ['l', 0, .95, 1.1, 1.05], ['r', .3, .95, 1.1, 1.05], ['b', 1.6, 1.05, .9, .85]] });
  }), atHut((b, R) => Q.roofing(b, W, D, H, RISE, R, { over: .8, top: ['shake', 'snow'] })), atHut((b, R) => {
    const win = { deep: .1, shut: 0xb0362c, white: 1, open: 1 }; put(b, -1.9, .985, D / 2 + .01, 0, () => Q.casement(b, 1.03, .98, R, win)); put(b, W / 2 + .01, .985, -.3, TAU / 4, () => Q.casement(b, 1.03, .98, R, win)); put(b, -W / 2 - .01, .985, 0, -TAU / 4, () => Q.casement(b, 1.03, .98, R, win)); put(b, -1.6, 1.085, -D / 2 - .01, Math.PI, () => Q.casement(b, .83, .78, R, win));
    put(b, DOOR[0], .03, D / 2 + .02, 0, () => Q.plankdoor(b, DOOR[1] - .06, DOOR[2] - .06, R, { open: 1.95, col: 0x8a6a48 })); P.granite(b, 0xa29c90); F.bev(b, DOOR[0] - .9, -.05, D / 2 + .02, DOOR[0] + .9, .1, D / 2 + .62, .03, 'y');
    put(b, -2.55, H + .55, -1.05, 0, () => Q.chimney(b, .78, .68, 3.05, R));
    put(b, DOOR[0] + 1.02, 2.05, D / 2 + .32, 0, () => { P.iron(b); b.bar([0, .02, -.3], [0, .02, .02], .022); b.bar([0, -.2, -.28], [0, 0, -.06], .014); Q.lantern(b, { k: .9 }); });
    // cables over the roof, made fast to the rock
    for (const s of [1, -1]) { const x = s * 3.1, l = [[x, -.02, 5.4], [x, H - .62, D / 2 + .86], [x, H + RISE + .3, 0], [x, H - .5, -D / 2 - .9], [x, -.02, -5.6]]; P.steel(b, 0x8d9498); tube(b, l.slice(0, 2), .013, 5, 0); tube(b, l.slice(1, 4), .013, 5, 0); tube(b, l.slice(3), .013, 5, 0); P.iron(b); for (const e of [l[0], l[4]]) { hoop(b, e[0], e[1] + .06, e[2], .06, .014, 10, 5, 0); b.cyl([e[0], -.1, e[2]], [e[0], .02, e[2]], .03, .03, 7); } }
  })];
const WOOL = [0xb0362c, 0x35608f, 0x4a7a58, 0xc8952f, 0x7a5a92];
const inside = [
  atHut((b, R) => {
    b.s(0x15110d, .95); b.quad([-W / 2 + .1, .1215, D / 2 - .1], [W / 2 - .1, .1215, D / 2 - .1], [W / 2 - .1, .1215, -D / 2 + .1], [-W / 2 + .1, .1215, -D / 2 + .1]); P.larch(b, 0x8a6f52); // under the boards it is dark, along the walls runs a skirting
    for (const [x0, z0, x1, z1] of [[-W / 2 + .24, -D / 2 + .24, W / 2 - .24, -D / 2 + .275], [-W / 2 + .24, -D / 2 + .24, -W / 2 + .275, D / 2 - .24], [W / 2 - .275, -D / 2 + .24, W / 2 - .24, D / 2 - .24], [-W / 2 + .24, D / 2 - .275, DOOR[0] - .7, D / 2 - .24], [DOOR[0] + .7, D / 2 - .275, W / 2 - .24, D / 2 - .24]]) F.bev(b, x0, .12, z0, x1, .25, z1, .008, 'y');
    for (const [x, z, a] of [[-1.9, D / 2 - .29, Math.PI], [W / 2 - .29, -.3, -TAU / 4], [-W / 2 + .29, 0, TAU / 4]]) put(b, x, .95, z, a, () => Q.curtains(b, 1.1, 1.05, R));
    F.boards(b, [-W / 2 + .2, .127, D / 2 - .1], [W - .4, 0, 0], [0, 0, -D + .3], .19, .03, R, { pen: () => P.planed(b, F.vary(0xa98058, R, .12)), gap: .004, ends: .02 }); P.larch(b, 0xa58a68); b.quad([-W / 2, H - .02, -D / 2], [W / 2, H - .02, -D / 2], [W / 2, H - .02, D / 2], [-W / 2, H - .02, D / 2], [0, 0, W, D], [0, -1, 0]);
    P.dark(b, 0x6a5240); for (const x of [-2.8, 0, 2.8]) F.bev(b, x - .09, H - .2, -D / 2 + .15, x + .09, H - .02, D / 2 - .15, .015, 'Y');
    put(b, -3.4, .12, -1.35, 0, () => Q.stove(b, H + .7)); put(b, -3.75, .12, .1, TAU / 4, () => Q.woodpile(b, .9, .5, R, { d: .4, r: .07 }));
    put(b, -2.3, .12, 1.5, 0, () => { Q.table(b, 1.5, .8, R); put(b, .1, .75, 0, 0, () => Q.lamp(b)); Q.mug(b, -.35, .75, .15); Q.mug(b, .45, .75, -.1, 0x35608f); }); put(b, -2.7, .12, .75, 0, () => Q.stool(b, R)); put(b, -1.9, .12, .8, 0, () => Q.stool(b, R));
    put(b, 3.92, 1.55, 1.75, -TAU / 4, () => Q.shelf(b, 1.4, R)); put(b, 3.92, 1.15, 1.75, -TAU / 4, () => Q.shelf(b, 1.4, R)); put(b, .2, H - .24, .6, 0, () => { b.s(0x2a2622, .8); b.bar([0, 0, 0], [0, .1, 0], .01); Q.lantern(b); }); put(b, .1, .127, .7, 0, () => Q.rug(b, .8, [0xb0362c, 0xd9a53a, 0x3f6a54, 0xe8dcc2, 0xb0362c], R));
  }), atHut((b, R) => {
    // five beds, five sleepers. Each has a cap of its own and a pair of boots in front
    for (let i = 0; i < 5; i++) put(b, -1.15 + i * 1.04, .12, -2.02, 0, () => { Q.bed(b, .84, 1.4, R, { col: WOOL[(i + 2) % 5], h: .3, hump: 1 }); placed(b, 0, .385, -.5, .12 * (i % 3 - 1), 1.35, q => marmot(q, { bed: 1, cap: i, g: 1.4 })); put(b, .1, 0, .92, .2 - i * .1, () => { const T = b.t; Q.boots(b, R, { col: [0x5a3a26, 0x3a3632, 0x7a4a2c][i % 3] }); b.t = T; }); });
  }), atHut((b, R) => {
    P.fresh(b); F.bev(b, .3, 1.62, -D / 2 + .27, 3.6, 1.74, -D / 2 + .3, .006, 'z'); for (let i = 0; i < 5; i++) { P.iron(b); b.cyl([.7 + i * .62, 1.68, -D / 2 + .3], [.7 + i * .62, 1.7, -D / 2 + .38], .01, .014, 6); put(b, .7 + i * .62, 1.67, -D / 2 + .32, 0, () => Q.coat(b, R, WOOL[i], .95)); }
  })];

// ---- what stands on the terrace
const STAR = [-6.6, -7.2, 15];
function star(b, R, full) {
  const [X, Z, Y] = STAR; P.iron(b, 0x4a5056); const g = y => lerp(.85, .2, y / 12.4), C = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const [u, v] of C) { F.beam(b, [X + u * g(0), -.1, Z + v * g(0)], [X + u * g(12.4), 12.4, Z + v * g(12.4)], .09, .09, .01, { skip: 'xz' }); if (full) { P.dressed(b, 0xa9a49a); F.bev(b, X + u * g(0) - .2, -.1, Z + v * g(0) - .2, X + u * g(0) + .2, .16, Z + v * g(0) + .2, .02, 'y'); P.iron(b, 0x4a5056); } }
  if (full) for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) { const [a, c] = [C[k], C[(k + 1) % 4]], y = i * 1.55, z = y + 1.55, p = [X + a[0] * g(y), y, Z + a[1] * g(y)], q = [X + c[0] * g(z), z, Z + c[1] * g(z)], r = [X + c[0] * g(y), y, Z + c[1] * g(y)], s = [X + a[0] * g(z), z, Z + a[1] * g(z)]; b.bar(p, q, .035); b.bar(r, s, .035); b.bar(s, q, .04); }
  const at = (i, k = 1) => { const a = TAU / 4 + i * TAU / 10, r = (i & 1 ? 1.28 : 3.2) * k; return [X + cos(a) * r, Y + sin(a) * r, Z]; };
  for (let i = 0; i < 10; i++) { const p = at(i), q = at(i + 1); P.iron(b, 0x5a6066); for (const z of [.12, -.12]) b.bar([p[0], p[1], Z + z], [q[0], q[1], Z + z], .06); b.bar([p[0], p[1], Z - .12], [p[0], p[1], Z + .12], .06); if (full) b.bar([X, Y, Z], p, .05); P.glow(b, 0xfff0cc, 1); const n = full ? 6 : 2; for (let k = 0; k < n; k++) { const c = F.mix(p, q, (k + .5) / n); for (const s of [1, -1]) full ? ball(b, [c[0], c[1], Z + s * .2], .085, 6, 4) : b.box(c[0] - .3, c[1] - .3, Z + s * .2 - .05, c[0] + .3, c[1] + .3, Z + s * .2 + .05); if (full) { P.brass(b); b.cyl([c[0], c[1], Z - .14], [c[0], c[1], Z + .14], .04, .04, 7); P.glow(b, 0xfff0cc, 1); } } }
}
// the horn rests on two forks and looks over the edge into the valley
const HX = -4.6, HORN = F.curve([[HX, 1.36, 1.7], [HX, 1.25, 4], [HX, 1.08, 7.4], [HX, .92, 10.6], [HX, .9, 12.2], [HX, 1.1, 13.3], [HX, 1.65, 14.1]], 5), wide = t => .034 + .1 * t + .36 * Math.max(0, (t - .7) / .3) ** 2.2;
function horn(b, R, n) {
  P.planed(b, 0xc99a5e, { rough: .35 }); tube(b, HORN, wide, n, 0); const E = HORN[HORN.length - 1], G = HORN[HORN.length - 3], d = F.nrm(F.sub(E, G)); P.planed(b, 0x6a4022); tube(b, [E, F.add(E, F.mul(d, -.5)), F.add(E, F.mul(d, -1.1))], t => lerp(wide(1) - .03, .06, t ** .5), n, 0); P.planed(b, 0xb98448); tube(b, [F.add(E, F.mul(d, -.03)), F.add(E, F.mul(d, .02))], wide(1) + .012, n, 0); if (n < 10) return;
  b.s(0x5a3a1e, .7); HORN.forEach((p, i) => { if (i % 3 || i > 24) return; const r = wide(i / (HORN.length - 1)); for (const o of [0, .04]) hoop(b, p[0], p[1], p[2] + o, r + .004, .014, 12, 4, 0); });
  P.brass(b); tube(b, [[HX, 1.365, 1.72], [HX, 1.375, 1.55], [HX, 1.38, 1.5]], t => [.03, .018, .045][Math.round(t * 2)], 10); for (const z of [4.4, 9.8]) { const y = z < 5 ? 1.14 : .82; for (const s of [1, -1]) { F.log(b, [HX + s * .55, -.05, z + .1], [HX - s * .12, y + .2, z], .05, R, { n: 8, m: 2, pen: P.barked, cut: P.endgrain }); } P.leather(b); hoop(b, HX, y - .03, z, .1, .014, 10, 5, 0); }
  // a wreath of small white stars painted on the bell
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, p = F.add(E, F.mul(d, -.3)), r = wide(.955) + .012, u = [1, 0, 0], v = F.cross(d, u), c = F.add(p, F.add(F.mul(u, cos(a) * r), F.mul(v, sin(a) * r))), N = F.nrm(F.sub(c, p)); b.s(0xf6f3ea, .6); for (let k = 0; k < 6; k++) { const e = k / 6 * TAU, t = F.nrm(F.cross(N, d)), q = (g, l) => F.add(F.add(c, F.mul(N, .004)), F.add(F.mul(t, cos(g) * l), F.mul(d, sin(g) * l))); b.tri(c, q(e + .3, .045), q(e - .3, .045), N); } P.brass(b); F.bolt(b, c, N, .012); }
}
function telescope(b) {
  P.planed(b, 0x7a4e2c); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5, p = [cos(a) * .52, 0, sin(a) * .52]; F.beam(b, p, [cos(a) * .06, 1.28, sin(a) * .06], .05, .035, .006); P.brass(b); b.cyl(p, [p[0] * .96, .1, p[2] * .96], .02, .032, 8); P.planed(b, 0x7a4e2c); }
  P.brass(b); turned(b, [[.07, 1.24], [.08, 1.26], [.08, 1.31], [.045, 1.34], [.045, 1.42]], 14); const p = [[0, 1.4, -.62], [0, 1.52, .1], [0, 1.67, .95]], L = t => F.mix(p[0], p[2], t); tube(b, [L(0), L(.28)], .034, 14); tube(b, [L(.26), L(.55)], .046, 14); P.enamel(b, 0x23405a); tube(b, [L(.5), L(.93)], .062, 16); P.brass(b); tube(b, [L(.91), L(1)], .075, 16, 1); tube(b, [L(.49), L(.52)], .066, 16); tube(b, [L(-.03), L(.02)], .044, 14); P.mirror(b); tube(b, [L(.985), L(.99)], .066, 16);
}
function mast(b, R) { const [x, z] = [8.4, -3.6]; P.painted(b, 0xe9e6de); b.cyl([x, -.1, z], [x, 7.6, z], .065, .035, 10); P.brass(b); ball(b, [x, 7.66, z], .085, 12, 8); P.cloth(b, 0xd9d4c6); tube(b, [[x + .07, .9, z], [x + .06, 7.5, z]], .006, 4, 0); P.iron(b); F.bev(b, x - .02, .9, z + .05, x + .02, 1.05, z + .1, .006); put(b, x + .05, 6.1, z, -.35, () => Q.flag(b, 2.3, 1.35, [0x2f5f8f, 0xf3eee2], { star: 0xe0a92e })); P.granite(b); for (let i = 0; i < 6; i++) F.stone(b, [x + cos(i) * .26, .02, z + sin(i) * .26], [.2, .15, .17], R, { n: 8, m: 5 }); }
const near = g => steps(2125, [(b, R) => terrace(b, R, true), b => rocks(b, g, true, 0, 6), b => rocks(b, g, true, 6, 12), b => rocks(b, g, true, 12), ...hut, (b, R) => {
  star(b, R, true); horn(b, R, 14); mast(b, R); put(b, 0, 0, 8.9, 0, () => Q.bench(b, 2.6, R, { white: 1 })); put(b, -2.25, 0, -1.05, 0, () => Q.bench(b, 2, R, { back: 0 })); put(b, -4.55, 0, -7.2, -TAU / 4, () => Q.woodpile(b, 2.1, 1.5, R));
  put(b, 4.75, 0, -1.95, 0, () => { Q.barrel(b, .36, .92, R, { lid: 1 }); P.snowy(b); F.snow(b, [-.32, .93, .3], [.64, 0, 0], [0, 0, -.6], .15, R, { n: 8, m: 6, over: 0 }); }); put(b, 7.7, 0, 5, -.6, () => Q.signpost(b, 2.5, R, { white: 1 }));
  put(b, -8.4, 0, -1.6, 0, () => { Q.cairn(b, 1.75, .75, R); P.snowy(b); ball(b, [0, 1.78, 0], [.16, .09, .14], 10, 6); });
}]);
// what one sees only from close by
const small = steps(5212, [...inside, (b, R) => {
  put(b, 5, 0, 8.2, 0, () => telescope(b)); put(b, 3.25, .01, -1.55, .04, () => Q.skis(b, R)); put(b, -3.95, 0, -.75, .5, () => Q.sledge(b, R)); put(b, 2.95, 0, -.75, .3, () => Q.bucket(b, R));
  F.log(b, [2.2, 0, -.2], [2.2, .42, -.2], .2, R, { n: 11, m: 1, pen: P.barked, cut: P.endgrain }); Q.mug(b, 2.16, .425, -.2, 0xf3eee2);
}]);
const far = g => b => {
  const R = rng(2125); terrace(b, R, false); rocks(b, g, false); b.at(HUT[0], 0, HUT[1]); P.larch(b, 0x8f7658); b.box(-W / 2, 0, -D / 2, W / 2, H, D / 2, 'b'); P.glow(b, 0xffcf8f, .25); for (const x of [-1.9]) b.quad([x - .5, 1, D / 2 + .03], [x + .5, 1, D / 2 + .03], [x + .5, 2, D / 2 + .03], [x - .5, 2, D / 2 + .03]);
  P.shake(b); b.quad([-5, H - .72, 3.8], [5, H - .72, 3.8], [5, H + RISE + .1, 0], [-5, H + RISE + .1, 0]); P.snowy(b); b.quad([5, H - .5, -3.8], [-5, H - .5, -3.8], [-5, H + RISE + .3, 0], [5, H + RISE + .3, 0]); P.larch(b, 0x7a5f46); for (const s of [1, -1]) b.tri([s * W / 2, H, s * 3], [s * W / 2, H, -s * 3], [s * W / 2, H + RISE, 0]); P.granite(b); b.box(-2.95, H + .5, -1.4, -2.15, H + 3.9, -.7, 'b'); b.t = null; star(b, R, false); horn(b, R, 6); P.cloth(b, 0x6f8fae); b.quad([8.4, 6.2, -3.6], [10.6, 6, -3.4], [10.6, 7.2, -3.4], [8.4, 7.5, -3.6]); P.painted(b, 0xe9e6de); b.bar([8.4, 0, -3.6], [8.4, 7.6, -3.6], .1);
};
export function build(c) {
  const s = new Spot(c, ...AT.summit); s.free(0, 0, 24); s.solid(RIM.map(([x, z]) => [x * 1.12, z * 1.12]), -20, -5); s.solid(RIM, -6, 0);
  for (let i = 0; i < 16; i++) { const p = RIM[i], q = RIM[(i + 1) % 16], k = .955; s.solid([p, q, [q[0] * k, q[1] * k], [p[0] * k, p[1] * k]], 0, .56); }
  s.room(HUT[0], HUT[1], W, D, H, RISE, DOOR, { over: .8, foot: .5 }); const h = HUT[1]; s.box(0, h, W - .4, D - .4, -.1, .125); s.box(-3.4, h - 1.35, .66, .58, .1, .95); s.box(-2.3, h + 1.5, 1.5, .8, .1, .87); for (let i = 0; i < 5; i++) s.box(-1.15 + i * 1.04, h - 2.02, .84, 1.4, .1, .5);
  s.box(STAR[0], STAR[1], 1.9, 1.9, 0, 4); s.box(0, 8.9, 2.6, .5, 0, .46); s.box(0, 8.63, 2.5, .1, .4, .92); s.box(-2.25, -1.05, 2, .4, 0, .46); s.box(-4.55, -6.15, .55, 2.1, 0, 1.45); s.box(HX, 7.4, .3, 11.4, .8, 1.35); s.disc(4.75, -1.95, .36, 0, .95, 8); s.disc(-8.4, -1.6, .55, 0, 1.4, 8); s.disc(2.2, -.2, .2, 0, .42, 7); s.box(-2.55, h - 1.05, .8, .7, H + .6, H + 3.9);
  const g = (x, z) => s.ground(x, z); s.draw(near(g), far(g), 26, { split: 190, v: .62 }); s.draw(small, null, 14, { split: 55, gone: 1, v: .62 }); s.lamp(.2, H - .5, h + .6, .7, 9); s.lamp(2.4, 1.9, -1, .7, 14); s.lamp(STAR[0], 15, -5.4, 1.6, 60); s.body(3.4, 0, 4.4, .3, 'point'); s.body(-1.2, 0, 3.6, .1, 'look');
  // the name over the eaves, the dish of the day beside the door, the way to everywhere else
  notice(s, 'hut', -.75, 0, h + D / 2 + .82, 0, 1.9, { h: H - .1, on: 1, roof: 0 }); notice(s, 'soup', 2.66, 0, h + D / 2 + .13, 0, .42, { h: 1.42, on: 1, roof: 0, glow: 0 });
  guide(s, 7.7, 0, 5, 2.5, [['Hall', 'ice'], ['Basins', 'basins'], ['Club', 'meadow']], { white: 1, seed: 41 });
}
// the echo: it answers, and always adds a note of its own. And smoke from the chimney
export function live(G) {
  const s = new Spot({ land: G.col.land }, ...AT.summit), at = { x: AT.summit[0] + 260, y: AT.summit[1] - 150, z: AT.summit[2] + 700 }, up = [147, 196, 220, 294, 330, 392], c = s.pos(-2.55, H + 3.75, HUT[1] - 1.05); let q = [], t = 0;
  return {
    on: { summithorn(n) { const l = up[n % up.length]; for (const [t, f, v] of [[1.3, 147, .5], [2.1, 147 * 1.5, .3], [2.6, l, .34]]) q.push([t, f, v]); } },
    update(dt) {
      if (q.length) { for (const e of q) if ((e[0] -= dt) <= 0) G.audio.note('horn', e[1], 1.5, { at, ref: 900, v: e[2] * 2 }); q = q.filter(e => e[0] > 0); }
      const p = G.P.camera.position; if ((t -= dt) < 0 && hypot(p.x - s.x, p.y - s.y, p.z - s.z) < 300) { t = .16; const R = G.R; G.fx.add(KIND.DUST, c[0], c[1], c[2], .5 + R() * .5, .9 + R() * .5, .2, .22, 3.4, [.62, .64, .68], .2, { gr: .5, dr: .25 }); }
    }
  };
}
