// What stands on the table of the Giant's Breakfast. Everything is forty times as large as at home (a centimetre is forty of them);
// each thing stands on y = 0 round its own middle. n says how fine it is drawn: 2 close by, 1 from the meadow, 0 from far away.
import { sin, cos, hypot, atan2 } from '../../core/exact.js';
import { TAU, tube, loft, ball, hoop, holed } from './valdorne_shapes.js';
import { put } from './valdorne_parts.js';
import { letters } from './valdorne_goods.js';
import { set, plate, round, heart } from './valdorne_goods.js';
import * as F from './valdorne_fine.js';
import * as M from './valdorne_macro.js';
const { lerp, clamp, smooth, curve, skin, bev } = F, { max, min, abs, PI } = Math;
export const CREAM = 0xf3ecdc, BLUE = 0x2c5f9e, OAK = 0xb9824a, PALE = 0xd9b27c;
const soft = (l, k = 4) => curve(l.map(p => [...p, 0]), k); // a rounded outline through a few corners

// turned on a wheel: l = [[radius, height], ...] from below along the outside. What is painted on it closes without a seam: k repeats of 2.4 m, v0 to v1 up along it
export function pot(b, l, n, { x = 0, z = 0, k, v0 = 0, v1 } = {}) {
  const m = l.length, len = [0], o = b.n; let R = 0;
  for (let j = 0; j < m; j++) { R = max(R, l[j][0]); if (j) len.push(len[j - 1] + hypot(l[j][0] - l[j - 1][0], l[j][1] - l[j - 1][1])); }
  const U = (k ?? max(1, Math.round(TAU * R / 2.4))) * 2.4, L = len[m - 1];
  for (let j = 0; j < m; j++) {
    const a = l[max(0, j - 1)], c = l[min(m - 1, j + 1)], dr = c[0] - a[0], dy = c[1] - a[1], q = hypot(dr, dy) || 1, v = v1 === undefined ? v0 + len[j] : lerp(v0, v1, len[j] / L);
    for (let i = 0; i <= n; i++) { const t = i / n * TAU, e = cos(t), s = sin(t); b.v([x + e * l[j][0], l[j][1], z + s * l[j][0]], [e * dy / q, -dr / q, s * dy / q], U * i / n, v); }
  }
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i, c = a + n + 1; b.I.push(a, c, a + 1, a + 1, c, c + 1); }
  return b;
}
// whatever f draws gets its grain along g (an arrow in the axes of f), so that wood looks sawn along its length
export function along(b, g, f, shift = 0) {
  const o = b.n, t = b.t, G = t ? [g[0] * t[3] + g[2] * t[4], g[1], -g[0] * t[4] + g[2] * t[3]] : g, { P, N, U } = (f(), b);
  for (let i = o; i < b.n; i++) {
    const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], a = [N[i * 4] / 127, N[i * 4 + 1] / 127, N[i * 4 + 2] / 127]; let s = F.cross(a, G); if (hypot(...s) < .3) s = F.cross([.3, .9, .3], G);
    s = F.nrm(s); U[i * 2] = p[0] * s[0] + p[1] * s[1] + p[2] * s[2] + shift; U[i * 2 + 1] = p[0] * G[0] + p[1] * G[1] + p[2] * G[2] + shift * 7;
  }
  return b;
}
// a block with soft edges: butter, a marshmallow, a piece of soap. Middle, half sizes, how round
export function block(b, x, y, z, hx, hy, hz, r, skip = '') {
  const h = [hx, hy, hz], line = q => [-q, -q + r * .3, -q + r, q - r, q - r * .3, q];
  for (const [a, c, d, s, name] of [[0, 1, 2, 1, 'Z'], [1, 0, 2, -1, 'z'], [2, 0, 1, 1, 'Y'], [0, 2, 1, -1, 'y'], [1, 2, 0, 1, 'X'], [2, 1, 0, -1, 'x']]) {
    if (skip.includes(name)) continue; const A = line(h[a]), C = line(h[c]), o = b.n;
    for (const v of C) for (const u of A) {
      const p = [0, 0, 0], q = [0, 0, 0]; p[a] = u; p[c] = v; p[d] = s * h[d]; for (let i = 0; i < 3; i++) q[i] = clamp(p[i], r - h[i], h[i] - r);
      const e = F.nrm(F.sub(p, q)); b.v([x + q[0] + e[0] * r, y + q[1] + e[1] * r, z + q[2] + e[2] * r], e, u, v);
    }
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const k = o + j * 6 + i; b.I.push(k, k + 1, k + 7, k, k + 7, k + 6); }
  }
  return b;
}
// a round thing seen from above (dir 1) or below (-1): its corners carry how far from the middle they are and the angle, or plain metres
export function lid(b, y, r, n, { x = 0, z = 0, dir = 1, rows = [0, .3, .6, .82, .93, 1], dish = 0, polar = 0, edge } = {}) {
  const o = b.n, R = i => edge ? edge(i / n * TAU) : 1;
  for (const q of rows) for (let i = 0; i <= n; i++) { const a = i / n * TAU, d = q * r * R(i % n), X = cos(a) * d, Z = sin(a) * d; b.v([x + X, y + dish * q * q, z + Z], F.nrm([-2 * dish * q * cos(a) / r, dir, -2 * dish * q * sin(a) / r]), polar ? q : X, polar ? a : Z); }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i, c = a + n + 1; dir > 0 ? b.I.push(a, a + 1, c + 1, a, c + 1, c) : b.I.push(a, c + 1, a + 1, a, c, c + 1); }
  return b;
}

