// Pieces of a bathroom for somebody very large: a tub on lion's feet, taps with a diving board on the spout, a toothbrush to slide down, soap, a sponge, slippers, a towel on its rail, a tray across the tub with tea and a book, a bottle, a sock with somebody living in it.
import { sin, cos, hypot, pow } from '../../core/exact.js';
import { rng, lerp } from '../../core/util.js';
import { TAU, slab, post, beam, surf, turn, tube, ring, ball, chain, cloth, boards, bulb, hang } from './craft.js';
import { letters } from './letters.js';
import * as pen from './pens.js';
import { M } from '../prefabs.js';
const { PI, max, min, abs, round, sign: sgn } = Math, P = (v, k) => pow(max(0, v), k);

// ---- the tub. Its middle on the floor is the origin, it is long along x. a, w: half length and half width at the rim, top: the rim, water: what is in it
export const TUB = { a: 18, w: 8.4, top: 11.2, water: 9.3, n: 2.7 };
export const oval = (t, s, a = TUB.a, w = TUB.w) => { const c = cos(t), q = sin(t), e = 2 / TUB.n; return [sgn(c) * P(abs(c), e) * a * s, sgn(q) * P(abs(q), e) * w * s]; };
// how far the wall is out at height y, as a share of the rim
export const wallAt = y => { const L = OUT; for (let i = 1; i < L.length; i++) if (y <= L[i][1]) { const [s0, y0] = L[i - 1], [s1, y1] = L[i]; return lerp(s0, s1, (y - y0) / (y1 - y0 || 1)); } return 1; };
const OUT = [[.0, 2.3], [.40, 2.32], [.62, 2.55], [.75, 3.2], [.83, 4.4], [.89, 6.2], [.94, 8.2], [.975, 9.9], [.99, 10.5]], RIM = [[.99, 10.5], [1.012, 10.72], [1.05, 10.85], [1.072, 11.05], [1.062, 11.24], [1.03, 11.32], [.99, 11.28], [.968, 11.12], [.96, 10.8]], INN = [[.96, 10.8], [.945, 10.1], [.93, 9.2], [.91, 8.2]];
// a wall round the oval through [share, height]; the profile is smoothed
const around = (b, L, nu, k, flip = false, sharp) => { const n = L.length - 1, at = v => { const t = v * n, i = min(n - 1, t | 0), f = t - i, p = L[max(0, i - 1)], q = L[i], r = L[i + 1], s = L[min(n, i + 2)], h = j => .5 * (2 * q[j] + (r[j] - p[j]) * f + (2 * p[j] - 5 * q[j] + 4 * r[j] - s[j]) * f * f + (3 * q[j] - p[j] - 3 * r[j] + s[j]) * f * f * f); return [h(0), h(1)]; }; surf(b, (u, v) => { const [s, y] = at(v), [x, z] = oval(-u * TAU, s); return [x, y, z]; }, nu, n * k, { flip, sharp }); };
export function tub(b, f) {
  b.s(0x5f9ea0, .16, 0, M.paint); around(b, OUT, 72, 2); enamel(b); around(b, RIM, 72, 2); around(b, INN, 60, 1);
  // where the enamel has come off: white below the colour, and rust below the white; and tears of white that ran down when it was new
  for (const [t, y, r] of [[.42, 3.25, .34], [.52, 2.98, .19], [1.28, 3.7, .26], [1.72, 2.9, .42], [2.5, 3.4, .22], [2.74, 3.05, .4], [3.46, 3.3, .3], [3.9, 2.95, .45], [4.4, 5.2, .16], [5.05, 3.2, .36], [5.74, 3.1, .3], [6.1, 4.6, .2], [.9, 6.6, .14], [2.1, 7.6, .12]]) for (const [k, o] of [[1, .009], [.6, .015]]) { k === 1 ? b.s(0xe9e6da, .3) : pen.rust(b); surf(b, (u, v) => { const a = u * TAU, q = r * k * (1 - v) * (1 + .24 * sin(a * 3 + t * 9) + .13 * sin(a * 5 + t * 23)), h = y + sin(a) * q * 1.15, [x, z] = oval(t + cos(a) * q / (11 * wallAt(h)), wallAt(h) + o / 12 + o * (1 - v) * .1); return [x, h, z]; }, 16, 2); }
  enamel(b, 0xe6e8e2); for (let i = 0; i < 31; i++) { const t = (i + .3 * sin(i * 7.3)) / 31 * TAU, l = .12 + .5 * abs(sin(i * 12.99)) ** 3, w = .05 + .03 * sin(i * 3.1); surf(b, (u, v) => { const a = (u - .5) * PI, y = 10.62 - v * (l + .16), r = w * (v > .75 ? P(1 - ((v - .75) / .25) ** 2, .5) * 1.2 : 1 - v * .25), [x, z] = oval(t + sin(a) * r / 15, wallAt(y) + .0008 + cos(a) * r * .035); return [x, y, z]; }, 6, 8, { flip: true }); }
  // a line of gold below the rim, and one where the belly starts
  for (const [y, r] of [[9.6, .10], [9.25, .05], [3.5, .07]]) { const s = wallAt(y) + .004; pen.brass(b); tube(b, Array.from({ length: 64 }, (_, i) => { const [x, z] = oval(i / 64 * TAU, s); return [x, y, z]; }), r, 6, true); }
  // the overflow: a round grid under the taps, and the maker's name
  pen.brass(b); { const x = TUB.a * .945; for (let i = 0; i < 9; i++) for (const k of [-1, 1]) if (hypot(i * .16 - .64, 0) < .7) tube(b, [[x, 10.0 + (i - 4) * .15, k * P(1 - ((i - 4) / 4.6) ** 2, .5) * .66], [x, 10.0 + (i - 4) * .15, 0]], .035, 5); tube(b, ring(.72, 0, 20).map(([p, , q]) => [x, 10.0 + p, q]), .06, 6, true); }
}
export const enamel = (b, t = 0xf4f2ea) => b.s(t, .10, 0, M.plain);
tub.far = b => { b.s(0x86b8b8, .35); around(b, OUT, 28, 1); enamel(b); around(b, [RIM[0], RIM[3], RIM[5], RIM[8]], 28, 1); around(b, [INN[0], INN[3]], 28, 1); };
// a heap of foam: one skin over a crowd of round bubbles, seen from the middle of its foot. seed: which heap
export const foam = seed => {
  const R = rng(seed), S = Array.from({ length: 26 }, () => { const a = R() * TAU, d = R() ** .65, r = .20 + (1 - d) * .42 + R() * .22; return [cos(a) * d * 1.55, (1 - d) * .75 * R() + r * .15, sin(a) * d * 1.2, r]; });
  const far = (x, y, z) => { let m = .35; for (const [a, h, c, r] of S) { const k = x * a + y * h + z * c, q = k * k - (a * a + h * h + c * c) + r * r; if (q > 0) m = max(m, k + q ** .5); } return m; };
  const skin = (b, n, m) => surf(b, (u, v) => { const a = u * TAU, e = -.12 + v * (PI / 2 + .12), x = cos(a) * cos(e), y = sin(e), z = sin(a) * cos(e), r = far(x, y, z); return [x * r, y * r, z * r]; }, n, m, { flip: true });
  const f = b => { b.s(0xf4f8f9, .42, 0, M.plain); skin(b, 46, 15); }; f.far = b => { b.s(0xf4f8f9, .5, 0, M.plain); skin(b, 16, 6); }; f.near = 34; f.max = 380; return f;
};
// a lion's foot in gold: the origin on the floor under its middle, toes to +z
export function paw(b) {
  pen.brass(b); surf(b, (u, v) => { const t = v, y = .35 + t * 3.35, r = lerp(1.0, 1.35, P(abs(t - .45) / .55, 1.4)) * (1 - .12 * sin(t * PI)), a = u * TAU; return [cos(a) * r * 1.05, y, sin(a) * r * .95 - .4 - t * .5]; }, 20, 8);
  surf(b, (u, v) => { const a = u * TAU, e = -PI / 2 * .1 + v * PI / 2, r = cos(e); return [cos(a) * 1.5 * r, .55 + sin(e) * 1.05, sin(a) * 1.35 * r + .1]; }, 20, 7);
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .74, z = 1.35 - abs(i - 1.5) * .16; surf(b, (u, v) => { const a = u * TAU, e = (v - .5) * PI; return [x + cos(a) * .42 * cos(e), max(0, .44 + sin(e) * .50), z + sin(a) * .72 * cos(e)]; }, 14, 8); surf(b, (u, v) => { const a = u * TAU, r = .15 * (1 - v) ** .7; return [x + cos(a) * r, .42 + sin(a) * r - v * v * .38, z + .58 + v * .55]; }, 8, 5, { flip: true }); }
  // curls of the mane
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) tube(b, Array.from({ length: 15 }, (_, i) => { const q = i / 14, a = q * TAU * 1.35, r = .55 * (1 - q * .82); return [s * (1.18 + .1 * q), 2.5 + k * .95 + sin(a) * r, -.4 - .2 * k + cos(a) * r]; }), Array.from({ length: 15 }, (_, i) => .13 - i * .005), 7);
}
paw.far = b => { pen.brass(b); b.cyl([0, .1, .3], [0, 1.2, 0], 1.5, 1.2, 8, 0); b.cyl([0, 1.1, -.3], [0, 3.7, -.8], 1.0, 1.4, 8, 0); };

