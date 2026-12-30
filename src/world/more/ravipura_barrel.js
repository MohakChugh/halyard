// The Barrel at the fair: a round wall of boards, six metres high, and an old scooter that rides on it, sideways. Up on the gallery stand
// those who watch, and some of them hold a paper flag over the edge. When nobody else rides, a duck does. Measured from its middle, the door is at +z
import { M, TAU, GOLD, TEAL, ROSE, INK, brass, glow, wood, block, turn, ball, skin, tube, rope, face, script, known, Solid } from './ravipura_kit.js';
import { clamp, damp } from '../../core/util.js';
import { sin, cos, hypot, atan2 } from '../../core/exact.js';
const { abs, max, min, PI, sqrt } = Math, CREAM = 0xf3e6cc, CRIM = 0xa8322c, MUST = 0xd99a2e, NAVY = 0x27456e, GREEN = 0x3f7a52, HUE = [CRIM, MUST, TEAL, NAVY, ROSE, GREEN];
const FLOOR = 4.72, TOP = 5.78, POST = 6.15, N = 12, DOOR = .52; // height of the gallery and of the edge of the wall; how far out its posts stand; half the door
const board = (b, c = 0xb08a5c, seed = 0, wear = .7, run) => b.scan('planks', c, { wear, rough: .75, seed, run });
const enamel = (b, c, wear = .5) => b.scan('paintedMetal', c, { wear, rough: .42 });
const bulb = (b, x, y, z, r, c = 0xffc46a) => { glow(b, c, 1); ball(b, x, y, z, r, r * 1.25, r, 7, 5); };
const spark = (b, x, y, z, r, c) => { glow(b, c, 1); const P = [[r, 0], [0, r], [-r, 0], [0, -r]]; P.forEach((A, i) => { const B = P[(i + 1) % 4]; for (const e of [1.4, -1.6]) { const V = [[x + A[0], y, z + A[1]], [x, y + r * e, z], [x + B[0], y, z + B[1]]]; b.tri(...(e > 0 ? V : V.reverse())); } }); };
const pol = (a, r, y) => [sin(a) * r, y, cos(a) * r]; // the angle a runs from the door eastwards
const inner = y => (y < 2.9 ? 4.5 + max(0, y - 2.05) * .0706 : y < 4.6 ? 4.56 + (y - 2.9) * .0706 : 4.68 + (y - 4.6) * .0678) - .006; // just in front of the boards

// ---- the way the scooter takes: the floor, a sloping ring, the wall. How far out, how high, how steep, for q from 0 (floor) to 1 (just below the edge)
const LINE = q => q < .22 ? [1.9 + q / .22 * .8, .14, 0] : q < .5 ? [2.7 + (q - .22) / .28 * 1.8, .14 + (q - .22) / .28 * 1.8, PI / 4] : [4.5 + (q - .5) * .56, 1.94 + (q - .5) * 6.6, 1.48];
export const lane = (q, o = [0, 0, 0]) => { o[0] = o[1] = o[2] = 0; for (let j = -3; j <= 3; j++) { const p = LINE(clamp(q + j * .022)); for (let i = 0; i < 3; i++) o[i] += p[i] / 7; } return o; };

