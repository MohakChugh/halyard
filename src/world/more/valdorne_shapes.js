// Round and soft shapes for the extra places of Valdorne, on top of the box and rod builder PB (prefabs.js).
// Every function takes the builder b first; colours and materials are set with b.s(...) before.
import { sin, cos, hypot, atan2 } from '../../core/exact.js';
import { clamp, lerp, smooth } from '../../core/util.js';
export const TAU = Math.PI * 2;
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const nrm = a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// a closed ring of n points, flat, round (x, z) at height y
export const ring = (x, y, z, rx, rz = rx, n = 12, turn = 0) => Array.from({ length: n }, (_, i) => { const a = turn + i / n * TAU; return [x + cos(a) * rx, y, z + sin(a) * rz]; });

// a skin over rings with the same number of points, smooth all over. cap: 1 closes the first ring, 2 the last one. wave: (j, k) -> shade 0..1
export function loft(b, rings, cap = 0, shade) {
  const m = rings.length, n = rings[0].length, base = b.n, col = b.c, at = (j, k) => rings[clamp(j, 0, m - 1)][(k + n) % n], len = [0];
  for (let j = 1; j < m; j++) len.push(len[j - 1] + hypot(...sub(rings[j][0], rings[j - 1][0])));
  for (let j = 0; j < m; j++) {
    let u = 0;
    for (let k = 0; k <= n; k++) {
      const p = at(j, k), nn = nrm(cross(sub(at(j + 1, k), at(j - 1, k)), sub(at(j, k + 1), at(j, k - 1))));
      if (k) u += hypot(...sub(p, at(j, k - 1)));
      if (shade) { const s = shade(j, k % n); b.c = [col[0] * s, col[1] * s, col[2] * s, col[3]]; }
      b.v(p, nn, u, len[j]);
    }
  }
  for (let j = 0; j < m - 1; j++) for (let k = 0; k < n; k++) { const a = base + j * (n + 1) + k, c = a + n + 1; b.I.push(a, c, a + 1, a + 1, c, c + 1); }
  b.c = col;
  const mid = q => mul(q.reduce(add, [0, 0, 0]), 1 / n);
  for (const [bit, j, o] of [[1, 0, 1], [2, m - 1, m - 2]]) if (cap & bit) {
    const q = rings[j], c = mid(q), d = nrm(sub(c, mid(rings[o]))), i = b.v(c, d);
    for (let k = 0; k <= n; k++) { const p = q[k % n]; b.v(p, d, p[0] - c[0], p[2] - c[2] + p[1] - c[1]); if (k) j ? b.I.push(i, i + k + 1, i + k) : b.I.push(i, i + k, i + k + 1); }
  }
  return b;
}
// a ball, or an egg: middle p, half sizes r = [rx, ry, rz]
export function ball(b, p, r, n = 12, m = 8, shade) {
  const [x, y, z] = p, [rx, ry, rz] = typeof r === 'number' ? [r, r, r] : r, l = [];
  for (let j = 0; j <= m; j++) { const a = -Math.PI / 2 + Math.PI * clamp(j / m, .004, .996), c = cos(a); l.push(ring(x, y + sin(a) * ry, z, rx * c, rz * c, n)); }
  return loft(b, l, 0, shade);
}
// a pipe through points. r: its radius, or a function of 0..1 along it
export function tube(b, pts, r, n = 8, cap = 3) {
  const m = pts.length, R = typeof r === 'function' ? r : () => r; let s = null; const rings = [];
  for (let i = 0; i < m; i++) {
    const d = nrm(sub(pts[Math.min(i + 1, m - 1)], pts[Math.max(i - 1, 0)]));
    if (!s) s = nrm(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])); s = nrm(sub(s, mul(d, s[0] * d[0] + s[1] * d[1] + s[2] * d[2])));
    const w = cross(s, d), k = R(i / (m - 1)); rings.push(Array.from({ length: n }, (_, j) => { const a = j / n * TAU, c = cos(a) * k, e = sin(a) * k; return [pts[i][0] + s[0] * c + w[0] * e, pts[i][1] + s[1] * c + w[1] * e, pts[i][2] + s[2] * c + w[2] * e]; }));
  }
  loft(b, rings);
  for (const [bit, j] of [[1, 0], [2, m - 1]]) if (cap & bit) { const d = nrm(sub(pts[j], pts[j ? j - 1 : 1])), q = rings[j], i = b.v(pts[j], d); for (let a = 0; a <= n; a++) { b.v(q[a % n], d); if (a) j ? b.I.push(i, i + a + 1, i + a) : b.I.push(i, i + a, i + a + 1); } }
  return b;
}
// a ring like a doughnut round the upright through (x, z), or standing up in the plane of turn when stand is set
export function hoop(b, x, y, z, R, r, n = 24, k = 8, stand = null, a0 = 0, a1 = TAU) {
  const full = a1 - a0 > 6.28, p = Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n), c = cos(a) * R, s = sin(a) * R; return stand === null ? [x + c, y, z + s] : [x + c * cos(stand), y + s, z - c * sin(stand)]; });
  return tube(b, p, r, k, full ? 0 : 3);
}
// round the upright through (x, z): pr = [[radius, height], ...], u in metres so that boards and stones keep their size
export function turned(b, pr, n = 16, x = 0, z = 0, rib = 0) {
  return loft(b, pr.map(([r, y]) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, q = r * (1 + (rib && i & 1 ? rib : 0)); return [x + cos(a) * q, y, z + sin(a) * q]; })));
}
// a flat round floor that looks up (or down)
export function disc(b, x, y, z, r, n = 20, up = 1, r0 = 0) {
  if (r0) { for (let i = 0; i < n; i++) { const a = i / n * TAU, c = (i + 1) / n * TAU, p = (q, t) => [x + cos(t) * q, y, z + sin(t) * q]; up > 0 ? b.quad(p(r0, a), p(r0, c), p(r, c), p(r, a), [r * a, r0, r * c, r], [0, 1, 0]) : b.quad(p(r, a), p(r, c), p(r0, c), p(r0, a), [r * a, r, r * c, r0], [0, -1, 0]); } return b; }
  const o = b.v([x, y, z], [0, up, 0], x, z); for (let i = 0; i <= n; i++) { const a = i / n * TAU, X = x + cos(a) * r, Z = z + sin(a) * r; b.v([X, y, Z], [0, up, 0], X, Z); if (i) up > 0 ? b.I.push(o, o + i + 1, o + i) : b.I.push(o, o + i, o + i + 1); } return b;
}
// a round-headed door or window in the plane z, looking to +z: w wide, h to the top of the round
export function arch(b, x, y, z, w, h, n = 8) {
  const r = w / 2, k = h - r, N = [0, 0, 1]; b.quad([x - r, y, z], [x + r, y, z], [x + r, y + k, z], [x - r, y + k, z], [0, 0, w, k], N);
  const o = b.v([x, y + k, z], N, r, k); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; b.v([x + cos(a) * r, y + k + sin(a) * r, z], N, r + cos(a) * r, k + sin(a) * r); if (i) b.I.push(o, o + i, o + i + 1); } return b;
}
// a frame round such an opening, t thick, coming d out of the wall
export function archFrame(b, x, y, z, w, h, t, d, n = 8) {
  const r = w / 2, k = h - r, p = [[x + r, y]]; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; p.push([x + cos(a) * r, y + k + sin(a) * r]); } p.push([x - r, y]);
  const o = p.map(([X, Y], i) => { if (i === 0) return [X + t, Y]; if (i === p.length - 1) return [X - t, Y]; const a = (i - 1) / n * Math.PI; return [x + cos(a) * (r + t), y + k + sin(a) * (r + t)]; });
  for (let i = 0; i < p.length - 1; i++) { const [a, c, e, f] = [p[i], p[i + 1], o[i + 1], o[i]], P = (q, u) => [q[0], q[1], z + u]; b.quad(P(f, d), P(e, d), P(c, d), P(a, d), [0, 0, t, .5], [0, 0, 1]); b.quad(P(a, d), P(c, d), P(c, 0), P(a, 0)); b.quad(P(e, d), P(f, d), P(f, 0), P(e, 0)); }
  return b;
}
// four walls and a saddle roof along x (or along z), at the place b.at() has set. wall, roof, gable: what b.s() gets
export function hut(b, w, d, h, rise, { wall, roof, gable = wall, over = .5, along = 'x', foot = 0, thick = .14, y = 0, bare = 0 }) {
  const X = w / 2, Z = d / 2, T = h + rise, lx = along === 'x'; if (!bare) { b.s(...wall); b.box(-X, y - foot, -Z, X, y + h, Z, 'tb'); } b.s(...gable);
  if (lx) for (const s of [1, -1]) { b.tri([s * X, y + h, s * Z], [s * X, y + h, -s * Z], [s * X, y + T, 0], [s, 0, 0]); } else for (const s of [1, -1]) b.tri([-s * X, y + h, s * Z], [s * X, y + h, s * Z], [0, y + T, s * Z], [0, 0, s]);
  const q = lx ? Z : X, L = (lx ? X : Z) + over, k = rise / q, e = q + over, lo = y + h - over * k; b.s(...roof);
  for (const s of [1, -1]) {
    const P = lx ? (u, v, t) => [u, v === 0 ? y + T + t : lo + t, s * v] : (u, v, t) => [s * v, v === 0 ? y + T + t : lo + t, u], l = hypot(e, T + y - lo), a = s > 0 === lx ? -L : L, c = -a;
    b.quad(P(a, e, thick), P(c, e, thick), P(c, 0, thick), P(a, 0, thick), [0, 0, 2 * L, l]); b.quad(P(c, e, 0), P(a, e, 0), P(a, 0, 0), P(c, 0, 0), [0, 0, 2 * L, l]);
    b.quad(P(a, e, 0), P(c, e, 0), P(c, e, thick), P(a, e, thick), [0, 0, 2 * L, thick]); for (const u of [a, c]) { const f = u === a; b.quad(P(u, f ? 0 : e, 0), P(u, f ? e : 0, 0), P(u, f ? e : 0, thick), P(u, f ? 0 : e, thick), [0, 0, l, thick]); }
  }
  return b;
}
// a window with cross bars and a sill in the plane z, looking to +z; lit at night
export function pane(b, x, y, z, w, h, { fr = 0xe9e2d0, light = 0xffd9a0, bars = 1, sill = 0, emi = 1 } = {}) {
  b.s(light, .1, 0, 16, 0, emi); b.quad([x - w / 2, y, z + .02], [x + w / 2, y, z + .02], [x + w / 2, y + h, z + .02], [x - w / 2, y + h, z + .02]); b.s(fr, .6); const t = Math.min(w, h) * .09;
  for (const [a, c, e, f] of [[-w / 2 - t, w / 2 + t, -t, 0], [-w / 2 - t, w / 2 + t, h, h + t], [-w / 2 - t, -w / 2, 0, h], [w / 2, w / 2 + t, 0, h]]) b.box(x + a, y + e, z, x + c, y + f, z + t * .9, 'k');
  if (bars) { b.box(x - t * .3, y, z + .02, x + t * .3, y + h, z + t * .6, 'ktb'); b.box(x - w / 2, y + h * .55 - t * .3, z + .02, x + w / 2, y + h * .55 + t * .3, z + t * .6, 'klr'); } if (sill) b.box(x - w / 2 - t * 2, y - t * 1.8, z, x + w / 2 + t * 2, y - t, z + sill, 'k'); return b;
}
// a railing: posts and two rails through points on the ground, [x, y, z]
export function fence(b, pts, h = 1.05, w = .07, step = 1.6) {
  for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1], l = hypot(...sub(q, p)), n = Math.max(1, Math.round(l / step)); for (const e of [h, h * .52]) b.bar([p[0], p[1] + e, p[2]], [q[0], q[1] + e, q[2]], w * 1.15); for (let k = i ? 1 : 0; k <= n; k++) { const c = mix(p, q, k / n); b.bar(c, [c[0], c[1] + h, c[2]], w); } } return b;
}
// steps from (x, y0, z0) up to y1 along -z (they face +z): w wide, each t deep
export function stairs(b, x, w, y0, y1, z0, z1, n) { for (let i = 0; i < n; i++) { const a = lerp(y0, y1, i / n), c = lerp(y0, y1, (i + 1) / n), z = lerp(z0, z1, i / n), e = lerp(z0, z1, (i + 1) / n); b.quad([x - w / 2, a, z], [x + w / 2, a, z], [x + w / 2, c, z], [x - w / 2, c, z], [0, 0, w, c - a]); b.quad([x - w / 2, c, z], [x + w / 2, c, z], [x + w / 2, c, e], [x - w / 2, c, e], [0, 0, w, z - e]); } return b; }
export { clamp, lerp, smooth, sin, cos, hypot };
// a wall in the plane z looking to +z, from x0 to x1 and y0 to y1, with a round-headed opening w wide and h high at x = m, standing on y0
export function holed(b, x0, x1, y0, y1, z, m, w, h, n = 8, back = false) {
  const r = w / 2, k = y0 + h - r, N = [0, 0, back ? -1 : 1], q = (x, y, X, Y, u, v, U, V) => { const p = [[x, y, z], [X, Y, z], [U, V, z], [u, v, z]]; if (back) p.reverse(); b.quad(...p, [x, y, X, V], N); };
  q(x0, y0, m - r, y0, x0, y1, m - r, y1); q(m + r, y0, x1, y0, m + r, y1, x1, y1);
  for (let i = 0; i < n; i++) { const a = Math.PI * (1 - i / n), c = Math.PI * (1 - (i + 1) / n), p = [m + cos(a) * r, k + sin(a) * r], e = [m + cos(c) * r, k + sin(c) * r]; q(p[0], p[1], e[0], e[1], p[0], y1, e[0], y1); }
  return b;
}
// a hut one can walk into: walls inside and out, a floor, a ceiling, a round-headed door in the front (+z), windows [side f b l r, along it, up, w, h]. o: like hut, and door [x, w, h], windows, inside, floor
export function cabin(b, w, d, h, rise, o) {
  const X = w / 2, Z = d / 2, t = .22, [dx, dw, dh] = o.door, e = X - t, f = Z - t, y = o.y ?? 0, foot = o.foot ?? 0; hut(b, w, d, h, rise, { ...o, bare: 1 });
  b.s(...o.wall); holed(b, -X, X, y, y + h, Z, dx, dw, dh); if (foot) b.quad([-X, y - foot, Z], [X, y - foot, Z], [X, y, Z], [-X, y, Z], [0, 0, w, foot]); b.quad([X, y - foot, Z], [X, y - foot, -Z], [X, y + h, -Z], [X, y + h, Z], [0, 0, d, h + foot]); b.quad([-X, y - foot, -Z], [-X, y - foot, Z], [-X, y + h, Z], [-X, y + h, -Z], [0, 0, d, h + foot]); b.quad([X, y - foot, -Z], [-X, y - foot, -Z], [-X, y + h, -Z], [X, y + h, -Z], [0, 0, w, h + foot]);
  b.s(...(o.inside ?? o.wall)); holed(b, -e, e, y, y + h, f, dx, dw, dh, 8, true); b.quad([e, y, -f], [e, y, f], [e, y + h, f], [e, y + h, -f], [0, 0, d, h]); b.quad([-e, y, f], [-e, y, -f], [-e, y + h, -f], [-e, y + h, f], [0, 0, d, h]); b.quad([-e, y, -f], [e, y, -f], [e, y + h, -f], [-e, y + h, -f], [0, 0, w, h]); b.quad([-e, y + h, f], [-e, y + h, -f], [e, y + h, -f], [e, y + h, f], [0, 0, w, d], [0, -1, 0]);
  b.s(...(o.floor ?? [0x8a6440, .8, 0, 1])); b.quad([-X, y + .04, Z], [X, y + .04, Z], [X, y + .04, -Z], [-X, y + .04, -Z], [0, 0, w, d], [0, 1, 0]); b.s(...(o.trim ?? o.wall)); archFrame(b, dx, y, Z, dw, dh, .18, .1);
  { const r = dw / 2, k = y + dh - r; for (const s of [1, -1]) { const u = dx + s * r, p = [[u, y, Z], [u, y, f], [u, k, f], [u, k, Z]]; if (s < 0) p.reverse(); b.quad(...p); } for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI, c = (i + 1) / 8 * Math.PI, P = (g, z) => [dx + cos(g) * r, k + sin(g) * r, z]; b.quad(P(a, Z), P(a, f), P(c, f), P(c, Z)); } }
  const T = b.t; for (const [side, u, v, W, H, light] of o.windows ?? []) { const q = { f: [u, Z, 0], b: [-u, -Z, Math.PI], r: [X, -u, Math.PI / 2], l: [-X, u, -Math.PI / 2] }[side]; under(b, T, q[0], y + v, q[1], q[2], () => pane(b, 0, 0, 0, W, H, { light: light ?? 0xffd9a0, fr: o.frame ?? 0xe9e2d0, sill: .16 })); if (o.shutters) under(b, T, q[0], y + v, q[1], q[2], () => { b.s(...o.shutters); for (const s of [1, -1]) b.box(s * W * .52 + (s < 0 ? -W * .5 : 0), -.04, 0, s * W * .52 + (s > 0 ? W * .5 : 0), H + .04, .05, 'k'); }); }
  return b;
}
// draws f at a place of its own inside the place b.at() has set
export function under(b, T, x, y, z, turn, f) { const [c, s] = T ? [T[3], T[4]] : [1, 0], o = T ?? [0, 0, 0]; b.at(o[0] + x * c + z * s, o[1] + y, o[2] - x * s + z * c, (T ? atan2(s, c) : 0) + turn); f(b); b.t = T; return b; }