// ---- the taps at one end: two pipes out of the floor, a body across them, handles, a spout over the rim. x grows towards the middle of the tub: the spout ends at TAP.out
export const TAP = { x: 21.6, z: 3.1, body: 14.6, out: 12.4, mouth: 13.3, board: [15.0, 8.8], deck: 16.05 };
export function taps(b, f) {
  const { x, z, body, out, mouth } = TAP; for (const s of [-1, 1]) { pen.brass(b); turn(b, [[1.5, 1.2 - 1.2], [1.5, .18], [1.38, .3], [1.0, .42], [.86, .8], [.62, 1.1], [.6, body - 2.2], [.78, body - 2.0], [.62, body - 1.8], [.62, body - .9], [.95, body - .7], [1.02, body], [.95, body + .7], [.7, body + .9], [.5, body + 1.2], [.62, body + 1.5], [.38, body + 1.7], [.38, body + 2.1]], 26, x, s * z);
    for (let k = 0; k < 4; k++) { const a = k * PI / 2 + .3 + s * .25, c = cos(a), q = sin(a), y = body + 2.25; pen.brass(b); tube(b, [[x + c * .3, y, s * z + q * .3], [x + c * 1.0, y, s * z + q * 1.0], [x + c * 1.75, y, s * z + q * 1.75]], [.22, .15, .2], 10); ball(b, x + c * 1.85, y, s * z + q * 1.85, .34, 14); } turn(b, [[.62, body + 1.98], [.68, body + 2.1], [.68, body + 2.44], [.6, body + 2.55]], 22, x, s * z); enamel(b); turn(b, [[.6, body + 2.54], [0, body + 2.6]], 22, x, s * z); }
  pen.brass(b); tube(b, [[x, body, -z], [x, body, 0], [x, body, z]], .66, 20); turn(b, [[.7, body - 1.05], [1.12, body - .7], [1.2, body], [1.12, body + .7], [.7, body + 1.05]], 26, x, 0);
  { const Q = [[x, body, 0], [x - 1.6, body + .1, 0], [x - 4, body + .25, 0], [out + 2.2, body + .22, 0], [out + .8, body - .12, 0], [out + .12, body - .7, 0], [out, mouth, 0]]; tube(b, Q, [.95, .85, .78, .78, .8, .84, .86], 22); turn(b, [[.7, mouth - .02], [.98, mouth - .02], [1.02, mouth + .1], [.98, mouth + .24], [.86, mouth + .26]], 24, out, 0, 0, TAU); b.s(0x14202a, .2); turn(b, [[.84, mouth - .01], [0, mouth + .3]].reverse(), 20, out, 0, 0, TAU, true); }
  // what people have added: a diving board on the back of the spout, held by hoops, with a ladder up from the rim
  const [bx, ex] = TAP.board, y = TAP.deck; pen.iron(b); for (const q of [x - 2.2, x - 4.6]) { tube(b, ring(1, 0, 18).map(([p, , r]) => [q, body + .2 + p * .92, r * .92]), .07, 6, true); for (const s of [-1, 1]) b.cyl([q, body + .6, s * .72], [q, y - .1, s * .72], .05, .05, 6, 0); } pen.timber(b, 0xd8c3a0); for (const s of [-1, 1]) beam(b, [x + .4, y - .11, s * .68], [bx - .4, y - .11, s * .68], .14, .2, .015); pen.deck(f); pen.deck(b, 0xe8d8bc);
  for (let i = 0; i < 38; i++) { const q = x + .4 - i * .185; if (q < bx - .2) break; slab(b, q - .17, y - .02, -.95, q, y + .03, .95, .008); } pen.painted(b, 0x2f5d7c); slab(b, ex, y + .03, -.42, bx + 2.2, y + .12, .42, .02); pen.painted(b, 0xf0e6cc); for (let i = 0; i < 3; i++) slab(b, ex + .2 + i * .5, y + .118, -.40, ex + .42 + i * .5, y + .126, .40, .002); pen.brass(f); for (const q of [bx + 1.9, bx + .5]) for (const s of [-.3, .3]) ball(f, q, y + .12, s, .035, 6);
}
taps.far = b => { const { x, z, body, out, mouth } = TAP; pen.brass(b); for (const s of [-1, 1]) { b.cyl([x, 0, s * z], [x, body + 1.6, s * z], .75, .7, 8, 0); b.box(x - 1.9, body + 2.05, s * z - .2, x + 1.9, body + 2.5, s * z + .2); b.box(x - .2, body + 2.05, s * z - 1.9, x + .2, body + 2.5, s * z + 1.9); } b.cyl([x, body, -z], [x, body, z], .8, .8, 8, 0); b.cyl([x, body, 0], [out + .6, body + .15, 0], .85, .8, 8, 0); b.cyl([out + .2, body + .3, 0], [out, mouth, 0], .85, .95, 8, 3); };

