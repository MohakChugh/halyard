// What hangs over the lanes of Carillon and leans on its walls: flowers under the windows, signs that show what a shop sells to people who cannot read yet, washing, hoists, wall anchors, ivy, bunting;
// and what waits on the pavement: handcarts, milk churns, coal, the ladder of a chimney sweep.
// Wall at z = 0, front +z; what stands has its feet at y = 0. q: 2 for whoever stands before it, 1 from across the street, 0 from the end of it.
import { M } from '../prefabs.js';
import { T, brass, clamp, cross, curve, hemp, iron, lerp, nrm, oak, paint, plank, ring, skin, soil, street, tube, wheel } from './carillon_kit.js';
import { book, crate, pot, put, vary } from './carillon_bits.js';
import { basket, cabbage, cut, grow, pail, sack, turn, wood, zinc } from './carillon_goods.js';
import { bell, boot } from './carillon_wares.js';
import { loft } from './carillon_birds.js';
import { cat } from './valdorne_animals.js';
import { rng } from '../../core/util.js';
const { sin, cos, PI, abs, max, min, round, floor, sqrt } = Math;

// a leaf of two halves from p along d, folded along its middle: four faces. up: its upper side
export const leaf = (b, p, d, l, w, up = [0, 1, 0]) => {
  d = nrm(d); const x = nrm(cross(d, up)), y = cross(x, d), P = (u, v, h) => [0, 1, 2].map(i => p[i] + d[i] * u * l + x[i] * v * w + y[i] * h * l), a = P(0, 0, 0), m = P(.5, 0, .02), e = P(1, 0, -.12);
  for (const s of [1, -1]) { const o = P(.42, s * .5, .1); s > 0 ? (b.tri(a, o, m), b.tri(m, o, e)) : (b.tri(a, m, o), b.tri(m, e, o)); }
};
// a round leaf with a soft rim, r wide, that looks along d; n = 0: one plain face for the distance
export const pad = (b, p, d, r, n = 6) => {
  d = nrm(d); const x = nrm(cross(abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], d)), y = cross(d, x), P = (a, k, h = 0) => [0, 1, 2].map(i => p[i] + (x[i] * cos(a) + y[i] * sin(a)) * k * r + d[i] * h * r);
  if (!n) return b.quad(P(0, 1.2), P(PI / 2, 1.2), P(PI, 1.2), P(-PI / 2, 1.2)); for (let k = 0; k < n; k++) b.tri(P(0, 0, -.28), P(k / n * T, k & 1 ? 1 : .88), P((k + 1) / n * T, k & 1 ? .88 : 1));
};
// a flower of n petals at p that looks along d, r wide; eye: its middle
export const bloom = (b, R, p, d, r, c, n = 5, eye = 0xe2ac2e) => {
  d = nrm(d); const x = nrm(cross(abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], d)), y = cross(d, x), a0 = R() * T, P = (a, k, h) => [0, 1, 2].map(i => p[i] + (x[i] * cos(a) + y[i] * sin(a)) * k * r + d[i] * h * r); grow(b, c, .6);
  for (let i = 0; i < n; i++) { const a = a0 + i / n * T, w = 2.4 / n; b.quad(P(a, .08, 0), P(a - w, .72, .16), P(a, 1, .1), P(a + w, .72, .16)); }
  if (eye) { b.s(eye, .7); for (let i = 0; i < 4; i++) b.tri(P(a0 + i * PI / 2, .24, .06), P(a0 + (i + 1) * PI / 2, .24, .06), P(0, 0, .2)); }
};
// ivy that hangs or climbs along points: a stem, leaves to both sides
const strand = (b, R, P, n, s, cols = [0x4f6e36, 0x647f42, 0x3f5c30], out = [0, 0, 1]) => {
  b.s(0x5a4a34, .9); for (let i = 1; i < P.length; i++) b.bar(P[i - 1], P[i], .004);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n * (P.length - 1), k = min(P.length - 2, floor(t)), f = t - k, p = [0, 1, 2].map(j => lerp(P[k][j], P[k + 1][j], f)), e = i & 1 ? 1 : -1, l = s * (.7 + R() * .6); grow(b, vary(R() < .05 ? 0xa8502c : cols[R() * 3 | 0], R, .14)); leaf(b, p, [e * (.5 + R() * .5), -.5 + R() * .5, out[2] * (.2 + R() * .5)], l, l * .95, [0, .4, 1]); }
};

