// The Crumbs: the islands in the sea round New Meridian, and the beach on the far side of Brackwater. Pure numbers: the picture, the feet, the boats and the map all ask here and get the same answer.
// An island is a closed line, its shore at rest, and a rule for the height of its ground. Both are laid down once on a small grid; between its points the ground is as flat as the triangles drawn there.
import { sin, cos, hypot } from '../core/exact.js';
import { clamp, lerp, smooth, hash2 } from '../core/util.js';
const { floor, ceil, min, max, sqrt, PI } = Math, TAU = PI * 2;
export const SEA = -1.7;
// the whole square of sea that belongs to New Meridian: west, north, side
export const WATERS = { x0: -6500, z0: -7000, w: 14000 };

// soft noise from 0 to 1
export const soft = (x, z) => { const i = floor(x), j = floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v); };
const rough = (x, z) => soft(x, z) * .55 + soft(x * 2.1 + 7, z * 2.1) * .3 + soft(x * 4.3, z * 4.3 + 5) * .15;
// under water: a shelf where children can stand, then down. Rocks go down at once
const shelf = d => SEA + d * .05 - 6 * smooth(-10, -66, d), steep = d => SEA + d * .32;
// a beach w metres wide up to the height top; d: metres inside the shore, below 0 outside it
const beach = (d, top, w) => d < 0 ? shelf(d) : lerp(SEA + d * .1, top, smooth(w * .25, w, d));
// a round hill
const hill = (x, z, a, b, r, h) => h * smooth(1, 0, hypot(x - a, z - b) / r);
// how far a point is from a line of points
const off = (p, x, z) => { let m = 1e9; for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], bx = p[i][0] - ax, bz = p[i][1] - az, t = clamp(((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1), 0, 1); m = min(m, hypot(x - ax - bx * t, z - az - bz * t)); } return m; };
const wavy = (r, ...w) => a => { let v = r; for (const [k, h, p] of w) v += h * sin(a * k + p); return v; };

// id: also the name of the district. x, z: its middle, c: metres between two points of the grid, m: how far that goes on under water. r: the shore as a distance for every direction, or ring: points of it.
// y(x, z, d): height. green(x, z, d, y): how much grows there, 1 a meadow, 0 sand, -1 bare rock. ways: [width, points…], what people have trodden. flat: [x, z, radius, height], where something stands. rock: 0 granite, 1 slate, 2 chalk, 3 brown. way: 0 stone dust, 1 paving, 2 sand
const LIST = [
  { id: 'sunday', n: 'Sunday Island', x: -1150, z: 3560, c: 3, m: 70, r: wavy(178, [2, 15, 1], [3, 8, .4], [5, 5, 2]), rock: 0, way: 0,
    y: (x, z, d) => beach(d, 1.7, 30) + smooth(20, 60, d) * (rough(x * .02, z * .02) - .4) * 1.3 + hill(x, z, 88, 62, 62, 8.6),
    flat: [[0, 6, 27, 2], [-66, 34, 24, 2], [50, -30, 15, 2.1], [88, 62, 8.5, 10.6], [30, 94, 14, 2], [-20, -148, 9, 1.55], [-58, -36, 15, 2], [23, -34, 5, 2.05]],
    ways: [[7, [-20, -182], [-20, -150], [-17, -104], [-10, -58], [-2, -16]], [45, [0, 6], [.1, 6]], [6, [-20, 14], [-48, 20], [-66, 24]], [32, [-66, 30], [-65.9, 30]], [5, [16, -8], [36, -22]], [22, [50, -30], [50.1, -30]], [4, [-18, -6], [-46, -28]], [7, [-47, -30], [-46, -29]], [6, [24, -28], [24, -20]], [4, [20, 16], [48, 28], [70, 46], [82, 55]], [14, [88, 62], [88.1, 62]],
      [4, [6, 26], [18, 64], [24, 82]], [4, [60, -30], [104, -18], [136, -4]], [4, [24, 96], [0, 120], [-22, 138]], [3.5, [-88, 28], [-112, 0], [-96, -44], [-60, -72], [-18, -86]], [3, [82, 55], [104, 40], [112, 12], [104, -18]]] },
  { id: 'contrary', n: 'Fort Contrary', x: 560, z: 3440, c: 3.5, m: 24, r: wavy(100, [3, 5, 1], [4, 4, 2], [7, 3, .5]), rock: 0, way: 1,
    y: (x, z, d) => { const r = hypot(x, z); return d < 0 ? steep(d) : lerp(SEA + .2 + rough(x * .11, z * .11) * 3.4 * smooth(0, 8, d), 2, smooth(24, 34, d) * smooth(84, 74, r) || (r < 74 ? 1 : 0)); },
    green: (x, z, d) => { const r = hypot(x, z); return r < 44 ? 1 : lerp(-1, .7, smooth(80, 72, r)); }, ways: [[5, [0, -100], [0, -60]], [5, [0, -60], [0, 46]], [4, [-46, 0], [46, 0]]] },
  { id: 'gullrock', n: 'Gull Rock', x: -2450, z: 1350, c: 3, m: 24, r: wavy(66, [2, 12, .6], [3, 6, 2], [6, 4, 1], [9, 2, 0]), rock: 3, way: 1,
    y: (x, z, d) => { const n = rough(x * .06 + 3, z * .06), r = hypot(x - 6, z + 4); return d < 0 ? steep(d) : lerp(SEA + smooth(0, 34, d) * 11 + (n - .5) * 7 * smooth(0, 14, d) + rough(x * .2, z * .2) * 1.6, 10, smooth(25, 15, r)); },
    green: (x, z, d, y) => lerp(-1, 1, smooth(5, 8, y) * smooth(.42, .56, soft(x * .07, z * .07) + .12)), ways: [[2.6, [38, 40], [34, 24], [22, 14], [10, 4]]] },
];

