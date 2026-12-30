// The House Tree: a lime tree as high as a church tower. Steps go round its trunk to three small houses and on to a nest at the very top; a chute of copper leads
// from the second floor back to the grass, a swing hangs on a very long rope, and in the trunk is a library whose librarian works at night.
import { atan2, exp, hypot, pow } from '../../core/exact.js';
import { rng } from '../../core/util.js';
import { KIND } from '../../game/fx.js';
import { PREFABS } from '../prefabs.js';
import { Spot, steps } from './valdorne_kit.js';
import { AT, CHUTE, NEST, PIVOT } from './valdorne_at.js';
import * as F from './valdorne_fine.js';
import * as Q from './valdorne_parts.js';
import * as P from './valdorne_pens.js';
import { TAU, ball, disc, hoop, tube, turned, sin, cos, lerp, clamp } from './valdorne_shapes.js';
import { cat, owl, placed } from './valdorne_animals.js';
import { guide, notice } from './valdorne_guide.js';
const { put } = Q, PI = Math.PI, BACK = -PI / 2, RISE = .18, TURN = .085;
// a number that depends on another: straight lines between the given points
const table = l => y => { let i = 1; while (i < l.length - 1 && y > l[i][0]) i++; const [a, p] = l[i - 1], [b, q] = l[i]; return lerp(p, q, clamp((y - a) / (b - a), 0, 1)); };

// ---- the tree itself
const girth = table([[-2, 3.5], [0, 3.25], [2.5, 2.88], [6, 2.55], [12, 2.32], [18, 2.2], [22.5, 2.3], [25.5, 1.9], [28.5, 1.35], [30.4, 1.15]]), TOP = 30.4;
// roots: which way, how far they reach, how wide they are. The back stays free for the door
const ROOTS = [[.1, 2.7, .25], [.95, 1.9, .28], [1.75, 3.1, .24], [2.6, 2.3, .27], [3.5, 2.9, .25], [5.6, 2.6, .24]];
const apart = (a, c) => { const d = Math.abs(a - c) % TAU; return d > PI ? TAU - d : d; };
const root = (a, y) => { const k = pow(clamp(1 - y / 2.9, 0, 1.7), 2.5); let s = 0; if (k > 0) for (const [c, l, w] of ROOTS) { const d = apart(a, c) / w; if (d < 3) s += l * k * exp(-d * d); } return s; };
const surf = (a, y, fine) => {
  const c = cos(a), s = sin(a), g = girth(y), lump = F.noise(c * 2.2 + 5, y * .3, s * 2.2) - .5; if (!fine) return g * (1 + lump * .2) + root(a, y);
  const w = F.noise(c * 4 + 1, y * .55, s * 4) * 5, ridge = Math.abs(sin(a * 13 + w + y * .16)); return g * (1 + lump * .2) + root(a, y) + (.5 - ridge) * .15 * clamp(1.5 - y * .02, .4, 1);
};
const LEVELS = [-1.5, -.9, -.45, -.1, .2, .5, .8, 1.15, 1.5, 1.85, 2.2, 2.6, 3.1, 3.7, 4.4, 5.2, 6.1, 7, 8, 9, 10, 11, 12, 13, 14, 15.2, 16.4, 17.6, 18.8, 20, 21.2, 22.4, 23.6, 24.8, 26, 27.2, 28.4, 29.5, TOP];
const DOOR = { half: 2.5, w: 1.02, h: 2.05, r: 3.32 }; // of the library: half as many cells wide, its clear measures, how far out it stands
function trunk(b, fine) {
  const n = fine ? 88 : 30, Y = fine ? LEVELS : LEVELS.filter((_, i) => i % 3 === 0 || i === LEVELS.length - 1), m = Y.length - 1, step = TAU / n; P.barked(b, 0x8c7a64, { moss: .4, size: 3.4 });
  F.skin(b, n, m, (u, v) => { const a = BACK + PI - (u * n + .5) * step, y = Y[Math.round(v * m)], r = surf(a, y, fine); return [cos(a) * r, y, sin(a) * r]; }, { round: 1, hole: fine ? (u, v) => { const y = Y[Math.floor(v * m)]; return Math.abs((u - .5) * n) < DOOR.half && y > -.2 && y < DOOR.h - .05; } : undefined });
  // where the lightning took the top off, a long time ago
  P.larch(b, 0x9a8a74); F.skin(b, fine ? 28 : 10, 3, (u, v) => { const a = u * TAU, r = girth(TOP) * v; return [cos(a) * r, TOP + (v < .9 ? (F.noise(cos(a) * r * 4, 2, sin(a) * r * 4) - .3) * .3 : 0), sin(a) * r]; }, { round: 1 });
}
// limbs: height at the trunk, direction, length, how much they rise, how thick, how they bend
const LIMBS = [[12.2, .2, 15, 5.6, .62, .12], [13.2, 1.1, 14.5, 6.2, .55, -.14], [12.9, 2.4, 15.5, 5.4, .6, .1], [13.7, 5.15, 14.5, 6.2, .58, -.1], [18.6, 1.5, 17.5, 3.4, .68, .02], [20.6, 2.45, 13.5, 5.6, .5, .18], [19.5, 4.1, 15.5, 6, .56, .12],
  [20.2, 5.75, 14.5, 6, .52, -.12], [20.6, .5, 14, 6, .5, .1], [25.6, 5.9, 6.6, 11.6, .7, .3], [27, .7, 6, 10.6, .6, .25], [23.6, 2.4, 7.6, 12.6, .8, .2], [25.5, 4, 7.4, 11.4, .75, -.25]];
const limb = ([y, a, l, up, , k]) => t => { const r = 1.2 + l * t, e = a + k * t * t * 3, w = .28 * sin(t * 7 + a * 5) * t; return [cos(e) * r - sin(e) * w, y + up * (up > 9 ? t : pow(t, 1.4)) + .3 * sin(t * 5 + a) * t, sin(e) * r + cos(e) * w]; };
// side branches grow out of a limb: from where on it, to which side, how long
const TWIGS = [[.46, .75, 4.6], [.62, -.8, 4.8], [.78, .7, 3.8]], twig = (l, i) => { const f = limb(l), [t0, s, len] = TWIGS[i], p = f(t0), q = f(t0 + .05), a = atan2(q[2] - p[2], q[0] - p[0]) + s * (l[1] > 3 ? -1 : 1); return t => [p[0] + cos(a) * len * t, p[1] + (1.3 + len * .35) * pow(t, 1.3), p[2] + sin(a) * len * t]; };
function branch(b, f, r0, r1, n, m, fine) {
  const C = Array.from({ length: m + 1 }, (_, i) => f(i / m)); F.skin(b, n, m, (u, v) => {
    const i = Math.round(v * m), p = C[i], d = F.nrm(F.sub(C[Math.min(m, i + 1)], C[Math.max(0, i - 1)])), s = F.nrm(F.cross(d, [0, 1, 0])), w = F.cross(s, d), a = -u * TAU, r = lerp(r0, r1, pow(v, .8)) * (i ? i < m ? 1 : .12 : 1.5) * (1 + (fine ? (F.noise(p[0] * 1.5 + cos(a) * 1.3, p[1] * 1.5, p[2] * 1.5 + sin(a) * 1.3) - .5) * .45 : 0));
    return F.add(p, F.add(F.mul(s, cos(a) * r), F.mul(w, sin(a) * r)));
  }, { round: 1 });
}
function limbs(b, q) { P.barked(b, 0x8a7a66, { moss: .4, size: 1.9 }); const n = [5, 8, 12][q], m = [4, 9, 15][q]; for (const l of LIMBS) { branch(b, limb(l), l[4], .16, n, m, q > 1); if (q) TWIGS.forEach((_, i) => { if (l[3] < 9 || i < 2) branch(b, twig(l, i), l[4] * .42, .09, q > 1 ? 8 : 5, q > 1 ? 7 : 4, 0); }); } }
// what grows on the limbs: whole small trees, as they stand in the woods. [x, y, z, size]
const SHOOTS = [], TUFTS = [];
for (const [i, l] of LIMBS.entries()) {
  const f = limb(l), lead = l[3] > 9, view = i > 4 && (apart(l[1], .1) < .5 || apart(l[1], 1.9) < .5); // two gaps in the crown, for whoever sits in the nest: to the town and to the lake
  for (const [t, s] of lead ? [[.98, view ? .5 : .66]] : [[.99, view ? .5 : .74]]) SHOOTS.push([...f(t), s]);
  // thick leaves on the limbs themselves: bushes hung into them, their lowest leaves below the wood
  for (const t of lead ? [.52, .68, .84, .98] : [.56, .69, .82, .94, 1.04]) if (i !== 4 || t < .6 || t > .8) { const k = 1.55 + (i * 5 + t * 90 | 0) % 7 * .13, p = f(t); TUFTS.push([p[0] + sin(i * 9 + t * 40) * .9, p[1] - k * 1.15, p[2] + cos(i * 7 + t * 50) * .9, view ? k * .8 : k]); }
  TWIGS.forEach((_, k) => { const g = twig(l, k), z = 1.35 + (i * 3 + k * 4) % 6 * .13; if (lead && k > 1) return; if (!(view && k === 1)) SHOOTS.push([...g(.97), (lead ? .46 : .56) + (i * 7 + k * 5) % 5 * .035]); for (const t of [.55, 1.02]) { const p = g(t); TUFTS.push([p[0], p[1] - z * 1.1, p[2], z]); } });
}
const LEAF = [[1.02, 1.1, .66, .08], [1.3, 1.24, .5, .2], [.86, 1.02, .66, .1], [1.6, 1.42, .4, .45]];