// ---- a toothbrush, its head on the rim, its handle down to the floor. BRUSH: the way of the slide along its back, from the top
export const BRUSH = [[-3.2, 12.35, 8.6], [-4.2, 12.1, 10.4], [-6.0, 11.1, 13.6], [-8.2, 9.2, 17.6], [-10.4, 6.9, 21.5], [-12.4, 4.7, 25.1], [-14.0, 3.0, 28.0], [-15.3, 1.75, 30.4], [-16.4, 1.0, 32.4], [-17.5, .62, 34.4], [-18.6, .5, 36.4]];
export function brush(b, f) {
  const p = BRUSH, n = p.length, dir = (i) => { const a = p[max(0, i - 1)], c = p[min(n - 1, i + 1)], l = hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]); return [(c[0] - a[0]) / l, (c[1] - a[1]) / l, (c[2] - a[2]) / l]; }, at = t => { const q = t * (n - 1), i = min(n - 2, q | 0), k = q - i, h = j => { const A = p[max(0, i - 1)][j], B = p[i][j], C = p[i + 1][j], D = p[min(n - 1, i + 2)][j]; return .5 * (2 * B + (C - A) * k + (2 * A - 5 * B + 4 * C - D) * k * k + (3 * B - A - 3 * C + D) * k * k * k); }; return { p: [h(0), h(1), h(2)], d: dir(round(q)) }; };
  // the handle: a soft gutter on top, round below; it swells where the thumb goes
  b.s(0xd8402e, .16, 0, M.paint); surf(b, (u, v) => { const { p: c, d } = at(v), s = hypot(d[0], d[2]), X = [d[2] / s, 0, -d[0] / s], U = [-d[0] * d[1] / s, s, -d[2] * d[1] / s], W = .98 + .42 * sin(min(1, v * 1.6) * PI) ** 2 * .6 + (v > .93 ? -(v - .93) * 7 : 0), a = u * TAU, x = cos(a), y = sin(a), h = y > 0 ? .10 * y * (1 - 1.2 * P(1 - abs(x), 1.2)) + (abs(x) > .55 ? .12 * y : 0) : .62 * y; return [0, 1, 2].map(k => c[k] + X[k] * x * W + U[k] * (h - .02)); }, 24, 60, { flip: true });
  { const { p: c } = at(1); b.s(0xd8402e, .16, 0, M.paint); ball(b, c[0], c[1] - .28, c[2], .5, 14, .8); }
  // the neck and the head, over the water, bristles up
  const h0 = p[0], N = [[h0[0] + .1, h0[1] - .3, h0[2] - .2], [h0[0] + .9, h0[1] + .05, h0[2] - 2.0], [h0[0] + 1.7, h0[1] + .1, h0[2] - 3.8]]; tube(b, N, [.9, .55, .7], 14); b.s(0xf4f2ea, .2, 0, M.paint); const e = N[2], dx = .40, dz = -.915; surf(b, (u, v) => { const a = u * TAU, r = P(sin(min(1, max(0, v)) * PI), .35), l = v * 6.2; return [e[0] + dx * l + dz * cos(a) * 1.15 * r, e[1] + .05 + sin(a) * .36 * r, e[2] + dz * l - dx * cos(a) * 1.15 * r]; }, 18, 12);
  for (let i = 0; i < 13; i++) for (let j = -2; j <= 2; j++) { const l = .8 + i * .38, w = j * .40, x = e[0] + dx * l + dz * w, z = e[2] + dz * l - dx * w, o = (i + j) & 1; pen.plain(b, abs(j) === 2 ? 0x4f9fc8 : o ? 0xf6f4ee : 0xe2ecee, .7); const H = .92 + (abs(j) === 2 ? .16 : 0) + ((i * 7 + j * 5) % 5) * .03; b.cyl([x, e[1] + .3, z], [x + (i % 3 - 1) * .05, e[1] + .3 + H, z + (j % 2) * .04], .15, .19, 6, 1); }
}
brush.far = b => { b.s(0xc83c2c, .4); for (let i = 0; i < BRUSH.length - 1; i++) b.bar(BRUSH[i].map((v, k) => k === 1 ? v - .35 : v), BRUSH[i + 1].map((v, k) => k === 1 ? v - .35 : v), 1.5); b.s(0xf4f2ea, .4); b.box(-2.4, 12.2, -1.0, .6, 13.5, 4.8); };

