// Soft shapes for the places of Valdorne: animals, ice, rock, roots, dripstone. A shape is a function that tells how far outside a point lies
// (below nothing: inside); blob() lays a net of smooth faces round it. Only the cells near the skin are looked at, so big shapes stay quick to make.
import { sin, cos } from '../../core/exact.js';
import { clamp, rng } from '../../core/util.js';
import { noise } from './valdorne_fine.js';
// (a square root is exact in every browser, Math.hypot is neither that nor quick)
const hypot = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
// f(x, y, z): the shape, lo and hi: the box it is looked for in (what sticks out is cut off open), cell: how fine the net is
// pen(x, y, z, nx, ny, nz): colour of a corner. L: how much faster than one metre a metre f may grow (wild noise needs more), flip: seen from inside
// keep(x, y, z): leaves out corners, part: [i, n] only the i-th of n slices from north to south, which fit together without a seam (see parts)
export function blob(b, f, lo, hi, cell, { pen, L = 1.6, flip = 0, keep, part: [pi, pn] = [0, 1] } = {}) {
  const [nx, ny, nz] = [0, 1, 2].map(i => Math.max(2, Math.ceil((hi[i] - lo[i]) / cell))), sy = nx + 1, sz = sy * (ny + 1), V = new Float32Array(sz * (nz + 1)).fill(NaN), id = new Int32Array(nx * ny * nz).fill(-1), B = 4, l = [], c = new Float32Array(8), s = flip ? -1 : 1;
  const k0 = Math.round(nz * pi / pn), k1 = Math.round(nz * (pi + 1) / pn);
  const at = (i, j, k) => { const q = i + j * sy + k * sz, v = V[q]; return v === v ? v : V[q] = f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell); };
  for (let K = Math.max(0, k0 - 1); K < k1; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) {
    if (Math.abs(f(lo[0] + (I + B / 2) * cell, lo[1] + (J + B / 2) * cell, lo[2] + (K + B / 2) * cell)) > cell * B * .87 * L) continue;
    for (let k = K; k < Math.min(k1, K + B); k++) for (let j = J; j < Math.min(ny, J + B); j++) for (let i = I; i < Math.min(nx, I + B); i++) {
      let m = 0; for (let h = 0; h < 8; h++) { c[h] = at(i + (h & 1), j + (h >> 1 & 1), k + (h >> 2)); if (c[h] < 0) m |= 1 << h; }
      if (!m || m === 255) continue;
      // the corner of the net sits in the middle of where the skin cuts the edges of this cell
      let x = 0, y = 0, z = 0, n = 0; for (const [p, q] of E) if ((m >> p & 1) !== (m >> q & 1)) { const t = c[p] / (c[p] - c[q]), a = p & 1, d = p >> 1 & 1, e = p >> 2; x += a + ((q & 1) - a) * t; y += d + ((q >> 1 & 1) - d) * t; z += e + ((q >> 2) - e) * t; n++; }
      let gx = 0, gy = 0, gz = 0; for (let h = 0; h < 8; h++) { gx += h & 1 ? c[h] : -c[h]; gy += h >> 1 & 1 ? c[h] : -c[h]; gz += h >> 2 ? c[h] : -c[h]; }
      const g = s / (hypot(gx, gy, gz) || 1), X = lo[0] + (i + x / n) * cell, Y = lo[1] + (j + y / n) * cell, Z = lo[2] + (k + z / n) * cell;
      if (keep && !keep(X, Y, Z)) continue;
      pen?.(X, Y, Z, gx * g, gy * g, gz * g); id[i + (j + k * ny) * nx] = b.v([X, Y, Z], [gx * g, gy * g, gz * g], X + Z, Y); l.push(i, j, k);
    }
  }
  const P = b.P, far = (p, q) => (P[p * 3] - P[q * 3]) ** 2 + (P[p * 3 + 1] - P[q * 3 + 1]) ** 2 + (P[p * 3 + 2] - P[q * 3 + 2]) ** 2;
  const face = (p, q, r, t, turn) => { if (p < 0 || q < 0 || r < 0 || t < 0) return; if (turn) [q, t] = [t, q]; far(p, r) < far(q, t) ? b.I.push(p, q, r, p, r, t) : b.I.push(p, q, t, q, r, t); };
  const no = (i, j, k) => i < 0 || j < 0 || k < 0 ? -1 : id[i + (j + k * ny) * nx];
  for (let h = 0; h < l.length; h += 3) { // every edge of the grid that goes through the skin joins the four cells about it
    const i = l[h], j = l[h + 1], k = l[h + 2]; if (k < k0) continue; const o = at(i, j, k) < 0, me = no(i, j, k);
    if (o !== at(i + 1, j, k) < 0) face(me, no(i, j - 1, k), no(i, j - 1, k - 1), no(i, j, k - 1), o !== !flip);
    if (o !== at(i, j + 1, k) < 0) face(me, no(i, j, k - 1), no(i - 1, j, k - 1), no(i - 1, j, k), o !== !flip);
    if (o !== at(i, j, k + 1) < 0) face(me, no(i - 1, j, k), no(i - 1, j - 1, k), no(i, j - 1, k), o !== !flip);
  }
  return b;
}
// n steps instead of a long one: f(b, part) for each slice
export const parts = (n, f) => Array.from({ length: n }, (_, i) => b => f(b, [i, n]));
// ---- pieces to build shapes from; su: joined softly over k metres, sc: a without b, si: only where both are
export const su = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const sc = (a, b, k) => -su(-a, b, k);
export const si = (a, b, k) => -su(-a, -b, k);
export const ball = (x, y, z, r) => hypot(x, y, z) - r;
export const egg = (x, y, z, a, b, c) => { const k = hypot(x / a, y / b, z / c), q = hypot(x / a / a, y / b / b, z / c / c); return q < 1e-9 ? -Math.min(a, b, c) : k * (k - 1) / q; };
// a limb from p to q, thick at the one end and thin at the other
export function limb(x, y, z, p, q, r0, r1) {
  const ax = q[0] - p[0], ay = q[1] - p[1], az = q[2] - p[2], dx = x - p[0], dy = y - p[1], dz = z - p[2], t = clamp((dx * ax + dy * ay + dz * az) / (ax * ax + ay * ay + az * az || 1), 0, 1);
  return hypot(dx - ax * t, dy - ay * t, dz - az * t) - (r0 + (r1 - r0) * t);
}
export const brick = (x, y, z, w, h, d, r = 0) => { const a = Math.abs(x) - w + r, b = Math.abs(y) - h + r, c = Math.abs(z) - d + r; return hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - r; };

