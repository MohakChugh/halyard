// Out in the bay. Old Nod: an island that is a turtle. Grass and trees grow on its shell, somebody lives on top, there is a way in at the back, and when one scratches its neck it lifts its head.
import { rng, lerp, clamp, smooth } from '../../core/util.js';
import { add, pen, glow, skin, tube, curve, leaves, boulder, blend, chance, nrm, cross, sin, cos, atan2, hypot, min, max, abs, sqrt, floor, round, PI, TAU, SEA } from './hanlu_kit.js';
import { settle } from './hanlu_house.js';
export const TURTLE = [-300, 3050];
// ---- the shell. Everything about the turtle is measured from its middle at the water line; its head looks towards -z, to the town
const A = 20, B = 23.5, FLAT = 12.6, wide = z => A * (1 - .1 * z / B), out = (x, z) => hypot(x / wide(z), z / B);
// its plates: five along the back, four at each side, a row round the edge. [x, z, how large]
const PLATES = [[0, -18.4, 1], [0, -9.4, 1.15], [0, 0, 1.15], [0, 9.2, 1.1], [0, 17.6, .95], ...[1, -1].flatMap(s => [[s * 11, -13, 1.1], [s * 12.2, -4.3, 1.15], [s * 11.6, 4.6, 1.15], [s * 9.4, 12.8, 1.05]]), ...Array.from({ length: 24 }, (_, i) => { const a = (i + .5) / 24 * TAU; return [cos(a) * wide(sin(a) * B) * .94, sin(a) * B * .94, .5]; })];
const plateAt = (x, z) => { let a = 1e9, c = 1e9, n = 0; for (let i = 0; i < PLATES.length; i++) { const p = PLATES[i], d = hypot(x - p[0], z - p[1]) / p[2]; if (d < a) { c = a; a = d; n = i; } else if (d < c) c = d; } return [n, (c - a) * (PLATES[n][2] > .6 ? 1 : .6), a]; };
const dome = r => .9 + 13.2 * max(0, 1 - r ** 2.2) ** .62;
// over the neck the edge is arched
const arch = (x, z) => 3.3 * smooth(.40, .10, abs(atan2(x, -z))) * smooth(.74, 1, out(x, z));
// height of the shell above the water at (x, z). fine: with the seams between the plates and the rings they have grown
export function shell(x, z, fine = 1) {
  const r = out(x, z), t = smooth(.34, .2, r), y = lerp(dome(min(1, r)), FLAT, t) + arch(x, z); if (!fine) return y;
  const [n, e, d] = plateAt(x, z), k = 1 - t, g = smooth(.08, 1.0, e), ring = e * 1.5, f = ring - floor(ring);
  return y + k * ((g - 1) * .8 + (1 - min(1, d / 8)) * .3 * (PLATES[n][2] > .6 ? 1 : .2) + (smooth(0, .3, f) - f) * .13 * g + (chance(x * .5, 4, z * .5) - .5) * .32 + (chance(x * 1.7, 9, z * 1.7) - .5) * .12) * (r > .97 ? .4 : 1);
}
// earth and grass have filled the seams: how high they stand in them, and what one treads on
const FILL = .40, tread = (x, z) => max(shell(x, z), shell(x, z, 0) - FILL);
// where the chamber lies, how one gets in, and its floor
const DEN = [3.2, 7.4], MOUTH = [11.2, 19.6], WAY = nrm([MOUTH[0] - DEN[0], 0, MOUTH[1] - DEN[1]]), REACH = hypot(MOUTH[0] - DEN[0], MOUTH[1] - DEN[1]);
const along = (x, z) => [(x - DEN[0]) * WAY[0] + (z - DEN[1]) * WAY[2], -(x - DEN[0]) * WAY[2] + (z - DEN[1]) * WAY[0]]; // towards the way out, and across
const denFloor = (x, z) => { const [a, c] = along(x, z); return lerp(.45, -3.3, smooth(-2.4, 4.6, a + .06 * c * c)) + (chance(x * .8, 2, z * .8) - .5) * .18; };
const inDen = (x, z, o = 0) => { const [a, c] = along(x, z); return hypot(a, c) < 8.2 + o || a > 0 && a < REACH + 4 && abs(c) < 2.3 + o; };
const roofDen = (x, z) => { const [a, c] = along(x, z), r = hypot(a, c); return r < 8.3 ? 6.5 - 4.4 * (r / 8.3) ** 3 : 2.3; };

// a corner of the net that comes to lie beside a seam between two plates is moved onto it (g: how wide a mesh is), so that the seams run clean
function onSeam(x, z, g) {
  const d = PLATES.map((p, i) => [hypot(x - p[0], z - p[1]) / p[2], i]).sort((a, b) => a[0] - b[0]), [a, c] = d, p = PLATES[a[1]], q = PLATES[c[1]], f = c[0] - a[0], gx = (x - q[0]) / (q[2] * q[2] * c[0] || 1) - (x - p[0]) / (p[2] * p[2] * a[0] || 1), gz = (z - q[1]) / (q[2] * q[2] * c[0] || 1) - (z - p[1]) / (p[2] * p[2] * a[0] || 1), l = gx * gx + gz * gz, r = out(x, z);
  if (l > .01 && f / sqrt(l) < g * .52 && r < .97 && r > .3) { x -= gx * f / l; z -= gz * f / l; } return [x, shell(x, z), z];
}

