// Fine work for the places of Valdorne: blocks with edges that catch the light, single boards, logs, shingles, stones, snow and rope.
// No two pieces are quite alike: R is always a row of random numbers of the caller's own (rng(seed)).
import { sin, cos, hypot } from '../../core/exact.js';
import { clamp, lerp, smooth } from '../../core/util.js';
import { TAU, add, sub, mul, mix, cross, nrm } from './valdorne_shapes.js';

// ---- numbers and colours
const wave = (x, y, z) => { const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
// soft noise in space, 0..1
export function noise(x, y, z) {
  const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), f = v => v * v * (3 - 2 * v), u = f(x - a), v = f(y - b), w = f(z - c);
  const e = (i, j) => lerp(lerp(wave(a, b + i, c + j), wave(a + 1, b + i, c + j), u), 0, 0);
  return lerp(lerp(e(0, 0), e(1, 0), v), lerp(e(0, 1), e(1, 1), v), w);
}
export const rough = (x, y, z) => noise(x, y, z) * .55 + noise(x * 2.1 + 5, y * 2.1, z * 2.1) * .28 + noise(x * 4.3, y * 4.3 + 9, z * 4.3) * .17;
// a colour a little lighter or darker, a little warmer or colder: k is how much
export function vary(hex, R, k = .12) {
  const l = 1 + (R() - .5) * 2 * k, w = (R() - .5) * k * .5, c = (v, m) => clamp(Math.round(v * l * m), 0, 255);
  return c(hex >> 16 & 255, 1 + w) << 16 | c(hex >> 8 & 255, 1) << 8 | c(hex & 255, 1 - w);
}
export const blend = (a, b, t) => [16, 8, 0].reduce((s, k) => s | Math.round(lerp(a >> k & 255, b >> k & 255, t)) << k, 0);

// ---- a block with rounded edges. o: its middle, X Y Z: from there to the middle of three of its sides, e: how much is taken off the edges.
// skip: sides nobody sees, a small letter for the side against its arrow, a capital for the side it points to ('y' is the underside of an upright block)
const SIDES = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];
export function block(b, o, X, Y, Z, e = .015, skip = '') {
  if (cross(X, Y)[0] * Z[0] + cross(X, Y)[1] * Z[1] + cross(X, Y)[2] * Z[2] < 0) { Z = mul(Z, -1); skip = skip.replace(/z/gi, c => c === 'z' ? 'Z' : 'z'); }
  const A = [X, Y, Z], L = A.map(v => hypot(...v)), N = A.map((v, i) => mul(v, 1 / (L[i] || 1))), k = Math.min(e, L[0] * .45, L[1] * .45, L[2] * .45), I = {};
  const long = L[0] >= L[1] && L[0] >= L[2] ? 0 : L[1] >= L[2] ? 1 : 2, off = (f, t) => skip.includes('xyz'[f][t > 0 ? 'toUpperCase' : 'toLowerCase']());
  // the corner s as the side f sees it; every side has its four corners once, and the rounded edges borrow them
  const at = (f, s) => I[f + ',' + s] ??= (() => {
    let p = o; for (let i = 0; i < 3; i++) p = add(p, mul(N[i], s[i] * (L[i] - (i === f || off(i, s[i]) ? 0 : k))));
    const [g, h] = [(f + 1) % 3, (f + 2) % 3], v = g === long || h !== long && L[g] > L[h] ? g : h, u = v === g ? h : g;
    return b.v(p, mul(N[f], s[f]), s[u] * L[u] + L[u], s[v] * L[v] + L[v]);
  })();
  const quad = (a, c, d, f, flip) => flip ? b.I.push(a, d, c, a, f, d) : b.I.push(a, c, d, a, d, f), S = (f, t, g, u, h, w) => { const s = [0, 0, 0]; s[f] = t; s[g] = u; s[h] = w; return s; };
  for (const [f, t] of SIDES) if (!off(f, t)) { const g = (f + 1) % 3, h = (f + 2) % 3, c = (u, w) => at(f, S(f, t, g, u, h, w)); quad(c(-1, -1), c(1, -1), c(1, 1), c(-1, 1), t < 0); }
  if (k > .0005) for (let f = 0; f < 3; f++) for (const t of [1, -1]) for (const u of [1, -1]) {
    const g = (f + 1) % 3, h = (f + 2) % 3; if (off(f, t) || off(g, u)) continue;
    quad(at(f, S(f, t, g, u, h, -1)), at(f, S(f, t, g, u, h, 1)), at(g, S(f, t, g, u, h, 1)), at(g, S(f, t, g, u, h, -1)), t * u > 0);
    if (f === 0) for (const w of [1, -1]) if (!off(2, w)) { const s = [t, u, w]; t * u * w > 0 ? b.I.push(at(0, s), at(1, s), at(2, s)) : b.I.push(at(0, s), at(2, s), at(1, s)); }
  }
  return b;
}
// the same along the axes, from corner to corner
export const bev = (b, x0, y0, z0, x1, y1, z1, e = .015, skip = '') => block(b, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, (z1 - z0) / 2], e, skip);
// a beam or a board from p to q: w wide, h high. up: which way its height goes, turn: rolled about its own length
export function beam(b, p, q, w, h = w, e = .012, { up = [0, 1, 0], turn = 0, skip = '' } = {}) {
  const d = nrm(sub(q, p)), U = Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > .97 ? [d[1] ? 1 : 0, d[1] ? 0 : 1, 0] : up; let s = nrm(cross(d, U)), t = cross(s, d);
  if (turn) { const c = cos(turn), k = sin(turn), a = add(mul(s, c), mul(t, k)); t = sub(mul(t, c), mul(s, k)); s = a; }
  return block(b, mix(p, q, .5), mul(s, w / 2), mul(t, h / 2), mul(sub(q, p), .5), e, skip);
}

