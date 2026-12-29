// The Nine Basins: a warm spring high on a green slope has built nine white bowls of stone, one below the other, and runs from each into the next.
// Stairs of larch go up beside them, five cabins stand on the deck at the foot, a bear has the seventh basin, and below the fifth there is a tenth.
import { KIND } from '../../game/fx.js';
import { asin } from '../../core/exact.js';
import { rng } from '../../core/util.js';
import { Spot, steps } from './valdorne_kit.js';
import { AT, NINE, SPILL, STAIR } from './valdorne_at.js';
import * as F from './valdorne_fine.js';
import * as P from './valdorne_pens.js';
import * as Q from './valdorne_parts.js';
import { ball, disc, hoop, tube, turned } from './valdorne_shapes.js';
import { blob, limb, parts, su } from './valdorne_blob.js';
import { outline, thin, wall } from './valdorne_solid.js';
import { bear, ibex, marmot, placed, salamander } from './valdorne_animals.js';
import { calc, film } from './valdorne_calc.js';
import { drop, mist, sheet } from './valdorne_water.js';
const { TAU, bev, beam, boards, clamp, cos, lerp, noise, sin, smooth, vary } = F, { put } = Q;
const root = Math.sqrt, hyp = (x, z) => root(x * x + z * z);

// ---- where everything is
// a bowl: middle, half as wide and half as deep, height of its water, number, and the direction in which its water leaves
function bowlOf([x, z, a, b, L], k, out, to) {
  const u = out ? (out[0] - x) / a : -.1, v = out ? (out[1] - z) / b : 1, l = hyp(u, v), fine = Math.min(1, b / 5);
  return { x, z, a, b, L, k, out, to, ux: u / l, uz: v / l, fine, deep: 2.2 * fine };
}
const BIG = NINE.map((q, i) => bowlOf(q, i, SPILL[i], NINE[i + 1]?.[4])), FIFTH = BIG[4];
// a point of the rim in direction t, o metres outside of it, and which way is out there: a waving line of small lobes, smooth only where the water leaves
function rim(q, t, o = 0) {
  const c = cos(t), s = sin(t), f = smooth(.985, .8, c * q.ux + s * q.uz), nx = c / q.a, nz = s / q.b, l = hyp(nx, nz);
  const w = 1 + f * (.07 * sin(3 * t + 2.1 * q.k) + .05 * sin(5 * t + 4.7 * q.k) + .035 * sin(8 * t + q.k));
  const h = lerp(.15, .42 * q.fine * root(Math.abs(sin(6 * t + 1.3 * q.k))), f) + o;
  return [q.x + c * q.a * w + nx / l * h, q.z + s * q.b * w + nz / l * h, nx / l, nz / l];
}
// how far outside of a bowl a point lies, about in metres
const off = (q, x, z) => (hyp((x - q.x) / q.a, (z - q.z) / q.b) - 1) * Math.min(q.a, q.b);
// how much a place at the rim belongs to the tongue of stone on which the water runs down
function tongue(q, x, z) {
  if (!q.out || z < q.z) return 0;
  const [X, Z, u, w] = q.out, l = hyp(u - X, w - Z);
  return smooth(2.1, .85, Math.abs((x - X) * (w - Z) - (z - Z) * (u - X)) / l);
}
// how far out that tongue has come when the share v of its height lies behind: the slide goes the same way
const inv = v => .5 - sin(asin(clamp(1 - 2 * v, -1, 1)) / 3);

