// The Giant's Breakfast: a table thirty metres high on the flat mountain in the west, laid for somebody nobody has met. The people of the valley have built a stair to it.
// What stands on the table is in valdorne_dishes.js and valdorne_posy.js, the furniture in valdorne_giant.js; here is where everything stands, what is solid, what people have added, and what moves.
import { sin, cos, hypot, atan2 } from '../../core/exact.js';
import { rng } from '../../core/util.js';
import { KIND } from '../../game/fx.js';
import { PREFABS } from '../prefabs.js';
import { Spot, steps } from './valdorne_kit.js';
import { AT, BALL, HEART, MEASURE, ON, PILLOW, ROCK, RULE, SLIP } from './valdorne_at.js';
import { TAU, tube, ball, hoop, turned } from './valdorne_shapes.js';
import { set, plate, round, letters } from './valdorne_goods.js';
import { notice } from './valdorne_guide.js';
import { macro } from './valdorne_macro.js';
import * as F from './valdorne_fine.js';
import * as P from './valdorne_pens.js';
import * as Q from './valdorne_parts.js';
import * as A from './valdorne_animals.js';
import * as D from './valdorne_dishes.js';
import * as G from './valdorne_giant.js';
import { posy, JUG } from './valdorne_posy.js';
const { put } = Q, { vary, bev, beam, boards, curve, lerp, smooth, clamp, skin } = F, { max, min, abs, PI } = Math, { T, X, Z } = G;

const on = (k, x, y, z) => { const [X, Z, a = 0] = ON[k], c = cos(a), s = sin(a); return [X + x * c + z * s, T + y, Z - x * s + z * c]; };
export const FLAME = [ON.candle[0], T + D.FLAME, ON.candle[1]];
// the parlour in the cheese, in the axes of the wedge: from there to there, how high, the middle of the door
export const NEST = { x0: -9.7, x1: -4.6, h: 3.3 }, nest = x => -x * .376 - .42; // half as wide as it is there
// the middle of the door in the cut face of the cheese, and how far to the left the doorway ends on the inside
const GATE = -D.WEDGE.door * cos(D.WEDGE.a), SKEW = .42 * cos(D.WEDGE.a) * sin(D.WEDGE.a);

// ---- the stair the carpenters of the valley have built: ten flights, up along the edge of the table. x0..x3: landing, flight, landing; z: two lanes
export const ST = { x: [-24.4, -22.9, -14.7, -13.2], z: [18.75, 20.15, 21.55], up: 3, n: 10 };
function stair(b, R, n) {
  const { x: [x0, x1, x2, x3], z: [z0, z1, z2], up, n: N } = ST, xm = (x1 + x2) / 2, C = [0xb9a383, 0xa8926f];
  const wood = (k = .14, c = C[0]) => P.larch(b, n > 1 ? vary(c, R, k) : c), bar = (p, q, w = .07, h = w) => n > 1 ? beam(b, p, q, w, h, .008) : b.bar(p, q, w, h);
  // the poles: young larches with the bark off, each on a slab
  for (const x of n ? [x0, x1, xm, x2, x3] : [x0, x1, x2, x3]) for (const z of n ? [z0, z1, z2] : [z0, z2]) {
    const top = x >= x2 && n ? 33.1 : 31.3; wood(.12, 0xc2ab88); if (n > 1) tube(b, Array.from({ length: 9 }, (_, i) => [x + (R() - .5) * .03, lerp(-.2, top, i / 8), z + (R() - .5) * .03]), t => .092 - .03 * t, 8, 2); else b.bar([x, -.2, z], [x, top, z], n ? .16 : .3);
    if (n > 1) { P.granite(b); bev(b, x - .3, -.12, z - .3, x + .3, .1, z + .3, .03, 'y'); }
  }
  for (let i = 0; i < N; i++) {
    const out = i % 2 === 0, a = out ? z1 + .08 : z0 + .08, c = a + 1.24, y = i * up, p = out ? x2 : x1, q = out ? x1 : x2, s = Math.sign(q - p), rail = out ? c + .02 : a - .02;
    if (!n) { wood(0); b.bar([p, y, (a + c) / 2], [q, y + up, (a + c) / 2], 1.2, .2); b.bar([p, y + 1.05, rail], [q, y + up + 1.05, rail], .16); } else {
      for (const z of [a + .03, c - .03]) { wood(); bar([p - s * .1, y - .1, z], [q + s * .1, y + up - .03, z], .055, .26); }
      if (n > 1) for (let k = 0; k < 15; k++) { const x = lerp(p, q, (k + .5) / 15), h = y + (k + 1) * .2; wood(.2, 0xc4a87e); bev(b, x - .27, h - .045, a + .05, x + .27, h, c - .05, .008); } else { wood(); b.bar([p, y + .02, (a + c) / 2], [q, y + up + .02, (a + c) / 2], 1.12, .05); }
      wood(); bar([p, y + 1.05, rail], [q, y + up + 1.05, rail], .06, .09); bar([p, y + .56, rail], [q, y + up + .56, rail], .045, .07); if (n > 1) for (const t of [.17, .33, .67, .83]) bar([lerp(p, q, t), y + up * t - .1, rail], [lerp(p, q, t), y + up * t + 1.05, rail], .05);
    }
    // the landing at its end
    const l = out ? x0 : x2, Y = y + up, e = out ? x0 : x3; if (!n) { b.box(l, Y - .14, z0, l + 1.5, Y, z2); continue; }
    boards(b, [l - .06, Y, z2 + .06], [1.62, 0, 0], [0, 0, z0 - z2 - .12], n > 1 ? .2 : .95, .045, R, { pen: () => wood(.18, 0xc4a87e) }); for (const z of [z0, z1, z2]) { wood(); bar([l - .15, Y - .12, z], [l + 1.65, Y - .12, z], .07, .14); }
    for (const h of [.56, 1.05]) { wood(); bar([e, Y + h, z0], [e, Y + h, z2], .05, .08); if (Y < 29 || out) bar([l, Y + h, z0], [l + 1.5, Y + h, z0], .05, .08); if (i < N - 1 || h) bar([l, Y + h, z2], [l + 1.5, Y + h, z2], .05, .08); }
    if (n > 1) { put(b, e + (out ? -.12 : .12), Y + 2.2, z1, 0, () => Q.lantern(b, { k: 1.25 })); P.iron(b); tube(b, curve([[e, Y + 1.9, z1], [e + (out ? -.02 : .02), Y + 2.2, z1], [e + (out ? -.12 : .12), Y + 2.24, z1]], 4), .011, 5); }
  }
  // struts across, wedges of felt where it leans on the table
  for (let i = 0; i < N; i++) { wood(.1, C[1]); const y = i * up, s = i % 2 ? 1 : -1; for (const z of n ? [z2 + .1, z0 - .1] : [z2]) bar([s > 0 ? x1 : x2, y + .2, z], [xm, y + up - .1, z], .05, .1); if (n) bar([s > 0 ? x2 : x1, y + .2, z2 + .1], [xm, y + up - .1, z2 + .1], .05, .1); }
  if (!n) { P.shake(b); b.bar([x2 - .4, 33.2, (z0 + z2) / 2], [x3 + .4, 33.2, (z0 + z2) / 2], z2 - z0 + .8, .5); return; }
  // the last few steps lead over the edge of the cloth
  boards(b, [x3 - .08, T + .1, z0 + .1], [0, 0, -2.6], [x2 - x3 + .16, 0, 0], n > 1 ? .22 : .7, .05, R, { pen: () => wood(.18, 0xc4a87e) }); P.wool(b, 0xb3241f); for (const x of [x2 + .3, x3 - .3]) bev(b, x - .14, T + .0, 16.2, x + .14, T + .06, 16.9, .02);
  for (const x of [x2 + .04, x3 - .04]) { wood(); bar([x, T + .1, 16.4], [x, T + 1.15, 16.4], .07); bar([x, T + 1.12, 16.4], [x, T + 1.05, z0], .055, .08); bar([x, T + .62, 16.4], [x, T + .56, z0], .045, .07); }
  // a roof over the top landing, with a pennant
  const r0 = z0 - .5, r2 = z2 + .5, m = (z0 + z2) / 2, y = 32.75, h = 1.15; for (const s of [1, -1]) { const e = s > 0 ? r2 : r0; for (const x of [x2 - .3, x3 + .3]) { wood(); bar([x, y - .06, e], [x, y + h, m], .07, .12); } F.shingles(b, [s > 0 ? x2 - .5 : x3 + .5, y, e], [s * (x3 - x2 + 1), 0, 0], [0, h, m - e], R, { pen: () => P.shake(b, n > 1 ? vary(0x9a917f, R, .16) : 0x9a917f), row: n > 1 ? .24 : .7, w: n > 1 ? .2 : .9, t: .02, lift: .02 }); }
  wood(); bar([x2 - .5, y + h + .03, m], [x3 + .5, y + h + .03, m], .1, .12); P.painted(b, 0xf0ece0); b.cyl([x3, y + h, m], [x3, y + h + 2.6, m], .035, .02, 7); put(b, x3, y + h + 1.8, m, .5, () => Q.flag(b, 1.5, .8, [0xb3241f, 0xf4eee0, 0xb3241f])); P.brass(b); ball(b, [x3, y + h + 2.65, m], .06, 9, 7);
}

