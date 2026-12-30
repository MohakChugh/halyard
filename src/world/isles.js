// The Crumbs: the islands in the sea round New Meridian, and the beach on the far side of Brackwater. Pure numbers: the picture, the feet, the boats and the map all ask here and get the same answer.
// An island is a closed line, its shore at rest, and a rule for the height of its ground. Both are laid down once on a small grid; between its points the ground is as flat as the triangles drawn there.
import { sin, cos, hypot } from '../core/exact.js';
import { clamp, lerp, smooth, hash2 } from '../core/util.js';
const { floor, ceil, min, max, sqrt, abs, PI } = Math, TAU = PI * 2;
export const SEA = -1.7;
// the whole square of sea that belongs to New Meridian: west, north, side
export const WATERS = { x0: -6500, z0: -7000, w: 14000 };
// rooms below the ground. Each has a rectangle of the map for itself: whoever is lower than -3 in there stands on their floors and not on the street above. y: far below the lowest of them
export const CELLARS = [{ id: 'whisker', x0: -262, z0: 336, x1: -134, z1: 464, y: -60 }];
export const cellarAt = (x, z) => { for (const c of CELLARS) if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) return c; return null; };

// soft noise from 0 to 1
export const soft = (x, z) => { const i = floor(x), j = floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v); };
const rough = (x, z) => soft(x, z) * .55 + soft(x * 2.1 + 7, z * 2.1) * .3 + soft(x * 4.3, z * 4.3 + 5) * .15;
// rock breaks into blocks, about one unit across: each lies higher or lower than its neighbours, 0 to 1, and its top leans somewhere
const blocks = (x, z) => { const i = floor(x), j = floor(z); let m = 9, h = 0; for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) { const u = x - a - .1 - hash2(a, b) * .8, v = z - b - .1 - hash2(a + 57, b) * .8, d = u * u + v * v; if (d < m) { m = d; h = hash2(a, b + 91) + (hash2(a + 13, b) - .5) * u * .9 + (hash2(a, b + 29) - .5) * v * .9; } } return clamp(h, 0, 1); };
// a wall of rock does not climb evenly but in ledges h metres high; k: how strongly
const ledge = (y, h, k) => { const q = y / h, i = floor(q); return lerp(y, (i + smooth(.42, .96, q - i)) * h, k); };
// clefts: 1 at their bottom
const cleft = (x, z) => { const v = abs(soft(x, z) * 2 - 1); return smooth(.34, .0, v); };
// broken rock from the water up to the height top within w metres, d metres inside the shore
const crags = (x, z, d, w, top) => {
  if (d < 0) return SEA + d * .32 + (blocks(x * .2, z * .2) - .55) * 3 * smooth(-20, -1, d);
  const e = d - (cleft(x * .042 + 3, z * .042) * w * .75 + blocks(x * .14 + 5, z * .14) * min(3.6, w * .34)) * smooth(0, 6, d), k = smooth(-w * .12, w, e), wild = smooth(1, .72, k), y = SEA - .4 + k * (top - SEA + .4) + (blocks(x * .13, z * .13) - .4) * 3.4 * wild * smooth(0, 5, d);
  return ledge(y + soft(x * .04, z * .04) * 2.5, 2.3, .8 * wild) - soft(x * .04, z * .04) * 2.5 + (blocks(x * .36, z * .36) - .5) * 1.1 * wild; };
