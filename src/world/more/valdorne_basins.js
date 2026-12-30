// The Nine Basins: a warm spring high on a green slope has built nine white bowls of stone, one below the other, and runs from each into the next.
// Stairs of larch go up beside them, five cabins stand on the deck at the foot, a bear has the seventh basin, and below the fifth there is a tenth.
import { KIND } from '../../game/fx.js';
import { asin, atan2 } from '../../core/exact.js';
import { rng } from '../../core/util.js';
import { Spot, steps } from './valdorne_kit.js';
import { AT, NINE, SPILL, STAIR } from './valdorne_at.js';
import * as F from './valdorne_fine.js';
import * as P from './valdorne_pens.js';
import * as Q from './valdorne_parts.js';
import { ball, disc, hoop, tube, turned } from './valdorne_shapes.js';
import { blob, boulder, parts, su } from './valdorne_blob.js';
import { outline, thin, wall } from './valdorne_solid.js';
import { bear, ibex, marmot, placed, salamander } from './valdorne_animals.js';
import { calc, film } from './valdorne_calc.js';
import { drop, mist, sheet } from './valdorne_water.js';
import { guide, notice } from './valdorne_guide.js';
const { TAU, bev, beam, boards, clamp, cos, lerp, noise, sin, smooth, vary } = F, { put } = Q;
const root = Math.sqrt, hyp = (x, z) => root(x * x + z * z);

