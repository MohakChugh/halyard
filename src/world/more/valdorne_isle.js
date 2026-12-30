// The carousel on the island in the eastern lake: eight kinds of carved animals, each of them twice, under a striped roof on a round house of stone.
// It turns by day and by night and plays a waltz of its own. Who turns it? There is a small door at the back.
import { atan2 } from '../../core/exact.js';
import { rng } from '../../core/util.js';
import { Spot, steps } from './valdorne_kit.js';
import { AT } from './valdorne_at.js';
import * as F from './valdorne_fine.js';
import * as P from './valdorne_pens.js';
import * as Q from './valdorne_parts.js';
import { ball, disc, holed, hoop, tube, turned } from './valdorne_shapes.js';
import { guide } from './valdorne_guide.js';
import { boulder } from './valdorne_blob.js';
import { cat, runner } from './valdorne_animals.js';
import { RIDERS, SEAT, rider } from './valdorne_riders.js';
const { TAU, beam, bev, block, boards, clamp, cos, curve, hypot, lerp, noise, sin, skin, smooth, vary } = F, { put } = Q, { PI } = Math;
const CREAM = 0xf3e6cb, RED = 0xb4302a, TEAL = 0x2b6e6a, GOLD = 0xecb347, BLUE = 0x2f5f94;

// ---- where everything is. FLOOR: the terrace, TOP: the boards that turn, ROOM: the floor of the engine room below them
export const FLOOR = 2.8, TOP = FLOOR + .22, ROOM = -.5, SPIN = TAU / 15;
const R0 = 6.7, R1 = 10.2, EAVES = 4.75, FOOT = -.95, STEPS = 23, RUN = .3, Z0 = 10.05, Z1 = Z0 + STEPS * RUN, DOOR = .8;
// the animals: [kind, how far from the middle, at which angle, where in its up and down it starts]; two sledges stand between those outside
const RIDE = [];
for (let i = 0; i < 10; i++) if (i % 5) RIDE.push([RIDERS[(i - 1 - (i > 5 ? 1 : 0)) % 8], 5.5, i / 10 * TAU, i * 2.4]);
for (let i = 0; i < 8; i++) RIDE.push([RIDERS[(i * 3 + 4) % 8], 3.55, (i + .5) / 8 * TAU, i * 2.1 + 1]);
const lift = (i, t) => .27 + .2 * sin(t * 1.9 + RIDE[i][3]);
// the way from the landing stage up to the stairs
const WAY = [[0, 17.8], [-6, 20.5], [-18, 25], [-32, 29.5], [-46, 33.5], [-60, 39], [-71, 43.3], [-77.6, 45.8]], STAGE = [-77.2, 45.7, -89.2, 51.2], WATER = -8;

// ---- shapes
// part of a wall round the middle from angle a0 to a1 (0 is +x, a quarter turn is +z), along a profile [[radius, height], ...] from below upwards: round along the wall, sharp at every edge of the profile. in: seen from inside
const band = (b, a0, a1, n, pr, inside) => {
  for (let j = 0; j + 1 < pr.length; j++) skin(b, n, 1, (u, v) => { const a = inside ? lerp(a0, a1, u) : lerp(a1, a0, u), r = lerp(pr[j][0], pr[j + 1][0], v); return [cos(a) * r, lerp(pr[j][1], pr[j + 1][1], v), sin(a) * r]; });
};
// a place on a circle of radius r at angle a, its front looks outwards
const out = (b, a, r, y, f) => put(b, cos(a) * r, y, sin(a) * r, atan2(cos(a), sin(a)), f);
// a flat round patch of paint in the plane z, looking to +z
const patch = (b, x, y, z, rx, ry = rx, n = 14, a0 = 0, a1 = TAU) => skin(b, n, 1, (u, v) => { const a = lerp(a1, a0, u); return [x + cos(a) * rx * v, y + sin(a) * ry * v, z]; });
const bulb = (b, p, r = .034, t = 0xffdc9a) => { P.glow(b, t, 1); ball(b, p, r, 6, 3); };
const angles = (n, f, o = 0) => { for (let i = 0; i < n; i++) f((i + o) / n * TAU, i); };

