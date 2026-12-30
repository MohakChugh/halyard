// The Stone Herd: seven elephants of white stone, nine metres high, walk one behind the other along a ridge in the north. The last but one is hollow: its trunk is a stair, and somebody lives in it.
// The eighth never came out of its stone, see ravipura_quarry.js. An elephant is measured from the ground between its feet, it looks along +z
import { M, TAU, room, glow, brass, wood, skin, tube, ball, turn, rope, carpet, script, known, raise, lane } from './ravipura_kit.js'; import { SITE, ROW, pace as by } from './ravipura_spots.js';
import { sin, cos, atan2 } from '../../core/exact.js';
const { abs, max, min, PI, sqrt } = Math;
const pale = (b, seed = 0, o) => b.scan('marble', 0xece4d4, { wear: .55, moss: .25, rough: .86, seed, ...o }), old = (b, seed = 0, o) => b.scan('marble', 0xd9ccb4, { wear: .85, moss: .5, rough: .92, seed, ...o });

// how the body is built: rings along its length [height, forward, half its width, half its height]
const BODY = [[5.75, -4.15, .25, .35], [5.55, -3.95, 1.05, 1.25], [5.6, -3.2, 1.72, 1.85], [5.65, -1.9, 2.12, 2.18], [5.7, -.3, 2.2, 2.25], [5.85, 1.2, 2.05, 2.2], [6.2, 2.5, 1.68, 1.98], [6.7, 3.45, 1.32, 1.62], [7.0, 4.1, 1.15, 1.45]];
// the line the back takes, for what lies on it: half the width and the height of the body at z
const girth = z => { let i = 0; while (i < BODY.length - 2 && z > BODY[i + 1][1]) i++; const A = BODY[i], B = BODY[i + 1], t = max(0, min(1, (z - A[1]) / (B[1] - A[1]))), e = t * t * (3 - 2 * t); return [0, 2, 3].map(k => A[k] + (B[k] - A[k]) * e); };
// p: which legs are in front, trunk: a list of points and widths, cut: a hollow one leaves out what is in the way of the rooms
export function elephant(b, { p = 1, trunk, tail = 1, ears = 1, tusks = 1, cloth = 1, hollow = 0, seed = 0 } = {}) {
  const far = b.far, mid = b.mid, n = far ? 10 : 20;
  if (!hollow) { for (const [s, z, q] of [[1, 2.05, p], [-1, 2.05, -p], [1, -2.5, -p], [-1, -2.5, p]]) b.drum(s * 1.14, z + q * .6, .78, -.5, 4.3, 8); b.solid(-1.55, 4.0, -3.7, 1.55, 7.45, 3.4); b.solid(-.8, 7.4, -3.2, .8, 8.02, 3.0); b.solid(-1.15, 5.9, 3.3, 1.15, 8.95, 5.9); }
  if (!b.I) return;
  pale(b, seed); if (!hollow) tube(b, BODY.map(([y, z, w, h]) => [0, y, z, w, h]), n, { k: 3, cap: 3 });
  // head with its two domes, cheeks, the root of the trunk
  if (!hollow) ball(b, 0, 7.35, 4.75, 1.32, 1.6, 1.42, far ? 10 : 18, far ? 7 : 11); for (const s of [-1, 1]) { ball(b, s * .52, 8.42, 4.62, .78, .72, .86, far ? 7 : 12, far ? 5 : 7); hollow ? ball(b, s * 1.02, 6.42, 4.86, .36, .74, .84, far ? 6 : 10, far ? 5 : 7) : ball(b, s * .82, 6.72, 5.0, .62, .95, .95, far ? 6 : 10, far ? 5 : 7); }
  tube(b, trunk ?? [[0, 7.1, 5.75, .86], [0, 6.2, 6.5, .70], [0, 4.9, 6.95, .54], [0, 3.4, 7.0, .43], [0, 2.1, 6.8, .35], [0, 1.15, 7.05, .29], [0, .95, 7.6, .24], [0, 1.25, 7.95, .2]], far ? 6 : 14, { k: 3, cap: 2 });
  // legs: two of them in front, two behind, each ends in a broad foot with nails
  [[1, 2.05, p], [-1, 2.05, -p], [1, -2.5, -p], [-1, -2.5, p]].forEach(([s, z, q], i) => {
    const X = s * 1.12, F = z + q * .95, back = z < 0, top = z + q * .2 + (back ? .12 : .05), L = [...(hollow ? [[X, 4.30, top, .90, 1.03], [X, 3.95, top, .87, .98]] : [[X * .9, 5.9, z + (back ? .15 : 0), .95, 1.25], [X, 4.6, z + q * .12, .92, 1.08]]), [X * 1.02, 3.0, z + q * .42 + (back ? .22 : .1), .70, .74], [X * 1.03, 1.5, z + q * .72 - (back ? .1 : 0), .62, .64], [X * 1.03, .55, F, .66, .68], [X * 1.03, .12, F, .80, .82], [X * 1.03, -.35, F, .82, .84]];
    pale(b, seed + i + 2); tube(b, L, far ? 6 : 12, { k: 2 }); if (hollow) shoulder(b, s, z, top); if (far || mid) return; old(b, seed + i); for (let k = 0; k < 5; k++) { const a = (k - 2) * .5; ball(b, X * 1.03 + sin(a) * .76, .16, F + cos(a) * .76, .17, .2, .13, 6, 4); }
    // a ring round the ankle, cut from the same stone
    pale(b, seed + 9); tube(b, Array.from({ length: 13 }, (_, k) => { const a = k / 12 * TAU, r = .76; return [X * 1.03 + cos(a) * r, .86 + .05 * sin(a), F - q * .06 + sin(a) * r, .075]; }), 5); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; ball(b, X * 1.03 + cos(a) * .80, .70, F - q * .06 + sin(a) * .80, .07, .09, .07, 5, 3); }
  });
  // ears: broad at the top, a point below, bent like a leaf
  if (ears) for (const s of [-1, 1]) { pale(b, seed + 6); const nu = far ? 3 : 9, nv = far ? 3 : 10, P = (u, v, t) => { const w = 1.95 * sin(min(1, .12 + v * 1.05) * PI * .78) ** .7 * (1 - .32 * v * v), y = 8.55 - v * 2.9 - .25 * u * u, z = 4.35 - u * w * .82; return [s * (1.12 + .10 * sin(v * 3) + u * w * .52 + .22 * sin(u * PI) * (1 - v) + t * .11 * (1 - .6 * u)), y, z]; };
    skin(b, nu, nv, (u, v) => P(s > 0 ? 1 - u : u, v, 1), { su: 2, sv: 2.8, far: 1 }); skin(b, nu, nv, (u, v) => P(s > 0 ? u : 1 - u, v, -1), { su: 2, sv: 2.8, far: 1 }); if (!far) tube(b, [...Array.from({ length: 12 }, (_, i) => P(1, i / 11, 0)), ...Array.from({ length: 6 }, (_, i) => P(1 - (i + 1) / 6, 1, 0))].map(q => [...q, .07]), 6, { cap: 3 }); }
  if (tusks) for (const s of [-1, 1]) { b.scan('marble', 0xfbf6ea, { wear: .2, rough: .5, seed: 3 }); tube(b, [hollow ? [s * .90, 5.95, 6.05, .22] : [s * .62, 6.25, 5.55, .24], [s * (hollow ? .90 : .80), 5.55, 6.5, .22], [s * .84, 5.2, 7.4, .17], [s * .70, 5.35, 8.25, .09], [s * .62, 5.6, 8.6, .03]], far ? 5 : 10, { k: 3, cap: 2 }); }
  if (tail) { pale(b, seed + 1); tube(b, [[0, 6.6, -3.95, .26], [0, 5.9, -4.55, .19], [.05, 4.6, -4.78, .13], [.02, 3.4, -4.7, .1], [0, 2.75, -4.68, .09]], far ? 4 : 8, { k: 2 }); ball(b, 0, 2.35, -4.68, .17, .55, .17, far ? 5 : 9, far ? 4 : 6); }
  if (!hollow && !far && !mid) for (const s of [-1, 1]) eye(b, s);
  if (!cloth) return;
  // a cloth cut into the stone: it lies over the back, with a border, tassels, and a round flower at each side
  const Z0 = -2.1, Z1 = 1.5, over = (u, v, e) => { const z = Z0 + (Z1 - Z0) * v, [y, w, h] = girth(z), a = (u - .5) * PI * 1.06; return [sin(a) * (w + e), y + cos(a) * (h + e), z]; }; b.scan('marble', 0xf6efe0, { wear: .4, moss: .15, rough: .8, seed: seed + 5 }); const m = far ? 8 : 22;
  skin(b, m, far ? 2 : 8, (u, v) => over(u, 1 - v, .10), { su: 7, sv: 3.6, far: 1 }); if (far || mid) return;
  for (const [v, d] of [[0, -1], [1, 1]]) skin(b, m, 1, (u, q) => over(u, v, d > 0 ? .10 - q * .14 : -.04 + q * .14), { su: 7, sv: .12 }); for (const u of [0, 1]) skin(b, 8, 1, (q, v) => over(u, q, u ? -.04 + v * .14 : .10 - v * .14), { su: 3.6, sv: .12 });
  old(b, seed + 4); for (const v of [.07, .93]) tube(b, Array.from({ length: 23 }, (_, i) => [...over(.01 + i / 22 * .98, v, .12), .055]), 5); for (const u of [.045, .955]) tube(b, Array.from({ length: 9 }, (_, i) => [...over(u, .05 + i / 8 * .9, .12), .055]), 5);
  pale(b, seed + 7); for (let i = 0; i < 9; i++) for (const u of [-.006, 1.006]) { const q = over(u, .05 + i * .1125, .06); ball(b, q[0], q[1] - .16, q[2], .07, .2, .07, 5, 3); }
  for (const s of [-1, 1]) for (let q = 0; q < 10; q++) { const a = q / 10 * TAU, c = [.5 + s * .30, .5], P = over(c[0] + sin(a) * .062, c[1] + cos(a) * .125, .13); old(b, q + seed); ball(b, ...P, .19, .19, .19, 6, 4); if (!q) ball(b, ...over(...c, .12), .22, .22, .22, 8, 5); }
}
// the hollow one's legs end under the floor of its room; what one sees of them higher up is only their outer side
const shoulder = (b, s, z, low) => skin(b, 10, 7, (u, v) => {
  const y = 4.12 + v * 2.04, k = min(1, v * 2), t = max(0, v - .62) / .38, cx = 1.12 - .06 * k, rx = .90 + .05 * k - .17 * t * t, rz = 1.03 + .19 * k - .25 * t * t, c = (1.53 - cx) / rx, e = y < 4.5 ? 1.5 : atan2(sqrt(max(0, 1 - c * c)), c) * (1 - max(0, 4.7 - y)) + 1.5 * max(0, 4.7 - y), a = (u - .5) * 2 * e * s;
  return [s * (cx + cos(a) * rx), y, low + (z - low) * min(1, v * 1.4) - sin(a) * rz * s]; }, { su: 2.6, sv: 2.1, far: 2 });