// ---- small things of people on the table
function tent(b, R, col) {
  const w = .85, h = 1.25, l = 1.2, at = (s, u, v) => [s * w * (1 - v), h * v - .07 * sin(v * PI) - .05 * sin(u * PI) * v, lerp(-l, l, u)]; P.canvas(b, col); for (const s of [1, -1]) skin(b, 8, 6, (u, v) => at(s, s > 0 ? 1 - u : u, v), { both: 1 });
  P.canvas(b, F.blend(col, 0xffffff, .25)); b.tri([-w, 0, -l], [0, h - .02, -l], [w, 0, -l]); b.tri([w, 0, -l], [0, h - .02, -l], [-w, 0, -l]); skin(b, 5, 5, (u, v) => { const x = lerp(-w * (1 - v), -.12 * (1 - v) - .3 * (1 - v) * u, u); return [x, h * v - .02, l + .3 * sin(u * 2) * (1 - v)]; }, { both: 1 }); P.canvas(b, 0x7a6a50); b.quad([-w, .012, l], [w, .012, l], [w, .012, -l], [-w, .012, -l]);
  P.planed(b, 0xb08a5a); for (const e of [1, -1]) b.cyl([0, 0, e * l], [0, h + .06, e * l], .022, .018, 7); P.wool(b, 0xd8cdb4); for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { tube(b, F.sag([0, h, z * l], [x * 1.25, .04, z * 1.75], .05, 5), .008, 4, 0); P.planed(b, 0x9a7a50); b.bar([x * 1.25, 0, z * 1.75], [x * 1.3, .16, z * 1.8], .03); P.wool(b, 0xd8cdb4); }
  P.cloth(b, F.blend(col, 0x20304a, .7)); tube(b, [[-.32, .15, -.85], [-.34, .19, -.2], [-.34, .17, .5], [-.34, .14, .8]], t => .20 + .05 * sin(t * PI), 10, 3); P.cloth(b, 0xe8dcc0); ball(b, [-.33, .2, -.98], [.2, .09, .13], 9, 6); put(b, .32, .36, .3, 0, () => Q.lantern(b, { k: .8 }));
}
function camp(b, R) { // under the honey, because it is light there all night
  const [hx, hz] = ON.honey; put(b, hx - .9, T + .02, hz + 6.2, .5, () => tent(b, R, 0xe08a2a)); put(b, hx + 2.7, T + .02, hz + 5.6, -.35, () => tent(b, R, 0x3a7a8a)); put(b, hx + 1.0, T + .02, hz + 8.2, .2, () => { Q.stool(b, R, {}); }); put(b, hx + 1.9, T + .02, hz + 8.5, .9, () => Q.stool(b, R, { col: 0xb89060 }));
  put(b, hx + 1.4, T + .02, hz + 7.6, .3, () => { Q.crate(b, .6, .42, .36, R); Q.mug(b, -.16, .375, .02); Q.mug(b, .1, .375, -.06, 0x2f5f9a); }); put(b, hx + 3.6, T + .02, hz + 7.6, 1.1, () => Q.boots(b, R)); put(b, hx - 2.3, T + .02, hz + 7.5, .4, () => Q.sack(b, R));
}
function climbers(b, R) { // somebody has been up on the butter: a flag, a rope down over the pancakes
  const y = T + D.STACK + D.BUTTER, [px, pz] = ON.plate; P.painted(b, 0xf0ece0); b.cyl([px + .8, y - .2, pz - .3], [px + .86, y + 2.3, pz - .3], .03, .022, 7); put(b, px + .86, y + 1.5, pz - .3, .7, () => Q.flag(b, 1.15, .72, [0x2f5f9a, 0xf4eee0])); P.brass(b); ball(b, [px + .86, y + 2.34, pz - .3], .05, 8, 6);
  const l = [[px + .8, y + .05, pz - .1], [px + .75, y + .03, pz + .9], [px + .7, y - .5, pz + 1.12], [px + .7, y - 1.18, pz + 1.3], [px + .75, y - 1.28, pz + 3.2]]; for (let i = 0; i < 9; i++) l.push([px + .8 + sin(i * 1.7) * .06, y - 1.5 - i * .5, pz + 4.5 + .12 * abs(sin(i * 2.1))]); l.push([px + .9, T + .78, pz + 5.6], [px + 1.3, T + 1.0, pz + 6.1], [px + 1.4, T + .5, pz + 6.4], [px + 1.6, T + .03, pz + 6.9], [px + 2.3, T + .03, pz + 7.3], [px + 2.0, T + .03, pz + 7.8]);
  F.rope(b, curve(l, 4), .022, { pen: () => P.cloth(b, 0xd2452f), step: .2 }); put(b, px + 1.9, T + .02, pz + 8.2, .5, () => { Q.sack(b, R, { col: 0x6b7a4a }); }); P.steel(b); set(b, px + 1.2, T + .03, pz + 7.6, .8, PI / 2, 0, 1, () => { P.planed(b, 0xa87c50); b.cyl([0, 0, 0], [0, .8, 0], .018, .016, 7); P.steel(b); beam(b, [-.18, .78, 0], [.16, .82, 0], .03, .035, .006); });
}
function bakers(b, R) { // they saw their slice off with a saw for trees, and a ladder leans at the loaf
  put(b, ON.board[0], T + D.PLANK.h, ON.board[1], ON.board[2], () => {
    const x = lerp(-D.SPAN, D.SPAN, D.CUT) - .56, y = D.LOAF; P.steel(b, 0xaab0b4); set(b, x, y - .52, .1, PI / 2, .0, .06, 1, () => { const l = [[-1.3, .3], [-1.3, .1]]; for (let i = 0; i <= 26; i++) l.push([-1.25 + i * .096, i % 2 ? -.02 : .06]); l.push([1.3, .1], [1.3, .3], [.6, .38], [-.6, .38]); plate(b, l, .012, .002); P.planed(b, 0xb98a5a); for (const s of [1, -1]) { b.cyl([s * 1.3, .1, 0], [s * 1.36, .62, 0], .026, .022, 9); } });
    const a = [-1.6, 0, 3.6], c = [-1.6, 3.5, 1.75]; P.larch(b, 0xc4a87e); for (const s of [.24, -.24]) beam(b, [a[0] + s, a[1], a[2]], [c[0] + s * .9, c[1] + .3, c[2] - .16], .05, .07, .01); for (let i = 1; i < 12; i++) { const p = F.mix(a, c, i / 12); P.larch(b, vary(0xc4a87e, R, .1)); b.cyl([p[0] - .23, p[1], p[2]], [p[0] + .23, p[1], p[2]], .018, .018, 6); }
    put(b, 5.2, 0, 3.1, .5, () => { Q.crate(b, .8, .55, .4, R, { full: 0 }); b.s(0xe9d3a0, .9); for (let i = 0; i < 16; i++) ball(b, [(R() - .5) * .6, .36 + R() * .1, (R() - .5) * .36], .08 + R() * .05, 6, 4); });
  });
}
// ---- the parlour in the cheese. Whoever lives here has furnished it with what fell off the table
function parlour(b, R, fine = 1) {
  const { x0, x1, h } = NEST, w0 = nest(x0), w1 = nest(x1), Y = .05, wall = c => P.plaster(b, c, { wear: .15, size: 1.6 });
  const J = fine ? 17 : 1; for (let i = 0; i < J; i++) { const x = lerp(x0, x1, i / J), e = lerp(x0, x1, (i + 1) / J); P.planed(b, vary(0xb08a58, R, .16)); b.quad([x + .004, Y, nest(x)], [e - .004, Y, nest(e)], [e - .004, Y, -nest(e)], [x + .004, Y, -nest(x)]); }
  const [dx, dw, dh] = [GATE - SKEW, 1.17, 2.0], slope = (w0 - w1) / (x1 - x0), side = (s, l) => { for (const [p, q, y0, y1] of l) { const a = [p, s * nest(p)], c = [q, s * nest(q)]; s > 0 ? b.quad([c[0], y0, c[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [c[0], y1, c[1]]) : b.quad([a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]]); } };
  wall(0xf3d27a); side(-1, [[x0, x1, 0, h]]); side(1, [[x0, dx - dw / 2, 0, h], [dx + dw / 2, x1, 0, h], [dx - dw / 2, dx + dw / 2, dh, h]]); b.quad([x0, 0, w0], [x0, 0, -w0], [x0, h, -w0], [x0, h, w0]); b.quad([x1, 0, -w1], [x1, 0, w1], [x1, h, w1], [x1, h, -w1]); wall(0xf7de96); b.quad([x0, h, -w0], [x1, h, -w1], [x1, h, w1], [x0, h, w0]);
  // the doorway is as thick as the rind of the bread
  const t = .385, n = F.nrm([slope, 0, 1]); wall(0xe6bf60); for (const [x, s] of [[dx - dw / 2, 1], [dx + dw / 2, -1]]) { const p = [x, 0, nest(x)], q = F.add(p, F.mul(n, t)); s > 0 ? b.quad(q, p, [p[0], dh, p[2]], [q[0], dh, q[2]]) : b.quad(p, q, [q[0], dh, q[2]], [p[0], dh, p[2]]); } { const p = [dx - dw / 2, dh, nest(dx - dw / 2)], q = [dx + dw / 2, dh, nest(dx + dw / 2)], e = F.mul(n, t); b.quad(q, p, F.add(p, e), F.add(q, e)); }
  if (!fine) { P.glow(b, 0xffd28a, .8); ball(b, [-7.1, 1.6, .2], .13, 8, 6); P.cloth(b, 0x2f5f9a); b.quad([-8.1, Y + .01, 1], [-5.9, Y + .01, 1], [-5.9, Y + .01, -1.2], [-8.1, Y + .01, -1.2]); return; }
  // holes in the walls are shelves: a book, jam, a nut for later
  const hole = (x, y, r, s, f) => put(b, x, y, s * (nest(x) - .012), s > 0 ? PI + atan2(slope, 1) : -atan2(slope, 1), () => { b.s(0xa87a28, .9); const o = b.v([0, 0, .004], [0, 0, 1]); for (let i = 0; i <= 18; i++) { const a = i / 18 * TAU; b.v([cos(a) * r, sin(a) * r, .004], [-cos(a) * .5, -sin(a) * .5, .7]); if (i) b.I.push(o, o + i, o + i + 1); } f?.(r); });
  hole(-6.2, 1.7, .4, -1, r => { P.planed(b, 0x9a6a3c); bev(b, -r * .98, -.16, 0, r * .98, -.12, .22, .008); for (let i = 0; i < 6; i++) { P.cloth(b, [0xb3241f, 0x2f5f9a, 0x5a7a3a, 0xd8a030, 0x6a4a7a, 0x3a3a40][i]); bev(b, -.27 + i * .075, -.12, .02, -.205 + i * .075, .1 + (i * 5 % 3) * .03, .17, .006); } }); hole(-8.4, 2.3, .34, -1, r => { P.planed(b, 0x9a6a3c); bev(b, -r * .98, -.14, 0, r * .98, -.1, .2, .008); for (const [x, c] of [[-.14, 0xb03028], [.03, 0xe09a20], [.18, 0x6a2a4a]]) { b.s(c, .12); turned(b, [[.055, -.1], [.062, -.09], [.062, .04], [.05, .06]], 10, x, .1); P.cloth(b, 0xf0e6d0); turned(b, [[.066, .05], [.062, .08], [.001, .085]], 10, x, .1); } });
  hole(-5.4, 2.7, .22, -1); hole(-9.0, 1.2, .2, 1); hole(-5.3, 1.6, .26, 1, () => { P.barked(b, 0xb07a48, { size: .6 }); ball(b, [0, -.1, .06], [.13, .14, .12], 10, 7); });
  put(b, -7.0, Y + .004, -.1, 0, () => Q.rug(b, 1.15, [0xb3241f, 0xf0e6d0, 0x2f5f9a, 0xe0a83a], R));
  // the bed: the drawer of a matchbox, a quilt sewn from stamps
  put(b, x0 + 1.0, Y, -1.5, PI / 2, () => {
    P.painted(b, 0x3a68a0, { wear: .3 }); for (const s of [1, -1]) { bev(b, s * .62 - .02, 0, -1, s * .62 + .02, .42, 1, .006); bev(b, -.62, 0, s * 1 - .02, .62, .42, s * 1 + .02, .006); } P.wool(b, 0xf2ead8); Q.put(b, 0, .2, -.02, 0, () => skin(b, 8, 8, (u, v) => [lerp(-.58, .58, u), .16 + .1 * sin(u * PI) ** .4, lerp(.96, -.96, v)])); P.cloth(b, 0xf7f2e6); ball(b, [0, .52, -.72], [.42, .1, .2], 12, 7);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { P.cloth(b, [0xb3241f, 0xf0e6d0, 0x2f5f9a, 0xe0a83a, 0x5a8a5a, 0xd88a90][(i * 2 + j * 3) % 6]); skin(b, 3, 3, (u, v) => { const x = -.66 + (i + u) * .22, z = .98 - (j + v) * .2, e = .10 * sin((x + .66) / 1.32 * PI) ** .5; return [x, .43 + e + .018 * sin(u * PI) * sin(v * PI) - .16 * smooth(.56, .66, abs(x)), z]; }); }
  });
  // the armchair: half a walnut shell, stood on end
  put(b, -5.75, Y, -.85, -.75, () => {
    P.barked(b, 0xb98a58, { size: .8 }); const shell = (s, k) => (u, v) => { const a = lerp(-1.62, 1.62, u), e = lerp(-1.45, 1.45, v), q = cos(e), r = k * (1 + .03 * sin(a * 9) * q); return [sin(a) * .62 * q * r, .72 + sin(e) * .74 * r, -cos(a) * .5 * q * r + .06]; }; skin(b, 22, 14, (u, v) => shell(1, 1)(1 - u, v)); P.planed(b, 0xc99a62); skin(b, 18, 12, (u, v) => shell(1, .92)(u, v));
    P.barked(b, 0xd2a878, { size: .8 }); skin(b, 48, 1, (u, v) => { const i = u * 4 | 0, t = u * 4 - i, [p, q] = [[1, t], [1 - t, 1], [0, 1 - t], [t, 0]][min(3, i)]; return shell(1, lerp(1, .92, v))(...(i > 3 ? [0, 0] : [p, q])); }, { both: 1 });
    P.cloth(b, 0xb3241f); skin(b, 10, 10, (u, v) => { const x = lerp(-1, 1, u), z = lerp(1, -1, v), k = max(0, 1 - x ** 4) * max(0, 1 - z ** 4); return [x * .46, .4 + .14 * k ** .5, .1 + z * .34]; }, { both: 1 }); P.planed(b, 0x8a5a34); for (const [x, z] of [[-.3, .3], [.3, .3], [-.25, -.2], [.25, -.2]]) b.cyl([x * 1.1, 0, z * 1.1], [x, .3, z], .035, .045, 8);
    put(b, 0, .46, .08, 0, () => mouse(b, R));
  });
  // the table is a reel of cotton, its top a button; on it a thimble full of tea and a crumb of cake
  put(b, -7.2, Y, .55, .4, () => { P.planed(b, 0xc99a62); turned(b, [[.42, 0], [.44, .03], [.44, .1], [.36, .16], [.3, .17]], 22); turned(b, [[.3, .62], [.36, .64], [.44, .7], [.44, .77], [.42, .8]], 22); P.wool(b, 0x2f7a5a); for (let i = 0; i < 9; i++) hoop(b, 0, .2 + i * .05, 0, .315, .029, 20, 6); b.s(0xf4efe2, .22); turned(b, [[.62, .8], [.66, .82], [.66, .87], [.6, .9], [.5, .86], [.001, .86]], 26); b.s(0x6a5a48, .5); for (const [x, z] of [[.09, .09], [-.09, .09], [.09, -.09], [-.09, -.09]]) turned(b, [[.04, .862], [.001, .863]], 8, x, z);
    P.steel(b, 0xc8ccd0); turned(b, [[.1, .9], [.115, .92], [.105, 1.1], [.11, 1.115], [.095, 1.115], [.09, 1.06]], 16, -.3, .2); b.s(0x8a4a1c, .1); turned(b, [[.092, 1.07], [.001, 1.071]], 14, -.3, .2); b.s(0xd9a45a, .9); ball(b, [.34, .93, -.12], [.11, .08, .09], 7, 5); b.s(0x8a4a24, .7); ball(b, [.33, 1.0, -.1], [.08, .03, .07], 7, 4); put(b, .1, 1.35, -.34, 0, () => Q.lantern(b, { k: 1.0 })); });
  // a stamp for a picture, a safety pin for a coat stand, bunting made of petals
  put(b, x0 + .02, 1.9, .9, PI / 2, () => { b.s(0xf4ecd8, .85); const l = []; for (const [i, j, k, m] of [[1, 0, 9, 0], [0, 1, 11, 1], [-1, 0, 9, 2], [0, -1, 11, 3]]) for (let q = 0; q < k * 2; q++) { const t = q / (k * 2), a = .5 - .02 * (q % 2), c = .62 - .02 * (q % 2); l.push([[-a + 2 * a * t, -c], [a, -c + 2 * c * t], [a - 2 * a * t, c], [-a, c - 2 * c * t]][m]); } plate(b, l, .01, .002); b.s(0x24406a, .7); bev(b, -.4, -.5, .005, .4, .5, .009, .001, 'z'); b.s(0xf6e3a0, .6); put(b, .06, .12, .0095, 0, () => plate(b, round(.2, 24), .002, 0)); b.s(0x24406a, .7); put(b, .15, .17, .0105, 0, () => plate(b, round(.17, 24), .002, 0)); b.s(0xf4ecd8, .8); put(b, 0, -.42, .01, 0, () => letters(b, '2', -.28, 0, 0, .15, { t: .002 })); });
  P.steel(b, 0xcfd3d6); put(b, x1 - .35, Y, .55, .9, () => { tube(b, curve([[-.18, .0, 0], [-.2, 1.3, 0], [-.12, 1.55, 0], [.02, 1.5, 0], [.02, 1.36, 0], [-.1, 1.34, 0], [-.1, 1.48, 0], [.12, 1.52, 0], [.2, 1.3, 0], [.18, .0, 0]], 5), .018, 7); P.brass(b); turned(b, [[.26, 0], [.27, .03], [.2, .05], [.001, .05]], 14); }); put(b, x1 - .42, 1.28, .5, 2.4, () => Q.coat(b, R, 0x2f5f9a, .5));
  const y = 2.95; P.wool(b, 0xd8cdb4); const line = F.sag([x0 + .05, y, -w0 + .1], [x1 - .05, y, w1 - .1], .22, 14); tube(b, line, .006, 4, 0); for (let i = 1; i < 14; i++) { const p = line[i], c = [0xd8281a, 0xf8f5ec, 0x3a5fdc, 0xf2b01a][i % 4]; put(b, p[0], p[1], p[2], .62, () => { P.cloth(b, c); skin(b, 3, 4, (u, v) => { const q = lerp(-1, 1, u), t = 1 - v; return [q * .1 * sin(PI * (.12 + t * .84)), -t * .26, .02 * sin(t * 4 + i)]; }, { both: 1 }); }); }
}
// a mouse of a metre in an armchair, with spectacles and the paper
function mouse(b, R) {
  const c = 0x9a8a7c, i0 = b.I.length, fur = () => b.s(c, .97); fur(); ball(b, [0, .26, -.02], [.21, .27, .19], 18, 12); b.s(0xe8dccb, .97); ball(b, [0, .24, .07], [.155, .21, .125], 14, 10); fur(); ball(b, [0, .5, .03], [.14, .13, .13], 14, 9); ball(b, [0, .66, .09], [.145, .135, .165], 18, 12); ball(b, [0, .625, .235], [.07, .062, .1], 12, 8); for (const s of [1, -1]) { ball(b, [s * .155, .13, .17], [.075, .07, .15], 11, 8); tube(b, [[s * .17, .42, .04], [s * .25, .3, .16], [s * .17, .33, .3]], .042, 8); }
  A.hairs(b, i0, 1500, { len: .05, lay: [0, -.8, .1], up: .5, wild: .5, w: .16, bare: [[.07, .69, .22, .035], [0, .63, .33, .04]] });
  for (const s of [1, -1]) { fur(); set(b, s * .125, .8, .04, s * .45, -.1, -s * .25, 1, () => plate(b, round(.105, 20), .022, .008)); b.s(0xe8b0a8, .8); set(b, s * .127, .8, .053, s * .45, -.1, -s * .25, 1, () => plate(b, round(.078, 18), .012, .003)); b.s(0x0c0a0a, .06); ball(b, [s * .072, .695, .215], [.022, .025, .018], 9, 7); b.s(0xe8b0a8, .7); ball(b, [s * .165, .33, .315], [.034, .024, .034], 8, 6); ball(b, [s * .155, .1, .335], [.05, .034, .06], 9, 6); P.brass(b); set(b, s * .068, .69, .262, 0, 0, 0, 1, () => hoop(b, 0, 0, 0, .046, .005, 20, 6, 0)); b.s(0x2a2420, .6); for (let i = 0; i < 4; i++) tube(b, [[s * .04, .615 + i * .008, .29], [s * .17, .60 + i * .028, .27], [s * .25, .57 + i * .045, .21]], .0024, 3, 0); }
  P.brass(b); tube(b, [[-.024, .695, .268], [0, .705, .274], [.024, .695, .268]], .005, 5); b.s(0xd88a84, .4); ball(b, [0, .635, .334], [.022, .017, .014], 9, 6); b.s(0xd9a29a, .8); tube(b, curve([[0, .06, -.14], [.2, .0, -.2], [.42, -.2, .02], [.5, -.34, .3], [.36, -.42, .5]], 6), t => .026 - .02 * t, 7);
  b.s(0xefe7d4, .9); for (const s of [1, -1]) skin(b, 6, 5, (u, v) => [s * lerp(.005, .2, s > 0 ? u : 1 - u), lerp(.22, .5, v), .37 + .05 * (s > 0 ? u : 1 - u) - .03 * v], { both: 1 }); b.s(0x4a443a, .9); for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const y = .26 + i * .034, x0 = s > 0 ? .03 : -.18; b.quad([x0 + .15, y, .322], [x0, y, .322], [x0, y + .012, .32], [x0 + .15, y + .012, .32]); }
}
// a small family lives in the left slipper, on hay [x, y, z, which way, how large], one of them has gone out
const FAMILY = [[-.3, .15, -3.4, .15, 1.25], [.75, .1, -3.9, -.5, .8], [-.95, .08, -3.95, .7, .7], [-2.4, -.5, -6.2, 1.9, 1.2]].map(([x, y, z, a, k]) => b => { const [X, Z, w] = SLIP[0]; put(b, X, .5, Z, w, () => A.placed(b, x, y, z, a, k, () => A.marmot(b, {}))); });
FAMILY.push(b => { const [X, Z, w] = SLIP[0]; put(b, X, .5, Z, w, () => { P.moss(b, 0xd8c878); for (let i = 0; i < 26; i++) { const q = i * 2.4, r = .3 + .2 * (i % 5); tube(b, [[cos(q) * r, .02 + .04 * (i % 3), -3.5 + sin(q) * r], [cos(q) * (r + .35), .1, -3.5 + sin(q) * (r + .3)]], .014, 3, 0); } }); });
// the rock at the end of the thread
function rock(b, R, n) { const [x, z] = ROCK; put(b, x, 0, z, 0, () => { P.granite(b, 0xaaa69c); F.stone(b, [0, 1.35, 0], [3.7, 3.1, 3.4], R, { n: [10, 20, 34][n], m: [6, 12, 20][n], cuts: 12, rag: .1, turn: .4 }); if (!n) return; for (const [u, w, r] of [[3.9, 1.2, .7], [-3.6, 2.0, .9], [1.4, -3.9, .55], [-2.2, -3.4, .4], [2.6, 3.4, .45]]) { P.granite(b, vary(0xaaa69c, R, .1)); F.stone(b, [u, r * .3, w], [r, r * .7, r * .85], R, { n: n > 1 ? 12 : 7, m: n > 1 ? 8 : 5 }); } if (n > 1) for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 3.5 + R() * 1.4; F.tuft(b, cos(a) * r, 0, sin(a) * r, R, { h: .45, n: 14, r: .2 }); } }); }
// where the thread runs: from under the ball, out below the cloth, with a few loops over the meadow, up to the hat
const THREAD = (() => { const l = [[BALL[0] - 1.2, .5, BALL[1] + 2.9], [BALL[0] - 3.6, .11, 3.2], [-29, .11, 6.5], [-37, .11, 3.5], [-41, .11, -3], [-46, .11, -2.5], [-47, .13, 3], [-43, .15, 4], [-42.4, .12, -2], [-50, .11, -9], [-60, .11, -8], [-68, .11, -14], [-70, .11, -23], [-75.5, .13, -24], [-76, .13, -18.5], [-71.5, .15, -18], [-73, .11, -28], [-82, .11, -34.5], [ROCK[0] + 3.7, .5, ROCK[1] + 1.4], [ROCK[0] + 3.3, 2.2, ROCK[1] + 1.1], [ROCK[0] + 3.0, 3.2, ROCK[1] + .8]]; return l; })();

