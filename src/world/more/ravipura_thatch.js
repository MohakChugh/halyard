// Roofs of straw. Bundles lie in rows over one another from the edge up, as thick as a fist is wide where they are cut, loose stalks stick out, and from below one sees them in the shade
import { TAU, skin } from './ravipura_kit.js'; import { straw, hay } from './ravipura_farm.js';
import { rng } from '../../core/util.js'; import { sin, cos, hypot } from '../../core/exact.js';
const { max } = Math, TOP = [0xbca06a, 0xb0955f, 0xc6aa74], LOOSE = [0xb89f6c, 0xa08758, 0xc9b27e], CUT = 0x9a7f55, SHADE = 0x86704a;
// loose stalks along an edge. at(t) for t from 0 to 1 gives a point of it, and which way is out: [x, y, z, out x, out z]; n of them, len metres long
export const fringe = (b, at, n, len, seed = 1) => { const R = rng(seed); n = n * 2.2 | 0; for (let i = 0; i < n; i++) { b.s(LOOSE[i % 3], .95); const [x, y, z, u, v] = at((i + R()) / n), l = len * (.25 + R() * R() * 1.1), w = .004 + R() * .005, s = (R() - .5) * .6 * l, o = .10 + R() * .35 * l; b.tri([x - v * w, y + .03, z + u * w], [x + u * o + v * s, y - l, z + v * o - u * s], [x + v * w, y + .03, z - u * w]); } };
// a round hat of n rows: r0 how far its edge lies from the middle, y0 the edge, y1 the top; deep: how far one sees in from below
export const hat = (b, r0, y0, y1, rows = 3, seed = 0, deep = .6) => {
  const far = b.far, n = far ? 12 : b.mid ? 22 : 40, h = (y1 - y0) / rows, on = (r, a) => [sin(a) * r, cos(a) * r]; for (let k = 0; k < rows; k++) {
    const a0 = r0 * (1 - k / rows) + .10, a1 = max(.08, r0 * (1 - (k + 1) / rows) - .22), y = y0 + k * h, T = k ? .07 : .14, q = a => a0 + .05 * sin(a * 13 + k + seed) + .035 * sin(a * 37 + seed), dip = a => y - .035 * sin(a * 19 + k * 2 + seed);
    straw(b, TOP[(k + seed) % 3]); skin(b, n, far ? 1 : 3, (u, v) => { const a = u * TAU, e = max(0, 1 - v * 5), [x, z] = on(a0 + (a1 - a0) * v + (q(a) - a0) * e, a); return [x, y + (h + .16) * v ** .92 + (dip(a) - y) * e, z]; }, { flip: 1, su: hypot(a0 - a1, h + .16), sv: TAU * a0, far: 2 }); if (far) continue;
    hay(b, CUT); skin(b, n, 1, (u, v) => { const a = u * TAU, [x, z] = on(q(a) - .05 * (1 - v), a); return [x, dip(a) - T * (1 - v), z]; }, { flip: 1, su: T, sv: TAU * a0 }); hay(b, SHADE); skin(b, n, 1, (u, v) => { const a = -u * TAU, [x, z] = on(q(a) - .05 - v * deep, a); return [x, dip(a) - T + v * (deep > 1 ? .12 + T : .30 + T), z]; }, { flip: 1, su: deep, sv: TAU * a0 });
    if (!b.mid) { fringe(b, t => { const a = t * TAU, [x, z] = on(q(a) - .01, a); return [x, dip(a), z, sin(a), cos(a)]; }, TAU * a0 * 11 | 0, .20, 40 + k + seed); if (!k) fringe(b, t => { const a = t * TAU, [x, z] = on(q(a) - .05, a); return [x, dip(a) - T, z, sin(a), cos(a)]; }, TAU * a0 * 9 | 0, .16, 70 + seed); }
  }
};
// one slope of a roof. f(u, v): u along the edge, v from there up to the ridge, both 0 to 1; L long, S the way up; out: [x, z] away from the ridge
export const slope = (b, f, L, S, out, { T = .13, nu = 28, seed = 0 } = {}) => {
  straw(b, TOP[seed % 3]); skin(b, nu, 5, f, { flip: 1, su: S, sv: L, far: 4 }); if (b.far) return; const low = (u, v) => { const p = f(u, v); return [p[0] - out[0] * .05 * (1 - v), p[1] - T * (1 - v * .4), p[2] - out[1] * .05 * (1 - v)]; }, mix = (p, q, t) => p.map((a, i) => a + (q[i] - a) * t);
  hay(b, SHADE); skin(b, nu >> 1, 2, (u, v) => low(1 - u, v), { flip: 1, su: S, sv: L }); hay(b, CUT); skin(b, nu, 1, (u, v) => mix(low(u, 0), f(u, 0), v), { flip: 1, su: T, sv: L }); for (const e of [0, 1]) skin(b, 5, 1, (u, v) => { const w = e ? u : 1 - u; return mix(low(e, w), f(e, w), v); }, { flip: 1, su: T, sv: S });
  if (b.mid) return; fringe(b, t => [...f(t, 0), ...out], L * 13 | 0, .19, 20 + seed); fringe(b, t => [...low(t, 0), ...out], L * 9 | 0, .15, 30 + seed); for (const e of [0, 1]) { const s = e ? 1 : -1; fringe(b, t => [...low(e, t), out[1] * s, -out[0] * s], S * 8 | 0, .13, 50 + seed + e); }
};
