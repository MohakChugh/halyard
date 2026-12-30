// The Weathercock Carousel: when a weather vane is too old for its roof it does not go to the scrap dealer, it goes round. Ten of them turn on a compass
// of stone in the middle of the square, beaten from copper, green where the rain got at them and gold where children sit.
import {
  add, brass, cloth, cob, curve, disc, flags, frame, glass, glow, green, hang, iron, lantern, large, M, mellow, mix, oak, paint, pane, pipe, plank, ring, rng, round3, run, shape, skin, slab, T, text, tube
} from './carillon_kit.js';
import { cushion, jar, mug, put } from './carillon_bits.js';
import { child, KIDS } from './carillon_folk.js';
import { blob } from './valdorne_blob.js';
import { blend, noise } from './valdorne_fine.js';
import { smooth } from '../../core/util.js';
const { sin, cos, PI, hypot, max, min, abs, round, floor, sqrt, atan2 } = Math;
const X = 183.8, Z = 340.2, Y = .16, FLOOR = .46, RIDE = 6.6, UP = 1.06, N = 10, BACK = .235;

// ---- the animals: outlines, z forward, y up, in centimetres, closed and smooth
const VANES = {
  cock: '96 60 82 54 76 44 70 34 74 22 72 4 58 -14 30 -28 2 -32 -26 -24 -48 -6 -66 -2 -96 -10 -106 2 -88 12 -112 24 -116 40 -92 38 -108 60 -102 76 -82 62 -86 88 -74 98 -60 76 -48 50 -30 30 -4 23 '
    + '22 26 38 38 46 58 48 76 42 88 54 86 56 98 66 88 74 98 78 84 88 82 86 70',
  hare: '104 40 96 27 80 20 70 6 84 -14 108 -28 114 -40 98 -44 76 -32 54 -18 26 -14 -8 -12 -34 -20 -60 -36 -90 -50 -120 -56 -122 -45 -98 -35 -80 -20 -84 -2 -92 8 -106 16 -104 30 -88 30 -64 34 -36 32 '
    + '-4 23 24 26 44 36 38 50 16 66 -4 82 -8 96 8 96 30 82 52 66 66 58 82 58 96 50',
  whale: '110 6 106 -14 88 -30 56 -38 16 -40 -24 -34 -54 -18 -76 4 -90 30 -108 42 -126 52 -130 68 -112 70 -94 62 -84 76 -68 86 -58 76 -64 60 -74 48 -68 30 -50 20 -26 20 0 24 32 33 66 38 94 30',
  swan: '110 84 96 80 84 76 80 62 86 44 84 22 72 -4 46 -22 10 -31 -30 -28 -66 -12 -92 10 -114 26 -102 32 -112 46 -96 48 -98 62 -80 60 -62 50 -46 36 -24 26 2 23 28 24 48 34 58 52 56 74 60 92 74 102 88 100 96 92',
  snail: '100 42 106 26 98 8 80 -14 56 -28 20 -34 -30 -36 -80 -38 -122 -40 -126 -34 -96 -26 -84 -12 -86 10 -80 34 -62 53 -40 58 -20 50 -6 34 4 23 22 14 36 2 52 2 62 18 70 34 84 44',
  fish: '116 4 98 -8 72 -18 40 -25 22 -28 14 -44 -4 -50 -12 -42 -8 -28 -36 -22 -64 -10 -88 -18 -110 -34 -122 -30 -112 -10 -106 4 -114 20 -124 38 -112 42 -90 26 -66 12 -48 18 -50 36 -40 46 -26 38 -16 26 '
    + '6 24 40 25 74 21 100 14',
  cat: '104 42 98 28 82 20 72 4 74 -20 82 -44 74 -52 60 -48 56 -26 46 -10 18 -10 -20 -10 -42 -10 -52 -26 -48 -48 -60 -54 -72 -46 -74 -20 -78 4 -84 22 -102 38 -110 62 -100 88 -82 100 -70 90 -80 80 '
    + '-90 66 -84 48 -66 36 -40 28 -6 23 24 26 46 36 56 52 58 74 68 66 80 64 90 76 94 58',
  fox: '116 24 98 14 80 8 68 -8 70 -28 78 -44 66 -50 54 -36 46 -18 18 -14 -18 -14 -40 -20 -52 -36 -52 -50 -66 -52 -72 -34 -68 -12 -78 -8 -104 -18 -130 -8 -144 12 -136 30 -112 34 -84 28 -58 32 -30 28 '
    + '0 23 30 26 50 36 60 50 62 70 74 60 84 50 96 40',
  pig: '102 20 104 6 90 -4 72 -14 66 -30 66 -48 52 -52 44 -38 22 -34 -8 -36 -34 -32 -42 -48 -56 -50 -62 -34 -72 -14 -82 6 -80 24 -62 32 -34 30 -4 23 26 26 48 34 58 48 64 62 74 50 82 38 92 28',
  drake: '110 50 100 40 84 38 74 26 72 6 72 -18 76 -40 60 -48 50 -34 44 -16 14 -24 -18 -24 -38 -18 -46 -36 -58 -48 -68 -36 -68 -12 -92 -14 -120 -2 -136 20 -138 44 -122 44 -118 28 -104 14 -82 14 -58 24 '
    + '-30 28 0 23 26 27 44 40 50 60 54 80 66 72 80 72 98 64' };