function turtle(b, N = 112) {
  const P = Array.from({ length: N + 1 }, (_, i) => Array.from({ length: N + 1 }, (_, j) => { const u = j / N * 2 - 1, v = i / N * 2 - 1, X = u * sqrt(1 - v * v / 2), Z = v * sqrt(1 - u * u / 2), z = Z * B, x = X * wide(z); return onSeam(x, z, B * 2 / N); }));
  const deep = (i, j) => plateAt(P[i][j][0], P[i][j][2])[1], hole = (x, z, y) => { const [a, c] = along(x, z); return a > REACH - 3.2 && abs(c) < 2.0 && y < 3.4; };
  const dye = (x, y, z) => { const [n, e] = plateAt(x, z), r = out(x, z), k = chance(n * 3.7, 1, n), g = chance(x * .19, 3, z * .19), f = chance(x * 1.5, 7, z * 1.5); let c = blend(blend(0x91876b, 0x6d6950, k), 0x55604a, g * .55); c = blend(c, 0xb8ad86, smooth(1.0, 2.8, e) * (.25 + .4 * f)); c = blend(c, 0x4a4c30, smooth(1.0, .3, e) * .35); return y < 1.7 ? blend(c, 0x333a2c, smooth(1.7, .5, y) * .8) : c; };
  pen(b, 'rock', 0x857d66, { moss: .42 }); skin(b, P, { side: -1, flip: (i, j) => deep(i, j + 1) + deep(i + 1, j) < deep(i, j) + deep(i + 1, j + 1), dye: (i, j) => dye(...P[i][j]), hole: (i, j) => hole((P[i][j][0] + P[i + 1][j + 1][0]) / 2, (P[i][j][2] + P[i + 1][j + 1][2]) / 2, P[i][j][1]) });
  // what lies in the seams, and the lawn on top; both dip under the shell where they end, so that their edges are clean
  const NF = 46, F = Array.from({ length: NF + 1 }, (_, i) => Array.from({ length: NF + 1 }, (_, j) => { const u = j / NF * 2 - 1, v = i / NF * 2 - 1, z = v * sqrt(1 - u * u / 2) * B * .985, x = u * sqrt(1 - v * v / 2) * wide(z) * .985; return [x, shell(x, z, 0) - FILL + (chance(x * 1.3, 3, z * 1.3) - .5) * .18, z]; })); b.scan('grass', 0x55662e, { own: true, size: .9, wear: 0, rough: .95 }); skin(b, F, { side: -1, dye: (i, j) => blend(0x46552a, blend(0x74733c, 0x5a4a32, chance(F[i][j][0] * .5, 5, F[i][j][2] * .5)), chance(i * .7, j * .7, 2) * .8), hole: (i, j) => out(F[i][j][0], F[i][j][2]) < .16 || hole((F[i][j][0] + F[i + 1][j + 1][0]) / 2, (F[i][j][2] + F[i + 1][j + 1][2]) / 2, F[i][j][1] - .5) });
  const lawn = Array.from({ length: 12 }, (_, i) => Array.from({ length: 48 }, (_, j) => { const a = -j / 48 * TAU, rr = i / 11 * .335, e = .265 + chance(cos(a) * 2 + 5, 1, sin(a) * 2 + 5) * .045, z = sin(a) * rr * B, x = cos(a) * rr * wide(z); return [x, shell(x, z, 0) + lerp(.045, -.35, smooth(e, e + .03, rr)) + (chance(x * 1.1, 2, z * 1.1) - .5) * .05, z]; })); b.scan('grass', 0x5a6c30, { own: true, size: 1.1, wear: 0, rough: .95 }); skin(b, lawn, { wrap: 1, dye: (i, j) => { const [x, , z] = lawn[i][j]; return blend(blend(0x4e662a, 0x707c3e, chance(x * .35, 6, z * .35)), 0x6e5c3a, smooth(.62, .85, chance(x * .8, 1, z * .8)) * .6); } });
  // the edge, thick and scalloped, and what is under water
  const M = N * 2, E = Array.from({ length: M }, (_, k) => { const s = floor(k / (M / 4)), t = (k % (M / 4)) / (M / 4) * N, i = round(t), p = s === 0 ? P[0][i] : s === 1 ? P[i][N] : s === 2 ? P[N][N - i] : P[N - i][0]; return p; });
  const rows = [[1, 0], [1.035, -.28], [1.05, -.75], [1.03, -1.3], [.95, -2.8], [.8, -4.3], [.5, -5.4], [.02, -5.8]].map(([s, dy], i) => E.map(p => { const [, e] = plateAt(p[0], p[2]), w = i && i < 4 ? smooth(.5, .05, e) * .5 : 0; return [p[0] * s - p[0] / A * w, i ? .9 + dy + arch(p[0] * .999, p[2] * .999) * (i < 4 ? 1 : i < 5 ? .55 : 0) : p[1], p[2] * s - p[2] / B * w]; }));
  pen(b, 'rock', 0x5f5a48, { moss: .1 }); skin(b, rows, { wrap: 1, side: 1, dye: (i, j) => { const p = rows[i][j], c = blend(0x7d7560, 0x4a4a38, chance(p[0] * .7, p[1], p[2] * .7)); return i > 3 ? blend(c, blend(0x5d6647, 0xb8ae88, .3), smooth(.55, .3, abs(atan2(p[0], -p[2])))) : p[1] < .3 ? blend(c, 0x333a2c, .7) : c; }, hole: (i, j) => { const p = rows[i][j]; return hole(p[0] * .99, p[2] * .99, 0) && p[1] > -3.6; } });
  // the tail
  pen(b, 'rock', 0x6d6a50, { moss: .3 }); tube(b, curve([[-4, -.6, 21], [-5, -.5, 25], [-6.6, -.9, 28.5], [-7.4, -1.6, 31]], 5), i => max(.12, 1.9 - i * .125), 12);
}
const turtleFar = b => { const N = 26, P = Array.from({ length: N + 1 }, (_, i) => Array.from({ length: N + 1 }, (_, j) => { const u = j / N * 2 - 1, v = i / N * 2 - 1, z = v * sqrt(1 - u * u / 2) * B, x = u * sqrt(1 - v * v / 2) * wide(z); return [x, shell(x, z, 0) - smooth(.9, .1, plateAt(x, z)[1]) * .5, z]; })); pen(b, 'rock', 0x857d66, { moss: .42 }); skin(b, P, { side: -1, dye: (i, j) => { const [x, , z] = P[i][j], [n, e] = plateAt(x, z); return blend(blend(blend(0x91876b, 0x6d6950, chance(n * 3.7, 1, n)), 0x55604a, .3), 0x363a20, smooth(1.4, .2, e) * .7); } }); const e = Array.from({ length: 32 }, (_, i) => { const a = -i / 32 * TAU, z = sin(a) * B; return [cos(a) * wide(z), .9, z]; }); pen(b, 'rock', 0x4f4c3c); skin(b, [e, e.map(p => [p[0] * 1.05, .2, p[2] * 1.05]), e.map(p => [p[0], -2.5, p[2]])], { wrap: 1 }); };