// something thick runs down along pts and ends in a drop
const run = (b, pts, w, n, k = 3) => {
  const p = curve(pts, k), m = p.length, e = p[m - 1], G = [1.3, 1.0, .5]; for (const q of [.5, .95, 1.2]) p.push([e[0], e[1] - w * q, e[2]]);
  return tube(b, p, t => { const i = Math.round(t * (p.length - 1)); return i >= m ? w * G[i - m] : w * (.8 + .6 * smooth(.7, 1, i / (m - 1)) - .15 * smooth(.15, .6, i / (m - 1))); }, n, 2);
};
// what f draws in front of the plane z = 0 is laid round an upright cylinder of radius r with its front at +z
const wrap = (b, r, f) => {
  const o = b.n; f(); for (let i = o; i < b.n; i++) { const p = i * 3, q = i * 4, a = b.P[p] / r, R = r + b.P[p + 2], c = cos(a), s = sin(a), x = b.N[q], z = b.N[q + 2]; b.P[p] = s * R; b.P[p + 2] = c * R; b.N[q] = x * c + z * s; b.N[q + 2] = z * c - x * s; }
};

// ---- the bowl of cocoa: painted with blue flowers, two ears to hold it by. Its rim is 4.94 m high, the cocoa stands at 3.7
export const RIM = 4.94, COCOA = 3.7, BOWL_R = 4.3;
export function bowl(b, R, n) {
  const N = [14, 36, 84][n], k = [1, 3, 5][n];
  M.glaze(b, CREAM, 0); pot(b, soft([[2.3, 0], [2.46, .03], [2.52, .14], [2.48, .4], [2.3, .54]], n), N);
  M.glaze(b, CREAM, 1); pot(b, soft([[2.3, .54], [3.12, .98], [3.95, 1.95], [4.42, 3.15], [4.63, 4.25], [4.74, 4.62]], k), N, { k: 12, v0: .1, v1: 4.2 });
  M.glaze(b, BLUE, 0); pot(b, soft([[4.74, 4.62], [4.81, 4.76], [4.77, 4.9], [4.64, 4.95], [4.52, 4.86]], n + 1), N);
  M.glaze(b, CREAM, 0); pot(b, soft([[4.52, 4.86], [4.42, 4.3], [4.24, 3.4]], 2), N);
  for (const s of [1, -1]) {
    M.glaze(b, BLUE, 0); const p = curve([[4.5, 4.1, -.95], [5.25, 4.24, -.9], [5.78, 4.2, -.38], [5.78, 4.2, .38], [5.25, 4.24, .9], [4.5, 4.1, .95]], n ? 5 : 2).map(q => [q[0] * s, q[1], q[2] * s]);
    tube(b, p, t => .22 + .06 * sin(t * PI), n ? 10 : 5, 0);
  }
  M.cocoa(b, 0x6e452b); lid(b, COCOA, BOWL_R, N, { polar: 1, dish: .06 });
  if (!n) return;
  // five marshmallows, two of them pink; none lies quite flat
  for (const [x, z, r, c, e] of [[-2.55, 1.3, .74, 0xf8efe6, .12], [-1.55, 2.6, .66, 0xf2bcbb, -.2], [-2.75, -.55, .62, 0xf8efe6, .3], [2.3, -2.5, .7, 0xf2bcbb, .16], [3.05, -1.05, .6, 0xf8efe6, -.12]]) {
    M.wax(b, c); set(b, x, COCOA - .32, z, R() * 6, e, e * .7, 1, () => pot(b, soft([[r * .9, 0], [r * 1.02, .22], [r * .99, .7], [r * .9, .98], [r * .7, 1.06], [.01, 1.04]], 3), n > 1 ? 26 : 12));
  }
}

// ---- cubes of sugar as they come out of the box: .8 m. A stair of them leads to the rim, and on top lies a biscuit that reaches out over the cocoa
export const CUBE = .8, STEPS = 6, BOARD = { y: STEPS * .8 + .5, z0: 3.1, z1: 7.4 };
export const stairAt = i => 11.6 - i * CUBE; // the middle of step i (0 is the lowest), along z from the middle of the bowl
export function sugar(b, R, n) {
  const one = (x, y, z, turn = 0) => { M.sugar(b, 0xfdfbf6); put(b, x, y, z, turn, () => bev(b, -.39, 0, -.39, .39, .775, .39, n > 1 ? .05 : .03, n > 1 ? '' : 'y')); };
  if (n) {
    for (let i = 0; i < STEPS + 1; i++) for (let j = 0; j <= min(i, STEPS - 1); j++) for (const s of [-1, 0, 1]) if (n > 1 || j === min(i, STEPS - 1) || abs(s)) one(s * .81 + (R() - .5) * .04, j * CUBE, stairAt(i) + (R() - .5) * .04, (R() - .5) * .07);
    for (const [x, z, a] of [[2.5, 11.2, .4], [3.4, 9.6, 1.1], [-2.6, 10.1, .7], [2.9, 7.6, .2], [-3.3, 12.2, 1.4]]) one(x, 0, z, a); one(2.95, .775, 10.4, .9);
  } else { M.sugar(b, 0xfdfbf6); for (let i = 0; i < STEPS + 1; i++) bev(b, -1.2, 0, stairAt(i) - .4, 1.2, min(i + 1, STEPS) * CUBE, stairAt(i) + .4, .02, 'yz'); }
  // the biscuit: baked in the shape of a finger, sugar on its back
  const y = STEPS * CUBE, L = (BOARD.z1 - BOARD.z0) / 2, w = .78, m = (BOARD.z0 + BOARD.z1) / 2, hw = t => w * (max(0, 1 - max(0, abs(t) - 1 + w / L) ** 2 / (w / L) ** 2)) ** .5;
  M.crust(b, 0xd9a45a, 3); skin(b, [4, 8, 14][n], [6, 12, 26][n], (u, v) => { const t = lerp(-1, 1, v), q = hw(t) + .01, a = lerp(PI, 0, u); return [cos(a) * q, y + .02 + .5 * (sin(a) ** .55) * (.55 + .45 * min(1, q / w)), m - t * L]; });
  if (n) { M.crust(b, 0xc98a40, 3); skin(b, 4, 10, (u, v) => { const t = lerp(-1, 1, v), q = hw(t); return [lerp(q, -q, u), y + .03, m - t * L]; }); }
}