// ---- decks, one above the other, each open where the steps arrive: height, edge, where they begin
const SPAN = 4.75, DECKS = [{ y: 8.1, r: 7.2, a: 3.6 }, { y: 15.3, r: 6.8, a: 1.067 }, { y: 22.5, r: 6.2, a: 4.82 }], CELLS = 10, W0 = SPAN / CELLS;
const plank = (b, a, c, d, e, t, ends = 1) => { const n = [0, -t, 0], A = F.add(a, n), C = F.add(c, n), D = F.add(d, n), E = F.add(e, n), g = F.nrm(F.sub(c, a)); F.grain(b, [a, c, d, e], g); F.grain(b, [E, D, C, A], g); F.grain(b, [A, C, c, a], g); F.grain(b, [D, E, e, d], g); if (ends) { const h = F.nrm(F.sub(d, c)); F.grain(b, [C, D, d, c], h); F.grain(b, [E, A, a, e], h); } };
const gapAt = (i, a) => i === 1 && Math.abs(a - CHUTE.a) < .13; // the way to the chute
function deck(b, i, R, fine) {
  const { y, r, a } = DECKS[i], g = girth(y), p = (q, e, h = 0) => [cos(e) * q, y + h, sin(e) * q];
  if (!fine) { P.larch(b, 0xa38f72); for (let k = 0; k < CELLS; k++) { const u = a + k * W0, v = u + W0; b.quad(p(r, u), p(g - .1, u), p(g - .1, v), p(r, v), undefined, [0, 1, 0]); b.quad(p(r, v, -.22), p(g, v, -.22), p(g, u, -.22), p(r, u, -.22), undefined, [0, -1, 0]); b.quad(p(r, v, -.22), p(r, u, -.22), p(r, u), p(r, v)); b.quad(p(r, v, .94), p(r, u, .94), p(r, u, 1.04), p(r, v, 1.04)); } return; }
  for (let k = 0; k < CELLS; k++) {
    const u = a + k * W0 + .0012, v = u + W0 - .0024, n = Math.round((r - g + .25) / .165);
    for (let j = 0; j < n; j++) { const q = lerp(g - .25, r, j / n) + .003, s = lerp(g - .25, r, (j + 1) / n) - .003, h = (R() - .5) * .008; P.larch(b, F.vary(0xab9674, R, .15), { wear: .35 }); plank(b, p(s, v, h), p(s, u, h), p(q, u, h), p(q, v, h), .045, !k || k === CELLS - 1); }
    P.larch(b, 0x86725a); F.beam(b, p(r + .02, u, -.11), p(r + .02, v, -.11), .05, .22, .008);
  }
  for (let k = 0; k <= CELLS; k++) {
    const e = a + k * W0; P.larch(b, F.vary(0x86725a, R, .1)); F.beam(b, p(g - .3, e, -.15), p(r - .03, e, -.15), .11, .2, .01); if (k % 2) continue;
    F.log(b, p(girth(y - 2.7) - .2, e, -2.75), p(r * .7, e, -.24), .1, R, { n: 8, m: 1, pen: P.barked, cut: P.endgrain });
  }
  // the railing: crooked branches, no two alike
  const line = (l, end) => l.forEach((q, k) => {
    const o = l[k + 1], w = F.vary(0x9a8266, R, .12), pen = () => P.barked(b, w), opt = { n: 7, m: 1, pen, cut: P.endgrain }; F.log(b, F.add(q, [0, -.25, 0]), F.add(q, [0, 1.08, 0]), .048, R, opt); if (!o || end?.(k)) return;
    F.log(b, F.add(q, [0, 1.03, 0]), F.add(o, [0, 1.03 + (R() - .5) * .04, 0]), .042, R, opt); F.log(b, F.add(q, [0, .28, 0]), F.add(o, [0, .3, 0]), .028, R, opt);
    if (R() < .5) { F.log(b, F.add(q, [0, .28, 0]), F.add(o, [0, 1, 0]), .022, R, { ...opt, n: 6 }); F.log(b, F.add(q, [0, 1, 0]), F.add(o, [0, .3, 0]), .022, R, { ...opt, n: 6 }); } else for (const t of [.25, .5, .75]) F.log(b, F.add(F.mix(q, o, t + (R() - .5) * .06), [0, .28, 0]), F.add(F.mix(q, o, t), [0, 1.02, 0]), .02, R, { ...opt, n: 6 });
  });
  line(Array.from({ length: CELLS * 2 + 1 }, (_, k) => p(r - .1, a + k * W0 / 2)), k => gapAt(i, a + (k + .5) * W0 / 2)); line([1, .5, 0].map(t => p(lerp(g + 1.45, r - .1, t), a))); line([1, .5, .03].map(t => p(lerp(g + .1, r - .1, t), a + SPAN)));
}

// ---- the steps: a straight flight from the grass, then round and round
const ENTRY = { a: .6, r0: 8.95, r1: 4.75, y: 2.7 }, FLIGHTS = [[1.05, 2.7, 30, TURN], [3.95, 8.1, 40, TURN], [1.417, 15.3, 40, TURN], [5.2, 22.5, 45, .131]]; // from which angle, from which height, how many
const edge = (a, y) => Math.max(girth(y) + .02, surf(a, y) - .1), HAND = 1.28;
function flight(b, k, R) {
  const [a0, y0, n, w] = FLIGHTS[k], rail = []; for (let i = 0; i < n; i++) {
    const a = a0 + (i + .5) * w, y = y0 + (i + 1) * RISE, r = edge(a, y), l = HAND + .1; const z = (r + l) * w / 2 + .03, z0 = r * w / 2 + .03;
    put(b, 0, 0, 0, -a, () => { P.larch(b, F.vary(0xa98f6c, R, .15), { wear: .55 }); plank(b, [r + l, y, z], [r + l, y, -z], [r - .3, y, -z0], [r - .3, y, z0], .06); P.dark(b); F.beam(b, [r - .25, y - .42, 0], [r + l * .72, y - .09, 0], .07, .09, .01); });
    if (i % 4 === 1 || i === n - 1) { const p = [cos(a) * (r + l - .06), y, sin(a) * (r + l - .06)]; F.log(b, F.add(p, [0, -.12, 0]), F.add(p, [0, 1.06, 0]), .034, R, { n: 7, m: 1, pen: () => P.barked(b, 0x9a8266), cut: P.endgrain }); rail.push(p); }
  }
  P.cloth(b, 0xc3ab7e); for (let i = 0; i < rail.length - 1; i++) for (const [h, r] of [[.98, .02], [.52, .014]]) F.rope(b, F.sag(F.add(rail[i], [0, h, 0]), F.add(rail[i + 1], [0, h, 0]), .06, 5), r, { step: .6 });
}
function entry(b, R, g) {
  const { a, r0, r1, y } = ENTRY, n = 16, at = (r, s, h) => [cos(a) * r - sin(a) * s, h, sin(a) * r + cos(a) * s], base = Math.min(g(...[at(r0, .6, 0), at(r0, -.6, 0)][0].filter((_, i) => i !== 1)), -.1);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, r = lerp(r0, r1, t), h = lerp(base, y, (i + 1) / n), e = (r0 - r1) / n / 2 + .025; P.larch(b, F.vary(0xa98f6c, R, .15), { wear: .6 }); plank(b, at(r + e, .72, h), at(r + e, -.72, h), at(r - e, -.72, h), at(r - e, .72, h), .055); }
  for (const s of [.74, -.74]) {
    P.dark(b); F.beam(b, at(r0 + .3, s, base - .5), at(r1 - .05, s, y - .16), .07, .26, .012); for (const t of [0, .33, .66, 1]) { const r = lerp(r0 - .1, r1 + .05, t), h = lerp(base, y, t), G = g(...[at(r, s, 0)[0], at(r, s, 0)[2]]); F.log(b, at(r, s * 1.07, Math.min(h, G) - .3), at(r, s * 1.07, h + 1.12), .055, R, { n: 8, m: 1, pen: () => P.barked(b, 0x9a8266), cut: P.endgrain }); }
    F.log(b, at(r0 - .1, s * 1.07, base + 1.05), at(r1 + .05, s * 1.07, y + 1.05), .045, R, { n: 8, m: 3, pen: () => P.barked(b, 0x9a8266), cut: P.endgrain }); F.log(b, at(r0 - .1, s * 1.07, base + .55), at(r1 + .05, s * 1.07, y + .55), .028, R, { n: 7, m: 2, pen: () => P.barked(b, 0x9a8266), cut: P.endgrain });
  }
  // the landing
  const u0 = .22, u1 = 1.1, c = 4, p = (q, e, h = 0) => [cos(e) * q, y + h, sin(e) * q]; for (let k = 0; k < c; k++) { const u = lerp(u0, u1, k / c), v = lerp(u0, u1, (k + 1) / c); for (let j = 0; j < 13; j++) { const q = lerp(2.7, 4.8, j / 13), s = q + .158; P.larch(b, F.vary(0xab9674, R, .15), { wear: .5 }); plank(b, p(s, v), p(s, u), p(q, u), p(q, v), .05); } P.dark(b); F.beam(b, p(4.8, u, -.12), p(4.8, v, -.12), .06, .2, .01); }
  for (const e of [u0, .66, u1]) { P.dark(b); F.beam(b, p(2.5, e, -.15), p(4.78, e, -.15), .12, .19, .012); const x = cos(e) * 4.4, z = sin(e) * 4.4; F.log(b, [x, g(x, z) - .4, z], [x, y - .24, z], .11, R, { n: 9, m: 1, pen: P.barked, cut: P.endgrain }); }
  const l = [p(2.95, u0 + .02), p(3.9, u0 + .02), p(4.7, u0 + .02), p(4.7, .42)], m = [p(4.7, .79), p(4.7, u1), p(4.15, u1 + .01)]; for (const q of [l, m]) q.forEach((e, k) => { const pen = () => P.barked(b, 0x9a8266), o = q[k + 1]; F.log(b, F.add(e, [0, -.2, 0]), F.add(e, [0, 1.08, 0]), .046, R, { n: 7, m: 1, pen, cut: P.endgrain }); if (o) for (const h of [1.03, .55]) F.log(b, F.add(e, [0, h, 0]), F.add(o, [0, h, 0]), .034, R, { n: 7, m: 1, pen, cut: P.endgrain }); });
}