// ---- what turns
// one of the sixteen boards round the edge of the roof: a mountain in a golden ring, scrolls beside it, bulbs along the top. Its foot is at y = 0, it looks to +z
function board(b, i, fine) {
  const w = 2.86, n = fine ? 12 : 4, top = u => .60 + .30 * sin(u * PI) ** 1.5 + (fine ? .035 * Math.abs(sin(u * PI * 3)) : 0), low = u => -.10 - .10 * Math.abs(sin(u * PI * 4)), X = u => (u - .5) * w;
  P.enamel(b, i % 2 ? CREAM : 0xead9b4); skin(b, n * (fine ? 2 : 1), 1, (u, v) => [X(u), lerp(low(u), top(u), v), .03]); P.enamel(b, RED); skin(b, n, 1, (u, v) => [X(1 - u), lerp(low(u), top(1 - u), v), -.03]);
  if (!fine) { b.s(GOLD, .3, .72); patch(b, 0, .36, .034, .66, .335, 12); b.box(-w / 2, .0, .03, w / 2, .05, .06, 'z'); return; }
  P.enamel(b, GOLD); skin(b, n, 1, (u, v) => [X(u), top(u) + lerp(-.02, .02, v), lerp(.055, .02, v)]); skin(b, n, 1, (u, v) => [X(u), lerp(-.03, .03, v) + .02, .045]);
  // the frame of the picture; the picture itself is put up by live()
  b.s(GOLD, .3, .72); patch(b, 0, .36, .036, .66, .335, 26); tube(b, Array.from({ length: 29 }, (_, k) => { const a = k / 28 * TAU; return [cos(a) * .625, .36 + sin(a) * .305, .046]; }), .026, 7, 0);
  // scrolls of gold and roses in the corners
  for (const s of [1, -1]) { b.s(GOLD, .32, .72); tube(b, Array.from({ length: 13 }, (_, k) => { const t = k / 12, a = s > 0 ? PI + t * 7.2 : -t * 7.2, r = .15 * (1 - t * .72); return [s * .93 + cos(a) * r, .26 + sin(a) * r, .04]; }), .012, 5); P.enamel(b, i % 2 ? 0xc8382e : TEAL); patch(b, s * .93, .26, .05, .045, .045, 9); P.enamel(b, i % 2 ? TEAL : 0xc8382e); for (const k of [0, 1, 2]) patch(b, s * (1.14 + k * .075), .30 - k * .085, .035, .034, .034, 8); }
  for (let k = 0; k < 7; k++) { const u = (k + .5) / 7; bulb(b, [X(u), top(u) - .055, .066]); }
}
// a sledge with a bench in it, for whoever is afraid of the snail
function sleigh(b, R) {
  const side = [[-.86, .52], [-.70, .24], [-.2, .16], [.45, .16], [.86, .34], [1.04, .66], [.96, .84]];
  for (const s of [1, -1]) {
    P.enamel(b, s > 0 ? RED : TEAL); const low = curve(side.map(([z, y]) => [s * .46, y, z]), 3), n = low.length - 1, top = t => .62 + .36 * smooth(.30, 0, t) + .30 * smooth(.72, 1, t) - .06 * sin(t * PI);
    for (const e of [1, -1]) skin(b, n, 2, (u, v) => { const k = Math.round((e > 0 ? 1 - u : u) * n), p = low[k]; return [p[0] + e * .022, lerp(p[1], Math.max(p[1] + .02, top(k / n)), v), p[2]]; });
    b.s(GOLD, .3, .72); tube(b, low.map((p, k) => [p[0], Math.max(p[1] + .02, top(k / n)), p[2]]), .028, 6); tube(b, low, .024, 6); hoop(b, s * .46, .84, 1.0, .10, .026, 12, 6, PI / 2);
    P.enamel(b, CREAM); for (const [z, y] of [[-.35, .44], [.1, .40], [.5, .44]]) for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; skin(b, 6, 1, (u, v) => { const q = -u * TAU * s; return [s * .487, y + sin(a) * .055 + sin(q) * .036 * v, z + cos(a) * .055 - cos(q) * .036 * v]; }); }
    P.dark(b); beam(b, [s * .40, .03, -.95], [s * .40, .03, .95], .05, .06, .01); for (const z of [-.55, .55]) beam(b, [s * .40, .05, z], [s * .43, .24, z], .05, .05, .01, { skip: 'zZ' });
  }
  boards(b, [-.44, .20, .8], [.88, 0, 0], [0, 0, -1.55], .15, .03, R, { pen: () => P.planed(b, vary(0xb08a58, R, .1)) });
  P.leather(b, 0x7d2a24); block(b, [0, .47, -.42], [.42, 0, 0], [0, .055, 0], [0, 0, .24], .035); block(b, [0, .74, -.72], [.42, 0, 0], [0, .24, -.06], [0, .015, .05], .035); P.planed(b, 0xa87c50); bev(b, -.42, .22, -.64, .42, .42, -.2, .01, 'yY');
}
// the drum in the middle: eight mirrors in golden frames between small columns, below them painted panels, on one side the pipes of the organ
function drum(b, fine) {
  const r = 1.5, h = 4.45, w = 2 * r * Math.sqrt(2) * .29289 / .92388 * 1.3066;
  P.enamel(b, CREAM); turned(b, [[1.62, 0], [1.62, .16], [1.52, .2]], fine ? 32 : 8); angles(8, (a, i) => out(b, a, 1.36, 0, () => {
    const W = .52, organ = i === 2; P.enamel(b, i % 2 ? TEAL : RED); b.quad([-W - .05, .2, .02], [W + .05, .2, .02], [W + .05, h, .02], [-W - .05, h, .02], undefined, [0, 0, 1]); if (!fine) { P.mirror(b); b.quad([-.4, 1.2, .04], [.4, 1.2, .04], [.4, 3.3, .04], [-.4, 3.3, .04], undefined, [0, 0, 1]); return; }
    P.enamel(b, CREAM); bev(b, -W, .28, .0, W, 1.02, .055, .015, 'z'); P.enamel(b, i % 2 ? RED : TEAL); bev(b, -W + .07, .35, .03, W - .07, .95, .065, .01, 'z'); P.enamel(b, GOLD); patch(b, 0, .65, .069, .2, .2, 16); P.enamel(b, CREAM); for (let k = 0; k < 8; k++) patch(b, cos(k / 8 * TAU) * .11, .65 + sin(k / 8 * TAU) * .11, .072, .05, .05, 7); P.enamel(b, 0xc8382e); patch(b, 0, .65, .075, .055, .055, 9);
    if (organ) { // pipes, the longest in the middle
      for (let k = 0; k < 9; k++) { const x = (k - 4) * .108, l = 1.75 - Math.abs(k - 4) * .2; b.s(0xd9b25a, .24, 1); turned(b, [[.012, 1.2], [.042, 1.36], [.042, 1.36 + l]], 9, x, .09); b.s(0x17120e, .8); b.quad([x - .022, 1.40, .134], [x + .022, 1.40, .134], [x + .018, 1.47, .134], [x - .018, 1.47, .134], undefined, [0, 0, 1]); } P.enamel(b, CREAM); bev(b, -W, 1.08, 0, W, 1.2, .16, .02, 'z');
    } else { P.mirror(b); b.quad([-.4, 1.2, .035], [.4, 1.2, .035], [.4, 2.95, .035], [-.4, 2.95, .035], undefined, [0, 0, 1]); skin(b, 10, 1, (u, v) => { const a = lerp(PI, 0, u); return [cos(a) * .4, 2.95 + sin(a) * .4 * v, .035]; }); b.s(GOLD, .3, .72); tube(b, [[-.42, 1.18, .05], ...Array.from({ length: 13 }, (_, k) => { const a = PI - k / 12 * PI; return [cos(a) * .42, 2.95 + sin(a) * .42, .05]; }), [.42, 1.18, .05], [-.42, 1.18, .05]], .035, 6); ball(b, [0, 3.44, .07], [.09, .12, .05], 8, 6); }
    P.enamel(b, CREAM); bev(b, -W, 3.62, .0, W, 4.15, .06, .02, 'z'); b.s(GOLD, .3, .72); for (const s of [1, -1]) tube(b, Array.from({ length: 11 }, (_, k) => { const t = k / 10, a = s > 0 ? PI + t * 6.6 : -t * 6.6, q = .14 * (1 - t * .7); return [s * .22 + cos(a) * q, 3.88 + sin(a) * q, .07]; }), .013, 5);
  }));
  if (fine) angles(8, a => out(b, a, 1.53, 0, () => { b.s(GOLD, .32, .72); turned(b, [[.075, .2], [.075, .28], [.05, .32]], 8); P.enamel(b, CREAM); turned(b, [[.046, .32], [.052, 1.6], [.044, 3.5]], 8); b.s(GOLD, .32, .72); turned(b, [[.045, 3.5], [.075, 3.6], [.09, 3.66]], 8); bulb(b, [0, 1.95, .075], .04); }), .5);
  P.enamel(b, CREAM); turned(b, [[1.50, 4.12], [1.62, 4.2], [1.62, 4.3], [1.78, 4.42], [1.78, 4.5]], fine ? 32 : 8);
}
// everything of it: the boards of the floor, the drum, the ribs with their bulbs, the roof
export function carousel(b, { fine = 1 } = {}) {
  const R = rng(515), n = fine ? 64 : 24;
  angles(fine ? 40 : 12, (a, i) => { const N = fine ? 40 : 12, e = a + TAU / N, p = (q, t) => [cos(t) * q, .22, sin(t) * q]; if (fine) P.planed(b, vary(i % 2 ? 0xc09a68 : 0xa98252, R, .1), { wear: .8 }); else b.s(i % 2 ? 0xb89868 : 0xa68a5c, .7); b.quad(p(1.4, a), p(1.4, e), p(R0 - .13, e), p(R0 - .13, a), [0, 0, .9, 5], [0, 1, 0]); });
  b.s(GOLD, .3, .72); band(b, 0, TAU, n, [[R0 - .02, .06], [R0, .2], [R0 - .03, .235], [R0 - .15, .225]]); P.enamel(b, RED); band(b, 0, TAU, n, [[R0 - .06, -.12], [R0 - .06, .06]]); if (fine) { b.s(GOLD, .32, .72); band(b, 0, TAU, 48, [[4.62, .228], [4.54, .228]]); }
  drum(b, fine);
  if (fine) for (const s of [0, 1]) put(b, sin(s * PI) * 5.35, .22, cos(s * PI) * 5.35, s * PI + PI / 2, () => sleigh(b, R));
  // sixteen ribs from the drum to the edge, painted, with a row of bulbs below each
  angles(16, (a, i) => { const p = (r, y) => [sin(a) * r, y, cos(a) * r]; P.enamel(b, i % 2 ? CREAM : 0xe4cfa2); if (!fine) { b.bar(p(1.6, 4.5), p(7.1, EAVES), .1); return; } beam(b, p(1.7, 4.42), p(7.1, EAVES - .02), .085, .17, .015); for (let k = 0; k < 7; k++) { const t = (k + .6) / 7.2, q = p(lerp(1.8, 7.05, t), lerp(4.42, EAVES - .02, t) - .115); bulb(b, q); } });
  // the roof: twenty four stripes of canvas that hang a little between the ribs
  const N = 24, m = fine ? 7 : 3, k = fine ? 2 : 1; skin(b, N * k, m, (u, v) => { const a = -u * TAU, q = 1 - v, r = .42 + 6.68 * q, y = EAVES + .14 + 3.35 * (1 - q) ** 1.32 - (fine ? .06 * Math.abs(sin(a * N / 2)) * sin(v * PI) : 0); return [cos(a) * r, y, sin(a) * r]; }, { pen: (u, v, i) => P.canvas(b, (i / k | 0) % 2 ? RED : CREAM) });
  if (fine) { skin(b, 96, 1, (u, v) => { const a = -u * TAU; return [cos(a) * 7.08, EAVES + .1 - (1 - v) * (.22 + .10 * Math.abs(sin(a * 24))), sin(a) * 7.08]; }, { pen: (u, v, i) => P.canvas(b, (i >> 1) % 2 ? CREAM : RED) }); b.s(GOLD, .4, .72); for (let i = 0; i < N; i++) tube(b, Array.from({ length: 5 }, (_, j) => { const v = j / 4, a = i / N * TAU, r = .42 + 6.68 * (1 - v); return [cos(a) * r, EAVES + .16 + 3.35 * v ** 1.32, sin(a) * r]; }), .014, 4, 0); }
  angles(16, (a, i) => out(b, a, 7.3 * cos(PI / 16) + .02, EAVES - .12, () => board(b, i, fine)), .5); if (fine) angles(16, a => out(b, a, 7.36, EAVES - .2, () => { b.s(GOLD, .32, .72); turned(b, [[.05, -.16], [.085, -.06], [.05, 0], [.055, .62], [.085, .68], [.05, .76], [.01, .86]], 8); P.jar(b, 0xffe2a8); ball(b, [0, .93, 0], .075, 8, 6); }));
  // on top a golden ball, and a marmot of tin that shows where the wind comes from
  b.s(GOLD, .26, .72); turned(b, [[.5, EAVES + 3.38], [.46, EAVES + 3.55], [.2, EAVES + 3.68], [.1, EAVES + 3.78], [.1, EAVES + 3.86], [.26, EAVES + 4.0], [.3, EAVES + 4.16], [.24, EAVES + 4.33], [.06, EAVES + 4.46], [.02, EAVES + 5.7]], fine ? 16 : 6);
  if (fine) { const T = [[-.62, .30], [-.50, .22], [-.34, .20], [-.36, .06], [-.22, .0], [-.12, .02], [-.16, .14], [.12, .12], [.16, .0], [.34, -.02], [.36, .04], [.28, .14], [.44, .24], [.60, .28], [.68, .36], [.62, .46], [.46, .52], [.38, .60], [.32, .52], [.1, .46], [-.2, .44], [-.42, .36], [-.60, .40]], y = EAVES + 5.05; for (const s of [1, -1]) { const o = b.v([0, y + .3, s * .012], [0, 0, s]); T.forEach(([u, v]) => b.v([u, y + v, s * .012], [0, 0, s])); for (let i = 0; i < T.length; i++) { const a = o + 1 + i, c = o + 1 + (i + 1) % T.length; s > 0 ? b.I.push(o, a, c) : b.I.push(o, c, a); } } }
}
// the twisted pole an animal is carried by; it runs through a sleeve in the rib and into the floor
const pole = (b, fine) => { b.s(0xf0c05e, .24, .72); if (!fine) return void b.cyl([0, -.3, 0], [0, 4.05, 0], .035, .035, 5); const n = 34; skin(b, 8, n, (u, v) => { const y = lerp(-.3, 4.05, v), a = -u * TAU, r = .032 + .008 * cos(3 * a + y * 13); return [cos(a) * r, y, sin(a) * r]; }); };
export const mount = (k, g) => b => { rider(b, k, g); pole(b, g < 1.6); };
export const carouselFar = b => { carousel(b, { fine: 0 }); RIDE.forEach(([k, r, a], i) => put(b, sin(a) * r, .22 + lift(i, 0), cos(a) * r, a + PI / 2, () => { rider(b, k, 4.2); pole(b, 0); })); };
// from the other side of the lake: a striped hat over something colourful
export const carouselTiny = b => {
  P.enamel(b, CREAM); turned(b, [[6.7, 0], [6.7, .2], [.1, .22]], 16); b.s(RED, .5); turned(b, [[1.5, .2], [1.5, 4.5]], 8); const c = [0xa8794e, 0xf0e2cc, 0x8a5530, 0xc79a62, 0xd0581f, 0xf8f5ec, 0x71823c, 0xc8452e];
  RIDE.forEach(([k, r, a]) => put(b, sin(a) * r, 1.0, cos(a) * r, a + PI / 2, () => { b.s(c[RIDERS.indexOf(k)], .5); b.cb(0, .3, 0, .4, .5, 1.2); b.cb(0, .7, .6, .25, .4, .35); b.s(GOLD, .3, .72); b.cb(0, 1.6, 0, .06, 3.8, .06); }));
  skin(b, 24, 2, (u, v) => { const a = -u * TAU, r = .4 + 6.95 * (1 - v); return [cos(a) * r, EAVES + .14 + 3.35 * v ** 1.32, sin(a) * r]; }, { pen: (u, v, i) => P.canvas(b, i % 2 ? RED : CREAM) }); P.enamel(b, CREAM); turned(b, [[7.3, EAVES - .2], [7.3, EAVES + .6]], 16); P.glow(b, 0xffdc9a, 1); turned(b, [[7.34, EAVES + .5], [7.34, EAVES + .62]], 16);
};

