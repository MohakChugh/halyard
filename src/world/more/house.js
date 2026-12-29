// Parts of small houses with real depth: walls with holes for doors and windows, sashes, doors, roofs with eaves and ridge tiles, chimneys, gutters.
// Everything is drawn in the frame b.at() has set. A wall stands in the plane z = 0 and looks along +z. b: what is seen from afar, f: what only shows close by.
import { sin, cos, hypot, atan2 } from '../../core/exact.js';
import { TAU, slab, post, beam, tube, turn, rivets, surf } from './craft.js';
import * as pen from './pens.js';
const { max, min, PI, round } = Math;

// a wall from x0 to x1 with holes [{ x, y, w, h }] (x, y: the lower left corner) whose sides are d deep. gable: how high its point stands above y1. skin: the pen it is drawn with
export function wall(b, skin, x0, x1, y0, y1, holes = [], { d = .22, gable = 0 } = {}) {
  skin(b); const X = [...new Set([x0, x1, ...holes.flatMap(o => [o.x, o.x + o.w])])].filter(x => x >= x0 && x <= x1).sort((p, q) => p - q);
  for (let i = 0; i < X.length - 1; i++) {
    const a = X[i], c = X[i + 1], m = (a + c) / 2; let y = y0;
    for (const o of holes.filter(o => o.x < m && o.x + o.w > m).sort((p, q) => p.y - q.y)) { if (o.y > y + .001) b.quad([a, y, 0], [c, y, 0], [c, o.y, 0], [a, o.y, 0]); y = max(y, o.y + o.h); }
    if (y1 > y + .001) b.quad([a, y, 0], [c, y, 0], [c, y1, 0], [a, y1, 0]);
  }
  if (gable) b.tri([x0, y1, 0], [x1, y1, 0], [(x0 + x1) / 2, y1 + gable, 0], [0, 0, 1]);
  for (const { x, y, w, h } of holes) {
    b.quad([x, y, 0], [x, y, -d], [x, y + h, -d], [x, y + h, 0]); b.quad([x + w, y, -d], [x + w, y, 0], [x + w, y + h, 0], [x + w, y + h, -d]);
    b.quad([x, y + h, 0], [x, y + h, -d], [x + w, y + h, -d], [x + w, y + h, 0]); b.quad([x, y, -d], [x, y, 0], [x + w, y, 0], [x + w, y, -d]);
  }
}
// stones round a hole: sill, lintel, jambs. The pen is set outside
export function surround(b, { x, y, w, h }, { out = .035, side = .13, sill = true, top = .2 } = {}) {
  slab(b, x - side - .05, y + h, -.1, x + w + side + .05, y + h + top, out, .014, 'k');
  for (const s of [0, 1]) { const n = max(2, round(h / .34)); for (let i = 0; i < n; i++) { const e = side + (i & 1 ? .07 : 0), a = y + h * i / n + .004, c = y + h * (i + 1) / n - .004; slab(b, s ? x + w : x - e, a, -.1, s ? x + w + e : x, c, out, .012, 'k'); } }
  if (sill) slab(b, x - side - .06, y - .11, -.12, x + w + side + .06, y, out + .075, .02, 'k');
}
// a window that slides up and down in a hole: two sashes, bars, curtains, a warm room behind. nx, ny: panes across and up in one sash
export function sash(b, f, { x, y, w, h }, { d = .15, col = 0xf1ede2, nx = 2, ny = 2, light = 0xffd9a0, on = .9, curtain = 0xd9cdb4, open = 0 } = {}) {
  pen.painted(b, col); const t = .055, z = -d; for (const [a, c, e, g] of [[x, x + w, y, y + t], [x, x + w, y + h - t, y + h], [x, x + t, y + t, y + h - t], [x + w - t, x + w, y + t, y + h - t]]) slab(b, a, e, z - .03, c, g, z + .05, .008, 'k');
  const half = (y0, y1, zz) => { const m = [x + t, x + w - t]; pen.painted(b, col); for (const e of [y0, y1 - .04]) slab(b, m[0], e, zz - .02, m[1], e + .04, zz + .018, .006, 'k'); for (const e of [m[0], m[1] - .035]) slab(b, e, y0 + .04, zz - .02, e + .035, y1 - .04, zz + .018, .006, 'k');
    pen.painted(f, col); for (let i = 1; i < nx; i++) { const e = m[0] + (m[1] - m[0]) * i / nx; slab(f, e - .011, y0 + .04, zz - .015, e + .011, y1 - .04, zz + .012, .004, 'ktb'); } for (let i = 1; i < ny; i++) { const e = y0 + (y1 - y0) * i / ny; slab(f, m[0] + .03, e - .011, zz - .015, m[1] - .03, e + .011, zz + .01, .004, 'klr'); }
    pen.pane(b, light, on); b.quad([m[0], y0, zz - .008], [m[1], y0, zz - .008], [m[1], y1, zz - .008], [m[0], y1, zz - .008]); };
  const mid = y + h * .5, o = open * h * .4; half(mid - .02, y + h - t, z + .012); half(y + t + o, mid + .02 + o, z - .03); if (o) { pen.plain(b, 0x15110c, 1); b.quad([x + t, y + t, z - .034], [x + w - t, y + t, z - .034], [x + w - t, y + t + o, z - .034], [x + t, y + t + o, z - .034]); }
  if (curtain) { pen.plain(f, curtain, .95); for (const s of [0, 1]) surf(f, (u, v) => { const k = .10 + .20 * v * v + .02 * sin(v * 9), q = u * w * k; return [s ? x + w - t - q : x + t + q, y + t + v * (h - 2 * t), z - .004 + .006 * sin(u * 16) + (v > .5 ? .016 : 0)]; }, 6, 4, { flip: !!s }); }
}
// a door in a hole: boards with ledges and iron straps, or four panels with a window. It stands d deep in the wall
export function door(b, f, { x, y, w, h }, { d = .16, col = 0x2f5d6c, frame = 0xf1ede2, panels = false, light = 0, knob = 1 } = {}) {
  const z = -d, t = .07; pen.painted(b, frame); for (const [a, c, e, g] of [[x, x + w, y + h - t, y + h], [x, x + t, y, y + h - t], [x + w - t, x + w, y, y + h - t]]) slab(b, a, e, z - .05, c, g, z + .06, .01, 'k');
  const x0 = x + t, x1 = x + w - t, y1 = y + h - t, W = x1 - x0; pen.painted(b, col, { wear: .5 }); slab(b, x0, y + .015, z - .05, x1, y1, z, .004, 'k');
  if (panels) { const q = (a, c, e, g) => { pen.painted(f, col); slab(f, a, e, z - .002, c, g, z + .016, .014, 'k'); slab(f, a + .035, e + .035, z + .004, c - .035, g - .035, z + .026, .012, 'k'); }, m = (x0 + x1) / 2, top = light ? y + h * .56 : y1 - .1; for (const [a, c] of [[x0 + .09, m - .04], [m + .04, x1 - .09]]) { q(a, c, y + .17, y + h * .40); q(a, c, y + h * .47, top); } if (light) { pen.pane(b, 0xffd9a0, .9); b.quad([x0 + .12, y + h * .62, z + .006], [x1 - .12, y + h * .62, z + .006], [x1 - .12, y1 - .1, z + .006], [x0 + .12, y1 - .1, z + .006]); pen.painted(f, col); slab(f, m - .015, y + h * .62, z, m + .015, y1 - .1, z + .02, .005, 'k'); } }
  else { const n = max(3, round(W / .16)); pen.painted(f, col, { wear: .6 }); for (let i = 0; i < n; i++) slab(f, x0 + W * i / n + .003, y + .02, z, x0 + W * (i + 1) / n - .003, y1 - .005, z + .014 + (i * 7 % 3) * .002, .006, 'k'); pen.iron(f, 0x1f2326); for (const e of [y + .28, y1 - .3]) { slab(f, x0 + .01, e, z + .014, x1 - .16, e + .05, z + .026, .004, 'k'); rivets(f, [.05, .3, .55, .8].map(k => [x0 + W * k * .85 + .03, e + .025, z + .026]), .012, [0, 0, 1]); } }
  const k = knob > 0 ? x1 - .075 : x0 + .075; pen.brass(f); f.cyl([k, y + 1.02, z + .01], [k, y + 1.02, z + .06], .012, .012, 6, 0); turn2(f, k, y + 1.02, z + .075, .03); slab(f, k - .025, y + .84, z + .012, k + .025, y + 1.1, z + .02, .004, 'k');
  pen.plain(f, 0x141210, .9); f.quad([k - .006, y + .88, z + .021], [k + .006, y + .88, z + .021], [k + .006, y + .91, z + .021], [k - .006, y + .91, z + .021]);
}
const turn2 = (b, x, y, z, r) => { for (let i = 0; i < 4; i++) { const a = -PI / 2 + PI * i / 4, c = a + PI / 4; b.cyl([x, y, z + r * sin(a)], [x, y, z + r * sin(c)], r * cos(a) + .001, r * cos(c) + .001, 8, 0); } };
// a roof with its ridge along x over a house w long and e deep whose walls end at h. rise: how high the ridge stands above that, over: how far the eaves reach, hood: how far it reaches over the gables. skin: slates, shingles, boards
export function roof(b, f, w, e, h, rise, skin, { over = .32, hood = .18, thick = .07, ridge = 0x4a4d50, board = 0xf1ede2, rafters = true } = {}) {
  const Z = e / 2, k = rise / Z, X = w / 2 + hood, o = Z + over, lo = h - over * k, l = hypot(o, h + rise - lo), ny = o / l, nz = (h + rise - lo) / l;
  for (const s of [1, -1]) { const P = (x, u, t) => [x * s, h + rise - (h + rise - lo) * u + ny * t, s * (o * u + nz * t)]; skin(b); b.quad(P(-X, 1, thick), P(X, 1, thick), P(X, 0, thick), P(-X, 0, thick)); b.quad(P(X, 0, 0), P(X, 1, 0), P(X, 1, thick), P(X, 0, thick)); b.quad(P(-X, 1, 0), P(-X, 0, 0), P(-X, 0, thick), P(-X, 1, thick)); b.quad(P(-X, 1, 0), P(X, 1, 0), P(X, 1, thick), P(-X, 1, thick));
    pen.timber(b, 0xb8a58c); b.quad(P(X, 1, 0), P(-X, 1, 0), P(-X, 0, 0), P(X, 0, 0)); if (board) { pen.painted(b, board); for (const x of [-X, X]) beam(b, [x * s, h + rise + .01, 0], [x * s, lo - .02, s * o], .035, .17, .006); slab(b, -X, lo - .14, s > 0 ? o - .05 : -o + .02, X, lo + .005, s > 0 ? o - .02 : -o + .05, .006); }
    if (rafters) { pen.timber(f, 0xc8b294); for (let x = -X + .3; x < X - .1; x += .46) beam(f, [x, h + .01, s * (Z - .02)], [x, lo - .035, s * (o - .06)], .05, .1, .006); } }
  skin(b); pen.slate(b, ridge); const n = max(2, round(2 * X / .45)); for (let i = 0; i < n; i++) { const x = -X + 2 * X * i / n, c = 2 * X / n; tube(b, [[x, h + rise + thick * .7, 0], [x + c * .9, h + rise + thick * .7, 0]], [.1, .092], 8, false, true); }
}
// a half round gutter along x with brackets and a pipe down to the ground at x = down
export function gutter(b, f, x0, x1, y, z, down, foot = 0, wallz = z - .3) {
  pen.iron(b, 0x3b4348); surf(b, (u, v) => { const a = PI + PI * u; return [x0 + (x1 - x0) * v, y + sin(a) * .062, z + cos(a) * .062]; }, 6, 1); surf(b, (u, v) => { const a = PI + PI * u; return [x0 + (x1 - x0) * v, y + sin(a) * .055, z + cos(a) * .055]; }, 6, 1, { flip: true });
  for (let x = x0 + .3; x < x1; x += .9) slab(f, x - .012, y - .07, z - .09, x + .012, y + .01, z + .07, .003); if (down === undefined) return;
  tube(b, [[down, y - .05, z], [down, y - .18, z], [down, y - .42, wallz + .07], [down, y - .6, wallz + .07], [down, foot + .22, wallz + .07], [down, foot + .1, wallz + .16]], .036, 8); for (let k = y - .8; k > foot + .3; k -= 1.05) turn2ring(f, down, k, wallz + .07);
}
const turn2ring = (b, x, y, z) => { b.cyl([x, y - .025, z], [x, y + .025, z], .047, .047, 8, 3); slab(b, x - .07, y - .014, z - .07, x + .07, y + .014, z - .03, .003); };
// a chimney with a cap and pots; pots smoke somewhere else
export function chimney(b, f, x, y, z, w, d, h, pots = 2, skin = pen.brick) {
  skin(b); slab(b, x - w / 2, y - 1, z - d / 2, x + w / 2, y + h - .22, z + d / 2, .015, 'b'); pen.dressed(b); slab(b, x - w / 2 - .06, y + h - .22, z - d / 2 - .06, x + w / 2 + .06, y + h - .1, z + d / 2 + .06, .02); slab(b, x - w / 2 - .02, y + h - .1, z - d / 2 - .02, x + w / 2 + .02, y + h, z + d / 2 + .02, .03, 'b');
  pen.zinc(f, 0x7d8488); slab(f, x - w / 2 - .03, y - .16, z - d / 2 - .03, x + w / 2 + .03, y - .02, z + d / 2 + .03, .006); for (let i = 0; i < pots; i++) { const q = x + (i - (pots - 1) / 2) * w / pots; pen.brick(b, 0xffe0c8); turn(b, [[.13, y + h - .02], [.12, y + h + .03], [.1, y + h + .06], [.092, y + h + .34], [.115, y + h + .36], [.115, y + h + .40], [.07, y + h + .41], [.07, y + h + .2]], 10, q, z); pen.plain(b, 0x0c0b0a, 1); turn(b, [[0, y + h + .3], [.075, y + h + .3]], 8, q, z); }
}
// steps of stone in front of a door, the lowest first; w wide, rising along -z up to height y at z
export function doorstep(b, x, y, z, w, n, rise, tread = .3) { pen.dressed(b); for (let i = 0; i < n; i++) slab(b, x - w / 2 - (n - 1 - i) * .12, y - rise * (n - i) - (i ? 0 : .3), z - .02, x + w / 2 + (n - 1 - i) * .12, y - rise * (n - 1 - i), z + tread * (n - i), .025, 'kb'); }
// a lamp on an arm at a wall
export function wallLamp(b, x, y, z, s = 1) { pen.iron(b, 0x1c2023); slab(b, x - .06 * s, y - .12 * s, z, x + .06 * s, y + .12 * s, z + .025, .006, 'k'); tube(b, [[x, y + .02, z + .02], [x, y + .12 * s, z + .16 * s], [x, y + .1 * s, z + .3 * s]], .014 * s, 6); turn(b, [[.02 * s, y + .09 * s], [.11 * s, y + .02 * s], [.115 * s, y - .01 * s]], 10, x, z + .3 * s); pen.lit(b, 0xffdca0, 1); turn(b, [[0, y - .16 * s], [.05 * s, y - .13 * s], [.065 * s, y - .06 * s], [.05 * s, y]], 10, x, z + .3 * s); pen.iron(b, 0x1c2023); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; tube(b, [[x + cos(a) * .1 * s, y, z + .3 * s + sin(a) * .1 * s], [x + cos(a) * .085 * s, y - .12 * s, z + .3 * s + sin(a) * .085 * s], [x, y - .19 * s, z + .3 * s]], .005 * s, 4, false, false); } }
export { beam, post, atan2 };