// ---- the houses. Each stands on its deck with one side to the trunk; its front (+z) looks along the deck, its gable out into the country
const HOUSE = [{ a: 1.02, q: 5.35, w: 3, d: 3.1, h: 2.25, rise: 1.75 }, { a: 2.5, q: 5.05, w: 2.8, d: 3, h: 2.2, rise: 2.1 }, { a: 1.72, q: 4.55, r: 1.55 }], WAY = [.34, .98, 2.02];
const house = (s, i) => { const { a, q } = HOUSE[i], { y } = DECKS[i]; return new Spot(s.c, ...s.pos(cos(a) * q, y, sin(a) * q), s.yaw - a + (i ? 0 : PI)); }; // the first one looks back along the steps, the others on
function cottage(b, R, i) {
  const { w, d, h, rise } = HOUSE[i], tone = [0xa8865e, 0x9a8a78][i], shut = [0x2f6a58, 0xb8452e][i], out = i ? 1 : -1, H = [['f', WAY[0], 0, WAY[1], WAY[2]], [out > 0 ? 'r' : 'l', 0, .82, .95, 1.05], ['b', -.1, .9, .8, .9]];
  Q.loghouse(b, w, d, h, R, { k: rise / (d / 2), holes: H, col: tone, r: .1, end: .2 }); Q.roofing(b, w, d, h, rise, R, { over: .48, top: ['shake', 'shake'], col: [0x8f6a52, 0x7d8a86][i], thick: .2, gable: [0xa0522f, 0x5d7f8c][i] });
  if (!i) { P.iron(b, 0x3a3f42); turned(b, [[.15, 3.02], [.15, 3.1], [.075, 3.16], [.07, 3.72], [.085, 3.72], [.085, 3.75], [.07, 3.75]], 14, -.95, -.85); for (let k = 0; k < 3; k++) { const a = k * 2.09; b.bar([-.95 + cos(a) * .07, 3.74, -.85 + sin(a) * .07], [-.95 + cos(a) * .1, 3.86, -.85 + sin(a) * .1], .008); } turned(b, [[.16, 3.86], [.001, 3.96]], 14, -.95, -.85); }
  const win = { deep: .08, shut, open: 1, box: 1 }; put(b, out * (w / 2 + .01), .85, 0, out * TAU / 4, () => Q.casement(b, .9, .99, R, win)); put(b, -.1, .93, -d / 2 - .01, PI, () => Q.casement(b, .74, .84, R, { ...win, box: 0 }));
  put(b, WAY[0], .02, d / 2 + .02, 0, () => Q.plankdoor(b, WAY[1] - .06, WAY[2] - .06, R, { open: 1.9, col: shut })); P.granite(b, 0xa29c90); F.bev(b, WAY[0] - .6, 0, d / 2 + .04, WAY[0] + .6, .05, d / 2 + .4, .02, 'y'); // the step
  put(b, -.82, 1.75, d / 2 + .3, 0, () => { P.iron(b); b.bar([0, .02, -.26], [0, .02, .02], .018); Q.lantern(b, { k: .72 }); });
}
// what stands in the kitchen, and what in the bedroom
function kitchen(b, R) {
  put(b, -.95, .03, -.85, .7, () => Q.stove(b, 3.2)); put(b, .72, .03, -.72, 0, () => { Q.table(b, .95, .7, R, { h: .7 }); Q.mug(b, -.2, .71, .12, 0xb8322a); Q.mug(b, .22, .71, -.1, 0x2f62a0); P.glaze(b, 0xe8dcc0); turned(b, [[.02, .71], [.09, .72], [.14, .77], [.13, .775], [.03, .74]], 14, 0, .02); P.planed(b, 0xd98a3a); for (const [x, z] of [[-.03, .03], [.04, 0], [0, -.05]]) ball(b, [x, .785, z], [.045, .03, .045], 9, 6); });
  put(b, .35, .03, -.05, .4, () => Q.stool(b, R)); put(b, -1.36, 1.45, .3, TAU / 4, () => Q.shelf(b, 1.1, R)); P.brass(b); for (let k = 0; k < 4; k++) put(b, .15 + k * .22, 1.62 - k % 2 * .06, -1.36, 0, () => { turned(b, [[.07, 0], [.075, .01], [.07, .07], [.075, .075]].map(([r, y]) => [r, y]), 12); b.cyl([.07, .06, 0], [.2, .08, 0], .008, .007, 5); });
  put(b, .1, .035, .55, 0, () => Q.rug(b, .5, [0xb8322a, 0xf0e6d0, 0x2f6a58], R));
}
function bedroom(b, R) {
  put(b, .72, .03, -.4, 0, () => Q.bed(b, .82, 1.75, R, { col: 0x2f62a3, hump: 1 })); put(b, -.85, .03, -.95, 0, () => { Q.crate(b, .5, .45, .4, R); P.jar(b, 0xffe2b0); ball(b, [0, .56, 0], .05, 10, 7); P.brass(b); turned(b, [[.07, .45], [.075, .46], [.02, .48], [.03, .52]], 12); });
  put(b, -1.26, 1.62, .1, TAU / 4, () => Q.coat(b, R, 0xe0a22c, .9)); put(b, -.3, .035, .3, 0, () => Q.rug(b, .55, [0x2f5f9a, 0xf0e6d0, 0xe0a22c], R)); put(b, -1.0, .03, .75, 1.2, () => Q.boots(b, R)); placed(b, .72, .56, .42, 2.6, 1, e => cat(e, { pose: 1, c: [0xd08a48, 0xa8602c, 0xf4ead8] }));
}
// the third is round and has a hat: the club room. Boards upright, shingles in rings, a trout of brass on the tip
function tower(b, R) {
  const { r } = HOUSE[2], h = 2.25, n = 26, cell = TAU / n, D = 3, win = [8, 13, 20]; const open = (u, v) => { const i = Math.floor(u * n), y = v * h; return i < D && y < 2.02 || win.some(w => (i === w || i === w + 1) && y > .9 && y < 1.75); };
  for (const q of [r, r - .1]) F.skin(b, n, 10, (u, v) => { const a = (q < r ? 1 : -1) * u * TAU + (q < r ? 0 : TAU) + TAU / 4 - D * cell / 2; return [cos(a) * q, v * h, sin(a) * q]; }, { round: 1, hole: (u, v) => open(q < r ? u : 1 - u, v), pen: u => q < r ? P.planed(b, F.blend(0xb98a5a, 0x8a6238, F.noise((u * n | 0) * 7.3, 1, 1))) : P.painted(b, F.blend(0xf0e4c8, 0xc9b48c, F.noise((u * n | 0) * 7.3, 2, 1)), { wear: .7 }) });
  const at = (i, q) => { const a = TAU / 4 - D * cell / 2 + i * cell; return [cos(a) * q, sin(a) * q, a]; };
  for (const w of win) { const [x, z, a] = at(w + 1, r - .03); put(b, x, .9, z, TAU / 4 - a, () => Q.casement(b, 2 * r * sin(cell) - .02, .86, R, { shut: 0xb8452e, open: 1, box: w === 13 })); }
  { const [x, z, a] = at(1.5, r - .02); put(b, x, .02, z, TAU / 4 - a, () => Q.plankdoor(b, 2 * r * sin(D * cell / 2) - .1, 1.95, R, { open: 2, col: 0xb8452e })); }
  const m = 15, H = 3.5; F.skin(b, 30, m * 2, (u, v) => { const j = Math.round(v * m * 2), k = (j + 1) >> 1, t = (j & 1 ? k - 1 + .999 : k) / m, q = lerp(r + .55, .03, pow(t, .82)) + (j & 1 ? 0 : .02) + .03 * sin(t * 9), a = -u * TAU + k * .35; return [cos(a) * q + .28 * t * t, h - .22 + H * pow(t, 1.12), sin(a) * q]; }, { round: 1, pen: (u, v, i, j) => P.shake(b, F.blend(0xb0583a, 0x6f3a2a, F.noise(i * 3.1, (j >> 1) * 5.7, 3))) });
  P.larch(b, 0x8a6a4a); F.skin(b, 30, 1, (u, v) => { const a = u * TAU, q = lerp(.2, r + .52, v); return [cos(a) * q, h - .02 - .2 * v + (1 - v) * .5, sin(a) * q]; }, { round: 1, both: 1 });
  const y = h - .22 + H; P.brass(b); ball(b, [.28, y + .02, 0], .07, 10, 7); b.cyl([.28, y, 0], [.28, y + .75, 0], .012, .01, 6); put(b, .28, y + .78, 0, .6, () => { tube(b, [[-.3, 0, 0], [-.2, .0, 0], [-.05, .02, 0], [.12, .02, 0], [.26, 0, 0], [.33, -.01, 0]], t => .075 * sin(clamp(t * 1.05 + .08, 0, 1) * PI) + .008, 9); for (const s of [1, -1]) b.tri([-.28, 0, 0], [-.44, s * .12, 0], [-.36, 0, 0]); b.tri([-.02, .08, 0], [.1, .17, 0], [.12, .08, 0]); });
  put(b, .92, 1.75, r + .16, 0, () => { P.iron(b); b.bar([0, .02, -.3], [0, .02, .02], .018); Q.lantern(b, { k: .72 }); });
}
function club(b, R) {
  put(b, .2, .03, -.35, .3, () => { Q.table(b, .9, .8, R, { h: .62 }); P.cloth(b, 0xe9dcb8); F.skin(b, 6, 4, (u, v) => [(u - .5) * .7, .624 + .02 * Math.abs(u - .5) * 2, (.5 - v) * .5]); b.s(0xb8322a, .8); for (const [x, z] of [[-.2, -.1], [-.08, .02], [.05, -.02], [.16, .1]]) disc(b, x, .636, z, .014, 7); P.brass(b); turned(b, [[.03, .63], [.032, .65], [.03, .655]], 12, .22, -.14); });
  for (const [x, z, t] of [[-.75, -.3, .4], [.35, .55, 2]]) put(b, x, .03, z, t, () => Q.stool(b, R)); put(b, 0, .034, 0, 0, () => Q.rug(b, .85, [0x2f6a58, 0xf0e6d0, 0xb8452e, 0xe0a22c], R)); put(b, 0, 2.3, 0, 0, () => Q.lantern(b, { k: .9 }));
}
function farHouse(b, i) {
  const o = HOUSE[i]; b.k; P.larch(b, 0xa08660); if (o.r) { b.cyl([0, 0, 0], [0, 2.2, 0], o.r, o.r, 9, 0); P.shake(b, 0x9a4f36); b.cyl([0, 2.05, 0], [.28, 5.5, 0], o.r + .55, .03, 9, 0); P.glow(b, 0xffcf8f, .5); b.box(-o.r - .02, .95, -.35, o.r + .02, 1.7, .35, 'tb'); return; }
  const { w, d, h, rise } = o; b.box(-w / 2, 0, -d / 2, w / 2, h, d / 2, 'b'); for (const s of [1, -1]) b.tri([s * w / 2, h, s * d / 2], [s * w / 2, h, -s * d / 2], [s * w / 2, h + rise, 0]); P.shake(b, i ? 0x7d8a86 : 0x8f6a52); const k = rise / (d / 2) * .48; for (const s of [1, -1]) b.quad([-s * (w / 2 + .48), h - k + .12, s * (d / 2 + .48)], [s * (w / 2 + .48), h - k + .12, s * (d / 2 + .48)], [s * (w / 2 + .48), h + rise + .14, 0], [-s * (w / 2 + .48), h + rise + .14, 0]); P.glow(b, 0xffcf8f, .5); b.box(-w / 2 - .02, .9, -.4, w / 2 + .02, 1.75, .4, 'tb');
}

