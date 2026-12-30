// The Stone Herd: seven elephants of white stone, nine metres high, walk one behind the other along a ridge in the north. The last but one is hollow: its trunk is a stair, and somebody lives in it.
// The eighth never came out of its stone, see ravipura_quarry.js. An elephant is measured from the ground between its feet, it looks along +z
import { M, TAU, INK, GOLD, room, glow, brass, wood, skin, tube, ball, turn, block, rope, carpet, known, raise, Solid } from './ravipura_kit.js'; import { SITE } from './ravipura_spots.js';
import { rng } from '../../core/util.js';
import { sin, cos, hypot, atan2 } from '../../core/exact.js';
const { abs, max, min, PI, sqrt, floor } = Math;
const pale = (b, seed = 0, o) => b.scan('marble', 0xece4d4, { wear: .55, moss: .25, rough: .86, seed, ...o }), old = (b, seed = 0, o) => b.scan('marble', 0xd9ccb4, { wear: .85, moss: .5, rough: .92, seed, ...o });

// how the body is built: rings along its length [height, forward, half its width, half its height]
const BODY = [[5.75, -4.15, .25, .35], [5.55, -3.95, 1.05, 1.25], [5.6, -3.2, 1.72, 1.85], [5.65, -1.9, 2.12, 2.18], [5.7, -.3, 2.2, 2.25], [5.85, 1.2, 2.05, 2.2], [6.2, 2.5, 1.68, 1.98], [6.7, 3.45, 1.32, 1.62], [7.0, 4.1, 1.15, 1.45]];
// the line the back takes, for what lies on it: half the width and the height of the body at z
const girth = z => { let i = 0; while (i < BODY.length - 2 && z > BODY[i + 1][1]) i++; const A = BODY[i], B = BODY[i + 1], t = max(0, min(1, (z - A[1]) / (B[1] - A[1]))), e = t * t * (3 - 2 * t); return [0, 2, 3].map(k => A[k] + (B[k] - A[k]) * e); };
// p: which legs are in front, trunk: a list of points and widths, cut: a hollow one leaves out what is in the way of the rooms
export function elephant(b, { p = 1, trunk, tail = 1, ears = 1, tusks = 1, cloth = 1, hollow = 0, seed = 0 } = {}) {
  const far = b.far, n = far ? 10 : 20;
  pale(b, seed); if (!hollow) tube(b, BODY.map(([y, z, w, h]) => [0, y, z, w, h]), n, { k: 3, cap: 3 });
  // head with its two domes, cheeks, the root of the trunk
  if (!hollow) ball(b, 0, 7.35, 4.75, 1.32, 1.6, 1.42, far ? 10 : 18, far ? 7 : 11); for (const s of [-1, 1]) { ball(b, s * .52, 8.42, 4.62, .78, .72, .86, far ? 7 : 12, far ? 5 : 7); ball(b, s * .82, 6.72, 5.0, .62, .95, .95, far ? 6 : 10, far ? 5 : 7); }
  tube(b, trunk ?? [[0, 7.1, 5.75, .86], [0, 6.2, 6.5, .70], [0, 4.9, 6.95, .54], [0, 3.4, 7.0, .43], [0, 2.1, 6.8, .35], [0, 1.15, 7.05, .29], [0, .95, 7.6, .24], [0, 1.25, 7.95, .2]], far ? 6 : 14, { k: 3, cap: 2 });
  // legs: two of them in front, two behind, each ends in a broad foot with nails
  [[1, 2.05, p], [-1, 2.05, -p], [1, -2.5, -p], [-1, -2.5, p]].forEach(([s, z, q], i) => {
    const X = s * 1.12, F = z + q * .95, back = z < 0, L = [[X * .9, 5.9, z + (back ? .15 : 0), .95, 1.25], [X, 4.6, z + q * .12, .92, 1.08], [X * 1.02, 3.0, z + q * .42 + (back ? .22 : .1), .70, .74], [X * 1.03, 1.5, z + q * .72 - (back ? .1 : 0), .62, .64], [X * 1.03, .55, F, .66, .68], [X * 1.03, .12, F, .80, .82], [X * 1.03, -.35, F, .82, .84]];
    pale(b, seed + i + 2); tube(b, L, far ? 6 : 12, { k: 2 }); if (far) return; old(b, seed + i); for (let k = 0; k < 5; k++) { const a = (k - 2) * .5; ball(b, X * 1.03 + sin(a) * .76, .16, F + cos(a) * .76, .17, .2, .13, 6, 4); }
    // a ring round the ankle, cut from the same stone
    pale(b, seed + 9); tube(b, Array.from({ length: 13 }, (_, k) => { const a = k / 12 * TAU, r = .76; return [X * 1.03 + cos(a) * r, .86 + .05 * sin(a), F - q * .06 + sin(a) * r, .075]; }), 5); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; ball(b, X * 1.03 + cos(a) * .80, .70, F - q * .06 + sin(a) * .80, .07, .09, .07, 5, 3); }
  });
  // ears: broad at the top, a point below, bent like a leaf
  if (ears) for (const s of [-1, 1]) { pale(b, seed + 6); const nu = far ? 3 : 9, nv = far ? 3 : 10, P = (u, v, t) => { const w = 1.95 * sin(min(1, .12 + v * 1.05) * PI * .78) ** .7 * (1 - .32 * v * v), y = 8.55 - v * 2.9 - .25 * u * u, z = 4.35 - u * w * .82; return [s * (1.12 + .10 * sin(v * 3) + u * w * .52 + .22 * sin(u * PI) * (1 - v) + t * .11 * (1 - .6 * u)), y, z]; };
    skin(b, nu, nv, (u, v) => P(s > 0 ? 1 - u : u, v, 1), { su: 2, sv: 2.8, far: 1 }); skin(b, nu, nv, (u, v) => P(s > 0 ? u : 1 - u, v, -1), { su: 2, sv: 2.8, far: 1 }); if (!far) tube(b, [...Array.from({ length: 12 }, (_, i) => P(1, i / 11, 0)), ...Array.from({ length: 6 }, (_, i) => P(1 - (i + 1) / 6, 1, 0))].map(q => [...q, .07]), 6, { cap: 3 }); }
  if (tusks) for (const s of [-1, 1]) { b.scan('marble', 0xfbf6ea, { wear: .2, rough: .5, seed: 3 }); tube(b, [[s * .62, 6.25, 5.55, .24], [s * .80, 5.55, 6.5, .22], [s * .84, 5.2, 7.4, .17], [s * .70, 5.35, 8.25, .09], [s * .62, 5.6, 8.6, .03]], far ? 5 : 10, { k: 3, cap: 2 }); }
  if (tail) { pale(b, seed + 1); tube(b, [[0, 6.6, -3.95, .26], [0, 5.9, -4.55, .19], [.05, 4.6, -4.78, .13], [.02, 3.4, -4.7, .1], [0, 2.75, -4.68, .09]], far ? 4 : 8, { k: 2 }); ball(b, 0, 2.35, -4.68, .17, .55, .17, far ? 5 : 9, far ? 4 : 6); }
  if (!hollow && !far) for (const s of [-1, 1]) eye(b, s);
  if (!cloth) return;
  // a cloth cut into the stone: it lies over the back, with a border, tassels, and a round flower at each side
  const Z0 = -2.1, Z1 = 1.5, over = (u, v, e) => { const z = Z0 + (Z1 - Z0) * v, [y, w, h] = girth(z), a = (u - .5) * PI * 1.06; return [sin(a) * (w + e), y + cos(a) * (h + e), z]; }; b.scan('marble', 0xf6efe0, { wear: .4, moss: .15, rough: .8, seed: seed + 5 }); const m = far ? 8 : 22;
  skin(b, m, far ? 2 : 8, (u, v) => over(u, 1 - v, .10), { su: 7, sv: 3.6, far: 1 }); if (far) return;
  for (const [v, d] of [[0, -1], [1, 1]]) skin(b, m, 1, (u, q) => over(u, v, d > 0 ? .10 - q * .14 : -.04 + q * .14), { su: 7, sv: .12 }); for (const u of [0, 1]) skin(b, 8, 1, (q, v) => over(u, q, u ? -.04 + v * .14 : .10 - v * .14), { su: 3.6, sv: .12 });
  old(b, seed + 4); for (const v of [.07, .93]) tube(b, Array.from({ length: 23 }, (_, i) => [...over(.01 + i / 22 * .98, v, .12), .055]), 5); for (const u of [.045, .955]) tube(b, Array.from({ length: 9 }, (_, i) => [...over(u, .05 + i / 8 * .9, .12), .055]), 5);
  pale(b, seed + 7); for (let i = 0; i < 9; i++) for (const u of [-.006, 1.006]) { const q = over(u, .05 + i * .1125, .06); ball(b, q[0], q[1] - .16, q[2], .07, .2, .07, 5, 3); }
  for (const s of [-1, 1]) for (let q = 0; q < 10; q++) { const a = q / 10 * TAU, c = [.5 + s * .30, .5], P = over(c[0] + sin(a) * .062, c[1] + cos(a) * .125, .13); old(b, q + seed); ball(b, ...P, .19, .19, .19, 6, 4); if (!q) ball(b, ...over(...c, .12), .22, .22, .22, 8, 5); }
}
// an eye under a heavy lid, and lines that make it kind. open: a round window in place of the eye
function eye(b, s, open = 0) { const X = s * 1.2, Y = 7.35, Z = 5.42; if (!open) { b.s(0x4a4238, .5); ball(b, X - s * .02, Y, Z, .13, .15, .17, 9, 6); } pale(b, 4); for (const [h, r, w] of [[.10, .30, .075], [.24, .42, .05], [-.16, .28, .05]]) tube(b, Array.from({ length: 7 }, (_, i) => { const t = i / 6 - .5; return [X + s * (.05 - .22 * t * t - (h > .2 ? .04 : 0)), Y + h - (h < 0 ? -1 : 1) * t * t * .55, Z + t * r * 2, w * (1 - 1.2 * t * t)]; }), 6, { cap: 3 }); }

