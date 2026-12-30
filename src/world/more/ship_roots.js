// The root room of the Perpetua: the hold below her wood, where eight trees have put their feet, and the torn plates one gets in by.
// wound() and cave() lean with the ship, den() lies level: sand that has come in, a carpet, a chair, and a table with the smallest trees of the crew.
import { sin, cos, hypot, pow } from '../../core/exact.js';
import { rng, lerp, smooth } from '../../core/util.js';
import { TAU, slab, beam, surf, turn, tube, leaf } from './craft.js';
import { through } from './stones.js';
import { letters } from './letters.js';
import * as pen from './pens.js';
import { HOLE, CAVE, PAINT, half } from './ship_parts.js';
const { max, abs, PI } = Math;

// a root along the points P, r0 thick where it starts and r1 where it ends: no corners, knots, and thinner ones that part from it
export function root(b, P, r0, r1, R, { n = 14, seg = 8, hairs = 2, room = 0, tint = 0xb9a58c, moss = .2 } = {}) {
  b.scan('bark', tint, { wear: .2, moss, room, size: r0 < .12 ? .6 : 1 }); const ph = R() * 9, wob = r0 * .45;
  const q = Array.from({ length: n + 1 }, (_, i) => through(P, i / n).map(v => v + (i && i < n ? (R() - .5) * wob : 0))), r = q.map((_, i) => lerp(r0, r1, pow(i / n, .8)) * (1 + .12 * sin(i * 2.3 + ph) + .14 * (R() - .5)));
  tube(b, q, r, seg, false, r1 > .02);
  for (let k = 0; k < hairs; k++) { const i = 2 + (R() * (n - 3) | 0), a = q[i], g = R() * TAU, l = .35 + R() * .8, c = cos(g) * l, s = sin(g) * l; tube(b, [a, [a[0] + c * .4, a[1] - .02, a[2] + s * .4], [a[0] + c * .8, a[1] - l * .22, a[2] + s * .8], [a[0] + c * 1.1, a[1] - l * .6, a[2] + s * 1.05], [a[0] + c * 1.25, a[1] - l * 1.05, a[2] + s * 1.2]], [r[i] * .42, r[i] * .34, r[i] * .24, r[i] * .15, .004], 5, false, false); }
}

// ---- the torn edge of the hole: bent plates, ribs, and roots that have come out to see the sea
export function wound(b, f) {
  const { x0, x1, y0, y1 } = HOLE, R = rng(9), z = (x, y) => -half(x, y), edge = [...Array.from({ length: 8 }, (_, i) => [lerp(x0, x1, i / 7), y1]), ...Array.from({ length: 6 }, (_, i) => [x1, lerp(y1, y0, (i + 1) / 6)]), ...Array.from({ length: 5 }, (_, i) => [x0, lerp(y0, y1, i / 5)]).reverse()];
  for (const [i, [x, y]] of edge.entries()) {
    const dx = (x0 + x1) / 2 - x, dy = (y0 + y1) / 2 - y, l = hypot(dx, dy), ux = dx / l, uy = dy / l, k = .35 + R() * .9, w = .55 + R() * .35, bend = (R() - .3) * .7; pen.hull(b, i % 3 ? PAINT : 0x7a4a3a);
    const P = (a, c) => [x + ux * k * c - uy * w * a * (1 - c * .55) - ux * .12, y + uy * k * c + ux * w * a * (1 - c * .55) - uy * .12, z(x, y) - bend * c * c - .012]; for (const e of [1, -1]) surf(b, (u, v) => { const q = P((u - .5) * 2, v); return [q[0], q[1], q[2] + (e > 0 ? 0 : .02)]; }, 2, 4, { flip: e > 0 });
  }
  // her ribs behind it
  pen.rust(b, 0xc9a892); for (const x of [x0 + 1.3, (x0 + x1) / 2 + .2, x1 - 1.2]) { const p = Array.from({ length: 9 }, (_, i) => { const y = lerp(-1.6, 6.2, i / 8); return [x, y, z(x, y) + .28]; }); for (let i = 0; i < 8; i++) if (i !== 3 || x < x0 + 2) beam(b, p[i], p[i + 1], .1, .22, .008); }
  // roots: over the edge, down her side, a good way over the sand and into it. None is straight, and each goes its own way
  for (let i = 0; i < 15; i++) {
    const x = lerp(x0 + .5, x1 - .5, (i + .5 + (R() - .5) * .8) / 15), y = y1 - .1 - R() * .7, r = [.17, .08, .12, .06, .1][i % 5] * (.8 + R() * .5), out = .5 + r * 9 + R() * 1.5, fan = (x - (x0 + x1) / 2) * .35 + (R() - .5) * 2.4, w = .18 + R() * .28, ph = R() * 6;
    const at = (t, q, o) => [x + fan * t * t + w * sin(ph + t * 7), q, z(x, y) - o]; root(i % 5 < 3 ? b : f, [at(0, y + .75, -1.5), at(.08, y + .3, -.5), at(.18, y - .05, .12 + r), at(.36, y * .72, .25 + out * .2), at(.54, y * .42, .2 + out * .42), at(.72, y * .16, .3 + out * .7), at(.86, .06 + r * .3, .4 + out), at(1, -.02, .5 + out * 1.35), at(1.12, -.3, .5 + out * 1.7)], r, r * .32, R, { n: 18, seg: r > .11 ? 9 : 7, hairs: 2 + (i % 3), moss: .3 });
  }
}