const KINDS = Object.keys(VANES);
const loop = (s, k) => {
  const v = s.split(' ').map(Number), P = [], o = [];
  for (let i = 0; i < v.length; i += 2) P.push([v[i] / 100, v[i + 1] / 100]);
  const n = P.length;
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [P[(i + n - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]];
    for (let j = 0; j < k; j++) { const t = j / k; o.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); }
  }
  return o;
};
// how far outside the outline a point lies (inside: below nothing)
const outside = P => (z, y) => {
  let m = 1e9, inn = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, ay] = P[j], [bx, by] = P[i], dx = bx - ax, dy = by - ay, t = min(1, max(0, ((z - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    m = min(m, (z - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2);
    if (by > y !== ay > y && z < (ax - bx) * (y - by) / (ay - by) + bx) inn = !inn;
  }
  return inn ? -sqrt(m) : sqrt(m);
};
const GOLD = 0xc99a3e, gold = b => brass(b, GOLD, .26), ink = b => b.s(0x15120f, .25), enamel = (b, c) => b.s(c, .22, .1);
// thick shiny paint on smooth boards; a small bulb; a carved curl, thick at its heart
const lacquer = (b, c, o) => b.scan('paintedMetal', c, { own: true, wear: .12, size: .8, rough: .26, ...o }), bulb = (b, [x, y, z], r, n = 8) => b.lathe([[0, y - r], [r * .71, y - r * .71], [r, y], [r * .71, y + r * .71], [0, y + r]], n, x, z);
const curl = (b, at, u, v, s, k, R, h) => tube(b, Array.from({ length: 19 }, (_, j) => { const t = j / 18, a = .5 + t * 7.6, r = R * (.1 + .9 * t); return at(u + s * cos(a) * r, v + k * sin(a) * r, h); }), t => .024 * (1 - .8 * t) * (R / .15), 5);
// one vane: two beaten sheets, blown up like a cushion and soldered along the edge, and on it what makes it a cock or a hare
const vane = name => (b, q) => {
  const P = loop(VANES[name], q ? 3 : 1), raw = outside(P), memo = new Map(), W = .185, D = .25;
  const d = (z, y) => { const k = round(z * 2000) * 8192 + round(y * 2000); let v = memo.get(k); if (v === undefined) memo.set(k, v = raw(z, y)); return v; };
  const g = (z, y) => { const s = min(1, max(0, -raw(z, y)) / D); return W * sqrt(1 - (1 - s) ** 2) + .012; }, gm = (z, y) => { const s = min(1, max(0, -d(z, y)) / D); return W * sqrt(1 - (1 - s) ** 2) + .012; };
  const zs = P.map(p => p[0]), ys = P.map(p => p[1]), cell = q ? .046 : .14;
  // green where the rain stands, brown copper where it runs off, gold where knees and hands have been
  const pen = (x, y, z) => {
    const n = noise(x * 5 + 3, y * 4.2, z * 3.6) * .68 + noise(x * 13, y * 12 + 7, z * 11) * .32, wet = smooth(.36, .6, n + .16 * (abs(x) < .1 ? 1 : 0) - .1 * y), sat = smooth(1.05, .55, hypot(z / .5, (y - .2) / .3) + (n - .5) * .9), nose = smooth(.72, .98, z + (n - .5) * .5) * .7;
    const c = PART[name]?.(z, y) ?? blend(blend(blend(0x8c5c36, 0x6e4a30, n), blend(0x5f9683, 0x9cc6b2, noise(x * 8, y * 7, z * 7 + 4)), wet), 0xd6a551, max(sat, nose) * .92);
    b.scan('verdigris', c, { own: true, moss: 0, wear: .3, size: .6, metal: .5, rough: .42 });
  }, i0 = b.n;
  blob(b, (x, y, z) => { const e = d(z, y), a = abs(x); return e > 0 ? hypot(e, max(0, a - .012)) : max(e, (a - gm(z, y)) * .62); },
    [-W - .07, min(...ys) - .06, min(...zs) - .06], [W + .07, max(...ys) + .06, max(...zs) + .06], cell, { pen, L: 2.6 }); mellow(b, i0);
  if (!q) return;
  gold(b); tube(b, [...P, P[0]].map(([z, y]) => [0, y, z]), .013, 5);
  for (const s of [1, -1]) {
    const at = (z, y, h = .004) => [s * (g(z, y) + h), y, z];
    const line = (pts, r = .008, k = 3) => tube(b, curve(pts.map(([z, y]) => [z, y, 0]), k).map(([z, y]) => at(z, y)), r, 4);
    const eye = (z, y, r = .03) => { gold(b); b.cyl(at(z, y, -.02), at(z, y, .008), r * 1.5, r * 1.4, 12, 2); ink(b); const [a, c, e] = at(z, y, .002); b.lathe([[0, c - r], [r * .8, c - r * .6], [r, c], [r * .8, c + r * .6], [0, c + r]], 9, a, e); };
    MORE[name](b, { s, at, line, eye });
  }
};
// parts of a skin that are painted
const PART = {
  cock: (z, y) => z > .84 ? 0xc98d2c : z > .38 && y > .74 ? 0xa3352a : undefined,
  swan: (z, y) => z > .9 ? 0xc26a2a : y < .5 && z < -.86 ? 0xdcd6c6 : undefined,
  fox: z => z < -1.14 ? 0xdcd4c0 : z > 1.08 ? 0x241d18 : undefined,
  pig: z => z > .93 ? 0xc48478 : undefined,
  cat: z => z > .99 ? 0xb06c60 : undefined,
  snail: (z, y) => { const d = hypot(z + .4, y - .1); return d < .44 ? blend(0xc08c44, 0x7a4c2c, .5 + .5 * sin(d * 28)) : undefined; } };
// a feather or a scale: an arc with a rib
const arcs = (line, rows) => { for (const [z, y, r, a0, a1, n = 5] of rows) line(Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (n - 1); return [z + cos(a) * r, y + sin(a) * r]; }), .007, 1); };
const wing = (b, s, o, pts, c) => { // a plate of its own that stands off the body, with ribs
  const n = pts.length; enamel(b, c); for (const f of [1, -1]) for (let i = 1; i < n - 1; i++) { const q = [pts[0], pts[i], pts[i + 1]].map(p => [s * (o + p[2]), p[1], p[0]]); f * s > 0 ? b.tri(q[0], q[2], q[1]) : b.tri(q[0], q[1], q[2]); }
  gold(b); for (let i = 1; i < n; i++) b.bar([s * o, pts[0][1], pts[0][0]], [s * (o + pts[i][2]), pts[i][1], pts[i][0]], .012); for (let i = 2; i < n; i++) b.bar([s * (o + pts[i - 1][2]), pts[i - 1][1], pts[i - 1][0]], [s * (o + pts[i][2]), pts[i][1], pts[i][0]], .012);
};
const MORE = {
  cock(b, { line, eye, at }) { eye(.7, .72); gold(b); for (let i = 0; i < 4; i++) line([[.34 - i * .02, .06 - i * .075], [.0 - i * .05, -.02 - i * .06], [-.34 - i * .03, .12 - i * .05]], .009); line([[-.44, .3], [-.62, .56], [-.76, .9]]); line([[-.46, .2], [-.8, .44], [-1.02, .68]]); line([[-.48, .1], [-.86, .2], [-1.1, .33]]); line([[-.5, .02], [-.8, .02], [-1.0, -.03]]); for (let i = 0; i < 4; i++) line([[.44 + i * .07, .42 - i * .03], [.5 + i * .06, .24 - i * .02]]); enamel(b, 0xb5342a); const p = at(.74, .4, -.03); b.lathe([[0, p[1] - .13], [.04, p[1] - .08], [.03, p[1]], [0, p[1] + .03]], 8, p[0], p[2]); },
  hare(b, { s, line, eye }) { eye(.8, .46); gold(b); line([[.6, .3], [.52, .12], [.62, -.04]]); line([[-.5, .28], [-.72, .1], [-.66, -.14], [-.5, -.26]]); line([[.16, .75], [.36, .6], [.54, .5]]); for (let i = 0; i < 4; i++) line([[.3 - i * .19, .1 - i * .01], [.22 - i * .19, .03 - i * .01]]); ink(b); for (const k of [0, 1, 2]) b.bar([s * .06, .36 - k * .02, .96], [s * .26, .4 - k * .06, .98], .004); },
  whale(b, { s, line, eye }) { eye(.68, .04, .024); gold(b); line([[1.02, -.08], [.8, -.13], [.6, -.07]], .01); for (let i = 0; i < 5; i++) line([[.72 - i * .2, -.2], [.66 - i * .22, -.3]]); if (s > 0) for (const k of [-1, 0, 1]) { gold(b); tube(b, curve([[0, .34, .78], [k * .04, .56, .78 + k * .03], [k * .12, .66, .78 + k * .12], [k * .2, .58, .78 + k * .22], [k * .19, .53, .78 + k * .17]], 4), t => .02 * (1 - t * .5), 6); } wing(b, s, .15, [[.42, -.16, 0], [.3, -.3, .1], [.08, -.4, .24], [.12, -.24, .12], [.24, -.12, .02]], 0x6f9f92); },
  swan(b, { line, eye }) { eye(.8, .92, .02); gold(b); for (let i = 0; i < 5; i++) line([[.36 - i * .05, .1 - i * .06], [-.1 - i * .06, .06 - i * .05], [-.62 - i * .05, .36 - i * .07]], .009); arcs(line, [[.3, -.06, .09, 2, 4.4], [.1, -.1, .09, 2, 4.4], [-.1, -.12, .09, 2, 4.4]]); },
  snail(b, { s, line }) { gold(b); line(Array.from({ length: 34 }, (_, i) => { const a = i * .5 + 1.2, r = .035 + i * .0115; return [-.4 + cos(a) * r, .1 + sin(a) * r]; }), .013, 1); line([[.9, .12], [.8, .02], [.64, -.08]]); if (s > 0) for (const k of [1, -1]) { tube(b, curve([[k * .05, .4, .86], [k * .09, .58, .94], [k * .12, .72, 1.06]], 4), .015, 6); gold(b); b.lathe([[0, .69], [.034, .71], [.034, .75], [0, .77]], 9, k * .12, 1.06); } },
  fish(b, { line, eye, s }) { eye(.82, .07, .034); gold(b); line([[.64, .2], [.55, .02], [.62, -.16]], .012); for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) arcs(line, [[.36 - i * .2 + (k & 1) * .1, .1 - k * .11, .085, 2.1, 4.2]]); line([[-.82, .08], [-1.02, .3]]); line([[-.82, -.02], [-1.04, -.22]]); wing(b, s, .15, [[.46, -.06, 0], [.34, -.2, .12], [.16, -.26, .16], [.2, -.1, .08]], 0xc9843a); },
  cat(b, { s, line, eye }) { eye(.84, .48, .03); gold(b); for (let i = 0; i < 4; i++) line([[-.2 - i * .13, .26 + i * .01], [-.22 - i * .13, .1]], .012); for (let i = 0; i < 3; i++) line([[-.86 - i * .07, .5 + i * .15], [-1.02 - i * .02, .44 + i * .17]], .012); line([[.56, .1], [.62, -.1], [.68, -.3]]); ink(b); for (const k of [0, 1, 2]) b.bar([s * .07, .37 - k * .02, .98], [s * .3, .42 - k * .07, .96], .004); },
  fox(b, { line, eye }) { eye(.86, .34, .024); gold(b); line([[-.7, .14], [-.94, .06], [-1.2, .1]], .01); line([[-.72, .2], [-.96, .16], [-1.2, .2]], .01); line([[.78, .16], [.66, .02], [.6, -.16]]); line([[-.4, .2], [-.56, .02], [-.58, -.2]]); line([[1.02, .19], [.9, .2]]); },
  pig(b, { s, line, eye }) { eye(.76, .26, .022); gold(b); line([[.6, .48], [.68, .34], [.74, .42]]); line([[.62, .1], [.54, -.06], [.58, -.26]]); if (s > 0) tube(b, Array.from({ length: 22 }, (_, i) => { const a = i * .62; return [sin(a) * .05, .16 + cos(a) * .05 + i * .004, -.8 - i * .0085]; }), .012, 5); wing(b, s, .17, [[.3, .08, 0], [.22, .34, .12], [.02, .5, .24], [-.16, .52, .3], [-.12, .36, .22], [-.24, .32, .24], [-.16, .18, .15], [-.2, .1, .1]], 0xe9e6da); },
  drake(b, { s, line, eye }) { eye(.84, .58, .026); gold(b); line([[1.04, .47], [.92, .46]]); line([[.58, .3], [.62, .1], [.58, -.1]]); for (let i = 0; i < 5; i++) line([[.44 - i * .16, -.06], [.36 - i * .16, -.14]]); if (s > 0) { for (const [z, y] of [[.42, .42], [.36, .34], [-.36, .3], [-.52, .27], [-.68, .22], [-.84, .16]]) { enamel(b, 0xb5342a); b.tri([0, y, z + .06], [0, y + .13, z - .05], [0, y - .01, z - .07]); b.tri([0, y, z + .06], [0, y - .01, z - .07], [0, y + .13, z - .05]); } enamel(b, 0xb5342a); for (const f of [1, -1]) b.tri([0, .4, -1.24 + f * .001], [0, .5 + (f < 0 ? .16 : 0), -1.3], [0, .5 + (f > 0 ? .16 : 0), -1.3]); } wing(b, s, .16, [[.3, .06, 0], [.34, .44, .16], [.12, .62, .34], [-.12, .6, .44], [-.08, .4, .32], [-.26, .36, .36], [-.16, .2, .2], [-.3, .12, .14]], 0x8f3a2e); } };