// ---- flowers under a window, 1.1 m wide, the rim of the box at y = 0: geraniums, violas and heather, herbs with a cabbage
const BOX = [0x2f4a3e, 0x6e3a2c, 0x41566a];
const HERB = [0x55783a, 0x47692f, 0x66874a];
const FILL = [
  (b, R, q) => { // geraniums: round leaves that spill over the rim, heads of many small flowers
    for (let i = 0, n = q > 1 ? 105 : 30; i < n; i++) { const x = (R() - .5) * 1.06, z = .05 + R() * .24, y = -.03 + R() * .15 + (z > .24 ? -.05 : 0), a = R() * T; grow(b, vary(R.pick(HERB), R, .16)); pad(b, [x, y, z], [cos(a) * .7, .5 + R() * .7, .35 + sin(a) * .6], (q > 1 ? .034 : .062) * (.75 + R() * .55), q > 1 ? 6 : 0); }
    for (let i = 0, n = q > 1 ? 15 : 9; i < n; i++) { const x = lerp(-.5, .5, (i + .5) / n) + (R() - .5) * .05, y = .15 + R() * .13, z = .08 + (i % 3) * .07 + R() * .04, c = R.pick([0xc22a26, 0xd2332c, 0xc22a26, 0xb8282c, 0xdc6474, 0xf0e6e2]), r = .036 + R() * .013; if (q > 1) { grow(b, 0x6b8a4a); b.bar([x * .97, .02, .14], [x, y - r * .5, z], .005); }
      const j = b.n; b.s(c, .7, .05, M.fruit, 0, .6); turn(b, [[0, -r * .7], [r * .8, -r * .45], [r, 0], [r * .7, r * .55], [0, r * .8]], q > 1 ? 7 : 4, x, y, z); for (let k = j; k < b.n; k++) { b.U[k * 2] *= r * 6; b.U[k * 2 + 1] *= r * 2.4; }
      if (q > 1) for (let k = 0; k < 14; k++) { const a = k * 2.4 + i, h = 1 - (k + .5) / 14 * 1.35, w = sqrt(max(0, 1 - h * h)), d = [cos(a) * w, h, sin(a) * w]; bloom(b, R, [x + d[0] * r, y + d[1] * r * .85, z + d[2] * r], d, .017 + R() * .004, vary(c, R, .14), 4, 0); } }
  },
  (b, R, q) => { // violas that all look at whoever passes, heather behind them
    for (let i = 0, n = q > 1 ? 74 : 20; i < n; i++) { const x = (R() - .5) * 1.06, a = R() * T; grow(b, vary(R.pick([0x5f8040, 0x4f7034, 0x466636]), R, .16)); pad(b, [x, -.02 + R() * .07, .12 + R() * .16], [cos(a) * .6, .6 + R() * .5, .4 + sin(a) * .5], (q > 1 ? .024 : .055) * (.8 + R() * .5), q > 1 ? 5 : 0); }
    for (let i = 0, n = q > 1 ? 46 : 14; i < n; i++) { const x = (R() - .5) * 1.04, h = .13 + R() * .13, z = .05 + R() * .08, e = [x + (R() - .5) * .09, h, z + (R() - .4) * .06], j = b.n; b.s(vary(R.pick([0x9a5a94, 0xb878a8, 0x86508c, 0xc490b4]), R, .14), .8, .035, M.fruit, 0, .7); q > 1 ? tube(b, [[x, .0, z], [(x + e[0]) / 2, h * .5, z], [lerp(x, e[0], .85), h * .85, lerp(z, e[2], .8)], e], t => .006 + .009 * sin(PI * min(1, t * .85 + .12)), 5) : b.bar([x, 0, z], e, .035); for (let k = j; k < b.n; k++) { b.U[k * 2] = b.P[k * 3] + b.P[k * 3 + 2] * .8; b.U[k * 2 + 1] = b.P[k * 3 + 1]; } }
    for (let i = 0, n = q > 1 ? 32 : 9; i < n; i++) { const x = lerp(-.51, .51, (i + R() * .8) / n), c = R.pick([0x6a4aa8, 0xe8c23a, 0x8a5ac0, 0xf0ece2, 0x4a3a90, 0xe8c23a]), p = [x, .015 + R() * .085, .19 + R() * .08]; if (q > 1) bloom(b, R, p, [(R() - .5) * .6, .3 + R() * .3, 1], .026 + R() * .008, c, 5, 0xe8b020); else { grow(b, c); pad(b, p, [0, .3, 1], .032, 0); } }
  },
  (b, R, q) => { // herbs, a cabbage that was meant for the pot, white cyclamen
    for (const [x, c, n, l] of [[-.42, 0x8fa27c, 44, .05], [.4, 0x5f8044, 60, .036]]) for (let i = 0; i < (q > 1 ? n : 8); i++) { const a = R() * T, r = R() * .1, h = .05 + R() * .17, L = q > 1 ? l * (.7 + R() * .7) : .11; grow(b, vary(c, R, .16)); leaf(b, [x + cos(a) * r, h * .75, .13 + sin(a) * r], [cos(a) * .7, .8, sin(a) * .7], L, L * .5); if (q > 1 && i % 2) { b.s(0x7a7a4a, .9); b.bar([x + cos(a) * r * .5, 0, .13 + sin(a) * r * .4], [x + cos(a) * r, h * .75, .13 + sin(a) * r], .004); } }
    cabbage(b, R, -.15, -.01, .14, .1, q); for (let i = 0, n = q > 1 ? 20 : 6; i < n; i++) { const a = i * 2.4, r = .085 * sqrt((i + .5) / n); grow(b, vary(0x4a6a44, R, .2)); pad(b, [.14 + cos(a) * r, .02 + R() * .03, .15 + sin(a) * r], [cos(a) * .5, 1, sin(a) * .5 + .3], q > 1 ? .032 : .06, q > 1 ? 6 : 0); }
    if (q > 1) for (let i = 0; i < 12; i++) { const a = i * 2.4, r = .07 * sqrt((i + .5) / 12), h = .11 + R() * .08, p = [.14 + cos(a) * r, h, .15 + sin(a) * r]; b.s(0x9a5a5a, .7); b.bar([p[0], .02, p[2]], p, .004); grow(b, vary(R.pick([0xf4eef0, 0xe8a8c4]), R, .06), .5); for (let k = 0; k < 5; k++) { const g = k / 5 * T + a; leaf(b, p, [cos(g) * .5, 1, sin(g) * .5], .042, .024, [cos(g), 0, sin(g)]); } }
    for (let i = 0, n = q > 1 ? 60 : 12; i < n; i++) { const x = (R() - .5) * 1.06; grow(b, vary(R.pick([0x6a8a4e, 0x7a9458, 0x55753c]), R, .16)); pad(b, [x, -.05 + R() * .05, .2 + R() * .07], [R() - .5, .6, .8], (q > 1 ? .02 : .05) * (.8 + R() * .5), q > 1 ? 5 : 0); }
  }];
const TOPS = [[0xc83a34, 0x5a7f3a], [0x7a54a8, 0x5f8040], [0x8fa27c, 0x6f8f4a]];
FILL.forEach((fill, k) => street('box' + k, [15, 46, 125], (b, q) => {
  const R = rng(71 + k), c = BOX[k]; if (!q) { b.s(c, .8); b.box(-.52, -.2, .02, .52, 0, .24, 'kt'); grow(b, TOPS[k][1]); b.quad([-.52, -.08, .25], [.52, -.08, .25], [.5, .12, .22], [-.5, .12, .22]); grow(b, TOPS[k][0]); b.quad([-.5, .1, .21], [.5, .1, .21], [.46, .25, .1], [-.46, .25, .1]); return; }
  const pen = () => paint(b, vary(c, R, .06), { size: .6 }); pen(); if (q > 1) { b.bev(-.53, -.2, .222, .53, .008, .242, .004); b.bev(-.53, -.2, .02, .53, .0, .04, .004); for (const s of [-1, 1]) b.bev(s * .52 - .009, -.2, .04, s * .52 + .009, .0, .222, .003); b.box(-.52, -.2, .03, .52, -.185, .23, 't'); pen(); b.bev(-.545, -.012, .232, .545, .016, .254, .004); } else b.box(-.53, -.2, .02, .53, 0, .242, 'kt');
  soil(b, 0x5a4a3c); b.quad([-.52, -.02, .225], [.52, -.02, .225], [.52, -.02, .035], [-.52, -.02, .035]);
  iron(b); for (const x of [-.36, .36]) if (q > 1) { b.box(x - .012, -.212, .02, x + .012, -.2, .25); b.box(x - .012, -.212, .25, x + .012, -.1, .262); tube(b, curve([[x, -.42, .015], [x, -.4, .06], [x, -.3, .09], [x, -.235, .16], [x, -.215, .23]], 3), .007, 5); ring(b, [x, -.27, .055], [1, 0, 0], .03, .005, 9, 4); } else b.bar([x, -.4, .02], [x, -.2, .22], .02);
  fill(b, R, q); if (q > 1) for (const x of [-.5, -.4, -.26, -.1, .04, .19, .3, .42, .51]) { const l = .06 + R() ** 1.6 * .38, g = R() * 6; strand(b, R, [[x, .01, .2], [x + .01, .03, .26], [x + .02 * sin(g), -.08, .275], [x + .035 * sin(g + 1), -.08 - l * .5, .27], [x + .03 * sin(g + 2), -.08 - l, .262]], round(6 + l * 30), .05); }
}));