// ---- the chute: staves outside, copper inside, polished by many trousers
const chute = t => { const p = CHUTE.at(t), q = CHUTE.at(Math.min(1, t + .004)), o = CHUTE.at(Math.max(0, t - .004)), d = F.nrm(F.sub(q, o)), s = F.nrm(F.cross(d, [0, 1, 0])); return { p, d, s, n: F.cross(s, d) }; };
function slide(b, R, fine) {
  const n = fine ? 110 : 34, m = fine ? 8 : 4, C = Array.from({ length: n + 1 }, (_, i) => chute(i / n)), at = (u, v, r, up) => { const { p, s, n: N } = C[Math.round(v * n)], a = lerp(-1.42, 1.42, u); return F.add(p, F.add(F.mul(s, sin(a) * r), F.mul(N, (1 - cos(a)) * r * .95 + up))); };
  b.s(0xc9713f, .22, .8); F.skin(b, m, n, (u, v) => at(u, v, .55, 0)); F.skin(b, m, n, (u, v) => at(1 - u, v, .61, -.05), { pen: (u, v, i) => P.larch(b, F.blend(0xa38a68, 0x7d674c, F.noise(i * 5.3, 1, 1))) }); if (!fine) return;
  for (const e of [0, 1]) for (let i = 0; i < n; i += 2) { P.larch(b, F.vary(0xb49b76, R, .1), { wear: .6 }); F.beam(b, F.add(at(e, i / n, .58, 0), [0, .02, 0]), F.add(at(e, Math.min(n, i + 2) / n, .58, 0), [0, .02, 0]), .085, .05, .012, { up: C[i].n }); }
  // iron bands, and what carries it: ropes from the limbs above, props from the ground
  P.iron(b); for (let i = 6; i < n; i += 9) for (let k = 0; k < 8; k++) { const o = r => [at(k / 8, i / n, r, -.05), at((k + 1) / 8, i / n, r, -.05)], [p, q] = o(.625); F.beam(b, p, q, .01, .05, 0, { up: C[i].d }); }
}
function props(b, R, g) {
  for (const t of [.44, .56, .67, .78, .88]) { const { p, s } = chute(t), y = p[1] - .1; for (const e of [1, -1]) { const a = F.add(p, F.mul(s, e * .3)), q = F.add(p, F.mul(s, e * (.55 + y * .1))), G = g(q[0], q[2]); F.log(b, [q[0], G - .4, q[2]], [a[0], y, a[2]], .085, R, { n: 8, m: 2, pen: P.barked, cut: P.endgrain }); P.granite(b, F.vary(0x98948a, R, .1)); F.stone(b, [q[0], G + .02, q[2]], [.24, .12, .22], R, { n: 8, m: 5 }); } P.barked(b); F.log(b, F.add(p, F.add(F.mul(s, -.62), [0, -.16, 0])), F.add(p, F.add(F.mul(s, .62), [0, -.16, 0])), .07, R, { n: 8, m: 1, pen: P.barked, cut: P.endgrain }); }
  for (const [t, i, k] of [[.05, 6, .42], [.15, 6, .54], [.25, 3, .5], [.35, 7, .5]]) { const { p, s } = chute(t); for (const e of [1, -1]) { const q = F.add(p, F.mul(s, e * .62)); P.cloth(b, 0xb79f74); F.rope(b, [F.add(q, [0, .5, 0]), limb(LIMBS[i])(k + e * .012)], .017, { step: 1.2 }); P.iron(b); hoop(b, q[0], q[1] + .5, q[2], .05, .01, 10, 5); } F.log(b, F.add(p, F.add(F.mul(s, -.7), [0, -.12, 0])), F.add(p, F.add(F.mul(s, .7), [0, -.12, 0])), .06, R, { n: 8, m: 1, pen: P.barked, cut: P.endgrain }); }
}

// ---- the nest: branches as thick as an arm, moss and a quilt inside, an egg nobody has claimed so far
function nest(b, R) {
  const { y, r } = NEST, T = [0x7a6248, 0x8f7658, 0x6a543e, 0x9c8a70]; for (let i = 0; i < 230; i++) { const a = R() * TAU, k = R(), h = y - .42 + k * 1.02, q = r - .32 + .34 * sin(k * PI) + R() * .16, l = .5 + R() * .7, t = (R() - .5) * .5, c = [cos(a) * q, h, sin(a) * q], d = [-sin(a) * cos(t) + cos(a) * (R() - .5) * .3, sin(t) * .6, cos(a) * cos(t) + sin(a) * (R() - .5) * .3]; P.barked(b, F.vary(T[i & 3], R, .12), { size: .5 }); b.cyl(F.add(c, F.mul(d, -l)), F.add(c, F.mul(d, l)), .018 + R() * .024, .01 + R() * .014, 5, 0); }
  P.soil(b, 0xb8a488); disc(b, 0, y - .06, 0, r - .2, 24); P.moss(b, 0xc4cc8c, { size: .7 }); F.skin(b, 44, 7, (u, v) => { const a = u * TAU, q = lerp(.2, r - .16, v); return [cos(a) * q, y - .03 + .42 * v ** 3 + (F.noise(cos(a) * q * 3, 1, sin(a) * q * 3) - .5) * .09, sin(a) * q]; }, { round: 1 });
  for (let i = 0; i < 260; i++) { const a = R() * TAU, q = (r - .3) * (.5 + .5 * Math.sqrt(R())), t = a + 1.57 + (R() - .5) * 1.4, l = .08 + R() * .2, h = y + .015 + .42 * (q / (r - .16)) ** 3; b.s(F.vary(0xd9bf7a, R, .2), .8); b.cyl([cos(a) * q - cos(t) * l, h + .02, sin(a) * q - sin(t) * l], [cos(a) * q + cos(t) * l, h + .03 + R() * .05, sin(a) * q + sin(t) * l], .0035, .002, 4, 0); }
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + .5, q = .7 + (i % 3) * .32, h = y + .05 + .42 * (q / (r - .16)) ** 3; put(b, cos(a) * q, h, sin(a) * q, a * 3, () => { b.s([0xf4f0e6, 0xbfd8dc, 0x8a7a68][i % 3], .8); F.skin(b, 2, 6, (u, v) => [(u - .5) * .05 * sin(Math.min(1, v * 1.15 + .06) * PI) + .02 * v * v, .012 + .03 * v * v + .006 * Math.abs(u - .5), v * .17], { both: 1 }); b.cyl([0, .012, -.05], [.004, .018, .06], .0025, .002, 4, 0); }); }
  // the quilt, cushions against the rim
  const C = [0xb8452e, 0xf0e6d0, 0x2f6a58, 0xe0a22c, 0x3f6f9a]; for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { P.wool(b, C[(i * 2 + j * 3) % 5]); const f = (u, v) => { const x = (i + u) * .17 - .765, z = .25 - (j + v) * .17 + .55; return [x, y + .055 + .3 * Math.max(0, hypot(x, z) / r - .3) ** 2 + .03 * sin(x * 7) * sin(z * 6), z]; }; F.skin(b, 2, 2, f); }
  for (const [a, c] of [[1.2, 0xb8452e], [1.75, 0xf0e6d0], [2.25, 0x2f6a58]]) { P.wool(b, c); put(b, cos(a) * (r - .45), y + .3, sin(a) * (r - .45), TAU / 4 - a, () => F.skin(b, 12, 10, (u, v) => { const x = u * 2 - 1, k = Math.sqrt(Math.max(0, (1 - x ** 6))), w = v * TAU; return [x * .25, sin(w) * .23 * k + .02, cos(w) * .09 * k * Math.sqrt(Math.abs(cos(w)) + .2)]; }, { round: 0 })); }
  put(b, -.85, y + .06, -.75, 0, () => { P.glaze(b, 0xbfe0dc); F.skin(b, 22, 14, (u, v) => { const a = -u * TAU, t = v * PI, q = sin(t) * .27 * (1 - .16 * cos(t) * -1 * .9); return [cos(a) * q, .36 - cos(t) * .36, sin(a) * q]; }, { round: 1 }); for (let i = 0; i < 46; i++) { const a = i * 2.4, y = 1 - 2 * (i + .5) / 46, n = Math.sqrt(1 - y * y), q = n * .272 * (1 + .144 * y), N = F.nrm([cos(a) * n, -y, sin(a) * n]), k = F.nrm(F.cross(N, [0, 1, 0])), w = F.cross(k, N), l = .008 + R() * .017, c = [cos(a) * q, .36 - y * .3625, sin(a) * q]; b.s(F.vary(0x7a6a58, R, .2), .35); const o = b.v(c, N); for (let j = 0; j <= 7; j++) { const e = -j / 7 * TAU; b.v(F.add(c, F.add(F.mul(k, cos(e) * l), F.mul(w, sin(e) * l * .7))), N); if (j) b.I.push(o, o + j, o + j + 1); } }
    F.skin(b, 26, 6, (u, v) => { const a = -u * TAU, q = v * TAU; return [cos(a) * (.265 + cos(q) * .035), .33 + sin(q) * .055 + .015 * sin(a * 2), sin(a) * (.265 + cos(q) * .035)]; }, { round: 1, pen: u => P.wool(b, (u * 13 | 0) % 2 ? 0xb8322a : 0xf2ead8) }); for (const [e, l, c] of [[.55, .3, 0xb8322a], [.95, .22, 0xf2ead8]]) put(b, cos(e) * .285, .33, sin(e) * .285, TAU / 4 - e, () => { P.wool(b, c); F.skin(b, 3, 6, (u, v) => { const h = -v * l, k = .02 + .05 * Math.max(0, v - .5) * 2; return [(u - .5) * .1 + v * .03 * (e > .7 ? -1 : 1), h, k * (h < -.27 ? 1.4 : 1) + .012 * sin(v * 9)]; }, { both: 1 }); for (let i = 0; i < 6; i++) b.cyl([(i / 5 - .5) * .09 + .03 * (e > .7 ? -1 : 1), -l - .035, .075], [(i / 5 - .5) * .09 + .03 * (e > .7 ? -1 : 1), -l + .005, .07], .004, .006, 4, 0); }); });
}

