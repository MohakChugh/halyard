// What stands in every street of Carillon: gas lamps, benches, tables under umbrellas, bins and ash cans, letter boxes, the paper stand, bicycles, crates, and what people leave beside their front doors.
// The streets are laid out by lands/landstreet.js with things all lands share; fit() puts these in their places. q: 2 for whoever stands before it, 1 from across the street, 0 from the end of it.
import { M } from '../prefabs.js';
import { T, brass, curve, iron, lerp, mellow, nrm, oak, plank, ring, skin, slab, street, sub, tube } from './carillon_kit.js';
import { crate, cup, dish, flowerpot, grows, put, vary } from './carillon_bits.js';
import { chalk, copper, pail, sack, side, turn, wood, zinc, basket } from './carillon_goods.js';
import { boot, chair, lamp } from './carillon_wares.js';
import { cat } from './valdorne_animals.js';
import { bike } from './ravipura_goods.js';
import { rng, packRGB, lin } from '../../core/util.js';
const { sin, cos, PI, abs } = Math, K = .16; // K: things that are set down at y = 0 stand on the pavement

// cast iron under many coats of dark green
const green = (b, c = 0x25382f) => b.scan('paintedMetal', c, { own: true, wear: .28, size: .5, rough: .34, metal: .2 });
const bell = (b, x, y, z, s, n) => { brass(b, 0xb8903f); turn(b, [[1, 0], [.94, .12], [.78, .5], [.62, .95], [.5, 1.12], [.2, 1.25], [0, 1.27]], n, x, y, z, s); };

// ---- a gas lamp, its light 3.9 m up
street('lamp', [24, 80, 260], (b, q) => {
  green(b); const S = (h, y) => [[-h, y, h], [h, y, h], [h, y, -h], [-h, y, -h]], sides = (h0, y0, h1, y1) => { const A = S(h0, y0), B = S(h1, y1); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.quad(A[i], A[j], B[j], B[i]); } };
  if (!q) { b.bar([0, 0, 0], [0, .8, 0], .24); b.bar([0, .8, 0], [0, 3.5, 0], .11); sides(.24, 3.98, .03, 4.3); b.s(0xffffff, .3, 0, M.lamp, 1, 1); sides(.13, 3.5, .2, 3.98); return; }
  const n = q > 1 ? 16 : 8; turn(b, q > 1 ? [[.23, 0], [.23, .09], [.205, .12], [.2, .2], [.17, .25], [.152, .5], [.118, .74], [.1, .8], [.114, .83], [.114, .87], [.086, .91]] : [[.23, 0], [.22, .14], [.15, .5], [.1, .9]], n);
  // the post has eight flutes
  if (q > 1) skin(b, 32, 1, (u, v) => { const a = -u * T, r = lerp(.083, .054, v) * (1 - .13 * abs(cos(a * 4))); return [cos(a) * r, lerp(.9, 3.3, v), sin(a) * r]; }); else b.cyl([0, .9, 0], [0, 3.3, 0], .08, .052, 7, 0);
  for (const y of q > 1 ? [1.08, 2.0, 3.0, 3.24] : [3.2]) turn(b, [[.05, 0], [.086, .014], [.086, .034], [.05, .05]], n, 0, y, 0);
  // where the ladder of the lamplighter leans
  if (q > 1) { b.cyl([-.29, 3.1, 0], [.29, 3.1, 0], .0125, .0125, 7, 0); for (const s of [-1, 1]) { turn(b, [[0, -.024], [.02, -.014], [.024, 0], [.02, .014], [0, .024]], 8, s * .3, 3.1, 0); tube(b, curve([[s * .05, 2.86, 0], [s * .13, 2.93, 0], [s * .17, 3.02, 0], [s * .15, 3.09, 0]], 3), .009, 5); } }
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { if (q > 1) tube(b, curve([[i * .03, 3.3, j * .03], [i * .1, 3.33, j * .1], [i * .115, 3.42, j * .115], [i * .118, 3.52, j * .118]], 3), .011, 5); b.bar([i * .125, 3.5, j * .125], [i * .2, 3.98, j * .2], .02); if (q > 1) { brass(b); turn(b, [[.012, 0], [.02, .02], [0, .06]], 6, i * .215, 4.0, j * .215); green(b); } }
  sides(.138, 3.49, .138, 3.525); if (q > 1) { sides(.138, 3.525, .118, 3.526); b.quad(...S(.138, 3.49).reverse()); } sides(.2, 3.97, .226, 3.98); sides(.226, 3.98, .226, 4.006); for (const [a, c] of q > 1 ? [[[.226, 4.006], [.16, 4.075]], [[.16, 4.075], [.1, 4.15]], [[.1, 4.15], [.056, 4.2]]] : [[[.226, 4.006], [.056, 4.2]]]) sides(...a, ...c);
  turn(b, q > 1 ? [[.055, 4.2], [.055, 4.27], [.085, 4.285], [.08, 4.31], [.035, 4.345], [.018, 4.37]] : [[.055, 4.2], [.07, 4.3], [0, 4.4]], q > 1 ? 12 : 5); if (q > 1) { brass(b); turn(b, [[.014, 4.37], [.026, 4.39], [.02, 4.415], [.006, 4.44], [0, 4.475]], 9); bell(b, 0, .56, .1, .05, 12); for (const s of [-1, 1]) for (const [x, z] of [[0, s], [s, 0]]) b.bar([x * .166 - z * .0, 3.76, z * .166], [x * .1, 3.76, z * .1], .004); b.s(0x3a3430, .8); b.cyl([0, 3.5, 0], [0, 3.62, 0], .02, .014, 7, 2); }
  b.s(0xffffff, .3, 0, M.lamp, 1, 1); sides(.12, 3.525, .19, 3.97); if (q > 1) { green(b); for (let i = 0; i < 4; i++) { const h = .163, a = i * PI / 2, X = cos(a), Z = sin(a), P = (u, y, k) => [X * k - Z * u, y, Z * k + X * u]; b.bar(P(-h + .01, 3.76, h), P(h - .01, 3.76, h), .009); } }
});

