// The Perpetua: a freighter that ran on a sandbank with four thousand young trees on board. The trees did not notice. They have grown through two decks, there is a pond in the fore hold, and a crew of gardeners who water the ship.
// Parts: ship_parts.js (hull, decks, masts) and ship_house.js (the white decks aft, bridge, funnel). Drawn upright and laid over by tilt(); what has to stand or lie level is drawn afterwards. S() says where a point of the ship is.
import { Site } from './site.js';
import { AT } from './spots.js';
import { sin, cos, hypot, atan2 } from '../../core/exact.js';
import { lerp, rng } from '../../core/util.js';
import { TAU, slab, post, beam, surf, turn, tube, ring, ball, hang, chain, write, ladder, boards } from './craft.js';
import * as pen from './pens.js';
import * as K from './ship_parts.js';
import { wound, cave, den } from './ship_roots.js';
import * as H from './ship_house.js';
import * as P from './fair_parts.js';
import { ivy } from './ivy.js';
import { armchair, deskLamp } from './fort_rooms.js';
import { sign, lights } from './meridian_fair.js';
import { lobsterPot } from './light_parts.js';
import { M } from '../prefabs.js';
import { isleY } from '../isles.js';
const { PI, max, min, abs } = Math, { S, SHIP, HATCH, NEST, deckY, half, place } = K, { A, B, C, FUN } = H, D = SHIP.D;

// what the live part and the tables need to know. MASTS: where they stand; POND: the water in the fore hold, level, in metres of the site; BED: the soil in the after hold
const BOOMS = [[[-9.4, 10.2, -3.4], [8.6, 9.4, 3.6]], [[-8.8, 9.6, 3.2]]];
export const MASTS = [6, 36], POND = { y: 8.2, x0: 10, x1: 29, w: 5 }, BED = D + .62, WHEEL = [-28.58, C.y0 + 1.0, 0], ORDER = [-27.7, C.y0 + .03, 1.7];
const nest = x => deckY(x) + NEST;
export const TREES = [[-15.2, -2.6, 'maple', 1], [-14.4, 2.7, 'oak', .8], [-10.8, -.1, 'maple', 1.2], [-7.1, -2.9, 'maple', .9], [-6.8, 3.2, 'pear', .8], [-2.8, -2.9, 'oak', .75], [-3.6, 2.6, 'maple', 1.05], [.1, .2, 'maple', .85]];

export function ship(c) {
  const s = new Site(c, 'ship', ...AT.ship, { near: 110, mid: 250, far: 9000 }), { b, f, g, R } = s, low = s.low = new Site(c, 'roots', ...AT.ship, { near: 46, far: 46 }); // low: what is in the root room, drawn only for those who are near
  // ---- she herself, upright. set(): one of a row of alike things, leaning with her
  const set = (fn, x, z, a = 0, y = deckY(x)) => s.put(K.lean(fn, a), ...S(x, y, z));
  K.hull(b, f); wound(b, f); cave(b, low.b); K.decks(b, f); const [aft, fore] = HATCH; for (const h of HATCH) K.coaming(b, h.x0, h.x1, h.w, deckY, 1.0); K.well(b, fore, 3.4); const soil = K.bed(b, aft.x0 + .1, aft.x1 - .1, aft.w - .08, BED, 3);
  K.bulwark(b, 31, 51.9); K.bulwark(b, -51.9, -46.2, .95, 14); H.house(b, f); H.funnel(b, f);
  for (const [i, x] of MASTS.entries()) place(b, q => K.mast(q, q, 19.6, BOOMS[i]), x, deckY(x), 0);
  for (const [x, z, a] of [[3.3, -2.7, PI / 2], [3.3, 2.7, PI / 2], [33.2, 0, PI / 2], [43.4, 0, PI / 2]]) set(K.winch, x, z, a);
  for (const [x, z] of [[24, 7.55], [24, -7.55], [-20.6, 7.6], [-20.6, -7.6], [13, 7.7], [13, -7.7], [40, 5.0], [40, -5.0], [-49.2, 3.2], [-49.2, -3.2], [47.4, 2.0], [47.4, -2.0]]) set(K.bollard, x, z);
  for (const [x, z, a] of [[8.5, 3.9, PI / 2], [8.5, -3.9, PI / 2], [30.6, 4.6, PI / 2 - .4], [30.6, -4.6, PI / 2 + .4], [-20.4, 5.2, PI / 2], [-20.4, -5.2, PI / 2]]) set(K.cowl, x, z, a);
  for (const [x, z] of [[38.4, 3.1], [45.2, -1.5], [-47.8, 0], [7.4, -6.6]]) set(K.coil, x, z);
  // the boards that once closed the hatches, in a pile; a grating; crates one can step on
  for (let i = 0; i < 6; i++) { pen.oldwood(b, [0xd0b48c, 0xc2a57c, 0xdabf98][i % 3]); for (let k = 0; k < 6; k++) slab(b, -22.3 + k * .3 + .04 * (i & 1), deckY(-21) + .03 + i * .085, -2.7 + (i % 2) * .16, -22.02 + k * .3 + .04 * (i & 1), deckY(-21) + .1 + i * .085, 2.6 + (i % 2) * .1, .008); }
  for (const [x, z] of STEPS) { pen.oldwood(b, 0xd8bc92); const y = deckY(x), o = z > 0 ? 1 : -1; for (const [k, h] of [[0, .68], [1, .34]]) { slab(b, x - .6, y, z + o * k * .42 - .2, x + .6, y + h, z + o * k * .42 + .22, .02); } }
  // stairs up to the first roof and on to the wing of the bridge
  K.flight(b, -25.4, D, -31.1, A.y1 + .13, -7.25); K.flight(b, -43.2, A.y1 + .13, -38.6, B.y1 + .13, 7.3);
  // boats: one in its davits, one full of flowers
  place(b, q => K.boat(q, q, true), -40.6, A.y1 + .55, -7.2); place(b, q => K.boat(q, q, false), -29.4, A.y1 + .32, 6.95); pen.timber(b, 0xb98c5c); for (const [x, z] of [[-42.3, -7.2], [-38.9, -7.2], [-31.1, 6.95], [-27.7, 6.95]]) slab(b, x - .08, A.y1 + .13, z - .62, x + .08, A.y1 + (z < 0 ? .75 : .52), z + .62, .02); pen.steel(b, 0xe9e5da); for (const x of [-43, -38.2]) { tube(b, [[x, A.y1 + .1, -6.3], [x, A.y1 + 2.0, -6.35], [x, A.y1 + 2.7, -6.7], [x, A.y1 + 2.85, -7.3]], [.09, .085, .075, .06], 9); pen.rope(b, 0xb09468); for (const e of [-.05, .05]) tube(b, [[x + e, A.y1 + 2.8, -7.25], [x + e, A.y1 + 1.6, -7.2]], .014, 5); pen.steel(b, 0xe9e5da); }
  // the bridge: wheel and telegraph stand there, the parts that move are drawn by the live part
  place(b, H.helmStand, WHEEL[0] + .18, C.y0 + .03, 0); place(b, q => H.orderPost(q, q), ...ORDER, -PI / 2); cord(b);
  // life belts on the rails, an oilskin on a hook, pots with herbs on every sill of the second deck
  for (const [x, y, z, a] of [[-26.2, B.y1 + .55, 8.36, 0], [-36.4, A.y1 + .6, 8.14, 0], [-33, B.y1 + .55, -8.36, PI], [18, deckY(18) + .5, -8.3, PI], [-14, D + .5, -8.42, PI], [-14, D + .5, 8.42, 0]]) set(K.belt, x, z, a, y);
  place(b, K.screw, -48.6, .7, 0); pen.rust(b); b.cyl([-48.8, .7, 0], [-46.4, .9, 0], .24, .32, 12, 3); place(b, K.rudder, -50.1, -.05, 0);
  rails(s); K.tilt(b); K.tilt(f); K.tilt(low.b);
  // ---- the same from afar
  K.hull(g, null, true); H.shipFar(g); g.s(0xb5a78c, .9); for (const [x0, x1] of [[-52, -18], [1.5, 10], [29, 51]]) g.quad([x0, D + .05, half(x0, D)], [x1, deckY(x1), half(x1, D)], [x1, deckY(x1), -half(x1, D)], [x0, D + .05, -half(x0, D)]); g.s(0xb98a4a, .8); for (const h of HATCH) g.box(h.x0, D - .2, -h.w, h.x1, deckY(h.x1) + .9, h.w, 'b'); g.s(0xd9a05a, .6); for (const x of MASTS) { g.cyl([x, D, 0], [x, deckY(x) + 19.6, 0], .42, .3, 6, 1); g.cyl([x, nest(x) - .5, 0], [x, nest(x) + 1, 0], 1, 1.55, 8, 0); } for (const [i, x] of MASTS.entries()) for (const a of BOOMS[i]) g.bar([x, deckY(x) + 1.7, 0], [x + a[0], deckY(x) + a[1], a[2]], .26); K.tilt(g);
  solids(s); trees(s, soil); pond(s); level(s); beach(s); landing(s); crew(s);
}
// crates to climb over the rims: x, z beside the hatch
const STEPS = [[-8, 5.42], [-8, -5.42], [19.5, -5.42], [19.5, 5.42], [-16, -5.42]];