// the hollow inside: walls of old shell set with buttons, a beach, a pool that goes out under the edge
function den(b) {
  const R = rng(1907), n = 40, up = [WAY[2], 0, -WAY[0]], at = (r, a, y) => [DEN[0] + cos(a) * r, y, DEN[1] + sin(a) * r], a0 = atan2(WAY[2], WAY[0]);
  const rows = [[7.7, -4.2], [8.1, -2.4], [8.3, -.6], [8.2, .9], [7.9, 2.2], [7.2, 3.7], [5.9, 5.1], [4.1, 6.0], [2, 6.5], [.01, 6.7]].map(([r, y], i) => Array.from({ length: n }, (_, j) => { const a = a0 + j / n * TAU, q = (chance(cos(a) * 2.6 + 5, y * .5, sin(a) * 2.6) - .5) * 1.1 * (i < 9 ? 1 : 0); return at(max(.01, r + q), a, y + q * .3); }));
  pen(b, 'rock', 0x8a7f6a, { moss: .15, wear: .8 }); skin(b, rows, { wrap: 1, side: 1, dye: (i, j) => blend(blend(0x9a8c74, 0x5d5a4c, chance(j * .5, i * .7, 3)), 0x4a6a62, i < 3 ? .6 : i < 4 ? .3 : 0), hole: (i, j) => i < 4 && (j < 2 || j > n - 3) });
  // the way in: an arch, half of it under water
  const arch = Array.from({ length: 23 }, (_, i) => { const g = i / 22 * PI; return [cos(g) * 2.45, i === 0 || i === 22 ? -4.2 : -.2 + sin(g) * 2.55]; }), W = Array.from({ length: 15 }, (_, i) => { const s = 6.4 + i * (REACH + 1.2 - 6.4) / 14, flare = max(0, i - 11) * .09; return arch.map(([c, y], j) => { const q = (chance(s * .9, j * .42, 4) - .5) * .5 + (chance(s * 2.3, j * 1.1, 8) - .5) * .16 + flare; return [DEN[0] + WAY[0] * s - up[0] * (c + q * sign(c)), y + (j && j < 22 ? q * .5 : 0), DEN[1] + WAY[2] * s - up[2] * (c + q * sign(c))]; }); });
  pen(b, 'rock', 0x6d6654, { moss: .2, wear: .8 }); skin(b, W, { side: -1, dye: (i, j) => blend(blend(0x857a66, 0x565344, chance(i * .5, j * .4, 6)), 0x3c5a50, smooth(.5, -.4, W[i][j][1]) * .7) });
  for (let i = 0; i < 17; i++) { const g = (i + .5) / 17 * PI, c = cos(g) * 2.75, y = -.35 + sin(g) * 2.95, s = REACH + .95; pen(b, 'rock', [0x8d8570, 0x77705c, 0x9a917a][i % 3], { moss: .6 }); boulder(b, DEN[0] + WAY[0] * s - up[0] * c, y, DEN[1] + WAY[2] * s - up[2] * c, .52 + (i * 7 % 5) * .06, i + 60, 12, 8, .85); }
  { const Q = rng(77); for (let i = 0; i < 9; i++) { const c = (Q() - .5) * 3.6, s = REACH + 1.35, y = 2.55 - c * c * .16, l = .5 + Q() * .9; for (let k = 0; k < 4; k++) leaves(b, DEN[0] + WAY[0] * s - up[0] * c, y - k * l / 4, DEN[1] + WAY[2] * s - up[2] * c, .3, l / 3, .3, 4, .17, Q, [96, 132, 58]); } }
  // the floor: sand that slopes into the water
  const F = Array.from({ length: 21 }, (_, i) => Array.from({ length: 21 }, (_, j) => { const u = j / 10 - 1, v = i / 10 - 1, x = DEN[0] + u * sqrt(1 - v * v / 2) * 8.4, z = DEN[1] + v * sqrt(1 - u * u / 2) * 8.4; return [x, denFloor(x, z), z]; })); pen(b, 'earth', 0xc8b488, { own: true }); skin(b, F, { side: -1, dye: (i, j) => blend(0xcdb98c, 0x6a6048, smooth(.2, -.4, F[i][j][1])) });
  // buttons: whoever had a wish has sewn one on. Mother of pearl, horn, brass, glass, all with their holes
  const button = (p, o, r, c, lit) => { const q = i => [0, 1, 2].map(k => p[k] + o[k] * i); lit ? glow(b, c, .5) : pen(b, 'glaze', c, { rough: .16 }); const nn = r > .16 ? 14 : 9; b.cyl(q(-.05), q(.05 * r / .2), r, r * .97, nn, 2); lit ? glow(b, blend(c, 0xffffff, .3), .5) : pen(b, 'glaze', blend(c, 0xffffff, .25), { rough: .16 }); const s = nrm(cross(abs(o[1]) > .9 ? [1, 0, 0] : [0, 1, 0], o)), t = cross(o, s), ring = i => Array.from({ length: nn }, (_, k) => { const a = k / nn * TAU, e = q(i[1]); return [0, 1, 2].map(m => e[m] + (s[m] * cos(a) + t[m] * sin(a)) * i[0]); }), h = .05 * r / .2; skin(b, [ring([r, h - .01]), ring([r * .97, h + .02]), ring([r * .8, h + .025]), ring([r * .72, h])], { wrap: 1 }); pen(b, 'dark', 0x1a1512); for (const [e, g] of r > .16 ? [[.26, .26], [-.26, .26], [.26, -.26], [-.26, -.26]] : [[.3, 0], [-.3, 0]]) { const m = q(h + .004), z = [0, 1, 2].map(k => m[k] + (s[k] * e + t[k] * g) * r); b.cyl(z, [0, 1, 2].map(k => z[k] + o[k] * .003), r * .11, r * .11, 6, 2); } };
  for (let i = 0; i < 150; i++) {
    const y = 1.0 + R() ** 1.4 * 4.2, a = a0 + .5 + R() * (TAU - 1), k = clamp((y - 1) / 5.7), r = 8.2 - 4.6 * k ** 2.6, p = at(r - .12 - (chance(cos(a) * 2.6 + 5, y * .5, sin(a) * 2.6) - .5) * -1.0, a, y), o = nrm([-cos(a), -.2 - k * .9, -sin(a)]), lit = i % 13 === 0; button(p, o, lit ? .26 : .07 + R() ** 2.4 * .3, lit ? [0xf0c878, 0x8fd8c8, 0xf0a890][i % 3] : [0xe8e2d4, 0xd8e0e0, 0x3f6f9a, 0xb8452e, 0xc8a24a, 0x5a8a6a, 0x7a4a6a, 0x4a3528][floor(R() * 8)], lit);
  }
  // the red thread that leads in from outside, and the needle it hangs on
  const T = [...Array.from({ length: 9 }, (_, i) => { const s = REACH + 1.4 - i * 1.6, c = 2.1 - (s < 7 ? (7 - s) * .5 : 0); return [DEN[0] + WAY[0] * s - up[0] * c, 1.15 + (i & 1) * -.16 + (s < 7 ? .3 : 0), DEN[1] + WAY[2] * s - up[2] * c]; }), at(6.6, a0 + PI * .8, 1.7), at(6.2, a0 + PI, 2.25)]; pen(b, 'cloth', 0xb8281e); tube(b, curve(T, 6), .02, 6);
  const nd = at(5.6, a0 + PI, 0), dir = [WAY[0] * .22, -.95, WAY[2] * .22]; pen(b, 'tin', 0xc8ccd0, { rough: .2 }); tube(b, Array.from({ length: 12 }, (_, i) => [0, 1, 2].map(k => nd[k] + (k === 1 ? 2.9 : 0) + dir[k] * i * .24 - (k === 1 ? 0 : WAY[k] * .5))), i => i < 9 ? .05 : .05 * (12 - i) / 4, 8);
}
const sign = v => v < 0 ? -1 : 1;