// ---- cushions with round edges: soap, sponge. l long along x, w wide, h high, e: how square
const cake = (b, l, w, h, e, nu, nv, dent = 0) => surf(b, (u, v) => { const a = -u * TAU, q = (v - .5) * PI, c = cos(q), k = 2 / e, X = sgn(cos(a)) * P(abs(cos(a)), k) * P(c, k), Z = sgn(sin(a)) * P(abs(sin(a)), k) * P(c, k), Y = sgn(sin(q)) * P(abs(sin(q)), k); return [X * l / 2, h / 2 + Y * h / 2 - dent * (Y > .6 ? (1 - X * X) * (1 - Z * Z) : 0), Z * w / 2]; }, nu, nv);
export function soap(b) { b.s(0xe89ab0, .22, 0, M.paint); b.k[3] = 0; cake(b, 6.4, 4.2, 1.9, 4.5, 44, 22, .16); }
export const SPONGE = { l: 6.6, w: 4.6, h: 2.3 };
export function sponge(b) {
  const { l, w, h } = SPONGE, R = rng(91); pen.plain(b, 0xe8b93a, .95); cake(b, l, w, h, 5, 48, 26);
  // holes, no two alike: a worn rim, a slope, and dark in the middle. d: the axis they look along. The body is all points with |X|^5 + |Y|^5 + |Z|^5 = 1, so each point of a rim is laid onto it along that axis
  const lay = (a, b) => P(max(0, 1 - P(abs(a), 5) - P(abs(b), 5)), .2);
  for (let i = 0; i < 230; i++) {
    const top = R() < .5, side = R() < .5, r = .045 + R() ** 2 * .2, s = R() < .5 ? -1 : 1, x = (R() - .5) * (l - 2.0), z = (R() - .5) * (w - 1.7), y = .55 + R() * (h - 1.1), d = top ? 1 : side ? 2 : 0;
    const N = [d === 0 ? s : 0, d === 1 ? 1 : 0, d === 2 ? s : 0], n = r > .1 ? 13 : 8, up = .005 + i % 9 * .002, q = R() * TAU, oval = R() * .22, wob = R() * TAU;
    const at = (e, g) => d === 1 ? [x + e, h / 2 + h / 2 * lay((x + e) * 2 / l, (z + g) * 2 / w) + up, z + g] : d === 2 ? [x + e, y + g, s * (w / 2 * lay((x + e) * 2 / l, (y + g) * 2 / h - 1) + up)] : [s * (l / 2 * lay((y + e) * 2 / h - 1, (z + g) * 2 / w) + up), y + e, z + g], Q = (k, t) => { const a = k / n * TAU, m = r * t * (1 + .07 * sin(3 * a + wob)), u = cos(a) * m * (1 + oval), v = sin(a) * m * (1 - oval), e = u * cos(q) - v * sin(q), g = u * sin(q) + v * cos(q); return at(e, g); };
    const flip = d === 1 ? 1 : d === 2 ? s < 0 : s < 0, rings = r > .1 ? [[1, .84, 0xf0c95c], [.84, .6, 0xb98420], [.6, .34, 0x7d5512]] : [[1, .55, 0xb07c1c]];
    for (const [t0, t1, col] of rings) { b.s(col, 1); for (let k = 0; k < n; k++) { const o = b.n; for (const p of [Q(k, t0), Q(k + 1, t0), Q(k + 1, t1), Q(k, t1)]) b.v(p, N); flip ? b.I.push(o, o + 2, o + 1, o, o + 3, o + 2) : b.I.push(o, o + 1, o + 2, o, o + 2, o + 3); } }
    b.s(0x4a320c, 1); const o = b.n, t = rings[rings.length - 1][1]; b.v(at(0, 0), N); for (let k = 0; k <= n; k++) b.v(Q(k, t), N); for (let k = 1; k <= n; k++) flip ? b.I.push(o, o + k + 1, o + k) : b.I.push(o, o + k, o + k + 1);
  }
}
sponge.far = b => { pen.plain(b, 0xdcae36, .95); cake(b, SPONGE.l, SPONGE.w, SPONGE.h, 5, 14, 8); };