PREFABS.vdFlame = b => D.flame(b);

// nobody may build here and no tree grows, but the grass goes on below the table; it is worn away where something stands and where people walk
function meadow(s, c) {
  const bare = (x, z, r, low) => c.plots.push([...s.at(x, z), r, low]), [lx, lz] = G.LEG; s.free(0, 0, 44, 0); bare(0, 0, 50, .42);
  for (const x of [1, -1]) for (const z of [1, -1]) bare(x * lx, z * lz, 2.6); for (const [x, z] of [[-9.6, -32.6], [9.6, -32.6], [-10, -10.4], [10, -10.4]]) bare(x, z, 2.2); bare((ST.x[0] + ST.x[3]) / 2, 20, 5.4); bare(-14, 22, 3); bare(...BALL, 2.6); for (const [x, z] of SLIP) bare(x, z, 4.6);
}

export function build(c) {
  const s = c.more.breakfast = new Spot(c, ...AT.breakfast), fire = c.more.fire = { value: 1 };
  meadow(s, c); s.free(ROCK[0], ROCK[1], 8, 9); s.free(PILLOW[0], PILLOW[1], 12, 14); for (let i = 0; i < THREAD.length; i++) s.free(THREAD[i][0], THREAD[i][2], 3, 4); s.free(RULE.x, 56, 11, 13); s.free(2, 84, 7, 9);
  s.path([[ST.x[3] + 1.2, 20.9], [-8, 27], [-2, 44], [0, 66], [2, 84], [14, 112], [40, 150]], 1.8); s.path([[2, 84], [-1, 70], [RULE.x + 2, 63.5]], 1.4);
  // ---- drawn. Every part has its own middle o. m: with the giant's stuff, else as everything else
  const part = o => new Spot(c, ...s.pos(...o), s.yaw), home = (o, f) => (b, R) => set(b, -o[0], -o[1], -o[2], 0, 0, 0, 1, () => f(b, R)); // set, not at: the giant's things read their own corners back
  const look = (o, x = {}) => macro({ ...x, fire, flame: F.sub(FLAME, o) });
  // f(b, R, n) draws it as fine as n; r: how far it reaches, near by up to split, then up to wide, then from far away
  const piece = (o, r, seed, l, split, wide, x) => part(o).draw(steps(seed, l.map(f => home(o, (b, R) => f(b, R, 2)))), home(o, b => { const R = rng(seed); for (const f of l) f(b, R, 0); }), r, { mid: home(o, b => { const R = rng(seed); for (const f of l) f(b, R, 1); }), split, wide, ...(x ? { skin: look(o, x) } : {}) });
  const there = (k, f) => (b, R, n) => { const [x, z, a = 0] = ON[k]; set(b, x, T, z, a, 0, 0, 1, () => f(b, R, n)); }, M = {};
  piece([0, 16, 0], 36, 2101, [(b, R, n) => G.table(b, n)], 62, 420, M);
  const [bx, bz] = ON.bowl, feet = [[bx, bz, 0, 2.6], [...ON.plate, 0, 3.7], [...ON.candle.slice(0, 2), 0, 2.4], [...ON.jug.slice(0, 2), 0, 2.0], [...ON.honey.slice(0, 2), 0, 2.4], [...ON.egg, 0, 1.3], [ON.board[0], ON.board[1], 4.9, 4.2], [ON.cheese[0] - 7, ON.cheese[1], 3.2, 2.7], [ON.paper[0], ON.paper[1], 2, 4.2], [ON.bread[0] + 1.4, ON.bread[1], 6.6, .5], [bx, bz + D.stairAt(2.5), 0, 1.6], [RULE.x, 14.3, 0, .9]];
  piece([0, T, 0], 38, 2103, [(b, R, n) => G.cloth(b, n)], 50, 420, { feet, stains: [[-8.6, 9.6, 2.45, 1], [bx + 4.6, bz + 4.4, .42, 0], [bx + 5.3, bz + 3.4, .2, 0], [7.4, -2.4, .5, 0]] });
  piece([0, 28, -23], 30, 2105, [(b, R, n) => G.chair(b, R, n)], 60, 420, M);
  piece([bx, T, bz + 3], 13, 2107, [there('bowl', D.bowl), there('bowl', D.sugar), there('spoon', (b, R, n) => D.spoon(b, n))], 40, 240, M);
  piece([0, T, -8.4], 13, 2109, [there('plate', D.plateful), there('knife', (b, R, n) => D.knife(b, n)), there('fork', (b, R, n) => D.fork(b, n)), there('egg', D.egg)], 32, 240, M);
  piece([18, T, -4], 14, 2111, [there('board', (b, R, n) => { D.board(b, n); set(b, 0, D.PLANK.h, 0, 0, 0, 0, 1, () => D.loaf(b, R, n)); }), there('bread', (b, R, n) => D.breadKnife(b, n))], 42, 240, M);
  piece([-20, T, -9], 11, 2113, [there('cheese', D.cheese)], 40, 240, M); piece([-23.6, T, 5.4], 7, 2115, [there('honey', D.honey)], 36, 260, M);
  piece([-1.6, T + 5, 5], 10, 2117, [there('candle', D.candle)], 40, 260, M); piece([10.4, T + 9, 9.4], 14, 2119, [there('jug', posy)], 25, 260, M);
  piece([19.5, T, 7.4], 9, 2121, [there('paper', (b, R, n) => { D.paper(b, n); set(b, -3.1, D.bend(0, 0) + .02, .9, .5, 0, 0, 1, () => D.specs(b, n)); })], 36, 200, M);
  piece([RULE.x, 15, 36], 34, 2123, [(b, R, n) => G.rule(b, n)], 40, 320, M); piece([PILLOW[0], 0, PILLOW[1]], 11, 2125, [(b, R, n) => set(b, PILLOW[0], 0, PILLOW[1], .35, 0, 0, 1, () => G.pillow(b, R, n))], 45, 260, M);
  piece([4, 0, -6], 22, 2127, [(b, R, n) => { for (const [i, [x, z, a]] of SLIP.entries()) set(b, x, 0, z, a, 0, 0, 1, () => G.slipper(b, R, n, i ? -1 : 1)); }, (b, R, n) => set(b, BALL[0], 0, BALL[1], 0, 0, 0, 1, () => G.yarn(b, R, n))], 45, 200, M);
  piece([ROCK[0], 2, ROCK[1]], 9, 2129, [(b, R, n) => set(b, ROCK[0], 2.75, ROCK[1], .3, 0, 0, 1, () => G.hat(b, R, n))], 45, 260, M);
  { const o = [-55, 0, -14], l = curve(THREAD, 7); part(o).draw(home(o, b => { D.M.wool(b, 0xb3241f, 2); tube(b, l, .1, 7, 0); }), home(o, b => { D.M.wool(b, 0xb3241f, 2); tube(b, THREAD, .12, 3, 0); }), 52, { split: 90, skin: look(o) }); }
  // what people have built and brought
  piece([(ST.x[0] + ST.x[3]) / 2, 16, 20], 22, 2131, [stair], 38, 170); piece([ROCK[0], 0, ROCK[1]], 9, 2133, [rock], 45, 220);
  part([-21, T, 10]).draw(steps(2135, [home([-21, T, 10], camp)]), null, 7, { split: 75, gone: 1 }); part([1, T, -4]).draw(steps(2137, [home([1, T, -4], climbers)]), null, 9, { split: 75, gone: 1 }); part([18, T, -7]).draw(steps(2139, [home([18, T, -7], bakers)]), null, 8, { split: 70, gone: 1 });
  { const [x, z] = ON.cheese, o = [x - 7, T, z]; const room = n => home(o, (b, R) => P.inside(b, .74, () => put(b, x, T, z, 0, () => parlour(b, R, n)))); part(o).draw(steps(2141, [room(1)]), null, 6, { mid: b => room(0)(b, rng(1)), split: 18, wide: 150, gone: 1 }); }
  { const o = [SLIP[0][0], 0, SLIP[0][1] - 3]; part(o).draw(steps(2143, FAMILY.map(f => home(o, f))), null, 7, { split: 30, gone: 1 }); }
  piece([6, 0, 5], 13, 2149, [(b, R, n) => G.fallen(b, R, n)], 34, 130, M);
  { const o = [2.5, 0, 3.5], hens = [[1.35, 0, 3.5, 1.4, 1, 0], [3.9, 0, 5.2, -2.5, 1, 1], [2.3, 0, 5.4, 2.8, 1, 2], [4.2, 0, 2.0, -1.0, 0, 3], [2.2, 1.0, 3.3, .5, 0, 1]], C = [[0x9a4a24, 0x5a2a18], [0xe8dfd0, 0xb8a890], [0x3a3230, 0x201c1c], [0xb87a3c, 0x7a4a22]];
    part(o).draw(steps(2151, hens.map(([x, y, z, a, peck, k]) => home(o, b => A.placed(b, x, y, z, a, 1.15, () => A.hen(b, { peck, c: C[k] }))))), null, 5, { split: 30, gone: 1 }); }
  // goats have found the way up; one of them is on the cheese
  { const o = [-12, T, 2], herd = [[ON.cheese[0] - 5.2, D.WEDGE.h, ON.cheese[1] + .2, .6, 0], [bx + 3.6, 0, bz + 9.6, -2.2, 0], [bx + 5.2, 0, bz + 11, 2.6, 1]]; part(o).draw(steps(2145, herd.map(([x, y, z, a, kid]) => home(o, b => A.placed(b, x, T + y, z, a, kid ? .62 : 1.05, () => A.goat(b, { kid }))))), null, 22, { split: 42, gone: 1 }); }
  // the balcony in the heart of the chair's back
  { const [y, z] = HEART, o = [0, y, z]; part(o).draw(steps(2147, [home(o, (b, R) => { boards(b, [-1.25, y, z + 1.5], [2.5, 0, 0], [0, 0, -2.2], .22, .05, R, { pen: () => P.larch(b, vary(0xc4a87e, R, .16)) }); P.larch(b, 0xa8926f); for (const e of [1, -1]) { beam(b, [e * .95, y - .1, z + 1.45], [e * .95, y - .1, z - .7], .08, .12, .01); beam(b, [e * .95, y - .12, z + 1.2], [e * .8, y - 1.5, z + .55], .07, .09, .01); beam(b, [e * 1.2, y, z + 1.45], [e * 1.2, y + (e > 0 ? 2.15 : 1), z + 1.45], .07, .07, .01); F.rope(b, F.sag([e * 1.2, y + .92, z + 1.45], [e * 2.15, y + 1.3, z + .68], .12, 8), .02, { pen: () => P.wool(b, 0xd8cdb4) }); P.iron(b); hoop(b, e * 2.15, y + 1.3, z + .68, .05, .012, 14, 5, 0); }
      F.rope(b, F.sag([-1.2, y + .92, z + 1.45], [1.2, y + .92, z + 1.45], .14, 10), .02, { pen: () => P.wool(b, 0xd8cdb4) }); Q.put(b, 0, y, z + .05, 0, () => Q.bench(b, 1.5, R)); put(b, .98, y + 2.0, z + 1.45, 0, () => Q.lantern(b, { k: 1.2 })); P.iron(b); tube(b, curve([[1.18, y + 1.8, z + 1.45], [1.14, y + 2.02, z + 1.45], [.98, y + 2.04, z + 1.45]], 4), .012, 5); })]), null, 4, { split: 80, gone: 1 }); s.lamp(.98, y + 1.7, z + 1.5, .6, 9); s.box(0, z + .4, 2.5, 2.2, y - .15, y); s.box(0, z + .05, 1.5, .4, y, y + .46); }
  notice(s, 'table', ST.x[3] + 2.7, 0, 22.6, .35, 1.5, { h: 1.55 }); notice(s, 'measure', RULE.x + 2.6, 0, 60.4, .5, 1.3, { h: 1.5, seed: 8 });
  const [px, pz, pa] = ON.paper; s.sign('tomorrow', px, T + D.bend(0, 0) + .02, pz, pa, 10.6, { tilt: PI / 2, far: 260 }); solids(s); lights(s);
  // people, and firs that show how large all of this is
  for (const [x, y, z, a, k] of [[-8, 0, 25.4, PI, 'look'], [3.4, 0, 74, PI, 'look'], [5.0, 0, 74.6, PI + .3, 'phone'], [-13.9, T, 14.6, PI, 'look'], [ON.board[0] + 3.0, T + D.PLANK.h, ON.board[1] + 3.6, PI, 'point'], [2.2, T, 1.4, -2.3, 'look'], [RULE.x + 1.8, 0, 58.6, -1.2, 'phone']]) s.body(x, y, z, a, k); s.body(ON.honey[0] + 1.0, T + .02, ON.honey[1] + 8.2, .2 + PI, 'sit', 'sit');
  for (const [x, z, k, q] of [[56, 30, 'fir', 1.1], [62, 22, 'fir', .9], [59, 41, 'fir', .8], [-52, 40, 'fir', 1.0], [-58, 33, 'pine', .9], [-61, 46, 'fir', 1.15], [52, -44, 'fir', 1.1], [60, -38, 'fir', .85], [-40, -52, 'fir', 1.0], [-34, -58, 'pine', 1.0], [30, 96, 'fir', .9], [-24, 92, 'fir', 1.05], [-30, 85, 'young', 1]]) s.tree(x, z, k, q); for (const [x, z] of [[53, 27], [-49, 44], [-28, 89], [26, 93], [-88, -45], [57, -40]]) s.bush(x, z, 'bush', .9);
}
// ---- what one can stand on
function solids(s) {
  const V = (r, x, z, n = 8) => Array.from({ length: n }, (_, i) => [x + cos((i + .5) / n * TAU) * r, z + sin((i + .5) / n * TAU) * r]), [lx, lz] = G.LEG;
  s.box(0, 0, 2 * X, 2 * Z, T - 1.25, T); for (const x of [1, -1]) for (const z of [1, -1]) s.disc(x * lx, z * lz, 1.65, -1, T - 1.2, 8); for (const e of [1, -1]) { s.box(0, e * lz, 2 * lx - 3, 1.1, T - 6.1, T - 1.2); s.box(e * lx, 0, 1.1, 2 * lz - 3, T - 6.1, T - 1.2); }
  // the chair: seat, cushion, legs, and the back in bands round its heart
  s.solid([[-9.6, -12.2], [9.6, -12.2], [7.6, -31.8], [-7.6, -31.8]], 16.4, 18); s.disc(0, -21.4, 7.2, 18, 19.8, 10); for (const [x, z, u, w] of [[-7.2, -28.2, -9.9, -33.6], [7.2, -28.2, 9.9, -33.6], [-7.9, -15.2, -10.2, -9.8], [7.9, -15.2, 10.2, -9.8]]) for (let i = 0; i < 3; i++) { const t = (i + .5) / 3; s.disc(lerp(u, x, t), lerp(w, z, t), 1.5, i ? i * 5.5 : -1, (i + 1) * 5.5, 7); }
  const zb = y => -31.2 - (y - 18) * .17; for (const [y0, y1, a, e] of [[17.2, 22, 0, 4.4], [22, 26, 0, 7.4], [26, 30.4, 0, 6.6], [30.4, 32.6, 0, 7.4], [32.6, 35.4, 3.0, 8.7], [35.4, 38.0, 3.3, 8.8], [38.0, 40.2, 0, 7.0], [40.2, 42.3, 0, 3.4]]) for (const m of a ? [1, -1] : [0]) s.box(m * (a + e) / 2, zb((y0 + y1) / 2), a ? e - a : 2 * e, 1.7, y0, y1);
  // the dishes
  const at = (k, x, z) => { const q = on(k, x, 0, z); return [q[0], q[2]]; }, d = (k, r, y0, y1, n = 10, x = 0, z = 0) => s.disc(...at(k, x, z), r, T + y0, T + y1, n), ring = (k, r0, r1, y0, y1, n = 14) => s.curve(...at(k, 0, 0), r0, r1, 0, TAU, T + y0, T + y1, n);
  for (const [r, a, e] of [[2.5, 0, .55], [3.1, .55, 1], [3.95, 1, 1.95], [4.4, 1.95, 3.1], [4.55, 3.1, D.COCOA]]) d('bowl', r, a, e, 12); ring('bowl', 4.42, 4.82, D.COCOA, D.RIM);
  const [bx, bz] = ON.bowl; for (let i = 0; i <= D.STEPS; i++) s.box(bx, bz + D.stairAt(i), 2.42, D.CUBE, T, T + min(i + 1, D.STEPS) * D.CUBE); s.box(bx, bz + (D.BOARD.z0 + D.BOARD.z1) / 2, 1.5, D.BOARD.z1 - D.BOARD.z0 - .1, T + D.STEPS * D.CUBE, T + D.BOARD.y);
  d('plate', 4.4, 0, .5, 12); ring('plate', 4.4, 6.2, .1, .9); d('plate', D.CAKE_R + .05, .5, D.STACK, 14); s.box(ON.plate[0], ON.plate[1], 2.8, 2.1, T + D.STACK, T + D.STACK + D.BUTTER, .5);
  for (const [r, a, e] of [[1.3, 0, .4], [.9, .4, 1.3], [1.85, 1.3, 4.6], [1.6, 4.6, 5.4], [1.1, 5.4, 6.2], [.7, 6.2, 7.6]]) d('egg', r, a, e, 9); d('honey', 2.52, 0, 4.4, 12); d('honey', 2.2, 4.4, 5.4, 12); d('candle', 3.0, 0, .5, 12); d('candle', 1.45, .5, 1.65, 9); d('candle', 1.1, 1.65, 10.9, 9); s.box(...at('candle', 4.1, 0), .5, .5, T, T + 2.2);
  for (const [r, a, e] of [[2.1, 0, .6], [2.6, .6, 4.6], [2.1, 4.6, 5.8], [1.6, 5.8, JUG]]) d('jug', r, a, e, 10); const pl = (k, x, z, w, l, y0, y1, a = 0) => { const [u, v] = at(k, x, z); s.box(u, v, w, l, T + y0, T + y1, (ON[k][2] ?? 0) + a); }; pl('board', 0, 0, 2 * D.PLANK.x, 2 * D.PLANK.z, 0, D.PLANK.h);
  // the loaf, in slices as wide as it is there
  for (let i = 0; i < 6; i++) { const t0 = i / 6 * D.CUT, t1 = (i + 1) / 6 * D.CUT, x = t => lerp(-D.SPAN, D.SPAN, t), w = max(.02, 1 - abs(t0 + t1 - 1) ** 3.2) ** .5; pl('board', (x(t0) + x(t1)) / 2, 0, x(t1) - x(t0), 5.4 * w, D.PLANK.h, D.PLANK.h + 1.9 * w); pl('board', (x(t0) + x(t1)) / 2, 0, x(t1) - x(t0), 3.4 * w, D.PLANK.h + 1.9 * w, D.PLANK.h + 3.3 * w); }
  { const x = lerp(-D.SPAN, D.SPAN, D.CUT); pl('board', x + 3.6, .5, 4, 3.3, D.PLANK.h, D.PLANK.h + .5, .3); pl('board', x + 1.3, .1, 1.2, 4.6, D.PLANK.h, D.PLANK.h + 2.4); } pl('bread', 4.5, 0, 9, .9, 0, .2); pl('bread', -2.5, 0, 5.4, 1.0, 0, .45); pl('paper', 0, 0, 2 * D.PAPER.w, 2 * D.PAPER.d, 0, D.bend(0, 0)); s.box(...ON.knife, .8, 9, T, T + .28); s.box(...ON.fork, .8, 9, T, T + .3);
  // the cheese: walls of the parlour, its door open, a roof to stand on
  const [cx, cz] = ON.cheese, { a, r, h } = D.WEDGE, p = (x, z) => [cx + x, cz + z], { x0, x1 } = NEST, e = q => q * sin(a), k = cos(a), out = x => -x * Math.sqrt(1 - k * k) / k;
  s.solid([p(0, 0), p(x1, out(x1)), p(x1, -out(x1))], T, T + h); s.solid([p(x0, out(x0)), p(-r * k, e(r)), p(-r, 0), p(-r * k, -e(r)), p(x0, -out(x0))], T, T + h); s.solid([p(x0, out(x0)), p(x1, out(x1)), p(x1, -out(x1)), p(x0, -out(x0))], T + NEST.h, T + h); s.solid([p(x0, -out(x0)), p(x1, -out(x1)), p(x1, -nest(x1)), p(x0, -nest(x0))], T, T + NEST.h);
  { const l = GATE - .57, m = GATE + .57; s.solid([p(x0, nest(x0)), p(l - SKEW, nest(l - SKEW)), p(l, out(l)), p(x0, out(x0))], T, T + NEST.h); s.solid([p(m - SKEW, nest(m - SKEW)), p(x1, nest(x1)), p(x1, out(x1)), p(m, out(m))], T, T + NEST.h); } s.box(cx + x0 + 1, cz - 1.5, 2, 1.3, T, T + .45); s.box(cx - 5.75, cz - .85, 1.1, 1, T, T + .5); s.disc(cx - 7.2, cz + .55, .5, T, T + .88, 7);
  // the rule: one part on the table, the others as slopes to walk on, the last in the grass
  const n = 24, l = i => MEASURE(i / n); s.box(RULE.x, (RULE.z0 + RULE.edge) / 2, 1.3, RULE.edge - RULE.z0, T, T + .36); for (let i = 1; i < n; i++) { const u = l(i), v = l(i + 1); if (abs(u[1] - v[1]) < .02) s.box(u[0], (u[2] + v[2]) / 2, 1.3, v[2] - u[2], v[1] - .3, v[1] - .02); else s.ramp(u[0], u[2], u[1] - .02, v[0], v[2], v[1] - .02, 1.3, v[1] - .5); }
  // the stair
  { const { x: [q0, q1, q2, q3], z: [z0, z1, z2], up, n: N } = ST; for (let i = 0; i < N; i++) { const o = i % 2 === 0, z = o ? (z1 + z2) / 2 : (z0 + z1) / 2, y = i * up, u = o ? q2 : q1, v = o ? q1 : q2, w = o ? z2 : z0; s.ramp(u, z, y + .1, v, z, y + up + .02, 1.3, y - .25); const L = o ? q0 : q2; s.box(L + .75, (z0 + z2) / 2, 1.56, z2 - z0 + .1, y + up - .16, y + up); s.box(o ? q0 - .04 : q3 + .04, (z0 + z2) / 2, .1, z2 - z0, y + up, y + up + 1.05); for (const g of i < N - 1 ? [z0, z2] : [z2]) s.box(L + .75, g, 1.5, .1, y + up, y + up + 1.05); for (let j = 0; j < 4; j++) { const f = (j + .5) / 4; s.box(lerp(u, v, f), w, 2.06, .08, y + up * j / 4, y + up * (j + 1) / 4 + 1.0); } } s.box((q2 + q3) / 2, (z0 + 16.3) / 2, 1.4, z0 - 16.3, T - .1, T + .1); s.roof((q2 + q3) / 2, (z0 + z2) / 2, q3 - q2, z2 - z0, 32.75, 1.1, .5, 'x'); }
  { const { pencil: [x, z, a], cherries: [u, w], crumbs } = G.FALLEN; s.box(x, z, .3, 6.8, 0, .3, a); s.disc(u, w, .42, 0, .85, 7); s.disc(u + .92, w + .34, .42, 0, .85, 7); for (const [p, q, r] of crumbs.slice(0, 3)) s.disc(p, q, r * .9, 0, r * 1.25, 7); }
  // below: slippers, the ball, the cushion on the meadow, the rock
  for (const [x, z, g] of SLIP) { const c = cos(g), q = sin(g); s.box(x + 1.6 * q, z + 1.6 * c, 3.9, 7.2, 0, 2.0, g); s.box(x - 5.2 * q, z - 5.2 * c, 3, .5, 0, 2.0, g); s.box(x, z, 3.2, 10, 0, .5, g); } s.disc(...BALL, 2.4, 0, 1, 9); s.disc(...BALL, 3.1, 1, 5, 10); s.disc(...BALL, 1.9, 5, 6.2, 9);
  s.box(...PILLOW, 12.4, 12.4, 0, 1.9, .35); s.box(...PILLOW, 9.4, 9.4, 1.9, G.PILLOW.top - .15, .35); for (const [q, y0, y1] of [[3.5, 0, 2], [3.1, 2, 3.4], [2.7, 3.4, 5], [1.9, 5, 6.6]]) s.disc(...ROCK, q, y0, y1, 9);
}
function lights(s) {
  const { x, z, up, n } = ST; for (let i = 0; i < n; i++) s.lamp((i % 2 ? x[3] + .5 : x[0] - .5), (i + 1) * up + 1.9, z[1], .6, 10);
  const [hx, hz] = ON.honey; for (const a of [.3, 2.4, 4.5]) s.lamp(hx + cos(a) * 3.1, T + 2.4, hz + sin(a) * 3.1, .7, 12); s.lamp(hx + 1.2, T + 1.2, hz + 7.2, .5, 8); s.lamp(ON.cheese[0] - 7.1, T + 1.6, ON.cheese[1] + .3, .5, 7); s.lamp(ON.cheese[0] - 6.4, T + 1.9, ON.cheese[1] + 4.4, .45, 7); s.lamp(SLIP[0][0] + .6, 1.8, SLIP[0][1] - 6.2, .5, 8); s.lamp(PILLOW[0], 4.6, PILLOW[1], .7, 13); s.lamp(ROCK[0] + 4.6, 2.4, ROCK[1] + 2.4, .6, 11); s.lamp(RULE.x + 1.6, 2.6, 60, .6, 10); s.lamp(ST.x[3] + 2.7, 2.6, 23.4, .6, 9); s.lamp(4, 6, 0, .8, 14); s.lamp(-10, 6, 4, .8, 14);
}

