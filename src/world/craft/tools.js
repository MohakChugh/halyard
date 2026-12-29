// The workshop for vehicles: shapes with rounded edges, tubes, ropes, plates and glass, put into a prefab builder (PB, prefabs.js).
// Every model is one function (k) that serves both distances: k.far leaves out what nobody sees from 60 m, k.n() takes fewer corners.
import { M } from '../prefabs.js';
import { ShapeUtils, Vector2 } from 'three'; import { ART } from './art.js';
const { abs, cos, sin, hypot, max, min, round, sqrt, PI, floor, sign } = Math;
export const T2 = PI * 2, V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  nrm: a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], len: a => hypot(a[0], a[1], a[2]) };
const { sub, add, cross, nrm, mix, dot, len } = V;
// surfaces of craft/shade.js: true glass, ship's side, laid deck, cloth, rope, rubber, a lit window, metal skin, upholstery, lining of a cabin, ribbed steel, pictures and letters, bare metal, things in a lit cabin, lamps at the ends of a train, painted scales
export const K = { pane: 40, hull: 56, deck: 57, cloth: 58, rope: 59, rubber: 45, port: 46, skin: 47, seat: 48, lining: 49, rib: 50, decal: 51, chrome: 52, room: 53, beam: 54, scale: 55 };
// a smooth line through points: seg pieces between two of them
export const curve = (p, seg = 6, closed = false) => { const n = p.length, o = [], g = i => closed ? p[(i + n) % n] : p[max(0, min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let j = 0; j < seg; j++) { const t = j / seg, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    o.push(b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); }
  if (!closed) o.push(p[n - 1]); return o; };
// a value along a line: [[place, value], ...], smooth between them
export const along = p => { const n = p.length, m = p.map((_, i) => i === 0 || i === n - 1 ? 0 : (p[i + 1][1] - p[i - 1][1]) / (p[i + 1][0] - p[i - 1][0]));
  return z => { if (z <= p[0][0]) return p[0][1]; if (z >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (z > p[i + 1][0]) i++; const [x0, a] = p[i], [x1, b] = p[i + 1], h = x1 - x0, t = (z - x0) / h, u = t * t, w = u * t;
    return a * (2 * w - 3 * u + 1) + m[i] * h * (w - 2 * u + t) + b * (3 * u - 2 * w) + m[i + 1] * h * (w - u); }; };
// a rope that hangs between two points
export const hang = (a, b, sag, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, p = mix(a, b, t); p[1] -= sag * 4 * t * (1 - t); return p; });
export class Kit {
  constructor(b, far = false) { this.b = b; this.far = far; this.m = null; this.sw = false; this.rig = 0; this.piv = null; this.stack = []; this.cut = .32; this.fine = 1; }
  // how many pieces something round is made of. fine: less than 1 for what nobody can get close to
  n(k, least = 4) { return this.far ? max(least, round(k * .42)) : this.fine < 1 ? max(min(k, least + 2), round(k * this.fine)) : k; }
  // the same for turned parts and tubes
  few(n) { return this.fine < 1 ? max(min(n, 5), round(n * this.fine)) : n; }
  // from far away: is a part of this size worth its corners?
  no(...d) { return this.far && max(...d) < this.cut; }
  // ---- pens: colour, roughness, metal, kind, share of the vehicle's own colour, glow
  s(...a) { this.b.s(...a); return this; }
  paint(c, r = .3, tint = 0) { return this.s(c, r, 0, M.paint, tint); }
  // a photographed surface (prefabs.js b.scan)
  scan(...a) { this.b.scan(...a); return this; }
  steel(c = 0xb9bec2, r = .32) { return this.s(c, r, .92, K.chrome); }
  chrome() { return this.s(0xdfe3e6, .10, 1, K.chrome); }
  iron(c = 0x2a2d30, r = .62) { return this.s(c, r, .35, M.metal); }
  black(c = 0x141618, r = .6) { return this.s(c, r, 0, 0); }
  rubber(c = 0x17181a, r = .82, tyre = 0) { return this.s(c, r, 0, K.rubber, 0, tyre); }
  rope(c = 0xc9bfa4, r = .014) { return this.s(c, .9, 0, K.rope, 0, min(1, r * 14)); } // r: how thick it is, the thicker the longer its twist
  deck(c = 0xa9805a, r = .55) { return this.s(c, r, 0, K.deck); }
  wood(c = 0x6b4226, r = .3) { return this.s(c, r, 0, M.wood); }
  seat(c = 0xe6dcc6, r = .55, e = 0) { return this.s(c, r, e, K.seat); }
  // what stands in a cabin with lamps of its own, e: how much of their light it gets
  room(c, r = .6, e = .8) { return this.s(c, r, 0, K.room, 0, e); }
  // lamps at both ends of a train: white ones that shine where it goes, red ones where it comes from
  beam(red = 0) { return this.s(red ? 0xff3a22 : 0xfff0d8, .1, red, K.beam, 0, 1); }
  // painted scales with golden rims, p metres wide
  scales(c, p = .08, tint = 0) { return this.s(c, .3, p * 4, K.scale, tint); }
  lining(c = 0x3a3d40, r = .7, glow = .35) { return this.s(c, r, 0, K.lining, 0, glow); }
  // see-through glass: d how much light it keeps back, e how bright the room behind it looks from afar at night
  glass(d = .25, e = .5, c = 0x9fb4b0) { return this.far ? this.port(e) : this.s(c, .04, 0, K.pane, 0, d); }
  // a window one does not look through: dark by day, a warm room at night
  port(e = .8, c = 0x10161a) { return this.s(c, .06, 0, K.port, 0, e); }
  lamp(c = 0xfff4dc, e = 1) { return this.s(c, .1, 0, M.lens, 0, e); }
  glow(c = 0xffe2ae, e = .8) { return this.s(c, .3, 0, M.lamp, 0, e); }
  // ---- where things go: a stack of places. at(x, y, z, turn, nod, lean, size), then end()
  at(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) { const a = cos(ry), b = sin(ry), c = cos(rx), d = sin(rx), e = cos(rz), f = sin(rz); // Y * X * Z
    return this.push([(a * e + b * d * f) * s, (-a * f + b * d * e) * s, b * c * s, x, c * f * s, c * e * s, -d * s, y, (-b * e + a * d * f) * s, (b * f + a * d * e) * s, a * c * s, z]); }
  // axes given as they stand in the vehicle
  frame(o, X, Y, Z) { return this.push([X[0], Y[0], Z[0], o[0], X[1], Y[1], Z[1], o[1], X[2], Y[2], Z[2], o[2]]); }
  push(q) { this.stack.push([this.m, this.sw]); const p = this.m; this.m = p ? [0, 4, 8].flatMap(r => [0, 1, 2, 3].map(c => p[r] * q[c] + p[r + 1] * q[4 + c] + p[r + 2] * q[8 + c] + (c === 3 ? p[r + 3] : 0))) : q;
    const m = this.m; this.sw = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[1] * (m[4] * m[10] - m[6] * m[8]) + m[2] * (m[4] * m[9] - m[5] * m[8]) < 0; return this; }
  end() { [this.m, this.sw] = this.stack.pop(); return this; }
  // the same thing on both sides: made for the left (+x), mirrored to the right. f gets 1, then -1, for what differs (port and starboard light)
  both(f) { f(1); this.push([-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]); f(-1); this.end(); return this; }
  // things that move: how (shade.js RIG), round which point of the plane they turn in
  moves(how, a, b, f) { const r = this.rig, p = this.piv; this.rig = how; this.piv = [a, b]; f(); this.rig = r; this.piv = p; return this; }
  // ---- one corner, one triangle
  v(p, n, u = 0, w = 0) { const b = this.b, m = this.m; let [x, y, z] = p, [a, c, d] = n;
    if (m) { const X = m[0] * x + m[1] * y + m[2] * z + m[3], Y = m[4] * x + m[5] * y + m[6] * z + m[7], Z = m[8] * x + m[9] * y + m[10] * z + m[11]; x = X; y = Y; z = Z;
      const A = m[0] * a + m[1] * c + m[2] * d, C = m[4] * a + m[5] * c + m[6] * d, D = m[8] * a + m[9] * c + m[10] * d, l = hypot(A, C, D) || 1; a = A / l; c = C / l; d = D / l; }
    if (b.k[3] >= M.scan) return b.v([x, y, z], [a, c, d]); // photographed: the picture is laid on by the shader
    b.E.push(0, 0, 127, 127); b.P.push(x, y, z); b.N.push(a * 127, c * 127, d * 127, this.rig); b.C.push(b.c[0], b.c[1], b.c[2], b.c[3]); b.K.push(b.k[0], b.k[1], b.k[2], b.k[3]); this.piv ? b.U.push(this.piv[0], this.piv[1]) : b.U.push(u, w); return b.n++; }
  t(i, j, l) { this.sw ? this.b.I.push(i, l, j) : this.b.I.push(i, j, l); }
  quad(a, b, c, d, uv, n) { n ??= nrm(cross(sub(b, a), sub(d, a))); uv ??= [0, 0, len(sub(b, a)), len(sub(d, a))];
    const i = this.v(a, n, uv[0], uv[1]); this.v(b, n, uv[2], uv[1]); this.v(c, n, uv[2], uv[3]); this.v(d, n, uv[0], uv[3]); if (dot(n, cross(sub(b, a), sub(d, a))) < 0) { this.t(i, i + 2, i + 1); this.t(i, i + 3, i + 2); } else { this.t(i, i + 1, i + 2); this.t(i, i + 2, i + 3); } return this; }
  tri(a, b, c, n) { n ??= nrm(cross(sub(b, a), sub(c, a))); const i = this.v(a, n, a[0], a[2]); this.v(b, n, b[0], b[2]); this.v(c, n, c[0], c[2]); this.t(i, i + 1, i + 2); return this; }
  // a bent surface: f(u, v) gives a point, uv(u, v, p) its place on the surface in metres. loop: it closes on itself along u. o.in: seen from the other side
  surf(nu, nv, f, uv = (u, v) => [u, v], { loop = false, flip = false } = {}) { const P = [], w = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv));
    const g = (i, j) => P[max(0, min(nv, j)) * w + (loop ? (i + nu) % nu : max(0, min(nu, i)))], i0 = this.b.n;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { let a = sub(g(i + 1, j), g(i - 1, j)), c = sub(g(i, j + 1), g(i, j - 1)), n = cross(a, c); if (len(n) < 1e-9) { const k = j ? -1 : 1; a = sub(g(i + 1, j + k), g(i - 1, j + k)); n = cross(a, c); if (len(n) < 1e-9) n = [0, 1, 0]; }
      n = nrm(n); if (flip) n = [-n[0], -n[1], -n[2]]; const p = P[j * w + i], q = uv(i / nu, j / nv, p); this.v(p, n, q[0], q[1]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = i0 + j * w + i, c = a + w; if (flip) { this.t(a, c, a + 1); this.t(a + 1, c, c + 1); } else { this.t(a, a + 1, c); this.t(a + 1, c + 1, c); } } return this; }
  // a box whose edges are cut and shaded round: 44 triangles, as many corners as a plain one. skip: faces left out (l r b t k f)
  box(x0, y0, z0, x1, y1, z1, r = .012, skip = '') { if (x1 < x0) [x0, x1] = [x1, x0]; if (y1 < y0) [y0, y1] = [y1, y0]; if (z1 < z0) [z0, z1] = [z1, z0]; if (this.no(x1 - x0, y1 - y0, z1 - z0)) return this; r = this.far ? 0 : min(r, (x1 - x0) * .49, (y1 - y0) * .49, (z1 - z0) * .49);
    const L = [x0, y0, z0], H = [x1, y1, z1], id = new Array(24), key = (ax, q) => ax * 8 + q[0] * 4 + q[1] * 2 + q[2];
    for (let ax = 0; ax < 3; ax++) for (const hi of [0, 1]) { if (skip.includes('lrbtkf'[ax * 2 + hi])) continue; const a = (ax + 1) % 3, e = (ax + 2) % 3, n = [0, 0, 0]; n[ax] = hi ? 1 : -1;
      const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([s, t]) => { const c = [0, 0, 0], p = [0, 0, 0]; c[ax] = hi; c[a] = s; c[e] = t; p[ax] = hi ? H[ax] : L[ax]; p[a] = s ? H[a] - r : L[a] + r; p[e] = t ? H[e] - r : L[e] + r; return id[key(ax, c)] = this.v(p, n, ax ? p[0] : p[2], ax === 1 ? p[2] : p[1]); });
      this.t(q[0], q[hi ? 1 : 2], q[hi ? 2 : 1]); this.t(q[0], q[hi ? 2 : 3], q[hi ? 3 : 2]); }
    if (r <= 0) return this; for (const [A, B, C, w] of [[0, 1, 2, 1], [1, 2, 0, 1], [0, 2, 1, -1]]) for (const i of [0, 1]) for (const j of [0, 1]) { const at = (ax, l) => { const c = [0, 0, 0]; c[A] = i; c[B] = j; c[C] = l; return id[key(ax, c)]; }, q = [at(A, 0), at(A, 1), at(B, 1), at(B, 0)]; if (q.includes(undefined)) continue;
      if ((i === j ? 1 : -1) * w > 0) q.reverse(); this.t(q[0], q[1], q[2]); this.t(q[0], q[2], q[3]); }
    for (let c = 0; c < 8; c++) { const X = id[c], Y = id[8 + c], Z = id[16 + c]; if (X === undefined || Y === undefined || Z === undefined) continue; (c >> 2) + (c >> 1 & 1) + (c & 1) & 1 ? this.t(X, Y, Z) : this.t(X, Z, Y); } return this; }
  // by its middle, foot and size
  cb(x, y, z, w, h, d, r, skip) { return this.box(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, r, skip); }
  // a beam between two points, w wide and h high, with cut edges
  bar(a, b, w, h = w, r = min(w, h) * .18) { const d = nrm(sub(b, a)), up = abs(d[1]) > .95 ? [1, 0, 0] : [0, 1, 0], x = nrm(cross(up, d)), y = cross(d, x); this.frame(a, x, y, d); this.box(-w / 2, -h / 2, 0, w / 2, h / 2, len(sub(b, a)), r); return this.end(); }
  // turned on a lathe: [[radius, height], ...] round the line from o along d. Corners sharper than 35 degrees stay sharp
  turn(pr, n, o = [0, 0, 0], d = [0, 1, 0], turn = 1, a0 = 0) { d = nrm(d); const up = abs(d[1]) > .95 ? [1, 0, 0] : [0, 1, 0], x = nrm(cross(up, d)), y = cross(d, x), m = pr.length, S = []; n = max(3, this.few(n)); if (this.no(2 * max(...pr.map(q => q[0])), abs(pr[m - 1][1] - pr[0][1]))) return this; // the normals of its pieces, then those of its corners
    for (let j = 0; j < m - 1; j++) { const a = pr[j + 1][0] - pr[j][0], b = pr[j + 1][1] - pr[j][1], l = hypot(a, b) || 1; S.push([b / l, -a / l]); } let run = 0; const ring = (r, h, q, v) => { const i = this.b.n; for (let k = 0; k <= n; k++) { const g = a0 + k / n * T2 * turn, c = cos(g), s = sin(g), e = [x[0] * c + y[0] * s, x[1] * c + y[1] * s, x[2] * c + y[2] * s];
      this.v([o[0] + e[0] * r + d[0] * h, o[1] + e[1] * r + d[1] * h, o[2] + e[2] * r + d[2] * h], [e[0] * q[0] + d[0] * q[1], e[1] * q[0] + d[1] * q[1], e[2] * q[0] + d[2] * q[1]], k / n * T2 * max(r, .02), v); } return i; };
    for (let j = 0; j < m - 1; j++) { const g = i => { const p = S[i]; if (p === undefined) return S[j]; const c = p[0] * S[j][0] + p[1] * S[j][1]; if (c < .82) return S[j]; const l = hypot(p[0] + S[j][0], p[1] + S[j][1]); return [(p[0] + S[j][0]) / l, (p[1] + S[j][1]) / l]; }, h = hypot(pr[j + 1][0] - pr[j][0], pr[j + 1][1] - pr[j][1]); if (h < 1e-6) continue;
      const a = ring(pr[j][0], pr[j][1], g(j - 1), run), b = ring(pr[j + 1][0], pr[j + 1][1], g(j + 1), run += h); for (let k = 0; k < n; k++) { this.t(a + k, a + k + 1, b + k); this.t(a + k + 1, b + k + 1, b + k); } } return this; }
  // a round bar from a to b with cut rims
  cyl(a, b, r0, r1 = r0, n = 12, cap = 3) { const d = sub(b, a), L = len(d), c = this.far ? 0 : min(r0, r1 || r0, L) * .14, p = []; n = this.n(n); if (cap & 1) p.push([0, 0], [r0 - c, 0]); p.push(...(c && cap & 1 ? [[r0, c]] : [[r0, 0]])); p.push(...(c && cap & 2 ? [[r1, L - c]] : [[r1, L]])); if (cap & 2) p.push([r1 - c, L], [0, L]); return this.turn(p, n, a, d); }
  // a tube along a line; r: its radius, or what it is at t. shut: rounded ends. u runs round it in turns (times wide), v along it in metres
  tube(pts, r, n = 6, { shut = true, loop = false, wide = 1 } = {}) { if (this.far) { const l = pts.reduce((a, p, i) => i ? a + len(sub(p, pts[i - 1])) : 0, 0); if (l < this.cut * 2) return this; if (pts.length > 6) pts = pts.filter((_, i) => i % 3 === 0 || i === pts.length - 1 && !loop); n = 3; shut = false; } else n = n > 4 ? max(4, this.few(n)) : n; const m = pts.length, R = typeof r === 'function' ? r : () => r, i0 = this.b.n; let x = null, run = 0; const D = i => nrm(loop ? sub(pts[(i + 1) % m], pts[(i + m - 1) % m]) : sub(pts[min(m - 1, i + 1)], pts[max(0, i - 1)])), M1 = loop ? m + 1 : m;
    for (let i = 0; i < M1; i++) { const p = pts[i % m], d = D(i % m); if (!x) x = nrm(cross(abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], d)); else x = nrm(add(x, d, -dot(x, d))); const y = cross(d, x), q = R(i / (M1 - 1)); if (i) run += len(sub(p, pts[(i - 1) % m]));
      for (let k = 0; k <= n; k++) { const g = k / n * T2, c = cos(g), s = sin(g), e = [x[0] * c + y[0] * s, x[1] * c + y[1] * s, x[2] * c + y[2] * s]; this.v(add(p, e, q), e, k / n * wide, run); } }
    for (let i = 0; i < M1 - 1; i++) for (let k = 0; k < n; k++) { const a = i0 + i * (n + 1) + k, c = a + n + 1; this.t(a, a + 1, c); this.t(a + 1, c + 1, c); }
    if (shut && !loop) for (const e of [0, 1]) { const p = pts[e ? m - 1 : 0], d = D(e ? m - 1 : 0), f = e ? d : d.map(q => -q), q = R(e), o = i0 + (e ? (m - 1) * (n + 1) : 0), i = this.v(add(p, f, q * .55), f, .5, e ? run : 0); for (let k = 0; k < n; k++) e ? this.t(i, o + k, o + k + 1) : this.t(i, o + k + 1, o + k); } return this; }
  // a ring: tyre, lifebuoy, coil. axis: what it turns about; sq: how much flatter it is than round
  ring(c, axis, R, r, nu = 24, nv = 10, sq = 1, uv) { const d = nrm(axis), x = nrm(cross(abs(d[1]) > .95 ? [1, 0, 0] : [0, 1, 0], d)), y = cross(d, x); if (this.no(2 * R)) return this; nu = this.n(nu, 8); nv = this.n(nv);
    return this.surf(nu, nv, (u, v) => { const a = u * T2, b = v * T2, q = R + r * cos(b), h = r * sq * sin(b), e = cos(a), f = sin(a); return [c[0] + (x[0] * e + y[0] * f) * q + d[0] * h, c[1] + (x[1] * e + y[1] * f) * q + d[1] * h, c[2] + (x[2] * e + y[2] * f) * q + d[2] * h]; }, uv ?? ((u, v) => [u * T2 * R, v]), { loop: true }); }
  // a body of slices, each a rounded square: [[height, half width, half depth, shift in x, shift in z, how square: 2 round to 9 a box], ...] from below upwards. seg: smooth between them
  pod(L, n = 20, { cap = 3, seg = 1, uv } = {}) { L = L.map(q => [q[0], q[1], q[2], q[3] ?? 0, q[4] ?? 0, q[5] ?? 3]); const S = seg > 1 && !this.far ? curve(L, seg) : L, m = S.length - 1, w = 3.5 * max(...L.map(q => q[1] + q[2])); if (this.no(w * .5, S[m][0] - S[0][0])) return this; n = this.n(n, 8);
    const f = (u, j) => { const [y, a, b, cx, cz, e] = S[j], g = u * T2, c = cos(g), s = sin(g), q = 2 / max(2, e); return [cx + a * sign(c) * abs(c) ** q, y, cz + b * sign(s) * abs(s) ** q]; };
    this.surf(n, m, (u, v) => f(u, round(v * m)), uv ?? ((u, v, p) => [u * w, p[1]]), { loop: true, flip: true });
    for (const e of [0, 1]) if (cap & (e + 1)) { const j = e ? m : 0, d = [0, e ? 1 : -1, 0], q = S[j], o = this.v([q[3], q[0], q[4]], d, q[3], q[4]); for (let i = 0; i <= n; i++) { const p = f((i % n) / n, j); this.v(p, d, p[0], p[2]); if (i) e ? this.t(o, o + i + 1, o + i) : this.t(o, o + i, o + i + 1); } } return this; }
  // a level rectangle, seen from above, u across and v along
  floor(x0, z0, x1, z1, y) { return this.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], [0, 0, 1, 1], [0, 1, 0]).fixUV(4, p => [p[0], p[2]]); }
  // gives the last n corners their place on the surface anew
  fixUV(n, f) { const { P, U } = this.b; for (let i = this.b.n - n; i < this.b.n; i++) { const q = f([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]); U[i * 2] = q[0]; U[i * 2 + 1] = q[1]; } return this; }
  // a picture on both sides of a thing, readable on both. f(side) gives [middle, to its right, up] for side 1 (left) and -1
  letters(q, f, w, h, e, r) { for (const s of [1, -1]) this.decal(q, ...f(s), w, h, e, r); return this; }
  // a flag at p (top of the staff), w long and h high, blowing aft
  flag(q, p, w, h) { const [u, v, a, d] = ART[q], n = this.n(10, 2), r = this.rig, k0 = this.b.k; for (const e of [1, -1]) { this.s(0xffffff, .8); const o = this.b.n; this.rig = 12; for (let i = 0; i <= n; i++) for (const j of [0, 1]) { this.b.k = [min(255, i / n * w * 255), 0, 0, K.decal]; this.v([p[0] + e * .002, p[1] - j * h, p[2] - i / n * w], [e, 0, 0], u + a * (e > 0 ? 1 - i / n : i / n), v + d * (1 - j)); } for (let i = 0; i < n; i++) { const c = o + i * 2; e > 0 ? (this.t(c, c + 1, c + 2), this.t(c + 1, c + 3, c + 2)) : (this.t(c, c + 2, c + 1), this.t(c + 1, c + 2, c + 3)); } } this.rig = r; this.b.k = k0; return this; }
  // a flat piece cut from a sheet: its outline in x and y (anticlockwise), from z0 to z1, edges cut by r. holes are not possible
  plate(p, z0, z1, r = .006, skip = '') { const n = p.length; r = this.far ? 0 : r; const N = p.map((q, i) => { const a = p[(i + n - 1) % n], b = p[(i + 1) % n], e = nrm([q[1] - a[1], a[0] - q[0], 0]), f = nrm([b[1] - q[1], q[0] - b[0], 0]), c = max(.35, 1 + e[0] * f[0] + e[1] * f[1]); return [(e[0] + f[0]) / c, (e[1] + f[1]) / c]; }), I = p.map((q, i) => [q[0] - N[i][0] * r, q[1] - N[i][1] * r]);
    const T = ShapeUtils.triangulateShape(I.map(q => new Vector2(q[0], q[1])), []), face = (z, up) => { const i = this.b.n; I.forEach(q => this.v([q[0], q[1], z], [0, 0, up], q[0], q[1])); T.forEach(([a, b, c]) => up > 0 ? this.t(i + a, i + b, i + c) : this.t(i + a, i + c, i + b)); return i; };
    const f = skip.includes('f') ? -1 : face(z1, 1), k = skip.includes('k') ? -1 : face(z0, -1); let run = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = p[i], b = p[j], q = nrm([b[1] - a[1], a[0] - b[0], 0]), L = hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-6) continue; const o = this.v([a[0], a[1], z0 + r], q, run, 0); this.v([b[0], b[1], z0 + r], q, run + L, 0); this.v([b[0], b[1], z1 - r], q, run + L, z1 - z0); this.v([a[0], a[1], z1 - r], q, run, z1 - z0); run += L;
      this.t(o, o + 1, o + 2); this.t(o, o + 2, o + 3); if (r && f >= 0) { this.t(o + 3, o + 2, f + j); this.t(o + 3, f + j, f + i); } if (r && k >= 0) { this.t(o, k + j, o + 1); this.t(o, k + i, k + j); } } return this; }
  // heads of bolts or rivets in a row: from a to b, looking along n
  bolts(a, b, m, n, r = .012, six = 6) { if (this.far) return this; for (let i = 0; i < m; i++) this.bolt(m > 1 ? mix(a, b, i / (m - 1)) : a, n, r, six); return this; }
  bolt(p, n, r = .012, six = 6) { if (this.far) return this; return this.turn([[r, 0], [r * .92, r * .55], [r * .55, r * .8], [0, r * .85]], six, p, n); }
  // hand rails: a round bar at height h over a line of feet, thinner ones below it, a post every step metres
  rail(pts, h, { r = .016, step = 1, mid = 1, foot = .03, loop = false, up = null } = {}) { const U = up ?? (() => [0, 1, 0]), top = pts.map((p, i) => add(p, U(i, p), h)), o = { loop }; this.tube(top, r, 7, o); for (let q = 1; q <= mid; q++) if (!this.far || q === 1) this.tube(pts.map((p, i) => add(p, U(i, p), h * q / (mid + 1))), r * .62, 5, o);
    let run = 0, next = 0; const m = pts.length; for (let i = 0; i < m; i++) { if (i) run += len(sub(pts[i], pts[i - 1])); if (run < next && i < m - 1 || loop && i === m - 1) continue; next = run + step; this.tube([pts[i], top[i]], r * .85, 6, { shut: false }); if (foot && !this.far) this.turn([[foot, 0], [foot, .006], [r, .012]], 8, pts[i], U(i, pts[i])); } return this; }
  // a picture from the sheet of letters and signs (craft/art.js): its name, its middle, to its right, up, width and height in metres; e: how much it shines at night
  decal(q, c, x, y, w, h, e = 0, rough = .45) { if (this.far && w * h < .12) return this; this.s(0xffffff, rough); const [u, v, a, d] = ART[q], n = nrm(cross(x, y)), o = add(c, n, .004), p = (i, j) => add(add(o, nrm(x), i * w / 2), nrm(y), j * h / 2); this.b.k = [this.b.k[0], this.b.k[1], e * 255, K.decal]; return this.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), [u, v, u + a, v + d], n); }
}
// both distances of a model as two prefabs
export const make = (D, name, f) => { D[name] = b => f(new Kit(b)); D[name + 'Far'] = b => f(new Kit(b, true)); };
void floor; void sqrt;