// ---- a bench: ends of cast iron, slats of oak
street('bench', [24, 74, 200], (b, q) => {
  const y0 = K; if (!q) { b.s(0x6a5a46, .8); b.box(-.95, .56, -.22, .95, .62, .26, ''); b.quad([-.95, .7, -.27], [.95, .7, -.27], [.95, 1.12, -.37], [-.95, 1.12, -.37]); b.s(0x20282a, .5); for (const x of [-.86, .86]) b.box(x - .03, K, -.3, x + .03, .58, .26, 'b'); return; }
  const at = (z, y) => [0, y0 + y, z], L = q > 1 ? [[[.27, .02], [.215, .13], [.25, .3], [.215, .425]], [[.24, .43], [.03, .405], [-.19, .43], [-.25, .62], [-.31, .83], [-.38, .96], [-.44, .955], [-.425, .905]], [[-.19, .43], [-.215, .24], [-.31, .02]], [[-.26, .66], [-.08, .7], [.12, .69], [.235, .64], [.25, .58], [.2, .555], [.18, .6]], [[.22, .42], [.17, .56], [.2, .64]], [[-.02, .4], [.06, .26], [.17, .22], [.2, .3], [.14, .33]]] : [[[.27, .02], [.22, .43], [-.19, .43], [-.4, .96]], [[-.19, .43], [-.31, .02]], [[-.26, .66], [.22, .66], [.22, .43]]];
  for (const x of [-.86, .86]) { green(b, 0x222b2c); for (const l of L) { const P = l.map(([z, y]) => { const p = at(z, y); p[0] = x; return p; }); q > 1 ? tube(b, curve(P, 3), .0165, 6) : P.slice(1).forEach((p, i) => b.bar(P[i], p, .034)); } if (q > 1) for (const z of [.27, -.31]) turn(b, [[.036, 0], [.034, .012], [.02, .028]], 9, x, y0, z); }
  const R = rng(41), slat = (z, y, up, w) => { wood(b, R, 0x8a7355); plank(b, [-.95, y0 + y, z], [.95, y0 + y, z], w, .026, up); }; for (let i = 0; i < 5; i++) { const t = i / 4; slat(lerp(.225, -.155, t), .455 - .022 * sin(PI * t), nrm([0, 1, (t - .5) * .18]), .078); } for (let i = 0; i < 4; i++) { const t = i / 3; slat(lerp(-.232, -.352, t) + .018, lerp(.56, .905, t), nrm([0, .33, 1]), .088); }
  if (q > 1) { iron(b, 0x8a8a84, { metal: .8, rough: .4 }); for (const x of [-.86, .86]) { for (let i = 0; i < 5; i++) { const t = i / 4, z = lerp(.225, -.155, t), y = y0 + .469 - .022 * sin(PI * t); b.cyl([x, y, z], [x, y + .004, z], .009, .007, 7, 2); } for (let i = 0; i < 4; i++) { const t = i / 3, z = lerp(-.232, -.352, t) + .033, y = y0 + lerp(.56, .905, t); b.cyl([x, y, z], [x, y + .0015, z + .004], .009, .007, 7, 2); } } brass(b); b.quad([-.07, y0 + .778, -.291], [.07, y0 + .778, -.291], [.07, y0 + .81, -.302], [-.07, y0 + .81, -.302]); }
});