// an eye under a heavy lid, and lines that make it kind. open: a round window in place of the eye
function eye(b, s, open = 0) { const X = s * 1.2, Y = 7.35, Z = 5.42; if (!open) { b.s(0x4a4238, .5); ball(b, X - s * .02, Y, Z, .13, .15, .17, 9, 6); } pale(b, 4); for (const [h, r, w] of [[.10, .30, .075], [.24, .42, .05], [-.16, .28, .05]]) tube(b, Array.from({ length: 7 }, (_, i) => { const t = i / 6 - .5; return [X + s * (.05 - .22 * t * t - (h > .2 ? .04 : 0)), Y + h - (h < 0 ? -1 : 1) * t * t * .55, Z + t * r * 2, w * (1 - 1.2 * t * t)]; }), 6, { cap: 3 }); }

// ---- four of them that differ in their step and in what the trunk does. The calf's trunk goes up to the tail in front of it
const HOLD = [[0, 7.1, 5.75, .86], [0, 6.5, 6.7, .68], [0, 6.1, 7.8, .52], [0, 6.5, 9.0, .42], [0, 7.3, 9.9, .34], [0, 8.1, 10.3, .28], [0, 8.5, 10.1, .22]];
const HIGH = [[0, 7.1, 5.75, .86], [0, 6.6, 6.8, .68], [0, 6.9, 7.9, .54], [0, 8.0, 8.6, .43], [0, 9.3, 8.7, .34], [0, 10.2, 8.3, .26], [0, 10.5, 7.8, .2]];
const one = o => b => elephant(b, o), KIND = { A: one({ p: 1 }), B: one({ p: -1, seed: 11 }), C: one({ p: 1, trunk: HIGH, seed: 23 }), S: one({ p: -1, trunk: HOLD, seed: 31, tusks: 0, cloth: 0 }) };
for (const k in KIND) known('rvEleph' + k, KIND[k], 42, 5200, { mid: 190 });

