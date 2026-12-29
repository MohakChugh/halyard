// The Giant's Breakfast: a table thirty metres high on the flat mountain in the west, laid for somebody nobody has met. Everything on it is there to climb, jump on or fall into.
import { hypot } from '../../core/exact.js';
import { M } from '../prefabs.js';
import { Spot } from './valdorne_kit.js';
import { AT } from './valdorne_at.js';
import { KIND } from '../../game/fx.js';
import { TAU, turned, disc, ball, hoop, tube, holed, archFrame, ring, loft, pane, sin, cos, lerp, smooth, clamp } from './valdorne_shapes.js';
const T = 30, X = 28, Z = 17, WOOD = 0xa8713f, DARKW = 0x7c4f2b, RED = 0xb52a26, WHITE = 0xf3eee2, PINK = 0xd97a70;
// ---- the chair: a board back with a heart in it, the way farmhouse chairs have it
const HY = 37, HS = 4.3, heart = y => { let a = -1, b = -1; for (let x = 0; x <= 1.3; x += .01) { const v = (x * x + y * y - 1) ** 3 - x * x * y * y * y; if (v <= 0) { if (a < 0) a = x; b = x; } } return a < 0 ? null : [a, b]; };
const wide = y => y < 40 ? lerp(6.6, 9.6, smooth(18, 38, y)) : 9.6 * Math.sqrt(Math.max(.02, 1 - ((y - 40) / 9.4) ** 2)) + (y > 47 ? .8 : 0), lean = y => -29 - (y - 18) * .11;
function back(b, n) {
  const put = (x0, x1, y0, y1, X0, X1) => { for (const [d, s] of [[.6, 1], [-.6, -1]]) { const p = [[x0, y0, lean(y0) + d], [x1, y0, lean(y0) + d], [X1, y1, lean(y1) + d], [X0, y1, lean(y1) + d]]; if (s < 0) p.reverse(); b.quad(...p, [x0, y0, x1, y1]); } };
  const rim = (x, y, X, Y, s) => { const p = [[x, y, lean(y) - .6], [x, y, lean(y) + .6], [X, Y, lean(Y) + .6], [X, Y, lean(Y) - .6]]; if (s < 0) p.reverse(); b.quad(...p, [0, y, 1.2, Y]); };
  for (let i = 0; i < n; i++) {
    const y0 = lerp(18, 49, i / n), y1 = lerp(18, 49, (i + 1) / n), w0 = wide(y0), w1 = wide(y1), h0 = heart((y0 - HY) / HS), h1 = heart((y1 - HY) / HS);
    b.s(i % 5 < 1 ? DARKW : WOOD, .62, 0, M.wood);
    if (!h0 && !h1) put(-w0, w0, y0, y1, -w1, w1); else { const a = h0 ?? [0, 0], c = h1 ?? [h0[0] * .5 + h0[1] * .5, h0[0] * .5 + h0[1] * .5], k = h0 ? 1 : 0, A = a.map(v => v * HS), C = h1 ? c.map(v => v * HS) : c.map(v => v * HS); if (!k) C[0] = 0; put(A[1], w0, y0, y1, C[1], w1); put(-w0, -A[1], y0, y1, -w1, -C[1]); if (A[0] > .02 || C[0] > .02) put(-A[0], A[0], y0, y1, -C[0], C[0]);
      b.s(RED, .5); rim(A[1], y0, C[1], y1, -1); rim(-A[1], y0, -C[1], y1, 1); if (C[0] > .02) { rim(A[0], y0, C[0], y1, 1); rim(-A[0], y0, -C[0], y1, -1); } }
    b.s(DARKW, .6); rim(w0, y0, w1, y1, 1); rim(-w0, y0, -w1, y1, -1);
  }
}
function chair(b, n) {
  b.s(WOOD, .6, 0, M.wood); b.box(-9, 16.8, -30, 9, 18, -13); for (const [x, z, u, v] of [[-7.4, -28.4, -9, -31.5], [7.4, -28.4, 9, -31.5], [-7.4, -14.6, -8.6, -12.4], [7.4, -14.6, 8.6, -12.4]]) { b.s(DARKW, .6, 0, M.wood); b.cyl([u, -.3, v], [x, 16.9, z], .8, 1.25, n > 20 ? 10 : 6, 0); } back(b, n);
  b.s(0xc23a34, .9); if (n > 20) { loft(b, [ring(0, 17.95, -21.6, 7.4, 6.4, 20), ring(0, 18.4, -21.6, 7.9, 6.9, 20), ring(0, 18.9, -21.6, 7.4, 6.4, 20), ring(0, 19.1, -21.6, 5, 4.4, 20), ring(0, 18.95, -21.6, .4, .4, 20)]); b.s(WHITE, .8); ball(b, [0, 19, -21.6], [.5, .3, .5], 8, 5); }
}
// ---- the cloth: red and white squares, and an edge that hangs in folds
function cloth(b, sq) {
  const nx = Math.round(2 * X / sq), nz = Math.round(2 * Z / sq), col = (i, j) => (i & 1) && (j & 1) ? RED : (i & 1) || (j & 1) ? PINK : WHITE;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { b.s(col(i, j), .85); const x = -X + i * 2 * X / nx, z = -Z + j * 2 * Z / nz, u = x + 2 * X / nx, w = z + 2 * Z / nz; b.quad([x, T, w], [u, T, w], [u, T, z], [x, T, z], [0, 0, 2, 2]); }
  for (const [n, L, W, f] of [[nx, X, Z, (u, o) => [u, Z + o]], [nx, X, Z, (u, o) => [-u, -Z - o]], [nz, Z, X, (u, o) => [X + o, -u]], [nz, Z, X, (u, o) => [-X - o, u]]]) for (let i = 0; i < n; i++) for (let j = 0; j < (sq > 4 ? 1 : 3); j++) {
    const m = sq > 4 ? 1 : 3, a = -L + i * 2 * L / n, c = -L + (i + 1) * 2 * L / n, h = k => T - k / m * (5 + .7 * sin((k ? 1 : 0) * 9)), o = (u, k) => .12 + k / m * (.55 + .55 * sin(u * 1.35)), p = (u, k) => { const [x, z] = f(u, o(u, k)); return [x, h(k) - (k === m ? .5 * Math.abs(sin(u * .79)) : 0), z]; }; b.s(col(i, j + 1), .85); b.quad(p(a, j + 1), p(c, j + 1), p(c, j), p(a, j), [0, 0, 2, 2]); void W;
  }
}
const LEGS = [[-24, -13], [24, -13], [24, 13], [-24, 13]];
function legs(b, n) { b.s(DARKW, .55, 0, M.wood); for (const [x, z] of LEGS) turned(b, n > 8 ? [[1.5, -.4], [1.5, 2], [1.9, 2.6], [1.3, 3.6], [1.1, 8], [1.5, 14], [1.9, 19], [1.5, 22], [1.9, 23], [1.9, 28.6]] : [[1.4, -.4], [1.4, 28.6]], n, x, z); b.s(WOOD, .6, 0, M.wood); b.box(-26, 26, -15, 26, 28.4, 15, 't'); }
// ---- what is on it
const BOWL = [9, 3], PLATE = [-9, 3], CHEESE = [-20.5, -8];
function bowl(b, n) {
  const [x, z] = BOWL; b.s(0x2f62a3, .18); turned(b, [[2.9, T], [3.1, T + .3], [2.7, T + .7], [4.2, T + 1.6], [5, T + 3], [5.2, T + 4.4]], n, x, z); b.s(WHITE, .2); turned(b, [[5.2, T + 4.4], [5.15, T + 4.62], [4.85, T + 4.62], [4.75, T + 4.3], [4.5, T + 3.4]], n, x, z); if (n > 16) for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, k = i & 1; ball(b, [x + cos(a) * (k ? 4.62 : 5.06), T + (k ? 2.2 : 3.5), z + sin(a) * (k ? 4.62 : 5.06)], [.3, .34, .3], 7, 5); }
  b.s(0x4a2412, .12); disc(b, x, T + 3.75, z, 4.62, n); b.s(0x2f62a3, .18); hoop(b, x - 6.1, T + 2.9, z, 1.35, .38, n > 16 ? 16 : 8, 7, 0, .5, TAU - .5);
  if (n > 16) { b.s(0xfbf6ee, .9); for (const [u, v, r] of [[-2.9, 1.4, .7], [-2.2, 2.7, .6], [-3.2, -.3, .55]]) turned(b, [[r * .8, T + 3.6], [r, T + 3.75], [r, T + 4.2], [r * .8, T + 4.4], [.02, T + 4.42]], 10, x + u, z + v); b.s(0x8a5a35, .3); hoop(b, x, T + 3.78, z, 4.45, .12, n, 5); }
}
function pancakes(b, n) {
  const [x, z] = PLATE; b.s(WHITE, .2); turned(b, [[3.6, T], [3.8, T + .2], [6.6, T + .75], [7.2, T + .95], [7.1, T + 1.05], [4.4, T + .5], [.02, T + .45]], n, x, z); b.s(0x2f62a3, .2); hoop(b, x, T + 1.02, z, 6.7, .09, n, 5);
  for (let i = 0; i < 5; i++) { const y = T + .55 + i * .72, r = 5.3 - (i % 2) * .25, u = x + .18 * sin(i * 2.3), v = z + .18 * cos(i * 1.7); b.s(0xe7b768, .8); turned(b, [[r - .3, y], [r, y + .2], [r, y + .46], [r - .3, y + .68]], n, u, v); b.s(0xb8742e, .7); turned(b, [[r - .3, y + .68], [r - .9, y + .74], [.02, y + .74]], n, u, v); }
  const y = T + 4.17; b.s(0x9c5110, .08); const drip = Array.from({ length: n * 2 }, (_, i) => 3.6 + .7 * sin(i * 1.9) + .5 * sin(i * .7)); loft(b, [drip.map((r, i) => [x + cos(i / n / 2 * TAU) * r, y + .02, z + sin(i / n / 2 * TAU) * r]), drip.map((r, i) => [x + cos(i / n / 2 * TAU) * (r - .2), y + .13, z + sin(i / n / 2 * TAU) * (r - .2)]), ring(x, y + .13, z, .1, .1, n * 2)]);
  if (n > 16) for (let i = 0; i < 9; i++) { const a = i * .71 + .2, l = .9 + (i * 37 % 10) * .24; tube(b, [[x + cos(a) * 4.7, y + .02, z + sin(a) * 4.7], [x + cos(a) * 5.35, y - .25, z + sin(a) * 5.35], [x + cos(a) * 5.42, y - l, z + sin(a) * 5.42]], t => .2 + .16 * smooth(.6, 1, t), 7); }
  b.s(0xf6d86a, .35); b.at(x, y + .1, z, .5); b.box(-1.25, 0, -1.1, 1.25, 1, 1.1, 'b'); b.t = null;
}
// a wedge of cheese with holes; behind the largest lives somebody
const W0 = [[-5.4, 3.4], [5.6, 3.4], [-5.4, -3.6]], CH = 5.6;
function cheese(b, full) {
  const [x, z] = CHEESE; b.at(x, T, z); b.s(0xf0c24a, .5); if (full) holed(b, -5.4, 5.6, 0, CH, 3.4, -2.2, 2, 2.5, 10); else b.quad([-5.4, 0, 3.4], [5.6, 0, 3.4], [5.6, CH, 3.4], [-5.4, CH, 3.4]);
  b.quad([5.6, 0, 3.4], [-5.4, 0, -3.6], [-5.4, CH, -3.6], [5.6, CH, 3.4]); b.tri([-5.4, CH, 3.4], [5.6, CH, 3.4], [-5.4, CH, -3.6]); b.s(0xc9722c, .6); b.quad([-5.4, 0, -3.6], [-5.4, 0, 3.4], [-5.4, CH, 3.4], [-5.4, CH, -3.6]);
  b.s(0xb98a22, .8); for (const [u, v, r] of [[1.2, 3.9, .8], [2.7, 1.5, .55], [.3, 1.1, .34], [3.6, 3.6, .45], [-4.4, 4.5, .4], [-3.9, 1, .3]]) { const o = b.v([u, v, 3.32], [0, 0, 1]); for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; b.v([u + cos(a) * r, v + sin(a) * r, 3.42], [0, -.3, .95]); if (i) b.I.push(o, o + i, o + i + 1); } }
  if (!full) { b.t = null; return; }
  // the parlour: floor, walls, a round rug, a bed made of a matchbox, a lamp, a picture of the moon
  b.s(0xd9a63a, .7); archFrame(b, -2.2, 0, 3.4, 2, 2.5, .22, .18, 10); b.s(0xe9bd52, .8); const f = [[-4.9, 3.3], [.2, 3.3], [-1, -.4], [-4.9, -2.8]]; b.s(0xb07a3c, .7, 0, M.wood); b.quad([f[0][0], .04, f[0][1]], [f[1][0], .04, f[1][1]], [f[2][0], .04, f[2][1]], [f[3][0], .04, f[3][1]], [0, 0, 5, 5], [0, 1, 0]); b.s(0xf2cf6e, .8);
  for (let i = 1; i < 4; i++) { const p = f[i], q = f[(i + 1) % 4]; b.quad([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], 3.3, q[1]], [p[0], 3.3, p[1]]); } holed(b, -4.9, .2, 0, 3.3, 3.25, -2.2, 2, 2.5, 10, true); b.quad([f[0][0], 3.3, f[0][1]], [f[3][0], 3.3, f[3][1]], [f[2][0], 3.3, f[2][1]], [f[1][0], 3.3, f[1][1]]);
  b.s(0xa83a32, .95); disc(b, -2.5, .07, 1.5, 1.05, 18); b.s(WHITE, .95); disc(b, -2.5, .08, 1.5, .8, 18, 1, .68); b.s(0x3f6fae, .8); b.box(-4.7, .05, -1.6, -3.3, .5, .6); b.s(WHITE, .9); b.box(-4.6, .5, -1.5, -3.4, .72, -.9); b.s(0xc23a34, .9); b.box(-4.65, .5, -.9, -3.35, .66, .55); b.s(DARKW, .6); b.cyl([-1.3, .05, .3], [-1.3, .62, .3], .07, .07, 6); disc(b, -1.3, .64, .3, .5, 12); b.s(0xffd27a, .3, 0, M.lamp, 0, 1); ball(b, [-1.3, .95, .3], .17, 8, 6); b.s(0xffe9b8, .3, 0, M.lamp, 0, .8); ball(b, [-2.4, 2.9, .9], .2, 10, 6); b.s(0x26345a, .7); b.box(-4.86, 1.2, 1.2, -4.8, 2.3, 2.4); b.s(0xffe9a8, .5, 0, M.lamp, 0, .35); ball(b, [-4.79, 1.85, 1.8], [.04, .3, .3], 10, 6);
  // the mouse, in an armchair
  b.s(0x5f8a6a, .9); b.box(-2.9, .05, -1.5, -1.9, .45, -.7); b.box(-2.9, .45, -1.6, -1.9, 1.15, -1.35); for (const u of [-2.95, -1.95]) b.box(u, .45, -1.5, u + .12, .7, -.75); b.s(0x8d8378, .9); ball(b, [-2.4, .72, -1.05], [.22, .3, .2], 10, 7); ball(b, [-2.4, 1.1, -.98], [.17, .16, .19], 10, 7); for (const e of [1, -1]) { ball(b, [-2.4 + e * .15, 1.27, -1.05], [.11, .12, .03], 8, 5); b.s(0x15110e, .3); ball(b, [-2.4 + e * .07, 1.14, -.81], .022, 5, 4); b.s(0x8d8378, .9); } b.s(0xe7a3a0, .6); ball(b, [-2.4, 1.07, -.78], .028, 5, 4); b.t = null;
}
function candle(b, n) {
  b.s(0x9aa3a8, .3, .9, 0); turned(b, [[2.6, T], [2.7, T + .3], [1.4, T + .7], [1.3, T + 1.3], [1.5, T + 1.5]], n, 0, -11); b.s(0xf6efdc, .4); turned(b, [[1.05, T + 1.4], [1.05, T + 10], [.9, T + 10.2], [.3, T + 9.9]], n, 0, -11); if (n > 10) for (let i = 0; i < 6; i++) { const a = i * 1.1; tube(b, [[cos(a) * .9, T + 10.05, -11 + sin(a) * .9], [cos(a) * 1.12, T + 9.7, -11 + sin(a) * 1.12], [cos(a) * 1.14, T + 9.2 - i % 3 * .8, -11 + sin(a) * 1.14]], t => .13 + .07 * t, 6); }
  b.s(0x222222, .9); b.cyl([0, T + 9.9, -11], [0, T + 10.9, -11], .07, .05, 5); b.s(0xffb648, .3, 0, M.lamp, 0, 1); turned(b, [[.05, T + 10.6], [.5, T + 11.2], [.52, T + 11.7], [.28, T + 12.6], [.02, T + 13.4]], 10, 0, -11);
}
function pots(b, full) {
  const n = full ? 24 : 9; // honey, an egg with a woollen hat, a jug of milk
  b.s(0xf0a020, .15, 0, M.lamp, 0, .3); turned(b, [[2.3, T], [2.6, T + .4], [2.6, T + 3.6], [2.1, T + 4.2]], n, 20, -9.5); b.s(0xd8c08a, .8, 0, M.wood); turned(b, [[2.3, T + 4.2], [2.4, T + 4.3], [2.4, T + 4.8], [.02, T + 5]], n, 20, -9.5);
  b.s(0x3f7f6a, .25); turned(b, [[1.5, T], [1.5, T + .2], [.6, T + .7], [.6, T + 1.1], [1.9, T + 2.2], [2, T + 2.6]], n, 13, -11); b.s(0xf3dfc4, .5); ball(b, [13, T + 3.9, -11], [1.75, 2.4, 1.75], n, 10); b.s(0xb8322a, .95); turned(b, [[1.72, T + 4.6], [1.85, T + 4.75], [1.8, T + 5.2], [1.35, T + 6.1], [.6, T + 6.8], [.1, T + 7]], n, 13, -11, full ? .05 : 0); b.s(WHITE, .95); turned(b, [[1.9, T + 4.45], [1.98, T + 4.7], [1.9, T + 4.95]], n, 13, -11); ball(b, [13, T + 7.3, -11], .55, 9, 6);
  b.s(0xf1ece0, .2); turned(b, [[2, T], [2.3, T + 1], [2.2, T + 3], [1.4, T + 4.6], [1.5, T + 5.6], [1.35, T + 5.6], [1.2, T + 4.7]], n, 23, 10.5); hoop(b, 25.2, T + 2.9, 10.5, 1.3, .22, full ? 14 : 7, 6, 0, -1.5, 1.5);
  if (full) { b.s(0x2f62a3, .2); for (const y of [1.9, 2.3]) hoop(b, 23, T + y, 10.5, 2.28, .07, 24, 5); b.s(0xd8a052, .9); for (const [x, z, r] of [[-20, 10, .7], [-18, 11.5, .4], [-22.4, 8.8, .5], [1.6, 12, .5], [-24, 12, .34], [3, 9.8, .3]]) ball(b, [x, T + r * .6, z], [r, r * .75, r * .9], 6, 4); }
}
// sugar: a staircase of cubes to the rim of the bowl
const CUBE = 1.6, SUGAR = Array.from({ length: 8 }, (_, i) => [27 - i * CUBE, 3, i + 1]);
function sugar(b, full) { b.s(0xfbfaf6, .75); for (const [x, z, n] of SUGAR) for (let j = full ? 0 : n - 1; j < n; j++) { const e = full ? .03 : 0; b.box(x - .8 + e, T + (full ? j * CUBE + e : 0), z - .8 + e, x + .8 - e, T + (j + 1) * CUBE - e, z + .8 - e, 'b'); } if (full) for (const [x, z, a] of [[25, 6.4, .4], [22.6, 6, 1.1], [24.2, -.4, .8]]) { b.at(x, T, z, a); b.box(-.8, 0, -.8, .8, 1.6, .8, 'b'); } b.t = null; }
// a wooden spoon from the edge of the table to the ground: the way down. line: where whoever slides sits
export const SPOON = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [lerp(27.4, 66, t), i === 12 ? 1 : lerp(T + 1.1, .9, 1 - (1 - t) ** 1.35), 11]; });
function spoon(b, n) {
  const l = SPOON, rows = []; for (let i = 0; i < l.length; i++) { const t = i / 12, w = t < .74 ? lerp(1.5, 1.15, t / .74) : 1.15 + 3.2 * sin(Math.PI * clamp((t - .74) / .27)), deep = t < .74 ? .5 : .5 + 1.1 * sin(Math.PI * clamp((t - .74) / .27)), p = l[i], q = []; for (let k = 0; k <= n; k++) { const u = lerp(-1, 1, k / n); q.push([p[0], p[1] - .1 + deep * (u * u) * .9, p[2] + u * w]); } for (let k = n; k >= 0; k--) { const u = lerp(-1, 1, k / n); q.push([p[0] - .1, p[1] - .55 + deep * (u * u) * .7, p[2] + u * w * .96]); } rows.push(q); }
  b.s(0xd0995a, .5, 0, M.wood); loft(b, rows, 3); b.s(DARKW, .6); if (n > 5) for (const i of [3, 6]) { const p = l[i]; b.bar([p[0], -.5, p[2] - 2.6], [p[0], p[1] - .5, p[2]], .5); b.bar([p[0], -.5, p[2] + 2.6], [p[0], p[1] - .5, p[2]], .5); }
}
// the kettle on its fire: its steam carries people up to the table
const KET = [-36.5, 4];
function kettle(b, n) {
  const [x, z] = KET; b.s(0x5b6166, .9, 0, M.rock); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; ball(b, [x + cos(a) * 5.4, .35, z + sin(a) * 5.4], [1.25, 1.1, 1.1], n > 12 ? 8 : 5, 5); } b.s(0xff7a28, .5, 0, M.lamp, 0, .8); disc(b, x, .35, z, 4.4, 12); b.s(0x3a2a20, .9); for (let i = 0; i < 6; i++) { const a = i * 1.05; b.cyl([x + cos(a) * 4.4, .4, z + sin(a) * 4.4], [x + cos(a + 2.7) * 2.6, 1.5, z + sin(a + 2.7) * 2.6], .5, .45, 7); }
  b.s(0xb8622e, .22, 1); turned(b, [[4.1, 2.2], [4.7, 2.7], [4.7, 4.2], [3.9, 6.4], [2.4, 7.6]], n, x, z); b.s(0xd2a13c, .25, 1); turned(b, [[2.4, 7.6], [2.5, 7.8], [1.6, 8.3], [.3, 8.5]], n, x, z); ball(b, [x, 8.9, z], .5, 10, 6); b.s(0xb8622e, .22, 1); tube(b, [[x - 4, 4.2, z], [x - 6, 5, z], [x - 6.9, 6.8, z], [x - 7.8, 7.4, z]], t => lerp(.95, .42, t), n > 12 ? 10 : 6, 0); b.s(0x3a2a20, .6); hoop(b, x, 7.6, z, 4.2, .22, n > 12 ? 18 : 8, 6, TAU / 4, .1, Math.PI - .1);
}
function near(b) { legs(b, 14); cloth(b, 2); chair(b, 31); bowl(b, 32); pancakes(b, 30); cheese(b, true); candle(b, 18); pots(b, true); sugar(b, true); spoon(b, 8); kettle(b, 24); b.s(0xc23a34, .95); ball(b, [0, 32.55, lean(32.4)], [1.5, .5, .9], 14, 7); // two slippers under the table
  for (const [x, z, a] of [[-7, -2, .2], [3.5, 1, -.15]]) { b.at(x, 0, z, a); b.s(0x6d7f8e, .95); const s = [[-5, 2, .5], [-4.6, 2.3, 1], [-2, 2.3, 1.2], [1, 2.5, 3], [3.6, 2.5, 3.3], [5.2, 1.9, 2.4], [5.8, .9, 1.2]].map(([u, w, h]) => ring(0, 0, 0, 1, 1, 12).map(([p, , q]) => [q * w, Math.max(0, p) * h, u])); loft(b, s, 2); b.s(0xe9dfcb, .95); b.box(-2.1, .05, -4.7, 2.1, .5, 1.5, 'b'); b.t = null; } }
