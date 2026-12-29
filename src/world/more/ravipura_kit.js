// How the places of Ravipura are described: one function draws a thing and says where it is solid, so the two never part. Lengths in metres, +z is its front.
import { PREFABS as D, M, PB } from '../prefabs.js'; import { LOD, NOSH, BIG } from '../props.js'; import * as G from '../poly.js'; import { hypot, sin, cos } from '../../core/exact.js';
export { M };
export const TAU = Math.PI * 2;
// ---- two pens. Pen draws (far: the simple version for a distance), Solid only takes note of what carries or stops somebody. A description is given to both, and each leaves out what is not its business
const none = () => {};
export class Pen extends PB { constructor(far) { super(); this.far = far; } }
export class Solid { constructor(C, x, y, z, yaw) { Object.assign(this, { C, x, y, z, yaw, t: [0, 0, 0, 0] }); } at(x = 0, y = 0, z = 0, r = 0) { this.t = [x, y, z, r]; return this; }
  // from here to the world, like the drawing itself is turned
  go(u, v) { const [a, , b, r] = this.t, c = cos(r), s = sin(r), p = a + u * c + v * s, q = b - u * s + v * c, C = cos(this.yaw), S = sin(this.yaw); return [this.x + p * C + q * S, this.z - p * S + q * C]; }
  poly(l, y0, y1, o = {}) { return this.C.prism(G.ccw(l.map(([u, v]) => [...this.go(u, v), 1])), this.y + this.t[1] + y0, this.y + this.t[1] + y1, { soft: 1, ...o }); } }
const DRAW = ['s', 'v', 'quad', 'tri', 'box', 'cb', 'bar', 'cyl', 'lathe', 'leafCard', 'hand']; for (const k of DRAW) Solid.prototype[k] = function () { return this; };
// what both understand. wall: a box that is seen and felt. solid: only felt. ramp: a slope one can walk, w wide, along the line from its low end a to its high end b. drum: round
Object.assign(Pen.prototype, { solid: none, ramp: none, drum: none, wall(...a) { return this.box(...a); } });
Object.assign(Solid.prototype, { solid(x0, y0, z0, x1, y1, z1, o) { this.poly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, o); return this; }, wall(x0, y0, z0, x1, y1, z1) { return this.solid(x0, y0, z0, x1, y1, z1); },
  drum(x, z, r, y0, y1, n = 12, o) { this.poly(Array.from({ length: n }, (_, i) => [x + cos(i / n * TAU) * r, z + sin(i / n * TAU) * r]), y0, y1, o); return this; },
  ramp(ax, az, bx, bz, w, y0, y1, low = y0 - 3) { const l = hypot(bx - ax, bz - az), nx = -(bz - az) / l * w / 2, nz = (bx - ax) / l * w / 2, p = this.poly([[ax + nx, az + nz], [ax - nx, az - nz], [bx - nx, bz - nz], [bx + nx, bz + nz]], low, y1), [px, pz] = this.go(ax, az), [qx, qz] = this.go(bx, bz), tx = (px - qx) / l, tz = (pz - qz) / l; p.slope = { y: this.y + this.t[1] + y0, k: (y1 - y0) / l, E: [[tx, tz, tx * px + tz * pz]] }; return this; } });
