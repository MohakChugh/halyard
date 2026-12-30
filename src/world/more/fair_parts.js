// The rides and small things of Sunday Island, each drawn by one function into a prefab builder b, in metres from its own middle on the ground.
import { sin, cos, exp } from '../../core/exact.js';
import { TAU, slab, post, beam, surf, turn, tube, ring, hang, ball, bulb, rivets, girder, ladder, cloth, write, wide, mix } from './craft.js';
import { M } from '../prefabs.js';
import * as pen from './pens.js';
import { CORK, cork } from './spots.js';
import { RED, CREAM, BLUE, GREEN, GOLD, TEAL } from './pens.js';
const { PI, sqrt, max, min, abs } = Math;
export const LIGHTS = [0xffe2b0, 0xff5f42, 0xffc84e, 0x5fd6c9];
const up = (r, a, z) => [cos(a) * r, sin(a) * r, z], flat = (r, a, y) => [cos(a) * r, y, sin(a) * r];
const loop = (r, z, n) => Array.from({ length: n }, (_, i) => up(r, i / n * TAU, z));

// ---- the big wheel, called the Slow Giant. Its axle lies along z
export const WHEEL = { R: 27, hub: 30.6, n: 20, w: 1.55, drop: 2.35 };
export function wheel(b, far = false) {
  const { R, n, w } = WHEEL, q = R - 1.75, m = far ? 60 : 120, k = far ? 4 : 7, th = far ? .17 : .075, lace = (p, c) => beam(b, p, c, th, th, 0, 'kf'), red = 0xa8392c;
  for (const z of [-w, w]) {
    pen.steel(b, red); tube(b, loop(R, z, m), far ? .24 : .14, k, true); tube(b, loop(q, z, m), far ? .18 : .11, k, true); pen.steel(b, 0xe9e5da);
    const N = n * (far ? 2 : 4); for (let i = 0; i < N; i++) { const a = i / N * TAU, c = (i + .5) / N * TAU, e = (i + 1) / N * TAU; lace(up(q, c, z), up(R, a, z)); lace(up(q, c, z), up(R, e, z)); }
    if (!far) { tube(b, loop(14, z * .97, 72), .07, 6, true); tube(b, loop(7, z * .8, 40), .06, 6, true); }
  }
  for (let i = 0; i < n; i++) { const a = i / n * TAU, c = (i + .5) / n * TAU; if (!far || i % 2) tube(b, [up(R, a, -w - .2), up(R, a, w + .2)], .09, far ? 4 : 7); if (!far) { beam(b, up(q, a, -w), up(q, a, w), .09, .09, 0, 'kf'); lace(up(q, a, -w), up(q, c, w)); lace(up(q, c, w), up(q, c, -w)); lace(up(R, c, -w), up(R, c, w)); }
    for (const z of [-1, 1]) { const p = up(1.5, a, z * .95), e = up(q, a, z * w); far ? beam(b, p, e, .2, .2, 0, 'kf') : tube(b, [p, e], .075, 6, false, false); } }
  // the hub, turned out of one block, with two rings of bolts
  b.at(0, 0, 0, 0, PI / 2); pen.gloss(b, RED); turn(b, [[.5, -1.55], [.5, -1.2], [.5, -1.2], [.98, -1.12], [1.75, -1.04], [1.75, -1.04], [1.75, -.88], [1.75, -.88], [1.15, -.8], [1.05, 0], [1.15, .8], [1.75, .88], [1.75, .88], [1.75, 1.04], [1.75, 1.04], [.98, 1.12], [.5, 1.2], [.5, 1.2], [.5, 1.55]], far ? 14 : 36);
  if (!far) { pen.zinc(b); for (const z of [-1, 1]) rivets(b, Array.from({ length: 24 }, (_, i) => flat(1.6, i / 24 * TAU, z * 1.04)), .05, [0, z, 0], 6); pen.brass(b); for (const z of [-1, 1]) turn(b, z > 0 ? [[.5, 1.55], [.42, 1.68], [.2, 1.76], [0, 1.78]] : [[0, -1.78], [.2, -1.76], [.42, -1.68], [.5, -1.55]], 24); } b.t = null;
  // lights on both faces: white round the rim, the spokes in four colours
  const M = far ? 80 : 180, S = far ? 6 : 13; for (const z of [-1, 1]) { pen.lit(b); for (let i = 0; i < M; i++) bulb(b, up(R - .85, i / M * TAU, z * (w + .05)), far ? .34 : .085, [0, 0, z]); for (let i = 0; i < n; i++) { pen.lit(b, LIGHTS[i & 3]); for (let j = 1; j <= S; j++) { const u = j / (S + 1); bulb(b, up(1.5 + (q - 1.5) * u, i / n * TAU, z * (.95 + (w - .95) * u + .07)), far ? .24 : .085, [0, 0, z]); } } }
  return b;
}
export const wheelFar = b => wheel(b, true);

// one of its cabins; it hangs from the axle at 0, 0, 0
export function gondola(b) {
  const D = WHEEL.drop, n = 24;
  pen.gloss(b, 0xffffff, 1); turn(b, [[.78, -D - .02], [.98, -D + .12], [1.1, -D + .36], [1.13, -D + .62], [1.12, -D + .86]], n);
  pen.gloss(b, CREAM); tube(b, ring(1.135, -D + .88, n), .042, 6, true); tube(b, ring(1.14, -D + .56, n), .018, 4, true); tube(b, ring(1.05, -D + .22, n), .018, 4, true); turn(b, [[1.09, -D + .86], [1.06, -D + .5], [1.06, -D + .5], [.66, -D + .47], [.66, -D + .47], [.64, -D + .06]], n, 0, 0, 0, TAU, true);
  pen.deck(b); turn(b, [[.66, -D + .05], [0, -D + .05]], n); pen.iron(b); turn(b, [[0, -D - .06], [.5, -D - .06], [.78, -D - .02]], n);
  pen.brass(b); tube(b, [[0, -D + .05, 0], [0, -.42, 0]], .026, 8); turn(b, [[0, -D + .76], [.27, -D + .76], [.29, -D + .78], [.29, -D + .8], [.27, -D + .82], [0, -D + .82]], 18); // the pole with the plate one turns oneself by
  for (const a of [.35, 1.05, 2.1, 2.8, 3.5, 4.2, 5.2, 5.9]) tube(b, [flat(1.13, a, -D + .88), flat(1.2, a, -.86)], .017, 5, false, false);
  // the roof: eight fields, cloth in between hangs a little, with a scalloped edge that moves
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, P = (u, v) => { const g = a + v * TAU / 8, s = sin(v * PI), r = .06 + u * 1.26; return flat(r * (1 - .035 * s * u), g, -.36 - .5 * u - .05 * s * u - .06 * u * u); }, col = i & 1 ? CREAM : 0xffffff; pen.canvas(b, CREAM); if (i & 1) surf(b, P, 5, 4, { flip: true }); else { pen.plain(b, 0xffffff, .9, 1); surf(b, P, 5, 4, { flip: true }); }
    pen.flying(b, col, i & 1 ? 0 : 1); const q = v => P(1, v); surf(b, (u, v) => { const p = q(v); return [p[0], p[1] - u * (.1 + .07 * abs(sin(v * TAU))), p[2]]; }, 2, 8); }
  pen.gloss(b, RED); turn(b, [[.1, -.4], [.12, -.34], [.05, -.26], [.06, -.16]], 12); beam(b, [0, -.2, -.0], [0, .0, 0], .1, .16, .02); b.at(0, 0, 0, 0, PI / 2); turn(b, [[0, -.13], [.14, -.13], [.14, -.13], [.14, .13], [.14, .13], [0, .13]], 14); b.t = null;
  pen.lit(b); for (let i = 0; i < 16; i++) bulb(b, flat(1.27, i / 16 * TAU, -.93), .035, [0, -1, 0]);
  pen.iron(b); for (const a of [1.35, 1.8]) tube(b, [flat(1.145, a, -D + .14), flat(1.145, a, -D + .84)], .008, 4, false, false); pen.brass(b); slab(b, -.05, -D + .62, 1.12, .05, -D + .66, 1.17, .01);
}
export function gondolaFar(b) { const D = WHEEL.drop; pen.gloss(b, 0xffffff, 1); turn(b, [[0, -D], [.98, -D], [1.13, -D + .5], [1.12, -D + .9]], 10); pen.plain(b, CREAM); turn(b, [[1.3, -.98], [1.3, -.9], [.05, -.34]], 8); beam(b, [0, -D, 0], [0, .1, 0], .07, .07, 0, 'kf'); for (const a of [.8, 2.4, 3.9, 5.5]) beam(b, flat(1.12, a, -D + .8), flat(1.2, a, -.9), .04, .04, 0, 'kf'); }