// ---- the one with somebody at home. The trunk lies stretched out on the ground and has steps cut into it; they lead to a door in the forehead
export const HOME = { y: 4.55, z0: -2.9, z1: 1.8, w: 1.5, top: 7.35, foot: 11.6, door: .68 };
const STEPS = 15, rise = HOME.y / STEPS, run = (HOME.foot - 5.3) / STEPS;
// the trunk's upper side: t from 0 on the ground to 1 at the door. [how far forward, how high]
const LINE = t => [HOME.foot + .2 - t * (HOME.foot + .2 - 5.3), t * HOME.y];
function house(b) {
  const far = b.far, { y, z0, w, top, foot, door: d } = HOME;
  // solid: the steps, the floor, the walls with a gap for the door, the back one can stand on, the four legs, the tip of the trunk
  for (let i = 0; i < 5; i++) { const [a, h] = LINE(i / 5), [c, g] = LINE((i + 1) / 5); b.ramp(0, a, 0, c, 1.7, h, g, max(-1, h - 1.4)); }
  b.solid(-w, y - .5, z0, w, y, 1.8); b.solid(-d, y - .5, 1.8, d, y, 5.35); b.solid(-w, y, z0 - .9, w, 7.9, z0); b.solid(-1.9, top, z0 - .6, 1.9, 7.9, 3.4); b.solid(-1.2, y + 2.3, 1.8, 1.2, 9.0, 5.9);
  for (const s of [-1, 1]) {
    b.solid(s > 0 ? w : -w - .7, y, z0 - .4, s > 0 ? w + .7 : -w, 7.9, 1.8); b.solid(s > 0 ? d : -1.7, y - .4, 1.8, s > 0 ? 1.7 : -d, 7.9, 5.4); b.solid(s > 0 ? d : -1.1, 3.4, 5.4, s > 0 ? 1.1 : -d, y + 2.7, 6.4);
    for (const z of [2.05, -2.5]) b.solid(s * 1.12 - .7, 0, z - .8, s * 1.12 + .7, y - .5, z + .8);
  }
  b.solid(-2.4, -.5, foot + .6, -1.2, .45, foot + 2.0);
  if (!b.I) return; elephant(b, { p: 1, tusks: 1, hollow: 1, seed: 41, tail: 1, trunk: [[0, 5.2, 5.0, .01], [0, 5.2, 5.02, .01]] });
  // the skin of the body, of the face with the door in it, and of the throat, in which the passage lies
  const n = far ? 12 : 24; pale(b, 41); skin(b, n, far ? 6 : 15, (u, v) => { const z = -4.15 + v * 8.25, [q, W, h] = girth(z), a = u * TAU; return [cos(a) * W, q + sin(a) * h, z]; }, { su: 13, sv: 8, far: 1 });
  const F = (u, v) => { const a = u * TAU, t = v * PI * .5, r = cos(t) ** .75; return [cos(a) * 1.36 * r, 7.32 + sin(a) * 1.72 * r, 4.2 + 2.05 * sin(t)]; };
  skin(b, far ? 12 : 32, far ? 5 : 12, F, { su: 9, sv: 3, far: 1, hole: (u, v) => { const [q, h] = F(u, v); return abs(q) < d + .06 && h < 6.95; } });
  tube(b, [[0, 5.75, 1.2, 1.2, 1.5], [0, 5.7, 3.0, 1.12, 1.5], [0, 5.65, 4.6, 1.08, 1.45], [0, 5.62, 5.7, .98, 1.36]], far ? 8 : 20, { k: far ? 1 : 2 });
  snout(b, far); gateway(b, far, d);
  for (const s of [-1, 1]) { if (far) { b.s(0xffc060, .25, 0, M.crystal, 0, 1.0); b.cb(s * 1.24, 7.35, 5.42, .14, .4, .4); } else { eye(b, s, 1); b.s(0xffc060, .25, 0, M.crystal, 0, 1.1); ball(b, s * 1.17, 7.35, 5.42, .12, .17, .19, 10, 7); } }
  if (!far) { roses(b, 1); if (!b.mid) inside(b); }
}
// the trunk: a long round body on its way down to the ground, wrinkled like an old tree, with steps cut into its back. Its tip is rolled up on the grass, out of the way
function snout(b, far) {
  const { foot, y } = HOME, A = .17, N = far ? 6 : b.mid ? 46 : 76, m = far ? 5 : 14; pale(b, 47);
  const P = (u, v) => { const k = min(1, u / .09), t = 1 - max(0, u - .09) / .91 * 1.03, [z, h] = LINE(t), s = sqrt(k * (2 - k)), a = A - v * (PI + 2 * A), f = far ? 1 : 1 + .022 * sin(u * 125) * min(1, k * k), R = (.92 + .16 * t) * f, H = (.95 + .35 * t) * f; return [cos(a) * R * s, h - .12 - (1 - k) * .5 + sin(a) * H * s, z - (1 - k) * .9]; };
  skin(b, N, m, P, { su: 8.4, sv: 4, far: 1 });
  tube(b, [[0, -.52, foot - .15, .95, .66], [-.12, -.44, foot + .7, .80, .58], [-.7, -.22, foot + 1.4, .57, .47], [-1.4, -.02, foot + 1.65, .43, .39], [-2.05, .20, foot + 1.35, .35, .33], [-2.25, .56, foot + .85, .28, .27], [-2.05, .86, foot + .6, .22, .2]], far ? 6 : 14, { k: 3, cap: 2 });
  if (far) { pale(b); b.quad([-.9, .1, foot], [.9, .1, foot], [.9, y + .05, 5.3], [-.9, y + .05, 5.3]); return; }
  // the steps, worn hollow in the middle by whoever lives here, and a thick rim on both sides
  for (let i = 0; i < STEPS; i++) {
    const h = (i + 1) * rise, z = foot - i * run, W = .84 + .07 * i / STEPS; b.scan('marble', i & 1 ? 0xf1e9da : 0xe6dcc8, { wear: .6, rough: .7, seed: i });
    const D = q => .022 * (1 - (q / W) ** 2), Q = b.mid ? [-W, W] : [-W, -W * .4, W * .4, W];
    for (let j = 0; j + 1 < Q.length; j++) { const p = Q[j], q = Q[j + 1], a = h - D(p), c = h - D(q); b.quad([p, h - rise - .04, z], [q, h - rise - .04, z], [q, c - .03, z], [p, a - .03, z]); b.quad([p, a - .03, z], [q, c - .03, z], [q, c, z - .04], [p, a, z - .04]); b.quad([p, a, z - .04], [q, c, z - .04], [q, c, z - run - .02], [p, a, z - run - .02]); }
  }
  pale(b, 3); for (const s of [-1, 1]) tube(b, Array.from({ length: 11 }, (_, i) => { const t = -.01 + i / 10 * .86, [z, h] = LINE(t); return [s * (.95 + .13 * t), h + .13 - (i ? 0 : .1), z, .155, .15]; }), 8, { cap: 3 });
}
// the gateway: two posts of cut stone with foot and head, a pointed arch over them with a flower on top, a green door that always stands open, a bell
function gateway(b, far, d) {
  const { y } = HOME, z1 = 6.42, z0 = 5.2, W = d + .34; pale(b, 5); if (far) { b.box(d, y - .9, z0, W, y + 2.4, z1); b.box(-W, y - .9, z0, -d, y + 2.4, z1); b.box(-W, y + 2.2, z0, W, y + 2.6, z1); glow(b, 0xffb860, 1); b.quad([-d, y, z0 + .1], [d, y, z0 + .1], [d, y + 2.2, z0 + .1], [-d, y + 2.2, z0 + .1]); return; }
  for (const s of [-1, 1]) { const box = (a, c, lo, hi, f, e = .02) => b.bev(s > 0 ? a : -c, lo, z0, s > 0 ? c : -a, hi, f, e); pale(b, 5 + s); box(d, W, y - .95, y + 1.55, z1); old(b, 6 + s); box(d - .03, W + .05, y - .02, y + .16, z1 + .05, .025); box(d - .03, W + .05, y + 1.42, y + 1.60, z1 + .05, .025); box(d - .015, W + .025, y + 1.34, y + 1.42, z1 + .025); }
  // the arch: seen from the front, from below, and from above
  const n = 18, at = i => { const q = abs(i / n * 2 - 1), a = (1 - q) * PI / 2, k = i < n / 2 ? -1 : 1; return r => [k * r * cos(a) ** .9, y + 1.58 + (r + .06) * sin(a) * .98 + .10 * (1 - q) ** 4 * r / d]; };
  pale(b, 9); for (let i = 0; i < n; i++) { const p = at(i), q = at(i + 1), [a, c, e, g] = [p(d), q(d), q(W), p(W)]; b.quad([...a, z1], [...c, z1], [...e, z1], [...g, z1]); b.quad([...c, z1], [...a, z1], [...a, z0], [...c, z0]); b.quad([...g, z1], [...e, z1], [...e, z0], [...g, z0]); }
  old(b, 9); for (const [r, o, k] of [[d + .035, .03, .04], [W - .04, .035, .05]]) tube(b, Array.from({ length: n + 1 }, (_, i) => [...at(i)(r), z1 + o, k]), 6); const [, T] = at(n / 2)(W); for (let q = 0; q < 6; q++) { const a = q / 6 * TAU; ball(b, sin(a) * .13, T - .13 + cos(a) * .13, z1 + .07, .075, .075, .05, 7, 5); } ball(b, 0, T - .13, z1 + .10, .07, .07, .06, 8, 6);
  // the leaf of the door with boards, bands and a round handle; a small bell on a bracket
  b.at(-d + .04, y, 5.75, 1.36); for (let i = 0; i < 6; i++) { wood(b, [0x3f7f7a, 0x397570, 0x458580][i % 3]); b.box(i * .205 + .004, .03, -.028, (i + 1) * .205 - .004, 2.0 + .05 * i * (5 - i) * .5, .028); } b.s(0x3c3a36, .6, .7); for (const h of [.35, 1.6]) { b.box(0, h, -.036, 1.1, h + .07, .036); for (let i = 0; i < 5; i++) ball(b, .12 + i * .21, h + .035, .04, .018, .018, .012, 6, 4); } brass(b); tube(b, Array.from({ length: 11 }, (_, i) => { const a = i / 10 * TAU; return [1.08 + sin(a) * .06, 1.0 - cos(a) * .06 - .05, .05, .010]; }), 5); b.t = null;
  b.s(0x3c3a36, .6, .7); b.bar([W + .02, y + 1.25, z1 - .1], [W + .34, y + 1.32, z1 + .1], .025, .025); brass(b); b.at(W + .32, y + .98, z1 + .09); turn(b, [[.115, 0], [.105, .03], [.075, .12], [.06, .19], [.02, .23]], 14); ball(b, 0, -.01, 0, .028, .028, .028, 7, 5); b.t = null;
}
// the flower at each side of the cloth is a window: eight petals of stone, yellow glass between them. Seen from outside, or from in the room
const ROSE = [6.72, -.3], roses = (b, out) => { for (const s of [-1, 1]) { const [gy, W, H] = girth(ROSE[1]), X = out ? W * sqrt(1 - ((ROSE[0] - gy) / H) ** 2) + .14 : wallX(ROSE[0]) - .03, t = out ? atan2((ROSE[0] - gy) / H * W, H * .86) : atan2(wallX(ROSE[0] - .3) - wallX(ROSE[0] + .3), .6), k = out ? 1 : -1, q = (r, a, e = 0) => [s * (X + e * k * cos(t) - sin(a) * r * sin(t) * 1), ROSE[0] + sin(a) * r * cos(t) + e * k * sin(t), ROSE[1] + cos(a) * r];
  b.s(0xffc45e, .3, 0, M.crystal, 0, out ? .9 : 1.0); const f = s * k > 0; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, c = (i + 1) / 16 * TAU; f ? b.tri(q(0, 0), q(.33, c), q(.33, a)) : b.tri(q(0, 0), q(.33, a), q(.33, c)); }
  old(b, 7); tube(b, Array.from({ length: 21 }, (_, i) => [...q(.36, i / 20 * TAU, .02), .055]), 6); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; tube(b, [[...q(.07, a, .02), .022], [...q(.19, a, .03), .034], [...q(.34, a, .02), .022]], 5); } ball(b, ...q(0, 0, .03), .08, .08, .08, 8, 6); } };
