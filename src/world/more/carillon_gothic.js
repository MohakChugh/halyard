// Old church walls for Carillon: pointed arches put together from single stones, mouldings that run along them, bundles of shafts,
// courses that have come loose at the top of a wall. at(u, v, d) is a point of a wall as for wall() in carillon_kit.js: to the right, up, outwards from its middle.
// An arch is an opening of wall(): { u, w, y, h, k: 'point' | 'round' }.
import { add, ashlar, ball, clamp, cob, cross, hewn, nrm, rng, rubble, skin, T, tube } from './carillon_kit.js';
import { leaves } from './carillon_prefabs.js';
const { sin, cos, acos, PI, abs, max, min, round, sign } = Math, Q = PI / 2;

// ---- pens: squared field stone for the walls, in four tones, and a finer stone without courses for everything that was carved
export const pale = (b, s = 0, o) => hewn(b, [0xc9cccc, 0xb9bcbf, 0xd5d7d4, 0xadb0b3][s & 3], { wear: .8, moss: .12, seed: s * 7 + 1, ...o });
export const trim = (b, s = 0, o) => cob(b, [0xaba392, 0x9f9787, 0xb5ac9a][abs(round(s)) % 3], { wear: .7, moss: .1, size: .6, seed: s, ...o });

// ---- arches
// a point of an arch drawn r outside of its opening (inside: r < 0), as [across, up]. s: -1 at its left foot, 0 at the tip, 1 at its right foot
export const lancet = (o, r, s) => { const w = o.w; if (o.k === 'round') { const e = w / 2 + r; return [sin(s * Q) * e, o.y + o.h - w / 2 + cos(s * Q) * e]; }
  const k = acos(clamp(w / 2 / (w + r))), a = k * (1 - abs(s)); return [sign(s) * ((w + r) * cos(a) - w / 2), o.y + o.h - w * .866 + (w + r) * sin(a)]; };
// its stones, each by itself, from the front of a wall t thick to its back; m on each side, wide on the face
export const stones = (b, R, at, o, t, m = 9, wide = .36, inner = .03) => {
  for (let i = -m; i < m; i++) { const s0 = (i + .025) / m, s1 = (i + .975) / m, p = t / 2 + .012 + R() * .014, w = wide * (.86 + R() * .28), A = (r, s, d) => { const [x, y] = lancet(o, r, s); return at(o.u + x, y, d); };
    trim(b, R() * 3 | 0, { seed: R() * 40 | 0 });
    for (const g of [1, -1]) { const q = [A(-inner, s0, g * p), A(-inner, s1, g * p), A(w, s1, g * p), A(w, s0, g * p)], e = [q[3], q[2], A(w, s1, g * t / 2), A(w, s0, g * t / 2)]; if (g < 0) { q.reverse(); e.reverse(); } b.quad(...q, undefined, null, true); b.quad(...e); }
    b.quad(A(-inner, s0, p), A(-inner, s0, -p), A(-inner, s1, -p), A(-inner, s1, p), undefined, null, true); } };
// a round moulding along an arch, w thick, r outside of the opening, d from the middle of the wall; foot: how far down it runs at both sides
export const roll = (b, at, o, r, d, w, { n = 10, sides = 7, foot } = {}) => { const P = Array.from({ length: 2 * n + 1 }, (_, i) => { const [x, y] = lancet(o, r, i / n - 1); return at(o.u + x, y, d); });
  if (foot !== undefined) { P.unshift(at(o.u + lancet(o, r, -1)[0], foot, d)); P.push(at(o.u + lancet(o, r, 1)[0], foot, d)); } tube(b, P, w, sides); };
// the moulding that keeps the rain off an arch, on the side of the wall where d = z: r outside of the opening, p proud. back: the side that looks the other way
export const label = (b, at, o, r, p, z, n = 10, wide = .13) => { const g = sign(z), L = [[r, 0], [r + .015, p], [r + wide * .4, p], [r + wide, 0]]; for (let i = -n; i < n; i++) for (let k = 1; k < 4; k++) { const A = (q, s) => { const [x, y] = lancet(o, q[0], s); return at(o.u + x, y, z + g * q[1]); }, c = [A(L[k - 1], i / n), A(L[k - 1], (i + 1) / n), A(L[k], (i + 1) / n), A(L[k], i / n)]; b.quad(...(g > 0 ? c : c.reverse())); } };
// a string course along a wall from u0 to u1 at height y, on the side where d = z, p proud: a slope on top, a hollow below
export const band = (b, at, u0, u1, y, z, p = .14, h = .2) => { const g = sign(z), L = [[-h * .35, .01], [-h * .05, p * .8], [0, p], [h * .3, p], [h * .8, .01]], n = max(1, round((u1 - u0) / 3)); for (let i = 0; i < n; i++) for (let k = 1; k < 5; k++) { const a = u0 + (u1 - u0) * i / n, c = u0 + (u1 - u0) * (i + 1) / n, q = [at(a, y + L[k - 1][0], z + g * L[k - 1][1]), at(c, y + L[k - 1][0], z + g * L[k - 1][1]), at(c, y + L[k][0], z + g * L[k][1]), at(a, y + L[k][0], z + g * L[k][1])]; b.quad(...(g > 0 ? q : q.reverse())); }
  for (const [u, e] of [[u0, -1], [u1, 1]]) { const P = L.map(([v, d]) => at(u, y + v, z + g * d)); for (let i = 1; i < 4; i++) e * g > 0 ? b.tri(P[0], P[i], P[i + 1]) : b.tri(P[0], P[i + 1], P[i]); } };