// ---- the library: a round room in the trunk. Shelves all the way round, a wing chair, a lamp, and who works here
const ROOM = { z: -.62, r: 2.1, y: .05, h: 3.05 }, NARROW = .36; // the door is NARROW to each side of the back
function library(b, R) {
  const { z, r, y, h } = ROOM, at = (q, a, e) => [cos(a) * q, e, z + sin(a) * q], a0 = BACK + NARROW, n = 40; P.inside(b, .92, () => {
    P.planed(b, 0x9a7448, { size: 1.4 }); for (let q = z + r + .16; q > -3.24; q -= .165) { const c = q - .08 - z, k = Math.max(Math.abs(c) < r ? Math.sqrt(r * r - c * c) + .3 : 0, DOOR.w / 2 + .12); P.planed(b, F.vary(0x9a7448, R, .14)); F.bev(b, -k, y - .03, q - .16, k, y, q, .004); }
    P.larch(b, 0x8f7452, { size: 1.5 }); const wall = (a, t) => at((r + .06) * (t < .62 ? 1 : Math.sqrt(Math.max(.0004, 1 - ((t - .62) / .38) ** 2))) + (F.noise(cos(a) * 3, t * 3, sin(a) * 3) - .5) * .1, a, y + h * (t < .62 ? t / .62 * .7 : .7 + .3 * sin((t - .62) / .38 * PI / 2)));
    F.skin(b, n, 9, (u, v) => wall(lerp(a0, a0 + TAU - 2 * NARROW, u), v)); F.skin(b, 5, 4, (u, v) => wall(lerp(BACK - NARROW, BACK + NARROW, u), lerp(.62, 1, v)));
    P.barked(b, 0x8a765e, { size: 1.2 }); for (const s of [1, -1]) F.skin(b, 3, 5, (u, v) => { const k = s > 0 ? 1 - u : u, q = lerp(-3.2, z - r * cos(NARROW) + .02, k), x = s * lerp(DOOR.w / 2 + .1, r * sin(NARROW) + .04, k); return [x, v * 2.4 - .1, q]; }); // the passage through the wood
    P.barked(b, 0x7d6a54); F.skin(b, 4, 3, (u, v) => [lerp(-.8, .8, u) * (v ? 1 : .8), 2.16 + .1 * v, lerp(-3.2, z - r + .2, v)]);
    const C = [0x7a2a22, 0x2f4a6a, 0x3f6a4a, 0xb08a3a, 0x5a3f6a, 0xd8c8a8, 0x8a4a2a, 0x2a5a5a, 0xc05a3a];
    for (const [k, e] of [.22, .68, 1.14, 1.6].entries()) {
      const u0 = a0 + .22, u1 = a0 + TAU - 2 * NARROW - .22; P.planed(b, 0x7d5a38); F.skin(b, 34, 3, (u, v) => { const a = lerp(u1, u0, u), q = [r + .05, r - .27, r - .27, r + .05][Math.round(v * 3)]; return at(q, a, y + e + [.028, .028, 0, 0][Math.round(v * 3)]); }, { pen: () => P.planed(b, 0x7d5a38) });
      for (let a = u0 + .02; a < u1 - .04;) { const w = .024 + R() * .03, l = .22 + R() * .15, d = .15 + R() * .08, g = w / (r - .2), lean = R() < .1 ? .16 : 0; if (R() < .06) { a += .06 + R() * .1; continue; } const p = at(r - .02, a + g / 2, 0); put(b, p[0], y + e + .028, p[2], -(a + g / 2) + PI, () => { b.s(F.vary(C[R.int(0, 8)], R, .16), .62); b.box(0, 0, -w / 2 + .001 + lean * .1, d, l, w / 2 - .001 + lean * .1, 'bl'); if (R() < .5) { b.s(0xd9ab4c, .4, .7); b.box(d - .001, l * .72, -w / 2 + .003, d + .0015, l * .77, w / 2 - .003, 'tblr'); } }); a += g + .002; }
    }
    for (let k = 0; k < 8; k++) { const a = lerp(a0 + .2, a0 + TAU - 2 * NARROW - .2, k / 7); put(b, ...at(r - .13, a, y), -a, () => { P.planed(b, 0x6d4c2e); b.box(-.15, 0, -.018, .17, 2.02, .018, 'b'); }); } P.planed(b, 0x7d5a38);
    // the chair, the lamp beside it, a ladder for the upper shelves
    put(b, .55, y, z + .75, PI + .5, () => {
      P.wool(b, 0x7a2f28); F.bev(b, -.36, .16, -.34, .36, .4, .34, .07); ball(b, [0, .43, .02], [.29, .08, .28], 14, 8); F.skin(b, 14, 10, (u, v) => { const x = u * 2 - 1, w = v * TAU; return [x * .38, .68 + sin(w) * .46 * (1 - .12 * x * x) + .05, -.3 + cos(w) * .085 - .12 * (sin(w) * .5 + .5) + .1 * x * x]; }); for (const s of [1, -1]) F.skin(b, 12, 6, (u, v) => { const a = -u * TAU, t = v; return [s * .36 + cos(a) * .075, .5 + sin(a) * .1 + .12 * (1 - t), lerp(-.3, .36, t)]; }, { round: 1 });
      P.planed(b, 0x5d3f26); for (const [x, q] of [[.3, .28], [-.3, .28], [.3, -.28], [-.3, -.28]]) turned(b, [[.022, 0], [.035, .05], [.025, .1], [.04, .17]], 9, x, q); P.wool(b, 0xe0a22c); F.skin(b, 8, 8, (u, v) => [lerp(-.3, .3, u), .52 + .45 * v - .03 * sin(u * 9), .1 - .36 * v + .02 * sin(u * 11)], { both: 1 });
    });
    put(b, 1.25, y, z + .1, 0, () => { P.planed(b, 0x6d4c2e); turned(b, [[.2, 0], [.2, .03], [.05, .06], [.035, .5], [.05, .52], [.24, .53], [.24, .56]], 16); P.brass(b); turned(b, [[.08, .56], [.085, .575], [.025, .6], [.018, .82]], 14); P.canvas(b, 0xf3d9a0); F.skin(b, 18, 3, (u, v) => { const a = -u * TAU, q = lerp(.2, .1, v); return [cos(a) * q, .8 + v * .2, sin(a) * q]; }, { round: 1, both: 1 }); P.jar(b, 0xffd9a0); ball(b, [0, .86, 0], .05, 10, 7); b.s(0x2f4a6a, .6); F.bev(b, -.17, .562, -.12, -.03, .6, .1, .006); Q.mug(b, .12, .56, .12, 0x2f6a58); });
    put(b, -1.35, y, z + 1.0, -.95, () => { P.planed(b, 0x8a6238); for (const s of [1, -1]) F.beam(b, [s * .2, 0, .25], [s * .17, 2.1, -.28], .04, .06, .008); for (let i = 1; i < 8; i++) F.beam(b, [-.19, i * .27, .25 - i * .068], [.19, i * .27, .25 - i * .068], .05, .03, .006); });
    // somebody has fallen asleep over a big book, spectacles on the beak
    put(b, -.62, y, z - .05, -.35, () => { P.planed(b, 0x7d5a38); turned(b, [[.22, 0], [.22, .04], [.06, .08], [.045, .62], [.06, .66]], 14); F.beam(b, [-.3, .7, .02], [.3, .7, .02], .4, .035, .008, { up: [0, 1, .35] }); turned(b, [[.17, 0], [.17, .03], [.045, .07], [.035, .7], [.05, .74], [.11, .76], [.11, .79], [.001, .8]], 14, 0, .42); for (const s of [1, -1]) { P.cloth(b, 0xf4eddc); F.skin(b, 8, 3, (u, v) => [s * lerp(.005, .24, s > 0 ? u : 1 - u), .735 + .05 * sin(pow(s > 0 ? u : 1 - u, .7) * PI) - (.5 - v) * .1, .02 + (.5 - v) * .3]); } });
  });
  placed(b, -.764, y + .795, z + .345, PI - .35, .95, e => owl(e, { asleep: 1, g: .8 })); put(b, -.764, y + .795, z + .345, PI - .35, () => { P.brass(b); for (const s of [1, -1]) { hoop(b, s * .049, .418, .135, .04, .0045, 18, 5, 1); b.bar([s * .088, .422, .133], [s * .115, .43, .03], .005); } b.bar([-.012, .424, .137], [.012, .424, .137], .006); });
  put(b, .05, y + h - .72, z, 0, () => Q.lantern(b, { k: .8 }));
}
// its door: two bent branches for a frame, a leaf with a round window that stands ajar. And between two roots the door of somebody very small
function doors(b, R, g) {
  const z = -DOOR.r, w = DOOR.w / 2; P.barked(b, 0x8c7a64, { moss: .4, size: 3.4 });
  F.skin(b, 16, 2, (u, v) => { const e = PI * u, c = cos(e), q = sin(e), k = Math.min(.7 / Math.max(.001, Math.abs(c)), .92 / Math.max(.001, q)), X = lerp(c * .5, c * k, v), Y = 1.42 + lerp(q * .56, q * k, v), a = BACK + X / 3.35, r = surf(a, Y, 1) - .02 - .12 * v; return [cos(a) * r, Y, sin(a) * r]; });
  const arc = Array.from({ length: 17 }, (_, i) => { const t = i / 16, a = PI * t; return t < .001 ? [-w - .06, -.25, z] : t > .999 ? [w + .06, -.25, z] : [-cos(a) * (w + .06), 1.42 + sin(a) * (w + .1), z - .03]; }); P.barked(b, 0x8a765e, { size: .8 }); tube(b, F.curve(arc, 3), t => .11 + .03 * sin(t * 21) * sin(t * 5), 9); tube(b, F.curve(arc.map(([x, y, q], i) => [x * 1.13, y + (i % 16 ? .1 : 0), q + .06 + .05 * sin(i)]), 3), t => .07 + .02 * sin(t * 17), 8);
  put(b, -w + .02, .06, z + .04, PI, () => put(b, 0, 0, 0, 1.15, () => { // hinges at x = 0, the leaf goes to -x
    const T = 1.0; for (let i = 0; i < 6; i++) { const x0 = -i * T / 6, x1 = x0 - T / 6 + .006, top = x => 1.42 + Math.sqrt(Math.max(0, .25 - (x + .5) ** 2)); P.painted(b, F.vary(0x2f6a58, R, .08), { wear: .7 }); const q = [[x0, 0], [x0, top(x0 - .004)], [(x0 + x1) / 2, top((x0 + x1) / 2)], [x1, top(x1 + .004)], [x1, 0]]; for (const [Z, s] of [[.03, 1], [-.02, -1]]) { const o = b.n; for (const [x, y] of q) b.v([x, y, Z], [0, 0, s], x, y); s > 0 ? b.I.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 3, o + 4) : b.I.push(o, o + 2, o + 1, o, o + 3, o + 2, o, o + 4, o + 3); } }
    P.painted(b, 0x2a5f4e, { wear: .9 }); const rim = [[0, 0], ...Array.from({ length: 11 }, (_, i) => [-.5 + cos(PI * i / 10) * .5, 1.42 + sin(PI * i / 10) * .5]), [-T + .006, 0]]; for (let i = 0; i < rim.length - 1; i++) { const [p, q] = [rim[i], rim[i + 1]]; b.quad([p[0], p[1], .03], [p[0], p[1], -.02], [q[0], q[1], -.02], [q[0], q[1], .03]); }
    P.iron(b); for (const y of [.35, 1.35]) { F.bev(b, -.72, y - .025, .03, 0, y + .025, .04, .004); for (let i = 0; i < 4; i++) F.bolt(b, [-.1 - i * .18, y, .042], [0, 0, 1], .011); } P.brass(b); hoop(b, -.86, .98, .055, .045, .008, 14, 5, 1); hoop(b, -.5, 1.42, .034, .15, .02, 20, 6, 1); P.glow(b, 0xffcf8f, .7); b.s(0xffcf8f, .1, 0, P.M.window, 0, 1); F.skin(b, 16, 1, (u, v) => { const a = -u * TAU; return [-.5 + cos(a) * .14 * v, 1.42 + sin(a) * .14 * v, .036]; }, { round: 1 });
  }));
  P.granite(b, 0xa29c90); F.block(b, [0, g(0, z - .35) + .03, z - .4], [.75, 0, 0], [0, .09, 0], [0, 0, .32], .03, 'y'); put(b, w + .42, 1.72, z - .02, PI, () => { P.iron(b); b.bar([0, .3, -.3], [0, .3, .04], .016); b.bar([0, .3, 0], [0, .26, 0], .008); Q.lantern(b, { k: .8 }); });
  // the very small door
  const a = 3.05, r = Math.max(...[-.12, -.08, -.04, 0, .04, .08, .12].flatMap(e => [-.3, 0, .3].map(h => surf(a + e, h, 1)))) + .03, x = cos(a) * r, q = sin(a) * r, y = Math.max(g(x, q), -.45); put(b, x, y + .02, q, TAU / 4 - a, () => {
    P.barked(b, 0x7d6a54, { size: .4 }); tube(b, F.curve([[-.13, -.05, .02], [-.13, .2, .03], [-.09, .3, .03], [0, .335, .03], [.09, .3, .03], [.13, .2, .03], [.13, -.05, .02]], 4), .022, 7); P.soil(b); for (const e of [1, -1]) b.box(e > 0 ? .1 : -.14, -.06, -.3, e > 0 ? .14 : -.1, .26, .02, ''); b.box(-.14, .24, -.3, .14, .33, .015, ''); P.enamel(b, 0xb8322a); F.skin(b, 10, 6, (u, v) => { const X = (u - .5) * .22; return [X, v * (.2 + Math.sqrt(Math.max(0, .0121 - X * X))), .02]; }); P.brass(b); ball(b, [.07, .13, .035], .009, 7, 5); P.granite(b); F.block(b, [0, -.005, .11], [.13, 0, 0], [0, .02, 0], [0, 0, .06], .008, 'y');
    b.s(0xffcf8f, .1, 0, P.M.window, 0, 1); F.skin(b, 10, 1, (u, v) => { const t = -u * TAU; return [cos(t) * .032 * v, .235 + sin(t) * .032 * v, .024]; }, { round: 1 }); P.painted(b, 0xf0e4c8); F.bev(b, .19, 0, .06, .21, .17, .08, .004); F.bev(b, .165, .15, .035, .235, .2, .11, .006); P.enamel(b, 0x2f62a0); b.box(.235, .17, .08, .239, .22, .086, 'k'); P.iron(b); b.bar([-.19, .28, .02], [-.19, .28, .07], .005); P.jar(b, 0xffd59a); ball(b, [-.19, .245, .07], .015, 8, 6); P.cloth(b, 0xf2ead8); b.box(-.11, .017, .17, .11, .022, .26, 'b');
  });
}