// what is in it: a round room of pale stone. Two windows are the eyes; a hammock, a lamp, a shelf, a small stove whose smoke goes out at the tail
const wallX = h => { const { y, w, top } = HOME, V = i => [cos(i / 16 * PI) * w, y + min(1, sin(i / 16 * PI) * 1.12) * (top - y)]; for (let i = 0; i < 8; i++) { const [a, c] = [V(i), V(i + 1)]; if (h <= c[1]) return a[0] + (c[0] - a[0]) * (h - a[1]) / (c[1] - a[1]); } return 0; };
function inside(b) {
  const { y, z0, z1, w, top } = HOME, dim = (c, r = .8) => b.s(c, r, 0, 0, 0, .55), pan = (c, seed, k = .7) => room(b.scan('marble', c, { wear: .35, rough: .8, seed }), k);
  // walls and ceiling in one vault, the wall behind, the wall in front with the passage in it, the floor of boards
  pan(0xe9ddc6, 1); const L = z1 - z0, V = (u, r = 1) => [cos(u * PI) * w * r, y + min(1, sin(u * PI) * 1.12) * (top - y) * r]; skin(b, 16, 8, (u, v) => [...V(1 - u), z0 + v * L], { su: 7, sv: L }); skin(b, 16, 3, (u, v) => [...V(u, 1 - v), z0 + .01], { su: 3, sv: 3 });
  for (let i = 0; i < 16; i++) { const A = V(i / 16), B = V((i + 1) / 16), C = ([p, q]) => [max(-HOME.door, min(HOME.door, p)), min(y + 2.15, q)], c = C(A), d = C(B); b.quad([...B, z1 - .01], [...A, z1 - .01], [...c, z1 - .01], [...d, z1 - .01]); }
  { const d = HOME.door, a = z1 - .02, e = 5.3, h = y + 2.15; b.quad([d, y, a], [d, y, e], [d, h, e], [d, h, a]); b.quad([-d, y, e], [-d, y, a], [-d, h, a], [-d, h, e]); b.quad([-d, h, e], [-d, h, a], [d, h, a], [d, h, e]); }
  for (let i = 0; i < 13; i++) { const hall = i > 8, W = hall ? HOME.door * 2 / 4 : w * 2 / 9, x = hall ? -HOME.door + (i - 9) * W : -w + i * W; room(b.scan('planks', [0xa98458, 0x9a7650, 0xb48e62][i % 3], { wear: .6, rough: .7, seed: i }), .5); b.box(x + .004, y - .03, hall ? z1 : z0, x + W - .004, y + .012, hall ? 5.3 : z1, 'b'); }
  carpet(b, -.62, -2.2, .62, .9, [0x8a2f35, 0x23405e, 0xd9a03a, 0xf0e2c4], () => y + .02, 1);
  // the flowers of the cloth from inside. Over the passage a niche that leads into the head: a lantern stands in it, and that is what one sees in the eyes at night
  roses(b, 0); { const N = [-.30, .30, y + 2.22, y + 2.66]; b.s(0x2a2018, .9); b.quad([N[1], N[2], z1 - .02], [N[0], N[2], z1 - .02], [N[0], N[3], z1 - .02], [N[1], N[3], z1 - .02]); wood(b, 0x6b4c34); b.bev(N[0] - .06, N[2] - .06, z1 - .16, N[1] + .06, N[2], z1 - .005, .01); for (const g of [0, 1]) b.bev(N[g] - (g ? 0 : .05), N[2], z1 - .06, N[g] + (g ? .05 : 0), N[3], z1 - .01, .01); b.bev(N[0] - .05, N[3], z1 - .06, N[1] + .05, N[3] + .05, z1 - .01, .01);
    b.at(0, N[2], z1 - .10); brass(b); turn(b, [[.07, 0], [.075, .02], [.055, .03]], 10); b.s(0xffd890, .3, 0, M.crystal, 0, 1.5); turn(b, [[.045, .03], [.062, .08], [.062, .17], [.04, .23]], 10); brass(b); turn(b, [[.05, .23], [.075, .25], [.03, .30], [.01, .33]], 10); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; b.bar([cos(a) * .066, .02, sin(a) * .066], [cos(a) * .066, .25, sin(a) * .066], .008, .008); } b.t = null; }
  // painted on the wall by hand: a line of small elephants in red earth that goes all round, blue triangles under it, and stars over the hammock
  { const on = (z, h, s) => [s * (wallX(h) - .008), h, z], flat = (s, P) => { const Q = P.map(([z, h]) => on(z, h, s)); s < 0 ? b.quad(...Q) : b.quad(Q[1], Q[0], Q[3], Q[2]); };
    for (const s of [-1, 1]) { b.s(0x2f5f86, .9, 0, 0, 0, .5); for (let i = 0; i < 22; i++) { const z = z0 + .12 + i * .205; flat(s, [[z + .09, y + 1.10], [z - .09, y + 1.10], [z - .004, y + 1.24], [z + .004, y + 1.24]]); } b.s(0xa8482c, .9, 0, 0, 0, .5); flat(s, [[z1 - .05, y + 1.05], [z0 + .05, y + 1.05], [z0 + .05, y + 1.075], [z1 - .05, y + 1.075]]);
      for (let i = 0; i < 6; i++) { const z = z0 + .55 + i * .75, k = i === 4 ? .6 : 1, B = (a, c, e, f) => flat(s, [[z + c * k, y + 1.30 + e * k], [z + a * k, y + 1.30 + e * k], [z + a * k, y + 1.30 + f * k], [z + c * k, y + 1.30 + f * k]]); if (abs(z - ROSE[1]) < .5) continue; B(-.17, .12, .10, .25); B(-.16, -.10, 0, .11); B(.04, .10, 0, .11); B(.10, .22, .15, .30); B(.20, .235, .03, .22); B(-.19, -.17, .06, .2); } }
    b.s(0xf4e6b8, .8, 0, 0, 0, .5); for (let i = 0; i < 16; i++) { const a = .42 + (i * .381 % 1) * .34, z = z0 + .3 + (i * .618 % 1) * 4.1, V = [cos(a * PI) * w * .985, y + min(1, sin(a * PI) * 1.12) * (top - y) - .012, z], r = .035 + (i % 3) * .012; b.tri([V[0], V[1], z + r], [V[0] - r * .9, V[1], z - r * .5], [V[0] + r * .9, V[1], z - r * .5]); b.tri([V[0], V[1] - .002, z - r], [V[0] + r * .9, V[1] - .002, z + r * .5], [V[0] - r * .9, V[1] - .002, z + r * .5]); } }
  // the hammock with a cushion and a book that was put down open
  b.s(0xc8b48a, .9, 0, 0, 0, .4); const A = [-1.12, y + 1.75, -2.75], B = [-.95, y + 1.7, .75]; const H = (u, v) => { const t = u, x = A[0] + (B[0] - A[0]) * t, z = A[2] + .35 + (B[2] - A[2] - .7) * t, k = sin(t * PI); return [x + (v - .5) * .95 * k ** .5, y + 1.55 - 1.0 * k ** .8 + .30 * (2 * v - 1) ** 2 * k, z]; };
  for (let i = 0; i < 7; i++) { b.s([0xc2543a, 0xf0dcb0, 0x2f7f7a][i % 3], .95, 0, M.weave, 0, .4); skin(b, 12, 1, (u, v) => H(u, (i + v) / 7), { two: 1, su: 3, sv: .14 }); } b.s(0xc8b48a, .9, 0, 0, 0, .4); for (const [P, u] of [[A, 0], [B, 1]]) for (const v of [.1, .5, .9]) rope(b, P, H(u ? .985 : .015, v), .0, .008, 2); b.s(0xd9a03a, .95, 0, M.weave, 0, .4); ball(b, -1.05, y + .98, -1.9, .24, .10, .18, 12, 7); dim(0xf4eedc); b.at(-1.0, y + .69, -.75, .4, 0); b.quad([-.16, .01, .11], [0, .03, .11], [0, .03, -.11], [-.16, .01, -.11]); b.quad([0, .03, .11], [.16, .01, .11], [.16, .01, -.11], [0, .03, -.11]); b.t = null;
  // right: a shelf along the wall with cups, a globe, small elephants; under it a chest
  room(b.scan('planks', 0x8a6a48, { wear: .5, seed: 4 }), .5); b.box(w - .50, y + .62, -2.5, w - .12, y + .67, .9); for (const z of [-2.4, -.8, .8]) b.box(w - .46, y, z - .03, w - .16, y + .62, z + .03); b.box(w - .52, y, -2.2, w - .16, y + .42, -1.1); brass(b); b.box(w - .54, y + .22, -1.72, w - .52, y + .32, -1.58);
  for (let i = 0; i < 4; i++) { dim([0xf4eee0, 0xb8432a, 0x2f8f86, 0xd99a2e][i], .4); turn(b, [[.03, 0], [.045, .02], [.05, .085], [.045, .085], [.038, .03], [0, .02]], 10, w - .32, -2.3 + i * .17, y + .67); } dim(0x3a78a8, .4); ball(b, w - .32, y + .92, -1.2, .16, .16, .16, 14, 9); dim(0x6aa050, .6); for (const a of [.4, 2.2, 4.1]) ball(b, w - .32 + cos(a) * .10, y + .94 + .05 * sin(a * 2), -1.2 + sin(a) * .10, .075, .06, .075, 7, 5); brass(b); turn(b, [[.09, 0], [.03, .03], [.02, .09]], 12, w - .32, -1.2, y + .67); tube(b, Array.from({ length: 9 }, (_, i) => { const a = -1.3 + i / 8 * 2.6; return [w - .32, y + .92 + sin(a) * .18, -1.2 + cos(a) * .18, .009]; }), 5);
  for (let i = 0; i < 3; i++) { b.at(w - .32, y + .67, -.55 + i * .32, -PI / 2); tiny(b, .036 - i * .007); b.t = null; }
  // a lamp hangs from the ceiling, over it the hook; left of the door a peg with a hat
  b.s(0x1c1a18, .8); b.cyl([0, top, .4], [0, y + 2.25, .4], .008, .008, 4, 0); brass(b); turn(b, [[.12, 0], [.14, .03], [.05, .12], [.02, .2]], 14, 0, .4, y + 2.06); b.s(0xffc878, .3, 0, M.crystal, 0, 1.3); turn(b, [[0, -.12], [.09, -.10], [.12, -.02], [.11, .02]], 14, 0, .4, y + 2.06); dim(0xd8b878, .9); b.at(-1.0, y + 1.62, 1.72, PI, PI / 2 - .2); turn(b, [[.24, 0], [.23, .012], [.11, .02], [.10, .10], [0, .12]], 16); b.t = null;
}
// a very small elephant for a shelf
const tiny = (b, s) => { room(b.scan('marble', 0xf2ece0, { wear: .2, rough: .5, size: .4 }), .4); tube(b, [[0, 5.6 * s, -3.6 * s, 1.0 * s], [0, 5.6 * s, -1.5 * s, 2.1 * s], [0, 5.8 * s, 1 * s, 2.1 * s], [0, 6.8 * s, 3.6 * s, 1.2 * s]], 8, { k: 2, cap: 3 }); ball(b, 0, 7.4 * s, 4.8 * s, 1.4 * s, 1.6 * s, 1.4 * s, 8, 6); tube(b, [[0, 7 * s, 5.8 * s, .8 * s], [0, 5 * s, 6.9 * s, .5 * s], [0, 2.5 * s, 6.8 * s, .3 * s], [0, 1.2 * s, 7.4 * s, .2 * s]], 6, { k: 2, cap: 2 }); for (const x of [-1.1, 1.1]) for (const z of [-2.4, 2]) b.cyl([x * s, 5 * s, z * s], [x * s, 0, z * s], .9 * s, .75 * s, 7, 0); for (const g of [-1, 1]) ball(b, g * 1.5 * s, 7.2 * s, 4 * s, .3 * s, 1.4 * s, 1.1 * s, 7, 5); };
known('rvElephHome', house, 48, 5200, { mid: 190 });

