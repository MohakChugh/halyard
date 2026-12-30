// What the shops of Carillon put out on the pavement, each one what its sign says: books, flowers, damsons, loaves, wool, lamps, bells.
// Back to the wall (z = 0), front +z, y = 0 is the pavement, 2 m wide. q: 2 for whoever stands before it, 1 from across the street, 0 from the end of it.
// The other half of them is in carillon_wares.js.
import { M } from '../prefabs.js';
import { T, brass, clamp, cross, curve, drape, glow, hemp, iron, lerp, long, mellow, nrm, oak, plank, ring, skin, soil, street, text, tube, wash } from './carillon_kit.js';
import { crate, lid, put, vary } from './carillon_bits.js';
import { rng } from '../../core/util.js';
const { sin, cos, PI, abs, max, min, round, floor, sqrt, hypot } = Math;

// ---- pens
export const wool = (b, c) => b.scan('asphaltFine', c, { own: true, size: .22, wear: 0, rough: .95 });
export const zinc = (b, c = 0x9aa4a6) => b.scan('paintedMetal', c, { own: true, wear: .35, size: .45, rough: .4, metal: .5 });
export const crust = (b, c) => b.scan('dirt', c, { own: true, wear: 0, size: .16, rough: .8 });
export const copper = (b, c = 0xb8693c, r = .24) => b.s(c, r, .95);
export const grow = (b, c, r = .7) => b.s(c, r, 0, M.grow);
export const wood = (b, R, c = 0x94784f) => oak(b, vary(c, R, .1), { wear: .7 });
export const side = (q, n) => q > 1 ? n : max(6, n >> 1);

// ---- small helpers
// something turned: a profile [[r, y] ...] set down at (x, y, z), s times as large
export const turn = (b, P, n, x = 0, y = 0, z = 0, s = 1) => b.lathe(P.map(([r, h]) => [r * s, y + h * s]), n, x, z);
// what fn draws at the origin is tipped forward by a and set down at (x, y, z)
export const tip = (b, x, y, z, a, fn) => {
  const i = b.n, c = cos(a), s = sin(a); fn();
  for (let k = i; k < b.n; k++) {
    const p = k * 3, m = k * 4, Y = b.P[p + 1], Z = b.P[p + 2], v = b.N[m + 1], w = b.N[m + 2];
    b.P[p] += x; b.P[p + 1] = y + Y * c - Z * s; b.P[p + 2] = z + Y * s + Z * c; b.N[m + 1] = v * c - w * s; b.N[m + 2] = v * s + w * c;
  }
};
// a board on edge with any outline [[z, y] ...] without hollows, t thick, its middle at x
export const cut = (b, x, t, P) => {
  let a = 0; P.forEach(([z, y], i) => { const [Z, Y] = P[(i + 1) % P.length]; a += z * Y - Z * y; }); if (a > 0) P = P.slice().reverse();
  const n = P.length, [A, B] = [1, -1].map(s => P.map(([z, y]) => [x + s * t / 2, y, z]));
  for (let i = 1; i < n - 1; i++) { b.tri(A[0], A[i], A[i + 1]); b.tri(B[0], B[i + 1], B[i]); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; b.quad(A[i], B[i], B[j], A[j]); }
};
// a table on trestles
export const table = (b, R, w, z0, z1, h, q, c = 0x94784f) => {
  if (q < 1) { oak(b, c); b.box(-w / 2, h - .1, z0, w / 2, h, z1); for (const s of [-1, 1]) b.box(s * (w / 2 - .2) - .04, 0, z0 + .05, s * (w / 2 - .2) + .04, h - .1, z1 - .05, 'tb'); return; }
  put(b, 0, 0, (z0 + z1) / 2, 0, 1, () => lid(b, R, w, z1 - z0, h, c));
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - .2); wood(b, R, c); b.box(x - .03, h - .085, z0 + .04, x + .03, h - .017, z1 - .04);
    for (const [z, k] of [[z0 + .08, -1], [z1 - .08, 1]]) plank(b, [x, h - .05, z - k * .05], [x + s * .03, 0, z + k * .03], .045, .032, [1, 0, 0]);
    if (q > 1) b.box(x - .012, h * .3, z0 + .06, x + .02, h * .3 + .05, z1 - .06, 'b');
  }
  if (q > 1) { wood(b, R, c); b.box(-w / 2 + .2, h * .3 + .01, (z0 + z1) / 2 - .014, w / 2 - .2, h * .3 + .06, (z0 + z1) / 2 + .014, 'lr'); }
};
// a slate in a wooden frame with chalk on it, its foot at (x, y, z), leaning back; legs: it stands by itself
export const chalk = (b, x, y, z, w, h, lines, q, a = 0, back = .24, legs = 0) => put(b, x, y, z, a, 1, () => {
  const c = cos(back), s = sin(back), P = (u, v, d = 0) => [u * w / 2, v * h * c + d * s, d * c - v * h * s];
  b.s(0x2b3131, .72); b.quad(P(-1, 0), P(1, 0), P(1, 1), P(-1, 1)); if (!q) return;
  oak(b, 0x8a6a48); for (const [i, j] of [[P(-1, 0), P(1, 0)], [P(-1, 1), P(1, 1)], [P(-1, -.03), P(-1, 1.04)], [P(1, -.03), P(1, 1.04)]]) b.bar(i, j, .034, .024);
  if (legs) for (const u of [-.9, .9]) b.bar(P(u, .92, -.02), [u * w / 2, -y, -h * .62], .02);
  b.s(0xe8e5dc, .95); const n = lines.length;
  lines.forEach((t, i) => { const k = min(h * .52 / n, w * .84 / long(t, 1)), v = (n - i - .5) / n * .84 + .08; text(b, t, k, k * .14, 0, (X, Y) => P(X * 2 / w, v + (Y - k / 2) / h, .004)); });
});
// a card with a price on a wire
export const tag = (b, x, y, z) => {
  iron(b); b.bar([x, y, z], [x, y + .09, z - .004], .005); b.s(0xf1e8d2, .85); const f = (u, v, d = 0) => [x + u, y + .07 + v, z + .006 - v * .25 + d];
  b.quad(f(-.045, 0), f(.045, 0), f(.045, .062), f(-.045, .062)); b.s(0x4a3a30, .85); for (const [u, w] of [[-.028, .014], [-.004, .014], [.02, .02]]) b.quad(f(u, .018, .002), f(u + w * .5, .018, .002), f(u + w * .5, .046, .002), f(u, .046, .002));
};
// a basket of plaited willow with a thick rim, open or full up to y = h
export const basket = (b, x, y, z, r, h, q, c = 0xa9844e, low = .8) => {
  const i = b.n, n = side(q, 20); b.s(c, .9, 0, M.weave); turn(b, [[r * low, 0], [r * lerp(low, 1, .6), h * .55], [r, h]], n, x, y, z); if (q > 1) turn(b, [[r * .97, h], [r * low * .95, .03]], n, x, y, z);
  for (let k = i; k < b.n; k++) { b.U[k * 2] *= 6.28 * r; b.U[k * 2 + 1] *= h; } b.s(c, .85); q > 1 ? ring(b, [x, y + h, z], [0, 1, 0], r * .985, r * .05, n, 5) : turn(b, [[r, h - .02], [r * 1.05, h], [r * .92, h + .02]], n, x, y, z);
};
export const pail = (b, x, y, z, r, h, q, c) => {
  zinc(b, c); if (q < 2) { b.cyl([x, y, z], [x, y + h, z], r * .72, r, 7, 0); return; }
  turn(b, [[r * .72, 0], [r * .74, .008], [r * .97, h * .9], [r * 1.03, h * .94], [r * .99, h], [r * .9, h * .7]], 15, x, y, z);
  iron(b); tube(b, curve([[x - r * 1.02, y + h * .93, z], [x - r * .8, y + h * .78, z + r * .75], [x, y + h * .62, z + r * 1.16], [x + r * .8, y + h * .78, z + r * .75], [x + r * 1.02, y + h * .93, z]], 2), .005, 4);
};
// a sack: tied with a cord under a frill, or open with its rim rolled back
const TIED = [[.82, 0], [.97, .07], [1.03, .2], [1.02, .38], [.9, .56], [.6, .69], [.27, .765], [.2, .79], [.3, .83], [.46, .91], [.52, 1]], OPEN = [[.82, 0], [.97, .07], [1.03, .2], [1.01, .45], [.95, .7], [.92, .87], [.99, .96], [1.08, .97], [1.1, .92], [1.03, .88], [.95, .885]];
export const sack = (b, R, x, y, z, r, h, q, c = 0xa08a62, open) => {
  const e = R() * 9, i = b.n, P = (open ? OPEN : TIED).filter((_, k) => q > 1 || k % 2 === 0 || !open && k === 7); b.scan('stucco', c, { own: true, size: .25, wear: .5, rough: .95 });
  skin(b, side(q, 27), P.length - 1, (u, v) => { const a = -u * T, [m, t] = P[round(v * (P.length - 1))], g = open ? 0 : max(0, t - .5) * 2, k = r * m * (1 + (.05 * sin(a * 2 + e) + .035 * sin(a * 3 + e * 2 + t * 4)) * (1 - g) + (.012 + .17 * g) * sin(a * 9 + e)); return [x + cos(a) * k, y + h * (t + (open ? .02 : .03 * g) * sin(a * 2 + e)), z + sin(a) * k * .94]; }); mellow(b, i);
  if (!open && q > 1) { hemp(b, 0xcbb78c); for (const d of [0, .018]) ring(b, [x, y + h * (.785 + d), z], [.05, 1, .03], r * .235, r * .026, 12, 4); }
};