// ---- on the grass: a table between the roots, a letter box with many slots, the tin of the telephone
const TIN = [[4.9, 1.28, 7.6], [3.2, 23.45, 5.15]]; // one tin down here, the other one at the railing of the third deck
function tin(b, p, d) { P.steel(b, 0xc9ced0); const a = F.add(p, F.mul(d, -.055)), q = F.add(p, F.mul(d, .055)); b.cyl(a, q, .042, .042, 14, 0); for (const e of [a, q]) tube(b, [F.add(e, F.mul(d, -.004)), F.add(e, F.mul(d, .004))], .045, 14, 0); b.s(0xc4372c, .5); b.cyl(F.add(p, F.mul(d, -.036)), F.add(p, F.mul(d, .036)), .0428, .0428, 14, 0); b.s(0x1c1e20, .7); tube(b, [F.add(p, F.mul(d, .03)), F.add(p, F.mul(d, .034))], .04, 12, 1); }
function ground(b, R, g) {
  const on = (x, z, t, f) => put(b, x, g(x, z), z, t, f); on(-6.2, 9.4, .5, () => { Q.table(b, 1.8, .8, R, { col: 0xa88a62 }); for (const e of [1, -1]) put(b, 0, 0, e * .82, e > 0 ? PI : 0, () => Q.bench(b, 1.7, R, { back: 0 })); Q.mug(b, -.5, .75, .1, 0x2f6a58); Q.mug(b, .4, .75, -.12, 0xe0a22c); P.planed(b, 0xc9a06a); turned(b, [[.02, .75], [.14, .752], [.2, .8], [.19, .805], [.05, .765]], 18, 0, .02); for (let i = 0; i < 6; i++) { b.s(F.vary([0xb8322a, 0x8fa03a, 0xd98a2a][i % 3], R, .1), .35); ball(b, [cos(i) * .08, .81 + i % 2 * .035, .02 + sin(i) * .08], .04, 10, 7); } });
  on(7.9, 6.9, -.35, () => { P.larch(b, 0x8f7a5e); F.beam(b, [0, -.3, 0], [0, 1.05, 0], .1, .1, .014); for (const [i, c] of [0xb8322a, 0x2f62a0, 0xe0a22c, 0x2f6a58].entries()) { const y = 1.0 + (i >> 1) * .3, x = (i & 1 ? .17 : -.17); P.painted(b, c, { wear: .7 }); F.bev(b, x - .15, y, -.1, x + .15, y + .26, .12, .012); b.s(0x14110e, .9); b.box(x - .09, y + .17, .118, x + .09, y + .185, .123, 'k'); P.brass(b); ball(b, [x + .1, y + .08, .125], .01, 7, 5); } P.shake(b); for (const s of [1, -1]) F.beam(b, [0, 1.72, .01], [s * .4, 1.6, .01], .36, .024, .006, { up: [s * .3, 1, 0] }); });
  { const [x, y, z] = TIN[0], d = F.nrm(F.sub(TIN[1], TIN[0])); on(x, z, 0, () => { P.larch(b, 0x9a8266); F.beam(b, [0, -.3, 0], [0, y - g(x, z) - .12, 0], .07, .07, .01); F.beam(b, [-.12, y - g(x, z) - .1, 0], [.12, y - g(x, z) - .1, 0], .09, .03, .006); }); tin(b, TIN[0], F.mul(d, -1)); tin(b, TIN[1], d); }
  for (const [x, z, k] of [[2.9, 5.2, 0], [-3.4, 4.6, 1], [-4.9, 1.6, 0], [4.6, -2.6, 1]]) for (let i = 0; i < 5; i++) { const X = x + (R() - .5) * .9, Z = z + (R() - .5) * .9, h = .05 + R() * .08, y = g(X, Z); b.s(0xece4d2, .7); b.cyl([X, y - .02, Z], [X + .01, y + h, Z], .012, .009, 6, 0); b.s(k ? 0xa8713f : 0xc23a2a, .45); F.skin(b, 10, 4, (u, v) => { const a = -u * TAU, t = v * PI / 2, q = cos(t) * .042 * (1 + h * 3); return [X + cos(a) * q, y + h - .012 + sin(t) * .035, Z + sin(a) * q]; }, { round: 1 }); if (!k) { b.s(0xf4eee0, .8); for (let j = 0; j < 5; j++) { const a = j * 2.4, q = .026 * (1 + h * 3); ball(b, [X + cos(a) * q, y + h + .016, Z + sin(a) * q], .006, 5, 4); } } }
  // shelves of fungus on the trunk, houses for smaller tenants
  for (let i = 0; i < 11; i++) { const a = 2.05 + (i % 4) * .13 + R() * .1, y = 3.2 + i * .28 + R() * .1, r = surf(a, y, 1) - .03, s = .09 + R() * .12; b.at(cos(a) * r, y, sin(a) * r, TAU / 4 - a); for (const [k, c] of [[1, 0xb98d5a], [.82, 0xd9b98a], [.55, 0x8f5f38]]) { b.s(F.vary(c, R, .1), .7); F.skin(b, 9, 3, (u, v) => { const e = lerp(PI, 0, u), q = s * k * cos(v * PI / 2); return [cos(e) * q, (1 - k) * .1 + sin(v * PI / 2) * s * .34 * k, sin(e) * q * .9]; }); } b.s(0xefe4cc, .8); F.skin(b, 9, 1, (u, v) => { const e = lerp(0, PI, u); return [cos(e) * s * v, -.004, sin(e) * s * .9 * v]; }); b.t = null; }
  for (const [a, y, c] of [[2.75, 5.6, 0xe0a22c], [.55, 10.9, 0x3f7fa0], [2.0, 13.9, 0xb8452e], [5.1, 6.4, 0x5c8a4a]]) { const r = surf(a, y, 1) - .02; put(b, cos(a) * r, y, sin(a) * r, TAU / 4 - a, () => { P.painted(b, c, { wear: .7 }); F.bev(b, -.1, 0, .02, .1, .26, .22, .01); b.s(0x14100c, .9); F.skin(b, 12, 1, (u, v) => { const t = -u * TAU; return [cos(t) * .026 * v, .16 + sin(t) * .026 * v, .2215]; }, { round: 1 }); P.larch(b); b.cyl([0, .1, .21], [0, .1, .29], .008, .008, 6); P.shake(b, 0x8d8474); for (const s of [1, -1]) F.beam(b, [0, .36, .12], [s * .17, .25, .12], .28, .016, .004, { up: [s * .6, 1, 0] }); }); }
}
const string = (b, r = .004) => { P.cloth(b, 0xf0e8d8); tube(b, F.sag(TIN[0], TIN[1], .12, 9), r, 4, 0); };