// ---- signs. A painted board with a gold rim hangs from an arm of wrought iron; on both of its sides sits what the shop is about, carved and gilded
export const PICTURES = ['boot', 'key', 'fish', 'teapot', 'bell', 'book', 'scissors', 'umbrella'];
const GOLD = 0xc99a3a, gold = b => brass(b, GOLD, .34), Y0 = -.64, Z0 = .66;
// outlines of the boards: [along, up] round their middle
const round8 = (w, h, n = 36, e = 2) => Array.from({ length: n }, (_, i) => { const a = i / n * T, c = cos(a), s = sin(a), k = 1 / (abs(c) ** e + abs(s) ** e) ** (1 / e); return [c * k * w, s * k * h]; });
const SHIELD = [[-.33, .3], [-.18, .34], [0, .36], [.18, .34], [.33, .3], [.34, .1], [.29, -.12], [.17, -.29], [0, -.39], [-.17, -.29], [-.29, -.12], [-.34, .1]].reverse();
const PLATE = [round8(.37, .37), SHIELD, round8(.44, .3), round8(.38, .38), SHIELD, round8(.4, .33, 36, 6), round8(.34, .4), round8(.38, .38)];
// what is on them, drawn round their middle: side s = 1 or -1, x away from the board
const CARVED = [
  (b, q) => { boot(b, 0, -.24, -.07, 0, 1.75, () => b.s(0x7a2f22, .4), q, { sole: 0x3a2a20 }); gold(b); turn(b, [[.066, .2], [.072, .21], [.072, .235], [.066, .245]], 10, 0, 0, -.133); },
  (b, q) => { gold(b); const n = q > 1 ? 14 : 7; for (const [y, z, r] of [[.24, 0, .055], [.16, -.075, .055], [.16, .075, .055]]) ring(b, [0, y, z], [1, 0, 0], r, .021, n, q > 1 ? 6 : 3); b.cyl([0, .13, 0], [0, -.29, 0], .026, .022, n >> 1, 3); if (q > 1) for (const y of [.11, .085, -.13]) turn(b, [[.024, -.01], [.04, 0], [.024, .01]], 9, 0, y); b.box(-.018, -.28, .01, .018, -.2, .14, 'k'); b.box(-.018, -.16, .01, .018, -.1, .1, 'k'); b.box(-.018, -.28, .1, .018, -.16, .14, ''); },
  (b, q) => { const B = 0x4a7886, S = 0xd4dcda; loft(b, q > 1 ? 14 : 6, [[0, .0, -.26, .024, .034, B, S], [0, .0, -.2, .03, .036, B, S], [0, .0, -.1, .045, .08, B, S], [0, .0, .02, .064, .112, B, S], [0, .0, .13, .06, .1, B, S], [0, -.005, .22, .044, .07, B, S], [0, -.012, .29, .024, .035, B, S], [0, -.014, .315, .006, .01, B, S]], .3);
    for (const s of [-1, 1]) { b.s(0x35606e, .4); for (const P of [[[-.23, .02], [-.4, .15], [-.35, .0]], [[-.23, -.02], [-.35, .0], [-.4, -.15]], [[-.12, .07], [-.08, .19], [.12, .1]], [[-.1, -.075], [-.1, -.17], [.05, -.1]]]) cut(b, s * .024, .014, P); if (q > 1) { b.s(0x6f97a2, .4); for (let i = 0; i < 4; i++) b.bar([s * .033, .012 * (i - 1.5), -.26], [s * .033, .05 * (i - 1.5), -.365], .005); b.s(0x2c4c58, .5); b.bar([s * .056, .055, .17], [s * .062, -.045, .165], .006); }
      gold(b); b.cyl([s * .048, .02, .22], [s * .054, .02, .22], .022, .02, 10, 3); b.s(0x101214, .2); b.cb(s * .056, .02, .222, .006, .016, .016); } },
  (b, q) => put(b, 0, -.24, 0, -PI / 2, 2.05, () => { if (q > 1) pot(b, 0x2f5a78, 0xe8dcc0); else { b.s(0x2f5a78, .2); turn(b, [[.056, 0], [.11, .07], [.06, .16], [0, .21]], 8); b.bar([.09, .06, 0], [.18, .15, 0], .03); b.bar([-.08, .13, 0], [-.15, .1, 0], .02); } }),
  (b, q) => { put(b, 0, -.19, .0, 0, 1, () => bell(b, 0, 0, 0, .2, q, 0xb88a3c)); b.s(0x8a2f2a, .7); for (const s of [-1, 1]) for (const k of [-1, 1]) cut(b, s * .024, .014, [[k * .01, .19], [k * .12, .25], [k * .13, .14]]); },
  (b, q) => { const C = [0x7a2f2a, 0x2f4a3e, 0x34507a]; if (q > 1) [[.5, .34, .1, .06], [.44, .3, .085, -.08], [.4, .27, .09, .1]].reduce((y, [w, d, h, a], i) => { put(b, 0, y, 0, PI / 2 + a, 1, () => book(b, w, d * .62, h, C[i])); return y + h + .003; }, -.15); else { b.s(C[0], .6); b.box(-.1, -.15, -.24, .1, -.05, .24); b.s(C[1], .6); b.box(-.09, -.05, -.22, .09, .04, .2); b.s(C[2], .6); b.box(-.08, .04, -.2, .08, .13, .2); } },
  (b, q) => { for (const s of [-1, 1]) for (const k of [-1, 1]) { const x = s * (.027 + (k > 0 ? .014 : 0)), c = cos(.26) , d = k * sin(.26), P = (u, v) => [u * c - v * d, u * d + v * c + .02]; iron(b, 0xb4babc, { metal: .85, rough: .25, wear: .2 }); cut(b, x, .013, [P(-.026, -.05), P(.026, -.05), P(.024, .1), P(k * .02, .32), P(-.024, .1)]);
      b.s(0xa8322a, .3); const [z, y] = P(0, -.03), [u, v] = P(k * .035, -.21); b.bar([x, y, z], [x, v + .06, u - k * .02], .03, .014); ring(b, [x, v, u], [1, 0, 0], .07, .017, q > 1 ? 18 : 8, q > 1 ? 6 : 3); gold(b); b.cyl([s * .017, .02, 0], [s * .056, .02, 0], .02, .018, 10, 3); } },
  (b, q) => { const n = q > 1 ? 32 : 8, h = .27, w = .34; b.s(0xa8322a, .7, 0, M.canvas); skin(b, n, q > 1 ? 6 : 2, (u, v) => { const a = -u * T, k = abs((u * 8 + 1) % 1 - .5) * 2, t = 1 - v, g = t * PI / 2 * .94, e = sin(g) * w * (1 - .05 * t * (1 - k * k)); return [cos(a) * e * .5, h * cos(g) + .035 * t * t * (1 - k * k) - .02, sin(a) * e]; });
    if (q > 1) { b.s(0x6e1f1c, .8); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * T, P = t => { const g = t * PI / 2 * .94; return [cos(a) * sin(g) * w * .508, h * cos(g) - .017, sin(a) * sin(g) * w * 1.01]; }; for (let j = 0; j < 4; j++) b.bar(P(j / 4), P((j + 1) / 4), .006); } } gold(b); turn(b, [[.012, h - .025], [.02, h - .01], [0, h + .06]], 7);
    for (const s of [-1, 1]) { iron(b, 0x3a3f42); b.bar([s * .027, .22, 0], [s * .027, -.2, 0], .014); oak(b, 0x8a5a34, { rough: .3 }); tube(b, curve([[s * .027, -.16, 0], [s * .027, -.27, 0], [s * .027, -.33, .035], [s * .027, -.32, .09], [s * .027, -.27, .1]], q > 1 ? 4 : 1), .017, q > 1 ? 8 : 4); } }];
