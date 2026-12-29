// What Fort Contrary is full of: the parapet and the railing of its walk, umbrellas that hang the wrong way up with flowers in them, a swing twelve metres high, a fountain that runs upwards,
// a post office for late letters, a library where silence is not allowed, a shipwright's shop, and a room that stands on its ceiling. b: seen from afar, f: only close by. Rooms lie behind z = 0 and look along +z.
import { sin, cos, atan2, pow } from '../../core/exact.js';
import { rng, lerp } from '../../core/util.js';
import { TAU, slab, post, beam, surf, turn, tube, hang, ring, ball, cloth, write, ladder, bulb, leaf } from './craft.js';
import { rampart, stone } from './fort_parts.js';
import { sash } from './house.js';
import * as pen from './pens.js';
const { PI, max, min, abs, round } = Math, DIM = { room: .55 }, DARK = { room: .75 };
const book = [0x7d3b34, 0x34506b, 0xb98f42, 0x3e6b52, 0x6b4a7a, 0xa8623c, 0xd8cdb2, 0x2b2f3a, 0x8a8f5a], paper = [0xf2ead6, 0xe4d6b4, 0xc9d6dc, 0xe8c8b8];

// ---- the walk on the wall
// the breast wall over one of the 48 lengths; frame as for rampart(): z = 0 the outer face, the walk at 11
export function parapet(b, w, far = false) {
  const i = w - .105, y = 11.9, D = -1.6;
  stone(b, 0xbdb4a4); b.quad([-w, 10.5, 0], [w, 10.5, 0], [w, y, 0], [-w, y, 0]); b.quad([i, 10.9, D], [-i, 10.9, D], [-i, y, D], [i, y, D]);
  pen.dressed(b, 0xc4bbaa); b.quad([-w, y, 0], [w, y, 0], [i, y, D], [-i, y, D]);
  stone(b, 0xb9b0a0); far ? b.box(-2.6, y, -1.52, 2.6, 12.72, -.06, 'b') : slab(b, -2.6, y, -1.52, 2.6, 12.72, -.06, .05, 'b');
  if (far) { pen.dressed(b, 0xcfc6b5); b.box(-2.74, 12.72, -1.64, 2.74, 12.9, .08); return; }
  for (let k = 0; k < 3; k++) { pen.dressed(b, [0xcfc6b5, 0xc4bbaa, 0xd4ccbc][k]); slab(b, -2.74 + k * 1.827 + .006, 12.72, -1.64, -2.74 + (k + 1) * 1.827 - .006, 12.9, .08, .035); }
}
// a whole length of the outside in four colours of shutters, near and far
export const lengths = w => [0, 1, 2, 3].map(i => {
  const f = b => { rampart(b, b, w, { i }); parapet(b, w); };
  f.far = b => { stone(b); b.quad([-w, 1.3, 0], [w, 1.3, 0], [w, 10.55, 0], [-w, 10.55, 0]); stone(b, 0x9d9585, { moss: .45 }); b.quad([-w * 1.012, -3.4, .8], [w * 1.012, -3.4, .8], [w, 1.3, 0], [-w, 1.3, 0]); parapet(b, w, true);
    for (const [x, y, W, h] of [[-.8, 3.2, 1.6, 1.5], [-.5, 7.2, 1, 1.05]]) { pen.dressed(b, 0xc4bbaa); b.box(x - .24, y - .2, 0, x + W + .24, y + h + .34, .05, 'k'); pen.pane(b, 0xffd9a0, i ? .75 : .1); b.quad([x, y, .06], [x + W, y, .06], [x + W, y + h, .06], [x, y + h, .06]); }
    pen.painted(b, [0x3b8783, 0xb8392e, 0xd9a23c, 0x5f7fa8][i]); for (const x of [-1.9, 1.1]) b.box(x, 3.2, .02, x + .8, 4.7, .08, 'k'); };
  f.near = 78; f.max = 9000; return f; });
// 6.1 m of the inner railing: upright bars, a hand rail; it looks along +z, its middle at the origin
export function railing(b) {
  const w = 3.095; pen.iron(b, 0x28332f); for (const x of [-w, 0]) { slab(b, x - .045, -.02, -.045, x + .045, 1.12, .045, .01, 'b'); ball(b, x, 1.19, 0, .06, 8); }
  beam(b, [-w, 1.06, 0], [w, 1.06, 0], .07, .045, .01); beam(b, [-w, .14, 0], [w, .14, 0], .045, .03, .006); beam(b, [-w, .84, 0], [w, .84, 0], .04, .025, .005);
  for (let i = 1; i < 40; i++) { const x = -w + i * w / 20; if (i === 20) continue; b.cyl([x, .15, 0], [x, .84, 0], .0095, .0095, 4, 0); if (i % 4 === 2) tube(b, ring(.09, 0, 8).map(([a, , c]) => [x + a, .95 + c, 0]), .008, 3, true); }
}
railing.far = b => { const w = 3.095; pen.iron(b, 0x28332f); for (const [y, h] of [[1.03, .06], [.13, .04]]) b.box(-w, y, -.03, w, y + h, .03); for (const x of [-w, 0]) b.box(x - .045, 0, -.045, x + .045, 1.2, .045, 'b'); for (let i = 1; i < 14; i++) b.box(-w + i * w / 7 - .012, .16, -.01, -w + i * w / 7 + .012, 1.03, .01, 'tb'); };
railing.near = 28; railing.max = 330;

