// Longback, the mosaic dragon that sleeps along the west cape: 210 m of broken tiles over a stone core. Its back is a way: up at the tail, down again from the neck. In front of it lies the pearl.
// It is made in pieces, each with a simple double for far away.
import { lerp, smooth } from '../../core/util.js';
import { pen, glow, sin, cos, max, min, abs, round, floor, PI, TAU, skin, rings, tube, ball, curve, plate, blend, nrm, cross, sub, mix3 } from './hanlu_kit.js';
export const BARE = (s, a) => s > 75.7 && s < 80.3 && a > .97 && a < 1.8; // here its scales are being renewed (hanlu_garden.js)
const N = 208, E = 22, JADE = [0x1f6f6a, 0x2a8a7c, 0x3b9a86, 0x1b5a66, 0x4aa892, 0x2a7896, 0x7fc2a4], RED = 0xb23a26, GOLD = 0xd2a03c, CREAM = 0xe6d8ae;
const hash = (i, j) => { const v = sin(i * 127.1 + j * 311.7) * 43758.5453; return v - floor(v); };

// point i of its back, and how thick the body is there
const spine = (k, i) => {
  const s = i / N, x = lerp(-816, -607, s), z = 1692 + 9 * s + sin(s * TAU * 2.3) * 3, r = lerp(.3, 3.1, smooth(0, .3, s)) * lerp(1, .82, smooth(.86, 1, s)), q = min(1, s / .86), hump = q < 1 ? lerp(3.4, 9.5, q) * (.5 - .5 * cos(q * TAU * 4)) : 0;
  return { p: [x, k.h(x, z) + lerp(.55, 1.9, q) + hump + 15.5 * smooth(.855, 1, s), z], r };
};
// a flame of glazed clay: thick in the middle, thin at its edge. o: middle of its foot, u: which way it leans, v: up
const flame = (b, o, u, v, s, c) => {
  const n = nrm(cross(u, v)), P = [[-.62, 0], [.5, 0], [.95, .62], [1.5, 1.5], [.82, 1.12], [.35, 1.3], [.02, .86], [-.42, .7]], at = ([x, y], t) => [0, 1, 2].map(q => o[q] + (u[q] * x + v[q] * y) * s + n[q] * t * s), I = P.map(([x, y]) => [lerp(.16, x, .62), lerp(.5, y, .62)]);
  for (const d of [1, -1]) for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; pen(b, 'mosaic', blend(c, CREAM, .35)); b.quad(...(d > 0 ? [at(P[i], 0), at(P[j], 0), at(I[j], .1), at(I[i], .1)] : [at(P[j], 0), at(P[i], 0), at(I[i], -.1), at(I[j], -.1)])); pen(b, 'mosaic', c); b.tri(...(d > 0 ? [at(I[i], .1), at(I[j], .1), at([.2, .55], .14)] : [at(I[j], -.1), at(I[i], -.1), at([.2, .55], -.14)])); }
};

