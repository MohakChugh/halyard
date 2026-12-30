// What the new places of Carillon are put together from: pens (what a thing is made of), shapes for the prefab builder, solid bodies, and large things in a fine and a plain version.
// Every maker takes b (the prefab builder) first. q: 1 = seen from close by, 0 = from far away.
import { clamp, lerp, rng } from '../../core/util.js';
import { M, PREFABS } from '../prefabs.js';
import { LOD, NOSH, RANGE } from '../props.js';
const { sin, cos, hypot, PI, abs, min, max, round, sqrt } = Math, T = PI * 2;
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// ---- pens
// moss only where it would grow: half of what is asked for
const put = (b, n, c, d, o) => { const q = { ...d, ...o }; if (q.moss) q.moss *= .5; b.scan(n, c, q); };
export const oak = (b, c = 0xa39480, o) => put(b, 'oldoak', c, { wear: .5 }, o);
export const dark = (b, c = 0x66574a, o) => put(b, 'oldoak', c, { wear: .6 }, o);
export const paint = (b, c, o) => put(b, 'planks', c, { wear: .8, rough: .55 }, o);
export const tar = (b, c = 0x3a322c, o) => put(b, 'tarred', c, { wear: .6 }, o);
export const ashlar = (b, c = 0xc2bbab, o) => put(b, 'ashlar', c, { wear: .7, moss: .25 }, o);
// the colour of such stones is in the picture: a tint only warms, cools or darkens it a little
const tone = (c, k = .5) => { const m = max(c >> 16, c >> 8 & 255, c & 255), g = 255 * (1 - k + k * m / 255) / m; return [16, 8, 0].reduce((s, i) => s | min(255, round((c >> i & 255) * g)) << i, 0); };
export const rubble = (b, c = 0xaba595, o) => put(b, 'drystone', tone(c, .3), { own: false, wear: .5, moss: .3 }, o); // a wall of field stones
export const hewn = (b, c = 0xc9c4b8, o) => put(b, 'stoneRough', c, { own: false, wear: .7, moss: .3, size: .8 }, o); // old walls of squared stones in courses, .34 m each
export const cob = (b, c = 0xa49e90, o) => put(b, 'rock', c, { own: true, wear: .4, moss: .3 }, o); // one stone by itself
export const flags = (b, c = 0xffffff, o) => put(b, 'flagstone', c, { wear: .5 }, o);
export const green = (b, c = 0xffffff, o) => put(b, 'verdigris', c, { wear: .4 }, o);
export const box = (b, c = 0xffffff, o) => put(b, 'hedge', c, { wear: 0 }, o); // clipped hedge
export const slab = (b, c = 0xa8a294, o) => put(b, 'granite', c, { wear: .6, moss: .2 }, o);
export const iron = (b, c = 0x2b2f31, o) => b.scan('paintedMetal', c, { wear: .6, rough: .5, metal: .3, ...o });
export const rust = (b, c = 0x9a6a4c, o) => b.scan('rust', c, { wear: .5, own: true, ...o });
export const slate = (b, c = 0xffffff, o) => put(b, 'slate', c, { wear: .4, moss: .35 }, o);
export const brick = (b, c = 0xffffff, o) => put(b, 'brickRed', c, { wear: .6, moss: .2 }, o);
export const plaster = (b, c = 0xd8d0bd, o) => put(b, 'stucco', c, { wear: .7, moss: .1 }, o);
export const bark = (b, c = 0xffffff, o) => put(b, 'bark', c, { wear: .3, moss: .3 }, o);
export const soil = (b, c = 0x8a7a68, o) => b.scan('dirt', c, { wear: 0, ...o });
export const cloth = (b, c) => b.s(c, .95);
export const brass = (b, c = 0xb08a45, r = .3) => b.s(c, r, .9);
export const hemp = (b, c = 0x9c8a68) => b.s(c, .95, 0, M.cable);
export const glow = (b, c = 0xffd9a0, e = .5) => b.s(c, .35, 0, M.lamp, 0, e);
// glass: dark by day, a warm room behind it by night. A light colour is a curtain with the lamp behind it
export const pane = (b, c = 0x14191c, e = .9) => b.s(c, .06, 0, M.window, 0, e);
// true glass: one sees through it. d: how much of the light it keeps back
export const glass = (b, d = .2, c = 0x9fb4b0) => b.s(c, .04, 0, 40, 0, d);
export const water = (b, c = 0x16323a) => b.s(c, .05, 0, M.window, 0, 0);

// ---- shapes
// a block given by its middle and three half sides (y = the way it looks up)
export const block = (b, o, x, y, z, skip = '') => { const p = (i, j, k) => [0, 1, 2].map(n => o[n] + x[n] * i + y[n] * j + z[n] * k), f = (k, ...c) => { if (!skip.includes(k)) b.quad(...c, undefined, null, true); };
  f('f', p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)); f('k', p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1)); f('r', p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1));
  f('l', p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1)); f('t', p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1)); f('b', p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1)); };
export const blockAt = block;
// a board that is part of something round: its corners, and the way the round thing looks at each of them
export const bent = (b, P, N) => { const i = b.N.length; b.quad(...P); N.forEach((n, k) => { for (let j = 0; j < 3; j++) b.N[i + k * 4 + j] = n[j] * 127; }); };
// a board or beam from p to q, w wide and h thick, closed at its ends; up: where its flat side looks
export const plank = (b, p, q, w, h, up = [0, 1, 0]) => { const d = sub(q, p), L = hypot(...d) || 1, z = [d[0] / L, d[1] / L, d[2] / L], x = nrm(cross(abs(z[0] * up[0] + z[1] * up[1] + z[2] * up[2]) > .98 ? [1, 0, 0] : up, z)), y = cross(z, x);
  block(b, mix(p, q, .5), x.map(v => v * w / 2), y.map(v => v * h / 2), z.map(v => v * L / 2)); };
