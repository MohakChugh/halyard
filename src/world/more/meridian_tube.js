// The Tube: the road from New Meridian to Hanlu Bay. There is no hill to go into here, so it leaves Brackwater inside a mole: a sea wall as wide as a street,
// with a gate of limestone, a walk with benches, flowers and lights on top, and at its far end the tower that gives the tunnel its air.
// All measures in metres from the mouth of the tunnel (TUBE in ../atlas.js): the way out goes towards +z, the open sea lies towards -z, x runs to the right of whoever drives in.
// The inside of the tunnel comes from ../tunnel.js, what happens in it from game/border.js.
import { Site } from './site.js';
import { TUBE } from '../atlas.js';
import { GK } from '../ground.js';
import * as G from '../poly.js';
import { lining, WALL, SPRING, RISE } from '../tunnel.js';
import { bow, even, stone, wedge, mortar, pierced, row, weep } from '../lands/mouthshapes.js';
import { signs } from '../lands/mouths.js';
import { shore3 } from '../plan.js';
import { slab, post, beam, turn, tube, ball, ladder, cloth, TAU } from './craft.js';
import { bench, ironLamp, flowerBorder } from './fair_parts.js';
import { sign } from './meridian_fair.js';
import { M } from '../prefabs.js';
import * as pen from './pens.js';
import { sin, cos } from '../../core/exact.js';
const { min, max, abs, round, sqrt, PI } = Math, SIDES = [-1, 1];
const H = TUBE.h, W = H + WALL, A = W - .12, DEEP = TUBE.deep; // half the road, the wall of the tunnel, the edge of the arch, how far in the tunnel goes
const OUT = 9.2, TOP = 8.2, SHORE = -24.3, BAY = 13, Z0 = -18, NB = 10, END = -DEEP - 10.6, WALK = 8.1; // half the mole, the height of its walk, where the sea begins, how long a bay is, where the first one starts, how many there are, where the round head begins, half of what is paved up there
const Z = .5, PAVE = .16, FLAT = [-4.8, -6.4], HEAD = -13.2, BACK = -15.4, MID = 4.16; // the front of the gate; the stairs beside it: their landing half way, where they arrive, the wall behind them, how high the landing is
const AIR = -DEEP - 6; // the middle of the tower

// ---- what it is made of
const sand = t => [.92, .9, .86].reduce((v, f, i) => v | round((t >> 16 - 8 * i & 255) * f) << 16 - 8 * i, 0); // limestone that has stood in the salt air for a while
const lime = (b, t = 0xd3c8b2, o) => b.scan('ashlar', sand(t), { wear: .6, moss: .06, ...o }), cut = (b, t = 0xdacfba, o) => b.scan('ashlar', sand(t), { wear: .5, moss: .04, size: 2.2, ...o });
const black = b => b.scan('granite', 0x3d4349, { wear: .3, rough: .28, size: 2.4 }), rough = (b, t, o) => b.scan('stoneRough', t, { wear: .8, size: 2, ...o });
const bronze = (b, t = 0x8a7448) => b.scan('paintedMetal', t, { wear: .55, metal: .7, rough: .4 }), brick = (b, t = 0xc9b3a4) => pen.brick(b, t, { wear: .7, moss: .08 });
lime.wet = (b, k) => lime(b, [16, 8, 0].reduce((v, s) => v | round((0xd3c8b2 >> s & 255) * (1 - .5 * k)) << s, 0), { wear: 1, moss: .3, rough: .3 });
const led = (b, c) => b.s(c, .4, 0, M.lamp, 0, .35); // a coloured lamp that keeps its colour at night (M.neon takes the one of the whole thing)

// a slab between two places to the side, on the side e; k: which faces nobody sees
const at = (b, e, xa, xb, y0, y1, za, zb, c, k) => slab(b, min(e * xa, e * xb), y0, min(za, zb), max(e * xa, e * xb), y1, max(za, zb), c, k);
// a face that looks to the side e: from (x0, y0) up to (x1, y1), between two places along the mole
const side = (b, e, x0, x1, y0, y1, za, zb) => { const [p, q] = e > 0 ? [za, zb] : [zb, za]; b.quad([e * x0, y0, p], [e * x0, y0, q], [e * x1, y1, q], [e * x1, y1, p]); };
const floor = (b, xa, xb, y, za, zb) => b.quad([min(xa, xb), y, max(za, zb)], [max(xa, xb), y, max(za, zb)], [max(xa, xb), y, min(za, zb)], [min(xa, xb), y, min(za, zb)], undefined, [0, 1, 0]);
// stones in a row along the mole, each about l long
const course = (b, e, xa, xb, y0, y1, za, zb, l, c = .025, k = '') => { const n = max(1, round((za - zb) / l)), w = (za - zb) / n; for (let i = 0; i < n; i++) at(b, e, xa, xb, y0, y1, zb + i * w + .004, zb + (i + 1) * w - .004, c, k + (e > 0 ? 'l' : 'r')); };
// a star with eight points, as on a chart, raised in its middle
const star = (b, R) => { const P = k => { const a = k / 16 * TAU, r = R * (k & 1 ? .24 : k & 3 ? .6 : 1); return [sin(a) * r, cos(a) * r, 0]; }; for (let k = 0; k < 16; k++) b.tri([0, 0, R * .2], P(k + 1), P(k)); };