// ---- the building
function walls(b) {
  const far = b.far, n = far ? 24 : 56, gap = a => abs(atan2(sin(a), cos(a))) * 4.6 < DOOR;
  // boards inside and outside. Low down they are black from tyres, further up grey, and two lines say where it gets serious
  const ring = (r0, y0, r1, y1, out, col, seed, room = 0) => {
    b.scan('planks', col, { wear: .8, rough: out ? .8 : .55, seed, run: 'up', room });
    skin(b, n, 1, (u, v) => pol((out ? 1 : -1) * u * TAU, r0 + (r1 - r0) * v, y0 + (y1 - y0) * v), { su: TAU * r0, sv: hypot(r1 - r0, y1 - y0), far: 1, hole: y0 < 2 ? u => gap(u * TAU) : null });
  };
  ring(4.5, 2.05, 4.56, 2.9, 0, 0x6e5a44, 1, .3); ring(4.56, 2.9, 4.68, 4.6, 0, 0x8e7452, 2, .15); ring(4.68, 4.6, 4.76, TOP, 0, 0xa88a60, 3);
  ring(4.5, .1, 4.5, 2.05, 0, 0x5c4a38, 4, .4); ring(4.60, 0, 4.60, 2.05, 1, 0x9a7650, 5); ring(4.60, 2.05, 4.86, TOP, 1, 0x9a7650, 6);
  board(b, 0xb08a5c, 7); skin(b, n, 1, (u, v) => pol(u * TAU, 4.88 - v * .14, TOP), { su: 30, sv: .14, far: 1 });
  if (far) return;
  for (const [y, w, c] of [[4.95, .055, CREAM], [5.12, .055, CRIM]]) { b.s(c, .6); skin(b, 56, 1, (u, v) => pol(-u * TAU, inner(y + v * w), y + v * w), { su: 28, sv: w }); }
  // black strokes where tyres have been, long and slanting
  b.s(0x2c241c, .7); for (let i = 0; i < 17; i++) { const a = i * 2.4, l = .5 + i % 5 * .22, y = 2.5 + i * 7 % 11 * .2, s = .1 + i % 3 * .12; skin(b, 7, 1, (u, v) => { const Y = y + u * s + v * .035; return pol(-a - u * l, inner(Y), Y); }, { su: 2, sv: .03 }); }
  // the sloping ring and the floor. In front of the door a piece of the ring is folded away
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * TAU, c = (i + 1) / 26 * TAU, A = pol(a, 2.7, .15), B = pol(c, 2.7, .15), C = pol(c, 4.49, 1.97), D = pol(a, 4.49, 1.97); if (i === 0 || i === 25) continue;
    board(b, [0x7a6248, 0x6c573f, 0x85694c][i % 3], i, .9, 'level'); b.quad(B, A, D, C);
  }
  for (const s of [-1, 1]) { const a = s * TAU / 26; board(b, 0x6c573f, s + 3); const P = [pol(a, 2.7, .1), pol(a, 4.5, .1), pol(a, 4.49, 1.97), pol(a, 2.7, .15)]; b.quad(...(s > 0 ? P : [P[1], P[0], P[3], P[2]])); }
  board(b, 0x7a5a3c, 1, .8); for (const s of [-1, 1]) b.box(s > 0 ? .50 : -.62, 0, 4.44, s > 0 ? .62 : -.50, 2.05, 4.72); b.box(-.72, 2.0, 4.43, .72, 2.18, 4.73);
  for (let i = -9; i < 9; i++) { const x = i * .34, l = sqrt(max(.3, 3.2 ** 2 - max(abs(x), abs(x + .34)) ** 2)), e = x > -.7 && x < .4 ? 5.1 : l; board(b, [0x85694c, 0x745c43, 0x8c7050][(i + 9) % 3], i + 10, .9); b.box(x + .004, .06, -l, x + .336, .13 + (i & 1) * .004, e, 'b'); }
}
function gallery(b) {
  const far = b.far;
  for (let i = 0; i < N; i++) {
    const a = (i + .5) / N * TAU, c = a + TAU / N, m = (a + c) / 2, front = i === N - 1;
    b.poly?.([pol(a, 4.75, 0), pol(a, POST + .2, 0), pol(c, POST + .2, 0), pol(c, 4.75, 0)].map(p => [p[0], p[2]]), FLOOR - .15, FLOOR);
    if (!b.I) continue; const P = (t, r, y) => pol(a + (c - a) * t, r, y);
    // a post with a stone under it, braces, and between two of them iron rods crosswise
    board(b, 0x7a5a3c, i, .9); b.cyl(pol(a, POST, -.2), pol(a, POST - .02, TOP + .02), .085, .07, far ? 4 : 9, 2);
    if (far) { board(b, 0xa98458, i); b.quad(P(0, 4.8, FLOOR), P(0, POST + .2, FLOOR), P(1, POST + .2, FLOOR), P(1, 4.8, FLOOR)); b.s(i & 1 ? CREAM : CRIM, .9); b.quad(P(0, POST + .24, FLOOR - .5), P(1, POST + .24, FLOOR - .5), P(1, POST + .24, FLOOR), P(0, POST + .24, FLOOR)); continue; }
    b.scan('stoneRough', 0xb9a58a, { wear: .7, size: .5, seed: i }); b.at(...pol(a, POST, 0), a); block(b, -.2, -.15, -.2, .2, .16, .2, .04); b.t = null;
    board(b, 0x7a5a3c, i + 3); for (const [t, k] of [[.13, 0], [-.13, 0]]) b.bar(pol(a + k, POST - .03, 3.75), pol(a + t, POST + .02, FLOOR - .16), .07, .09); b.bar(pol(a, POST, FLOOR - .24), pol(a, 4.84, FLOOR - .24), .09, .16);
    b.s(0x4a4038, .6, .7); if (!front && i !== N - 2 && i) for (const s of [0, 1]) b.cyl(P(s, POST, .5), P(1 - s, POST, FLOOR - .5), .013, .013, 5, 0);
    // the floor of the gallery: short boards from the wall outwards, not one like its neighbour
    for (let q = 0; q < 9; q++) { board(b, [0xa98458, 0x9a7650, 0xb48e62][(q + i) % 3], q + i * 9, .8); const u = q / 9 + .003, w = (q + 1) / 9 - .003, o = (q * 7 + i) % 4 * .02, y = FLOOR + (q * 5 % 3) * .004; b.quad(P(u, 4.8, y), P(u, POST + .2 + o, y), P(w, POST + .2 + o, y), P(w, 4.8, y)); b.quad(P(u, POST + .2 + o, y - .04), P(w, POST + .2 + o, y - .04), P(w, POST + .2 + o, y), P(u, POST + .2 + o, y)); }
    board(b, 0x6a4e34, 2); b.quad(P(1, 4.8, FLOOR - .05), P(1, POST + .2, FLOOR - .05), P(0, POST + .2, FLOOR - .05), P(0, 4.8, FLOOR - .05));
    // a skirt of cloth below it, in points, and a rail above
    for (let q = 0; q < 6; q++) { b.s((q + i * 6) & 1 ? CREAM : CRIM, .92, 0, M.weave); const u = q / 6, w = (q + 1) / 6, y = FLOOR - .04, z = y - .34; b.quad(P(u, POST + .27, z), P(w, POST + .27, z), P(w, POST + .27, y), P(u, POST + .27, y)); b.tri(P(u, POST + .27, z), P((u + w) / 2, POST + .27, z - .26), P(w, POST + .27, z)); b.s(0x8a6a50, .95); b.quad(P(w, POST + .262, z), P(u, POST + .262, z), P(u, POST + .262, y), P(w, POST + .262, y)); b.tri(P(w, POST + .262, z), P((u + w) / 2, POST + .262, z - .26), P(u, POST + .262, z)); }
    if (!(m > 4.25 && m < 4.75)) for (const [h, r] of [[.5, .02], [1.02, .028]]) { enamel(b, h > 1 ? CRIM : CREAM, .7); b.cyl(P(0, POST, FLOOR + h), P(1, POST, FLOOR + h), r, r, 7, 0); }
    // a thin pole with a flag, and lamps from pole to pole
    b.s(0x5a4636, .8); b.cyl(pol(a, POST, TOP), pol(a, POST + .05, 8.5), .035, .022, 6, 2); b.s(HUE[i % 6], .9, 0, M.cloth); const e = pol(a + .11, POST, 0), f = pol(a, POST + .05, 0); skin(b, 3, 1, (u, v) => [f[0] + (e[0] - f[0]) * u, 8.24 + (v - .5) * .5 * (1.02 - u), f[2] + (e[2] - f[2]) * u, u], { two: 1 });
    b.s(0x1c1a18, .8); const A = pol(a, POST + .04, 7.9), B = pol(c, POST + .04, 7.9), Q = pol(a, .34, 7.5); rope(b, A, B, .35, .009, 6); rope(b, A, Q, .3, .008, 8);
    for (let q = 1; q < 6; q++) { const t = q / 6, g = i * 5 + q; spark(b, A[0] + (B[0] - A[0]) * t, 7.83 - 1.4 * t * (1 - t), A[2] + (B[2] - A[2]) * t, .055, g & 1 ? 0xffc46a : 0xff7a5a); spark(b, A[0] + (Q[0] - A[0]) * t, 7.83 - .4 * t - 1.2 * t * (1 - t), A[2] + (Q[2] - A[2]) * t, .05, g % 3 ? 0xffd890 : 0x8ae0c0); }
  }
  if (far || !b.I) return;
  // three wire ropes hold the boards together, each with its screw
  b.s(0x6a6660, .45, .8); for (const y of [.9, 2.5, 4.0]) { const r = 4.61 + max(0, y - 2.05) * .07 + .015; tube(b, Array.from({ length: 49 }, (_, i) => [...pol(DOOR / 4.6 + .06 + i / 48 * (y < 2 ? TAU - 2 * DOOR / 4.6 - .12 : TAU), r, y), .014]), 5); b.at(...pol(2.2, r + .03, y), 2.2); b.box(-.16, -.035, -.03, .16, .035, .03); b.t = null; }
  // the star of lamps over the middle
  brass(b); turn(b, [[.36, 0], [.38, .03], [.34, .07], [.1, .12], [.05, .3]], 18, 0, 0, 7.46); b.s(0xffffff, .5); for (let i = 0; i < 8; i++) bulb(b, ...pol(i / 8 * TAU, .3, 7.42), .06, 0xffd890);
}
function stairs(b) {
  const far = b.far, X = -6.95, W = .56, z0 = 6.9, z1 = -.45, n = 23, dz = (z1 - z0) / n, dy = FLOOR / n;
  b.ramp(X, z0, X, z1, W * 2, 0, FLOOR, 0); b.solid(X - W, FLOOR - .15, -1.7, -5.7, FLOOR, z1); b.solid(X - W - .06, FLOOR, -1.75, X - W + .02, FLOOR + 1.02, z1); b.solid(X - W, FLOOR, -1.76, -5.9, FLOOR + 1.02, -1.68);
  if (!b.I) return; board(b, 0x7a5a3c, 5);
  for (const s of [-1, 1]) b.bar([X + s * W, -.1, z0 + .1], [X + s * W, FLOOR - .16, z1], .06, .26);
  if (far) { board(b, 0xa98458); b.quad([X - W, 0, z0], [X + W, 0, z0], [X + W, FLOOR, z1], [X - W, FLOOR, z1]); b.box(X - W, FLOOR - .12, -1.7, -5.7, FLOOR, z1); return; }
  for (let i = 0; i < n; i++) { board(b, [0xa98458, 0x9a7650, 0xb48e62][i % 3], i, .9); const y = (i + 1) * dy, z = z0 + (i + .5) * dz; b.box(X - W + .02, y - .045, z - .17, X + W - .02, y, z + .17); }
  for (let i = 0; i < 9; i++) { board(b, [0xa98458, 0xb48e62][i & 1], i + 7, .8); b.box(X - W + i * .2, FLOOR - .05, -1.72, X - W + i * .2 + .192, FLOOR, z1); }
  board(b, 0x7a5a3c, 8); for (const [x, z] of [[X - W, -1.65], [X - W, z1 + .06], [X + W, z1 + .06]]) b.box(x - .05, -.1, z - .05, x + .05, FLOOR + (x < X ? 1.05 : -.1), z + .05, 'k'); b.bar([X - W, .4, -1.65], [X - W, FLOOR - .3, z1], .05, .08);
  enamel(b, CRIM, .7); for (const s of [-1, 1]) { b.cyl([X + s * W, .98, z0 + .1], [X + s * W, FLOOR + 1, z1 + .06], .026, .026, 7, 3); for (let i = 0; i < 6; i++) { const t = i / 6; b.cyl([X + s * W, t * FLOOR - .02, z0 + t * (z1 - z0)], [X + s * W, t * FLOOR + 1, z0 + t * (z1 - z0)], .018, .018, 6, 0); } }
  for (const h of [.5, 1.02]) b.cyl([-6.16, FLOOR + h, z1 + .1], [-5.94, FLOOR + h, 1.59], .024, .024, 7, 3); b.cyl([-6.16, FLOOR, z1 + .1], [-6.16, FLOOR + 1.04, z1 + .1], .03, .03, 7, 2);
  b.cyl([X - W, FLOOR + 1, z1 + .06], [X - W, FLOOR + 1, -1.65], .026, .026, 7, 0); b.cyl([X - W, FLOOR + 1, -1.65], [-5.85, FLOOR + 1, -1.65], .026, .026, 7, 3);
}