// what carries it: two pairs of laced legs, the bearings, a ladder and a place to stand up there. y = 0 is the ground, f: only what shows close by
export function wheelStand(b, f) {
  const { hub, R } = WHEEL, X = 11.5; pen.steel(b, 0xe4e0d4);
  for (const z of [-1, 1]) for (const x of [-1, 1]) { girder(b, [x * X, .7, z * 5.4], [x * .55, hub - .2, z * 2.85], 1.15, .62, 15, .13, .055); }
  for (const z of [-1, 1]) { girder(b, [-7.3, 11.6, z * 4.45], [7.3, 11.6, z * 4.45], .6, .6, 9, .09, .045); beam(b, [-1.5, hub - .45, z * 2.85], [1.5, hub - .45, z * 2.85], .5, .35, .03); }
  for (const x of [-1, 1]) girder(b, [x * 9.35, 6.2, -4.9], [x * 9.35, 6.2, 4.9], .5, .5, 6, .08, .04);
  pen.gloss(b, RED); for (const z of [-1, 1]) { b.at(0, hub, z * 2.6, 0, PI / 2); turn(b, [[0, -.55], [.78, -.55], [.78, -.55], [.84, -.48], [.84, .48], [.78, .55], [.78, .55], [0, .55]], 28); b.t = null; post(b, 0, hub - .3, z * 2.75, 1.7, .5, .9, .06); }
  pen.concrete(b); for (const z of [-1, 1]) for (const x of [-1, 1]) { post(b, x * X, -.6, z * 5.4, 2.6, 1.05, 2.6, .07); post(b, x * X, .45, z * 5.4, 1.9, .2, 1.9, .05); }
  pen.zinc(f, 0x7d8182); for (const z of [-1, 1]) for (const x of [-1, 1]) { post(f, x * X, .65, z * 5.4, 1.5, .06, 1.5, .015); rivets(f, [[-.62, -.62], [0, -.62], [.62, -.62], [-.62, 0], [.62, 0], [-.62, .62], [0, .62], [.62, .62]].map(([i, j]) => [x * X + i, .71, z * 5.4 + j]), .055, [0, 1, 0], 6); }
  pen.iron(f); ladder(f, [X - .2, .8, 6.05], [.75, hub - .6, 3.35], .46, [0, 0, 1], [.98, .2, 0]);
  for (const z of [-1, 1]) { pen.iron(f); slab(f, -1.9, hub - 1.15, z * 3.3 - .62, 1.9, hub - 1.08, z * 3.3 + .62, .01); for (const x of [-1.85, 0, 1.85]) { tube(f, [[x, hub - 1.1, z * 3.88], [x, hub - .02, z * 3.88]], .022, 6); } for (const y of [-.05, -.55]) tube(f, [[-1.85, hub + y, z * 2.75], [-1.85, hub + y, z * 3.88], [1.85, hub + y, z * 3.88], [1.85, hub + y, z * 2.75]], .02, 6); for (const x of [-1.5, 1.5]) beam(f, [x, hub - 1.15, z * 3.8], [x * .5, hub - 2.6, z * 2.95], .07, .07, .01); }
  void R;
}

// ---- the Snail Derby: twelve snails on a round floor. This is what turns; y = 0 is the floor
export const DERBY = { R: 7.3, outer: 6.05, inner: 3.75, seats: [...Array.from({ length: 8 }, (_, i) => [6.05, i / 8 * TAU]), ...Array.from({ length: 4 }, (_, i) => [3.75, (i + .5) / 4 * TAU])] };
export function derby(b, far = false) {
  const { R, seats } = DERBY, n = 16, y1 = 3.75; const N = far ? 16 : 48;
  pen.deck(b); turn(b, [[R, 0], [1.4, 0]], N); pen.gloss(b, RED); turn(b, [[R - .1, -.34], [R + .06, -.32], [R + .06, -.32], [R + .06, -.07], [R + .06, -.07], [R, 0]], N); if (!far) { pen.brass(b); tube(b, ring(R + .06, -.06, N), .025, 5, true); tube(b, ring(R + .06, -.31, N), .025, 5, true); }
  // the roof: sixteen fields of cloth that sag between their ribs, boards with looking glasses round its edge, a light on every joint
  for (let i = 0; i < n; i++) { const a = i / n * TAU, g = TAU / n, P = (u, v) => { const s = sin(v * PI); return flat(.9 + u * (R + .2 - .9), a + v * g, 5.75 - 1.3 * u - .38 * sin(u * PI) * .9 - .06 * s); }; pen.canvas(b, i & 1 ? CREAM : RED); surf(b, P, far ? 2 : 7, far ? 1 : 3, { flip: true });
    const m = a + g / 2, r = (R + .2) * cos(g / 2), w = 2 * (R + .2) * sin(g / 2); b.at(cos(m) * r, 0, sin(m) * r, PI / 2 - m);
    pen.gloss(b, i & 1 ? TEAL : CREAM); if (far) { b.cb(0, y1, 0, w, .85, .06); b.t = null; continue; }
    slab(b, -w / 2, y1 - .05, -.03, w / 2, y1 + .62, .03, .01); surf(b, (u, v) => [(v - .5) * w, y1 + .6 + u * .42 * sin(v * PI) ** .7, .025], 3, 10); surf(b, (u, v) => [(v - .5) * w, y1 + .6 + u * .42 * sin(v * PI) ** .7, -.025], 3, 10, { flip: true });
    pen.gloss(b, GOLD); tube(b, Array.from({ length: 11 }, (_, k) => [(k / 10 - .5) * w, y1 + .62 + .42 * sin(k / 10 * PI) ** .7, 0]), .035, 5); beam(b, [-w / 2, y1 - .06, .02], [w / 2, y1 - .06, .02], .1, .08, .015); beam(b, [-w / 2, y1 + .6, .03], [w / 2, y1 + .6, .03], .05, .05, .01); ball(b, 0, y1 + 1.06, 0, .09, 8);
    surf(b, (u, v) => [cos(v * TAU) * (.56 + u * .07), y1 + .3 + sin(v * TAU) * (.21 + u * .06), .045], 1, 18, { flip: false }); b.s(0xdfe8ea, .03, 1); surf(b, (u, v) => [cos(v * TAU) * .57 * u, y1 + .3 + sin(v * TAU) * .22 * u, .05], 1, 18); pen.lit(b); for (let k = 0; k < 7; k++) bulb(b, [(k - 3) * w / 7, y1 - .02, .08], .035, [0, 0, 1]); b.t = null;
    pen.gloss(b, GOLD); post(b, cos(a) * (R + .2), y1 - .15, sin(a) * (R + .2), .16, 1.0, .16, .03); ball(b, cos(a) * (R + .2), y1 + .95, sin(a) * (R + .2), .11, 8); pen.lit(b, 0xffd890); ball(b, cos(a) * (R + .2), y1 - .24, sin(a) * (R + .2), .075, 6);
    pen.painted(b, CREAM); beam(b, flat(1.2, a, y1 + 1.6), flat(R + .1, a, y1 + .45), .09, .16, .012, 'kf'); }
  pen.gloss(b, GOLD); turn(b, [[.95, 5.7], [.7, 5.95], [.72, 6.1], [.35, 6.35], [.3, 6.6], [.42, 6.75], [.3, 6.95], [.06, 7.1], [.03, 7.7], [0, 7.75]], far ? 8 : 20);
  // a brass pole for every snail
  pen.brass(b); for (const [r, a] of seats) far ? beam(b, flat(r, a, 0), flat(r, a, y1 + .7), .05, .05, 0, 'kf') : tube(b, Array.from({ length: 25 }, (_, i) => { const p = flat(r, a, i / 24 * (y1 + .75)); return [p[0] + cos(i * 1.6) * .008, p[1], p[2] + sin(i * 1.6) * .008]; }), .028, 6);
}
export const derbyFar = b => derby(b, true);
// the middle that stands still: panels with paintings of a very slow race, organ pipes, and the steps round the floor
export function derbyMiddle(b, f) {
  pen.painted(b, CREAM); turn(b, [[1.32, .1], [1.32, 4.9]], 24); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, m = a + TAU / 24; b.at(cos(m) * 1.33, 0, sin(m) * 1.33, PI / 2 - m); f.at(cos(m) * 1.33, 0, sin(m) * 1.33, PI / 2 - m); pen.gloss(b, i & 1 ? BLUE : GREEN); slab(b, -.3, .5, 0, .3, 2.5, .05, .012); pen.gloss(b, GOLD); post(b, .345, .1, .03, .07, 4.7, .07, .015);
    if (i & 1) { f.s(0xdfe8ea, .03, 1); slab(f, -.22, .7, .04, .22, 2.3, .065, .02); } else { pen.brass(f); for (let k = -2; k <= 2; k++) { const h = 1.5 - abs(k) * .28; turn(f, [[.0, 1.0], [.022, 1.02], [.045, 1.2], [.045, 1.2 + h]], 8, k * .105, .1); } } b.t = f.t = null; }
  pen.gloss(b, RED); turn(b, [[1.5, 0], [1.5, .35], [1.5, .35], [1.36, .45]], 24); turn(b, [[1.36, 2.7], [1.6, 2.85], [1.6, 3.0], [1.36, 3.1]], 24); pen.lit(f); for (let i = 0; i < 24; i++) bulb(f, flat(1.61, i / 24 * TAU, 2.92), .04, flat(1, i / 24 * TAU, 0));
}