// ---- four of them that differ in their step and in what the trunk does. The calf's trunk goes up to the tail in front of it
const HOLD = [[0, 7.1, 5.75, .86], [0, 6.5, 6.7, .68], [0, 6.1, 7.8, .52], [0, 6.5, 9.0, .42], [0, 7.3, 9.9, .34], [0, 8.1, 10.3, .28], [0, 8.5, 10.1, .22]], HIGH = [[0, 7.1, 5.75, .86], [0, 6.6, 6.8, .68], [0, 6.9, 7.9, .54], [0, 8.0, 8.6, .43], [0, 9.3, 8.7, .34], [0, 10.2, 8.3, .26], [0, 10.5, 7.8, .2]];
known('rvElephA', b => elephant(b, { p: 1 }), 75, 5200); known('rvElephB', b => elephant(b, { p: -1, seed: 11 }), 75, 5200); known('rvElephC', b => elephant(b, { p: 1, trunk: HIGH, seed: 23 }), 75, 5200); known('rvElephS', b => elephant(b, { p: -1, trunk: HOLD, seed: 31, tusks: 0, cloth: 0 }), 70, 4200);

// ---- the one with somebody at home. The trunk lies stretched out on the ground and has steps cut into it; they lead to a door in the forehead
export const HOME = { y: 4.55, z0: -2.9, z1: 1.8, w: 1.5, top: 7.35, foot: 11.6 };
const STEPS = 15, rise = HOME.y / STEPS, run = (HOME.foot - 5.3) / STEPS;
function house(b) {
  const far = b.far, { y, z0, w, top, foot } = HOME, LINE = t => [foot + .2 - t * (foot + .2 - 5.3), t * y]; // the trunk's upper side, from the ground to the door
  // solid: the steps, the floor, the walls with a gap for the door, the back one can stand on, the four legs
  for (let i = 0; i < 5; i++) { const [a, h] = LINE(i / 5), [c, g] = LINE((i + 1) / 5); b.ramp(0, a, 0, c, 1.6, h, g, max(-1, h - 1.4)); } b.solid(-w, y - .5, z0, w, y, 1.8); b.solid(-.62, y - .5, 1.8, .62, y, 5.35);
  for (const s of [-1, 1]) { b.solid(s > 0 ? w : -w - .7, y, z0 - .4, s > 0 ? w + .7 : -w, 7.9, 1.8); b.solid(s > 0 ? .62 : -1.7, y, 1.8, s > 0 ? 1.7 : -.62, 7.9, 5.6); for (const z of [2.05, -2.5]) b.solid(s * 1.12 - .7, 0, z - .8, s * 1.12 + .7, y - .5, z + .8); }
  b.solid(-w, y, z0 - .9, w, 7.9, z0); b.solid(-1.9, top, z0 - .6, 1.9, 7.9, 3.4); b.solid(-1.2, y + 2.15, 1.8, 1.2, 9.0, 5.9);
  if (!b.I) return; elephant(b, { p: 1, tusks: 1, hollow: 1, seed: 41, tail: 1, trunk: [[0, 5.2, 5.0, .01], [0, 5.2, 5.02, .01]] });
  // the skin of the body, of the face with the door in it, and of the throat, in which the passage lies
  const n = far ? 12 : 24; pale(b, 41); skin(b, n, far ? 6 : 15, (u, v) => { const z = -4.15 + v * 8.25, [q, W, h] = girth(z), a = u * TAU; return [cos(a) * W, q + sin(a) * h, z]; }, { su: 13, sv: 8, far: 1 });
  skin(b, far ? 12 : 32, far ? 5 : 12, (u, v) => { const a = u * TAU, t = v * PI * .5, r = cos(t) ** .75; return [cos(a) * 1.36 * r, 7.32 + sin(a) * 1.72 * r, 4.2 + 2.05 * sin(t)]; }, { su: 9, sv: 3, far: 1, hole: (u, v) => { const a = u * TAU, r = cos(v * PI * .5) ** .75; return abs(cos(a) * 1.36 * r) < .66 && 7.32 + sin(a) * 1.72 * r < 6.82; } });
  tube(b, [[0, 5.75, 1.2, 1.2, 1.5], [0, 5.7, 3.0, 1.12, 1.5], [0, 5.65, 4.6, 1.08, 1.45], [0, 5.62, 5.86, .98, 1.36]], far ? 8 : 20, { k: far ? 1 : 2 }); if (!far) { pale(b, 44); skin(b, 20, 1, (u, v) => { const a = u * TAU, r = 1 - v * .34; return [cos(a) * .98 * r, 5.62 + sin(a) * 1.36 * r, 5.86 + .06 * sin(v * PI)]; }, { hole: u => { const a = u * TAU; return abs(cos(a) * .82) < .56 && sin(a) * 1.13 < .9; } }); }
  // the trunk: a long round body that comes down to the ground, with folds, steps cut into its back, and its end curled up
  pale(b, 47); skin(b, far ? 5 : 26, far ? 5 : 14, (u, v) => { const t = 1 - u * 1.04, [z, h] = LINE(t), a = -.62 - (PI - 1.24 + 1.24 * 2 - .0) * v * .84 - .0, R = .80 + .20 * t, f = 1 + .03 * cos(u * 95) * (far ? 0 : 1); return [cos(a) * (R + .06) * f, h - .30 + (sin(a) + .58) * R * f * 1.06, z + .10 * sin(a)]; }, { su: 7, sv: 5, far: 1 });
  if (far) { pale(b); b.quad([-.8, .1, foot], [.8, .1, foot], [.8, y + .05, 5.3], [-.8, y + .05, 5.3]); glow(b, 0xffb860, 1); for (const s of [-1, 1]) b.cb(s * 1.24, 7.35, 5.42, .14, .4, .4); return; }
  for (let i = 0; i < STEPS; i++) { const h = (i + 1) * rise, z = foot - i * run, W = .80 + .06 * i / STEPS; b.scan('marble', i & 1 ? 0xf1e9da : 0xe6dcc8, { wear: .6, rough: .7, seed: i }); b.quad([-W, h - rise - .02, z], [W, h - rise - .02, z], [W, h - .03, z], [-W, h - .03, z]); b.quad([-W, h - .03, z], [W, h - .03, z], [W, h, z - .04], [-W, h, z - .04]); b.quad([-W, h, z - .04], [W, h, z - .04], [W, h, z - run - .02], [-W, h, z - run - .02]); }
  pale(b, 3); for (const s of [-1, 1]) tube(b, Array.from({ length: 9 }, (_, i) => { const t = i / 8 * .99, [z, h] = LINE(t); return [s * (.84 + .10 * t), h + .20, z, .16, .15]; }), 8, { cap: 3 }); tube(b, [[0, -.15, foot + .1, .92, .66], [0, -.02, foot + .8, .70, .50], [0, .30, foot + 1.45, .50, .38], [0, .90, foot + 1.65, .38, .30], [0, 1.35, foot + 1.35, .27, .24], [0, 1.45, foot + 1.0, .2, .2]], 12, { k: 3, cap: 2 });
  // a frame round the door, a wooden leaf that stands open, and the eyes: round windows with somebody's lamp behind them
  old(b, 5); for (const s of [-1, 1]) tube(b, [[s * .62, y - .05, 5.98, .09], [s * .62, y + 1.45, 6.02, .09], [s * .42, y + 1.95, 6.05, .09], [0, y + 2.2, 6.05, .10]], 7, { k: 3 }); wood(b, 0x3f7f7a); b.at(-.56, y, 5.8, 1.3); b.box(0, .02, -.03, 1.08, 2.0, .03); brass(b); ball(b, .96, 1.0, .06, .05, .05, .05, 8, 6); b.t = null;
  for (const s of [-1, 1]) { eye(b, s, 1); b.s(0xffc060, .25, 0, M.crystal, 0, 1.1); ball(b, s * 1.17, 7.35, 5.42, .12, .17, .19, 10, 7); } inside(b);
}
// what is in it: a round room of pale stone. Two windows are the eyes; a hammock, a lamp, a shelf, a small stove whose smoke goes out at the tail
function inside(b) {
  const { y, z0, z1, w, top } = HOME, dim = (c, r = .8) => b.s(c, r, 0, 0, 0, .55), pan = (c, seed, k = .7) => room(b.scan('marble', c, { wear: .35, rough: .8, seed }), k);
  // walls and ceiling in one vault, the wall behind, the wall in front with the passage in it, the floor of boards
  pan(0xe9ddc6, 1); const L = z1 - z0, V = (u, r = 1) => [cos(u * PI) * w * r, y + min(1, sin(u * PI) * 1.12) * (top - y) * r]; skin(b, 16, 8, (u, v) => [...V(1 - u), z0 + v * L], { su: 7, sv: L }); skin(b, 16, 3, (u, v) => [...V(u, 1 - v), z0 + .01], { su: 3, sv: 3 });
  for (let i = 0; i < 16; i++) { const A = V(i / 16), B = V((i + 1) / 16), C = ([p, q]) => [max(-.56, min(.56, p)), min(y + 2.1, q)], c = C(A), d = C(B); b.quad([...B, z1 - .01], [...A, z1 - .01], [...c, z1 - .01], [...d, z1 - .01]); }
  for (const s of [-1, 1]) b.quad(...(s > 0 ? [[.56, y, 5.95], [.56, y, z1 - .02], [.56, y + 2.1, z1 - .02], [.56, y + 2.1, 5.95]] : [[-.56, y, z1 - .02], [-.56, y, 5.95], [-.56, y + 2.1, 5.95], [-.56, y + 2.1, z1 - .02]])); b.quad([-.56, y + 2.1, z1 - .02], [-.56, y + 2.1, 5.95], [.56, y + 2.1, 5.95], [.56, y + 2.1, z1 - .02]);
  for (let i = 0; i < 9; i++) { room(b.scan('planks', [0xa98458, 0x9a7650, 0xb48e62][i % 3], { wear: .6, rough: .7, seed: i }), .5); const x = -w + i * w * 2 / 9; b.box(x + .004, y - .03, z0, x + w * 2 / 9 - .004, y + .012, i > 2 && i < 6 ? 5.9 : z1, 'b'); }
  carpet(b, -.62, -2.2, .62, .9, [0x8a2f35, 0x23405e, 0xd9a03a, 0xf0e2c4], () => y + .02, 1);
  // the eyes from inside: a round pane of yellow glass, lit by day and night
  for (const s of [-1, 1]) { const X = s * (w - .04), Z = 1.15, Y = y + 1.35; b.s(0xf0b850, .3, 0, M.crystal, 0, .9); b.at(X, Y, Z, 0, 0); for (let q = 0; q < 12; q++) { const a = q / 12 * TAU, c = (q + 1) / 12 * TAU, A = [0, sin(a) * .24, cos(a) * .24], C = [0, sin(c) * .24, cos(c) * .24]; b.tri([0, 0, 0], ...(s > 0 ? [A, C] : [C, A])); } b.t = null; wood(b, 0x6b4c34); tube(b, Array.from({ length: 17 }, (_, i) => { const a = i / 16 * TAU; return [X - s * .01, Y + sin(a) * .26, Z + cos(a) * .26, .035]; }), 6); b.bar([X - s * .02, Y - .24, Z], [X - s * .02, Y + .24, Z], .025, .025); b.bar([X - s * .02, Y, Z - .24], [X - s * .02, Y, Z + .24], .025, .025); }
  // the hammock with a cushion and a book that was put down open
  b.s(0xc8b48a, .9, 0, 0, 0, .4); const A = [-1.12, y + 1.75, -2.75], B = [-.95, y + 1.7, .75]; const H = (u, v) => { const t = u, x = A[0] + (B[0] - A[0]) * t, z = A[2] + .35 + (B[2] - A[2] - .7) * t, k = sin(t * PI); return [x + (v - .5) * .95 * k ** .5, y + 1.55 - 1.0 * k ** .8 + .30 * (2 * v - 1) ** 2 * k, z]; };
  for (let i = 0; i < 7; i++) { b.s([0xc2543a, 0xf0dcb0, 0x2f7f7a][i % 3], .95, 0, M.weave, 0, .4); skin(b, 12, 1, (u, v) => H(u, (i + v) / 7), { two: 1, su: 3, sv: .14 }); } b.s(0xc8b48a, .9, 0, 0, 0, .4); for (const [P, u] of [[A, 0], [B, 1]]) for (const v of [.1, .5, .9]) rope(b, P, H(u ? .985 : .015, v), .0, .008, 2); b.s(0xd9a03a, .95, 0, M.weave, 0, .4); ball(b, -1.05, y + .98, -1.9, .24, .10, .18, 12, 7); dim(0xf4eedc); b.at(-1.0, y + .69, -.75, .4, 0); b.quad([-.16, .01, .11], [0, .03, .11], [0, .03, -.11], [-.16, .01, -.11]); b.quad([0, .03, .11], [.16, .01, .11], [.16, .01, -.11], [0, .03, -.11]); b.t = null;
  // right: a shelf along the wall with cups, a globe, small elephants; under it a chest
  room(b.scan('planks', 0x8a6a48, { wear: .5, seed: 4 }), .5); b.box(w - .50, y + .62, -2.5, w - .12, y + .67, .9); for (const z of [-2.4, -.8, .8]) b.box(w - .46, y, z - .03, w - .16, y + .62, z + .03); b.box(w - .52, y, -2.2, w - .16, y + .42, -1.1); brass(b); b.box(w - .54, y + .22, -1.72, w - .52, y + .32, -1.58);
  for (let i = 0; i < 4; i++) { dim([0xf4eee0, 0xb8432a, 0x2f8f86, 0xd99a2e][i], .4); turn(b, [[.03, 0], [.045, .02], [.05, .085], [.045, .085], [.038, .03], [0, .02]], 10, w - .32, -2.3 + i * .17, y + .67); } dim(0x3a78a8, .4); ball(b, w - .32, y + .92, -1.2, .16, .16, .16, 14, 9); dim(0x6aa050, .6); for (const a of [.4, 2.2, 4.1]) ball(b, w - .32 + cos(a) * .10, y + .94 + .05 * sin(a * 2), -1.2 + sin(a) * .10, .075, .06, .075, 7, 5); brass(b); turn(b, [[.09, 0], [.03, .03], [.02, .09]], 12, w - .32, -1.2, y + .67); tube(b, Array.from({ length: 9 }, (_, i) => { const a = -1.3 + i / 8 * 2.6; return [w - .32, y + .92 + sin(a) * .18, -1.2 + cos(a) * .18, .009]; }), 5);
  for (let i = 0; i < 3; i++) { b.at(w - .32, y + .67, -.55 + i * .32, -PI / 2); const s = .036 - i * .007, o = b.t; void o; tiny(b, s); b.t = null; }
  // a lamp hangs from the ceiling, over it the hook; left of the door a peg with a hat
  b.s(0x1c1a18, .8); b.cyl([0, top, .4], [0, y + 2.25, .4], .008, .008, 4, 0); brass(b); turn(b, [[.12, 0], [.14, .03], [.05, .12], [.02, .2]], 14, 0, .4, y + 2.06); b.s(0xffc878, .3, 0, M.crystal, 0, 1.3); turn(b, [[0, -.12], [.09, -.10], [.12, -.02], [.11, .02]], 14, 0, .4, y + 2.06); dim(0xd8b878, .9); b.at(-1.0, y + 1.62, 1.72, PI, PI / 2 - .2); turn(b, [[.24, 0], [.23, .012], [.11, .02], [.10, .10], [0, .12]], 16); b.t = null;
}
// a very small elephant for a shelf
const tiny = (b, s) => { room(b.scan('marble', 0xf2ece0, { wear: .2, rough: .5, size: .4 }), .4); tube(b, [[0, 5.6 * s, -3.6 * s, 1.0 * s], [0, 5.6 * s, -1.5 * s, 2.1 * s], [0, 5.8 * s, 1 * s, 2.1 * s], [0, 6.8 * s, 3.6 * s, 1.2 * s]], 8, { k: 2, cap: 3 }); ball(b, 0, 7.4 * s, 4.8 * s, 1.4 * s, 1.6 * s, 1.4 * s, 8, 6); tube(b, [[0, 7 * s, 5.8 * s, .8 * s], [0, 5 * s, 6.9 * s, .5 * s], [0, 2.5 * s, 6.8 * s, .3 * s], [0, 1.2 * s, 7.4 * s, .2 * s]], 6, { k: 2, cap: 2 }); for (const x of [-1.1, 1.1]) for (const z of [-2.4, 2]) b.cyl([x * s, 5 * s, z * s], [x * s, 0, z * s], .9 * s, .75 * s, 7, 0); for (const g of [-1, 1]) ball(b, g * 1.5 * s, 7.2 * s, 4 * s, .3 * s, 1.4 * s, 1.1 * s, 7, 5); };
known('rvElephHome', house, 75, 5200);

// ---- where they walk: along the crest, from the north down to the south-east. Each stands with its feet a little in the ground
const [X, Y, Z] = SITE.herd;
