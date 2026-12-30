// The joiner's bench for everything that is built by hand in New Meridian's sea: boards with broken edges, pipes and ropes that bend, turned posts, hulls, cloth, letters.
// All of it draws into a prefab builder (PB, prefabs.js) with the pen that is set there. Metres, y is up.
import { M } from '../prefabs.js';
import { sin, cos } from '../../core/exact.js';
import { letters } from './letters.js';
const { sqrt, abs, max, min, PI } = Math;
export const TAU = PI * 2;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => { const l = sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// with a scanned pen (b.scan) every corner is told how the picture lies, in pictures: what is round is wrapped, what is bent is laid out flat
const scans = b => b.k[3] >= M.scan;
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// a flat piece with four or three corners that looks along n, whichever way round they are given
function face(b, p, n, rim = false) { if (dot(cross(sub(p[1], p[0]), sub(p[2], p[0])), n) < 0) p = [...p].reverse(); if (p.length < 4) return b.tri(...p, n); const l = q => sqrt(dot(q, q)); return b.quad(...p, [0, 0, l(sub(p[1], p[0])), l(sub(p[3], p[0]))], n, rim); }
// a box whose edges are cut by c, in the frame o + x s + y t + z d. skip: letters of faces to leave out (l r b t k f), with their edges
function block(b, o, s, t, d, x0, y0, z0, x1, y1, z1, c, skip) {
  const P = (x, y, z) => [o[0] + s[0] * x + t[0] * y + d[0] * z, o[1] + s[1] * x + t[1] * y + d[1] * z, o[2] + s[2] * x + t[2] * y + d[2] * z], N = (x, y, z) => unit([s[0] * x + t[0] * y + d[0] * z, s[1] * x + t[1] * y + d[1] * z, s[2] * x + t[2] * y + d[2] * z]);
  const X = [x0, x1], Y = [y0, y1], Z = [z0, z1], A = [x0 + c, x1 - c], B = [y0 + c, y1 - c], C = [z0 + c, z1 - c], S = [-1, 1], no = k => skip.includes(k);
  const px = (i, j, k) => P(X[i], B[j], C[k]), py = (i, j, k) => P(A[i], Y[j], C[k]), pz = (i, j, k) => P(A[i], B[j], Z[k]), nx = [no('l'), no('r')], ny = [no('b'), no('t')], nz = [no('k'), no('f')];
  for (const i of [0, 1]) { if (!nx[i]) face(b, [px(i, 0, 0), px(i, 1, 0), px(i, 1, 1), px(i, 0, 1)], N(S[i], 0, 0), true); if (!ny[i]) face(b, [py(0, i, 0), py(1, i, 0), py(1, i, 1), py(0, i, 1)], N(0, S[i], 0), true); if (!nz[i]) face(b, [pz(0, 0, i), pz(1, 0, i), pz(1, 1, i), pz(0, 1, i)], N(0, 0, S[i]), true); }
  if (c <= 0) return b;
  for (const i of [0, 1]) for (const j of [0, 1]) {
    if (!nx[i] && !nz[j]) face(b, [px(i, 0, j), px(i, 1, j), pz(i, 1, j), pz(i, 0, j)], N(S[i], 0, S[j]));
    if (!nx[i] && !ny[j]) face(b, [px(i, j, 0), px(i, j, 1), py(i, j, 1), py(i, j, 0)], N(S[i], S[j], 0));
    if (!ny[i] && !nz[j]) face(b, [py(0, i, j), py(1, i, j), pz(1, i, j), pz(0, i, j)], N(0, S[i], S[j]));
    for (const k of [0, 1]) if (!nx[i] && !ny[j] && !nz[k]) face(b, [px(i, j, k), py(i, j, k), pz(i, j, k)], N(S[i], S[j], S[k]));
  }
  return b;
}
// a box with cut edges, by its corners
export const slab = (b, x0, y0, z0, x1, y1, z1, c = .012, skip = '') => block(b, [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], x0, y0, z0, x1, y1, z1, min(c, (x1 - x0) * .4, (y1 - y0) * .4, (z1 - z0) * .4), skip);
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
  for (let j = 0; j < m; j++) { if (j) { const h = sub([...pr[j], 0], [...pr[j - 1], 0]); l += sqrt(dot(h, h)); } for (let k = 0; k <= n; k++) { const g = a0 + (a1 - a0) * k / n, c = cos(g), s = sin(g); b.v([x + pr[j][0] * c, pr[j][1], z + pr[j][0] * s], [nr[j][0] * c, nr[j][1], nr[j][0] * s], ...sc ? ro(g / TAU, l) : [k / n, j / (m - 1)]); } } b.on = false;
  for (let j = 0; j < m - 1; j++) { if (pr[j][0] === pr[j + 1][0] && pr[j][1] === pr[j + 1][1]) continue; for (let k = 0; k < n; k++) { const a = o + j * (n + 1) + k, c = a + n + 1; inner ? b.I.push(a, a + 1, c, a + 1, c + 1, c) : b.I.push(a, c, a + 1, a + 1, c, c + 1); } }
  return b;
}
// a pipe, rope or rail through points; r may be a list. n: corners round it
export function tube(b, p, r, n = 6, closed = false, cap = true) {
  const m = p.length, o = b.n, R = i => r.length ? r[i] : r; let s = null; const T = p.map((q, i) => unit(sub(closed ? p[(i + 1) % m] : p[min(m - 1, i + 1)], closed ? p[(i + m - 1) % m] : p[max(0, i - 1)]))), S = [];
  for (let i = 0; i < m; i++) { const d = T[i]; if (!s) s = unit(cross(abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], d)); else { const k = dot(s, d); s = unit(s.map((v, j) => v - d[j] * k)); } S.push(s); }
  const last = closed ? m : m - 1, sc = b.on = scans(b), ro = sc && b.roll(max(R(0), R(m >> 1))); let l = 0; for (let i = 0; i <= last; i++) { const q = p[i % m], a = S[i % m], c = cross(T[i % m], a); if (i && sc) { const h = sub(q, p[i - 1]); l += sqrt(dot(h, h)); } for (let k = 0; k <= n; k++) { const g = k / n * TAU, e = cos(g), f = sin(g), v = [a[0] * e + c[0] * f, a[1] * e + c[1] * f, a[2] * e + c[2] * f], w = R(i % m); b.v([q[0] + v[0] * w, q[1] + v[1] * w, q[2] + v[2] * w], v, ...sc ? ro(k / n, l) : [k / n, i * .3]); } } b.on = false;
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

