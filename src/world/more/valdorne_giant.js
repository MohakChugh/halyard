// The furniture of the Giant's Breakfast: a table thirty metres high with its cloth, a chair with a heart in its back, what lies on the meadow around it.
// A centimetre at home is forty here. Everything in metres in the axes of the place; n: 2 close by, 1 from the meadow, 0 from far away.
import { sin, cos, hypot, atan2 } from '../../core/exact.js';
import { TAU, tube, loft, ball, hoop } from './valdorne_shapes.js';
import { RULE, RULER } from './valdorne_at.js';
import { put } from './valdorne_parts.js';
import { letters } from './valdorne_goods.js';
import { set, plate, heart, round } from './valdorne_goods.js';
import * as F from './valdorne_fine.js';
import * as M from './valdorne_macro.js';
import { pot, along, lid, soft, bobble, PALE } from './valdorne_dishes.js';
const { lerp, smooth, curve, skin, bev, beam } = F, { max, min, abs, PI } = Math;
export const T = 30, X = 28, Z = 17; // the table: how high its top is, half its length, half its width
const HONEY = 0xb47a42, DARK = 0x8a5630;

// ---- the table: a top of six planks, a frame below it, four turned legs
export const LEG = [23.6, 12.6];
export function table(b, n) {
  const N = [10, 20, 36][n], y0 = T - 1.25, X = 28 - [1.3, .5, 0][n], Z = 17 - [1.3, .5, 0][n], B = (Z * 2 - .2) / 6; // from afar the cloth is cut from few pieces: the wood stays well inside
  if (n) for (let i = 0; i < 6; i++) { M.wood(b, i % 2 ? HONEY : 0xad7038, 1); along(b, [1, 0, 0], () => bev(b, -X + .15, y0, -Z + .1 + i * B, X - .15, T - .04, -Z + .1 + (i + 1) * B - .05, .12), i * 3.7); }
  else { M.wood(b, HONEY, 1); along(b, [1, 0, 0], () => bev(b, -X + .15, y0, -Z + .1, X - .15, T - .04, Z - .1, .1, 'Y')); }
  const [lx, lz] = LEG, h0 = T - 6.1; M.wood(b, HONEY, 0);
  for (const s of [1, -1]) { along(b, [1, 0, 0], () => bev(b, -lx + 1.6, h0, s * lz - .5, lx - 1.6, y0 + .02, s * lz + .5, .08, n ? '' : 'Y'), 5 + s); along(b, [0, 0, 1], () => bev(b, s * lx - .5, h0, -lz + 1.6, s * lx + .5, y0 + .02, lz - 1.6, .08, n ? '' : 'Y'), 9 + s); }
  if (n > 1) for (const s of [1, -1]) { M.wood(b, DARK, 0); along(b, [1, 0, 0], () => bev(b, -lx + 1.7, h0 - .12, s * (lz + .5) - .09, lx - 1.7, h0 + .3, s * (lz + .5) + .09, .07)); }
  const l = soft([[1.15, -.7], [1.35, .3], [1.62, .9], [1.55, 1.7], [1.05, 2.3], [.98, 2.7], [1.3, 3.1], [1.36, 3.5], [1.04, 3.9], [1.12, 5], [1.34, 9], [1.62, 13.5], [1.78, 16.4], [1.6, 18.2], [1.18, 19.1], [1.16, 19.5], [1.66, 19.9], [1.74, 20.4], [1.4, 20.9], [1.42, 21.3]], [1, 2, 3][n]);
  for (const x of [1, -1]) for (const z of [1, -1]) {
    M.wood(b, HONEY, 1); pot(b, l, N, { x: x * lx, z: z * lz, v0: x * 5 + z * 9 }); M.wood(b, HONEY, 0); along(b, [0, 1, 0], () => bev(b, x * lx - 1.75, 21.3, z * lz - 1.75, x * lx + 1.75, y0 + .02, z * lz + 1.75, .16, 'Y'), x * 3 + z);
    if (n > 1) { M.wood(b, PEG, 2); for (const y of [24.6, 27.4]) { put(b, x * (lx + 1.75), y, z * lz, x * PI / 2, () => lidUp(b, .3)); put(b, x * lx, y, z * (lz + 1.75), z > 0 ? 0 : PI, () => lidUp(b, .3)); } }
  }
  // the drawer for the spoons stands open by a hand
  if (n) { M.wood(b, 0xc08a50, 0); along(b, [1, 0, 0], () => bev(b, -7, h0 + .5, -lz - 2.6, 7, y0 - .7, -lz - 1.9, .1), 4); for (const s of [1, -1]) along(b, [0, 0, 1], () => bev(b, s * 6.6 - .2, h0 + .6, -lz - 2, s * 6.6 + .2, y0 - .9, -lz + .4, .04), 7 + s); M.wood(b, DARK, 1); set(b, 0, h0 + 2.2, -lz - 2.6, PI, PI / 2, 0, 1, () => pot(b, soft([[.42, 0], [.34, .3], [.62, .7], [.6, 1.05], [.3, 1.25], [.01, 1.28]], n + 1), 16)); }
}
const PEG = 0xd8b27a, lidUp = (b, r) => { const o = b.v([0, 0, .1], [0, 0, 1], 0, 0); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU; b.v([cos(a) * r, sin(a) * r, .04], [cos(a) * .4, sin(a) * .4, .9], cos(a) * r, sin(a) * r); if (i) b.I.push(o, o + i, o + i + 1); } };