KINDS.forEach(k => shape('cr_v_' + k, vane(k))); KIDS.forEach((o, k) => shape('cr_kid' + k, child(o))); const SEATS = [1, 4, 6, 8]; // these four have somebody on them

// what every one of them hangs on: a twisted pole, the arrow it stood on up on its roof, and a saddle in the colour of the instance
shape('cr_vanepole', (b, q) => {
  const z = .3, y0 = -.95, y1 = 3.25, n = q ? 60 : 1;
  gold(b); q ? tube(b, Array.from({ length: n + 1 }, (_, i) => [0, y0 + (y1 - y0) * i / n, z]), (t, a) => .021 + .005 * cos(a * 3 + t * 90), 9) : b.cyl([0, y0, z], [0, y1, z], .024, .024, 5, 0);
  green(b, 0xffffff, { moss: 0 }); b.cyl([0, -.62, -1.0], [0, -.62, 1.02], .02, .02, q ? 8 : 4, 0);
  if (q) { gold(b); for (const f of [1, -1]) { for (const s of [1, -1]) b.tri([f * .008, -.62, 1.3], [f * .008, -.62 + s * f * .11, .98], [f * .008, -.62 - s * f * .0, 1.04]); }
    b.box(-.012, -.74, .96, .012, -.5, 1.02); for (let i = 0; i < 4; i++) for (const s of [1, -1]) plank(b, [0, -.62, -.78 - i * .07], [0, -.62 + s * .12, -.88 - i * .07], .012, .05, [1, 0, 0]);
    b.lathe([[.024, -.7], [.06, -.66], [.06, -.58], [.024, -.54]], 12, 0, z); }
  const m = q ? 14 : 4, half = (r, e, z0, z1) => skin(b, m, 1, (u, v) => { const a = (u - .5) * -3.5; return [sin(a) * r, .0 + cos(a) * e + .012, z1 + (z0 - z1) * v]; });
  b.s(0xffffff, .62, 0, 0, 1); half(.226, .262, -.25, .25);
  if (!q) return;
  gold(b); for (const e of [-.25, .25]) tube(b, Array.from({ length: 15 }, (_, i) => { const a = (i / 14 - .5) * 3.5; return [sin(a) * .228, cos(a) * .264 + .012, e]; }), .011, 5);
  b.s(0xffffff, .45, 0, 0, 1); skin(b, 12, 8, (u, v) => { const x = (.5 - u) * .4, w = (v - .5) * .44, e = 1 - (abs(u - .5) * 2) ** 4, f = 1 - (abs(v - .5) * 2) ** 6; return [x, .268 + .05 * e * f - x * x * .6 + .035 * (abs(v - .5) * 2) ** 3, w]; });
  for (const s of [1, -1]) { b.s(0x4a3122, .7); plank(b, [s * .228, .02, .02], [s * .25, -.34, .05], .032, .008, [1, 0, 0]); gold(b); ring(b, [s * .25, -.4, .05], [1, 0, .1], .06, .009, 12, 5); for (let i = 0; i < 9; i++) { gold(b); b.lathe([[0, -.045], [.013, -.03], [.006, 0]], 5, s * .232, -.22 + i * .055); } }
});

// ---- a word on the weather, painted on a board: at(u, v, h)
const SIGNS = [
  (b, at, d) => { enamel(b, 0xe8b23c); d(0, 0, .13); for (let i = 0; i < 12; i++) { const a = i / 12 * T; b.bar(at(cos(a) * .17, sin(a) * .17, .008), at(cos(a) * (i & 1 ? .24 : .29), sin(a) * (i & 1 ? .24 : .29), .008), .03, .01); } },
  (b, at, d) => { enamel(b, 0xe9e6da); d(-.12, .02, .1); d(.02, .07, .13); d(.15, .0, .09); b.bar(at(-.2, -.05, .006), at(.22, -.05, .006), .07, .012); enamel(b, 0x7fb4cc); for (let i = 0; i < 4; i++) b.bar(at(-.14 + i * .1, -.13, .008), at(-.18 + i * .1, -.24, .008), .022, .01); },
  (b, at) => { enamel(b, 0xe9e6da); for (let i = 0; i < 6; i++) { const a = i / 6 * T, c = cos(a), s = sin(a); b.bar(at(0, 0, .008), at(c * .25, s * .25, .008), .024, .01); for (const k of [1, -1]) b.bar(at(c * .16, s * .16, .01), at(c * .22 - s * k * .07, s * .22 + c * k * .07, .01), .018, .008); } },
  (b, at) => { enamel(b, 0xe8d28a); for (let i = 0; i < 14; i++) { const a = 1 + i / 14 * 4.3, e = 1 + (i + 1) / 14 * 4.3, w = .02 + .07 * sin((i + .5) / 14 * PI); b.bar(at(cos(a) * .18, sin(a) * .18, .008), at(cos(e) * .18, sin(e) * .18, .008), w, .01); } for (const [u, v] of [[.12, .14], [.2, -.02], [.1, -.14]]) for (let k = 0; k < 2; k++) { const a = k * PI / 2 + .4; b.bar(at(u - cos(a) * .035, v - sin(a) * .035, .009), at(u + cos(a) * .035, v + sin(a) * .035, .009), .012, .008); } },
  (b, at) => { [0xc9452f, 0xe0a03a, 0x5f9a5a, 0x4f86ac].forEach((c, k) => { enamel(b, c); for (let i = 0; i < 12; i++) { const a = i / 12 * PI, e = (i + 1) / 12 * PI, r = .3 - k * .045; b.bar(at(cos(a) * r, sin(a) * r - .12, .008), at(cos(e) * r, sin(e) * r - .12, .008), .044, .01); } }); },
  (b, at) => { enamel(b, 0xd5e2e4); for (const [v, L, r] of [[.1, .22, .08], [0, .3, .06], [-.1, .18, .07]]) { const P = [[-.3, v], [L - .14, v], ...Array.from({ length: 8 }, (_, i) => [L - .14 + sin(i * .62) * r, v + (1 - cos(i * .62)) * r * (v < 0 ? -1 : 1)])]; for (let i = 1; i < P.length; i++) b.bar(at(...P[i - 1], .008), at(...P[i], .008), .024, .01); } },
  (b, at, d) => { enamel(b, 0x9fb0b6); for (let k = 0; k < 4; k++) b.bar(at(-.26 + (k & 1) * .08, .13 - k * .085, .008), at(.18 + (k & 1) * .08, .13 - k * .085, .008), .034, .01); enamel(b, 0xe8d28a); d(.0, .0, .06); },
  (b, at, d) => { enamel(b, 0xe9e6da); d(-.1, .08, .1); d(.06, .1, .12); b.bar(at(-.18, .02, .006), at(.18, .02, .006), .06, .012); enamel(b, 0xe8b23c); for (const [a, c] of [[[.04, .0], [-.06, -.12]], [[-.06, -.12], [.05, -.12]], [[.05, -.12], [-.05, -.27]]]) b.bar(at(...a, .01), at(...c, .01), .03, .01); }];

