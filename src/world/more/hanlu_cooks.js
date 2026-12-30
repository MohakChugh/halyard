// The Nine Cooks: nine towers of limestone stand round a pool in the outer bay, as if round a pot. Between two of them one gets in, through a cave. Smaller ones stand about in the sea outside.
// This file says where everything is; hanlu_karst.js draws the stone.
import { Mould } from './ravipura_land.js';
import { U } from '../../render/glsl.js';
import { lerp, clamp, smooth } from '../../core/util.js';
import { SEA, PI, sin, cos, min, max, abs, hypot, sqrt, atan2 } from './hanlu_kit.js';
import { Rock, show } from './hanlu_karst.js';
export const POT = [420, 4180]; // the middle of the pool
const at = (u, v) => [POT[0] + u, POT[1] + v], deg = PI / 180;
// the passage: along the line v = 0, its middle at u = GATE. How far each wall is from the middle line at the height y
export const GATE = -66, roof = u => 8.2 + 6 * smooth(13, 6, abs(u)) + 2 * smooth(15, 26, abs(u)), wide = u => 4.4 + 4.2 * smooth(13, 6, abs(u)) + 5 * smooth(15, 27, abs(u));
const cut = (u, y) => { const w = wide(u), t = (y - .5) / (roof(u) - .5); return t <= 0 ? w : t < 1 ? w * sqrt(1 - t * t) : -3 * smooth(0, 2, y - roof(u)); };
// [u, v, radius, height, how flat on top, the top's lean, ...]. The tall ones stand in the north, towards the city, the low ones where the sun has to get in
const RING = [[200, 58, 30, 3.2, [-3, -2], 1], [240, 102, 25, 2.4, [-2, 4], 0], [280, 74, 24, 3.6, [3, 2], 0], [320, 92, 26, 2.6, [-3, 3], 0], [0, 66, 25, 3.2, [2, 0], 0], [40, 83, 25, 2.5, [2, -3], 0], [80, 50, 24, 3.8, [0, 2], 0], [120, 61, 24, 2.6, [-2, 2], 0], [160, 45, 30, 3, [-2, 1], 1]];
const OUT = [[-118, -98, 9.5, 27, 3.4, [1, 0], .46], [-64, -170, 19, 78, 2.6, [3, 2]], [42, -156, 15, 45, 3, [2, 0]], [86, -140, 12.5, 37, 2.6, [-2, 0]], [170, -44, 21, 95, 2.4, [3, 3]], [180, 66, 16, 57, 3.2, [0, -2]], [96, 152, 21, 71, 2.6, [-2, 2]], [-54, 160, 17, 49, 3.4, [1, 1]], [-178, 122, 20, 82, 2.5, [2, -3]], [-268, -52, 13, 40, 3, [-1, 1]], [-240, -156, 23, 106, 2.5, [4, 2]], [214, -172, 12, 32, 3, [0, 1]], [12, 236, 14, 53, 2.6, [-1, 0]], [-336, 66, 10, 24, 3.4, [0, 0], .2], [207, 12, 5.2, 9.5, 2.2, [.4, 0], .12]];
// the ground of the pool: a beach in the east, shallow in front of it, deep under the southern wall. u, v: from the middle of the pool
export const shoreAt = a => 27 + 9 * (a / .75) ** 2; // how far the water's edge is from the middle, in the direction a (0: east)
const bed = (u, v) => { const r = hypot(u, v), a = atan2(v, u), s = r - shoreAt(clamp(a, -1.1, 1.1)), side = smooth(.8, 1.15, abs(a)); return lerp(SEA + (s > 0 ? min(1.9, s * .13) : max(-7.5, s * .20)), SEA - 6 - 7 * smooth(-10, 26, v), side); };

export function cooks(k) {
  const { c, land } = k, [X, Z] = POT, M = new Mould(land);
  const rocks = [...RING.map(([a, h, r, flat, lean, gate], i) => { const [x, z] = gate ? at(GATE, a > 180 ? -23 : 23) : at(cos(a * deg) * 66, sin(a * deg) * 66); return new Rock({ x, z, r, h, flat, lean, seed: 11 + i * 7, cut: gate ? cut : null, mx: X + GATE, mz: Z }); }), ...OUT.map(([u, v, r, h, flat, lean, nail = 0], i) => { const [x, z] = at(u, v); return new Rock({ x, z, r, h, flat, lean, nail, seed: 101 + i * 5 }); })];
  // the sea bed rises towards every rock, and inside of it to just above the water: maps, waves and ships see an island there. Boats go through the passage, so not beside it
  M.at([X, 0, Z], 420, (u, v, o) => { let y = o; for (const q of rocks) { const d = hypot(u + X - q.x, v + Z - q.z) - q.r * (1 - q.nail); y = max(y, d < -q.r * .35 && !(q.cut && abs(v) < 19) ? SEA + 1.2 : lerp(SEA - 3.2, o, smooth(-2, 34, d))); } const r = hypot(u, v); return r < 46 ? lerp(bed(u, v), y, smooth(40, 46, r) * smooth(.7, 1.1, abs(atan2(v, u)))) : y; }); M.done();
  k.bare(X, Z, 120); for (const q of rocks) k.bare(q.x, q.z, q.r + 14); k.noBoats(X, Z, 300);
  U.uPool.value.set(X, Z, 47, 1); U.uPoolC.value.set(.010, .125, .110, 0); // still, green and blue, over pale sand
  (c.paths ??= []).push({ p: Array.from({ length: 13 }, (_, i) => { const a = (i - 6) * .115, r = shoreAt(a) + 9.5; return at(cos(a) * r, sin(a) * r); }), w: 21, k: 2 }); // sand
  rocks.forEach((q, i) => { q.solids(k, i < 9 ? 3 : q.r > 11 ? 6 : 8); q.plant(k); });
  // how much sky a point sees: little at the foot of the walls round the pool, nothing in the passage. Kept for the chip
  const shade = ([x, y, z, , room], [nx, , nz]) => { const u = x - X, v = z - Z, r = hypot(u, v), g = abs(u - GATE), into = r < 92 ? max(0, -(nx * u + nz * v) / (r || 1)) : 0; return [lerp(1, lerp(.62, 1, smooth(0, 62, y)), into), room ? .84 * smooth(25, 12, g) : 0]; };
  k.late.push(P => show(P, land, rocks, shade));
  return rocks;
}
