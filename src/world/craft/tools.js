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
export const K = { pane: 40, hull: 56, deck: 57, cloth: 58, rope: 59, rubber: 45, port: 46, skin: 47, seat: 48, lining: 49, rib: 50, decal: 51, chrome: 52, room: 53, beam: 54, scale: 55, light: 39, coat: 63 };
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
// the direction a body looks at a place on it
export const normal = (F, a, b) => { if (F.n) return F.n(a, b); const e = 1.5e-3; for (const d of [0, 4e-3, -4e-3]) { const n = cross(sub(F(a + e, b + d), F(a - e, b + d)), sub(F(a, b + d + e), F(a, b + d - e))); if (len(n) > 1e-11) return nrm(n); } return [0, 0, 1]; };
// the edge of a field with round corners on it, in its own measures: points and, for each, one metre outwards
// into how many pieces a line on the body F has to be cut so that it does not dip under the skin: [along a, along b]
const bent = (F, [a0, a1, b0, b1], tol = .0007) => { const a = (a0 + a1) / 2, b = (b0 + b1) / 2, n = (p, q, m) => Math.ceil(Math.sqrt(len(sub(m, mix(p, q, .5))) / tol)); return [max(n(F(a0, b0), F(a1, b0), F(a, b0)), n(F(a0, b1), F(a1, b1), F(a, b1)), 1), max(n(F(a0, b0), F(a0, b1), F(a0, b)), n(F(a1, b0), F(a1, b1), F(a1, b)), 1)]; };
const field = (F, [a0, a1, b0, b1], r, m, e) => { const a = (a0 + a1) / 2, b = (b0 + b1) / 2, h = 1e-3, sa = len(sub(F(a + h, b), F(a - h, b))) / 2 / h || 1, sb = len(sub(F(a, b + h), F(a, b - h))) / 2 / h || 1, x = min(r / sa, (a1 - a0) * .49), y = min(r / sb, (b1 - b0) * .49), P = [], N = [];
  [[a1 - x, b1 - y], [a0 + x, b1 - y], [a0 + x, b0 + y], [a1 - x, b0 + y]].forEach(([c, d], i, C) => { for (let j = 0; j <= m; j++) { const t = (i + j / m) * PI / 2; P.push([c + cos(t) * x, d + sin(t) * y]); N.push([cos(t) / sa, sin(t) / sb]); } const p = P[P.length - 1], n = N[N.length - 1], q = C[(i + 1) % 4], t = (i + 1) * PI / 2, w = [q[0] + cos(t) * x, q[1] + sin(t) * y]; for (let j = 1; j < e; j++) { P.push([p[0] + (w[0] - p[0]) * j / e, p[1] + (w[1] - p[1]) * j / e]); N.push(n); } }); return [P, N]; };