// ---- two tables under canvas umbrellas, 1.35 m to the left and to the right
street('terrace', [24, 74, 210], (b, q) => {
  for (const s of [-1, 1]) {
    const X = s * 1.35, y = K; if (q) for (const e of [1, -1]) chair(b, X + e * .62, y, .02 * e * s, -e * PI / 2 + .06 * s, q, s > 0 ? 0x4a2c1c : 0x3f3026); else { b.s(0x4a3020, .5); for (const e of [1, -1]) { b.box(X + e * .62 - .19, .59, -.19, X + e * .62 + .19, .62, .19, 'b'); b.box(X + e * .81 - .02, .3, -.18, X + e * .81 + .02, 1.06, .18, 'b'); } }
    iron(b, 0x24282a); if (q) { turn(b, q > 1 ? [[.21, 0], [.21, .02], [.06, .06], [.035, .12], [.03, .62], [.12, .7]] : [[.2, 0], [.035, .1], [.03, .7]], q > 1 ? 14 : 6, X, y, 0); } else b.bar([X, y, 0], [X, .88, 0], .07);
    slab(b, 0xdcdad2, { size: .9, wear: .25, rough: .16 }); turn(b, q ? [[.345, .7], [.355, .708], [.355, .722], [.345, .73], [0, .73]] : [[.355, .7], [.355, .73], [0, .73]], q > 1 ? 24 : 8, X, y, 0);
    if (q > 1) { for (const [u, w, a] of [[.17, .1, .5], [-.18, -.08, 3]]) put(b, X + u, y + .73, w, a, 1, () => { dish(b); cup(b); }); put(b, X - .02, y + .73, .2, 0, .8, () => { b.s(0xe8e2d2, .5); turn(b, [[.03, 0], [.034, .06], [.026, .1], [.03, .12]], 12); grows(b, rng(5 + s), 'daisy', .1, .03, .16); }); }
    // the umbrella: eight ribs, the cloth hangs through between them, a hem with points
    oak(b, 0x8a6f50); b.cyl([X, y + .7, 0], [X, 2.74, 0], .021, .017, q > 1 ? 9 : 4, 0); if (q > 1) { turn(b, [[.017, 2.72], [.03, 2.75], [.02, 2.79], [0, 2.82]], 9, X); brass(b); turn(b, [[.022, 0], [.03, .01], [.03, .05], [.022, .06]], 9, X, 2.2, 0); }
    const n = q > 1 ? 32 : 8, F = (u, v, d = 0) => { const a = -u * T, k = q > 1 ? sin(((u * 8) % 1) * PI) : 0, r = (q > 1 ? 1.28 : 1.23) * v * (1 - .035 * k * v), h = 2.72 - .5 * v ** 1.25 - (q > 1 ? .05 * k * v : .07) + d; return [X + sin(a) * r, h, cos(a) * r]; };
    b.s(0xffffff, .92, 0, M.canvas, 1); skin(b, n, q > 1 ? 4 : 1, (u, v) => F(u, 1 - v)); if (q) skin(b, n, 1, (u, v) => { const p = F(u, 1), k = q > 1 ? sin(((u * 16) % 1) * PI) : 0; return v ? p : [p[0], p[1] - .13 - .05 * k, p[2]]; });
    if (q > 1) { oak(b, 0x8a6f50); for (let i = 0; i < 8; i++) { b.bar(F(i / 8, .1, -.03), F(i / 8, .98, -.02), .014); b.bar([X + sin(-i / 8 * T) * .03, 2.23, cos(i / 8 * T) * .03], F(i / 8, .5, -.03), .01); } }
  }
});

// ---- a bin with ribs, a gold bell on its band
street('bin', [20, 60, 150], (b, q) => {
  const y = K; green(b, 0x24332e); if (!q) { b.cyl([0, y, 0], [0, .98, 0], .25, .3, 6, 2); return; } const n = q > 1 ? 20 : 8;
  if (q > 1) { b.s(0x15171a, .8); turn(b, [[.22, .06], [.26, .72], [0, .73]], 12, 0, y); green(b, 0x24332e); for (let i = 0; i < 20; i++) { const a = i / 20 * T, P = (r, h) => [cos(a) * r, y + h, sin(a) * r]; b.bar(P(.225, .06), P(.262, .42), .02, .012); b.bar(P(.262, .42), P(.285, .78), .02, .012); } } else turn(b, [[.235, .06], [.29, .78]], n, 0, y);
  turn(b, [[.17, 0], [.25, .01], [.25, .055], [.225, .07]], n, 0, y); for (const [h, r] of [[.38, .268], [.74, .292]]) turn(b, [[r, h], [r + .008, h + .008], [r + .008, h + .046], [r, h + .054]], n, 0, y); turn(b, [[.3, .79], [.315, .81], [.305, .84], [.23, .87], [.2, .86], [.215, .83]], n, 0, y); if (q > 1) { bell(b, 0, y + .39, .27, .026, 10); b.s(0xd8d0bc, .9); b.quad([-.1, y + .8, .02], [.05, y + .82, .1], [.02, y + .93, .06], [-.13, y + .9, -.03]); b.s(0xa88a5a, .9); turn(b, [[.05, 0], [.062, .08], [.04, .09]], 9, .08, y + .8, -.06); }
});

