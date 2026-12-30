// Tools for the new places of Hanlu Bay: round shapes with smooth light, curved roofs, solid ground that follows any surface, people, lamps and plants.
// One Kit per loaded city, made in build(). It has dice of its own: everything that stood here before keeps its place.
import { rng, lerp, clamp, packRGB, lin, kind } from '../../core/util.js';
import * as G from '../poly.js';
import { PREFABS as D, M } from '../prefabs.js';
import { LOD, RANGE, NOSH, BIG } from '../props.js';
import { plot, LAYOUT } from '../lands/earth.js';
import { SPAN, NM } from '../lands/geo.js';
export const { sin, cos, atan2, hypot, min, max, abs, sqrt, floor, ceil, round, PI } = Math;
export const TAU = PI * 2, SEA = -1.7, tone = h => packRGB(lin(h));
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const nrm = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
// how far (x, z) is from a line of points
export const beside = (x, z, line) => { let d = 1e9; for (let i = 1; i < line.length; i++) { const [a, c] = line[i - 1], X = line[i][0] - a, Z = line[i][1] - c, t = clamp(((x - a) * X + (z - c) * Z) / (X * X + Z * Z || 1)); d = min(d, hypot(x - a - X * t, z - c - Z * t)); } return d; };
// between two colours written as 0xrrggbb
export const blend = (a, b, t) => { const q = s => round(lerp(a >> s & 255, b >> s & 255, t)) << s; return q(16) | q(8) | q(0); };
// a new kind of prop. near, mid: up to where the full version and (if there is one) the plainer one are drawn, far: the plainest, up to range. shade: the plainest is good enough for the shadow
export function add(n, range, fn, o = {}) {
  D[n] = fn; RANGE[n] = range;
  if (o.flat) NOSH.add(n);
  if (o.big) BIG.add(n);
  if (!o.far) return;
  const l = LOD[n] = [[n, o.near ?? 160]];
  if (o.mid) { D[n + 'Mid'] = o.mid; l.push([n + 'Mid', o.upto ?? 110]); if (o.shade) l.shade = n + 'Far'; }
  D[n + 'Far'] = o.far; l.push([n + 'Far', range]);
}

// ---- what things are made of. The pen for a stuff: its photographed surface (surfaces.js) and how that is worn, or a plain colour with roughness, metal and kind
const MADE = {
  lacquer: ['lacquer', { wear: .3 }], plank: ['planks', { wear: .7 }], timber: ['planks', { wear: .45 }], bark: ['bark', {}], paint: ['lacquer', { rough: .5, wear: .5, size: 1.4 }], stone: ['stucco', { wear: .7, moss: .15 }], blocks: ['stoneRough', { wear: .7, moss: .2 }],
  moss: ['mossStone', { own: false, wear: .6, moss: .5 }], rock: ['rock', { own: true, moss: .55 }], plaster: ['stucco', { wear: .6 }], iron: ['paintedMetal', { metal: .6, rough: .5, wear: .3 }], rust: ['rust', {}], earth: ['dirt', { wear: 0 }], bamboo: ['bamboo', { rough: .42, wear: .25 }],
  straw: ['bark', { own: true, size: .55, rough: .95, wear: .1 }], mat: ['mat', { rough: .9, wear: .3 }], cloth: ['mat', { rough: .96, wear: .2, size: .14 }], rope: ['mat', { rough: .96, wear: .5, size: .3 }], glaze: ['crackle', { rough: .17, wear: .4, size: .7 }], mosaic: ['mosaic', { rough: .2, wear: .35 }],
  card: ['concrete', { size: .9, wear: .25, rough: .92 }], gild: [.3, .45], tin: [.5, .5, M.metal], brass: [.32, .5], bone: [.3], dark: [.95],
};
export const pen = (b, k, c = 0xffffff, o = {}) => { const [r, m = 0, kind = 0] = MADE[k]; return typeof r === 'string' ? b.scan(r, min(c, 0xfffffe) /* pure white would mean: as in the picture */, { ...m, inst: o.tint, ...o }) : b.s(c, o.rough ?? r, m, kind, o.tint ?? 0, 0); };
export const glow = (b, c = 0xffc070, e = 1) => b.s(c, .5, 0, M.lamp, 0, e);