// ---- the cloth: red and white squares. It hangs down in folds on all sides, lowest at the corners, with a white hem stitched in red
export const DROP = 5.6; const HEM = 3.0, RC = .7;
const RIM = (() => { const l = [], a = X + .06, c = Z + .06; for (const [i, j, t] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= 8; k++) { const e = (t + k / 8) * PI / 2; l.push([i * (a - RC) + cos(e) * RC, j * (c - RC) + sin(e) * RC, cos(e), sin(e)]); } l.push(l[0]); const s = [0]; for (let i = 1; i < l.length; i++) s.push(s[i - 1] + hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); return { l, s, L: s[s.length - 1] }; })();
// the point s metres along its edge: [x, z, which way out x, z, how much of a corner it is 0..1]
const rim = s => { const { l, s: S, L } = RIM; s = (s % L + L) % L; let i = 1; while (S[i] < s) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1] || 1), p = l[i - 1], q = l[i], x = lerp(p[0], q[0], t), z = lerp(p[1], q[1], t), d = hypot(X - abs(x), Z - abs(z)), n = F.nrm([lerp(p[2], q[2], t), 0, lerp(p[3], q[3], t)]); return [x, z, n[0], n[2], smooth(4.6, .2, d)]; };
const wave = s => .52 * sin(s * TAU / RIM.L * 54) + .30 * sin(s * TAU / RIM.L * 31 + 1.7) + .22 * sin(s * TAU / RIM.L * 87 + .6);
// the point of the cloth s along the edge and d down from it (0..1), how far off the edge it hangs
function hang(s, d) {
  const [x, z, u, w, c] = rim(s), k = d * DROP * (1 + .24 * c), out = .10 + (.18 + .30 * d + .42 * (.5 + .5 * wave(s)) * smooth(0, .8, d) + 1.5 * c * smooth(.05, 1, d) * d), e = min(1, k / .34);
  const y = k < .34 ? T - .34 * (1 - Math.sqrt(max(0, 1 - e * e))) : T - k; return { p: [x + u * (out * e - .1 * (1 - e)), y + (k < .34 ? .0 : .0), z + w * (out * e - .1 * (1 - e))], u, w, k, x, z };
}
export function cloth(b, n) {
  M.linen(b, 0xb3201c, 0); // the top. Its squares go on over the edge
  const g = [2, 4, 14][n], a = X - .02, c = Z - .02, o = b.n; for (let j = 0; j <= g; j++) for (let i = 0; i <= g; i++) { const x = lerp(-a, a, i / g), z = lerp(-c, c, j / g); b.v([x, T + .012 * (n > 1 ? sin(x * .9 + z * .4) * sin(z * .7) : 0), z], [0, 1, 0], x, z); }
  for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) { const k = o + j * (g + 1) + i; b.I.push(k, k + g + 2, k + 1, k, k + g + 1, k + g + 2); }
  const N = [60, 220, 460][n], rows = [[0, .5, 1], [0, .02, .06, .25, 1 - HEM / DROP], [0, .008, .022, .04, .062, .15, .3, 1 - HEM / DROP]][n], low = [[1 - HEM / DROP, 1], [1 - HEM / DROP, .75, 1], [1 - HEM / DROP, .62, .8, .93, 1]][n];
  // outside, and inside a little closer to the table
  for (const side of n ? [1, -1] : [1]) for (const [l, hem] of [[n ? rows : rows.slice(0, 2), 0], [n ? low : [.46, 1], 1]]) {
    M.linen(b, 0xb3201c, hem); const o = b.n, W = N + 1, G = l.map(d => Array.from({ length: W }, (_, i) => hang(i / N * RIM.L, d)));
    l.forEach((d, j) => { for (let i = 0; i < W; i++) {
      const h = G[j][i], q = (i0, j0) => G[max(0, min(l.length - 1, j0))][(i0 + N) % N].p, m = F.nrm(F.cross(F.sub(q(i - 1, j), q(i + 1, j)), F.sub(q(i, j - 1), q(i, j + 1)))), f = F.mul(m, -1), p = side > 0 ? h.p : F.add(h.p, F.mul(f, .05));
      b.v(p, side > 0 ? m : f, hem ? i / N * RIM.L * 1.0179 : h.x + h.u * h.k, hem ? (1 - d) * DROP : h.z + h.w * h.k);
    } });
    for (let j = 0; j < l.length - 1; j++) for (let i = 0; i < N; i++) { const k = o + j * W + i, e = k + W; side > 0 ? b.I.push(k, e + 1, e, k, k + 1, e + 1) : b.I.push(k, e, e + 1, k, e + 1, k + 1); }
  }
}

