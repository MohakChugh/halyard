// What one sees in Carillon with the head tipped back: aerials and weathervanes on the chimneys, and the lights over the crossings, where people listen first when there is fog.
// Aerial: its chimney is on the side of -x. Vane: its foot on the cap of a chimney, it looks along +x. q: 2 for whoever stands beside it, 1 from the next roof, 0 from the end of the street.
import { M } from '../prefabs.js';
import { T, brass, clamp, curve, hemp, iron, lerp, onBoard, ring, skin, street, text, tube } from './carillon_kit.js';
import { put } from './carillon_bits.js';
import { cut, turn, zinc } from './carillon_goods.js';
const { sin, cos, PI, abs, hypot, min, floor } = Math;

// the wind of this city comes from the moors: every weathervane says so
export const WIND = 2.36;

// a body from rings [z, y, half its width, half its height], from its tail to its nose; m rings more between two of them
const hull = (b, n, L, lie = 0, m = n > 8 ? 2 : 1) => skin(b, n, (L.length - 1) * m, (u, v) => {
  const k = v * (L.length - 1), i = min(L.length - 2, floor(k + 1e-6)), t = clamp(k - i), g = j => L[clamp(j, 0, L.length - 1)], a = -u * T;
  const [z, y, w, h] = L[i].map((q, j) => { const o = g(i - 1)[j], r = g(i + 1)[j], s = g(i + 2)[j]; return .5 * (2 * q + (r - o) * t + (2 * o - 5 * q + 4 * r - s) * t * t + (3 * q - o - 3 * r + s) * t ** 3); });
  const p = g(t > .5 ? i + 1 : i - (t < .01)), r = g(i + 1 + (t > .5)), d = hypot(r[0] - p[0], r[1] - p[1]) || 1; return [cos(a) * w, y + sin(a) * h * (r[0] - p[0]) / d, z - sin(a) * h * (r[1] - p[1]) / d];
}, lie);
// a blade along points: w wide in its middle, t thick, its edges round
const blade = (b, P, w, t, n = 6) => tube(b, P, (k, a) => { const e = w * sin(PI * clamp(.12 + k * .8)) ** .7; return hypot(cos(a) * e, sin(a) * t); }, n);
const gilt = b => brass(b, 0xcf9f3c, .27), patina = (b, c = 0x7fb09c) => b.scan('verdigris', c, { own: true, moss: 0, wear: .3, size: .6, metal: .5, rough: .42 });