// ---- a slipper of felt, seven metres long, toe to +z. What it is trodden down for is the heel
export function slipper(b, t = 0xb8392e) {
  b.scan('paintedMetal', 0x4a3426, { wear: .1, metal: 0, rough: .9 }); const sole = (u, v, k) => { const z = -3.6 + v * 7.4, w = 1.42 + .28 * sin(P(v, 1.3) * PI) - .42 * P(1 - v, 5) - .75 * P(v, 7) * 1.0; return [(u - .5) * 2 * w, k, z]; }; surf(b, (u, v) => sole(u, v, .34), 6, 20); for (const s of [0, 1]) surf(b, (u, v) => { const p = sole(s, v, 0); return [p[0], u * .34, p[2]]; }, 1, 20, { flip: s === 1 });
  pen.plain(b, t, .96); for (const [r, e] of [[0, 1], [.09, 0]]) surf(b, (u, v) => { const z = -.4 + v * 4.15, k = v, w = sole(1, (z + 3.6) / 7.4, 0)[0] - r, a = PI * (1 - u), H = (1.75 - 1.05 * P(k, 1.6)) * P(1 - P(k, 6), .5) + .3 - r; return [cos(a) * w * P(abs(sin(a)), .05), .32 + P(sin(a), .72) * H * .8, z - r * .5]; }, 18, 12, { flip: e === 0 });
  // the low wall round the heel, a roll of wool along the opening, wool inside
  for (const r of [0, .14]) surf(b, (u, v) => { const a = PI * (1 + u), w = 1.42 - r, z = -.4 + sin(a) * (3.15 - r), h = .34 + v * (.62 + .1 * sin(u * PI)); return [cos(a) * w, h, z]; }, 24, 3, { flip: !r }); pen.plain(b, 0xf2ead8, 1); tube(b, Array.from({ length: 25 }, (_, i) => { const a = PI * (1 + i / 24); return [cos(a) * 1.36, 1.04, -.4 + sin(a) * 3.08]; }), .16, 7); tube(b, Array.from({ length: 13 }, (_, i) => { const a = PI * (1 - i / 12); return [cos(a) * 1.5, .42 + P(sin(a), .72) * 1.62, -.42]; }), .17, 7); surf(b, (u, v) => sole(u, v * .9, .42 + .05 * sin(u * 20) * sin(v * 33)), 8, 16); ball(b, 0, 2.05, .7, .42, 12);
}
slipper.far = b => { pen.plain(b, 0xa83a30, .96); b.box(-1.4, 0, -3.5, 1.4, .9, 3.4, 'b'); b.box(-1.3, .9, -.3, 1.3, 1.9, 2.4, 'b'); };