// ---- round things in heaps: radius, colours, how flat, how rough
const FRUIT = {
  apple: [.037, [0xa8241e, 0xb8352a, 0xc4542e, 0x96201f], .92, .32], pear: [.036, [0x9aa83e, 0xaab24c, 0x8a9a36, 0xb8a552], 1.15, .4], damson: [.021, [0x3a2346, 0x4a2c56, 0x2c1b38, 0x55365e], .95, .38],
  potato: [.042, [0xa98a5c, 0x9c7c50, 0xb5976a], .78, .95], onion: [.037, [0xb87c3c, 0xa86c32, 0xc88e4c], .9, .4], lemon: [.031, [0xe8c634, 0xdcb828, 0xefd04a], .95, .45], egg: [.024, [0xf0e6d4, 0xdcb088, 0xe8c8a4], 1.1, .6],
  bun: [.05, [0xb06c30, 0xc07c3a, 0xa86028], .62, .7], turnip: [.046, [0xe8e0d0, 0xd8b8c8, 0xe4d4d4], .9, .5], orange: [.039, [0xe07a16, 0xe88a24, 0xd86c10], .94, .45] };
const DOME = [[1, 0], [.97, .24], [.87, .49], [.68, .73], [.4, .92], [0, 1]]; // the upper half of what lies on top
export const heap = (b, R, x0, x1, z0, z1, y, kind, q, most = 22) => {
  const [r, C, flat, rough] = FRUIT[kind], Y = y + r * .75; b.s(C[0], rough, r * 8, M.fruit, 0, .7); b.quad([x0, Y, z1], [x1, Y, z1], [x1, Y, z0], [x0, Y, z0], [0, 0, x1 - x0, z1 - z0]); if (q < 2) return;
  const nx = max(1, floor((x1 - x0) / r / 2.1)), nz = max(1, floor((z1 - z0) / r / 2.1)), p = most / nx / nz, D = DOME.map(([u, v]) => [u, v * flat]);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (R() < p) { const c = vary(R.pick(C), R, .08); kind === 'potato' ? crust(b, c) : b.s(c, rough); turn(b, D, 10, lerp(x0 + r, x1 - r, nx > 1 ? i / (nx - 1) : .5) + (R() - .5) * r * .5, Y - r * .25 + R() * r * .5, lerp(z0 + r, z1 - r, nz > 1 ? j / (nz - 1) : .5) + (R() - .5) * r * .5, r); }
};
// a shallow box of fruit, its front tipped down
export const tray = (b, R, x, y, z, w, d, a, kind, q, most = 22) => tip(b, x, y, z, a, () => {
  if (q > 1) crate(b, R, w, d, .13, 0xa88a5e); else { oak(b, 0xa88a5e); b.box(-w / 2, 0, -d / 2, w / 2, .13, d / 2, q ? 'tkb' : 'tkblr'); }
  if (typeof kind === 'function') { b.s(0x4a3a2c, .9); b.quad([-w / 2, .06, d / 2], [w / 2, .06, d / 2], [w / 2, .06, -d / 2], [-w / 2, .06, -d / 2]); kind(b, R, w, d, .08); } else heap(b, R, -w / 2 + .015, w / 2 - .015, -d / 2 + .015, d / 2 - .015, .095, kind, q, most);
});