// a snail for one rider, looking along +z, its floor at y = 0. The colour of its house is the instance's
const BODY = [[-1.42, .05, .03], [-1.1, .11, .09], [-.7, .17, .16], [-.2, .22, .21], [.25, .27, .235], [.58, .40, .22], [.8, .62, .185], [.95, .90, .17], [1.05, 1.1, .185], [1.2, 1.2, .165], [1.33, 1.2, .09], [1.37, 1.2, .02]];
const shell = t => { const k = exp((t - 1) * 2.05), a = 1.2 - t * 2.55 * TAU; return [[0, .95 + sin(a) * .37 * k, -.52 + cos(a) * .37 * k], .325 * k, a]; };
export function snail(b, far = false) {
  const P = BODY.map(([z, y]) => [0, y, z]), R = BODY.map(q => q[2]), fine = far ? P : P.flatMap((p, i) => i ? [mix(P[i - 1], p, .5), p] : [p]), rad = far ? R : R.flatMap((r, i) => i ? [(R[i - 1] + r) / 2 * 1.02, r] : [r]);
  pen.gloss(b, 0xd9b98a); tube(b, fine, rad, far ? 6 : 12); surf(b, (u, v) => { const z = -1.5 + u * 2.3, w = .30 * sin(min(1, u * 1.25 + .04) * PI * .5) * (1 - max(0, u - .8) * 3) * (1 + .06 * sin(u * 40)), a = v * TAU; return [cos(a) * w, .055 + sin(a) * .055, z]; }, far ? 5 : 22, far ? 4 : 8, { flip: true });
  const nu = far ? 16 : 52, nv = far ? 5 : 12, S = (k, g) => (u, v) => { const [c, r, a] = shell(u), e = v * TAU, x = cos(e) * r * 1.12 * k, w = sin(e) * r * k + g * r; return [x, c[1] + sin(a) * w, c[2] + cos(a) * w]; };
  pen.gloss(b, 0xffffff, 1); surf(b, S(1, 0), nu, nv); if (far) return b;
  pen.gloss(b, CREAM); for (const x of [-1, 1]) tube(b, Array.from({ length: 44 }, (_, i) => { const [c, r, a] = shell(.12 + i / 43 * .88); return [x * r * .98, c[1] + sin(a) * r * .5, c[2] + cos(a) * r * .5]; }), Array.from({ length: 44 }, (_, i) => .008 + .016 * i / 43), 5); // the painted line that runs into the middle
  // eyes on stalks, a friendly mouth
  for (const x of [-1, 1]) { pen.gloss(b, 0xd9b98a); tube(b, [[x * .07, 1.27, 1.16], [x * .12, 1.5, 1.2], [x * .17, 1.7, 1.27]], [.045, .034, .03], 8); pen.gloss(b, 0xf6f1e6); ball(b, x * .175, 1.76, 1.285, .078, 12); pen.gloss(b, 0x15181c); ball(b, x * .18, 1.765, 1.33, .045, 10); pen.gloss(b, 0xd9b98a); tube(b, [[x * .05, 1.14, 1.32], [x * .09, 1.1, 1.42]], [.022, .018], 6); }
  pen.gloss(b, 0x7a3b2c); tube(b, Array.from({ length: 9 }, (_, i) => { const a = PI * (.2 + .6 * i / 8); return [cos(a) * .115, 1.16 - sin(a) * .06, 1.335 - abs(cos(a)) * .035]; }), .011, 5);
  // the saddle on its neck, with a blanket, stirrups and a bridle
  pen.gloss(b, TEAL); surf(b, (u, v) => { const a = (v - .5) * 2.3, z = .1 + u * .44, r = .262 + .012; return [sin(a) * r, .27 + (z - .25) * .36 + cos(a) * r, z]; }, 5, 10, { flip: true }); pen.plain(b, 0x5a3222, .5); surf(b, (u, v) => { const a = (v - .5) * 1.7, z = .14 + u * .36; return [sin(a) * .2, .345 + (z - .25) * .36 + cos(a) * .2 + .05 * (2 * u - 1) ** 2, z]; }, 6, 8, { flip: true });
  pen.brass(b); for (const x of [-1, 1]) { tube(b, [[x * .26, .34, .32], [x * .3, .12, .4]], .01, 5); tube(b, [[x * .24, .1, .4], [x * .36, .1, .4]], .016, 5); } tube(b, ring(.2, 0, 12).map(([x, , z]) => [x, .95 + z * .12, .97 + z * .55]), .014, 5, true);
  return b;
}
export const snailFar = b => snail(b, true);