// ---- pancakes on a plate with dotted rim: six of them, butter, and syrup that runs down on all sides. One lands at 4.98 m
export const STACK = 4.98, CAKE_R = 4.35;
export function plateful(b, R, n) {
  const N = [14, 40, 96][n];
  M.glaze(b, CREAM, 0); pot(b, soft([[3.4, 0], [3.6, .02], [3.66, .18], [4.1, .34], [5.6, .62], [6.22, .86]], 2), N);
  M.glaze(b, BLUE, 0); pot(b, soft([[6.22, .86], [6.3, .93], [6.24, 1.0], [6.1, .99]], 2), N);
  M.glaze(b, CREAM, 2); pot(b, [[6.1, .99], [5.6, .83], [5.0, .66]], N, { v0: .1 }); M.glaze(b, CREAM, 0); pot(b, soft([[5.0, .66], [4.5, .5], [3.9, .44], [.01, .43]], 2), N);
  const cakes = Array.from({ length: 6 }, (_, i) => ({ y: .46 + i * .745, r: CAKE_R - .14 * (i % 2) + R() * .1, x: (R() - .5) * .34, z: (R() - .5) * .34, a: R() * 9, w: .06 + R() * .06 }));
  for (const c of cakes) {
    const wob = a => 1 + c.w * .35 * sin(a * 2 + c.a) + c.w * .22 * sin(a * 3 + c.a * 2) + .008 * sin(a * 7 + c.a), sag = a => -.05 * c.w * 9 * (1 + sin(a * 2 + c.a * 3)), l = n ? [[-.42, .02], [-.12, .1], [-.01, .3], [0, .42], [-.08, .58], [-.3, .72], [-.62, .775]] : [[-.1, 0], [0, .4], [-.4, .77]];
    M.pancake(b, 0xffffff, 1); skin(b, N, l.length - 1, (u, v) => { const j = v * (l.length - 1), i = min(l.length - 2, j | 0), t = j - i, a = -u * TAU, r = (c.r + lerp(l[i][0], l[i + 1][0], t)) * wob(a); return [c.x + cos(a) * r, c.y + lerp(l[i][1], l[i + 1][1], t) + sag(a), c.z + sin(a) * r]; }, { round: 1 });
    M.pancake(b, 0xffffff, 0); lid(b, c.y + .775, c.r - .6, n ? N : 10, { x: c.x, z: c.z, rows: n ? [0, .4, .8, 1] : [0, 1], edge: a => wob(a) });
  }
  const top = cakes[5].y + .775, X = cakes[5].x, Z = cakes[5].z, D = [], S = 0x8a3c08; if (!n) { M.amber(b, S); lid(b, top + .08, 3.4, 12, { x: X, z: Z, rows: [0, 1] }); M.wax(b, 0xf7dd7c); b.box(X - 1.2, top + .1, Z - .9, X + 1.2, top + 1.1, Z + .9, 'b'); return; }
  // syrup: a pool with a round lip, and eleven tongues that found their way over the edge
  for (let i = 0; i < 11; i++) D.push({ a: (i + .2 + R() * .55) / 11 * TAU, l: .7 + R() * R() * 3.1, w: .2 + R() * .12 });
  const pool = a => 3.35 + .3 * sin(a * 2 + 1) + .22 * sin(a * 5) + D.reduce((s, d) => { const e = abs(((a - d.a + 9.4248) % TAU + TAU) % TAU - PI); return s + 1.05 * smooth(.2, .02, e); }, 0) * .55, M2 = N * 2;
  M.amber(b, S); lid(b, top + .13, 1, M2, { x: X, z: Z, rows: [0, .5, .85, .955], edge: a => pool(a) });
  skin(b, M2, 3, (u, v) => { const a = u * TAU, r = pool(a) * (.955 + .045 * sin(v * PI / 2)), y = .13 * cos(v * PI / 2); return [X + cos(a) * r, top + y - .005, Z + sin(a) * r]; }, { round: 1 });
  for (const d of D) {
    const k = cos(d.a), s = sin(d.a), pts = [[3.1, -.3], [3.55, -.13], [3.95, -.05], [4.28, -.17], [4.5, -.42]]; for (let y = .75; y < d.l; y += .3) pts.push([4.5 + .07 * abs(sin((y + .2) / .745 * PI)) - .02, -y]); pts.push([4.55, -d.l]);
    run(b, pts.map(([r, y]) => [X + k * r, top + y, Z + s * r]), d.w, n > 1 ? 10 : 6, 2);
  }
  // butter, cut from the end of the packet, half melted
  M.amber(b, 0xf2c23a); lid(b, top + .17, 2.05, 40, { x: X + .1, z: Z, rows: [0, .6, .9, 1], edge: a => 1 + .13 * sin(a * 3 + 2) + .07 * sin(a * 5) });
  set(b, X, top + .12, Z, .5, .03, .02, 1, () => { M.wax(b, 0xf8e08a); block(b, 0, .62, 0, 1.42, .6, 1.05, .16, 'y'); M.wax(b, 0xfbe9a4, 1); b.quad([1.424, .16, .9], [1.424, .16, -.9], [1.424, 1.08, -.9], [1.424, 1.08, .9]); });
}
export const BUTTER = 1.35; // how high the butter stands above STACK's syrup