// ---- rock
// the shape of a broken rock, half as wide, high and deep as r says: a ball that planes were split off from, edges worn, with cracks.
// cuts: how many planes, worn: how round the edges are, rag: how rough it is
export function rock(seed, r, { cuts = 15, worn = .1, rag = .07, tall = 0 } = {}) {
  const R = rng(seed), m = Math.min(...r), l = []; for (let i = 0; i < cuts; i++) { const y = (R() * 2 - 1) * (i % 3 ? .55 : 1), a = R() * 6.2832, q = Math.sqrt(1 - y * y); l.push(cos(a) * q, y, sin(a) * q, .52 + R() * .34); }
  const s = seed * 1.7 % 97, F = 1.6 / m, n = l.length;
  return (x, y, z) => {
    const u = x / r[0], v = y / r[1], w = z / r[2]; let d = Math.sqrt(u * u + v * v + w * w) - 1; if (d > .9) return d * m * .8; for (let i = 0; i < n; i += 4) d = si(d, u * l[i] + v * l[i + 1] + w * l[i + 2] - l[i + 3], worn);
    const k = Math.abs(noise(x * F + s, y * F * .8, z * F) - .5) * 2, e = noise(x * F * 3.1, y * F * 3.1 + s, z * F * 3.1); return (d + rag * (.55 - Math.min(k * 3.2, 1) * .55 + (e - .5) * .55)) * m * .82;
  };
}
// a rock at p, turned by turn; snow: how thick it lies on it (0: none). stone and white set the pens
export function boulder(b, p, r, seed, { cell = .2, turn = 0, snow = 0, stone, white, ...o } = {}) {
  const f = rock(seed, r, o), c = cos(turn), s = sin(turn), g = (x, y, z) => { x -= p[0]; y -= p[1]; z -= p[2]; return f(x * c - z * s, y, x * s + z * c); }, w = Math.max(r[0], r[2]) * 1.06 + cell, h = r[1] * 1.06 + cell;
  blob(b, g, [p[0] - w, p[1] - h, p[2] - w], [p[0] + w, p[1] + h, p[2] + w], cell, { pen: stone });
  if (snow) blob(b, (x, y, z) => si(g((x - p[0]) * 1.05 + p[0], y - snow, (z - p[2]) * 1.05 + p[2]), p[1] + r[1] * .12 - y + (noise(x * 1.3, 0, z * 1.3) - .5) * r[1] * .5, .25), [p[0] - w, p[1], p[2] - w], [p[0] + w, p[1] + h + snow, p[2] + w], cell, { pen: white });
  return b;
}