// ---- where everything is
// a bowl: middle, half as wide and half as deep, height of its water, number, and the direction in which its water leaves
function bowlOf([x, z, a, b, L], k, out, to) {
  const u = out ? (out[0] - x) / a : -.1, v = out ? (out[1] - z) / b : 1, l = hyp(u, v), fine = Math.min(1, b / 5);
  return { x, z, a, b, L, k, out, to, ux: u / l, uz: v / l, fine, deep: (k === 5 ? 2.4 : 1.3) * fine };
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
// the height of its floor there
const floorOf = (q, x, z) => q.L + .03 - q.deep * (1 - Math.min(1, hyp((x - q.x) / q.a, (z - q.z) / q.b)) ** 3.4) - .08 * q.fine;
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
  const at = (i, j) => (clamp(j, 0, J - 1) * n + (i + n) % n) * 3, N = [0, 1, 0], p = [0, 0, 0], L = q.L + (b.t?.[1] ?? 0); b.k = [0, 0, 0, 0];
  const row = (j, inside) => {
    for (let i = 0; i < n; i++) {
      const a = at(i + 1, j), c = at(i - 1, j), d = at(i, j + 1), e = at(i, j - 1), o = at(i, j), ux = X[a] - X[c], uy = X[a + 1] - X[c + 1], uz = X[a + 2] - X[c + 2];
      const vx = X[d] - X[e], vy = X[d + 1] - X[e + 1], vz = X[d + 2] - X[e + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = root(x * x + y * y + z * z) || 1;
      if (j) { N[0] = x / l; N[1] = y / l; N[2] = z / l; } else { N[0] = N[2] = 0; N[1] = 1; }
      p[0] = X[o]; p[1] = X[o + 1]; p[2] = X[o + 2]; const k = C[j * n + i]; b.c = inside ? [k[0], k[1], k[2], 255] : k; b.v(p, N, L, 0);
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
  const n = Math.round((x1 - x0) / e), m = Math.round((z1 - z0) / e), ex = (x1 - x0) / n, ez = (z1 - z0) / m, W = n + 3, id = new Int32Array(W * (m + 3)).fill(-1), H = new Float32Array(W * (m + 3)), S = new Float32Array(W * (m + 3)); b.k = [0, 0, 0, 0];
  // one row more all round: neighbouring pieces meet in the same light
  for (let j = -1; j <= m + 1; j++) for (let i = -1; i <= n + 1; i++) {
    const x = x0 + i * ex, z = z0 + j * ez, a = g(x, z), k = spread(l, x, z), q = a / .62 + 1.7 * noise(x * .35, 1, z * .35), f = q - Math.floor(q), o = (j + 1) * W + i + 1;
    H[o] = a + lerp(-.35, .32 + .6 * (smooth(.42, 1, f) - f) + .06 * noise(x * 2, 2, z * 2), smooth(0, .32, k)); S[o] = k;
  }
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const o = (j + 1) * W + i + 1, k = S[o], x = x0 + i * ex, z = z0 + j * ez; if (k <= 0 || BIG.some(q => off(q, x, z) < -.5)) continue;
    const nx = (H[o - 1] - H[o + 1]) / ex, nz = (H[o - W] - H[o + W]) / ez, w = root(nx * nx + nz * nz + 4), run = smooth(.42, .62, noise(x * .5, 3, z * .16) * .7 + noise(x * 1.9, 4, z * .5) * .3);
    b.c = [255 * run * smooth(.1, .5, k), 200 * clamp(noise(x * .4, 6, z * .13) * 1.8 - .7, 0, 1), 255 * smooth(.62, .1, k) * .9, 60 * (1 - 2 / w)]; id[o] = b.v([x, H[o], z], [nx / w, 2 / w, nz / w], -99, 0);
  }
  for (let j = 1; j <= m; j++) for (let i = 1; i <= n; i++) { const o = j * W + i, a = id[o], c = id[o + 1], d = id[o + W + 1], q = id[o + W]; if (a >= 0 && c >= 0 && d >= 0 && q >= 0) b.I.push(a, q, d, a, d, c); }
}

// ---- the hollow below the fifth bowl, behind its curtain of water. MOUTH: the middle of its entrance, OUT: which way that looks, BACK: where it ends
const MOUTH = [1.9, 0, -55], OUT = [.376, .927], BACK = [-5.3, 0, -60.3];
const share = (x, z) => { const u = BACK[0] - MOUTH[0], w = BACK[2] - MOUTH[2]; return clamp(((x - MOUTH[0]) * u + (z - MOUTH[2]) * w) / (u * u + w * w), 0, 1); };
function hollow(g) {
  const lo = g(MOUTH[0], MOUTH[2]) + .12, hi = g(BACK[0], BACK[2]) + .2, CEIL = FIFTH.L - 2.75;
  const floor = (x, z) => Math.max(lerp(lo, hi, share(x, z)), g(x, z) + .1);
  // along the passage and across it
  const along = (x, z) => (x - MOUTH[0]) * OUT[0] + (z - MOUTH[2]) * OUT[1], across = (x, z) => (x - MOUTH[0]) * OUT[1] - (z - MOUTH[2]) * OUT[0];
  const oval = (x, y, z) => (hyp(across(x, z) / .98, (y - lo - 1.1) / 1.5) - 1) * .98;
  const cave = (x, y, z) => {
    const r = (hyp((x + 2.7) / 6.1, (z + 58.6) / 3.2) - 1) * 3.2 + (noise(x * .7, y * .45, z * .7) - .5) * 1.1 + (noise(x * 2.1, y * .8, z * 2.1) - .5) * .3;
    const top = y - CEIL + 1.5 * noise(x * .5 + 9, 2, z * .5) + .5 * noise(x * 1.7, 4, z * 1.7);
    return Math.max(su(-su(-r, -top, .9), Math.max(oval(x, y, z), -2.7 - along(x, z)), .4), floor(x, z) + .07 * noise(x * 1.7, 1, z * 1.7) - y);
  };
  const hole = (x, y, z) => oval(x, y, z) < .12 && along(x, z) > -2;
  return { lo, hi, floor, cave, hole, oval, along, across };
}
// its walls, seen from inside; the frame of dripstone round the entrance; stone that hangs and stone that stands
const shade = k => (x, y, z, nx, ny) => { const w = noise(x * .9, y * .3, z * .9); return [120 + 130 * w, 255 * clamp(noise(x * .6, y * .2, z * .6) * 1.7 - .7, 0, 1), ny > .5 ? 20 : 0, k]; };
function grotto(b, S, R, part) {
  const pen = shade(120); b.k = [0, 0, 0, 0];
  blob(b, S.cave, [-9.6, S.lo - .4, -63], [4.6, 35.6, -53.6], .24, { flip: 1, L: 2, part, pen: (x, y, z, nx, ny, nz) => { b.c = pen(x, y, z, nx, ny); }, keep: (x, y, z) => S.along(x, z) < .62 });
}
function mouth(b, S, R) {
  const pen = shade(40); b.k = [0, 0, 0, 0];
  const ring = (x, y, z) => {
    const e = S.oval(x, y, z), w = S.along(x, z) - .55, k = .24 + .16 * noise(x * 1.3, y * 1.1, z * 1.3) + .1 * noise(x * 4, y * 1.4, z * 4);
    return Math.max(root(Math.max(Math.abs(e - .1) - k + .12, 0) ** 2 + Math.max(Math.abs(w) - .5, 0) ** 2) - .12, S.lo - .5 - y);
  };
  blob(b, ring, [-.2, S.lo - .5, -56.6], [4.4, S.lo + 3.4, -52.6], .13, { L: 1.8, pen: (x, y, z, nx, ny) => { b.c = pen(x, y, z, nx, ny); } });
  for (let i = 0; i < 26; i++) { // teeth of an old giant, all of them soft
    const a = (R() - .5) * 1.9, w = .1 + R() * .9, x = MOUTH[0] + OUT[1] * sin(a) + OUT[0] * w, z = MOUTH[2] - OUT[0] * sin(a) + OUT[1] * w; b.c = [240, 120 * R(), 0, 60];
    F.icicle(b, [x, S.lo + 1.1 + 1.44 * cos(a) - .02, z], .12 + .42 * R() * R(), .035 + .02 * R(), R);
  }
}
const cone = (b, x, y, z, h, r, k) => turned(b, [[r * 1.5, y - .1], [r * 1.1, y + h * .12], [r * .8, y + h * .3], [r * .62, y + h * .62], [r * .4, y + h * .85], [.02, y + h]].map(([a, v], i) => [a * (1 + .12 * sin(i * 2.3 + k)), v]), 9, x, z);
function drips(b, S, R) {
  b.k = [0, 0, 0, 0];
  for (let i = 0; i < 90; i++) {
    const a = R() * TAU, q = root(R()), x = -2.7 + cos(a) * q * 5.6, z = -58.6 + sin(a) * q * 2.8, y0 = S.floor(x, z); if (S.cave(x, y0 + 1, z) > -.25) continue;
    let y = y0 + 1; while (S.cave(x, y, z) < 0 && y < 36) y += .1; const h = y - y0, l = Math.min(h - 1.95, .25 + 2.2 * R() ** 2.2);
    b.c = [200 + 50 * R(), 160 * R(), 0, 130]; if (l > .15) F.icicle(b, [x, y + .08, z], l, .04 + l * .055, R);
    if (hyp((x + 2.7) / 5, (z + 58.6) / 2.5) > .82 && R() < .6) { b.c = [220, 190 * R(), 0, 130]; cone(b, x, y0, z, .2 + R() * .9, .08 + R() * .1, i); }
  }
  // two that have met in the middle
  for (const [x, z, r] of [[-6.9, -57.4, .2], [.6, -58.9, .16]]) { const y = S.floor(x, z); b.c = [200, 90, 0, 120]; turned(b, Array.from({ length: 12 }, (_, i) => { const t = i / 11; return [r * (.75 + 1.5 * (2 * t - 1) ** 4 + .12 * sin(i * 2.1 + x)), y - .2 + t * 5]; }), 14, x, z); }
}
// the tenth basin: as large as a bowl of soup, on a foot of dripstone
const TENTH = [-5.6, -59.7], bowlTop = S => S.floor(...TENTH) + .86;
function tenth(b, S) {
  const [x, z] = TENTH, y = S.floor(x, z), L = y + .8 + (b.t?.[1] ?? 0), f = [[.46, -.1], [.36, .06], [.24, .22], [.19, .42], [.24, .58], [.36, .7], [.445, .8], [.47, .86], [.45, .885], [.42, .87]]; b.k = [0, 0, 0, 0];
  const k = (a, v) => 1 + .09 * sin(a * 7 + 1) * v + .05 * sin(a * 13), row = (list, inside) => {
    const n = 40, o = b.n; list.forEach(([r, h], j) => { for (let i = 0; i <= n; i++) {
      const a = i / n * TAU, q = r * k(a, clamp(h / .6, 0, 1)), d = list[Math.min(j + 1, list.length - 1)], e = list[Math.max(j - 1, 0)], u = d[0] - e[0], v = d[1] - e[1], l = hyp(u, v) || 1;
      b.c = inside ? [255, 40, 0, 255] : [230, 200 * noise(a * 3, h * 2, 1), 0, 90 * (1 - h)]; b.v([x + cos(a) * q, y + h, z + sin(a) * q], [cos(a) * v / l, -u / l, sin(a) * v / l], L, 0);
    } });
    for (let j = 0; j < list.length - 1; j++) for (let i = 0; i < n; i++) { const A = o + j * (n + 1) + i, C = A + n + 1; b.I.push(A, C, A + 1, A + 1, C, C + 1); }
  };
  row(f); row([[.42, .87], [.38, .8], [.33, .7], [.2, .63], [.01, .61]], 1);
}
// what somebody has left here: candles, a towel for a guest a hand long, and a wall on which the count was kept
function guest(b, S, R) {
  const [x, z] = TENTH, y = S.floor(x, z); placed(b, x + .1, y + .775, z + .12, .55, 1.25, q => salamander(q, { g: .9 }));
  for (let i = 0; i < 6; i++) { P.wool(b, i % 2 ? 0xc8322a : 0xf4efe2); const a = 2.0, w = .022, c = i * w - 3 * w; put(b, x + cos(a) * .45, y, z + sin(a) * .45, TAU / 4 - a, () => F.skin(b, 1, 9, (u, v) => { const t = (v - .5) * 2.4, r = .03; return [c + u * w, .89 - Math.max(0, Math.abs(t) - .4) * .11 + r * (1 - Math.min(1, t * t * 4)) * .5, Math.sign(t) * Math.min(1, Math.abs(t) * 1.6) * .038]; }, { both: 1 })); }
  for (const [u, w, k] of CANDLES) put(b, u, S.floor(u, w), w, u, () => {
    P.wool(b, 0xf0e4c8); const h = .1 + k * .12; turned(b, [[.06, 0], [.058, .012], [.036, .02], [.033, h * .7], [.036, h * .9], [.03, h], [.012, h - .008]], 12, 0, 0);
    P.glow(b, 0xffb347); turned(b, [[.001, h - .004], [.011, h + .014], [.0085, h + .034], [.001, h + .062]], 7, 0, 0);
  });
  // nine strokes of charcoal, and a little beside them a small one
  for (let i = 0; i < 10; i++) {
    const a = 3.42 + i * .034 + (i === 9 ? .05 : 0), c = [cos(a), sin(a)], h = i === 9 ? .1 : .2, q = [0, 1].map(e => { const Y = y + 1.55 + (e - .5) * h + .015 * sin(i * 5); let r = .3; while (r < 4 && S.cave(x + c[0] * r, Y, z + c[1] * r) < 0) r += .02; r -= .035; return [x + c[0] * r + (e - .5) * .03, Y, z + c[1] * r]; });
    b.s(0x1a1715, .95); beam(b, q[0], q[1], .022, .012, .004, { up: [c[0], 0, c[1]] });
  }
}
const CANDLES = [[-4.7, -60.6, 1], [-6.6, -58.9, .4], [-2.2, -60.5, .7], [-.4, -57.2, .2], [-7.3, -58.4, .9]];

// ---- the stairs: ten flights with a landing at every bowl, each with a gangway to its rim
const FLIGHTS = STAIR.slice(1).map((q, i) => {
  const p = STAIR[i], dx = q[0] - p[0], dz = q[2] - p[2], l = hyp(dx, dz), a = i ? .62 : 0, u = dx / l, w = dz / l;
  return { p: [p[0] + u * a, p[1], p[2] + w * a], u, w, run: l - a - .62, up: q[1] - p[1] };
});
// landings: [place, half as wide, bowl]; the wide ones have a bench
const LANDINGS = STAIR.slice(1).map((p, i) => [p, i === 3 || i === 6 || i === 8 ? 1.6 : .98, i < 4 ? BIG[8 - i] : i > 4 ? BIG[9 - i] : null]);
const step = (l, t, x = 0) => [l.p[0] + l.u * t + l.w * x, l.p[2] + l.w * t - l.u * x];
function flight(b, R, g, l) {
  const n = Math.round(l.up / .2), k = l.run / (n - 1), turn = atan2(l.u, l.w), low = (x, z) => g(...step(l, z, x)) - l.p[1], rise = z => l.up / n * (z / k + .5), N = Math.max(2, Math.round(l.run / 2.3));
  put(b, l.p[0], l.p[1], l.p[2], turn, () => {
    for (const e of [1, -1]) { P.larch(b, vary(0x8f7a60, R, .1)); beam(b, [e * .6, rise(-.1) - .22, -.1], [e * .6, rise(l.run) - .16, l.run + .02], .06, .25, .012); }
    for (let i = 1; i < n; i++) { const y = l.up * i / n + (R() - .5) * .008, z = k * (i - 1), e = R() * .03; P.larch(b, vary(i % 7 ? 0xa08a6c : 0xb49c78, R, .14)); F.block(b, [(R() - .5) * .02, y - .022, z + k / 2], [.66 + e, (R() - .5) * .008, 0], [0, .022, 0], [0, 0, k / 2 + .012], .008); }
    const top = [[], []];
    for (let i = 0; i <= N; i++) for (const e of [1, -1]) {
      const z = l.run * i / N, y = rise(z), f = low(e * .68, z) - .3; P.larch(b, vary(0x86725a, R, .12)); beam(b, [e * .68, f, z], [e * .68, y + .98, z], .09, .09, .012); top[e > 0 ? 0 : 1].push([e * .68, y + .96, z]);
      if (y - f > 2.4 && i < N) beam(b, [e * .68, Math.max(f + .5, y - 2.4), z], [e * .68, rise(z + l.run / N) - .25, z + l.run / N], .06, .1, .01);
    }
    P.larch(b, 0xab9674); for (let i = 0; i < N; i++) beam(b, F.add(top[0][i], [0, .04, -.02]), F.add(top[0][i + 1], [0, .04, .02]), .1, .05, .014);
    for (let i = 0; i < N; i++) { F.rope(b, F.sag(F.add(top[1][i], [0, -.06, 0]), F.add(top[1][i + 1], [0, -.06, 0]), .09, 7), .02, { step: .1, pen: () => P.cloth(b, 0xc3ae84) }); F.rope(b, F.sag(F.add(top[1][i], [0, -.48, 0]), F.add(top[1][i + 1], [0, -.48, 0]), .07, 7), .014, { step: .1, pen: () => P.cloth(b, 0xb39c70) }); }
  });
}
function landing(b, R, g, [p, w, q]) {
  const [x, y, z] = p, d = .66; boards(b, [x - w, y, z + d], [2 * w, 0, 0], [0, 0, -2 * d], .145, .045, R, { pen: () => P.larch(b, vary(0xa89272, R, .13)) });
  P.larch(b, 0x86725a); for (const e of [1, -1]) beam(b, [x - w, y - .14, z + e * (d - .1)], [x + w, y - .14, z + e * (d - .1)], .08, .18, .012);
  for (const e of [1, -1]) for (const f of [1, -1]) { const X = x + e * (w - .1), Z = z + f * (d - .1); beam(b, [X, g(X, Z) - .4, Z], [X, y - .05, Z], .12, .12, .014); }
  for (const f of [1, -1]) beam(b, [x + w - .05, y - .1, z + f * (d - .06)], [x + w - .05, y + 1, z + f * (d - .06)], .09, .09, .012); P.larch(b, 0xab9674); beam(b, [x + w - .05, y + 1.02, z - d], [x + w - .05, y + 1.02, z + d], .1, .05, .014); beam(b, [x + w - .05, y + .5, z - d], [x + w - .05, y + .5, z + d], .04, .1, .01);
  // a lantern on a tall post
  P.larch(b, 0x7d6a53); beam(b, [x - w + .06, y - .2, z + d - .06], [x - w + .06, y + 2.5, z + d - .06], .1, .1, .014); beam(b, [x - w + .06, y + 2.4, z + d - .06], [x - w + .5, y + 2.4, z + d - .06], .06, .07, .01); beam(b, [x - w + .06, y + 2.1, z + d - .06], [x - w + .32, y + 2.37, z + d - .06], .04, .05, .008); put(b, x - w + .42, y + 2.36, z + d - .06, .4, () => Q.lantern(b));
  if (w > 1) put(b, x + w - .42, y, z, -TAU / 4, () => Q.bench(b, 1.15, R, { back: 0 }));
  if (!q) return;
  // the gangway
  const [ex, ez] = plank(p, q), x0 = x - w, y1 = q.L + .2, l = hyp(ex - x0, ez - z), turn = atan2(ex - x0, ez - z), s = (y1 - y) / l;
  put(b, x0, y, z, turn, () => {
    for (const e of [1, -1]) { P.larch(b, 0x86725a); beam(b, [e * .36, -.1, 0], [e * .36, y1 - y - .1, l + .1], .07, .12, .01); }
    for (let k = 0, m = Math.round(l / .17); k < m; k++) { const c = (k + .5) / m * l; P.larch(b, vary(0xa89272, R, .14)); F.block(b, [(R() - .5) * .03, c * s - .02, c], [.47, 0, 0], [0, .02, 0], [0, .08 * s, .078], .007); }
  });
}
// where the gangway of a landing ends on the rim of its bowl
function plank(p, q) { let t = 0; for (let i = 0; i < 6; i++) { const [, z] = rim(q, t); t += (p[2] - z) / q.b * .8; } const [x, z] = rim(q, t, .25); return [x, z, t]; }

// ---- the bathing deck at the foot: planks on posts, a rail, five cabins
const DECK = { x0: -1.6, x1: 10.5, z0: .4, z1: 6.2, y: 1.5 };
function deck(b, R, g) {
  const { x0, x1, z0, z1, y } = DECK, n = Math.round((z1 - z0) / .15), w = (z1 - z0) / n;
  for (let i = 0; i < n; i++) for (let x = x0, k = i % 3; x < x1 - .1; k++) { const e = Math.min(x1, x + [4.1, 2.6, 3.3][k % 3]), z = z0 + (i + .5) * w; P.larch(b, vary(0xab9573, R, .13)); F.block(b, [(x + e) / 2, y - .022 + (R() - .5) * .006, z], [(e - x) / 2 - .004, 0, 0], [0, .022, 0], [0, 0, w / 2 - .004], .008, 'y'); x = e; }
  P.larch(b, 0x86725a); for (const z of [z0 + .15, (z0 + z1) / 2, z1 - .15]) { beam(b, [x0, y - .16, z], [x1, y - .16, z], .1, .22, .012); for (let x = x0 + .25; x < x1; x += 2.32) if (g(x, z) < y - .3) beam(b, [x, g(x, z) - .5, z], [x, y - .26, z], .14, .14, .016); }
  P.larch(b, 0x9c8566); bev(b, x0 - .03, y - .24, z0 - .035, x1 + .03, y - .01, z0, .01); bev(b, x1, y - .24, z0, x1 + .035, y - .01, z1, .01);
  // the rail: in the east and in the south
  const pts = []; for (let z = z0 + .1; z < z1; z += 1.42) pts.push([x1 - .07, z]); for (let x = x1 - .07; x > x0; x -= 1.93) pts.push([x, z1 - .07]);
  pts.forEach(([x, z], i) => { P.larch(b, vary(0x93805f, R, .1)); beam(b, [x, y - .2, z], [x, y + 1.02, z], .09, .09, .012); const q = pts[i + 1]; if (!q) return; P.larch(b, 0xb09a77); beam(b, [x, y + 1.04, z], [q[0], y + 1.04, q[1]], .11, .05, .014); for (const h of [.3, .62]) beam(b, [x, y + h, z], [q[0], y + h, q[1]], .03, .1, .008); });
}
// one cabin: its door looks to +z. Stripes run round it, dots tell its number
function cabin(b, R, col, dots, open) {
  const W = .76, D = .7, H = 2.02, pale = 0xf4eddd, tone = i => P.painted(b, i % 2 ? pale : vary(col, R, .06), { wear: .4 }), up = x => H + (W - Math.abs(x)) * .8;
  P.larch(b, 0x8d7a5e); bev(b, -W - .03, 0, -D - .03, W + .03, .07, D + .03, .012);
  for (const e of [1, -1]) for (let i = 0; i < 9; i++) { tone(i); const z = -D + i * 2 * D / 9; bev(b, e * W - .015, .06, z + .002, e * W + .015, H + .02, z + 2 * D / 9 - .002, .006, 'y'); }
  for (const e of [1, -1]) for (let i = 0; i < 10; i++) {
    const x = -W + i * W / 5, X = x + W / 5, front = e > 0 && X > -.39 && x < .39, h = Math.min(up(x), up(X)), y = front ? 1.9 : .06; tone(i);
    bev(b, x + .002, y, e * D - .015, X - .002, h, e * D + .015, .006); b.tri([x, h, e * D + .015 * e], [X, h, e * D + .015 * e], [Math.abs(x) < Math.abs(X) ? x : X, Math.max(up(x), up(X)), e * D + .015 * e], [0, 0, e]);
  }
  for (const e of [1, -1]) F.shingles(b, [e > 0 ? W + .13 : -W - .13, H - .1, e > 0 ? D + .14 : -D - .14], [0, 0, e > 0 ? -2 * D - .28 : 2 * D + .28], [-e * (W + .13), (W + .13) * .8, 0], R, { row: .17, w: .2, t: .016, lift: .014, pen: () => P.shake(b, vary(0x8f7d66, R, .16)) });
  P.painted(b, pale); for (const e of [1, -1]) for (const f of [1, -1]) beam(b, [f * (W + .14), H - .13, e * (D + .15)], [0, H + .8 * W + .03, e * (D + .15)], .025, .13, .008, { up: [f * .8, 1, 0] });
  P.painted(b, 0xd9a02a); ball(b, [0, H + .8 * W + .17, D + .15], .06, 10, 8); b.cyl([0, H + .8 * W - .02, D + .15], [0, H + .8 * W + .13, D + .15], .018, .018, 7); beam(b, [0, H + .8 * W + .05, -D - .1], [0, H + .8 * W + .05, D + .1], .07, .05, .012);
  P.painted(b, pale); for (const e of [1, -1]) bev(b, e * .39 - .03, .07, D - .01, e * .39 + .03, 1.93, D + .04, .008); bev(b, -.44, 1.87, D - .01, .44, 1.95, D + .045, .008);
  b.s(0x17120e, 1); b.quad([-W + .02, .075, D - .02], [W - .02, .075, D - .02], [W - .02, .075, -D + .02], [-W + .02, .075, -D + .02]);
  put(b, -.36, .08, D + .01, open ? -1.25 : 0, () => {
    for (let i = 0; i < 5; i++) { P.painted(b, vary(col, R, .06), { wear: .5 }); bev(b, i * .144 + .002, 0, -.014, (i + 1) * .144 - .002, 1.78, .014, .005); }
    P.painted(b, pale); for (const y of [.3, 1.36]) bev(b, .03, y, .014, .69, y + .1, .034, .006); b.s(0x0f0b09, 1); const o = b.v([.36, 1.56, .0155], [0, 0, 1]); for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU, c = cos(a); b.v([.36 + .085 * sin(a) ** 3, 1.565 + .0052 * (13 * c - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)), .0155], [0, 0, 1]); if (i) b.I.push(o, o + i + 1, o + i); }
    P.brass(b); ball(b, [.64, .92, .045], .026, 9, 7); for (let i = 0; i < dots; i++) ball(b, [.36 + (i - (dots - 1) / 2) * .075, 1.2, .016], .021, 8, 5);
  });
}
const CABINS = [[.55, 0xc4372c, 0], [2.45, 0x2f6ea6, 0], [4.35, 0xe0a22c, 1], [6.25, 0x3c8b57, 0], [8.15, 0xd8653a, 0]];
function cabins(b, R) { CABINS.forEach(([x, col, open], i) => put(b, x, DECK.y, DECK.z1 - 1.05, Math.PI, () => cabin(b, R, col, i + 1, open))); }
// a towel over a line or a rail: from p along u, w wide, l long on both sides
function towel(b, p, u, w, l, cols, R) { const n = 14, s = R() * 9; for (let i = 0; i < n; i++) { P.wool(b, cols[i % cols.length]); F.skin(b, 1, 12, (a, v) => { const c = ((i + a) / n - .5) * w, t = (v - .5) * 2, y = -Math.max(0, Math.abs(t) - .06) * l, d = Math.sign(t) * (.012 + .03 * Math.min(1, Math.abs(t) * 3) + .02 * sin(c * 14 + s) * Math.abs(t)); return [p[0] + u[0] * c - u[1] * d, p[1] + y + .012, p[2] + u[1] * c + u[0] * d]; }, { both: 1 }); } }
function things(b, R, g) {
  const y = DECK.y; for (const x of [1.5, 3.4, 5.3, 7.2]) put(b, x, y, 4.28, Math.PI, () => Q.bench(b, .92, R, { back: 0 }));
  // who has gone in has left shoes and a coat here
  put(b, 2.1, y, 3.86, 2.8, () => Q.boots(b, R, { col: 0x6b3f26 })); put(b, 5.7, y, 3.85, 3.4, () => Q.boots(b, R, { col: 0x3f4a5a })); put(b, 7.5, y, 3.87, 3.0, () => Q.boots(b, R, { col: 0xb8452e }));
  put(b, .55, y + 1.72, 4.41, Math.PI, () => Q.coat(b, R, 0x3f6f8a, 1.25));
  // a line with towels, a stand with more of them rolled up
  P.larch(b, 0x93805f); for (const x of [8.9, 10.3]) beam(b, [x, y, 1.1], [x, y + 1.62, 1.1], .07, .07, .01); P.cloth(b, 0xd9cbb0); tube(b, F.sag([8.9, y + 1.56, 1.1], [10.3, y + 1.56, 1.1], .05, 10), .008, 5, 0);
  towel(b, [9.3, y + 1.53, 1.1], [1, 0], .5, .52, [0xf2ede0, 0xf2ede0, 0xf2ede0, 0x3f7fae], R); towel(b, [9.88, y + 1.53, 1.1], [1, 0], .46, .44, [0xe3b23c, 0xf2ede0], R); towel(b, [10.43, y + 1.07, 2.3], [0, 1], .5, .42, [0xc4372c, 0xf2ede0, 0xf2ede0], R);
  put(b, -.9, y, 5.6, Math.PI, () => { Q.crate(b, .8, .42, .5, R); for (let j = 0; j < 2; j++) for (let i = 0; i < 5 - j; i++) { P.wool(b, [0xf2ede0, 0x8fb8cf, 0xf0d9a0, 0xe7a595][(i + j) % 4]); const x = -.3 + i * .15 + j * .075, h = .47 + j * .13; b.cyl([x, h, -.17], [x, h, .17], .073, .073, 12); b.s(0xcfc6b4, .95); for (const e of [1, -1]) for (const r of [.05, .026]) hoop(b, x, h, e * .171, r, .004, 12, 4, 1); } });
  // a parasol over a small table with tea
  P.larch(b, 0xc9b48c); b.cyl([-.3, y, 1.7], [-.3, y + 2.3, 1.7], .024, .02, 9); P.granite(b, 0x9a968c); turned(b, [[.24, 0], [.24, .06], [.2, .09], [.05, .1]].map(([r, h]) => [r, y + h]), 14, -.3, 1.7);
  put(b, -.3, y + 2.36, 1.7, .2, () => Q.umbrella(b, [0xd8453a, 0xf4ecd8], { r: 1.2 })); put(b, .42, y, 1.75, .1, () => { Q.table(b, .8, .6, R, { h: .62 }); Q.mug(b, .2, .62, .1, 0x2f6ea6); Q.mug(b, -.16, .62, .16, 0xe0a22c); P.enamel(b, 0xf0ece0); turned(b, [[.05, 0], [.085, .02], [.095, .07], [.07, .13], [.03, .15], [.028, .165], [.012, .18], [.002, .185]].map(([r, h]) => [r, .62 + h]), 14, 0, -.1); tube(b, [[.08, .68, -.1], [.13, .71, -.1], [.16, .76, -.1]], .011, 7); hoop(b, -.1, .7, -.1, .036, .007, 12, 5, 0, 1.6, 4.7); });
  put(b, 1.15, y, 1.9, 0, () => Q.stool(b, R)); put(b, -.95, y, 2.1, 0, () => Q.stool(b, R));
  put(b, 10, y, 5.4, 0, () => Q.barrel(b, .34, .72, R, { water: 1 })); put(b, 9.3, y, 5.62, 0, () => Q.bucket(b, R)); put(b, -1.2, y, .75, .5, () => { P.larch(b, 0x7d6a53); beam(b, [0, -.2, 0], [0, 2.5, 0], .1, .1, .014); beam(b, [0, 2.4, 0], [.42, 2.4, 0], .06, .07, .01); put(b, .36, 2.36, 0, .3, () => Q.lantern(b)); });
  put(b, 10.3, y, .6, 2.6, () => { P.larch(b, 0x7d6a53); beam(b, [0, -.2, 0], [0, 2.5, 0], .1, .1, .014); beam(b, [0, 2.4, 0], [.42, 2.4, 0], .06, .07, .01); put(b, .36, 2.36, 0, .3, () => Q.lantern(b)); });
}