// ---- the house below it
// from angle to angle, leaving out the stairs in front and the door at the back
const FRONT = TAU / 4, BACK = -TAU / 4, GAP = .19, SLIT = .10;
function house(b, R) {
  P.masonry(b, 0xb7ad9c, { moss: .35 }); const foot = [[R1 + .36, -3.4], [R1 + .36, -.34], [R1 + .26, -.22], [R1, -.18]], side = [[R1, -.18], [R1, FLOOR - .52]];
  for (const [a, c] of [[BACK + SLIT, FRONT], [FRONT, TAU + BACK - SLIT]]) { P.masonry(b, 0xb7ad9c, { moss: .35 }); band(b, a, c, 36, foot); P.plaster(b, 0xead9b0, { wear: .7 }); band(b, a, c, 36, side); }
  P.dressed(b, 0xcfc4ae); band(b, 0, TAU, 72, [[R1, FLOOR - .56], [R1 + .08, FLOOR - .5], [R1 + .08, FLOOR - .4], [R1 + .2, FLOOR - .26], [R1 + .2, FLOOR - .08], [R1 + .15, FLOOR], [R1 - .5, FLOOR]]);
  // flat columns, and between them round windows with a painted wreath
  angles(16, a => { if (Math.abs(a - FRONT) < .2 || Math.abs(a - TAU - BACK) < .2) return; out(b, a, R1, 0, () => { P.dressed(b, 0xd6cbb4); bev(b, -.26, -.2, -.06, .26, .14, .15, .015, 'zy'); bev(b, -.2, .14, -.06, .2, FLOOR - .76, .1, .012, 'zyY'); bev(b, -.27, FLOOR - .76, -.06, .27, FLOOR - .56, .15, .018, 'z'); }); });
  angles(16, (a, i) => { const e = Math.min(Math.abs(a - FRONT), Math.abs(a - TAU - BACK)); if (e < .25) return; out(b, a, R1 - .015, 1.06, () => {
    P.enamel(b, i % 2 ? 0x9c4a34 : 0x4f7d78); skin(b, 24, 1, (u, v) => { const t = -u * TAU, r = lerp(.56, .62, v); return [cos(t) * r, sin(t) * r, .035]; }); for (let k = 0; k < 12; k++) { const t = k / 12 * TAU; P.enamel(b, k % 3 ? 0x5d8248 : i % 2 ? 0xc8452e : 0xd9a53a); patch(b, cos(t) * .59, sin(t) * .59, .038, k % 3 ? .05 : .065, k % 3 ? .03 : .065, 7); }
    P.dressed(b, 0xcfc4ae); hoop(b, 0, 0, .03, .43, .06, 20, 6, 0); b.s(0xffcf8a, .1, 0, P.M.window, 0, 1); patch(b, 0, 0, .025, .4, .4, 18); P.painted(b, 0x6b4a30); bev(b, -.4, -.02, .03, .4, .02, .06, .006, 'z'); bev(b, -.02, -.4, .03, .02, .4, .06, .006, 'z');
  }); }, .5);
}
// the terrace: small stones in rings, a pale line between them, the railing with its turned posts, lamps on the corners of the stairs
function terrace(b) {
  b.scan('cobble', 0xc9bda6, { wear: .2, size: .8 }); band(b, 0, TAU, 72, [[9.72, FLOOR + .006], [8.4, FLOOR + .008]]); band(b, 0, TAU, 72, [[8.2, FLOOR + .008], [R0 + .02, FLOOR + .006]]); P.dressed(b, 0xddd2bd); band(b, 0, TAU, 72, [[8.4, FLOOR + .01], [8.2, FLOOR + .01]]); P.iron(b); band(b, 0, TAU, 72, [[R0 + .04, FLOOR + .02], [R0 - .1, FLOOR + .02], [R0 - .1, FLOOR - .1]]);
}
const RAIL = 9.83, POSTS = Array.from({ length: 15 }, (_, i) => lerp(FRONT + GAP, FRONT + TAU - GAP, i / 14));
function railing(b) {
  const a0 = POSTS[0], a1 = POSTS[14]; P.enamel(b, CREAM); band(b, a0, a1, 70, [[RAIL + .1, FLOOR + .02], [RAIL + .1, FLOOR + .1], [RAIL - .1, FLOOR + .1], [RAIL - .1, FLOOR + .02]]); band(b, a0, a1, 70, [[RAIL + .06, FLOOR + .84], [RAIL + .13, FLOOR + .88], [RAIL + .13, FLOOR + .95], [RAIL, FLOOR + .98], [RAIL - .13, FLOOR + .95], [RAIL - .13, FLOOR + .88], [RAIL - .06, FLOOR + .84]]); band(b, a0, a1, 70, [[RAIL - .06, FLOOR + .845], [RAIL + .06, FLOOR + .845]]);
  for (let i = 0; i < 14; i++) for (let k = 1; k < 10; k++) { const a = lerp(POSTS[i], POSTS[i + 1], k / 10); P.enamel(b, k % 5 ? 0xf6ecd6 : 0xefe0c0); turned(b, [[.034, FLOOR + .1], [.062, FLOOR + .24], [.03, FLOOR + .46], [.03, FLOOR + .56], [.05, FLOOR + .70], [.034, FLOOR + .84]], 6, cos(a) * RAIL, sin(a) * RAIL); }
  POSTS.forEach((a, i) => out(b, a, RAIL, FLOOR, () => { P.enamel(b, CREAM); bev(b, -.13, 0, -.13, .13, 1.02, .13, .015, 'y'); P.enamel(b, i % 2 ? RED : TEAL); for (const s of [1, -1]) bev(b, -.07, .22, s > 0 ? .12 : -.138, .07, .82, s > 0 ? .138 : -.12, .006); P.enamel(b, CREAM); bev(b, -.17, 1.02, -.17, .17, 1.08, .17, .015); if (i && i < 14) { b.s(GOLD, .3, .72); turned(b, [[.05, 1.08], [.03, 1.12], [.085, 1.2], [.085, 1.25], [.01, 1.34]], 10); } }));
}
// a post with a lantern of brass and milk glass
function lampPost(b, h) { b.s(GOLD, .3, .72); turned(b, [[.1, 0], [.1, .05], [.045, .12], [.035, h], [.09, h + .06], [.1, h + .1]], 10); P.jar(b, 0xffe2ae); turned(b, [[.09, h + .1], [.15, h + .24], [.13, h + .4], [.05, h + .47]], 10); b.s(GOLD, .3, .72); turned(b, [[.11, h + .43], [.05, h + .5], [.02, h + .6], [.001, h + .62]], 10); }
function stairs(b, R) {
  const rise = (FLOOR - FOOT) / STEPS; for (let i = 0; i < STEPS; i++) { P.dressed(b, vary(0xcabfa9, R, .06), { wear: .8 }); const y = FOOT + (i + 1) * rise, z = Z1 - i * RUN; bev(b, -1.7, y - .36, z - RUN - .06, 1.7, y, z, .018, 'z'); }
  for (const s of [1, -1]) {
    P.masonry(b, 0xb7ad9c, { moss: .3 }); const X = s * 1.92, k = (FLOOR - FOOT) / (Z1 - Z0), q = (z, o) => FLOOR + .12 - (z - Z0) * k + o; for (const e of [1, -1]) { const x = X + e * .2, l = [[x, -3.4, Z0 - .4], [x, -3.4, Z1 + .1], [x, q(Z1 + .1, 0), Z1 + .1], [x, q(Z0, 0), Z0], [x, q(Z0, 0), Z0 - .4]]; const o = b.v(l[0], [e, 0, 0], 0, 0); for (let i = 1; i < 5; i++) b.v(l[i], [e, 0, 0], l[i][2], l[i][1]); for (let i = 1; i < 4; i++) e < 0 ? b.I.push(o, o + i, o + i + 1) : b.I.push(o, o + i + 1, o + i); }
    P.dressed(b, 0xd6cbb4); beam(b, [X, q(Z0 - .1, .05), Z0 - .1], [X, q(Z1 + .1, .05), Z1 + .1], .52, .12, .02); bev(b, X - .32, FOOT - 1.8, Z1 - .05, X + .32, FOOT + .72, Z1 + .6, .025, 'y'); bev(b, X - .38, FOOT + .72, Z1 - .11, X + .38, FOOT + .84, Z1 + .66, .02);
    put(b, X, FOOT + .84, Z1 + .27, 0, () => lampPost(b, 1.35)); put(b, cos(FRONT - s * GAP) * RAIL, FLOOR + 1.08, sin(FRONT - s * GAP) * RAIL, 0, () => lampPost(b, .95));
    // a rail of iron to hold on to, with a curl at its end
    P.iron(b, 0x26292c); const l = curve([[s * 1.55, FLOOR + .9, Z0 - .15], [s * 1.55, FLOOR + .9, Z0 + .05], [s * 1.55, FOOT + 1.0, Z1 - .1], [s * 1.55, FOOT + .95, Z1 + .1], [s * 1.55, FOOT + .8, Z1 + .16]], 5); tube(b, l, .02, 7); for (let i = 0; i < 6; i++) { const z = lerp(Z0 + .15, Z1 - .15, i / 5), y = FOOT + Math.ceil((Z1 - z) / RUN) * rise; b.cyl([s * 1.55, y - .02, z], [s * 1.55, lerp(FLOOR + .9, FOOT + 1.0, (z - Z0) / (Z1 - Z0)), z], .013, .013, 6, 0); }
  }
}