// ---- books: two troughs of them, backs to the street, more in boxes below
const BOOKS = [0x6b2f2a, 0x2f4a3c, 0x2d3d58, 0x8a6a2c, 0x5a4634, 0x7d7462, 0x9a3b2e, 0x3b5f6a, 0xb59a62, 0x4a2f4a, 0x3a3a38, 0x7a5a5a];
export const volumes = (b, R, x0, x1, y, z, q) => {
  for (let x = x0; x < x1 - .016;) {
    const w = min(x1 - x, q > 1 ? .016 + R() ** 2 * .036 : .08 + R() * .1), h = .165 + R() * .085, d = .11 + R() * .035, a = q > 1 && R() < .1 ? -.05 - R() * .13 : 0, ca = cos(a), sa = sin(a), g = R(), P = (u, v, k) => [x + u * ca + v * sa, y + v * ca - u * sa, z - k], o = t => -w * .26 * sin(t * PI);
    b.s(vary(R.pick(BOOKS), R, .12), .5 + R() * .2); const m = q > 1 ? 3 : 1;
    for (let i = 0; i < m; i++) { const s = i / m, t = (i + 1) / m; b.quad(P(s * w, 0, o(s)), P(t * w, 0, o(t)), P(t * w, h, o(t)), P(s * w, h, o(s))); }
    b.quad(P(w, 0, 0), P(w, 0, d), P(w, h, d), P(w, h, 0)); b.quad(P(0, 0, d), P(0, 0, 0), P(0, h, 0), P(0, h, d));
    if (q > 1) { b.quad(P(0, h, 0), P(.002, h, 0), P(.002, h, d), P(0, h, d)); b.quad(P(w - .002, h, 0), P(w, h, 0), P(w, h, d), P(w - .002, h, d)); }
    b.s(0xe6dcc4, .95); b.quad(P(q > 1 ? .002 : 0, h - .004, .003), P(w - .002, h - .004, .003), P(w - .002, h - .004, d), P(.002, h - .004, d));
    if (q > 1) { const e = .0012, B = (v, k, c, r, l) => { b.s(c, r, l); b.quad(P(w * .2, v, o(.2) - e), P(w * .8, v, o(.8) - e), P(w * .8, v + k, o(.8) - e), P(w * .2, v + k, o(.2) - e)); }; if (g < .55) B(h * .6, h * .19, g < .2 ? 0xd9c79a : 0x2a2422, .7, 0); if (g > .3) for (const v of [.1, .9]) B(h * v, .004, 0xc9a24e, .3, .8); }
    x += w * ca + max(0, h * sa) + .0015;
  }
};
const books = (b, q, R) => {
  oak(b, 0x7a5c3e); for (const x of [-.96, .96]) cut(b, x, .036, [[.02, 0], [.72, 0], [.72, .5], [.42, .98], [.3, 1.16], [.06, 1.16], [.02, 1.1]]);
  for (const [y, z] of [[.4, .66], [.78, .4]]) {
    oak(b, 0x86684a); b.box(-.945, y - .02, z - .2, .945, y, z + .02, 'lr'); b.box(-.945, y, z, .945, y + .055, z + .02, 'lrb'); b.box(-.945, y, z - .22, .945, y + .16, z - .2, 'lrb');
    if (q) volumes(b, R, -.94, y > .5 ? .5 : .94, y + .001, z - .01, q); else { b.s(y > .5 ? 0x5f4438 : 0x4a4c4a, .7); b.box(-.94, y, z - .16, .94, y + .2, z - .02, 'blr'); }
  }
  oak(b, 0x6a5038); b.box(-.98, 1.14, .03, .98, 1.17, .33);
  if (!q) return;
  // read by nobody yet: a heap of them, one lies open; a cat could not wait
  for (let i = 0; i < 6; i++) { const w = .15 + R() * .05, h = .025 + R() * .02; put(b, .73, .781 + i * .034, .3, (R() - .5) * .5, 1, () => { b.s(vary(R.pick(BOOKS), R, .1), .6); b.box(-w / 2, 0, -.11, w / 2, .034, .11, 'b'); b.s(0xe6dcc4, .95); b.box(-w / 2 - .001, .004, -.106, w / 2 - .004, .03, .112, 'tbkl'); }); }
  chalk(b, -.55, 1.17, .16, .62, .3, ['THREE FOR', 'A PENNY'], q, .06);
  if (q > 1) for (const x of [-.5, .5]) put(b, x, 0, .42, .04, 1, () => { crate(b, R, .74, .34, .22, 0x9a7c54); volumes(b, R, -.35, .35, .05, .12, q); volumes(b, R, -.35, .3, .04, -.05, q); });
  // a lamp on an arm for the winter afternoons
  brass(b, 0x9a7a3c); tube(b, curve([[.9, 1.17, .1], [.9, 1.5, .1], [.84, 1.6, .2], [.72, 1.6, .34]], 4), .009, side(q, 8)); turn(b, [[.1, 0], [.085, .05], [.03, .09], [.02, .12]], side(q, 16), .72, 1.52, .36); glow(b, 0xffd9a0, .7); turn(b, [[0, 0], [.03, .012], [.036, .035], [.02, .06]], side(q, 12), .72, 1.485, .36);
};