// ---- the brook that takes the water away below the stairs, round the deck and down between three stones
const BROOK = F.curve([[-6.4, 0, -4.7], [-2.4, 0, -4.7], [2, 0, -4.3], [6.4, 0, -3.5], [10.4, 0, -2.2], [13.8, 0, .4], [16.6, 0, 4.6], [18.8, 0, 9.6], [21.4, 0, 14.4]], 6);
// a place in its bed: v from its head to its end, a from -1 to 1 across; and how high the ground is there
function bed(g, v, a, w) {
  const n = BROOK.length - 1, k = Math.min(n - 1, Math.floor(v * n)), p = BROOK[k], q = BROOK[k + 1], t = v * n - k, dx = q[0] - p[0], dz = q[2] - p[2], l = hyp(dx, dz), x = lerp(p[0], q[0], t) - dz / l * a * w, z = lerp(p[2], q[2], t) + dx / l * a * w;
  return [x, g(x, z), z];
}
function brook(b, g) {
  const n = 64, m = 8; b.k = [0, 0, 0, 0]; F.skin(b, m, n, (u, v) => {
    const a = u * 2 - 1, e = Math.abs(a), [x, y, z] = bed(g, v, a, .85 + .5 * noise(v * 17, u > .5 ? 1 : 3, 2)); return [x, y + (e > .97 ? -.3 : .07 + .2 * smooth(.35, .8, e) + .09 * noise(x * 1.7, 1, z * 1.7)), z];
  }, { pen: (u, v) => { const e = Math.abs(u * 2 - 1); b.c = [255 * smooth(.95, .5, e), 200 * noise(v * 30, u * 3, 1) * noise(v * 9, 2, 1), 255 * smooth(.5, .95, e) * noise(v * 21, u * 4, 5), 0]; } });
}
function brookside(b, R, g) {
  const st = () => P.granite(b, vary(0x98938a, R, .16), { moss: .45 });
  for (const [x, z, r] of [[21, 14.2, .75], [22.6, 14.9, .95], [21.7, 16, .8]]) boulder(b, [x, g(x, z) + r * .25, z], [r, r * .8, r * .9], 60 + x * 3 | 0, { cell: .13, turn: x, stone: st });
  for (let i = 0; i < 16; i++) { const v = .06 + .9 * i / 16, e = i % 2 ? 1 : -1, [x, y, z] = bed(g, v, e, 1.05 + .5 * R()), r = .14 + .26 * R() * R(); boulder(b, [x, y + r * .3, z], [r * 1.2, r * .8, r], 80 + i, { cell: .07 + r * .1, turn: R() * TAU, stone: st }); }
  // grass and flowers along it and round the deck; flat stones lead to the deck and up to the hollow
  for (let i = 0; i < 90; i++) { const v = R(), [x, y, z] = bed(g, v, R() < .5 ? 1 : -1, 1.3 + 1.6 * R()); if (inDeck(x, z)) continue; if (R() < .6) F.tuft(b, x, y, z, R, { n: 9, h: .2 + .25 * R(), r: .12, col: 0x5f7a34 }); else for (let k = 0; k < 3; k++) F.flower(b, x + (R() - .5) * .4, y, z + (R() - .5) * .4, R, { h: .14 + .14 * R(), r: .026, col: [0xf6f3ea, 0xe8c23c, 0x8a6bd0, 0xd8607a][i % 4], n: 5 }); }
  for (const [x, z, a] of [...PATH, ...UPHILL]) { P.granite(b, vary(0xa7a196, R, .12), { moss: .25 }); const y = g(x, z), w = .34 + .1 * R(), k = R() * 9; F.skin(b, 11, 3, (u, v) => { const t = u * TAU, r = w * [0, .88, 1, 1.04][Math.round(v * 3)] * (1 + .13 * sin(t * 3 + k) + .07 * sin(t * 5 + 2 * k)); return [x + cos(t) * r, y + [.1, .1, .07, -.1][Math.round(v * 3)] + a * sin(t) * r, z + sin(t) * r * .8]; }, { round: 1 }); }
}
const inDeck = (x, z) => x > DECK.x0 - .3 && x < DECK.x1 + .3 && z > DECK.z0 - .3 && z < DECK.z1 + .3;
const PATH = [[-2.1, 3, 0], [-2.9, 3.4, 0], [-3.7, 3.3, 0], [-4.4, 3.9, 0], [-5.2, 4.4, 0], [-5.9, 5.2, 0], [-6.5, 6.1, 0], [-7.3, 6.8, 0]], UPHILL = [[4.6, -50.3, -.5], [4.1, -51.3, -.5], [3.7, -52.2, -.5], [3.1, -53.1, -.5]];