// ---- the mole. From the water up: courses of big blocks, slippery and green below, bare above; a ledge; the smooth wall; the cornice; the edge of the walk
const PROFILE = [[-9, 11, -2.6, 10.3, 0x3a3f35, .9], [-2.6, 10.3, -1.8, 10.2, 0x4d5243, .9], [-1.8, 10.2, -.9, 10.1, 0x7e7a6c, .6], [-.9, 10.1, .9, 9.85, 0xb0a797, .2], [.9, 9.85, .9, 9.32, 1], [.9, 9.32, 7, OUT, 0], [7, OUT, 7, 9.42, 1], [7, 9.42, 7.4, 9.42, 1], [7.4, 9.42, 7.4, 9.64, 1], [7.4, 9.64, 7.72, 9.64, 1], [7.72, 9.64, 7.72, 9.36, 1], [7.72, 9.36, 8.42, 9.34, 1], [8.42, 9.34, 8.42, 8.92, 1], [8.42, 8.92, TOP, 8.92, 1]];
const skin = (b, t, moss) => t > 1 ? rough(b, t, { moss }) : t ? cut(b, 0xcfc4af) : lime(b);
// i0, i1: which bays
function mole(b, f, i0, i1) {
  const last = i1 === NB, za = i0 ? Z0 - i0 * BAY : BACK, zb = Z0 - i1 * BAY, z1 = last ? END : zb;
  for (const e of SIDES) {
    for (const [y0, x0, y1, x1, t, moss] of PROFILE) { const from = y0 < .9 && !i0 ? SHORE + .4 : za; skin(b, t, moss); if (from > z1) side(b, e, x0, x1, y0, y1, from, z1); }
    for (let i = i0; i < i1; i++) {
      const z = Z0 - i * BAY, zc = z - BAY / 2;
      course(f, e, 9, 9.45, 6.98, 7.38, z, z - BAY, 3.25, .025, 't'); course(f, e, 9, 9.68, 7.4, 7.74, z, z - BAY, 3.25, .04); course(f, e, 8.9, 9.38, 7.76, 8.45, z, z - BAY, 3.25, .03, 'b');
      // a pilaster that stands forward in three steps, and between two of them a round window with bars: lit from the tunnel
      for (const [p, x, y] of [[.95, 9.62, 6.4], [.62, 9.74, 6.7], [.3, 9.86, 7]]) { cut(b, 0xdacfba, { seed: i }); at(b, e, 9.2, x, .88, y, z - p, z + p, .03, e > 0 ? 'l' : 'r'); }
      b.at(e * 9.25, 3.9, zc, e * PI / 2, PI / 2); cut(b, 0xcabfa9); turn(b, [[.86, .13], [1.12, .13], [1.12, .13], [1.18, .08], [1.18, -.1]].reverse(), 20); bronze(b); turn(b, [[.86, .02], [.86, .11], [.78, .13], [.70, .11], [.70, .02]], 20); pen.pane(b, 0xffd79a, 1); turn(b, [[.72, .05], [0, .05]], 16); b.t = null;
      f.at(e * 9.25, 3.9, zc, e * PI / 2); bronze(f); for (const a of [0, PI / 3, PI * 2 / 3]) beam(f, [cos(a) * -.72, sin(a) * -.72, .1], [cos(a) * .72, sin(a) * .72, .1], .045, .05, .008); f.at(e * 9.25, 3.9, zc, e * PI / 2, PI / 2); for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * TAU; turn(f, [[.036, .128], [.026, .15], [0, .157]], 6, cos(a) * .99, sin(a) * .99); }
      // what runs off the walk comes out of a pipe under the cornice and goes down the stone
      f.at(e * 9.21, 0, 0, e * PI / 2); for (const u of [2.3, -2.3]) weep(f, -e * (zc + u), 6.3, .02, lime.wet); f.t = null;
      if (i === 2 || i === 7) { pen.rust(b, 0xb9a79c); ladder(b, [e * 10.36, -5, zc], [e * 9.98, .95, zc], .5, [0, 0, 1]); }
    }
  }
  // the walk on top is paved (tubeWay()), with a band of pale stones along both edges
  for (const e of SIDES) { pen.dressed(b, 0xa89e8d, { moss: 0 }); floor(b, e * WALK, e * 9, TOP, i0 ? za : Z - .9, z1); }
  if (!last) return;
  // the round head
  const N = 12, P = (r, i) => { const a = PI * i / N; return [cos(a) * r, z1 - sin(a) * r * .9]; };
  for (let i = 0; i < N; i++) { for (const [y0, x0, y1, x1, t, moss] of PROFILE) { skin(b, t, moss); const p = P(x0, i), q = P(x0, i + 1), u = P(x1, i), v = P(x1, i + 1); b.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [v[0], y1, v[1]], [u[0], y1, u[1]]); } pen.dressed(b, 0xa89e8d, { moss: 0 }); const [p, q, u, v] = [P(8.95, i), P(8.95, i + 1), P(WALK, i), P(WALK, i + 1)]; b.quad([u[0], TOP, u[1]], [p[0], TOP, p[1]], [q[0], TOP, q[1]], [v[0], TOP, v[1]], undefined, [0, 1, 0]); }
}
// a railing: posts, a broad rail one can lean on, thin ones below. p: [x, height, z] of its foot
function railing(b, p, step = 2.17) {
  for (let i = 0; i + 1 < p.length; i++) {
    const [ax, ay, az] = p[i], [bx, by, bz] = p[i + 1], n = max(1, round(sqrt((bx - ax) ** 2 + (bz - az) ** 2) / step)), q = (t, h) => [ax + (bx - ax) * t, ay + (by - ay) * t + h, az + (bz - az) * t];
    bronze(b); for (let k = i ? 1 : 0; k <= n; k++) { const [x, y, z] = q(k / n, 0); b.box(x - .035, y, z - .035, x + .035, y + .86, z + .035, 'bt'); b.cyl([x, y, z], [x, y + .035, z], .075, .06, 6, 2); }
    beam(b, q(0, .88), q(1, .88), .13, .055, .02); for (const h of [.2, .42, .64]) b.bar(q(0, h), q(1, h), .024);
  }
}
const CURVE = Array.from({ length: 13 }, (_, i) => { const a = PI * i / 12; return [cos(a) * 9.13, 8.42, END - sin(a) * 9.13 * .9]; });