// ---- flowers: buckets on steps, pots in front
const HEADS = {
  tulip: (b, x, y, z, s, c, R) => { b.s(c, .45, 0, M.grow); turn(b, [[.004, 0], [.022, .01], [.027, .032], [.021, .054], [.014, .064]], 5, x, y, z, s); },
  rose: (b, x, y, z, s, c, R) => { b.s(c, .7, 0, M.grow); turn(b, [[.006, 0], [.032, .01], [.042, .027], [.03, .027]], 7, x, y, z, s); turn(b, [[.026, .02], [.026, .038], [.014, .046], [0, .04]], 6, x, y, z, s); },
  daisy: (b, x, y, z, s, c, R) => { const a0 = R() * 3, d = nrm([x * .9 + (R() - .5) * .3, .8, .5 + R() * .4]), e = nrm(cross([0, 1, .01], d)), f = cross(d, e), P = (a, r, k = 0) => [0, 1, 2].map(i => [x, y, z][i] + (e[i] * cos(a) + f[i] * sin(a)) * r * s + d[i] * k * s); b.s(c, .7, 0, M.grow); for (let i = 0; i < 9; i++) { const a = a0 + i / 9 * T; b.quad(P(a - .22, .01), P(a - .2, .042, .004), P(a + .2, .042, .004), P(a + .22, .01)); } b.s(0xdca52a, .9); for (let i = 0; i < 6; i++) b.tri(P(i / 6 * T, .013, .003), P((i + 1) / 6 * T, .013, .003), P(0, 0, .011)); },
  spike: (b, x, y, z, s, c, R) => { b.s(c, .75, 0, M.grow); const h = .8 + R() * .5; turn(b, [[.004, -.03], [.021, 0], [.011, .026], [.018, .05], [.008, .074], [.012, .09], [0, .125]].map(([r, v]) => [r, v * h]), 5, x, y, z, s); },
  sun: (b, x, y, z, s, c, R) => { const d = nrm([x * .5, .25, 1]), e = nrm(cross([0, 1, 0], d)), f = cross(d, e), P = (a, r, k = 0) => [0, 1, 2].map(i => [x, y, z][i] + (e[i] * cos(a) + f[i] * sin(a)) * r * s + d[i] * k * s); for (let j = 0; j < 2; j++) { b.s(j ? 0xe0a01c : 0xeab62c, .7, 0, M.grow); for (let i = 0; i < 13; i++) { const a = (i + j * .5) / 13 * T; b.tri(P(a - .2, .04, j * .006), P(a + .2, .04, j * .006), P(a, .092 - j * .012, .012 + j * .01)); } } b.s(0x3f2a18, .95); for (let i = 0; i < 10; i++) b.tri(P(i / 10 * T, .046, .008), P((i + 1) / 10 * T, .046, .008), P(0, 0, .022)); } };