// ---- a bottle for giants: a pump on top; what is in it is written on it
export function bottle(b, f) { b.s(0x3b8783, .12, 0, M.paint); turn(b, [[2.3, 0], [2.6, .1], [2.7, .4], [2.7, 9.2], [2.6, 9.9], [2.2, 10.5], [1.5, 10.9], [1.2, 11.1]], 40); b.s(0xf4f2ea, .25, 0, M.paint); turn(b, [[1.3, 11.0], [1.34, 11.1], [1.34, 12.3], [1.26, 12.4], [.4, 12.45], [.36, 12.5], [.36, 13.6], [.42, 13.65], [1.0, 13.7], [1.06, 13.8], [1.0, 14.05], [.7, 14.12], [0, 14.15]], 28); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; b.box(cos(a) * 1.35 - .03, 11.15, sin(a) * 1.35 - .03, cos(a) * 1.35 + .03, 12.25, sin(a) * 1.35 + .03, 'kb'); } tube(b, [[0, 13.9, 0], [0, 13.92, 1.4], [0, 13.8, 2.0], [0, 13.45, 2.25]], [.32, .3, .26, .2], 12);
  // the label is bent round it
  const L = (a0, a1, y0, y1, r) => surf(b, (u, v) => { const a = lerp(a0, a1, u); return [sin(a) * r, lerp(y0, y1, v), cos(a) * r]; }, 14, 1); b.s(0xf2ead2, .6); L(-.8, .8, 2.4, 8.2, 2.715); b.s(0xc9a24a, .4); L(-.8, .8, 2.4, 2.55, 2.72); L(-.8, .8, 8.05, 8.2, 2.72); b.s(0x2b3a3c, .6); const word = (t, y, h) => letters(b, t, 0, 0, 0, h, { on: (u, v, d) => [sin(u / 2.73) * (2.735 + d), y + v, cos(u / 2.73) * (2.735 + d)] }); word('FOAM', 6.4, .95); word('FOR GIANTS', 5.2, .36); word('ONE DROP WILL DO', 3.6, .2); }
bottle.far = b => { b.s(0x3b8783, .3); b.cyl([0, 0, 0], [0, 10, 0], 2.7, 2.6, 10, 0); b.cyl([0, 10, 0], [0, 11, 0], 2.6, 1.3, 10, 0); b.s(0xf4f2ea, .4); b.cyl([0, 11, 0], [0, 12.4, 0], 1.35, 1.3, 8, 1); b.box(-.4, 12.4, -.6, .4, 14, 2.1); b.quad([-1.9, 2.4, 2.3], [1.9, 2.4, 2.3], [1.9, 8.2, 2.3], [-1.9, 8.2, 2.3]); };

