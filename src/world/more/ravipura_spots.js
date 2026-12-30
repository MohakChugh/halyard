// Where the new places around Ravipura lie: [x, the height everything there is measured from, z, turn]. Pure numbers: the builders (ravipura_*.js) and the tables of places and doings (game/extra/ravipura.js) both ask here.
import { sin, cos, hypot, atan2 } from '../../core/exact.js';
export const SITE = { well: [-1010, 60.5, -5090, 0], sand: [-3650, 30, -8330, 0], mirror: [5680, .15, 1440, 0], hours: [4850, 37.2, -4450, -.5], fair: [-70, -1.8, 2900, 0], banyan: [-2850, 1.3, -1700, 0], winds: [776, 631.5, -6884, 0], quarry: [2486, 15, -2420, 0], mitti: [-4950, 0, -600, 0], herd: [1980, 214, -5230, 0] };
// a point of a place in the world, with a direction: x, y, z from its middle
export const on = (id, x = 0, y = 0, z = 0, yaw = 0) => { const [X, Y, Z, A] = SITE[id], c = cos(A), s = sin(A), r = v => Math.round(v * 100) / 100; return [r(X + x * c + z * s), r(Y + y), r(Z - x * s + z * c), r(yaw + A)]; };
// the log chute of the banyan: a smooth line through these points, t from 0 at its top to 1 in the straw, metres from the middle of the tree
const CH = [[22.3, 8.72, 4.0], [24.2, 7.6, 4.9], [26.2, 5.7, 6.2], [28.0, 3.6, 7.9], [29.6, 1.75, 10.0], [31.0, .62, 12.4], [31.9, .32, 14.6]];
export const chute = t => { const n = CH.length - 1, k = Math.min(n - .001, t * n), i = Math.floor(k), f = k - i, c = j => CH[Math.max(0, Math.min(n, j))], [a, q, r, d] = [c(i - 1), c(i), c(i + 1), c(i + 2)]; return [0, 1, 2].map(m => .5 * (2 * q[m] + (r[m] - a[m]) * f + (2 * a[m] - 5 * q[m] + 4 * r[m] - d[m]) * f * f + (3 * q[m] - a[m] - 3 * r[m] + d[m]) * f * f * f)); };
// the way of the Stone Herd along its ridge: corners [east, south] from the middle, from the last elephant to the open place in front of the first
const RIDGE = [[4, -66], [10, -50], [25, -20], [35, 0], [50, 20], [60, 50], [66, 80], [62, 104]], LONG = RIDGE.map((p, i) => i ? hypot(p[0] - RIDGE[i - 1][0], p[1] - RIDGE[i - 1][1]) : 0);
// d metres along it: where that is, which way it goes there, how high the levelled ground is
export const way = d => { let i = 1; while (i < RIDGE.length - 1 && d > LONG[i]) d -= LONG[i++]; const [a, b] = [RIDGE[i - 1], RIDGE[i]], t = d / LONG[i]; let l = d; for (let k = 1; k < i; k++) l += LONG[k]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, atan2(b[0] - a[0], b[1] - a[1]), 1.6 + l * .017]; };
// how far a point is from it, and how high the way is beside it. Its end is a round place
export const beside = (u, v) => { let best = 1e9, high = 0, l = 0; for (let i = 1; i < RIDGE.length; i++) { const [a, b] = [RIDGE[i - 1], RIDGE[i]], x = b[0] - a[0], z = b[1] - a[1], t = Math.max(0, Math.min(1, ((u - a[0]) * x + (v - a[1]) * z) / (x * x + z * z))), e = hypot(u - a[0] - x * t, v - a[1] - z * t); if (e < best) { best = e; high = 1.6 + (l + LONG[i] * t) * .017; } l += LONG[i]; } return [Math.min(best, Math.max(0, hypot(u - 57, v - 101) - 8)), high]; };
// who walks there: how many metres along the way, which of the shapes in ravipura_herd.js, how large. The sixth from the front is the one with a door
export const ROW = [[24, 'B', 1.35], [46, 'Home', 1.25], [74, 'A', 1.25], [92.6, 'S', .7], [106.4, 'B', 1.4], [130, 'A', 1.35], [154, 'C', 1.6]];
// a point beside the one at d metres, right, up and forward in its own measure, in the world, with its direction. six: the same for the one with the door, rounded for the tables
export const pace = (d, s, x = 0, y = 0, z = 0) => { const [u, v, a, h] = way(d), c = cos(a), e = sin(a), [X, Y, Z] = SITE.herd; return [X + u + (x * c + z * e) * s, Y + h + y * s, Z + v + (z * c - x * e) * s, a]; };
export const six = (x, y, z, a = 0) => { const q = pace(46, 1.25, x, y, z); return [q[0], q[1], q[2], q[3] + a].map(v => Math.round(v * 100) / 100); };
// what the nine pipes at the House of Winds play, the longest first
export const AIR = [220, 262, 294, 330, 392, 440, 523, 587, 659];
// Mittipur: what stands where, metres east and south of its middle, and where it looks. huts: which of the three ways it is painted before the direction
export const MITTI = { pot: [0, -16, 0], shed: [-10.5, 4, 1.2], wheel: [-10.28, 4.09], kiln: [9.6, -18.4, -.42], gate: [0, 24.6, 0], tower: [-24, -13, 1.05], tree: [8.6, 3.6], bowls: [4.0, .8, 0], huts: [[-14, -10.5, 0, .85], [15, -7.6, 1, -1.05], [-22.6, 2.4, 2, 1.5], [22.4, 6.4, 0, -1.75], [-15.6, 16.6, 1, 2.25], [16.6, 18.2, 2, -2.2], [28.4, -10.4, 2, -1.2]] };
// what the nine bowls of water sound like, the full one first
export const BOWLS = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568];