// ---- the chair: a thick seat, four round legs that go right through it, a board for a back with a heart cut out
export const CHAIR = { z: -23.5, seat: 18, heart: [35.2, 3.1] }; // where its middle is, how high one sits, the heart: how high and how large
const BACK = { y0: 17.2, y1: 42.6, z0: -31.2, tilt: .17 }, backZ = y => BACK.z0 - (y - 18) * BACK.tilt;
const EDGE = [[2.4, 17.2], [2.6, 19.2], [4.1, 21.2], [6.6, 22.6], [7.6, 25.2], [6.7, 28.4], [6.2, 30.4], [7.6, 32.6], [8.9, 35.4], [8.7, 38.2], [7.0, 39.9], [5.6, 39.8], [5.0, 40.6], [3.4, 41.4], [1.6, 41.8], [0, 42.6]];
export function chair(b, R, n) {
  const N = [7, 14, 28][n], half = soft(EDGE, [1, 3, 6][n]), out = [...half.map(p => [p[0], p[1]]), ...half.slice(1, -1).reverse().map(p => [-p[0], p[1]])].filter((p, i, l) => { const q = l[(i + 1) % l.length]; return hypot(p[0] - q[0], p[1] - q[1]) > .02; });
  const [hy, hs] = CHAIR.heart, hole = heart(hs, [16, 34, 64][n], 0, hy).reverse();
  // the back leans; what is drawn upright is set down leaning
  M.wood(b, HONEY, 0); const o = b.n; plate(b, out, 1.2, n ? .16 : .02, [hole]);
  for (let i = o; i < b.n; i++) { const x = b.P[i * 3], y = b.P[i * 3 + 1], z = b.P[i * 3 + 2], ny = b.N[i * 4 + 1] / 127, nz = b.N[i * 4 + 2] / 127, nx = b.N[i * 4] / 127; b.P[i * 3 + 2] = z + backZ(y); const m = F.nrm([nx, ny - 0, nz + ny * -BACK.tilt * 0]); b.N[i * 4] = m[0] * 127; b.N[i * 4 + 1] = m[1] * 127; b.N[i * 4 + 2] = m[2] * 127; if (abs(nz) > .5) { b.U[i * 2] = x; b.U[i * 2 + 1] = y; } else { b.U[i * 2] = z + 11; b.U[i * 2 + 1] = abs(nx) > .5 ? y : x; } }
  // carved around the heart: a line, and two sprigs below it
  if (n > 1) for (const s of [1]) { M.wood(b, DARK, 1); const ring2 = heart(hs * 1.32, 60, 0, hy - .1); tube(b, [...ring2, ring2[0]].map(([x, y]) => [x, y, backZ(y) + .6 * s]), .11, 6, 0); for (const e of [1, -1]) { tube(b, curve([[0, 25.4, 0], [e * 1.2, 26.6, 0], [e * 2.9, 27.3, 0], [e * 4.3, 26.5, 0], [e * 4.4, 25.2, 0], [e * 3.5, 24.9, 0]], 6).map(([x, y]) => [x, y, backZ(y) + .6]), t => .17 - .08 * t, 6, 2); for (const [x, y, a] of [[1.7, 27.6, .5], [2.7, 28, 0], [2.0, 25.9, 2.6], [3.4, 26.2, 2.2]]) set(b, e * x, y, backZ(y) + .6, 0, 0, -e * a, 1, () => ball(b, [0, .3, 0], [.26, .62, .1], 8, 6)); } set(b, 0, 25.2, backZ(25.2) + .62, 0, 0, 0, 1, () => ball(b, [0, 0, 0], [.42, .42, .16], 12, 6)); }
  // the seat: wider in front, its edges rounded, a little hollow
  const seat = soft([[-8.6, -12.2], [-9.7, -13.4], [-9.6, -15.6], [-8.0, -29.6], [-6.8, -31.6], [-3, -32.2], [3, -32.2], [6.8, -31.6], [8.0, -29.6], [9.6, -15.6], [9.7, -13.4], [8.6, -12.2], [3.4, -11.7], [-3.4, -11.7], [-8.6, -12.2]], [1, 3, 5][n]).slice(0, -1).map(p => [p[0], -p[1]]);
  M.wood(b, HONEY, 1); along(b, [1, 0, 0], () => set(b, 0, CHAIR.seat - .8, 0, 0, PI / 2, 0, 1, () => plate(b, seat.slice().reverse(), 1.6, n ? .3 : .05)), 2.5);
  // the legs stand apart; one sees the end of each in the seat, split by a wedge
  for (const [x, z, u, w] of [[-7.2, -28.2, -9.9, -33.6], [7.2, -28.2, 9.9, -33.6], [-7.9, -15.2, -10.2, -9.8], [7.9, -15.2, 10.2, -9.8]]) {
    const at = t => [lerp(u, x, t), lerp(-.7, 18.05, t), lerp(w, z, t)]; M.wood(b, DARK, 1); tube(b, Array.from({ length: n > 1 ? 12 : 4 }, (_, i, l) => at(i / ((n > 1 ? 12 : 4) - 1))), t => .82 + .42 * sin(min(1, t * 1.15) * PI) ** .8, N, 0); if (n) { M.wood(b, 0xc99a62, 2); put(b, x, 18.0, z, .4, () => { lid(b, .09, .8, 16, { rows: [0, .85, 1], dish: -.05 }); M.wood(b, DARK, 1); bev(b, -.8, .02, -.09, .8, .16, .09, .03); }); }
  }
  if (n) cushion(b, R, n);
}
// on the seat lies a knitted cushion with a button in the middle
function cushion(b, R, n) {
  const N = n > 1 ? 48 : 20, f = s => (u, v) => { const a = s * u * TAU, e = v, q = 1 / (abs(cos(a)) ** 5 + abs(sin(a)) ** 5) ** .2, r = 7.1 * q * sin(e * PI / 2); return [cos(a) * r, 19.25 + s * (1.05 * cos(e * PI / 2) ** .7 - .5 * (1 - e) ** 6 * (s > 0 ? 1 : 0)), -21.4 + sin(a) * r * .92]; };
  for (const s of [1, -1]) { M.wool(b, 0xb3241f, 0); const o = b.n; skin(b, N, n > 1 ? 12 : 6, (u, v) => f(s)(u, max(.001, v)), { round: 1 }); for (let i = o; i < b.n; i++) { b.U[i * 2] = b.P[i * 3]; b.U[i * 2 + 1] = b.P[i * 3 + 2]; } }
  M.wool(b, 0xf0e8d6, 2); tube(b, Array.from({ length: N + 1 }, (_, i) => { const a = i / N * TAU, q = 7.12 / (abs(cos(a)) ** 5 + abs(sin(a)) ** 5) ** .2; return [cos(a) * q, 19.25, -21.4 + sin(a) * q * .92]; }), .22, 7, 0); M.wood(b, PEG, 1); ball(b, [0, 19.86, -21.4], [.6, .22, .6], 14, 8);
  if (n > 1) for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { M.wool(b, 0xf0e8d6, 2); ball(b, [i * 6.4, 19.1, -21.4 + j * 5.9], .3, 8, 6); for (let k = 0; k < 12; k++) { const a = R() * TAU, r = .5 * R(); tube(b, [[i * 6.5, 19, -21.4 + j * 6], [i * 6.9 + cos(a) * r, 18.6, -21.4 + j * 6.3 + sin(a) * r], [i * 7.0 + cos(a) * r * 1.3, 18.16, -21.4 + j * 6.4 + sin(a) * r * 1.3]], .05, 4, 2); } }
}