// ---- the room of the engine. A wheel to run in turns an axle, the axle turns the great wheel, and that one turns everything above it
const AXLE = [0, ROOM + 1.14], WHEEL = [2.62, 3.5], BIG = 1.55;
function room(b, R) {
  P.masonry(b, 0xa59c8c); band(b, BACK + .13, BACK + TAU - .13, 60, [[6.2, ROOM - .05], [6.2, FLOOR - .26]], 1); b.scan('granite', 0xb9b0a2, { wear: .8, size: 1.2 }); disc(b, 0, ROOM, 0, 6.3, 40);
  // the ceiling: boards on sixteen beams
  P.larch(b, 0x8f7658); disc(b, 0, FLOOR - .28, 0, 6.3, 32, -1); angles(16, a => { P.dark(b, 0x6d5540); beam(b, [cos(a) * .7, FLOOR - .37, sin(a) * .7], [cos(a) * 6.25, FLOOR - .37, sin(a) * 6.25], .15, .2, .015, { skip: 'zZ' }); });
  // the way in
  P.masonry(b, 0xb0a695, { moss: .2 }); const h = ROOM + 1.5; for (const s of [1, -1]) { const q = [[s * DOOR, ROOM - 1.4, -6.1], [s * DOOR, ROOM - 1.4, -R1 - .1], [s * DOOR, h, -R1 - .1], [s * DOOR, h, -6.1]]; if (s > 0) q.reverse(); b.quad(...q); } skin(b, 10, 1, (u, v) => { const a = lerp(PI, 0, u); return [cos(a) * DOOR, h + sin(a) * DOOR, lerp(-6.1, -R1 - .1, v)]; });
  b.scan('granite', 0xb0a798, { wear: 1, size: 1.1 }); b.quad([-DOOR, ROOM + .004, -6.0], [DOOR, ROOM + .004, -6.0], [DOOR, ROOM + .004, -R1 - .35], [-DOOR, ROOM + .004, -R1 - .35]);
  // stands for the axle
  for (const x of [1.95, 4.15]) { P.dark(b, 0x5f4a38); for (const s of [1, -1]) beam(b, [x, ROOM, s * .62], [x, AXLE[1] + .02, s * .07], .13, .13, .012, { up: [1, 0, 0] }); bev(b, x - .12, AXLE[1] - .12, -.17, x + .12, AXLE[1] + .13, .17, .015); beam(b, [x, ROOM + .4, -.44], [x, ROOM + .4, .44], .09, .1, .01); P.iron(b); for (const z of [.13, -.13]) F.bolt(b, [x, AXLE[1] + .13, z], [0, 1, 0], .02); }
}
// at the wall of the room, y above its floor, looking to the middle
const wall = (b, a, y, f, r = 6.12) => put(b, cos(a) * r, ROOM + y, sin(a) * r, atan2(-cos(a), -sin(a)), f);
// a tin of paint with its colour on the outside and a brush in it
function tin(b, x, y, z, c, brush) {
  P.steel(b, 0xb4b9bd); turned(b, [[.056, y], [.056, y + .11], [.05, y + .115]], 12, x, z); P.enamel(b, c); turned(b, [[.0572, y + .02], [.0572, y + .085]], 12, x, z);
  P.glaze(b, c); disc(b, x, y + .102, z, .05, 12); if (brush) { P.planed(b, 0xb98a5a); b.cyl([x + .02, y + .09, z], [x + .075, y + .27, z - .05], .006, .005, 5); }
}
// the workshop: a bench with tins of paint, and a hare on its pole that nobody has painted yet
function workshop(b, R) {
  put(b, -3.9, ROOM, 3.55, PI * .76, () => {
    Q.table(b, 2.3, .8, R, { h: .86, col: 0x9a7348 }); [[.55, .2, 0xc8382e, 1], [.75, .05, GOLD], [.92, .24, 0x2f6ea6, 1], [.98, -.1, 0x3f7a3a], [.62, -.2, 0xf4ead0, 1]].forEach(([x, z, c, k]) => tin(b, x, .862, z, c, k));
    // the head of a goose with half a beak, a mallet, chisels in a row, shavings
    put(b, -.55, .87, .05, .5, () => { P.planed(b, 0xdcbd8c); tube(b, [[0, .02, -.12], [0, .12, -.08], [0, .26, -.03], [0, .33, .04]], t => lerp(.075, .055, t), 12); ball(b, [0, .345, .06], [.058, .056, .075], 12, 8); P.enamel(b, 0xe89a2c); tube(b, [[0, .335, .12], [0, .328, .20]], t => lerp(.03, .012, t), 8); });
    P.larch(b, 0xb08a5a); b.cyl([-.1, .9, .22], [.12, .9, .26], .014, .016, 7); b.cyl([.10, .862, .255], [.10, .97, .255], .045, .045, 12); for (let i = 0; i < 5; i++) { P.steel(b); beam(b, [-.95 + i * .06, .872, -.05], [-.95 + i * .06, .872, .10], .014 + i * .003, .005, .001); P.planed(b, 0xa86a3a); b.cyl([-.95 + i * .06, .875, .10], [-.95 + i * .06, .875, .20], .012, .014, 7); }
    for (let i = 0; i < 34; i++) { P.planed(b, vary(0xe2c697, R, .06)); const x = (R() - .7) * 1.7, z = (R() - .4) * 1.3, y = Math.abs(x) < 1.1 && Math.abs(z) < .36 ? .868 : .008, a = R() * 6; skin(b, 5, 1, (u, v) => { const q = u * 5, r = .025 * (1 - u * .4); return [x + cos(a) * v * .03 + cos(q + a) * r, y + .026 + sin(q) * r, z + sin(a) * v * .03 + sin(q + a) * .006]; }, { both: 1 }); }
    put(b, .1, 1.62, -.36, 0, () => { Q.shelf(b, 1.9, R); [[-.8, 0x7a4ea0], [-.62, 0xe0a02c], [-.44, 0xd8607a], [-.26, 0x2b6e6a], [.35, 0xf4ead0], [.55, 0xb4302a], [.75, 0x3f6fc0]].forEach(([x, c]) => tin(b, x, 0, .11, c)); put(b, .08, 0, .11, .6, () => Q.lamp(b, .8)); });
  });
  put(b, -2.75, ROOM, 1.35, 2.5, () => {
    P.cloth(b, 0xe9e2d2); skin(b, 8, 8, (u, v) => { const x = (u - .5) * 1.7, z = (.5 - v) * 1.9; return [x + .08 * sin(z * 5), .006 + .012 * noise(x * 3, z * 3, 1), z + .06 * sin(x * 6)]; }); for (let i = 0; i < 26; i++) { P.glaze(b, [0xc8382e, GOLD, 0x2f6ea6, 0xf4ead0, 0x3f7a3a][i % 5]); disc(b, (R() - .5) * 1.4, .021, (R() - .5) * 1.5, .012 + .03 * R() ** 2, 9); }
    P.dark(b); for (const [x, z] of [[.42, 0], [0, .42]]) beam(b, [-x, .06, -z], [x, .06, z], .1, .1, .012); const s = b.s; b.s = () => s.call(b, vary(0xdcbd8c, R, .03), .82, 0, P.M.bark); put(b, 0, .42, 0, 0, () => rider(b, 'hare', 1.9)); b.s = s; P.steel(b, 0xb4b9bd); b.cyl([0, .08, 0], [0, 2.05, 0], .024, .024, 10);
  });
}
// a bed in a crate, slippers, a stool with a mug and a carrot; the clock with its cards; food for a week
function quarters(b, R) {
  put(b, -4.6, ROOM + .004, .1, 0, () => Q.rug(b, .85, [0xb4302a, 0xe6d9be, 0x2f5f94], R));
  put(b, -5.2, ROOM, -.9, PI / 2, () => { Q.crate(b, 1.1, .62, .34, R, {}); skin(b, 10, 6, (u, v) => [(u - .5) * 1.0, .30 + .10 * sin(u * PI) * sin(v * PI) + .02 * noise(u * 9, v * 7, 3), lerp(.26, -.26, v)], { pen: (u, v, i) => P.wool(b, i % 3 ? 0xb4302a : 0xf0e2c4) }); P.cloth(b, 0xf4efe4); ball(b, [-.36, .42, 0], [.13, .06, .2], 12, 7); for (const s of [1, -1]) { P.wool(b, 0x3f6f9a); ball(b, [.2 + s * .08, .035, .48], [.045, .035, .085], 9, 6); } });
  put(b, -5.35, ROOM, .65, PI / 2, () => { Q.stool(b, R); Q.mug(b, .02, .452, 0, 0x2f6ea6); P.enamel(b, 0xd8762a); turned(b, [[.018, .455], [.02, .5], [.004, .62]], 7, -.08, .03); });
  wall(b, BACK + .46, 1.15, () => {
    P.planed(b, 0x7a5a3c); bev(b, -.2, 0, 0, .2, .56, .14, .015, 'z'); P.enamel(b, 0xf6f0e0); patch(b, 0, .38, .144, .13, .13, 20); b.s(GOLD, .3, .72); hoop(b, 0, .38, .145, .135, .014, 20, 6, 0); b.s(0x1a1a1a, .5); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; beam(b, [cos(a) * .10, .38 + sin(a) * .10, .147], [cos(a) * .118, .38 + sin(a) * .118, .147], .008, .003, .001, { up: [0, 0, 1] }); }
    beam(b, [0, .38, .15], [0, .465, .15], .012, .004, .001, { up: [0, 0, 1] }); beam(b, [0, .38, .154], [.055, .35, .154], .014, .004, .001, { up: [0, 0, 1] }); P.iron(b); bev(b, -.1, .1, .14, .1, .14, .16, .004, 'z'); for (let i = 0; i < 6; i++) { P.cloth(b, i ? 0xf1ead8 : 0xf3cf6a); bev(b, .3 + (i % 3) * .11, .28 - (i / 3 | 0) * .2, .012, .39 + (i % 3) * .11, .44 - (i / 3 | 0) * .2, .016, .002, 'z'); }
  });
  put(b, 4.4, ROOM, -2.6, .4, () => { Q.barrel(b, .3, .62, R, { lid: 0 }); for (let i = 0; i < 16; i++) { const a = R() * TAU, r = R() * .2; P.enamel(b, vary(0xe07a24, R, .1)); const x = cos(a) * r, z = sin(a) * r; tube(b, [[x, .52, z], [x + (R() - .5) * .1, .66, z], [x + (R() - .5) * .16, .74, z + (R() - .5) * .1]], t => lerp(.012, .03, t), 7); F.tuft(b, x, .74, z, R, { n: 5, h: .16, r: .03, col: 0x5a8a34 }); } });
  for (const [x, z, k] of [[5.1, -1.75, 1.1], [5.35, -2.3, 1], [4.95, -3.35, 1.15]]) put(b, x, ROOM, z, k * 7, () => Q.sack(b, R, { k })); put(b, 3.3, ROOM, -4.75, .6, () => { Q.crate(b, .95, .7, .6, R, {}); put(b, .05, .6, 0, .2, () => Q.crate(b, .8, .6, .5, R, {})); put(b, -.02, 1.1, .02, -.3, () => Q.lamp(b, 1)); });
  // what one wears to work: a waistcoat and a cap, on hooks far down
  wall(b, PI + .5, .95, () => { P.planed(b, 0xa87c50); bev(b, -.4, .0, 0, .4, .08, .03, .006, 'z'); for (const x of [-.25, 0, .25]) { P.iron(b); tube(b, [[x, .05, .03], [x, .03, .075], [x, .06, .09]], .007, 6); } put(b, -.25, .02, .05, 0, () => Q.coat(b, R, 0x2b6e6a, .55)); P.wool(b, 0xb4302a); ball(b, [.25, .05, .11], [.075, .045, .06], 10, 6); }, 6.17);
}
const LIGHTS = [[1.2, -4.2], [-2.9, 1.9], [3.4, 3.6]]; // where the lanterns hang
// posts and rails along the wall, a rack with spare parts, boards, lanterns, small flags from beam to beam
function fittings(b, R) {
  const at = (i, r, y) => { const a = (i + .5) / 12 * TAU; return [cos(a) * r, y, sin(a) * r]; }, rack = .56;
  for (let i = 0; i < 12; i++) { const [x, , z] = at(i, 1, 0); P.dark(b, vary(0x6d5540, R, .1)); beam(b, at(i, 6.1, ROOM), at(i, 6.1, FLOOR - .45), .17, .17, .018, { up: [x, 0, z] }); beam(b, at(i, 5.98, FLOOR - 1.05), at(i, 5.35, FLOOR - .46), .12, .12, .012, { up: [x, 1, z] }); if (i === 8 || i === 2) continue; P.larch(b, vary(0x9a7f5e, R, .12)); beam(b, at(i, 6.03, ROOM + 1.3), at(i + 1, 6.03, ROOM + 1.3), .032, .15, .006); }
  wall(b, rack, 0, () => {
    P.larch(b, 0x9a7f5e); for (const x of [-.95, .95]) for (const z of [.04, .5]) beam(b, [x, 0, z], [x, 1.9, z], .06, .06, .008, { up: [0, 0, 1] }); for (const y of [.28, .84, 1.4, 1.88]) boards(b, [-.98, y, .52], [1.96, 0, 0], [0, 0, -.5], .16, .028, R, { pen: () => P.planed(b, vary(0xb0905e, R, .1)) });
    // cog wheels, legs in all sizes, jars of glass eyes, a drum of rope, a spare horn, folded canvas
    for (let k = 0; k < 4; k++) { const r = .20 - k * .03, x = -.7 + k * .42; b.s(k % 2 ? 0xb98a3e : 0x7a7f84, .4, 1); hoop(b, x, .30 + r, .28, r * .82, .022, 20, 6, 0); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; block(b, [x + cos(a) * r, .30 + r + sin(a) * r, .28], [cos(a) * .018, sin(a) * .018, 0], [-sin(a) * .013, cos(a) * .013, 0], [0, 0, .02], .003); } for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.bar([x, .30 + r, .28], [x + cos(a) * r * .8, .30 + r + sin(a) * r * .8, .28], .016); } }
    for (let k = 0; k < 9; k++) { P.planed(b, vary(0xdcbd8c, R, .08)); const x = -.8 + k * .11, h = .26 + .1 * R(); tube(b, [[x, .86, .3], [x + .02, .86 + h * .45, .26], [x - .01, .86 + h, .30]], t => lerp(.018, .036, t), 7); P.dark(b); ball(b, [x, .872, .31], [.024, .015, .032], 7, 5); } for (let k = 0; k < 3; k++) { const x = .35 + k * .2; P.jar(b, [0x9fc4d8, 0xd8c08a, 0xa8d09a][k]); b.s([0xbfd4dc, 0xd8c79a, 0xb8d0b0][k], .1, .2); turned(b, [[.06, .86], [.065, .87], [.065, 1.02], [.05, 1.05]], 12, x, .28); P.brass(b); turned(b, [[.053, 1.05], [.053, 1.075], [.001, 1.076]], 12, x, .28); }
    P.larch(b, 0xa8895e); b.cyl([-.75, 1.62, .1], [-.75, 1.62, .46], .05, .05, 9); b.s(0xc9ae7c, .9); for (let k = 0; k < 8; k++) hoop(b, -.75, 1.62, .13 + k * .042, .16, .021, 16, 6, 0); for (let k = 0; k < 4; k++) { P.canvas(b, [RED, CREAM, TEAL, CREAM][k]); bev(b, -.35 + .02 * k, 1.42 + k * .06, .08, .25 - .015 * k, 1.475 + k * .06, .46, .02); } put(b, .62, 1.42, .28, 0, () => { P.planed(b, 0xc79a4a); tube(b, Array.from({ length: 9 }, (_, i) => { const a = i / 8 * 2.4; return [.14 * cos(a) - .05, .03 + .30 * sin(a * .6), .02]; }), t => lerp(.035, .010, t), 8); });
  }, 6.05);
  for (let i = 0; i < 5; i++) { P.planed(b, vary(0xb99660, R, .12)); const a = PI * .31 + i * .045; beam(b, [cos(a) * 5.6, ROOM, sin(a) * 5.6], [cos(a) * 6.0, ROOM + 1.7 + R() * .4, sin(a) * 6.0], .16, .028, .005, { up: [cos(a), 0, sin(a)] }); }
  for (const [x, z] of LIGHTS) { P.iron(b); b.cyl([x, FLOOR - .47, z], [x, FLOOR - .78, z], .006, .006, 5, 0); put(b, x, FLOOR - .76, z, .3, () => Q.lantern(b)); }
  for (const [p, q] of [[[-4.6, 2.9], [1.0, 5.2]], [[-4.9, -2.4], [-1.2, 2.9]], [[1.2, 3.4], [5.2, .6]]]) { const l = F.sag([p[0], FLOOR - .5, p[1]], [q[0], FLOOR - .5, q[1]], .34, 26); b.s(0xcabd9f, .9); F.rope(b, l, .005); l.forEach((o, i) => { if (!i || i > 25 || i % 2) return; const e = l[i + 1] ?? o, d = F.nrm(F.sub(e, o)), w = .085; P.canvas(b, [RED, 0xf2c638, TEAL, CREAM, BLUE][i / 2 % 5]); b.tri(F.add(o, F.mul(d, -w)), F.add(F.add(o, [0, -.2, 0]), F.mul([d[2], 0, -d[0]], .03)), F.add(o, F.mul(d, w))); }); }
}
// the wall of honour: a frame of boards, and below it on a shelf the cup, with something in it
function honour(b, R) {
  put(b, 0, ROOM + 1.68, 5.9, PI, () => {
    boards(b, [1.36, -.74, -.05], [0, 1.48, 0], [-2.72, 0, 0], .2, .03, R, { pen: () => P.dark(b, vary(0x6d4a30, R, .1)) }); P.planed(b, 0x8a5a34); for (const y of [-.72, .72]) beam(b, [-1.4, y, -.005], [1.4, y, -.005], .05, .07, .012); for (const x of [-1.36, 1.36]) beam(b, [x, -.75, -.005], [x, .75, -.005], .05, .07, .012, { up: [0, 0, 1] });
  });
  put(b, 0, ROOM + .72, 6.0, PI, () => { P.planed(b, 0xa87c50); bev(b, -.45, -.035, -.12, .45, 0, .22, .008); for (const x of [-.34, .34]) beam(b, [x, -.24, -.08], [x, -.04, .16], .035, .035, .006);
    P.dark(b, 0x4a3626); turned(b, [[.09, 0], [.09, .06], [.07, .07]], 16, 0, .06); b.s(GOLD, .22, .8); turned(b, [[.055, .07], [.05, .085], [.018, .11], [.018, .15], [.05, .18], [.085, .24], [.095, .32], [.09, .325], [.08, .25], [.001, .2]], 20, 0, .06); for (const e of [1, -1]) tube(b, Array.from({ length: 9 }, (_, i) => { const a = -PI / 2 + i / 8 * PI; return [e * (.085 + .05 * cos(a)), .25 + .055 * sin(a), .06]; }), .008, 6);
    P.enamel(b, 0xe07a24); tube(b, [[.01, .22, .06], [.03, .34, .06], [.05, .43, .07]], t => lerp(.012, .03, t), 9); F.tuft(b, .05, .43, .07, R, { n: 6, h: .17, r: .03, col: 0x5a8a34 }); });
}
// The music comes from here: a brass drum with a pin for every note of the waltz, and a comb of steel. One turn is the whole tune
export function organ(b) {
  b.s(0xd9ac52, .24, 1); b.cyl([-.62, 0, 0], [.62, 0, 0], .30, .30, 40); P.brass(b, 0xb98a3e); for (const x of [-.63, .63]) { hoop(b, x, 0, 0, .30, .02, 32, 6, PI / 2); b.cyl([x, 0, 0], [x * 1.18, 0, 0], .035, .035, 10); } b.s(0xf0d28a, .2, 1);
  const pin = (n, m) => { const a = n / 48 * TAU, x = (m - 64.5) / 27 * .56, c = cos(a), s = sin(a); block(b, [x, c * .312, s * .312], [.006, 0, 0], [0, c * .016, s * .016], [0, -s * .005, c * .005], .001, 'y'); };
  TUNE.forEach((bar, i) => bar.forEach((m, k) => { if (m > 0) { pin(i * 3 + k, m); pin(i * 3 + k, m - 12 > 48 ? m - 12 : m + 2); } })); BASS.forEach(([p, q, r], i) => { pin(i * 3, p + 12); for (const k of [1, 2]) { pin(i * 3 + k, q); pin(i * 3 + k, r); } });
}
const BOX = [-2.7, -2.5, .82]; // where it stands, and where it looks
function musicbox(b, R) {
  put(b, BOX[0], ROOM, BOX[1], BOX[2], () => {
    P.planed(b, 0x7c4a2c); for (const x of [-.8, .8]) { bev(b, x - .05, 0, -.42, x + .05, 1.02, .42, .02, ''); P.brass(b); turned(b, [[.03, 1.02], [.045, 1.06], [.02, 1.1], [.001, 1.12]], 10, x, .33); turned(b, [[.03, 1.02], [.045, 1.06], [.02, 1.1], [.001, 1.12]], 10, x, -.33); P.planed(b, 0x7c4a2c); } bev(b, -.75, .12, -.38, .75, .52, .38, .015); P.planed(b, 0x9a6238); bev(b, -.66, .18, .375, .66, .46, .392, .008, 'z');
    b.s(GOLD, .3, .72); for (const s of [1, -1]) tube(b, Array.from({ length: 15 }, (_, k) => { const t = k / 14, a = s > 0 ? PI + t * 8 : -t * 8, q = .11 * (1 - t * .75); return [s * .30 + cos(a) * q, .32 + sin(a) * q, .397]; }), .009, 5); ball(b, [0, .32, .395], [.05, .07, .02], 10, 6);
    // the comb: a tooth for every note, long for the low ones
    P.brass(b); bev(b, -.68, .86, .50, .68, .90, .62, .006); for (const x of [-.6, .6]) bev(b, x - .03, .5, .36, x + .03, .88, .60, .008); P.steel(b, 0xc9d0d6); for (let i = 0; i < 27; i++) { const x = (i - 13) / 27 * .56 * 2 * .98; beam(b, [x, .895, .60], [x, .872, .322 + i * .0008], .030, .008, .001); } P.iron(b); for (let i = 0; i < 7; i++) F.bolt(b, [-.57 + i * .19, .9, .56], [0, 1, 0], .014);
  });
}
// what turns down there: the shaft in the middle with the great wheel and its pegs, and the wheel one runs in
export function shaft(b) {
  P.dark(b, 0x6b5240); turned(b, [[.2, ROOM], [.2, FLOOR - .28]], 12); P.iron(b); for (const y of [ROOM + .1, .55, 1.6]) turned(b, [[.205, y], [.212, y + .01], [.212, y + .07], [.205, y + .08]], 14); const y = AXLE[1] + .42;
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, c = a + TAU / 24; P.planed(b, i % 2 ? 0x9a7448 : 0xa88254); block(b, [cos(c) * BIG, y, sin(c) * BIG], [cos(c) * .13, 0, sin(c) * .13], [0, .075, 0], [-sin(c) * .405, 0, cos(c) * .405], .012); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .3; P.dark(b, 0x7a5f46); beam(b, [cos(a) * .15, y, sin(a) * .15], [cos(a) * BIG, y, sin(a) * BIG], .13, .11, .01); } for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; P.larch(b, 0xc4a57a); b.cyl([cos(a) * BIG, y - .06, sin(a) * BIG], [cos(a) * BIG, y - .24, sin(a) * BIG], .034, .028, 6); }
}
export function wheel(b) {
  const r = 1.05, [x0, x1] = WHEEL; P.dark(b, 0x6b5240); b.cyl([1.2, 0, 0], [4.3, 0, 0], .07, .07, 10); // the lantern that takes hold of the pegs
  for (const x of [1.38, 1.72]) { P.planed(b, 0x9a7448); const n = 18; for (const [q, s] of [[x - .025, -1], [x + .025, 1]]) { const o = b.v([q, 0, 0], [s, 0, 0]); for (let i = 0; i <= n; i++) { const a = i / n * TAU; b.v([q, cos(a) * .36, sin(a) * .36], [s, 0, 0]); if (i) s > 0 ? b.I.push(o, o + i, o + i + 1) : b.I.push(o, o + i + 1, o + i); } } skin(b, n, 1, (u, v) => { const a = u * TAU; return [lerp(x - .025, x + .025, v), cos(a) * .36, sin(a) * .36]; }); } for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; P.larch(b, 0xc4a57a); b.cyl([1.38, cos(a) * .29, sin(a) * .29], [1.72, cos(a) * .29, sin(a) * .29], .03, .03, 6, 0); }
  for (const x of [x0, x1]) { P.planed(b, 0xb08a58); for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * TAU, c = cos(a), s = sin(a); block(b, [x, c * r, s * r], [.03, 0, 0], [0, c * .06, s * .06], [0, -s * .21, c * .21], .008); } for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; beam(b, [x, cos(a) * .06, sin(a) * .06], [x, cos(a) * r, sin(a) * r], .05, .045, .006, { up: [1, 0, 0] }); } }
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, c = cos(a), s = sin(a); P.planed(b, i % 3 ? 0xc09a68 : 0xae8a58); block(b, [(x0 + x1) / 2, c * (r - .02), s * (r - .02)], [(x1 - x0) / 2 + .02, 0, 0], [0, c * .014, s * .014], [0, -s * .085, c * .085], .005); }
}