// ---- an umbrella that hangs by its handle and holds flowers instead of rain; its colour is the instance's. y = 0 is the rope
export function umbrella(b, far = false) {
  const r = .56, y0 = -.98, P = (u, a) => [cos(a) * r * u, y0 + .34 * u ** 1.7, sin(a) * r * u], n = far === true ? 1 : 3; if (far !== true) { pen.timber(b, 0x9a6a40); tube(b, [[.05, -.03, 0], [.045, .02, 0], [0, .035, 0], [-.045, .01, 0], [-.045, -.08, 0], [0, -.13, 0], [0, y0 - .05, 0]], .012, 6); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = a + TAU / 8, dip = (u, v) => { const p = P(u, lerp(a, c, v)), k = 1 - .06 * sin(v * PI) * u; return [p[0] * k, p[1] - .03 * sin(v * PI) * u, p[2] * k]; }; pen.flying(b, 0xffffff, 0); b.c[3] = 235; b.s(0xffffff, .85, 0, 0, 1); surf(b, dip, n, n > 1 ? 2 : 1); if (n > 1) { pen.zinc(b); beam(b, P(.05, a), P(1.02, a), .008, .008, 0, 'kf'); } }
  if (far === true) return; const R = rng(4); for (let i = 0; i < 15; i++) { const a = R() * TAU, q = R() ** .6 * .4, x = cos(a) * q, z = sin(a) * q, h = -.62 + R() * .16, t = R() * TAU, e = .06; for (let k = 0; k < 4; k++) { const g = t + k * 1.6; pen.plain(b, [0x3a6b2c, 0x4d7a35, 0x2f5a26, 0x5b8a3c][k], .75); leaf(b, [x, y0 + .16, z], [cos(g) * .1, h - y0 - .16 - k * .03, sin(g) * .1], .03); }
    b.s([0xf2d24a, 0xe04f36, 0xf6f0e4, 0xc65a90][i & 3], .7); for (let k = 0; k < 5; k++) { const g = k / 5 * TAU + t; b.tri([x, h + .01, z], [x + cos(g + .5) * .045, h + .03, z + sin(g + .5) * .045], [x + cos(g - .5) * .045, h + .03, z + sin(g - .5) * .045], [0, 1, 0]); } }
}
umbrella.far = b => umbrella(b, true); umbrella.near = 34; umbrella.max = 420;

// ---- the big swing: two frames of old masts, its seat swings along z over the edge of the wall
export const SWING = { top: 12.6, rope: 11.2, w: .52 };
export function swingFrame(b, f) {
  const H = SWING.top; pen.timber(b, 0xc7a87e); for (const s of [-1, 1]) { const T = [s * 1.9, H, 0]; for (const [z, k] of [[-4.2, 1], [2.1, .96]]) { tube(b, [[s * 2.7, -.1, z], [lerp(s * 2.7, T[0], .5), H * .5, z * .5], [T[0], H + .5, -.02 * z]], [.17, .15, .11], 12); }
    beam(b, [s * 2.42, 4.2, -2.85], [s * 2.42, 4.2, 1.48], .13, .16, .015); beam(b, [s * 2.14, 8.4, -1.5], [s * 2.14, 8.4, .8], .12, .14, .015); pen.iron(b, 0x2f3538); for (const [z, y] of [[-4.2, 0], [2.1, 0]]) slab(b, s * 2.7 - .32, y - .02, z - .32, s * 2.7 + .32, .06, z + .32, .012); pen.timber(b, 0xc7a87e); }
  tube(b, [[-2.5, H, 0], [2.5, H, 0]], .15, 14); pen.rope(b, 0xb49a6c); for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) tube(b, ring(.185, 0, 12).map(([x, , z]) => [s * 1.9 + (i - 3) * .045, H + x, z]), .024, 5, true); for (let i = 0; i < 5; i++) tube(f, ring(.17, 0, 10).map(([x, , z]) => [s * SWING.w + (i - 2) * .034, H + x, z]), .018, 5, true); }
  // guys, a row of lights, a step to get on from
  pen.rope(b, 0x9a8560); for (const s of [-1, 1]) tube(b, [[s * 2.4, H, 0], [s * 6.4, .05, -2.2]], .02, 4, false, false); pen.lit(b, 0xffd79a); for (let i = 0; i < 9; i++) bulb(b, [-1.7 + i * .425, H - .17, .02], .05, [0, -1, 0]);
  pen.oldwood(b, 0xb79a72); slab(b, -.85, 0, -2.5, .85, .24, -1.0, .015, 'b'); slab(b, -.85, .24, -2.15, .85, .48, -1.0, .015, 'b');
}
// the seat; its origin is the bar above, it hangs down
export function swingSeat(b) { const L = SWING.rope, w = SWING.w; pen.rope(b, 0xd8c9a4); for (const s of [-1, 1]) { tube(b, [[s * w, 0, 0], [s * w, -L, 0]], .02, 6, false, false); tube(b, [[s * w, -L + .5, 0], [s * w, -L - .06, .0]], .03, 6); } pen.oldwood(b, 0xc78f5a); slab(b, -.62, -L - .045, -.17, .62, -L, .17, .014); pen.gloss(b, 0xb8392e); for (const s of [-1, 1]) slab(b, s * .57 - .045, -L - .05, -.175, s * .57 + .045, -L + .005, .175, .006); }
swingSeat.near = 400;

// ---- a fountain in no hurry to follow the rules: the basin is where its water starts. FALL: the strands of water, from the basin (r0, y0) up over the lip of the bowl (r1, y1)
export const FALL = { n: 18, r0: 1.86, y0: .42, r1: 1.2, y1: 2.47 };
export function fountain(b, f) {
  pen.dressed(b, 0xc9c0ae, { moss: .35 }); turn(b, [[3.45, -.3], [3.45, .12], [3.4, .18], [3.05, .18], [3.02, .3], [3.0, .5], [3.08, .58], [3.08, .66], [3.0, .7], [2.74, .7], [2.68, .64], [2.68, .1]], 44); turn(b, [[2.7, .12], [0, .12]], 30);
  turn(b, [[.95, .1], [.92, .3], [.6, .42], [.42, .6], [.34, .9], [.4, 1.2], [.52, 1.36], [.38, 1.46], [.3, 1.7], [.42, 1.95], [.9, 2.12], [1.22, 2.36], [1.26, 2.44], [1.2, 2.48], [1.12, 2.44], [.8, 2.24], [0, 2.2]], 32);
  // three fish on their tails hold the bowl; they look puzzled
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, c = cos(a), s = sin(a), P = t => [c * (.62 - .1 * sin(t * PI)), .42 + t * 1.55, s * (.62 - .1 * sin(t * PI))]; pen.copper(b, 0x7fa893); tube(b, Array.from({ length: 9 }, (_, k) => P(k / 8)), Array.from({ length: 9 }, (_, k) => .05 + .13 * sin(min(1, k / 8 * 1.12) * PI * .82) ** 1.2), 10); const e = P(.02), t = [-s, 0, c]; surf(b, (u, v) => [e[0] + t[0] * (u - .5) * .5 * v, e[1] - .02 + .02 * v + .22 * (abs(u - .5) * 2) * v, e[2] + t[2] * (u - .5) * .5 * v], 6, 3); pen.plain(f, 0xf4efe2); for (const q of [-1, 1]) ball(f, P(.84)[0] + t[0] * q * .15 + c * .04, 1.72, P(.84)[2] + t[2] * q * .15 + s * .04, .035, 8); pen.plain(f, 0x101214); for (const q of [-1, 1]) ball(f, P(.84)[0] + t[0] * q * .172 + c * .055, 1.725, P(.84)[2] + t[2] * q * .172 + s * .055, .017, 6); }
  b.s(0x0f1c1e, .04, 0, 2); turn(b, [[2.7, .54], [0, .54]], 30); turn(b, [[1.16, 2.41], [0, 2.41]], 20);
}