PICTURES.forEach((n, k) => street('s_' + n, [22, 66, 170], (b, q) => {
  const at = P => P.map(([z, y]) => [z + Z0, y + Y0]), P = at(PLATE[k]); if (!q) { b.s(0x202426, .6); b.bar([0, 0, 0], [0, 0, 1.1], .05); b.s(0xffffff, .6, 0, M.plain, 1); cut(b, 0, .05, P.filter((_, i) => P.length < 14 || i % 4 === 0)); b.s([0x7a2f22, GOLD, 0x7a9aa4, 0x2f5a78, GOLD, 0xd8ccb0, 0xb4babc, 0xa8322a][k], .5); b.box(-.05, Y0 - .16, Z0 - .13, .05, Y0 + .16, Z0 + .13); return; }
  // the arm: a plate on the wall with four bolts, a bar, a scroll below it that rolls in at both ends
  iron(b, 0x1f2325); const n = q > 1 ? 6 : 3; b.box(-.05, -.62, 0, .05, .16, .014, 'k'); if (q > 1) for (const [x, y] of [[-.03, .12], [.03, .12], [-.03, -.58], [.03, -.58]]) turn(b, [[0, 0], [.012, .004], [.01, .012], [0, .014]], 6, x, y, .012); b.bar([0, 0, 0], [0, 0, 1.13], .03, .036);
  tube(b, curve([[0, -.55, .02], [0, -.42, .05], [0, -.22, .12], [0, -.09, .3], [0, -.045, .55]], q > 1 ? 5 : 2), t => .016 - .005 * t, n);
  const curl = (y, z, r, a0, w, e) => tube(b, Array.from({ length: q > 1 ? 15 : 6 }, (_, i, L = q > 1 ? 14 : 5) => { const t = i / L, a = a0 + w * t, k = r * (1 - t * .78); return [0, y + sin(a) * k, z + cos(a) * k * e]; }), .0095, n); curl(-.17, .105, .085, -.6, 8, 1); if (q > 1) { curl(.085, .16, .085, -PI / 2, -8, -1); curl(.085, .42, .085, -PI / 2, 8, 1); curl(.06, 1.02, .06, -PI / 2, 8.5, -1); } gold(b); turn(b, [[0, -.05], [.022, -.032], [.03, 0], [.018, .034], [0, .07]], q > 1 ? 10 : 5, 0, 0, 1.15);
  // two eyes and hooks
  const top = z => { let y = -9; for (const [u, v] of PLATE[k]) if (abs(u - z) < .08) y = max(y, v); return y + Y0; }; iron(b, 0x1f2325); for (const z of [-.2, .2]) { const y = top(z); b.bar([0, -.018, Z0 + z], [0, y - .01, Z0 + z], .012); if (q > 1) for (const h of [-.03, y + .02]) ring(b, [0, h, Z0 + z], [1, 0, 0], .018, .005, 9, 4); }
  b.scan('planks', 0xffffff, { own: true, inst: 1, wear: .35, rough: .45, size: .7 }); cut(b, 0, .034, P); gold(b); const L = [...P, P[0], P[1]].map(([z, y]) => [0, y, z]); tube(b, q > 1 && P.length < 14 ? curve(L, 2) : L, .017, n);
  if (q > 1) for (const s of [-1, 1]) { const I = PLATE[k].map(([z, y]) => [s * .0185, y * .86 + Y0, z * .86 + Z0]); for (let i = 0; i < I.length; i++) b.bar(I[i], I[(i + 1) % I.length], .004); }
  put(b, 0, Y0, Z0, 0, 1, () => CARVED[k](b, q));
}, 1));

// ---- washing over a lane: a line ten metres long that runs over a wheel at each end, stretched to the width of the lane. The wind moves whatever hangs on it
const LINE = x => -.34 * (1 - (x / 5) ** 2);
// what was drawn since vertex i hangs from y0 and is l long: the further down, the more it moves
const airy = (b, i, y0, l) => { for (; i < b.n; i++) { b.U[i * 2] = clamp((y0(b.P[i * 3]) - b.P[i * 3 + 1]) / l) * .9; } };
export const linen = (b, c) => b.s(c, .93, 0, M.cloth);
// a tube of cloth, pressed flat: rings [y, middle x, half width, half depth] from below
const sleeve = (b, R, n) => skin(b, n, R.length - 1, (u, v) => { const [y, x, w, d, z = 0] = R[round(v * (R.length - 1))], a = -u * T; return [x + cos(a) * w * (1 + .03 * sin(v * 9 + x * 5)), y, z + sin(a) * d * (1 + .35 * sin(v * 7 + a * 2 + x * 9)) + .012 * sin(v * 5 + x * 3) * (1 - v)]; });
const WEAR = {
  sheet: (b, x, w, h, R, q, L) => { const g = R() * 9, n = q > 1 ? 9 : 2; skin(b, n, q > 1 ? 5 : 1, (u, v) => { const X = x + u * w, k = 1 - v; return [X - .02 * k * sin(u * 9 + g), L(X) - .01 - k * h - (u > .02 && u < .98 ? .025 * abs(sin(u * PI * 2)) * v : 0), (.05 * sin(u * 8 + g) + .02 * sin(u * 19)) * k]; }); },
  quilt: (b, x, w, h, R, q, L) => { const C = [0xa8423a, 0xe2cc8e, 0x55768f, 0xf2efe6, 0x4a6a5a, 0xc88a7c, 0x7a5a86, 0xc8963c], n = 6, m = 5; if (q < 2) return WEAR.sheet(b, x, w, h, R, q, L); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { linen(b, vary(C[(i * 3 + j * 5 + (i * j) % 3) % 8], R, .06)); skin(b, 2, 2, (u, v) => { const X = x + (i + u) / n * w, k = 1 - (j + v) / m; return [X, L(X) - .01 - k * h, (.05 * sin((i + u) / n * 7 + 1) + .008 * sin(u * PI) * sin(v * PI)) * (.3 + k)]; }); } },
  shirt: (b, x, w, h, R, q, L) => { const m = x + w / 2, y = L(m) - .02, k = q > 1 ? 10 : 4; sleeve(b, q > 1 ? [[y - h, m, .24, .055], [y - h * .7, m, .225, .06], [y - h * .35, m, .215, .06], [y - .1, m, .225, .05], [y - .02, m, .2, .03], [y, m, .1, .025]] : [[y - h, m, .24, .05], [y, m, .2, .03]], k);
    for (const s of [-1, 1]) sleeve(b, q > 1 ? [[y - .56, m + s * .33, .045, .03], [y - .36, m + s * .31, .058, .036], [y - .16, m + s * .26, .068, .04], [y - .05, m + s * .2, .06, .034], [y - .02, m + s * .15, .04, .02]] : [[y - .56, m + s * .33, .045, .03], [y - .04, m + s * .2, .06, .03]], q > 1 ? 7 : 3); if (q > 1) { b.s(0xe8e2d2, .6); for (let i = 0; i < 4; i++) b.cb(m, y - .12 - i * .13, .062, .014, .014, .006); } },
  pants: (b, x, w, h, R, q, L) => { const m = x + w / 2, y = L(m) - .02; for (const s of [-1, 1]) sleeve(b, q > 1 ? [[y - h, m + s * .13, .075, .04], [y - h * .7, m + s * .12, .078, .05], [y - h * .4, m + s * .105, .095, .055], [y - .06, m + s * .1, .105, .045], [y, m + s * .1, .102, .02]] : [[y - h, m + s * .13, .075, .04], [y, m + s * .1, .1, .03]], q > 1 ? 8 : 4); },
  socks: (b, x, w, h, R, q, L) => { for (let i = 0; i < 4; i++) { const X = x + .06 + i * .16, y = L(X) - .01; if (i === 2 && R() < .7) continue; sleeve(b, [[y - .24, X, .034, .016], [y - .1, X, .034, .018], [y, X, .036, .012]], q > 1 ? 6 : 3); if (q > 1) tube(b, [[X, y - .23, 0], [X + .02, y - .27, .004], [X + .1, y - .285, .008]], .025, 6); } },
  gown: (b, x, w, h, R, q, L) => { const m = x + w / 2, y = L(m) - .02; sleeve(b, q > 1 ? [[y - h * 1.15, m, .34, .09], [y - h * .8, m, .28, .08], [y - h * .45, m, .19, .06], [y - .2, m, .17, .055], [y - .04, m, .16, .035], [y, m, .08, .02]] : [[y - h * 1.15, m, .34, .08], [y, m, .14, .03]], q > 1 ? 12 : 4); for (const s of [-1, 1]) sleeve(b, [[y - .22, m + s * .24, .07, .04], [y - .03, m + s * .15, .05, .025]], q > 1 ? 7 : 3); },
};
const KINDS = [['sheet', 1.3, 1.25], ['shirt', .8, .8], ['pants', .62, .95], ['socks', .66, .3], ['gown', .8, 1.0], ['sheet', .62, .72], ['shirt', .8, .7], ['quilt', 1.5, 1.3]];
const HUES = [0xf2efe6, 0xe8e2d2, 0x8fb0c4, 0xf4f1e8, 0xc88a7c, 0xe2cc8e, 0xa8423a, 0x55768f, 0xf2efe6, 0xb8c4b0, 0x4a6a5a];
// words: what hangs side by side from x on, on a line whose height is L(x)
export const pegged = (b, R, L, x, words, q) => {
  for (const w of words.split(' ')) {
    const [kind, W, H] = w === 'small' ? KINDS[5] : KINDS.find(e => e[0] === w), h = H * (.9 + R() * .25), c = vary(R.pick(HUES), R, .06), i = b.n;
    if (!q) { linen(b, c); const f = kind === 'sheet' ? 1 : .7, a = x + W * (1 - f) / 2, e = a + W * f; b.quad([a, L(x) - h, 0], [e, L(x) - h, 0], [e, L(e), 0], [a, L(a), 0]); airy(b, i, L, h); x += W + .12; continue; }
    linen(b, c); WEAR[kind](b, x, W, h, R, q, L); airy(b, i, L, kind === 'sheet' ? 1.2 : 1.5);
    if (q > 1) { b.s(0xc0a274, .8); for (const u of kind === 'socks' ? [.06, .22, .54] : [.1, W - .1]) { const X = x + u + (kind === 'shirt' ? (u < .2 ? .12 : -.12) : 0), y = L(X); b.box(X - .007, y - .055, -.011, X + .007, y + .028, .011, 'b'); } }
    x += W + .1 + R() * .12;
  }
};
[[81, 'sheet shirt socks pants sheet gown shirt small'], [97, 'shirt shirt pants small sheet socks gown sheet'], [59, 'gown quilt socks shirt small pants shirt small']].forEach(([seed, words], k) => street('wash' + k, [26, 80, 280], (b, q) => {
  const R = rng(seed), m = q > 1 ? 16 : q ? 6 : 4, X = i => -5 + i / m * 10; hemp(b, 0xb8ad94);
  for (let i = 0; i < m; i++) { const a = X(i), c = X(i + 1), back = x => .1 - .02 * (1 - (x / 5) ** 2); q > 1 ? b.cyl([a, LINE(a), 0], [c, LINE(c), 0], .006, .006, 4, 0) : b.bar([a, LINE(a), 0], [c, LINE(c), 0], .014); if (q > 1) b.bar([a, back(a), 0], [c, back(c), 0], .007); }
  if (q > 1) for (const s of [-1, 1]) { iron(b, 0x5a6264, { metal: .6 }); ring(b, [s * 4.99, .05, 0], [0, 0, 1], .05, .01, 14, 5); b.bar([s * 5.0, .05, -.02], [s * 5.2, .05, -.02], .012); b.bar([s * 5.0, .05, .02], [s * 5.2, .05, .02], .012); }
  pegged(b, R, LINE, -4.45, words, q);
}));