// ---- knife, fork and spoon of old silver, lying along z with the handle at -z
const handle = (b, L, n, w = .42) => { M.metal(b, 0xc9cbd0); loft(b, Array.from({ length: n > 1 ? 15 : 6 }, (_, i, m = n > 1 ? 14 : 5) => { const t = i / m, q = lerp(w, .2, smooth(0, .55, t)) * (i ? 1 : .55) + .05 * smooth(.8, 1, t), h = .15 - .03 * t; return Array.from({ length: 12 }, (_, k) => { const a = -k / 12 * TAU; return [cos(a) * q, .17 + .34 * sin(t * PI) * .5 + sin(a) * h, -L + t * L]; }); }), 3); };
export function fork(b, n) {
  handle(b, 5.2, n); const y = t => .17 + .5 * sin(min(1, t * 1.25) * PI) - .1 * t, hw = t => lerp(.2, .56, smooth(0, .32, t));
  loft(b, Array.from({ length: 8 }, (_, i) => { const t = i / 7 * .5; return Array.from({ length: 12 }, (_, k) => { const a = -k / 12 * TAU; return [cos(a) * hw(t), y(t) + sin(a) * .07 - .06 * (1 - cos(a) ** 2), t * 3.6]; }); }), 3);
  for (const x of [-.43, -.145, .145, .43]) loft(b, Array.from({ length: n > 1 ? 9 : 4 }, (_, i, m = n > 1 ? 8 : 3) => { const t = lerp(.47, 1, i / m), q = lerp(.12, .035, smooth(.6, 1, t)); return Array.from({ length: 8 }, (_, k) => { const a = -k / 8 * TAU; return [x * (1 + .1 * t) + cos(a) * q, y(t) + sin(a) * q * .7, t * 3.6]; }); }), 2);
}
export function knife(b, n) {
  handle(b, 4.4, n, .36); const w = t => .46 * smooth(0, .1, t) * (max(0, 1 - max(0, t - .72) ** 2 / .0784)) ** .5 + .12;
  loft(b, Array.from({ length: n > 1 ? 14 : 6 }, (_, i, m = n > 1 ? 13 : 5) => { const t = i / m, q = w(t); return [[-.2, .2], [-.18, .28], [q * .4, .25], [q, .205], [q, .19], [q * .4, .15], [-.18, .12]].map(([x, y]) => [i === m ? x * .3 : x, y + .02, t * 4.8]); }), 3);
}
export function spoon(b, n) {
  handle(b, 3.7, n, .34); const N = n > 1 ? 12 : 6, f = s => (u, v) => { const t = lerp(-.98, 1, v), q = lerp(-1, 1, s > 0 ? u : 1 - u), w = .78 * Math.sqrt(max(0, 1 - t * t)) * (1 - .12 * t), d = max(0, 1 - q * q) * max(0, 1 - t * t); return [-q * w, .42 - .36 * d - (s > 0 ? 0 : .05) + .1 * (1 - v) * (1 - v), 1.18 + t * 1.2]; };
  skin(b, N, N, f(1)); skin(b, N, N, f(-1)); const e = [...Array.from({ length: 13 }, (_, i) => f(1)(0, i / 12)), ...Array.from({ length: 13 }, (_, i) => f(1)(1, 1 - i / 12))].map(p => [p[0], p[1] - .025, p[2]]); if (n) tube(b, e, .036, 6, 0);
}