// ---- the gate: an arch in three rings, over it the sun in bronze and stone, the name, a crown in steps with an armillary sphere, and a tower on either side with a slot of light in it
function portal(b, f) {
  lime(b); pierced(b, A, .3, 6.95, -.3, 11.3, Z); b.quad([6.95, TOP, -.7], [-6.95, TOP, -.7], [-6.95, 11.3, -.7], [6.95, 11.3, -.7]);
  black(b); { const T = even(A, 15); for (let i = 0; i < 15; i++) wedge(b, A, T[i], T[i + 1], 0, .36, -.3, Z + .06, .02); } mortar(b, A, -.29, Z + .03); bronze(b); { const T = even(A, 12); for (let i = 0; i < 12; i++) wedge(b, A, T[i], T[i + 1], .36, .5, Z - .1, Z + .2, .025); }
  { const T = even(A, 21); for (let i = 0; i < 21; i++) { const k = i === 10; cut(b, [0xdacfba, 0xd2c6b0, 0xe0d6c2][i % 3], { seed: i }); wedge(b, A, T[i], T[i + 1], .5, k ? 1.7 : 1.4, Z - .1, Z + (k ? .56 : .36), .035); } }
  for (const e of SIDES) { black(b); at(b, e, A, A + 1.5, -.3, .9, -.3, Z + .46, .03, 'bk'); at(b, e, A, A + .36, .9, SPRING, -.3, Z + .06, .02, 'btk'); bronze(b); at(b, e, A + .36, A + .5, .9, SPRING, Z - .1, Z + .2, .025, 'btk'); for (let i = 0; i < 4; i++) { cut(b, [0xd2c6b0, 0xdacfba][i & 1], { seed: i + 30 }); at(b, e, A + .5, A + 1.4, .9 + i * .625, .9 + (i + 1) * .625, Z - .1, Z + .36, .035, 'k'); } }
  b.at(0, 7.6, Z + .57); bronze(b, 0xc4a25a); star(b, .42); b.t = null;
  // the sun: rays from the arch up to the ledge under the name, every other one of bronze
  const end = t => { const [x, y] = bow(A, t, 1.52), k = min((9.18 - SPRING) / max(.01, y - SPRING), 6.8 / max(.01, abs(x))); return [x * k, SPRING + (y - SPRING) * k, k]; }, N = 29, t0 = .42, dt = (PI - 2 * t0) / N;
  for (let i = 0; i < N; i++) { const p = t0 + i * dt + .008, q = p + dt - .016, u = end(p), v = end(q); if (min(u[2], v[2]) < 1.03) continue; i & 1 ? bronze(b, 0xa98a50) : cut(b, 0xe2d8c4, { seed: i }); stone(b, [bow(A, p, 1.52), bow(A, q, 1.52), v, u], Z - .02, Z + (i & 1 ? .06 : .13), .02); }
  cut(b); row(b, -6.95, 6.95, 1.7, 9.2, 9.46, Z - .1, Z + .32, .03); at(b, 1, -2.85, 2.85, 9.5, 11.3, Z - .1, Z + .2, .04, 'k'); for (const e of SIDES) for (let x = 3.12; x < 6.8; x += .29) b.box(e * x - .085, 9.46, Z, e * x + .085, 11.25, Z + .1, 'kbt');
  for (const [w, y0, y1, z0, z1] of [[6.98, 11.25, 11.52, -.86, .46], [4.3, 11.52, 12.0, -.64, .26], [3.1, 12.0, 12.45, -.5, .12], [1.9, 12.45, 12.9, -.38, 0]]) { cut(b, 0xe0d6c2); y0 < 11.5 ? row(b, -w, w, 1.55, y0, y1, z0, Z + z1, .035, '') : slab(b, -w, y0, z0, w, y1, Z + z1, .04, 'b'); }
  // the armillary sphere: the circles of the sky round a globe that glows
  const R = 1.3, y = 15.0, C = .06, ringAt = (n, fn) => Array.from({ length: n }, (_, i) => fn(cos(i / n * TAU), sin(i / n * TAU))); black(b); turn(b, [[1.0, 12.88], [1.0, 13.1], [1.0, 13.1], [.62, 13.2], [.5, 13.4], [.3, 13.52]], 24, 0, C); bronze(b, 0xb08f4e); turn(b, [[.34, 13.5], [.34, 13.56], [.12, 13.62], [.10, 13.7]], 14, 0, C);
  for (const g of [b, f]) { g.at(0, y, C, .6, .41); bronze(g, 0xb08f4e); }
  turn(b, [[R + .02, -.1], [R + .08, -.1], [R + .08, -.1], [R + .08, .1], [R + .08, .1], [R + .02, .1], [R + .02, .1], [R + .02, -.1]], 36); for (const a of [0, PI / 2]) tube(b, ringAt(30, (c, s) => [c * cos(a) * R, s * R, c * sin(a) * R]), .045, 6, true); for (const a of [PI / 4, PI * 3 / 4]) tube(f, ringAt(26, (c, s) => [c * cos(a) * R * .97, s * R * .97, c * sin(a) * R * .97]), .024, 5, true);
  for (const e of SIDES) { tube(f, ringAt(26, (c, s) => [c * R * .917, e * R * .4, s * R * .917]), .026, 5, true); tube(f, ringAt(18, (c, s) => [c * R * .4, e * R * .917, s * R * .4]), .026, 5, true); ball(b, 0, e * (R + .3), 0, .09, 10); } tube(b, [[0, -R - .3, 0], [0, R + .3, 0]], .035, 6); pen.lit(b, 0xffe6b8, .9); ball(b, 0, 0, 0, .42, 16); b.t = f.t = null; bronze(b, 0xb08f4e); post(b, 0, 13.6, C, .14, .16, .14, .02);
  // the towers
  for (const e of SIDES) {
    const x = e * 8.42, s = (h, y0, y1, z0, z1, c = .05, k = 'b') => slab(b, x - h, y0, z0, x + h, y1, z1, c, k);
    black(b); s(1.6, -.3, 1.0, -1.5, 1.86); cut(b); s(1.47, 1.0, 9.9, -1.4, 1.7); cut(b, 0xe0d6c2); s(1.54, 1.0, 1.24, -1.46, 1.78); s(1.22, 9.9, 11.7, -1.1, 1.42); s(1.28, 11.5, 11.72, -1.16, 1.48); s(.95, 11.7, 12.9, -.85, 1.12); s(1.0, 12.72, 12.92, -.9, 1.18); s(.66, 12.9, 13.6, -.55, .82);
    pen.pane(b, 0xffd28a, 1); b.quad([x - .3, 2.3, 1.705], [x + .3, 2.3, 1.705], [x + .3, 9.0, 1.705], [x - .3, 9.0, 1.705]); bronze(b); for (const k of SIDES) { slab(b, x + k * .34 - .05, 2.2, 1.69, x + k * .34 + .05, 9.3, 1.84, .015, 'k'); slab(b, x + k * .12 - .016, 2.3, 1.7, x + k * .12 + .016, 9.0, 1.78, .006, 'k'); } for (let i = 0; i < 9; i++) slab(b, x - .3, 2.24 + i * .84, 1.69, x + .3, 2.32 + i * .84, 1.80, .012, 'k');
    // ribs beside the light, a little sun over it
    cut(b, 0xe0d6c2); for (const k of SIDES) for (const [u, y1] of [[.58, 9.5], [.86, 9.25], [1.14, 9.0]]) at(b, 1, x + k * u - .085, x + k * u + .085, 1.24, y1, 1.68, 1.80, .025, 'kb'); b.at(x, 9.48, 1.72); bronze(b, 0xc4a25a); star(b, .3); b.t = null;
    bronze(b, 0x7f9a86); s(.76, 13.6, 13.76, -.65, .92, .03); turn(b, [[.34, 13.76], [.3, 13.9], [.16, 14.05], [.09, 14.3], [.055, 14.6], [.04, 19.5]], 10, x, .13); pen.brass(b); ball(b, x, 19.58, .13, .12, 10);
    for (const [i, c] of [pen.TEAL, pen.CREAM, pen.TEAL].entries()) { pen.flying(b, c); cloth(b, [x + .05, 19.3 - i * .56, .13], [x + .05, 18.74 - i * .56, .13], [2.7, -.14, .3], 10, 2); }
  }
  // who may drive where: a green arrow for those who go in, a red cross for the other half of the road
  for (const e of SIDES) { const x = e * H / 2, y = 5.42; pen.iron(b); slab(b, x - .38, y - .38, -.12, x + .38, y + .38, .1, .03); beam(b, [x, y + .36, 0], [x, 6.25, 0], .07, .07, .01); led(b, e > 0 ? 0x14b848 : 0xd01c10); b.at(x, y, .108, 0); if (e > 0) { b.quad([-.07, -.05, 0], [.07, -.05, 0], [.07, .27, 0], [-.07, .27, 0]); b.tri([0, -.28, 0], [.22, 0, 0], [-.22, 0, 0]); } else for (const k of SIDES) b.quad([-.27, k * -.27 - .06, 0], [-.21, k * -.27 - .06 * k - .03, 0], [.27, k * .27 + .06, 0], [.21, k * .27 + .06 * k + .03, 0]); b.t = null; }
}