// a shaft at (x, z), its foot at y, h high to the top of its capital, r thick
export const shaft = (b, x, z, r, h, y = 0, s = 0, n = 14) => { trim(b, s); b.lathe([[r * 1.9, y - .8], [r * 1.9, y + r * .55], [r * 1.78, y + r * .66]], 8, x, z);
  b.lathe([[r * 1.76, y + r * .62], [r * 1.78, y + r * .95], [r * 1.34, y + r * 1.12], [r * 1.4, y + r * 1.5], [r * 1.02, y + r * 1.72]], n, x, z);
  ashlar(b, [0xb0a896, 0xa69e8e, 0xb9b09e][abs(round(x * 3 + z)) % 3], { wear: .9, moss: .12, seed: round(x * 5 + z * 3) }); b.lathe([[r, y + r * 1.65], [r * .97, y + h - r * 2.3]], n, x, z); trim(b, s + 1);
  b.lathe([[r * .97, y + h - r * 2.36], [r * 1.17, y + h - r * 2.2], [r * 1.0, y + h - r * 2.04], [r * 1.14, y + h - r * 1.2], [r * 1.62, y + h - r * .5], [r * 1.86, y + h - r * .34], [r * 1.86, y + h - r * .02]], n, x, z); b.cyl([x, y + h - r * .1, z], [x, y + h + .002, z], r * 1.84, r * 1.84, n, 2); };
// the leaves of its capital, for whoever stands close by
export const leafage = (b, x, z, r, h, y = 0, n = 8) => { trim(b, 2); const K = [[1.05, 2.0], [1.16, 1.4], [1.5, .74], [1.84, .58], [1.86, .84]], W = [.3, .36, .34, .24, .02]; for (let i = 0; i < n; i++) { const a = (i + .5) / n * T, c = cos(a), s = sin(a); skin(b, 2, 4, (u, v) => { const j = round(v * 4), g = 1 - 2 * u, w = W[j] * g * r, k = (K[j][0] + (g ? 0 : .07)) * r; return [x + c * k + s * w, y + h - r * K[j][1], z + s * k - c * w]; }); } };

// ---- what time leaves of a wall: courses of stones from v0 upwards, each only where top(u) is still above it. The last ones lie loose and show what the wall is filled with.
// from(u): the wall below ends there. Gives back where something could grow: [u, height, half the depth]. b = null: only that
export const crumble = (b, seed, at, u0, u1, v0, top, t, { h = .3, size = 1, from } = {}) => { const R = rng(seed), out = [], e = t / 2;
  const put = (a, c, y0, y1, d0, d1, lean, ends) => { const g = .006, P = (x, y, d) => at(x + (y - y0) * lean, y, d); b.quad(P(a + g, y0, d1), P(c - g, y0, d1), P(c - g, y1, d1), P(a + g, y1, d1), undefined, null, true); b.quad(P(c - g, y0, d0), P(a + g, y0, d0), P(a + g, y1, d0), P(c - g, y1, d0), undefined, null, true);
    if (!ends) return; b.quad(P(a + g, y1, d1), P(c - g, y1, d1), P(c - g, y1, d0), P(a + g, y1, d0), undefined, null, true); b.quad(P(c - g, y0, d1), P(c - g, y0, d0), P(c - g, y1, d0), P(c - g, y1, d1)); b.quad(P(a + g, y0, d0), P(a + g, y0, d1), P(a + g, y1, d1), P(a + g, y1, d0)); };
  for (let v = v0, j = 0; j < 90; v += h, j++) { let u = u0 - R() * .3, any = false;
    while (u < u1) { const l = (.3 + R() * .42) * size, a = max(u0, u), c = min(u1, u + l), m = (a + c) / 2, k = [R(), R(), R(), R(), R()], rest = top(m) + (k[0] - .5) * h * 1.7 - v; u += l; if (c - a < .1 || rest < h * .5) { if (rest > -h * 2) any = true; continue; } any = true; if (from && v + h * .7 < from(m)) continue;
      const last = rest < h * 1.5, y1 = v + h - .007, s = (k[1] - .5) * .03, pen = () => pale(b, k[2] * 4 | 0, { seed: k[3] * 30 | 0 }); if (last) out.push([m, v + h * .75, e]); if (!b) continue;
      if (!last) { pen(); put(a, c, v, y1, -e * (.96 + k[4] * .08) + s, e * (.96 + k[1] * .08) + s, 0, rest < h * 2.7); continue; }
      rubble(b, 0xa39c8c, { moss: .3, seed: k[3] * 9 | 0 }); put(a, c, v, v + h * (.35 + k[4] * .4), -e * .7, e * .7, 0, 1); pen(); if (k[2] > .12) put(a + k[1] * .05, c, v, y1 - k[4] * .09, e * (.3 + k[3] * .2), e * (1 + (k[1] - .4) * .1), (k[4] - .5) * .16, 1); if (k[3] > .2) put(a, c - k[2] * .06, v, y1 - k[1] * .1, -e * (1 + (k[4] - .4) * .1), -e * (.3 + k[2] * .2), (k[3] - .5) * .16, 1); }
    if (!any) break; } return out; };