// ---- what moves of it: neck, head, eyelids, flippers. Drawn looking along +z, from the joint they turn on
const SKIN = (x, y, z, s = 1.05, warm = 0) => { const P = [x / s, y / s, z / s], c = P.map(floor); let a = 9, e = 9, id = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const q = [c[0] + i, c[1] + j, c[2] + k], h = m => chance(q[0] * 7.13 + m, q[1] * 5.71 + m * 3, q[2] * 6.37), d = hypot(q[0] + .1 + h(.5) * .8 - P[0], q[1] + .1 + h(9.5) * .8 - P[1], q[2] + .1 + h(17.5) * .8 - P[2]); if (d < a) { e = a; a = d; id = q[0] * 3 + q[1] * 5 + q[2] * 7; } else if (d < e) e = d; } const k = smooth(.03, .16, e - a), t = chance(id * .77, 2, id * .31); return [k, blend(0x9a9570, blend(blend(0x4f5a3c, 0x3f4a40, t), 0x7a6a42, warm), k * (.82 + .18 * t))]; };
const HEAD = [[-1.5, 1.9, 1.7, -1.8], [-.4, 2.5, 2.3, -2.2], [1.1, 3.1, 2.85, -2.5], [2.6, 3.4, 3.1, -2.65], [4.1, 3.3, 3.0, -2.6], [5.4, 2.85, 2.65, -2.4], [6.6, 2.2, 2.05, -2.15], [7.6, 1.6, 1.4, -2.0], [8.4, 1.05, .75, -1.95], [9.0, .6, .12, -1.98], [9.35, .22, -.55, -1.9]];
const hAt = (z, g) => { let i = 0; while (i < HEAD.length - 2 && HEAD[i + 1][0] < z) i++; const p = HEAD[i], q = HEAD[i + 1], t = clamp((z - p[0]) / (q[0] - p[0])), f = t * t * (3 - 2 * t) * .5 + t * .5, w = lerp(p[1], q[1], f), u = lerp(p[2], q[2], f), d = lerp(p[3], q[3], f), c = cos(g), s = sin(g); return [sign(c) * abs(c) ** .86 * w, s > 0 ? lerp(-.35, u, s ** .92) : lerp(-.35, d, abs(s) ** .8), z]; };
const EYE = [2.62, .78, 5.25];
function head(b, fine = 1) {
  const n = fine ? 60 : 12, m = fine ? 58 : 12, P = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n }, (_, j) => { const z = lerp(-1.5, 9.35, i / m), p = hAt(z, -j / n * TAU), l = hypot(p[0], p[1]) || 1, horn = smooth(6.4, 7.4, z), k = fine ? (SKIN(...p)[0] - 1) * .09 * (1 - horn) + (chance(p[0] * .8, p[1] * .8, z * .8) - .5) * .14 : 0; const s = hypot(p[0] - sign(p[0]) * EYE[0], p[1] - EYE[1], z - EYE[2]), brow = fine ? smooth(1.45, .95, s) * (p[1] > EYE[1] + .35 ? .2 : -.16) : 0; return [p[0] + (p[0] / l) * (k + brow), p[1] + p[1] / l * k, z]; }));
  pen(b, 'rock', 0x5d6647, { moss: .25, wear: .2, rough: .7 }); skin(b, P, { wrap: 1, dye: (i, j) => { const p = P[i][j], horn = smooth(6.3, 7.3, p[2]), [, c] = fine ? SKIN(...p) : [0, 0x566042]; return blend(blend(c, 0xc9c096, smooth(-.9, -2.0, p[1]) * .55), blend(0xa98f56, 0x5f4c2c, chance(p[0] * 2.5, p[1] * 2, 3)), horn * .9); } });
  pen(b, 'rock', 0xa98f56, { own: true }); const tip = P.at(-1), o = b.v([0, -1.2, 9.42], [0, 0, 1]); for (let j = 0; j <= n; j++) { b.v(tip[(n - j) % n], [0, 0, 1]); if (j) b.I.push(o, o + j, o + j + 1); }
  // the mouth: a line that seems to smile
  pen(b, 'dark', 0x1d1a12); for (const s of [1, -1]) tube(b, Array.from({ length: 15 }, (_, i) => { const z = 9.3 - i * .36, g = -.16 - .12 * sin(i / 14 * PI) + (i > 10 ? (i - 10) * .05 : 0), p = hAt(z, g); return [s * (abs(p[0]) + .012), p[1], z]; }), i => i > 12 ? .025 : .05, 5);
  for (const s of [1, -1]) { const p = hAt(8.75, .95); b.at(s * .34, p[1] + .02, 8.72, s * .5, .9); b.lathe([[.15, -.05], [.13, .03], [0, .01]], 10); b.at(); }
  // the eyes: amber, with a ring of gold and a black middle
  for (const s of [1, -1]) {
    b.at(s * EYE[0], EYE[1], EYE[2], s * 1.12, PI / 2); const r = .86, L = (a0, a1, k, c, ro) => { pen(b, 'glaze', c, { rough: ro }); b.lathe(Array.from({ length: k + 1 }, (_, i) => { const a = lerp(a1, a0, i / k); return [sin(a) * r, cos(a) * r]; }), fine ? 28 : 10); };
    L(0, .27, 3, 0x0b0908, .05); L(.27, .52, 3, 0xd08a1e, .07); L(.52, .60, 1, 0x6a3a0c, .07); L(.60, .95, 2, 0x2a2016, .12); L(.95, 1.6, 4, 0x3a3a28, .5);
    if (fine) for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + chance(i, s, 1) * .2, q = (e, k) => [sin(e) * cos(a) * k, cos(e) * k, sin(e) * sin(a) * k]; pen(b, 'glaze', i & 1 ? 0xf0b43a : 0x8a4a10, { rough: .1 }); b.bar(q(.28, r + .002), q(.44 + (i % 3) * .03, r + .002), .022, .006); }
    b.at();
  }
}
// neck: folds of skin. From its joint in the shell, 9 m long
const neck = (b, fine = 1) => { const n = fine ? 44 : 10, m = fine ? 46 : 5, P = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n }, (_, j) => { const t = i / m, z = -2 + t * 11.4, a = -j / n * TAU, w = lerp(3.0, 2.35, smooth(0, .8, t)), f = fine ? .16 * sin(z * 3.4 + sin(a * 3) * .7 + chance(a * 2, z * .3, 1) * 3) * smooth(1, .75, t) + (SKIN(cos(a) * w, sin(a) * w, z, .9)[0] - 1) * .06 : 0; return [cos(a) * (w + f), sin(a) * (w * .84 + f), z]; })); pen(b, 'rock', 0x5d6647, { moss: .2, wear: .2, rough: .75 }); skin(b, P, { wrap: 1, dye: (i, j) => { const p = P[i][j]; return blend(blend(fine ? SKIN(p[0], p[1], p[2], .9)[1] : 0x5f6646, 0xc4bb92, smooth(-.3, -1.8, p[1]) * .7), 0x2f3423, (.5 + .5 * sin(p[2] * 3.4 + PI)) * .25); } }); };
// an eyelid: a cap over the eyeball that rolls down over it
const lid = b => { const n = 22, m = 8, P = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n }, (_, j) => { const e = 1.42 - i / m * 1.42, a = -j / n * TAU, r = .93 + (i === 0 ? -.02 : 0) + .025 * sin(e * 14); return [sin(e) * cos(a) * r, cos(e) * r, sin(e) * sin(a) * r]; })); pen(b, 'rock', 0x59613f, { moss: 0, wear: .1, rough: .6 }); skin(b, P, { wrap: 1, dye: i => i < 1 ? 0x2f2f20 : blend(0x69704a, 0x4a5238, (i & 1) * .6) }); };
// a flipper from its shoulder outwards along x. l: how long, w: how broad, s: which side; the front edge is thick and set with larger scales
const fin = (l, w, s, fine) => b => {
  const n = fine ? 44 : 9, m = fine ? 18 : 4, at = (t, v, up) => { const c = w * (.42 + .75 * t * (1 - t) * 2.2) * (1 - t ** 4 * .86), bend = -2.4 * t * t * w / 5, x = l * t, z = bend + (v - .38) * c * -1, th = (1 - t * .8) * (.55 * w / 5) * sin(clamp(v * .96 + .02) * PI) ** .6 * (1.25 - v * .7), k = fine ? (SKIN(x, 0, z, .8)[0] - 1) * .06 : 0; return [s * x, up * (th + k) - t * t * .7, z]; };
  for (const up of [1, -1]) { const P = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => at(i / n, j / m, up))); pen(b, 'rock', 0x4f583f, { moss: .15, wear: .2, rough: .65 }); skin(b, P, { side: up * s, dye: (i, j) => blend(fine ? SKIN(P[i][j][0], 0, P[i][j][2], .8)[1] : 0x505a40, up < 0 ? 0xc4bb92 : 0x505a40, up < 0 ? .7 : .1) }); }
};
add('tuHead', 4000, b => head(b, 1)); add('tuHeadF', 4000, b => head(b, 0)); add('tuNeck', 4000, b => neck(b, 1)); add('tuNeckF', 4000, b => neck(b, 0)); add('tuLid', 4000, lid);
for (const [n, s] of [['R', 1], ['L', -1]]) { add('tuArm' + n, 4000, fin(17, 6.4, s, 1)); add('tuArmF' + n, 4000, fin(17, 6.4, s, 0)); add('tuLeg' + n, 4000, fin(8.5, 5, s, 1)); add('tuLegF' + n, 4000, fin(8.5, 5, s, 0)); }
// where neck and head turn: heights above the water
const NECK = [0, -1.5, -18.6], NLEN = 8.2;
// how it lies there: u 0 asleep to 1 awake, look: where it turns its head to (radians, + is its left), eye 0 shut to 1 open, t: seconds, for the breath. Gives [prefab, x, y, z, yaw, pitch, roll] for every piece, measured from the turtle's middle
export function pose(u, look, eye, t) {
  const br = sin(t * .55) * .02, np = lerp(.10, -.62, u) + br, ny = PI + look * .45, hp = lerp(.05, .10, u) + br * .5, hy = PI + look, x = NECK[0] + sin(ny) * cos(np) * NLEN, y = NECK[1] - sin(np) * NLEN, z = NECK[2] + cos(ny) * cos(np) * NLEN, L = [['tuNeck', ...NECK, ny, np, 0], ['tuHead', x, y, z, hy, hp, 0]];
  for (const s of [1, -1]) { const [a, c, d] = [EYE[0] * s, EYE[1], EYE[2]], e = c * cos(hp) - d * sin(hp), f = c * sin(hp) + d * cos(hp); L.push(['tuLid', x + a * cos(hy) + f * sin(hy), y + e, z - a * sin(hy) + f * cos(hy), hy, hp, -s * lerp(1.12, -.22, eye)]); }
  for (const s of [1, -1]) { const w = sin(t * .42 + s * .3) * .07; L.push([s > 0 ? 'tuArmR' : 'tuArmL', s * 14.2, -1.15, -13.5, s * (.34 + w * .8), 0, s * (-.05 + w)], [s > 0 ? 'tuLegR' : 'tuLegL', s * 12.6, -1.3, 15.5, s * (-.62 + w * .5), 0, s * (-.04 - w * .6)]); }
  return L;
}
// a point of the head in the same measure: (0, 3.1, 3) is the top of its skull
export function onHead(u, look, t, p) { const [, q] = pose(u, look, 0, t), [, x, y, z, hy, hp] = q, e = p[1] * cos(hp) - p[2] * sin(hp), f = p[1] * sin(hp) + p[2] * cos(hp); return [x + p[0] * cos(hy) + f * sin(hy), y + e, z - p[0] * sin(hy) + f * cos(hy), hy, hp]; }