// ---- the guests
const bearAt = () => { const [x, z] = rim(BIG[6], TAU / 2, 0); return [x + .66, BIG[6].L - 1.05, z]; };
// a small towel, folded, for the head of a guest
const cap = (b, y, z, col) => { for (let i = 0; i < 2; i++) { P.wool(b, i ? col : 0xf4efe2); bev(b, -.05 + i * .004, y + i * .018, z - .035, .05 - i * .004, y + .018 + i * .018, z + .035, .007); } };
const MARMOTS = [[-1.5, .1, 0x3f7fae], [-.95, -.12, 0xc4372c], [-.3, .15, 0xe0a22c]];
function guests(g) {
  const q = BIG[8], l = MARMOTS.map(([x, yaw, col]) => b => {
    const z = rim(q, atan2(root(1 - ((x - q.x) / q.a) ** 2), (x - q.x) / q.a), 0)[1] - .16; placed(b, x, q.L - .16, z, yaw, 1.1, k => { marmot(k, { g }); cap(k, .474, .03, col); });
  });
  // one of them trusts the water only with a rubber ring
  return [...l, b => {
    const z = q.z + 2.2; placed(b, 1.6, q.L - .3, z, .5, 1.1, k => marmot(k, { g }));
    for (let i = 0; i < 8; i++) { b.s(i % 2 ? 0xf6f2e8 : 0xd8372c, .3); const a = i / 8 * TAU; tube(b, Array.from({ length: 5 }, (_, j) => { const t = a + j / 4 * TAU / 8; return [1.6 + cos(t) * .2, q.L + .015, z + sin(t) * .2]; }), .062, 9, 0); }
  }];
}
// the one who has been in already, wrapped up, in the door of the middle cabin
function dry(b, R) { put(b, CABINS[2][0], DECK.y + .08, DECK.z1 - 1.5, Math.PI, () => { placed(b, 0, 0, 0, 0, 1.15, k => marmot(k)); for (let i = 0; i < 12; i++) { P.wool(b, i % 3 ? 0xf4efe2 : 0x3c8b57); const y = .05 + i * .022, r = t => lerp(.215, .15, t) + .008 * sin(t * 40); F.skin(b, 18, 1, (u, v) => { const a = -u * TAU, q = r((i + v) / 12) * (1 + .05 * sin(a * 5 + i)); return [cos(a) * q, y + v * .023, -.02 + sin(a) * q * 1.05]; }, { round: 1 }); } }); }
// ---- what one stands on and bumps into
function solids(s, g, S, small) {
  const oval = (q, o, n = 14) => Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * TAU; return [q.x + cos(a) * (q.a + o), q.z + sin(a) * (q.b + o)]; }), low = l => Math.min(...l.map(p => g(...p))) - 1.5;
  for (const q of [...BIG, ...small]) {
    const tiny = q.k > 19, n = tiny ? 8 : 20, five = q === FIFTH, base = low(oval(q, 1)), at = (i, o) => rim(q, i / n * TAU, o).slice(0, 2);
    s.solid(oval(q, -.25), five ? q.L - 2.6 : base, q.L - (tiny ? .3 : q.k === 5 ? 1.25 : 1.12));
    for (let i = 0; i < n; i++) {
      const [x, z] = rim(q, (i + .5) / n * TAU, .4), H = q.L - g(x, z), T = tongue(q, x, z), gate = five && z > q.z && Math.abs(S.across(x, z)) < 1.5; if (H < .1) continue;
      s.solid([at(i, -.06), at(i + 1, -.06), at(i + 1, .48), at(i, .48)], gate ? S.lo + 2.55 : base, q.L + (T > .5 ? .02 : .17));
      if (!tiny) s.solid([at(i, -q.b * .2), at(i + 1, -q.b * .2), at(i + 1, 0), at(i, 0)], five ? q.L - 2.6 : base, q.L - .55);
      if (H > 2.5 && !gate && T < .5) s.solid([at(i, .4), at(i + 1, .4), at(i + 1, 1.05), at(i, 1.05)], base - 2, q.L - H * .62);
    }
    if (q.out) { const [X, Z, u, w] = q.out, turn = atan2(u - X, w - Z), l = hyp(u - X, w - Z), fall = q.L - q.to; /* steps that stay below the stone one sees: nothing sticks out of it */ for (let i = 0; i < 8; i++) { const o = .34 + 3.1 * (i + .5) / 8; s.box(X + (u - X) / l * o, Z + (w - Z) / l * o, 2.2, .4, q.to - 2, q.L - fall * smooth(0, 1, (i + 1) / 8), turn); } }
  }
  // the hollow: a leaning floor and walls
  const dx = BACK[0] - MOUTH[0], dz = BACK[2] - MOUTH[2], l2 = dx * dx + dz * dz, k = (S.hi - S.lo) / l2, y0 = S.lo - 4;
  s.lean([[-9.2, -58.6], [-7, -61.4], [-2.7, -62.2], [1.6, -61.4], [3.6, -58.6], [3.3, -54.5], [1.2, -53.8], [-2.7, -54.8], [-7, -55.8]], y0, MOUTH[0], MOUTH[2], S.lo, dx * k, dz * k);
  for (const r of outline((x, z) => S.along(x, z) > .9 ? 1 : S.cave(x, S.floor(x, z) + 1.2, z), -11, -64, 6, -52, .4)) if (r.length > 8) wall(s, thin(r, .14), .55, (x, z) => S.along(x, z) > .7 ? NaN : S.floor(x, z) - 1, () => FIFTH.L - 1.6);
  s.disc(...TENTH, .42, S.lo, bowlTop(S), 8);
  for (const { p, u, w, run, up } of FLIGHTS) s.ramp(p[0], p[2], p[1] + .1, p[0] + u * run, p[2] + w * run, p[1] + up - .1, 1.36, p[1] - .5);
  for (const [p, w, q] of LANDINGS) {
    s.box(p[0], p[2], 2 * w, 1.34, p[1] - .3, p[1]); if (w > 1) s.box(p[0] + w - .42, p[2], .4, 1.15, p[1], p[1] + .46);
    if (q) { const [x, z] = plank(p, q), y = q.L + .2, x0 = p[0] - w, k = 1 + .4 / hyp(x - x0, z - p[2]); s.ramp(x0, p[2], p[1], lerp(x0, x, k), lerp(p[2], z, k), y, .96, Math.min(y, p[1]) - .4); }
  }
  // steps into the water at the end of each gangway
  for (const [p, , q] of LANDINGS) if (q) for (const [o, d] of [[-.45, .28], [-1.05, .7]]) { const [, , t] = plank(p, q), [x, z] = rim(q, t, o); s.box(x, z, .7, 1.3, q.L - 1.4, q.L - d); }
  const D = DECK, y = D.y; s.box((D.x0 + D.x1) / 2, (D.z0 + D.z1) / 2, D.x1 - D.x0, D.z1 - D.z0, -4, y);
  CABINS.forEach(([x, , open]) => { const z = D.z1 - 1.05; if (open) { for (const e of [1, -1]) s.box(x + e * .74, z, .08, 1.44, y, y + 2.2); s.box(x, z + .68, 1.5, .08, y, y + 2.2); s.box(x, z, 1.5, 1.44, y + 2.05, y + 2.5); } else s.box(x, z, 1.54, 1.44, y, y + 2.4); });
  for (const x of [1.5, 3.4, 5.3, 7.2]) s.box(x, 4.28, .92, .38, y, y + .46); s.box(.42, 1.75, .8, .6, y, y + .64); s.disc(10, 5.4, .33, y, y + .72, 8);
  s.box(D.x1 - .06, (D.z0 + D.z1) / 2, .1, D.z1 - D.z0, y, y + 1.06); s.box((D.x0 + D.x1) / 2, D.z1 - .06, D.x1 - D.x0, .1, y, y + 1.06);
  // the board over the sixth bowl
  s.box(BOARD.x, BOARD.z0 + .5, 1, 1.1, BOARD.y - 1.6, BOARD.y - .04); s.box(BOARD.x, (BOARD.z0 + BOARD.z1) / 2, .42, BOARD.z1 - BOARD.z0, BOARD.y - .1, BOARD.y); s.box(BOARD.x, BOARD.z0 - .4, .9, .7, FIFTH.L - 1.4, FIFTH.L - .5);
}
const BOARD = { x: -6.6, y: 38.5, z0: -56.4, z1: -51.9 };
function board(b, R) {
  const { x, y, z0, z1 } = BOARD; P.larch(b, 0x86725a); for (const e of [1, -1]) for (const z of [z0 + .1, z0 + .9]) beam(b, [x + e * .4, FIFTH.L - 1.4, z], [x + e * .4, y - .06, z], .11, .11, .014);
  boards(b, [x - .5, y - .05, z0 + 1.05], [1, 0, 0], [0, 0, -1.1], .15, .04, R, { pen: () => P.larch(b, vary(0xa89272, R, .12)) }); P.planed(b, 0xc79a62); F.block(b, [x, y - .025, (z0 + z1) / 2], [.2, 0, 0], [0, .025, 0], [0, 0, (z1 - z0) / 2], .012);
  P.cloth(b, 0xb9ad94); bev(b, x - .19, y - .001, z1 - 1.5, x + .19, y + .006, z1 - .03, .002, 'y'); P.steel(b); for (const z of [z0 + .25, z0 + .95]) bev(b, x - .24, y - .005, z - .03, x + .24, y + .014, z + .03, .004, 'y'); for (const e of [1, -1]) { b.cyl([x + e * .36, y - .05, z0 + .1], [x + e * .36, y + .92, z0 + .1], .02, .02, 8); b.cyl([x + e * .36, y - .05, z0 + 1.2], [x + e * .36, y + .92, z0 + 1.2], .02, .02, 8); b.cyl([x + e * .36, y + .9, z0 + .1], [x + e * .36, y + .9, z0 + 1.2], .02, .02, 8); }
  beam(b, [x, FIFTH.L + .1, -54.7], [x, y - .06, -54.7], .3, .16, .02);
}