// a floor or wall of single boards between two lines: from a..a2 to c..c2, each about w wide, not quite straight
export const boards = (b, R, a, a2, c, c2, w, h, n, gap = .012) => { const L = hypot(...sub(a2, a)), m = max(1, round(L / w)); for (let i = 0; i < m; i++) { const t0 = i / m, t1 = (i + 1) / m, e = gap / L / 2, p = mix(a, a2, (t0 + t1) / 2), q = mix(c, c2, (t0 + t1) / 2), k = (R() - .5) * .012; plank(b, add(p, n, k), add(q, n, k + (R() - .5) * .008), (t1 - t0 - e * 2) * lerp(L, hypot(...sub(c2, c)), .5), h, n); } };
// the face of one long board in n pieces from the edge P0 P1 to the edge P3 P2: the picture goes on without a break, and stains can change along it
export const run = (b, P, n, N = [0, 1, 0]) => { const q = b.lay(P, N), i0 = b.n, w = hypot(...sub(P[1], P[0])) / 2, l = hypot(...sub(P[3], P[0])) / 2; b.on = true; for (let i = 0; i <= n; i++) { const t = i / n; for (const [a, c, e] of [[0, 3, -1], [1, 2, 1]]) b.v(mix(P[a], P[c], t), N, lerp(q[a][0], q[c][0], t), lerp(q[a][1], q[c][1], t), [e, t * 2 - 1, w, l]); } b.on = false; for (let i = 0; i < n; i++) { const a = i0 + i * 2; b.I.push(a, a + 1, a + 3, a, a + 3, a + 2); } };
// a skin over nu x nv fields: f(u, v) gives the points, u to the right and v upwards as one looks at it from outside
// lie: a photographed surface goes along with the skin instead of being laid on from the sides (1: an open skin, 2: closed in u, so that the picture meets itself)
export const skin = (b, nu, nv, f, lie = 0) => { const P = [], i0 = b.n, w = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv));
  let ku = 1, kv = 1, z = 0; if (lie && b.k[3] >= M.scan) { let lu = 0, lv = 0; P.forEach((p, i) => { if (i % w < nu) lu += hypot(...sub(P[i + 1], p)); if (i + w < P.length) lv += hypot(...sub(P[i + w], p)); }); ku = lu / (nv + 1) / b.q.m; kv = lv / w / b.q.m; if (lie > 1) ku = max(1, round(ku)); z = b.luck(); b.on = true; }
  // where a whole row or column runs together in one point (the middle of a disc, the end of a loaf), the one beside it says which way is out
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { let N; for (const [k, m] of [[j, i], [j ? j - 1 : 1, i], [min(nv, j + 1), i], [j, i ? i - 1 : 1], [j, min(nu, i + 1)]]) { N = cross(sub(P[k * w + min(nu, i + 1)], P[k * w + max(0, i - 1)]), sub(P[min(nv, j + 1) * w + m], P[max(0, j - 1) * w + m])); if (hypot(...N) > 1e-12) break; } b.v(P[j * w + i], nrm(N), i / nu * ku + z, j / nv * kv + z * 1.7); } b.on = false;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = i0 + j * w + i; b.I.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); } };
// something round that is not a whole circle: profile [[r, y] ...] from angle a0 to a1 (0 = along x, towards z); inside: seen from the middle
export const round3 = (b, pr, n, a0 = 0, a1 = T, inside = false, x = 0, z = 0) => skin(b, n, pr.length - 1, (u, v) => { const [r, y] = pr[round(v * (pr.length - 1))], a = inside ? lerp(a0, a1, u) : lerp(a1, a0, u); return [x + cos(a) * r, y, z + sin(a) * r]; });
// a rope, pipe or handrail along points
export const pipe = (b, p, r, n = 6) => { for (let i = 1; i < p.length; i++) b.cyl(p[i - 1], p[i], r, r, n, (i === 1 ? 1 : 0) + (i === p.length - 1 ? 2 : 0)); };
// a smooth line through points, k steps from one to the next
export const curve = (P, k = 4) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)]; for (let j = 0; j < k; j++) { const t = j / k; o.push([0, 1, 2].map(n => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3))); } } o.push(P[P.length - 1]); return o; };
// a trunk, root, branch or bent bar along points: r is its radius or r(way 0..1, angle), it bends without a kink
export const tube = (b, P, r, n = 8) => { const m = P.length - 1, f = typeof r === 'function' ? r : () => r, i0 = b.n; let x = null; for (let j = 0; j <= m; j++) { const d = nrm(sub(P[min(m, j + 1)], P[max(0, j - 1)])), h = x ?? (abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0]), z = nrm(cross(h, d)); x = cross(d, z); for (let i = 0; i <= n; i++) { const a = -i / n * T, k = [0, 1, 2].map(q => x[q] * cos(a) + z[q] * sin(a)); b.v(add(P[j], k, f(j / m, a)), k, i / n, j / m); } }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = i0 + j * (n + 1) + i; b.I.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); } for (const [j, s] of [[0, -1], [m, 1]]) { if (f(j / m, 0) < .012) continue; const o = b.n, d = nrm(sub(P[max(1, j)], P[max(1, j) - 1])).map(v => v * s); b.v(P[j], d); for (let i = 0; i <= n; i++) { const e = (i0 + j * (n + 1) + i) * 3; if (b.t) break; b.v([b.P[e], b.P[e + 1], b.P[e + 2]], d); } if (!b.t) for (let i = 0; i < n; i++) s > 0 ? b.I.push(o, o + i + 1, o + i + 2) : b.I.push(o, o + i + 2, o + i + 1); } };
// a leaf of metal or a petal: from p along d, l long and w wide, folded a little along its middle; up: its upper side
export const leaf = (b, p, d, l, w, up = [0, 1, 0], bend = .25) => { d = nrm(d); const x = nrm(cross(d, up)), y = cross(x, d), q = (u, v, h) => add(add(add(p, d, u * l), x, v * w / 2), y, h * l - bend * l * u * u), a = q(0, 0, 0), m = q(.5, 0, -.04), e = q(1, 0, 0), s = q(.45, 1, .04), t = q(.45, -1, .04); for (const [i, j, k] of [[a, s, m], [m, s, e], [a, m, t], [t, m, e]]) { b.tri(i, j, k); b.tri(i, k, j); } };
// the points of something that hangs between a and c and sags by s
export const hang = (a, c, s, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, p = mix(a, c, t); p[1] -= s * 4 * t * (1 - t); return p; });
// a ring in the plane across d
export const ring = (b, o, d, r, w, n = 16, m = 6) => { const y = nrm(d), x = nrm(cross(abs(y[1]) > .9 ? [1, 0, 0] : [0, 1, 0], y)), z = cross(x, y); skin(b, n, m, (u, v) => { const a = u * T, e = -v * T, k = r + cos(e) * w, h = sin(e) * w; return [0, 1, 2].map(i => o[i] + (x[i] * cos(a) + z[i] * sin(a)) * k + y[i] * h); }); };
// rings of colour on a flat thing: [[r, colour] ...] from outside inwards, set by set(b, colour)
export const rings = (b, x, y, z, l, n = 40, set = cloth) => l.forEach(([r, c], i) => { set(b, c); round3(b, [[r, y], [l[i + 1]?.[0] ?? 0, y]], n, 0, T, false, x, z); });
// a flat stone or board with any outline [[x, z] ...] (seen from above it runs against the clock), from y0 to y1
export const flag = (b, P, y0, y1) => { const n = P.length, c = [0, 1].map(k => P.reduce((a, p) => a + p[k], 0) / n); for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; b.tri([c[0], y1, c[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], [0, 1, 0]); b.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]); } };
export const stone = (b, R, x, y, z, r, h = .07) => { const n = 5 + (R() * 3 | 0), a0 = R() * 6; flag(b, Array.from({ length: n }, (_, i) => { const a = a0 - (i + (R() - .5) * .5) / n * T, k = r * (.8 + R() * .35); return [x + cos(a) * k, z + sin(a) * k * .85]; }), y - .3, y + h); };
// ground that feet or wheels have worn: h(x, z) is the height of the land there. Its edges dip into the turf, so they fray
export const trail = (b, h, pts, w, R) => { const P = []; for (let i = 1; i < pts.length; i++) { const [a, c] = [pts[i - 1], pts[i]], L = hypot(c[0] - a[0], c[1] - a[1]), n = max(1, round(L / .8)); for (let k = i > 1 ? 1 : 0; k <= n; k++) P.push([lerp(a[0], c[0], k / n), lerp(a[1], c[1], k / n)]); } const n = P.length - 1, W = P.map(() => [1, 2, 3].map(() => .8 + R() * .5));
  skin(b, 4, n, (u, v) => { const i = round(v * n), a = P[max(0, i - 1)], c = P[min(n, i + 1)], L = hypot(c[0] - a[0], c[1] - a[1]) || 1, j = round(u * 4), o = [-1, -.55, 0, .55, 1][j] * w / 2 * (j === 2 ? 1 : W[i][j < 2 ? 0 : 1]), x = P[i][0] - (c[1] - a[1]) / L * o, z = P[i][1] + (c[0] - a[0]) / L * o; return [x, h(x, z) + [-.09, .03, .02 + .02 * W[i][2], .03, -.09][j], z]; }); };