// ---- the stairs on both sides of it
const RISE_AT = [[2.4, 1.16], [2, 1.28], [FLAT[0], MID + 1.04], [FLAT[1], MID + 1.04], [HEAD, TOP + 1.04], [BACK, TOP + 1.04]]; // how high the wall beside them is, along the mole
function stairs(s) {
  const { b, f } = s, X = 10.99, w = 3.3;
  for (const e of SIDES) {
    const x = e * X, step = b => cut(b, 0xc9bfac, { wear: .9 }); step(b); s.stairs(b, x, 2, x, FLAT[0], w, PAVE, MID); step(b); s.stairs(b, x, FLAT[1], x, HEAD, w, MID, TOP); s.box(x, 0, (FLAT[0] + FLAT[1]) / 2, w, MID, 1.6); s.box(x, 0, (HEAD + BACK) / 2, w + .4, TOP, 2.2);
    pen.dressed(b, 0xa89e8d, { moss: 0 }); floor(b, e * 9.2, e * 12.66, MID, FLAT[0], FLAT[1]); floor(b, e * 8.9, e * 12.66, TOP, HEAD, BACK);
    // the outer wall: both faces of it, a broad edge on top, a lamp at its foot
    for (const d of SIDES) { const k = e * d, L = RISE_AT.map(([z, y]) => [-z * k, y]), P = [[-BACK * k, -.3], ...k > 0 ? [...L.reverse(), [-2.4, -.3]] : [[2.4, -.3], ...L]]; b.at(e * (d > 0 ? 13 : 12.66), 0, 0, k * PI / 2); lime(b); stone(b, P, -.17, 0, .02); b.t = null; }
    cut(b); for (let i = 0; i < 5; i++) { const [z0, y0] = RISE_AT[i], [z1, y1] = RISE_AT[i + 1]; if (i) beam(b, [e * 12.83, y0 + .05, z0 + .02], [e * 12.83, y1 + .05, z1 - .02], .5, .15, .025); s.solid([[e * 12.62, z0], [e * 13.02, z0], [e * 13.02, z1], [e * 12.62, z1]], -.3, min(y0, y1) + .1); }
    lime(b); at(b, e, 9.0, 13, -.3, TOP + 1.04, BACK - .34, BACK, .03, 'b'); cut(b); at(b, e, 8.92, 13.08, TOP + 1.0, TOP + 1.16, BACK - .42, BACK + .08, .03); s.box(e * 11, -.3, BACK - .17, 4, TOP + 1.4, .34);
    cut(b, 0xe0d6c2); post(b, e * 12.83, -.3, 2.6, .86, 1.9, .86, .035, 'b'); post(b, e * 12.83, 1.6, 2.6, 1.0, .16, 1.0, .03); bronze(b); turn(b, [[.2, 1.76], [.2, 1.82], [.08, 1.92], [.07, 2.02], [.16, 2.1]], 14, e * 12.83, 2.6); pen.lit(b, 0xffe6b8, .95); ball(b, e * 12.83, 2.32, 2.6, .25, 16); s.box(e * 12.83, -.3, 2.6, .9, 2.1, .9); s.lamp(e * 12.4, 2.7, 3.2, .4);
    // hand rails on both sides, on brackets
    for (const [q, o, z0] of [[9.42, -1, -1.62], [12.5, 1, 2.1]]) { bronze(b); const p = [[z0, PAVE + (2 - z0) * (MID - PAVE) / (2 - FLAT[0])], [FLAT[0], MID], [FLAT[1], MID], [HEAD, TOP], [HEAD - .5, TOP]].map(([z, y]) => [e * q, y + .92, z]); tube(b, [[p[0][0], p[0][1] - .22, p[0][2] + .1], ...p, [p[4][0], p[4][1] - .2, p[4][2] - .06]], .028, 8); bronze(f); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) { if (i === 1 && k % 3) continue; const t = (k + .5) / 4, [, y0, z0] = p[i], [, y1, z1] = p[i + 1], y = y0 + (y1 - y0) * t, z = z0 + (z1 - z0) * t; tube(f, [[e * q, y - .02, z], [e * q, y - .1, z], [e * (q + o * .13), y - .14, z]], .012, 5); } }
    // a wall of the mole beside the steps, and the rail above it
    lime(b); side(b, e, 9.24, OUT, -.3, TOP + .24, -1.4, HEAD); b.quad([e * 9.24, TOP + .24, -1.4], [e * 9.24, TOP + .24, HEAD], [e * 8.92, TOP + .24, HEAD], [e * 8.92, TOP + .24, -1.4], undefined, [0, 1, 0]); side(b, -e, -8.92, -8.92, TOP, TOP + .24, -1.4, HEAD); b.quad([e * 8.92, TOP, HEAD], [e * 9.24, TOP, HEAD], [e * 9.24, TOP + .24, HEAD], [e * 8.92, TOP + .24, HEAD], undefined, [0, 0, -1]);
  }
}