// lanterns in the crown: where on which limb, how far down, which colour
const LAMPS = [[0, .5, 2.4, 0], [0, .8, 3.2, 1], [1, .55, 2.6, 2], [1, .85, 2.2, 0], [2, .5, 2.8, 3], [2, .8, 2.6, 4], [3, .5, 3, 0], [3, .8, 2.4, 2], [4, .42, 1.8, 1], [4, .95, 3.4, 0], [5, .6, 2.6, 3], [6, .5, 2.4, 0], [6, .8, 3, 4], [7, .5, 2.4, 1], [7, .85, 2.8, 0], [8, .55, 2.2, 2], [8, .85, 3, 3]];
const TINT = [0xffc45a, 0xff8a6a, 0x8fd0ff, 0xb8f08a, 0xffa0d0], lampAt = ([i, t, h]) => { const p = limb(LIMBS[i])(t); return [p, [p[0], p[1] - h, p[2]]]; };
function lanterns(b, fine) {
  for (const q of LAMPS) { const [p, [x, y, z]] = lampAt(q); P.cloth(b, 0x8a7a5e); b.cyl([x, y + .3, z], p, .008, .008, 4, 0); if (!fine) { P.glow(b, TINT[q[3]], 1); b.cb(x, y, z, .34, .5, .34); continue; }
    P.glow(b, TINT[q[3]], .8); F.skin(b, 16, 8, (u, v) => { const a = -u * TAU, t = v * PI, r = .05 + .19 * sin(t) * (1 - .05 * (Math.round(u * 16) & 1)); return [x + cos(a) * r, y - cos(t) * .27, z + sin(a) * r]; }, { round: 1 }); P.dark(b); for (const s of [1, -1]) turned(b, [[.06, y + s * .28 - .02], [.065, y + s * .28], [.05, y + s * .28 + .02]], 10, x, z); P.cloth(b, 0xb8322a); b.cyl([x, y - .42, z], [x, y - .28, z], .018, .006, 6, 0); }
}
// the swing: a seat of oak, two long ropes. Its origin is where they are tied; it swings along z
const LONG = PIVOT[1] + .36;
PREFABS.vdSwing = b => {
  const R = rng(31), l = LONG; for (const s of [1, -1]) { P.cloth(b, 0xc3ab7e); F.rope(b, [[s * .52, .1, 0], [s * .5, -l * .5, 0], [s * .47, -l + .02, 0]], .02, { step: 2.4 }); for (const y of [-l + .05, -l + .11]) hoop(b, s * .47, y, 0, .03, .012, 10, 5, 0); }
  P.planed(b, 0xa87c4e, { wear: .6 }); F.bev(b, -.6, -l - .045, -.16, .6, -l, .16, .016); P.wool(b, 0xb8452e); F.bev(b, -.36, -l, -.14, .36, -l + .04, .14, .018);
};
// and how it is tied: three turns of rope round the limb for each
function knots(b) { const f = limb(LIMBS[4]); P.cloth(b, 0xc3ab7e); for (const e of [.5, -.5]) { let t = .3; while (t < 1 && f(t)[2] < PIVOT[2] + e) t += .002; const c = f(t), d = F.nrm(F.sub(f(t + .01), f(t - .01))), s = F.nrm(F.cross(d, [0, 1, 0])), w = F.cross(s, d), r = lerp(.68, .16, pow(t, .8)) * 1.06 + .02; F.rope(b, Array.from({ length: 49 }, (_, i) => { const a = -PI / 2 + i / 16 * TAU; return F.add(c, F.add(F.mul(d, (i / 48 - .5) * .13), F.add(F.mul(s, cos(a) * r), F.mul(w, sin(a) * r)))); }), .021, { step: .2 }); } }

export function build(c) {
  const s = new Spot(c, ...AT.tree), g = (x, z) => s.ground(x, z), home = (o, f) => (b, R) => { b.at(-o[0], -o[1], -o[2]); f(b, R); b.t = null; }, part = (x, y, z) => new Spot(c, ...s.pos(x, y, z), s.yaw); s.free(0, 0, 25, 9); { const [X, Z] = s.at(-3, 2); c.plots.push([X, Z, 21, .4]); } // no fallen trunks and no stumps where the chute ends
  // the tree
  s.draw(steps(1500, [b => trunk(b, 1), b => limbs(b, 2)]), b => { trunk(b, 0); limbs(b, 0); }, 34, { split: 95, wide: 420, mid: b => { trunk(b, 0); limbs(b, 1); }, v: .5 });
  SHOOTS.forEach(([x, y, z, k], i) => { const [X, Z] = s.at(x, z); c.more.trees.push([X, s.y + y - .2, Z, 'broad', k, LEAF[i % 7 === 3 ? 3 : i % 3]]); });
  TUFTS.forEach(([x, y, z, k], i) => { const [X, Z] = s.at(x, z); c.more.trees.push([X, s.y + y, Z, i % 3 ? 'bush' : 'shrub', k, LEAF[i % 11 === 5 ? 3 : i % 3]]); });
  // from very far, where the woods are only a colour: the crown as a heap of green balls
  s.draw(b => { P.barked(b); b.box(-.1, 5, -.1, .1, 5.2, .1); }, b => { const R = rng(9); for (const [x, y, z, k] of SHOOTS) if (R() < .72) { b.s(F.vary(0x6f7a34, R, .2), .95); F.skin(b, 6, 4, (u, v) => { const a = -u * TAU, t = v * PI, q = sin(t) * k * 6.4; return [x + cos(a) * q, y + k * 6.2 - cos(t) * k * 5.4, z + sin(a) * q]; }, { round: 1 }); } }, 34, { split: 1330 });
  // decks with their houses
  DECKS.forEach(({ y }, i) => {
    const o = [0, y, 0], t = part(...o); t.draw(steps(1510 + i, [home(o, (b, R) => deck(b, i, R, 1))]), home(o, b => deck(b, i, 0, 0)), 9, { split: 62 }); const h = house(s, i);
    h.draw(steps(1520 + i, [i < 2 ? (b, R) => cottage(b, R, i) : tower]), b => farHouse(b, i), 5, { split: 70, v: [.3, .62, .8][i] }); h.draw(steps(1530 + i, [(b, R) => P.inside(b, .8, () => [kitchen, bedroom, club][i](b, R))]), null, 3, { split: 20, gone: 1 });
  });
  for (const [k, [a, y, n, w]] of FLIGHTS.entries()) { const o = [0, y + n * RISE / 2, 0], t = part(...o); t.draw(steps(1540 + k, [home(o, (b, R) => flight(b, k, R))]), home(o, b => { P.larch(b, 0xa38f72); for (let i = 0; i < n; i += 3) { const e = a + i * w, f = e + 3 * w, h = y + (i + 1.5) * RISE, r = girth(h), q = (r, e, h) => [cos(e) * r, h, sin(e) * r]; b.quad(q(r + 1.4, e, h), q(r - .2, e, h), q(r - .2, f, h + 3 * RISE), q(r + 1.4, f, h + 3 * RISE)); } }), 6, { split: 55, wide: 260, gone: 1 }); }
  { const o = [cos(ENTRY.a) * 6.6, 1.3, sin(ENTRY.a) * 6.6], t = part(...o); t.draw(steps(1550, [home(o, (b, R) => entry(b, R, g))]), home(o, b => { P.larch(b, 0xa38f72); const p = r => [cos(ENTRY.a) * r, sin(ENTRY.a) * r], [x, z] = p(ENTRY.r0), [u, w] = p(ENTRY.r1); b.bar([x, -.4, z], [u, 2.6, w], 1.3, .2); b.bar([u, 2.6, w], [...p(2.8)].flatMap((v, i) => i ? [2.6, v] : [v]), 1.9, .2); }), 6, { split: 60 }); }
  { const o = [0, 6.5, 0], t = part(...o); t.draw(steps(1560, [home(o, (b, R) => slide(b, R, 1)), home(o, (b, R) => props(b, R, g))]), home(o, b => slide(b, 0, 0)), 14, { split: 75 }); }
  { const o = [0, NEST.y, 0], t = part(...o); t.draw(steps(1570, [home(o, nest)]), home(o, b => { P.barked(b, 0x7a6248); b.cyl([0, NEST.y - .5, 0], [0, NEST.y + .55, 0], NEST.r - .3, NEST.r + .1, 12, 1); }), 4, { split: 45 }); }
  { const o = [0, 1.2, -1.8], t = part(...o); t.draw(steps(1580, [home(o, library)]), null, 5, { split: 17, gone: 1, v: .2 }); t.draw(steps(1581, [home(o, (b, R) => doors(b, R, g))]), null, 5, { split: 60, gone: 1, v: .7 }); }
  s.draw(steps(1590, [(b, R) => ground(b, R, g)]), null, 12, { split: 48, gone: 1 }); s.draw(steps(1591, [b => lanterns(b, 1), b => { string(b); knots(b); }]), b => lanterns(b, 0), 24, { split: 60, v: .5 });
  // people have trodden the grass away under it
  s.path([[0, -1]], 13, 0); s.path([[1.5, 9], [3, 22], [-2, 46], [6, 78]], 1.7, 0); s.path([[-4.5, 6.4], [-7.6, 1], [-5.4, -4.6], [0, -5.6]], 1.2, 0);

  // ---- solid: the trunk with its room, roots, limbs one can walk on
  const { z, r } = ROOM, d0 = BACK + NARROW, d1 = BACK + TAU - NARROW; for (let i = 0; i < 14; i++) { const a = lerp(d0, d1, i / 14), e = lerp(d0, d1, (i + 1) / 14), q = (k, t) => [cos(t) * k, z + sin(t) * k], o = t => { const k = surf(t, 1.2) - .1; return [cos(t) * k, sin(t) * k]; }; s.solid([q(r - .02, a), o(a), o(e), q(r - .02, e)], -1.5, 2.6); }
  for (const e of [1, -1]) s.box(e * .86, -2.98, .5, .95, -1.5, 2.6); s.disc(0, 0, 2.95, 2.45, 4.4, 12); s.disc(0, -.5, 3.1, -1.5, ROOM.y, 12); s.box(0, -3.1, 1.3, 1.6, -1.5, .06); for (const [a, l] of ROOTS) { const x = cos(a), w = sin(a); s.solid([[x * 2.7 - w * .8, w * 2.7 + x * .8], [x * 2.7 + w * .8, w * 2.7 - x * .8], [x * (3 + l) + w * .3, w * (3 + l) - x * .3], [x * (3 + l) - w * .3, w * (3 + l) + x * .3]], -1.5, .42); s.solid([[x * 2.6 - w * .6, w * 2.6 + x * .6], [x * 2.6 + w * .6, w * 2.6 - x * .6], [x * (3 + l * .35) + w * .2, w * (3 + l * .35) - x * .2], [x * (3 + l * .35) - w * .2, w * (3 + l * .35) + x * .2]], .4, 1.3); }
  for (const [y0, y1] of [[4.4, 8], [8, 13], [13, 18], [18, 24], [24, 26.5], [26.5, 28.5], [28.5, TOP]]) s.disc(0, 0, (girth(y0) + girth(y1)) / 2 + .02, y0, y1, 10);
  for (const l of LIMBS) { const f = limb(l), n = l[3] > 9 ? 3 : 4; for (let i = 0; i < n; i++) { const p = f(.12 + i * .86 / n), q = f(.12 + (i + 1) * .86 / n), k = lerp(l[4], .2, (i + .5) / n) * .8; s.ramp(p[0], p[2], p[1] + k, q[0], q[2], q[1] + k, k * 2, Math.min(p[1], q[1]) - k); } }
  // the steps, the decks, their railings, the houses
  for (const [a, y, n, w] of FLIGHTS) for (let i = 0; i < n; i += 5) { const m = Math.min(5, n - i), e = a + i * w, f = e + m * w, h = y + i * RISE + .02, R0 = edge(e + .1, h + .5) + HAND / 2, p = [cos(e - .03) * R0, sin(e - .03) * R0], q = [cos(f + .03) * R0, sin(f + .03) * R0]; s.ramp(...p, h, ...q, h + m * RISE, HAND + .15, h - .4); }
  { const { a, r0, r1, y } = ENTRY, c = cos(a), k = sin(a); s.ramp(c * (r0 + .3), k * (r0 + .3), Math.min(-.1, g(c * r0, k * r0)) - .16, c * r1, k * r1, y, 1.5, -1.5); for (const e of [.79, -.79]) s.lean([[c * r0 - k * (e - .06), k * r0 + c * (e - .06)], [c * r0 - k * (e + .06), k * r0 + c * (e + .06)], [c * r1 - k * (e + .06), k * r1 + c * (e + .06)], [c * r1 - k * (e - .06), k * r1 + c * (e - .06)]], -1, c * r1, k * r1, y + 1, -(y + .1) / (r0 - r1) * c, -(y + .1) / (r0 - r1) * k); s.curve(0, 0, 2.5, 4.82, .2, 1.12, y - .3, y, 3); }
  DECKS.forEach(({ y, r, a }, i) => { const G = girth(y); s.curve(0, 0, G - .4, r, a, a + SPAN, y - .28, y, CELLS); for (let k = 0; k < CELLS * 2; k++) if (!gapAt(i, a + (k + .5) * W0 / 2)) s.curve(0, 0, r - .16, r - .04, a + k * W0 / 2, a + (k + 1) * W0 / 2, y, y + 1.05, 1); for (const [e, q] of [[a, G + 1.5], [a + SPAN, G]]) { const x = cos(e), w = sin(e); s.solid([[x * q - w * .05, w * q + x * .05], [x * q + w * .05, w * q - x * .05], [x * r + w * .05, w * r - x * .05], [x * r - w * .05, w * r + x * .05]], y, y + 1.05); } });
  for (const i of [0, 1]) { const { w, d, h, rise } = HOUSE[i], t = house(s, i); t.room(0, 0, w, d, h, rise, WAY, { over: .48, foot: .05, t: .2 }); t.box(i ? .72 : -.95, i ? -.4 : -.85, i ? .85 : .55, i ? 1.75 : .5, 0, i ? .5 : .85, i ? 0 : .7); if (!i) t.box(.72, -.72, .95, .7, 0, .72); }
  { const t = house(s, 2), r = HOUSE[2].r, n = 26, c = TAU / n; t.curve(0, 0, r - .12, r + .02, TAU / 4 + 1.6 * c, TAU / 4 - 1.6 * c + TAU, 0, 2.3, 9); t.box(0, r - .05, .9, .14, 2, 2.3); t.box(.2, -.35, .9, .8, 0, .63, .3); for (const [q, a, e] of [[r + .5, 2.05, 2.7], [1.45, 2.7, 3.5], [.85, 3.5, 4.4], [.35, 4.4, 5.6]]) t.disc(.05, 0, q, a, e, 9); }
  { const n = 22; for (let i = 0; i < n; i++) { const p = chute(i / n).p, q = chute((i + 1) / n).p; s.ramp(p[0], p[2], p[1] + .02, q[0], q[2], q[1] + .02, .95, Math.min(p[1], q[1]) - .25); } }
  { const { y, r } = NEST; s.disc(0, 0, r, y - .5, y, 12); s.curve(0, 0, r - .28, r + .12, -1.2, 4.3, y - .4, y + .56, 11); }
  { const [x, y, q] = TIN[0]; s.disc(x, q, .1, -1, y, 5); s.box(-6.2, 9.4, 1.8, .8, -1, g(-6.2, 9.4) + .76, .5); for (const e of [1, -1]) s.box(-6.2 + sin(.5) * e * .82, 9.4 + cos(.5) * e * .82, 1.7, .4, -1, g(-6.2, 9.4) + .46, .5); s.box(7.9, 6.9, .7, .3, -1, g(7.9, 6.9) + 1.6, -.35); s.box(.55, z + .75, .75, .7, 0, .5, PI + .5); s.disc(1.25, z + .1, .24, 0, .62, 7); s.disc(-.62, z - .05, .25, 0, .75, 7); }

  // ---- light, words, people
  for (const i of [0, 2, 4, 6, 9, 11, 13, 15]) { const [, [x, y, q]] = lampAt(LAMPS[i]); s.lamp(x, y, q, .75, 14); } for (const [i, t] of [0, 1, 2].map(i => [i, house(s, i)])) { t.lamp(-.4, i === 2 ? 2 : 1.75, (HOUSE[i].d ?? 2.4) / 2 + .5, .6, 8); } s.lamp(DOOR.w / 2 + .42, 1.8, -DOOR.r - .3, .6, 9); s.lamp(5.6, 3.6, 5.2, .6, 12);
  notice(s, 'owl', -1.35, g(-1.35, -4.7), -4.7, PI + .35, .72, { h: 1.05, seed: 81 }); guide(s, 9.4, g(9.4, 10.6), 10.6, 2.4, [['Hut', 'summit'], ['Club', 'meadow'], ['Isle', 'isle']], { post: 1, seed: 82, turn: .2 });
  for (const [x, q, t, k] of [[1.2, 11.6, PI, 'look'], [-2.1, 10.9, 2.9, 'point'], [6.2, 8.9, 3.6, 'phone']]) s.body(x, g(x, q), q, t, k); s.body(-6.2 + sin(.5) * .82 - .3, g(-6.2, 9.4) + .02, 9.4 + cos(.5) * .82 + .15, PI + .5, 'sit', 'sit'); { const p = (e, q, i) => [cos(e) * q, DECKS[i].y, sin(e) * q]; s.body(...p(.1, 6.4, 0), TAU / 4 - .1, 'look'); s.body(...p(3.3, 6, 1), TAU / 4 - 3.3, 'point'); }
  for (const [x, q, k] of [[7.4, -6.8, 1.1], [-9.2, -3.4, .9], [-3.6, -8.6, 1.2], [10.6, 1.8, .8]]) s.bush(x, q, k > 1 ? 'shrub' : 'bush', k); for (const [x, q] of [[3.6, -4.9], [-3.9, -4.4], [5.9, -1.2], [-5.6, 3.1], [-1.9, 6.3]]) s.bush(x, q, 'fern', 1.1);
}