// the door at the back: a frame of cut stone and two leaves that stand open. Drawn in the axes of the wall, looking out
function backdoor(b, R) {
  put(b, 0, 0, -R1 - .1, PI, () => {
    const y0 = ROOM - 1.2, k = ROOM + 1.5, r = DOOR; P.plaster(b, 0xead9b0, { wear: .7 }); holed(b, -1.24, 1.24, y0, FLOOR - .5, 0, 0, 2 * r, 2.7 + r, 14); for (const s of [1, -1]) { const q = [[s * 1.24, y0, .0], [s * 1.24, y0, -.3], [s * 1.24, FLOOR - .5, -.3], [s * 1.24, FLOOR - .5, 0]]; if (s < 0) q.reverse(); b.quad(...q); }
    for (const s of [1, -1]) { for (let i = 0; i < 4; i++) { const w = i % 2 ? .27 : .4, y = y0 + 1.55 + i * .31; P.dressed(b, vary(0xcfc4ae, R, .07), { wear: .6 }); bev(b, Math.min(s * r, s * (r + w)), y, -.1, Math.max(s * r, s * (r + w)), y + .3, .09, .016, ''); } P.masonry(b, 0xb7ad9c, { moss: .3 }); bev(b, Math.min(s * r, s * 1.3), y0 - .6, -.3, Math.max(s * r, s * 1.3), y0 + 1.54, .36, .03, 'y'); }
    for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * PI, m = r + .15 + (i === 4 ? .05 : 0); P.dressed(b, vary(0xcfc4ae, R, .07)); block(b, [cos(a) * m, k + sin(a) * m, 0], [cos(a) * (m - r), sin(a) * (m - r), 0], [-sin(a) * (m - .01) * PI / 18, cos(a) * (m - .01) * PI / 18, 0], [0, 0, i === 4 ? .13 : .09], .016); }
    for (const e of [1, -1]) put(b, -e * r, ROOM + .02, .12, -e * 2.62, () => leaf(b, e, R)); P.iron(b); for (const s of [1, -1]) for (const y of [.35, 1.38]) b.cyl([s * r, ROOM + y - .06, .1], [s * r, ROOM + y + .06, .1], .022, .022, 8);
  });
}
// one leaf of it, from its hinge along x (e: to which side), four boards wide, with a round shoulder
function leaf(b, e, R) {
  const r = DOOR - .01, w = r / 4, top = x => 1.48 + Math.sqrt(Math.max(0, r * r - (r - x) ** 2)), T = .026;
  for (let i = 0; i < 4; i++) { P.painted(b, vary(TEAL, R, .12), { wear: .7 }); const x = u => i * w + .003 + u * (w - .006); for (const z of [T, -T]) { const f = z > 0 === e > 0; skin(b, 4, 1, (u, v) => { const X = x(f ? u : 1 - u); return [e * X, lerp(0, top(X), v), z]; }); } skin(b, 4, 1, (u, v) => { const X = x(e > 0 ? u : 1 - u); return [e * X, top(X), lerp(T, -T, v)]; }); }
  const edge = [[e * r, 0, T], [e * r, 0, -T], [e * r, 1.48 + r, -T], [e * r, 1.48 + r, T]]; if (e < 0) edge.reverse(); b.quad(...edge); P.iron(b); for (const y of [.33, 1.36]) for (const z of [T + .005, -T - .005]) { bev(b, Math.min(0, e * w * 3.6), y - .025, z - .005, Math.max(0, e * w * 3.6), y + .025, z + .005, .003); for (let i = 0; i < 4; i++) F.bolt(b, [e * (.08 + i * .19), y, z + (z > 0 ? .005 : -.005)], [0, 0, z > 0 ? 1 : -1], .011); } hoop(b, e * (r - .1), 1.0, T + .03, .05, .008, 14, 6, 0);
}