// ---- what waits for the ash cart: two cans with lids, a basket, parcels with string
for (const k of [0, 1]) street('cans' + k, [20, 60, 150], (b, q) => {
  const R = rng(50 + k), y = K, can = (x, z, r, h, on) => { zinc(b, vary(0x98a2a4, R, .08)); if (!q) { b.cyl([x, y, z], [x, y + h + .05, z], r * .9, r, 6, 2); return; } const n = q > 1 ? 24 : 8; if (q > 1) skin(b, 48, 1, (u, v) => { const a = -u * T, e = lerp(.88, 1, v) * r * (1 + .022 * sin(a * 24)); return [x + cos(a) * e, y + .03 + (h - .06) * v, z + sin(a) * e]; }); else b.cyl([x, y, z], [x, y + h, z], r * .88, r, n, 0); turn(b, [[r * .9, 0], [r * .92, .035]], n, x, y, z); turn(b, [[r * 1.0, h - .04], [r * 1.04, h - .02], [r * 1.0, h]], n, x, y, z);
    if (q > 1) { iron(b, 0x70787a, { metal: .7 }); for (const s of [-1, 1]) tube(b, curve([[x + s * r * .97, y + h * .7, z - .06], [x + s * r * 1.2, y + h * .66, z], [x + s * r * .97, y + h * .7, z + .06]], 3), .008, 5); zinc(b); }
    const lid = () => { if (q > 1) b.scan('paintedMetal', 0x868f90, { own: true, wear: .5, size: .3, rough: .62, metal: .3 }); turn(b, q > 1 ? [[r * 1.02, -.03], [r * 1.06, -.028], [r * 1.07, 0], [r * .98, .012], [r * .93, .006], [r * .86, .02], [r * .6, .033], [r * .55, .028], [r * .5, .036], [r * .2, .044], [0, .046]] : [[r * 1.06, -.03], [r * 1.07, 0], [0, .05]], n); if (q > 1) tube(b, curve([[-.06, .06, 0], [-.05, .1, 0], [.05, .1, 0], [.06, .06, 0]], 3), .008, 5); }; if (on) put(b, x, y + h, z, R() * 6, 1, lid); else { const i = b.n; lid(); for (let j = i; j < b.n; j++) { const p = j * 3, m = j * 4, Y = b.P[p + 1], Z = b.P[p + 2], v = b.N[m + 1], w = b.N[m + 2]; b.P[p] += x + r * .3; b.P[p + 1] = y + r * 1.02 - Z * .96 + Y * .28; b.P[p + 2] = z + r * 1.12 + Y * .96 + Z * .28; b.N[m + 1] = v * .28 - w * .96; b.N[m + 2] = v * .96 + w * .28; } } };
  can(-.42, 0, .24, .62, 1); can(.12, .04, .22, .56, k); if (!k && q > 1) { b.s(0x3a3632, .95); turn(b, [[.2, .5], [.1, .57], [0, .59]], 14, .12, y, .04); }
  if (k) { basket(b, .62, y, .04, .22, .34, q); if (q > 1) { b.s(0xd8cfba, .92); for (let i = 0; i < 4; i++) put(b, .6 + (R() - .5) * .16, y + .22 + i * .03, .04 + (R() - .5) * .14, R() * 6, 1, () => { b.box(-.1, 0, -.07, .1, .07, .07, 'b'); }); } } else { const box = (x, z, w, h, d, a) => put(b, x, y, z, a, 1, () => { b.scan('stucco', vary(0xb08d5e, R, .1), { own: true, size: .3, wear: .3, rough: .95 }); b.bev(-w / 2, 0, -d / 2, w / 2, h, d / 2, .008, 'b'); if (q > 1) { b.s(0xe8dfc8, .9); b.box(-w / 2 - .003, h * .48, -d / 2 - .003, w / 2 + .003, h * .5, d / 2 + .003, 'tb'); b.box(-.006, 0, -d / 2 - .003, .006, h + .003, d / 2 + .003, 'b'); } }); box(.66, 0, .4, .3, .34, .15); box(.64, .02, .3, .22, .24, -.3); }
  if (k === 0 && q > 1) sack(b, R, -.86, y, .06, .19, .5, q, 0x8f7a56);
});