// ---- the Corkscrew: a wooden tower with a slide wound round it. b: always, f: near by
export function corkscrew(b, f) {
  const { h, r } = CORK, n = 20; pen.brick(b); turn(b, [[3.6, -.8], [3.6, .32], [3.6, .32], [3.2, .38]], 40); pen.dressed(b); turn(b, [[3.68, .3], [3.68, .42], [3.68, .42], [3.1, .44]], 40);
  for (let i = 0; i < n; i++) { const a = i / n * TAU; pen.siding(b, i & 1 ? CREAM : RED); turn(b, [[r(0), .4], [r(h), h]], 3, 0, 0, a, a + TAU / n); }
  pen.gloss(b, GOLD); for (const y of [.55, 5.4, 10.6, 15.6]) { const q = r(y); turn(b, [[q, y - .16], [q + .08, y - .12], [q + .1, y - .02], [q + .05, y + .06], [q + .09, y + .1], [q, y + .16]], 40); }
  // the slide: a floor of smooth boards that leans inwards, painted sides, a round rim that hands have polished
  const N = 128, S = (p, q, k, o, m = 1) => surf(b, (u, v) => { const g = p[0] + (q[0] - p[0]) * v, y = p[1] + (q[1] - p[1]) * v; return cork(u, g, y); }, N, m, o);
  b.s(0xb98a52, .28, 0, 1); S([-.42, -.02], [.44, .1], 0, { flip: false }, 3); pen.painted(b, CREAM); S([-.44, .22], [-.42, -.02], 0, {}); S([.44, .1], [.5, .5], 0, {}); pen.painted(b, RED); S([.5, .5], [.52, -.14], 0, {}); S([-.5, -.16], [-.46, .22], 0, {}); pen.timber(b); S([.52, -.14], [-.5, -.16], 0, {});
  const rim = (o, y) => Array.from({ length: N + 1 }, (_, i) => cork(i / N, o, y)); pen.gloss(b, GOLD); tube(b, rim(.5, .52), .04, 6); tube(b, rim(-.45, .24), .032, 5);
  pen.timber(f); for (let i = 1; i < 62; i++) { const t = i / 62, a = CORK.a0 + t * CORK.turns * TAU, o = cork(t, .46, -.18), y = o[1], q = r(y - .9) - .02; beam(f, [cos(a) * r(y), y, sin(a) * r(y)], o, .09, .13, .01); beam(f, [cos(a) * q, y - .95, sin(a) * q], [cos(a) * (r(y) + 1.0), y - .05, sin(a) * (r(y) + 1.0)], .07, .1, .01); }
  // windows with somebody's lamp behind them
  for (const [a, y] of [[.5, 3.6], [2.3, 5.9], [3.9, 7.4], [5.5, 8.7], [1.2, 9.6], [2.9, 11.2], [4.6, 12.4], [.1, 13.6]]) { const q = r(y) + .02; b.at(cos(a) * q, y, sin(a) * q, PI / 2 - a); pen.painted(b, CREAM); slab(b, -.42, -.55, -.06, .42, .55, .07, .015); pen.pane(b); slab(b, -.3, -.42, .02, .3, .42, .085, .004); f.at(cos(a) * q, y, sin(a) * q, PI / 2 - a); pen.painted(f, CREAM); beam(f, [0, -.42, .09], [0, .42, .09], .045, .035, .006); beam(f, [-.3, .04, .09], [.3, .04, .09], .045, .035, .006); slab(f, -.52, -.66, -.02, .52, -.56, .16, .015); slab(f, -.5, .56, -.02, .5, .64, .13, .015); pen.painted(f, GREEN); for (const x of [-1, 1]) { slab(f, x * .62 - .19, -.5, .03, x * .62 + .19, .5, .07, .012); for (let k = 0; k < 8; k++) slab(f, x * .62 - .15, -.42 + k * .11, .065, x * .62 + .15, -.345 + k * .11, .085, .01); } b.t = f.t = null; }
  // the gallery on top
  const R = 3.05; pen.deck(b); turn(b, [[1.2, 15.72], [R, 15.72]].reverse(), 36); pen.painted(b, RED); turn(b, [[1.95, 15.3], [R - .1, 15.5], [R, 15.56], [R, 15.56], [R, 15.73]], 36); pen.painted(f, CREAM); for (let i = 0; i < 40; i++) { const a = CORK.a0 + .28 + i / 39 * (TAU - .62); turn(f, [[.035, 0], [.05, .06], [.022, .14], [.045, .38], [.05, .46], [.022, .7], [.04, .84], [.035, .9]].map(([q, y]) => [q, y + 15.73]), 6, cos(a) * (R - .1), sin(a) * (R - .1)); }
  pen.painted(b, CREAM); tube(b, ring(R - .1, 16.68, 44, 0, 0, CORK.a0 + .26, CORK.a0 + TAU - .32), .055, 6); for (const a of [CORK.a0 + .26, CORK.a0 - .32]) post(b, cos(a) * (R - .1), 15.72, sin(a) * (R - .1), .14, 1.15, .14, .02);
  pen.siding(b, CREAM); turn(b, [[1.25, 15.72], [1.25, 18.3]], 24); pen.pane(b); for (const a of [1.2, 3.3, 5.4]) { b.at(cos(a) * 1.27, 17.2, sin(a) * 1.27, PI / 2 - a); slab(b, -.24, -.4, -.05, .24, .4, .04, .01); b.t = null; }
  for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * TAU; pen.painted(b, CREAM); post(b, cos(a) * 2.5, 15.72, sin(a) * 2.5, .11, 2.55, .11, .015); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; pen.copper(b, i & 1 ? 0xd9d2bd : 0x5f8f80); turn(b, [[2.95, 18.2], [2.95, 18.3], [2.95, 18.3], [2.55, 18.55], [1.75, 19.1], [1.55, 19.6], [1.68, 20.2], [1.5, 20.9], [.95, 21.5], [.42, 22.0], [.16, 22.6]], 3, 0, 0, a, a + TAU / 16); } pen.painted(b, CREAM); turn(b, [[0, 18.24], [2.94, 18.2]].reverse(), 32, 0, 0, 0, TAU, false);
  pen.brass(b); turn(b, [[.16, 22.6], [.24, 22.75], [.1, 22.9], [.05, 23.2], [.03, 25.6], [0, 25.6]], 10); ball(b, 0, 25.65, 0, .1, 10); pen.flying(b, RED); cloth(b, [.03, 25.4, 0], [.03, 24.5, 0], [1.9, -.12, .1], 9, 3, v => 1 - .0 * v);
  pen.lit(f); for (let i = 0; i < 24; i++) bulb(f, flat(2.9, i / 24 * TAU, 18.17), .05, [0, -1, 0]);
  // the door below, its three steps, mats of coconut fibre, and what the tower is called
  const A = -PI / 2 - .62, D = r(1.2); b.at(cos(A) * D, .42, sin(A) * D, PI / 2 - A); f.at(cos(A) * D, .42, sin(A) * D, PI / 2 - A); pen.painted(b, CREAM); slab(b, -.72, 0, -.25, .72, 2.35, .12, .02); pen.painted(b, GREEN); slab(b, -.52, .02, .0, .52, 2.12, .15, .01); pen.painted(f, 0x335a46); for (const x of [-.26, .26]) for (const [p, q] of [[.18, .95], [1.1, 1.95]]) slab(f, x - .19, p, .14, x + .19, q, .172, .02); pen.brass(f); ball(f, .42, 1.0, .19, .045, 10); for (const y of [.35, 1.7]) slab(f, -.54, y, .14, -.3, y + .05, .17, .008);
  pen.dressed(b); slab(b, -.95, -.2, .1, .95, 0, .75, .03); slab(b, -1.15, -.42, .1, 1.15, -.19, 1.15, .03); b.t = f.t = null;
  for (let i = 0; i < 9; i++) { const p = [cos(A + .42) * 4.5, .02 + i * .055, sin(A + .42) * 4.5]; f.at(p[0], p[1], p[2], i * .23); pen.plain(f, i & 1 ? 0x9a7443 : 0xa88350, .98); slab(f, -.3, 0, -.6, .3, .05, .6, .02); f.t = null; }
}

// ---- where the band plays
export function bandstand(b, f) {
  const n = 8, R = 4.7, H = .95, T = 4.5, g = TAU / n, V = i => flat(R, (i + .5) * g, 0);
  pen.brick(b); for (let i = 0; i < n; i++) { const [x, , z] = V(i), [u, , w] = V(i + 1); b.quad([u, -.6, w], [x, -.6, z], [x, H - .14, z], [u, H - .14, w]); } pen.dressed(b); turn(b, [[R + .02, H - .14], [R + .14, H - .1], [R + .14, H - .1], [R + .14, H], [R + .14, H], [R - .4, H]], n, 0, 0, g / 2, TAU + g / 2);
  pen.deck(b); turn(b, [[R - .3, H], [0, H]], n, 0, 0, g / 2, TAU + g / 2);
  for (let i = 0; i < n; i++) { const [x, , z] = V(i), k = .955, c = [x * k, z * k]; pen.iron(b, 0x2c4a40); turn(b, [[.16, H], [.16, H + .1], [.16, H + .1], [.11, H + .16], [.12, H + .5], [.075, H + .62], [.062, H + 2.7], [.1, H + 2.8], [.075, H + 2.9], [.14, H + 3.15], [.16, H + 3.25], [.16, T - .1]], 12, ...c);
    const [u, , w] = V(i + 1), d = [u * k, w * k], P = (t, y) => [c[0] + (d[0] - c[0]) * t, y, c[1] + (d[1] - c[1]) * t]; pen.iron(b, 0x2c4a40); beam(b, P(0, T - .12), P(1, T - .12), .14, .2, .02);
    pen.iron(f, 0x2c4a40); for (const s of [0, 1]) { const e = t => s ? 1 - t : t; tube(f, Array.from({ length: 9 }, (_, j) => { const q = j / 8 * PI / 2; return P(e(.03 + .3 * (1 - cos(q))), H + 2.75 + .72 * sin(q)); }), .022, 6); tube(f, Array.from({ length: 15 }, (_, j) => { const q = j / 14 * TAU * 1.25, r = .16 * (1 - j / 17); return P(e(.13 + cos(q) * r / 3.6), H + 3.18 + sin(q) * r); }), .012, 5); }
    for (let j = 0; j < 13; j++) { const t = .08 + j / 12 * .84; beam(f, P(t, T - .22), P(t, T - .42 - .1 * (j & 1)), .03, .03, 0, 'kf'); } beam(f, P(.04, T - .4), P(.96, T - .4), .025, .025, 0, 'kf');
    if (i === 5) continue; /* the way up */ tube(f, [P(.03, H + .95), P(.97, H + .95)], .035, 7); beam(f, P(.03, H + .12), P(.97, H + .12), .035, .035, .005); for (let j = 1; j < 12; j++) { const t = j / 12; tube(f, [P(t, H + .12), P(t, H + .95)], .011, 5, false, false); if (j % 3 === 0) tube(f, ring(.09, 0, 10).map(([x, , y]) => { const p = P(t + x / 3.6, H + .53 + y); return p; }), .011, 4, true); } }
  // the roof, like a bell, standing seams from its cornice to the little lantern
  const pr = [[R + .55, T], [R + .6, T + .1], [R + .6, T + .1], [R + .25, T + .3], [R - 1.0, T + .72], [R - 2.3, T + 1.35], [1.35, T + 2.15], [.85, T + 2.8], [.72, T + 3.2]]; pen.copper(b, 0x6b9a88); turn(b, pr, 48); pen.painted(b, CREAM); turn(b, [[R + .55, T], [.2, T + .25]], 24); pen.gloss(b, CREAM); turn(b, [[R + .42, T - .16], [R + .56, T - .04], [R + .56, T]], 48);
  pen.copper(f, 0x5c8a7a); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; tube(f, pr.slice(2).map(([q, y]) => flat(q, a, y + .012)), .018, 4, false, false); }
  pen.painted(b, CREAM); turn(b, [[.72, T + 3.2], [.8, T + 3.25], [.62, T + 3.32], [.62, T + 3.95], [.85, T + 4.02], [.85, T + 4.08]], 16); pen.copper(b, 0x6b9a88); turn(b, [[.85, T + 4.08], [.6, T + 4.35], [.25, T + 4.7], [.08, T + 5.1]], 16); pen.brass(b); turn(b, [[.08, T + 5.1], [.03, T + 5.3], [.02, T + 6.1]], 8); ball(b, 0, T + 5.35, 0, .1, 10);
  pen.pane(f); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; f.at(cos(a) * .62, T + 3.42, sin(a) * .62, PI / 2 - a); slab(f, -.15, 0, -.02, .15, .42, .02, .02); f.t = null; }
  pen.brass(f); tube(f, [[0, T + .2, 0], [0, T - .55, 0]], .015, 6); pen.lit(f, 0xffe6bc); ball(f, 0, T - .75, 0, .2, 14); pen.lit(f); for (let i = 0; i < 40; i++) bulb(f, flat(R + .5, i / 40 * TAU, T - .06), .04, [0, -1, 0]);
}