// ---- outside: the bed of flowers round the house, the booth, the way with its lamps, the landing stage
function flowers(b, R, g) {
  for (const [a0, a1] of [[BACK + .22, FRONT - .27], [FRONT + .27, TAU + BACK - .22]]) {
    const n = Math.round((a1 - a0) * 12 / .42); for (let i = 0; i < n; i++) { const a = lerp(a0, a1, (i + .5) / n), x = cos(a) * 12.05, z = sin(a) * 12.05; P.granite(b, vary(0xb5ada0, R, .1)); block(b, [x, g(x, z) + .03, z], [-sin(a) * .195, 0, cos(a) * .195], [0, .13, 0], [cos(a) * .09, 0, sin(a) * .09], .03, 'y'); }
    for (const a of [a0, a1]) for (let i = 0; i < 4; i++) { const r = 10.72 + i * .4, x = cos(a) * r, z = sin(a) * r; P.granite(b, vary(0xb5ada0, R, .1)); block(b, [x, g(x, z) + .03, z], [cos(a) * .19, 0, sin(a) * .19], [0, .13, 0], [-sin(a) * .09, 0, cos(a) * .09], .03, 'y'); }
    P.soil(b); const m = 40; skin(b, m, 2, (u, v) => { const a = lerp(a1, a0, u), r = lerp(12.0, R1 + .3, v), x = cos(a) * r, z = sin(a) * r; return [x, g(x, z) + .07 + .07 * sin(v * PI), z]; });
  }
}
// three rows of low cushions, tall ones at the wall: leaves, and open blossoms above them, a stretch of every colour
function blooms(b, R, g, a0, a1) {
  const C = [0xd8342e, 0xf2c638, 0xf6f0e4, 0x7a4ea0, 0xe67a9a, 0x3f6fc0];
  for (const [r, h, step, k] of [[10.74, .36, .36, 0], [11.18, .25, .36, 2], [11.64, .15, .36, 5]]) {
    const n = Math.round((a1 - a0) * r / step);
    for (let i = 0; i < n; i++) {
      const a = lerp(a0, a1, (i + .5) / n), x = cos(a) * r, z = sin(a) * r, y = g(x, z) + .1, c = C[(k + Math.floor(a * 4.2 + 40)) % 6];
      Q.leaves(b, [[x, y + h * .35, z], [x + (R() - .5) * .2, y + h * .65, z + (R() - .5) * .2]], R, { size: .19, light: .9 });
      for (let j = 0; j < 8; j++) {
        const t = R() * TAU, q = .19 * Math.sqrt(R()), e = [cos(t) * q * 2, 1, sin(t) * q * 2], N = F.nrm(e), p = [x + cos(t) * q, y + h * (.85 + R() * .4) - q * .35, z + sin(t) * q], w = .026 + .012 * R(), S = F.nrm(F.cross(N, [0, 0, 1])), T = F.cross(S, N);
        b.s(vary(c, R, .12), .7); const o = b.v([p[0], p[1] - .006, p[2]], N); for (let m = 0; m < 5; m++) { const d = m / 5 * TAU + t, u = cos(d) * w, v = sin(d) * w; b.v([0, 1, 2].map(f => p[f] + S[f] * u + T[f] * v + N[f] * .006), N); b.I.push(o, o + 1 + (m + 1) % 5, o + 1 + m); }
        b.s(c === 0xf2c638 ? 0x7a4a1c : 0xf0c23c, .8); const l = .3 * w; b.tri([p[0] - l, p[1] + .004, p[2] + l], [p[0] + l, p[1] + .004, p[2] + l], [p[0], p[1] + .004, p[2] - l], N);
      }
    }
  }
}
function booth(b, R) {
  const W = 1.05, D = .85, H = 2.3; P.masonry(b, 0xb0a695); bev(b, -W - .12, -1.2, -D - .12, W + .12, .1, D + .12, .03, 'y');
  // walls of upright boards in two colours, open in front above the counter
  const wall = (x0, z0, x1, z1, y0, y1) => { const l = hypot(x1 - x0, z1 - z0), n = Math.round(l / .19), nx = (z1 - z0) / l, nz = -(x1 - x0) / l; for (let i = 0; i < n; i++) { const t = (i + .5) / n; P.painted(b, vary(i % 2 ? RED : CREAM, R, .05)); block(b, [lerp(x0, x1, t) - nx * .02, (y0 + y1) / 2, lerp(z0, z1, t) - nz * .02], [(x1 - x0) / n / 2, 0, (z1 - z0) / n / 2], [0, (y1 - y0) / 2, 0], [nx * .022, 0, nz * .022], .006, 'yY'); } };
  wall(W, D, W, -D, .1, H); wall(W, -D, -W, -D, .1, H); wall(-W, -D, -W, D, .1, H); wall(-W, D, W, D, .1, .98); wall(-W, D, -.72, D, .98, H); wall(.72, D, W, D, .98, H); wall(-.72, D, .72, D, 1.98, H);
  P.painted(b, TEAL); for (const x of [W, -W]) for (const z of [D, -D]) bev(b, x - .06, .1, z - .06, x + .06, H + .02, z + .06, .01, 'yY'); bev(b, -W - .09, H, -D - .09, W + .09, H + .12, D + .09, .015); P.planed(b, 0xa87c50); bev(b, -.82, .96, D - .12, .82, 1.02, D + .3, .012); for (const x of [-.72, .72]) beam(b, [x, .96, D + .22], [x, .66, D + .02], .05, .06, .008);
  b.s(0xffc87a, .4, 0, P.M.lamp, 0, .35); b.quad([-.7, 1.0, D - .55], [.7, 1.0, D - .55], [.7, 1.97, D - .55], [-.7, 1.97, D - .55], undefined, [0, 0, 1]); P.dark(b); b.quad([-.9, .97, -D + .05], [-.9, .97, D - .02], [.9, .97, D - .02], [.9, .97, -D + .05]);
  // a roof with four sides, the ball, a small awning, garlands of paper
  const top = [0, H + 1.05, 0], E = W + .32, G = D + .32; [[[E, H + .1, G], [E, H + .1, -G]], [[E, H + .1, -G], [-E, H + .1, -G]], [[-E, H + .1, -G], [-E, H + .1, G]], [[-E, H + .1, G], [E, H + .1, G]]].forEach(([p, q], i) => { for (let k = 0; k < 6; k++) { P.canvas(b, k % 2 ? CREAM : TEAL); const u = k / 6, v = (k + 1) / 6; b.tri(F.mix(p, q, u), F.mix(p, q, v), top); } P.canvas(b, i % 2 ? CREAM : TEAL); });
  P.planed(b, 0x7c4a2c); bev(b, -.99, H + .12, G + .0, .99, H + .53, G + .035, .01); for (const x of [-.7, .7]) beam(b, [x, H + .1, D - .1], [x, H + .3, G + .01], .05, .05, .008); bev(b, -.52, .38, D - .01, .52, .74, D + .04, .008, 'z'); bev(b, -W - .055, .92, -.34, -W + .01, 1.76, .34, .01); P.glow(b, 0xffdc9a, .8); for (let i = 0; i < 9; i++) ball(b, [-.92 + i * .23, H + .565, G + .02], .026, 7, 4);
  b.s(GOLD, .3, .72); turned(b, [[.07, H + 1.0], [.05, H + 1.08], [.11, H + 1.2], [.01, H + 1.36]], 10); for (let k = 0; k < 8; k++) { P.canvas(b, k % 2 ? CREAM : RED); const x = -.8 + k * .2; skin(b, 2, 3, (u, v) => [x + u * .2, H - .1 - (1 - v) * .34 - (v < .01 ? .05 * sin(u * PI) : 0), D + .04 + (1 - v) * .5]); }
  // on the counter: a roll of tickets, a saucer with coins of chocolate, a bell; at the wall a bench box and a bucket with flags
  b.s(0xf2c94a, .85); b.cyl([-.5, 1.03, D + .08], [-.42, 1.03, D + .08], .07, .07, 14); turned(b, [[.07, 1.02], [.075, 1.09], [.012, 1.092]], 14, -.46, D + .1); b.s(0xf6f0e4, .3); turned(b, [[.05, 1.022], [.1, 1.045]], 14, .5, D + .1); for (let i = 0; i < 5; i++) { b.s(GOLD, .35, .72); turned(b, [[.001, 1.03 + i * .009], [.026, 1.03 + i * .009], [.026, 1.037 + i * .009], [.001, 1.038 + i * .009]], 10, .5 + (R() - .5) * .06, D + .1 + (R() - .5) * .06); }
  b.s(GOLD, .22, .72); turned(b, [[.05, 1.022], [.052, 1.03], [.045, 1.055], [.025, 1.075], [.008, 1.08], [.008, 1.09], [.001, 1.094]], 14, .28, D + .16);
}
function stage(b, R, g) {
  const [x0, z0, x1, z1] = STAGE, l = hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, nx = -uz, nz = ux, y = WATER + .72, w = 1.15, at = (t, s, h) => [x0 + ux * t + nx * s, h, z0 + uz * t + nz * s];
  for (let i = 0; i * .165 < l; i++) { P.larch(b, vary(0xa89a86, R, .1), { wear: .8 }); const t = (i + .5) * .165, a = .02 * (R() - .5); beam(b, at(t, -w - .04 * R(), y + .012 * R()), at(t + a, w + .04 * R(), y + .012 * R()), .152, .045, .008); }
  for (const s of [-.95, 0, .95]) { P.dark(b); beam(b, at(0, s, y - .13), at(l, s, y - .13), .1, .16, .012); } for (let t = .6; t < l; t += 2.6) for (const s of [1, -1]) { const q = at(t, s * 1.12, 0), low = Math.min(WATER - .4, g(q[0], q[2]) - .5); P.barked(b, 0x7d6b58); b.cyl([q[0], low, q[2]], [q[0], y + (t > l - 3 ? .75 : .12), q[2]], .11, .10, 9); if (t > l - 3) { P.endgrain(b); disc(b, q[0], y + .752, q[2], .1, 9); F.rope(b, Array.from({ length: 15 }, (_, k) => { const a = k / 14 * TAU * 2.2; return [q[0] + cos(a) * .125, y + .4 + k * .012, q[2] + sin(a) * .125]; }), .018); } }
  // a ladder into the water and a ring to hold on to
  P.iron(b); for (const s of [-.2, .2]) b.cyl(at(l + .05, s, WATER - .8), at(l + .05, s, y + .5), .018, .018, 7); for (let i = 0; i < 5; i++) b.cyl(at(l + .05, -.2, y - .2 - i * .28), at(l + .05, .2, y - .2 - i * .28), .013, .013, 6);
  const q = at(l * .55, 1.0, y); put(b, q[0], y + .03, q[2], .5, () => { Q.crate(b, .6, .42, .36, R, {}); }); const e = at(l * .30, -.85, y); b.s(0xf4efe2, .6); hoop(b, e[0], y + .1, e[2], .27, .06, 20, 8); for (let k = 0; k < 4; k++) { b.s(0xc8382e, .6); hoop(b, e[0], y + .1, e[2], .27, .064, 5, 8, null, k * TAU / 4, k * TAU / 4 + .5); }
}