export const patch = (b, h, x, z, r, R, n = 26, m = 6) => { const W = Array.from({ length: n }, () => .82 + R() * .36), wob = i => (W[i % n] * 2 + W[(i + 1) % n] + W[(i + n - 1) % n]) / 4; skin(b, n, m, (u, v) => { const i = round(u * n), a = -i / n * T, k = r * (1 - v) * (v < .99 ? wob(i) : 0), p = [x + cos(a) * k, z + sin(a) * k]; return [p[0], h(...p) + (v < .01 ? -.1 : v < .3 ? .02 : .035), p[1]]; }); };
// stains, faded or rubbed places over what was drawn since vertex i: f(x, y, z, up, count) gives a colour and how much of it there (0..1), or nothing
export const wash = (b, i, f) => { for (let k = 0; i < b.n; i++, k++) { const q = f(b.P[i * 3], b.P[i * 3 + 1], b.P[i * 3 + 2], b.N[i * 4 + 1] / 127, k); if (q) for (let j = 0; j < 3; j++) b.C[i * 4 + j] = lerp(b.C[i * 4 + j], q[0] >> 16 - j * 8 & 255, clamp(q[1])); } };
// in a cave, a hall, a tower the light of the sky gets weaker the further in one goes: f(x, y, z) says how much of it is missing there (0 outside, 1 a cellar), for all that was drawn since vertex i
export const indoors = (b, i, f) => { for (; i < b.n; i++) b.N[i * 4 + 3] = clamp(f(b.P[i * 3], b.P[i * 3 + 1], b.P[i * 3 + 2])) * 127; };
// the colours of a photographed surface melt into each other from corner to corner, instead of one for each face: for rock and whatever else has no edges. For all that was drawn since vertex i
export const mellow = (b, i) => {
  for (let k = i; k < b.n; k++) if (b.E[k * 4 + 2] === 127) b.E[k * 4 + 2] = 126;
  // where two surfaces of different size meet, a face takes the size of one of them: its other corners are doubled
  for (let k = b.I.length - 3; k >= 0; k -= 3) { const c = b.I[k + 2]; if (max(c, b.I[k], b.I[k + 1]) < i) break; if (b.K[c * 4 + 3] < 128) continue; for (const j of [k, k + 1]) { const v = b.I[j]; if (b.U[v * 2] === b.U[c * 2] && b.K[v * 4 + 3] === b.K[c * 4 + 3]) continue; for (const [A, w, o] of [[b.P, 3, v], [b.N, 4, v], [b.C, 4, v], [b.E, 4, v], [b.K, 4, c], [b.U, 2, c]]) for (let q = 0; q < w; q++) A.push(A[o * w + q]); b.I[j] = b.n++; } }
};
// rain that stands in a hollow of the stones: wet stone round it, the edge sinks into the ground
export const puddle = (b, x, z, r, y, k = 0, c = 0x20292b) => { const n = 20, o = Array.from({ length: n + 1 }, (_, i) => { const a = i % n / n * T; return r * (.62 + .2 * sin(a * 2 + k) + .13 * sin(a * 3 + k * 2.3) + .07 * sin(a * 5 + k * 1.7)); }), at = (i, m, h) => { const a = -i / n * T; return [x + cos(a) * o[i] * m, y + h, z + sin(a) * o[i] * m * .72]; };
  b.scan('asphaltFine', 0x35322d, { own: true, rough: .35, wear: 0 }); skin(b, n, 1, (u, v) => at(round(u * n), v ? .96 : 1.3, v ? .004 : -.012)); b.s(c, .05); skin(b, n, 1, (u, v) => at(round(u * n), v ? 0 : 1, .0042)); };