// ---- the painted boards in front. fig: a flat shape in the colour c, points against the clock
const fig = (b, c, z, ...P) => { b.s(c, .55); face(b, P.map(([x, y]) => [x, y, z]), [0, 0, 1]); };
const disc = (b, c, x, y, z, rx, ry = rx, n = 18) => fig(b, c, z, ...Array.from({ length: n }, (_, i) => [x + cos(i / n * TAU) * rx, y + sin(i / n * TAU) * ry]));
// a duck on a scooter, as a painter of signs sees it; s: how large
function picture(b, x, y, z, s, k = 1) {
  const P = (u, v) => [x + u * s * k, y + v * s], f = (c, e, ...l) => fig(b, c, z + e, ...(k > 0 ? l : l.reverse()).map(p => P(...p))), d = (c, e, u, v, rx, ry) => disc(b, c, x + u * s * k, y + v * s, z + e, rx * s, (ry ?? rx) * s);
  for (const u of [-.62, .62]) { d(INK, .004, u, -.55, .24); d(CREAM, .006, u, -.55, .15); d(CRIM, .008, u, -.55, .06); }
  f(TEAL, .010, [-.92, -.42], [-.3, -.48], [.35, -.48], [.62, .28], [.5, .32], [.24, -.22], [-.2, -.22], [-.28, -.02], [-.84, -.04]); f(INK, .012, [-.82, -.03], [-.24, -.01], [-.28, .10], [-.78, .08]); f(MUST, .012, [.44, .30], [.70, .22], [.74, .30], [.48, .42]);
  d(0xfffaf0, .014, -.42, .32, .40, .28); f(0xfffaf0, .014, [-.72, .42], [-1.0, .62], [-.62, .56]); f(0xfffaf0, .015, [-.22, .30], [.06, .34], [.02, .80], [-.20, .76]); d(0xfffaf0, .016, -.04, .86, .20, .18); f(0xf08a24, .018, [.12, .90], [.40, .80], [.14, .74]); d(INK, .019, .03, .92, .055); d(CREAM, .020, .045, .935, .018);
  f(CRIM, .018, [-.22, .62], [.06, .62], [.06, .72], [-.22, .70]); f(CRIM, .017, [-.20, .70], [-.62, .92], [-.74, .80], [-.20, .62]); f(0xe8e0d0, .017, [-.66, .42], [-.30, .46], [-.24, .30], [-.52, .16]); for (let i = 0; i < 3; i++) f(MUST, .009, [-1.15 - i * .1, -.2 + i * .2], [-1.5 - i * .12, -.22 + i * .2], [-1.5 - i * .12, -.18 + i * .2], [-1.15 - i * .1, -.16 + i * .2]);
}
function front(b) {
  const far = b.far, Z = 6.42; b.solid(1.05, 0, 5.2, 3.3, .72, 6.7); if (!b.I) return;
  // the large board over the way in, tilted a little towards the reader
  board(b, NAVY, 4, .5); const L = [[-3.3, 2.55], [3.3, 2.55], [3.5, 3.9], [2.2, 4.32], [0, 4.72], [-2.2, 4.32], [-3.5, 3.9]], F = (z, s, k = 1) => face(b, (s > 0 ? L : L.slice().reverse()).map(([x, y]) => [x * k, 3.5 + (y - 3.5) * k, z + (y - 2.55) * .09]), [0, 0, s]); F(Z, 1); board(b, 0x6a4e34, 5); F(Z - .06, -1);
  b.s(MUST, .5, .2); for (let i = 0; i < 7; i++) { const p = L[i], q = L[(i + 1) % 7], w = ([x, y]) => [x, y, Z + (y - 2.55) * .09]; b.bar(w(p), w(q), .11, .12); } if (far) { glow(b, 0xffc46a, 1); b.box(-2.0, 3.0, Z + .1, 2.0, 3.5, Z + .2, 'k'); return; }
  b.at(0, 2.55, Z, 0, 0); const tilt = (x, y) => [x, y, .02 + y * .09], wide = script(new Solid(null, 0, 0, 0, 0), 'THE BARREL', 0, 0, 0, .56); b.s(CREAM, .6); script(b, 'THE BARREL', -wide / 2, .30, 0, .56, { w: .095, on: (x, y) => { const p = tilt(x, y); p[2] += .005; return p; } }); b.t = null;
  picture(b, 0, 3.92, Z + .13, .52); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = s * (1.35 + i * .42), y = 3.78 - i * .02, r = i % 2 ? .12 : .17, P = []; for (let q = 0; q < 10; q++) { const t = q / 10 * TAU + PI / 2, e = q & 1 ? r * .45 : r; P.push([a + cos(t) * e, y + sin(t) * e]); } b.s(i & 1 ? ROSE : MUST, .5); for (let q = 0; q < 10; q++) { const A = P[q], B = P[(q + 1) % 10], z = Z + .125; b.tri([a, y, z + .004], [...A, z], [...B, z]); } }
  for (let i = 0; i < 22; i++) { const x = -3.15 + i * .3; bulb(b, x, 2.55, Z + .09, .05, i & 1 ? 0xffc46a : 0xff7a5a); }
  // what holds it, and the two pictures left and right between the posts
  board(b, 0x7a5a3c, 2, .9); for (const x of [-2.9, 2.9]) { b.bar([x, 0, Z - .12], [x, 4.2, Z + .02], .11, .1); b.bar([x, 2.9, Z - .08], [x * .94, 3.2, 5.2], .06, .06); }
  for (const [a, k] of [[PI / 3, 1], [-PI / 6, -1], [PI / 6, 2], [-PI / 3, -2]]) { b.at(...pol(a, POST * cos(PI / N) + .12, 0), a); board(b, [ROSE, MUST, TEAL, CREAM][k + 2 - (k > 0)], k + 6, .5); b.box(-1.42, .45, -.03, 1.42, 2.4, .03); b.s(CRIM, .5); for (const [p, q] of [[[-1.42, .45], [1.42, .45]], [[-1.42, 2.4], [1.42, 2.4]], [[-1.42, .45], [-1.42, 2.4]], [[1.42, .45], [1.42, 2.4]]]) b.bar([...p, .03], [...q, .03], .08, .08);
    if (abs(k) === 1) picture(b, k * .1, 1.42, .035, .82, k); else { disc(b, MUST, 0, 1.42, .035, .42, .42, 24); disc(b, CRIM, 0, 1.42, .040, .28, .28, 20); for (let i = 0; i < 14; i++) { const t = i / 14 * TAU, l = i & 1 ? .86 : .68; fig(b, i & 1 ? CRIM : NAVY, .036, [cos(t - .09) * .46, 1.42 + sin(t - .09) * .46], [cos(t) * l, 1.42 + sin(t) * l], [cos(t + .09) * .46, 1.42 + sin(t + .09) * .46]); } } b.t = null; }
  // a low stage on the right with the desk where the tickets are, a horn that announces it, a bucket of sand
  for (let i = 0; i < 7; i++) { board(b, [0xa98458, 0x9a7650][i & 1], i + 2, .9); b.box(1.05, .67, 5.2 + i * .214, 3.3, .72, 5.2 + i * .214 + .206); } board(b, CRIM, 6, .7); b.box(1.05, 0, 6.6, 3.3, .67, 6.68, 'k'); b.box(3.24, 0, 5.2, 3.3, .67, 6.66, 'k'); b.box(1.05, 0, 5.2, 1.11, .67, 6.66, 'k'); for (let i = 0; i < 6; i++) disc(b, MUST, 1.35 + i * .33, .34, 6.69, .1, .16, 10);
  board(b, NAVY, 3, .6); b.box(2.2, .72, 5.9, 3.1, 1.62, 6.35, 'b'); board(b, 0xa98458, 1); b.box(2.14, 1.62, 5.84, 3.16, 1.66, 6.42); b.s(CREAM, .8); for (let i = 0; i < 4; i++) b.at(2.4 + i * .17, 1.66, 6.15, i * .4).box(-.05, 0, -.03, .05, .02 + i * .006, .03); b.t = null; b.s(CRIM, .6); b.cyl([2.95, 1.66, 6.05], [2.95, 1.80, 6.05], .05, .055, 12, 1);
  enamel(b, 0x9aa09a, .9); b.at(3.2, 3.02, 6.2, .5, PI / 2); turn(b, [[.30, .42], [.17, .2], [.07, .08], [.045, 0], [.045, -.16], [0, -.18]].reverse(), 20); turn(b, [[.05, .06], [.16, .2], [.29, .41]].reverse(), 20); b.t = null; board(b, 0x7a5a3c); b.cyl([3.2, .72, 6.25], [3.2, 3.0, 6.25], .035, .03, 7, 2);
  enamel(b, CRIM, .9); turn(b, [[.12, 0], [.16, .30], [.165, .31]], 16, -1.5, 6.1); b.scan('dirt', 0xe0b480, { size: .3 }); turn(b, [[.155, .26], [.08, .30], [0, .31]], 14, -1.5, 6.1); // sand, in case of anything
}
// what one bumps into: the wall in pieces, with the door left open
function solids(b) { if (b.I || !b.poly) return; const n = 24; for (let i = 0; i < n; i++) { const a = (i - .5) / n * TAU, c = a + TAU / n, l = i === 0; b.poly([pol(a, 4.55, 0), pol(a, 4.86, 0), pol(c, 4.86, 0), pol(c, 4.55, 0)].map(p => [p[0], p[2]]), l ? 2.05 : 0, TOP); }
  for (let i = 0; i < N; i++) { const a = (i + .5) / N * TAU, c = a + TAU / N, m = (a + c) / 2; if (m > 4.25 && m < 4.75) continue; b.poly([pol(a, POST - .04, 0), pol(a, POST + .06, 0), pol(c, POST + .06, 0), pol(c, POST - .04, 0)].map(p => [p[0], p[2]]), FLOOR, FLOOR + 1.02); }
  for (let i = 1; i < 25; i++) { const a = (i + .5) / 26 * TAU, p = pol(a, 2.7, 0), q = pol(a, 4.5, 0); b.ramp(p[0], p[2], q[0], q[2], 1.12, .13, 1.95, 0); }
  b.poly([[-6.2, -.4], [-6.12, -.4], [-5.9, 1.6], [-5.98, 1.6]], FLOOR, FLOOR + 1.02); b.drum(0, 0, 2.7, 0, .13, 14); b.solid(-DOOR, 0, 2.4, DOOR, .13, 5.1);
  for (const k of [1, -1, 2, -2]) { b.at(...pol(k * PI / 6, POST * cos(PI / N) + .12, 0), k * PI / 6); b.solid(-1.42, .45, -.05, 1.42, 2.4, .05); b.t = null; } }