function far(b) { legs(b, 5); cloth(b, 6.8); chair(b, 14); bowl(b, 12); pancakes(b, 10); cheese(b, false); candle(b, 7); pots(b, false); sugar(b, false); spoon(b, 3); kettle(b, 9); }
export function build(c) {
  const s = new Spot(c, ...AT.breakfast); s.free(0, -4, 62); s.free(50, 10, 26);
  s.box(0, 0, 2 * X, 2 * Z, T - 1.6, T); for (const [x, z] of LEGS) s.disc(x, z, 1.7, -1, T - 1.6, 8);
  // chair: seat, legs, the back round its heart
  s.box(0, -21.5, 18, 17, 16.8, 18); s.disc(0, -21.6, 6.6, 18, 18.95, 12); for (const [x, z] of [[-8.2, -30], [8.2, -30], [-8, -13.5], [8, -13.5]]) s.disc(x, z, 1.1, -1, 16.8, 6); const zb = y => lean(y);
  for (const [y0, y1, x0, x1] of [[18, 22, 0, 7], [22, 27, 0, 8.2], [27, 32.3, 0, 9.2], [32.3, 34, 1.7, 9.5], [34, 36, 3.6, 9.6], [36, 41.2, 5.1, 9.6], [41.2, 43, 5, 9.2], [43, 46, 0, 8.4], [46, 49, 0, 5.6]]) for (const e of x0 ? [1, -1] : [0]) s.box(e * (x0 + x1) / 2, zb((y0 + y1) / 2), e ? x1 - x0 : 2 * x1, 1.5, y0, y1);
  // table things: bowl and plate as rings one can stand on, the cocoa itself is a pool
  const [bx, bz] = BOWL; s.curve(bx, bz, 4.6, 5.25, 0, TAU, T, T + 4.62, 16); s.disc(bx, bz, 4.6, T, T + 1.2, 12); const [px, pz] = PLATE; s.disc(px, pz, 6.9, T, T + 1, 14); s.disc(px, pz, 5.2, T, T + 4.2, 14); s.box(px, pz, 2.5, 2.2, T + 4, T + 5.2, .5);
  const [cx, cz] = CHEESE, tri = [[-5.4, 3.4], [5.6, 3.4], [-5.4, -3.6]].map(([x, z]) => [x + cx, z + cz]); s.solid(tri, T + 3.3, T + CH); for (const p of [[[-5.4, 3.4], [-3.2, 3.4], [-3.2, 2.9], [-5.4, 2.9]], [[-1.2, 3.4], [5.6, 3.4], [3.8, 2.9], [-1.2, 2.9]], [[-5.4, 3.4], [-4.9, 3.4], [-4.9, -3.3], [-5.4, -3.6]], [[.2, 3.4], [5.6, 3.4], [-1, -.8], [-1, -.2]], [[-1, -.2], [-1, -.8], [-5.4, -3.6], [-4.9, -2.7]]]) s.solid(p.map(([x, z]) => [x + cx, z + cz]), T, T + 3.3); s.box(cx - 4, cz - .5, 1.4, 2.2, T, T + .6); s.box(cx - 2.4, cz - 1.1, 1.1, .9, T, T + .5);
  s.disc(0, -11, 2.5, T, T + .7, 10); s.disc(0, -11, 1.05, T, T + 10.1, 8); s.disc(20, -9.5, 2.5, T, T + 4.9, 10); s.disc(13, -11, 1.8, T, T + 6.4, 10); s.disc(23, 10.5, 2.2, T, T + 5.5, 10); for (const [x, z, n] of SUGAR) s.box(x, z, CUBE, CUBE, T, T + n * CUBE); s.box(25, 6.4, 1.6, 1.6, T, T + 1.6, .4); s.box(22.6, 6, 1.6, 1.6, T, T + 1.6, 1.1); s.box(24.2, -.4, 1.6, 1.6, T, T + 1.6, .8);
  for (let i = 0; i < 12; i++) { const p = SPOON[i], q = SPOON[i + 1]; s.ramp(p[0], p[2], p[1], q[0], q[2], q[1], i > 8 ? 5 : 2.4, Math.max(-1, q[1] - 1.4)); }
  const [kx, kz] = KET; s.disc(kx, kz, 6, -1, .7, 12); s.disc(kx, kz, 4.6, .6, 5, 12); s.disc(kx, kz, 3.4, 5, 7.6, 12); for (const [x, z, a] of [[-7, -2, .2], [3.5, 1, -.15]]) { const k = cos(a), e = sin(a); s.solid([[-2.4, 0], [2.4, 0], [2.2, 5.6], [-2.2, 5.6]].map(([u, v]) => [x + u * k + v * e, z - u * e + v * k]), 0, 3); s.solid([[-2.2, -4.8], [2.2, -4.8], [2.3, 0], [-2.3, 0]].map(([u, v]) => [x + u * k + v * e, z - u * e + v * k]), 0, .5); }
  s.draw(near, far, 72, { split: 420 }); s.lamp(0, T + 14, -11, 1.5, 60); s.lamp(-22.7, T + 2.6, -7, .6, 9); s.lamp(20, T + 6, -9.5, .5, 14); s.lamp(kx, 3, kz + 6, .8, 22); s.lamp(0, 14, 0, .5, 40);
  s.body(-1.5, T, 9, .3, 'point'); s.body(16.5, T, -3, 3.3, 'look'); s.body(-16, T, 6.5, 1.2, 'phone'); s.body(-28, 0, 12, 1.4, 'look'); s.body(-1, T, -4.5, 2.6, 'idle');
  for (const [x, z] of [[-14, 24], [2, 25], [16, 24]]) s.set('bench', x, z, Math.PI, { up: -.16 }); s.set('lampOld', -20, 26, 0); s.set('lampOld', 24, 26, 0); for (const [x, z, k] of [[-48, -26, 1], [-52, 10, 1.2], [40, -34, .9], [-20, -46, 1.1], [22, -46, .8]]) s.tree(x, z, 'fir', k);
}
// steam, a flame that moves, and somebody small who looks up when one comes in
export function live(G) {
  const s = new Spot({ land: G.col.land }, ...AT.breakfast), fx = G.fx, k = s.pos(KET[0], 7.6, KET[1]), sp = s.pos(KET[0] - 8, 7.5, KET[1]), cup = s.pos(BOWL[0], T + 3.9, BOWL[1]), fl = s.pos(0, T + 11.7, -11); let t = 0;
  return { update(dt) { const c = G.P.camera.position, d = hypot(c.x - s.x, c.z - s.z); if (d > 420 || (t -= dt) > 0) return; t = .09; const R = G.R; fx.add(KIND.DUST, sp[0], sp[1], sp[2], -.8 + R() * .4, 2.6 + R(), R() - .5, .5, 2.4, [.95, .96, 1], .32, { gr: .9, dr: .4 }); if (R() < .5) fx.add(KIND.DUST, k[0] + R() * 2 - 1, k[1], k[2] + R() * 2 - 1, 0, 3 + R() * 2, 0, .8, 3, [.95, .96, 1], .2, { gr: .9, dr: .2 }); if (R() < .4) fx.add(KIND.DUST, cup[0] + R() * 4 - 2, cup[1], cup[2] + R() * 4 - 2, .1, .8 + R() * .6, 0, .6, 3.2, [.98, .95, .9], .16, { gr: .7, dr: .3 }); if (d < 260) fx.glow({ x: fl[0], y: fl[1] + R() * .2, z: fl[2] }, [1, .62, .22], 2.6 + R() * .5, .16); } };
}