// ---- the stone
// a bowl as a net that runs from the middle of its floor over the rim and down its front. n: pieces all round, m: rows on the floor, w: rows down the wall
// g: the measured ground, hole(x, y, z): where the wall is left open. The four numbers of the pen: see valdorne_calc.js
const LIP = [[.07, .1], [.2, .17], [.36, .13], [.5, -.02]];
function stone(b, q, g, n, m, w, hole) {
  const top = m + 2, J = m + LIP.length + w + 1, X = new Float32Array(J * n * 3), C = [], K = Math.round(q.a * 2.5) / 2;
  for (let i = 0; i < n; i++) {
    const t = i / n * TAU, [ex, ez, nx, nz] = rim(q, t), T = tongue(q, ex, ez), H = q.L - g(ex + nx * .5, ez + nz * .5), W = smooth(.15, 1.1, H), h = clamp(H / 3, 0, 1);
    const pipe = root(Math.abs(sin(t * K * 2 + 2 * noise(t * 5, q.k, 1)))), set = (j, x, y, z, c) => { const o = (j * n + i) * 3; X[o] = x; X[o + 1] = y; X[o + 2] = z; C[j * n + i] = c; };
    for (let j = 0; j <= m; j++) {
      const r = 1 - (1 - j / m) ** 1.4, x = lerp(q.x, ex, r), z = lerp(q.z, ez, r), y = q.L + .03 - q.deep * (1 - r ** 3.4) - .2 * q.fine * noise(x * .9, q.k, z * .9) * (1 - r);
      set(j, x, Math.max(y, g(x, z) + .07), z, [255, 90 * smooth(.88, 1, r) * noise(t * 9, q.k, 2), 0, 255]);
    }
    LIP.forEach(([o, up], k) => {
      const e = o * (.8 + .5 * noise(t * 17, k, q.k)), x = ex + nx * e, z = ez + nz * e, y = q.L + lerp(up * (.7 + .6 * noise(t * 23, 3, q.k)), .012 - o * .08, T);
      set(m + 1 + k, x, Math.max(y, g(x, z) + .06), z, [255 * Math.max(T, .3 + .6 * W), 150 * noise(t * 13, 2, q.k), 60 * (1 - W), k < 2 ? 0 : 40 * W * (k - 1)]);
    });
    for (let j = 1; j <= w; j++) {
      // the front is hollow below the lip, runs down in pipes and stands on a broad foot; the shore at the back lies on the slope and ends in the grass
      const s = j / w, y1 = q.L - .02 - s * (H + .4), hollow = h * smooth(0, .07, s) * smooth(.5, .14, s);
      const o1 = .5 - .3 * hollow + .34 * h * smooth(.02, .3, s) * (pipe - .6) + 1.2 * clamp(H / 6, 0, 1) * smooth(.4, 1, s) ** 2 + .9 * h * (noise(ex * .6, y1 * .4, ez * .6) - .5) * smooth(0, .3, s);
      const o0 = .5 + s * (1.3 + 1.5 * noise(t * 3.7, 5, q.k)) * q.fine, y0 = g(ex + nx * o0, ez + nz * o0) + lerp(.07, -.3, smooth(.6, 1, s));
      let o = lerp(o0, o1, W), y = lerp(y0, y1, W);
      if (T) { const fall = q.L - q.to, y2 = q.L - .03 - s * (fall + .5); o = lerp(o, .34 + 3.1 * inv((q.L - y2) / fall), T); y = lerp(y, y2, T); }
      const x = ex + nx * o, z = ez + nz * o; if (j === w && T < .5) y = Math.min(y, g(x, z) - .3);
      const run = smooth(.34, .58, noise(t * 8 + q.k, y * .1, 3) * .65 + noise(t * 27, y * .22, 5) * .35), rust = clamp(noise(t * 13 + 3, y * .14, 9) * 1.9 - .62, 0, 1);
      set(m + LIP.length + j, x, y, z, [255 * Math.max(T, W * .95 * run, .2), 255 * rust * (1 - .5 * T), 255 * lerp(.25 + .6 * s, .1 + .6 * smooth(.75, 1, s), W) * (1 - T),
        200 * clamp(W * (.8 * hollow + .4 * (1 - pipe) * smooth(0, .2, s) + .35 * smooth(.7, 1, s)) * (1 - .7 * T), 0, 1)]);
    }
  }
  const at = (i, j) => (clamp(j, 0, J - 1) * n + (i + n) % n) * 3, N = [0, 1, 0], p = [0, 0, 0]; b.k = [0, 0, 0, 0];
  const row = (j, inside) => {
    for (let i = 0; i < n; i++) {
      const a = at(i + 1, j), c = at(i - 1, j), d = at(i, j + 1), e = at(i, j - 1), o = at(i, j), ux = X[a] - X[c], uy = X[a + 1] - X[c + 1], uz = X[a + 2] - X[c + 2];
      const vx = X[d] - X[e], vy = X[d + 1] - X[e + 1], vz = X[d + 2] - X[e + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = root(x * x + y * y + z * z) || 1;
      if (j) { N[0] = x / l; N[1] = y / l; N[2] = z / l; } else { N[0] = N[2] = 0; N[1] = 1; }
      p[0] = X[o]; p[1] = X[o + 1]; p[2] = X[o + 2]; const k = C[j * n + i]; b.c = inside ? [k[0], k[1], k[2], 255] : k; b.v(p, N, q.L, 0);
    }
  };
  // the inside goes up to the crest of the lip, the outside begins there again: only what lies inside is ever seen through water
  for (const [j0, j1] of [[0, top], [top, J - 1]]) {
    const o = b.n; for (let j = j0; j <= j1; j++) row(j, !j0);
    for (let j = j0; j < j1; j++) for (let i = 0; i < n; i++) {
      const e = (i + 1) % n, A = o + (j - j0) * n + i, B = o + (j - j0) * n + e;
      if (hole && j > top && hole((X[at(i, j)] + X[at(e, j + 1)]) / 2, (X[at(i, j) + 1] + X[at(e, j + 1) + 1]) / 2, (X[at(i, j) + 2] + X[at(e, j + 1) + 2]) / 2)) continue;
      if (j) b.I.push(A, B, B + n); b.I.push(A, B + n, A + n);
    }
  }
}
// what drips from the lip has turned to stone: short cones, close together
function fringe(b, q, g, R, n, hole) {
  b.k = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    const [x, z, nx, nz] = rim(q, R() * TAU, .3 + .14 * R()), H = q.L - g(x + nx * .3, z + nz * .3), l = (.1 + .8 * R() ** 2.2) * Math.min(1, H / 5); if (H < 1.2 || tongue(q, x, z) > .1 || hole?.(x, q.L - 1.2, z)) continue;
    b.c = [235, 150 * R(), 0, 70]; F.icicle(b, [x, q.L - .03 - .06 * R(), z], l, .03 + l * .09, R);
  }
}