// ---- a letter box: eight sides, a copper hat with a bell on it. It rings when somebody posts something
street('post', [22, 70, 180], (b, q) => {
  const y = K, blue = () => b.scan('paintedMetal', 0x234a6e, { own: true, wear: .22, size: .6, rough: .28, metal: .15 }), n = 8, ot = P => { for (let j = 1; j < P.length; j++) for (let i = 0; i < n; i++) { const a = (i + .5) / n * T, c = (i + 1.5) / n * T, V = (e, [r, h]) => [sin(e) * r, y + h, cos(e) * r]; b.quad(V(a, P[j - 1]), V(c, P[j - 1]), V(c, P[j]), V(a, P[j])); } };
  blue(); if (!q) { ot([[.27, 0], [.25, 1.3]]); copper(b, 0x6a9a86, .5); ot([[.32, 1.3], [.04, 1.55]]); return; }
  ot([[.3, 0], [.3, .1], [.265, .14], [.245, .18], [.245, 1.24], [.27, 1.27], [.3, 1.31], [.3, 1.34]]); const i = b.n; b.scan('verdigris', 0x7fae9a, { own: true, moss: 0, wear: .3, size: .6, metal: .5, rough: .42 }); turn(b, q > 1 ? [[.32, 1.33], [.31, 1.36], [.22, 1.43], [.13, 1.52], [.09, 1.58], [.05, 1.6]] : [[.32, 1.33], [.12, 1.52], [.05, 1.6]], q > 1 ? 16 : 8, 0, y); mellow(b, i); bell(b, 0, y + 1.6, 0, .06, q > 1 ? 14 : 6); if (q < 2) { b.s(0x14181c, .6); b.quad([-.07, y + 1.06, .2275], [.07, y + 1.06, .2275], [.07, y + 1.1, .2275], [-.07, y + 1.1, .2275]); return; }
  // the flap, a card with the hours, a door with a lock at the foot
  const z = .2265; brass(b); b.bev(-.088, y + 1.04, z, .088, y + 1.12, z + .012, .004, 'k'); b.s(0x101418, .7); b.box(-.07, y + 1.062, z + .012, .07, y + 1.094, z + .0126, 'k'); brass(b, 0xb08a45); b.box(-.074, y + 1.084, z + .008, .074, y + 1.102, z + .03, 'k'); b.s(0xf0ead8, .6); b.box(-.06, y + .82, z, .06, y + .97, z + .004, 'k'); b.s(0x3a3632, .8); for (let i = 0; i < 6; i++) b.box(-.048, y + .84 + i * .019, z + .004, .02 + (i * 7 % 4) * .008, y + .848 + i * .019, z + .0046, 'k'); blue(); b.bev(-.075, y + .3, z, .075, y + .74, z + .01, .004, 'k'); brass(b); b.cyl([.05, y + .52, z + .01], [.05, y + .52, z + .016], .013, .013, 10, 2); for (const h of [.36, .67]) b.cyl([-.08, y + h - .03, z + .008], [-.08, y + h + .03, z + .008], .008, .008, 6, 3); for (const h of [.21, 1.2]) for (let i = 0; i < 8; i++) { const a = i / 8 * T; b.cyl([sin(a) * .226, y + h, cos(a) * .226], [sin(a) * .234, y + h, cos(a) * .234], .008, .006, 6, 2); }
});

// ---- the paper stand: today's news over wires, yesterday's in a pile, a stool for the one who sells them
street('papers', [22, 70, 170], (b, q) => {
  const R = rng(66), y = K; if (!q) { b.s(0xc8c0aa, .9); b.box(-.7, .3, -.16, .7, 1.4, .02, 'b'); b.s(0x5a4632, .8); b.box(-.74, .16, -.2, .74, .5, .16, 'b'); return; }
  wood(b, R, 0x6f5840); for (const x of [-.72, .72]) { plank(b, [x, y, .2], [x, y + 1.5, -.08], .05, .035, [1, 0, 0]); plank(b, [x, y, -.34], [x, y + 1.46, -.12], .05, .035, [1, 0, 0]); } for (const h of [.42, 1.46]) b.box(-.75, y + h, lerp(.2, -.08, h / 1.5) - .02, .75, y + h + .045, lerp(.2, -.08, h / 1.5) + .015);
  const sheet = (x, h, z, w, l, c) => { b.s(c, .92); const f = (u, v, s) => [x + u * w / 2, h - v * l, z + s * (.012 + v * .05)]; for (const s of [1, -1]) { const A = [f(-1, 1, s), f(1, 1, s), f(1, 0, s), f(-1, 0, s)]; s > 0 ? b.quad(...A) : b.quad(...A.reverse()); } if (q < 2) return; b.s(0x26262a, .9); const g = (u0, v0, u1, v1) => b.quad(...[[u0, v1], [u1, v1], [u1, v0], [u0, v0]].map(([u, v]) => { const p = f(u, v, 1); p[2] += .0025; return p; })); g(-.84, .06, .84, .15); g(-.84, .19, .5, .215); b.s(0x8a8880, .95); g(-.84, .27, -.06, .62); b.s(0x6a6862, .95); for (let i = 0; i < 7; i++) { g(.06, .28 + i * .05, .84 - (i % 3) * .1, .3 + i * .05); g(-.84, .68 + i * .04, .84 - (i * 5 % 4) * .12, .695 + i * .04); } };
  for (const [h, n] of [[1.36, 4], [.94, 4]]) { iron(b); const z = lerp(.2, -.08, h / 1.5) + .012; b.cyl([-.7, y + h, z], [.7, y + h, z], .005, .005, 5, 0); for (let i = 0; i < n; i++) sheet(-.52 + i * .345, y + h + .004, z, .3, .39, [0xe8e1cc, 0xe2d8c4, 0xead9c8, 0xd8dccf][(i + n * (h > 1)) % 4]); }
  put(b, -.36, y, .32, .1, 1, () => { for (let i = 0; i < (q > 1 ? 9 : 2); i++) { b.s(vary(0xdcd4be, R, .06), .92); const h = q > 1 ? .026 : .12, k = (R() - .5) * .02; b.box(-.17 + k, i * h, -.12, .17 + k, i * h + h * .9, .12, 'b'); } if (q > 1) { b.s(0x9a8458, .9); b.box(-.182, 0, -.006, .182, .238, .006, 'b'); } });
  if (q) chalk(b, .4, y, .36, .5, .56, k3[0], q, -.08, .22, 1);
});
const k3 = [['FOG TODAY', 'FOG', 'TOMORROW']];