// ---- a skin over a net of points f(u, v), u and v from 0 to 1; smooth all over. It looks to the side from which u runs right and v runs up.
// pen(u, v) sets the colour of a field, both: 1 draws the back as well, hole(u, v): fields that are left out
export function skin(b, n, m, f, { pen, both = 0, hole, round = 0 } = {}) {
  const P = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) P.push(f(i / n, j / m));
  const at = (i, j) => P[clamp(j, 0, m) * (n + 1) + (round ? (i + n) % n : clamp(i, 0, n))], N = [], len = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { N.push(nrm(cross(sub(at(i + 1, j), at(i - 1, j)), sub(at(i, j + 1), at(i, j - 1))))); len.push(i ? len[len.length - 1] + hypot(...sub(P[j * (n + 1) + i], P[j * (n + 1) + i - 1])) : 0); }
  const up = [0]; for (let j = 1; j <= m; j++) up.push(up[j - 1] + hypot(...sub(at(n >> 1, j), at(n >> 1, j - 1))));
  for (const s of both ? [1, -1] : [1]) {
    if (!pen) { const o = b.n; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const k = j * (n + 1) + i; b.v(P[k], s > 0 ? N[k] : mul(N[k], -1), len[k], up[j]); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if (!hole?.((i + .5) / n, (j + .5) / m)) { const a = o + j * (n + 1) + i, c = a + n + 1; s > 0 ? b.I.push(a, a + 1, c + 1, a, c + 1, c) : b.I.push(a, c + 1, a + 1, a, c, c + 1); } continue; }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const u = (i + .5) / n, v = (j + .5) / m; if (hole?.(u, v)) continue; pen(u, v, i, j); const q = [j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i], o = b.n; for (const k of q) b.v(P[k], s > 0 ? N[k] : mul(N[k], -1), len[k], up[k / (n + 1) | 0]); s > 0 ? b.I.push(o, o + 1, o + 2, o, o + 2, o + 3) : b.I.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  }
  return b;
}