// ---- small things
export function chair(b) { pen.timber(b, 0xd9b48a); turn(b, [[0, .43], [.19, .43], [.205, .445], [.205, .465], [.19, .48], [0, .48]], 14); for (const [x, z] of [[-.15, -.15], [.15, -.15]]) tube(b, [[x * 1.25, 0, z * 1.25], [x, .44, z]], .015, 6); tube(b, [[-.2, 0, .2], [-.16, .45, .17], [-.17, .82, .22], [-.09, .93, .235], [.09, .93, .235], [.17, .82, .22], [.16, .45, .17], [.2, 0, .2]], .016, 6); tube(b, [[-.1, .48, .18], [-.09, .75, .215], [0, .84, .225], [.09, .75, .215], [.1, .48, .18]], .011, 5); tube(b, ring(.155, .2, 12), .009, 4, true); }
export function musicStand(b) { pen.iron(b, 0x1b1d20); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; tube(b, [flat(.26, a, .01), [0, .26, 0]], .009, 5); } tube(b, [[0, .1, 0], [0, 1.05, 0]], .011, 6); b.at(0, 1.05, .02, 0, -1.25); slab(b, -.25, -.02, -.02, .25, .01, .32, .006); pen.plain(b, 0xf2ecda, .9); slab(b, -.2, .012, .02, -.005, .018, .28, .002); slab(b, .005, .012, .02, .2, .018, .28, .002); b.t = null; }
export function bigDrum(b) { b.at(0, .52, 0, 0, PI / 2); pen.gloss(b, RED); turn(b, [[.46, -.19], [.46, .19]], 28); pen.gloss(b, GOLD); for (const y of [-.2, .2]) turn(b, [[.455, y - .025], [.49, y - .02], [.49, y + .02], [.455, y + .025]], 28); pen.plain(b, 0xf1ead6, .75); turn(b, [[0, -.2], [.455, -.195]], 28); turn(b, [[.455, .195], [0, .2]], 28); b.t = null; pen.rope(b, 0xe8dfc8); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, c = (i + .5) / 16 * TAU, e = (i + 1) / 16 * TAU, q = (g, z) => [cos(g) * .475, .52 + sin(g) * .475, z]; beam(b, q(a, -.18), q(c, .18), .01, .01, 0, 'kf'); beam(b, q(c, .18), q(e, -.18), .01, .01, 0, 'kf'); } pen.timber(b); for (const x of [-.3, .3]) beam(b, [x, 0, -.24], [x * .8, .2, .2], .05, .05, .008); pen.plain(b, 0x23262a, .8); write(b, 'SUNDAY', 0, .52, .205, .12); }
// a bench of cast iron and boards, for two or for one and a lunch; looks along +z
export function bench(b) { for (const x of [-.78, .78]) { pen.iron(b, 0x24352f); tube(b, [[x, 0, .24], [x, .2, .27], [x, .42, .24]], [.03, .02, .024], 6); tube(b, [[x, 0, -.3], [x, .22, -.2], [x, .43, -.2], [x, .9, -.36]], [.03, .02, .024, .018], 6); beam(b, [x, .415, .28], [x, .415, -.22], .05, .035, .008); tube(b, [[x, .42, .26], [x, .62, .3], [x, .67, .12], [x, .66, -.27]], .018, 6); tube(b, Array.from({ length: 11 }, (_, j) => { const q = j / 10 * TAU, r = .075 * (1 - j / 14); return [x, .27 + sin(q) * r, .02 + cos(q) * r]; }), .011, 5); } pen.oldwood(b, 0xd8c3a0); for (let i = 0; i < 6; i++) slab(b, -.92, .435, -.17 + i * .082, .92, .465, -.1 + i * .082, .008); for (let i = 0; i < 5; i++) { b.at(0, .54 + i * .082, -.245 - i * .03, 0, -.35); slab(b, -.92, 0, -.012, .92, .066, .014, .008); b.t = null; } }
bench.far = b => { pen.oldwood(b, 0xd8c3a0); b.box(-.92, .42, -.18, .92, .47, .3); b.box(-.92, .5, -.36, .92, .92, -.28); pen.iron(b); for (const x of [-.78, .78]) b.box(x - .03, 0, -.3, x + .03, .45, .26); }; bench.near = 45; bench.max = 200;
// a lamp post of cast iron with a lantern
export function ironLamp(b) { pen.iron(b, 0x24352f); turn(b, [[.24, 0], [.24, .12], [.24, .12], [.17, .2], [.18, .46], [.1, .62], [.12, .7], [.075, .8], [.055, 1.0], [.05, 2.6], [.085, 2.68], [.05, 2.76], [.042, 3.25], [.07, 3.32], [.1, 3.42]], 12); beam(b, [-.38, 2.72, 0], [.38, 2.72, 0], .032, .032, .006); for (const x of [-.4, .4]) ball(b, x, 2.72, 0, .045, 8); for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * TAU, c = (i + 1.5) / 4 * TAU; tube(b, [flat(.13, a, 3.42), flat(.225, a, 3.86)], .012, 5); tube(b, [flat(.225, a, 3.86), flat(.225, c, 3.86)], .014, 5); tube(b, [flat(.13, a, 3.42), flat(.13, c, 3.42)], .012, 5); } turn(b, [[.24, 3.85], [.25, 3.9], [.13, 4.02], [.07, 4.1], [.075, 4.16], [.02, 4.22], [.015, 4.36], [0, 4.38]], 12); pen.lit(b, 0xffe0a8, .9); turn(b, [[.115, 3.43], [.205, 3.85]], 4, 0, 0, PI / 4, TAU + PI / 4); }
ironLamp.far = b => { pen.iron(b, 0x24352f); b.cyl([0, 0, 0], [0, .7, 0], .2, .1, 6, 0); b.cyl([0, .7, 0], [0, 3.42, 0], .06, .05, 5, 0); b.cyl([0, 3.86, 0], [0, 4.2, 0], .24, .03, 5, 0); pen.lit(b, 0xffe0a8, .9); b.cyl([0, 3.42, 0], [0, 3.86, 0], .12, .21, 4, 0); }; ironLamp.near = 48; ironLamp.max = 420;
// a folding chair of beech and striped canvas; the stripes are the instance's
export function deckChair(b) { pen.timber(b, 0xe0be92); for (const x of [-.29, .29]) { beam(b, [x, 0, .52], [x, .98, -.42], .028, .045, .008); beam(b, [x * .86, 0, -.38], [x * .86, .56, .42], .028, .045, .008); beam(b, [x * 1.05, .36, -.5], [x * .95, .42, .02], .024, .036, .006); } for (const [y, z, x] of [[.97, -.41, .3], [.03, .5, .3], [.55, .41, .26], [.03, -.36, .26], [.36, -.49, .31]]) tube(b, [[-x, y, z], [x, y, z]], .017, 6); for (let i = 0; i < 6; i++) { if (i & 1) pen.canvas(b, 0xf0e8d2); else pen.plain(b, 0xffffff, .95, 1); surf(b, (u, v) => { const t = u; return [-.255 + (i + v) * .085, .955 + (.555 - .955) * t - .34 * sin(t * PI) * (1 - .25 * t) + .02, -.4 + .8 * t - .02]; }, 10, 1, { flip: true }); } }
deckChair.far = b => { pen.plain(b, 0xffffff, .95, 1); b.quad([-.25, .3, .1], [.25, .3, .1], [.25, .96, -.4], [-.25, .96, -.4]); b.quad([-.25, .56, .4], [.25, .56, .4], [.25, .3, .1], [-.25, .3, .1]); pen.timber(b, 0xe0be92); for (const x of [-.28, .28]) { beam(b, [x, 0, .52], [x, .98, -.42], .04, .04, 0, 'kf'); beam(b, [x, 0, -.38], [x, .56, .42], .04, .04, 0, 'kf'); } }; deckChair.near = 32; deckChair.max = 170;
// a sunshade, 2.3 m across, a little askew in the sand
export function sunshade(b) { const L = p => [p[0] + p[1] * .1, p[1], p[2]]; pen.timber(b, 0xe6cfa8); tube(b, [L([0, -.2, 0]), L([0, 2.25, 0])], .02, 8); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, P = (u, v) => { const s = sin(v * PI); return L(flat(u * 1.15 * (1 - .05 * s * u), a + v * TAU / 8, 2.22 - .1 * u - .36 * u * u - .035 * s * u)); }; if (i & 1) pen.canvas(b, 0xf4eddb); else pen.plain(b, 0xffffff, .95, 1); surf(b, P, 5, 4, { flip: true }); if (i & 1) pen.flying(b, 0xf4eddb); else pen.flying(b, 0xffffff, 1); surf(b, (u, v) => { const p = P(1, v); return [p[0], p[1] - u * (.07 + .05 * sin(v * PI)), p[2]]; }, 2, 5); pen.zinc(b); tube(b, [0, .35, .7, 1].map(u => { const p = P(u, 0); return [p[0], p[1] - .012, p[2]]; }), .006, 4, false, false); } pen.gloss(b, 0xffffff, 1); ball(b, .227, 2.27, 0, .035, 8); }
sunshade.far = b => { pen.timber(b, 0xe6cfa8); beam(b, [0, 0, 0], [.22, 2.2, 0], .04, .04, 0, 'kf'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = (i + 1) / 8 * TAU; pen.plain(b, i & 1 ? 0xf4eddb : 0xffffff, .95, i & 1 ? 0 : 1); const p = flat(1.15, a, 1.72), q = flat(1.15, c, 1.72); b.tri([.22, 2.22, 0], [p[0] + .18, p[1], p[2]], [q[0] + .18, q[1], q[2]]); } }; sunshade.near = 40; sunshade.max = 400;
// a hut to change in, on short stilts; its paint is the instance's
export function beachHut(b, far = false) {
  const W = 1.05, D = 1.25, H = 2.2, T = 3.15, y = .5; pen.oldwood(b); if (!far) for (const x of [-W + .1, W - .1]) for (const z of [-D + .1, .2, D - .1, D + .75]) post(b, x, -.4, z, .13, y + .36, .13, .012, 'b'); slab(b, -W - .03, y - .1, -D, W + .03, y, D + .9, far ? 0 : .012);
  b.s(0xffffff, .7, 0, 1, 1); const wall = (p, q) => { for (let i = 0; i < (far ? 1 : 15); i++) { const h = (far ? H : H / 15), y0 = y + i * h; const n = [q[1] - p[1], 0, p[0] - q[0]], l = sqrt(n[0] ** 2 + n[2] ** 2), e = far ? 0 : .016; b.quad([p[0] + n[0] / l * e, y0, p[1] + n[2] / l * e], [q[0] + n[0] / l * e, y0, q[1] + n[2] / l * e], [q[0], y0 + h, q[1]], [p[0], y0 + h, p[1]], [i * .145, 0, i * .145 + .13, 2]); } };
  wall([W, D], [W, -D]); wall([-W, -D], [-W, D]); wall([W, -D], [-W, -D]); wall([-W, D], [W, D]); for (const z of [D, -D]) b.tri([z > 0 ? -W : W, y + H, z], [z > 0 ? W : -W, y + H, z], [0, y + T, z], [0, 0, z > 0 ? 1 : -1]);
  pen.shingle(b); const E = .2, k = (T - H) / W; for (const x of [-1, 1]) { const p = [x * (W + E), y + H - k * E + .06], q = [0, y + T + .06]; b.quad([p[0], p[1], x > 0 ? D + .85 : -D - .2], [p[0], p[1], x > 0 ? -D - .2 : D + .85], [q[0], q[1], x > 0 ? -D - .2 : D + .85], [q[0], q[1], x > 0 ? D + .85 : -D - .2]); if (!far) { pen.timber(b); b.quad([p[0], p[1] - .06, x > 0 ? -D - .2 : D + .85], [p[0], p[1] - .06, x > 0 ? D + .85 : -D - .2], [q[0], q[1] - .06, x > 0 ? D + .85 : -D - .2], [q[0], q[1] - .06, x > 0 ? -D - .2 : D + .85]); pen.shingle(b); } }
  pen.gloss(b, 0xf3efe4); for (const z of [D + .86, -D - .21]) for (const x of [-1, 1]) beam(b, [x * (W + E + .02), y + H - k * E, z], [0, y + T + .04, z], .035, .17, far ? 0 : .01); if (far) return b;
  for (const x of [-1, 1]) for (const z of [-D, D]) post(b, x * W, y, z, .09, H, .09, .012); beam(b, [-W, y + H - .02, D + .02], [W, y + H - .02, D + .02], .05, .12, .01); for (const x of [-W + .04, W - .04]) { post(b, x, y, D + .82, .08, H - .12, .08, .012); beam(b, [x, y + H - .5, D + .8], [x, y + H - .12, D + .42], .05, .05, .008); }
  // fretwork in the gable, a door in two halves, a rail, two steps
  for (let i = -5; i <= 5; i++) { const x = i * .19, h = T - abs(x) * k - .1; slab(b, x - .055, y + h - .3, D + .84, x + .055, y + h - .04, D + .865, .01); } for (const x of [-1, 1]) { slab(b, x * .37 - .35, y + .04, D, x * .37 + .35, y + 1.95, D + .05, .012); for (const q of [.3, 1.0, 1.65]) slab(b, x * .37 - .33, y + q, D + .04, x * .37 + .33, y + q + .1, D + .07, .01); } pen.iron(b); for (const x of [-1, 1]) for (const q of [.34, 1.69]) beam(b, [x * .72, y + q, D + .078], [x * .36, y + q, D + .078], .012, .035, .003); pen.brass(b); slab(b, -.05, y + 1.02, D + .06, .05, y + 1.13, D + .1, .012); pen.plain(b, 0xf3efe4); beam(b, [-W + .04, y + .85, D + .82], [-.45, y + .85, D + .82], .05, .06, .01); beam(b, [.45, y + .85, D + .82], [W - .04, y + .85, D + .82], .05, .06, .01); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) beam(b, [s * (.52 + i * .14), y, D + .82], [s * (.52 + i * .14), y + .84, D + .82], .028, .028, 0, 'kf'); pen.deck(b); slab(b, -.42, y - .34, D + .9, .42, y - .28, D + 1.2, .012); slab(b, -.42, y - .17, D + .88, .42, y - .11, D + 1.05, .012);
  return b;
}
beachHut.far = b => beachHut(b, true); beachHut.near = 60; beachHut.max = 900;
void ladder; void hang; void wide;

