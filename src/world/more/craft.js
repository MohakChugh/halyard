// The joiner's bench for everything that is built by hand in New Meridian's sea: boards with broken edges, pipes and ropes that bend, turned posts, hulls, cloth, letters.
// All of it draws into a prefab builder (PB, prefabs.js) with the pen that is set there. Metres, y is up.
import { M } from '../prefabs.js';
import { sin, cos } from '../../core/exact.js';
import { letters, lamps } from './letters.js';
const { sqrt, abs, max, min, PI } = Math;
export const TAU = PI * 2;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => { const l = sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// with a scanned pen (b.scan) every corner is told how the picture lies, in pictures: what is round is wrapped, what is bent is laid out flat
const scans = b => b.k[3] >= M.scan;
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// paper for block(), which draws nearly all of it: the corners of a box, a direction and the size of a side
const BOX = Array.from({ length: 24 }, () => [0, 0, 0]), DIR = [0, 0, 0], SIZE = [0, 0, 0, 0], len = (a, b) => { const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return sqrt(x * x + y * y + z * z); };
// does a flat piece look the other way than n, going by three of its corners?
const away = (a, b, c, n) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], u = c[0] - a[0], v = c[1] - a[1], w = c[2] - a[2]; return (y * w - z * v) * n[0] + (z * u - x * w) * n[1] + (x * v - y * u) * n[2] < 0; };
// a flat piece with four or three corners that looks along n, whichever way round they are given
function four(b, p, q, r, s, n, rim = false) { if (away(p, q, r, n)) { let a = p; p = s; s = a; a = q; q = r; r = a; } SIZE[2] = len(q, p); SIZE[3] = len(s, p); return b.quad(p, q, r, s, SIZE, n, rim); }
const three = (b, p, q, r, n) => away(p, q, r, n) ? b.tri(r, q, p, n) : b.tri(p, q, r, n);
// a box whose edges are cut by c, in the frame o + x s + y t + z d. skip: letters of faces to leave out (l r b t k f), with their edges
function block(b, o, s, t, d, x0, y0, z0, x1, y1, z1, c, skip) {
  // the corners of the sides (0 to 7), of bottom and top (8 to 15), of back and front (16 to 23), each by which end of x, y and z it is at
  for (let g = 0; g < 3; g++) for (let q = 0; q < 8; q++) { const x = q & 4 ? g ? x1 - c : x1 : g ? x0 + c : x0, y = q & 2 ? g !== 1 ? y1 - c : y1 : g !== 1 ? y0 + c : y0, z = q & 1 ? g < 2 ? z1 - c : z1 : g < 2 ? z0 + c : z0, p = BOX[g * 8 + q]; for (let e = 0; e < 3; e++) p[e] = o[e] + s[e] * x + t[e] * y + d[e] * z; }
  const px = (i, j, k) => BOX[i * 4 + j * 2 + k], py = (i, j, k) => BOX[8 + i * 4 + j * 2 + k], pz = (i, j, k) => BOX[16 + i * 4 + j * 2 + k], N = (x, y, z) => { const u = s[0] * x + t[0] * y + d[0] * z, v = s[1] * x + t[1] * y + d[1] * z, w = s[2] * x + t[2] * y + d[2] * z, l = sqrt(u * u + v * v + w * w) || 1; DIR[0] = u / l; DIR[1] = v / l; DIR[2] = w / l; return DIR; };
  const no = skip ? (skip.includes('l') ? 1 : 0) | (skip.includes('r') ? 2 : 0) | (skip.includes('b') ? 4 : 0) | (skip.includes('t') ? 8 : 0) | (skip.includes('k') ? 16 : 0) | (skip.includes('f') ? 32 : 0) : 0, nx = i => no >> i & 1, ny = i => no >> 2 + i & 1, nz = i => no >> 4 + i & 1, S = i => i ? 1 : -1;
  for (let i = 0; i < 2; i++) { if (!nx(i)) four(b, px(i, 0, 0), px(i, 1, 0), px(i, 1, 1), px(i, 0, 1), N(S(i), 0, 0), true); if (!ny(i)) four(b, py(0, i, 0), py(1, i, 0), py(1, i, 1), py(0, i, 1), N(0, S(i), 0), true); if (!nz(i)) four(b, pz(0, 0, i), pz(1, 0, i), pz(1, 1, i), pz(0, 1, i), N(0, 0, S(i)), true); }
  if (c <= 0) return b;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    if (!nx(i) && !nz(j)) four(b, px(i, 0, j), px(i, 1, j), pz(i, 1, j), pz(i, 0, j), N(S(i), 0, S(j)));
    if (!nx(i) && !ny(j)) four(b, px(i, j, 0), px(i, j, 1), py(i, j, 1), py(i, j, 0), N(S(i), S(j), 0));
    if (!ny(i) && !nz(j)) four(b, py(0, i, j), py(1, i, j), pz(1, i, j), pz(0, i, j), N(0, S(i), S(j)));
    for (let k = 0; k < 2; k++) if (!nx(i) && !ny(j) && !nz(k)) three(b, px(i, j, k), py(i, j, k), pz(i, j, k), N(S(i), S(j), S(k)));
  }
  return b;
}
// a box with cut edges, by its corners
const HERE = [0, 0, 0], EAST = [1, 0, 0], UPWARD = [0, 1, 0], SOUTH = [0, 0, 1];
export const slab = (b, x0, y0, z0, x1, y1, z1, c = .012, skip = '') => block(b, HERE, EAST, UPWARD, SOUTH, x0, y0, z0, x1, y1, z1, min(c, (x1 - x0) * .4, (y1 - y0) * .4, (z1 - z0) * .4), skip);
// the same standing on y with its middle at x, z
export const post = (b, x, y, z, w, h, d = w, c = .012, skip = '') => slab(b, x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, c, skip);
// a beam from one point to another, w wide and h high; roll turns it about its own length
export function beam(b, p, q, w, h = w, c = .01, skip = '', roll = 0) {
  const d = unit(sub(q, p)), up = abs(d[1]) > .97 ? [1, 0, 0] : [0, 1, 0]; let s = unit(cross(up, d)), t = cross(d, s); if (roll) { const e = cos(roll), f = sin(roll), a = s; s = a.map((v, i) => v * e + t[i] * f); t = t.map((v, i) => v * e - a[i] * f); }
  return block(b, p, s, t, d, -w / 2, -h / 2, 0, w / 2, h / 2, sqrt(dot(sub(q, p), sub(q, p))), min(c, w * .4, h * .4), skip);
}
// any smooth surface: f(u, v) gives points for u and v from 0 to 1, nu x nv pieces. It looks to where v goes when turned left out of u; flip: to the other side. sharp: rows of v at which it has an edge
export function surf(b, f, nu, nv, { flip = false, sharp = [], uv = 1 } = {}) {
  const e = 1e-3, V = [], sc = scans(b); let at = (u, v) => [u * uv, v * uv];
  if (sc) { const L = g => { let l = 0, a = g(0); const y = a[1]; for (let i = 1; i <= 6; i++) { const c = g(i / 6), d = sub(c, a); l += sqrt(dot(d, d)); a = c; } return [l / b.q.m, a[1] - y]; }, [lu, yu] = L(t => f(t, .5)), [lv, yv] = L(t => f(.5, t)), z = b.n * .618 % 1; at = abs(yv) > abs(yu) ? (u, v) => [u * lu + z, (yv < 0 ? -v : v) * lv] : (u, v) => [v * lv + z, (yu < 0 ? -u : u) * lu]; }
  for (let j = 0; j <= nv; j++) { V.push([j / nv, 0]); if (sharp.includes(j)) V.splice(-1, 1, [j / nv, -1], [j / nv, 1]); }
  const row = nu + 1, o = b.n; for (const [v, side] of V) for (let i = 0; i <= nu; i++) { const u = i / nu, p = f(u, v), a = f(max(0, u - e), v), c = f(min(1, u + e), v), g = f(u, side > 0 ? v : max(0, v - e)), h = f(u, side < 0 ? v : min(1, v + e)); let n = cross(sub(c, a), sub(h, g)); if (dot(n, n) < 1e-16) { const w = v < .5 ? .02 : -.02; n = cross(sub(f(min(1, u + e), v + w), f(max(0, u - e), v + w)), sub(f(u, v + max(w, 0)), f(u, v + min(w, 0)))); } n = unit(n); if (flip) n = n.map(q => -q); b.on = sc; b.v(p, n, ...at(u, v)); } b.on = false;
  for (let j = 0; j < V.length - 1; j++) { if (V[j][1] < 0) continue; for (let i = 0; i < nu; i++) { const a = o + j * row + i, c = a + row; flip ? b.I.push(a, c, a + 1, a + 1, c, c + 1) : b.I.push(a, a + 1, c, a + 1, c + 1, c); } }
  return b;
}
// a round thing about the upright through x, z: profile [[radius, height] ...] from below upwards. A point given twice is an edge. a0, a1: only a part of the round
export function turn(b, pr, n = 16, x = 0, z = 0, a0 = 0, a1 = TAU, inner = false) {
  const m = pr.length, o = b.n, nr = pr.map((p, j) => { let a = pr[max(0, j - 1)], c = pr[min(m - 1, j + 1)]; const same = q => q[0] === p[0] && q[1] === p[1]; if (j && same(pr[j - 1])) a = p; else if (j < m - 1 && same(pr[j + 1])) c = p; const q = unit([c[1] - a[1], a[0] - c[0], 0]); return inner ? [-q[0], -q[1]] : q; });
  const sc = b.on = scans(b), ro = sc && b.roll(max(...pr.map(p => p[0]))); let l = 0;
  for (let j = 0; j < m; j++) { if (j) { const h = sub([...pr[j], 0], [...pr[j - 1], 0]); l += sqrt(dot(h, h)); } for (let k = 0; k <= n; k++) { const g = a0 + (a1 - a0) * k / n, c = cos(g), s = sin(g), u = sc && ro(g / TAU, l); b.corner(x + pr[j][0] * c, pr[j][1], z + pr[j][0] * s, nr[j][0] * c, nr[j][1], nr[j][0] * s, u ? u[0] : k / n, u ? u[1] : j / (m - 1)); } } b.on = false;
  for (let j = 0; j < m - 1; j++) { if (pr[j][0] === pr[j + 1][0] && pr[j][1] === pr[j + 1][1]) continue; for (let k = 0; k < n; k++) { const a = o + j * (n + 1) + k, c = a + n + 1; inner ? b.I.push(a, a + 1, c, a + 1, c + 1, c) : b.I.push(a, c, a + 1, a + 1, c, c + 1); } }
  return b;
}
// a pipe, rope or rail through points; r may be a list. n: corners round it
export function tube(b, p, r, n = 6, closed = false, cap = true) {
  const m = p.length, o = b.n, R = i => r.length ? r[i] : r; let s = null; const T = p.map((q, i) => unit(sub(closed ? p[(i + 1) % m] : p[min(m - 1, i + 1)], closed ? p[(i + m - 1) % m] : p[max(0, i - 1)]))), S = [];
  for (let i = 0; i < m; i++) { const d = T[i]; if (!s) s = unit(cross(abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], d)); else { const k = dot(s, d); s = unit(s.map((v, j) => v - d[j] * k)); } S.push(s); }
  const last = closed ? m : m - 1, sc = b.on = scans(b), ro = sc && b.roll(max(R(0), R(m >> 1))); let l = 0; for (let i = 0; i <= last; i++) { const q = p[i % m], a = S[i % m], c = cross(T[i % m], a); if (i && sc) { const h = sub(q, p[i - 1]); l += sqrt(dot(h, h)); } for (let k = 0; k <= n; k++) { const g = k / n * TAU, e = cos(g), f = sin(g), x = a[0] * e + c[0] * f, y = a[1] * e + c[1] * f, z = a[2] * e + c[2] * f, w = R(i % m), u = sc && ro(k / n, l); b.corner(q[0] + x * w, q[1] + y * w, q[2] + z * w, x, y, z, u ? u[0] : k / n, u ? u[1] : i * .3); } } b.on = false;
  for (let i = 0; i < last; i++) for (let k = 0; k < n; k++) { const a = o + i * (n + 1) + k, c = a + n + 1; b.I.push(a, a + 1, c, a + 1, c + 1, c); }
  if (cap && !closed) for (const [i, g] of [[0, -1], [m - 1, 1]]) { if (R(i) < .015) continue; const e = T[i].map(v => v * g), c = b.v(p[i], e), f = b.n; for (let k = 0; k <= n; k++) { const h = k / n * TAU, a = S[i], t = cross(T[i], a); b.v([0, 1, 2].map(j => p[i][j] + (a[j] * cos(h) + t[j] * sin(h)) * R(i)), e); } for (let k = 0; k < n; k++) g > 0 ? b.I.push(c, f + k, f + k + 1) : b.I.push(c, f + k + 1, f + k); }
  return b;
}
// points of a rope that hangs between two points
export const hang = (p, q, sag, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - sag * 4 * t * (1 - t), p[2] + (q[2] - p[2]) * t]; });
export const ring = (r, y, n, x = 0, z = 0, a0 = 0, a1 = TAU) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (a1 - a0 === TAU ? n : n - 1); return [x + cos(a) * r, y, z + sin(a) * r]; });
// a ball; sy flattens it
export const ball = (b, x, y, z, r, n = 10, sy = 1) => { const k = max(4, n >> 1); return turn(b, Array.from({ length: k + 1 }, (_, i) => { const a = -PI / 2 + PI * i / k; return [max(0, r * cos(a)), y + r * sin(a) * sy]; }), n, x, z); };
// heads of bolts and rivets: small caps on a surface that looks along d
export function rivets(b, pts, r, d, n = 5) { const up = abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], s = unit(cross(up, d)), t = cross(d, s); for (const p of pts) { const c = b.v(p.map((v, i) => v + d[i] * r * .6), d), o = b.n; for (let k = 0; k <= n; k++) { const g = k / n * TAU, v = [0, 1, 2].map(i => s[i] * cos(g) + t[i] * sin(g)); b.v(p.map((q, i) => q + v[i] * r), unit(v.map((q, i) => q + d[i] * .7))); } for (let k = 0; k < n; k++) b.I.push(c, o + k, o + k + 1); } return b; }
// a chain that hangs through points, every link w wide
export function chain(b, p, w, n = 6) { let run = 0; const L = w * 1.35; for (let i = 0, k = 0; i < p.length - 1; i++) { const a = p[i], c = p[i + 1], l = sqrt(dot(sub(c, a), sub(c, a))), d = unit(sub(c, a)); while (run < l) { const m = a.map((v, j) => v + d[j] * run), up = abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], s0 = unit(cross(up, d)), s = k++ & 1 ? s0 : cross(d, s0), R = Array.from({ length: n * 2 }, (_, q) => { const g = q / (n * 2) * TAU; return m.map((v, j) => v + d[j] * cos(g) * w * .82 + s[j] * sin(g) * w * .48); }); tube(b, R, w * .15, 5, true); run += L; } run -= l; } return b; }