// ---- wood
// boards side by side: from o along U (their length) and V (across all of them), both as arrows; w: how wide one is, t: how thick, they lie with their face to N
export function boards(b, o, U, V, w, t, R, { pen, gap = .008, e = .008, ends = .02, back = false, wob = .003 } = {}) {
  const lv = hypot(...V), n = Math.max(1, Math.round(lv / w)), d = mul(V, 1 / n), N = nrm(cross(U, V)), un = nrm(U), vn = nrm(V), W = lv / n;
  for (let i = 0; i < n; i++) {
    pen?.(b, i); const a = R() * ends, c = R() * ends, l = hypot(...U) + a + c, m = add(add(add(o, mul(d, i + .5)), mul(U, .5)), add(mul(un, (c - a) / 2), mul(N, -t / 2 + (R() - .5) * 2 * wob)));
    const k = (R() - .5) * wob * 3, v = nrm(add(vn, mul(N, k))); block(b, m, mul(un, l / 2), mul(v, W / 2 - gap / 2), mul(nrm(cross(un, v)), t / 2), e, back ? '' : 'z');
  }
  return b;
}
// a round log from p to q, a little crooked, with a pale cut at both ends. pen: its skin, cut: its ends
export function log(b, p, q, r, R, { n = 9, m = 3, pen, cut, wob = .035, caps = 3 } = {}) {
  const d = sub(q, p), a = nrm(d), s = nrm(cross(a, Math.abs(a[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), w = cross(s, a), k = Array.from({ length: n }, () => 1 + (R() - .5) * wob * 2), bend = (R() - .5) * r * .5, tw = R() * TAU;
  const row = (t, f) => { const c = add(add(p, mul(d, t)), mul(s, bend * sin(t * Math.PI))), g = 1 + (R() - .5) * wob; return Array.from({ length: n }, (_, i) => { const x = i / n * TAU + tw, l = r * f * g * k[i]; return add(c, add(mul(s, cos(x) * l), mul(w, sin(x) * l))); }); };
  const L = hypot(...d), c = Math.min(.02, r * .2) / L, rows = [row(0, .9), row(c, 1), ...Array.from({ length: m - 1 }, (_, i) => row((i + 1) / m, 1)), row(1 - c, 1), row(1, .9)], M = rows.length;
  pen?.(b); const o = b.n; for (let j = 0; j < M; j++) for (let i = 0; i <= n; i++) { const g = rows[j], e = i % n, x = sub(g[e], mul(g.reduce(add, [0, 0, 0]), 1 / n)); b.v(g[e], nrm(add(x, mul(a, j === 0 ? -r : j === M - 1 ? r : 0))), i / n * TAU * r, j / M * L); }
  for (let j = 0; j < M - 1; j++) for (let i = 0; i < n; i++) { const g = o + j * (n + 1) + i, h = g + n + 1; b.I.push(g, h, g + 1, g + 1, h, h + 1); }
  cut?.(b); for (const [bit, g, f] of [[1, rows[0], -1], [2, rows[M - 1], 1]]) if (caps & bit) { const N = mul(a, f), c0 = b.v(mul(g.reduce(add, [0, 0, 0]), 1 / n), N, 0, 0); for (let i = 0; i <= n; i++) { const x = i / n * TAU; b.v(g[i % n], N, cos(x) * r, sin(x) * r); if (i) f > 0 ? b.I.push(c0, c0 + i + 1, c0 + i) : b.I.push(c0, c0 + i, c0 + i + 1); } }
  return b;
}
// split shingles on a slope: o the lower left corner seen from outside, U along the eaves, V up to the ridge. Row over row, every piece hangs a little differently
export function shingles(b, o, U, V, R, { pen, row = .24, w = .34, t = .028, lift = .03 } = {}) {
  const lu = hypot(...U), lv = hypot(...V), un = nrm(U), vn = nrm(V), N = nrm(cross(U, V)), m = Math.round(lv / row), h = lv / m, P = (u, v, y) => add(o, add(mul(un, u), add(mul(vn, v), mul(N, y))));
  for (let j = 0; j < m; j++) for (let u = -R() * w * .5; u < lu - .01;) {
    const a = Math.max(0, u), c = Math.min(lu, u + w * (.6 + R() * .8)); u += w * (.6 + R() * .8); if (c - a < .04) { u = c; continue; } u = c;
    const v0 = j * h - R() * .05 - .02, v1 = Math.min(lv, (j + 1) * h + .05), y = lift + R() * .014, k = (R() - .5) * .012, g = .006; pen?.(b, j);
    b.quad(P(a + g, v0, y + t + k), P(c - g, v0 - (R() - .5) * .02, y + t - k), P(c - g, v1, t * .6), P(a + g, v1, t * .6), [a, v0, c, v1]); b.quad(P(a + g, v0, y + k - t * .4), P(c - g, v0, y - k - t * .4), P(c - g, v0, y + t - k), P(a + g, v0, y + t + k), [a, 0, c, t]);
  }
  return b;
}

// ---- stone
// a broken stone: a ball that some flat cuts have been taken off. r: [half width, half height, half depth].
// cap: draws only what lies on its head instead, from this share of its height on, deep metres thick (snow on the same stone: the same row R)
export function stone(b, p, r, R, { n = 10, m = 6, cuts = 9, turn = R() * TAU, rag = .16, cap = 0, deep = .18 } = {}) {
  const C = Array.from({ length: cuts }, () => { const z = R() * 2 - 1, a = R() * TAU, q = Math.sqrt(1 - z * z); return [cos(a) * q, z, sin(a) * q, .62 + R() * .28]; }), s0 = R() * 90, c = cos(turn), s = sin(turn);
  return skin(b, n, m, (u, v) => {
    const a = -u * TAU, e = (v - .5) * Math.PI * .992, d = [cos(a) * cos(e), sin(e), sin(a) * cos(e)]; let l = 1; for (const k of C) { const q = d[0] * k[0] + d[1] * k[1] + d[2] * k[2]; if (q * l > k[3]) l = k[3] / q; }
    l *= 1 + (rough(d[0] * 1.7 + s0, d[1] * 1.7, d[2] * 1.7) - .5) * rag * 2; const x = d[0] * l * r[0], z = d[2] * l * r[2], w = cap ? lerp(-.06, deep, smooth(cap, cap + .22, v)) : 0; return [p[0] + x * c + z * s, p[1] + d[1] * l * r[1] + w, p[2] - x * s + z * c];
  }, { round: 1, hole: cap ? (u, v) => v < cap : undefined });
}
// a wall laid of single stones without mortar along a line of points [x, y, z] (their foot): h high, t thick; the topmost course is uneven
export function drywall(b, pts, h, t, R, { pen, w = .42, c = .17, e = .03 } = {}) {
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1], L = hypot(q[0] - p[0], q[2] - p[2]), d = [(q[0] - p[0]) / L, 0, (q[2] - p[2]) / L], s = [d[2], 0, -d[0]], n = Math.max(1, Math.round(h / c));
    for (let j = 0; j < n; j++) for (let u = (j & 1 ? -.5 : 0) * w * R(); u < L - .06;) {
      const l = w * (.55 + R() * .95), a = Math.max(0, u), z = Math.min(L, u + l); u = z; if (z - a < .1 || j === n - 1 && R() < .22) continue; pen?.(b, j);
      const k = lerp(1, .82, j / n), y = lerp(p[1], q[1], (a + z) / 2 / L) + (j + .5) * h / n, T = t * k * (.92 + R() * .16), g = (R() - .5) * .05, o = [p[0] + d[0] * (a + z) / 2, y, p[2] + d[2] * (a + z) / 2], D = nrm(add(d, [0, g, 0]));
      block(b, add(o, mul(s, (R() - .5) * .04)), mul(D, (z - a) / 2 - .008), mul(nrm(cross(D, s)), h / n / 2 * (.9 + R() * .12) * -1), mul(nrm(add(s, mul(d, (R() - .5) * .1))), T / 2), e, j ? '' : 'y');
    }
  }
  return b;
}
// a floor of slabs of every shape inside a round (r) or whatever inside(x, z) allows; y: its height. Between them one sees what lies below
export function slabs(b, x0, z0, x1, z1, y, R, { pen, size = .95, t = .05, inside = () => true, joint = .035 } = {}) {
  const nx = Math.round((x1 - x0) / size), nz = Math.round((z1 - z0) / size), P = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) P.push([x0 + (i + (R() - .5) * .62 + (j & 1) * .3) * size, z0 + (j + (R() - .5) * .62) * size]);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * (nx + 1) + i, q = [P[k], P[k + 1], P[k + nx + 2], P[k + nx + 1]], cx = q.reduce((s, p) => s + p[0], 0) / 4, cz = q.reduce((s, p) => s + p[1], 0) / 4; if (!inside(cx, cz)) continue;
    // every corner is cut, so that a slab has eight sides like a broken one
    const o = []; for (let a = 0; a < 4; a++) { const p = q[a], n = q[(a + 1) % 4], l = q[(a + 3) % 4], f = .12 + R() * .2, g = .12 + R() * .2; o.push([lerp(p[0], l[0], f), lerp(p[1], l[1], f)], [lerp(p[0], n[0], g), lerp(p[1], n[1], g)]); }
    const h = y + (R() - .5) * .022, tx = (R() - .5) * .012, tz = (R() - .5) * .012, S = 1 - joint / size * 2, E = S - .035 / size, H = (x, z) => h + (x - cx) * tx + (z - cz) * tz; pen?.(b);
    const c = b.v([cx, H(cx, cz), cz], [0, 1, 0], cx, cz), m = b.n; for (const f of [E, S]) for (const p of o) { const x = lerp(cx, p[0], f), z = lerp(cz, p[1], f), d = nrm([p[0] - cx, 0, p[1] - cz]); b.v([x, H(x, z) - (f === S ? .022 : 0), z], f === S ? nrm([d[0], .7, d[2]]) : [0, 1, 0], x, z); }
    for (const p of o) { const x = lerp(cx, p[0], S), z = lerp(cz, p[1], S), d = nrm([p[0] - cx, 0, p[1] - cz]); b.v([x, H(x, z) - t, z], d, x + z, 0); }
    for (let a = 0; a < 8; a++) { const e = (a + 1) % 8; b.I.push(c, m + e, m + a, m + a, m + e, m + 8 + e, m + a, m + 8 + e, m + 8 + a, m + 8 + a, m + 8 + e, m + 16 + e, m + 8 + a, m + 16 + e, m + 16 + a); }
  }
  return b;
}