// cloth that hangs or lies: seen from both sides
export const drape = (b, nu, nv, f) => { skin(b, nu, nv, f); skin(b, nu, nv, (u, v) => f(1 - u, v)); };
// a line of washing from a to c: shirts, trousers, sheets, socks, each with its pegs
export const washing = (b, R, a, c, sag, cols = [0xd8d2c2, 0x5f7f92, 0xa8503a, 0xc9a24e, 0x7d8f72, 0xe8e2d2]) => { const L = hypot(...sub(c, a)), x = nrm(sub(c, a)), side = nrm(cross([0, 1, 0], x)), n = max(1, round(L / .62)), H = hang(a, c, sag, 24), at = d => { const t = clamp(d / L) * 24, i = min(23, t | 0); return mix(H[i], H[i + 1], t - i); }; hemp(b, 0xb8ad94); pipe(b, H, .007, 4); let d = .35;
  while (d < L - .5) { const k = R() * 5 | 0, w = [.52, .4, .95, .13, .6][k], h = [.62, .82, .9, .3, .5][k], g = R() * 6, wind = .06 + R() * .1; if (d + w > L - .2) break; const P = (u, v, s = 0) => { const p = at(d + u * w), q = (1 - v) * h; return add(add([p[0], p[1] - q + .01, p[2]], side, (sin(g + u * 7 + q * 3) * .035 + wind * q) * min(1, q * 4) + s), x, sin(g + q * 5) * .012 * q); }; cloth(b, cols[R() * cols.length | 0]);
    if (k === 1) { drape(b, 5, 3, (u, v) => P(u, .72 + v * .28)); for (const e of [0, 1]) drape(b, 3, 6, (u, v) => P(e * .53 + u * .47 + (1 - v) * (e ? .05 : -.05), v * .73)); } else { drape(b, k === 2 ? 10 : 6, k === 3 ? 4 : 7, P); if (k === 0) for (const e of [0, 1]) { const o = e ? 1 : 0, s = e ? 1 : -1; drape(b, 2, 4, (u, v) => { const p = P(o, 1 - (e ? u : 1 - u) * .24 - (1 - v) * .42), m = (1 - v) * .2; return add(p, x, s * m); }); } if (k === 3) { const q = d + w * .5; drape(b, 2, 2, (u, v) => add(P(.5 + u * 1.2, .02 + v * .3), x, .02)); } }
    dark(b, 0xb79a6e); for (const u of k === 3 ? [.5] : [.06, .94]) { const p = at(d + u * w); b.box(p[0] - .007, p[1] - .05, p[2] - .012, p[0] + .007, p[1] + .03, p[2] + .012, 'b'); } d += w + .1 + R() * .3; } };
// links of a chain along points
export const chain = (b, p, s) => { for (let i = 1; i < p.length; i++) { const L = hypot(...sub(p[i], p[i - 1])), n = max(1, round(L / s)); for (let k = 0; k < n; k++) { const a = mix(p[i - 1], p[i], (k + .5) / n), d = nrm(sub(p[i], p[i - 1])), e = nrm(cross(d, (i + k) % 2 ? [.3, 1, .1] : [1, .2, .4])); const f = cross(d, e); for (const o of [-1, 1]) b.cyl(add(add(a, e, o * s * .28), d, -s * .42), add(add(a, e, o * s * .28), d, s * .42), s * .13, s * .13, 5, 0); for (const o of [-1, 1]) b.cyl(add(add(a, e, -s * .28), d, o * s * .42), add(add(a, e, s * .28), d, o * s * .42), s * .13, s * .13, 5, 0); } } };
// letters in relief. f(x, y, h) puts a point of the writing (metres to the right, up, off the ground) on the thing; returns how long the line is
const FONT = { A: '00 26 40|12 32', B: '00 06 36 45 44 33 03|33 42 41 30 00', C: '45 36 16 05 01 10 30 41', D: '00 06 26 44 42 20 00', E: '40 00 06 46|03 33', F: '00 06 46|03 33', G: '45 36 16 05 01 10 30 41 43 23', H: '00 06|40 46|03 43', I: '00 06', J: '36 31 20 10 01', K: '00 06|46 03 40', L: '06 00 40', M: '00 06 23 46 40', N: '00 06 40 46', O: '10 01 05 16 36 45 41 30 10', P: '00 06 36 45 44 33 03', Q: '10 01 05 16 36 45 41 30 10|22 40', R: '00 06 36 45 44 33 03|23 40', S: '45 36 16 05 04 13 33 42 41 30 10 01', T: '06 46|26 20', U: '06 01 10 30 41 46', V: '06 20 46', W: '06 10 23 30 46', X: '00 46|06 40', Y: '06 23 46|23 20', Z: '06 46 00 40', 1: '15 26 20', 2: '05 16 36 45 44 00 40', 3: '05 16 36 45 44 33 42 41 30 10 01|13 33', 4: '30 36 02 42', 5: '46 06 03 33 42 41 30 00', 6: '45 36 16 05 01 10 30 41 42 33 03', 7: '06 46 10', 8: '13 04 05 16 36 45 44 33 13 02 01 10 30 41 42 33', 9: '01 10 30 41 45 36 16 05 04 13 43', 0: '10 01 05 16 36 45 41 30 10', '.': '00 01', ',': '11 00', '-': '13 33', "'": '26 24', '+': '13 33|22 24', ':': '01 02|04 05' };
export const long = (s, h) => [...s].reduce((a, c) => a + (c === ' ' ? 3 : 'I.1\''.includes(c) ? 2 : 6), -2) * h / 6;
export const text = (b, s, h, w, t, f) => { let x = -long(s, h) / 2; const k = h / 6; for (const c of s.toUpperCase()) { if (c === ' ') { x += 3 * k; continue; } for (const l of (FONT[c] || '').split('|').map(l => l.split(' '))) for (let i = 1; i < l.length; i++) { const p = [+l[i - 1][0] * k + x, +l[i - 1][1] * k], q = [+l[i][0] * k + x, +l[i][1] * k], L = hypot(q[0] - p[0], q[1] - p[1]) || 1, dx = (q[0] - p[0]) / L * w / 2, dy = (q[1] - p[1]) / L * w / 2;
      const e = [[p[0] - dx + dy, p[1] - dy - dx], [q[0] + dx + dy, q[1] + dy - dx], [q[0] + dx - dy, q[1] + dy + dx], [p[0] - dx - dy, p[1] - dy + dx]], o = e.map(v => f(v[0], v[1], t)), g = e.map(v => f(v[0], v[1], 0)); b.quad(...o); if (t) for (let j = 0; j < 4; j++) { const m = (j + 1) % 4; b.quad(g[j], g[m], o[m], o[j]); } } x += ('I.1\''.includes(c) ? 2 : 6) * k; } };