export function barrel(b) { walls(b); gallery(b); stairs(b); front(b); solids(b); }
known('rvBarrel', barrel, 80, 1400);

// ---- the scooter: old, teal and cream, repaired often. It stands on its tyres, the front is +z. On the carrier in front sits its owner
function duck(b, x, y, z, s) {
  const W = 0xfdf8ee, o = (dx, dy, dz) => [x + dx * s, y + dy * s, z + dz * s]; b.s(W, .8);
  skin(b, 18, 10, (u, v) => { const a = -u * TAU, c = v * PI, r = sin(c), t = 1 - v; return o(cos(a) * r * .15, .15 - cos(c) * .13 + (sin(a) < 0 ? r * .05 * -sin(a) * v : 0), sin(a) * r * (.22 + .03 * t)); }, {}); tube(b, [[...o(0, .20, .13), .062 * s], [...o(0, .33, .16), .05 * s], [...o(0, .40, .17), .055 * s]], 10, { k: 3 }); ball(b, ...o(0, .43, .175), .072 * s, .068 * s, .08 * s, 14, 9); tube(b, [[...o(0, .20, -.17), .05 * s, .03 * s], [...o(0, .27, -.27), .03 * s, .012 * s], [...o(0, .31, -.29), .006 * s]], 7, { k: 2 });
  for (const g of [-1, 1]) { skin(b, 8, 6, (u, v) => { const a = (u - .5) * 2.2, t = v; return o(g * (.142 + .02 * cos(a) * sin(t * PI)), .16 + sin(a) * .075 * sin(t * 2.6 + .3), .10 - t * .30); }, { two: 1 }); b.s(0x2a2018, .25); ball(b, ...o(g * .046, .452, .222), .017 * s, .017 * s, .015 * s, 8, 6); b.s(0x3a3028, .6); tube(b, Array.from({ length: 11 }, (_, i) => { const t = i / 10 * TAU; return [...o(g * (.052 + .006 * cos(t)), .452 + sin(t) * .028, .222 + cos(t) * .026), .006 * s]; }), 5); b.s(W, .8); }
  b.s(0x3a3028, .7); tube(b, Array.from({ length: 9 }, (_, i) => { const t = (i / 8 - .5) * 4.4; return [...o(sin(t) * .073, .455, .17 - cos(t) * .078 + .02), .007 * s]; }), 5); b.s(0xf0902a, .5); tube(b, [[...o(0, .425, .235), .034 * s, .022 * s], [...o(0, .415, .30), .036 * s, .012 * s], [...o(0, .418, .325), .018 * s, .006 * s]], 9, { k: 2, cap: 2 });
  b.s(CRIM, .9, 0, M.cloth); tube(b, Array.from({ length: 13 }, (_, i) => { const t = i / 12 * TAU; return [...o(cos(t) * .062, .335, .16 + sin(t) * .062), .018 * s]; }), 6); skin(b, 8, 2, (u, v) => [...o(.03 + .02 * sin(u * 5), .34 + .03 * sin(u * 7) + (v - .5) * .05, .10 - u * .34), u], { two: 1 });
}
known('rvScoot', b => {
  const P = (c, r = .32) => b.s(c, r, .1, M.paint), T = 0x3fa596, n = b.far ? 10 : 24, R = .245;
  for (const z of [-.62, .64]) { const w = z < 0 ? .055 : .048; b.at(0, R, z, PI / 2, PI / 2); b.s(0x191817, .85); turn(b, [[R - .075, -w], [R - .02, -w * 1.05], [R - .003, -w * .5], [R, 0], [R - .003, w * .5], [R - .02, w * 1.05], [R - .075, w]], n); b.s(0xd8dade, .28, .9); turn(b, [[R - .075, -w * .9], [.09, -.028], [.05, -.05], [0, -.055]].reverse(), n); turn(b, [[0, .055], [.05, .05], [.09, .028], [R - .075, w * .9]].reverse(), n); b.t = null; }
  // body: a floor to stand on, the shield in front, two round cheeks behind
  P(T); skin(b, 10, 14, (u, v) => { const a = (u - .5) * 2.5, k = sin(min(1, v * 1.25) * PI * .5) ** .6 * (v > .86 ? sqrt(max(0, 1 - ((v - .86) / .14) ** 2)) : 1), z = -.10 - v * .78; return [sin(a) * .20 * k, .46 + cos(a) * .27 * k * (1 - .25 * v) - .06, z]; }, { two: 1, su: .7, sv: .8 });
  for (const s of [-1, 1]) skin(b, 14, 10, (u, v) => { const a = -u * TAU * s, c = v * PI * .5; return [s * (.10 + sin(c) * .135), .43 + sin(a) * cos(c) * .19, -.50 + cos(a) * cos(c) * .34]; }, { su: 1.6, sv: .4 });
  P(CREAM); b.bev?.(-.17, .27, -.16, .17, .31, .40, .015); b.s(0x3a3632, .9); for (let i = -2; i < 3; i++) b.bar([i * .055, .315, -.12], [i * .055, .315, .36], .022, .012);
  const wide = v => (.23 - .09 * v * v + .02 * sin(v * PI)) * (v > .84 ? sqrt(max(0, 1 - ((v - .84) / .162) ** 2)) : 1);
  P(T); skin(b, 14, 14, (u, v) => { const x = (u - .5) * 2, w = wide(v); return [x * w, .27 + v * .72, .40 + .05 * v - .10 * x * x - (v < .12 ? (.12 - v) * .7 : 0) + .03 * sin(v * PI)]; }, { two: 1, su: .5, sv: .8 }); P(CREAM); tube(b, Array.from({ length: 23 }, (_, i) => { const t = i / 22, e = t < .5 ? t * 2 : 2 - t * 2, v = 1 - (1 - e) ** 2, x = t < .5 ? 1 : -1; return [x * wide(v), .27 + v * .72, .30 + .05 * v + .03 * sin(v * PI) + .10 * (v > .84 ? ((v - .84) / .16) ** 2 : 0), .011]; }), 6);
  // fork, mudguard, head with its lamp, handlebar
  b.s(0xc8ccd0, .3, .9); tube(b, [[0, 1.0, .46, .03], [0, .62, .53, .03], [.075, .50, .57, .024], [.078, R, .64, .02]], 8, { k: 2 }); P(T); skin(b, 8, 12, (u, v) => { const a = -.55 + v * 2.9, r = R + .045 - .02 * (2 * u - 1) ** 2; return [(u - .5) * .17, R + sin(a) * r, .64 + cos(a) * r]; }, { two: 1, su: .2, sv: .7 }); ball(b, 0, 1.03, .47, .095, .08, .12, 14, 9);
  b.s(0xd8dade, .2, .9); b.at(0, 1.03, .56, 0, PI / 2); turn(b, [[.082, 0], [.088, .03], [.078, .05]], 18); b.t = null; disc(b, 0xfff0c8, 0, 1.03, .612, .076, .076, 18); glow(b, 0xffe8b0, 1); face(b, Array.from({ length: 16 }, (_, i) => [cos(i / 16 * TAU) * .07, 1.03 + sin(i / 16 * TAU) * .07, .614]), [0, 0, 1]);
  b.s(0xc8ccd0, .25, .9); tube(b, [[-.34, 1.04, .34, .013], [-.2, 1.075, .42, .014], [0, 1.08, .45, .015], [.2, 1.075, .42, .014], [.34, 1.04, .34, .013]], 8, { k: 3 }); b.s(0x20201f, .8); for (const s of [-1, 1]) { b.cyl([s * .24, 1.064, .395], [s * .37, 1.03, .325], .021, .021, 9, 3); b.s(0xc8ccd0, .25, .9); b.cyl([s * .22, 1.08, .42], [s * .30, 1.28, .43], .005, .005, 5, 0); b.at(s * .31, 1.30, .43, 0, PI / 2); turn(b, [[.055, 0], [.06, .012], [.03, .03], [0, .034]], 14); b.s(0xe8eef2, .05, 1); turn(b, [[0, 0], [.055, 0]], 14); b.t = null; b.s(0x20201f, .8); }
  // a seat with a worn cover and a white seam, the light behind, the pipe, a spare wheel under a cloth like a marigold
  b.s(0x4a2c22, .6); skin(b, 12, 12, (u, v) => { const a = (u - .5) * 3.0, z = .02 - v * .76, k = 1 - abs(2 * v - 1) ** 6; return [sin(a) * .15 * k, .665 + cos(a) * .10 * k + .025 * (v - .4), z]; }, { two: 1, su: .4, sv: .8 }); b.s(0xe8dcc8, .8); tube(b, Array.from({ length: 15 }, (_, i) => { const v = .04 + i / 14 * .92, k = 1 - abs(2 * v - 1) ** 6; return [0, .667 + .10 * k + .025 * (v - .4) + .002, .02 - v * .76, .004]; }), 4);
  b.s(0xc01818, .2, 0, M.lamp, 0, .7); b.box(-.055, .29, -.885, .055, .345, -.85); b.s(0x8a8680, .4, .8); tube(b, [[.12, .22, -.2, .02], [.14, .19, -.5, .035], [.14, .20, -.86, .03]], 8, { k: 2, cap: 3 }); b.at(0, .585, -.885, PI, PI / 2 - .12); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = .2; b.s(i & 1 ? 0xf0a020 : 0xe07818, .9); skin(b, 2, 2, (u, v) => { const t = a + (u - .5) * .54, q = .06 + v * (r - .06); return [cos(t) * q, .035 * sin(v * PI) + .012 * (i & 1), sin(t) * q]; }, {}); } b.s(0x8a4a14, .9); ball(b, 0, .03, 0, .065, .02, .065, 10, 5); b.t = null;
  // the carrier, and who sits on it
  b.s(0xc8ccd0, .3, .9); for (const s of [-1, 1]) { b.cyl([s * .12, .70, .50], [s * .13, .80, .90], .009, .009, 6, 0); b.cyl([s * .13, .80, .90], [s * .13, .80, .55], .009, .009, 6, 0); } for (const z of [.55, .72, .90]) b.cyl([-.13, .80, z], [.13, .80, z], .009, .009, 6, 0); wood(b, 0xb08a5c); b.box(-.13, .805, .54, .13, .82, .91); b.s(0xd0a868, .99, 1, M.weave); turn(b, [[.12, .82], [.155, .86], [.15, .90], [.12, .87]], 16, 0, .73); duck(b, 0, .84, .72, 1);
}, 60, 61, { one: 1 });
// a paper flag on a stick that somebody holds over the edge; it hangs down from the stick's end
known('rvFlag', b => { wood(b, 0xc8a878); b.cyl([0, .35, -.25], [0, -.02, .02], .006, .006, 5, 0); b.s(0xffffff, .9, 0, M.cloth, 1); skin(b, 2, 4, (u, v) => [0, -.03 - v * .32 + (v > .9 ? .08 * abs(2 * u - 1) * -1 + .04 : 0), .03 + (u - .5) * .28, v], { two: 1 }); }, 90, 91, { one: 1 });