// ---- the tower at the end: it breathes for the tunnel. Its middle is at 0, 0
function tower(b, f) {
  const box = (w, y0, y1, c = .06, k = 'b') => slab(b, -w, y0, -w, w, y1, w, c, k), four = fn => { for (let k = 0; k < 4; k++) { b.at(0, 0, 0, k * PI / 2); f.at(0, 0, 0, k * PI / 2); fn(k); } b.t = f.t = null; };
  black(b); box(4.7, TOP - .2, 9.3); lime(b); box(4.4, 9.3, 14.7); cut(b, 0xe0d6c2); box(4.66, 14.6, 14.95, .05, ''); box(4.52, 14.95, 15.2, .04);
  brick(b, 0x9c8478); box(3.5, 15.2, 31.6, .02, 'bt'); cut(b); box(4.2, 31.5, 32.0, .05, ''); box(4.0, 32.0, 32.3, .04); lime(b); box(3.1, 32.3, 35.3); cut(b, 0xe0d6c2); box(3.26, 35.1, 35.42, .04); lime(b); box(2.2, 35.4, 37.5); cut(b, 0xe0d6c2); box(2.36, 37.35, 37.62, .04);
  four(k => {
    // piers of brick; between them slats of copper, and a dark room behind
    brick(b); for (const e of SIDES) { slab(b, e * 3.2 - .75, 15.2, 2.5, e * 3.2 + .75, 31.5, 3.95, .03, 'bt'); slab(b, e * .98 - .27, 15.2, 3.3, e * .98 + .27, 31.0, 3.82, .03, 'bt'); }
    for (const x of [-1.85, 0, 1.85]) { const w = x ? .6 : .71; b.s(0x0a0c0c, .9); b.quad([x - w, 15.6, 3.52], [x + w, 15.6, 3.52], [x + w, 30.6, 3.52], [x - w, 30.6, 3.52]); pen.copper(b, 0x7d9d8c); for (let y = 15.7; y < 30.4; y += .42) b.quad([x - w, y, 3.74], [x + w, y, 3.74], [x + w, y + .3, 3.54], [x - w, y + .3, 3.54]);
      cut(b); for (const y of [15.2, 22.6, 30.5]) slab(b, x - w - .05, y, 3.4, x + w + .05, y + .5, 3.88, .03); }
    // the crown: ribs in steps, a window of light in each side
    cut(b, 0xe0d6c2); for (let i = -4; i < 5; i++) if (abs(i) > 1) slab(b, i * .62 - .13, 32.3, 3.0, i * .62 + .13, 34.9 - abs(i) * .22, 3.3, .025, 'bk'); pen.pane(b, 0xffd28a, 1); b.quad([-.62, 32.7, 3.11], [.62, 32.7, 3.11], [.62, 34.7, 3.11], [-.62, 34.7, 3.11]); bronze(b); for (const x of [-.66, -.22, .22, .66]) slab(b, x - .04, 32.6, 3.08, x + .04, 34.8, 3.2, .01, 'k'); for (const y of [32.62, 33.3, 34, 34.72]) slab(b, -.7, y, 3.08, .7, y + .07, 3.18, .01, 'k');
    // what one sees on the way round: a round window in the foot, a ledge with a drip below it
    if (k) { b.at(0, 12.0, 0, k * PI / 2); cut(b, 0xcabfa9); stone(b, Array.from({ length: 16 }, (_, i) => [cos(i / 16 * TAU) * 1.2, sin(i / 16 * TAU) * 1.2]), 4.38, 4.52, .04); black(b); stone(b, Array.from({ length: 16 }, (_, i) => [cos(i / 16 * TAU) * .92, sin(i / 16 * TAU) * .92]), 4.5, 4.54, .015); bronze(b); for (let i = 0; i < 7; i++) { const h = -.72 + i * .24, w = sqrt(.86 ** 2 - h * h); beam(b, [-w, h, 4.58], [w, h, 4.58], .13, .03, .008); } }
  });
  // the cap: copper in steps, green from the salt, with a light for whoever flies
  for (let i = 0, w = 2.0, y = 37.6; i < 6; i++, w -= .33) { pen.copper(b, [0x7fa895, 0x759c8a][i & 1]); slab(b, -w, y, -w, w, y += .52, w, .05, 'b'); } bronze(b, 0xb08f4e); turn(b, [[.3, 40.7], [.26, 40.9], [.1, 41.2], [.05, 41.8], [.03, 43.6]], 10); b.s(0xff2418, .3, 0, M.beacon, 0, 1); ball(b, 0, 43.7, 0, .16, 8);
  // the door, and what is written over it
  b.at(0, 0, 4.4); f.at(0, 0, 4.4); cut(b, 0xe0d6c2); for (const e of SIDES) at(b, e, 1.15, 1.75, 9.3, 12.7, -.05, .22, .04, 'kb'); slab(b, -1.95, 12.7, -.05, 1.95, 13.25, .3, .04, 'k'); bronze(b, 0x6d5c3c); for (const e of SIDES) { at(b, e, .02, 1.14, TOP, 12.68, -.02, .06, .02, 'kb'); bronze(f, 0x8a7448); for (const y of [8.6, 9.95, 11.3]) at(f, e, .18, .98, y, y + 1.15, .05, .09, .02, 'k'); pen.brass(f); tube(f, [[e * .12, 9.9, .09], [e * .12, 9.95, .15], [e * .12, 10.6, .15], [e * .12, 10.65, .09]], .02, 6); }
  b.at(0, 13.85, 4.42); f.at(0, 13.85, 4.42); sign(b, f, 4.2, 1.0, [['THE TUBE BREATHES HERE', .22], ['PLEASE HUM ALONG', .17]], { board: 0x23343c }); b.t = f.t = null;
}

// ---- what stands on the walk
const FLOWERS = flowerBorder(6, 1.5);
// a dome of glass in a ring of stone; at night the light of the tunnel comes up through it
function dome(b) { cut(b); turn(b, [[1.78, 0], [1.78, .4], [1.78, .4], [1.7, .46], [1.7, .46], [1.38, .46], [1.38, .46], [1.38, .3]], 28); bronze(b); turn(b, [[1.46, .44], [1.46, .54], [1.36, .54]], 28); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; tube(b, [[1.42, .5], [1.2, .86], [.75, 1.12], [.2, 1.24]].map(([r, y]) => [cos(a) * r, y, sin(a) * r]), .024, 5, false, false); } turn(b, [[1.0, 1.0], [1.03, 1.03], [.99, 1.05]], 24); turn(b, [[.22, 1.22], [.2, 1.3], [.06, 1.36], [0, 1.37]], 12); pen.pane(b, 0xffdf9e, 1); turn(b, [[1.4, .5], [1.18, .84], [.74, 1.1], [.2, 1.22], [0, 1.23]], 24); }
dome.far = b => { b.s(0xcfc4af, .9); b.cyl([0, 0, 0], [0, .46, 0], 1.78, 1.74, 12, 2); pen.pane(b, 0xffdf9e, 1); turn(b, [[1.4, .46], [1, .95], [0, 1.23]], 10); }; dome.near = 70; dome.max = 420;
// a ring of cork for whoever fell in, on a post of the railing; it looks along +z
function lifebuoy(b) { pen.painted(b, pen.CREAM); post(b, 0, 0, -.06, .12, 1.7, .1, .012); slab(b, -.3, 1.55, -.05, .3, 1.8, 0, .01); const R = n => Array.from({ length: n }, (_, i) => i / 20 * TAU); pen.gloss(b, 0xe8e2d2); tube(b, R(20).map(a => [cos(a) * .3, 1.12 + sin(a) * .3, .06]), .062, 8, true); pen.gloss(b, pen.RED); for (let k = 0; k < 4; k++) tube(b, [-2, -1, 0, 1, 2].map(i => { const a = k * PI / 2 + i * .13; return [cos(a) * .3, 1.12 + sin(a) * .3, .06]; }), .068, 8, false, false); pen.rope(b, 0xd8cba8); tube(b, R(21).map((a, i) => [cos(a) * (.39 + (i % 5 ? .03 : 0)), 1.12 + sin(a) * (.39 + (i % 5 ? .03 : 0)), .06]), .009, 4, false, false); }
lifebuoy.near = 60;
// a pair of big glasses on a post, for looking at ships
function glasses(b) { pen.iron(b, 0x3d6a66); turn(b, [[.2, 0], [.2, .05], [.2, .05], [.09, .1], [.06, .2], [.055, .98], [.09, 1.04], [.09, 1.12]], 14); slab(b, -.17, 1.12, -.12, .17, 1.4, .14, .04); for (const x of [-.085, .085]) { pen.iron(b, 0x3d6a66); b.cyl([x, 1.29, .13], [x, 1.3, .32], .062, .072, 12, 0); b.cyl([x, 1.28, -.2], [x, 1.29, -.1], .04, .05, 10, 0); pen.glass(b); b.cyl([x, 1.3, .30], [x, 1.3, .305], .066, .066, 12, 2); } pen.brass(b); slab(b, .165, 1.2, -.03, .18, 1.32, .05, .004); }
glasses.near = 60;
// a low post of black iron with a bright ring
function bollard(b) { pen.iron(b, 0x20262a); turn(b, [[.17, 0], [.17, .06], [.17, .06], [.12, .1], [.1, .2], [.095, .74], [.13, .8], [.13, .84], [.09, .95], [0, 1.0]], 12); b.s(0xf2efe6, .3, 0, M.plain); turn(b, [[.101, .6], [.101, .68]], 12); }
bollard.near = 90;