// ---- a stand for bicycles: hoops of iron, two bicycles, one with a basket
street('rack', [22, 70, 180], (b, q) => {
  const y = K; iron(b, 0x3a4244, { metal: .6, rough: .4 }); for (const x of [-.8, 0, .8]) q > 1 ? tube(b, curve([[x, y, -.3], [x, y + .62, -.3], [x, y + .78, -.2], [x, y + .8, 0], [x, y + .78, .2], [x, y + .62, .3], [x, y, .3]], 3), .024, 8) : (b.bar([x, y, -.3], [x, y + .8, -.3], .045), b.bar([x, y, .3], [x, y + .8, .3], .045), b.bar([x, y + .8, -.3], [x, y + .8, .3], .045));
  if (q > 1) for (const x of [-.8, 0, .8]) for (const z of [-.3, .3]) turn(b, [[.05, 0], [.05, .008], [.03, .02]], 9, x, y, z);
  b.far = q < 2; put(b, -.66, y, .02, PI / 2 + .02, 1, () => bike(b, 0x7a2f28)); put(b, .16, y, -.04, -PI / 2, 1, () => { bike(b, 0x2a4a52); }); b.far = 0;
});

// ---- crates, a sack, a coil: somebody will come for them
street('crates', [22, 70, 180], (b, q) => {
  const R = rng(77), y = 0; if (!q) { b.s(0x84704f, .85); b.box(-.72, y, -.36, .1, y + .5, .34, 'b'); b.box(-.6, y + .5, -.3, -.02, y + .95, .26, 'b'); b.box(.2, y, -.24, .74, y + .42, .28, 'b'); return; }
  for (const [x, h, z, w, d, e, a] of [[-.36, 0, 0, .7, .56, .46, .04], [-.32, .47, -.02, .56, .5, .4, -.12], [.46, 0, -.04, .52, .46, .36, .2]]) put(b, x, y + h, z, a, 1, () => { crate(b, R, w, d, e, [0x8f7550, 0x9a8058, 0x7f6746][R() * 3 | 0]); if (q > 1) { oak(b, 0x86704e); for (let i = 0; i < 4; i++) plank(b, [-w / 2, e + .008, -d / 2 + (i + .5) * d / 4], [w / 2, e + .008 + (R() - .5) * .006, -d / 2 + (i + .5) * d / 4], d / 4 - .012, .016); } });
  sack(b, R, .5, y + .38, -.04, .17, .36, q, 0x9a8660); if (q > 1) { sack(b, R, .02, y, .48, .17, .34, q, 0xa08c66); b.s(0xb09a6c, .9); for (let i = 0; i < 4; i++) ring(b, [.52, y + .02 + i * .034, .42], [.02 * i, 1, .03], .15 - (i & 1) * .012, .018, 18, 5); }
});