export const bunch = (b, R, x, y, z, r, h, kind, cols, n, s = 1, q = 2) => {
  if (q < 2) { grow(b, 0x5a7a3c); b.cyl([x, y, z], [x, y + h * .75, z], r * .7, r * 1.05, 5, 0); b.s(cols[0], .8, kind === 'daisy' ? .5 : .4, M.fruit, 0, .5); const i = b.n; turn(b, [[r * 1.12, h * .7], [r * .95, h * 1.02], [0, h * 1.14]], 6, x, y, z); for (let k = i; k < b.n; k++) { b.U[k * 2] *= 6 * r; b.U[k * 2 + 1] *= r * 2; } return; }
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + R() * .4, k = sqrt((i + .5) / n), X = x + cos(a) * r * k * 1.12, Z = z + sin(a) * r * k * 1.12, Y = y + h * (1.04 - .3 * k * k) * (.94 + R() * .14);
    if (k > .55) { grow(b, 0x5f7f3e); b.bar([x + cos(a) * r * .6 * k, y, z + sin(a) * r * .6 * k], [X, Y + .005, Z], .005 * s); } HEADS[kind](b, X, Y, Z, s, vary(R.pick(cols), R, .09), R);
  }
  for (let i = 0; i < n * .9; i++) { const a = i * 2.4 + 1, d = [cos(a), .9 + R() * .9, sin(a)], p = [x + cos(a) * r * .55, y - .01, z + sin(a) * r * .55], L = h * (.62 + R() * .3), w = kind === 'tulip' ? .035 : .05, u = nrm(d), v = nrm(cross(u, [0, 1, 0])), P = (t, e, l = 0) => [0, 1, 2].map(j => p[j] + u[j] * L * t + v[j] * w * e * .5 + (j === 1 ? -L * .25 * t * t + l : 0)); grow(b, vary(0x56783a, R, .16)); b.quad(P(0, -.4), P(0, .4), P(.5, 1, .01), P(.5, -1, .01)); b.tri(P(.5, -1, .01), P(.5, 1, .01), P(1, 0)); }
};
const POT = [[.66, 0], [.68, .01], [.9, .74], [1.04, .75], [1.07, .98], [.98, 1], [.9, .84]];
export const clayPot = (b, x, y, z, r, h, q, c = 0xb4653e) => { b.scan('stucco', c, { wear: .7, size: .4 }); b.lathe((q > 1 ? POT.slice(1) : [[.68, 0], [.9, .74], [1.06, .76], [1, 1]]).map(([k, v]) => [k * r, y + v * h]), q > 1 ? 14 : 6, x, z); if (q < 2) return; soil(b, 0x5a4a3c); turn(b, [[r * .93, h * .88], [0, h * .92]], 8, x, y, z); };
const flowers = (b, q, R) => {
  oak(b, 0x7f8c78); for (const [y, z0, z1] of [[.62, .03, .3], [.36, .3, .6], [.12, .6, .92]]) { b.box(-.95, y - .03, z0, .95, y, z1, 'lr'); b.box(-.95, y - .13, z1 - .02, .95, y - .03, z1, 'lrtb'); }
  for (const x of [-.96, 0, .96]) cut(b, x, .03, [[.04, 0], [.9, 0], [.9, .09], [.58, .33], [.28, .59], [.04, .59]]);
  const rows = [[.62, .17, .12, .25, [['sun', [0xeab62c], 7, 1, .62], ['spike', [0x5f5fb0, 0x7a6cc0, 0x8f86d0], 12, 1.5, .5], ['rose', [0xd9566e, 0xe8a0a8, 0xf0dcd4], 10, 1.05, .42], ['spike', [0xf0ece4, 0xe8c0d0, 0xd88aa8], 11, 1.6, .54]]],
    [.36, .45, .115, .23, [['tulip', [0xc8322c, 0xd8543a], 13, 1.15, .32], ['tulip', [0xf0c234, 0xf4d868], 13, 1.15, .3], ['daisy', [0xf6f3ea], 17, 1.1, .3], ['rose', [0xa81f34, 0xc02c40], 10, 1, .32], ['tulip', [0x7a3a78, 0xb878b0, 0xf0e8e8], 13, 1.15, .33]]]];
  rows.forEach(([y, z, r, h, l]) => l.forEach(([k, C, n, s, H], i) => { const x = lerp(-.8, .8, i / (l.length - 1)); if (!q) { b.s(C[0], .8); b.box(x - .15, y + h, z - .1, x + .15, y + h + H * .7, z + .12, 'b'); zinc(b); b.box(x - .1, y, z - .1, x + .1, y + h, z + .1, 'tb'); return; } pail(b, x, y, z, r, h, q); bunch(b, R, x, y + h * .8, z, r * .95, H, k, C, n, s, q); }));
  // pots on the lowest step and on the stones
  [['daisy', [0xf6f3ea, 0xf0d8e0], 9], ['rose', [0xd84a3a, 0xe87058], 7], ['spike', [0x7a6cc0], 10], ['daisy', [0xe8b63a, 0xe8943a], 9], ['rose', [0xe8b8c4], 7], ['tulip', [0xe87a2c], 8]].forEach(([k, C, n], i) => { const x = -.79 + i * .316, z = .76; if (!q) { b.s(C[0], .8); b.box(x - .1, .25, z - .1, x + .1, .42, z + .1, 'b'); return; } clayPot(b, x, .12, z, .085, .15, q); bunch(b, R, x, .25, z, .085, .16, k, C, n, .85, q); });
  if (q < 2) return;
  chalk(b, 1.16, .02, .8, .3, .42, ['SMELLS', 'NICE'], q, .3, .2, 1); for (let i = 0; i < 16; i++) { const x = (R() - .5) * 2, z = .7 + R() * .55, a = R() * 6, s = .014 + R() * .012; b.s(R.pick([0xd8543a, 0xf4d868, 0xe8a0a8, 0x5f7f3e]), .8); b.quad([x - cos(a) * s, .008, z - sin(a) * s], [x + sin(a) * s * .6, .01, z - cos(a) * s * .6], [x + cos(a) * s, .008, z + sin(a) * s], [x - sin(a) * s * .6, .013, z + cos(a) * s * .6]); }
};

// ---- the greengrocer: trays on a slope, cabbages, a balance
export const cabbage = (b, R, x, y, z, s, q) => {
  const c = vary(R.pick([0x7f9e58, 0x8fae66, 0x5f8a5a]), R, .06); grow(b, q > 1 ? 0xaac67c : c, .6); turn(b, [[.7, 0], [1, .4], [.94, .95], [.56, 1.34], [0, 1.46]], q > 1 ? 10 : 6, x, y, z, s); if (q < 2) return;
  for (let i = 0; i < 7; i++) { const g = i * 2.4 + R(), o = i > 3 ? 1.12 : 1.03, top = i > 3 ? 1.02 : 1.3; for (const vein of [0, 1]) { grow(b, vein ? 0xc8d8a0 : vary(c, R, .1)); skin(b, vein ? 1 : 6, 4, (u, v) => { if (vein) { u = .5 + (u - .5) * .07 * (1.2 - v); v *= .94; } const e = abs(u * 2 - 1), a = g + (.5 - u) * 1.7 * (1 - .25 * v), t = v * (1 - .22 * e * e), k = o * (.7 + .34 * sin(min(1, t * 1.05) * 2.35)) + (i > 3 && v > .9 ? .1 + .06 * sin(u * 19 + i) : .012 * abs(sin(u * 12.6))); return [x + cos(a) * (k + vein * .02) * s, y + s * t * top * 1.08, z + sin(a) * (k + vein * .02) * s]; }); } }
};
export const carrots = (b, R, w, d, y) => { for (let i = 0; i < 9; i++) { const x = lerp(-w / 2 + .05, w / 2 - .05, i / 8), Y = y + .012 + (i % 2) * .022; b.s(vary(0xdc6a1c, R, .08), .6); b.cyl([x, Y, d * .3], [x + (R() - .5) * .05, Y - .01, -d * .28], .019, .005, 7, 1); for (let k = 0; k < 3; k++) { const a = (R() - .5) * 1.2; grow(b, vary(0x47702f, R, .15)); const h = R() * .03;
  /* what is left of the green: narrow leaves that bend down over the edge of the box */ for (const m of [-.45, 0, .4]) { const l = .13 - abs(m) * .07, S = sin(a + m), C = cos(a + m), at = (t, o, u) => [x + S * l * t + C * o, Y + .01 + u, d * .3 + C * l * t - S * o], e = at(1.1, 0, .03 + h), A = at(.55, -.009, .05 + h * .5), B = at(.55, .009, .05 + h * .5); b.tri(at(0, 0, 0), A, B); b.tri(A, e, B); } } } };