// ---- what lies across the tub: a tray of boards, on it tea, a book, a candle. The origin is on the rim, in the middle
export const TRAY = { w: 4.4, l: 9.5, y: 11.52 };
export function tray(b, f) {
  const { w, l } = TRAY, R = rng(17); pen.deck(f); pen.deck(b, 0xf0dfc4); for (let i = 0; i < 11; i++) { const x = -w / 2 + i * w / 11; b.scan('oldplanks', [0xf0dfc4, 0xe4d0b0, 0xe9d8bb][(R() * 3) | 0], { wear: .5 }); slab(b, x + .012, -.12, -l, x + w / 11 - .012, .02 + R() * .01, l, .02); } pen.timber(b, 0xd8c3a0); for (const z of [-7.6, -4, 0, 4, 7.6]) beam(b, [-w / 2, -.2, z], [w / 2, -.2, z], .3, .16, .02); for (const s of [-1, 1]) beam(b, [s * (w / 2 - .06), .12, -l + .1], [s * (w / 2 - .06), .12, l - .1], .1, .2, .02);
}
export function cup(b) { enamel(b, 0xf6f3ea); turn(b, [[.62, .0], [.66, .06], [.6, .14], [.9, .4], [1.25, .95], [1.42, 1.6], [1.45, 1.72]], 34); turn(b, [[1.45, 1.72], [1.40, 1.75], [1.36, 1.7], [1.3, 1.45]], 34); turn(b, [[1.55, -.02], [2.0, .05], [2.15, .18], [2.12, .21], [1.5, .1], [0, .06]], 36); tube(b, Array.from({ length: 11 }, (_, i) => { const a = -PI / 2 * .8 + i / 10 * PI * .92; return [1.3 + cos(a) * .72, .95 + sin(a) * .55, 0]; }), .11, 9); b.s(0x5a2a0c, .06, 0, M.plain); turn(b, [[1.33, 1.5], [0, 1.5]], 30); pen.brass(b); tube(b, ring(1.446, 1.66, 34), .018, 4, true); }
export function book(b) { const R = rng(5); pen.plain(b, 0x7a2f2a, .7); for (const s of [-1, 1]) { slab(b, s < 0 ? -2.45 : .02, 0, -1.65, s < 0 ? -.02 : 2.45, .07, 1.65, .02); } for (const s of [-1, 1]) { pen.plain(b, 0xf4ecd8, .9); surf(b, (u, v) => { const x = u * 2.32; return [s * x, .09 + .42 * P(sin(min(1, u * .92 + .05) * PI), .55) * (1 - u * .55), -1.55 + v * 3.1]; }, 12, 1, { flip: s > 0 }); pen.plain(b, 0x4a4238, .9); for (let i = 0; i < 15; i++) { const z = -1.3 + i * .18, e = R() < .2 ? .5 : .06; const h = u => .102 + .42 * P(sin(min(1, u * .92 + .05) * PI), .55) * (1 - u * .55); for (let u0 = .15, k = 0; k < 14 && u0 < .84; k++) { const u1 = min(.88 - (R() < .12 ? e : 0), u0 + .025 + R() * .085); if (u1 < u0 + .015) break; const q = [[s * u0 * 2.32, h(u0), z], [s * u1 * 2.32, h(u1), z], [s * u1 * 2.32, h(u1), z + .07], [s * u0 * 2.32, h(u0), z + .07]]; s > 0 ? b.quad(q[3], q[2], q[1], q[0]) : b.quad(q[0], q[1], q[2], q[3]); u0 = u1 + .022; } } } }
export function candle(b) { b.s(0xf2e2b8, .5); turn(b, [[.62, 0], [.62, 1.5], [.55, 1.62], [.42, 1.56], [0, 1.5]], 22); for (let i = 0; i < 7; i++) { const a = i * .9 + .3, l = .4 + (i * 37 % 7) * .13; b.cyl([cos(a) * .62, 1.58, sin(a) * .62], [cos(a) * .63, 1.58 - l, sin(a) * .63], .07, .09, 6, 3); } pen.plain(b, 0x24221e); b.cyl([0, 1.5, 0], [.04, 1.85, 0], .025, .02, 5, 1); pen.brass(b); turn(b, [[1.0, 0], [1.05, .05], [1.0, .1], [.66, .06]], 24); }