// where the trees above stand: x, z, how many roots, how thick
const FEET = [[-14.6, 3.4, 7, .24], [-14.8, -3.8, 6, .22], [-9.8, 4.4, 7, .26], [-4.6, 4.2, 7, .24], [-4.2, -3.9, 7, .27], [-.4, .6, 6, .2]];
// b gets what one sees through the hole from the beach, f what belongs to the room
export function cave(b, f) {
  const { x0, x1, z: Z, h } = CAVE, R = rng(77), dim = { room: .35 }, dark = { room: .6 }, W = (x, y, s, d) => s * (half(x, max(y, -1.4)) - d);
  // the walls of the hold and their ribs, the walls across
  for (const s of [-1, 1]) {
    pen.hull(b, 0x8a6a5c, dim); const plate = (xa, xc, ya, n, m) => surf(b, (u, v) => { const x = lerp(xa, xc, u), y = lerp(ya, h + .6, v); return [x, y, W(x, y, s, .22)]; }, n, m, { flip: s < 0 });
    if (s > 0) plate(x0, x1, -1, 12, 4); else { plate(x0, HOLE.x0 - .1, -1, 6, 4); plate(HOLE.x1 + .1, x1, -1, 6, 4); plate(HOLE.x0 - .1, HOLE.x1 + .1, HOLE.y1 - .1, 4, 1); }
    pen.rust(f, 0xa88674, dim); for (let x = x0 + 1; x < x1; x += 2.1) { if (s < 0 && x > HOLE.x0 - .2 && x < HOLE.x1 + .2) continue; for (let i = 0; i < 4; i++) { const y = -1 + i * 1.6, q = y + 1.6; beam(f, [x, y, W(x, y, s, .36)], [x, q, W(x, q, s, .36)], .1, .28, .008); } }
    // a shelf runs along her, one plate wide, with bolts above it
    pen.rust(f, 0x9a7a68, dim); for (const y of [2.2]) for (const [a, c] of s > 0 ? [[x0, x1]] : [[x0, HOLE.x0 - .3], [HOLE.x1 + .3, x1]]) beam(f, [a, y, W(a, y, s, .40)], [c, y, W(c, y, s, .40)], .34, .05, .006);
  }
  for (const [x, d] of [[x0, 1], [x1, -1]]) { pen.hull(b, 0x7a6256, dim); const g = Z + 1; d > 0 ? b.quad([x, -1, g], [x, -1, -g], [x, h + .8, -g], [x, h + .8, g]) : b.quad([x, -1, -g], [x, -1, g], [x, h + .8, g], [x, h + .8, -g]); pen.rust(f, 0xa08070, dim); for (let z = -6; z <= 6; z += 2.4) beam(f, [x + d * .08, -1, z], [x + d * .08, h + .6, z], .16, .1, .006); }
  // overhead: the plates of the deck above on beams from side to side, two girders along
  pen.hull(b, 0x6d5a50, dark); b.quad([x0, h + .42, -Z - .9], [x1, h + .42, -Z - .9], [x1, h + .42, Z + .9], [x0, h + .42, Z + .9]);
  pen.rust(f, 0x8f7466, dark); for (let x = x0 + 1; x < x1; x += 2.1) { beam(f, [x, h + .22, -Z - .8], [x, h + .22, Z + .8], .05, .4, .004); beam(f, [x, h + .02, -Z - .8], [x, h + .02, Z + .8], .24, .035, .005); }
  for (const z of [-2.1, 2.1]) { beam(f, [x0, h + .14, z], [x1, h + .14, z], .06, .56, .004); beam(f, [x0, h - .15, z], [x1, h - .15, z], .3, .04, .006); }
  // the soil has pushed through where the trees stand, and hangs there, held by what grows in it
  for (const [cx, cz, , w] of FEET) { b.scan('dirt', 0x8d7358, { wear: 0, room: .5 }); const r = 1.5 + w * 2.4, ph = cx; surf(b, (u, v) => { const a = u * TAU, q = r * v * (1 + .12 * sin(a * 3 + ph) + .08 * sin(a * 5 + ph * 2)); return [cx + cos(a) * q, h + .44 - .74 * (1 - v * v) + .07 * sin(a * 4 + v * 7 + ph), cz + sin(a) * q]; }, 18, 5, { flip: true }); }
  // the feet: many roots that lean together, are one trunk for a while, and part again on the sand
  for (const [cx, cz, n, w] of FEET) {
    const lean = [(R() - .5) * .3, (R() - .5) * .3], o = { room: .35, moss: .15, tint: 0xb39d84 };
    root(b, [[cx, h + .2, cz], [cx + lean[0], h * .72, cz + lean[1]], [cx + lean[0] * .4, h * .45, cz - lean[1]], [cx - lean[0], h * .2, cz], [cx, -.4, cz + lean[1]]], w * 1.35, w * 1.5, R, { ...o, n: 12, seg: 11, hairs: 0 });
    for (let k = 0; k < n; k++) { const a = k / n * TAU + cx + R() * .4, top = 1.1 + R() * 1.1, foot = .9 + R() * 1.3, spin = .6 + R() * .8, r = w * (.42 + R() * .6), at = (q, g, y) => [cx + cos(a + g) * q, y, cz + sin(a + g) * q];
      root(f, [at(top, 0, h + .35), at(top * .62, spin * .25, h * .84), at(.30 + w * .3, spin * .55, h * .62), at(.26 + w * .2, spin * .85, h * .40), at(foot * .5, spin, h * .17), at(foot * .95, spin * 1.05, .12), at(foot * 1.45, spin * 1.1, -.16)], r * 1.15, r * .42, R, { ...o, hairs: k % 2 ? 1 : 2 }); }
  }
  // fine ones hang from above like rain that has stopped
  for (let i = 0; i < 84; i++) { const [cx, cz] = FEET[i % 6], q = pow(R(), .6) * 2.6, g = R() * TAU, x = cx + cos(g) * q, z = cz + sin(g) * q, l = .3 + R() ** 2 * 1.9, a = R() * TAU; if (abs(z) > Z - .4 || x < x0 + .3 || x > x1 - .3) continue; f.scan('bark', 0xb3a088, { wear: .1, room: .35, size: .4 }); tube(f, [[x, h + .4, z], [x + cos(a) * .05, h - l * .5, z + sin(a) * .05], [x + cos(a) * .12, h - l * .8, z + sin(a) * .1], [x + cos(a) * .24, h - l, z + sin(a) * .2]], [.02, .014, .009, .003], 4, false, false); }
}