// ---- what turns: floor, drum with mirrors, roof with boards and bulbs, clouds to sit on
const EDGE = 8.3, EAVE = 8.75, H = 4.35;
const LOW = .56, roofR = y => { const t = (y - H - LOW) / (2.95 - LOW); return EAVE + .02 - (EAVE - 1.18) * (1 - max(0, 1 - t) ** 1.7); };
shape('cr_merry', (b, q) => {
  const at = (r, a, y) => [cos(a) * r, y, sin(a) * r], S = q ? 16 : 12, sec = T / S, R = rng(77);
  // floor: boards across every sector, strips of brass between them
  for (let i = 0; i < S; i++) { const a = i * sec, e = a + sec; paint(b, i & 1 ? 0xa57f58 : 0xb48d63, { seed: i, wear: 1 }); const P = [at(2, a, FLOOR), at(2, e, FLOOR), at(EDGE, e, FLOOR), at(EDGE, a, FLOOR)]; q ? run(b, [P[1], P[0], P[3], P[2]].reverse(), 4) : b.quad(P[0], P[1], P[2], P[3]); if (q) { gold(b); plank(b, at(2.2, a, FLOOR + .004), at(EDGE, a, FLOOR + .004), .035, .008); } }
  paint(b, 0x274c5c, { wear: .4 }); round3(b, [[EDGE, .17], [EDGE, FLOOR - .03]], q ? 64 : 16); gold(b); round3(b, [[EDGE, FLOOR - .03], [EDGE + .03, FLOOR - .02], [EDGE + .03, FLOOR + .006], [EDGE - .05, FLOOR + .008]], q ? 64 : 16);
  if (q) for (let i = 0; i < 48; i++) { const a = (i + .5) / 48 * T, n = [cos(a), 0, sin(a)], t = [-sin(a), 0, cos(a)], o = [n[0] * (EDGE - .004), .305, n[2] * (EDGE - .004)]; gold(b); for (let k = 0; k < 2; k++) { const u = k * PI / 4 + (i & 1) * .3; for (const m of [0, PI / 2]) { const c = cos(u + m), s = sin(u + m); b.bar(add(add(o, t, -c * .06), [0, -s * .06, 0]), add(add(o, t, c * .06), [0, s * .06, 0]), .014, .012); } } }
  // the drum in the middle: mirrors in golden frames, and between them slim pillars; pipes above, because it hums
  const D = 12, r = 2.05, y0 = FLOOR, wall = (i, u, y, h) => { const a = (i + .5) / D * T, c = r * cos(PI / D) + h, w = 2 * r * sin(PI / D); return [cos(a) * c + sin(a) * u * w, y, sin(a) * c - cos(a) * u * w]; };
  for (let i = 0; i < D; i++) { const Q = (u0, y1, u1, y2, h) => b.quad(wall(i, u0, y1, h), wall(i, u1, y1, h), wall(i, u1, y2, h), wall(i, u0, y2, h)); lacquer(b, i & 1 ? 0x852c28 : 0x234656); Q(-.5, y0, .5, H, 0);
    if (!q) { b.s(0xc4d0d4, .08, 1); Q(-.3, 1.2, .3, 3.2, .02); continue; }
    lacquer(b, 0xeee4cc); Q(-.42, y0 + .12, .42, 1.12, .015); gold(b); for (const [u0, v0, u1, v1] of [[-.42, y0 + .12, .42, y0 + .12], [-.42, 1.12, .42, 1.12], [-.42, y0 + .12, -.42, 1.12], [.42, y0 + .12, .42, 1.12]]) b.bar(wall(i, u0, v0, .02), wall(i, u1, v1, .02), .022, .02);
    b.s(0xd3dde0, .035, 1); { const L = [[-.34, 1.3], [.34, 1.3], [.34, 2.9], ...Array.from({ length: 9 }, (_, k) => [.34 * cos((k + 1) / 10 * PI), 2.9 + .34 * sin((k + 1) / 10 * PI)]), [-.34, 2.9]], c = [0, 2.2]; for (let k = 0; k < L.length; k++) { const p = L[k], e = L[(k + 1) % L.length]; b.tri(wall(i, c[0], c[1], .022), wall(i, p[0], p[1], .022), wall(i, e[0], e[1], .022)); } gold(b); tube(b, [...L, L[0]].map(p => wall(i, p[0], p[1], .03)), .024, 5); for (let k = 0; k < L.length; k += 1) { glow(b, 0xffd9a0, .55); bulb(b, wall(i, L[k][0] * 1.13, 2.2 + (L[k][1] - 2.2) * 1.06, .036), .021); } }
    { const o = wall(i, 0, .8, .016), n = [cos((i + .5) / D * T), 0, sin((i + .5) / D * T)], t = [n[2], 0, -n[0]], pt = (u, v, h) => add(add(add(o, t, u), [0, v, 0]), n, h); SIGNS[i % 8](b, pt, (u, v, e) => b.cyl(pt(u, v, 0), pt(u, v, .008), e, e, 16, 2)); }
    { const a = i / D * T, x = cos(a) * (r + .03), z = sin(a) * (r + .03); gold(b); tube(b, Array.from({ length: 25 }, (_, k) => [x, y0 + .2 + k * .135, z]), (t, e) => .05 + .012 * cos(e * 2 + t * 40), 8); b.lathe([[.09, y0], [.09, y0 + .14], [.05, y0 + .2]], 8, x, z); b.lathe([[.05, y0 + 3.44], [.1, y0 + 3.56], [.1, y0 + 3.62]], 8, x, z); } }
  gold(b); round3(b, [[r, H - .28], [r + .14, H - .22], [r + .1, H - .1], [r + .2, H - .02], [r + .2, H + .03]], q ? 36 : 12);
  // the sky under the roof, with stars, and the arms with their cranks
  b.s(0x16264a, .8); round3(b, [[r, H + .04], [EAVE - .02, H + .22]], 16, 0, T, true);
  if (q) { for (let i = 0; i < 170; i++) { const a = R() * T, k = 2.6 + sqrt(R()) * 5.7, y = H + .04 + (k - r) / (EAVE - .1 - r) * .18 - .008, s = .02 + R() ** 3 * .06, x = cos(a) * k, z = sin(a) * k, e = R() * 3; b.s(0xe6c878, .4, .3, M.lamp, 0, .3); for (const m of [0, PI / 2]) { const c = cos(e + m) * s, d = sin(e + m) * s; b.tri([x - c, y, z - d], [x + d * .22, y, z - c * .22], [x + c, y, z + d], [0, -1, 0]); b.tri([x - c, y, z - d], [x + c, y, z + d], [x - d * .22, y, z + c * .22], [0, -1, 0]); } }
    for (let i = 0; i < N; i++) { const a = (i + .5) / N * T; paint(b, 0xb23a30, { wear: .4 }); plank(b, at(r, a, H - .06), at(EAVE - .24, a, H + .1), .12, .16); gold(b); for (const k of [.25, .5, .75]) b.cyl(at(lerpR(k), a - .012 / k, H - .02 + k * .12), at(lerpR(k), a + .012 / k, H - .02 + k * .12), .06, .06, 10, 3); const e = i / N * T; iron(b, 0x5a6064); b.cyl(at(r, e, H - .1), at(RIDE + .5, e, H - .02), .03, .03, 8, 2); b.lathe([[.0, H - .16], [.07, H - .14], [.07, H + .02], [0, H + .05]], 10, cos(e) * RIDE, sin(e) * RIDE); } }
  // the roof: sheets of copper with seams, red ones between, a crown of little bells
  { const V = q ? 12 : 4, w = T / 16, pr = Array.from({ length: V + 1 }, (_, i) => { const y = H + LOW + (i / V) ** 1.25 * (2.95 - LOW); return [roofR(y), y]; }); for (let k = 0; k < 16; k++) { const a = k * w; k & 1 ? lacquer(b, 0x9a332c, { wear: .5, rough: .4 }) : green(b, 0xffffff, { moss: 0 }); skin(b, q ? 4 : 1, V, (u, v) => { const [e, y] = pr[round(v * V)], c = (.5 - u) * w, s = e * cos(w / 2) / cos(c), t = u * 2 - 1; return [cos(a + w / 2 + c) * s, y - .012 * e * (1 - t * t) * (q ? 1 : 0), sin(a + w / 2 + c) * s]; }); if (q) { gold(b); tube(b, pr.map(([e, y]) => [cos(a) * (e + .015), y + .01, sin(a) * (e + .015)]), .022, 5); } } }
  gold(b); round3(b, [[1.24, H + 2.92], [1.32, H + 2.98], [1.24, H + 3.04]], q ? 24 : 8); paint(b, 0x274c5c); round3(b, [[1.16, H + 3.0], [1.1, H + 3.5]], q ? 24 : 8); gold(b); round3(b, [[1.1, H + 3.46], [1.26, H + 3.54], [1.22, H + 3.62], [.7, H + 3.86], [.3, H + 4.24], [.1, H + 4.7]], q ? 24 : 8);
  if (q) for (let i = 0; i < 12; i++) { const a = i / 12 * T; gold(b); b.lathe([[.075, H + 3.16], [.055, H + 3.22], [.045, H + 3.32], [0, H + 3.36]], 10, cos(a) * 1.22, sin(a) * 1.22); }
  // boards round the eaves: a mirror, a word on the weather, a mirror
  const B = 16, half = (EAVE + .06) * sin(PI / B), dep = (EAVE + .06) * cos(PI / B);
  for (let i = 0; i < B; i++) { const a = (i + .5) / B * T, n = [cos(a), 0, sin(a)], t = [n[2], 0, -n[0]], pt = (u, v, h) => [n[0] * (dep + h) + t[0] * u, H + .16 + v, n[2] * (dep + h) + t[2] * u], C = (u, v, e, h = .008) => b.cyl(pt(u, v, 0), pt(u, v, h), e, e, q ? 18 : 8, 2);
    // a wavy lower edge, front and back
    const m = q ? 16 : 2, low = u => -.34 - .1 * abs(sin(u * PI * 2)); lacquer(b, i & 1 ? 0x234e62 : 0xf0e7d0); for (const f of [1, -1]) skin(b, m, 1, (u, v) => { const k = f > 0 ? u : 1 - u; return pt((k - .5) * 2 * half, v ? .42 : low(k), f > 0 ? 0 : -.05); });
    if (!q) continue; gold(b); tube(b, Array.from({ length: 17 }, (_, k) => pt((k / 16 - .5) * 2 * half, low(k / 16), -.02)), .02, 5); plank(b, pt(-half, .42, -.02), pt(half, .42, -.02), .1, .06); b.lathe([[0, H + .16 - .5], [.06, H + .16 - .4], [.07, H + .16 + .4], [.05, H + .62], [.09, H + .68], [0, H + .8]], 10, cos(i / B * T) * (EAVE + .07), sin(i / B * T) * (EAVE + .07));
    if (i & 1) { SIGNS[(i >> 1) % 8](b, (u, v, h) => pt(u * 1.15, v * 1.15 + .02, h), (u, v, e) => C(u * 1.15, v * 1.15 + .02, e * 1.15)); } else { gold(b); { const P = Array.from({ length: 29 }, (_, j) => pt(cos(j / 28 * T) * .275, .02 + sin(j / 28 * T) * .275, .012)); tube(b, P, .032, 6); } b.s(0xd3dde0, .035, 1); C(0, .02, .262, .012); for (let k = 0; k < 14; k++) { const e = (k + .5) / 14 * T; glow(b, 0xffd9a0, .6); bulb(b, pt(cos(e) * .335, .02 + sin(e) * .335, .02), .019); }
      // on both sides of it a carved branch with three curls, painted leaves in between
      for (const s of [1, -1]) { gold(b); const stem = t => [s * (.4 + t * 1.14), .02 + .085 * sin(t * 9.42)]; tube(b, Array.from({ length: 22 }, (_, j) => pt(...stem(j / 21), .01)), t => .017 * (1 - .6 * t), 5); for (let k = 0; k < 3; k++) curl(b, pt, s * (.56 + k * .37), .02 - .075 * (k & 1 ? -1 : 1), s, k & 1 ? 1 : -1, .15 - k * .022, .012);
        for (let k = 0; k < 6; k++) { const [u, v] = stem((k + .7) / 6), a = (k & 1 ? 1 : -1) * 1.0 * (s > 0 ? 1 : -1) + (s > 0 ? 0 : PI), l = .1; enamel(b, k % 3 === 1 ? 0xa3352a : 0x3f7a62); const c = cos(a), d = sin(a), A = pt(u, v, .012), B = pt(u + c * l, v + d * l, .016), m1 = pt(u + c * l * .5 - d * .028, v + d * l * .5 + c * .028, .022), m2 = pt(u + c * l * .5 + d * .028, v + d * l * .5 - c * .028, .022); b.tri(A, m2, B); b.tri(A, B, m1); } } }
    if (q) { gold(b); const e = .13, o = [[-half + e, .33], [half - e, .33], [half - e, -.2], [-half + e, -.2]]; for (let k = 0; k < 4; k++) b.bar(pt(...o[k], .006), pt(...o[(k + 1) % 4], .006), .016, .014); }
    for (const k of [.25, .75, 0]) { const p = pt((k - .5) * 2 * half, low(k) - .05, -.02); gold(b); b.cyl([p[0], p[1] + .02, p[2]], [p[0], p[1] + .06, p[2]], .017, .02, 8, 1); glow(b, 0xffe0b0, .7); bulb(b, p, .036, 10); } }
  // five clouds to sit in, for those who would rather not have an animal
  if (q) for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * T, c = 4.35, f = frame(cos(a) * c, FLOOR, sin(a) * c, -a), top = u => max(...[[-.62, .28, .3], [-.22, .48, .38], [.28, .52, .4], [.68, .3, .28]].map(([m, h, e]) => h + sqrt(max(0, e * e - (u - m) ** 2)))) * min(1, (1 - abs(u)) * 9);
    for (const s of [1, -1]) { lacquer(b, 0xe6eaea); const o = s * .42; for (const k of [1, -1]) skin(b, 28, 1, (u, v) => { const x = (k > 0 ? u - .5 : .5 - u) * 2; return f.p(o + k * .022, v ? top(x) + .02 : .04, -x); }); gold(b); tube(b, Array.from({ length: 29 }, (_, k) => { const x = (k / 28 - .5) * 2; return f.p(o, top(x) + .02, x); }), .024, 5); for (const [u, v, r, k] of [[-.55, .3, .17, 1], [-.16, .52, .2, -1], [.3, .54, .22, 1], [.66, .28, .15, -1]]) for (const h of [1, -1]) curl(b, (x, y, z) => f.p(o + h * z, y, x), u, v, k, 1, r, .026); }
    put(b, f.x, FLOOR + .345, f.z, f.a, 1, () => { cushion(b, .8, 1.28, .13, 0x7a2b28, 0xb88f42); gold(b); for (const w of [-.32, 0, .32]) for (const u of [-.18, .18]) b.cyl([u, .118, w], [u, .127, w], .014, .012, 8, 2); }); oak(b, 0x8a6a48); b.at(f.x, f.y, f.z, f.a); b.box(-.4, .02, -.66, .4, .4, .66, 'tb'); b.at(); }
});
const lerpR = k => 2.05 + (EAVE - 2.2) * k;