export function build(c) {
  const s = new Spot(c, ...AT.isle), g = s.table(-98, -26, 28, 60, 2); s.free(0, 0, 21, 12.4); for (const [x, z] of WAY) s.free(x, z, 5, 0);
  c.more.isle = 1; s.path(WAY, 1.9, 1); s.path([[0, 0]], 29, 1); s.path([[0, -13], [2, -17]], 1.4, 0);
  s.draw(steps(601, [house, terrace, railing, stairs, backdoor]), b => {
    P.masonry(b, 0xb7ad9c); turned(b, [[R1 + .3, -3.4], [R1 + .3, -.25]], 24); P.plaster(b, 0xead9b0); turned(b, [[R1, -.25], [R1, FLOOR - .4]], 24); P.dressed(b, 0xcfc4ae); turned(b, [[R1 + .2, FLOOR - .4], [R1 + .2, FLOOR], [6.6, FLOOR]], 24); P.enamel(b, CREAM); turned(b, [[RAIL, FLOOR], [RAIL, FLOOR + .95], [RAIL - .2, FLOOR + .95], [RAIL - .2, FLOOR]], 24); P.dressed(b, 0xcabfa9); b.quad([-1.7, FOOT, Z1], [1.7, FOOT, Z1], [1.7, FLOOR, Z0], [-1.7, FLOOR, Z0]); for (const x of [1.92, -1.92]) b.box(x - .2, -3, Z0, x + .2, .8, Z1, '');
    b.s(0xffcf8a, .1, 0, P.M.window, 0, 1); angles(16, a => out(b, a, R1 + .02, 1.06, () => b.quad([-.35, -.35, .02], [.35, -.35, .02], [.35, .35, .02], [-.35, .35, .02], undefined, [0, 0, 1])), .5);
  }, 14, { split: 66, wide: 210, mid: b => { house(b, rng(1)); terrace(b); P.enamel(b, CREAM); band(b, POSTS[0], POSTS[14], 40, [[RAIL + .1, FLOOR], [RAIL + .1, FLOOR + .1], [RAIL - .1, FLOOR + .1]]); band(b, POSTS[0], POSTS[14], 40, [[RAIL + .1, FLOOR + .85], [RAIL + .1, FLOOR + .96], [RAIL - .1, FLOOR + .96], [RAIL - .1, FLOOR + .85]]); for (let i = 0; i < 70; i++) { const a = lerp(POSTS[0], POSTS[14], i / 70), x = cos(a) * RAIL, z = sin(a) * RAIL; b.bar([x, FLOOR + .1, z], [x, FLOOR + .86, z], .055); } stairs(b, rng(2)); } });
  const dim = f => (b, R) => P.inside(b, .9, () => f(b, R)); s.draw(steps(602, [room, workshop, quarters, fittings, musicbox, honour].map(dim)), null, 7, { split: 24, wide: 60, gone: 1, mid: dim(room) });
  s.draw(steps(603, [(b, R) => flowers(b, R, g), (b, R) => blooms(b, R, g, BACK + .24, 0), (b, R) => blooms(b, R, g, 0, FRONT - .3), (b, R) => blooms(b, R, g, FRONT + .3, PI), (b, R) => blooms(b, R, g, PI, TAU + BACK - .24)]), null, 13, { split: 46, gone: 1 });
  const B = [7.4, 15.6], t = new Spot(c, ...s.pos(B[0], g(...B) + .22, B[1]), s.yaw + .35); t.draw(steps(604, [booth, b => put(b, -.05, 1.02, 1.0, 1.35, () => cat(b, { pose: 1, c: [0xd08a3a, 0x9a5a24, 0xf4ead8] }))]), b => { b.s(RED, .6); b.box(-1.05, -.4, -.85, 1.05, 2.4, .85, ''); b.s(TEAL, .7); b.cyl([0, 2.4, 0], [0, 3.4, 0], 1.6, .05, 4); }, 4, { split: 90 });
  const m = [(STAGE[0] + STAGE[2]) / 2, WATER, (STAGE[1] + STAGE[3]) / 2]; { const p = new Spot(c, ...s.pos(...m), s.yaw), home = f => (b, R) => { b.at(-m[0], -m[1], -m[2]); f(b, R, g); b.t = null; }; p.draw(steps(605, [home(stage)]), home(b => { P.larch(b, 0xa89a86); b.bar([STAGE[0], WATER + .72, STAGE[1]], [STAGE[2], WATER + .72, STAGE[3]], 2.3, .16); }), 8, { split: 110 }); }

  // ---- solid
  const wedge = [BACK + SLIT, TAU + BACK - SLIT]; s.curve(0, 0, R0 - .5, R1 + .1, wedge[0], wedge[1], -4, FLOOR, 28); for (const e of [1, -1]) s.box(e * (DOOR + .3), -8.3, .6, 4.3, -4, FLOOR); s.box(0, -8.3, 2 * DOOR, 4.4, ROOM + 2.2, FLOOR); s.box(0, -8.2, 2 * DOOR + .1, 4.8, -4, ROOM);
  s.disc(0, 0, R0 - .3, -4, ROOM, 14); s.disc(0, 0, R0 + .05, FLOOR - .3, TOP, 24); s.disc(0, 0, 1.55, TOP, FLOOR + 4.6, 8); s.curve(0, 0, RAIL - .12, RAIL + .12, POSTS[0], POSTS[14], FLOOR, FLOOR + 1, 28);
  s.ramp(0, Z1 + .05, FOOT, 0, Z0, FLOOR, 3.4, -3); for (const e of [1, -1]) { s.lean([[e * 1.72, Z0], [e * 2.12, Z0], [e * 2.12, Z1 + .1], [e * 1.72, Z1 + .1]], -4, 0, Z0, FLOOR + .2, 0, -(FLOOR - FOOT) / (Z1 - Z0)); s.box(e * 1.92, Z1 + .27, .7, .7, -3, FOOT + .84); }
  s.ramp(0, -12.35, -1.62, 0, -10.5, ROOM, 1.7, -3); // the steps at the back
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, e = a + TAU / 8, q = 7.35 / cos(PI / 8) * .96, n = a + PI / 8, k = 3.35 / 7.1; s.lean([[0, 0], [cos(a) * q, sin(a) * q], [cos(e) * q, sin(e) * q]], FLOOR + EAVES - .1, 0, 0, FLOOR + EAVES + 3.3, -cos(n) * k, -sin(n) * k); }
  s.box(3.06, 0, 1.0, 1.7, ROOM, ROOM + 1.9); s.disc(0, 0, .3, ROOM, FLOOR, 6); s.disc(0, 0, 1.75, ROOM + 1.35, ROOM + 1.75, 10); { const a = PI * .76, x = -3.9, z = 3.55; s.box(x, z, 2.3, .8, ROOM, ROOM + .9, a); } s.box(-5.2, -.9, .62, 1.1, ROOM, ROOM + .38); s.disc(4.4, -2.6, .32, ROOM, ROOM + .7, 6); s.disc(-2.75, 1.35, .42, ROOM, ROOM + 2, 6); s.box(BOX[0], BOX[1], 1.7, .9, ROOM, ROOM + 1.05, BOX[2]); s.box(3.3, -4.75, .95, .7, ROOM, ROOM + 1.1, .6); s.box(cos(.56) * 5.78, sin(.56) * 5.78, 2, .55, ROOM, ROOM + 1.9, atan2(-cos(.56), -sin(.56)));
  t.box(0, 0, 2.3, 1.9, -1.2, 2.4); t.box(0, 1.0, 1.7, .42, .6, 1.02); { const [a, z0, x1, z1] = STAGE; s.ramp(a + 1, z0 - .45, WATER + .74, x1, z1, WATER + .74, 2.35, WATER - 1); }

  // ---- signs
  const at = (key, a, y, w, r) => s.sign(key, cos(a) * r, ROOM + y, sin(a) * r, atan2(-cos(a), -sin(a)), w, { room: .9, far: 40 });
  at('month', FRONT, 1.68, 2.6, 5.875); at('breaks', PI * 4 / 3, 1.74, .44, 6.16); at('beach', PI * 1.044, 1.86, .62, 6.14); s.sign('staff', 1.105, ROOM + 1.86, -R1 - .47, PI + .52, .5); t.sign('waltz', 0, 2.625, 1.21, 0, 1.9, { glow: .5, far: 140 }); t.sign('free', 0, .56, .895, 0, .96); t.sign('animals', -1.11, 1.34, 0, -PI / 2, .62);
  guide(s, -2.6, g(-2.6, 21.8), 21.8, 2.5, [['Basins', 'basins'], ['Club', 'meadow']], { post: 1, seed: 71 }); guide(s, -75.3, g(-75.3, 47.6), 47.6, 2.3, [['Isle', 'isle']], { post: 1, seed: 72 });

  // ---- light, people, trees. Only four lamps count in one place (render/lamps.js): the room below has its own, see live
  for (const e of [1, -1]) { s.lamp(e * 3.4, FLOOR + 3.9, 0, .8, 11); s.lamp(e * 1.92, FOOT + 2.4, Z1 + .5, .8, 9); } t.lamp(0, 1.8, 1.4, .6, 6);
  WAY.slice(1).forEach(([x, z], i) => { const p = WAY[i], l = hypot(x - p[0], z - p[1]), e = i % 2 ? 1 : -1, X = lerp(p[0], x, .6) - (z - p[1]) / l * 1.7 * e, Z = lerp(p[1], z, .6) + (x - p[0]) / l * 1.7 * e; s.set('lampOld', X, Z, 0, {}); if (i % 2) { const d = atan2(p[0] - x, p[1] - z); s.set('bench', X - (x - p[0]) / l * 2.6, Z - (z - p[1]) / l * 2.6, d + TAU / 4 * -e, {}); } }); { const q = [STAGE[2], STAGE[3]]; s.lamp(q[0], WATER + 2.4, q[1], .7, 10); s.put('lampOld', q[0] + .8, WATER + .72, q[1] - 1.15, 0); s.put('rowboat', q[0] + 3.4, WATER - .12, q[1] + .9, atan2(STAGE[2] - STAGE[0], STAGE[3] - STAGE[1])); s.put('rowboat', q[0] + 5.6, WATER - .12, q[1] - 5.2, atan2(STAGE[2] - STAGE[0], STAGE[3] - STAGE[1]) + PI - .1); c.berths.push([...s.pos(q[0] - 3.6, WATER, q[1] - .6), s.yaw + 2.6]); }
  for (const [a, k] of [[1.05, 'look'], [2.2, 'point'], [3.5, 'phone'], [5.6, 'look']]) s.body(cos(a) * 8.9, FLOOR, sin(a) * 8.9, atan2(-cos(a), -sin(a)), k); s.body(4.6, g(4.6, 19.4), 19.4, 2.4, 'look'); s.body(5.6, g(5.6, 19.8), 19.8, 2.6, 'idle');
  for (const [x, z, k, w] of [[-15, 8, 'broad', 1.25], [-17, -5, 'broad', 1.1], [-12, -16, 'broad', 1.3], [4, -21, 'broad', 1.05], [16, -14, 'broad', 1.25], [19, 1, 'broad', 1.1], [17, 17, 'broad', 1.2], [-16, 33, 'broad', 1.1], [-38, 22, 'fir', 1], [-44, 42, 'broad', 1.1], [-58, 30, 'fir', 1.2], [-66, 50, 'broad', .9], [26, -4, 'fir', 1], [22, -24, 'fir', 1.2], [-26, -14, 'fir', 1.1], [10, 28, 'fir', 1.1]]) s.tree(x, z, k, w);
  for (let i = 0; i < 24; i++) { const a = i * 2.4, r = 17 + (i * 7 % 9), x = cos(a) * r, z = sin(a) * r; if (Math.abs(x) < 6 && z > 0 || z > 14 && x < 0) continue; s.bush(x, z, 'bush', .6 + (i % 4) * .15); }
  { const R = rng(66); for (let i = 0; i < 9; i++) { const q = i / 8, p = [lerp(-70, -92, q) + (R() - .5) * 6, 0, i % 2 ? 58 - q * 2 : 38 + q * 2], r = .5 + R() * .9, n = new Spot(c, ...s.pos(p[0], g(p[0], p[2]) - r * .2, p[2]), s.yaw); n.draw(steps(620 + i, [b => boulder(b, [0, 0, 0], [r * 1.2, r * .8, r], 30 + i, { cell: .2 })]), null, r + 1, { split: 120, gone: 1 }); n.disc(0, 0, r * .9, -1, r * .5, 7); } }
}

