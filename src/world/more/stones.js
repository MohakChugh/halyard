// Things made of rock and field stone: an arch in the sea, walls without mortar, steps laid into a path, stone men, a hole that breathes.
import { hash2, lerp, smooth, clamp } from '../../core/util.js';
import { sin, cos, hypot, atan2 } from '../../core/exact.js';
import { TAU, slab, beam, turn, tube } from './craft.js';
import * as pen from './pens.js';
const { floor, max, min, sqrt, abs, round, PI } = Math;
const h3 = (i, j, k) => hash2(i + k * 131, j + k * 57), fade = t => t * t * (3 - 2 * t);
// soft noise in space, 0 to 1
export function noise(x, y, z) {
  const i = floor(x), j = floor(y), k = floor(z), u = fade(x - i), v = fade(y - j), w = fade(z - k), p = (a, b, c) => h3(i + a, j + b, k + c);
  return lerp(lerp(lerp(p(0, 0, 0), p(1, 0, 0), u), lerp(p(0, 1, 0), p(1, 1, 0), u), v), lerp(lerp(p(0, 0, 1), p(1, 0, 1), u), lerp(p(0, 1, 1), p(1, 1, 1), u), v), w);
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// a closed skin of rock: P(u, v) gives its smooth shape, noise pushes it in and out (amp metres), beds of rock lie on each other. paint(b, y) sets the pen for a height
export function skin(b, P, nu, nv, { amp = .8, bed = 1.1, scale = 1, paint = pen.cliff, seed = 0, closed = true } = {}) {
  const at = (u, v) => { const p = P(u, v), q = .004, e = q, a = P(u + e, v), c = P(u, min(1, v + e)), n = unit(cross(sub(a, p), sub(c, p))), [x, y, z] = p, s = scale, k = seed;
    const big = noise(x * .3 * s + k, y * .26 * s, z * .3 * s) - .5, mid = noise(x * .9 * s, y * .8 * s + k, z * .9 * s) - .5, fine = noise(x * 2.6 * s, y * 2.2 * s, z * 2.6 * s + k) - .5;
    const l = y / bed + big * 1.6 + x * .11 + z * .07, i = floor(l), step = (hash2(i, k + 3) - .5) * smooth(.0, .16, l - i) * smooth(1, .84, l - i) * .9, e2 = abs(noise(x * .42 * s + 9, y * .12 * s, z * .42 * s + k) * 2 - 1), crack = -.75 * smooth(.16, 0, e2);
    const d = amp * (big * 2.1 + mid * .8 + fine * .4 + step + crack); return [x + n[0] * d, y + n[1] * d * .8, z + n[2] * d]; };
  const G = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) G.push(at(closed ? (i % nu) / nu : i / nu, j / nv));
  const g = (i, j) => G[clamp(j, 0, nv) * (nu + 1) + (closed ? ((i % nu) + nu) % nu : clamp(i, 0, nu))], o = b.n;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = g(i, j), n = unit(cross(sub(g(i + 1, j), g(i - 1, j)), sub(g(i, j + 1), g(i, j - 1)))); paint(b, p[1], n[1]); b.v(p, n); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = o + j * (nu + 1) + i; b.I.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1); }
}
// smooth way through points, t from 0 to 1
export const through = (p, t) => { const n = p.length - 1, k = min(n - 1, floor(t * n)), f = t * n - k, a = p[max(0, k - 1)], b = p[k], c = p[k + 1], d = p[min(n, k + 2)]; return b.map((v, i) => v + .5 * f * (c[i] - a[i] + f * (2 * a[i] - 5 * v + 4 * c[i] - d[i] + f * (3 * (v - c[i]) + d[i] - a[i])))); };
// how rock looks at the sea: black and wet below, weed on it, then bare, white where birds sit
export const seaRock = (y0, top = 99) => (b, y, up) => { const h = y - y0, k = h < .1 ? 0x3d4238 : h < 1 ? 0x565a48 : h < 1.9 ? 0x8d8a80 : up > .72 && y > top ? 0xd9d6cc : 0xbdb6a8; pen.cliff(b, k, { rough: h < 1 ? .42 : .85, moss: h > 3 && up > .6 ? .55 : .1, wear: .6 }); };

// ---- an arch the sea has made: it stands in the x = 0 plane, 19 m wide, its top 11 m up. y = 0 is the water
export const ARCH = [[0, -9, -10.4], [.5, -2.5, -9.6], [.2, 3.6, -8.3], [-.3, 7.9, -5.4], [-.5, 9.3, -.6], [0, 7.9, 4.6], [.7, 3.0, 7.2], [.4, -2.5, 8.4], [0, -9, 9.0]];
export function arch(b, far = false) {
  const nu = far === true ? 10 : 30, nv = far === true ? 20 : 74; skin(b, (u, v) => { const t = clamp(v, .001, .999), c = through(ARCH, t), d = through(ARCH, t + .001), e = through(ARCH, t - .001), T = unit(sub(d, e)), N = [0, -T[2], T[1]], a = u * TAU, k = 4 * t * (1 - t), rx = lerp(5.4, 2.7, k ** .7) * (1 + .12 * sin(t * 17)), rn = lerp(4.6, 1.75, k ** .8) * (1 + .5 * smooth(.42, .3, t) * smooth(.12, .3, t)); return [c[0] + cos(a) * rx, c[1] + N[1] * sin(a) * rn, c[2] + N[2] * sin(a) * rn]; }, nu, nv, { amp: 1.15, bed: 1.4, seed: 4, paint: seaRock(0, 8.6) });
}
export const archFar = b => arch(b, true);
// a stack of rock that stands alone in the sea: r wide at its foot, h high over the water
export const stack = (r, h, seed = 1) => { const f = (b, far) => { const nu = far === true ? 8 : 26, nv = far === true ? 7 : max(16, round(h * 1.6)); skin(b, (u, v) => { const a = u * TAU, t = min(1, v / .86), y = lerp(-8, h, t), w = r * (1.25 - .55 * smooth(-8, h * .7, y)) * (1 + .22 * sin(a * 3 + seed) * (1 - t * .5)), k = v > .86 ? 1 - (v - .86) / .14 : 1; return [cos(a) * w * k, y + (1 - k) * .5, sin(a) * w * k * .86]; }, nu, nv, { amp: 1.05, bed: 1.3, seed, paint: seaRock(0, h - 1.4) }); }; f.far = b => f(b, true); f.near = 260; f.max = 5000; return f; };