// the box of whoever takes the toll: a wave. It stands on the right pavement; the arm beside it always points at the sky
function booth(s, x, z) {
  const { b, f } = s, w = 1.15, d = 1.5, y = PAVE; for (const g of [b, f]) g.at(x, y, z);
  black(b); slab(b, -w - .06, -.1, -d - .06, w + .06, .28, d + .06, .03, 'b'); pen.tiles(b, 0x4f8a86); slab(b, -w, .28, -d, w, 1.05, d, .02, 'bt'); bronze(b); slab(b, -w - .05, 1.05, -d - .05, w + .05, 1.12, d + .05, .015); for (const i of SIDES) for (const k of SIDES) slab(b, i * w - .05, 1.12, k * d - .05, i * w + .05, 2.35, k * d + .05, .012, 'bt'); for (const k of SIDES) slab(b, -.03, 1.12, k * d - .03, .03, 2.35, k * d + .03, .008, 'bt'); for (const i of SIDES) for (const k of [-.5, .5]) slab(b, i * w - .025, 1.12, k - .025, i * w + .025, 2.35, k + .025, .008, 'bt');
  pen.plain(b, 0xcfc6b2, .8); slab(b, -w + .06, .3, -d + .06, w - .06, 1.0, d - .06, .01, 'b'); pen.clear(b, .12); for (const k of SIDES) b.quad([-w, 1.12, k * d], [w, 1.12, k * d], [w, 2.35, k * d], [-w, 2.35, k * d], undefined, [0, 0, k]); b.quad([w, 1.12, d], [w, 1.12, -d], [w, 2.35, -d], [w, 2.35, d], undefined, [1, 0, 0]);
  // a roof with a broad edge, rounded at both ends, and a line of light under it
  pen.copper(b, 0x7fa895); for (const [e, y0, y1] of [[.5, 2.35, 2.5], [.34, 2.5, 2.62], [.1, 2.62, 2.78]]) slab(b, -w - e, y0, -d - e, w + e, y1, d + e, .06, y0 > 2.4 ? 'b' : ''); pen.lit(b, 0xffe2b0); slab(b, -w - .3, 2.32, -d - .3, w + .3, 2.35, d + .3, .005, 't');
  b.at(x, y + 3.12, z + d + .3); f.at(x, y + 3.12, z + d + .3); sign(b, f, 2.6, .66, [['TOLL: ONE WAVE', .2], ['CHANGE IS NOT GIVEN', .11]]); pen.iron(b); for (const e of SIDES) beam(b, [e * .9, -.5, -.04], [e * .9, -.2, -.04], .05, .05, .008);
  // the arm, with its weight
  b.at(x - w - .5, y, z + d + .9); f.t = b.t; pen.painted(b, pen.CREAM); slab(b, -.2, 0, -.2, .2, 1.05, .2, .03, 'b'); pen.iron(b); slab(b, -.12, .8, -.26, .12, 1.0, -.2, .01); const p = k => [-.05 - .18 * k, 1.0 + 3.6 * k, -.3]; for (let i = 0; i < 9; i++) { pen.painted(b, i & 1 ? pen.CREAM : pen.RED); beam(b, p(i / 9), p((i + 1) / 9), .1, .05, .008); } pen.iron(b); slab(b, -.13, .5, -.36, .13, .9, -.24, .03); b.t = f.t = null;
  s.box(x, y, z, 2 * w, 2.7, 2 * d); s.box(x - w - .5, y, z + d + .9, .4, 1.05, .4); s.lamp(x - w - .2, y + 2.2, z, .5); s.lamp(x, y + 2.9, z + d + 1.1, .3); s.person(x, y, z + d + 1.0 + .35, -PI / 2 - .5, 'wave', { type: 7, top: 0x3b8783, bot: 0x23343c });
}

// what is enough from far away
function far(g) {
  pen.plain(g, 0xc9beaa, .9); for (const e of SIDES) g.quad(...(q => e > 0 ? q : q.reverse())([[e * 9.8, -2, -1.4], [e * 9.8, -2, END], [e * 9.3, 8.4, END], [e * 9.3, 8.4, -1.4]])); turn(g, [[10, -2], [9.6, 8.4], [9.6, 8.4], [0, TOP]].slice(0, 2), 8, 0, END, PI, TAU); floor(g, -9.3, 9.3, 8.3, -1, END - 6);
  pen.plain(g, 0xa9a08f, .9); for (let i = 0; i < NB; i++) for (const e of SIDES) g.box(min(e * 9.2, e * 9.9), 0, Z0 - i * BAY - .7, max(e * 9.2, e * 9.9), 7.7, Z0 - i * BAY + .7, 'kb');
  pen.plain(g, 0xd6cbb6, .9); pierced(g, A, 0, 6.95, -.3, 11.5, Z, 8); g.box(-6.95, 7, -.7, 6.95, 11.5, Z - .01, 'bf'); g.box(-4.3, 11.5, -.6, 4.3, 12.2, .7, 'b'); g.box(-1.9, 12.2, -.4, 1.9, 12.9, .5, 'b'); for (const e of SIDES) { const x = e * 8.42; g.box(x - 1.5, -.3, -1.4, x + 1.5, 9.9, 1.7, 'b'); g.box(x - 1.2, 9.9, -1.1, x + 1.2, 11.7, 1.4, 'b'); g.box(x - .9, 11.7, -.8, x + .9, 13.6, 1.1, 'b'); g.box(min(e * 9.3, e * 13), -.3, BACK, max(e * 9.3, e * 13), 5, 2, 'b'); }
  pen.plain(g, 0x9c8a5e, .5); turn(g, [[.4, 12.9], [.3, 13.7], [1.25, 14.4], [1.3, 15.2], [.8, 16.1], [0, 16.4]], 8, 0, 0); pen.pane(g, 0xffd28a, 1); for (const e of SIDES) g.quad([e * 8.42 - .4, 2.3, 1.74], [e * 8.42 + .4, 2.3, 1.74], [e * 8.42 + .4, 9, 1.74], [e * 8.42 - .4, 9, 1.74]);
}
function towerFar(g) {
  pen.plain(g, 0xd3c8b2, .9); g.box(-4.5, 8, -4.5, 4.5, 15.2, 4.5, 'b'); g.box(-4.1, 31.4, -4.1, 4.1, 32.3, 4.1); g.box(-3.1, 32.3, -3.1, 3.1, 35.4, 3.1, 'b'); g.box(-2.2, 35.4, -2.2, 2.2, 37.6, 2.2, 'b'); pen.plain(g, 0x8a6a5a, .9); g.box(-3.9, 15.2, -3.9, 3.9, 31.4, 3.9, 'bt'); pen.plain(g, 0x3a4744, .8);
  for (let k = 0; k < 4; k++) { g.at(0, 0, 0, k * PI / 2); for (const x of [-1.85, 0, 1.85]) g.quad([x - .62, 15.7, 3.92], [x + .62, 15.7, 3.92], [x + .62, 30.6, 3.92], [x - .62, 30.6, 3.92]); } g.t = null; pen.plain(g, 0x7aa28f, .7); turn(g, [[2.6, 37.6], [0, 41.2]], 4, 0, 0, PI / 4, TAU + PI / 4);
}