// ---- flags on a string, made from old shirts
street('bunting', [26, 80, 220], (b, q) => {
  const y = x => -.8 * (1 - (x / 5) ** 2), C = [0xc8782a, 0xb03a40, 0xd8b03a, 0x3a7a72, 0xe2dcc8, 0x7a4a78, 0x4a6a8a], n = q ? 25 : 12, m = q > 1 ? 14 : 6; hemp(b, 0x8a7a5a); for (let i = 0; i < m; i++) { const a = -5 + i / m * 10, c = -5 + (i + 1) / m * 10; b.bar([a, y(a), 0], [c, y(c), 0], .01); }
  for (let i = 0; i < n; i++) { const x = -4.8 + i / (n - 1) * 9.6, t = y(x), w = q ? .15 : .22, l = .34, j = b.n; linen(b, C[i * 5 % 7]); if (q > 1) skin(b, 2, 3, (u, v) => { const k = 1 - v; return [x + (u - .5) * 2 * w * (1 - k * .96), t - k * l + .002, .02 * sin(k * 4 + i) * k]; }); else b.tri([x - w, t, 0], [x, t - l, 0], [x + w, t, 0]); for (let k = j; k < b.n; k++) b.U[k * 2] = clamp((t - b.P[k * 3 + 1]) / l) * .6; }
}, 1);