// ---- what stays: the compass of stone, two steps, posts with strings of bulbs, the mast with the letters of the wind
const WIND = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'], POST = 11.6;
shape('cr_compass', (b, q) => {
  const at = (r, a, y) => [cos(a) * r, y, sin(a) * r];
  for (const [r, y, n] of [[9.75, .15, 44], [9.2, .3, 40]]) { slab(b, 0xb3ada0, { moss: .06, size: 1.4 }); round3(b, [[r, -.05], [r, y - .025], [r - .025, y], [y > .2 ? 8.36 : 9.15, y]], q ? 88 : 20); if (q) for (let i = 0; i < n; i++) { const a = i / n * T; b.s(0x4f4c44, .95); plank(b, at(r - .56, a, y - .003), at(r + .003, a, y - .003), .012, .014); } }
  b.s(0x1a1a1a, 1); round3(b, [[8.38, .3], [8.38, .05], [8.2, .05]], q ? 48 : 12);
  if (q) { // the rose: eight rays, one half dark, one light, brass round it
    for (let i = 0; i < 8; i++) { const a = i / 8 * T, L = i & 1 ? 12.0 : 13.4, w = i & 1 ? .1 : .13, y = .022; flags(b, 0x59656b, { wear: 1 }); b.tri(at(9.72, a, y), at(L, a, y), at(9.72, a - w, y), [0, 1, 0]); flags(b, 0xf2e6c8, { wear: 1 }); b.tri(at(9.72, a, y), at(9.72, a + w, y), at(L, a, y), [0, 1, 0]); gold(b); for (const [p, e] of [[at(9.72, a - w, .02), at(L, a, .02)], [at(9.72, a + w, .02), at(L, a, .02)], [at(9.72, a, .02), at(L, a, .02)]]) b.bar(p, e, .022, .014); const o = at(L + .5, a, .02), n = [cos(a), 0, sin(a)], t = [n[2], 0, -n[0]]; text(b, WIND[i], .42, .07, .012, (x, h, k) => add(add(add(o, t, x), n, .21 - h), [0, 1, 0], k)); }
    gold(b); round3(b, [[11.02, .012], [11.0, .024], [10.94, .024], [10.92, .012]], 96); round3(b, [[14.52, .012], [14.5, .024], [14.42, .024], [14.4, .012]], 110); }
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * T, [x, , z] = at(POST, a, 0); slab(b, 0xa8a294); b.lathe([[.24, -.02], [.24, .1], [.19, .16]], q ? 8 : 4, x, z); iron(b, 0x2c4a48); b.lathe([[.12, .14], [.12, .4], [.075, .5], [.06, 1.1], [.085, 1.14], [.055, 1.2], [.045, 3.1], [.09, 3.18], [.05, 3.24]], q ? 10 : 4, x, z); if (!q) { glow(b, 0xffd9a0, .5); b.lathe([[0, 3.3], [.14, 3.4], [.14, 3.7], [0, 3.85]], 4, x, z); continue; }
    lantern(b, [x, 3.24, z], .82, 0xffd9a0, 8); iron(b, 0x2c4a48); b.bar([x, 2.92, z], at(POST - .55, a, 2.92), .03); gold(b); b.lathe([[0, 2.6], [.1, 2.62], [.075, 2.7], [.05, 2.84], [0, 2.88]], 10, ...[at(POST - .5, a, 0)].flatMap(p => [p[0], p[2]]));
    const c = at(POST, a, 3.12), e = at(POST, a + T / 8, 3.12), P = hang(c, e, .75, 14); hangBulbs(b, P); }
  // the mast through the middle, with the four winds; the great cock on top turns by itself
  { const y = 9.05; gold(b); b.cyl([0, y - .1, 0], [0, y + 1.55, 0], .05, .035, q ? 10 : 5, 2); for (const [i, l] of [[0, 'E'], [2, 'S'], [4, 'W'], [6, 'N']]) { const a = i / 8 * T, p = at(1.05, a, y + .75); iron(b, 0x2c4a48); b.bar([0, y + .75, 0], p, .035); if (!q) continue; gold(b); const f = i === 0 || i === 2 ? 1 : -1; text(b, l, .42, .07, .02, (x, h, k) => [p[0] + (i % 4 ? x * f : 0) + (i % 4 ? 0 : f * k) + cos(a) * .25, y + .75 + h - .21, p[2] + (i % 4 ? f * k : -x * f) + sin(a) * .25]); } gold(b); b.lathe([[0, y + .6], [.13, y + .68], [.13, y + .82], [0, y + .9]], q ? 14 : 5); }
});
const hangBulbs = (b, P) => { b.s(0x2a2622, .8, 0, M.cable); pipe(b, P, .012, 4); for (let i = 1; i < P.length - 1; i++) { glow(b, [0xffd9a0, 0xffc48a, 0xffe6c0][i % 3], .65); const [x, y, z] = P[i]; b.lathe([[0, y - .1], [.036, y - .07], [.03, y - .03], [.012, y]], 7, x, z); } };