// ---- things rooms are full of
// a metre of books on a shelf, y = 0 the board, their backs look along +z
export const books = seed => { const f = b => { const R = rng(seed); let x = -.49; while (x < .46) { const w = .022 + R() * .04, h = .19 + R() * .1, d = .13 + R() * .05, lean = R() < .06 ? .06 : 0; b.s(book[R() * 9 | 0], .75); b.k[3] = 0; b.box(x, 0, -d, x + w, h, 0, 'bk'); if (R() < .5) { b.s(0xd9b45a, .4, .6); b.box(x + .002, h * .72, 0, x + w - .002, h * .76, .0015, 'kbtlr'); } x += w + .001 + lean + (R() < .05 ? .09 : 0); } }; f.near = 26; f.far = b => { for (let i = 0; i < 5; i++) { b.s(book[(seed + i * 4) % 9], .8); b.box(-.49 + i * .19, 0, -.15, -.31 + i * .19, .22 + (i * 7 % 3) * .02, 0, 'bk'); } }; f.max = 75; return f; };
// a shelf along a wall, w wide and h high with n boards; it stands with its back at z = 0 and looks along +z
export function shelf(b, w, h, n, d = .3) { pen.timber(b, 0x8a6240, DIM); for (const x of [-w / 2, 0, w / 2]) slab(b, x - .02, 0, 0, x + .02, h, d, .006); for (let i = 0; i <= n; i++) slab(b, -w / 2, i * h / n - (i ? .025 : 0), .01, w / 2, i * h / n + (i ? 0 : .025), d + (i === n ? .04 : 0), .006); slab(b, -w / 2, 0, 0, w / 2, h, .012, 0); }
// a lamp with a green glass on a desk; a lamp that hangs on a wire from (x, y1, z)
export function deskLamp(b) { pen.brass(b); turn(b, [[.09, 0], [.09, .015], [.03, .03], [.012, .05], [.012, .3]], 14); b.s(0x1f6b45, .2, 0, 8); turn(b, [[.03, .4], [.09, .38], [.13, .3], [.128, .295]], 14); pen.lit(b, 0xffe6b0); turn(b, [[0, .28], [.11, .295]], 12); } deskLamp.near = 40;
export function pendant(b, x, y, z, y1, tint = 0x2f6f5a) { pen.iron(b); b.cyl([x, y + .2, z], [x, y1, z], .007, .007, 4, 0); pen.gloss(b, tint); turn(b, [[.24, y], [.2, y + .09], [.05, y + .2], [.03, y + .24]], 16, x, z); turn(b, [[.235, y + .001], [.19, y + .09], [.04, y + .19]], 16, x, z, 0, TAU, true); pen.lit(b, 0xffe2ae); ball(b, x, y + .06, z, .055, 8); }
const sack = (b, x, z, r, t, seed) => { pen.canvas(b, t); surf(b, (u, v) => { const a = u * TAU, h = v * 1.55 * r, q = r * (v < .72 ? .86 + .2 * sin(v * 3.6) : lerp(.98, .26, (v - .72) / .2) + max(0, v - .92) * 3) * (1 + .05 * sin(a * 5 + seed) + .03 * sin(v * 17 + a * 3)); return [x + cos(a) * q, h - .02 * sin(a * 3), z - sin(a) * q]; }, 16, 12); };