// ---- a beam with a pulley over a loading door, a load that is on its way
street('hoist', [26, 90, 420], (b, q) => {
  const R = rng(12); if (!q) { b.s(0x3a2e24, .9); b.box(-.11, -.12, 0, .11, .12, 1.7, 'k'); b.bar([0, -1, .02], [0, -.06, 1.0], .1); b.bar([0, -.3, 1.5], [0, -4.4, 1.5], .03); b.s(0x8a6f4c, .9); b.box(-.4, -5, 1.1, .4, -4.3, 1.9); return; }
  const beam = () => oak(b, vary(0x5a4a3c, R, .1), { wear: .8 }); beam(); b.bev(-.1, -.12, 0, .1, .12, 1.72, .012, 'k'); plank(b, [0, -1.02, .04], [0, -.1, 1.02], .1, .12); b.bev(-.07, -1.2, 0, .07, -.12, .09, .01, 'k'); iron(b); b.box(-.107, -.128, 1.56, .107, .128, 1.6, ''); if (q > 1) { for (const z of [.12, 1.02]) b.box(-.107, -.128, z, .107, .128, z + .035, ''); for (const [y, z] of [[-.94, .075], [-.2, .95]]) b.cyl([-.066, y, z], [.066, y, z], .016, .016, 7, 3); }
  // the block: two cheeks, a wheel between them
  const by = -.34; b.bar([0, -.12, 1.5], [0, by + .14, 1.5], .022); oak(b, 0x7a6248); for (const s of q > 1 ? [-1, 1] : [1]) cut(b, s * .045, .022, [[1.5 - .1, by + .02], [1.5 - .06, by + .14], [1.5 + .06, by + .14], [1.5 + .1, by + .02], [1.5 + .06, by - .13], [1.5 - .06, by - .13]]); iron(b, 0x4a4e50, { metal: .6 }); b.cyl([-.028, by, 1.5], [.028, by, 1.5], .085, .085, q > 1 ? 14 : 6, 3); if (q > 1) b.cyl([-.07, by, 1.5], [.07, by, 1.5], .014, .014, 7, 3);
  hemp(b, 0xa8946c); const rope = (P, r) => q > 1 ? tube(b, P, r, 5) : b.bar(P[0], P[P.length - 1], r * 2); rope([[0, by, 1.588], [.0, -4.2, 1.588]], .013); rope([[0, by, 1.412], [0, -1.8, 1.36], [-.02, -2.9, 1.2], [0, -3.3, .9]], .011);
  if (q > 1) for (let i = 0; i < 3; i++) ring(b, [.02 * i, -3.36 - i * .02, .88], [.4, .3, 1], .09 + i * .008, .012, 14, 4);
  // sacks in a net, or crates with straw on a hook
  iron(b); if (q > 1) { ring(b, [0, -4.24, 1.588], [1, 0, 0], .035, .01, 10, 5); tube(b, curve([[0, -4.27, 1.588], [0, -4.34, 1.588], [0, -4.4, 1.62], [0, -4.37, 1.66]], 3), .01, 5); }
  put(b, 0, -5.12, 1.588, .5, 1, () => { crate(b, R, .78, .6, .5, 0x94784f); hemp(b, 0xa8946c); for (const [x, z] of [[-.39, .3], [.39, .3], [.39, -.3], [-.39, -.3]]) { rope([[x, 0, z], [x, .5, z], [0, .74, 0]], .009); } if (q > 1) { sack(b, R, -.16, .44, .02, .17, .32, q, 0xa8946a); sack(b, R, .19, .44, -.03, .16, .28, q, 0x94805a); } });
});
// ---- anchors that hold old walls together, S and X by turns, rust below them
street('ties', [22, 70, 260], (b, q) => {
  [-1.6, 0, 1.6].forEach((x, i) => { iron(b, 0x26292a); if (i & 1) { for (const s of [-1, 1]) q > 1 ? plank(b, [x - s * .28, -.3, .03], [x + s * .28, .3, .03], .06, .022, [0, 0, 1]) : b.bar([x - s * .28, -.3, .03], [x + s * .28, .3, .03], .06, .03); }
    else if (q > 1) tube(b, curve([[x + .1, .26, .035], [x + .17, .32, .035], [x + .13, .41, .035], [x, .43, .035], [x - .14, .34, .035], [x - .12, .15, .035], [x, 0, .035], [x + .12, -.15, .035], [x + .14, -.34, .035], [x, -.43, .035], [x - .13, -.41, .035], [x - .17, -.32, .035], [x - .1, -.26, .035]], 3), (t, a) => .024 + .008 * abs(cos(a)), 6); else b.bar([x, -.42, .03], [x, .42, .03], .08, .03);
    if (!q) return; b.cyl([x, 0, 0], [x, 0, .07], .085, .07, q > 1 ? 14 : 6, 2); if (q > 1) { b.cyl([x, 0, .07], [x, 0, .1], .038, .036, 6, 2); b.cyl([x, 0, .1], [x, 0, .125], .018, .016, 8, 2); b.s(0x6a3c24, .9); for (const e of [-.035, .01, .045]) b.quad([x + e - .006, -.5 - R3(e + x) * .5, .004], [x + e + .006, -.5 - R3(e + x) * .5, .004], [x + e + .012, -.07, .006], [x + e - .012, -.07, .006]); } });
}, 1);
const R3 = x => abs(sin(x * 91.7));

// ---- ivy that has climbed a wall: five metres wide, nine high
const edge = y => 2.5 * (1 - (y / 9.3) ** 1.6) * (.86 + .14 * sin(y * 1.9 + 1)) + .18 * sin(y * 4.1);
street('ivy', [22, 70, 240], (b, q) => {
  const R = rng(17), C = [0x4c6a34, 0x5f7c3a, 0x3f5c30, 0x55743a]; if (q) { b.scan('bark', 0x8a7a64, { own: true, wear: .3 }); for (const [x, e, h] of [[-.2, -1.5, 5.2], [0, .3, 7.4], [.25, 1.6, 4.6], [.1, -.7, 6.4], [-.05, .9, 5.8]]) { const P = Array.from({ length: q > 1 ? 9 : 4 }, (_, i, n = q > 1 ? 8 : 3) => { const t = i / n; return [lerp(x, e, t ** 1.3) + .07 * sin(t * 13 + e), t * h, .035]; }); tube(b, P, t => .045 * (1 - t) + .008, q > 1 ? 6 : 3); } }
  const n = [130, 560, 2900][q], dark = n * .28; for (let i = 0; i < n; i++) {
    const back = i < dark, y = R() ** 1.3 * 9, w = max(.12, edge(y)), x = (R() * 2 - 1) * w * (back ? .94 : 1), k = abs(x) / w, l = [.52, .27, .115][q] * (.7 + R() * .6) * (back ? 1.9 : 1), g = (R() - .5) * 2.4, z = back ? .02 + R() * .03 : .06 + (1 - k * k) * .15 * R() + (q > 1 ? 0 : -.03), c = back ? 0x2f4a26 : R() < .04 + .25 * max(0, k - .75) + (y > 6.5 ? .1 : 0) ? R.pick([0xb0502c, 0xc88a34, 0x9a3a28]) : C[R() * 4 | 0]; grow(b, vary(c, R, .16));
    leaf(b, [x, y, z], [sin(g), -cos(g) * .9, .22 + R() * .3], l, l * .95, [0, .35, 1]);
  }
}, 1);