// a balance on a hook at (x, y, z): a face with a pointer, a pan on three chains
export const balance = (b, R, x, y, z, q) => put(b, x - .955, y - 1.67, z - .52, 0, 1, () => {
  iron(b); b.cyl([.955, 1.56, .52], [.955, 1.67, .52], .006, .006, 5, 0); brass(b, 0xa88444); b.cyl([.955, 1.47, .5], [.955, 1.47, .54], .085, .085, 22, 3); b.s(0xf0e8d6, .5); b.cyl([.955, 1.47, .54], [.955, 1.47, .543], .072, .072, 22, 2);
  b.s(0x1c1c1c, .6); b.quad([.95, 1.47, .545], [.96, 1.47, .545], [.984, 1.525, .545], [.98, 1.527, .545]);
  for (let i = 0; i < 8; i++) { const a = i / 8 * T; b.quad(...[[.058, -.04], [.058, .04], [.067, .04], [.067, -.04]].map(([r, e]) => [.955 + cos(a + e) * r, 1.47 + sin(a + e) * r, .5445])); }
  brass(b, 0xb08a45); for (let i = 0; i < 3; i++) { const a = i / 3 * T; b.bar([.955, 1.39, .52], [.955 + cos(a) * .13, 1.12, .52 + sin(a) * .13], .004); }
  turn(b, [[0, 0], [.08, .008], [.13, .035], [.138, .04], [.128, .038], [.075, .014], [0, .008]], 22, .955, 1.085, .52); heap(b, R, .9, 1.01, .47, .57, 1.085, 'apple', q, 3);
});
const greens = (b, q, R) => {
  oak(b, 0x6f5a40); for (const x of [-.96, -.32, .32, .96]) cut(b, x, .034, [[.08, .5], [.92, .18], [.92, .36], [.08, .73]]);
  for (const x of [-.96, -.32, .32, .96]) for (const z of [.1, .88]) b.box(x - .02, 0, z - .025, x + .02, z < .5 ? .7 : .34, z + .025, 'tb');
  const L = [['apple', 'pear', 'damson'], [q > 1 ? carrots : 'orange', 'potato', 'turnip']]; L.forEach((l, j) => l.forEach((k, i) => { const x = (i - 1) * .64, z = j ? .72 : .33, y = j ? .4 : .63; tray(b, R, x, y, z, .61, .4, .42, k, q); if (q > 1) tag(b, x + .1, y + .02, z + .14); }));
  if (!q) return;
  for (const [x, z, s] of [[-.8, .13, .085], [-.6, .15, .08], [-.7, .12, .082, .1], [.52, .13, .085], [.73, .14, .08], [.9, .12, .076]]) cabbage(b, R, x, .82 + (x === -.7 ? .1 : 0), z, s, q);
  oak(b, 0x6f5a40); b.box(-.98, .79, .02, .98, .82, .26);
  sack(b, R, -.66, 0, .66, .2, .34, q, undefined, 1); heap(b, R, -.8, -.52, .55, .78, .3, 'onion', q, 8); for (const [x, z, s] of [[.1, .72, .15], [.44, .76, .11]]) { b.scan('stucco', 0xd07a24, { own: true, size: .3, wear: .2, rough: .5 }); const i = b.n; skin(b, side(q, 20), 6, (u, v) => { const a = -u * T, g = v * PI, k = sin(g) * (1 + .06 * abs(cos(a * 5))); return [x + cos(a) * k * s, s * .72 * (1 - cos(g) * (1 - .12 * sin(g))), z + sin(a) * k * s]; }); mellow(b, i); grow(b, 0x6f7a48); b.cyl([x, s * 1.36, z], [x + .02, s * 1.62, z + .01], .016, .011, 6, 2); }
  if (q < 2) return;
  // a post with an arm for the balance
  oak(b, 0x6f5a40); b.box(.93, .7, .04, .98, 1.72, .09); b.bar([.955, 1.68, .06], [.955, 1.68, .56], .035); plank(b, [.955, 1.4, .08], [.955, 1.66, .34], .025, .025, [1, 0, 0]); balance(b, R, .955, 1.67, .52, q);
};