// ---- what lies level down there; b gets the sand, f the rest. floor(x, z): how high the sand of the bank is; where it is lower than the room it is filled up
export function den(b, f, floor) {
  const { x0, x1, z: Z } = CAVE, DIM = { room: .35 }, sand = (x, z) => max(.03 + .03 * sin(x * .7 + 1) * cos(z * .6), floor(x, z) + .07) + .02 * sin(x * 2.1 + z * 1.4) + .5 * pow(max(0, abs(z) - 6.1) / 1.5, 2);
  b.scan('seasand', 0xc8b89e, { wear: 0, room: .35 }); surf(b, (u, v) => { const x = lerp(x0, x1, u), z = lerp(-Z - .5, Z + .8, v); return [x, sand(x, z), z]; }, 26, 20, { flip: true });
  carpet(f, -9.4, 0, 3.6, 3.0, (x, z) => sand(x, z) + .02);
  // a chest for a table, books on it
  pen.oldwood(f, 0xd0a878, DIM); slab(f, -10.9, .06, .2, -10.1, .44, .85, .02); surf(f, (u, v) => { const a = (v - .5) * 2.2; return [lerp(-10.92, -10.08, u), .36 + .14 * cos(a), .525 + sin(a) * .375]; }, 1, 7, { flip: true }); pen.iron(f, 0x4a4238); for (const x of [-10.75, -10.25]) { slab(f, x - .03, .06, .18, x + .03, .44, .87, .006); surf(f, (u, v) => { const a = (v - .5) * 2.2; return [lerp(x - .03, x + .03, u), .368 + .14 * cos(a), .525 + sin(a) * .383]; }, 1, 7, { flip: true }); } pen.brass(f); slab(f, -10.55, .32, .85, -10.45, .43, .89, .01);
  for (const [y, c, w, a] of [[.505, 0x7a2f2a, .24, .2], [.555, 0x2f5d6c, .22, -.3], [.605, 0xc9a24a, .2, .5]]) { f.at(-10.7, y, .5, a); pen.plain(f, c, .7); slab(f, -w / 2, 0, -.09, w / 2, .048, .09, .006); pen.plain(f, 0xf2ead6); slab(f, -w / 2 + .008, .006, -.082, w / 2 - .004, .042, .094, .003); f.t = null; }
  nursery(f, f, -7.2, 5.7);
  // boots at the door, an umbrella that leans on a root, a can
  for (const [x, z, a] of [[-6.6, -5.9, .3], [-6.25, -5.8, -.1]]) { f.at(x, sand(x, z), z, a); pen.gloss(f, 0xd9a92e); turn(f, [[.075, .1], [.07, .2], [.085, .36], [.092, .37], [.08, .36], [.066, .2], [0, .19]], 12); surf(f, (u, v) => { const g = u * TAU, p = (v - .5) * PI; return [cos(g) * cos(p) * .062, .055 + sin(p) * .055 + (sin(g) > 0 ? .012 : .05), .07 + sin(g) * cos(p) * .15]; }, 12, 6); pen.plain(f, 0x2b2622); slab(f, -.066, 0, -.09, .066, .022, .23, .01); f.t = null; }
}
// a carpet that has lain on sand for a long time: it follows the ground, has a border, stars in the middle, and a fringe at both ends
function carpet(b, x, z, l, w, y) {
  const P = (u, v, d = 0) => [x + (u - .5) * l, y((u - .5) * l + x, (v - .5) * w + z) + d, z + (v - .5) * w], piece = (c, u0, v0, u1, v1, d, n = 4) => { pen.canvas(b, c); surf(b, (u, v) => P(lerp(u0, u1, u), lerp(v0, v1, v), d), n, max(1, Math.round(n * (v1 - v0) / (u1 - u0))), { flip: true }); };
  piece(0x8a3a30, 0, 0, 1, 1, .012, 12); for (const [m, c, t] of [[.035, 0xd9b878, .012], [.075, 0x2f4a58, .03], [.125, 0xd9b878, .008]]) for (const [a, d, e, g] of [[m, m, 1 - m, m + t * 1.2], [m, 1 - m - t * 1.2, 1 - m, 1 - m], [m, m, m + t, 1 - m], [1 - m - t, m, 1 - m, 1 - m]]) { pen.canvas(b, c); surf(b, (u, v) => P(lerp(a, e, u), lerp(d, g, v), .017), e - a > .5 ? 12 : 1, e - a > .5 ? 1 : 10, { flip: true }); }
  const star = (u, v, r, c, d) => { pen.canvas(b, c); for (let k = 0; k < 8; k++) { const a = k * PI / 4, q = [a - .28, a + .28].map(g => P(u + cos(g) * r * .5 / l, v + sin(g) * r * .5 / w, d)), t = P(u + cos(a) * r / l, v + sin(a) * r / w, d), o = P(u, v, d); b.tri(o, q[1], q[0]); b.tri(q[0], q[1], t); } };
  for (const [u, v, r] of [[.5, .5, .62], [.27, .5, .40], [.73, .5, .40], [.22, .25, .2], [.78, .25, .2], [.22, .75, .2], [.78, .75, .2], [.5, .2, .24], [.5, .8, .24]]) { star(u, v, r, 0xd9b878, .021); star(u, v, r * .66, 0x2f4a58, .025); }
  pen.canvas(b, 0xe4d2a4); for (const s of [0, 1]) for (let i = 0; i < 46; i++) { const v = (i + .5) / 46, p = P(s, v, .012), e = (s - .5) * 2, k = .012 * sin(i * 3.1); b.quad([p[0], p[1], p[2] + .012], [p[0], p[1], p[2] - .012], [p[0] + e * .15, p[1] - .012, p[2] - .006 + k], [p[0] + e * .15, p[1] - .012, p[2] + .006 + k]); b.quad([p[0], p[1], p[2] - .012], [p[0], p[1], p[2] + .012], [p[0] + e * .15, p[1] - .012, p[2] + .006 + k], [p[0] + e * .15, p[1] - .012, p[2] - .006 + k]); }
}
// a bench with the smallest trees of the crew in tins and cups, every one with its name on a stick
const NAMES = ['BIG JIM', 'OAK', 'OAK?', 'ALICE', 'LATER', 'DUSTY', 'NOT YET', 'BEAN'];
function nursery(b, f, x, z) {
  const R = rng(31), DIM = { room: .35 }; pen.oldwood(b, 0xd8b88c, DIM); for (let i = 0; i < 3; i++) slab(b, x - 1.15, .70 + (i % 2) * .004, z - .3 + i * .21, x + 1.15, .74 + (i % 2) * .004, z - .105 + i * .21, .006); for (const e of [-1, 1]) for (const k of [-1, 1]) beam(b, [x + e * .98, -.05, z + k * .34], [x + e * .9, .7, z + k * .1], .07, .06, .008); beam(b, [x - .95, .25, z], [x + .95, .25, z], .06, .09, .008);
  NAMES.forEach((n, i) => { const X = x - .98 + i * .28, Z = z + (i % 2 ? .1 : -.12), y = .745, k = i % 4, r = [.055, .065, .05, .07][k], h = [.12, .09, .14, .1][k];
    if (k === 1) pen.brick(f, 0xe0a888); else pen.gloss(f, [0xb9bdb8, 0, 0xc9502e, 0x3b8783][k]); turn(f, [[r * .86, y], [r, y + h], [r * 1.06, y + h], [r * 1.06, y + h + .008], [r * .92, y + h + .004], [r * .9, y + h - .02]], 14, X, Z); f.scan('dirt', 0x7a5a44, { wear: 0 }); turn(f, [[r * .92, y + h - .018], [0, y + h - .008]], 12, X, Z);
    const H = i === 6 ? .02 : .1 + R() * .16; if (i !== 6) { pen.plain(f, 0x7a5a38); tube(f, [[X, y + h - .02, Z], [X + .006, y + h + H * .5, Z + .004], [X + .002, y + h + H, Z]], [.005, .004, .002], 5, false, false); pen.plain(f, [0x5d8a3a, 0x7a9a3a, 0xb8622e, 0x6a9a44][i % 4], .6); for (let q = 0; q < 6; q++) { const a = q * 2.4 + i, t = .45 + .55 * q / 5; leaf(f, [X, y + h + H * t, Z], [cos(a) * .065, .012, sin(a) * .065], .026); } }
    pen.timber(f, 0xf0dcb8); slab(f, X - r * .4 - .012, y + h - .03, Z + r * .5, X - r * .4 + .012, y + h + .085, Z + r * .5 + .004, .001); pen.gloss(f, 0xf4f0e4); slab(f, X - r * .4 - .05, y + h + .06, Z + r * .5 + .004, X - r * .4 + .05, y + h + .095, Z + r * .5 + .008, .002); pen.plain(f, 0x2b3a3c); letters(f, n, X - r * .4, y + h + .0775, Z + r * .5 + .0085, .017, { most: .088 }); });
}