// ---- beside a front door (its step is the house's: 1.28 m wide, .41 m deep, .3 m high). Wall at z = 0
const DOOR = [
  (b, q, R) => { put(b, -.92, 0, .24, 0, 1, () => { if (q) { const h = flowerpot(b, .19, .34, 0xb0623c); grows(b, R, 'geranium', h, .15, .3, 0xc8342c); } else { b.s(0xa8603c, .9); b.box(-.17, 0, -.17, .17, .34, .17, 'b'); b.s(0x5a7a3a, .9); b.box(-.2, .34, -.2, .2, .6, .2, 'b'); } }); scraper(b, .84, .3, q); if (q) put(b, .5, .3, .24, .3, 1, () => milk(b, q)); },
  (b, q, R) => { if (q) for (const e of [-1, 1]) { boot(b, .9 + e * .07, 0, .28, .3 + e * .1, 1.05, () => b.s(0x2f5238, .22), q, { lace: 0 }); boot(b, .72 + e * .05, 0, .34, -.1 + e * .12, .66, () => b.s(0xb8342c, .22), q, { lace: 0 }); } stand(b, -.88, .22, q); },
  (b, q, R) => { put(b, -.9, 0, .22, .1, 1, () => tub(b, R, q)); put(b, .9, 0, .22, -.1, 1, () => tub(b, R, q)); if (q) put(b, .46, .3, .22, 0, 1, () => milk(b, q)); },
  (b, q, R) => { scraper(b, -.8, .3, q); if (q > 1) put(b, -.36, .3, .2, 1.2, 1, () => cat(b, { pose: 1, c: [0x6a6660, 0x3f3b38, 0xe8e2d8], g: 1.5 })); put(b, .92, 0, .24, 0, 1, () => pumpkins(b, R, q)); },
  (b, q) => { b.far = q < 2; put(b, 1.55, 0, .3, .03, 1, () => bike(b, 0x3a3a3e, 0)); b.far = 0; if (q) { lamp(b, -.46, .62, .24, .32, 0xffc27a, 0, q); scraper(b, -.82, .3, q); } },
  (b, q, R) => { if (q) { pail(b, -.86, 0, .3, .15, .26, q); oak(b, 0xa8845a); b.cyl([-1.16, .1, .3], [-1.2, 1.36, .04], .013, .012, 6, 2); b.scan('grass', 0xb08a4e, { own: true, size: .2, long: 5, run: 'level' }); b.bar([-1.158, .02, .31], [-1.163, .2, .28], .26, .05); } put(b, .88, 0, .24, 0, 1, () => { if (q) { const h = flowerpot(b, .16, .28, 0x9c5a3a); grows(b, R, 'herb', h, .13, .26, 0x6a8a4a); } else { b.s(0xa8603c, .9); b.box(-.14, 0, -.14, .14, .5, .14, 'b'); } }); if (q > 1) put(b, 1.18, 0, .2, 0, .8, () => { const h = flowerpot(b, .16, .24, 0xb4704a); grows(b, R, 'daisy', h, .12, .22); }); },
];
const scraper = (b, x, z, q) => { if (!q) return; iron(b); b.bar([x - .13, 0, z], [x - .13, .17, z], .016); b.bar([x + .13, 0, z], [x + .13, .17, z], .016); b.bar([x - .13, .13, z], [x + .13, .13, z], .006, .05); if (q > 1) for (const s of [-1, 1]) { tube(b, curve([[x + s * .13, .17, z], [x + s * .15, .215, z], [x + s * .11, .235, z], [x + s * .1, .205, z]], 3), .008, 5); turn(b, [[.03, 0], [.02, .012]], 7, x + s * .13, 0, z); } };
const milk = (b, q) => { for (const [x, z] of [[0, 0], [.09, .02], [.03, .085]]) { b.s(0xf4f1e6, .12); turn(b, q > 1 ? [[.034, 0], [.036, .01], [.036, .14], [.018, .2], [.018, .225]] : [[.036, 0], [.036, .14], [.018, .22]], q > 1 ? 12 : 5, x, 0, z); b.s(x ? 0xc8a03a : 0xb8bec2, .3, .8); turn(b, [[.02, .222], [.021, .236], [0, .238]], q > 1 ? 12 : 5, x, 0, z); } };
const stand = (b, x, z, q) => { iron(b); if (q) for (const h of [.04, .5]) ring(b, [x, h, z], [0, 1, 0], .13, .009, q > 1 ? 18 : 7, 4); for (let i = 0; i < 4; i++) { const a = i / 4 * T; b.bar([x + cos(a) * .13, 0, z + sin(a) * .13], [x + cos(a) * .13, .5, z + sin(a) * .13], .012); } for (const [i, c] of [[0, 0x2a2c34], [1, 0x7a2f34], [2, 0x3f5a4a]]) { const a = i * 2.1, p = [x + cos(a) * .04, .04, z + sin(a) * .04], q1 = [x + cos(a) * .1, .68, z + sin(a) * .08]; b.s(c, .8, 0, M.canvas); b.cyl(p, q1, .008, .034, q > 1 ? 9 : 4, 2); if (q > 1) { oak(b, 0x7a4a2c, { rough: .35 }); const d = nrm(sub(q1, p)), t = k => [q1[0] + d[0] * k, q1[1] + d[1] * k, q1[2] + d[2] * k]; tube(b, curve([t(-.02), t(.2), [t(.24)[0] + .03, t(.24)[1], t(.24)[2]], [t(.24)[0] + .06, t(.2)[1], t(.2)[2]]], 3), .011, 6); } } };
// a clipped box tree in a wooden tub
const tub = (b, R, q) => { wood(b, R, 0x6f7a6a); if (!q) { b.box(-.17, 0, -.17, .17, .34, .17, 'b'); b.s(0x44602e, .9); b.box(-.18, .5, -.18, .18, .92, .18, ''); return; } for (let i = 0; i < 4; i++) { put(b, 0, 0, 0, i * PI / 2, 1, () => { if (q > 1) for (let k = 0; k < 3; k++) { wood(b, R, 0x5f7266); b.box(-.17, .03 + k * .1, .16, .17, .125 + k * .1, .178, 'k'); } else b.box(-.17, .03, .16, .17, .33, .178, 'k'); wood(b, R, 0x55685c); b.box(-.185, 0, .15, -.145, .37, .19, 'b'); }); } b.s(0x3a2c1e, .95); b.box(-.16, .28, -.16, .16, .3, .16, 'b'); oak(b, 0x6a5a48); b.cyl([0, .3, 0], [.01, .56, 0], .02, .016, 6, 0); const i = b.n; b.scan('hedge', 0x9fc06a, { own: false, size: .5 }); skin(b, side(q, 16), q > 1 ? 9 : 4, (u, v) => { const a = -u * T, e = v * PI, r = .205 * (1 + (q > 1 ? .045 * sin(a * 7 + v * 19) * sin(v * 23) : 0)); return [cos(a) * sin(e) * r, .72 - cos(e) * r, sin(a) * sin(e) * r]; }); mellow(b, i); };
const pumpkins = (b, R, q) => { for (const [x, z, r, c] of [[0, 0, .2, 0xc8641e], [.3, .1, .14, 0xd88a2c], [.12, .24, .11, 0xb8b07a]]) { const i = b.n; b.scan('stucco', c, { own: true, size: .5, wear: .3, rough: .5 }); if (!q) { b.box(x - r, 0, z - r, x + r, r * 1.4, z + r, 'b'); continue; } skin(b, q > 1 ? 40 : 10, q > 1 ? 7 : 3, (u, v) => { const a = -u * T, e = v * PI, k = 1 - .1 * (q > 1 ? abs(cos(a * 5)) ** 3 : 0), w = sin(e) * r * k + .001; return [x + cos(a) * w, r * .74 - cos(e) * r * .74 * (1 - .22 * (1 - sin(e))), z + sin(a) * w]; }); mellow(b, i); if (q > 1) { oak(b, 0x7a7a4a); tube(b, curve([[x, r * 1.2, z], [x + .01, r * 1.45, z], [x + .04, r * 1.62, z + .02]], 2), t => .018 - .006 * t, 6); } } };
export const DOORS = DOOR.length; DOOR.forEach((fn, i) => street('door' + i, [20, 60, 150], (b, q) => fn(b, q, rng(90 + i))));