// ---- a cushion that fell down on the meadow. Whoever lands on it flies as high as the table
export const PILLOW = { r: 6.6, top: 3.3 };
export function pillow(b, R, n) {
  const N = n > 1 ? 26 : n ? 12 : 6, w = PILLOW.r, f = s => (u, v) => { const p = lerp(-1, 1, u), q = lerp(1, -1, v) * s, e = (1 - p ** 4) * (1 - q ** 4), pull = 1 - .07 * (1 - abs(p * q)) * max(p * p, q * q); return [p * w * pull, 1.45 + s * 1.9 * max(0, e) ** .62 - s * .16 * max(0, 1 - (p * p + q * q) * 9), q * w * pull * s * s]; };
  for (const s of [1, -1]) { const k = b.n; M.wool(b, 0x2f5f9a, 0); skin(b, N, N, f(s), { pen: n ? (u, v) => { const c = max(abs(u - .5), abs(v - .5)); M.wool(b, c > .42 ? 0x24507f : c > .30 ? 0xf0e6d0 : c > .2 ? 0xc23a30 : c > .1 ? 0xf0e6d0 : 0x2f5f9a, 0); } : undefined }); for (let i = k; i < b.n; i++) { b.U[i * 2] = b.P[i * 3]; b.U[i * 2 + 1] = b.P[i * 3 + 2]; } }
  if (!n) return; M.wool(b, 0xf0e6d0, 2); const m = N * 4; tube(b, Array.from({ length: m + 1 }, (_, i) => { const t = i / m * 4 % 4, k = Math.floor(t), e = lerp(-1, 1, t - k), [p, q] = [[1, e], [-e, 1], [-1, -e], [e, -1]][k], g = 1 - .07 * (1 - abs(p * q)); return [p * w * g, 1.45, q * w * g]; }), .24, 7, 0);
  for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { ball(b, [i * w, 1.42, j * w], .38, 10, 7); if (n > 1) for (let k = 0; k < 20; k++) { const a = R() * TAU, r = .7 * Math.sqrt(R()); tube(b, [[i * w, 1.4, j * w], [i * (w + .8) + cos(a) * r * .6, 1.05, j * (w + .8) + sin(a) * r * .6], [i * (w + 1.5) + cos(a) * r, .1 + R() * .2, j * (w + 1.5) + sin(a) * r]], .06, 4, 2); } }
}