class Isle {
  constructor(o) { Object.assign(this, o); const { c, m } = o, p = this.ring = o.ring ?? Array.from({ length: 80 }, (_, i) => { const a = i / 80 * TAU, r = o.r(a); return [cos(a) * r, sin(a) * r]; }), X = p.map(q => q[0]), Z = p.map(q => q[1]);
    this.x0 = o.x + min(...X) - m; this.z0 = o.z + min(...Z) - m; this.nx = ceil((max(...X) - min(...X) + m * 2) / c) + 1; this.nz = ceil((max(...Z) - min(...Z) + m * 2) / c) + 1; this.x1 = this.x0 + (this.nx - 1) * c; this.z1 = this.z0 + (this.nz - 1) * c; }
  // the grid is made when somebody asks for the first time
  get H() { if (this.H_) return this.H_; const { nx, nz, c, ways = [], flat = [] } = this, H = this.H_ = new Float32Array(nx * nz), W = this.W_ = new Float32Array(nx * nz * 2); let top = -9;
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const x = this.x0 + i * c - this.x, z = this.z0 + j * c - this.z, d = this.shore(x, z); let y = max(-9, this.y(x, z, d)); for (const [a, b, r, h] of flat) y = lerp(h, y, smooth(r, r + 9, hypot(x - a, z - b))); H[k] = y; top = max(top, y); let t = 0; for (const [b, ...p] of ways) t = max(t, smooth(b / 2 + 1, b / 2 - 1, off(p, x, z))); W[k * 2] = this.green ? this.green(x, z, d, y) : smooth(16, 26, d + (soft(x * .05, z * .05) - .5) * 14); W[k * 2 + 1] = t; }
    this.top = top; return H; }
  // [how green, how trodden] for every point
  get W() { this.H; return this.W_; }
  // metres from the shore, positive on the island; x and z from its middle
  shore(x, z) { const p = this.ring; let m = 1e9, in_ = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, az] = p[i], [bx, bz] = p[j], ex = bx - ax, ez = bz - az, t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1), u = x - ax - ex * t, v = z - az - ez * t; m = min(m, u * u + v * v); if (az > z !== bz > z && x < ex * (z - az) / ez + ax) in_ = !in_; } return in_ ? sqrt(m) : -sqrt(m); }
  // height of the ground at a place of the world; g takes its slope along x and z
  at(x, z, g) { const H = this.H, { c, nx } = this, u = (x - this.x0) / c, v = (z - this.z0) / c, i = min(nx - 2, floor(u)), j = min(this.nz - 2, floor(v)), f = u - i, e = v - j, k = j * nx + i, a = H[k], b = H[k + 1], p = H[k + nx], q = H[k + nx + 1]; if (g) { g.x = (f > e ? b - a : q - p) / c; g.z = (f > e ? q - b : p - a) / c; } return f > e ? a + (b - a) * f + (q - b) * e : a + (q - p) * f + (p - a) * e; }
}
export const ISLES = LIST.map(o => new Isle(o));
export const isleAt = (x, z) => { for (const i of ISLES) if (x >= i.x0 && x < i.x1 && z >= i.z0 && z < i.z1) return i; return null; };
// height of an island's ground, or -99 where there is none
export const isleY = (x, z, g) => { const i = isleAt(x, z); return i ? i.at(x, z, g) : -99; };
// is this an island's dry ground? m metres inside its shore, roughly
export const onIsle = (x, z, m = 0) => { const i = isleAt(x, z); return i && i.at(x, z) > SEA + .3 + clamp(m, -60, 9) * .08 ? i : null; };
