// The ground of the new places around Ravipura: pits, terraces, dunes. Works on the measured heights before anything is built or planted.
import { smooth, lerp, clamp } from '../../core/util.js'; import { SPAN, NH as N, NW } from '../lands/geo.js'; import { U } from '../../render/glsl.js'; import { sin, cos, hypot, atan2 } from '../../core/exact.js';
const CELL = SPAN / N, WET = SPAN / NW, { max, min, abs, floor } = Math;
// where they lie: the middle, and the height everything there is measured from
export const SITE = { well: [-1010, 60.5, -5090], sand: [-3650, 30, -8330], mirror: [5680, .15, 1440], hours: [4850, 37.2, -4450], fair: [-70, -1.8, 2900], banyan: [-2850, 1.3, -1700], winds: [776, 631.5, -6884], quarry: [2486, 15, -2420], mitti: [-4950, 0, -600], herd: [1980, 214, -5230], camel: [-5560, 6.8, -5650] };
// ---- the tool. at: every measured point within r of the middle gets the height f(east, south, old height). pool: still water in the squares whose middle f says yes to
export class Mould { constructor(L) { this.L = L; this.box = []; }
  at([x, , z], r, f) { const { H, x0, z0 } = this.L, i0 = max(0, floor((x - r - x0) / CELL)), i1 = min(N - 1, floor((x + r - x0) / CELL)), j0 = max(0, floor((z - r - z0) / CELL)), j1 = min(N - 1, floor((z + r - z0) / CELL)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const u = x0 + (i + .5) * CELL - x, v = z0 + (j + .5) * CELL - z; if (hypot(u, v) < r) H[j * N + i] = f(u, v, H[j * N + i]); } this.box.push([i0, i1, j0, j1]); }
  pool([x, , z], r, y, f) { const { W, x0, z0 } = this.L; for (let j = floor((z - r - z0) / WET); j <= (z + r - z0) / WET; j++) for (let i = floor((x - r - x0) / WET); i <= (x + r - x0) / WET; i++) if (f(x0 + (i + .5) * WET - x, z0 + (j + .5) * WET - z)) W[j * NW + i] = y; }
  // brings up to date what is drawn from the heights: the light on the ground, and the lowest and highest point of every patch
  done() { const { H, W, mm, un } = this.L, T = un.tLN.value.image.data, h = (i, j) => H[clamp(j, 0, N - 1) * N + clamp(i, 0, N - 1)], S = N / 128, F = NW / 128, [a, b, c] = mm[0];
    for (const [i0, i1, j0, j1] of this.box) { for (let j = max(0, j0 - 6); j <= min(N - 1, j1 + 6); j++) for (let i = max(0, i0 - 6); i <= min(N - 1, i1 + 6); i++) { const e = (j * N + i) * 4, gx = (h(i + 1, j) - h(i - 1, j)) / (2 * CELL), gz = (h(i, j + 1) - h(i, j - 1)) / (2 * CELL), l = hypot(gx, gz, 1); let s = 0; for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) s += h(i + x, j + y); T[e] = clamp((-gx / l * .5 + .5) * 255 + .5, 0, 255); T[e + 1] = clamp((-gz / l * .5 + .5) * 255 + .5, 0, 255); T[e + 3] = clamp(.5 + (h(i, j) - s / 121) * .035) * 255; }
      for (let j = floor(max(0, j0 - 2) / S); j <= min(127, (j1 + 2) / S); j++) for (let i = floor(max(0, i0 - 2) / S); i <= min(127, (i1 + 2) / S); i++) { let lo = 1e9, hi = -1e9, wet = 0; for (let y = -2; y <= S + 1; y++) for (let x = -2; x <= S + 1; x++) { const v = h(i * S + x, j * S + y); lo = min(lo, v); hi = max(hi, v); } for (let y = floor(j * F); y <= min(NW - 1, (j + 1) * F); y++) for (let x = floor(i * F); x <= min(NW - 1, (i + 1) * F); x++) if (W[y * NW + x] > -999) { wet = 1; hi = max(hi, W[y * NW + x]); } const k = j * 128 + i; a[k] = lo - 2; b[k] = hi + 2; c[k] = wet; } }
    for (let q = 0, m = 128; m > 1; q++, m >>= 1) { const [A, B, C] = mm[q], [a, b, c] = mm[q + 1], n = m >> 1; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = [0, 1, m, m + 1].map(d => j * 2 * m + i * 2 + d), o = j * n + i; a[o] = min(...k.map(e => A[e])); b[o] = max(...k.map(e => B[e])); c[o] = max(...k.map(e => C[e])); } } for (const t of [un.tLH, un.tLW, un.tLN]) t.value.needsUpdate = true; } }