// ---- the folding rule: one part lies on the table, five lean down to the meadow, the last lies in the grass. It has been put there to see how tall people are
export function rule(b, n) {
  const { w, t } = RULE; let run = 0; for (let i = 0; i < RULER.length - 1; i++) {
    const p = RULER[i], q = RULER[i + 1], d = F.nrm(F.sub(q, p)), s = i % 2 ? .085 : -.085, up = [0, d[2], -d[1]], L = hypot(...F.sub(q, p)), a = F.add(F.add(p, F.mul(up, s)), F.mul(d, -.5)), e = F.add(F.add(q, F.mul(up, s)), F.mul(d, .5)), o = b.n; M.wood(b, 0xd2a868, 3); beam(b, a, e, w * 2, t, .04);
    for (let k = o; k < b.n; k++) { const v = [b.P[k * 3] - p[0], b.P[k * 3 + 1] - p[1], b.P[k * 3 + 2] - p[2]]; b.U[k * 2] = (b.N[k * 4 + 1] / 127 * up[1] + b.N[k * 4 + 2] / 127 * up[2] > .5 ? 1 : 3) * v[0]; b.U[k * 2 + 1] = run + v[0] * d[0] + v[1] * d[1] + v[2] * d[2]; }
    // its joints are brass, and every tenth of its numbers is red
    if (n) { M.metal(b, 0xd2a24a, 2); for (const c of i ? [p] : [p, q]) { const g = F.add(c, F.mul(up, .17 + abs(s))), o = b.v(F.add(g, F.mul(up, .05)), up); for (let k = 0; k <= 16; k++) { const u = k / 16 * TAU; b.v([g[0] + cos(u) * .42, g[1] + sin(u) * .42 * d[1], g[2] + sin(u) * .42 * d[2]], F.nrm([cos(u) * .5, up[1], up[2]])); if (k) b.I.push(o, o + k + 1, o + k); } } }
    if (n > 1) for (let k = Math.ceil((run + .5) / .4); k * .4 < run + L - .5; k++) { const ten = k % 10 === 0, g = F.add(F.add(p, F.mul(d, k * .4 - run)), F.mul(up, s + t / 2)); M.wood(b, ten ? 0xb01818 : 0x16120e, 1); set(b, g[0], g[1], g[2], 0, atan2(d[2], -d[1]), 0, 1, () => letters(b, String(k), 0, ten ? -.13 : -.07, 0, ten ? .3 : .15, { t: .02, w: ten ? .24 : .3 })); }
    run += L;
  }
}