// ---- the post office for late letters
export function mailRoom(b, f, R) {
  const D = -9.55; pen.timber(b, 0x9a7046, DIM); for (let i = 0; i <= 14; i++) slab(b, -2.95 + i * .4214 - .013, .55, D + .03, -2.95 + i * .4214 + .013, 3.35, D + .42, .003); for (let j = 0; j <= 8; j++) slab(b, -2.97, .55 + j * .35 - .012, D + .03, 2.97, .55 + j * .35 + .012, D + .43, .003); slab(b, -3.0, 0, D + .02, 3.0, .54, D + .5, .012); slab(b, -3.02, 3.35, D + .02, 3.02, 3.5, D + .5, .02);
  for (let i = 0; i < 14; i++) for (let j = 0; j < 8; j++) { const n = R() * 4 | 0; for (let k = 0; k < n; k++) { const x = -2.92 + i * .4214 + .02 + k * .09, h = .12 + R() * .14, z = D + .16 + R() * .2; f.s(paper[R() * 4 | 0], .9); f.quad([x, .565 + j * .35, z], [x + .07 + R() * .2, .565 + j * .35, z + .03], [x + .07 + R() * .2, .565 + j * .35 + h, z + .02], [x, .565 + j * .35 + h, z - .01]); } }
  pen.plain(f, 0xf3ead2); write(f, 'LATE', -1.9, 3.425, D + .505, .1); write(f, 'LATER', 0, 3.425, D + .505, .1); write(f, 'NEVER MIND', 1.9, 3.425, D + .505, .1);
  // the counter with its scales, a stamp for every mood, a bell nobody needs
  pen.timber(b, 0x7d5636, DIM); slab(b, .55, 0, -4.4, 3.2, 1.0, -3.95, .015, 'b'); slab(b, .4, 1.0, -4.62, 3.25, 1.06, -3.82, .015); pen.timber(f, 0x9a7046, DIM); for (let i = 0; i < 4; i++) slab(f, .66 + i * .64, .14, -3.95, 1.2 + i * .64, .86, -3.92, .012, 'k'); pen.brass(f); turn(f, [[.1, 1.06], [.1, 1.08], [.02, 1.1], [.015, 1.34]], 12, 1.2, -4.2); beam(f, [1.0, 1.33, -4.2], [1.4, 1.36, -4.2], .012, .02, .002); for (const x of [1.0, 1.4]) { turn(f, [[0, 1.16], [.07, 1.165], [.085, 1.19]], 12, x, -4.2); for (const q of [-.06, .06]) tube(f, [[x, 1.34, -4.2], [x + q, 1.19, -4.2]], .003, 3, false, false); }
  for (let i = 0; i < 5; i++) { pen.timber(f, 0xc89a66); f.cyl([1.75 + i * .11, 1.06, -4.15], [1.75 + i * .11, 1.15, -4.15], .022, .014, 8, 3); ball(f, 1.75 + i * .11, 1.165, -4.15, .02, 7); } pen.brass(f); turn(f, [[.06, 1.06], [.055, 1.075], [.05, 1.1], [.02, 1.125], [.008, 1.135]], 14, 2.6, -4.15); for (let i = 0; i < 16; i++) { pen.plain(f, paper[i & 3], .9); f.at(2.95 + .02 * sin(i), 1.06 + i * .006, -4.25, .3 * sin(i * 3)); slab(f, -.11, 0, -.07, .11, .005, .07, .001); f.t = null; }
  // three boxes: one posts what one thinks of the delivery time
  for (const [i, [t, c]] of [['LATE', 0xb8392e], ['LATER', 0xa8332a], ['NEVER MIND', 0x8f2b24]].entries()) { const z = -2.2 - i * 1.5; pen.gloss(b, c); slab(b, -3.22, .1, z - .42, -2.62, 1.45, z + .42, .05); turn(b, [], 4); pen.iron(b, 0x1c1f22); slab(b, -3.2, 0, z - .38, -2.66, .1, z + .38, .01, 'b'); slab(b, -2.63, 1.18, z - .2, -2.6, 1.225, z + .2, .004); f.at(-2.612, .86, z, PI / 2); pen.plain(f, 0xf6eed8); slab(f, -.36, -.12, -.004, .36, .14, .006, .004); pen.plain(f, 0x24221e); write(f, t, 0, .01, .008, min(.13, .56 / (t.length * .857))); f.t = null; }
  for (const [x, z, r, t, k] of [[1.2, -7.9, .42, 0xd8c8a0, 1], [2.1, -8.2, .46, 0xcdbb92, 2], [2.75, -7.5, .4, 0xd8c8a0, 3], [1.75, -7.2, .36, 0xe0d2ac, 4], [-2.5, -8.2, .44, 0xcdbb92, 5]]) sack(b, x, z, r, t, k); pen.rope(f, 0x8a6a40); for (const [x, z, r] of [[1.2, -7.9, .42], [2.1, -8.2, .46], [2.75, -7.5, .4], [1.75, -7.2, .36]]) tube(f, ring(r * .33, r * 1.42, 12, x, z), .012, 5, true);
  pendant(b, -1.1, 3.1, -3.4, 5.9, 0xb8392e); pendant(b, 1.4, 3.1, -6.2, 5.9, 0xb8392e);
}