// ---- snow, ice, rope, small things
// a cover of snow on a slope (o, U, V as with the shingles): h thick in the middle, round at its edges, a little wavy
export function snow(b, o, U, V, h, R, { pen, n = 14, m = 8, rag = .5, over = .06 } = {}) {
  const N = nrm(cross(U, V)), s = R() * 90, lu = hypot(...U), lv = hypot(...V), un = nrm(U), vn = nrm(V); pen?.(b);
  // the outermost rows come down to the roof, the next ones stand upright: a thick soft edge
  const ed = t => { const k = Math.min(t, 1 - t); return k < .0001 ? [0, 0] : [1, 1]; }, q = (t, c) => { const i = Math.round(t * c); return i === 0 ? 0 : i === c ? 1 : i === 1 ? .0005 : i === c - 1 ? .9995 : (i - 1) / (c - 2) * .96 + .02; };
  return skin(b, n, m, (u, v) => { const a = q(u, n), c = q(v, m), e = ed(a)[0] * ed(c)[0], w = (noise(a * lu * .8 + s, c * lv * .8, 3) - .5) * rag, k = Math.min(1, Math.min(a * lu, (1 - a) * lu, c * lv, (1 - c) * lv) / .12 + .55), x = a * lu + (a < .5 ? -1 : 1) * over * (Math.abs(a - .5) > .47 ? 1 : 0), y = c * lv - (c < .03 ? over + w * .1 : 0); return add(o, add(add(mul(un, x), mul(vn, y)), mul(N, e * h * k * (1 + w)))); });
}
// a rope of two strands through points, r thick
export function rope(b, pts, r, { pen, step = .16 } = {}) {
  const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + hypot(...sub(pts[i], pts[i - 1]))); const L = len[len.length - 1], n = Math.max(3, Math.min(160, Math.round(L / step))); pen?.(b);
  const at = t => { const d = t * L; let i = 1; while (i < pts.length - 1 && len[i] < d) i++; return mix(pts[i - 1], pts[i], clamp((d - len[i - 1]) / (len[i] - len[i - 1] || 1), 0, 1)); };
  for (const g of [0, Math.PI]) { const o = b.n; for (let i = 0; i <= n; i++) { const t = i / n, p = at(t), d = nrm(sub(at(Math.min(1, t + .004)), at(Math.max(0, t - .004)))), s = nrm(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), w = cross(s, d), a = i * 1.35 + g, c = add(p, add(mul(s, cos(a) * r * .5), mul(w, sin(a) * r * .5))); for (let k = 0; k <= 5; k++) { const x = k / 5 * TAU, v = add(mul(s, cos(x)), mul(w, sin(x))); b.v(add(c, mul(v, r * .62)), v, k / 5, t * L); } } for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) { const a = o + i * 6 + k; b.I.push(a, a + 6, a + 1, a + 1, a + 6, a + 7); } }
  return b;
}
// points of a rope that hangs through between p and q, deep below them in its middle
export const sag = (p, q, deep, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, c = mix(p, q, t); return [c[0], c[1] - deep * 4 * t * (1 - t), c[2]]; });
// a soft line through a few points: n pieces between each two
export function curve(p, n = 6) {
  const o = [], g = i => p[clamp(i, 0, p.length - 1)]; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, [a, c, d, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; o.push(c.map((v, j) => .5 * (2 * v + (d[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * d[j] - e[j]) * t * t + (3 * v - a[j] - 3 * d[j] + e[j]) * t * t * t))); }
  o.push(p[p.length - 1]); return o;
}
// heads of screws and rivets: at p, looking along n
export function bolt(b, p, n, r = .018) { const N = nrm(n), s = nrm(cross(N, Math.abs(N[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), t = cross(s, N), o = b.v(add(p, mul(N, r * .7)), N); for (let i = 0; i <= 6; i++) { const a = i / 6 * TAU, d = add(mul(s, cos(a)), mul(t, sin(a))); b.v(add(p, mul(d, r)), nrm(add(d, mul(N, .6)))); if (i) b.I.push(o, o + i + 1, o + i); } return b; }
// an icicle: hangs from p, l long
export function icicle(b, p, l, r, R) { const n = 6, m = 5, k = R() * 9, o = b.n; for (let j = 0; j <= m; j++) { const t = j / m, q = r * (1 - t) ** 1.2 * (1 + .22 * sin(t * 17 + k)) + .002; for (let i = 0; i <= n; i++) { const a = i / n * TAU; b.v([p[0] + cos(a) * q, p[1] - t * l, p[2] + sin(a) * q], nrm([cos(a), -.2, sin(a)]), i / n, t * l); } } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i, c = a + n + 1; b.I.push(a, a + 1, c, a + 1, c + 1, c); } return b; }
// a tuft of grass: n blades from (x, y, z), h high
export function tuft(b, x, y, z, R, { n = 12, h = .35, r = .14, col = 0x6d7a3a, dry = .3 } = {}) {
  for (let i = 0; i < n; i++) { const a = R() * TAU, d = r * Math.sqrt(R()), l = h * (.55 + R() * .6), w = .006 + R() * .006, ox = x + cos(a) * d, oz = z + sin(a) * d, bx = cos(a) * l * (.25 + R() * .4), bz = sin(a) * l * (.25 + R() * .4), t = a + 1.57 + R(), cx = cos(t) * w, cz = sin(t) * w; b.s(vary(R() < dry ? 0xb5a468 : col, R, .22), .85); const N = nrm([cos(a) * .4, 1, sin(a) * .4]), p = [ox + bx * .35, y + l * .6, oz + bz * .35]; b.quad([ox - cx, y - .02, oz - cz], [ox + cx, y - .02, oz + cz], [p[0] + cx * .8, p[1], p[2] + cz * .8], [p[0] - cx * .8, p[1], p[2] - cz * .8], [0, 0, 1, 1], N); b.tri([p[0] - cx * .8, p[1], p[2] - cz * .8], [p[0] + cx * .8, p[1], p[2] + cz * .8], [ox + bx, y + l, oz + bz], N); }
  return b;
}
// a small flower with n petals
export function flower(b, x, y, z, R, { h = .22, r = .035, col = 0xf2f0ea, eye = 0xe8b83a, n = 6 } = {}) {
  const a0 = R() * TAU, lx = (R() - .5) * .1, lz = (R() - .5) * .1, p = [x + lx, y + h, z + lz]; b.s(0x5d7a3a, .8); b.bar([x, y - .02, z], p, .006); b.s(vary(col, R, .08), .6);
  for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, c = a + TAU / n * .42, e = a - TAU / n * .42; b.quad(p, [p[0] + cos(e) * r * .7, p[1] + .012, p[2] + sin(e) * r * .7], [p[0] + cos(a) * r * 1.25, p[1] + .004, p[2] + sin(a) * r * 1.25], [p[0] + cos(c) * r * .7, p[1] + .012, p[2] + sin(c) * r * .7], [0, 0, 1, 1], [0, 1, 0]); } b.s(eye, .8); bolt(b, p, [0, 1, 0], r * .4); return b;
}
export { TAU, add, sub, mul, mix, cross, nrm, sin, cos, hypot, clamp, lerp, smooth };