// ---- under the table: a pair of slippers of checked felt, one of them lived in
export function slipper(b, R, n, kid = 1) {
  const N = n > 1 ? 22 : 9, len = 5.5, W = t => (1.62 + .5 * smooth(.35, .72, t) + .1 * smooth(.25, 0, t)) * max(0, 1 - abs(2 * t - 1) ** 3.4) ** .5, H = t => lerp(2.65, 1.25, smooth(.45, 1, t)) * max(.02, 1 - max(0, (t - .8) / .2) ** 2.4) ** .5, z = t => lerp(-len, len, t), bow = t => kid * .28 * sin(t * PI);
  const side = s => Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return [s * W(t) + bow(t), z(t)]; }), sole = [...side(1), ...side(-1).reverse()].filter((p, i, l) => { const q = l[(i + 1) % l.length]; return hypot(p[0] - q[0], p[1] - q[1]) > .02; });
  M.felt(b, 0x3a2c22); set(b, 0, .22, 0, 0, PI / 2, 0, 1, () => plate(b, sole.map(p => [p[0] * 1.05, -p[1] * 1.02]).reverse(), .44, .08));
  const check = (u, v, i, j) => M.felt(b, i % 4 === 0 && j % 4 === 0 ? 0x6b3a26 : i % 4 === 0 || j % 4 === 0 ? 0x94603c : 0xb98a5a);
  // the cap over the toes
  for (const s of [1, -1]) skin(b, N, N, (u, v) => { const t = lerp(.46 - .06 * sin(u * PI), .999, v), a = (s > 0 ? u : 1 - u) * PI, w = W(t) * (s > 0 ? 1 : .93), h = H(t) * (s > 0 ? 1 : .94); return [cos(a) * w + bow(t), .4 + (max(0, sin(a)) ** .72) * h, z(t)]; }, { pen: s > 0 ? (u, v, i, j) => check(u, v, i, j) : () => M.wool(b, 0xf0e4cc, 1) });
  // the wall round the heel, its rim bound with red
  const heel = (u, v, k) => { const e = lerp(-1, 1, u), t = .5 * abs(e) ** 1.0 * 1.0, s = e < 0 ? 1 : -1, tt = max(.004, t), w = W(tt), lean = .22 * v * v, top = 1.75 + .75 * abs(e) ** 3; return [s * (w * k - lean * min(1, w)) + bow(tt), .4 + v * top, z(tt) + lean * (1 - abs(e)) + (1 - k) * 1.2 * (1 - abs(e))]; };
  for (const s of [1, -1]) skin(b, N * 2, n > 1 ? 7 : 3, (u, v) => heel(s > 0 ? u : 1 - u, v, s > 0 ? 1 : .94), { pen: s > 0 ? check : () => M.wool(b, 0xf0e4cc, 1) });
  M.wool(b, 0xb3241f, 1); tube(b, Array.from({ length: N * 2 + 1 }, (_, i) => heel(i / N / 2, 1, .97)), .13, 6, 3); tube(b, Array.from({ length: 13 }, (_, i) => { const u = i / 12, t = .46 - .06 * sin(u * PI), a = (1 - u) * PI; return [cos(a) * W(t) * .97 + bow(t), .4 + max(0, sin(a)) ** .72 * H(t) * .985, z(t)]; }), .13, 6, 3);
  if (n) { bobble(b, R, [bow(.62), .4 + H(.62) + .35, z(.62)], .8, 0xb3241f, n, 170); }
}