// a small light bulb on a surface that looks along d
export function bulb(b, p, r, d) { const up = abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], s = unit(cross(up, d)), t = cross(d, s), q = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([i, j]) => p.map((v, k) => v + (s[k] * i + t[k] * j) * r)), m = p.map((v, k) => v + d[k] * r * 1.5); for (let k = 0; k < 4; k++) b.tri(q[k], q[(k + 1) % 4], m); return b; }
// four chords with laced sides, from p to q, w0 wide at p and w1 at q
export function girder(b, p, q, w0, w1, bays, chord = .12, brace = .06) {
  const d = unit(sub(q, p)), s = unit(cross(abs(d[2]) > .9 ? [1, 0, 0] : [0, 0, 1], d)), t = cross(d, s), C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = (k, u) => { const w = (w0 + (w1 - w0) * u) / 2, [i, j] = C[k & 3]; return [0, 1, 2].map(n => p[n] + (q[n] - p[n]) * u + (s[n] * i + t[n] * j) * w); };
  for (let k = 0; k < 4; k++) { beam(b, at(k, 0), at(k, 1), chord, chord, chord * .12, 'kf'); for (let i = 0; i < bays; i++) { beam(b, at(k + (i & 1), i / bays), at(k + 1 - (i & 1), (i + 1) / bays), brace, brace, 0, 'kf'); beam(b, at(k, i / bays), at(k + 1, i / bays), brace, brace, 0, 'kf'); } }
  return b;
}
// a ladder between two points, w wide, its rungs along s; hoops: a cage for the back
export function ladder(b, p, q, w = .45, s = [1, 0, 0], hoops = null) { const l = sqrt(dot(sub(q, p), sub(q, p))), n = max(2, Math.round(l / .3)), o = (c, k) => c.map((v, i) => v + s[i] * w / 2 * k); for (const k of [-1, 1]) beam(b, o(p, k), o(q, k), .05, .05, .006); for (let i = 1; i < n; i++) { const c = mix(p, q, i / n); tube(b, [o(c, -1), o(c, 1)], .014, 5, false, false); }
  if (hoops) for (let y = 2.4; y < l; y += 1.1) { const c = mix(p, q, y / l); tube(b, Array.from({ length: 9 }, (_, i) => { const a = PI * i / 8; return c.map((v, k) => v - s[k] * cos(a) * .38 + hoops[k] * sin(a) * .72); }), .016, 4, false, false); } return b; }