// ---- an aerial, held to the chimney by two straps
street('aerial', [24, 70, 210], (b, q) => {
  if (!q) { b.s(0x8d9496, .5, .6); b.bar([0, -.3, 0], [0, 2.3, 0], .036); b.bar([-.6, 2.2, 0], [.75, 2.2, 0], .024); for (let i = 0; i < 6; i++) b.bar([-.5 + i * .23, 2.2, -.3 + i * .025], [-.5 + i * .23, 2.2, .3 - i * .025], .014); return; }
  const f = q > 1, rod = (p, r, w, n = 5) => b.cyl(p, r, w, w, f ? n : 3, f ? 3 : 0); zinc(b, 0xa2aaac);
  b.cyl([0, -.42, 0], [0, 2.36, 0], .019, .016, f ? 9 : 4, 3); rod([-.64, 2.2, .026], [.8, 2.2, .026], .0115, 6);
  for (let i = 0; i < 7; i++) { const x = -.3 + i * .175, l = .3 - i * .024; rod([x, 2.206, .026 - l], [x, 2.206, .026 + l], .0055); if (f) b.box(x - .013, 2.186, .01, x + .013, 2.219, .042, ''); }
  for (const h of [-.11, 0, .11]) rod([-.6, 2.2 + h, -.34], [-.6, 2.2 + h, .39], .0055); b.bar([-.6, 2.07, .026], [-.6, 2.33, .026], .013);
  // the loop the cable starts from
  const X = -.44, Y = 2.225, l = .27; if (f) tube(b, curve([[X, Y, .026], [X, Y, .026 + l], [X, Y + .02, .05 + l], [X, Y + .045, .026 + l], [X, Y + .045, .026 - l], [X, Y + .02, .002 - l], [X, Y, .026 - l], [X, Y, .02]], 3), .0055, 5); else for (const h of [0, .045]) b.bar([X, Y + h, -l], [X, Y + h, l], .011);
  // a smaller one below, for the stories from the other side of the Sound
  put(b, 0, 1.52, 0, PI / 2 + .3, 1, () => { zinc(b, 0x959da0); rod([-.3, 0, .026], [.36, 0, .026], .009); for (let i = 0; i < 4; i++) rod([-.24 + i * .18, .004, -.13 + i * .012], [-.24 + i * .18, .004, .18 - i * .012], .0045); });
  if (!f) return;
  b.s(0x1b1c1d, .7); b.box(X - .03, 2.2, .005, X + .03, 2.262, .055, ''); tube(b, curve([[X, 2.2, .04], [X + .06, 2.12, .05], [-.2, 2.13, .044], [-.05, 2.1, .03], [.024, 1.9, .008], [.026, 1.56, .004], [.05, 1.2, .02], [.024, .9, .006], [.026, .5, .004], [.024, .1, .004], [.04, -.3, .02], [-.06, -.46, .09], [-.2, -.6, .13]], 3), .0055, 5);
  for (const y of [1.72, .92, .52, .14]) b.cyl([.003, y, 0], [.003, y + .018, 0], .029, .029, 7, 0);
  // clamps and straps, with the rust that runs from their bolts
  iron(b, 0x6e6a64, { wear: .9, metal: .5 }); for (const [x, y, z] of [[0, 2.2, .012], [0, 1.52, .012]]) b.box(x - .03, y - .034, z - .04, x + .03, y + .034, z + .034, '');
  for (const y of [-.3, .2]) { b.bar([-.16, y, -.03], [.024, y, -.024], .03, .006); b.bar([-.16, y, .03], [.024, y, .024], .03, .006); b.bar([.022, y, -.03], [.022, y, .03], .03, .006); for (const z of [-.036, .036]) b.cyl([-.03, y, z], [-.03, y, z * 1.5], .009, .009, 6, 2); }
  // wires that keep it upright in the gales
  hemp(b, 0x6b6f70); for (const [x, z] of [[-.75, .55], [-.75, -.55], [.35, .1]]) b.cyl([0, 1.44, 0], [x, -.62, z], .003, .003, 3, 0); zinc(b); turn(b, [[.019, -.012], [.034, -.008], [.034, .008], [.019, .012]], 9, 0, 1.44, 0);
}, 1);