// ---- the baker: loaves on slanting shelves, pies on a cloth, long loaves in a basket
export const loaf = (b, x, y, z, a, l, w, h, c, q, cuts = 4, flour = .5) => put(b, x, y, z, a, 1, () => {
  const i = b.n; crust(b, c); skin(b, q > 1 ? 14 : 5, q > 1 ? 7 : 3, (u, v) => { const t = u * 2 - 1, e = sqrt(max(0, 1 - abs(t) ** 2.6)), g = PI * (1 - v); return [t * l / 2, sin(g) * h * (.35 + .65 * e) * (e > 0 ? 1 : 0) + .001, -cos(g) * w / 2 * -e * -1]; });
  if (q > 1) { wash(b, i, (X, Y, Z) => { const k = abs(((X / l * cuts + Z / w * .9 + 9.5) % 1) - .5); return Y > h * .55 && k < .16 ? [0xf0dcb0, .9] : Y > h * .8 ? [0xf4ead4, flour * .5] : [0x7a4416, clamp(1 - Y / h * 1.6) * .5]; }); mellow(b, i); }
});
export const pie = (b, R, x, y, z, r, q) => {
  zinc(b, 0x8a9294); b.cyl([x, y, z], [x, y + r * .35, z], r * .8, r * 1.04, q > 1 ? 20 : 8, 0); const i = b.n; crust(b, 0xc88a44); turn(b, q > 1 ? [[r * 1.04, r * .33], [r * 1.08, r * .4], [r * .98, r * .46], [r * .86, r * .42], [r * .5, r * .56], [0, r * .6]] : [[r * 1.06, r * .35], [r * .9, r * .46], [0, r * .6]], q > 1 ? 20 : 8, x, y, z);
  if (q > 1) { wash(b, i, (X, Y, Z, u, k) => [0x8a4c1c, hypot(X - x, Z - z) > r * .9 ? (k % 2) * .7 : .15]); mellow(b, i); b.s(0x5a2410, .4); for (let k = 0; k < 5; k++) { const a = k / 5 * T; b.quad(...[[.2, -.12], [.45, -.05], [.45, .05], [.2, .12]].map(([d, e]) => [x + cos(a + e) * d * r, y + r * (.61 - d * .1), z + sin(a + e) * d * r])); } }
};
const bread = (b, q, R) => {
  oak(b, 0x7d5c3c); for (const x of [-.94, .4]) cut(b, x, .034, [[.02, 0], [.2, 0], [.46, .62], [.12, 1.72], [.02, 1.72]]);
  const S = [[1.36, .08, .3], [1.02, .12, .34], [.68, .2, .42]]; S.forEach(([y, z0, z1], k) => {
    const m = q ? 4 : 1, g = (z1 - z0) / m; for (let i = 0; i < m; i++) { const t = (i + .5) / m, Y = y - t * .09 - .012, Z = lerp(z0, z1, t); wood(b, R, 0x8f6d48); plank(b, [-.92, Y, Z], [.38, Y, Z], g * .94, .02, [0, 1, .09 / (z1 - z0)]); }
    oak(b, 0x7d5c3c); b.box(-.92, y - .11, z1, .38, y - .05, z1 + .018, 'lr'); if (!q) { crust(b, 0xb0702f); b.box(-.88, y - .06, z0 + .02, .34, y + .07, z1 - .02, 'b'); return; }
    const z = lerp(z0, z1, .55), Y = y - .055; if (k === 0) for (let i = 0; i < 4; i++) loaf(b, -.75 + i * .32, Y, z, .12 * (i % 2 ? 1 : -1), .29, .15, .11, [0xb06a2c, 0xa05c24, 0xba7a3a, 0x8a4c1e][i], q);
    if (k === 1) for (let i = 0; i < 5; i++) { const x = -.79 + i * .26, j = b.n; crust(b, [0xa8682e, 0x8f5424, 0xb4783a][i % 3]); turn(b, q > 1 ? [[.09, 0], [.115, .035], [.1, .08], [.055, .105], [0, .112]] : [[.1, 0], [.1, .07], [0, .11]], q > 1 ? 16 : 7, x, Y, z); if (q > 1) { wash(b, j, (X, V, Z) => { const u = X - x, w = Z - z; return V > Y + .05 && (abs(u) < .013 || abs(w) < .013) ? [0xf0dcb0, .9] : [0xf4ead4, clamp((V - Y) * 7 - .3) * .5]; }); mellow(b, j); } }
    if (k === 2) heap(b, R, -.9, .36, z0 + .03, z1 - .01, y - .1, 'bun', q, 24);
  });
  // the table in front with a cloth, pies, the one with a slice missing is for tasting
  put(b, -.27, 0, 0, 0, 1, () => table(b, R, 1.3, .5, .92, .6, q)); if (!q) { b.s(0xe8e2d2, .9); b.box(-.94, .4, .48, .4, .61, .94, 'b'); return; }
  const hem = (u, v) => { const e = v < .5 ? 0 : (v - .5) * 2; return [lerp(-.93, .39, u), .607 - e * (.17 + .035 * abs(sin(u * 22))), v < .5 ? lerp(.5, .93, v * 2) : .935 + .012 * sin(u * 37) * e]; };
  b.s(0xece6d8, .92, 0, M.canvas); skin(b, q > 1 ? 44 : 11, 4, (u, v) => hem(u, 1 - v)); b.s(0xa83a34, .9); if (q > 1) skin(b, 44, 1, (u, v) => { const p = hem(u, .93 - v * .09); return [p[0], p[1], p[2] + .003]; });
  for (const [x, z, r] of [[-.72, .7, .13], [-.4, .72, .12], [-.1, .69, .13], [.2, .73, .115]]) pie(b, R, x, .608, z, r, q);
  basket(b, .72, 0, .36, .2, .5, q, 0xb08a52, .78); const n = q > 1 ? 11 : 5; for (let i = 0; i < n; i++) { const a = i * 2.4, k = .13 * sqrt((i + .5) / n), x = .72 + cos(a) * k, z = .36 + sin(a) * k, X = x + cos(a) * .1, Z = z + sin(a) * .06, h = .92 + R() * .22, j = b.n; crust(b, vary(0xb87634, R, .1)); tube(b, (q > 1 ? [0, .25, .5, .75, .92, 1] : [0, 1]).map(t => [lerp(x, X, t), .2 + (h - .2) * t, lerp(z, Z, t)]), t => .03 * (t > .95 ? .35 : t > .8 ? .8 : 1), q > 1 ? 9 : 5); if (q > 1) { wash(b, j, (u, v) => abs(((v * 8 + (u - x) * 9 + 9) % 1) - .5) < .13 ? [0xf0dcb0, .85] : null); mellow(b, j); } }
  sack(b, R, .74, 0, .82, .16, .4, q, 0xd8ccb0, 1); if (q > 1) { b.s(0xf4f0e6, .98); turn(b, [[.15, 0], [.07, .03], [0, .04]], 14, .74, .345, .82); chalk(b, .74, 1.02, .04, .42, .3, ['STILL', 'WARM'], q, 0, .02); }
};