// ---- a ball of red wool: bands of thread laid round it in all directions
export const BALL = 3.2;
export function yarn(b, R, n, r = BALL, hex = 0xb3241f) {
  const N = n > 1 ? 44 : n ? 20 : 10; M.wool(b, hex, 2); if (!n) return ball(b, [0, r, 0], r, 10, 7);
  for (let i = 0; i < 11; i++) {
    const y = 1 - 2 * ((i * .618 + .3) % 1), a = i * 2.4, q = Math.sqrt(1 - y * y), A = [cos(a) * q, y, sin(a) * q], S = F.nrm(F.cross(A, abs(A[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), W = F.cross(A, S), rr = r * (.955 + .0045 * i), w = i < 8 ? .62 : .34;
    skin(b, N, n > 1 ? 8 : 3, (u, v) => { const t = u * TAU, e = lerp(-w, w, v), d = F.add(F.mul(F.add(F.mul(S, cos(t)), F.mul(W, sin(t))), cos(e)), F.mul(A, sin(e))), h = rr * (1 + .018 * cos(e / w * PI / 2)); return [d[0] * h, r + d[1] * h, d[2] * h]; }, { round: 1 });
  }
}
// ---- what has fallen down over the years: a pencil, a coin, a coat button, two cherries, crumbs as large as footballs [x, z, turn]. The hens know where to look
export const FALLEN = { pencil: [-4.6, 7.2, 1.15], coin: [12.6, 6.4], button: [16.2, 1.8], cherries: [8.6, 11.2], crumbs: [[2.2, 3.4, .62], [3.5, 4.5, .4], [1.0, 4.9, .34], [2.9, 1.9, .26], [4.6, 3.1, .22], [.4, 3.0, .2]] };
export function fallen(b, R, n) {
  const { pencil: [px, pz, pa], coin, button, cherries, crumbs } = FALLEN, hex = (r, z) => Array.from({ length: 12 }, (_, i) => { const a = -(i + .5) / 6 * PI, q = i % 2 ? r : r * .866; return [cos(a) * q, .15 + sin(a) * q, z(q)]; });
  // the pencil: six sides, lacquer that ends in scallops where it was sharpened, a brass collar, a rubber that has been used a lot
  set(b, px, 0, pz, pa, 0, 0, 1, () => {
    const L = 3.4, k = 7.2; M.glaze(b, 0x2f6a4a, 0); loft(b, [hex(.17, () => -L + .5), hex(.17, () => 0), hex(.17, q => L - q * k)], 0); M.wood(b, PALE, 2); loft(b, [hex(.17, q => L - q * k), hex(.045, () => L - .3)], 0); M.glaze(b, 0x24262a, 0); loft(b, [hex(.045, () => L - .3), hex(.012, () => L)], 2);
    M.metal(b, 0xd2a24a, 2); tube(b, [[0, .15, -L + .52], [0, .15, -L + .4], [0, .15, -L + .34], [0, .15, -L + .22], [0, .15, -L + .16], [0, .15, -L + .02]], t => .165 + .012 * (Math.round(t * 5) % 2), n > 1 ? 14 : 7, 3); M.wax(b, 0xd9808a); tube(b, [[0, .15, -L + .04], [0, .15, -L - .22], [0, .145, -L - .3], [0, .14, -L - .33]], t => .15 * (t < .7 ? 1 : t < .9 ? .84 : .4), n > 1 ? 14 : 7, 2);
    if (n > 1) { M.wood(b, 0xe8c060, 1); set(b, 0, .15 + .149, -.9, PI / 2, PI / 2, 0, 1, () => letters(b, 'VALDORNE  2B', 0, -.05, 0, .1, { t: .004, w: .16 })); }
  });
  // shavings from the last time it was sharpened
  if (n) for (const [x, z, a, r] of [[1.9, 1.2, .4, .34], [2.5, .3, 2.2, .26], [1.3, .1, 4.1, .3]]) set(b, px + x, .02, pz + z, a, .2, .1, 1, () => { M.wood(b, PALE, 2); const f = o => (u, v) => { const e = lerp(0, 4.6, u), q = r * (.35 + .16 * e) + o; return [cos(e) * q * (1 - .25 * v), .02 + v * r * .8 + .03 * e, -sin(e) * q * (1 - .25 * v)]; }; skin(b, n > 1 ? 22 : 9, 2, f(0), { both: 1 }); M.glaze(b, 0x2f6a4a, 0); skin(b, n > 1 ? 22 : 9, 1, (u, v) => f(.004)(u, .94 + v * .08), { both: 1 }); });
  // a coin, one edge in the grass, a button with four holes and the thread that was not strong enough
  set(b, coin[0], .09, coin[1], .7, -.16, .05, 1, () => { M.metal(b, 0xc98a4a, 2); pot(b, [[.01, -.05], [.40, -.05], [.44, -.03], [.44, .03], [.42, .05], [.37, .05], [.36, .03], [.01, .03]], n > 1 ? 44 : 14); if (n > 1) { M.metal(b, 0xb0743a, 2); set(b, 0, .032, 0, 0, PI / 2, 0, 1, () => letters(b, '1', 0, -.17, 0, .34, { t: .02, w: .2 })); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; if (abs(a - 4.712) > .3) ball(b, [cos(a) * .29, .034, -sin(a) * .29], [.03, .012, .018], 6, 4); } } });
  set(b, button[0], .1, button[1], 0, .1, -.12, 1, () => { const l = [[.2, .02], [.3, .06], [.44, .1], [.52, .09], [.55, .04], [.55, -.02], [.5, -.06], [.01, -.07]]; M.glaze(b, 0x8a3a2a, 0); pot(b, l.slice().reverse(), n > 1 ? 40 : 14); set(b, 0, .01, 0, 0, PI / 2, 0, 1, () => plate(b, round(.215, n > 1 ? 26 : 12), .05, .004, n ? [[.075, .075], [-.075, .075], [-.075, -.075], [.075, -.075]].map(([x, y]) => round(.035, 10, x, y).reverse()) : undefined)); if (n > 1) { M.wool(b, 0xe8dcc0, 2); tube(b, curve([[-.075, .0, -.075], [-.04, .075, -.03], [.075, .02, .075], [.16, .12, .2], [.46, .16, .34], [.72, -.06, .4], [.9, -.08, .7]], 6), .014, 5, 3); } });
  // two cherries on one stem
  { const [x, z] = cherries, r = .44; for (const [u, w, a] of [[0, 0, .3], [.92, .34, 2.4]]) { M.glaze(b, 0x7a0f18, 0); const N = n > 1 ? 30 : 10; set(b, x + u, r * .92, z + w, a, .25, .2, 1, () => skin(b, N, n > 1 ? 20 : 7, (p, q) => { const e = lerp(-PI / 2, PI / 2, q), h = -p * TAU, dip = 1 - .30 * smooth(.72, 1, sin(e)) , cr = 1 - .05 * smooth(.35, 0, abs(p - .5) * 6) * cos(e); return [cos(h) * cos(e) * r * cr, sin(e) * r * dip * .98, sin(h) * cos(e) * r * cr]; }, { round: 1 })); }
    M.petal(b, 0x6a7a2a, 2); const top = [x - .5, 1.55, z + 1.5]; for (const [u, w] of [[.06, .04], [.98, .38]]) tube(b, curve([[x + u, r * 1.6, z + w], [x + u * .8 - .1, 1.25, z + w * .7 + .5], top], 7), t => .028 + .02 * smooth(.8, 1, t), n > 1 ? 7 : 4, 3); if (n) { M.petal(b, 0x4f7a30, 1); set(b, top[0], top[1], top[2], 2.6, .5, .1, 1, () => skin(b, 6, 9, (p, q) => { const e = (p - .5) * 2, w = .42 * sin(min(1, q * 1.04) * PI) ** .8 * (1 - .3 * q); return [e * w, .12 * abs(e) - .3 * q * q, q * 1.5]; }, { both: 1 })); } }
  // crumbs of the last loaf
  for (const [x, z, r] of crumbs) { M.crumb(b, 0xead9b4, 2); F.stone(b, [x, r * .62, z], [r, r * .8, r * .9], R, { n: n > 1 ? 18 : 8, m: n > 1 ? 12 : 5, cuts: 5, rag: .2 }); if (r > .3) { M.crust(b, 0xc07a34, 2); F.stone(b, [x + r * .3, r * .95, z - r * .2], [r * .62, r * .34, r * .6], R, { n: n > 1 ? 14 : 7, m: n > 1 ? 9 : 5, cuts: 3, rag: .08 }); } }
}
// a hat for a rock: h high, r wide; the thread that is left over goes on from its edge
export function hat(b, R, n, r = 3.1, h = 4.4) {
  const N = n > 1 ? 56 : n ? 24 : 10, k = [1, 3, 5][n]; M.wool(b, 0xb3241f, 1); pot(b, soft([[r * .98, -.1], [r * 1.07, .1], [r * 1.09, .7], [r * 1.02, 1.12], [r * .96, 1.1]], k), N);
  M.wool(b, 0xb3241f, 0); pot(b, soft([[r * .97, 1.05], [r * 1.0, 1.5], [r * .93, 2.5], [r * .68, h * .8], [r * .3, h * .97], [.02, h]], k), N); M.wool(b, 0xf0e6d0, 0); pot(b, soft([[r * .985, 1.75], [r * .975, 2.05], [r * .955, 2.35]], k), N);
  bobble(b, R, [0, h + .4, 0], .92, 0xf0e6d0, n, 240);
}
export { hoop, loft };