// ---- weathervanes. Figures look along +z here
const COCK = (b, q) => {
  const n = q > 1 ? 14 : 6; gilt(b);
  hull(b, n, [[-.33, .3, .012, .03], [-.26, .235, .045, .085], [-.14, .175, .072, .12], [0, .165, .08, .128], [.11, .215, .072, .115], [.185, .31, .055, .085], [.215, .4, .04, .056], [.235, .475, .034, .044], [.272, .522, .033, .036], [.312, .522, .02, .024], [.33, .518, .006, .008]]);
  // five sickles for a tail, one over the other
  const S = [[.5, -.72, .13], [.62, -.7, .3], [.7, -.62, .46], [.7, -.5, .56], [.62, -.38, .56]]; S.forEach(([up, z, y], i) => blade(b, curve([[0, .29, -.27], [(i % 2 - .5) * .012, lerp(.29, up, .72) + .02, lerp(-.3, z, .42)], [(i % 2 - .5) * .02, up, lerp(-.3, z, .8)], [(i % 2 - .5) * .02, y, z]], q > 1 ? 5 : 2), .034, .007, q > 1 ? 6 : 4));
  // wings: three rows of feathers
  for (const e of [1, -1]) for (let i = 0; i < (q > 1 ? 4 : 2); i++) blade(b, curve([[e * .075, .25 - i * .035, .1 - i * .02], [e * (.092 - i * .004), .2 - i * .03, -.03], [e * .07, .17 - i * .012 + .03, -.2 - i * .02]], q > 1 ? 4 : 2), .036, .008, q > 1 ? 6 : 4);
  // comb, wattle, beak
  b.s(0xb0512c, .34, .85); for (const [z, y, r] of [[.225, .56, .026], [.258, .584, .032], [.294, .572, .024]]) b.cyl([-.008, y, z], [.008, y, z], r, r, q > 1 ? 12 : 5, 3); for (const [z, y] of [[.3, .474], [.282, .468]]) b.cyl([-.008, y, z], [.008, y, z], .021, .021, q > 1 ? 10 : 5, 3);
  gilt(b); b.cyl([0, .52, .322], [0, .508, .392], .017, .002, q > 1 ? 8 : 4, 0); for (const z of [-.03, .05]) { b.bar([0, .07, z], [0, -.04, z + .02], .016); if (q > 1) cut(b, 0, .012, [[z - .02, -.04], [z + .07, -.04], [z + .02, -.018]]); }
  if (q > 1) { b.s(0x14110c, .2); for (const e of [1, -1]) b.cb(e * .031, .533, .282, .006, .013, .013); }
};
const FISH = (b, q) => {
  const f = q > 1, L = [[-.43, .15, .006, .026], [-.34, .15, .02, .036], [-.18, .152, .048, .088], [0, .155, .064, .125], [.16, .155, .06, .12], [.3, .15, .042, .082], [.39, .146, .024, .044], [.425, .142, .008, .014]];
  gilt(b); hull(b, f ? 16 : 6, L); for (const s of [1, -1]) blade(b, curve([[0, .15, -.4], [0, .15 + s * .07, -.49], [0, .15 + s * .17, -.6], [0, .15 + s * .2, -.66]], f ? 4 : 1), .05, .007, f ? 6 : 4);
  b.s(0xb87a34, .3, .9); for (const P of [[[-.12, .24], [.1, .262], [.03, .36], [-.09, .37]], [[-.22, .075], [-.08, .045], [-.16, -.02]], [[.02, .04], [.13, .045], [.05, -.045]]]) cut(b, 0, .014, P);
  if (!f) return;
  // scales, row over row, and the edge of the gill
  const at = (a, k) => { const t = clamp(k) * (L.length - 1), i = min(L.length - 2, floor(t)), [z, y, w, h] = L[i].map((v, j) => lerp(v, L[i + 1][j], t - i)); return [z, y + sin(a) * h, cos(a) * w]; };
  for (let j = 0; j < 9; j++) for (let i = 0; i < 5; i++) { const a = -.78 + (i + (j % 2) / 2) * .36, k = .2 + j * .052; b.s(j % 2 ? 0xdcae48 : 0xc18f32, .26, .92); for (const e of [1, -1]) { const p = [-1, -.5, 0, .5, 1].map(u => { const [z, y, x] = at(a + u * .19, k - .062 * cos(u * PI / 2)); return [e * (x + .0055), y, z]; }), [z, y, x] = at(a, k + .01), c = [e * (x + .001), y, z]; for (let m = 0; m < 4; m++) e < 0 ? b.tri(c, p[m], p[m + 1]) : b.tri(c, p[m + 1], p[m]); } }
  gilt(b); for (const e of [1, -1]) { tube(b, curve([-1, -.4, .3, 1].map(u => { const [z, y, x] = at(u * .95, .735 - .035 * cos(u * PI / 2)); return [e * (x + .002), y, z]; }), 4), .0055, 5); b.s(0xf0e2b8, .3, .6); b.cyl([e * .034, .172, .325], [e * .044, .172, .325], .02, .018, 12, 3); b.s(0x14110c, .15); b.cyl([e * .042, .172, .327], [e * .047, .172, .327], .01, .009, 9, 3); gilt(b); }
};
const SHIP = (b, q) => {
  const f = q > 1; patina(b, 0x6fa592); hull(b, f ? 14 : 6, [[-.5, .2, .05, .035], [-.44, .15, .075, .085], [-.2, .105, .088, .1], [.1, .1, .085, .1], [.34, .135, .055, .085], [.5, .185, .018, .05], [.58, .215, .004, .015]], 1);
  gilt(b); for (const e of [1, -1]) tube(b, curve([[e * .05, .238, -.505], [e * .082, .22, -.4], [e * .092, .2, -.15], [e * .088, .198, .1], [e * .056, .222, .34], [e * .01, .24, .54]], f ? 4 : 1), .008, f ? 5 : 3); b.bar([0, .225, .5], [0, .31, .76], .016); b.box(-.05, .2, -.51, .05, .29, -.38, 'b');
  for (const [z, h] of [[-.2, .84], [.14, .96]]) b.cyl([0, .18, z], [0, h, z], .013, .007, f ? 8 : 4, 2);
  // sails full of the wind from behind, square on both masts, one before the bow
  const sail = (z, y0, y1, w0, w1, d) => { patina(b, 0x93c0ae); const n = f ? 6 : 2; for (const [t, k] of [[0, 1], [-.008, -1]]) skin(b, n, n, (u, v) => { const s = (u - .5) * 2 * k, y = lerp(y0, y1, v); return [s * lerp(w0, w1, v), y, z + t + d * (1 - s * s) * sin(PI * clamp(v * .9 + .05))]; }); gilt(b); b.bar([-w1 - .02, y1, z], [w1 + .02, y1, z], .013); if (f) b.bar([-w0 - .02, y0, z], [w0 + .02, y0, z], .009); };
  sail(-.19, .3, .52, .2, .17, .09); sail(-.19, .55, .76, .16, .11, .07); sail(.15, .3, .58, .21, .18, .1); sail(.15, .61, .86, .17, .11, .08);
  patina(b, 0x93c0ae); const J = [[.2, .72], [.72, .31], [.3, .33]]; cut(b, 0, .009, J);
  b.s(0xb0512c, .34, .85); for (const [z, y] of [[-.2, .84], [.14, .96]]) cut(b, 0, .008, [[z, y], [z - .15, y - .022], [z, y - .05]]);
  if (f) { iron(b, 0x3a4644); for (const [p, r] of [[[0, .94, .14], [0, .3, .74]], [[0, .82, -.2], [0, .28, -.5]], [[0, .93, .14], [0, .8, -.2]]]) b.cyl(p, r, .003, .003, 3, 0); for (const e of [1, -1]) for (const [z, h] of [[-.2, .8], [.14, .92]]) for (const o of [-.1, -.04]) b.cyl([0, h, z], [e * .086, .2, z + o], .0028, .0028, 3, 0); }
};
[COCK, FISH, SHIP].forEach((fig, k) => street('vane' + k, [26, 90, 460], (b, q) => {
  const f = q > 1; iron(b, 0x2a3230, { rough: .42 }); if (!q) { b.bar([0, 0, 0], [0, 1.5, 0], .05); for (const a of [0, PI / 2]) b.bar([-cos(a) * .44, .95, -sin(a) * .44], [cos(a) * .44, .95, sin(a) * .44], .026); } else {
    // foot, pole with rings, a gilded ball
    turn(b, [[.046, -.03], [.046, .012], [.034, .022], [.028, .06], [.024, .075]], f ? 14 : 6); b.cyl([0, .06, 0], [0, 1.4, 0], .023, .016, f ? 9 : 5, 2); for (let i = 0; i < 3; i++) { const a = i / 3 * T + .4; b.bar([cos(a) * .042, .01, sin(a) * .042], [cos(a) * .018, .2, sin(a) * .018], .011); }
    for (const y of [.42, .84, 1.06, 1.3]) turn(b, [[.018, -.014], [.034, -.008], [.034, .008], [.018, .014]], f ? 10 : 5, 0, y, 0); }
  // the letters stay where north is, though the figure swings
  put(b, 0, .95, 0, -WIND, 1, () => { iron(b, 0x2a3230, { rough: .42 }); if (q) for (const [x, z] of [[1, 0], [0, 1]]) b.cyl([-x * .43, 0, -z * .43], [x * .43, 0, z * .43], .0085, .0085, f ? 6 : 3, 0);
    if (q) { gilt(b); for (const [s, x, z] of [['N', 0, -1], ['S', 0, 1], ['E', 1, 0], ['W', -1, 0]]) text(b, s, .12, .02, .012, (u, v, d) => { const o = .5, c = x || z; return x ? [x * o + u * 1, v - .06, d - .006] : [(.006 - d), v - .06, z * o - u]; }); }
    if (f) { iron(b, 0x2a3230, { rough: .42 }); for (let i = 0; i < 4; i++) { const a = i * PI / 2, P = (r, y) => [cos(a) * r, y, sin(a) * r]; tube(b, curve([P(.02, -.1), P(.1, -.12), P(.2, -.06), P(.24, -.012), P(.2, .0), P(.17, -.03)], 3), .0055, 5); } } });
  gilt(b); if (q) turn(b, Array.from({ length: f ? 9 : 5 }, (_, i, n = f ? 8 : 4) => [sin(i / n * PI) * .072, .63 - cos(i / n * PI) * .072]), f ? 16 : 6); else b.box(-.06, .57, -.06, .06, .69, .06, '');
  put(b, 0, 1.42, 0, PI / 2, 1, () => { iron(b, 0x2a3230, { rough: .42 }); b.bar([0, 0, -.62], [0, 0, .72], q ? .02 : .034); gilt(b); cut(b, 0, .016, [[.68, .075], [.9, 0], [.68, -.075], [.73, 0]].filter((_, i) => i < 3)); if (q) for (const s of [1, -1]) cut(b, 0, .012, [[-.62, 0], [-.46, 0], [-.56, s * .07], [-.72, s * .07]]);
    fig(b, q); });
}));