// ---- what holds: everything leans like her
const flat = (s, x0, x1, z0, z1, y, t, o) => s.plane([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => S(x, typeof y === 'function' ? y(x) : y, z)), t, o);
function solids(s) {
  const deck = (x0, x1, t) => { const n = 3, L = Array.from({ length: n + 1 }, (_, i) => lerp(x0, x1, i / n)), q = [...L.map(x => [x, -half(x, deckY(x))]), ...L.map(x => [x, half(x, deckY(x))]).reverse()].filter(([, z], i, a) => i === 0 || abs(z) > .02 || abs(a[i - 1][1]) > .02), y = x => lerp(deckY(x0), deckY(x1), (x - x0) / (x1 - x0)); s.plane(q.map(([x, z]) => S(x, y(x), z)), t); };
  for (const [a, c] of [[-51.8, -45], [-45, -36], [-36, -27], [-27, -17.6], [1.6, 9.8], [29, 36], [36, 42], [42, 47], [47, 51.8]]) deck(a, c, 4.2);
  // below: her sides a little further in, straight down into the sand
  for (const [a, c] of [[-49.5, -44], [-44, -36], [-36, -27], [-27, -17.6], [1.6, 12], [12, 22], [22, 32], [32, 39], [39, 44], [44, 47.6]]) { const L = [0, .5, 1].map(t => lerp(a, c, t)), q = [...L.map(x => [x, -half(x, 1.6)]), ...L.map(x => [x, half(x, 1.6)]).reverse()].filter(([x, z], i, l) => !i || hypot(x - l[i - 1][0], z - l[i - 1][1]) > .05); s.solid(q.map(([x, z]) => { const p = S(x, 1.6, z); return [p[0], p[2]]; }), -5, 5.6); }
  for (const o of [-1, 1]) { for (const [a, c] of [[-17.6, -8], [-8, 1.6]]) flat(s, a, c, ...(o > 0 ? [5, 8.4] : [-8.4, -5]), deckY, 2.7); for (const [a, c] of [[9.8, 19.5], [19.5, 29]]) flat(s, a, c, ...(o > 0 ? [5, half(c, deckY(c))] : [-half(c, deckY(c)), -5]), x => lerp(deckY(a), deckY(c), (x - a) / (c - a)), 4.2); }
  flat(s, -17.5, 1.5, -5, 5, BED + .12, 3.1); for (const h of HATCH) { const y = x => deckY(x) + 1.02; flat(s, h.x0 - .15, h.x1 + .15, h.w - .15, h.w + .15, y, 1.4); flat(s, h.x0 - .15, h.x1 + .15, -h.w - .15, -h.w + .15, y, 1.4); for (const x of [h.x0, h.x1]) flat(s, x - .15, x + .15, -h.w, h.w, y, 1.4); }
  // the root room: walls, and the hole on the port side
  s.solid([[-17.6, 7.75], [1.6, 7.75], [1.6, 9.2], [-17.6, 9.2]], -3, 5.6); s.solid([[-17.6, -9], [K.HOLE.x0, -9], [K.HOLE.x0, -8.05], [-17.6, -8.05]], -3, 5.6); s.solid([[K.HOLE.x1, -9], [1.6, -9], [1.6, -8.05], [K.HOLE.x1, -8.05]], -3, 5.6);
  for (const [x, z, r] of [[-14.6, 3.4, .55], [-14.8, -3.8, .5], [-9.8, 4.4, .55], [-4.6, 4.2, .55], [-4.2, -3.9, .55], [-.4, .6, .45]]) s.round(x, z, r, -.5, 5.2, 8); s.box(-10.5, .08, .52, .8, .42, .65);
  // the white decks: roofs that lean, a bridge one can walk through
  flat(s, A.x0 - .7, A.x1 + .5, -6.45, 6.45, A.y1 + .13, 3.4); flat(s, A.x0 - .7, -31.4, -8.1, -6.4, A.y1 + .13, .16); flat(s, A.x0 - .7, A.x1 + .5, 6.4, 8.1, A.y1 + .13, .16); flat(s, B.x0 - .5, B.x1 + .4, -5.42, 5.42, B.y1 + .13, 2.8); flat(s, -38.4, C.w1, 5.4, C.wing, B.y1 + .13, .16); flat(s, C.w0, C.w1, -C.wing, -5.4, B.y1 + .13, .16);
  const [d0, d1] = C.door; for (const o of [-1, 1]) for (const [a, c] of [[C.x0, d0], [d1, C.x1]]) flat(s, a, c, o * C.z - .12, o * C.z + .12, C.y1, 2.8); for (const x of [C.x0, C.x1]) flat(s, x - .12, x + .12, -C.z, C.z, C.y1, 2.8); flat(s, C.x0 - .3, C.x1 + .7, -C.z - .4, C.z + .4, C.y1 + .16, .22); flat(s, C.x1 - .8, C.x1 - .1, -3.45, 3.45, C.y0 + .98, 1); flat(s, C.x0 + .1, C.x0 + 1.15, -3.6, -.4, C.y0 + .9, .9);
  { const lo = S(FUN.x, FUN.y0, 0), hi = S(FUN.x - .45, FUN.y1, 0); for (let i = 0; i < 3; i++) { const t = (i + .5) / 3, X = lerp(lo[0], hi[0], t), Z = lerp(lo[2], hi[2], t); s.solid(Array.from({ length: 12 }, (_, k) => { const a = k / 12 * TAU; return [X + cos(a) * FUN.a, Z + sin(a) * FUN.c]; }), lerp(lo[1], hi[1], i / 3) - .4, lerp(lo[1], hi[1], (i + 1) / 3)); } }
  for (const x of MASTS) { for (let i = 0; i < 5; i++) { const [X, Y, Z] = S(x, deckY(x) + 19.6 * (i + .5) / 5, 0); s.round(X, Z, .44 - i * .03, Y - 1.98, Y + 1.98, 8); } const [X, Y, Z] = S(x, nest(x), 0); s.round(X, Z, 1.55, Y - .22, Y, 14); for (let i = 0; i < 9; i++) { const a = .57 + (TAU - 1.14) * i / 9, e = .57 + (TAU - 1.14) * (i + 1) / 9; s.rails([X + cos(a) * 1.55, Y, Z + sin(a) * 1.55], [X + cos(e) * 1.55, Y, Z + sin(e) * 1.55], .95); } const [px, py, pz] = S(x, deckY(x) + 19.65, 0); s.perch(px, py, pz); s.hold(px, py + 1.2, pz); s.hold(X, Y - 3, Z); }
  for (const [x, z] of [[-39.4, 0], [-31.5, 0]]) { const p = S(x, D + 14.6, z); s.hold(...p); } { const p = S(50.6, deckY(50.6) + 1, 0); s.perch(p[0], p[1], p[2]); }
  // stairs, steps, piles
  s.plane([S(-25.4, D, -7.75), S(-31.2, A.y1 + .13, -7.75), S(-31.2, A.y1 + .13, -6.75), S(-25.4, D, -6.75)], 1.2); s.plane([S(-43.2, A.y1 + .13, 6.8), S(-38.4, B.y1 + .13, 6.8), S(-38.4, B.y1 + .13, 7.8), S(-43.2, A.y1 + .13, 7.8)], .5);
  for (const [x, z] of STEPS) { const o = z > 0 ? 1 : -1, y = deckY(x); flat(s, x - .6, x + .6, ...(o > 0 ? [z - .2, z + .22] : [z - .22, z + .2]), y + .68, .7); flat(s, x - .6, x + .6, ...(o > 0 ? [z + .22, z + .64] : [z - .64, z - .22]), y + .34, .4); } flat(s, -22.35, -20.5, -2.7, 2.7, deckY(-21) + .55, .6);
  for (const [x, z, w, d, h] of [[3.3, 2.7, 1.5, 3.4, 1.2], [3.3, -2.7, 1.5, 3.4, 1.2], [33.2, 0, 1.5, 3.4, 1.2], [43.4, 0, 1.5, 3.4, 1.2], [8.5, 3.9, .8, .8, 2.3], [8.5, -3.9, .8, .8, 2.3], [30.6, 4.6, .8, .8, 2.3], [30.6, -4.6, .8, .8, 2.3], [-20.4, 5.2, .8, .8, 2.3], [-20.4, -5.2, .8, .8, 2.3], [-40.6, -7.2, 6, 1.8, 1.5], [-29.4, 6.95, 6, 1.8, 1.25]]) { const y = w === 6 ? A.y1 + .1 : deckY(x); flat(s, x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + h, h + .1); }
}
// ---- railings, drawn where she stands upright; what holds people back is set where they are afterwards
function rails(s) {
  const go = p => { K.pipes(s.b, p); for (let i = 0; i < p.length - 1; i++) { const l = hypot(p[i + 1][0] - p[i][0], p[i + 1][2] - p[i][2]), n = max(1, Math.round(l / 9)); for (let k = 0; k < n; k++) { const at = t => S(...[0, 1, 2].map(j => lerp(p[i][j], p[i + 1][j], t))); const u = at(k / n), v = at((k + 1) / n); s.rails([u[0], min(u[1], v[1]) - .05, u[2]], v, 1 + abs(u[1] - v[1])); } } }, side = (x0, x1, sgn) => { const n = max(1, Math.round((x1 - x0) / 6)); go(Array.from({ length: n + 1 }, (_, i) => { const x = lerp(x0, x1, i / n), y = deckY(x); return [x, y + .01, sgn * (half(x, y) - .12)]; })); };
  side(-46.2, 31, 1); side(-46.2, 5.0, -1); side(7.2, 31, -1);
  const y1 = A.y1 + .13, y2 = B.y1 + .13, W = C.wing - .08; go([[-31.4, y1, -8.0], [-45.6, y1, -8.0], [-45.6, y1, 8.0], [-23.6, y1, 8.0], [-23.6, y1, -6.3], [-31.3, y1, -6.3]]); go([[-38.4, y2, 6.7], [-38.4, y2, 5.35], [-43.9, y2, 5.35], [-43.9, y2, -5.35], [-34.0, y2, -5.35], [-34.0, y2, -W], [-27.45, y2, -W], [-27.45, y2, -5.35], [-25.25, y2, -5.35], [-25.25, y2, 5.35], [-27.45, y2, 5.35], [-27.45, y2, W], [-38.35, y2, W], [-38.35, y2, 7.9]]);
}
// ---- a wood in the after hold
function trees(s, soil) {
  const { b, f, R } = s; for (const [x, z, kind, k] of TREES) { const [X, Y, Z] = S(x, soil(x, z), z); s.tree(X, Z, kind, k, Y - .05); } { const [X, Y, Z] = S(FUN.x - .45, FUN.y1 - .3, 0); s.tree(X, Z, 'maple', .82, Y); }
  // under them: ferns, grass, mushrooms, and leaves that have come down on everything
  for (let i = 0; i < 34; i++) { const x = lerp(-16.8, 1, R()), z = (R() - .5) * 9, [X, Y, Z] = S(x, soil(x, z), z); if (TREES.some(t => hypot(t[0] - x, t[1] - z) < .7) || hypot(x + 9, z) < 2.2 || hypot(x + 5, z + 2.8) < 1.6) continue; s.plant(X, Z, ['fern', 'fern', 'heath', 'shrub'][i & 3], .5 + R() * .5, Y - .03); }
  for (let i = 0; i < 210; i++) { const x = lerp(-17, 1, R()), z = (R() - .5) * 9.5, [X, Y, Z] = S(x, soil(x, z), z), thin = sin(x * 1.3 + 2) * cos(z * 1.1); if (thin < -.35 || TREES.some(t => hypot(t[0] - x, t[1] - z) < .5)) continue; s.put(K.tuft, X, Y - .01, Z, R() * TAU, { s: .7 + R() * .8 }); }
  const LEAF = [0xc4502a, 0xd9822e, 0xe0a93a, 0x9a3b22, 0xb86a2c]; for (let i = 0; i < 620; i++) { const u = R(), x = u < .62 ? lerp(-17, 1, R()) : lerp(-24, 9.6, R()), z = u < .62 ? (R() - .5) * 9.4 : (R() < .5 ? -1 : 1) * (5.6 + R() * 2.4), y = abs(z) < 5 && x < 1.4 && x > -17.4 ? soil(x, z) : deckY(x) + .02; if (abs(z) < 5 && !(x < 1.4 && x > -17.4)) continue; const p = S(x, y + .015 + R() * .02, z), a = R() * TAU, r = .05 + R() * .06; pen.plain(i % 3 ? f : b, LEAF[i % 5], .85); const q = i % 3 ? f : b, u0 = cos(a) * r, w0 = sin(a) * r; q.quad([p[0] - u0, p[1] + .012, p[2] - w0], [p[0] - w0 * .7, p[1], p[2] + u0 * .7], [p[0] + u0, p[1] + .02, p[2] + w0], [p[0] + w0 * .7, p[1], p[2] - u0 * .7], undefined, [0, 1, 0]); }
  for (const [x, z] of [[-12.4, -3.9], [-5.4, 1.2], [-1.4, 1.6]]) for (let k = 0; k < 5; k++) { const X = x + (R() - .5) * .7, Z = z + (R() - .5) * .7, p = S(X, soil(X, Z), Z), h = .07 + R() * .1, r = .05 + R() * .06; pen.plain(f, 0xefe6d2); f.cyl(p, [p[0], p[1] + h, p[2]], r * .3, r * .22, 7, 0); pen.gloss(f, 0xc2452c); turn(f, [[r, p[1] + h - .01], [r * .8, p[1] + h + r * .45], [0, p[1] + h + r * .7]], 10, p[0], p[2]); }
}
// ---- the pond in the fore hold: she leans, the water does not
function pond(s) {
  const { b, f, g, R } = s, { y, x0, x1, w } = POND, p = [[x0 + .1, -w + .1], [x1 - .1, -w + .1], [x1 - .1, w - .1], [x0 + .1, w - .1]].map(([x, z]) => { const h = (y - SHIP.pitch * x + z * SHIP.roll); return S(x, h, z); }); for (const q of [b, g]) { q.s(0x2c4438, .05, 0, M.glass); q.quad([p[3][0], y, p[3][2]], [p[2][0], y, p[2][2]], [p[1][0], y, p[1][2]], [p[0][0], y, p[0][2]]); }
  s.solid(p.map(q => [q[0], q[2]]), -4, y - .55); const near = (x, z) => S(x, y, z);
  for (let i = 0; i < 26; i++) { const x = lerp(x0 + 1, x1 - 1, R()), z = (R() - .5) * 8.4, q = near(x, z); if (hypot(x - 16.5, z) < 3.2) continue; s.put(LILY[i % 5], q[0], y + .04, q[2], R() * TAU, { s: .8 + R() * .7 }); } for (let i = 0; i < 22; i++) { const e = i % 2 ? 1 : -1, x = i < 14 ? lerp(x0 + .6, x1 - .6, R()) : (i & 2 ? x0 + .7 : x1 - .7), z = i < 14 ? e * (4.3 + R() * .4) : (R() - .5) * 8, q = near(x, z); s.put(K.reed, q[0], y - .1, q[2], R() * TAU, { s: .7 + R() * .5 }); }
  // a raft of planks to lie on, with a cushion; and somebody small and green on the largest leaf of all
  { const q = near(25.4, 2.2); b.at(q[0], y, q[2], .5); pen.oldwood(b, 0xd0b48c); for (let i = 0; i < 7; i++) slab(b, -1.2, .02 + (i % 2) * .008, -.86 + i * .25, 1.2, .1 + (i % 2) * .008, -.63 + i * .25, .01); for (const x of [-.8, .8]) b.cyl([x, -.02, -.95], [x, -.02, .95], .14, .14, 10, 3); pen.canvas(b, 0xc9502e); slab(b, -1.05, .11, -.6, -.45, .26, .6, .06); b.t = null; s.box(q[0], y - .5, q[2], 2.4, .61, 1.8, .5); }
  { const q = near(...FROG); b.at(q[0], y + .03, q[2], 0); pen.gloss(b, 0x4b7a34); const n = 22; for (let k = 0; k < n; k++) { const a = .25 + k / n * (TAU - .5), e = .25 + (k + 1) / n * (TAU - .5), r = .62; b.tri([0, .02, 0], [cos(e) * r, .035, sin(e) * r], [cos(a) * r, .035, sin(a) * r]); b.quad([cos(a) * r, .035, sin(a) * r], [cos(e) * r, .035, sin(e) * r], [cos(e) * (r + .05), .09, sin(e) * (r + .05)], [cos(a) * (r + .05), .09, sin(a) * (r + .05)]); } b.at(q[0], y + .06, q[2], -PI / 2 + .5); K.frog(b); b.t = null; s.round(q[0], q[2], .5, y - .6, y + .02, 8); }
}
export const FROG = [12.2, -3.1], LILY = [1, 2, 3, 4, 5].map(K.lily);
// ---- what stands level on her: tables under the trees, lights between them, flags from mast to mast, ivy
function level(s) {
  const { b, f } = s;
  for (const [x, z, a] of [[-9.2, 1.6, .1]]) { const p = S(x, BED + .24, z); s.put(P.picnic, p[0], p[1] - .02, p[2], a); s.box(p[0], p[1], p[2], 1.9, .74, .8, a); }
  { const q = TREES.map(t => S(t[0], BED + 3.3, t[1])), W = [[0, 2], [2, 3], [2, 4], [4, 6], [6, 7], [3, 5], [5, 7], [1, 2], [0, 1]]; for (const [i, k] of W) lights(b, q[i], q[k], .5, .5); for (const [i, k] of W) { const m = q[i].map((v, j) => (v + q[k][j]) / 2); s.lamp(m[0], m[1] - .5, m[2], .42); } }
  pen.rope(b); for (const x of [-2.8, -7.1]) { const p = S(x, HAMMOCK.y, HAMMOCK.z); for (let k = 0; k < 4; k++) tube(b, ring(.2, p[1] - .06 + k * .035, 12, p[0], p[2]), .016, 5, true); }
  // flags all over her
  const top = x => S(x, deckY(x) + 19.2, 0), br = S(-31.5, C.y1 + 6.2, 0); for (const q of [b, s.g]) { K.flags(q, top(36), top(6), 2.2, 1.15, 5); K.flags(q, top(6), br, 2.4, 1.15, 9); K.flags(q, S(49.6, deckY(49.6) + 1.2, 1.3), top(36), .8, 1.15, 13); K.flags(q, br, S(-51, deckY(-51) + 1.2, 0), 1.2, 1.15, 17); }
  // ivy that has found her side, and moss roses out of the scuppers
  for (const [x, w, h, k, o] of [[-16.6, 2.2, 6.4, 4, -1], [-3.2, 2.6, 5.8, 7, -1], [20, 1.9, 4.8, 9, -1], [-12, 2.4, 5.4, 12, 1], [26, 1.8, 4.2, 15, 1]]) ivy(b, f, w, h, k, { n: 230, on: (u, v, d) => { const X = x + o * u; return S(X, v + .1, o * (half(X, v + .1) + .02 + d)); } });
  // the root room
  const q = s.low.b; den(b, q, (x, z) => isleY(...s.w(x, z)) - s.y); { q.at(0, .085, 0); armchair(q, -8.6, -.5, -PI / 2 - .3, 0x3e6b52); q.t = null; } s.put(deskLamp, -10.35, .5, .35, .4); for (const [x, y, z] of [[-10.2, 1.6, .5], [-5, 3.4, -.5], [-14.6, 3.2, 0]]) s.lamp(x, y, z, .55); pen.iron(q); for (const [x, z] of [[-5, -.5], [-14.6, 0]]) { tube(q, [[x, 4.9, z], [x, 3.75, z]], .01, 4); turn(q, [[.12, 3.4], [.13, 3.44], [.12, 3.74], [.03, 3.8]], 10, x, z); pen.lit(q, 0xffd080); ball(q, x, 3.55, z, .09, 9); pen.iron(q); }
  for (const [x, y, z, k] of [[-29.5, B.y1 + 2.2, 0, .5], [-24.2, D + 2.4, 0, .6], [-35, A.y1 + 2.2, 7, .5], [-35, A.y1 + 2.2, -7, .5], [4, D + 4.5, 0, .7], [31, D + 5, 0, .6], [46, D + 4, 0, .5], [-48.5, D + 3, 0, .5]]) s.lamp(...S(x, y, z), k); s.lamp(...S(19.5, D + 2.4, 0), .8, 30);
  // gangway: up from the sand, a landing at the deck
  { const y = S(6, D, -8.4)[1], x0 = 24, x1 = 7.4, z = -10.1; pen.deck(b); s.stairs(b, x0, z, x1, z, 1.3, 0, y - .06, { cut: .012, rise: .19 }); pen.timber(b, 0xb98c5c); for (const e of [-1, 1]) beam(b, [x0 - .1, -.05, z + e * .7], [x1, y - .3, z + e * .7], .08, .34, .012); pen.deck(b); for (let i = 0; i < 11; i++) slab(b, 4.7 + i * .25, y - .11, -10.8, 4.93 + i * .25, y - .04 + (i % 3) * .004, -8.75, .008); s.solid([[4.6, -10.85], [7.5, -10.85], [7.5, -8.8], [4.6, -8.8]], y - .3, y - .04); pen.timber(b, 0xb98c5c); for (const [x, q] of [[4.8, -10.7], [7.3, -10.7], [4.8, -9.1], [7.3, -9.1]]) { post(b, x, 0, q, .18, y - .1, .18, .015); s.box(x, 0, q, .2, y - .2, .2); } for (const [p, q] of [[[4.8, .4, -10.7], [7.3, y - .6, -10.7]], [[7.3, .4, -10.7], [4.8, y - .6, -10.7]]]) beam(b, p, q, .06, .16, .01); for (const x of [11.6, 15.8, 20]) { const h = (24 - x) / 16.6 * y - .4; for (const e of [-.55, .55]) post(b, x, 0, z + e, .13, h, .13, .012); beam(b, [x, .3, z - .55], [x, h - .1, z + .55], .05, .12, .008); }
    const o = { h: 1.02, step: 1.7, post: .07, pen: q => pen.timber(q, 0xd9b888), thin: q => pen.rope(q, 0xc9b48a), lines: [.5] }; for (const e of [-.62, .62]) s.rail(b, [[x0, .05, z + e], [x1, y - .05, z + e]], o); s.rail(b, [[7.4, y - .04, -10.75], [4.68, y - .04, -10.75], [4.68, y - .04, -8.95]], o); }
}
// ---- the sand round her: what fell off, what was planted, who comes ashore here
function beach(s) {
  const { b, f, g, R } = s, both = (...p) => { b.at(...p); f.at(...p); }, off = () => { b.t = f.t = null; };
  b.at(64, .02, -12, .7); K.anchor(b); b.t = null; { const a = S(45.4, deckY(45) - 1.5, -half(45.4, deckY(45) - 1.5) - .1); const L = [...hang(a, [58, .12, -9.6], 1.6, 8), [61, .1, -10.6], [63.7, .3, -11.8]]; pen.rust(f, 0xb09a88); chain(f, L, .2, 4); pen.rust(g, 0x8a7a6c); tube(g, L, .06, 3); s.box(63, 0, -12, 3.4, .5, 2.2, .7); }
  s.box(-50.8, -1, -.15, 1.6, 5.6, .3); s.round(-48.6, 0, .9, -1, 2.6, 8);
  // the post at the end of the rope
  { const [x, z] = [89.4, -14.2]; b.scan('oldplanks', 0xb7a78c, { moss: .3, wear: .8 }); b.cyl([x, -1, z], [x, 3.0, z], .21, .18, 14, 3); b.cyl([x, .4, z], [x + 2.2, -.4, z - .2], .1, .09, 9, 3); pen.rope(b); for (let k = 0; k < 6; k++) tube(b, ring(.225, ROPE.foot[1] - .14 + k * .055, 14, x, z), .03, 5, true); pen.rope(b, 0xa08a62); tube(b, ROPE.line, .026, 6); tube(g, ROPE.line.filter((_, i) => i % 4 === 0), .05, 3); s.round(x, z, .22, -1, 3, 7); pen.canvas(b, 0xb0693c); for (let i = 0; i < 5; i++) slab(b, x - 1.5 - .2 * (i % 2), .02 + i * .19, z - .8 + .06 * i, x - .5, .2 + i * .19, z + .8 - .05 * i, .06); s.box(x - 1.05, 0, z, 1.2, .95, 1.6); }
  // signs, tools, a fire ring with logs, a boat, driftwood
  both(26.8, 1.5, -12.2, PI + .5); sign(b, f, 2.9, 1.0, [['THE PERPETUA', .26], ['PLEASE WATER THE SHIP', .15]], { board: 0x2f5d6c }); off(); pen.timber(b, 0x9a8464); for (const e of [-1.2, 1.2]) post(b, 26.8 + e * cos(PI + .5) - .1 * sin(PI + .5), 0, -12.2 - e * sin(PI + .5) - .1 * cos(PI + .5), .1, 2.1, .1, .012);
  for (const [x, z, a] of [[25.9, -13.9, .4], [26.5, -14.2, 1.7], [28.4, -13.6, 2.9], [4.2, -11.6, .2]]) s.put(can, x, .02, z, a); s.put(barrow, 21.4, .02, -13.6, 2.2); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, x = -30 + cos(a) * .8, z = -22 + sin(a) * .8; b.at(x, .06, z, a); pen.cliff(b, 0x9a9488); ball(b, 0, .02, 0, .2 + (i % 3) * .03, 8, .7); b.t = null; } pen.plain(b, 0x1c1815, 1); turn(b, [[.7, .03], [0, .09]], 14, -30, -22); for (let i = 0; i < 5; i++) { const a = i * 1.26; pen.timber(b, 0x3a2c22); b.cyl([-30 + cos(a) * .5, .1, -22 + sin(a) * .5], [-30 - cos(a) * .1, .42, -22 - sin(a) * .1], .06, .05, 7, 3); } s.lamp(-30, .8, -22, .7);
  for (const [x, z, a, l] of [[-32.6, -21, 1.3, 2.4], [-28.6, -24.4, .2, 2.0], [-27.6, -20.6, 2.3, 1.8], [40, -19, .4, 4.2], [-58, -12, 1.1, 3.4], [70, 6, -.6, 3.8]]) { b.at(x, .2, z, a); b.scan('oldplanks', 0xcfc6b4, { wear: .4 }); tube(b, [[-l / 2, .02, 0], [-l * .2, .06, .05], [l * .2, .02, -.04], [l / 2, .1, .06]], [.2, .22, .19, .12], 11); if (l > 3) { tube(b, [[l * .1, .1, 0], [l * .24, .6, .3], [l * .3, .9, .5]], [.08, .05, .02], 6); tube(b, [[-l * .2, .1, 0], [-l * .3, .5, -.4]], [.07, .02], 6); } b.t = null; s.box(x, 0, z, l, .42, .4, a); }
  { b.at(33, .05, -24, .9, .0); f.at(33, .05, -24, .9); K.boat(b, f, false); b.t = f.t = null; s.box(33, 0, -24, 5.6, .8, 1.7, .9); pen.timber(b, 0xc09a68); beam(b, [34.4, .75, -25.2], [31.0, .85, -22.0], .06, .05, .01); pen.rope(b); tube(b, [[34.9, .8, -26.2], [36.2, .1, -26.8], [37.4, .04, -27.6], [38.6, .3, -27.8]], .02, 5); pen.oldwood(b, 0xa89a80); b.cyl([38.7, -.5, -27.8], [38.8, .75, -27.8], .08, .07, 8, 3); }
  for (const [x, z] of [[36, -26.4], [37.2, -25.2], [36.4, -25.0]]) s.put(lobsterPot, x, .02, z, R() * TAU);
  // young trees in pots, waiting for a home; marram on every dune
  for (let i = 0; i < 12; i++) { const x = -6 + (i % 6) * 1.5, z = -14.2 - (i / 6 | 0) * 1.6; if (x < 0 && x > -13 && z > -13.4) continue; b.at(x, .02, z, i); pen.brick(b, 0xd9a080); turn(b, [[.2, 0], [.29, .42], [.32, .42], [.32, .5], [.27, .5], [.25, .42]], 14); b.scan('dirt', 0x6a4a34); turn(b, [[.26, .44], [0, .47]], 12); b.t = null; s.plant(x, z, 'shrub', .75 + R() * .5, .44); s.round(x, z, .3, 0, .5, 7); } both(-1.6, 1.0, -12.6, PI); sign(b, f, 2.2, .7, [['TAKE A TREE', .2], ['IT IS NOT FROM HERE EITHER', .09]], { board: 0x3e6b52 }); off(); pen.timber(b, 0x9a8464); for (const e of [-.85, .85]) post(b, -1.6 + e, 0, -12.56, .08, 1.4, .08, .01);
  for (let i = 0; i < 150; i++) { const a = R() * TAU, r = 18 + R() ** .7 * 74, x = cos(a) * r * 1.15, z = sin(a) * r * .8; if (abs(z) < 12 && abs(x) < 58) continue; if (abs(z + 13) < 6 && x > -20 && x < 32) continue; if (ground(s, x, z) < .35) continue; for (let k = 0; k < 3; k++) { const X = x + (R() - .5) * 2.4, Z = z + (R() - .5) * 2.4; s.put(K.marram, X, ground(s, X, Z) - .03, Z, R() * TAU, { s: .8 + R() * .7 }); } }
}
// the cord of the whistle: from the funnel to a bracket over the door of the bridge, and a wooden grip at the end of it. HORN: where one stands to pull it
export const HORN = [-30.2, B.y1 + .13, 6.1];
function cord(b) { const x = HORN[0], y = C.y1 + .42, z = 5.62; pen.brass(b); b.cyl([FUN.x + 2.25, FUN.y1 - .32, .9], [FUN.x + 2.25, FUN.y1 - .32, 1.25], .02, .02, 7, 3); beam(b, [x, y, C.z + .3], [x, y, z + .1], .03, .05, .005); turn(b, [[.05, y - .05], [.05, y - .02], [.03, y], [.05, y + .02], [.05, y + .05]], 12, x, z); pen.rope(b, 0xb09468); tube(b, hang([FUN.x + 2.25, FUN.y1 - .32, 1.22], [x, y, z], .7, 14), .008, 4); tube(b, [[x, y, z + .05], [x, HORN[1] + 1.72, z + .05]], .009, 5); pen.timber(b, 0xc9402e); turn(b, [[0, HORN[1] + 1.5], [.03, HORN[1] + 1.51], [.034, HORN[1] + 1.6], [.024, HORN[1] + 1.71], [0, HORN[1] + 1.74]], 12, x, z + .05); }
// ---- where boats come in: a jetty in the shallows, planks over the soft sand, lanterns up to the gangway
export const JETTY = { x: 12, y: -2.0, z0: -52.6, z1: -70 };
function landing(s) {
  const { b, f, g, R } = s, { x, y, z0, z1 } = JETTY, w = .95; pen.deck(b); pen.deck(f); boards(b, f, x - w, z1, x + w, z0, y, R, .19, .055); pen.timber(b, 0x8f7a60); for (const e of [-w + .15, w - .15]) beam(b, [x + e, y - .2, z1], [x + e, y - .2, z0 + .8], .12, .22, .012); s.solid([[x - w, z1], [x + w, z1], [x + w, z0], [x - w, z0]], y - .4, y); g.s(0x8f8069, .95); g.box(x - w, y - .3, z1, x + w, y, z0);
  for (let z = z1 + .3, i = 0; z < z0 + .5; z += 3.4, i++) for (const e of [-w - .1, w + .1]) { const y0 = ground(s, x + e, z) - .7, tall = i % 2 === 0; b.scan('oldplanks', 0x7a6e5c, { moss: .5, wear: .8 }); b.cyl([x + e, y0, z], [x + e, y + (tall ? 1.05 : .05), z], .12, .1, 9, 3); s.round(x + e, z, .12, y0, y + (tall ? 1.05 : .05), 6); if (tall) { pen.rope(f, 0xb49a6c); for (let k = 0; k < 3; k++) tube(f, ring(.125, y + .62 + k * .04, 10, x + e, z), .02, 5, true); } }
  pen.rust(b, 0xb9a79c); ladder(b, [x - w - .08, ground(s, x, z1 + 1.8) - .3, z1 + 1.8], [x - w - .08, y + .05, z1 + 1.8], .42, [0, 0, 1]); pen.oldwood(b, 0xc7a97e); slab(b, x + .35, y, z1 + .5, x + .85, y + .42, z1 + 1.05, .015, 'b'); slab(b, x + .4, y + .42, z1 + .56, x + .8, y + .76, z1 + .98, .015, 'b'); s.box(x + .6, y, z1 + .78, .5, .76, .55);
  // boards over the sand, each piece as the ground lies, half blown over
  const way = [[x, z0 + .6], [12.4, -44], [16, -33], [21.5, -23], [25.2, -15.6]], Q = []; for (let i = 0; i < way.length - 1; i++) { const [a, c] = way[i], [e, h] = way[i + 1], n = Math.round(hypot(e - a, h - c) / 2.05); for (let k = 0; k < n; k++) Q.push([lerp(a, e, (k + .5) / n), lerp(c, h, (k + .5) / n), atan2(e - a, h - c)]); }
  for (const [i, [px, pz, a]] of Q.entries()) { const e = a + (R() - .5) * .12, sx = sin(e), sz = cos(e), lo = ground(s, px - sx, pz - sz), hi = ground(s, px + sx, pz + sz), m = max(ground(s, px, pz), (lo + hi) / 2); b.at(px, m + .02, pz, e, -atan2(hi - lo, 2)); for (let k = 0; k < 8; k++) { pen.oldwood(b, [0xcdb896, 0xb9a582, 0xd8c6a6][(k + i) % 3]); const u = (R() - .5) * .05; slab(b, -.55 + u, .0, -.98 + k * .25, .55 + u, .045, -.77 + k * .25, 0); } pen.timber(b, 0x8f7a60); for (const q of [-.4, .4]) slab(b, q - .05, -.06, -1, q + .05, .0, 1, 0); b.t = null;
    if (i % 4 === 1) { const o = i % 8 === 1 ? .95 : -.95, X = px + cos(a) * o, Z = pz - sin(a) * o, Y = ground(s, X, Z); s.put(lanternPost, X, Y - .02, Z, a); s.round(X, Z, .12, Y - .2, Y + 1.3, 6); s.lamp(X, Y + 1.25, Z, .42); } }
  s.put(P.ironLamp, x - w + .22, y, z1 + 5.6, PI / 2); s.lamp(x - w + .22, y + 3.6, z1 + 5.6, .6); s.round(x - w + .22, z1 + 5.6, .13, y, y + 3.6, 6);
  { const X = x + 2.1, Z = z0 + 2.2, Y = ground(s, X, Z), a = PI - .35; b.at(X, Y + 1.35, Z, a); f.at(X, Y + 1.35, Z, a); sign(b, f, 2.4, .8, [['PERPETUA LANDING', .17], ['PLEASE WIPE YOUR ROOTS', .1]], { board: 0x2f5d6c }); b.t = f.t = null; pen.timber(b, 0x9a8464); for (const e of [-1, 1]) post(b, X + e * cos(a) - .1 * sin(a), Y - .3, Z - e * sin(a) - .1 * cos(a), .09, 2.2, .09, .012); s.box(X, Y, Z, 2.4, 1.7, .12, a); }
}
// how high the sand is at a point of the site, from its middle
const ground = (s, x, z) => { const [X, Z] = s.w(x, z); return isleY(X, Z) - s.y; };
// the rope from the second mast down to its post on the beach. ROPE.feet: the way of the feet of whoever hangs on it, 2.1 m lower, from the edge of the crow's nest to a hand's breadth above the sand
export const ROPE = (() => { const top = S(36.4, nest(36) + 2.9, 0), foot = [89.4, 1.75, -14.2], line = hang(top, foot, 3.5, 40), L = hypot(foot[0] - top[0], foot[2] - top[2]), at = m => { const t = m / L; return [lerp(top[0], foot[0], t), lerp(top[1], foot[1], t) - 14 * t * (1 - t) - 2.1, lerp(top[2], foot[2], t)]; }; return { top, foot, line, feet: Array.from({ length: 30 }, (_, i) => at(lerp(1.05, L - 2.7, i / 29))) }; })();
// a hammock between two trees: where its line is (middle, metres of her), how deep it hangs
export const HAMMOCK = { x: -4.95, y: BED + 1.45, z: -2.9, sag: .66 };
// drawn round the line it swings about, which runs along z
export function hammock(b) {
  const h = 2.15, { sag } = HAMMOCK, y = t => -sag * 4 * t * (1 - t); for (const e of [-1, 1]) { pen.canvas(b, e > 0 ? 0xd9b050 : 0xc79a40); surf(b, (u, v) => { const t = .13 + u * .74, w = (v - .5) * 1.05 * sin(PI * min(1, max(0, u * .84 + .08))); return [w, y(t) + abs(v - .5) ** 1.6 * .62 * sin(PI * u) + e * .004, lerp(-h, h, t)]; }, 22, 8, { flip: e > 0 }); }
  // stripes across the cloth, a fringe, a wooden bar at each end, and the cords
  pen.canvas(b, 0xb8492e); for (const u of [.2, .3, .5, .7, .8]) for (const e of [-1, 1]) surf(b, (q, v) => { const t = .13 + (u + (q - .5) * .035) * .74, w = (v - .5) * 1.05 * sin(PI * min(1, max(0, (u + (q - .5) * .035) * .84 + .08))); return [w, y(t) + abs(v - .5) ** 1.6 * .62 * sin(PI * u) + e * .007, lerp(-h, h, t)]; }, 1, 8, { flip: e > 0 });
  for (const e of [-1, 1]) { const t = e < 0 ? .13 : .87, z = lerp(-h, h, t), Y = y(t); pen.timber(b, 0xb98c5c); b.cyl([-.42, Y + .02, z], [.42, Y + .02, z], .018, .018, 8, 3); pen.rope(b); for (const w of [-.38, -.2, 0, .2, .38]) tube(b, [[w, Y + .02, z], [0, 0, e * h]], .008, 4); }
  pen.canvas(b, 0x3e6b52); slab(b, -.3, y(.27) + .1, -.98, .3, y(.27) + .24, -.62, .06);
}
// a lantern on a crooked stick
const lanternPost = b => { pen.timber(b, 0xa08a6a); tube(b, [[0, -.3, 0], [.02, .5, .01], [-.02, 1.1, 0], [.03, 1.52, 0], [.17, 1.62, 0], [.27, 1.55, 0]], [.04, .036, .032, .028, .022, .016], 7); pen.iron(b, 0x2b3134); tube(b, [[.26, 1.56, 0], [.26, 1.47, 0]], .005, 4); turn(b, [[.02, 1.47], [.05, 1.44], [.085, 1.41], [.085, 1.395]], 10, .26, 0); turn(b, [[.075, 1.2], [.085, 1.18], [.085, 1.165], [0, 1.165]], 10, .26, 0); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; b.bar([.26 + cos(a) * .075, 1.18, sin(a) * .075], [.26 + cos(a) * .075, 1.4, sin(a) * .075], .007); } pen.lit(b, 0xffcf8a); turn(b, [[0, 1.19], [.028, 1.2], [.036, 1.26], [.02, 1.33], [0, 1.36]], 8, .26, 0); pen.clear(b, .12, 0xffe6c0); turn(b, [[.066, 1.18], [.07, 1.3], [.066, 1.4]], 10, .26, 0); }; lanternPost.near = 130;
const can = b => { pen.zinc(b, 0x8fa39a); turn(b, [[.17, 0], [.17, .02], [.165, .34], [.155, .36], [.15, .33]], 18); pen.zinc(b, 0x7d9188); tube(b, [[.15, .08, 0], [.32, .24, 0], [.46, .43, 0]], [.035, .025, .02], 8); turn(b, [[.02, .43], [.06, .47], [.055, .485], [0, .485]], 10, .47, 0); tube(b, [[-.16, .1, 0], [-.3, .22, 0], [-.28, .4, 0], [-.1, .48, 0], [.1, .42, 0], [.15, .34, 0]], .012, 6); }; can.near = 60;
const barrow = b => { pen.timber(b, 0xb98a58); for (const e of [-.26, .26]) beam(b, [-.95, .52, e * 1.15], [.75, .28, e * .55], .045, .055, .008); pen.painted(b, 0x3e6b52); surf(b, (u, v) => { const a = (u - .5) * 2, k = .28 + v * .1; return [-.05 + a * .5 * (.8 + v * .3), .34 + v * .3 + max(0, a) * .05, -k]; }, 4, 2, { flip: true }); surf(b, (u, v) => { const a = (u - .5) * 2, k = .28 + v * .1; return [-.05 + a * .5 * (.8 + v * .3), .34 + v * .3 + max(0, a) * .05, k]; }, 4, 2); for (const e of [-1, 1]) surf(b, (u, v) => [-.05 + e * .5 * (.8 + v * .3), .34 + v * .3 + max(0, e) * .05, (u - .5) * 2 * (.28 + v * .1)], 2, 2, { flip: e < 0 }); b.scan('dirt', 0x6a4a34); surf(b, (u, v) => [-.05 + (u - .5) * 1.05, .54 + .16 * sin(u * PI) * sin(v * PI), (v - .5) * .66], 8, 6, { flip: true }); pen.iron(b); tube(b, ring(.2, 0, 16).map(([p, , q]) => [.78 + p, .2 + q, 0]), .03, 7, true); for (const e of [-1, 1]) b.cyl([.78, .2, e * .02], [.78, .2, e * .16], .015, .015, 6, 3); for (const e of [-.26, .26]) beam(b, [-.45, .42, e], [-.5, .0, e * 1.1], .04, .04, .006); }; barrow.near = 80;
// ---- the crew. They water her every evening
function crew(s) {
  const on = (x, y, z, yaw, clip, look) => s.person(...S(x, y, z), yaw, clip, look), y1 = A.y1 + .13, y2 = B.y1 + .13; on(-29.2, y2 - .02, 7.1, .2, 'look', { type: 7, top: 0xf2ecdc }); on(-30, C.y0 + .04, -1.6, PI / 2, 'idle'); on(-19.4, deckY(-19), 6.6, -1.2, 'talk'); on(-18.8, deckY(-19), 5.7, 2.4, 'phone'); on(-24.6, y1, 3, PI / 2, 'look'); on(39.4, deckY(39), -2.2, 1.2, 'point', { type: 9 }); on(8.8, deckY(8.8), .4, PI / 2, 'look');
  s.person(-28.9, .02, -23.4, -2.5, 'sit', { type: 9 }); s.person(27.6, .02, -14.6, .9, 'talk'); s.person(28.8, .02, -13.7, -2.2, 'idle', { type: 5 }); s.person(-3.4, .02, -15.0, .4, 'point'); s.person(36.8, .02, -23.6, -2.6, 'phone'); s.stroll([[30, -16], [12, -16], [-8, -18], [-26, -19]], { v: 1.0 }); s.stroll([[46, -18], [62, -16], [78, -13]], { v: 1.2, look: { type: 5 } });
}