// ---- alive
// the waltz: the tune in quarters (0 is a rest, - holds), the bass and the two chords of every bar. Written for this carousel
const HZ = n => 440 * 2 ** ((n - 69) / 12);
const TUNE = '69 72 77|76 - 74|70 74 79|77 - 76|72 76 82|81 - 79|77 79 81|72 - -|75 77 81|79 - 77|74 77 82|81 - 72|71 74 79|82 79 76|77 81 84|77 - -'.split('|').map(b => b.split(' ').map(n => n === '-' ? -1 : +n));
const BASS = [[41, 57, 60], [41, 57, 60], [43, 58, 64], [36, 58, 64], [43, 58, 64], [36, 58, 64], [41, 57, 60], [45, 57, 60], [41, 57, 63], [46, 58, 62], [46, 58, 62], [41, 57, 60], [43, 59, 65], [36, 58, 64], [41, 57, 60], [41, 57, 60]], BEAT = .37;
// what live() asks the sheet of signs for
export const PICTURES = Array.from({ length: 8 }, (_, i) => 'view' + i);
export function live(G, signs) {
  if (!G.city.more.isle) return;
  const s = new Spot({ land: G.col.land }, ...AT.isle), prop = G.props, lean = G.P.lean, o = s.pos(0, FLOOR, 0), mid = (WHEEL[0] + WHEEL[1]) / 2, white = 0xffffff, none = [0, 0, 0, 0];
  // Seen from far away it is one piece, from 260 m on a simple one. Whoever comes near gets every part and every animal for itself: made one after the other, so that no picture has to wait
  const whole = prop.dynamic('vdCarouselTiny', 'vdCarouselFar', 1), herd = [], part = {}, queue = [['main', 'vdCarousel'], ...RIDERS.map(k => [0, (lean ? 'vdRm' : 'vdR') + k, 'vdRm' + k]), ['shaft', 'vdShaft'], ['wheel', 'vdWheel'], ['organ', 'vdOrgan'], ['run0', 'vdRun0'], ['run1', 'vdRun1']];
  const was = [...o, s.yaw], now = [...o, s.yaw], Q0 = RIDE.map(() => [...none]), Q1 = RIDE.map(() => [...none]), kind = RIDE.map(e => RIDERS.indexOf(e[0]));
  const axle = [...s.pos(0, AXLE[1], 0), s.yaw], runs = [...s.pos(mid, AXLE[1] - 1, 0), s.yaw + PI], box = [...s.pos(BOX[0], ROOM + .87, BOX[1]), s.yaw + BOX[2]], low = [...s.pos(0, 0, 0), s.yaw], pipes = [o[0], o[1] + 2.5, o[2]], seat = [0, 0, 0, 0];
  // the sixteen landscapes on the boards, and three lanterns in the room below that burn by day too
  const art = signs.make(Array.from({ length: 16 }, (_, i) => { const a = (i + .5) / 16 * TAU, r = 7.3 * cos(PI / 16) + .071; return { key: 'view' + i % 8, x: cos(a) * r, y: EAVES + .24, z: sin(a) * r, yaw: atan2(cos(a), sin(a)), w: 1.2, glow: .55, far: 260 }; }));
  const flames = LIGHTS.map(([x, z]) => { const [X, Y, Z] = s.pos(x, FLOOR - 1.02, z); return { x: X, y: Y, z: Z }; }), warm = [7, 4.6, 2.5];
  let turn = 0, t = 0, beat = -1, wait = 0, on = -1, loud = 0, step = 0;
  // where animal i is: its pole at the height of the boards, and where it looks
  const place = (i, q) => { const [, r, a] = RIDE[i], w = s.yaw + turn + a; q[0] = o[0] + sin(w) * r; q[1] = o[1] + TOP - FLOOR + lift(i, t); q[2] = o[2] + cos(w) * r; q[3] = w + PI / 2; return q; };
  // the waltz: tune and an octave above it, the bass on one, its chord on two and three
  const play = (n, v) => {
    const bar = n / 3 | 0, k = n % 3, m = TUNE[bar][k], [b0, b1, b2] = BASS[bar], pipe = (h, l, ref, v) => G.audio.note('pipe', HZ(h), BEAT * l, { at: pipes, ref, v });
    if (m > 0) { let l = 1; while (k + l < 3 && TUNE[bar][k + l] < 0) l++; pipe(m, l * .96, 9, .5 * v); pipe(m + 12, l * .7, 7, .14 * v); }
    if (!k) pipe(b0, .8, 10, .5 * v); else { pipe(b1, .4, 7, .2 * v); pipe(b2, .4, 7, .2 * v); }
    if (n % 12 === 0) G.audio.note('chime', HZ(m > 0 ? m + 12 : 84), .8, { at: pipes, ref: 6, v: .12 * v });
  };
  return {
    paths: { waltz() { if (on < 0) return null; place(on, seat); seat[0] -= sin(seat[3]) * .13; seat[2] -= cos(seat[3]) * .13; seat[1] += SEAT[RIDE[on][0]] - .45; return seat; } },
    // whoever gets on takes the animal of the outer ring that is nearest
    on: { waltz(n) { on = -1; if (!n) return; let best = 1e9; RIDE.forEach((e, i) => { if (e[1] < 5) return; const q = place(i, seat), d = hypot(q[0] - G.S.p.x, q[2] - G.S.p.z); if (d < best) { best = d; on = i; } }); } },
    update(dt) {
      const c = G.P.camera.position, d = hypot(c.x - o[0], c.y - o[1], c.z - o[2]), p = G.S.p;
      t += dt; turn += dt * SPIN; if (turn > TAU) { turn -= TAU; now[3] -= TAU; } was[3] = now[3]; now[3] = s.yaw + turn; art.o.visible = d < 260; if (d > 5200) return; if (d < 260) art.put(...now);
      // the boards and the roof carry round who stands on them
      const h = G.S.feet - o[1], x = p.x - o[0], z = p.z - o[2], r = hypot(x, z);
      if (G.S.state === 'ground' && r > .5 && (r < R0 && h > .1 && h < .5 || r < 7.4 && h > EAVES - .3 && h < EAVES + 4)) { const a = dt * SPIN, e = cos(a), f = sin(a); p.x = o[0] + x * e + z * f; p.z = o[2] - x * f + z * e; }
      if (queue.length && d < (lean ? 90 : 420) && (wait -= dt) < 0) { wait = d < 90 ? .1 : .35; const [k, near, far] = queue.shift(), l = prop.dynamic(near, far ?? null, far ? 2 : 1); if (k) part[k] = l; else herd.push(l); }
      const near = d < 62 && herd.length === RIDERS.length; if (!near) whole.push(now, was, white, .5, d < 260); whole.flush();
      if (near) { part.main.push(now, was, white, .5, false); RIDE.forEach((e, i) => { const a = Q0[i], b = Q1[i]; for (let k = 0; k < 4; k++) a[k] = b[k]; place(i, b); if (!a[0] || Math.abs(a[3] - b[3]) > 1) for (let k = 0; k < 4; k++) a[k] = b[k]; herd[kind[i]].push(b, a, white, .5, hypot(b[0] - c.x, b[1] + 1 - c.y, b[2] - c.z) > 7.5); }); }
      part.main?.flush(); for (const l of herd) l.flush();
      // the room below: it is only seen from its door and from inside
      const e = c.x - o[0], f = c.z - o[2], back = -(e * s.s + f * s.k); if (!queue.length && d < 34 && (back > 5 || hypot(e, f) < 7 && c.y < o[1] - .1)) {
        low[3] = s.yaw + turn; runs[1] = o[1] - FLOOR + AXLE[1] - 1 + .03 * Math.abs(sin(t * 14)); part.shaft.push(low, low, white, .5, false); part.wheel.push(axle, axle, white, .5, false, 1, -turn * 4); part.organ.push(box, box, white, .5, false, 1, -(t / BEAT % 48) / 48 * TAU); part['run' + (t * 9 & 1)].push(runs, runs, white, .5, false);
        flames.forEach((f, i) => { const k = 1 + .06 * sin(t * 9 + i * 2) + .05 * sin(t * 23 + i); G.fx.light(f, [warm[0] * k, warm[1] * k, warm[2] * k], 9); });
        if ((step -= dt) < 0) { step = .42; G.audio.play('tick', { at: axle, ref: 2, v: .25, r: .6 + G.R() * .1 }); }
      }
      if (!queue.length) for (const k of ['shaft', 'wheel', 'organ', 'run0', 'run1']) part[k].flush();
      loud += ((on >= 0 ? 1 : smooth(80, 12, d)) - loud) * Math.min(1, dt * 2); const n = Math.floor(t / BEAT) % 48; if (n !== beat) { beat = n; if (loud > .03) play(n, loud); }
    }
  };
}