// the box where somebody sells tickets. They cost a smile
shape('cr_booth', (b, q) => {
  const S = 6, r = 1.0, P = (i, y, e = r) => { const a = (i + .5) / S * T + PI / 2; return [cos(a) * e, y, sin(a) * e]; };
  slab(b, 0xa8a294); b.lathe([[1.2, -.02], [1.2, .1], [0, .101]], 6);
  for (let i = 0; i < S; i++) { const front = i === S - 1, p = P(i, .1), e = P(i + 1, .1), up = (v, y) => [v[0], y, v[2]]; paint(b, i & 1 ? 0x8f2f2b : 0x274c5c, { wear: .6 }); b.quad(e, p, up(p, 1.05), up(e, 1.05)); b.quad(p, e, up(e, 1.05), up(p, 1.05)); if (!q) { pane(b, 0xffcf96, .4); b.quad(up(e, 1.05), up(p, 1.05), up(p, 2.35), up(e, 2.35)); continue; }
    paint(b, 0xe6dcc4, { wear: .5 }); { const m = (u, y, h = .02) => { const o = mix(e, p, u), n = [(p[0] + e[0]) / 1.732, 0, (p[2] + e[2]) / 1.732]; return [o[0] + n[0] * h, y, o[2] + n[2] * h]; }; b.quad(m(.18, .24), m(.82, .24), m(.82, .9), m(.18, .9)); gold(b); for (const [a, c] of [[[.18, .24], [.82, .24]], [[.82, .24], [.82, .9]], [[.82, .9], [.18, .9]], [[.18, .9], [.18, .24]]]) b.bar(m(...a, .024), m(...c, .024), .02); if (front) { oak(b, 0x9a7650); const c = m(.5, 1.06, .1), n = [(p[0] + e[0]) / 1.732, 0, (p[2] + e[2]) / 1.732]; plank(b, add(c, n, -.24), add(c, n, .16), 1.0, .05); gold(b); const k = add(c, n, .02); b.lathe([[.05, 1.09], [.045, 1.12], [.02, 1.15], [0, 1.16]], 12, k[0] + .22, k[2]); glow(b, 0xe07a6a, .1); b.lathe([[0, 1.09], [.06, 1.1], [.065, 1.2], [.04, 1.24], [0, 1.25]], 12, k[0] - .24, k[2]); b.s(0xe9dcc0, .8); b.cyl([k[0], 1.09, k[2]], [k[0], 1.13, k[2]], .05, .05, 14, 2); } else { glass(b, .14); b.quad(m(.08, 1.12, -.02), m(.92, 1.12, -.02), m(.92, 2.28, -.02), m(.08, 2.28, -.02)); paint(b, 0xe6dcc4); for (const u of [.5]) b.bar(m(u, 1.1, 0), m(u, 2.3, 0), .03); b.bar(m(.05, 1.7, 0), m(.95, 1.7, 0), .03); } }
    gold(b); tube(b, Array.from({ length: 15 }, (_, k) => up(p, .1 + k * .162)), (t, a) => .036 + .007 * cos(a * 2 + t * 26), 7); }
  paint(b, 0x274c5c); for (let i = 0; i < S; i++) { const p = P(i, 2.36, 1.14), e = P(i + 1, 2.36, 1.14); b.quad(e, p, [p[0], 2.62, p[2]], [e[0], 2.62, e[2]]); }
  green(b, 0xffffff, { moss: 0 }); b.lathe([[1.16, 2.6], [1.24, 2.66], [1.1, 2.86], [.72, 3.08], [.44, 3.42], [.2, 3.66], [.05, 4.0]], q ? 18 : 6); gold(b); b.lathe([[0, 3.94], [.09, 4.0], [.09, 4.1], [0, 4.18]], q ? 12 : 5);
  if (!q) return;
  { const a = PI / 2, z = 1.14 * cos(PI / 6) + .012; paint(b, 0xe9dcc0, { wear: .5 }); b.box(-.52, 2.4, z - .02, .52, 2.6, z + .012); b.s(0x7a2a24, .6); text(b, 'TICKETS', .12, .018, .006, (x, y, k) => [x, y + 2.44, z + .012 + k]); paint(b, 0xe9dcc0, { wear: .5 }); b.box(-.4, .36, .885, .4, .78, .9); b.s(0x2d3f46, .7); text(b, 'ONE SMILE', .085, .013, .005, (x, y, k) => [x, y + .62, .9 + k]); text(b, 'PER ANIMAL', .075, .012, .005, (x, y, k) => [x, y + .45, .9 + k]); }
  lantern(b, [0, 2.0, 0], .3, 0xffd9a0, 6);
  // inside: a ceiling, a shelf at the back with rolls of tickets, tea, and a big jar for the smiles
  lacquer(b, 0xeee4cc); b.lathe([[0, 2.42], [1.0, 2.4]], 6); iron(b); b.cyl([0, 2.2, 0], [0, 2.42, 0], .012, .012, 6, 0); oak(b, 0x9a7650); b.box(-.52, .98, -.8, .52, 1.02, -.52); b.box(-.5, 1.6, -.82, .5, 1.63, -.62);
  [[-.36, 0xa3352a], [-.2, 0x3f7a62], [-.04, 0xc98d2c]].forEach(([x, c]) => { b.s(c, .9); b.cyl([x, 1.63, -.72], [x, 1.7, -.72], .055, .055, 18, 3); b.s(0x3a2f26, .9); b.cyl([x, 1.7, -.72], [x, 1.703, -.72], .018, .018, 10, 2); });
  put(b, .3, 1.02, -.66, .4, 1, () => mug(b, 0x9a3f38)); put(b, -.3, 1.02, -.66, 0, 1.9, () => jar(b, 0xe8c060, 0x3f7a62)); put(b, .26, 1.63, -.72, .3, 1.2, () => jar(b, 0xb04a3a, 0xe8dcc0));
});