// a bobble of wool: a ball, and close by some two hundred cut ends that stand off from it, soft in the light because they are lit like the ball
export function bobble(b, R, p, r, hex, n, many = 210) {
  M.wool(b, hex, 2); ball(b, p, r * (n > 1 ? .62 : .9), n ? 14 : 7, n ? 10 : 5); if (n < 2) return;
  for (let i = 0; i < many; i++) {
    const y = 1 - 2 * (i + .5) / many, a = i * 2.39996, q = Math.sqrt(1 - y * y), d = [cos(a) * q, y, sin(a) * q], l = r * (.92 + R() * .16), e = [(R() - .5) * r * .22, -r * .08, (R() - .5) * r * .22], o = b.n;
    tube(b, [F.mul(d, r * .5), F.add(F.mul(d, l * .8), F.mul(e, .35)), F.add(F.mul(d, l), e)].map(v => F.add(v, p)), t => r * lerp(.052, .044, t), 5, 2);
    for (let k = o; k < b.n; k++) for (let c = 0; c < 3; c++) b.N[k * 4 + c] = Math.round(b.N[k * 4 + c] * .45 + d[c] * 127 * .55);
  }
}
// ---- the egg wears a knitted hat, so that it stays warm
export function egg(b, R, n) {
  const N = [10, 24, 56][n], k = [1, 2, 4][n];
  M.glaze(b, 0xd8e4ea, 2); pot(b, soft([[1.22, 0], [1.34, .05], [1.3, .22], [.82, .52], [.6, .9], [.86, 1.24], [1.5, 1.8], [1.82, 2.5]], k), N, { v0: .2 });
  M.glaze(b, BLUE, 0); pot(b, soft([[1.82, 2.5], [1.88, 2.6], [1.82, 2.68], [1.7, 2.62], [1.66, 2.3]], k), N);
  M.shell(b, 0xe9c49c); pot(b, Array.from({ length: n ? 12 : 5 }, (_, i, m = n ? 11 : 4) => { const a = lerp(-.45, 1.2, i / m); return [cos(a) * 1.72 * (1 - .12 * sin(a)), 3.2 + sin(a) * 2.3]; }), N);
  M.wool(b, 0xf4eee0, 1); pot(b, soft([[1.72, 3.55], [1.88, 3.62], [1.92, 4.0], [1.84, 4.36], [1.72, 4.42]], k), N);
  M.wool(b, 0xb3241f); pot(b, soft([[1.72, 4.36], [1.76, 4.6], [1.66, 5.1], [1.36, 5.8], [.86, 6.4], [.34, 6.75], [.02, 6.8]], k), N, { v0: 0 });
  if (n) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; M.wool(b, 0xf4eee0); set(b, cos(a) * 1.71, 4.86, sin(a) * 1.71, PI / 2 - a, -.18, 0, 1, () => { for (const [x, y] of [[0, .3], [-.18, .14], [.18, .14], [0, .1], [-.12, -.08], [.12, -.08], [0, -.2]]) ball(b, [x, y, .03], [.1, .1, .05], 6, 4); }); }
  bobble(b, R, [0, 7.05, 0], .74, 0xf4eee0, n);
}

// ---- the honey: a jar with a cap of cloth, tied up with string. At night there is a light in it
export function honey(b, R, n) {
  const N = [12, 28, 60][n], k = [1, 2, 4][n];
  M.amber(b, 0xe6931a, 2); pot(b, soft([[2.1, .22], [2.38, .3], [2.46, .7], [2.46, 3.9], [2.3, 4.4], [2.02, 4.62]], k), N);
  M.amber(b, 0xdfe6e2, 1); pot(b, soft([[2.2, 0], [2.44, .03], [2.52, .16], [2.42, .3], [2.1, .28]], k), N); pot(b, soft([[2.02, 4.6], [2.12, 4.66], [2.12, 4.82], [2.02, 4.9]], k), N);
  // the cap: red and white squares over the lid, the edge stands off in folds
  const fold = (a, t) => t * (.32 + .13 * sin(a * 13) + .07 * sin(a * 5 + 1)), M2 = n > 1 ? 140 : n ? 60 : 18, l = [[0, 5.42], [1.4, 5.4], [1.98, 5.3], [2.16, 5.12], [2.17, 4.86], [2.2, 4.72], [2.34, 4.5], [2.5, 4.2], [2.6, 3.95]];
  M.linen(b, 0xb3201c, 0); skin(b, M2, l.length - 1, (u, v) => { const j = Math.round(v * (l.length - 1)), a = -u * TAU, t = max(0, j - 4) / 4, r = l[j][0] + fold(a, t); return [cos(a) * r, l[j][1] - (j === 8 ? .1 * sin(a * 9) : 0), sin(a) * r]; }, { round: 1, both: n > 0 });
  M.wool(b, 0xe8dcc0, 2); hoop(b, 0, 4.78, 0, 2.24, .085, N, 7); hoop(b, 0, 4.9, 0, 2.22, .085, N, 7);
  if (!n) return; for (const s of [1, -1]) { tube(b, curve([[0, 4.84, 2.28], [s * .5, 5.02, 2.5], [s * .95, 4.8, 2.62], [s * .6, 4.6, 2.66], [0, 4.82, 2.36]], 6), .07, 7); tube(b, curve([[0, 4.84, 2.3], [s * .22, 4.4, 2.84], [s * .4, 3.8, 2.9], [s * .5, 3.3, 2.72]], 5), .07, 7); } ball(b, [0, 4.84, 2.36], .14, 8, 6);
  // its label, written by hand
  M.paper(b, 0xf6ecd2); skin(b, 14, 1, (u, v) => { const a = PI / 2 + (.5 - u) * 1.25; return [cos(a) * 2.485, lerp(1.0, 3.1, v), sin(a) * 2.485]; }); M.paper(b, 0x6b2a18); wrap(b, 2.47, () => letters(b, 'HONEY', 0, 1.78, 0, .5, { t: .05, w: .13 }));
  for (const y of [1.16, 2.94]) skin(b, 14, 1, (u, v) => { const a = PI / 2 + (.5 - u) * 1.16; return [cos(a) * 2.492, y + v * .05, sin(a) * 2.492]; });
  M.amber(b, 0xe08a14); for (const [a, h] of [[.3, 2.9], [2.9, 1.7], [4.4, 2.3]]) { const e = [cos(a), sin(a)]; run(b, [[2.44, 4.4], [2.5, 4.1], [2.53, 4.4 - h * .6], [2.53, 4.4 - h]].map(([r, y]) => [e[0] * r, y, e[1] * r]), .14, 9); lid(b, .05, .5, 18, { x: e[0] * 2.95, z: e[1] * 2.95, rows: [0, .7, 1] }); }
}