// ---- a rail of brass with a towel over it: ten metres wide, eleven high. The towel moves (kind cloth)
export function rail(b) { pen.brass(b); for (const s of [-1, 1]) { turn(b, [[.9, 0], [.9, .12], [.8, .24], [.4, .36], [.3, .6], [.26, 10.6], [.4, 10.8], [.4, 11.2], [.26, 11.4]], 18, s * 5.4, 0); ball(b, s * 5.4, 11.75, 0, .46, 16); } tube(b, [[-5.4, 11, 0], [5.4, 11, 0]], .2, 14); tube(b, [[-5.4, 4.6, 0], [5.4, 4.6, 0]], .12, 10); }
export function towel(b) { const C = [0xf2ecdc, 0x2f5d7c], n = 14; for (let i = 0; i < n; i++) { const x0 = -4.4 + i * 8.8 / n, x1 = x0 + 8.8 / n; for (const s of [-1, 1]) surf(b, (u, v) => { const x = lerp(x0, x1, s > 0 ? u : 1 - u), y = 11.22 - v * (s > 0 ? 8.6 : 6.4); pen.flying(b, C[i & 1], v * .8); return [x, y, s * (.21 + v * .22 + .1 * sin(x * 2.1 + s) * v)]; }, 2, 12, { flip: true }); } pen.canvas(b, 0xf2ecdc); for (const s of [-1, 1]) surf(b, (u, v) => { const a = v * PI / 2; return [lerp(-4.4, 4.4, u), 11.02 + cos(a) * .215, s * sin(a) * .215]; }, 14, 4, { flip: s > 0 }); }

// ---- a sock, striped, as long as a bus; its opening looks along +z. A cat could live in it
export function sock(b) {
  const C = [0xb8392e, 0xf0e6cc, 0x2f5d7c, 0xf0e6cc], at = v => { const t = v; return t < .62 ? [0, 0, 1.6 - t * 7.2] : [P((t - .62) / .38, 1.5) * 3.4, 0, 1.6 - .62 * 7.2 - (t - .62) * 5.2 * (1 - (t - .62) * 1.1)]; }, R0 = v => (1.12 + .1 * sin(v * 9)) * (v > .86 ? P(1 - (v - .86) / .14, .5) : 1);
  const n = 26; for (let i = 0; i < n; i++) { pen.plain(b, C[i & 3], .98); surf(b, (u, v) => { const t = (i + v) / n, c = at(t), a = u * TAU, r = R0(t), sag = t < .12 ? 1 : .72 + .1 * sin(t * 14); return [c[0] + cos(a) * r * 1.12, max(.0, .82 + sin(a) * r * sag * .9), c[2]]; }, 20, 2, { flip: true }); }
  pen.plain(b, 0xe6dcc4, 1); surf(b, (u, v) => { const t = v * .5, c = at(t), a = u * TAU, r = R0(t) - .1; return [c[0] + cos(a) * r * 1.1, max(.05, .82 + sin(a) * r * .85), c[2]]; }, 18, 8); pen.plain(b, 0xb8392e, .98); tube(b, Array.from({ length: 21 }, (_, i) => { const a = i / 20 * TAU; return [cos(a) * 1.24, max(.12, .82 + sin(a) * 1.02), 1.62]; }), .13, 7, true);
}
// the plug, on its chain
export function plug(b) { pen.plain(b, 0x24282a, .7); turn(b, [[1.0, 0], [1.02, .06], [1.24, .7], [1.24, .84], [1.1, .92], [0, .92]], 26); pen.brass(b); turn(b, [[.3, .9], [.3, 1.0], [.16, 1.06]], 14); tube(b, ring(.3, 0, 14).map(([x, , z]) => [x, 1.32 + z, 0]), .07, 6, true); }
export const drape = (b, p, w) => { pen.brass(b); chain(b, p, w, 6); };

// ---- a tile of the floor, 2.4 m, one of a few that do not lie quite even. The tint is its colour
export const TILE = 2.4;
export const tile = k => { const [ax, az] = [[0, 0], [.004, .002], [-.003, .004], [.002, -.005]][k], f = b => { const h = TILE / 2 - .035, e = .05, y = (x, z) => ax * x + az * z; b.s(0xffffff, .09, 0, M.plain, 1); const o = [[-h, -h], [h, -h], [h, h], [-h, h]], i = o.map(([x, z]) => [x - sgn(x) * e, z - sgn(z) * e]), T = ([x, z]) => [x, y(x, z), z], D = ([x, z]) => [x, y(x, z) - .06, z]; b.quad(T(i[3]), T(i[2]), T(i[1]), T(i[0])); for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; b.quad(D(o[n]), D(o[k]), T(i[k]), T(i[n])); } }; f.far = b => { const h = TILE / 2 - .03; b.s(0xffffff, .12, 0, M.plain, 1); b.quad([-h, 0, h], [h, 0, h], [h, 0, -h], [-h, 0, -h]); }; f.near = 90; f.max = 1100; return f; };