// far away: what is left of the stairs and of the deck
function farFlight(b, l) { P.larch(b, 0x9a866a); const q = [l.p[0] + l.u * l.run, l.p[1] + l.up, l.p[2] + l.w * l.run]; for (const e of [1, -1]) { const s = p => [p[0] + l.w * e * .64, p[1], p[2] - l.u * e * .64]; beam(b, F.add(s(l.p), [0, -.1, 0]), F.add(s(q), [0, -.1, 0]), .07, .24, 0); beam(b, F.add(s(l.p), [0, .98, 0]), F.add(s(q), [0, .98, 0]), .07, .07, 0); } beam(b, l.p, q, 1.24, .05, 0); }
function farDeck(b) {
  const { x0, x1, z0, z1, y } = DECK; P.larch(b, 0xa38d6e); b.box(x0, y - .22, z0, x1, y, z1); for (let x = x0 + .3; x < x1; x += 2.6) for (const z of [z0 + .2, z1 - .2]) b.box(x - .08, -4, z - .08, x + .08, y - .2, z + .08);
  for (const [x, col] of CABINS) { const z = z1 - 1.05; P.painted(b, F.blend(col, 0xf4eddd, .42)); b.box(x - .77, y, z - .71, x + .77, y + 2.05, z + .71); P.shake(b); for (const e of [1, -1]) b.quad([x + e * .9, y + 1.93, z - .84 * e], [x + e * .9, y + 1.93, z + .84 * e], [x, y + 2.64, z + .84 * e], [x, y + 2.64, z - .84 * e]); P.painted(b, col); for (const e of [1, -1]) b.tri([x - .77 * e, y + 2.05, z + .71 * e], [x + .77 * e, y + 2.05, z + .71 * e], [x, y + 2.64, z + .71 * e]); }
  b.s(0xe08a7a, .8); b.cyl([-.3, y + 1.6, 1.7], [-.3, y + 2.34, 1.7], 1.15, .02, 8);
}
// lamps below the water of a bowl, for the night
const lit = (s, q) => [-.42, .42].map(u => [...s.pos(q.x + u * q.a, q.L - .5, q.z + .25 * q.b), 1.1]);
export function build(c) {
  const s = new Spot(c, ...AT.basins), g = s.table(-44, -134, 44, 34, 2), S = hollow(g), small = smallOnes(g), all = [...BIG, ...small], base = s.pos(0, 0, 0); c.more.basins = { s, g, S, small };
  for (const q of BIG) s.free(q.x, q.z, q.a + 4); s.free(4, 2, 15); s.free(15, 4, 9); for (const p of STAIR) s.free(p[0], p[2], 4.5);
  // every piece has a middle of its own, so that it gets finer or coarser by its own distance
  const piece = (o, seed, fns, far, r, opt = {}) => {
    const t = new Spot(c, ...s.pos(...o)), home = f => (b, R) => { b.at(-o[0], -o[1], -o[2]); f(b, R); b.t = null; };
    return t.draw(steps(seed, fns.map(home)), far && home(far), r, { ...opt, ...(opt.mid ? { mid: home(opt.mid) } : {}) });
  };
  const glow = BIG.map(q => lit(s, q));
  BIG.forEach((q, i) => {
    const hole = q === FIFTH ? S.hole : null, rows = hole ? 28 : Math.round(8 + (q.L - (q.to ?? 1)) * .9), lamps = [i, i + 1, i - 1].flatMap(k => glow[k] ?? []);
    piece([q.x, q.L, q.z], 800 + i, [b => stone(b, q, g, 200, 9, rows, hole), (b, R) => fringe(b, q, g, R, 70, hole)], b => stone(b, q, g, 28, 3, 5), q.a + 4, { split: 46, wide: 190, mid: b => stone(b, q, g, 88, 5, hole ? 20 : 10, hole), skin: calc(base, lamps) });
  });
  [[-122, -90], [-90, -61], [-61, -35], [-35, -2]].forEach(([z0, z1], i) => {
    const l = small.filter(q => q.z > z0 && q.z <= z1), m = (z0 + z1) / 2, x0 = -27, x1 = 19;
    piece([-4, g(-4, m), m], 820 + i, [b => crust(b, g, all, x0, z0, x1, m, .44), b => crust(b, g, all, x0, m, x1, z1, .44), (b, R) => { for (const q of l) { stone(b, q, g, 60, 4, 8); fringe(b, q, g, R, 9); } }],
      b => { crust(b, g, all, x0, z0, x1, z1, 2.4); for (const q of l) stone(b, q, g, 10, 1, 2); }, 27, { split: 58, wide: 210, mid: b => { crust(b, g, all, x0, z0, x1, z1, 1); for (const q of l) stone(b, q, g, 24, 2, 4); }, skin: calc(base, []) });
  });
  const den = [-2.7, S.lo + 2, -58.6], fires = CANDLES.map(([x, z, k]) => [...s.pos(x, S.floor(x, z) + .3 + k * .1, z), 1]);
  piece(den, 830, [...parts(3, (b, p) => grotto(b, S, null, p)).map(f => (b, R) => f(b)), (b, R) => mouth(b, S, R), (b, R) => drips(b, S, R), b => tenth(b, S)], null, 8,
    { split: 60, wide: 195, gone: 1, mid: b => { b.k = [0, 0, 0, 0]; blob(b, S.cave, [-9.6, S.lo - .4, -63], [4.6, 35.6, -53.6], .55, { flip: 1, L: 2, pen: () => { b.c = [180, 60, 0, 160]; }, keep: (x, y, z) => S.along(x, z) < .8 }); }, skin: calc(base, fires, { CAVE: 1 }) });
  piece(den, 831, [(b, R) => guest(b, S, R)], null, 5, { split: 45, gone: 1 });
  for (let k = 0; k < 5; k++) { const l = [FLIGHTS[2 * k], FLIGHTS[2 * k + 1]], p = STAIR[2 * k + 1]; piece(p, 840 + k, [...l.map(f => (b, R) => flight(b, R, g, f)), (b, R) => { landing(b, R, g, LANDINGS[2 * k]); landing(b, R, g, LANDINGS[2 * k + 1]); }], b => l.forEach(f => farFlight(b, f)), 15, { split: 75 }); }
  piece([4.4, DECK.y, 3.3], 850, [(b, R) => deck(b, R, g), cabins, (b, R) => things(b, R, g)], farDeck, 9, { split: 75 });
  piece([4.4, DECK.y, 3.3], 851, [dry], null, 6, { split: 30, gone: 1 });
  notice(s, 'otters', 3.3, DECK.y, .62, .12, .84, { h: 1.3, seed: 51 }); guide(s, 10.3, DECK.y, .6, 2.12, [['Isle', 'isle'], ['Hall', 'ice']], { seed: 52 });
  piece([6, 0, 0], 852, [b => brook(b, g)], b => brook(b, g), 18, { split: 300, gone: 1, skin: calc(base, []) });
  piece([6, 0, 0], 853, [(b, R) => brookside(b, R, g)], null, 20, { split: 70, gone: 1 });
  const p = bearAt(); piece(p, 854, [b => put(b, ...p, TAU / 4, () => bear(b))], null, 3, { split: 24, wide: 150, gone: 1, mid: b => put(b, ...p, TAU / 4, () => bear(b, { g: 2.2 })) });
  piece([-.4, BIG[8].L, -8], 855, guests(1.25), null, 4, { split: 20, wide: 100, gone: 1, mid: b => guests(2.6).forEach(f => f(b)) });
  const e = [1.3, floorOf(BIG[1], 1.3, -96.1), -96.1]; piece(e, 856, [b => put(b, ...e, 1.9, () => { ibex(b); towel(b, [.13, 1.36, .44], [0, 1], .1, .22, [0xf4efe2, 0xe0a22c], rng(3)); })], null, 3, { split: 24, wide: 110, gone: 1, mid: b => put(b, ...e, 1.9, () => ibex(b, { g: 2.4 })) });
  piece([BOARD.x, FIFTH.L, -54], 857, [board], null, 4, { split: 160, gone: 1 });
  solids(s, g, S, small);
  for (const [[x, y, z], w] of LANDINGS) s.lamp(x - w + .42, y + 1.9, z + .6, .75, 9); s.lamp(-1, DECK.y + 1.9, 1, .9, 9); s.lamp(10.6, DECK.y + 1.9, .9, .9, 9); s.lamp(4.4, DECK.y + 2.5, 3.4, .5, 9); s.lamp(-4.4, S.hi + 1.2, -59.4, .7, 7);
  s.body(3.4, DECK.y + .02, 4.12, Math.PI, 'sit', 'sit'); s.body(7.2, DECK.y + .02, 4.12, Math.PI, 'sitPhone', 'sit'); s.body(-.5, DECK.y, 3.1, 2.5, 'look'); s.body(8.8, DECK.y, 2.2, 2.7, 'point'); { const [x, y, z] = STAIR[3]; s.body(x + .5, y, z + .1, 1.5, 'look'); }
  for (const [x, z, k, w] of [[-27, -4, 'fir', 1], [-31, -16, 'fir', 1.2], [-29, -34, 'fir', .9], [-33, -47, 'broad', 1], [-30, -63, 'fir', 1.1], [-34, -80, 'fir', .8], [-29, -96, 'broad', .9], [-24, -114, 'fir', 1.1], [21, -20, 'fir', 1], [25, -33, 'broad', 1], [22, -46, 'fir', 1.2], [24, -66, 'fir', .9], [26, -84, 'fir', 1.1], [27, -100, 'broad', .9], [14, -121, 'fir', 1], [25, 8, 'broad', 1.1], [-12, 13, 'broad', 1], [2, 14, 'fir', .9]]) s.tree(x, z, k, w);
  for (let i = 0; i < 26; i++) { const z = -4 - i * 4.4, e = i % 2 ? -1 : 1, x = e < 0 ? -20 - (i * 7 % 5) : 19 + (i * 5 % 6); s.bush(x, z, 'bush', .7 + (i * 3 % 4) * .12); }
}