// ---- the library where silence is not allowed: shelves, a ladder on a rail, a drum for whoever has finished a chapter
export function library(b, f, put) {
  for (const s of [-1, 1]) for (const [k, z] of [-2.6, -5.2, -7.8].entries()) { const o = [s * 3.27, 0, z], q = b.t; b.at(o[0], 0, z, -s * PI / 2); shelf(b, 2.5, 2.66, 7); b.t = q; for (let j = 0; j < 7; j++) for (const e of [-.62, .62]) put(books(3 + (j * 7 + k * 3 + (s > 0 ? 5 : 0) + (e > 0 ? 1 : 0)) % 6), s * 3.27 - s * .27, j * 2.66 / 7 + .012, z + e, -s * PI / 2, { s: 1.18 }); }
  b.at(0, 0, -9.58); shelf(b, 4.6, 2.66, 7); b.t = null; for (let j = 0; j < 7; j++) for (const x of [-1.72, -.58, .58, 1.72]) put(books(3 + (j * 5 + round(x + 3)) % 6), x, j * 2.66 / 7 + .012, -9.32, 0, { s: 1.12 });
  pen.brass(b); for (const s of [-1, 1]) b.cyl([s * 2.93, 2.72, -1.3], [s * 2.93, 2.72, -9.1], .018, .018, 8, 0); pen.timber(b, 0xb8864e); ladder(b, [-2.2, 0, -4.2], [-2.88, 2.8, -4.2], .42, [0, 0, 1]);
  // a rug, an armchair, a table with a lamp, a drum
  pen.canvas(f, 0x7a2f2a); slab(f, -1.7, .02, -7.4, 1.7, .034, -2.6, .004, 'b'); for (const [e, c] of [[.12, 0xd9b45a], [.3, 0x2f4f5f], [.42, 0xe4d9bd]]) { pen.canvas(f, c); for (const [x0, z0, x1, z1] of [[-1.7 + e, -7.4 + e, 1.7 - e, -7.32 + e], [-1.7 + e, -2.68 - e, 1.7 - e, -2.6 - e], [-1.7 + e, -7.4 + e, -1.62 + e, -2.6 - e], [1.62 - e, -7.4 + e, 1.7 - e, -2.6 - e]]) f.quad([x0, .037, z1], [x1, .037, z1], [x1, .037, z0], [x0, .037, z0]); }
  pen.timber(b, 0x7d5636, DIM); turn(b, [[.3, .02], [.26, .06], [.06, .12], [.05, .68], [.12, .72], [.62, .73], [.65, .75], [.62, .77], [0, .77]], 22, .5, -4.6);
  put(deskLamp, .3, .77, -4.7, 0); pen.plain(f, 0xf2ead6); for (const s of [-1, 1]) surf(f, (u, v) => [.72 + s * u * .17, .79 + .025 * sin(u * PI), -4.6 + (v - .5) * .26], 4, 1, { flip: s > 0 }); armchair(b, -.75, -5.0, .7, 0x3e6b52); armchair(b, 1.5, -5.7, -.9, 0x8f3b34);
  pen.gloss(b, 0xb8392e); turn(b, [[.36, .1], [.36, .56]], 22, -.9, -2.2); pen.brass(b); for (const y of [.1, .56]) turn(b, [[.36, y - .03], [.385, y - .025], [.385, y + .025], [.355, y + .03]], 22, -.9, -2.2); pen.plain(b, 0xf0e6cc, .8); turn(b, [[.36, .565], [0, .57]], 22, -.9, -2.2); pen.timber(f, 0xd8b890); for (const q of [-.08, .1]) tube(f, [[-1.1, .59, -2.2 + q], [-.72, .6, -2.05 + q]], .012, 6); pendant(b, 0, 3.2, -3.2, 5.9); pendant(b, 0, 3.2, -6.6, 5.7);
}
// an armchair with buttons; ry: where it looks
export function armchair(b, x, z, ry, t) {
  const q = b.t ?? [0, 0, 0, 1, 0, 1, 0]; b.at(q[0] + x * q[3] + z * q[4], q[1], q[2] - x * q[4] + z * q[3], atan2(q[4], q[3]) + ry); pen.canvas(b, t);
  // something stuffed: a box without corners, e: 1 for a ball, near 0 for a box
  const p = (v, e) => Math.sign(v) * pow(abs(v), e), stuffed = (X, Y, Z, l, h, d, e = .45, nu = 20, nv = 10) => surf(b, (u, v) => { const a = u * TAU, c = (v - .5) * PI; return [X + p(cos(a), e) * p(cos(c), e) * l, Y + p(sin(c), e) * h, Z + p(sin(a), e) * p(cos(c), e) * d]; }, nu, nv);
  stuffed(0, .25, .02, .37, .12, .40, .3); stuffed(0, .44, .09, .325, .085, .345, .42); for (const s of [-1, 1]) { stuffed(s * .45, .33, .03, .095, .20, .43, .3, 16, 8); tube(b, [[s * .455, .555, -.36], [s * .46, .56, 0], [s * .46, .555, .44]], [.10, .105, .108], 14); }
  // the back leans, and buttons pull it in
  surf(b, (u, v) => { const X = (u - .5) * 2, y = lerp(.42, 1.10, v), k = pow(max(0, 1 - abs(X) ** 5), .5) * pow(max(0, 1 - abs(v * 2 - 1) ** 6), .4), g = abs(sin((X * 1.5 + .5) * PI)) * .5 + abs(sin(v * 3 * PI)) * .5; return [X * .43, y, -.34 - .14 * v + k * (.10 + .035 * g)]; }, 18, 14, { flip: false }); stuffed(0, .76, -.44, .43, .37, .10, .35);
  pen.plain(b, 0xc9a24a, .5); for (const [X, v] of [[-.21, .36], [.07 - .07, .36], [.21, .36], [-.21, .68], [0, .68], [.21, .68]]) ball(b, X, lerp(.42, 1.10, v), -.34 - .14 * v + .118, .014, 6);
  pen.timber(b, 0x6a4a34); for (const a of [-.38, .38]) for (const c of [-.34, .36]) turn(b, [[.018, 0], [.03, .02], [.022, .06], [.036, .13], [.036, .15]], 9, a, c); b.t = b.t && q;
}

// ---- the shipwright: a boat with its ribs showing on trestles, planks, a bench with tools, shavings
export function boatShop(b, f, R) {
  const L = 4.6, H = (u, v, k = 1) => { const t = u * 2 - 1, w = .82 * max(0, 1 - abs(t) ** 2.4) ** .8 * k, a = v * PI / 2, y = .78 + .34 * t * t; return [w * max(0, sin(a)) ** .8, y + .1 - .62 * max(0, cos(a)) ** 1.3 * (1 - .55 * t ** 4), -5.2 + t * L / 2]; };
  pen.timber(b, 0xd9b17c, DIM); for (const s of [-1, 1]) for (let j = 0; j < (s > 0 ? 4 : 7); j++) surf(b, (u, v) => { const p = H(.03 + u * .94, (j + v * 1.02) / 7, 1 + .012 * (1 - v)); return [p[0] * s, p[1], p[2]]; }, 18, 1, { flip: s < 0 }); for (let i = 1; i < 12; i++) tube(b, Array.from({ length: 13 }, (_, k) => { const q = k / 12 * 2 - 1, p = H(i / 12, abs(q), .96); return [p[0] * Math.sign(q), p[1] + .02, p[2]]; }), .022, 5); beam(b, [0, .32, -7.6], [0, .3, -2.9], .07, .12, .01); beam(b, [0, .3, -2.95], [0, 1.28, -2.78], .07, .1, .01); slab(b, -.42, .62, -7.52, .42, 1.18, -7.46, .01);
  pen.oldwood(b, 0xb79a72); for (const z of [-3.9, -6.6]) { slab(b, -.8, .16, z - .06, .8, .28, z + .06, .01); for (const s of [-1, 1]) beam(b, [s * .75, 0, z - .28], [s * .6, .2, z], .06, .06, .008); for (const s of [-1, 1]) beam(b, [s * .75, 0, z + .28], [s * .6, .2, z], .06, .06, .008); }
  // the bench, planes, a vice, planks against the wall, curls of wood on the floor
  pen.timber(b, 0x9a7650, DIM); slab(b, 2.3, .78, -8.8, 3.2, .88, -2.2, .012); for (const z of [-8.6, -5.5, -2.4]) for (const x of [2.42, 3.1]) post(b, x, 0, z, .09, .78, .09, .01); for (let i = 0; i < 7; i++) { pen.timber(b, [0xd9b17c, 0xc79a62, 0xe0c08e][i % 3], DIM); beam(b, [-3.0 + i * .05, .02, -3 - i * .32], [-3.2, 3.1 + .3 * sin(i * 5), -3.2 - i * .33], .2, .03, .004); }
  for (let i = 0; i < 26; i++) { const x = -1.6 + R() * 3.4, z = -8.4 + R() * 6.8, r = .03 + R() * .03, a = R() * TAU; pen.plain(f, 0xe6c894, .8); f.at(x, .03 + r, z, a); surf(f, (u, v) => { const g = u * TAU * 1.4, q = r * (1 - .35 * u); return [(v - .5) * .05, cos(g) * q, sin(g) * q]; }, 9, 1); f.t = null; }
  pen.timber(f, 0xb8864e); for (const [z, l] of [[-3.1, .24], [-4.0, .36]]) { slab(f, 2.62, .88, z - l / 2, 2.7, .96, z + l / 2, .01); slab(f, 2.64, .96, z + l * .2, 2.68, 1.03, z + l * .34, .008); } pen.zinc(f); for (let i = 0; i < 6; i++) { slab(f, 3.2, 1.5 - .02 * i, -7.8 + i * .5, 3.215, 1.8, -7.74 + i * .5, .002); pen.timber(f, 0xc89a66); slab(f, 3.19, 1.8, -7.79 + i * .5, 3.225, 1.95, -7.75 + i * .5, .006); pen.zinc(f); } f.at(3.22, 2.4, -5.4, -PI / 2); pen.plain(f, 0xf3ead2); write(f, 'BOATS. MOSTLY HOLE.', 0, 0, .01, .16); f.t = null; pendant(b, 0, 3.4, -3.6, 5.8, 0xd9a23c); pendant(b, 0, 3.4, -7, 5.8, 0xd9a23c);
}