// a wall that broke off here: its courses stick out one more, one less. dir: which way
export const teeth = (b, seed, at, u, dir, v0, v1, t) => { const R = rng(seed), h = .3; for (let v = v0; v < v1; v += h) { const l = .05 + R() * .4, half = R(), d0 = half > .7 ? -t * .1 : -t / 2 * .97, d1 = half < .2 ? t * .1 : t / 2 * .97, a = dir > 0 ? u - .1 : u - l, c = dir > 0 ? u + l : u + .1;
  pale(b, R() * 4 | 0, { seed: R() * 30 | 0 }); const P = (x, y, d) => at(x, y, d), y1 = v + h - .006; b.quad(P(a, v, d1), P(c, v, d1), P(c, y1, d1), P(a, y1, d1), undefined, null, true); b.quad(P(c, v, d0), P(a, v, d0), P(a, y1, d0), P(c, y1, d0), undefined, null, true); b.quad(P(a, y1, d1), P(c, y1, d1), P(c, y1, d0), P(a, y1, d0));
  b.quad(P(a, v, d0), P(c, v, d0), P(c, v, d1), P(a, v, d1)); if (dir > 0) b.quad(P(c, v, d1), P(c, v, d0), P(c, y1, d0), P(c, y1, d1), undefined, null, true); else b.quad(P(a, v, d0), P(a, v, d1), P(a, y1, d1), P(a, y1, d0), undefined, null, true); } };
// ivy: a stem that forks, leaves close to the stone. n: where the wall looks
export const ivy = (b, R, o, w, h, n, m) => { const s = nrm([n[2], 0, -n[0]]); b.scan('bark', 0x6a5a48, { own: true, wear: 0 }); for (let k = 0; k < 4; k++) { let p = add(add(o, s, (k - 1.5) * w * .12), n, .04), P = [p]; for (let i = 1; i < 7; i++) { p = add(add(o, s, (k - 1.5) * w * (.12 + i * .045) + (R() - .5) * .3), [0, 1, 0], h * i / 6.4 * (.75 + (k % 3) * .12)); P.push(add(p, n, .04)); } tube(b, P, t => .05 * (1 - t * .8) * (h > 5 ? 1.3 : 1), 5); }
  for (let i = 0; i < 5; i++) { const t = (i + .5) / 5; leaves(b, R, add(add(o, [0, 1, 0], h * t), n, .1), [abs(s[0]) * w * (1.1 - t * .5) + .2, h * .26, abs(s[2]) * w * (1.1 - t * .5) + .2], m / 5 | 0, .34, { n, fall: .16 }); } };
// the head of a cat, carved where a moulding ends: o where it comes out of the wall, n the way it looks, r its size. sly: one eye shut
export const cathead = (b, o, n, r, sly = 0) => { const x = nrm(cross([0, 1, 0], n)), P = (u, v, d) => add(add(add(o, x, u * r), [0, 1, 0], v * r), n, d * r), c = P(0, 0, .55); trim(b, 1); ball(b, ...c, r, 11, 7); ball(b, ...P(.34, -.32, 1.3), r * .36, 7, 4); ball(b, ...P(-.34, -.32, 1.3), r * .36, 7, 4); ball(b, ...P(0, -.12, 1.55), r * .14, 5, 3);
  for (const s of [1, -1]) { const p = [P(s * .2, .8, .6), P(s * .86, .5, .6), P(s * .78, 1.42, .45), P(s * .5, .6, .1)]; for (const [i, j, k] of [[0, 1, 2], [1, 3, 2], [3, 0, 2]]) s > 0 ? b.tri(p[i], p[j], p[k]) : b.tri(p[j], p[i], p[k]); }
  b.s(0x3a362e, .95); for (const s of [1, -1]) if (sly && s > 0) b.bar(P(s * .2, .2, 1.5), P(s * .56, .26, 1.34), r * .06); else ball(b, ...P(s * .38, .22, 1.36), r * .13, 5, 3); };