// ---- the candle in its holder of blue enamel. Its flame burns at 11.9 m
export const FLAME = 11.5;
export function candle(b, R, n) {
  const N = [12, 28, 60][n], k = [1, 2, 4][n];
  M.metal(b, 0x3f78a8, 1); pot(b, soft([[2.3, 0], [2.4, .02], [2.62, .2], [2.98, .66], [3.12, .86]], k), N); M.metal(b, 0x1a2a3a, 1); pot(b, soft([[3.12, .86], [3.2, .94], [3.14, 1.02], [3.02, .98]], k), N);
  M.metal(b, 0x3f78a8, 1); pot(b, soft([[3.02, .98], [2.7, .5], [2.3, .26], [1.5, .24], [1.42, .4], [1.4, 1.5]], k), N); M.metal(b, 0x1a2a3a, 1); pot(b, soft([[1.4, 1.5], [1.5, 1.58], [1.44, 1.68], [1.2, 1.64], [1.12, 1.2]], k), N);
  M.metal(b, 0x3f78a8, 1); tube(b, Array.from({ length: n > 1 ? 23 : 9 }, (_, i, m = n > 1 ? 22 : 8) => { const a = lerp(-2.5, 2.5, i / m); return [4.05 + cos(a) * 1.12, .86 + sin(a) * 1.12 + .25, 0]; }), t => .2 + .07 * sin(t * PI), n ? 10 : 5, 0);
  M.wax(b, 0xf6ecd4, 3); pot(b, soft([[1.06, 1.3], [1.08, 1.7], [1.05, 6], [1.04, 10.6], [1.02, 10.9], [.92, 11.02], [.8, 10.95], [.55, 10.72], [.02, 10.66]], k), N);
  if (n) { // where it ran over, it is thicker at the lower end
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + R() * .5, h = 1.2 + R() * R() * 7.5, e = cos(a), s = sin(a), w = .13 + R() * .1; run(b, [[.86, 10.97], [1.06, 10.9], [1.12, 10.5], [1.12, 10.7 - h * .5], [1.14, 10.7 - h]].map(([r, y]) => [e * r, y, s * r]), w, n > 1 ? 10 : 6); }
    for (const [x, z, r] of [[1.9, .5, .5], [-1.2, 1.6, .38], [1.95, 1.0, .3]]) lid(b, .32, r, 18, { x, z, rows: [0, .7, 1], dish: -.06 });
  }
  M.felt(b, 0x17120f); tube(b, curve([[0, 10.6, 0], [0, 11.05, 0], [.05, 11.4, 0], [.2, 11.66, .03]], 4), .085, n ? 8 : 5);
}
// the flame by itself: a loose thing of one metre that is made as large as it burns
export const flame = b => { for (const [hex, k, r] of [[0xffd070, 1, 1], [0xfff2c8, .9, .55]]) { b.s(hex, .3, 0, 3, 0, k); pot(b, soft([[.02, 0], [.17 * r, .1], [.24 * r, .3], [.19 * r, .55 * (.5 + r / 2)], [.09 * r, .8 * (.4 + r * .6)], [.01, 1.02 * (.4 + r * .6)]], 3), 14); } };