// ---- small bowls beside the large ones, wherever there is room: [x, z, half as wide, half as deep, height of the water]
const far2 = (x, z, p, q) => { const dx = q[0] - p[0], dz = q[2] - p[2], t = clamp(((x - p[0]) * dx + (z - p[2]) * dz) / (dx * dx + dz * dz), 0, 1); return hyp(x - p[0] - dx * t, z - p[2] - dz * t); };
const stair = (x, z) => { let d = 99; for (let i = 1; i < STAIR.length; i++) d = Math.min(d, far2(x, z, STAIR[i - 1], STAIR[i])); return d; };
function smallOnes(g) {
  const R = rng(4409), l = [];
  for (let i = 0; i < 1500 && l.length < 24; i++) {
    const z = -6 - 108 * R(), x = -24 + 42 * R(), a = 1.1 + 1.8 * R() * R(), c = a * (.7 + .3 * R()), d = Math.min(...BIG.map(q => off(q, x, z)));
    if (d < a + .7 || d > a + 5 || stair(x, z) < a + 1.7 || hyp(x - MOUTH[0], z - MOUTH[2]) < a + 2.6 || l.some(q => hyp(x - q[0], z - q[1]) < a + q[2] + .6)) continue;
    if (BIG.some(q => Math.abs(z - q.z) < 1.8 && x > q.x && x < 16)) continue; // the gangways
    const L = Math.max(g(x, z - c * .9), g(x - a * .7, z - c * .6), g(x + a * .7, z - c * .6)) + .05, h = L - g(x, z + c + .5); if (h < .4 || h > 3) continue;
    l.push([x, z, a, c, L]);
  }
  return l.map((q, i) => bowlOf(q, 20 + i));
}
// the white crust that has spread between the bowls: small steps which follow the ground and run out into the grass
const spread = (l, x, z) => { let m = 0; for (const q of l) { const d = off(q, x, z > q.z ? q.z + (z - q.z) * .55 : z); if (d < 7) m = Math.max(m, 1 - Math.max(0, d) / (1.6 + 4.2 * noise(x * .17, q.k, z * .17))); } return m; };
function crust(b, g, l, x0, z0, x1, z1, e) {
  const n = Math.round((x1 - x0) / e), m = Math.round((z1 - z0) / e), id = new Int32Array((n + 1) * (m + 1)).fill(-1), H = new Float32Array((n + 1) * (m + 1)), S = new Float32Array((n + 1) * (m + 1)); b.k = [0, 0, 0, 0];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const x = x0 + i * e, z = z0 + j * e, a = g(x, z), k = spread(l, x, z), q = a / .62 + 1.7 * noise(x * .35, 1, z * .35), f = q - Math.floor(q);
    H[j * (n + 1) + i] = a + lerp(-.35, .32 + .6 * (smooth(.42, 1, f) - f) + .06 * noise(x * 2, 2, z * 2), smooth(0, .32, k)); S[j * (n + 1) + i] = k;
  }
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const o = j * (n + 1) + i, k = S[o], x = x0 + i * e, z = z0 + j * e; if (k <= 0 || BIG.some(q => off(q, x, z) < -.5)) continue;
    const h = (u, v) => H[clamp(j + v, 0, m) * (n + 1) + clamp(i + u, 0, n)], nx = h(-1, 0) - h(1, 0), nz = h(0, -1) - h(0, 1), w = root(nx * nx + nz * nz + 4 * e * e), run = smooth(.42, .62, noise(x * .5, 3, z * .16) * .7 + noise(x * 1.9, 4, z * .5) * .3);
    b.c = [255 * run * smooth(.1, .5, k), 200 * clamp(noise(x * .4, 6, z * .13) * 1.8 - .7, 0, 1), 255 * smooth(.62, .1, k) * .9, 60 * (1 - 2 * e / w)]; id[o] = b.v([x, H[o], z], [nx / w, 2 * e / w, nz / w], -99, 0);
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = id[j * (n + 1) + i], c = id[j * (n + 1) + i + 1], d = id[(j + 1) * (n + 1) + i + 1], q = id[(j + 1) * (n + 1) + i]; if (a >= 0 && c >= 0 && d >= 0 && q >= 0) b.I.push(a, q, d, a, d, c); }
}