// ---- a wall of field stones without mortar along points [x, z]; g(x, z): the ground, h high, w thick. solid(ax, az, bx, bz, y) is told about every piece
export function drywall(b, P, g, { h = .95, w = .46, R, solid } = {}) {
  for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], l = hypot(bx - ax, bz - az), n = max(1, round(l / 1.3)), ry = atan2(bx - ax, bz - az);
    for (let k = 0; k < n; k++) { const p = t => { const x = lerp(ax, bx, t), z = lerp(az, bz, t); return [x, g(x, z), z]; }, a = p(k / n), c = p((k + 1) / n), y = min(a[1], c[1]), top = max(a[1], c[1]) + h, m = [(a[0] + c[0]) / 2, (a[2] + c[2]) / 2], q = l / n / 2 + .02;
      b.at(m[0], 0, m[1], ry); pen.ashlar(b, [0xb6ad9b, 0xa79f90, 0xbeb7a8][(i + k) % 3]); b.quad([-w * .62, y - .4, q], [w * .62, y - .4, q], [w * .44, top - .16, q], [-w * .44, top - .16, q]); b.quad([w * .62, y - .4, -q], [-w * .62, y - .4, -q], [-w * .44, top - .16, -q], [w * .44, top - .16, -q]);
      for (const s of [-1, 1]) b.quad([s * w * .62, y - .4, s * q], [s * w * .62, y - .4, -s * q], [s * w * .44, top - .16, -s * q], [s * w * .44, top - .16, s * q]); b.quad([-w * .44, top - .16, q], [w * .44, top - .16, q], [w * .44, top - .16, -q], [-w * .44, top - .16, -q]);
      // stones on edge along the top, none like its neighbour
      let z = -q; while (z < q - .1) { const t = .13 + R() * .16, e = min(q, z + t), u = .1 + R() * .12, o = (R() - .5) * .06; pen.dressed(b, [0xb3aa99, 0x9d968a, 0xc3bbad, 0x8f8a7e][R() * 4 | 0], { moss: R() * .7 }); slab(b, -w * .5 + o, top - .19, z + .006, w * .5 + o, top - .1 + u, e - .006, .03, 'b'); z = e; } b.t = null;
      solid?.(a[0], a[2], c[0], c[2], y, top + .02); } }
}
// one stone of a flight laid into a path, 1.8 m wide
export function stepStone(b) { pen.dressed(b, 0xb9b1a2, { moss: .35, wear: .8 }); slab(b, -.9, -.22, -.24, .1, .06, .26, .035, 'b'); slab(b, .12, -.22, -.26, .9, .045, .24, .035, 'b'); }
stepStone.near = 120;
// stone men: flat stones on each other, one more on each visit
export const stoneMan = (n, seed) => { const f = b => { let y = 0, s = seed; const R = () => (s = (s * 16807 + 11) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const r = .34 * (1 - i / n * .72) * (.85 + R() * .3), h = (.13 + R() * .1) * (1 - i / n * .35), x = (R() - .5) * .07, z = (R() - .5) * .07, k = .8 + R() * .3; pen.dressed(b, [0xb4ac9c, 0x918c82, 0xc6bfb1, 0xa3937f][R() * 4 | 0]); const o = b.n; turn(b, [[0, y], [r * .82, y + .004], [r, y + h * .35], [r * .97, y + h * .7], [r * .75, y + h], [0, y + h * 1.02]], 9); for (let j = o; j < b.n; j++) { b.P[j * 3] = b.P[j * 3] * k + x; b.P[j * 3 + 2] = b.P[j * 3 + 2] / k * .9 + z; } y += h; } }; f.near = 90; return f; };
// the hole that breathes: a lip of wet rock round a black throat
export function blowhole(b) {
  const dark = (b, y) => pen.cliff(b, y > .02 ? 0x8a877c : 0x3a3d38, { rough: .3, moss: .3 }); skin(b, (u, v) => { const a = u * TAU, r = lerp(2.5, .46, v) * (1 + .1 * sin(a * 3 + 1) + .06 * sin(a * 5)), y = -.25 + .55 * smooth(0, .75, v) - .14 * smooth(.8, 1, v); return [cos(a) * r, y, -sin(a) * r]; }, 26, 9, { amp: .22, bed: .4, scale: 2.4, seed: 9, paint: dark });
  pen.cliff(b, 0x23261f, { rough: .25 }); turn(b, [[.6, .3], [.47, .2], [.42, .03]], 16, 0, 0, 0, TAU, true); b.s(0x030405, .1); turn(b, [[.46, .035], [0, .036]], 16);
}
void abs; void beam; void tube; void PI;