// a stone slab with a line cut into it, half sunk in the grass
const slab = known('rvHerdStone', b => { b.solid(-1.5, -.4, -.3, 1.5, 1.2, .3); if (!b.I) return; old(b, 3); b.at(0, 0, 0, 0, -.10); b.bev(-1.5, -.5, -.18, 1.5, 1.22, .18, .05); if (b.far) return; b.s(0x5a5248, .95); [['SEVEN WALK HERE', .82], ['THE EIGHTH IS LATE', .46]].forEach(([t, y]) => { const h = .17, l = script({ I: 0 }, t, 0, 0, 0, h); script(b, t, -l / 2 + .02, y, .194, h); }); b.t = null; }, 60, 500);

// ---- where they walk: along the crest, from the north down to the south-east, the calf close behind its mother (ROW in ravipura_spots.js)
const [X, Y, Z] = SITE.herd, S = 1.25;
export function build(c) {
  // the path the goats have made: from the Hill Road up the slope in bends, to the stone with the writing
  lane(c, [[1973, -4685], [1992, -4730], [2010, -4778], [2042, -4826], [2064, -4868], [2085, -4909], [2073, -4937], [2046, -4984], [2057, -4993], [2093, -5009], [2105, -5017], [2109, -5025], [2097, -5027], [2073, -5041], [2085, -5049], [2097, -5081], [2097, -5093], [2089, -5117], [2073, -5139], [2069, -5129], [2061, -5117], [2052, -5114], [2042, -5118]], 1.5, 0);
  for (const [d, k, s] of ROW) { const [x, y, z, a] = by(d, s); raise(c, 'rvEleph' + k, k === 'Home' ? house : KIND[k], x, y, z, a, { s }); c.plots.push([x, z, 9, 1]); }
  raise(c, 'rvHerdStone', slab, X + 46.2, c.land.h(X + 46.2, Z + 93.6), Z + 93.6, .46); c.plots.push([X + 57, Z + 100, 13, 1]);
  const at = (n, d, x, z, a = 0, o) => { const q = by(d, 1, x, 0, z); c.prop(n, q[0], c.land.h(q[0], q[2]), q[2], q[3] + a, { v: (d * .37 + x * .11) % 1, ...o }); }, who = (d, x, z, a, clip, m = 'stand', y = 0) => { const q = by(d, 1, x, y, z); c.spots.push([q[0], q[1], q[2], q[3] + a, clip, m]); };
  // goats between the great feet, a dog, the carver's things at the foot of his stairs
  for (const [n, d, x, z, a] of [['rvGoat', 60, 5.4, 0, 1.1], ['rvGoat2', 63, 6.6, 1, 2.9], ['rvGoat', 88, -5, 0, .4], ['rvGoat', 118, 4.6, 1, 4.4], ['rvGoat2', 120, 6.0, -1, 5.2], ['rvGoat', 143, -5.5, 0, 2.2], ['rvDog', 62.5, -3.4, 0, 2.6], ['rvJars', 60.6, 3.6, 0, .4], ['rvPeacock', 100, 5.2, 0, 1.0]]) at(n, d, x, z, a);
  for (const [u, v, a] of [[60, 107.5, -2.95], [55.2, 109, -3.05]]) c.prop('rvSeat', X + u, c.land.h(X + u, Z + v), Z + v, a, { v: .3 }); for (const [u, v, a, clip] of [[44.6, 99.6, 2.9, 'point'], [43.4, 100.2, 2.8, 'look']]) c.spots.push([X + u, c.land.h(X + u, Z + v), Z + v, a, clip, 'stand']); who(140, 6, 0, -1.6, 'look'); who(63.4, 1.9, 0, 3.4, 'idle');
  { const q = by(46, S, .1, HOME.y, -2.1); c.spots.push([q[0], q[1] + .02, q[2], q[3], 'sit', 'sit']); }
}
export function street(st) { const l = (x, y, z, b, r) => { const q = by(46, S, x, y, z); st.lamps.push([q[0], q[1], q[2], b, r]); }; l(0, HOME.y + 1.7, 7.2, .9, 8); l(1.5, .8, HOME.foot + .6, .6, 7); l(-1.5, 3.0, 8.4, .5, 6); st.lamps.push([X + 47.4, Y + 5.2, Z + 95.4, .7, 8]); }
export const lit = [[...by(46, S, 0, HOME.y + 1.95, .2).slice(0, 3), 8, [2.5, 1.6, .8], 40], [...by(46, S, 0, HOME.y + 1.7, 3.6).slice(0, 3), 5, [1.4, .9, .45], 30]];