// under water: a shelf where children can stand, then down. Rocks go down at once
const shelf = d => SEA + d * .05 - 6 * smooth(-10, -66, d), steep = d => SEA + d * .32;
// a beach w metres wide up to the height top; d: metres inside the shore, below 0 outside it
const beach = (d, top, w) => d < 0 ? shelf(d) : lerp(SEA + d * .1, top, smooth(w * .25, w, d));
// a round hill
const hill = (x, z, a, b, r, h) => h * smooth(1, 0, hypot(x - a, z - b) / r);
// a line of points [x, z, height] made ready for the two questions below: every piece as its start, its run, one over the square of its length and its heights; and the box round all of it
const line = p => { const L = new Float64Array((p.length - 1) * 7), X = p.map(q => q[0]), Z = p.map(q => q[1]); for (let i = 1; i < p.length; i++) { const [ax, az, ay = 0] = p[i - 1], bx = p[i][0] - ax, bz = p[i][1] - az; L.set([ax, az, bx, bz, 1 / (bx * bx + bz * bz || 1), ay, (p[i][2] ?? 0) - ay], i * 7 - 7); } return { L, x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), h: 0 }; };
// how far a point is from it, or 1e9 if that is more than m metres; q.h: its height there
const off = (q, x, z, m) => { if (x < q.x0 - m || x > q.x1 + m || z < q.z0 - m || z > q.z1 + m) return 1e9; const L = q.L; let d = 1e18; for (let i = 0; i < L.length; i += 7) { const u = x - L[i], v = z - L[i + 1], a = L[i + 2], b = L[i + 3]; let t = (u * a + v * b) * L[i + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const e = u - a * t, f = v - b * t, k = e * e + f * f; if (k < d) { d = k; q.h = L[i + 5] + L[i + 6] * t; } } return sqrt(d); };
const wavy = (r, ...w) => a => { let v = r; for (const [k, h, p] of w) v += h * sin(a * k + p); return v; };

// Little Meridian: the pond the small city stands in, [x0, z0, x1, z1, radius of its corners], seen from the middle of the small city; inPond: metres from its rim, below 0 in the water
export const POND = [-134, -132, 194, 202, 40];
export const inPond = (x, z) => { const [a, b, c, d, r] = POND, u = abs(x - (a + c) / 2) - (c - a) / 2 + r, v = abs(z - (b + d) / 2) - (d - b) / 2 + r; return hypot(max(u, 0), max(v, 0)) + min(0, max(u, v)) - r; };
// a point s metres along the rim, from the west end of its south side eastwards and round, m metres outside of it: [x, z, and the two parts of the direction away from the water]
export const RIM = (() => { const [a, b, c, d, r] = POND, w = c - a - 2 * r, h = d - b - 2 * r, q = PI / 2 * r; return { w, h, q, all: 2 * (w + h) + 4 * q }; })();
export const rimAt = (s, m = 0) => {
  const [a, b, c, d, r] = POND, { w, h, q, all } = RIM, at = (x, z, nx, nz) => [x + nx * m, z + nz * m, nx, nz], arc = (x, z, g) => at(x + cos(g) * r, z + sin(g) * r, cos(g), sin(g)); s = (s % all + all) % all;
  if (s < w) return at(a + r + s, d, 0, 1); s -= w; if (s < q) return arc(c - r, d - r, PI / 2 - s / r); s -= q; if (s < h) return at(c, d - r - s, 1, 0); s -= h; if (s < q) return arc(c - r, b + r, -s / r); s -= q;
  if (s < w) return at(c - r - s, b, 0, -1); s -= w; if (s < q) return arc(a + r, b + r, -PI / 2 - s / r); s -= q; if (s < h) return at(a, b + r + s, -1, 0); s -= h; return arc(a + r, d - r, PI - s / r);
};
// a line round the pond, m metres outside its rim (m may be a rule for each point), a point every six metres or so
const round = m => Array.from({ length: 208 }, (_, i) => { const s = RIM.all * i / 208, [x, z] = rimAt(s), k = typeof m === 'number' ? m : m(x, z); return rimAt(s, k).slice(0, 2); });
const bump = (x, z, a, b, r) => smooth(1, 0, hypot(x - a, z - b) / r);

// id: also the name of the district. x, z: its middle, c: metres between two points of the grid, m: how far that goes on under water. r: the shore as a distance for every direction, or ring: points of it.
// y(x, z, d): height. green(x, z, d, y): how much grows there, 1 a meadow, 0 sand, -1 bare rock. ways: [width, points…], what people have trodden. flat: [x, z, radius, height], where something stands. cuts: [width, how soft its edges are, [x, z, height]…], paths and tracks cut into a slope. rock: 0 granite, 1 slate, 2 chalk, 3 brown. way: 0 stone dust, 1 paving, 2 sand
const LIST = [
  { id: 'sunday', n: 'Sunday Island', x: -1150, z: 3560, c: 3, m: 70, r: wavy(178, [2, 15, 1], [3, 8, .4], [5, 5, 2]), rock: 0, way: 0,
    y: (x, z, d) => beach(d, 1.7, 30) + smooth(20, 60, d) * (rough(x * .02, z * .02) - .4) * 1.3 + hill(x, z, 88, 62, 62, 8.6),
    flat: [[0, 6, 27, 2], [-66, 34, 24, 2], [50, -30, 15, 2.1], [88, 62, 8.5, 10.6], [30, 94, 14, 2], [-20, -148, 9, 1.55], [-58, -36, 15, 2], [23, -34, 5, 2.05], [10, 122, 6, 1.8]],
    ways: [[7, [-20, -182], [-20, -150], [-17, -104], [-10, -58], [-2, -16]], [45, [0, 6], [.1, 6]], [6, [-20, 14], [-48, 20], [-66, 24]], [32, [-66, 30], [-65.9, 30]], [5, [16, -8], [36, -22]], [22, [50, -30], [50.1, -30]], [4, [-18, -6], [-46, -28]], [7, [-47, -30], [-46, -29]], [6, [24, -28], [24, -20]], [4, [20, 16], [48, 28], [70, 46], [82, 55]], [14, [88, 62], [88.1, 62]],
      [4, [6, 26], [18, 64], [24, 82]], [4, [60, -30], [104, -18], [136, -4]], [4, [24, 96], [0, 120], [-22, 138]], [3.5, [0, 119], [8, 121]], [3.5, [-88, 28], [-112, 0], [-96, -44], [-60, -72], [-18, -86]], [3, [82, 55], [104, 40], [112, 12], [104, -18]]] },
  { id: 'contrary', n: 'Fort Contrary', x: 560, z: 3440, c: 2, m: 24, r: wavy(103, [3, 6, 1], [4, 4, 2], [7, 4, .5], [11, 2, 0]), rock: 0, way: 1,
    y: (x, z, d) => { const r = hypot(x, z); return r < 73 ? 2 : d > 26 ? lerp(2, crags(x, z, d, 16, 3.4), smooth(74, 80, r)) : lerp(2, crags(x, z, d, 16, 3.6 + soft(x * .05, z * .05 + 4) * 4), smooth(74, 81, r)); },
    green: (x, z, d, y) => { const r = hypot(x, z); return r < 46 ? 1 : lerp(-1, 1, smooth(.44, .6, soft(x * .06, z * .06)) * smooth(1, 2.4, y)); }, flat: [[0, -92, 9, 1.2]], ways: [[5, [0, -106], [0, -60]], [6, [0, -60], [0, 50]], [4, [-50, 0], [50, 0]]] },
  { id: 'gullrock', n: 'Gull Rock', x: -2450, z: 1350, c: 1.5, m: 24, r: wavy(76, [2, 13, .6], [3, 7, 2], [6, 5, 1], [9, 3, 0], [14, 1.6, 2]), rock: 3, way: 1,
    y: (x, z, d) => { const w = smooth(48, -22, x + z * .25); return crags(x, z, d, lerp(30, 9, w), lerp(6.5, 17.5, w) + (soft(x * .035 + 2, z * .035) - .5) * 9 + smooth(.62, .8, soft(x * .09, z * .09 + 3)) * 1.4); },
    green: (x, z, d, y) => lerp(-1, 1, smooth(4.5, 7.5, y) * smooth(.40, .55, soft(x * .06, z * .06) + .1)), flat: [[-20, -8, 10.5, 18], [22, 10, 12, 9.2], [82, 14, 6.5, .2], [102, 14, 8, -6], [-42, 26, 5, 19.4], [-19, 24, 4.2, 19.1], [4, 54, 3, 9.4], [-28, -52, 4, 21.6], [-70, 25, 5, -8]],
    cuts: [[3.4, 5, [76, 14, .2], [64, 16, 2.4], [52, 15, 5], [42, 13, 7.3], [33, 11, 9.2]], [2.8, 4, [13, 12, 9.2], [5, 7, 11.6], [-2, 0, 14.6], [-9, -5, 17.6], [-12, -7, 18]], [2.4, 4, [-24, 2, 18], [-26, 12, 18.4], [-21, 21, 19.1]], [2.4, 4, [-22, 26, 19.1], [-32, 28, 19.3], [-38, 27, 19.4]],
      [2.2, 4, [-16, 28, 19], [-10, 36, 17], [-4, 44, 13.2], [1, 50, 10], [4, 53, 9.4]], [2.2, 4, [-22, -18, 18], [-27, -30, 19.6], [-28, -44, 21.2], [-28, -50, 21.6]], [3, 4, [-14, 7, 17.5], [-6, 9, 16.9], [4, 17, 15.1], [11, 22, 13.3], [20, 27, 11], [31, 33, 9.1], [41, 41, 7.2]]],
    ways: [[2.8, [80, 14], [64, 16], [52, 15], [42, 13], [31, 11]], [2.4, [14, 12], [5, 7], [-2, 0], [-9, -5], [-13, -7]], [2, [-23, 0], [-26, 12], [-21, 21], [-22, 26], [-32, 28], [-40, 27]], [1.8, [-17, 27], [-10, 36], [-4, 44], [3, 53]], [1.8, [-21, -17], [-27, -30], [-28, -50]], [13, [22, 10], [22.1, 10]], [15, [-20, -8], [-20.1, -8]]] },
  { id: 'perpetua', n: 'The Perpetua', x: 2500, z: 4800, c: 3, m: 70, r: a => 1 / hypot(cos(a - .16) / 66, sin(a - .16) / 118) + sin(a * 3 + 1) * 6 + sin(a * 5) * 4 + sin(a * 8 + 2) * 2.5, rock: 2, way: 2, green: () => 0,
    // she lies along the bank: the wind has blown the sand up against her far side, the tide has washed it out at both ends
    y: (x, z, d) => { const u = x * .1593 - z * .9872, v = x * .9872 + z * .1593, e = hypot(max(0, abs(u) - 44) / 1.3, v), lee = smooth(6, 10, v) * smooth(30, 13, v) * smooth(52, 24, abs(u + 6)), dune = smooth(15, 40, d) * (rough(x * .035 + 4, z * .035) - .42) * 4.2 * smooth(10, 24, e); return beach(d, 1.4, 22) + max(-.5, dune) + lee * 2.6 - 1.5 * hill(u, v, 58, 0, 12, 1) * smooth(8, 20, d) - 1.7 * hill(u, v, -56, 0, 11, 1) * smooth(8, 20, d); } },
  { id: 'little', n: 'Little Meridian', x: -3100, z: -900, c: 3, m: 60, rock: 0, way: 1,
    ring: round((x, z) => 21 + 4 * sin(x * .031 + 1) + 4 * sin(z * .037) + 2.5 * sin((x + z) * .083) + 15 * bump(x, z, -8, 202, 60) + 17 * bump(x, z, -112, 180, 70) + 19 * bump(x, z, -122, -120, 74) + 9 * bump(x, z, 194, 40, 60)),
    // the bottom of the pond, the walk round it, lawns, and a hill in the north-west to look down from
    y: (x, z, d) => { const p = inPond(x, z), l = smooth(7.5, 15, p); return p < 7 ? lerp(1.96, 1.7, smooth(0, -3, p)) : beach(d, 1.96 + l * (.25 + rough(x * .03, z * .03) * 1.1 + hill(x, z, -127, -131, 40, 8.5) + hill(x, z, -118, 206, 30, 1.6)), 13); },
    green: (x, z, d) => inPond(x, z) < 5 ? 0 : smooth(9, 15, d + (soft(x * .05, z * .05) - .5) * 8),
    // the place before the gate, the yard of the workshop, the top of the hill, and what leads there
    flat: [[-8, 217, 10, 2], [-119, 218, 7, 3.4], [-128, -137, 3.4, 10.6]], cuts: [[6.5, 5, [-8, 216, 2], [-8, 228, 1.9], [-8, 238, 1.3]], [3.2, 2.5, [-111, 201, 1.96], [-114, 208, 2.6], [-117, 214, 3.4]], [2.6, 2, [-90, -138.4, 1.98], [-103, -143.5, 4.3], [-115, -146, 6.8], [-125, -144, 9.1], [-130, -139.5, 10.6]]],
    ways: [[7.6, ...round(3.4), round(3.4)[0]], [15, [-8, 211], [-8, 220]], [6, [-8, 206], [-8, 238]], [3, [-110, 200], [-114, 208], [-118, 215]], [2, [-90, -137], [-103, -143.5], [-115, -146], [-125, -144], [-130, -139.5]]] },
  { id: 'bathtub', n: 'The Bathtub', x: 4700, z: 700, c: 3, m: 24, r: wavy(49, [2, 0, 0]), rock: 2, way: 1, y: (x, z, d) => d > 3 ? 1.0 : d > 0 ? lerp(SEA - 1, 1.0, d / 3) : steep(d) - 2.5, green: () => -1 },
];

class Isle {
  constructor(o) { Object.assign(this, o); const { c, m } = o, p = this.ring = o.ring ?? Array.from({ length: 80 }, (_, i) => { const a = i / 80 * TAU, r = o.r(a); return [cos(a) * r, sin(a) * r]; }), X = p.map(q => q[0]), Z = p.map(q => q[1]);
    this.x0 = o.x + min(...X) - m; this.z0 = o.z + min(...Z) - m; this.nx = ceil((max(...X) - min(...X) + m * 2) / c) + 1; this.nz = ceil((max(...Z) - min(...Z) + m * 2) / c) + 1; this.x1 = this.x0 + (this.nx - 1) * c; this.z1 = this.z0 + (this.nz - 1) * c; }
  // the grid is made when somebody asks for the first time
  get H() { if (this.H_) return this.H_; const { nx, nz, c, flat = [] } = this, H = this.H_ = new Float32Array(nx * nz), W = this.W_ = new Float32Array(nx * nz * 2), cuts = (this.cuts ?? []).map(([w, m, ...p]) => ({ w: w / 2, m, q: line(p) })), ways = (this.ways ?? []).map(([b, ...p]) => ({ b: b / 2, q: line(p) })); let top = -9;
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const x = this.x0 + i * c - this.x, z = this.z0 + j * c - this.z, d = this.shore(x, z); let y = max(-9, this.y(x, z, d)), t = 0;
      for (const o of cuts) { const e = off(o.q, x, z, o.w + o.m); if (e < o.w + o.m) y = lerp(o.q.h, y, smooth(o.w, o.w + o.m, e)); } for (const f of flat) { const u = x - f[0], v = z - f[1], r = f[2]; if (u * u + v * v < (r + 9) * (r + 9)) y = lerp(f[3], y, smooth(r, r + 9, sqrt(u * u + v * v))); }
      H[k] = y; top = max(top, y); for (const o of ways) { const e = off(o.q, x, z, o.b + 1); if (e < o.b + 1) t = max(t, smooth(o.b + 1, o.b - 1, e)); } W[k * 2] = this.green ? this.green(x, z, d, y) : smooth(16, 26, d + (soft(x * .05, z * .05) - .5) * 14); W[k * 2 + 1] = t; }
    this.top = top; return H; }
  // [how green, how trodden] for every point
  get W() { this.H; return this.W_; }
  // metres from the shore, positive on the island; x and z from its middle
  shore(x, z) { const L = this.edge ??= line([...this.ring, this.ring[0]]).L; let m = 1e18, in_ = false; for (let i = 0; i < L.length; i += 7) { const u = x - L[i], v = z - L[i + 1], a = L[i + 2], b = L[i + 3]; let t = (u * a + v * b) * L[i + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const e = u - a * t, f = v - b * t, k = e * e + f * f; if (k < m) m = k; if (v < 0 !== v < b && u < a * v / b) in_ = !in_; } return in_ ? sqrt(m) : -sqrt(m); }
  // height of the ground at a place of the world; g takes its slope along x and z
  at(x, z, g) { const H = this.H, { c, nx } = this, u = (x - this.x0) / c, v = (z - this.z0) / c, i = min(nx - 2, floor(u)), j = min(this.nz - 2, floor(v)), f = u - i, e = v - j, k = j * nx + i, a = H[k], b = H[k + 1], p = H[k + nx], q = H[k + nx + 1]; if (g) { g.x = (f > e ? b - a : q - p) / c; g.z = (f > e ? q - b : p - a) / c; } return f > e ? a + (b - a) * f + (q - b) * e : a + (q - p) * f + (p - a) * e; }
}
export const ISLES = LIST.map(o => new Isle(o));
export const isleAt = (x, z) => { for (const i of ISLES) if (x >= i.x0 && x < i.x1 && z >= i.z0 && z < i.z1) return i; return null; };
// height of an island's ground, or -99 where there is none
export const isleY = (x, z, g) => { const i = isleAt(x, z); return i ? i.at(x, z, g) : -99; };
// is this an island's dry ground? m metres inside its shore, roughly
export const onIsle = (x, z, m = 0) => { const i = isleAt(x, z); return i && i.at(x, z) > SEA + .3 + clamp(m, -60, 9) * .08 ? i : null; };