// the upper side of a wing made by foil() as such a body: F(slice, share of its depth)
export const topside = (S, up = [0, 1, 0]) => (a, b) => { const i = max(0, min(S.length - 2, floor(a))), t = a - i, s = S[i].map((c, j) => c + (S[i + 1][j] - c) * t), x = max(0, min(1, b)), h = 5 * (.2969 * sqrt(x) - .1260 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4) * s[3] * s[4]; return [s[0] + up[0] * h, s[1] + up[1] * h, s[2] - x * s[3] + up[2] * h]; };
// the lines of a net: these values and as many between them as it takes to be no further than d apart
export const lines = (p, d) => p.flatMap((x, i) => { if (!i) return [x]; const n = Math.ceil((x - p[i - 1]) / d - 1e-6); return Array.from({ length: max(1, n) }, (_, j) => p[i - 1] + (x - p[i - 1]) * (j + 1) / max(1, n)); });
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
  /* .oiled: painted and looked after, no patches of rust */ iron(c = 0x2a2d30, r = .62) { return this.s(c, r, .35, this.oiled ? K.chrome : M.metal); }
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
  // smoke or steam that rises from p: n clouds, r: how large they begin, life: how many seconds they last, al: how thick. Nothing but corners that craft/shade.js (part 15) spreads out towards the eye
  smoke(p, n = 22, r = .3, life = 3, c = 0x9a9a98, al = .5) { const b = this.b, m = this.m, q = m ? [0, 4, 8].map(i => m[i] * p[0] + m[i + 1] * p[1] + m[i + 2] * p[2] + m[i + 3]) : p; this.s(c, al, 1, K.pane, 1); for (let i = 0; i < n; i++) { const o = b.n; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { b.E.push(0, 0, 127, 127); b.P.push(...q); b.N.push(x * 127, y * 127, i / n * 127, 15); b.C.push(...b.c); b.K.push(...b.k); b.U.push(r, life); b.n++; } b.I.push(o, o + 1, o + 2, o, o + 2, o + 3); } return this; }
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
  box(x0, y0, z0, x1, y1, z1, r = .012, skip = '') { if (x1 < x0) [x0, x1] = [x1, x0]; if (y1 < y0) [y0, y1] = [y1, y0]; if (z1 < z0) [z0, z1] = [z1, z0]; if (this.no(x1 - x0, y1 - y0, z1 - z0)) return this; r = this.far || this.mid && this.fine < .5 ? 0 : min(r, (x1 - x0) * .49, (y1 - y0) * .49, (z1 - z0) * .49);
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
  turn(pr, n, o = [0, 0, 0], d = [0, 1, 0], turn = 1, a0 = 0) { d = nrm(d); const up = abs(d[1]) > .95 ? [1, 0, 0] : [0, 1, 0], x = nrm(cross(up, d)), y = cross(d, x), m = pr.length, S = []; n = max(3, this.far ? n > 8 ? max(8, round(n * .5)) : n : this.few(n)); if (this.no(2 * max(...pr.map(q => q[0])), abs(pr[m - 1][1] - pr[0][1]))) return this; // the normals of its pieces, then those of its corners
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
  // ---- bodies given as a function: F(a, b) is the point in space. Their shading follows the body itself, so pieces side by side show no seam
  // one piece. g(u, v): its place [a, b] on the body; o: how far above it (a number, or by u and v); flip: seen from inside
  sheet(F, nu, nv, g, { o = 0, flip = false, uv = null } = {}) { const i0 = this.b.n, w = nu + 1, O = typeof o === 'function' ? o : () => o, [a, b] = g(.5, .5), [c, d] = g(.51, .5), [e, f] = g(.5, .51), r = ((c - a) * (f - b) - (e - a) * (d - b) < 0) !== flip;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const [x, y] = g(i / nu, j / nv), n = normal(F, x, y), p = add(F(x, y), n, O(i / nu, j / nv)), q = uv ? uv(x, y, p, i / nu, j / nv) : [p[2], p[1]]; this.v(p, flip ? n.map(t => -t) : n, q[0], q[1]); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = i0 + j * w + i, c = a + w; if (r) { this.t(a, c, a + 1); this.t(a + 1, c, c + 1); } else { this.t(a, a + 1, c); this.t(a + 1, c + 1, c); } } return this; }
  // the whole of it as a net with openings: A and B are its lines along a and b. pen(a, b): how the cell with this middle is painted, null where nothing is
  shell(F, A, B, pen, { o = 0, flip = false, uv = null } = {}) { const G = new Map(); for (let j = 0; j + 1 < B.length; j++) for (let i = 0; i + 1 < A.length; i++) { const p = pen((A[i] + A[i + 1]) / 2, (B[j] + B[j + 1]) / 2); if (p) G.has(p) ? G.get(p).push([i, j]) : G.set(p, [[i, j]]); }
    for (const [pen, C] of G) { pen(this); const id = new Map(), at = (i, j) => { const k = j * 999 + i; if (!id.has(k)) { const n = normal(F, A[i], B[j]), p = add(F(A[i], B[j]), n, o), q = uv ? uv(A[i], B[j], p) : [p[2], p[1]]; id.set(k, this.v(p, flip ? n.map(t => -t) : n, q[0], q[1])); } return id.get(k); }; for (const [i, j] of C) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); if (flip) { this.t(a, c, b); this.t(a, d, c); } else { this.t(a, b, c); this.t(a, c, d); } } } return this; }
  // a band along the edge of a field with round corners on such a body. q: [a0, a1, b0, b1], r: radius in metres, L: [[metres outwards, metres above the body], ...] from its outer to its inner line
  rim(F, q, r, L, m = 3, e = min(20, max(...bent(F, q)))) { const [R, I] = field(F, q, r, m, e), n = R.length; return this.sheet(F, n, L.length - 1, (u, v) => { const t = v * (L.length - 1), i = min(L.length - 2, floor(t)), d = L[i][0] + (L[i + 1][0] - L[i][0]) * (t - i), g = u * n, j = floor(g + 1e-6), A = R[j % n], B = R[(j + 1) % n], f = g - j < 1e-5 ? 0 : g - j, N = I[j % n]; return [A[0] + (B[0] - A[0]) * f + N[0] * d, A[1] + (B[1] - A[1]) * f + N[1] * d]; }, { o: (u, v) => L[round(v * (L.length - 1))][1], uv: (a, b, p, u, v) => [u * 4, v * .05] }); }
  // a window in it: corners filled up with the pen of the wall, a rubber strip, the pane sunk in by d
  light(F, q, r, pen, { dark = .2, e = .5, d = .014, nu = 5, nv = 5, gum = 0x101214, w = .018, uv = null, pane = null } = {}) { const [a0, a1, b0, b1] = q, G = () => pane ? (pane(this), this) : this.glass(dark, e); if (this.far) return G().sheet(F, max(1, nu >> 1), max(1, nv >> 1), (u, v) => [a0 + (a1 - a0) * u, b0 + (b1 - b0) * v]); const m = 3, R = field(F, q, r, m, 1)[0]; pen(this); [[a1, b1], [a0, b1], [a0, b0], [a1, b0]].forEach((c, i) => { const P = [c, ...R.slice(i * (m + 1), i * (m + 1) + m + 1)], o = P.map(t => { const p = F(...t), n = normal(F, ...t), g = uv ? uv(t[0], t[1], p) : [p[2], p[1]]; return this.v(p, n, g[0], g[1]); }); for (let j = 1; j <= m; j++) this.t(o[0], o[j + 1], o[j]); });
    this.black(gum, .7).rim(F, q, r, [[w, .002], [w * .55, .009], [0, .008], [-w * .5, -.004], [-w * .5, -.034]]); return G().sheet(F, nu, nv, (u, v) => [a0 + (a1 - a0) * u, b0 + (b1 - b0) * v], { o: -d }); }
  // a picture that lies on such a body, readable from outside. side: 1 on the left, -1 when it is mirrored to the right
  mark(F, name, [a0, a1, b0, b1], side = 1, { e = 0, r = .3, o = .003, nu = 3, nv = 8 } = {}) { const [x, y, w, h] = ART[name]; if (this.far && abs(b1 - b0) < .8) return this; if (!this.far) { const [i, j] = bent(F, [a0, a1, b0, b1]); nu = min(16, max(nu, i)); nv = min(24, max(nv, j)); } this.s(0xffffff, r); this.b.k = [this.b.k[0], this.b.k[1], e * 255, K.decal]; return this.sheet(F, this.far ? 1 : nu, this.far ? 2 : nv, (u, v) => [a0 + (a1 - a0) * u, b0 + (b1 - b0) * v], { o, uv: (a, b, p, u, v) => [x + w * (side > 0 ? 1 - v : v), y + h * u] }); }
  // ---- outlines on such a body: [[a, b], ...]. This one rounds their corners by r metres (or by a radius for each) and makes them all turn the same way; .S: metres for one step along a and b
  outline(F, q, r = .03, m = 4) { const h = 1e-3, a = q.reduce((t, p) => t + p[0], 0) / q.length, b = q.reduce((t, p) => t + p[1], 0) / q.length, S = [len(sub(F(a + h, b), F(a - h, b))) / 2 / h || 1, len(sub(F(a, b + h), F(a, b - h))) / 2 / h || 1], P = q.map(p => [p[0] * S[0], p[1] * S[1]]), R = typeof r === 'number' ? q.map(() => r) : [...r], n = P.length, o = []; let A = 0; P.forEach((p, i) => { const c = P[(i + 1) % n]; A += p[0] * c[1] - c[0] * p[1]; }); if (A < 0) { P.reverse(); R.reverse(); } m = this.far ? 1 : max(1, round(m * this.fine));
    P.forEach((p, i) => { const c = P[(i + n - 1) % n], d = P[(i + 1) % n], u = [c[0] - p[0], c[1] - p[1]], w = [d[0] - p[0], d[1] - p[1]], x = hypot(...u), y = hypot(...w), f = Math.acos(max(-1, min(1, (u[0] * w[0] + u[1] * w[1]) / x / y))), t = min(R[i] / Math.tan(f / 2), x * .48, y * .48); if (t < 1e-3 || m < 2 && this.far) return o.push(p); for (let j = 0; j <= m; j++) { const v = j / m, e = 1 - v; o.push([0, 1].map(z => e * e * (p[z] + u[z] / x * t) + 2 * v * e * p[z] + v * v * (p[z] + w[z] / y * t))); } }); return Object.assign(o.map(p => [p[0] / S[0], p[1] / S[1]]), { S }); }
  // more points on an outline or a path, none further than d metres from the next
  dense(P, d, loop = true) { const S = P.S, o = []; if (this.far) d *= 4; else d /= this.fine; P.forEach((p, i) => { o.push(p); if (!loop && i === P.length - 1) return; const q = P[(i + 1) % P.length], n = Math.ceil(hypot((q[0] - p[0]) * S[0], (q[1] - p[1]) * S[1]) / d); for (let j = 1; j < n; j++) o.push([p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n]); }); return Object.assign(o, { S }); }
  // one metre outwards at each point of it
  edge(P, loop = true) { const n = P.length, S = P.S, E = P.map((p, i) => { const q = P[(i + 1) % n], x = (q[1] - p[1]) * S[1], y = (p[0] - q[0]) * S[0], l = hypot(x, y); return l > 1e-7 ? [x / l, y / l] : null; }); for (let i = 0; i < n; i++) E[i] ??= E[(i + n - 1) % n] ?? [1, 0]; return P.map((_, i) => { const a = E[loop || i ? (i + n - 1) % n : 0], b = E[loop || i < n - 1 ? i : max(0, n - 2)], x = a[0] + b[0], y = a[1] + b[1], l = max(.8, x * x + y * y) / 2; return [x / l / S[0], y / l / S[1]]; }); }
  // a band along an outline: L: [[metres outwards, metres above the body], ...] from its outer to its inner line. Walls of a recess, a rubber strip, a chrome frame
  band(F, P, L, { loop = true } = {}) { const n = P.length, N = this.edge(P, loop), m = loop ? n : n - 1, W = P.map(p => normal(F, p[0], p[1])); return this.surf(m, L.length - 1, (u, v) => { const i = round(u * m) % n, [d, h] = L[round(v * (L.length - 1))], p = P[i], q = N[i]; return add(F(p[0] + q[0] * d, p[1] + q[1] * d), W[i], h); }, (u, v, p) => [p[2], p[1]], { loop }); }
  // the field inside it, o above the body
  fill(F, P, o = 0, { flip = false, uv = null } = {}) { const S = P.S, i0 = this.b.n; for (const [a, b] of P) { const n = normal(F, a, b), p = add(F(a, b), n, o), q = uv ? uv(a, b, p) : [p[2], p[1]]; this.v(p, flip ? n.map(t => -t) : n, q[0], q[1]); } for (const [x, y, z] of ShapeUtils.triangulateShape(P.map(p => new Vector2(p[0] * S[0], p[1] * S[1])), [])) flip ? this.t(i0 + x, i0 + z, i0 + y) : this.t(i0 + x, i0 + y, i0 + z); return this; }
  // the body between a field of the net (A and B are its lines) and an outline in it
  hole(F, [a0, a1, b0, b1], A, B, P, { uv = null } = {}) { const S = P.S, I = A.filter(a => a > a0 + 1e-6 && a < a1 - 1e-6), J = B.filter(b => b > b0 + 1e-6 && b < b1 - 1e-6), R = [[a0, b0], ...I.map(a => [a, b0]), [a1, b0], ...J.map(b => [a1, b]), [a1, b1], ...I.map(a => [a, b1]).reverse(), [a0, b1], ...J.map(b => [a0, b]).reverse()], i0 = this.b.n, v2 = p => new Vector2(p[0] * S[0], p[1] * S[1]); for (const [a, b] of [...R, ...P]) { const p = F(a, b), n = normal(F, a, b), q = uv ? uv(a, b, p) : [p[2], p[1]]; this.v(p, n, q[0], q[1]); } for (const [x, y, z] of ShapeUtils.triangulateShape(R.map(v2), [P.map(v2)])) this.t(i0 + x, i0 + y, i0 + z); return this; }
  // a body inside the outline P with the openings H cut out of it. A and B: lines of a net whose crossings become corners too, gap: how far these stay from every edge (metres). The triangles are made as stout as they can be (Delaunay): long thin ones would show as creases in anything glossy
  net(F, P, H = [], A = [], B = [], { o = 0, flip = false, uv = null, gap = .02, more = [], skip = null } = {}) { const V = [P, ...H].flat().map(p => [p[0], p[1]]), S = P.S ?? H[0]?.S ?? [1, 1], M = F.flat ?? ((a, b) => [a * S[0], b * S[1]]), W = V.map(p => M(p[0], p[1])), v2 = q => q.map(p => new Vector2(...M(p[0], p[1]))), X = [], N = [], area = (a, b, c) => (W[b][0] - W[a][0]) * (W[c][1] - W[a][1]) - (W[b][1] - W[a][1]) * (W[c][0] - W[a][0]), E = new Map();
    for (const [a, b, c] of ShapeUtils.triangulateShape(v2(P), H.map(v2))) { const g = area(a, b, c); if (abs(g) < 1e-12) continue; g > 0 ? X.push(a, b, c) : X.push(a, c, b); N.push(-1, -1, -1); } for (let e = 0; e < X.length; e++) { const i = X[e], j = X[e % 3 === 2 ? e - 2 : e + 1], k = j * 65536 + i, u = E.get(k); if (u !== undefined) { N[e] = u / 3 | 0; N[u] = e / 3 | 0; } else E.set(i * 65536 + j, e); }
    // which edges could be turned; the one between a and b, c on its left and d on its right, is turned when d lies in the circle through a, b, c
    const Q = [], link = (t, u, v) => { if (t < 0) return; for (let i = t * 3; i < t * 3 + 3; i++) if (N[i] === u) { N[i] = v; return; } }, turn = () => { while (Q.length) { const e = Q.pop(), t = e / 3 | 0, i = e - t * 3, u = N[e]; if (u < 0) continue; const a = X[e], b = X[t * 3 + (i + 1) % 3], c = X[t * 3 + (i + 2) % 3]; let j = 0; while (j < 2 && X[u * 3 + j] !== b) j++; const d = X[u * 3 + (j + 2) % 3], z = (p, q, r) => (W[p][0] - W[r][0]) * (W[q][0] - W[r][0]) + (W[p][1] - W[r][1]) * (W[q][1] - W[r][1]), s1 = area(a, b, c), s2 = area(b, a, d), c1 = z(a, b, c), c2 = z(a, b, d); if (s1 * c2 + c1 * s2 > -1e-7 * (abs(s1 * c2) + abs(c1 * s2) + 1e-12) || area(c, a, d) < 1e-11 || area(d, b, c) < 1e-11) continue;
      const nA = N[t * 3 + (i + 2) % 3], nB = N[t * 3 + (i + 1) % 3], uA = N[u * 3 + (j + 1) % 3], uB = N[u * 3 + (j + 2) % 3]; X[t * 3] = c; X[t * 3 + 1] = a; X[t * 3 + 2] = d; N[t * 3] = nA; N[t * 3 + 1] = uA; N[t * 3 + 2] = u; X[u * 3] = d; X[u * 3 + 1] = b; X[u * 3 + 2] = c; N[u * 3] = uB; N[u * 3 + 1] = nB; N[u * 3 + 2] = t; link(uA, u, t); link(nB, t, u); Q.push(t * 3, t * 3 + 1, u * 3, u * 3 + 1); } };
    for (let e = 0; e < X.length; e++) Q.push(e); turn(); const L = [P, ...H].flatMap(q => q.map((p, i) => { const r = q[(i + 1) % q.length]; return [...M(p[0], p[1]), ...M(r[0], r[1])]; })), clear = (x, y, gap) => { for (const [a, b, c, d] of L) { const u = c - a, v = d - b, t = max(0, min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); if (hypot(x - a - u * t, y - b - v * t) < gap) return false; } return true; };
    const T = more.map(([a, b]) => [a, b, gap * .3]); for (const a of A) for (const b of B) if (!skip?.(a, b)) T.push([a, b, gap]); let at = 0; for (let i = 0; i < T.length; i++) { const [a, b, g] = T[i], [x, y] = M(a, b); if (!clear(x, y, g)) continue; const p = W.length; W.push([x + 1e-6 * (i * 7 % 5), y + 1e-6 * (i * 5 % 7)]); let t = -1; for (let k = 0, m = X.length / 3; k < m; k++) { const q = (at + k) % m; if (area(X[q * 3], X[q * 3 + 1], p) > 0 && area(X[q * 3 + 1], X[q * 3 + 2], p) > 0 && area(X[q * 3 + 2], X[q * 3], p) > 0) { t = q; break; } } if (t < 0) { W.pop(); continue; } V.push([a, b]); at = t; {
      const [a, b, c] = [X[t * 3], X[t * 3 + 1], X[t * 3 + 2]], [n0, n1, n2] = [N[t * 3], N[t * 3 + 1], N[t * 3 + 2]], u = X.length / 3, w = u + 1; X[t * 3 + 2] = p; N[t * 3 + 1] = u; N[t * 3 + 2] = w; X.push(b, c, p, c, a, p); N.push(n1, w, t, n2, t, u); link(n1, t, u); link(n2, t, w); Q.push(t * 3, u * 3, w * 3); turn(); void n0; } }
    const i0 = this.b.n; for (const [a, b] of V) { const n = normal(F, a, b), p = add(F(a, b), n, o), q = uv ? uv(a, b, p) : [p[2], p[1]]; this.v(p, flip ? n.map(t => -t) : n, q[0], q[1]); } for (let t = 0; t < X.length; t += 3) flip ? this.t(i0 + X[t], i0 + X[t + 2], i0 + X[t + 1]) : this.t(i0 + X[t], i0 + X[t + 1], i0 + X[t + 2]); return this; }
  // a strip along a path, w to both sides of it, o above the body; u is the way across it: the gap between two sheets for the paint of cars (craft/shade.js, 63)
  groove(F, P, { loop = false, w = .014, o = .0012 } = {}) { const n = P.length, N = this.edge(P, loop), i0 = this.b.n, m = loop ? n + 1 : n; let run = 0; for (let i = 0; i < m; i++) { const p = P[i % n], q = N[i % n]; if (i) { const e = P[i - 1]; run += hypot((p[0] - e[0]) * P.S[0], (p[1] - e[1]) * P.S[1]); } for (const s of [1, -1]) { const a = p[0] + q[0] * w * s, b = p[1] + q[1] * w * s, c = normal(F, a, b); this.v(add(F(a, b), c, o), c, s * w, run); } } for (let i = 0; i < m - 1; i++) { const a = i0 + i * 2; this.t(a, a + 2, a + 1); this.t(a + 2, a + 3, a + 1); } return this; }
  // the same path as points in space, o above the body: for tubes along it
  trace(F, P, o = 0) { return P.map(p => add(F(p[0], p[1]), normal(F, p[0], p[1]), o)); }
  // a place on the body to put something: z looks away from it (or along dir), y up
  on(F, a, b, o = 0, dir = null) { const n = normal(F, a, b), z = dir ? nrm(dir) : n, x = nrm(cross([0, 1, 0], z)); return this.frame(add(F(a, b), n, o), x, cross(z, x), z); }
  // a pane under an opening: a net between four corners [[a, b], ...], a little larger than what one sees of it
  pane(F, [p, q, r, s], nu, nv, o = -.007, uv = null) { nu = this.far ? max(1, nu >> 1) : nu; nv = this.far ? 1 : nv; return this.sheet(F, nu, nv, (u, v) => [0, 1].map(i => (p[i] * (1 - u) + q[i] * u) * (1 - v) + (s[i] * (1 - u) + r[i] * u) * v), { o, uv }); }
  // a wing or a fin: slices [[x, y, z of its front edge, depth, thickness], ...] from root to tip, up: where its upper side looks. pen(j): another colour from slice j on
  foil(S, up = [0, 1, 0], n = 8, uv = (p, t) => [p[2], p[0] + p[1]]) { const m = S.length, T = S[m - 1], Q = S[m - 2], d = nrm(sub(T, Q)), L = [...S, [...add(T, d, T[3] * T[4] * .30), T[3] * .96, T[4] * .55].map((c, i) => i === 2 ? c - T[3] * .02 : c), [...add(T, d, T[3] * T[4] * .46), T[3] * .88, .004].map((c, i) => i === 2 ? c - T[3] * .06 : c)], N = this.far ? max(3, n >> 1) : n, y = x => 5 * (.2969 * sqrt(x) - .1260 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4);
    const f = (u, v) => { const s = L[round(v * (L.length - 1))], a = u * T2, x = (1 + cos(a)) / 2, h = y(x) * s[3] * s[4] * (a < PI ? 1 : -1); return [s[0] + up[0] * h, s[1] + up[1] * h, s[2] - x * s[3] + up[2] * h]; }, A = f(.25, 0), B = f(.27, 0), C = f(.25, 1 / (L.length - 1)), flip = dot(cross(sub(B, A), sub(C, A)), up) * (this.sw ? 1 : 1) < 0; return this.surf(2 * N, L.length - 1, f, (u, v, p) => uv(p, v), { flip }); }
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
// the same with a third one in between: name + 'Close' for what one can touch, k.mid is set in the middle one
export const make3 = (D, name, f) => { D[name + 'Close'] = b => f(new Kit(b)); D[name] = b => { const k = new Kit(b); k.mid = true; k.fine = .5; return f(k); }; D[name + 'Far'] = b => { const k = new Kit(b, true); k.mid = true; return f(k); }; };
void floor; void sqrt;