// ---- everything put together: what is drawn and what is solid
export function theTube(c) {
  const o = { near: 175, mid: 480, far: 5200 }, s = new Site(c, 'tube', TUBE.x, 0, TUBE.z, -PI / 2, o), { b, f, R } = s, t = new Site(c, 'tubetower', ...s.w(0, AIR).flatMap((v, i) => i ? [0, v] : [v]), -PI / 2, o), half = NB / 2;
  portal(b, f); stairs(s); mole(b, f, 0, half); mole(t.b, t.f, half, NB); far(s.g); towerFar(t.g);
  // the railings; those of the far half are drawn with the tower
  const zm = Z0 - half * BAY, E = SIDES.map(e => [[e * 9.13, 8.42, BACK - .4], [e * 9.13, 8.42, zm], [e * 9.13, 8.42, END]]); for (const [p, q, r] of E) { railing(b, [p, q]); railing(t.b, [q, r]); s.rails([p[0], TOP, p[2]], [r[0], TOP, r[2]], 1.1); } for (const e of SIDES) { const p = [[e * 9.08, TOP + .24, -1.5], [e * 9.08, TOP + .24, HEAD + .1]]; railing(b, p); s.rails([p[0][0], TOP, p[0][2]], [p[1][0], TOP, p[1][2]], 1.1); } railing(t.b, CURVE, 2.4); for (let i = 0; i < 12; i++) s.rails([CURVE[i][0], TOP, CURVE[i][2]], [CURVE[i + 1][0], TOP, CURVE[i + 1][2]], 1.1);
  // what was drawn for the far half was measured from the mouth like everything else: now from the tower
  for (const g of [t.b, t.f]) for (let i = 2; i < g.P.length; i += 3) g.P[i] -= AIR; tower(t.b, t.f);
  // solid: floor, walls, the roof with the haunches of the arch, the head, the gate
  const strip = (x0, x1, z0, z1, y0, y1) => s.solid([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1), head = r => Array.from({ length: 11 }, (_, i) => [cos(PI * i / 10) * r, END - sin(PI * i / 10) * r * .9]);
  strip(-OUT, OUT, SHORE + .5, END, -9, 0); s.solid(head(9.7), -9, TOP); strip(-W, W, -DEEP - .1, END, 0, 6.6); strip(-OUT, OUT, Z - .2, END, 6.55, TOP); for (const e of SIDES) { strip(e * W, e * OUT, Z, END, 0, 6.6); strip(e * 3.6, e * W, Z, -DEEP, 5.7, 6.6); strip(e * 4.6, e * W, Z, -DEEP, 4.7, 5.8); strip(e * OUT, e * 10.3, SHORE, END, -9, .9); s.box(e * 8.42, 0, .15, 3, 9.9, 3.2); s.box(e * 8.42, 9.9, .15, 2.4, 1.8, 2.5); s.box(e * 8.42, 11.7, .13, 1.8, 2, 1.9); s.perch(e * 8.42, 13.8, .13); s.hold(e * 8.42, 18, .13); }
  strip(-6.95, 6.95, -.7, Z, TOP - .1, 11.5); strip(-4.3, 4.3, -.6, Z, 11.5, 12.9); s.round(0, .06, 1.2, 12.9, 16.3, 10); s.perch(0, 16.3, .06); s.hold(0, 17, 0);
  t.box(0, TOP, 0, 9, 7, 9); t.box(0, 15.2, 0, 7.8, 17, 7.8); t.box(0, 32.2, 0, 6.2, 3.2, 6.2); t.box(0, 35.4, 0, 4.4, 2.2, 4.4); t.box(0, 37.6, 0, 3, 1.6, 3); t.box(0, 39.2, 0, 1.5, 1.6, 1.5); t.perch(0, 40.8, 0); for (const [x, z] of [[4, 4], [-4, 4], [-4, -4], [4, -4]]) { t.hold(x, 31, z); t.hold(x, 22, z); }
  // on the walk: domes and flowers in turn, benches that look at the sea, lamps, rings of cork, glasses for looking at ships
  for (let i = 0; i < NB; i++) { const z = Z0 - i * BAY - BAY / 2, u = i < half ? s : t, k = i < half ? 0 : AIR, e = i & 1 ? 1 : -1; if (z < AIR + 9) break;
    if (i & 1) { u.put(dome, 0, TOP, z - k); s.round(0, z, 1.75, TOP, TOP + 1.1, 12); u.lamp(0, TOP + 1.9, z - k, .35); } else { u.put(FLOWERS, 0, TOP, z - k); s.box(0, TOP, z, 1.6, .2, 6.1); }
    for (const q of SIDES) { u.put(ironLamp, q * 8.2, TOP, z + BAY / 2 - k, -q * PI / 2); u.lamp(q * 7.6, TOP + 3.7, z + BAY / 2 - k, .5); s.round(q * 8.2, z + BAY / 2, .16, TOP, TOP + 4.2, 6); u.put(bench, q * 7.7, TOP, z + q * 2 - k, q * PI / 2); s.box(q * 7.7, TOP, z + q * 2, 1.9, .5, .7, PI / 2); } if (i % 3 === 1) for (const q of SIDES) u.put(lifebuoy, q * 8.8, TOP, z - 3 - k, -q * PI / 2); if (i % 4 === 2) { u.put(glasses, e * 8.1, TOP, z - 3.4 - k, e * PI / 2); s.round(e * 8.1, z - 3.4, .2, TOP, TOP + 1.4, 6); } }
  // light from the gate and in the slots of its towers; the tower at the end has a lamp over its door
  for (const e of SIDES) { s.lamp(e * 8.42, 5, 3.2, .55, 15); s.lamp(e * 3, 6.6, 2.4, .4, 11); s.lamp(e * 11, TOP + 2.6, BACK + 1.4, .35); } t.lamp(0, 12.4, 5.6, .55); t.lamp(0, 36, 4.5, .4);
  // people: somebody looks at ships, two talk on the stairs, somebody goes for a walk
  t.person(-6.5, TOP, 11, -PI / 2 - .3, 'look'); t.person(3.2, TOP, -8.5, PI, 'behind'); s.person(7.6, TOP, -40.4, PI / 2, 'sit'); s.person(-10.2, MID, -5.6, 1.3, 'talk'); s.person(-11.2, MID, -5.4, -1.7, 'idle'); s.stroll([[4, -20], [4, -60], [3.4, -100], [6, -140]], { v: 1.2 }); s.stroll([[-4.6, -132], [-4, -80], [-4.4, -22]], { v: 1.05, look: { type: 5 } });
  forecourt(s, R);
  // rocks in front of the wall, to break the waves
  for (let i = 0; i < 96; i++) { const e = i & 1 ? 1 : -1, along = i < 80, a = PI * R(), z = SHORE - 4 - R() * 128, r = 11.6 + R() * 3.4, q = 1.1 + R() * 1.7, [x, y] = along ? [e * r, z] : [cos(a) * (r + .6), END - sin(a) * (r + .6)], up = -2.5 + (15.4 - r) * .28 + R() * .3; s.plant(x, y, 'rock' + (1 + (R() * 6 | 0)), q, up); s.round(x, y, q * .55, -9, up + q * .42, 5); }
}
// the square in front of the gate: from the last avenue to the shore
const YARD = 24;
function forecourt(s, R) {
  const { b, f } = s; booth(s, 6.4, 10.5);
  s.put(bench, 9, PAVE, 6.2, PI); s.box(9, PAVE, 6.2, 1.9, .5, .7); for (const e of SIDES) { for (const z of [21.6, 18.6]) s.put(bollard, e * 5.1, PAVE, z), s.round(e * 5.1, z, .13, PAVE, 1.1, 6); for (const [x, z] of [[17.5, 17], [17.5, 5.5], [17.5, -7], [17.5, -18.5]]) s.tree(e * x, z, x * z > 0 ? 'maple' : 'pear', .9 + R() * .25, PAVE); for (const [x, z] of [[14.6, 11], [14.6, -13]]) { s.put(ironLamp, e * x, PAVE, z); s.lamp(e * x, 3.9, z, .6); s.round(e * x, z, .16, PAVE, 4.3, 6); } s.put(FLOWERS, e * 20.6, PAVE, 11.2); s.put(FLOWERS, e * 20.6, PAVE, -1); s.box(e * 20.6, PAVE, 11.2, 1.6, .2, 6.1); s.box(e * 20.6, PAVE, -1, 1.6, .2, 6.1); s.put(bench, e * 16.4, PAVE, -22.2, PI); s.box(e * 16.4, PAVE, -22.2, 1.9, .5, .7); s.put(bench, e * 18.9, PAVE, 11.2, -e * PI / 2); s.box(e * 18.9, PAVE, 11.2, 1.9, .5, .7, PI / 2);
    // along the edge of the sea: a low wall of stone and a railing
    const p = x => TUBE.x - shore3(TUBE.z + x) + .5, a = [e * 10.6, PAVE, p(e * 10.6)], c = [e * YARD, PAVE, p(e * YARD)]; cut(b, 0xb9ae9b); beam(b, [a[0], .2, a[2]], [c[0], .2, c[2]], .5, .4, .03); railing(b, [[a[0], .4, a[2]], [c[0], .4, c[2]]]); s.rails([a[0], 0, a[2]], [c[0], 0, c[2]], 1.4); }
  s.prop('barrier', -7.4, PAVE, 3.4, .5); s.prop('trash', 12.4, PAVE, 8, 0); s.prop('trash', -15.6, PAVE, 12.6, 0); s.person(-14, PAVE, 8.6, 2.2, 'point'); s.person(-13.2, PAVE, 7.6, -.7, 'look'); s.person(18.9, PAVE, 11.2, -PI / 2, 'sitPhone'); s.stroll([[-9, 20], [-14.5, 14], [-15.2, -20], [-22, -21.5]], { v: 1.15 }); s.stroll([[12, 21], [15.6, 14], [15.6, -20]], { v: 1.0, look: { type: 9 } });
  s.prop('mouthsign', BOARD[0], PAVE, BOARD[1], 0);
}
const BOARD = [13.4, 20.4]; // where the board stands that says where the road goes, as in the other lands

// the flat parts: the road, its tunnel, the pavement in front of the gate with a kerb round it, the walk above
export function tubeWay(g) {
  const { x, y, z } = TUBE, at = (s, o) => Object.assign(o, { x: x + s, y, z, nx: 0, nz: 1 }), X = 2538.5, L = x - X, v = (a, b, s) => g.v(a, y, z + b, 0, 1, 0, s, b, L, 2 * H, GK.lane, 0), o = v(X, -H, 0); lining(() => g, at, Array.from({ length: 18 }, (_, i) => DEEP * i / 17), H, { style: 4 });
  v(x, -H, L); v(x, H, L); v(X, H, 0); g.quad(o, o + 3, o + 2, o + 1);
  for (const e of SIDES) { const a = z + e * H, c = z + e * YARD, p = G.ccw([[X, a, 1], [x - Z, a, 1], [x - Z, z + e * 9.4, 1], [shore3(a) - .3, z + e * 9.4, 1], [shore3(c) - .3, c, 1], [X, c, 1]]);
    for (const q of [G.rect(X, min(a, z + e * 9.4), x - Z, max(a, z + e * 9.4)), G.ccw([[X, z + e * 9.4, 1], [shore3(a) - .3, z + e * 9.4, 1], [shore3(c) - .3, c, 1], [X, c, 1]])]) g.poly(q, PAVE, GK.paver, .5); for (let i = 0; i < p.length; i++) { const k = G.edge(p, i); g.side(k.a, k.b, 0, PAVE, k.nx, k.nz, GK.curb, k.l); } }
  // the walk on top of the mole, and its round end
  const end = x - END; g.poly(G.rect(x - Z + .9, z - WALK, end, z + WALK), TOP, GK.paver, .5); g.poly(G.ccw(Array.from({ length: 13 }, (_, i) => [end + sin(PI * i / 12) * WALK * .9, z + cos(PI * i / 12) * WALK, 1])), TOP, GK.paver, .5);
}
// what the traffic knows of the tunnel: a street from the last avenue into the dark behind the end of it. Its lanes lie where those of the road do
export const tubeLane = () => { const a = 2541, b = TUBE.x + DEEP + 9; return { r: { ax: 0, az: TUBE.z, ux: 1, uz: 0, w: 4.8 + 2 * H, kind: 'tube' }, a, b, L: b - a, c0: true, c1: false, ri: 0, dir: 0, deep: true }; };
// the name over the gate and the picture on the board
export function tubeSigns(P, name) { const S = signs('meridian', [TUBE], name), [x, z] = BOARD; S.plaque(0, TUBE, 10.41, Z + .21, 5.1); S.board(0, { x: TUBE.x - z, y: PAVE, z: TUBE.z + x, tx: TUBE.tx, tz: TUBE.tz }); S.done(P); }