// ---- two wheels, two shafts and whatever has to go somewhere: milk, pumpkins, clean washing with a cat in it
const CART = [0x3f5a4c, 0x7a4632, 0x40566c];
[0, 1, 2].forEach(k => street('handcart' + k, [20, 62, 170], (b, q) => {
  const R = rng(5 + k), pen = () => paint(b, vary(CART[k], R, .08), { size: .7 }); if (!q) { b.s(CART[k], .8); b.box(-.55, .58, -.8, .55, .94, .8, ''); b.s(0x5a4632, .8); for (const s of [-1, 1]) { b.bar([s * .5, .62, .7], [s * .42, .8, 1.75], .05); b.cyl([s * .62, .42, .1], [s * .68, .42, .1], .42, .42, 8, 3); } b.s([0xb8bec0, 0xc8701e, 0xe8e2d6][k], .7); b.box(-.4, .94, -.6, .4, 1.2, .5, 'b'); return; }
  // floor and sides of boards, corner posts, irons
  for (let i = 0; i < (q > 1 ? 6 : 1); i++) { const w = 1.1 / (q > 1 ? 6 : 1), x = -.55 + i * w; pen(); q > 1 ? b.bev(x + .003, .6, -.8, x + w - .003, .64, .8, .004) : b.box(x, .6, -.8, x + w, .64, .8); }
  for (const s of [-1, 1]) for (const y of [.65, .79]) { pen(); b.bev(s * .54 - .013, y, -.8, s * .54 + .013, y + .13, .8, q > 1 ? .004 : .001); } for (const y of [.65, .79]) { pen(); b.bev(-.53, y, -.81, .53, y + .13, -.784, q > 1 ? .004 : .001); } if (q > 1) { iron(b); for (const s of [-1, 1]) for (const z of [-.76, 0, .74]) b.box(s * .553 - .006, .58, z, s * .553 + .006, .95, z + .035); }
  wood(b, R, 0x7a6044); for (const s of [-1, 1]) { plank(b, [s * .47, .57, -.76], [s * .44, .72, 1.1], .055, .06); plank(b, [s * .44, .72, 1.08], [s * .43, .82, 1.76], .045, .045); plank(b, [s * .4, .58, .62], [s * .4, 0, .7], .05, .05); if (q > 1) b.box(s * .4 - .06, 0, .64, s * .4 + .06, .02, .76); } b.cyl([-.47, .8, 1.68], [.47, .8, 1.68], .02, .02, q > 1 ? 9 : 4, 3); iron(b); b.cyl([-.7, .42, .06], [.7, .42, .06], .022, .022, q > 1 ? 8 : 4, 3); for (const s of [-1, 1]) b.box(s * .42 - .03, .4, -.02, s * .42 + .03, .6, .14, 't');
  for (const s of [-1, 1]) q > 1 ? wheel(b, [s * .645, .42, .06], [1, 0, 0], .42, .05, 10, 20) : (iron(b), ring(b, [s * .645, .42, .06], [1, 0, 0], .4, .025, 12, 3), oak(b), [0, 1, 2].forEach(i => { const a = i * PI / 3, c = cos(a) * .38, d = sin(a) * .38; b.bar([s * .645, .42 - d, .06 - c], [s * .645, .42 + d, .06 + c], .035); }));
  put(b, 0, .64, 0, 0, 1, () => {
    if (k === 0) { churn(b, -.27, -.42, .62, q); churn(b, .2, -.46, .62, q, 1); churn(b, -.05, -.02, .5, q); put(b, .3, 0, .3, .1, 1, () => bottles(b, R, q)); if (q > 1) { b.scan('stucco', 0x9a8a68, { own: true, size: .25, wear: .5 }); skin(b, 8, 5, (u, v) => [-.5 + u * .42, .03 + .02 * sin(u * 9) * sin(v * 7), .72 - v * .5]); } }
    else if (k === 1) { for (const [x, z, r, c] of [[-.26, -.5, .2, 0xc8641e], [.2, -.48, .18, 0xd07a24], [-.05, -.12, .19, 0xc05a1c], [.32, -.1, .13, 0xb8b07a], [-.36, .02, .13, 0xd88a2c], [-.02, -.36, .16, 0xc86a20]]) pumpkin(b, R, x, r === .16 ? .26 : 0, z, r, c, q); for (const [x, z] of [[-.3, .36], [-.06, .42], [-.18, .6]]) cabbage(b, R, x, .01, z, .12, q); basket(b, .26, 0, .42, .2, .22, q); b.s(0xa8322a, .4, .3, M.fruit, 0, .6); b.quad(...[[-.13, .13], [.13, .13], [.13, -.13], [-.13, -.13]].map(([x, z]) => [.26 + x, .19, .42 + z]), [0, 0, .26, .26]); if (q > 1) for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .045 * sqrt(i + .5); b.s(vary(R.pick([0xa8241e, 0xb8442a, 0x9aa03a]), R, .1), .35); turn(b, [[0, -.5], [.8, -.3], [1, .1], [.6, .75], [0, .7]], 7, .26 + cos(a) * r, .225 - i * .002, .42 + sin(a) * r, .037); } }
    else { for (const [x, z, a] of [[-.25, -.42, .1], [.26, -.38, -.1], [-.02, .28, .05]]) put(b, x, 0, z, a, 1, () => { basket(b, 0, 0, 0, .25, .3, q, 0xb08a52, .85); folded(b, R, z > 0 ? 0 : 1, q); }); if (q > 1) put(b, -.02, .3, .28, .6, .85, () => cat(b, { pose: 1, c: [0xc8843c, 0x9a5a24, 0xf0e4d0], g: 1.6 })); }
  });
}));
export const pumpkin = (b, R, x, y, z, r, c, q) => { b.scan('stucco', vary(c, R, .08), { own: true, size: .5, wear: .3, rough: .5 }); if (q < 2) { turn(b, [[0, 0], [.8, .1], [1, .7], [.7, 1.25], [0, 1.3]], 7, x, y, z, r); return; } skin(b, 30, 6, (u, v) => { const a = -u * T, e = v * PI, k = sin(e) * (1 - .1 * abs(sin(a * 5))); return [x + cos(a) * r * k, y + r * .74 * (1 - cos(e)) * (1 - .12 * (1 - sin(e)) * v), z + sin(a) * r * k]; }); b.s(0x7a7a48, .9); tube(b, [[x, y + r * 1.3, z], [x + r * .06, y + r * 1.55, z], [x + r * .3, y + r * 1.72, z + r * .1]], t => r * (.13 - .05 * t), 6); };
// folded sheets in a basket
const folded = (b, R, k, q) => { for (let i = 0; i < (q > 1 ? 4 : 1); i++) { const w = .32 - i * .02, y = .22 + i * (q > 1 ? .045 : .12), h = q > 1 ? .045 : .16; linen(b, vary([0xf0ece2, 0xe6ddc8, 0x9ab4c4, 0xf4f0e6][(i + k * 2) % 4], R, .04)); put(b, (R() - .5) * .03, y, (R() - .5) * .03, (R() - .5) * .3, 1, () => { q > 1 ? b.bev(-w / 2, 0, -.15, w / 2, h - .003, .15, .016) : b.box(-w / 2, 0, -.15, w / 2, h, .15, 'b'); }); } for (let i = 0, j = b.n; j < b.n; i++, j++) b.U[j * 2] = 0; };

// ---- milk churns as high as a table, lids with a grip; bottles in a crate
const churn = (b, x, z, h, q, open = 0) => { zinc(b, 0xa8b0b2); const n = q > 1 ? 18 : 7, r = h * .24, L = q > 1 ? [[.92, 0], [1, .012], [1, .06], [.97, .066], [.97, .6], [1, .61], [1, .64], [.86, .7], [.6, .8], [.58, .86], [.62, .88], [.72, .92], [.74, .94]] : [[1, 0], [.97, .62], [.6, .8], [.6, .88], [.74, .94]]; turn(b, L.map(([a, v]) => [a * r, v * h]), n, x, 0, z);
  if (!open) turn(b, [[.76, .93], [.78, .95], [.78, .975], [.5, .985], [.44, .995], [0, 1]].map(([a, v]) => [a * r, v * h]), n, x, 0, z); else { b.s(0xf4f1e6, .25); turn(b, [[r * .7, h * .9], [0, h * .9]], n, x, 0, z); } if (q < 2) return;
  iron(b, 0x7a8284, { metal: .7 }); for (const s of [-1, 1]) tube(b, curve([[x + s * r * .72, h * .74, z], [x + s * r * 1.12, h * .77, z], [x + s * r * 1.1, h * .87, z], [x + s * r * .64, h * .89, z]], 3), h * .012, 6); if (!open) tube(b, curve([[x - r * .4, h * .985, z], [x - r * .36, h * 1.05, z], [x + r * .36, h * 1.05, z], [x + r * .4, h * .985, z]], 3), h * .012, 6); brass(b); b.box(x - r * .22, h * .42, z + r * .93, x + r * .22, h * .5, z + r * .99, 'k'); };