// ---- the room that stands on its ceiling. It is furnished the usual way up and then turned over, all but what hangs from the ceiling: that stands up. H: from floor to ceiling
export const ROOM = { H: 4.3, D: 8.4 };
export function downside(b, f) {
  const { H, D } = ROOM, W = 3.25, z1 = -.95, z0 = z1 - D, base = b.t?.slice() ?? [0, 0, 0, 1, 0, 1, 0], nb = b.n, nf = f.n; b.t = f.t = null; const R = rng(12);
  // walls with paper in stripes, panels below, a picture rail; the floor with its boards; the ceiling of plaster
  for (const [x0, z, x1, zz] of [[-W, z1, -W, z0], [-W, z0, W, z0], [W, z0, W, z1], [W, z1, -W, z1]]) { const l = abs(x1 - x0) + abs(zz - z), n = round(l / .34), P = (t, y) => [lerp(x0, x1, t), y, lerp(z, zz, t)]; if (z === z1 && zz === z1) continue; for (let i = 0; i < n; i++) { b.scan('stucco', i & 1 ? 0x8fb0a4 : 0xe6e2cf, { wear: .15, room: .7 }); b.quad(P(i / n, .95), P((i + 1) / n, .95), P((i + 1) / n, H - .2), P(i / n, H - .2)); } pen.painted(b, 0xeee7d6, { room: .7 }); b.quad(P(0, 0), P(1, 0), P(1, .95), P(0, .95)); b.quad(P(0, H - .2), P(1, H - .2), P(1, H), P(0, H)); const nx = (zz - z) / l, nz = (x0 - x1) / l; void nx; void nz; beam(b, [lerp(x0, 0, .012), .97, lerp(z, (z0 + z1) / 2, .01)], [lerp(x1, 0, .012), .97, lerp(zz, (z0 + z1) / 2, .01)], .06, .07, .012); beam(b, [lerp(x0, 0, .02), H - .06, lerp(z, (z0 + z1) / 2, .02)], [lerp(x1, 0, .02), H - .06, lerp(zz, (z0 + z1) / 2, .02)], .16, .14, .04); }
  pen.timber(b, 0xb07f4c, DARK); b.quad([-W, 0, z1], [W, 0, z1], [W, 0, z0], [-W, 0, z0]); b.scan('stucco', 0xf4f0e6, { wear: .1, room: .6 }); b.quad([-W, H, z0], [W, H, z0], [W, H, z1], [-W, H, z1]);
  pen.painted(b, 0xf6f2e8, { room: .6 }); turn(b, [[.72, H], [.7, H - .03], [.5, H - .05], [.46, H - .03], [.3, H - .05], [.22, H - .09], [0, H - .09]], 28, 0, -5);
  // carpet, table with a cloth, tea for two, chairs, an armchair, a clock, the fire, a cat
  pen.canvas(b, 0x8f3b34); slab(b, -1.9, 0, -7.0, 1.9, .016, -3.0, .003, 'b'); pen.canvas(b, 0xd9b45a); for (const e of [.14, .4]) for (const [a, c, g, h] of [[-1.9 + e, -7 + e, 1.9 - e, -6.93 + e], [-1.9 + e, -3.07 - e, 1.9 - e, -3 - e], [-1.9 + e, -7 + e, -1.83 + e, -3 - e], [1.83 - e, -7 + e, 1.9 - e, -3 - e]]) b.quad([a, .019, h], [g, .019, h], [g, .019, c], [a, .019, c]);
  pen.timber(b, 0x7a5232, DARK); turn(b, [[.34, .016], [.28, .06], [.07, .14], [.06, .66], [.2, .72]], 14, 0, -5); pen.canvas(b, 0xf6f2e6); turn(b, [[0, .76], [.62, .76], [.64, .75]], 28, 0, -5); surf(b, (u, v) => { const a = u * TAU, r = .64 + .035 * v * sin(a * 9); return [cos(a) * r, .75 - .3 * v, -5 - sin(a) * r]; }, 54, 3); for (const [x, z] of [[-.3, -4.86], [.28, -5.14]]) { pen.gloss(b, 0xf4f7f6); turn(b, [[0, .765], [.085, .768], [.1, .782]], 16, x, z); turn(b, [[.03, .772], [.05, .8], [.056, .835], [.052, .835], [.045, .8]], 14, x, z); b.s(0x5a2f12, .1, 0, 0); turn(b, [[.05, .822], [0, .822]], 12, x, z); } pen.gloss(b, 0x3f7f8f); turn(b, [[.06, .765], [.1, .81], [.105, .86], [.07, .91], [.03, .925], [.012, .95], [0, .955]], 18, .02, -4.72); tube(b, [[.11, .84, -4.72], [.17, .86, -4.72], [.2, .92, -4.72]], [.02, .014, .01], 7); tube(b, [[-.08, .9, -4.72], [-.15, .89, -4.72], [-.15, .82, -4.72], [-.09, .8, -4.72]], .009, 6);
  for (const [x, ry] of [[-1.05, PI / 2], [1.05, -PI / 2]]) { b.at(x, 0, -5, ry); pen.timber(b, 0x8a5c36, DARK); slab(b, -.22, .43, -.22, .22, .47, .22, .015); for (const p of [-.19, .19]) for (const q of [-.19, .19]) b.cyl([p, 0, q], [p, .44, q], .016, .02, 6, 0); for (const p of [-.19, .19]) b.cyl([p, .45, -.2], [p * .95, .98, -.27], .017, .015, 6, 0); for (const y of [.62, .78, .94]) beam(b, [-.18, y, -.225 - (y - .5) * .1], [.18, y, -.225 - (y - .5) * .1], .02, .05, .006); b.t = null; } armchair(b, 2.2, -7.9, -.5, 0x34506b);
  // the chimney piece on the right: fire that burns downwards for whoever looks up
  b.at(W, 0, -5, -PI / 2); f.at(W, 0, -5, -PI / 2); pen.dressed(b, 0xd8d0c0, DARK); for (const s of [-1, 1]) slab(b, s * .72 - .16, 0, 0, s * .72 + .16, 1.05, .2, .02, 'k'); slab(b, -.96, 1.05, 0, .96, 1.2, .3, .03, 'k'); b.s(0x15110f, 1); b.quad([-.56, 0, .02], [.56, 0, .02], [.56, 1.05, .02], [-.56, 1.05, .02]); pen.timber(b, 0x5a3a22); for (let i = 0; i < 3; i++) b.cyl([-.3 + i * .05, .08 + i * .07, .1], [.32 - i * .04, .09 + i * .07, .14], .045, .04, 8); for (let i = 0; i < 9; i++) { const x = -.3 + i * .075, h = .26 + .2 * abs(sin(i * 2.1)); b.s([0xffb347, 0xff7a2a, 0xffd36a][i % 3], .5, 0, 22); surf(b, (u, v) => [x + (u - .5) * .13 * (1 - v) + .02 * sin(v * 5 + i), .16 + h * v, .12], 2, 4); }
  pen.timber(b, 0x6a4526); slab(b, -.2, 1.2, .06, .2, 1.52, .22, .03, 'b'); pen.plain(b, 0xf4eeda); f.at(W - .225, 1.38, -5, -PI / 2); pen.plain(f, 0xf4eeda); turn(f.at(W - .225, 1.38, -5, -PI / 2, PI / 2), [[.12, 0], [0, .004]], 20); b.t = f.t = null;
  // pictures: a hill, a boat, somebody's aunt; a window with the evening behind it
  for (const [x, z, ry, w, h, k] of [[-W + .02, -3.2, PI / 2, .9, .7, 0], [-W + .02, -5.6, PI / 2, .7, .95, 1], [W - .02, -7.3, -PI / 2, .8, .6, 2]]) { b.at(x, 2.3, z, ry); pen.brass(b); for (const [a, c, e, g] of [[-w / 2 - .06, -h / 2 - .06, w / 2 + .06, -h / 2], [-w / 2 - .06, h / 2, w / 2 + .06, h / 2 + .06], [-w / 2 - .06, -h / 2, -w / 2, h / 2], [w / 2, -h / 2, w / 2 + .06, h / 2]]) slab(b, a, c, 0, e, g, .035, .01, 'k'); pen.plain(b, [0x9fc3d6, 0xe8cfa8, 0xc9b8d0][k]); b.quad([-w / 2, -h / 2, .008], [w / 2, -h / 2, .008], [w / 2, h / 2, .008], [-w / 2, h / 2, .008]); if (k === 1) { pen.plain(b, 0x4a3a52); turn(b.at(x + .01, 2.1, z, ry, 0), [[0, 0], [.22, .02], [.2, .2], [.08, .3]], 12); ball(b, 0, .4, 0, .1, 10); } else { pen.plain(b, [0x4f7f45, 0, 0x2f5d7c][k]); b.tri([-w / 2, -h / 2, .012], [w / 2, -h / 2, .012], [w * .1, h * .22, .012]); } b.t = null; }
  b.at(0, 0, z0 + .16); f.at(0, 0, z0 + .16); const o = { x: -.75, y: 1.1, w: 1.5, h: 1.75 }; pen.painted(b, 0xeee7d6); slab(b, -.95, .98, -.14, .95, 1.1, .1, .02); slab(b, -.95, 2.85, -.14, .95, 2.98, .06, .02); for (const s of [-1, 1]) slab(b, s * .85 - .1, 1.1, -.14, s * .85 + .1, 2.85, .04, .01); sash(b, f, o, { d: .05, light: 0xffb888, on: 1, curtain: 0 }); pen.canvas(b, 0xb8623c); for (const s of [-1, 1]) surf(b, (u, v) => [s * (.98 - .34 * u * (1 - .55 * sin(v * PI))), 3.05 - v * 2.9, .1 + .05 * sin(u * 22)], 14, 8, { flip: s > 0 }); pen.brass(b); b.cyl([-1.2, 3.08, .1], [1.2, 3.08, .1], .02, .02, 8); b.t = f.t = null;
  shelf(b.at(-W + .01, 0, -7.7, PI / 2), 1.5, 2.1, 5, .28); b.t = null; for (let j = 0; j < 5; j++) for (let i = 0; i < 22; i++) { const q = R(), z = -8.36 + i * .06; if (q < .1) continue; b.s(book[q * 9 | 0], .8); b.box(-W + .05, j * .42 + .03, z, -W + .22, j * .42 + .2 + q * .1, z + .05, 'bl'); }
  // the cat asleep on the carpet: a loaf with two ears
  pen.canvas(b, 0xd98a4a); surf(b, (u, v) => { const a = u * TAU, t = v * PI, s = 1 + .12 * sin(a); return [-1.1 + cos(a) * sin(t) * .24 * s, .12 - cos(t) * .11, -6.3 + sin(a) * sin(t) * .17]; }, 18, 9, { flip: true }); ball(b, -.93, .17, -6.2, .085, 12); for (const s of [-1, 1]) b.tri([-.93 + s * .06 - .03, .23, -6.18], [-.93 + s * .06 + .03, .23, -6.18], [-.93 + s * .065, .29, -6.19]); tube(b, [[-1.3, .06, -6.3], [-1.32, .05, -6.12], [-1.15, .045, -6.05], [-.98, .05, -6.08]], [.035, .032, .03, .02], 8);
  // all of that turned over: the ceiling is now what one stands on
  for (const [q, from] of [[b, nb], [f, nf]]) for (let i = from; i < q.n; i++) { const j = i * 3, x = -q.P[j], y = H - q.P[j + 1], z = q.P[j + 2], w = q.N.length / q.P.length * 3 | 0, e = i * w, nx = -q.N[e], nz = q.N[e + 2]; q.P[j] = base[0] + x * base[3] + z * base[4]; q.P[j + 1] = base[1] + y + .03; q.P[j + 2] = base[2] - x * base[4] + z * base[3]; q.N[e] = nx * base[3] + nz * base[4]; q.N[e + 1] = -q.N[e + 1]; q.N[e + 2] = -nx * base[4] + nz * base[3]; }
  b.t = f.t = base.slice();
}
// what hangs from that ceiling, and therefore stands up: a chandelier; its foot at the origin
export function chandelier(b, f) { pen.brass(b); turn(b, [[.12, 0], [.1, .03], [.02, .05], [.018, .9], [.07, .96], [.12, 1.05], [.07, 1.14], [.03, 1.2], [.05, 1.3], [.02, 1.36], [0, 1.4]], 16); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = cos(a), s = sin(a), P = (r, y) => [c * r, y, s * r]; pen.brass(b); tube(b, [P(.08, 1.05), P(.25, 1.2), P(.45, 1.16), P(.56, 1.0), P(.56, .92)], .013, 6); turn(b, [[.05, .93], [.06, .9], [.02, .86]], 10, c * .56, s * .56); pen.plain(b, 0xf6efdc); b.cyl([c * .56, .72, s * .56], [c * .56, .88, s * .56], .014, .014, 7); pen.lit(b, 0xffd890, 1); ball(b, c * .56, .67, s * .56, .022, 6, 1.7); b.s(0xdfeef0, .04, 0, 2); tube(f, hang(P(.56, .95), [cos(a + TAU / 8) * .56, .95, sin(a + TAU / 8) * .56], -.09, 6), .008, 4, false, false); } }
void cloth;