// ---- the hammer and the bell: how high it goes depends on nothing at all. y = 0 is the ground, the front looks along +z
export const STRIKER = { x0: 1.05, x1: 6.15, z: .16 };
export function striker(b, f) {
  pen.deck(b); slab(b, -1.0, -.2, -.55, 1.0, .14, 1.5, .02); pen.gloss(b, BLUE); slab(b, -.36, .14, -.1, .36, 6.3, .08, .02); pen.gloss(b, GOLD); for (const x of [-.4, .4]) beam(b, [x, .14, 0], [x, 6.35, 0], .1, .22, .02); post(b, 0, 6.3, 0, 1.15, .14, .42, .03);
  for (const s of [-1, 1]) { pen.timber(b); beam(b, [s * .3, 4.2, -.1], [s * .75, -.15, -1.5], .1, .1, .015); } pen.iron(b, 0x3a3f42); slab(b, -.05, .3, .08, .05, 6.0, .115, .006);
  pen.brass(b); b.at(0, 6.92, .02, 0); turn(b, [[.02, .34], [.1, .32], [.15, .24], [.2, .02], [.3, -.16], [.34, -.2], [.34, -.2], [.3, -.2], [.18, -.0], [.1, .2]], 20); b.t = null; tube(b, [[-.44, 6.4, .02], [-.44, 7.3, .02], [.44, 7.3, .02], [.44, 6.4, .02]], .035, 7);
  pen.iron(b, 0x2d3236); turn(b, [[.17, .14], [.17, .3], [.15, .34], [.15, .34], [0, .34]], 16, 0, 1.0); pen.gloss(f, RED); turn(f, [[.145, .345], [.145, .36], [0, .36]], 16, 0, 1.0); pen.iron(f); beam(f, [0, .24, .85], [0, .24, .1], .08, .05, .01);
  // how strong one is
  [['KITTEN', 1.7, 0x7fb0b8], ['POSTMAN', 2.75, 0xe8dcc0], ['AN OX', 3.8, 0xe0a63c], ['TWO OXEN', 4.85, 0xd9682e], ['THE GIANT', 5.75, 0xf4ecd0]].forEach(([t, y, c]) => { pen.plain(f, c, .7); write(f, t, .0, y, .09, .1); slab(f, -.33, y - .1, .08, -.08, y - .085, .09, .002); slab(f, .08, y - .1, .08, .33, y - .085, .09, .002); });
  pen.lit(f); for (const s of [-1, 1]) for (let i = 0; i < 17; i++) bulb(f, [s * .4, .5 + i * .34, .115], .034, [0, 0, 1]);
  // the hammer leans where the last guest has left it
  b.at(.8, .14, .75, .5, -.28); f.at(.8, .14, .75, .5, -.28); pen.timber(b, 0xd8b890); tube(b, [[0, .16, 0], [0, 1.05, 0]], .021, 7); pen.timber(b, 0xa98a66); b.t = null; f.t = null; b.at(.8, .3, .75, .5, PI / 2); turn(b, [[0, -.17], [.1, -.17], [.115, -.14], [.115, .14], [.1, .17], [0, .17]], 14); b.t = null;
}
export function puck(b) { pen.gloss(b, 0xd9402e); slab(b, -.13, -.07, 0, .13, .07, .06, .015); pen.brass(b); slab(b, -.05, -.04, .06, .05, .04, .075, .008); }