const bottles = (b, R, q) => { crate(b, R, .4, .3, .2, 0x8a6f4c); const n = q > 1 ? 12 : 1; if (n < 2) { b.s(0xf0ece0, .3); b.box(-.17, .06, -.12, .17, .27, .12, 'b'); return; } for (let i = 0; i < n; i++) { const x = -.14 + (i % 4) * .093, z = -.093 + floor(i / 4) * .093; b.s(i === 7 ? 0xb8c8c4 : 0xf4f1e6, .12); turn(b, [[.036, 0], [.037, .15], [.02, .2], [.019, .225]], 9, x, .03, z); b.s([0xc8d0d2, 0xb8322a, 0xc8a23a][i % 3], .3, .6); turn(b, [[.021, .222], [.021, .232], [0, .234]], 9, x, .03, z); } };
street('churns', [20, 60, 150], (b, q) => { const R = rng(8); if (!q) { b.s(0xaab2b4, .4, .5); for (const [x, z, h] of [[-.36, .26, .72], [.1, .22, .72], [-.12, .6, .6]]) b.cyl([x, 0, z], [x, h, z], h * .24, h * .2, 6, 2); b.s(0x8a6f4c, .9); b.box(.4, 0, .1, .8, .26, .4, 'b'); return; } churn(b, -.36, .26, .72, q); churn(b, .1, .22, .72, q, 1); churn(b, -.12, .62, .6, q); put(b, .62, 0, .28, .08, 1, () => bottles(b, R, q)); if (q > 1) { zinc(b); turn(b, [[.13, 0], [.135, .012], [.1, .03], [.05, .04], [0, .042]], 16, .2, .001, .62); put(b, .5, 0, .68, .4, .92, () => cat(b, { pose: 0, c: [0x3a3634, 0x2a2624, 0xf0ece4], g: 1.7 })); } }, 1);

// ---- coal for the week: sacks, what fell out of them, a shovel, a scuttle
street('sacks', [20, 60, 150], (b, q) => {
  const R = rng(7); if (!q) { b.s(0x3f3932, .95); b.box(-.66, 0, .06, .36, .52, .86, 'b'); b.s(0x17181c, .5); b.box(.3, 0, .24, .9, .12, .8, 'b'); return; }
  for (const [x, y, z, a, h, c] of [[-.42, 0, .3, .2, .62, 0x4a443a], [.1, 0, .27, -.3, .58, 0x544c40], [-.14, 0, .72, .9, .6, 0x4e463a], [-.18, .48, .36, .5, .5, 0x453f36]]) put(b, x, y, z, a, 1, () => sack(b, R, 0, 0, 0, .25, h, q, c));
  const coal = () => b.scan('rock', 0x17171a, { own: true, size: .3, wear: .1, moss: 0, rough: .45 }); coal(); turn(b, [[.34, 0], [.2, .1], [0, .15]], q > 1 ? 14 : 7, .6, 0, .54); if (q < 2) return;
  for (let i = 0; i < 64; i++) { const a = i * 2.4, r = .4 * sqrt((i + .5) / 64) * (1 + R() * .3), s = .017 + R() * .022, y = max(0, .15 - r * .42); coal(); put(b, .6 + cos(a) * r, y, .54 + sin(a) * r, R() * 6, 1, () => { const f = () => .75 + R() * .5, P = [[-s * f(), 0, s * f()], [s * f(), 0, s * f()], [s * f(), 0, -s * f()], [-s * f(), 0, -s * f()]], q2 = P.map(([x, , z]) => [x * (.5 + R() * .4), s * (1 + R() * .7), z * (.5 + R() * .4)]); for (let j = 0; j < 4; j++) b.quad(P[j], P[(j + 1) % 4], q2[(j + 1) % 4], q2[j]); b.quad(...q2); }); }
  wood(b, R, 0x94784f); b.cyl([.72, .06, .5], [.98, 1.02, .1], .016, .018, 8, 2); iron(b, 0x3a3f42, { metal: .5 }); put(b, .64, .1, .62, 2.6, 1, () => { skin(b, 6, 4, (u, v) => { const x = (u - .5) * .26; return [x, .02 + .05 * (2 * u - 1) ** 2 + v * .1, .16 - v * .32]; }); }); put(b, 1.0, 0, .62, .5, 1, () => { iron(b, 0x24282a); turn(b, [[.1, 0], [.12, .02], [.15, .22], [.16, .26], [.145, .25], [.12, .1]], 16); tube(b, curve([[-.155, .24, 0], [-.1, .36, 0], [.1, .36, 0], [.155, .24, 0]], 3), .007, 5); });
}, 1);

// ---- the ladder of a sweep, brushes, a line with a weight, a bag of soot; a bucket for the windows
street('ladder', [20, 62, 170], (b, q) => {
  const R = rng(3), P = (s, t) => [s * (.25 - .04 * t), 4.6 * t, 1.12 - 1.06 * t]; if (!q) { b.s(0x9a7e54, .85); for (const s of [-1, 1]) b.bar(P(s, 0), P(s, 1), .06); for (let i = 1; i < 14; i += 2) b.bar(P(-1, i / 14), P(1, i / 14), .04); b.s(0x202020, .9); b.box(-.72, 1.7, .02, -.44, 2.05, .2); return; }
  wood(b, R, 0xa88a5c); for (const s of [-1, 1]) plank(b, P(s, 0), P(s, 1), .07, .034, [1, 0, 0]); for (let i = 1; i < 15; i++) { const t = i / 15; wood(b, R, 0xb09468); const a = P(-1.06, t), c = P(1.06, t); q > 1 ? b.cyl(a, c, .017, .017, 7, 3) : b.bar(a, c, .03); }
  // the round brush of wire on its canes, a flat one, the ball on its line
  oak(b, 0x8a6a44); b.cyl([-.64, 0, .5], [-.56, 1.86, .1], .013, .012, q > 1 ? 7 : 4, 0); const o = [-.553, 1.9, .092]; b.s(0x17161a, .9); const n = q > 1 ? 56 : 12; for (let i = 0; i < n; i++) { const a = i / n * T, k = .2 + R() * .05, h = (R() - .5) * .05; b.bar([o[0], o[1] + h, o[2]], [o[0] + cos(a) * k, o[1] + h * 1.6, o[2] + sin(a) * k * .5], q > 1 ? .0035 : .02); }
  if (q < 2) { pail(b, .62, 0, .8, .15, .28, q); return; }
  iron(b); turn(b, [[.02, -.03], [.03, -.02], [.03, .02], [.02, .03]], 9, ...o); hemp(b, 0x6a5c44); for (let i = 0; i < 5; i++) ring(b, [-.72, .03 + i * .022, .82], [.03 * (i - 2), 1, .05], .17 - (i % 2) * .014, .011, 18, 5); iron(b, 0x24282a); turn(b, [[0, 0], [.045, .02], [.062, .06], [.045, .1], [.012, .12], [.01, .15], [0, .152]], 14, -.5, 0, .9);
  sack(b, R, .55, 0, .34, .2, .46, q, 0x34302c); pail(b, .66, 0, .84, .15, .28, q); b.s(0xd8cba0, .9); put(b, .62, .24, .86, .4, 1, () => { b.bev(-.07, 0, -.05, .07, .06, .05, .02); }); linen(b, 0x8aa0a8); skin(b, 5, 5, (u, v) => { const x = (u - .5) * .2; return [.78 + .02 * (1 - v), .28 - (1 - v) * .2, .84 + x + .01 * sin(u * 9)]; }); for (let k = 1; k <= 36; k++) b.U[(b.n - k) * 2] = 0;
});