// balloons on a hand cart, always about to leave
shape('cr_balloons', (b, q) => {
  const R = rng(5), C = [0xc9402f, 0xe0a634, 0x3f7f9a, 0xe9e2d2, 0x5f9a5a, 0xd98a9a, 0x7a5a9a];
  for (let i = 0; i < 17; i++) { const a = i * 2.4, r = .16 + sqrt(i) * .17, y = 2.95 - r * .55 + R() * .35, x = cos(a) * r, z = sin(a) * r, s = .21 + R() * .05, n = q ? 14 : 5; b.s(C[i % 7], .12, 0, 0, 0); b.lathe(Array.from({ length: q ? 10 : 4 }, (_, k) => { const t = k / (q ? 9 : 3) * PI; return [sin(t) * s * (1 - .12 * cos(t)), y - cos(t) * s * 1.18]; }), n, x, z); if (!q) continue; b.lathe([[.024, y - s * 1.3], [.006, y - s * 1.16]], 6, x, z); b.s(0xd8d2c2, .9); b.bar([x, y - s * 1.25, z], [0, 1.02, .1], .003); }
});
shape('cr_ballooncart', (b, q) => {
  if (!q) { paint(b, 0xb23a30); b.box(-.4, .3, -.6, .4, .8, .6); return; }
  paint(b, 0xb23a30, { wear: .8 }); b.box(-.36, .34, -.55, .36, .74, .55, 'b'); gold(b); for (const y of [.36, .73]) for (const s of [1, -1]) { b.bar([s * .37, y, -.55], [s * .37, y, .55], .025); b.bar([-.36, y, s * .56], [.36, y, s * .56], .025); } oak(b, 0x9a7650); b.box(-.4, .74, -.6, .4, .78, .6); for (const s of [1, -1]) { spokes(b, [s * .43, .3, -.12], .3); oak(b, 0x9a7650); plank(b, [s * .3, .7, .5], [s * .3, .84, 1.2], .04, .05); } oak(b, 0x9a7650); b.cyl([-.32, .84, 1.18], [.32, .84, 1.18], .02, .02, 8, 3); b.cyl([0, .1, .5], [0, .36, .5], .025, .025, 7, 0); b.cyl([-.44, .3, -.12], [.44, .3, -.12], .02, .02, 7, 0); gold(b); ring(b, [0, 1.0, .1], [0, 1, 0], .05, .01, 12, 5); b.cyl([0, .78, .1], [0, 1.0, .1], .014, .014, 7, 0);
  // paper windmills in a pot
  cob(b, 0x9a6a50); b.lathe([[.09, .78], [.12, .96], [.1, .96], [.08, .8]], 14, .2, -.36); [[.2, -.42, .1], [.12, -.34, -.12], [.27, -.32, .05]].forEach(([x, z, k], i) => { oak(b); const o = [x + k * .6, 1.3 + i * .09, z]; b.bar([x, .86, z], o, .008); for (let m = 0; m < 4; m++) { const a = m / 4 * T + i, c = [0xc9402f, 0xe9e2d2, 0x3f7f9a, 0xe0a634][m]; cloth(b, c); const p = [o[0] + cos(a) * .11, o[1] + sin(a) * .11, o[2] - .02], e = [o[0] + cos(a + .8) * .075, o[1] + sin(a + .8) * .075, o[2] - .05]; b.tri(o, e, p); b.tri(o, p, e); } });
});
const spokes = (b, o, r) => { paint(b, 0xe0a634, { wear: .8 }); ring(b, o, [1, 0, 0], r, .022, 24, 5); for (let i = 0; i < 10; i++) { const a = i / 10 * T; b.bar(o, [o[0], o[1] + sin(a) * r, o[2] + cos(a) * r], .018); } iron(b); b.cyl([o[0] - .03, o[1], o[2]], [o[0] + .03, o[1], o[2]], .045, .045, 10, 3); };

// ---- the tune of the box in the drum, made for this city: three beats a bar, notes in Hz (0: a breath)
const G4 = 392, A4 = 440, B4 = 493.9, C5 = 523.3, D5 = 587.3, E5 = 659.3, F5 = 740, G5 = 784, A5 = 880;
const TUNE = [G4, B4, D5, E5, 0, D5, B4, D5, B4, A4, 0, 0, C5, E5, G5, F5, 0, E5, D5, B4, G4, A4, 0, 0, G4, B4, D5, G5, 0, F5, E5, C5, E5, D5, 0, B4, C5, B4, A4, D5, 0, F5, G5, 0, A5, G5, 0, 0], BASS = [196, 164.8, 130.8, 146.8];
const SADDLE = [0x8f2f2b, 0x2f5f78, 0xc08a2e, 0x3f6a4a, 0x7a3f5f, 0xa8482c, 0x2c4f5c, 0x9a7a2c, 0x5a3f6a, 0x35604f];