// ---- wool and cloth: coats on a rail, bolts on a shelf, a hat stand
const COATS = [0x3a4452, 0x5e3034, 0x4f5644, 0x8f7444, 0x5c5b5c, 0x6e4e3e, 0x43555a, 0x877f6c];
export const coat = (b, R, x, y, z, a, c, q, h = .92) => put(b, x, y, z, a, 1, () => {
  const i = b.n, e = R() * 6; wool(b, c); const m = q > 1 ? 6 : 3; skin(b, q > 1 ? 13 : 6, m, (u, v) => { const g = -u * T, j = round(v * m), w = j === m ? .3 : lerp(1.06, .92, v), f = 1 + .14 * (1 - v) * sin(g * 5 + e), Z = sin(g) * .215 * w * f; return [cos(g) * .062 * f * (j === m ? .5 : 1), -h * (1 - v) * (j === m - 1 ? .5 : 1) - abs(Z) * (j > m - 2 ? .32 : 0), Z]; });
  for (const s of [1, -1]) tube(b, [[0, -.09, s * .17], [.004, -.3, s * .222], [.012, -.57, s * .214]], .04, q > 1 ? 7 : 4); mellow(b, i); if (q < 2) return;
  b.s(vary(c, R, .2), .85); for (const s of [1, -1]) b.quad([s * .008, -.06, .11], [s * .045, -.13, .16], [s * .03, -.26, .212], [0, -.34, .222]); brass(b); for (let k = 0; k < 3; k++) b.box(.012, -.4 - k * .14, .2, .03, -.382 - k * .14, .228, 'k');
  oak(b, 0x9a7a50); tube(b, curve([[0, -.085, -.17], [0, -.03, 0], [0, -.085, .17]], 2), .009, 4); iron(b); tube(b, curve([[0, -.03, 0], [0, .03, 0], [0, .05, .022], [0, .028, .04]], 2), .0035, 3);
});
export const hat = (b, x, y, z, s, c, band, q, kind = 0) => { const i = b.n; wool(b, c); turn(b, kind ? [[.09, 0], [.105, .02], [.108, .05], [.08, .085], [.03, .1], [0, .102]] : [[.02, .004], [.15, -.006], [.16, .008], [.1, .012], [.088, .03], [.084, .1], [.06, .118], [.02, .108], [0, .106]], q > 1 ? 16 : 6, x, y, z, s); mellow(b, i); if (q > 1 && !kind) { b.s(band, .7); turn(b, [[.0905, .016], [.0875, .04]], 20, x, y, z, s); } if (kind) { wool(b, band); turn(b, [[.0, -.012], [.02, 0], [.022, .018], [0, .032]], 9, x, y + .1 * s, z, s); } };
const bolt = (b, R, x0, x1, y, z, r, c, q) => { b.s(c, .9, 0, M.canvas); b.cyl([x0, y, z], [x1, y, z], r, r, side(q, 14), 0); if (q > 1) for (const [x, s] of [[x0, -1], [x1, 1]]) { for (let k = 0; k < 3; k++) { b.s(vary(k % 2 ? c : 0xe0d6c0, R, .08), .95); b.cyl([x + s * k * .0012, y, z], [x + s * (k * .0012 + .001), y, z], r * (1 - k * .3), r * (1 - k * .3), 14, 2); } } };
const cloths = (b, q, R) => {
  // the rail
  iron(b); for (const x of [-.93, .22]) { b.cyl([x, 0, .36], [x, 1.62, .36], .014, .014, side(q, 8), 2); b.bar([x, .03, .1], [x, .03, .64], .03); } b.cyl([-.97, 1.6, .36], [.26, 1.6, .36], .013, .013, side(q, 8), 3); brass(b); if (q > 1) for (const x of [-.98, .27]) turn(b, [[0, -.02], [.022, 0], [0, .02]], 10, x, 1.6, .36);
  if (!q) { for (let i = 0; i < 4; i++) { b.s(COATS[i], .95); b.box(-.88 + i * .27, .64, .16, -.66 + i * .27, 1.54, .56); } } else COATS.forEach((c, i) => coat(b, R, -.84 + i * .135, 1.57, .36, (R() - .5) * .24, c, q, .86 + R() * .14));
  // bolts of cloth on a sloping shelf, one of them unrolled a little
  oak(b, 0x84684a); for (const x of [.34, .97]) cut(b, x, .03, [[.03, 0], [.6, 0], [.6, .28], [.24, 1.02], [.03, 1.02]]);
  const C = [0x7c353b, 0x3f5e66, 0xb8954c, 0x5a6246, 0xd3c9b4, 0xa4644a, 0x454966, 0x8f889f]; for (let i = 0; i < (q ? 8 : 3); i++) { const t = q ? i / 7 : i / 2, y = lerp(.36, .98, t), z = lerp(.5, .22, t), r = q ? .062 : .11; oak(b, 0x84684a); if (i % 2 === 0 || !q) b.box(.35, y - r - .03, z - .09, .96, y - r - .012, z + .07, 'lr'); bolt(b, R, .37 + R() * .03, .94, y, z, r, C[i], q); }
  if (!q) return; b.s(C[2], .92, 0, M.canvas); drape(b, 6, 5, (u, v) => [lerp(.5, .86, u) + .02 * (1 - v) * sin(u * 9), lerp(.05, .43, v) + (v < .1 ? .012 * sin(u * 14) : 0), .56 + .09 * (1 - v) * (1 - v) + .012 * sin(u * 12) * (1 - v)]);
  // hats on top, a basket of wool below the coats
  oak(b, 0x6f5338); b.box(-.99, 1.66, .2, .29, 1.685, .5); [[-.82, 0x3a3432, 0x8a2f38, 0], [-.5, 0x7a6a4c, 0x2f3f56, 0], [-.2, 0xa83a34, 0xf0e8d8, 1], [.08, 0x3f5a6a, 0xe0b040, 1]].forEach(([x, c, d, k]) => hat(b, x, 1.685, .35, 1, c, d, q, k));
  basket(b, -.62, 0, .74, .19, .2, q, 0xb08a52, .85); for (let i = 0; i < (q > 1 ? 9 : 4); i++) { const a = i * 2.4, k = .13 * sqrt(i / 9), x = -.62 + cos(a) * k, z = .74 + sin(a) * k, j = b.n; wool(b, C[i % 8]); turn(b, [[.045, .02], [.062, .06], [.045, .1], [0, .12]], q > 1 ? 9 : 6, x, .13 + (i < 3 ? .05 : 0), z); mellow(b, j); }
  if (q > 1) { chalk(b, .66, 1.03, .1, .5, .26, ['NO BUTTON', 'TOO SMALL'], q, 0, .12); b.s(0xc8a03a, .8); for (const s of [-.03, .03]) b.bar([-.62 + s, .22, .74 + s], [-.52 - s * 3, .42, .7], .006); }
};

for (const [name, f, seed] of [['books', books, 11], ['flowers', flowers, 23], ['greens', greens, 31], ['cloth', cloths, 41], ['bread', bread, 53]]) street(name, [24, 74, 210], (b, q) => f(b, q, rng(seed)));