// writing on a flat board: its middle, the way it looks, the words, height and thickness of the letters
export const onBoard = (b, o, n, s, h, w = h * .14, t = .008) => { const r = nrm(cross([0, 1, 0], n)), u = cross(n, r); text(b, s, h, w, t, (x, y, k) => [0, 1, 2].map(i => o[i] + r[i] * x + u[i] * (y - h / 2) + n[i] * k)); };
// a wall with openings, t thick. at(u, v, d): a point of it (metres to the right as seen from outside, up, outwards from its middle). holes, from left to right: { u: middle, w: width, y: sill, h: height to the tip, k: 'point' | 'round' | 'flat' }
export const brow = (o, x) => { const a = abs(x), w = o.w; return o.k === 'flat' ? o.y + o.h : o.k === 'round' ? o.y + o.h - w / 2 + Math.sqrt(max(0, w * w / 4 - a * a)) : o.y + o.h - w * .866 + Math.sqrt(max(0, w * w - (a + w / 2) ** 2)); };
export const wall = (b, at, u0, u1, v0, v1, t, holes = [], q = 1, inside = null) => { const e = t / 2, m = q ? 7 : 3, both = (a, c, y0, y1, z0, z1) => { b.quad(at(a, y0, e), at(c, z0, e), at(c, z1, e), at(a, y1, e)); inside?.(b); b.quad(at(c, z0, -e), at(a, y0, -e), at(a, y1, -e), at(c, z1, -e)); }; const pen = [b.c, b.k, b.q], back = () => { [b.c, b.k, b.q] = pen; }; let u = u0;
  for (const o of holes) { const a = o.u - o.w / 2, c = o.u + o.w / 2; if (a > u + .01) { both(u, a, v0, v1, v0, v1); back(); } if (o.y > v0 + .01) { both(a, c, v0, o.y, v0, o.y); back(); b.quad(at(a, o.y, e), at(c, o.y, e), at(c, o.y, -e), at(a, o.y, -e)); } const S = o.k === 'flat' ? [-1, 1] : Array.from({ length: 2 * m + 1 }, (_, i) => { const g = i / m - 1; return Math.sign(g) * sin(abs(g) * PI / 2); });
    for (let i = 1; i < S.length; i++) { const x0 = S[i - 1] * o.w / 2, x1 = S[i] * o.w / 2, y0 = brow(o, x0), y1 = brow(o, x1); both(o.u + x0, o.u + x1, y0, v1, y1, v1); back(); b.quad(at(o.u + x0, y0, e), at(o.u + x0, y0, -e), at(o.u + x1, y1, -e), at(o.u + x1, y1, e)); } const y = brow(o, o.w / 2); b.quad(at(a, o.y, e), at(a, o.y, -e), at(a, y, -e), at(a, y, e)); b.quad(at(c, o.y, -e), at(c, o.y, e), at(c, y, e), at(c, y, -e)); u = c; }
  if (u < u1 - .01) { both(u, u1, v0, v1, v0, v1); back(); } };
// the moulding round an opening, r wide and d proud of the wall, its foot at the springing or at the sill (full)
export const hood = (b, at, o, r, d, full = 1, t = 0, n = 9) => { const L = [], y = brow(o, o.w / 2); if (full) L.push([-o.w / 2, o.y]); for (let i = 0; i <= 2 * n; i++) { const g = i / n - 1, x = Math.sign(g) * sin(abs(g) * PI / 2) * o.w / 2; L.push([x, i === 0 || i === 2 * n ? y : brow(o, x)]); } if (full) L.push([o.w / 2, o.y]); const out = L.map(([x, v], i) => { const a = L[max(0, i - 1)], c = L[min(L.length - 1, i + 1)], l = hypot(c[0] - a[0], c[1] - a[1]) || 1; return [x - (c[1] - a[1]) / l * r, v + (c[0] - a[0]) / l * r]; });
  for (let i = 1; i < L.length; i++) { const p = L[i - 1], s = L[i], P = out[i - 1], S = out[i], A = (v, z) => at(o.u + v[0], v[1], z + t); b.quad(A(p, d), A(s, d), A(S, d), A(P, d)); b.quad(A(P, d), A(S, d), A(S, 0), A(P, 0)); b.quad(A(p, 0), A(s, 0), A(s, d), A(p, d)); } };
// what is solid of such a wall. add(polygon in local [u, w] pairs is made by flat(u, d)); lift: height of v = 0
export const wallSolid = (C, flat, u0, u1, v0, v1, t, holes, lift) => { const e = t / 2, P = (a, c, y0, y1) => y1 > y0 + .02 && c > a + .01 && C.prism([flat(a, -e), flat(a, e), flat(c, e), flat(c, -e)], lift + y0, lift + y1); let u = u0; for (const o of holes) { const a = o.u - o.w / 2, c = o.u + o.w / 2; P(u, a, v0, v1); P(a, c, v0, o.y); const n = o.k === 'flat' ? 1 : 4; for (let i = 0; i < n; i++) { const x0 = -o.w / 2 + o.w * i / n, x1 = -o.w / 2 + o.w * (i + 1) / n; P(o.u + x0, o.u + x1, max(brow(o, x0), brow(o, x1)), v1); } u = c; } P(u, u1, v0, v1); };

// ---- things that come again and again
// a lantern of iron and glass, s high, its foot at p; c: colour of its light
export const lantern = (b, p, s, c = 0xffd9a0, n = 6, e = .55) => { const [x, y, z] = p, r = s * .26; iron(b); b.lathe([[r * .5, y], [r * .95, y + s * .03], [r * .95, y + s * .08], [r * .8, y + s * .1]], n, x, z); for (let i = 0; i < n; i++) { const a = i / n * T; b.bar([x + cos(a) * r * .82, y + s * .1, z + sin(a) * r * .82], [x + cos(a) * r * 1.05, y + s * .66, z + sin(a) * r * 1.05], s * .028); }
  b.lathe([[r * 1.2, y + s * .65], [r * 1.22, y + s * .69], [r * .75, y + s * .82], [r * .4, y + s * .86], [r * .42, y + s * .92], [r * .15, y + s * .97], [0, y + s]], n, x, z); glow(b, c, e); b.cyl([x, y + s * .1, z], [x, y + s * .66, z], r * .76, r * .99, n, 0); };