export default () => ({ id: 'carousel',
  build(c) {
    (c.C.keep ??= []).push([X, Z, 15.4]);
    const h = this.h = c.land.h(X, Z);
    for (const [k, a] of [[0, .4], [1, 1.95], [2, 3.5], [3, 5.05]]) { c.prop('bench', X + cos(a) * 14.9, 0, Z + sin(a) * 14.9, -PI / 2 - a); }
  },
  street(st, c) {
    const { C } = c, circ = (r, n) => Array.from({ length: n }, (_, i) => [X + cos(i / n * T) * r, Z + sin(i / n * T) * r]);
    // the fountain that stood here and its stalls are gone
    for (let i = st.solids.length - 1; i >= 0; i--) if (hypot(st.solids[i][0] - X, st.solids[i][1] - Z) < 15.4) st.solids.splice(i, 1);
    C.prism(circ(9.75, 32), 0, Y + .15); C.prism(circ(9.2, 32), 0, Y + .3); C.prism(circ(EDGE, 32), 0, Y + FLOOR); C.prism(circ(2.1, 12), 0, Y + H + .1);
    C.prism(circ(EAVE + .06, 16), Y + H - .1, Y + H + LOW); C.prism(circ(1.3, 12), Y + H + 2.6, Y + H + 3.6);
    for (const [y0, y1] of [[LOW, .95], [.95, 1.5], [1.5, 2.1], [2.1, 2.95]]) { const r = roofR(H + y0), L = circ(r, 16), k = (y1 - y0) / ((r - roofR(H + y1)) * cos(PI / 16)), p = C.prism(L, Y + H, Y + H + y0 + k * r); p.slope = { y: Y + H + y0, k, E: L.map((s, i) => { const e = L[(i + 1) % 16], l = hypot(e[0] - s[0], e[1] - s[1]), n = [(e[1] - s[1]) / l, (s[0] - e[0]) / l]; return [...n, n[0] * s[0] + n[1] * s[1]]; }) }; }
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * T; C.prism(Array.from({ length: 6 }, (_, k) => [X + cos(a) * POST + cos(k / 6 * T) * .13, Z + sin(a) * POST + sin(k / 6 * T) * .13]), 0, 3.6); st.lamps.push([X + cos(a) * POST, Y + 3.5, Z + sin(a) * POST, .55, 8]); }
    const B = this.booth = frame(X - 12.7, Y, Z + 8.6, atan2(-12.7, 8.6) + .5); C.prism(disc(B, 1.05, 6), 0, 3.4); st.spots.push([...B.p(0, .1, -.1), B.a, 'idle', 'stand']);
    const K = this.cart = frame(X + 13.4, Y, Z + 9.0, 2.2); C.prism(K.box(-.42, -.6, .42, .6), 0, Y + .8); st.spots.push([...K.p(0, 0, 1.65), K.a + PI, 'idle', 'stand']);
    for (const [a, r, clip] of [[1.05, 11.9, 'look'], [1.18, 12.3, 'phone'], [3.9, 12.6, 'look'], [5.6, 12.0, 'look'], [5.72, 12.4, 'idle']]) st.spots.push([X + cos(a) * r, Y, Z + sin(a) * r, atan2(-cos(a), -sin(a)), clip, 'stand']);
    for (let i = 0; i < 4; i++) { const a = i / 4 * T + .4; st.lamps.push([X + cos(a) * 5.2, Y + H - .1, Z + sin(a) * 5.2, 1.0, 9]); }
  },
  dress(props, c, more) {
    const at = (i, a) => [X + cos(i / N * T + a) * RIDE, Y + FLOOR + UP, Z + sin(i / N * T + a) * RIDE, -(i / N * T + a)];
    this.turn = [X, Y, Z, 0]; this.cock = [X, Y + 10.5, Z, 1, 0xffffff, .3, 1.55]; this.pets = KINDS.map((k, i) => at(i, 0)); this.poles = KINDS.map((k, i) => [...at(i, 0), SADDLE[i]]);
    large(props, more, 'cr_compass', [[X, Y, Z, 0]], 120, 3000); large(props, more, 'cr_merry', [this.turn], 95, 3000); KINDS.forEach((k, i) => large(props, more, 'cr_v_' + k, i ? [this.pets[i]] : [this.pets[i], this.cock], 42, 1500)); large(props, more, 'cr_vanepole', this.poles, 60, 260); this.kids = SEATS.map((i, k) => { const e = [0, -50, 0, 0, 0xffffff, .3, 1, .05]; large(props, more, 'cr_kid' + k, [e], 24, 220); return e; });
    const B = this.booth, K = this.cart; large(props, more, 'cr_booth', [[B.x, B.y, B.z, B.a]], 70, 500); large(props, more, 'cr_ballooncart', [[K.x, K.y, K.z, K.a]], 50, 260); large(props, more, 'cr_balloons', [[...K.p(0, 0, 0), K.a, 0xffffff, .3, 1, .05]], 60, 600);
  },
  // it always turns, faster with somebody on it. Whoever stands on the floor goes round with it
  live(G) {
    const { turn, cock, pets, poles, kids } = this; let A = 0, w = .16, beat = 0, n = 0, mine = 0, on = 0, t = 0;
    const bob = i => .27 * sin(A * 4.4 + i * 2.51), seat = [0, 0, 0, 0];
    const keep = e => { e.was[0] = e[0]; e.was[1] = e[1]; e.was[2] = e[2]; e.was[3] = e[3]; };
    return {
      paths: { carousel: () => { const a = mine / N * T + A; seat[0] = X + cos(a) * RIDE; seat[1] = Y + FLOOR + UP + BACK + .075 - .45 + bob(mine); seat[2] = Z + sin(a) * RIDE; seat[3] = PI / 2 - a; return seat; } },
      on: (id, k) => { if (id !== 'vaneride') return; on = k; if (k) { const p = G.S.p, a = (atan2(p.z - Z, p.x - X) - A) / T * N, off = i => abs(((i - a) % N + N * 1.5) % N - N / 2); mine = KINDS.map((_, i) => i).filter(i => !SEATS.includes(i)).sort((i, j) => off(i) - off(j))[0]; } },
      update: dt => {
        const c = G.P.camera.position, far = hypot(c.x - X, c.z - Z); if (far > 3000) return;
        t += dt; w += ((on ? .52 : .16) - w) * min(1, dt * .5); const da = w * dt; A += da; keep(turn); turn[3] = -A; keep(cock); cock[3] = 1 + .5 * sin(t * .21) + .16 * sin(t * .83);
        for (let i = 0; i < N; i++) for (const e of [pets[i], poles[i]]) { const a = i / N * T + A; keep(e); e[0] = X + cos(a) * RIDE; e[1] = Y + FLOOR + UP + bob(i); e[2] = Z + sin(a) * RIDE; e[3] = -a; }
        SEATS.forEach((i, k) => { const e = kids[k], p = pets[i]; keep(e); e[0] = p[0]; e[1] = p[1] + .31; e[2] = p[2]; e[3] = p[3]; });
        const S = G.S, x = S.p.x - X, z = S.p.z - Z, r = hypot(x, z);
        if (!on && S.state === 'ground' && r < EDGE && abs(S.feet - Y - FLOOR) < .1) { S.p.x -= z * da; S.p.z += x * da; const f = S.f, k = f.x; f.x -= f.z * da; f.z += k * da; f.normalize(); G.cam.yaw -= da; }
        if (far < 75 && (beat -= dt) < 0) { beat = on ? .27 : .36; const f = TUNE[n % TUNE.length], at = { x: X, y: Y + 3, z: Z }; if (f) G.audio.note('chime', f, 1.6, { at, v: .34, ref: 7 }); if (n % 3 === 0) G.audio.note('pipe', BASS[(n / 3 | 0) % 4], .5, { at, v: .12, ref: 7 }); n++; }
      } };
  } });