// ---- the water: what runs down the tongues, what falls from the lips, what rises as steam
function strands(s, g, small) {
  const nets = [], R = rng(88), on = (x, y, z) => s.pos(x, y, z), up = v => .05 + .19 * sin(clamp(v / .13, 0, 1) * Math.PI);
  // over the lip in direction t, then down past the pipes to the foot of the stone; half: half as wide as it starts
  const veil = (q, t, half, torn) => {
    const [x, z, nx, nz] = rim(q, t, .5), H = q.L - g(x + nx * .6, z + nz * .6), h = clamp(H / 6, 0, 1), k = 64 * nets.length, e = R() * 9; if (H < .45) return;
    nets.push((a, v) => {
      const f = clamp((v - .13) / .87, 0, 1), o = v < .13 ? lerp(-.5, .03, v / .13) : .03 + .12 * f + 1.25 * h * smooth(.4, 1, f) ** 2, c = a * half * (1 + .5 * v) + half * .8 * (noise(v * 5, e, 1) - .5) * v;
      return [...on(x + nx * o - nz * c, q.L + (v < .13 ? up(v) : .05 - (H + .15) * f), z + nz * o + nx * c), k + Math.max(0, root(H * f / 4.9) + (v - .13) * .7 + .1), half * (1 + .5 * v), torn];
    });
  };
  for (const q of [...BIG, ...small]) {
    if (q.k > 19) { veil(q, TAU / 4 + (R() - .5) * .7, .16 + .2 * R(), .4); if (R() < .6) veil(q, TAU / 4 + (R() - .5) * 2, .1 + .1 * R(), .55); continue; }
    if (q.out) {
      const [X, Z, u, w] = q.out, l = hyp(u - X, w - Z), dx = (u - X) / l, dz = (w - Z) / l, fall = q.L - q.to;
      nets.push((a, v) => { const f = clamp((v - .1) / .9, 0, 1), o = v < .1 ? lerp(-.8, .34, v / .1) : .34 + 3.1 * inv(f), c = a * lerp(1.15, 1.6, v), k = .10 * (1 - a * a) + .05; return [...on(X + dx * (o + k * f) - dz * c, q.L + .03 + k - fall * f, Z + dz * (o + k * f) + dx * c), (v - .05) * (.5 + fall / 5), lerp(1.15, 1.6, v), .16 + .22 * f]; });
    }
    const n = q.out ? 6 : 9; for (let i = 0; i < n; i++) { const t = TAU / 4 + (i - (n - 1) / 2) * .36 + (R() - .5) * .22, [x, z] = rim(q, t, .3); if (tongue(q, x, z) < .1) veil(q, t, .14 + .5 * R() * R(), .34 + .24 * R()); }
  }
  // the curtain before the hollow
  { const q = FIFTH, t = atan2((MOUTH[2] - q.z) / q.b, (MOUTH[0] - q.x) / q.a); veil(q, t, .95, .2); veil(q, t + .12, .5, .42); veil(q, t - .13, .5, .42); }
  // the brook
  nets.push((a, v) => { const w = .5 + .12 * sin(v * 40), [x, y, z] = bed(g, v, a, w); return [...on(x, y + .19 - .02 * a * a, z), v * 26, w, .32]; });
  return nets;
}
export function live(G) {
  const m = G.city.more.basins; if (!m) return; const { s, g, S, small } = m, on = (x, y, z) => s.pos(x, y, z), R = rng(79);
  const pools = [...BIG, ...small].map((q, i) => ({ at: on(q.x, q.L, q.z), edge: a => s.at(...rim(q, a * TAU, .06)), fall: i && i < 9 ? s.at(SPILL[i - 1][2], SPILL[i - 1][3] + .4) : i ? null : s.at(7.6, -111.4) }));
  pools.push({ at: on(TENTH[0], S.floor(...TENTH) + .8, TENTH[1]), edge: a => s.at(TENTH[0] + cos(a * TAU) * .39, TENTH[1] + sin(a * TAU) * .39) });
  const M = [], puff = (x, y, z, size, up, life, dense) => M.push([...on(x, y, z), size, .12, up, .1, life, dense]);
  for (const q of BIG) {
    for (let i = 0; i < 3; i++) puff(q.x + (R() - .5) * q.a * 1.3, q.L + .3, q.z + (R() - .5) * q.b, 2.4 + R() * 1.6, .5, 6 + R() * 3, .10);
    if (q.out) for (let i = 0; i < 3; i++) puff(q.out[2] + (i - 1) * .9, q.to + .15, q.out[3] + .3, 1 + R() * .5, .4, 1.9 + R(), .3);
  }
  const skin = film(G, on(0, 0, 0), pools), water = sheet(G, strands(s, g, small), 4, 14, { seed: 4, k: .95, far: 2600 }), fog = mist(G, M, { far: 1100 }), all = [skin, water, fog];
  const pool = G.props.dynamic('vdDuck', 'vdDuckFar', 1, 40), q9 = BIG[8], was = [0, 0, 0, 0], now = [0, 0, 0, 0]; let t = 0, w = 0, level = 9;
  // which bowl somebody stands in: its water lies above their feet
  const bath = p => { const x = p.x - s.x, z = p.z - s.z, y = G.S.feet - s.y; for (const q of BIG) if (y < q.L - .1 && y > q.L - 2 && off(q, x, z) < .1) return q; return null; };
  return {
    loud: p => { let d = 1e9; const x = p.x - s.x, y = p.y - s.y, z = p.z - s.z; for (const q of BIG) if (q.out) d = Math.min(d, hyp(hyp(x - q.out[2], z - q.out[3]), y - q.to)); return .42 * smooth(75, 5, d); },
    update(dt) {
      const c = G.P.camera.position, d = root((c.x - s.x) ** 2 + (c.y - s.y - 30) ** 2 + (c.z - s.z + 50) ** 2); skin.visible = d < 3200; if (d > 400) return; t += dt;
      // the duck
      const a = t * .11, x = q9.x + 1.4 + cos(a) * 3.4 + .5 * sin(t * .37), z = q9.z + 1.6 + sin(a) * 1.7 + .3 * sin(t * .29), [X, Z] = s.at(x, z); was.splice(0, 4, ...now); now.splice(0, 4, X, s.y + q9.L - .035 + .012 * sin(t * 1.9), Z, -a + .5 * sin(t * .23)); if (!was[0]) was.splice(0, 4, ...now);
      pool.push(now, was, 0xffffff, .5, hyp(hyp(c.x - X, c.z - Z), c.y - now[1]) > 40, 1, .05 * sin(t * 1.7), .06 * sin(t * 1.3)); pool.flush();
      // rings and splashes round whoever bathes here
      const h = G.S.p, q = bath(h), v = Math.min(6, hyp(G.S.v.x, G.S.v.z)), u = skin.material.uniforms.uWho.value, L = q ? s.y + q.L : 0; w += ((q ? .35 + v * .2 : 0) - w) * Math.min(1, dt * 4); if (q) { u.x = h.x; u.y = L; u.z = h.z; } u.w = w;
      const I = .3 + G.fx.lum * .55, spray = (x, y, z, n, k) => { for (let i = 0; i < n; i++) { const a = G.R() * TAU, r = G.R() * k; G.fx.add(KIND.FOAM, x + cos(a) * .3, y, z + sin(a) * .3, cos(a) * r, 1 + G.R() * k * 1.3, sin(a) * r, .05 + G.R() * .09, .5 + G.R() * .5, [I, I * 1.02, I * 1.04], .6, { g: 9.8 }); } };
      if (q && v > 2.2 && G.R() < dt * 26) spray(h.x, L, h.z, 2, 1.2);
      if (G.doings?.cur?.o.id !== 'ninedown') { level = -1; return; } if (q && q.k !== level) { level = q.k; spray(h.x, L, h.z, 46, 4.4); G.audio.play('splash', { at: h, v: .7, r: .94 + q.k * .03 }); }
    },
    dispose() { drop(all); }
  };
}