// ---- alive: the flame, the steam, and whoever blows the candle out
export function live(g) {
  const s = new Spot({ land: g.col.land }, ...AT.breakfast), at = v => { const [x, y, z] = s.pos(...v); return { x, y, z }; }, f = at([FLAME[0] + .16, FLAME[1], FLAME[2]]), flame = g.world.thing('vdFlame', f.x, f.y, f.z, s.yaw, 2), bowl = at([ON.bowl[0], T + D.COCOA + .3, ON.bowl[1]]), wick = { x: f.x, y: f.y + .4, z: f.z }, fire = g.city.more.fire, { R } = g; flame.keep = 1;
  let t = 0, out = 0, k = 1, lean = 0, steam = 0, smoke = 0, wet = 0;
  return {
    run: { knockegg: () => { // three knocks, a pause, and two come back
      const p = { x: g.S.p.x, y: g.S.feet + 1.2, z: g.S.p.z }, l = [[.1, 300, 1], [.36, 300, 1], [.62, 300, 1], [2.1, 210, .8], [2.5, 210, .8]]; let u = 0;
      return { update(dt) { u += dt; while (l.length && u > l[0][0]) { const [, f, v] = l.shift(); g.audio.note('drum', f, .16, { at: p, ref: 9, v }); if (l.length === 2) g.S.cam && (g.cam.kick = 1); if (!l.length) g.doings.say('The egg', 'It knocked back. I would let it finish what it is doing in there.', '', 5200); } return u > 3; }, stop() {} };
    }, blowcandle: () => { // breathes in, blows, and it is dark for a while. It lights itself again
      const p = { x: g.S.p.x, y: g.S.feet + 1.5, z: g.S.p.z }, d = F.nrm([wick.x - p.x, wick.y - p.y, wick.z - p.z]), l = hypot(wick.x - p.x, wick.y - p.y, wick.z - p.z); let u = 0, puff = 0; g.audio.play('whoosh', { v: .5, r: .5 });
      return { update(dt) { u += dt; if (u > .9 && u < 2.3) { if (!puff) g.audio.play('whoosh', { v: 1, r: 1.5 }); if ((puff -= dt) < 0) { puff = .035; const v = 13 + R() * 4; g.fx.add(KIND.DUST, p.x + d[0] * .4, p.y, p.z + d[2] * .4, d[0] * v + (R() - .5), d[1] * v + (R() - .5), d[2] * v + (R() - .5), .10, l / v, [.8, .85, .9], .14, { gr: 1.6, dr: .1 }); } } if (u > 1.3 && !out) lean = min(1, lean + dt * 1.6); if (u > 2.1 && !out) { out = 17; g.audio.play('steam', { v: .6, r: 1.7 }); g.doings.say('The candle', 'That took one breath. It will light itself again. Nobody has ever seen the matches.', '', 5200); } return u > 3; }, stop() {} };
    } },
    update(dt) {
      const c = g.P.camera.position, d = hypot(c.x - f.x, c.y - f.y, c.z - f.z), dark = max(0, 1 - g.fx.lum); t += dt; if (d > 9000) { flame.s = 0; return; }
      if (out > 0 && (out -= dt) <= 0) { out = 0; g.audio.play('whoosh', { at: f, ref: 14, v: .8, r: .6 }); for (let i = 0; i < 14; i++) { const a = R() * TAU; g.fx.add(KIND.SPARK, wick.x, wick.y, wick.z, cos(a) * 2, 1.5 + R() * 2, sin(a) * 2, .05, .7, [2.4, 1.5, .5], 1, { g: 3 }); } }
      k += ((out ? 0 : 1 - .45 * lean) - k) * min(1, dt * (out ? 16 : 3)); if (!out) lean = max(0, lean - dt * .8); fire.value = k * (.92 + .08 * sin(t * 9.1) * sin(t * 5.3));
      const w = sin(t * 7.3) * .04 + sin(t * 3.1) * .05; flame.s = d < 900 && k > .03 ? 2.15 * k * (1 + .05 * sin(t * 11) * sin(t * 4.7)) : 0; flame.pitch = -lean * .9 + w; flame.roll = sin(t * 5.7) * .05;
      if (k > .05) { const e = .55 + .45 * dark; g.fx.glow({ x: f.x, y: f.y + .9, z: f.z }, [1.3 * e * k, .68 * e * k, .21 * e * k], 1.4 + d * .003, .03); if (dark > .1) g.fx.glow({ x: f.x, y: f.y + 1, z: f.z }, [.5 * k * dark, .22 * k * dark, .06 * k * dark], 4.5 + d * .006, .03); if (d < 190) g.fx.light({ x: f.x, y: f.y + 1.6, z: f.z }, [24 * fire.value, 12.5 * fire.value, 4 * fire.value], 36); }
      if (out > 9 && d < 200 && (smoke -= dt) < 0) { smoke = .06; const I = .3 + g.fx.lum * .5; g.fx.add(KIND.DUST, wick.x, wick.y - .2, wick.z, sin(t * 2.2) * .35 + .3, 1.9, cos(t * 1.7) * .3, .16, 5, [.64 * I, .66 * I, .7 * I], .26, { gr: .34, dr: .12 }); }
      if (d < 260 && (steam -= dt) < 0) { steam = g.P.lean ? .3 : .13; const a = R() * TAU, r = 3.6 * Math.sqrt(R()), I = .35 + g.fx.lum * .75; g.fx.add(KIND.DUST, bowl.x + cos(a) * r, bowl.y, bowl.z + sin(a) * r, .25 + .2 * sin(t * .7), 1.1 + R() * .6, .2 * cos(t * .5), .5, 5.5, [I, I * .99, I * .97], .055, { gr: .45, dr: .1 }); }
      // whoever jumps into cocoa throws up cocoa
      const q = g.doings.cur; if (q?.o.id !== 'cocoadive') wet = 0; else if (q.out && !wet) { wet = 1; for (const w of g.doings.wash) w.tint = 0xa07048; for (let i = 0; i < 150; i++) { const a = R() * TAU, h = R(), v = .6 + R() * 3.4; g.fx.add(KIND.DROP, q.x + cos(a) * .4, bowl.y, q.z + sin(a) * .4, cos(a) * v, 2.5 + 5.5 * h, sin(a) * v, .02 + R() ** 3 * .07, 1.4, [.16, .07, .03], 1, { g: 13, dr: .3 }); } }
    },
    dispose() { g.world.unthing(flame); }
  };
}