// ---- letters made of light bulbs: a grid of 5 x 7, each row one digit of base 32
const FONT = { A: 'ehhvhhh', B: 'uhhuhhu', C: 'ehggghe', D: 'uhhhhhu', E: 'vgguggv', F: 'vgguggg', G: 'ehgnhhe', H: 'hhhvhhh', I: 'e44444e', J: '72222ic', K: 'hikokih', L: 'ggggggv', M: 'hrllhhh', N: 'hhpljhh', O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhukih', S: 'fgge11u', T: 'v444444', U: 'hhhhhhe', V: 'hhhhha4', W: 'hhhllla', X: 'hha4ahh', Y: 'hha4444', Z: 'v1248gv',
  0: 'ehjlphe', 1: '4c4444e', 2: 'eh1248v', 3: 'v2421he', 4: '26aiv22', 5: 'vgu11he', 6: '68guhhe', 7: 'v124888', 8: 'ehhehhe', 9: 'ehhf12c', '.': '00000cc', ',': '0000c48', '!': '4444404', '?': 'eh12404', "'": '4480000', '-': '000v000', '&': '8kk8lid', ':': '0cc0cc0', '/': '0124880' };
// how wide such a line gets; painted lines (letters.js) are never wider
export const wide = (str, h) => (str.length * 6 - 1) * h / 7;
// one line of writing h high, its middle at x, y, seen from +z, z in front of the board: painted, or with a light bulb for every dot
export function write(b, str, x, y, z, h, bulbs = false) {
  if (!bulbs) return letters(b, str, x, y, z, h, { most: str.length > 1 ? wide(str, h) : 1e9 });
  const s = h / 7, x0 = x - wide(str, h) / 2, y0 = y + h / 2;
  [...str.toUpperCase()].forEach((ch, i) => { const g = FONT[ch]; if (!g) return; for (let r = 0; r < 7; r++) { const row = parseInt(g[r], 32); for (let c = 0; c < 5; c++) { if (!(row >> (4 - c) & 1)) continue;
    const X = x0 + (i * 6 + c) * s, Y = y0 - r * s, m = [X + s / 2, Y - s / 2, z + s * .62], q = [[X + s * .12, Y - s * .88, z], [X + s * .88, Y - s * .88, z], [X + s * .88, Y - s * .12, z], [X + s * .12, Y - s * .12, z]]; for (let k = 0; k < 4; k++) b.tri(q[k], q[(k + 1) % 4], m); } } });
  return b;
}