// ---- a pillow that has been slept on: w long, d wide, h thick, n: how finely
export function pillow(b, w = .8, d = .55, h = .26, n = 6) { for (const k of [-1, 1]) surf(b, (u, v) => { const x = u * 2 - 1, z = v * 2 - 1, e = max(0, 1 - x ** 4) ** .5 * max(0, 1 - z ** 4) ** .5; return [x * w / 2 * (1 - .10 * z * z), k * h / 2 * e * (1 + .10 * sin(x * 5 + z * 3)), z * d / 2 * (1 - .10 * x * x)]; }, n, n, { flip: k > 0 }); }
// where the letter cannon from the other side puts its passengers: pillows of the sleeping classes on a few old mattresses. R: a row of random numbers
export const HEAP = { r: 3.1, h: 1.55 };
export function heap(b, R) {
  const base = b.t?.slice() ?? [0, 0, 0, 1, 0, 1, 0], o = atan2(base[4], base[3]), C = [0xf4efe2, 0xe9d9b8, 0xc9553f, 0x4f86a8, 0xe3b04a, 0x7fa87a, 0xd98aa6, 0xf4efe2, 0x8d7db0], at = (x, y, z, ry, rx) => { const c = cos(o), s = sin(o); b.at(base[0] + x * c + z * s, base[1] + y, base[2] - x * s + z * c, o + ry, rx); };
  for (const [x, z, a, t] of [[-1.3, .3, .2, 0], [1.2, -.4, -.35, 0], [.1, 1.5, 1.7, 0], [0, -1.5, 1.45, 0], [.1, .1, .8, .24]]) { at(x, .13 + t, z, a, 0); pen.canvas(b, 0xe8e0cc); for (const k of [-1, 1]) surf(b, (u, v) => { const X = u * 2 - 1, Z = v * 2 - 1, e = (max(0, 1 - X ** 8) * max(0, 1 - Z ** 8)) ** .4; return [X * .72, k * .12 * e, Z * 1.05]; }, 8, 8, { flip: k > 0 }); pen.canvas(b, 0x6f8fae); for (const q of [-.4, -.13, .13, .4]) for (const k of [1]) surf(b, (u, v) => { const X = q + (u - .5) * .07, Z = v * 2 - 1, e = (max(0, 1 - (X / .72) ** 8) * max(0, 1 - Z ** 8)) ** .4; return [X, k * .125 * e, Z * 1.04]; }, 1, 8, { flip: true }); }
  const lay = (x, y, z, s, i, tilt) => { at(x, y, z, R() * TAU, (R() - .5) * tilt); pen.canvas(b, C[(i * 7 + (R() * 3 | 0)) % 9]); pillow(b, .82 * s, .58 * s, .28 * s, 5); };
  for (let i = 0; i < 19; i++) { const a = i / 19 * TAU + R() * .2, r = 2.15 + R() * .75; lay(cos(a) * r, .13, sin(a) * r, .9 + R() * .4, i, .12); } // those that have slid down
  for (let i = 0; i < 46; i++) { const k = i / 46, a = i * 2.4 + R() * .5, r = 2.3 * (1 - k) ** .62 * (.88 + R() * .18); lay(cos(a) * r, .26 + HEAP.h * .86 * (1 - (r / 2.62) ** 1.6) + R() * .05, sin(a) * r, .9 + R() * .5, i + 3, .8); }
  b.t = base;
}