// ---- alive: the swing, smoke from the kitchen, leaves by day and glow worms by night, the answer in the tin
export function live(G) {
  const s = new Spot({ land: G.col.land }, ...AT.tree), A = s.pos(...PIVOT), o = G.world.thing('vdSwing', ...A, s.yaw + PI / 2), HZ = [330, 392, 440, 494, 587, 659]; let t = 0, amp = .03, goal = .03, ph = 0, fall = 0, puff = 0, said = 0, talk = null; o.keep = 1;
  const stove = house(s, 0).pos(-.95, 4.2, -.85), E = TIN.map(p => { const q = s.pos(...p); return { x: q[0], y: q[1], z: q[2] }; }), wave = TAU / 9.1; // that is how long ropes of twenty metres take
  return {
    paths: { treeswing: u => { if (u > 26) goal = .02; if (u > 37) return null; const a = -(o.pitch ?? 0), k = LONG + .41, p = s.pos(PIVOT[0] + sin(a) * k, PIVOT[1] - cos(a) * k, PIVOT[2]); return [...p, s.yaw + PI / 2, -a, 0]; } },
    on: { treeswing: n => { goal = n ? .92 : .03; } },
    // whoever speaks into the tin gets an answer from above, a little higher and with an idea of its own at the end
    run: { tintelephone: () => { const n = 4 + said++ % 2, l = Array.from({ length: n }, (_, i) => [.25 + i * .24, HZ[(said * 3 + i * (2 + said % 2)) % 4], 0]), q = 1.7 + n * .24; for (let i = 0; i < n; i++) l.push([q + i * .22, l[i][1] * 1.5, 1]); for (let i = 0; i < 5; i++) l.push([q + n * .22 + .28 + i * .09, HZ[(i * 2 + said) % 6] * 3, 1]); let u = 0; talk = { l }; return { update(dt) { u += dt; for (const e of l) if (!e[3] && u > e[0]) { e[3] = 1; e[4] = u; G.audio.note(e[2] ? 'pipe' : 'string', e[1], e[2] ? .2 : .26, { at: E[e[2]], ref: e[2] ? 22 : 5, v: .8 }); } const c = G.P.camera.position;
      for (const e of l) if (e[3]) { const k = (u - e[4]) / .9; if (k < 1) { const v = e[2] ? 1 - k : k, sag = 4 * v * (1 - v) * .12; G.fx.add(KIND.GLOW, lerp(E[0].x, E[1].x, v), lerp(E[0].y, E[1].y, v) - sag, lerp(E[0].z, E[1].z, v), 0, 0, 0, .035 + .004 * hypot(c.x - E[0].x, c.z - E[0].z) * .3, .12, e[2] ? [1.4, .9, .35] : [.5, 1.1, 1.5], .9, {}); } } if (u > l[l.length - 1][0] + 1.1) { talk = null; return true; } return false; }, stop() { talk = null; } }; } },
    update(dt) {
      t += dt; const c = G.P.camera.position, d = hypot(c.x - s.x, c.z - s.z); amp += (goal - amp) * Math.min(1, dt * (goal > amp ? .32 : .5)); ph += dt * wave; o.pitch = -amp * sin(ph); if (d > 160) return; const R = G.R, night = G.U.uNight.value;
      if ((puff -= dt) < 0) { puff = .2; const L = .3 + G.fx.lum * .4; G.fx.add(KIND.DUST, stove[0], stove[1], stove[2], .3 + R() * .3, .8 + R() * .4, .1, .12, 3, [.62 * L * 1.4, .64 * L * 1.4, .68 * L * 1.4], .16, { gr: .4, dr: .25 }); }
      if ((fall -= dt) < 0) { fall = night > .5 ? .12 : .5; const a = R() * TAU, r = 4 + R() * 12, p = s.pos(cos(a) * r, night > .5 ? .6 + R() * 7 : 13 + R() * 5, sin(a) * r); if (night > .5) G.fx.add(KIND.GLOW, p[0], p[1], p[2], (R() - .5) * .5, (R() - .4) * .3, (R() - .5) * .5, .022, 2.6 + R() * 2, [.9, 1.3, .3], .9, { g: 0, dr: .2 }); else G.fx.add(KIND.PAPER, p[0], p[1], p[2], .5 + (R() - .5), -.7, (R() - .5) * 1.2, .05, 9, [.62, .52, .12], 1, { g: -.02, dr: .3, sp: 2 + R() * 2 }); }
      if (d < 30 && c.y - s.y < 5) { const p = s.pos(1.15, 1, ROOM.z + .1), k = 1 + .03 * sin(t * 9); G.fx.light({ x: p[0], y: p[1] + .2, z: p[2] }, [5.4 * k, 3.5 * k, 1.7 * k], 6.5); }
    }
  };
}