export function oldNod(k) {
  const [X, Z] = TURTLE, w = (x, y, z) => [X + x, SEA + y, Z + z], R = rng(4242), up = (x, z) => SEA + tread(x - X, z - Z);
  k.shape(turtle, X, SEA, Z, 62, [[190, turtleFar]]); k.shape(den, X, SEA, Z, 62, [[70, null]]);
  // solid: the shell over the hollow, the shell elsewhere, the hollow's floor and walls
  const N = 22, G = Array.from({ length: N + 1 }, (_, i) => Array.from({ length: N + 1 }, (_, j) => { const u = j / N * 2 - 1, v = i / N * 2 - 1, z = v * sqrt(1 - u * u / 2) * B, x = u * sqrt(1 - v * v / 2) * wide(z); return w(x, shell(x, z, 0) - .12, z); }));
  k.under(G, (i, j) => { const x = (G[i][j][0] + G[i + 1][j + 1][0]) / 2 - X, z = (G[i][j][2] + G[i + 1][j + 1][2]) / 2 - Z; return SEA + (inDen(x, z, .5) ? roofDen(x, z) : -7); });
  const F = Array.from({ length: 11 }, (_, i) => Array.from({ length: 11 }, (_, j) => { const u = j / 5 - 1, v = i / 5 - 1, x = DEN[0] + u * sqrt(1 - v * v / 2) * 8.6, z = DEN[1] + v * sqrt(1 - u * u / 2) * 8.6; return w(x, denFloor(x, z), z); })); k.under(F, SEA - 7);
  for (let i = 0; i < 22; i++) { const a = (i + .5) / 22 * TAU, x = DEN[0] + cos(a) * 8.75, z = DEN[1] + sin(a) * 8.75, [s, c] = along(x, z); if (s > 0 && abs(c) < 3) continue; k.box(X + x, Z + z, 2.6, 1.3, atan2(cos(a), sin(a)), SEA - 7, SEA + 5); }
  for (const s of [1, -1]) { const a = 7.4, e = REACH + .6, m = (a + e) / 2, q = s * 3.0; k.box(X + DEN[0] + WAY[0] * m - WAY[2] * q, Z + DEN[1] + WAY[2] * m + WAY[0] * q, 1.1, e - a, atan2(WAY[0], WAY[2]), SEA - 7, SEA + 2.4); }
  k.noBoats(X, Z, 62); k.bare(X, Z, 40);
  // the keeper's house on top, a terrace of slabs, a garden, a line of washing, a telescope, a bench
  settle(k, 'hutKeep', X - .6, SEA + FLAT - .05, Z + 1.2, PI); k.box(X, Z, 7.4, 7.4, .3, SEA + FLAT - 2, SEA + FLAT); 
  for (let i = 0; i < 26; i++) { const a = R() * TAU, r = 2 + R() * 3.6, x = X + cos(a) * r, z = Z - 2.4 + sin(a) * r * .6; k.put('slab' + floor(R() * 3), x, up(x, z) + .02, z, R() * TAU, { sx: .8 + R() * .3, sz: 1.2 + R() * .5 }); }
  k.put('stoneSeat', X + 3.6, SEA + FLAT, Z - 3.4, PI + .5); k.put('telescope', X - 3.4, SEA + FLAT, Z - 3.9, PI); k.put('flowerTub', X + 1.6, SEA + FLAT, Z - 1.7, 0); k.put('flowerTub', X - 3.2, SEA + FLAT, Z - 1.5, 1);
  k.put('clothcord', X + 4.6, SEA + FLAT + 1.9, Z + 1.6, PI / 2 + .2); for (const d of [-3, 3]) { const x = X + 4.6 + sin(PI / 2 + .2 + PI / 2) * d, z = Z + 1.6 + cos(PI / 2 + .2 + PI / 2) * d; k.put('linePost', x, up(x, z) - .2, z, 0); }
  k.put('cabbages', X - 4.6, SEA + FLAT - .05, Z + 1.6, .1); k.put('catSit', X - 1.9, SEA + FLAT, Z - 2.0, PI, { tint: 0xe0a060 }); k.bell('tubell', X + 1.9, SEA + FLAT, Z - 3.6, PI); k.lamp(X, SEA + FLAT + 2.2, Z - 2, .5, 12);
  // the landing stage at its left side, the way up in steps with a rope
  const J = A * (1 - .1 * 2 / B); for (let i = 0; i < 3; i++) k.put('pontoon', X + J + 3.4 + i * 6, SEA, Z + 2, PI / 2); k.box(X + J + 9.4, Z + 2, 3, 18, PI / 2, SEA - .4, SEA + .62); k.put('marketMast', X + J + 17.6, SEA, Z + 3.3, .3); k.lamp(X + J + 17.6, SEA + 4, Z + 3.3, .6); k.put('boNets', X + J + 6.6, SEA, Z + 5.0, PI / 2 + .06); k.put('plainSkiff', X + J + 8, SEA, Z - 1.1, -PI / 2 + .1, { tint: 0x9fc0c8 });
  k.trail([[X + J + 1.6, Z + 2], [X + 17.4, Z - .5], [X + 15.6, Z - 5.5], [X + 11.6, Z - 9.4], [X + 6.2, Z - 9], [X + 2.2, Z - 5.2]], 1.5, { rail: 1, lit: 7, over: (x, z) => { const r = out(x - X, z - Z); return r > 1 ? SEA + lerp(.9, .62, clamp((r - 1) * 8)) : up(x, z); }, smoothly: 10 });
  // what grows: pines bent by the wind, ferns in the seams, grass and flowers wherever there is earth
  for (const [x, z, s] of [[-9.5, -6.5, .62], [-11.8, 3.2, .5], [8.6, -13.5, .42], [-5.5, 13.8, .55], [9.8, 9.5, .4]]) k.tree(X + x, up(X + x, Z + z) - .15, Z + z, 'umbrella', s);
  for (let i = 0; i < 1100; i++) { const a = R() * TAU, r = sqrt(R()) * .98, z = sin(a) * r * B, x = cos(a) * r * wide(z), [, e] = plateAt(x, z), g = chance(x * .19, 3, z * .19), y = tread(x, z); if (y < 2 || r < .3 && z < 1.5 && z > -6 || R() > smooth(1.0, .15, e) * .95 + smooth(.5, .8, g) * .55 + (r < .33 ? .4 : 0)) continue; const f = R(); f < .06 ? k.shrub(X + x, SEA + y - .1, Z + z, f < .03 ? 'fern' : 'fern2', .6 + R() * .5) : k.put(f < .82 ? 'tuft' + (i & 1) : 'bloom', X + x, SEA + y - .05, Z + z, R() * TAU, { s: .7 + R() * .7, tint: f < .82 ? [0xd8e0a0, 0xc0d890, 0xe8dca0][i % 3] : [0xf4f0e4, 0xf0c84a, 0xe89ab0, 0xb0a0e0][i % 4] }); }
  for (let i = 0; i < 40; i++) { const a = R() * TAU, z = sin(a) * B * 1.02, x = cos(a) * wide(z) * 1.02; k.put('barnacles', X + x, SEA + .1 + R() * .5, Z + z, atan2(cos(a), sin(a)), { s: .8 + R() * .9 }); }
}