// ---- shapes the prefab builder has no word for
// smooth chance in space, 0 to 1
const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const chance = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), q = (a, b) => lerp(h3(i, j + a, k + b), h3(i + 1, j + a, k + b), u), r = b => lerp(q(0, b), q(1, b), v); return lerp(r(0), r(1), w); };
// a boulder about r in size: a lumpy ball with flat faces broken off. n round, m up
export function boulder(b, x, y, z, r, seed, n = 14, m = 9, sy = .72) {
  const R = rng(seed), cut = Array.from({ length: 9 }, () => { const a = R() * TAU, v = R() * 1.7 - .7, q = sqrt(max(0, 1 - v * v)); return [cos(a) * q, v, sin(a) * q, .62 + R() * .25]; });
  const P = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n }, (_, j) => { const v = -cos(i / m * PI), q = sqrt(max(0, 1 - v * v)), a = -j / n * TAU, d = [cos(a) * q, v, sin(a) * q], s = .82 + .42 * chance(d[0] * 1.6 + seed, d[1] * 1.6 + 9, d[2] * 1.6) + .12 * chance(d[0] * 5 + seed, d[1] * 5, d[2] * 5), p = d.map(e => e * s); for (const c of cut) { const t = p[0] * c[0] + p[1] * c[1] + p[2] * c[2] - c[3]; if (t > 0) for (let e = 0; e < 3; e++) p[e] -= c[e] * t * .9; } return [x + p[0] * r, y + p[1] * r * sy, z + p[2] * r]; }));
  return skin(b, P, { wrap: 1, uv: r });
}
// a skin over rows of points P[i][j], lit smoothly. wrap: every row is a closed ring. tint(i, j): one colour per tile, like a mosaic; dye(i, j): a colour at every point; hole(i, j): no tile here; flip(i, j): this tile is folded along its other diagonal; roll: [radius, how far along every row is], a photographed surface is then wound round it as round a pole
export function skin(b, P, { wrap = 0, tint = null, dye = null, hole = null, flip = null, side = 1, uv = 1, roll = null } = {}) {
  const n = P.length, m = P[0].length, J = wrap ? m : m - 1, jj = j => wrap ? (j + m) % m : clamp(j, 0, m - 1), wound = roll && b.k[3] >= M.scan ? b.roll(roll[0], J) : null, put = wound ? (i, j, p, q) => { b.on = true; const k = b.v(p, q, ...wound(j / J, roll[1][i])); b.on = false; return k; } : (i, j, p, q, u, w) => b.v(p, q, u, w);
  const N = P.map((row, i) => row.map((_, j) => nrm(cross(sub(row[jj(j + 1)], row[jj(j - 1)]), sub(P[min(n - 1, i + 1)][j], P[max(0, i - 1)][j]))).map(v => v * side)));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if (hypot(...N[i][j]) < .5) N[i][j] = (N[i + 1] ?? N[i - 1])[j].map((v, k) => k === 1 ? v || side * .01 : v); // the tip of a shape borrows from the ring beside it
  const face = (a, c, d, e) => side > 0 ? b.I.push(a, c, d, a, d, e) : b.I.push(a, d, c, a, e, d);
  if (!tint) {
    const k = b.n;
    for (let i = 0; i < n; i++) for (let j = 0; j <= J; j++) { if (dye) { const h = dye(i, jj(j)); b.c = [h >> 16 & 255, h >> 8 & 255, h & 255, b.c[3]]; } put(i, j, P[i][jj(j)], N[i][jj(j)], j / J * uv, i / (n - 1) * uv); }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < J; j++) { if (hole?.(i, j)) continue; const a = k + i * (J + 1) + j, c = a + J + 1; flip?.(i, j) ? face(a + 1, c + 1, c, a) : face(a, a + 1, c + 1, c); }
    return b;
  }
  const rough = b.c[3];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < J; j++) {
    const h = tint(i, j); if (h === null) continue;
    b.c = [h >> 16 & 255, h >> 8 & 255, h & 255, rough];
    const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(([u, v], e) => put(u, v, P[u][jj(v)], N[u][jj(v)], e === 1 || e === 2 ? 1 : 0, e > 1 ? 1 : 0));
    face(...q);
  }
  return b;
}
// rings of n points round a line of points. r: the radius, or r(i) at point i, or [across, up]; up: what counts as upright (for a line that goes up itself: z)
export function rings(pts, r, n = 10, up = null, turn = 0) {
  if (!up) { const d = nrm(sub(pts[pts.length - 1], pts[0])); up = abs(d[1]) > .9 ? [0, 0, 1] : [0, 1, 0]; }
  return pts.map((p, i) => {
    const T = nrm(sub(pts[min(pts.length - 1, i + 1)], pts[max(0, i - 1)])), S = nrm(cross(up, T)), U = cross(T, S), q = typeof r === 'function' ? r(i) : r, [a, c] = Array.isArray(q) ? q : [q, q];
    return Array.from({ length: n }, (_, j) => { const g = j / n * TAU + turn, u = cos(g) * a, v = sin(g) * c; return [p[0] + S[0] * u + U[0] * v, p[1] + S[1] * u + U[1] * v, p[2] + S[2] * u + U[2] * v]; });
  });
}
export const tube = (b, pts, r, n = 8, up, o) => { let l = 0; const w = typeof r === 'function' ? r(pts.length >> 1) : r; return skin(b, rings(pts, r, n, up), { wrap: 1, roll: [max(.004, Array.isArray(w) ? max(...w) : w), pts.map((p, i) => l += i ? hypot(...sub(p, pts[i - 1])) : 0)], ...o }); };
// a light bulb that hangs down, round from close by. (x, y, z): its middle
export const globe = (b, x, y, z, r, n = 8) => b.lathe([[0, y - r], [r * .72, y - r * .68], [r, y], [r * .72, y + r * .68], [r * .36, y + r * 1.15]], n, x, z);
export const ball = (b, x, y, z, r, n = 10, m = 6, sy = 1) => b.lathe(Array.from({ length: m + 1 }, (_, i) => { const a = (i / m - .5) * PI; return [cos(a) * r, y + sin(a) * r * sy]; }), n, x, z);
// points on a smooth line through a few given ones
export function curve(p, n) {
  const o = [];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < n; k++) {
    const t = k / n, A = p[max(0, i - 1)], B = p[i], C = p[i + 1], E = p[min(p.length - 1, i + 2)];
    o.push(B.map((_, q) => .5 * (2 * B[q] + (C[q] - A[q]) * t + (2 * A[q] - 5 * B[q] + 4 * C[q] - E[q]) * t * t + (3 * B[q] - A[q] - 3 * C[q] + E[q]) * t * t * t)));
  }
  o.push(p[p.length - 1]);
  return o;
}
// a way through a few points, measured in metres: at(s, q) puts the place s metres along it and the heading there into q
export class Track {
  constructor(p, n = 14) { const a = this.a = curve(p, n), d = this.d = [0]; for (let i = 1; i < a.length; i++) d.push(d[i - 1] + hypot(...sub(a[i], a[i - 1]))); this.L = d[d.length - 1]; }
  at(s, q) { const { a, d } = this; s = clamp(s, 0, this.L); let i = 0, j = d.length - 1; while (j - i > 1) { const m = i + j >> 1; d[m] <= s ? i = m : j = m; } const A = a[i], B = a[j], k = (s - d[i]) / (d[j] - d[i] || 1), h = i => { const u = a[max(0, i - 1)], v = a[min(a.length - 1, i + 1)]; return atan2(v[0] - u[0], v[2] - u[2]); }, y0 = h(i), y1 = h(j); for (let e = 0; e < 3; e++) q[e] = lerp(A[e], B[e], k); q[3] = y0 + (((y1 - y0 + PI * 3) % TAU) - PI) * k; return q; }
}
// a flat shape with a thickness: a fin, a leaf, a fish made of board. pts: its outline in the plane of u and v, round a middle that sees all of them
export function plate(b, o, u, v, pts, thick = .06) {
  const n = nrm(cross(u, v)), at = ([x, y], s) => [0, 1, 2].map(k => o[k] + u[k] * x + v[k] * y + n[k] * s * thick / 2);
  for (let i = 1; i < pts.length - 1; i++) { b.tri(at(pts[0], 1), at(pts[i], 1), at(pts[i + 1], 1)); b.tri(at(pts[0], -1), at(pts[i + 1], -1), at(pts[i], -1)); }
  if (thick > .03) for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; b.quad(at(p, -1), at(q, -1), at(q, 1), at(p, 1)); }
  return b;
}
// a slope of round tiles. at(x, t): its surface, x metres along the eaves, t from 0 at the eaves to 1; till(x): where that row of tiles ends; out: which way the slope looks
export function tiles(b, x0, x1, at, till, out, { c = .36, rows = 4, col = [0x3f7f6e, 0x2c6156], cap = 0xb08a3a } = {}) {
  const n = max(1, round((x1 - x0) / c)), w = (x1 - x0) / n, S = [[0, 0], [.34, 0], [.44, .075], [.67, .12], [.90, .075], [1, 0]];
  for (let i = 0; i < n; i++) {
    const X = x0 + w * i, m = X + w * .67, T = min(1, till(X + w * .5)); if (T < .03) continue;
    const R = max(1, ceil(rows * T)), e = sub(at(X + w, 0), at(X, 0)), v = chance(X * 3.1, out[0] * 7 + 3, out[2] * 7), G = Array.from({ length: R + 1 }, (_, j) => { const t = T * j / R, p = at(m, t), q = at(m, min(1, t + .03)), d = q[1] === p[1] && q[0] === p[0] && q[2] === p[2] ? sub(p, at(m, t - .03)) : sub(q, p); let k = nrm(cross(e, d)); if (k[1] < 0) k = k.map(a => -a); return S.map(([u, h]) => at(X + u * w, t).map((a, q) => a + k[q] * h)); });
    pen(b, 'glaze', blend(blend(col[0], col[1], v), 0x14100c, chance(X * 1.3, 5, out[0] + out[2]) * .3), { rough: .34 }); const up = cross(e, sub(at(m, .1), at(m, 0)))[1] > 0; skin(b, G, { side: up ? 1 : -1 });
    const p = G[0][3], f = [0, 1, 2].map(k => p[k] - (k === 1 ? .07 : 0)), r = w * .27; pen(b, 'glaze', cap); const o = b.v(f.map((a, k) => a + out[k] * .05), out), sx = [out[2], 0, -out[0]]; for (let k = 0; k < 7; k++) { const a = k / 6 * TAU, q = [cos(a) * r, sin(a) * r]; b.v([f[0] + sx[0] * q[0] + out[0] * .03, f[1] + q[1], f[2] + sx[2] * q[0] + out[2] * .03], nrm([out[0] + sx[0] * q[0] * 3, q[1] * 3, out[2] + sx[2] * q[0] * 3])); if (k) b.I.push(o, o + k, o + k + 1); }
    const l = G[0][0], h = G[0][1]; b.tri([l[0] + out[0] * .02, l[1] - .02, l[2] + out[2] * .02], [h[0] + out[0] * .02, h[1] - .02, h[2] + out[2] * .02], [(l[0] + h[0]) / 2 + out[0] * .04, l[1] - .17, (l[2] + h[2]) / 2 + out[2] * .04]);
  }
  return b;
}
// a tiled roof with hollow slopes and corners that turn up. w along x, d along z; y: its eaves, h: how far its ridge stands above them; ridge: how long that is; top: where the slopes end (1 = at the ridge); raft: how far rafters are seen below; fine: every single tile; part: how thick boards and ridges are (1 = on a house)
export function eaves(b, x, y, z, w, d, h, { tiles: col = [0x3f7f6e, 0x2c6156], trim = 0xb08a3a, edge = 0x7e2c20, lift = .1 * min(w, d), ridge = max(0, w - d), top = 1, step = .46, rows = 6, fine = 0, raft = 0, c = .36, fig = clamp(min(w, d) / 11, .3, 1), part = 1 } = {}) {
  const hw = w / 2, hd = d / 2, rh = ridge / 2, Y = (s, t) => y + h * t ** 1.5 + lift * min(1, abs(s)) ** 4 * (1 - t) ** 2.4;
  for (let k = 0; k < 4; k++) {
    const side = k & 1, H = side ? hd : hw, E = side ? 0 : rh, D = side ? hw - rh : hd, g = k > 1 ? -1 : 1, out = side ? [g, 0, 0] : [0, 0, g], half = t => lerp(H, E, t), at = (u, t) => { const s = u / max(.01, half(t)), v = lerp(side ? hw : hd, side ? rh : 0, t) * g; return side ? [x + v, Y(s, t), z + u] : [x + u, Y(s, t), z + v]; };
    if (fine) tiles(b, -H, H, at, u => min(top, (H - abs(u)) / max(.01, H - E)), out, { col, cap: trim, c, rows });
    else { const n = max(6, round(H / step) * 2), P = Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => at((j / n * 2 - 1) * half(i / rows * top), i / rows * top))); pen(b, 'glaze', col[0], { rough: .4 }); skin(b, P, { side: (side ? 1 : -1) * -g > 0 ? 1 : -1, tint: (i, j) => blend(col[j & 1], 0x101010, (i * 7 + j * 3) % 5 * .035) }); }
    const q = Array.from({ length: 25 }, (_, j) => at((j / 12 - 1) * H, 0)); pen(b, 'timber', edge); skin(b, [q.map(p => [p[0] - out[0] * .06, p[1] - .24 * part, p[2] - out[2] * .06]), q.map(p => [p[0] - out[0] * .06, p[1] - .02, p[2] - out[2] * .06])], { side: (side ? 1 : -1) * g > 0 ? -1 : 1 });
    if (raft) { pen(b, 'timber', 0x5a2a1c); const n = round(H * 2 / .62), t1 = min(1, raft / D); for (let j = 0; j <= n; j++) { const u = (j / n * 2 - 1) * (H - .12), t = min(t1, (H - abs(u)) / max(.01, H - E)); if (t < .02) continue; const p = at(u, .015), q2 = at(u, t); b.bar([p[0], p[1] - .17, p[2]], [q2[0], q2[1] - .17, q2[2]], .09, .11); } }
    if (raft) { pen(b, 'plank', 0x7a3a28); const n = 12, t1 = min(1, raft / D), P = [0, 1].map(i => Array.from({ length: n + 1 }, (_, j) => { const p = at((j / n * 2 - 1) * half(i * t1), i * t1); return [p[0], p[1] - .09, p[2]]; })); skin(b, P, { side: (side ? 1 : -1) * g > 0 ? 1 : -1 }); }
    const hip = Array.from({ length: fine ? 11 : 6 }, (_, i, a) => { const p = at(half(i / (fine ? 10 : 5) * top) * g * (side ? -1 : 1), i / (fine ? 10 : 5) * top); p[1] += .12 * part; return p; }), e = hip[0], f = hip[1], l = hypot(e[0] - f[0], e[2] - f[2]) || 1;
    pen(b, 'glaze', trim); tube(b, [[.62, .62], [.34, .2]].map(([a, c]) => [e[0] + (e[0] - f[0]) / l * a * fig, e[1] + c * fig, e[2] + (e[2] - f[2]) / l * a * fig]).concat(hip), i => (i > 1 ? .15 : i ? .12 : .04) * (.4 + .6 * fig) * part, fine ? 8 : 5);
    if (fine) for (let i = 1; i < 4; i++) { const p = hip[i]; plate(b, [p[0], p[1] + .1, p[2]], nrm([e[0] - f[0], 0, e[2] - f[2]]), [0, 1, 0], [[-.16, 0], [.16, 0], [.24, .3], [.05, .22], [-.06, .42], [-.2, .2]].map(v => v.map(q => q * fig)), .1 * fig); }
  }
  if (top === 1) {
    const g = fig, Y = y + h; pen(b, 'glaze', trim);
    if (rh > .1) {
      b.box(x - rh - .2 * g, Y - .08 * part, z - .17 * g, x + rh + .2 * g, Y + .16 * g, z + .17 * g); pen(b, 'glaze', blend(trim, col[1], .7)); b.box(x - rh - .1 * g, Y + .16 * g, z - .11 * g, x + rh + .1 * g, Y + .36 * g, z + .11 * g);
      pen(b, 'glaze', trim); tube(b, [[x - rh - .22 * g, Y + .4 * g, z], [x + rh + .22 * g, Y + .4 * g, z]], .1 * g, fine ? 8 : 5);
      for (const s of [1, -1]) plate(b, [x + s * (rh + .1 * g), Y + .3 * g, z], [s, 0, 0], [0, 1, 0], [[-.62, 0], [.3, 0], [.42, .3], [.74, .85], [.34, .66], [.1, .75], [.02, 1.15], [-.2, .7], [-.45, .5]].map(v => v.map(q => q * g)), .2 * g);
    } else b.lathe([[.3, -.1], [.34, .12], [.14, .3], [.26, .55], [.2, .8], [.03, 1.3]].map(([r, e]) => [r * g, Y + e * g]), fine ? 14 : 7, x, z);
  }
  return b;
}
// boards laid across a way that runs along z: every one by itself, not quite straight. w: how wide the way is, y: their top
export function boards(b, w, z0, z1, y, dice, c = 0x9a7a52, wide = .15, thick = .045) {
  const n = round((z1 - z0) / wide), s = (z1 - z0) / n;
  for (let i = 0; i < n; i++) { const z = z0 + s * (i + .5), h = y - dice() * .008, e = (dice() - .5) * .05, t = (dice() - .5) * .012, x0 = -w / 2 + e, x1 = w / 2 + e, g = s / 2 - .004; pen(b, 'plank', blend(c, dice() < .5 ? 0x6a5a48 : 0xb8a078, dice() * .4)); b.quad([x0, h, z + g + t], [x1, h, z + g - t], [x1, h, z - g - t], [x0, h, z - g + t], [0, 0, g * 2, w], [0, 1, 0]); b.quad([x0, h - thick, z + g + t], [x1, h - thick, z + g - t], [x1, h, z + g - t], [x0, h, z + g + t]); b.quad([x1, h - thick, z + g], [x1, h - thick, z - g], [x1, h, z - g], [x1, h, z + g]); b.quad([x0, h - thick, z - g], [x0, h - thick, z + g], [x0, h, z + g], [x0, h, z - g]); }
  return b;
}
// a gangway from a to c: two beams, level treads between them, posts and a rope at both sides (rail 1) or at one (-1 left, 2 right)
export function gangway(b, a, c, w = 1.6, { rail = 1, dice = rng(9), wood = 0x9a7a52, beam = 0x6a4a32, post = 1.6 } = {}) {
  const l = hypot(c[0] - a[0], c[2] - a[2]), ux = (c[0] - a[0]) / l, uz = (c[2] - a[2]) / l, sx = uz * w / 2, sz = -ux * w / 2, n = max(2, round(l / .26)), yaw = atan2(ux, uz);
  pen(b, 'timber', beam); for (const s of [.86, -.86]) b.bar([a[0] + sx * s, a[1] - .15, a[2] + sz * s], [c[0] + sx * s, c[1] - .15, c[2] + sz * s], .1, .2);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n; pen(b, 'plank', blend(wood, dice() < .5 ? 0x6a5a48 : 0xb8a078, dice() * .4)); b.at(lerp(a[0], c[0], t), lerp(a[1], c[1], t) - .03, lerp(a[2], c[2], t), yaw + (dice() - .5) * .03); b.box(-w / 2 + dice() * .03, -.02, -.12, w / 2 - dice() * .03, .025, .12, ''); b.at(); }
  const m = max(1, round(l / post)); for (const s of rail === 1 ? [1, -1] : rail ? [rail > 1 ? 1 : -1] : []) { const P = Array.from({ length: m + 1 }, (_, i) => mix3(a, c, i / m)).map(p => [p[0] + sx * s * .96, p[1], p[2] + sz * s * .96]); pen(b, 'timber', beam); for (const p of P) { b.bar([p[0], p[1] - .3, p[2]], [p[0], p[1] + 1.0, p[2]], .085, .085); } pen(b, 'rope', 0xb09a68); for (let i = 0; i < m; i++) for (const h of [.92, .5]) { const p = P[i], q = P[i + 1], g = mix3(p, q, .5); tube(b, curve([[p[0], p[1] + h, p[2]], [g[0], g[1] + h - .07, g[2]], [q[0], q[1] + h, q[2]]], 2), .018, 5); } }
  return b;
}
// a paper lantern: r wide, k: how tall for its width
export function lantern(b, x, y, z, r, col = 0xd8321f, k = 1.1, n = 10, emi = .8) {
  const H = r * k;
  b.s(col, .75, 0, M.lamp, 0, emi); b.lathe([[r * .42, y - H], [r * .8, y - H * .72], [r * .98, y - H * .3], [r, y], [r * .98, y + H * .3], [r * .8, y + H * .72], [r * .42, y + H]], n, x, z);
  b.s(0x2a1a10, .7); b.cyl([x, y + H, z], [x, y + H + r * .22, z], r * .46, r * .4, n, 2); b.cyl([x, y - H - r * .16, z], [x, y - H, z], r * .4, r * .46, n, 1);
  b.s(0xe0b040, .7); b.cyl([x, y - H - r * .9, z], [x, y - H - r * .16, z], r * .13, r * .05, 5, 1);
  return b;
}
// a part of an animal: a soft tube along L and the hair on it. r(t): half its width and height; c(t, a, hair): the colour there, a is 0 on top, null: bare; hair: how many of them, len long; way: 1 if they lie against the line, as on the back; low: no hair further round than that
export function pelt(b, R, L, r, n, c, hair, len, way = 1, low = 9) {
  const add3 = (p, q, k) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k];
  const m = L.length - 1, F = L.map((p, i) => { const t = nrm(sub(L[min(m, i + 1)], L[max(0, i - 1)])), s = nrm([1 - t[0] * t[0], -t[0] * t[1], -t[0] * t[2]]), u = cross(t, s).map(v => v * way); return { t, s, u }; }), dir = (i, a) => { const { s, u } = F[i]; return [0, 1, 2].map(k => s[k] * sin(a) + u[k] * cos(a)); }, at = (i, a, g = 1) => { const [w, h] = r(i / m), { s, u } = F[i]; return [0, 1, 2].map(k => L[i][k] + (s[k] * sin(a) * w + u[k] * cos(a) * h) * g); };
  b.s(0xffffff, .95); skin(b, L.map((_, i) => Array.from({ length: n }, (_, j) => at(i, j / n * TAU))), { wrap: 1, side: -way, dye: (i, j) => blend(c(i / m, ((j / n * TAU + PI) % TAU) - PI), 0x000000, .12) });
  for (let q = 0; q < hair; q++) { const i = min(m - 1, floor(R() * m)), g = R(), a = (R() * 2 - 1) * PI, tone = c((i + g) / m, a, 1); if (abs(a) > low || tone === null) continue; const p = at(i, a, .97), e = at(i + 1, a, .97), o = nrm(dir(i, a)), v = nrm(sub(way > 0 ? p : e, way > 0 ? e : p)), h = nrm([0, 1, 2].map(k => v[k] + o[k] * .24 + (R() - .5) * .42)), w = nrm(cross(o, h)), B = p.map((v, k) => lerp(v, e[k], g)), l = len * (.6 + R() * .7), k = .0035 + len * .07; b.s(blend(tone, R() < .5 ? 0xffe0b0 : 0x100804, R() * .26), .95); b.tri(add3(B, w, k), add3(B, w, -k), add3(B, h, l), nrm(add3(o, h, .35))); }
}
// posts and two rails along a line
export function fence(b, pts, h = 1, w = .06, step = 1.8) {
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1], n = max(1, round(hypot(q[0] - p[0], q[2] - p[2]) / step));
    for (const y of [h, h * .5]) b.bar([p[0], p[1] + y, p[2]], [q[0], q[1] + y, q[2]], y === h ? w * 1.5 : w);
    for (let k = i ? 1 : 0; k <= n; k++) { const s = mix3(p, q, k / n); b.bar(s, [s[0], s[1] + h, s[2]], w * 1.4); }
  }
  return b;
}
// a box full of leaves, or of blossom: n of them round (x, y, z)
export function leaves(b, x, y, z, w, h, d, n, r, dice, light = [150, 190, 110], autumn = 0) {
  b.s(0xffffff, .8, 0, M.leaf, 0);
  for (let i = 0; i < n; i++) {
    const c = [x + (dice() - .5) * w, y + (dice() - .5) * h, z + (dice() - .5) * d], g = nrm([(c[0] - x) / w, (c[1] - y) / h + .35, (c[2] - z) / d]), K = b.leafCard(c, [g[0] + dice() - .5, g[1] + dice() - .5, g[2] + dice() - .5], r * (.7 + dice() * .6), 0, dice() * 6), k = b.n, s = .7 + dice() * .3;
    b.c = [light[0] * s, light[1] * s, light[2] * s, floor(dice() * 250)];
    for (let q = 0; q < 4; q++) b.v(K[q], g, (q === 1 || q === 2 ? .5 : 0) + autumn * .5, q > 1 ? 1 : 0);
    b.I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  return b;
}

// one leaf on the skin of a bush at p, whose skin looks along g there: r big
export function sprig(b, p, g, r, dice, light) { b.s(0xffffff, .8, 0, M.leaf, 0); const K = b.leafCard(p, [g[0] + dice() - .5, g[1] + dice() - .5, g[2] + dice() - .5], r * (.7 + dice() * .6), 0, dice() * 6), k = b.n, s = .7 + dice() * .3; b.c = [light[0] * s, light[1] * s, light[2] * s, floor(dice() * 250)]; for (let q = 0; q < 4; q++) b.v(K[q], g, q === 1 || q === 2 ? .5 : 0, q > 1 ? 1 : 0); b.I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
// one flower of five petals at p that looks along g: e from its middle to the tips, turned by t
export function blossom(b, p, g, e, c, t, eye = 0xf0dc8a, tint = 0) {
  const u = nrm(cross(g, abs(g[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), v = cross(g, u), at = (a, l, up) => [p[0] + (u[0] * cos(a) + v[0] * sin(a)) * l + g[0] * up, p[1] + (u[1] * cos(a) + v[1] * sin(a)) * l + g[1] * up, p[2] + (u[2] * cos(a) + v[2] * sin(a)) * l + g[2] * up];
  b.s(c, .75, 0, 0, tint); for (let q = 0; q < 5; q++) { const a = t + q / 5 * TAU; const o = at(a, e * .1, .010), l = at(a - .56, e * .7, .024), m = at(a - .30, e * 1.1, .030), w = at(a + .30, e * 1.1, .030), r = at(a + .56, e * .7, .024); b.tri(o, l, m).tri(o, m, w).tri(o, w, r); } b.s(eye, .8); b.tri(at(t, e * .16, .022), at(t + 2.1, e * .16, .022), at(t + 4.2, e * .16, .022));
}
// a low bush covered in flowers, r wide and h high above (x, y, z): a dark heart, leaves on it, n flowers of five petals that look outwards
export function flowerBush(b, f, x, y, z, r, h, c, dice, n = 26, light = [196, 236, 138], lush = 1, tint = 0) {
  const on = () => { const a = dice() * TAU, s = .06 + .94 * dice(), q = sqrt(1 - s * s); return [[x + cos(a) * q * r, y + s * h, z + sin(a) * q * r], nrm([cos(a) * q, s * r / h, sin(a) * q])]; };
  b.scan('grass', 0x2c3f1c, { own: true, size: .5, rough: .95 }); b.lathe(f ? [[r * .92, y], [r * .86, y + h * .42], [r * .62, y + h * .74], [0, y + h * .93]] : [[r, y], [r * .8, y + h * .6], [0, y + h]], f ? 12 : 6, x, z);
  for (let i = 0; i < (f ? 46 * lush : 8); i++) { const [p, g] = on(); sprig(b, p, g, f ? .075 : .2, dice, light); }
  for (let i = 0; i < (f ? n : n * .4); i++) {
    const [p, g] = on(), e = (f ? .036 : .075) * (.8 + dice() * .4), t = dice() * TAU, q = blend(c, dice() < .5 ? 0xffffff : 0x7a1c3a, dice() * .2); if (f) { blossom(b, p, g, e, q, t, undefined, tint); continue; }
    const u = nrm(cross(g, abs(g[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), v = cross(g, u); b.s(q, .75, 0, 0, tint); b.quad(...[0, 1, 2, 3].map(k => [0, 1, 2].map(s => p[s] + (u[s] * cos(t + k * PI / 2) + v[s] * sin(t + k * PI / 2)) * e + g[s] * .02)));
  }
  return b;
}

export class Kit {
  constructor(c) { Object.assign(this, { c, C: c.C, land: c.land, R: rng(52001), lists: new Map(), lamps: [], spots: [], trees: [], shrubs: [], shapes: [], wet: [], steam: [], bells: [], late: [] }); }
  h(x, z) { return this.land.h(x, z); }
  // fn may use the house kit of the land; it draws from the dice of these additions meanwhile
  own(fn) { const { C, c } = this, a = C.R, d = c.R; C.R = c.R = this.R; try { return fn(); } finally { C.R = a; c.R = d; } }
  put(t, x, y, z, yaw = 0, { s = 1, sx = s, sy = s, sz = s, tint = 16777215, v = this.R() } = {}) { let l = this.lists.get(t); if (!l) this.lists.set(t, l = []); l.push(x, y, z, yaw, sx, sy, sz, tint, v); }
  lamp(x, y, z, s = .5, reach) { this.lamps.push(reach ? [x, y, z, s, reach] : [x, y, z, s]); }
  who(x, y, z, yaw, clip = this.R.pick(['idle', 'idle', 'look', 'phone', 'behind', 'folded', 'hip']), m = /^sit/.test(clip) ? 'sit' : 'stand') { this.spots.push([x, y, z, yaw, clip, m]); }
  tree(x, y, z, k = 'broad', s = .7) { this.trees.push([x, y, z, k, s]); }
  shrub(x, y, z, k = 'bush', s = .8) { this.shrubs.push([x, y, z, k, s]); }
  // a bell in its frame. id: the thing to do that makes it swing; frame, body: the prefabs, up: how high above the ground it hangs
  bell(id, x, y, z, yaw, frame = 'bellPost', body = 'bellBody', up = 1.62) { this.put(frame, x, y, z, yaw); this.bells.push([id, body, x, y + up, z, yaw]); }
  // no wild plants here
  bare(x, z, r) { this.c.plots.push([x, z, r]); }
  // no farmer's parcel within r of (x, z): what the land had ploughed or planted there stays grass. The land keeps for the middle of every parcel whether it is farmed (lands/earth.js)
  fallow(x, z, r) {
    const { land } = this, F = LAYOUT[land.id].farm;
    for (let u = -r; u <= r; u += 7) for (let v = -r; v <= r; v += 7) { if (hypot(u, v) > r) continue; const p = plot(x + u, z + v, F), i = floor((p.mx - land.x0) / SPAN * NM), j = floor((p.mz - land.z0) / SPAN * NM); if (i >= 0 && j >= 0 && i < NM && j < NM) land.M[(j * NM + i) * 4 + 3] = 0; }
    const t = land.un?.tLM?.value; if (t) t.needsUpdate = true;
  }
  // the floor of a wood within r of (x, z), and none of the country's own trees or bushes on it. The first number of the land's map says how much wood there is
  wood(x, z, r) {
    const { land } = this, c = SPAN / NM, a = (x - land.x0) / c, b = (z - land.z0) / c, q = r / c; this.c.plots.push([x, z, r, 1]);
    for (let j = floor(b - q); j <= b + q; j++) for (let i = floor(a - q); i <= a + q; i++) { const d = hypot(i + .5 - a, j + .5 - b) / q, o = (j * NM + i) * 4; if (d < 1) land.M[o] = max(land.M[o], 255 * min(1, (1 - d) * 5)); }
    const t = land.un?.tLM?.value; if (t) t.needsUpdate = true;
  }
  // a round yard of worn cobbles in a ring of kerbstones. It follows the ground, and its rim goes down into it
  pave(x, z, r, { stone = 0xb4aa98, rim = 0xa09a8c, lift = .05, far = 260 } = {}) {
    const n = 40, m = max(3, round(r / 1.3)), y = this.h(x, z), R = rng(floor(x * 7 + z)), at = (d, a, up) => { const u = cos(a) * d, v = sin(a) * d; return [u, this.h(x + u, z + v) - y + up, v]; };
    this.shape(b => { b.scan('cobble', stone, { wear: .6, moss: .25 }); skin(b, Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n }, (_, j) => at(max(.02, r * i / m), j / n * TAU, lift))), { wrap: 1 }); const k = round(r * TAU / .62); for (let i = 0; i < k; i++) { const a = (i + .5) / k * TAU, p = at(r + .1, a, 0); pen(b, 'stone', blend(rim, 0x7a7468, R() * .5), { seed: i % 7 }); b.at(p[0], p[1], p[2], PI / 2 - a + (R() - .5) * .05); b.bev(-.30, -.25, -.11, .30, lift + .045 + R() * .02, .11, .02); b.at(); } }, x, y, z, 32 + r, [[far, null]]);
    this.bare(x, z, r + .4);
  }
  // the lone houses that the country had put within r of (x, z) are not built
  clear(x, z, r) {
    const { c, C } = this, gone = [];
    for (const [n, l] of c.lists) { if (!/^home/.test(n)) continue; let m = 0; for (let i = 0; i < l.length; i += 9) { if (hypot(l[i] - x, l[i + 2] - z) < r) { gone.push([l[i], l[i + 1], l[i + 2]]); continue; } if (m !== i) for (let q = 0; q < 9; q++) l[m + q] = l[i + q]; m += 9; } l.length = m; }
    if (gone.length) for (let i = C.prisms.length - 1; i >= 0; i--) { const p = C.prisms[i], q = p.poly ?? p.p; if (!q || p.roof === undefined) continue; const u = q.reduce((s, v) => s + v[0], 0) / q.length, v = q.reduce((s, v) => s + v[1], 0) / q.length; if (gone.some(g => hypot(g[0] - u, g[2] - v) < .3 && abs(p.y0 + 2.8 - g[1]) < .3)) C.prisms.splice(i, 1); }
    return gone.length;
  }
  // a single large thing, seen from any distance. (x, y, z) is its origin, r: a ball round (x, y + 30, z) that holds all of it; less: [[from how far on, a simpler fn], ...]; yaw: turned that way; name: 'v_...' for ships, whose pens need another shader
  shape(fn, x, y, z, r, less, yaw = 0, name) { this.shapes.push([fn, x, y, z, r, less, yaw, name]); }
  // ---- solid things. None of them counts as a roof to fight on
  solid(p, y0, y1) { return this.C.prism(G.ccw(p), y0, y1, { soft: 1 }); }
  // w across, d along the direction yaw looks
  box(x, z, w, d, yaw, y0, y1) { return this.solid(G.rrect(x, z, w, d, -yaw), y0, y1); }
  disc(x, z, r, y0, y1, n = 10, sx = 1, sz = 1, rot = 0) { return this.solid(G.ngon(x, z, r, n, rot, sx, sz), y0, y1); }
  // under one triangle: its top lies exactly in it
  tri(a, b, c, y0) {
    const d = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]); if (abs(d) < .02) return null;
    const p = (b[1] - a[1]), q = (c[1] - a[1]), gx = (p * (c[2] - a[2]) - q * (b[2] - a[2])) / d, gz = (q * (b[0] - a[0]) - p * (c[0] - a[0])) / d;
    return this.slab([a, b, c], gx, gz, y0);
  }
  // under a flat piece that slopes by (gx, gz) metres per metre
  slab(l, gx, gz, y0) {
    const k = hypot(gx, gz), top = max(...l.map(v => v[1])), poly = l.map(v => [v[0], v[2], 1]); if (k < .015 || k > 6) return this.solid(poly, y0, k > 6 ? l.reduce((s, v) => s + v[1], 0) / l.length : top);
    const ux = gx / k, uz = gz / k, low = l.reduce((m, v) => v[1] < m[1] ? v : m), s = this.solid(poly, y0, top); s.slope = { y: low[1], k, E: [[-ux, -uz, -(ux * low[0] + uz * low[2])]] }; return s;
  }
  // under a grid of points; y0: how far down it is solid, or y0(i, j)
  under(P, y0, wrap = 0, skip) { const m = P[0].length; for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < (wrap ? m : m - 1); j++) { if (skip?.(i, j)) continue; const a = P[i][j], b = P[i][(j + 1) % m], c = P[i + 1][(j + 1) % m], d = P[i + 1][j], y = typeof y0 === 'function' ? y0(i, j) : y0; this.tri(a, b, c, y); this.tri(a, c, d, y); } }
  // a ramp or stairs from the middle of one end to the middle of the other, w wide; deep: how thick
  ramp(a, b, w, deep = 1) { const l = hypot(b[0] - a[0], b[2] - a[2]), sx = -(b[2] - a[2]) / l * w / 2, sz = (b[0] - a[0]) / l * w / 2, g = (b[1] - a[1]) / l; return this.slab([[a[0] + sx, a[1], a[2] + sz], [a[0] - sx, a[1], a[2] - sz], [b[0] - sx, b[1], b[2] - sz], [b[0] + sx, b[1], b[2] + sz]], g * (b[0] - a[0]) / l, g * (b[2] - a[2]) / l, min(a[1], b[1]) - deep); }
  // a way of stone slabs over the land along a few given points: level pieces that turn into stairs where it is steep. w: how wide, rail: with a rope on posts at one side, lit: a stone lantern every so many metres, damp: 0 to .45, how dark the earth beside it is
  trail(pts, w = 1.7, { rail = 0, lit = 0, lift = .05, smoothly = 12, kind = 'slab', step = .54, over, deep = .9, edge = over ? 0 : .34, damp = .34 } = {}) {
    if (!over) { over = (x, z) => this.h(x, z); (this.c.paths ??= []).push({ p: curve(pts, 5).map(p => [p[0], p[1]]), w: w + .9, k: damp }); } /* the stones lie in trodden earth */
    const L = curve(pts, smoothly), out = []; let [x, z] = L[0], y = null, d = 0, run = 0, i = 0, lamp = lit * .5, post = 0, from = null;
    const top = (x, z, ux, uz) => max(...[[0, 0], [w * .4, 0], [-w * .4, 0], [0, .2], [0, -.2]].map(([a, c]) => over(x - uz * a + ux * c, z + ux * a + uz * c))) + lift;
    while (i < L.length - 1) {
      const [ax, az] = L[i + 1], l = hypot(ax - x, az - z), ux = (ax - x) / (l || 1), uz = (az - z) / (l || 1), s = min(.06, l); x += ux * s; z += uz * s; run += s; if (l < .061) i++;
      if (y !== null && run < .3) continue; const t = top(x, z, ux, uz), up = y === null ? 0 : t - y; if (y !== null && run < step && abs(up) < .19) continue;
      const Y = y === null ? t : y + clamp(up, -.42, .42), a = atan2(ux, uz); this.put(kind + floor(this.R() * 3), x, Y, z, a + this.R.range(-.05, .05), { sx: w / 1.7 * this.R.range(.94, 1.06), sy: 1, sz: max(1, run / (step > .8 ? step : .5)) }); out.push([x, Y, z, a]); d += run; y = Y;
      if (from === null) from = [x, Y, z]; else if (hypot(x - from[0], z - from[2]) > 1.9) { this.ramp(from, [x, Y, z], w + .1, deep); from = [x, Y, z]; }
      if (lit && (lamp += run) >= lit) { lamp = 0; const q = w * .5 + .55, px = x + uz * q, pz = z - ux * q; this.put('stoneLamp', px, over(px, pz) - .1, pz, a); this.lamp(px, over(px, pz) + 1.5, pz, .45, 12); }
      if (rail && (post += run) >= 2.4) { post = 0; const q = -(w * .5 + .16) * rail; this.put('ropePost', x + uz * q, Y - .1, z - ux * q, a); }
      run = 0;
    }
    if (from && y !== null) this.ramp(from, [x, y, z], w + .1, deep);
    for (let q = 0; q < out.length; q += 6) this.bare(out[q][0], out[q][2], w * .5 + 1.9); /* the map of what is kept free has a point every seven metres */
    // what grows at the edge of a way: tufts close to the stones, ferns and flowers behind them. Its dice are its own
    if (edge) { const E = rng(1 + floor(abs(L[0][0] * 7 + L[0][1] * 3))); for (const [x, , z, a] of out) for (const s of [1, -1]) { if (E() > edge) continue; const q = E(), o = (w * .5 + (q < .72 ? E.range(.12, .7) : E.range(.7, 1.9))) * s, t = E.range(-.3, .3), px = x + cos(a) * o + sin(a) * t, pz = z - sin(a) * o + cos(a) * t; if (this.land.water(px, pz) > -90) continue; const y = this.h(px, pz); if (q < .72 || kind !== 'slab' || w < 1.4) { const l = this.lists.get('tuft0') ?? this.lists.set('tuft0', []).get('tuft0'), k = E.range(.55, 1.15); l.push(px, y - .05, pz, E() * TAU, k, k * E.range(.7, 1.1), k, E.pick([0xd0dc98, 0xb8d088, 0xc8c888]), E()); } else if (q < .92) this.shrub(px, y, pz, q < .82 ? 'fern' : 'fern2', E.range(.35, .7)); else { const l = this.lists.get('bloom') ?? this.lists.set('bloom', []).get('bloom'), k = E.range(.7, 1.2); l.push(px, y - .05, pz, E() * TAU, k, k, k, E.pick([0xf4f0e4, 0xf0c84a, 0xe89ab0, 0xb89ae0]), E()); } } }
    return out;
  }
  // rocks lying about round (x, z): n of them between r0 and r1 away, up to size s
  rocks(x, z, r0, r1, n, s = 1.2, y0 = null) { for (let i = 0; i < n; i++) { const a = this.R() * TAU, r = lerp(r0, r1, this.R()), px = x + cos(a) * r, pz = z + sin(a) * r, q = s * (.35 + .65 * this.R() ** 2), y = y0 ?? this.h(px, pz); this.put('boulder' + floor(this.R() * 3), px, y + q * .12, pz, this.R() * TAU, { sx: q * this.R.range(.8, 1.3), sy: q * this.R.range(.7, 1.1), sz: q }); if (q > .7) this.disc(px, pz, q * .85, y - 1, y + q * .75, 7); } }
  // no boats of the bay in here
  noBoats(x, z, r) { this.wet.push([x, z, r]); }
  // ---- handing over: everything collected goes to where the land keeps such things
  street(st) {
    for (const [k, l] of this.lists) { const o = st.lists.get(k); if (o) for (const v of l) o.push(v); else st.lists.set(k, l); }
    for (const l of this.lamps) st.lamps.push(l);
    for (const s of this.spots) st.spots.push(s);
    for (const t of this.trees) st.trees.push(t);
    for (const s of this.shrubs) st.shrubs.push(s);
  }
  // of a thing with several versions only the one that is seen is drawn, whichever camera looks: the game's, a photograph's, a cut scene's
  async dress(props, breath) {
    const c = props.P?.camera?.position; if (props.P) for (const f of this.late) { await breath(); f(props.P); } /* what draws itself */
    for (const [fn, x, y, z, r, less, yaw, name] of this.shapes) { await breath(); [[0, fn], ...less ?? []].forEach(([near, f], i) => {
      if (!f) return; /* nothing is seen of it from there */
      const far = less?.[i]?.[0] ?? 1e6, o = props.fixed(f, x, y, z, 0, 0, 0, { yaw, near, far, name }), a = near * .88, e = far * 1.01, seen = { get() { const d = hypot(c.x - x, c.y - y, c.z - z); return d >= a && d < e; }, set() {} };
      o.geometry.boundingSphere.radius += 1; /* room for what the wind moves */
      if (c && less?.length) for (const q of [o, o.twin]) Object.defineProperty(q, 'visible', seen);
    }); }
  }
  // no street tree and no tree pit in the middle of what people sit under or stand at: half its width, how far it reaches back, how far to the front
  unplant(st) {
    const room = { kiosk: [1.9, 1.4, 1.9], shelter: [2.6, 1.3, 2], cafe: [1.3, 1.3, 1.3] }, spots = []; for (const [n, l] of st.lists) if (room[kind(n)]) for (let i = 0; i < l.length; i += 9) spots.push([l[i], l[i + 2], l[i + 3], ...room[kind(n)]]);
    const hit = (x, z) => spots.some(s => { /* asked a million times: no list is taken apart before it is close */ const p = x - s[0], q = z - s[1]; if (abs(p) > 4 || abs(q) > 4) return false; const [, , a, w, back, front] = s, t = sin(a) * p + cos(a) * q; return abs(cos(a) * p - sin(a) * q) < w && t > -back && t < front; });
    st.trees = st.trees.filter(t => !hit(t[0], t[2])); const pit = st.lists.get('pit'); for (let i = 0; i < (pit?.length ?? 0); i += 9) if (hit(pit[i], pit[i + 2])) pit[i + 4] = pit[i + 5] = pit[i + 6] = 0;
  }
  // takes away what the streets had put where something of ours stands now: small props and planted trees within r of (x, z). A lamp stays in its list, without a size: the lamps know their number
  sweep(st, x, z, r, only) {
    const lit = new Set(st.lamps.map(l => l.a)), dark = new Set();
    for (const [k, l] of st.lists) {
      if (only && !only.test(k)) continue;
      let n = 0; for (let i = 0; i < l.length; i += 9) { const gone = hypot(l[i] - x, l[i + 2] - z) < r; if (lit.has(l)) { if (gone) { l[i + 4] = l[i + 5] = l[i + 6] = 0; dark.add(l[i] + ' ' + l[i + 2]); } continue; } if (gone) continue; if (n !== i) for (let q = 0; q < 9; q++) l[n + q] = l[i + q]; n += 9; }
      if (!lit.has(l)) l.length = n;
    }
    if (dark.size) st.lamps = st.lamps.filter(q => { const i = q.i - (q.i % 9); return !(q.a && dark.has(q.a[i] + ' ' + q.a[i + 2]) && !q.a[i + 4]); });
    if (only) return;
    st.trees = st.trees.filter(t => hypot(t[0] - x, t[2] - z) > r); st.shrubs = st.shrubs.filter(t => hypot(t[0] - x, t[2] - z) > r); st.solids = st.solids.filter(t => hypot(t[0] - x, t[1] - z) > r);
  }
}