// ---- what moves. O: where the middle of the Barrel is and how it is turned
export const FLAGS = 8;
export function ride(G, [X, Y, Z, yaw]) {
  const o = [0, 0, 0], A = [0, 0, 0, 0], W = [0, 0, 0, 0], s = { a: 3.6, q: 0, v: 0, t: 0, on: 0, got: 0, step: 0 }, was = [0, 0, 0, 0, 0, 0], now = [0, 0, 0, 0, 0, 0], taken = new Uint8Array(FLAGS), D = {}; let fresh = 1, wait = 5;
  const flag = i => (i + .5) / FLAGS * TAU;
  // where it is: contact with the boards, and how it leans
  const place = () => { lane(s.q, o); const c = s.a + yaw; now[0] = X + sin(c) * o[0]; now[1] = Y + o[1]; now[2] = Z + cos(c) * o[0]; now[3] = c + PI / 2; now[4] = -clamp(s.climb ?? 0, -.6, .6); now[5] = -min(o[2], 1.40) - (o[2] < .3 ? min(.35, s.v * s.v / 9.8 / max(1.9, o[0]) * .5) : 0); };
  // one step: it wants to go w fast, lift: a push up or down the wall
  const go = (dt, w, lift = 0) => { s.v = damp(s.v, w, .9, dt); const q = clamp((s.v - 2.6) / 6.6 + lift, 0, .985), old = o[1]; s.q = damp(s.q, q, 1.7, dt); s.a = (s.a + s.v / max(1.9, o[0]) * dt) % TAU; place(); s.climb = damp(s.climb ?? 0, atan2((o[1] - old) / max(dt, 1e-3), max(2, s.v)), 7, dt); if (o[1] > .3 && (s.step += s.v * dt) > .95) { s.step = 0; G.audio.play('step', { v: .32, r: .62, at: now }); } };
  place();
  const show = near => { const B = D.s ??= G.props.dynamic('rvScoot', null, 1), F = D.f ??= G.props.dynamic('rvFlag', null, FLAGS); if (near) { if (fresh) { for (let i = 0; i < 6; i++) was[i] = now[i]; fresh = 0; } for (let i = 0; i < 4; i++) { A[i] = now[i]; W[i] = was[i]; } B.push(A, W, 0xffffff, .5, false, 1, now[4], now[5]); for (let i = 0; i < 6; i++) was[i] = now[i]; for (let i = 0; i < FLAGS; i++) if (!taken[i]) { const c = flag(i) + yaw, y = s.t * 2.1 + i * 1.7, p = [X + sin(c) * 4.62, Y + 5.62 + .03 * sin(y), Z + cos(c) * 4.62, c + PI]; F.push(p, p, [0xe04838, 0xf0b030, 0x3f9a8c, 0x3a78b8, 0xe07a96, 0x6aa850][i % 6], .5, false, 1.25, .1 * sin(y)); } } B.flush(); F.flush(); };
  return {
    update(dt) {
      const p = G.S.p, d = hypot(p.x - X, p.z - Z); s.t += dt; if (d > 160) { fresh = 1; return show(false); }
      // the duck rides for the gallery. Whoever comes to the door finds it back on the floor
      if (!s.on) { const door = d < 11 && p.y < Y + 3; wait -= dt; if (wait < -24 || door && wait < 0) { go(dt, 0); if (s.v < .5) wait = door ? 1.5 : 6; } else if (wait < 0) go(dt, 7.4 + .9 * sin(s.t * .5)); else { s.v = damp(s.v, 0, 2, dt); s.q = damp(s.q, 0, 2, dt); place(); } }
      show(true);
    },
    run(id) {
      if (id !== 'barrel') return; const K = G.doings, I = G.input, { S } = G; s.on = 1; s.got = 0; taken.fill(0); let t = 0;
      const way = { id, n: 'The Barrel', x: now[0], y: now[1], z: now[2], to: [X + sin(yaw) * 7.6, Y + .05, Z + cos(yaw) * 7.6, yaw + PI], K: {
        move(_, c, dt) {
          const m = clamp(I.my, -1, 1); t += dt; go(dt, t > 50 ? 1.5 : t < 2 ? 3 : clamp(7.3 + .7 * sin(t * .6) + m * 2.3, 4.6, 9.4), t > 4 && t < 50 ? m * .1 : 0); // faster is higher
          const k = o[2] / 1.48, L = .30, r = o[0] - sin(o[2]) * L, a = s.a + yaw; K.put(c, X + sin(a) * r, Y + o[1] + cos(o[2]) * L, Z + cos(a) * r, now[3], now[4], now[5], dt);
          // the eye stands near the middle and turns with them
          S.cam.yaw = a + .62; S.cam.d = 3.2 + .5 * k; S.cam.p = -.16 - .1 * k; S.cam.h = .5;
          for (let i = 0; i < FLAGS; i++) { const e = atan2(sin(s.a - flag(i)), cos(s.a - flag(i))); if (!taken[i] && o[1] > 4.05 && abs(e) < .16) { taken[i] = 1; s.got++; G.audio.play('coin', { v: .5 }); G.audio.note('chime', 520 * 1.122 ** s.got, .5, { at: now }); G.input.rumble(.2, .1, 80); } }
          if (t > 52 && s.v < 2.6 || t > 62) K.leave('step', 1);
        },
        end() { s.on = 0; wait = 7; const n = s.got; K.score(way, n, n > FLAGS - 1 ? 'All eight flags. The duck looks almost surprised.' : n ? `${n} of ${FLAGS} paper flags. The crowd up there would like its arms back.` : 'Round and round, and every flag still in its hand.'); } } };
      const c = K.take(way, 'sit', { d: 3.2, h: .5, k: 7, p: -.16 }); G.audio.note('horn', 392, .12, { at: now }); return { update: () => K.cur !== c, stop() {} };
    } };
}