// ---- sand: long waves the wind has pushed together, slow up on its side and steep down on the other, broken into sickles; and smaller ones across them
const row = (x, z, ux, uz, l, bend) => { const a = x * ux + z * uz, b = z * ux - x * uz, q = (a + bend * sin(b / (l * .42)) + bend * .45 * sin(b / (l * .17) + 1.3)) / l, k = floor(q), t = q - k, h = .55 + .45 * sin(b / (l * .62) + k * 2.4); return h * (t < .72 ? .5 - .5 * cos(t / .72 * 3.14159) : 1 - smooth(0, 1, (t - .72) / .28)); };
const waves = (u, v) => 26 * row(u, v, .94, .34, 152, 24) + 6 * row(u + 40, v, .80, .60, 69, 8);
// where things stand among them, from their middle: the hall with its dome, the pool with the palms
export const HALL = [6, 1.6, 14], POOL = [190, .6, 190];
export const dune = (u, v) => { const x = u - HALL[0], z = v - HALL[2], t = atan2(v - POOL[2], u - POOL[0]), a = hypot(u - POOL[0], v - POOL[2]) * (1 + .13 * sin(t * 2 + .8) + .09 * sin(t * 3 - .6) + .05 * sin(t * 5)), w = waves(u, v), hall = max(abs(x), abs(z)); /* the wind has filled the west side up to the roof and left a trench along the wall */ let h = lerp(1 + 13.5 * smooth(-13, -30, x + .25 * abs(z)) + 5 * smooth(18, 34, -z) * smooth(20, -10, x), w, smooth(24, 58, max(hall, hypot(x, z) * .86))); if (hall < 17) h = min(h, 1); return a < 60 ? lerp(max(-1.6, -1.6 + 3.6 * smooth(10, 27, a)), h, smooth(27, 58, a)) : h; };
// the shore of the salt lake at the angle t: how many times farther out a point counts than it is. The lake's own surface (ravipura_mirror.js) says the same
export const shore = t => 1.066 + .03 * sin(3 * t + 1) + .022 * sin(5 * t + 2.2) + .014 * sin(11 * t);
// how far a point is from the edge of a square with its middle here (negative inside)
const sq = (u, v, a, b = a) => max(abs(u) - a, abs(v) - b);
// ---- all of it
export function shape(L) { const M = new Mould(L), S = SITE;
  // the palace that goes down: level all around, then a pit. Its stairs and halls stand well clear of this ground
  { const y = S.well[1], pit = (u, v) => max(abs(u), v, v < -46 ? 12 + (-46 - v) * 1.6 : 0); M.at(S.well, 130, (u, v, o) => { const q = pit(u, v); return lerp(q < 46 ? y - .4 - 5.6 * smooth(46, 30, q) - min(20, max(0, 30 - q) * 1.05) : y - .4, o, smooth(66, 104, max(abs(u), abs(v + 8)))); }); M.pool(S.well, 40, y - 17.9, (u, v) => abs(u) < 25 && v < 25 && v > -45); }
  // dunes, with the hall of the drowned palace lying free in the lee of the highest
  { const [, y] = S.sand, R = 350; M.at(S.sand, R + 30, (u, v, o) => { const w = 1 - smooth(R * .74, R, hypot(u, v)); const h = lerp(o, y + dune(u, v), w), c = hypot(u - 166, v - 219), p = hypot(u - POOL[0], v - POOL[2]); /* a level place for the camp */ return c < 35 ? lerp(y + 3, h, max(smooth(22, 34, c), smooth(34, 26, p))) : h; }); M.pool([S.sand[0] + POOL[0], 0, S.sand[2] + POOL[2]], 30, y + POOL[1], () => 1); L.dunes = U.uSand.value.set(S.sand[0], S.sand[2], R, 1); }
  // the bed of the salt lake lies under its crust, and a low rim all round it hides where the crust ends
  M.at(S.mirror, 364, (u, v, o) => { const r = hypot(u, v); return lerp(lerp(-.75, max(o, .1) + .3, smooth(312, 330, r * shore(atan2(v, u)))), o, smooth(344, 360, r)); });
  M.at(S.hours, 135, (u, v, o) => lerp(S.hours[1] - .12, o, smooth(92, 128, hypot(u, v))));
  // the summit gets a level top
  M.at(S.winds, 44, (u, v, o) => lerp(S.winds[1] - 2.4, o, smooth(15, 38, hypot(u, v))));
  // the quarry is cut into the hill: a deep pool, and behind it the steps, which are built
  { const y = S.quarry[1]; M.at(S.quarry, 125, (u, v, o) => { const pit = sq(u, v + 6, 34, 30), w = 1 - smooth(2, 16, pit), back = max(0, -v - 30), t = y - 11 + smooth(8, 40, back) * 12; return min(o, lerp(max(o, y + 1.4), t, w)); }); M.pool(S.quarry, 60, y, (u, v) => sq(u, v, 45, 45) < 0); U.uPool.value.set(S.quarry[0], S.quarry[2], 90, 1); U.uPoolC.value.set(.012, .105, .108, 1); }
  M.done(); }