// a cart wheel, its middle at o, turning about d: tyre, rim, spokes, hub
export const wheel = (b, o, d, r, w, n = 12, seg = 28) => { const y = nrm(d), x = nrm(cross(abs(y[1]) > .9 ? [1, 0, 0] : [0, 1, 0], y)), z = cross(x, y), P = (a, k, h) => [0, 1, 2].map(i => o[i] + (x[i] * cos(a) + z[i] * sin(a)) * k + y[i] * h), hoop = (r0, r1, h) => { const pr = [[r0, -h], [r1, -h], [r1, h], [r0, h], [r0, -h]]; for (let i = 1; i < 5; i++) for (let k = 0; k < seg; k++) { const a = k / seg * T, c = (k + 1) / seg * T; b.quad(P(a, ...pr[i - 1]), P(a, ...pr[i]), P(c, ...pr[i]), P(c, ...pr[i - 1])); } };
  rust(b, 0x6a5040, { wear: .3 }); hoop(r * .965, r, w * .5); dark(b); hoop(r * .86, r * .965, w * .46); for (let i = 0; i < n; i++) { const a = i / n * T; b.cyl(P(a, r * .1, 0), P(a, r * .88, 0), r * .032, r * .026, 7, 0); } b.cyl(P(0, 0, -w * .8), P(0, 0, w * .8), r * .13, r * .13, 14, 3); rust(b, 0x6a5040); for (const h of [-.72, -.3, .3, .72]) b.cyl(P(0, 0, (h - .07) * w), P(0, 0, (h + .07) * w), r * .138, r * .138, 14, 3); };
// a window in a wall that looks along +z: frame, bars, glass with a warm room behind it, sill
export const windowZ = (b, x, y, z, w, h, nx = 2, ny = 3, c = 0xe4ddcc, light) => { pane(b, light); b.quad([x - w / 2, y, z + .02], [x + w / 2, y, z + .02], [x + w / 2, y + h, z + .02], [x - w / 2, y + h, z + .02]); paint(b, c); const f = .07; b.box(x - w / 2 - f, y - f, z, x - w / 2, y + h + f, z + .09, 'k'); b.box(x + w / 2, y - f, z, x + w / 2 + f, y + h + f, z + .09, 'k'); b.box(x - w / 2, y + h, z, x + w / 2, y + h + f, z + .09, 'klr'); b.box(x - w / 2, y - f, z, x + w / 2, y, z + .09, 'klr');
  for (let i = 1; i < nx; i++) { const u = x - w / 2 + w * i / nx; b.box(u - .018, y, z + .02, u + .018, y + h, z + .055, 'ktb'); } for (let i = 1; i < ny; i++) { const v = y + h * i / ny; b.box(x - w / 2, v - .018, z + .02, x + w / 2, v + .018, z + .055, 'klr'); } slab(b); b.box(x - w / 2 - .16, y - f - .09, z - .05, x + w / 2 + .16, y - f, z + .2); };
// a door of boards that looks along +z: frame, boards, straps, handle
export const doorZ = (b, R, x, y, z, w, h, c = 0x3d5a55) => { dark(b); const f = .11; b.box(x - w / 2 - f, y, z - .02, x - w / 2, y + h + f, z + .1, 'kb'); b.box(x + w / 2, y, z - .02, x + w / 2 + f, y + h + f, z + .1, 'kb'); b.box(x - w / 2, y + h, z - .02, x + w / 2, y + h + f, z + .1, 'klr'); paint(b, c); boards(b, R, [x - w / 2, y + .01, z + .03], [x + w / 2, y + .01, z + .03], [x - w / 2, y + h - .01, z + .03], [x + w / 2, y + h - .01, z + .03], .15, .05, [0, 0, 1]);
  iron(b); for (const t of [.2, .78]) b.box(x - w / 2 + .02, y + h * t - .025, z + .055, x + w * .28, y + h * t + .025, z + .07, 'k'); b.cyl([x + w / 2 - .12, y + h * .46, z + .05], [x + w / 2 - .12, y + h * .46, z + .11], .02, .02, 6); ring(b, [x + w / 2 - .12, y + h * .42, z + .1], [0, 0, 1], .05, .009, 12, 5); };