// makes a description known to the renderer: near up to `near` metres, from there the simple version up to `end`
export function known(n, fn, near = 260, end = 3600, o = {}) { if (o.one) { D[n] = b => fn(b, 0); LOD[n] = [[n, end]]; } else { D[n] = b => fn(b, 0); D[n + 'Far'] = b => fn(b, 1); LOD[n] = [[n, near], [n + 'Far', end]]; } if (o.flat) NOSH.add(n); else if (end > 900) BIG.add(n); }
// puts one up: drawn as a prop, solid where the description says so
export function raise(c, n, fn, x, y, z, yaw = 0, o = {}) { c.prop(n, x, y, z, yaw, { v: .5, ...o }); fn(new Solid(c.C, x, y, z, yaw), 0); }
// ---- pieces that come up again and again
export const SAND = 0xd9a070, PALE = 0xe9cda0, RED = 0xb8603c, LIME = 0xf0e4cc, INK = 0x2b1f18, GOLD = 0xc9973a, TEAL = 0x2f8f86, ROSE = 0xd9787a, BLUE = 0x3a6fa8, LEAF = 0x5b7a3a, WOOD = 0x6e5238;
export const stone = (b, col = SAND, smooth = 0) => b.s(col, .9, 0, M.dressed, 0, smooth ? .8 : 0), paint = (b, col, r = .85) => b.s(col, r), brass = (b, col = GOLD) => b.s(col, .34, .85), wood = (b, col = WOOD) => b.s(col, .8, 0, M.wood), glow = (b, col = 0xffb45a, e = 1) => b.s(col, .4, 0, M.lamp, 0, e);
// an onion dome with its spike; far ones have fewer sides
export const onion = (b, x, y, z, r, n = 16, h = 1) => { const P = [[.92, 0], [1.02, .16], [1.08, .42], [1.02, .70], [.84, .98], [.56, 1.22], [.28, 1.40], [.12, 1.54], [.06, 1.66]]; b.lathe(P.map(([a, c]) => [a * r, y + c * r * h]), b.far ? Math.max(6, n >> 1) : n, x, z); return y + 1.62 * r * h; };
export const spike = (b, x, y, z, s) => { brass(b); b.lathe([[.05, 0], [.16, .10], [.17, .20], [.06, .30], [.10, .42], [.09, .52], [.03, .62], [.02, 1.0], [0, 1.02]].map(([a, c]) => [a * s, y + c * s]), b.far ? 5 : 8, x, z); };
// a pointed arch cut out of a plate that stands at z, from x0 to x1 and y0 to y1; w wide, its top at t. The plate has the thickness d behind z. Both faces and the soffit
export function arch(b, x0, x1, y0, y1, z, d, w, t, n = 8) { const c = (x0 + x1) / 2, h = Math.min(w * .62, t - y0 - .2), s = t - h, L = [[c - w / 2, y0], [c - w / 2, s]]; if (b.far) n = 4; for (let i = 1; i < n * 2; i++) { const a = i / (n * 2), q = a < .5 ? a * 2 : 2 - a * 2, u = Math.sin(q * 1.5708), k = Math.sqrt(u); L.push([c + (a < .5 ? -1 : 1) * w / 2 * (1 - q * q * (2 - q) * .5 - q * .5 + 0 * k), s + h * Math.sin(q * 1.5708) ** .82]); } L.push([c + w / 2, s], [c + w / 2, y0]);
  const P = L.map(([x, y]) => [Math.max(x0, Math.min(x1, x)), y]), m = P.length; for (const [Z, f] of [[z, 1], [z - d, -1]]) { const q = (a, e, g, k) => f > 0 ? b.quad(a, e, g, k, [a[0], a[1], g[0], g[1]]) : b.quad(e, a, k, g, [e[0], e[1], k[0], k[1]]); q([x0, y0, Z], [P[0][0], y0, Z], [P[1][0], P[1][1], Z], [x0, P[1][1], Z]); q([P[m - 1][0], y0, Z], [x1, y0, Z], [x1, P[m - 2][1], Z], [P[m - 2][0], P[m - 2][1], Z]);
    for (let i = 1; i < m - 2; i++) { const a = P[i], e = P[i + 1], left = (a[0] + e[0]) / 2 < c, u = left ? x0 : x1, A = [a[0], a[1], Z], E = [e[0], e[1], Z], nn = [0, 0, f]; if (left) { const V = [[u, a[1], Z], A, E, [u, e[1], Z]]; f > 0 ? b.quad(...V, [u, a[1], a[0], e[1]], nn) : b.quad(V[1], V[0], V[3], V[2], [a[0], a[1], u, e[1]], nn); } else { const V = [E, [u, e[1], Z], [u, a[1], Z], A]; f > 0 ? b.quad(...V, [e[0], e[1], u, a[1]], nn) : b.quad(V[1], V[0], V[3], V[2], [u, e[1], e[0], a[1]], nn); } } const T = P[(m - 1) >> 1][1]; q([x0, T, Z], [x1, T, Z], [x1, y1, Z], [x0, y1, Z]); }
  if (!b.far) for (let i = 0; i < m - 1; i++) { const a = P[i], e = P[i + 1]; b.quad([a[0], a[1], z], [a[0], a[1], z - d], [e[0], e[1], z - d], [e[0], e[1], z], [0, 0, d, hypot(e[0] - a[0], e[1] - a[1])]); } return b; }
// a sheet of cloth between two points, hanging through by s; both sides
export const sheet = (b, A, B, w, s, col, n = 6) => { b.s(col, .85); const P = (t, u) => [A[0] + (B[0] - A[0]) * t + w[0] * u, A[1] + (B[1] - A[1]) * t + w[1] * u - s * Math.sin(t * 3.1416), A[2] + (B[2] - A[2]) * t + w[2] * u]; for (let i = 0; i < n; i++) b.quad(P(i / n, 0), P((i + 1) / n, 0), P((i + 1) / n, 1), P(i / n, 1), [0, i / n, 1, (i + 1) / n]); };
