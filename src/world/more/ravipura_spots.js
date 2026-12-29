// Where the new places around Ravipura lie: [x, the height everything there is measured from, z, turn]. Pure numbers: the builders (ravipura_*.js) and the tables of places and doings (game/extra/ravipura.js) both ask here.
import { sin, cos } from '../../core/exact.js';
export const SITE = { well: [-1010, 60.5, -5090, 0], sand: [-3650, 30, -8330, 0], mirror: [5680, .15, 1440, 0], hours: [4850, 37.2, -4450, -.5], fair: [-70, -1.8, 2900, 0], banyan: [-2850, 1.3, -1700, 0], winds: [776, 631.5, -6884, 0], quarry: [2486, 15, -2420, 0], mitti: [-4950, 0, -600, 0], herd: [1980, 214, -5230, 0] };
// a point of a place in the world, with a direction: x, y, z from its middle
export const on = (id, x = 0, y = 0, z = 0, yaw = 0) => { const [X, Y, Z, A] = SITE[id], c = cos(A), s = sin(A), r = v => Math.round(v * 100) / 100; return [r(X + x * c + z * s), r(Y + y), r(Z - x * s + z * c), r(yaw + A)]; };
// the log chute of the banyan: a smooth line through these points, t from 0 at its top to 1 in the straw, metres from the middle of the tree
const CH = [[22.3, 8.72, 4.0], [24.2, 7.6, 4.9], [26.2, 5.7, 6.2], [28.0, 3.6, 7.9], [29.6, 1.75, 10.0], [31.0, .62, 12.4], [31.9, .32, 14.6]];
export const chute = t => { const n = CH.length - 1, k = Math.min(n - .001, t * n), i = Math.floor(k), f = k - i, c = j => CH[Math.max(0, Math.min(n, j))], [a, q, r, d] = [c(i - 1), c(i), c(i + 1), c(i + 2)]; return [0, 1, 2].map(m => .5 * (2 * q[m] + (r[m] - a[m]) * f + (2 * a[m] - 5 * q[m] + 4 * r[m] - d[m]) * f * f + (3 * q[m] - a[m] - 3 * r[m] + d[m]) * f * f * f)); };