// ---- the balloon cart. The balloons stand in the wind, and no two of them have the same height
export function balloonCart(b, f, R) {
  pen.gloss(b, TEAL); slab(b, -.75, .5, -.42, .75, .95, .42, .03); pen.gloss(b, GOLD); for (const y of [.5, .95]) for (const z of [-.42, .42]) beam(b, [-.76, y, z], [.76, y, z], .05, .05, .01); pen.timber(b); beam(b, [.7, .85, -.3], [1.35, .95, -.3], .05, .05, .01); beam(b, [.7, .85, .3], [1.35, .95, .3], .05, .05, .01); tube(b, [[1.33, .95, -.32], [1.33, .95, .32]], .028, 7);
  for (const z of [-.5, .5]) { b.at(-.2, .43, z, 0, PI / 2); pen.gloss(b, RED); tube(b, ring(.4, 0, 28), .03, 6, true); for (let i = 0; i < 6; i++) beam(b, [0, 0, 0], [cos(i / 6 * TAU) * .39, 0, sin(i / 6 * TAU) * .39], .035, .03, .006); turn(b, [[0, -.05], [.07, -.05], [.07, .05], [0, .05]], 12); b.t = null; } pen.iron(b); tube(b, [[-.2, .43, -.5], [-.2, .43, .5]], .02, 6); beam(b, [.55, 0, 0], [.55, .5, 0], .05, .05, .01);
  pen.painted(b, CREAM); tube(b, [[0, .95, 0], [0, 2.1, 0]], .025, 7); pen.plain(f, CREAM, .6); f.at(0, .72, .425); write(f, 'TAKE ONE. LET IT GO.', 0, .02, .01, .085); f.t = null;
  const col = [0xd9402e, 0xf0b93a, 0x3b8783, 0x2f6f9c, 0xe9e2d2, 0xd9826a, 0x7d5a86]; for (let i = 0; i < 23; i++) { const a = i * 2.4, r = .12 + sqrt(i) * .17, x = cos(a) * r, z = sin(a) * r, y = 3.0 + R() * .9 - r * .35; pen.gloss(b, col[i % 7]); turn(b, [[.012, y - .245], [.03, y - .22], [.12, y - .12], [.175, y + .02], [.165, y + .12], [.1, y + .195], [0, y + .22]], 12, x, z); pen.rope(f, 0xf2ead8); tube(f, hang([0, 1.95 + (i % 5) * .03, 0], [x, y - .24, z], .04, 4), .004, 3, false, false); }
}
// ---- the circus: a tent of sixteen fields, R wide, its door along +z. Inside: a ring, benches, and a table under one lamp
export const TENT = { R: 9, h: 3.1, top: 8.4, door: .34 };
export function circus(b, f) {
  const { R, h, top, door } = TENT, n = 16, g0 = PI / 2, cols = [RED, CREAM], G = TAU / n;
  const roof = (u, a, s) => { const r = .28 + u * (R + .55 - .28), sag = .5 * sin(u * PI), y = top + (h + .15 - top) * u - sag - .10 * s * sin(u * PI * .9); return [cos(a) * r * (1 - .02 * s * u), y, sin(a) * r * (1 - .02 * s * u)]; };
  for (let i = 0; i < n; i++) { const a = g0 + (i - .5) * G, P = (u, v) => roof(u, a + v * G, sin(v * PI)); pen.canvas(b, cols[i & 1]); surf(b, P, 12, 4, { flip: true });
    pen.flying(b, cols[i + 1 & 1]); surf(b, (u, v) => { const p = P(1, v); return [p[0], p[1] - u * (.24 + .16 * abs(sin(v * TAU))), p[2]]; }, 2, 12);
    // the wall: cloth that bulges a little between its poles. The way in is where two halves are tied back
    const m = a + G / 2, open = abs(((m - g0 + PI * 3) % TAU) - PI) < door, W = (u, v) => { const r = R + .12 * sin(v * PI) * sin(u * PI), t = a + v * G; return [cos(t) * r, .02 + (h - .02) * u, sin(t) * r]; };
    if (!open) { pen.canvas(b, cols[i & 1]); surf(b, W, 4, 4); }
    pen.painted(b, CREAM); const c = [cos(a) * R, 0, sin(a) * R]; if (!open || i % 2) tube(b, [c, [c[0], h + .1, c[2]]], .06, 8); pen.gloss(b, GOLD); ball(b, c[0] * 1.06, h + .3, c[2] * 1.06, .1, 8);
    const e = [cos(a) * (R + 3.6), .05, sin(a) * (R + 3.6)]; pen.rope(b); if (abs(((a - g0 + PI * 3) % TAU) - PI) > .3) { tube(b, [[c[0] * 1.05, h + .1, c[2] * 1.05], e], .016, 4, false, false); pen.timber(f); tube(f, [[e[0], .35, e[2]], [e[0] * .985, -.3, e[2] * .985]], .04, 6); } }
  for (const s of [-1, 1]) { const w = u => u < .42 ? .5 - u * .85 : .143 + 1.6 * ((u - .42) / .58) ** 2; pen.canvas(b, RED); surf(b, (u, v) => [-s * (1.756 - v * w(u)), .05 + (h - .1) * u, R * .981 + .07 + .05 * sin(v * 16) * (1.1 - u)], 10, 10); pen.brass(b); tube(b, [[-s * 1.8, .05 + (h - .1) * .42, R], [-s * 1.58, .02 + (h - .1) * .42, R + .02]], .035, 6); }
  pen.gloss(b, GOLD); turn(b, [[.34, top - .1], [.36, top + .1], [.2, top + .3], [.09, top + .45], [.07, top + 2.3], [0, top + 2.3]], 12); pen.flying(b, GOLD); cloth(b, [.07, top + 2.2, 0], [.07, top + 1.5, 0], [1.5, -.1, .1], 8, 3); pen.painted(b, BLUE); for (const x of [-2.1, 2.1]) for (const z of [-2.1, 2.1]) tube(b, [[x, 0, z], [x * .16, top - .9, z * .16]], .055, 8);
  // sawdust, the ring of blocks, two rows of benches
  pen.plain(b, 0xb08b5a, .97); turn(b, [[R - .05, .03], [0, .05]], 32); for (let i = 0; i < 20; i++) { const a = (i + .5) / 20 * TAU; if (abs(((a - g0 + PI * 3) % TAU) - PI) < .2) continue; b.at(cos(a) * 3.3, .03, sin(a) * 3.3, PI / 2 - a); pen.painted(b, i & 1 ? CREAM : RED); slab(b, -.48, 0, -.16, .48, .34, .16, .03); b.t = null; }
  for (const [r, y] of [[5.2, .42], [6.7, .72]]) for (let i = 0; i < 9; i++) { const a = g0 + .62 + (i + .5) / 9 * (TAU - 1.24); b.at(cos(a) * r, 0, sin(a) * r, PI / 2 - a); pen.deck(b); const w = r * (TAU - 1.24) / 18 - .1; slab(b, -w, y - .05, -.17, w, y, .17, .012); pen.timber(b); for (const x of [-w * .8, w * .8]) slab(b, x - .04, .02, -.13, x + .04, y - .05, .13, .01); b.t = null; }
  // the smallest circus on earth: a table, a rope as thick as a thread, a ladder of matches, a glass to see it all
  pen.gloss(b, RED); turn(b, [[.5, .03], [.42, .1], [.1, .2], [.08, .8], [.2, .88]], 16); pen.timber(b, 0xd8b890); turn(b, [[.2, .88], [.66, .88], [.7, .9], [.7, .93], [.66, .95], [0, .95]], 28); pen.brass(f); tube(f, [[-.3, .95, 0], [-.3, 1.17, 0]], .006, 6); tube(f, [[.3, .95, 0], [.3, 1.17, 0]], .006, 6); pen.rope(f, 0xf4ecd8); tube(f, hang([-.3, 1.16, 0], [.3, 1.16, 0], .006, 6), .0022, 4, false, false); pen.timber(f, 0xffdca8); for (const z of [-.008, .008]) tube(f, [[-.38, .95, z * 2], [-.3, 1.17, z]], .002, 4); for (let i = 0; i < 9; i++) tube(f, [[-.375 + i * .008, .965 + i * .022, -.014], [-.375 + i * .008, .965 + i * .022, .014]], .0014, 3);
  pen.plain(f, 0x3a2418); ball(f, .05, 1.166, 0, .006, 6); pen.gloss(f, RED); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; slab(f, cos(a) * .2 - .012, .95, sin(a) * .2 - .012 + .02, cos(a) * .2 + .012, .966, sin(a) * .2 + .012 + .02, .003); } pen.brass(f); f.at(.18, 1.32, .3, .3, 1.1); tube(f, ring(.11, 0, 24), .01, 6, true); f.t = null; tube(f, [[.29, 1.3, .32], [.42, 1.18, .34], [.46, .95, .34]], .008, 6); pen.iron(f); tube(f, [[0, h + 3.2, 0], [0, 2.35, 0]], .008, 4); pen.gloss(f, GREEN); turn(f, [[.26, 2.2], [.2, 2.3], [.05, 2.42], [.03, 2.46]], 16); turn(f, [[.255, 2.2], [.19, 2.29], [.05, 2.4]], 16, 0, 0, 0, TAU, true); pen.lit(f, 0xffdca0); ball(f, 0, 2.24, 0, .07, 8);
  pen.lit(b); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; bulb(b, [cos(a) * (R + .57), h + .26, sin(a) * (R + .57)], .05, [cos(a), 0, sin(a)]); }
}
// ---- a round bed of flowers with a stone kerb, r wide
export function flowerBed(r) {
  const fn = b => { pen.dressed(b); turn(b, [[r + .16, -.2], [r + .16, .2], [r + .13, .24], [r - .02, .24], [r - .04, .2], [r - .04, .1]], 28); b.scan('dirt', 0x8a7458, { wear: 0 }); turn(b, [[r, .12], [r * .5, .2], [0, .24]], 20); let k = 7; const R = () => (k = k * 16807 % 2147483647) / 2147483647, N = 60 + r * r * 90 | 0;
    for (let i = 0; i < N; i++) { const q = sqrt(R()) * (r - .1), a = R() * TAU, x = cos(a) * q, z = sin(a) * q, h = .16 + R() * .2, w = floorOf(q / r * 3), c = [0xf2d24a, 0xd9402e, 0xf4efe2, 0xb0568e][w], y = .2 - .1 * q / r; b.s(0x3f6a2c, .8, 0, M.plain); const t = R() * TAU, lx = cos(t) * .05, lz = sin(t) * .05; b.tri([x - lx, y, z - lz], [x + lx, y, z + lz], [x + lz * 2.4, y + h * .8, z - lx * 2.4]); b.tri([x + lx, y, z + lz], [x - lx, y, z - lz], [x - lz * 2.4, y + h * .7, z + lx * 2.4]); b.s(c, .7, 0, M.plain); const o = b.v([x, y + h, z], [0, 1, 0]); for (let j = 0; j <= 5; j++) { const e = j / 5 * TAU + t; b.v([x + cos(e) * .055, y + h + .022, z + sin(e) * .055], [cos(e) * .3, .95, sin(e) * .3]); if (j) b.I.push(o, o + j + 1, o + j); } } };
  fn.far = b => { pen.concrete(b); turn(b, [[r + .16, 0], [r + .16, .22], [r, .22]], 12); for (let i = 0; i < 4; i++) { b.s([0xf2d24a, 0xd9402e, 0xf4efe2, 0xb0568e][i], .9, 0, M.plain); turn(b, [[r * (i + 1) / 4, .34 - i * .02], [r * i / 4, .38 - i * .02]], 12); } }; fn.near = 60; fn.max = 420; return fn;
}
// a long bed of flowers between boards, l by w metres, along z
export function flowerBorder(l, w) {
  const fn = b => { pen.timber(b, 0xb8a890); for (const s of [-1, 1]) { slab(b, s * w / 2 - .025, -.15, -l / 2, s * w / 2 + .025, .17, l / 2, .008); slab(b, -w / 2, -.15, s * l / 2 - .025, w / 2, .17, s * l / 2 + .025, .008); } b.scan('dirt', 0x8a7458, { wear: 0 }); surf(b, (u, v) => [(v - .5) * w * .96, .1 + .1 * sin(v * PI), (u - .5) * l * .99], 6, 4); let k = 11; const R = () => (k = k * 16807 % 2147483647) / 2147483647, N = l * w * 34 | 0;
    for (let i = 0; i < N; i++) { const x = (R() - .5) * w * .86, z = (R() - .5) * l * .96, tall = R() < .3, h = tall ? .42 + R() * .3 : .14 + R() * .16, y = .12, t = R() * TAU, lx = cos(t) * .05, lz = sin(t) * .05, c = tall ? [0x7a5aa8, 0xd0607a, 0xe8d8b0][R() * 3 | 0] : [0xf2c84a, 0xf4efe2, 0xe0703a, 0xc23c58][floorOf((z / l + .5) * 7.99) & 3]; b.s(tall ? 0x4c7a34 : 0x3f6a2c, .8, 0, M.plain); b.tri([x - lx, y, z - lz], [x + lx, y, z + lz], [x + lz * 2.4, y + h * .7, z - lx * 2.4]); b.tri([x + lx, y, z + lz], [x - lx, y, z - lz], [x - lz * 2.4, y + h * .6, z + lx * 2.4]); b.s(c, .7, 0, M.plain);
      if (tall) for (let j = 0; j < 4; j++) { const e = y + h * (.5 + j * .15), r = .05 - j * .009; b.tri([x - r, e, z], [x + r, e, z], [x, e + .09, z]); b.tri([x, e, z - r], [x, e, z + r], [x, e + .09, z]); } else { const o = b.v([x, y + h, z], [0, 1, 0]); for (let j = 0; j <= 5; j++) { const e = j / 5 * TAU + t; b.v([x + cos(e) * .055, y + h + .022, z + sin(e) * .055], [cos(e) * .3, .95, sin(e) * .3]); if (j) b.I.push(o, o + j + 1, o + j); } } } };
  fn.far = b => { b.s(0x54703a, .9, 0, M.plain); b.box(-w / 2, 0, -l / 2, w / 2, .3, l / 2, 'b'); for (let i = 0; i < 8; i++) { b.s([0xf2c84a, 0xf4efe2, 0xe0703a, 0xc23c58][i & 3], .9, 0, M.plain); b.box(-w * .4, .3, (i / 8 - .5) * l, w * .4, .38, ((i + .7) / 8 - .5) * l, 'b'); } }; fn.near = 55; fn.max = 420; return fn;
}
const floorOf = Math.floor;
// ---- a table with two benches, all of one piece
export function picnic(b, far = false) { const W = .95; pen.deck(b); const top = (x0, x1, y, z0, z1, n) => { if (far) return b.box(x0, y - .045, z0, x1, y, z1); for (let i = 0; i < n; i++) { const w = (z1 - z0) / n; slab(b, x0, y - .045, z0 + i * w + .006, x1, y, z0 + (i + 1) * w - .006, .008); } }; top(-W, W, .76, -.38, .38, 5); for (const s of [-1, 1]) top(-W, W, .45, s * .76 - .14, s * .76 + .14, 2); pen.timber(b); for (const x of [-.7, .7]) { for (const s of [-1, 1]) far ? b.bar([x, .72, s * .2], [x, 0, s * .72], .07) : beam(b, [x, .72, s * .2], [x, 0, s * .72], .045, .09, .008); far ? b.bar([x, .4, -.85], [x, .4, .85], .06) : beam(b, [x, .385, -.88], [x, .385, .88], .045, .09, .008); } }
picnic.far = b => picnic(b, true); picnic.near = 60; picnic.max = 350;
