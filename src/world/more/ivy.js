// Ivy: comes out of the ground in a few stems, forks, wanders, and hangs its leaves over each other like shingles. Every leaf has five corners, a fold along the middle, and leans out from the wall.
import { sin, cos } from '../../core/exact.js';
import { rng, lerp } from '../../core/util.js';
import { tube } from './craft.js';
import * as pen from './pens.js';
const { PI, min } = Math, GREEN = [0x24401b, 0x2e4d20, 0x375a25, 0x436a2b, 0x4f7431, 0x6b7f35], AUTUMN = [0x8a4a22, 0x9c3f22, 0x7a5a26];

// b: what one sees from afar, f: the rest. On a wall that looks along +z, or on something bent: on(u, v, d) gives the place u to the right, v up, d in front. n: leaves in b; f gets twice as many
export function ivy(b, f, w, h, seed = 1, { n = 220, on = (u, v, d) => [u, v, d], red = .05 } = {}) {
  const R = rng(seed), S = [], grow = (u, v, a, len, r) => { const P = [[u, v]]; let bend = 0; for (let l = 0; l < len; l += .2) { bend = bend * .7 + (R() - .5) * .5; a += bend * .5 + (PI / 2 - a) * .06; u += cos(a) * .2; v += sin(a) * .2; if (v > h || Math.abs(u) > w) break; P.push([u, v]); if (r > .006 && l > .5 && R() < .16) grow(u, v, a + (R() < .5 ? -1 : 1) * (.5 + R() * .5), (len - l) * (.4 + .4 * R()), r * .6); } if (P.length > 2) S.push([P, r]); };
  const k = Math.max(3, Math.round(w * 2.2)); for (let i = 0; i < k; i++) grow(((i + .5) / k * 2 - 1) * w * .45 + (R() - .5) * .2, -.15, PI / 2 + ((i + .5) / k - .5) * -1.3, h * (.55 + .6 * R()), .016);
  for (const [P, r] of S) { pen.plain(f, 0x5b4a38, .95); tube(f, P.map(([u, v], i) => on(u, v, .008 + .012 * (i & 1))), P.map((_, i) => lerp(r, .003, i / (P.length - 1))), 4, false, false); }
  const all = S.flatMap(([P]) => P.map((p, i) => [...p, i / (P.length - 1)])); if (!all.length) return;
  for (const [q, m, big] of [[b, n, 1.35], [f, n * 2, 1]]) for (let i = 0; i < m; i++) {
    const [u0, v0, t] = all[R() * all.length | 0], u = u0 + (R() + R() - 1) * .22, v = v0 + (R() + R() - 1) * .18, a = -PI / 2 + (R() + R() - 1) * 1.1, l = (.07 + R() * .06) * (1.15 - .45 * t) * big, c = cos(a) * l, s = sin(a) * l, out = .25 + R() * .55, d = .015 + R() * .035, g = GREEN[min(5, (R() * 4.2 + t * 1.9) | 0)];
    pen.plain(q, R() < red ? AUTUMN[R() * 3 | 0] : g, .42); // along the leaf and across it: base, shoulder, waist, tip
    const p = (x, y, z = 0) => on(u + c * x - s * y, v + s * x + c * y, d + l * (out * x + z)), B = p(0, 0), T = p(1, 0), M = p(.42, 0, .12), A = [p(.1, -.42), p(.5, -.3), p(.5, .3), p(.1, .42)];
    q.tri(M, B, A[0]); q.tri(M, A[0], A[1]); q.tri(M, A[1], T); q.tri(M, T, A[2]); q.tri(M, A[2], A[3]); q.tri(M, A[3], B);
  }
}