// a window in an opening of wall(): glass with a warm room behind it, frame, bars, sill. at and o as there, z: how far back it sits
export const casement = (b, at, o, nx = 2, ny = 2, c = 0xe4ddcc, light, z = 0) => { const a = o.u - o.w / 2, e = o.u + o.w / 2, y0 = o.y, y1 = brow(o, 0), low = o.k === 'point' ? brow(o, o.w / 2) : y1, bar = (u0, v0, u1, v1, w) => b.bar(at(u0, v0, z + .035), at(u1, v1, z + .035), w, .05); pane(b, light); b.quad(at(a, y0, z), at(e, y0, z), at(e, y1, z), at(a, y1, z)); paint(b, c); bar(a + .03, y0, a + .03, low, .06); bar(e - .03, y0, e - .03, low, .06); bar(a, y0 + .03, e, y0 + .03, .06); if (o.k === 'flat') bar(a, y1 - .03, e, y1 - .03, .06); for (let i = 1; i < nx; i++) bar(a + o.w * i / nx, y0, a + o.w * i / nx, o.k === 'flat' ? y1 : brow(o, o.w * i / nx - o.w / 2), .035); for (let i = 1; i < ny; i++) bar(a, y0 + (y1 - y0) * i / ny, e, y0 + (y1 - y0) * i / ny, .035); };
// a small stone house, its front to +z. w, d: outer size, h: walls, rise: roof; door: [u, colour]; win: windows in front [u ...]; chim: where the chimneys stand (-1, 1); eave: y of the gutter
export const cottage = (b, q, { w = 6.4, d = 4.8, h = 2.5, rise = 2.3, door = [0, 0x3d5a55], win = [-2, 2], back = [0], chim = [1], seed = 1, stoneC = 0xa9a292, roofC = 0xffffff, trim = 0xe4ddcc, light = 0xffc98a, sag = .07 } = {}) => { const R = rng(seed), W = w / 2, D = d / 2, t = .44, st = (k = 0) => rubble(b, stoneC, { moss: .3, wear: 1, seed: seed + k }), front = (u, v, z) => [u, v, D - t / 2 + z], rear = (u, v, z) => [-u, v, -D + t / 2 - z], O = .32, dr = door ? [{ u: door[0], w: 1.02, y: .1, h: 2.02, k: 'flat' }] : [], H = [...win.map(u => ({ u, w: .86, y: .95, h: 1.05, k: 'flat' })), ...dr].sort((a, c) => a.u - c.u), B = back.map(u => ({ u, w: .8, y: 1, h: 1, k: 'flat' }));
  if (q) { st(); wall(b, front, -W, W, -1, h, t, H); st(1); wall(b, rear, -W, W, -1, h, t, B); } else { st(); b.box(-W, -1, -D, W, h, D, 'bt'); } st(2); for (const s of [1, -1]) { if (q) b.quad([s * W, -1, s * D], [s * W, -1, -s * D], [s * W, h, -s * D], [s * W, h, s * D]); b.tri([s * W, h, s * D], [s * W, h, -s * D], [s * W, h + rise, 0]); }
  // roof: two slopes that have sunk a little, thick at the edge, ridge tiles, boards at the gables
  const n = q ? 7 : 1, m = q ? 3 : 1, sl = hypot(D + O, rise * (D + O) / D), P = (u, v, s, k = 0) => { const x = -W - .22 + (w + .44) * u; return [x, h - rise * O / D + (rise + rise * O / D) * v + .09 + k - sin(u * PI) * sag * v - sin(u * 9 + s) * .012 * v, s * (D + O) * (1 - v)]; }; for (const s of [1, -1]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { slate(b, roofC, { moss: .2 + .4 * R(), wear: .8, seed: i + j }); const c = [P(i / n, j / m, s), P((i + 1) / n, j / m, s), P((i + 1) / n, (j + 1) / m, s), P(i / n, (j + 1) / m, s)]; s > 0 ? b.quad(...c) : b.quad(c[1], c[0], c[3], c[2]); if (!j) { dark(b); const e = [P(i / n, 0, s, -.09), P((i + 1) / n, 0, s, -.09)]; s > 0 ? b.quad(e[0], e[1], c[1], c[0]) : b.quad(e[1], e[0], c[0], c[1]); } }
  for (const c of chim) { const x = c * (W - .42), y = h + rise; st(3); b.box(x - .36, h, -.42, x + .36, y + .95, .42, 'b'); slab(b, 0xa39c8d, { wear: 1, moss: .3 }); b.box(x - .43, y + .95, -.49, x + .43, y + 1.06, .49); if (q) for (const z of [-.2, .2]) { b.scan('tile', 0xb8654a, { wear: .8 }); b.lathe([[.13, y + 1.05], [.12, y + 1.12], [.095, y + 1.42], [.12, y + 1.45], [.12, y + 1.5], [.085, y + 1.5]], 12, x, z); } } if (!q) { glow(b, light, .45); for (const o of H) if (o.w < 1) b.quad(front(o.u - .4, o.y, t / 2 + .02), front(o.u + .4, o.y, t / 2 + .02), front(o.u + .4, o.y + o.h, t / 2 + .02), front(o.u - .4, o.y + o.h, t / 2 + .02)); if (door) { paint(b, door[1]); b.quad(front(door[0] - .5, .1, t / 2 + .02), front(door[0] + .5, .1, t / 2 + .02), front(door[0] + .5, 2.1, t / 2 + .02), front(door[0] - .5, 2.1, t / 2 + .02)); } return; }
  b.scan('tile', 0x9a6a55, { moss: .4 }); for (let i = 0, k = round((w + .4) / .42); i < k; i++) { const a = P(i / k, 1, 1), c = P((i + .97) / k, 1, 1); b.cyl([a[0], a[1] - .015, 0], [c[0], c[1] + .006, 0], .105, .115, 9, 3); } dark(b, 0x6b5a4a); for (const s of [1, -1]) for (const e of [1, -1]) plank(b, add(P(s > 0 ? 1 : 0, 0, e, -.1), [s * .012, 0, 0]), add(P(s > 0 ? 1 : 0, 1, e, -.1), [s * .012, 0, 0]), .035, .17, [0, 1, 0]);
  iron(b, 0x2a2f30); for (const s of [1, -1]) { const y = h - rise * O / D, z = s * (D + O + .055); tube(b, [[-W - .24, y + .03, z], [0, y + .015, z], [W + .24, y, z]], .055, 7); if (s > 0) { tube(b, curve([[W - .1, y, z], [W - .1, y - .18, z - .05], [W - .1, y - .34, D + .06], [W - .1, y - .6, D + .06], [W - .1, .12, D + .06], [W - .1, .02, D + .2]], 3), .036, 7); for (const v of [.7, 1.7]) b.box(W - .15, v, D, W - .05, v + .03, D + .1); } }
  slab(b, 0xb0a899, { wear: 1, moss: .2 }); for (const o of [...H]) { b.box(o.u - o.w / 2 - .17, o.y + o.h - .006, D - .1, o.u + o.w / 2 + .17, o.y + o.h + .22, D + .05, 'k'); if (o.w < 1) b.box(o.u - o.w / 2 - .1, o.y - .09, D - .2, o.u + o.w / 2 + .1, o.y + .012, D + .09, 'k'); } for (const o of H) if (o.w < 1) casement(b, front, o, 2, 2, trim, undefined, .06); for (const o of B) casement(b, rear, o, 2, 2, trim, undefined, .06); if (door) { doorZ(b, R, door[0], .1, D - t + .1, .98, 1.98, door[1]); slab(b, 0xa8a090, { wear: 1 }); b.box(door[0] - .75, -.5, D - .25, door[0] + .75, .106, D + .5, 'b'); iron(b); const u = door[0] + .82; tube(b, curve([[u, 2.12, D], [u, 2.2, D + .2], [u, 2.1, D + .3]], 4), .013, 6); lantern(b, [u, 1.66, D + .3], .42, light, 6, .9); } };
// a wooden barrel
export const barrel = (b, x, y, z, h, r, n = 14) => { oak(b, 0x8d7455); b.lathe([[r * .8, y], [r * .92, y + h * .18], [r, y + h * .5], [r * .92, y + h * .82], [r * .8, y + h]], n, x, z); b.cyl([x, y + h - .05, z], [x, y + h - .04, z], r * .78, r * .78, n, 2); rust(b, 0x5a4a40); for (const t of [.06, .24, .76, .94]) { const k = r * (.8 + .2 * sin(PI * t)) + .012; b.cyl([x, y + h * t - .025, z], [x, y + h * t + .025, z], k, k, n, 0); } };

// ---- where a place stands and what is solid there. Local +z is its front; a: which way that looks (0 = south)
export const frame = (x, y, z, a = 0) => { const c = cos(a), s = sin(a), at = (u, w) => [x + u * c + w * s, z - u * s + w * c]; return { x, y, z, a, at, p: (u, v, w) => { const [i, k] = at(u, w); return [i, y + v, k]; }, box: (u0, w0, u1, w1) => { const p = min(u0, u1), q = max(u0, u1), r = min(w0, w1), t = max(w0, w1); return [at(p, r), at(q, r), at(q, t), at(p, t)]; }, yaw: r => a + r }; };
// one piece of a wall round (u, w): between two angles, from r0 to r1 (angles as in round3)
export const arc = (F, r0, r1, a0, a1, u = 0, w = 0) => [[r0, a0], [r1, a0], [r1, a1], [r0, a1]].map(([r, a]) => F.at(u + cos(a) * r, w + sin(a) * r));
export const disc = (F, r, n = 16, u = 0, w = 0) => Array.from({ length: n }, (_, i) => F.at(u + cos(i / n * T) * r, w + sin(i / n * T) * r));

// a round thing: n sides, m rows
export const ball = (b, x, y, z, r, n = 18, m = 10) => b.lathe(Array.from({ length: m + 1 }, (_, k) => [sin(k / m * PI) * r, y - cos(k / m * PI) * r]), n, x, z);

// ---- ways and yards. A path people have walked (lands/paths.js): pts from the middle of a place, w metres wide, k: 0 trodden earth, 1 gravel, 2 sand, 3 two ruts. One point: a round place, w across. Trees stay off
const steps = (pts, d) => { if (pts.length < 2) return pts.slice(); const o = []; for (let i = 1; i < pts.length; i++) { const [a, c] = [pts[i - 1], pts[i]], n = max(1, round(hypot(c[0] - a[0], c[1] - a[1]) / d)); for (let k = i > 1 ? 1 : 0; k <= n; k++) o.push([lerp(a[0], c[0], k / n), lerp(a[1], c[1], k / n), (c[0] - a[0]), (c[1] - a[1])]); } return o; };
export const way = (c, X, Z, pts, w, k = 0) => { (c.paths ??= []).push({ p: pts.map(p => [X + p[0], Z + p[1]]), w, k }); for (const p of steps(pts, 5)) c.plots.push([X + p[0], Z + p[1], w / 2 + 2.4, 1]); };
// loose stones that feet have pushed to the edges of such a path
export const strew = (c, X, Z, pts, w, R, every = 1.3, tint = 0xffffff) => { const put = (x, z) => c.prop('cr_pebbles' + (R() * 3 | 0), x, c.land.h(x, z) - .01, z, R() * T, { s: .7 + R() * .7, tint }); if (pts.length < 2) { const n = max(3, round(w * PI / every / 1.4)); for (let i = 0; i < n; i++) { const a = R() * T, r = w / 2 + (R() - .6) * .5; put(X + pts[0][0] + cos(a) * r, Z + pts[0][1] + sin(a) * r); } return; }
  for (const [x, z, dx, dz] of steps(pts, every)) { const l = hypot(dx, dz) || 1, o = (R() < .5 ? -1 : 1) * (w / 2 + (R() - .55) * .5); if (R() < .8) put(X + x - dz / l * o + (R() - .5) * .6, Z + z + dx / l * o + (R() - .5) * .6); } };

// ---- large things: shape() names one, fn(b, q) draws its fine version, seen up to D metres, and the plain one beyond. `list` of [x, y, z, yaw, tint?, v?, scale?, how far the wind swings it about its x]; drawLarge() fills them in every frame.
// Named, because props keeps shapes by the text of a function: two makers that read the same would be one shape
// a small thing that stands in hundreds of places. fn(b, q) draws it: q = 2 for whoever stands beside it (up to near), 1 from across the street (up to mid), 0 from its end (up to far)
export const street = (name, [near, mid, far], fn, flat) => { const n = 'cr_' + name; [[n + 'Close', 2], [n, 1], [n + 'Far', 0]].forEach(([k, q]) => { PREFABS[k] = b => fn(b, q); }); LOD[n] = [[n + 'Close', near], [n, mid], [n + 'Far', far]]; RANGE[n] = far; if (flat) NOSH.add(n); };
export const shape = (name, fn) => { PREFABS[name] = b => fn(b, 1); PREFABS[name + 'Far'] = b => fn(b, 0); };
// E: from how far away one still sees it at all, F: from how far away on (where another shape shows it from closer by)
export const large = (props, more, name, list, D = 170, E = 5000, F = 0) => {
  for (const e of list) e.was = e.slice(0, 4);
  const g = props.g(name), all = props.P.shadow.children, n = all.length; g.computeBoundingSphere(); const b = g.boundingSphere;
  more.push({ d: props.dynamic(name, PREFABS[name + 'Far'] ? name + 'Far' : null, list.length), list, D: D * D, E: E * E, F: F * F, r: b.center.length() + b.radius, dark: all.slice(n) });
};
// further off than shadows reach a thing is drawn only if it is in the picture, and none is asked for its shadow: each question costs as much as a small thing
const REACH = 800 ** 2;
export const drawLarge = (more, cam, t) => {
  const { x, y, z } = cam.position, m = cam.matrixWorld.elements, wide = Math.atan(Math.tan(cam.fov * PI / 360) * hypot(1, cam.aspect)) + .06;
  for (const o of more) {
    let near = false;
    for (const e of o.list) {
      const X = e[0] - x, Y = e[1] - y, Z = e[2] - z, q = X * X + Y * Y + Z * Z, w = e[7], s = e[6] ?? 1; if (q >= o.E || q < o.F) continue;
      if (q < REACH) near = true; else { const d = sqrt(q); if (Math.acos(clamp(-(X * m[8] + Y * m[9] + Z * m[10]) / d, -1, 1)) > wide + Math.asin(min(1, o.r * s / d))) continue; }
      o.d.push(e, e.was, e[4] ?? 0xffffff, e[5] ?? .3, q > o.D, s, w ? w * (.5 + .6 * sin(t * 1.3 + e[0]) + .4 * sin(t * 2.9 + e[2])) : 0);
    }
    o.d.flush(); if (!near) for (const k of o.dark) k.visible = false;
  }
};
export { clamp, lerp, rng, M, T };