// ---- the bread: plaited out of three strands and brushed with egg, on a board. Two slices are cut already
export const SPAN = 6.6;
const TWIST = 2.6, swell = t => max(.02, 1 - abs(t * 2 - 1) ** 3.2) ** .5;
const strand = (i, t) => { const a = TAU * (t * TWIST + i / 3), e = swell(t); return [lerp(-SPAN, SPAN, t), 1.42 * e + .78 * e * sin(2 * a) + .1, 1.62 * e * sin(a), 1.5 * e * (.94 + .06 * sin(a * 3))]; };
export const CUT = .73, LOAF = 3.75;
// the outline of the loaf at t, looked for from outside: the strands run aslant, so each point is asked how near the strands are
const outline = (t, n) => {
  const x = lerp(-SPAN, SPAN, t), c = []; for (let i = 0; i < 3; i++) for (let k = -13; k <= 13; k++) c.push(strand(i, clamp(t + k * .012, 0, 1)));
  const hit = (z, y) => c.some(([a, e, g, q]) => (a - x) ** 2 + (e - y) ** 2 + (g - z) ** 2 < q * q);
  return Array.from({ length: n }, (_, k) => { const a = k / n * TAU, u = cos(a), v = sin(a); let r = 4; while (r > .3 && !hit(u * r, 1.5 + v * r)) r -= .15; for (let e = .075; e > .01; e /= 2) r += hit(u * r, 1.5 + v * r) ? e : -e; return [u * r, max(.02, 1.5 + v * r)]; });
};
const slice = (b, t, n, w) => { const l = outline(t, n > 1 ? 56 : 20), p = l.map(q => [q[0], q[1] - 1.5]); M.crust(b, 0xb0682a, 2); for (let i = 0; i < p.length; i++) { const a = p[i], c = p[(i + 1) % p.length]; b.quad([a[0], a[1], w / 2], [a[0], a[1], -w / 2], [c[0], c[1], -w / 2], [c[0], c[1], w / 2]); } M.crumb(b, 0xf3e2b8); for (const s of [1, -1]) { const o = b.v([0, 0, s * w / 2], [0, 0, s]); for (let i = 0; i <= p.length; i++) { const q = p[i % p.length]; b.v([q[0], q[1], s * w / 2], [0, 0, s]); if (i) s > 0 ? b.I.push(o, o + i, o + i + 1) : b.I.push(o, o + i + 1, o + i); } } };
export function loaf(b, R, n) {
  const m = [12, 32, 96][n], N = [6, 12, 30][n], E = CUT + .13, x = strand(0, CUT)[0], o0 = b.n;
  M.crust(b, 0xb0682a, 2); for (let i = 0; i < 3; i++) tube(b, Array.from({ length: m + 1 }, (_, j) => strand(i, j / m * E).slice(0, 3)), t => strand(i, t * E)[3], N, 1);
  for (let i = o0; i < b.n; i++) if (b.P[i * 3] > x) b.P[i * 3] = x; // the knife went straight through
  const l = outline(CUT, n > 1 ? 56 : 18).map(([z, y]) => [z * .95, 1.5 + (y - 1.5) * .95]); M.crumb(b, 0xf3e2b8); const o = b.v([x + .015, 1.5, 0], [1, 0, 0]); for (let i = 0; i <= l.length; i++) { const q = l[i % l.length]; b.v([x + .015, q[1], q[0]], [1, 0, 0]); if (i) b.I.push(o, o + i + 1, o + i); }
  if (n) { set(b, x + 1.25, 1.42, .1, PI / 2, .42, 0, 1, () => slice(b, CUT + .03, n, .5)); set(b, x + 3.6, .27, .5, .3, PI / 2, 0, 1, () => slice(b, CUT + .1, n, .5)); }
  if (n > 1) for (let i = 0; i < 26; i++) { const r = .05 + R() * R() * .3; M.crumb(b, R() < .5 ? 0xf3e2b8 : 0xc88a44); ball(b, [x + .5 + R() * 5.2, r * .7, (R() - .5) * 6.4], [r, r * .75, r * .9], 6, 4); }
}
// its board: a thick plank with round corners and a hole to hang it up by. h: how thick
export const PLANK = { x: 8.6, z: 4.5, h: .74 };
export function board(b, n) {
  const { x, z, h } = PLANK, c = 1.3, l = []; for (const [i, j, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= [2, 5, 14][n]; k++) { const t = (a + k / [2, 5, 14][n]) * PI / 2; l.push([i * (x - c) + cos(t) * c, j * (z - c) + sin(t) * c]); }
  M.wood(b, PALE, 2); along(b, [1, 0, 0], () => set(b, 0, h / 2, 0, 0, PI / 2, 0, 1, () => plate(b, l, h, n ? .1 : .01, n ? [round(.55, 24, 7.3, -3.2).reverse()] : [])), 3);
}
// the bread knife: teeth all along, a wooden handle with three rivets
export function breadKnife(b, n) {
  M.metal(b, 0xc4c7cb); const l = [[0, -.12], [.3, -.62]], m = n > 1 ? 30 : 5; for (let i = 0; i < m; i++) { const x = lerp(.5, 8.6, i / m); l.push([x, -.66], [x + 4.05 / m, -.55]); } l.push([8.75, -.6], [9.15, -.2], [9.2, .28], [8.9, .5], [0, .5]);
  set(b, 0, .13, 0, 0, -PI / 2, 0, 1, () => plate(b, l, .09, .03)); M.wood(b, 0x7a4a2a, 1); along(b, [1, 0, 0], () => set(b, 0, .24, 0, 0, -PI / 2, 0, 1, () => plate(b, soft([[.25, -.5], [.1, .5], [-1.6, .62], [-3.6, .52], [-5.0, .7], [-5.4, .3], [-5.25, -.5], [-3.6, -.5], [-1.6, -.42], [.25, -.5]], n ? 4 : 1).slice(0, -1).map(p => [p[0], p[1]]), .42, .12))); M.metal(b, 0xc9a24a, 2); for (const x of [-1, -2.6, -4.2]) F.bolt(b, [x, .45, 0], [0, 1, 0], .17);
}

// ---- a wedge of mountain cheese: its point at the middle, its rind to -x. Somebody has cut a door into it
export const WEDGE = { a: .36, r: 10.6, h: 4.7, door: 7.3, dw: 1.15, dh: 1.95 };
export function cheese(b, R, n) {
  const { a, r, h, door, dw, dh } = WEDGE, T = PI - a, L = r / 1, N = n > 1 ? 18 : n ? 8 : 4;
  // the two cut faces; in the front one is the door
  M.crumb(b, 0xf2cc66, 1); put(b, 0, 0, 0, a, () => { if (n) holed(b, -L, 0, 0, h, 0, -door, dw, dh, n > 1 ? 12 : 7); else b.quad([-L, 0, 0], [0, 0, 0], [0, h, 0], [-L, h, 0]); });
  put(b, 0, 0, 0, -a, () => b.quad([0, 0, 0], [-L, 0, 0], [-L, h, 0], [0, h, 0]));
  M.wax(b, 0xb87a38, 2); skin(b, N, n ? 8 : 2, (u, v) => { const t = lerp(PI + a, PI - a, u), q = r + .22 * sin(v * PI); return [cos(t) * q, v * h, sin(t) * q]; });
  if (n) for (const s of [1, -1]) for (const [w, z, c] of [[0, 0, 0], [.17, .012, 1]]) { c ? M.wax(b, 0xa06a30, 2) : M.crumb(b, 0xf2cc66, 1); put(b, 0, 0, 0, s * a, () => skin(b, 1, 8, (u, v) => [lerp(-r - .22 * sin(v * PI), -r + w, s > 0 ? u : 1 - u), v * h, s * z])); }
  const o = b.v([0, h, 0], [0, 1, 0], 0, 0); for (let i = 0; i <= N; i++) { const t = lerp(T, PI + a, i / N); b.v([cos(t) * r, h, sin(t) * r], [0, 1, 0], cos(t) * r, sin(t) * r); if (i) b.I.push(o, o + i + 1, o + i); }
  if (!n) return;
  // round holes in it, deep enough to put something in
  const hole = (d, y, q, s) => put(b, 0, 0, 0, s > 0 ? a : -a, () => { const z = s * .012; M.crumb(b, 0xb98a34, 1); const o = b.v([-d, y, z], [0, 0, s]); for (let i = 0; i <= 16; i++) { const t = i / 16 * TAU; b.v([-d + cos(t) * q, y + sin(t) * q * .92, z], [-.6 * cos(t), -.6 * sin(t), .5 * s]); if (i) s > 0 ? b.I.push(o, o + i, o + i + 1) : b.I.push(o, o + i + 1, o + i); } });
  for (const [d, y, q, s] of [[2.4, 3.2, .34, 1], [3.6, 1.5, .5, 1], [4.9, 3.6, .42, 1], [9.4, 3.4, .36, 1], [9.5, 1.2, .26, 1], [2.9, 1.7, .4, -1], [4.6, 3.3, .55, -1], [6.4, 1.6, .7, -1], [8.1, 3.5, .38, -1], [9.3, 1.4, .3, -1]]) hole(d, y, q, s);
}

// ---- today's paper is tomorrow's: folded twice, a little bent. w, d: half its size
export const PAPER = { w: 6.3, d: 4.4, h: .5 };
export const bend = (x, z) => .42 + smooth(5.3, 6.3, abs(x)) * (.12 + .16 * sin(z * .8 + (x > 0 ? 0 : 2.4))) + .10 * smooth(3.6, 4.4, abs(z)) * (1 + sin(x * .7)); // level where the print is
export function paper(b, n) {
  const { w, d } = PAPER, m = n > 1 ? 24 : 6; M.paper(b, 0xe6dfcf);
  skin(b, m, m, (u, v) => { const x = lerp(-w, w, u), z = lerp(d, -d, v); return [x, bend(x, z), z]; });
  for (let i = 0; i < (n > 1 ? 7 : 2); i++) { const y = -.05 * i, s = i * .035 * (i % 2 ? 1 : -.4); for (const [p, q] of [[u => [lerp(-w, w, u) + s, d + s], 0], [u => [w + s, lerp(d, -d, u) + s], 0], [u => [lerp(w, -w, u) + s, -d - s], 0], [u => [-w - s, lerp(-d, d, u)], 1]]) { M.paper(b, q ? 0xd8d0be : 0xe6dfcf); skin(b, m, 1, (u, v) => { const [x, z] = p(u), k = bend(clamp(x, -w, w), clamp(z, -d, d)); return [x, max(0, (k - .02) * (1 + y * 2 / .8) - (1 - v) * .06), z]; }, { both: 1 }); } }
}
// a pair of spectacles, folded, with frames of horn
export function specs(b, n) {
  const N = n > 1 ? 30 : 14; for (const s of [1, -1]) { M.metal(b, 0x6a3c1c, 1); set(b, s * 1.38, 1.18, 0, 0, -.12, 0, 1, () => { hoop(b, 0, 0, 0, 1.06, .13, N, 8, 0); M.amber(b, 0xeef4f2, 1); lid0(b, 1.0, N); }); M.metal(b, 0x6a3c1c, 1); tube(b, curve([[s * 2.44, 1.5, -.08], [s * 2.62, 1.44, -.35], [s * 2.2, .6, -1.1], [-s * .4, .32, -1.6 - (s > 0 ? .3 : 0)], [-s * 1.9, .22, -1.75 - (s > 0 ? .3 : 0)], [-s * 2.3, .12, -1.3 - (s > 0 ? .3 : 0)]], 5), .12, 8); }
  M.metal(b, 0x6a3c1c, 1); tube(b, curve([[-.42, 1.4, 0], [0, 1.66, .06], [.42, 1.4, 0]], 5), .11, 8);
}
const lid0 = (b, r, n) => { for (const s of [1, -1]) { const o = b.v([0, 0, s * .1], [0, 0, s]); for (let i = 0; i <= n; i++) { const a = i / n * TAU; b.v([cos(a) * r, sin(a) * r, s * .03], F.nrm([cos(a) * .3, sin(a) * .3, s])); if (i) s > 0 ? b.I.push(o, o + i, o + i + 1) : b.I.push(o, o + i + 1, o + i); } } };
export { M, heart, atan2, soft };