// The shared things of the streets are drawn as these. What comes back gives the lists their old names again once they are drawn: walkers, buses and the people of lands/folk.js look for a bench or a shelter by its name.
export function fit(st, R) {
  const L = st.lists, old = [], swap = (name, to) => { const l = L.get(name); if (!l) return; old.push([name, l]); L.delete(name); if (typeof to === 'string') { L.set(to, l); return; } for (let i = 0; i < l.length; i += 9) { const k = to(l, i); let a = L.get(k); if (!a) L.set(k, a = []); for (let j = 0; j < 9; j++) a.push(l[i + j]); } };
  const C = [0xa8402e, 0x2f5a52, 0xd8b04a, 0x34507a, 0xd8cfb8].map(h => packRGB(lin(h))), l = L.get('cafe') ?? []; for (let i = 7; i < l.length; i += 9) l[i] = R.pick(C); // the umbrellas
  for (const [a, b] of [['lampOld', 'lamp'], ['bench', 'bench'], ['cafe', 'terrace'], ['trash', 'bin'], ['mailbox', 'post'], ['news', 'papers'], ['rack', 'rack'], ['crates', 'crates'], ['kiosk', 'kiosk'], ['shelter', 'shelter'], ['fountain', 'fountain'], ['clothesline', 'line'], ['signal', 'signal']]) swap(a, 'cr_' + b);
  swap('bags', (l, i) => { if (l[i + 1] > .1) l[i + 1] -= K; return 'cr_cans' + R.int(0, 1); }); swap('stall', () => 'cr_stall' + R.pick([0, 0, 1, 1, 2, 3]));
  return () => { for (const k of [...L.keys()]) if (/^cr_(lamp|bench|terrace|bin|post|papers|rack|crates|kiosk|shelter|fountain|line|signal|cans\d|stall\d)$/.test(k)) L.delete(k); for (const [k, l] of old) L.set(k, l); };
}