export function dragon(k) {
  const S = Array.from({ length: N + 1 }, (_, i) => spine(k, i)), C = S.map(({ p, r }) => [p[0], p[1] - r, p[2]]), P = rings(C, i => S[i].r, E), g = S.map(({ p }) => k.h(p[0], p[2]));
  const F = C.map((c, i) => { const T = nrm(sub(C[min(N, i + 1)], C[max(0, i - 1)])), s = nrm(cross([0, 1, 0], T)); return { c, T, s, u: cross(T, s), r: S[i].r }; });
  // a place on the skin: s along the back, a round it (0 = top, positive to its left), up = how far off the skin
  const on = (s, a, up = 0) => { const i = min(N - 1, max(0, floor(s))), t = s - i, A = F[i], B = F[i + 1], c = mix3(A.c, B.c, t), S1 = nrm(mix3(A.s, B.s, t)), U = nrm(mix3(A.u, B.u, t)), r = lerp(A.r, B.r, t) + up; return { p: [0, 1, 2].map(q => c[q] + (S1[q] * sin(a) + U[q] * cos(a)) * r), n: [0, 1, 2].map(q => S1[q] * sin(a) + U[q] * cos(a)), r }; };
  const low = (s, a) => on(s, a).p[1] < g[min(N, round(s))] - .5;
  for (const [i0, i1] of [[0, 62], [62, 114], [114, 164], [164, N]]) {
    const m = S[(i0 + i1) >> 1].p, o = [m[0], k.h(m[0], m[2]), m[2]], at = p => [p[0] - o[0], p[1] - o[1], p[2] - o[2]];
    k.shape(b => body(b, i0, i1, at), ...o, 60, [[120, b => far(b, i0, i1, at)]]);
  }
  function body(b, i0, i1, at) {
    // the core, seen between the scales
    pen(b, 'mosaic', 0x174c50); skin(b, P.slice(i0, i1 + 1).map(R => R.map(at)), { wrap: 1, tint: (i, j) => { const a = ((j + .5) / E * 360 + 270) % 360, t = min(a, 360 - a); return t > 24 && t < 114 && P[i + i0][j][1] > g[i + i0] - 1 ? 0x174c50 : null; } });
    // scales in rows, each a little pillow whose tip stands off
    const w = .84, l = 1.16; let row = 0;
    for (let s = max(1.5, i0); s < i1; s += .56, row++) { const { r } = on(s, 0), a0 = .40, a1 = 2.06, n = max(1, round((a1 - a0) * r / (w * .82))), da = (a1 - a0) / n, W = da * r / .80; for (const d of [1, -1]) for (let j = 0; j < n; j++) {
      const a = d * (a0 + (j + .5 + (row & 1 ? .25 : -.25)) * da), h = hash(row * 2 + (d > 0 ? 1 : 0), j), fall = abs(a) / a1; if (low(s, a) || BARE(s, a)) continue;
      const pt = (x, y, up) => { const q = on(s + y, a + x / r, up); return q; }, c = h < .06 ? GOLD : h < .10 ? CREAM : blend(JADE[floor(hash(j + 7, row) * 7)], 0x0c2a30, fall * .28 + (h - .5) * .18), O = [[-.5, .5], [-.5, -.06], [-.33, -.38], [0, -.54], [.33, -.38], [.5, -.06], [.5, .5]].map(([x, y]) => [x * W, y * l]), lift = y => .02 + .085 * (.5 - y / l), mid = pt(0, .02, .10 + lift(0) * .5), V = O.map(([x, y]) => pt(x, y, lift(y))), J = O.map(([x, y]) => pt(x * .8, y * .8 + .02, lift(y * .8) + .045)), tilt = (q, i) => nrm([0, 1, 2].map(e => q.n[e] * 1.2 + (V[i].p[e] - mid.p[e]) * .75));
      const put = (q, nn) => b.v(at(q.p), nn, 0, 0);
      pen(b, 'mosaic', c); { const m0 = put(mid, mid.n), I = J.map((q, i) => put(q, tilt(q, i))); for (let i = 0; i < 6; i++) d > 0 ? b.I.push(m0, I[i], I[i + 1]) : b.I.push(m0, I[i], I[i + 1]); }
      pen(b, 'mosaic', blend(c, h < .5 ? GOLD : CREAM, .45)); { const A = J.map((q, i) => put(q, tilt(q, i))), B = V.map((q, i) => put(q, nrm([0, 1, 2].map(e => q.n[e] * .55 + (V[i].p[e] - mid.p[e]) * 1.5)))); for (let i = 0; i < 6; i++) b.I.push(A[i], B[i], B[i + 1], A[i], B[i + 1], A[i + 1]); }
    } }
    // the way along the top: a carpet of small tiles between two raised borders
    for (let s = max(2, i0); s < i1; s += .5) for (let j = 0; j < 6; j++) { const a = q => (-.36 + q * .12), e = (round(s * 2) + (j < 3 ? j : 5 - j)) % 6, c = e < 1 ? CREAM : e < 3 ? RED : e < 4 ? GOLD : 0x8e2f22, q = [[s, a(j + 1)], [s, a(j)], [s + .5, a(j)], [s + .5, a(j + 1)]].map(([u, v]) => on(min(u, N), v, .03)); pen(b, 'mosaic', blend(c, 0x2a1a10, hash(s * 2, j) * .25)); const i = b.v(at(q[0].p), q[0].n, 0, 0); b.v(at(q[1].p), q[1].n, 1, 0); b.v(at(q[2].p), q[2].n, 1, 1); b.v(at(q[3].p), q[3].n, 0, 1); b.I.push(i, i + 1, i + 2, i, i + 2, i + 3); }
    for (const d of [1, -1]) for (let s = max(2, i0); s < i1; s += 1) { const c = [[.345, .02], [.355, .17], [.40, .18], [.42, .02]].map(([a, u]) => [s, min(N, s + 1)].map(e => on(e, a * d, u))); pen(b, 'mosaic', round(s) & 1 ? GOLD : blend(GOLD, 0x7a4a18, .3)); for (let i = 0; i < 3; i++) { const q = [c[i][0], c[i][1], c[i + 1][1], c[i + 1][0]].map(e => at(e.p)); b.quad(...(d > 0 ? q : q.reverse())); } }
    // the belly: broad plates, one tucked under the other
    for (let s = max(3, i0); s < i1; s += .95) for (let j = 0; j < 6; j++) { const a = q => 2.03 + q * (TAU - 4.06) / 6; if (low(s, a(j + .5))) continue; const L = [[0, .0], [.35, .13], [.95, .05]].map(([u, up]) => [on(min(N, s + u), a(j), up), on(min(N, s + u), a(j + 1), up)]), c = blend(CREAM, 0xa8864c, .15 + .3 * hash(s, 3)); for (let i = 0; i < 2; i++) { pen(b, 'mosaic', i ? c : blend(c, 0x6a4a28, .25)); const q = [L[i][0], L[i][1], L[i + 1][1], L[i + 1][0]], v = b.v(at(q[0].p), q[0].n, 0, 0); b.v(at(q[1].p), q[1].n, 1, 0); b.v(at(q[2].p), q[2].n, 1, 1); b.v(at(q[3].p), q[3].n, 0, 1); b.I.push(v, v + 2, v + 1, v, v + 3, v + 2); } }
    // flames left and right of the way
    for (let i = max(14, i0 + (3 - i0 % 3) % 3); i < min(i1, N - 4); i += 3) for (const d of [1, -1]) { const q = on(i, d * .47, -.05); flame(b, at(q.p), F[i].T.map(v => -v), q.n, .42 + S[i].r * .3, (i / 3) & 1 ? RED : 0xdd8a2a); }
    // legs: they hold on to the ridge
    for (const [i, d] of [[96, 1], [100, -1], [166, 1], [170, -1]]) { if (i < i0 || i >= i1) continue; const { p, r } = S[i], z = p[2] + d * (r + 2.6), foot = [p[0] + 3, k.h(p[0] + 3, z) + .5, z], L = curve([[p[0] - 1, p[1] - r, p[2] + d * r * .6], [p[0] - 2.4, p[1] - r * .7, p[2] + d * (r + 1.6)], [p[0] - .2, lerp(p[1] - r, foot[1], .55), z + d * .3], foot].map(at), 13); pen(b, 'mosaic', 0xffffff); skin(b, rings(L, e => lerp(1.5, .62, e / 39), 22), { wrap: 1, tint: (e, j) => hash(e, j) < .08 ? GOLD : blend(JADE[floor(hash(j, e + 40) * 7)], 0x0c2a30, .1) });
      ball(pen(b, 'mosaic', 0x2a8a7c), ...at(foot), .95, 14, 8, .7); for (let c = -1; c <= 2; c++) { const a = c * .55 - .25, e = [cos(a), 0, sin(a) * d], q = at([foot[0] + e[0] * .7, foot[1], foot[2] + e[2] * .7]); pen(b, 'mosaic', 0x3b9a86); tube(b, [q, [q[0] + e[0] * .6, q[1] + .22, q[2] + e[2] * .6], [q[0] + e[0] * 1.2, q[1] + .12, q[2] + e[2] * 1.2]], u => [.36, .38, .3][u], 9); pen(b, 'bone', 0xe8dcbc); tube(b, [[q[0] + e[0] * 1.1, q[1] + .2, q[2] + e[2] * 1.1], [q[0] + e[0] * 1.6, q[1] + .1, q[2] + e[2] * 1.6], [q[0] + e[0] * 1.95, q[1] - .4, q[2] + e[2] * 1.95]], u => [.24, .16, .02][u], 8); } }
  }
  // from afar: the same body in large tiles
  function far(b, i0, i1, at) {
    const Q = []; for (let i = i0; i < i1 + 2; i += 2) Q.push(P[min(i, i1)].filter((_, j) => j % 2 === 0).map(at)); pen(b, 'mosaic', 0xffffff);
    skin(b, Q, { wrap: 1, tint: (i, j) => { const a = ((j + .5) / 11 * 360 + 270) % 360, t = min(a, 360 - a), s = i0 + i * 2; return P[min(N, s)][j * 2][1] < g[min(N, s)] - 1.5 ? null : t < 22 ? RED : t > 112 ? CREAM : JADE[floor(hash(j, s) * 7)]; } });
    for (let i = max(14, i0 + (3 - i0 % 3) % 3); i < min(i1, N - 4); i += 3) for (const d of [1, -1]) { const q = on(i, d * .47, -.05), s = .42 + S[i].r * .3, u = F[i].T.map(v => -v), e = (x, y) => at([0, 1, 2].map(z => q.p[z] + (u[z] * x + q.n[z] * y) * s)); pen(b, 'mosaic', (i / 3) & 1 ? RED : 0xdd8a2a); b.tri(e(-.6, 0), e(.6, 0), e(1.4, 1.5)); }
    for (const [i, d] of [[96, 1], [100, -1], [166, 1], [170, -1]]) { if (i < i0 || i >= i1) continue; const { p, r } = S[i], z = p[2] + d * (r + 2.6); pen(b, 'mosaic', 0x2a8a7c); tube(b, [[p[0] - 1, p[1] - r, p[2] + d * r * .6], [p[0] - 2.2, p[1] - r * .8, p[2] + d * (r + 1.8)], [p[0] + 3, k.h(p[0] + 3, z), z]].map(at), e => [1.5, 1.2, .7][e], 6); }
  }
  // the head and the pearl
  const h = S[N].p, H = [h[0] + 3.2, h[1] - .6, h[2]], y0 = k.h(H[0], H[2]); k.shape(b => head(b, 0, H[1] - y0, 0, 1), H[0], y0, H[2], 40, [[130, b => head(b, 0, H[1] - y0, 0, 0)]]);
  const Q = [-571, k.h(-571, 1703), 1703]; k.shape(pearl, ...Q, 34, [[90, b => { glow(b, 0xffe9c0, .55); ball(b, 0, 1.7, 0, 1.7, 10, 6); pen(b, 'stone', 0xa9a59a); b.cyl([0, -.6, 0], [0, .3, 0], 2.9, 2.8, 10); }]]);
  // solid where one can stand: the upper half of every ring. Under the high humps one walks through
  k.under(P.filter((_, i) => i % 2 === 0).map(R => R.slice(1, 11)), i => { const { p, r } = S[min(N, i * 2 + 1)]; return max(p[1] - r * 2.1, g[min(N, i * 2 + 1)] - 3); });
  const B = (w, a, c, d0, d1) => k.solid([[H[0] + a, H[2] - w], [H[0] + c, H[2] - w], [H[0] + c, H[2] + w], [H[0] + a, H[2] + w]].map(v => [...v, 1]), H[1] + d0, H[1] + d1);
  B(2.7, -3, 2.2, -1.4, 2.7); B(1.7, 2.2, 7.2, -1.4, 1.0); B(1.55, -2.4, 9.2, -4.6, -3.75); B(2.6, -3.2, -2.2, -4.6, -1.3); k.disc(Q[0], Q[2], 1.5, Q[1] - 1, Q[1] + 3.4, 10); k.disc(Q[0], Q[2], 2.9, Q[1] - 1, Q[1] + .3, 12);
  k.lamp(H[0] + 5, H[1] - 1.8, H[2], .55, 15); k.lamp(Q[0], Q[1] + 2, Q[2], .8, 22); for (let i = 30; i < N; i += 24) k.lamp(S[i].p[0], S[i].p[1] + 2.6, S[i].p[2] + 5, .3, 14);
  for (let x = -816; x < -590; x += 12) k.bare(x, 1696, 9);
  k.line = [...S.keys()].filter(i => i % 4 === 0 && i > 5 && i <= 200).reverse().map(i => S[i].p); k.head = H; k.neck = S[201].p; k.tail = S[8].p;
  return { S, F, on, g, H, Q };
}
// a ball of milky glass on a bronze wave and a round stone step
function pearl(b) {
  glow(b, 0xffe9c0, .5); ball(b, 0, 1.95, 0, 1.6, 32, 20); pen(b, 'stone', 0xa9a59a); b.lathe([[2.95, -.8], [2.95, .22], [2.88, .3], [2.2, .3], [2.2, .36], [0, .36]], 28);
  pen(b, 'brass', 0x8a6a34); b.lathe([[2.0, .36], [2.02, .5], [1.75, .62], [1.5, .7], [1.42, .9], [1.5, 1.05]], 28);
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, u = [-sin(a), 0, cos(a)], o = [cos(a) * 1.62, .62, sin(a) * 1.62]; pen(b, 'brass', i & 1 ? 0x8a6a34 : 0x6f7f5a); plate(b, o, u, nrm([cos(a) * .25, 1, sin(a) * .25]), [[-.38, 0], [.38, 0], [.42, .42], [.2, .86], [-.12, .95], [-.3, .78], [-.08, .72], [.06, .55], [-.2, .42]], .07); }
}
// the head, its nose along +x. It smiles, and there is room for two between the teeth. fine: seen from near
function head(b, X, Y, Z, fine) {
  const n = fine ? 32 : 14, m = fine ? 5 : 2, set = () => b.at(X, Y, Z, PI / 2, .1); set();
  const ring = l => l.map(([z, w, h, y, e = 2.4]) => Array.from({ length: n }, (_, j) => { const a = j / n * TAU, c = cos(a), s = sin(a), q = (abs(c) ** e + abs(s) ** e) ** (-1 / e); return [c * w * q, y + s * h * q, z]; })), rows = l => curve(l.map(v => [...v, 2.4].slice(0, 5)), m);
  const T = (i, j) => { const a = (j + .5) / n; return a > .18 && a < .32 ? (i + j) % 3 ? RED : GOLD : a > .55 && a < .95 ? blend(CREAM, 0xa8864c, hash(i, j) * .4) : hash(i, j) < .06 ? GOLD : blend(JADE[floor(hash(j, i) * 7)], 0x0c2a30, hash(i + 9, j) * .25); };
  pen(b, 'mosaic'); skin(b, ring(rows([[-3.4, 2.4, 2.4, .2], [-2.2, 2.9, 2.7, .2], [-.6, 3.1, 2.7, .25], [1, 2.8, 2.1, .25], [2.6, 2.0, 1.35, 0], [4.4, 1.7, 1.1, -.1], [6, 1.75, 1.15, 0], [7.2, 1.2, .8, .05], [7.7, .1, .1, .05]])), { wrap: 1, tint: T });
  pen(b, 'mosaic'); skin(b, ring(rows([[-2.6, 1.8, .9, -3.2], [0, 1.9, .75, -4.0], [3, 1.6, .55, -4.3], [6.4, 1.45, .5, -4.3], [8.6, 1.1, .45, -4.15], [9.3, .1, .1, -4.05]])), { wrap: 1, tint: (i, j) => j < n / 2 ? blend(0xc8604a, 0x8a3a30, hash(i, j) * .4) : blend(CREAM, 0xa8864c, hash(i, j) * .4) });
  pen(b, 'glaze', 0x7a2a22); b.quad([-1.6, -3.4, -2.2], [1.6, -3.4, -2.2], [1.7, -.6, -2.2], [-1.7, -.6, -2.2]); pen(b, 'glaze', 0xd06050); const M = fine ? 12 : 5; skin(b, Array.from({ length: M + 1 }, (_, i) => Array.from({ length: 7 }, (_, j) => { const s = j / 3 - 1, t = i / M; return [s * lerp(1.1, .55, t), -3.62 + (t > .85 ? (t - .85) * 2.4 : .06) - (1 - abs(s)) * .1 + sin(t * 9) * .03, -1.6 + t * 8.75]; })));
  pen(b, 'bone', 0xf0e8d2); for (let i = 0; i < 7; i++) for (const s of [1, -1]) { const z = 1.6 + i * .85, w = 1.62 - i * .03, big = i === 5 ? 1.7 : 1, q = fine ? 10 : 4; b.cyl([s * w * .86, -.75, z], [s * w * .83, -.85 - .3 * big, z + .02], .2, .15, q, 0); b.cyl([s * w * .83, -.85 - .3 * big, z + .02], [s * w * .8, -.95 - .5 * big, z - .04], .15, .02, q, 0); b.cyl([s * 1.32, -3.95, z + .5], [s * 1.26, -3.3 - (i === 6 ? .3 : 0), z + .5], .19, .03, q, 0); }
  for (const s of [1, -1]) {
    pen(b, 'glaze', 0xf4eedd); ball(b, s * 1.9, 2.05, 1.35, 1.0, fine ? 24 : 10, fine ? 14 : 6); const l = nrm([s * .5, .12, .86]), c = [s * 1.9 + l[0] * .62, 2.05 + l[1] * .62, 1.35 + l[2] * .62], on = d => [c[0] + l[0] * d, c[1] + l[1] * d, c[2] + l[2] * d];
    pen(b, 'glaze', 0x6a3a10); b.cyl(c, on(.33), .76, .56, fine ? 24 : 10, 2); glow(b, 0xe8961c, .4); b.cyl(on(.3), on(.352), .52, .48, fine ? 24 : 10, 2); pen(b, 'glaze', 0x0c0a08); b.cyl(on(.3), on(.38), .24, .22, fine ? 16 : 8, 2);
    pen(b, 'mosaic', 0x1f6f6a); skin(b, [0, 1, 2, 3, 4].map(i => Array.from({ length: 9 }, (_, j) => { const u = (j / 8 - .5) * PI * 1.1, v = 1.65 - i * .27; return [s * 1.9 + sin(u) * sin(v) * 1.08, 2.05 + cos(v) * 1.08, 1.35 + cos(u) * sin(v) * 1.08]; })));
    pen(b, 'mosaic', GOLD); plate(b, [s * 2.1, 3.0, 1.9], [0, .25, -1], [s * .35, 1, 0], [[-.4, 0], [1.2, -.1], [2.6, .5], [3.2, 1.2], [1.8, .9], [.9, .75], [0, .6]], .2);
    pen(b, 'mosaic', 0x1b5a66); ball(b, s * .75, .95, 6.3, .5, fine ? 14 : 7, fine ? 8 : 4); pen(b, 'dark', 0x101418); ball(b, s * .85, 1.0, 6.75, .22, 8, 5);
    pen(b, 'bone', 0xe6d6a6); const q = fine ? 12 : 5, v = fine ? 6 : 3; tube(b, curve([[s * 1.2, 2.5, -1.2], [s * 1.9, 4.4, -2.6], [s * 2.6, 6.2, -3.4], [s * 2.5, 7.8, -5.2]], v), i => lerp(.42, .07, i / (3 * v)), q); tube(b, curve([[s * 1.95, 4.5, -2.65], [s * 2.6, 5.4, -1.2], [s * 2.5, 6.4, -.4]], v), i => lerp(.26, .05, i / (2 * v)), q); tube(b, curve([[s * 2.5, 6.0, -3.3], [s * 3.6, 6.9, -3.0], [s * 3.9, 8.0, -3.5]], v), i => lerp(.2, .04, i / (2 * v)), q);
    pen(b, 'gild', 0xd0a040); tube(b, curve([[s * 1.5, .2, 6.2], [s * 3.4, -.6, 7.4], [s * 5.6, 1.0, 6.4], [s * 6.6, 3.4, 4.6], [s * 6.2, 4.6, 3.2]], fine ? 8 : 3), i => lerp(.2, .03, i / (fine ? 32 : 12)), fine ? 9 : 4);
    pen(b, 'mosaic', 0x3b9a86); plate(b, [s * 2.7, 1.4, -.6], [s * .7, .1, -.7], [0, 1, .1], [[0, -.5], [1.6, -.2], [2.6, .7], [1.5, .9], [0, .6]], .16);
  }
  for (const [q, z, r, l, c] of [[15, -1.9, 2.5, 3.3, RED], [13, -2.9, 2.3, 3.6, 0xdd8a2a], [11, -3.7, 2.0, 3.4, 0xe0b850]]) for (let i = 0; i < q; i++) { const a = i / q * TAU + z, d = [cos(a), sin(a), 0], v = nrm([d[0] * .75, d[1] * .75 + .1, -.8]), u = nrm([-d[1], d[0], 0]); pen(b, 'mosaic', blend(c, 0x5a2010, hash(i, z) * .3)); plate(b, [d[0] * r, .2 + d[1] * r, z], u, v, [[-.42, 0], [.42, 0], [.5, l * .4], [.12, l], [-.1, l * .7], [-.45, l * .35]], .12); }
  pen(b, 'mosaic', 0xdd8a2a); for (let i = 0; i < 5; i++) plate(b, [(i - 2) * .5, -4.5, 6 - abs(i - 2) * .8], [1, 0, 0], [0, -1, -.35], [[-.3, 0], [.3, 0], [.22, 1.2], [0, 2.2 - abs(i - 2) * .3], [-.22, 1.1]], .1); b.at();
}