// a floor of boards that lie along x, from corner to corner, its top at y: b gets what one sees from afar, f the single boards, none quite like the next
export function boards(b, f, x0, z0, x1, z1, y, R, w = .17, h = .05) {
  const n = Math.max(1, Math.round((z1 - z0) / w)), t = (z1 - z0) / n; if (b) slab(b, x0 + .02, y - h - .06, z0, x1 - .02, y - .014, z1, .01);
  for (let i = 0; i < n; i++) { const g = .004 + R() * .006, a = z0 + i * t + g, c = z0 + (i + 1) * t - g, k = .009, e = y - R() * .006, o = x0 - .01 - R() * .03, q = x1 + .01 + R() * .03, l = y - h; f.quad([o, e, c - k], [q, e, c - k], [q, e, a + k], [o, e, a + k], [i * .145, 0, i * .145 + .13, q - o], [0, 1, 0]); for (const [z, s, m] of [[c, 1, c - k], [a, -1, a + k]]) { const A = [o, e, m], B = [q, e, m], C = [q, e - k, z], D = [o, e - k, z]; s > 0 ? f.quad(D, C, B, A, [0, 0, 1, .1], [0, .7, .7]) : f.quad(A, B, C, D, [0, 0, 1, .1], [0, .7, -.7]); s > 0 ? f.quad([o, l, z], [q, l, z], C, D, [0, 0, 1, .1], [0, 0, 1]) : f.quad(D, C, [q, l, z], [o, l, z], [0, 0, 1, .1], [0, 0, -1]); } f.quad([o, l, a], [o, l, c], [o, e, c - k], [o, e, a + k], [0, 0, .1, .1], [-1, 0, 0]); f.quad([q, l, c], [q, l, a], [q, e, a + k], [q, e, c - k], [0, 0, .1, .1], [1, 0, 0]); }
}
// a flag, a washing line, the edge of an awning: cloth from the line p-q hanging or flying along d; u runs from 0 at the line to 1 at the free edge, which is what makes it move (kind cloth in props.js)
export const cloth = (b, p, q, d, nu = 4, nv = 6, edge = null) => surf(b, (u, v) => { const e = edge ? edge(v) : 1; return [0, 1, 2].map(k => p[k] + (q[k] - p[k]) * v + d[k] * u * e); }, nu, nv);

// a single leaf: from p along d, w wide to either side, folded along its middle
export function leaf(b, p, d, w) { const l = sqrt(dot(d, d)), up = abs(d[1]) > l * .9 ? [1, 0, 0] : [0, 1, 0], s = unit(cross(up, d)), n = unit(cross(d, s)), m = p.map((v, i) => v + d[i] * .45 - n[i] * w * .35), t = p.map((v, i) => v + d[i]), e = k => p.map((v, i) => v + d[i] * .42 + s[i] * w * k); b.tri(p, e(1), t); b.tri(p, t, e(-1)); void m; return b; }

// ---- lines of writing (letters.js)
// room for a line h high: its letters are never wider, however many Ws there are
export const wide = (str, h) => (str.length * 6 - 1) * h / 7;
// one line of writing h high, its middle at x, y, seen from +z, z in front of the board: painted, or set in light bulbs that cover the painted line
export function write(b, str, x, y, z, h, bulbs = false) { return (bulbs ? lamps : letters)(b, str, x, y, z, h, { most: str.length > 1 ? wide(str, h) : 1e9 }); }