// ---- the lights over a crossing. The arm reaches out along +z; the lamps hang where cars and walkers of the other cities look for them too
const cast = (b, c = 0x22352d) => b.scan('paintedMetal', c, { own: true, wear: .26, size: .5, rough: .34, metal: .2 });
const COLOURS = [0xff2a1c, 0xffb21c, 0x2cff8a], lit = (b, i) => b.s(COLOURS[i], .3, 0, M.signal, i * .4, 1);
const head = (b, x, y, z, a, q) => put(b, x, y, z, a, 1, () => {
  const S = (w, d, h) => [[-w, h, d], [w, h, d], [w, h, -d], [-w, h, -d]], hip = (w, d, h, W, D, H) => { const A = S(w, d, h), B = S(W, D, H); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.quad(A[i], A[j], B[j], B[i]); } };
  if (!q) { b.s(0x1a2422, .5); b.box(-.18, -.55, -.12, .18, .6, .13, ''); for (let i = 0; i < 3; i++) { lit(b, i); const Y = .34 - i * .34; b.quad([-.09, Y - .09, .16], [.09, Y - .09, .16], [.09, Y + .09, .16], [-.09, Y + .09, .16]); } return; }
  cast(b, 0x1b2825); b.bev(-.17, -.53, -.12, .17, .53, .135, .016); hip(.17, .125, -.53, .1, .07, -.585); b.quad(...S(.1, .07, -.585).reverse());
  // a small hipped roof of copper that has gone green, a gilded knob
  patina(b, 0x79ab97); hip(.205, .165, .525, .21, .17, .54); hip(.21, .17, .54, .06, .03, .655); if (q > 1) { b.quad(...S(.205, .165, .525).reverse()); gilt(b); turn(b, [[.012, .645], [.03, .672], [.026, .7], [.008, .72], [0, .748]], 9); }
  for (let i = 0; i < 3; i++) { const Y = .34 - i * .34; lit(b, i); b.cyl([0, Y, .136], [0, Y, .16], .105, .1, q > 1 ? 20 : 9, 2);
    if (q > 1) { gilt(b); ring(b, [0, Y, .146], [0, 0, 1], .112, .0085, 22, 6); }
    cast(b, 0x18211f); skin(b, q > 1 ? 12 : 5, 1, (u, v) => { const g = lerp(PI + .35, -.35, u), k = .127; return [cos(g) * k, Y + sin(g) * k, .137 + v * (.05 + .13 * clamp(sin(g) * .8 + .35))]; }); }
});
// two bells of light: one stands and waits, one goes for a walk
const bells = (b, q) => {
  cast(b, 0x1b2825); b.bev(-.19, 2.49, .1, .19, 2.91, .3, .014); patina(b, 0x79ab97); const A = [[-.225, 2.9, .36], [.225, 2.9, .36], [.225, 2.985, .1], [-.225, 2.985, .1]]; b.quad(...A); b.tri(A[1], [.225, 2.9, .1], A[2]); b.tri(A[0], A[3], [-.225, 2.9, .1]); b.quad([-.225, 2.9, .1], [.225, 2.9, .1], A[1], A[0]);
  b.s(0x060808, .35); b.quad([-.165, 2.52, .3015], [.165, 2.52, .3015], [.165, 2.88, .3015], [-.165, 2.88, .3015]);
  const line = (x, y, u, v, w) => { const l = hypot(u - x, v - y) || 1, a = (y - v) / l * w, d = (u - x) / l * w; b.quad([x - a, y - d, .304], [u - a, v - d, .304], [u + a, v + d, .304], [x + a, y + d, .304]); };
  const shape = (x, y, t) => { const c = cos(t), s = sin(t), P = (u, v) => [x + u * c - v * s, y + u * s + v * c, .304], B = [[.062, 0], [.05, .014], [.036, .04], [.031, .085], [.02, .112], [.006, .12]]; for (let i = 1; i < B.length; i++) b.quad(P(-B[i - 1][0], B[i - 1][1]), P(B[i - 1][0], B[i - 1][1]), P(B[i][0], B[i][1]), P(-B[i][0], B[i][1])); line(...P(0, .118).slice(0, 2), ...P(0, .14).slice(0, 2), .009); };
  b.s(0xe0482a, .3, 0, M.signal, 0, 1); shape(-.082, 2.69, 0); line(-.104, 2.555, -.104, 2.685, .009); line(-.06, 2.555, -.06, 2.685, .009); line(-.106, 2.553, -.126, 2.553, .008); line(-.058, 2.553, -.038, 2.553, .008);
  b.s(0xa9dcae, .3, 0, M.signal, .8, 1); shape(.08, 2.698, -.24); line(.07, 2.692, .036, 2.625, .009); line(.036, 2.625, .022, 2.565, .009); line(.02, 2.56, .0, 2.572, .008); line(.09, 2.688, .116, 2.622, .009); line(.116, 2.622, .13, 2.556, .009); line(.13, 2.553, .152, 2.56, .008);
};
street('signal', [28, 90, 260], (b, q) => {
  if (!q) { b.s(0x22352d, .5); b.bar([0, 0, 0], [0, .9, 0], .26); b.bar([0, .9, 0], [0, 6.7, 0], .13); b.bar([0, 6.3, 0], [0, 6.62, 6.25], .08); b.box(-.18, 2.5, .1, .18, 2.92, .3, ''); head(b, .02, 5.9, 6, PI / 2, 0); head(b, -.02, 5.9, 6, -PI / 2, 0); head(b, .2, 3.6, 0, PI / 2, 0); return; }
  const f = q > 1, n = f ? 18 : 8; cast(b);
  turn(b, f ? [[.25, 0], [.25, .1], [.226, .13], [.22, .24], [.188, .3], [.17, .6], [.132, .86], [.112, .93], [.128, .965], [.128, 1.01], [.1, 1.05]] : [[.25, 0], [.23, .2], [.17, .6], [.11, 1.05]], n);
  if (f) skin(b, 32, 1, (u, v) => { const a = -u * T, r = lerp(.098, .062, v) * (1 - .12 * abs(cos(a * 4))); return [cos(a) * r, lerp(1.04, 6.2, v), sin(a) * r]; }); else b.cyl([0, 1.04, 0], [0, 6.2, 0], .094, .06, 7, 0);
  for (const y of f ? [1.3, 2.36, 3.02, 4.4, 5.2, 6.1] : [2.36, 6.1]) turn(b, [[.06, -.03], [.108, -.014], [.108, .014], [.06, .03]], n, 0, y, 0);
  turn(b, [[.06, 6.18], [.092, 6.24], [.092, 6.36], [.05, 6.42], [.034, 6.6], [.02, 6.66]], f ? 12 : 6); gilt(b); turn(b, [[.02, 6.65], [.058, 6.7], [.066, 6.75], [.05, 6.8], [.016, 6.84], [.01, 6.92], [0, 7.02]], f ? 14 : 6);
  // the arm rises a little; below it a brace that curls at both ends, above it a rod that carries it
  cast(b); const Y = z => 6.26 + .4 * sin(clamp(z / 6.2) * PI / 2); tube(b, Array.from({ length: f ? 13 : 5 }, (_, i, m = f ? 12 : 4) => [0, Y(i / m * 6.24), .05 + i / m * 6.19]), t => lerp(.05, .028, t), f ? 9 : 5);
  if (f) { tube(b, curve([[0, 5.3, .3], [0, 5.36, .2], [0, 5.27, .13], [0, 5.18, .2], [0, 5.22, .38], [0, 5.5, .66], [0, 5.95, 1.1], [0, 6.32, 1.9], [0, 6.42, 2.32], [0, 6.34, 2.5], [0, 6.22, 2.44], [0, 6.22, 2.3]], 5), .017, 6); tube(b, curve([[0, 6.0, .46], [0, 6.12, .36], [0, 6.2, .5], [0, 6.12, .66], [0, 5.96, .64], [0, 5.86, .46], [0, 5.92, .24], [0, 6.02, .08]], 4), .012, 5);
    turn(b, [[.03, -.02], [.05, -.01], [.05, .01], [.03, .02]], 9, 0, Y(2.32), 2.32); b.cyl([0, 6.56, .02], [0, 6.64, 4.2], .008, .008, 5, 0); }
  // where the light hangs
  for (const [x, z] of [[0, 6]]) { tube(b, [[x, 6.68, z], [x, 6.6, z], [x, 6.5, z]], .02, f ? 7 : 4); } gilt(b); turn(b, [[.03, -.03], [.045, 0], [.03, .03], [0, .06]], f ? 10 : 5, 0, Y(6.24), 6.26);
  head(b, .02, 5.9, 6, PI / 2, q); head(b, -.02, 5.9, 6, -PI / 2, q); head(b, .2, 3.6, 0, PI / 2, q); bells(b, q); if (!f) return;
  cast(b); for (const y of [3.22, 3.98]) b.bar([.04, y, 0], [.12, y, 0], .03); for (const y of [2.56, 2.84]) b.bar([0, y, .05], [0, y, .12], .03);
  // a small bell for those who cannot see the light, and what every child here learns first
  tube(b, curve([[.05, 2.2, .04], [.12, 2.28, .1], [.19, 2.26, .16], [.2, 2.2, .17]], 4), .009, 5); gilt(b); turn(b, [[.062, 2.06], [.058, 2.07], [.045, 2.1], [.038, 2.15], [.026, 2.178], [.008, 2.19], [0, 2.192]], 14, .2, 0, .17); iron(b); turn(b, [[0, 2.03], [.013, 2.042], [.012, 2.058], [.004, 2.07], [.004, 2.12]], 7, .2, 0, .17);
  b.s(0xe9e2cd, .22); b.bev(-.27, 1.66, .1, .27, 1.96, .112, .004); b.s(0x24425c, .24); for (const [x0, y0, x1, y1] of [[-.255, 1.675, .255, 1.685], [-.255, 1.935, .255, 1.945], [-.255, 1.685, -.245, 1.935], [.245, 1.685, .255, 1.935]]) b.quad([x0, y0, .1128], [x1, y0, .1128], [x1, y1, .1128], [x0, y1, .1128]); onBoard(b, [0, 1.868, .1122], [0, 0, 1], 'IN FOG', .066, .0105, .001); onBoard(b, [0, 1.752, .1122], [0, 0, 1], 'LISTEN FIRST', .05, .008, .001);
  iron(b, 0x9a968a, { metal: .7 }); for (const x of [-.225, .225]) for (const y of [1.705, 1.915]) b.cyl([x, y, .112], [x, y, .1155], .007, .006, 7, 2); cast(b); for (const y of [1.72, 1.9]) turn(b, [[.08, -.012], [.1, -.008], [.1, .008], [.08, .012]], 12, 0, y, 0);
});
