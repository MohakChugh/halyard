// The animals of Valdorne: for pastures, courtyards, the carousel and a few beds nobody knows about. Soft bodies, no boxes.
// Each stands on y = 0 at the origin and looks to +z; sizes in metres. g: how fine (1 close by, 2 to 3 further away). Call b.at(x, y, z, yaw) before.
import { blob, su, sc, ball as orb, egg, limb } from './valdorne_blob.js';
import { TAU, ball, tube, turned, hoop, sin, cos, hypot, lerp } from './valdorne_shapes.js';
import { rng } from '../../core/util.js';
import { noise, skin, vary } from './valdorne_fine.js';
import * as P from './valdorne_pens.js';
const BLACK = 0x14110f;
// ---- coats
const fur = (b, c) => b.s(c, .96);
// Hair: n short blades grow out of everything that was drawn since number i0 of the list of corners, each lit like the skin below it.
// len: metres, lay: how it lies (down and backwards on most), up: how far it stands off, wild: how untidy, w: breadth by length, bare: [x, y, z, r] places without any (eyes, nose), on both sides
export function hairs(b, i0, n, { len = .02, lay = [0, -.8, -.6], up = .4, wild = .45, w = .2, bare = [], seed = 5 } = {}) {
  const { P, N, C, K, I } = b, m = (I.length - i0) / 3 | 0, R = rng(seed + n), t = b.t, c = b.c, k = b.k, on = (x, y, z) => { if (!t) return [x, y, z]; const v = y * t[6] + z * t[5]; return [x * t[3] + v * t[4], y * t[5] - z * t[6], -x * t[4] + v * t[3]]; };
  const D = on(...lay), no = bare.flatMap(([x, y, z, r]) => [1, -1].map(s => { const q = on(s * x, y, z); return [q[0] + (t?.[0] ?? 0), q[1] + (t?.[1] ?? 0), q[2] + (t?.[2] ?? 0), r * r]; })); b.t = null;
  // the numbers may move to a larger store while hair is added: what is read here is the skin as it was
  for (let i = 0; i < n; i++) {
    const q = i0 + 3 * Math.min(m - 1, R() * m | 0), a = I[q], e = I[q + 1], g = I[q + 2]; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const o = 1 - u - v;
    const x = P[a * 3] * o + P[e * 3] * u + P[g * 3] * v, y = P[a * 3 + 1] * o + P[e * 3 + 1] * u + P[g * 3 + 1] * v, z = P[a * 3 + 2] * o + P[e * 3 + 2] * u + P[g * 3 + 2] * v;
    if (K[a * 4 + 3] || no.some(p => (x - p[0]) ** 2 + (y - p[1]) ** 2 + (z - p[2]) ** 2 < p[3])) continue;
    const nx = N[a * 4] / 127, ny = N[a * 4 + 1] / 127, nz = N[a * 4 + 2] / 127, d = D[0] * nx + D[1] * ny + D[2] * nz, dx = D[0] - nx * d + nx * up + (R() - .5) * wild, dy = D[1] - ny * d + ny * up + (R() - .5) * wild, dz = D[2] - nz * d + nz * up + (R() - .5) * wild, l = len * (.55 + R() * .8) / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1);
    let sx = dy * nz - dz * ny, sy = dz * nx - dx * nz, sz = dx * ny - dy * nx; const f = len * w * .5 / (Math.sqrt(sx * sx + sy * sy + sz * sz) || 1); sx *= f; sy *= f; sz *= f;
    const h = .74 + R() * .46, j = b.n, M = [nx, ny, nz]; b.c = [C[a * 4] * h, C[a * 4 + 1] * h, C[a * 4 + 2] * h, 245]; b.k = [0, 0, 0, 0]; b.v([x - sx, y - sy, z - sz], M); b.v([x + sx, y + sy, z + sz], M); b.v([x + dx * l, y + dy * l, z + dz * l], M); I.push(j, j + 1, j + 2);
  }
  b.t = t; b.c = c; b.k = k; return b;
}
// skin and hair in one go; what stands further away (g from 1.6) is smooth
const pelt = (b, g, n, o, draw) => { const i = b.I.length; draw(); if (g < 1.6) hairs(b, i, Math.round(n / g), o); };
// the colours of a coat run into each other: each corner asks for its colour up to k metres beside itself
const fray = (k, f) => { const R = rng(77); return (x, y, z) => f(x + (R() - .5) * k, y + (R() - .5) * k, z + (R() - .5) * k); };
const down = (b, c) => b.s(c, .9);
// draws fn at the origin, then sets it down s times as large at (x, y, z), turned by yaw
export function placed(b, x, y, z, yaw, s, fn) {
  const t = b.t, n = b.n; b.t = null; fn(b); b.t = t; const k = cos(yaw), e = sin(yaw);
  for (let i = n; i < b.n; i++) { const p = i * 3, q = i * 4, X = b.P[p] * s, Z = b.P[p + 2] * s, a = b.N[q], c = b.N[q + 2]; b.P[p] = x + X * k + Z * e; b.P[p + 1] = y + b.P[p + 1] * s; b.P[p + 2] = z - X * e + Z * k; b.N[q] = a * k + c * e; b.N[q + 2] = -a * e + c * k; }
  if (t) for (let i = n; i < b.n; i++) { const p = i * 3, q = i * 4, [X, Y, Z] = [b.P[p], b.P[p + 1], b.P[p + 2]], a = b.N[q], c = b.N[q + 2]; b.P[p] = X * t[3] + Z * t[4] + t[0]; b.P[p + 1] = Y + t[1]; b.P[p + 2] = -X * t[4] + Z * t[3] + t[2]; b.N[q] = a * t[3] + c * t[4]; b.N[q + 2] = -a * t[4] + c * t[3]; }
  return b;
}
// a body from pieces: ['o', x, y, z, a, b, c] an egg, ['l', p, q, r0, r1] a limb; every piece has its twin on the other side. k: how softly they join
export const beast = (l, k) => (x, y, z) => { x = Math.abs(x); let d = 9; for (const p of l) d = su(d, p[0] === 'o' ? egg(x - p[1], y - p[2], z - p[3], p[4], p[5], p[6]) : limb(x, y, z, p[1], p[2], p[3], p[4]), p[7] ?? k); return d; };
// glossy eyes with a light in them, on both sides
export function eyes(b, x, y, z, r, col = BLACK, out = .3) { for (const s of [1, -1]) { b.s(col, .08); ball(b, [s * x, y, z], r, 8, 6); if (col !== BLACK) { b.s(BLACK, .06); ball(b, [s * (x + r * out * .8), y, z + r * .55], r * .62, 7, 5); } } }
// a small bell on a strap round the neck: p its middle, r how wide, tilt: how far the strap leans back
export function bell(b, y, z, r, s = 1, strap = 0x7a2a20) {
  b.s(strap, .6); tube(b, Array.from({ length: 15 }, (_, i) => { const a = i / 14 * TAU; return [sin(a) * r, y + cos(a) * r * 1.12, z - cos(a) * r * .62]; }), .024 * s, 6); const Y = y - r * 1.12 - .02 * s, Z = z + r * .62 + .01;
  P.brass(b, 0xc9994a); turned(b, [[.05, -.12], [.074, -.188], [.088, -.19], [.084, -.185], [.066, -.15], [.058, -.1], [.05, -.04], [.03, -.012], [.012, 0]].map(([a, h]) => [a * s, Y + h * s]), 14, 0, Z); P.iron(b); ball(b, [0, Y - .19 * s, Z], .017 * s, 6, 4);
}
export const horn = (b, l, r, c, n = 7, ridge = 0) => { const N = ridge || l.length * 2; for (const s of [1, -1]) tube(b, Array.from({ length: N * 2 + 1 }, (_, i) => { const t = i / (N * 2) * (l.length - 1), j = Math.min(l.length - 2, Math.floor(t)), f = t - j, q = m => l[Math.max(0, Math.min(l.length - 1, m))]; return [0, 1, 2].map(a => { const [p0, p1, p2, p3] = [q(j - 1)[a], q(j)[a], q(j + 1)[a], q(j + 2)[a]]; return (a ? 1 : s) * .5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f); }); }), (t, i) => { b.s(c(t), .55); return lerp(r, r * .18, t) * (ridge ? 1 + .13 * (i & 1 ? 1 : -1) * (1 - t) : 1); }, n); };

// ---- marmot: half a metre high when it sits up and looks out. bed: only what shows above the blanket, asleep, with a nightcap
const mt = [0x8f7255, 0xc2a273, 0x4a3c32];
export function marmot(b, { g = 1, bed = 0, cap = -1 } = {}) {
  if (bed) return sleeper(b, cap, g);
  const f = beast([['o', 0, .16, -.03, .125, .17, .125], ['o', 0, .13, .035, .105, .12, .1], ['l', [0, .25, -.01], [0, .37, .025], .092, .076], ['o', 0, .425, .045, .07, .062, .08], ['o', 0, .405, .115, .038, .034, .045], ['o', .036, .4, .085, .034, .03, .034], ['o', .092, .075, .015, .055, .08, .085], ['l', [.078, .02, .06], [.088, .016, .14], .024, .018], ['l', [.088, .27, .03], [.1, .19, .09], .036, .026], ['l', [.1, .19, .09], [.045, .185, .135], .024, .017], ['l', [0, .045, -.12], [0, .06, -.31], .042, .03]], .045);
  pelt(b, g, 2600, { len: .022, lay: [0, -.85, -.5], bare: [[.05, .436, .1, .02], [0, .414, .155, .022]] }, () => blob(b, f, [-.17, -.01, -.36], [.17, .51, .18], .0135 * g, { pen: fray(.02 * g, (x, y, z) => { const face = y > .39 && z > .07, belly = z > .045 && y < .34 && y > .05 && Math.abs(x) < .075; fur(b, face ? (y < .42 && z > .1 ? 0xb39a80 : mt[2]) : belly ? mt[1] : y > .47 ? 0x5a4838 : mt[0]); }) }));
  fur(b, 0x6a543f); for (const s of [1, -1]) { b.s(0x6a543f, .9); ball(b, [s * .058, .468, .02], [.02, .022, .012], 7, 5); b.s(0x3a2e27, .9); ball(b, [s * .06, .467, .027], [.012, .014, .008], 6, 4); } eyes(b, .05, .436, .098, .0105); b.s(BLACK, .25); ball(b, [0, .414, .158], [.012, .009, .008], 7, 5);
  b.s(0xefe2b4, .4); b.box(-.009, .372, .143, .009, .389, .15); b.s(0xe9e2d6, .5); for (const s of [1, -1]) for (let i = 0; i < 3; i++) b.bar([s * .02, .405 - i * .007, .145], [s * .085, .412 - i * .016, .135], .0012);
  for (const s of [1, -1]) for (let i = 0; i < 4; i++) { b.s(0x2a211c, .4); b.bar([s * (.078 + i * .008 - .01), .02, .15], [s * (.08 + i * .009 - .012), .008, .17], .004); } return b;
}
// running, for the wheel under the carousel: pose 0 stretched, 1 all four legs together. It wears a band round its head, this is work
export function runner(b, { pose = 0, g = 1 } = {}) {
  const f = beast([['o', 0, .175, -.03, .108, .098, .2], ['o', 0, .175, .11, .09, .09, .1], ['l', [0, .19, .15], [0, .235, .23], .076, .068], ['o', 0, .255, .262, .066, .058, .076], ['o', 0, .232, .33, .036, .032, .044], ['o', .034, .228, .3, .033, .029, .034],
    ...(pose ? [['l', [.065, .13, .13], [.07, .055, .07], .034, .022], ['l', [.07, .055, .07], [.072, .02, .11], .02, .018], ['l', [.078, .14, -.12], [.088, .075, -.01], .056, .034], ['l', [.088, .075, -.01], [.085, .02, .06], .026, .02]]
      : [['l', [.065, .14, .14], [.07, .085, .26], .034, .023], ['l', [.07, .085, .26], [.072, .05, .34], .021, .018], ['l', [.078, .15, -.14], [.085, .09, -.26], .056, .034], ['l', [.085, .09, -.26], [.082, .035, -.36], .026, .02]]),
    ['l', [0, .185, -.2], [0, pose ? .15 : .225, -.42], .044, .03]], .04);
  pelt(b, g, 2400, { len: .022, lay: [0, -.25, -.95], bare: [[.05, .268, .312, .02], [0, .24, .37, .022]] }, () => blob(b, f, [-.17, -.02, -.48], [.17, .34, .4], .0135 * g, { pen: fray(.02 * g, (x, y, z) => fur(b, z > .24 ? (y < .25 && z > .3 ? 0xb39a80 : mt[2]) : y < .12 ? mt[1] : mt[0])) }));
  for (const s of [1, -1]) { b.s(0x6a543f, .9); ball(b, [s * .055, .3, .232], [.02, .022, .012], 7, 5); } eyes(b, .049, .268, .31, .0105); b.s(BLACK, .25); ball(b, [0, .243, .373], [.012, .009, .008], 7, 5);
  P.wool(b, 0xc8382e); hoop(b, 0, .254, .262, .068, .011, 18, 6, 0); P.wool(b, 0xf4ead8); hoop(b, 0, .254, .262, .0705, .0095, 18, 6, 0); return b;
}
// asleep on its back: the head on the pillow (nose to +z and up), both paws on the edge of the blanket. y = 0 is the top of the pillow
const CAPS = [0xb8322a, 0x2f62a3, 0x3f7f5a, 0xd9a53a, 0x7a55a0];
function sleeper(b, cap, g) {
  const f = beast([['o', 0, .06, 0, .088, .078, .085], ['o', 0, .078, .085, .046, .038, .05], ['o', .044, .06, .055, .042, .036, .042], ['l', [0, .03, .06], [0, .02, .22], .08, .11], ['l', [0, .02, .22], [0, 0, .46], .11, .1], ['l', [.09, .06, .2], [.055, .115, .165], .032, .024], ['o', .05, .118, .15, .024, .016, .026]], .035);
  pelt(b, g, 2000, { len: .022, lay: [0, -.25, .95], bare: [[.042, .124, .04, .021], [0, .1, .13, .02]] }, () => blob(b, f, [-.16, -.1, -.1], [.16, .17, .36], .0125 * g, { pen: fray(.02 * g, (x, y, z) => fur(b, hypot(Math.abs(x) - .05, y - .118, z - .15) < .034 ? 0x5a4838 : z < .1 ? (y > .1 && z > .085 ? 0xb39a80 : y > .07 && z > -.02 ? mt[2] : mt[0]) : Math.abs(x) < .055 ? mt[1] : mt[0])) }));
  b.s(BLACK, .25); ball(b, [0, .1, .131], [.013, .01, .01], 7, 5); // the eyes are closed: two small bows
  b.s(0x0f0c0a, .6); for (const s of [1, -1]) tube(b, Array.from({ length: 6 }, (_, i) => { const a = i / 5 * Math.PI; return [s * (.042 + cos(a) * .016), .124 - sin(a) * .002, .035 + sin(a) * .010]; }), .0032, 4);
  b.s(0xe9e2d6, .5); for (const s of [1, -1]) for (let i = 0; i < 3; i++) b.bar([s * .02, .105 - i * .006, .115], [s * .09, .112 - i * .012, .12 + i * .01], .0012); for (const s of [1, -1]) { b.s(0x6a543f, .9); ball(b, [s * .083, .085, -.005], [.013, .022, .02], 7, 5); }
  if (cap < 0) return b; const c = CAPS[cap % 5]; // the cap: knitted, a turned up brim, the tip hangs over the edge of the pillow
  const kn = u => 1 + .03 * sin(u * TAU * 11); skin(b, 33, 12, (u, v) => { const a = -u * TAU, r = lerp(1, .13, v ** .9) * kn(u), t = v * v; return [.13 * t + cos(a) * r * .09, .062 + .115 * v - .15 * t * v + sin(a) * r * .083, -.025 - .15 * v + sin(a) * r * .03 * v]; }, { round: 1, pen: (u, v, i, j) => P.wool(b, j % 4 < 2 ? c : vary2(c)) });
  P.wool(b, vary(c, () => .9, .45)); skin(b, 33, 7, (u, v) => { const a = -u * TAU, q = v * TAU, r = .0115 * (1 + .1 * sin(u * TAU * 11)); return [cos(a) * (.0905 + cos(q) * r), .062 + sin(a) * (.0835 + cos(q) * r), -.022 + sin(q) * r * 1.5]; }, { round: 1 });
  P.wool(b, 0xf2ead8); const i0 = b.I.length; ball(b, [.135, .028, -.18], .024, 9, 6); hairs(b, i0, 260, { len: .016, lay: [0, 0, 0], up: 1, wild: .5, w: .3 }); return b;
}
const vary2 = c => vary(c, () => .95, .3);

// ---- cow: as large as in life. pose: 0 looks up, 1 grazes, 2 lies and chews; coat: 0 grey brown, 1 white with red patches, 2 dark
const COAT = [[0x9a8468, 0x7a6650, 0xd9ccb4], [0xf0e8da, 0x9a4e28, 0xf4ece0], [0x5a4636, 0x3a2c24, 0x9a8468]];
export function cow(b, { pose = 0, coat = 0, g = 1, bells = 1, seed = 1 } = {}) {
  const low = pose === 1, lie = pose === 2, D = lie ? -.5 : 0, [c0, c1, c2] = COAT[coat], hx = low ? [[0, .92, .7], [0, .5, 1.2], [0, .44, 1.24], [0, .13, 1.45]] : [[0, 1.12, .62], [0, 1.36, 1.0], [0, 1.43, 1.04], [0, 1.2, 1.4]], H = hx.map(p => [p[0], p[1] + (lie ? D + .04 : 0), p[2]]);
  const at = (f, u = 0, x = 0) => { const [p, q] = [H[2], H[3]], l = hypot(q[1] - p[1], q[2] - p[2]), dy = (q[1] - p[1]) / l, dz = (q[2] - p[2]) / l; return [x, p[1] + dy * f * l + dz * u, p[2] + dz * f * l - dy * u]; };
  const legs = lie ? [['l', [.2, .3, .5], [.24, .1, .78], .14, .075], ['l', [.24, .1, .78], [.16, .07, .5], .07, .05], ['l', [.3, .3, -.62], [.42, .13, -.3], .2, .09], ['l', [.42, .12, -.3], [.4, .06, -.62], .07, .05]] :
    [['l', [.19, .86, .5], [.185, .47, .5], .14, .075], ['l', [.185, .47, .5], [.18, .11, .48], .066, .05], ['o', .185, .47, .505, .068, .085, .07], ['l', [.22, .98, -.62], [.22, .62, -.6], .2, .1], ['l', [.22, .62, -.6], [.205, .47, -.76], .09, .06], ['l', [.205, .47, -.76], [.2, .11, -.7], .056, .046], ['o', .205, .47, -.755, .05, .075, .055]];
  const f = beast([['o', 0, 1.0 + D, -.08, .35, .385, .8], ['o', 0, .93 + D, .5, .27, .34, .34], ['o', 0, 1.12 + D, -.66, .27, .25, .32], ['o', .2, 1.24 + D, -.56, .09, .07, .1], ['o', .16, 1.04 + D, .5, .15, .32, .2], ['l', [0, 1.33 + D, .42], [0, 1.31 + D, -.6], .05, .06], ['l', H[0], H[1], .235, .15], ['l', H[2], H[3], .125, .078], ['l', at(-.08), at(.35), .118, .112], ['o', ...at(.98, -.005), .088, .068, .08], ['o', .17, 1.27 + D, -.74, .065, .06, .1], ['l', [0, 1.02 + D, .72], [0, low ? .62 : 1.12 + D, low ? 1.1 : .92], .05, .035], ['l', [0, low ? .62 : .8 + D, .78], [0, H[1][1] - .16, H[1][2] - .06], .07, .05], ...legs], .13), s = seed * 7.3;
  const nose = at(1.06), thick = g > 2 ? .045 : 0;
  pelt(b, g, 7000, { len: .032, w: .22, up: .1, wild: .35, lay: [0, -.75, -.6] }, () => blob(b, thick ? (x, y, z) => f(x, y, z) - (y < .8 ? thick : .01) : f, [-.56, -.02, -1.12], [.56, 1.68 + D * .7, 1.62], .046 * g, { pen: fray(.09 * g, (x, y, z) => {
    const m = hypot(y - nose[1], z - nose[2]), leg = !lie && y < .62, k = noise(x * 1.9 + s + (x > 0 ? 7 : 0), y * 1.7, z * 1.5); if (m < .092) return b.s(coat === 1 ? 0xc99a88 : 0x3a302c, .5); if (m < .15 && coat !== 1) return fur(b, 0xdccbb0);
    fur(b, coat === 1 ? (leg || z > .95 && Math.abs(x) < .07 || k < .5 ? c0 : c1) : leg && y < .4 ? c1 : y < .72 + D && z > -.7 && z < .5 ? c2 : k > .62 || z > .55 ? c1 : c0, .5); }) }));
  // horns, ears, eyes, hooves, udder, tail
  const e = at(-.12, .07), h0 = at(-.16, .1), c = coat === 1 ? 0xd9b9a0 : c1; if (g < 2) for (const s of [1, -1]) { fur(b, c); ball(b, [s * .235, e[1] - .02, e[2] - .02], [.115, .05, .026], 9, 6); b.s(0xd9b4a0, .8); ball(b, [s * .245, e[1] - .024, e[2] - .003], [.085, .03, .012], 7, 4); }
  horn(b, [[.09, h0[1], h0[2]], [.2, h0[1] + .06, h0[2]], [.25, h0[1] + .15, h0[2] + .04], [.24, h0[1] + .23, h0[2] + .05]], .034, t => t > .72 ? 0x2a241e : 0xe9dfc6, 7); const q = at(.24, .055); eyes(b, .118, q[1], q[2], .026);
  if (g < 2) { b.s(0x1a1512, .4); for (const s of [1, -1]) { const n = at(1.12, .02); ball(b, [s * .045, n[1], n[2] + .03], [.018, .014, .012], 6, 4); } }
  if (!lie) { for (const [x, z] of [[.18, .5], [.2, -.68]]) for (const s of [1, -1]) { b.s(0x2a241f, .45); turned(b, [[.066, 0], [.062, .05], [.05, .115]], 9, s * x, z); } b.s(coat === 2 ? 0xb98a78 : 0xe2b09c, .7); if (g < 2) { ball(b, [0, .66, -.45], [.17, .13, .21], 11, 7); for (const s of [1, -1]) for (const z of [-.36, -.52]) ball(b, [s * .07, .54, z], [.02, .05, .02], 6, 4); } }
  fur(b, c1); const T = lie ? [[0, .72, -.9], [.1, .4, -1.02], [.3, .06, -.95], [.42, .04, -.7]] : [[0, 1.2, -.9], [.01, 1.1, -1.03], [.03, .8, -1.05], [.02, .56, -1.0]]; tube(b, T, t => lerp(.036, .02, t), 6); const w = T[3]; ball(b, [w[0], w[1] - (lie ? 0 : .08), w[2]], lie ? [.06, .035, .1] : [.045, .13, .045], 7, 5);
  if (bells) bell(b, lerp(H[0][1], H[1][1], .62) - (low ? .02 : 0), lerp(H[0][2], H[1][2], .62), low ? .185 : .175, 1.25, coat === 2 ? 0x2f5a8a : 0x7a2a20); return b;
}
// what is left of a cow from a hundred metres on
export function cowFar(b, { pose = 0, coat = 0 } = {}) { return cow(b, { pose, coat, g: 2.8, bells: 0 }); }

// ---- goat and ibex. big: the ibex, with horns a metre long
export function goat(b, { g = 1, big = 0, c = [0xe9e2d4, 0xcfc2ae, 0x8a6a4c], kid = 0 } = {}) {
  const f = beast([['o', 0, .64, -.04, .165, .2, .42], ['o', 0, .63, .28, .14, .2, .2], ['o', 0, .68, -.34, .14, .16, .18], ['l', [0, .72, .34], [0, .98, .54], .115, .072], ['l', [0, 1.02, .56], [0, .93, .78], .074, .044], ['o', 0, .92, .79, .042, .036, .045], ['l', [.1, .56, .3], [.095, .3, .31], .075, .036], ['l', [.095, .3, .31], [.09, .06, .29], .032, .025], ['l', [.11, .62, -.34], [.11, .4, -.33], .11, .05], ['l', [.11, .4, -.33], [.1, .3, -.42], .045, .032], ['l', [.1, .3, -.42], [.095, .06, -.38], .03, .024], ['l', [0, .78, -.5], [0, .84, -.6], .035, .015]], .07);
  pelt(b, g, big ? 3200 : 4400, { len: big ? .03 : .06, w: .13, up: .22, wild: .4, lay: [0, -.95, -.3], bare: [[.057, 1.01, .635, .026], [0, .925, .83, .03]] }, () => blob(b, f, [-.24, -.01, -.64], [.24, 1.14, .88], .03 * g, { pen: fray(.05 * g, (x, y, z) => fur(b, big ? (y < .5 ? 0x4a3a2c : y < .56 && z < .3 ? 0xd9cbb4 : z > .45 ? 0x8f7252 : c[2]) : y > .86 && z > .68 ? c[1] : noise(x * 3, y * 3, z * 3 + 4) > .7 ? c[2] : c[0])) }));
  for (const s of [1, -1]) { fur(b, big ? c[2] : c[1]); ball(b, [s * .115, 1.03, .53], [.065, .022, .032], 8, 5); } eyes(b, .057, 1.01, .63, .015, 0xc9963a); b.s(BLACK, .4); ball(b, [0, .925, .832], [.022, .014, .012], 7, 4);
  if (big) horn(b, [[.045, 1.07, .55], [.07, 1.32, .5], [.12, 1.52, .28], [.17, 1.56, 0], [.2, 1.46, -.2]], .042, t => 0x6b5a48, 8, 11); else if (!kid) horn(b, [[.035, 1.07, .54], [.05, 1.22, .48], [.08, 1.31, .34], [.11, 1.29, .22]], .026, t => t > .8 ? 0x4a4036 : 0x9a8a72, 7);
  if (!kid) { fur(b, big ? 0x5a4636 : c[0]); tube(b, [[0, .9, .74], [0, .82, .745], [0, .74, .73]], t => .026 * (1 - t) + .004, 6); } for (const [x, z] of [[.09, .3], [.095, -.37]]) for (const s of [1, -1]) { b.s(0x1f1b18, .5); turned(b, [[.03, 0], [.03, .03], [.024, .07]], 7, s * x, z); } return b;
}
export const ibex = (b, o) => goat(b, { big: 1, ...o });

// ---- birds
export function hen(b, { c = [0x9a4a24, 0x5a2a18], g = 1, peck = 0 } = {}) {
  const n = peck ? [[0, .24, .1], [0, .12, .2], [0, .07, .23]] : [[0, .27, .09], [0, .37, .13], [0, .4, .145]], h = n[2], f = beast([['o', 0, .22, -.01, .085, .092, .125], ['o', 0, .24, .07, .072, .085, .07], ['l', n[0], n[1], .06, .034], ['o', ...h, .032, .034, .036], ['l', [0, .26, -.1], [0, .37, -.19], .055, .03], ['o', .078, .235, -.02, .02, .055, .1], ['l', [.045, .15, 0], [.045, .1, .005], .035, .016]], .04);
  pelt(b, g, 1500, { len: .028, w: .55, up: .2, wild: .22, lay: [0, -.35, -.9], bare: [[.029, h[1] + .006, h[2] + .013, .014]] }, () => blob(b, f, [-.12, .06, -.25], [.12, .46, .28], .0145 * g, { pen: fray(.02 * g, (x, y, z) => fur(b, z < -.13 ? c[1] : noise(x * 40, y * 40, z * 40) > .6 ? c[1] : z > .08 && y > .28 && !peck ? 0xc98a3a : c[0])) }));
  b.s(0xc8281e, .5); for (let i = 0; i < 4; i++) ball(b, [0, h[1] + .036 + (i === 1 ? .012 : 0), h[2] - .02 + i * .015], [.006, .017, .011], 6, 4); for (const s of [1, -1]) ball(b, [s * .01, h[1] - .034, h[2] + .03], [.008, .016, .008], 6, 4);
  b.s(0xe0a53a, .45); tube(b, [[0, h[1] - .002, h[2] + .028], [0, h[1] - .012, h[2] + .062]], t => .012 * (1 - t) + .001, 6); eyes(b, .029, h[1] + .006, h[2] + .013, .0062, 0xd98a2a);
  b.s(0xd9a441, .6); for (const s of [1, -1]) { tube(b, [[s * .045, .11, .005], [s * .045, .012, .012]], .0065, 5); for (const [x, z] of [[-.022, .05], [0, .06], [.022, .05], [0, -.026]]) tube(b, [[s * .045, .008, .012], [s * .045 + x, .005, .012 + z]], .0042, 4); } return b;
}
export function goose(b, { g = 1, up = 1 } = {}) {
  const f = beast([['o', 0, .4, -.05, .15, .15, .27], ['o', 0, .4, .14, .115, .13, .12], ['l', [0, .45, .18], [0, .6, .26], .075, .042], ['l', [0, .6, .26], [0, .82, .24], .04, .033], ['o', 0, .855, .265, .042, .043, .058], ['l', [0, .44, -.28], [0, .5, -.42], .06, .02], ['o', .125, .42, -.08, .035, .1, .22], ['l', [.07, .28, .0], [.07, .2, .01], .05, .02]], .05);
  pelt(b, g, 1500, { len: .042, w: .5, up: .1, wild: .15, lay: [0, -.3, -.95], bare: [[.036, .868, .285, .016]] }, () => blob(b, f, [-.2, .18, -.46], [.2, .92, .36], .021 * g, { pen: fray(.03 * g, (x, y, z) => down(b, noise(x * 22, y * 14, z * 9) > .62 ? 0xe4e0d6 : 0xf6f3ec)) }));
  b.s(0xe88a24, .4); tube(b, [[0, .85, .305], [0, .838, .38]], t => .026 * (1 - t * .6), 7); ball(b, [0, .834, .385], [.014, .009, .012], 6, 4); eyes(b, .036, .868, .285, .0078); for (const s of [1, -1]) { b.s(0xe88a24, .5); tube(b, [[s * .07, .22, .01], [s * .07, .015, .02]], .01, 6); skin(b, 4, 2, (u, v) => [s * .07 + (.5 - u) * lerp(.015, .11, v), .012 + .004 * cos(u * TAU * 1.5) + .006 * (1 - v), .0 + v * .12]); } return b;
}
// sits on something, 60 cm high, with feather ears; asleep: eyes shut, head drawn in
export function owl(b, { asleep = 0, g = 1, c = 0x8a6a48, back = 0x4a3626, belly = [0x5a4230, 0xd2b88e] } = {}) {
  const hy = asleep ? .43 : .47, f = beast([['o', 0, .2, 0, .135, .21, .125], ['o', 0, .3, .03, .115, .14, .1], ['o', 0, hy, .01, .115, .1, .1], ['o', .13, .22, -.03, .035, .19, .1], ['l', [0, .08, -.08], [0, -.04, -.15], .06, .035], ['l', [.06, hy + .06, .02], [.1, hy + .16, .0], .03, .008], ['o', .045, .02, .05, .035, .03, .04]], .045);
  pelt(b, g, 2300, { len: .036, w: .55, up: .18, wild: .18, lay: [0, -1, -.1], bare: [[.046, hy + .01, .1, .05]] }, () => blob(b, f, [-.2, -.08, -.2], [.2, .68, .16], .0165 * g, { pen: fray(.02 * g, (x, y, z) => { const e = hypot(Math.abs(x) - .046, y - hy - .01); if (z > .05 && e < .05) return down(b, e < .034 ? 0xd9c6a2 : 0x6a4e36); fur(b, z > .06 && y < .4 ? belly[noise(x * 60, y * 22, z * 20) > .55 ? 0 : 1] : noise(x * 30, y * 18, z * 30) > .58 ? back : c, .12); }) }));
  b.s(0x2a2420, .35); tube(b, [[0, hy + .005, .108], [0, hy - .022, .134], [0, hy - .046, .122]], t => .015 * (1 - t * .8), 6);
  if (asleep) { b.s(0x3a2a1e, .7); for (const s of [1, -1]) tube(b, Array.from({ length: 6 }, (_, i) => { const a = i / 5 * Math.PI; return [s * .046 + cos(a) * .023, hy + .014 - sin(a) * .012, .106]; }), .0036, 4); } else for (const s of [1, -1]) { b.s(0xe89a22, .06); ball(b, [s * .046, hy + .012, .094], [.024, .024, .016], 10, 7); b.s(BLACK, .05); ball(b, [s * .046, hy + .012, .104], [.0125, .0125, .008], 8, 6); }
  b.s(0x2a2420, .5); for (const s of [1, -1]) for (const x of [-.018, 0, .018]) ball(b, [s * .045 + x, .008, .09], [.007, .01, .018], 6, 4); return b;
}

// ---- cat: sits (0) or sleeps rolled in (1); dog: a big mountain dog that lies and watches; fox and hare
export function cat(b, { pose = 0, c = [0x9a8a78, 0x5a4a3c, 0xefe6d8], g = 1 } = {}) {
  if (pose) { const f = (x, y, z) => { let d = egg(x, y - .075, z, .19, .085, .15); d = su(d, limb(x, y, z, [.12, .07, .1], [.0, .08, .15], .055, .045), .04); d = su(d, egg(x - .13, y - .1, z - .11, .062, .052, .058), .02); return su(d, limb(x, y, z, [-.15, .04, .06], [.03, .035, .19], .026, .02), .012); };
    pelt(b, g, 2000, { len: .019, lay: [.5, -.6, -.3] }, () => blob(b, f, [-.24, -.01, -.18], [.24, .19, .24], .0135 * g, { pen: fray(.02 * g, (x, y, z) => fur(b, sin(x * 70 + noise(x * 9, y * 9, z * 9) * 5) > .35 ? c[1] : c[0], .1)) })); b.s(c[1], .9); for (const s of [1, -1]) b.tri([.115 + s * .035 - .015, .14, .1], [.115 + s * .035 + .02, .14, .115], [.118 + s * .045, .185, .1]); for (const s of [1, -1]) b.tri([.115 + s * .035 + .02, .14, .115], [.115 + s * .035 - .015, .14, .1], [.118 + s * .045, .185, .1]);
    b.s(0x0f0c0a, .6); for (const s of [1, -1]) b.bar([.135 + s * .028, .107, .163], [.135 + s * .012, .105, .168], .004); return b; }
  const f = beast([['o', 0, .12, -.05, .09, .12, .11], ['o', 0, .2, .02, .07, .12, .075], ['l', [0, .27, .02], [0, .34, .035], .06, .05], ['o', 0, .375, .05, .058, .052, .056], ['o', 0, .358, .098, .026, .02, .02], ['o', .07, .06, -.02, .04, .06, .08], ['l', [.038, .2, .06], [.036, .02, .085], .032, .02], ['o', .036, .014, .1, .021, .015, .03], ['l', [.042, .405, .04], [.048, .455, .035], .02, .004]], .028);
  pelt(b, g, 2300, { len: .019, lay: [0, -.9, -.3], bare: [[.026, .382, .096, .017], [0, .364, .117, .012]] }, () => blob(b, (x, y, z) => su(f(x, y, z), Math.min(limb(x, y, z, [0, .03, -.15], [.13, .024, -.08], .022, .02), limb(x, y, z, [.13, .024, -.08], [.12, .02, .06], .02, .014)), .02), [-.14, -.005, -.2], [.17, .48, .15], .0125 * g, { pen: fray(.02 * g, (x, y, z) => fur(b, z > .06 && y < .3 && Math.abs(x) < .05 || y < .03 ? c[2] : sin(y * 95 + noise(x * 9, y * 9, z * 9) * 5) > .3 ? c[1] : c[0], .1)) }));
  eyes(b, .026, .382, .094, .0092, 0x9ab03a, .1); b.s(0xc98a80, .5); ball(b, [0, .364, .119], [.007, .005, .004], 6, 4); b.s(0xf4f0e8, .5); for (const s of [1, -1]) for (let i = 0; i < 3; i++) b.bar([s * .014, .357 - i * .004, .114], [s * .08, .362 - i * .012, .105], .0009); return b;
}
export function dog(b, { g = 1, c = [0xf2ece0, 0x9a5a2c, 0x3a2a22] } = {}) {
  const f = beast([['o', 0, .2, -.2, .19, .19, .42], ['o', 0, .27, .16, .17, .2, .2], ['l', [0, .38, .2], [0, .54, .32], .15, .125], ['o', 0, .6, .36, .125, .115, .135], ['l', [0, .565, .44], [0, .55, .54], .07, .062], ['o', .05, .53, .47, .035, .045, .06], ['l', [.14, .13, .2], [.15, .06, .55], .075, .052], ['o', .15, .05, .58, .055, .045, .07], ['o', .2, .12, -.42, .085, .12, .16], ['l', [.22, .05, -.42], [.24, .045, -.2], .055, .045], ['o', .125, .57, .32, .032, .085, .06]], .06);
  pelt(b, g, 5400, { len: .055, w: .14, lay: [0, -.65, -.75], bare: [[.058, .625, .478, .026], [0, .578, .6, .04]] }, () => blob(b, (x, y, z) => su(f(x, y, z), Math.min(limb(x, y, z, [0, .14, -.6], [.2, .06, -.78], .06, .06), limb(x, y, z, [.2, .06, -.78], [.42, .05, -.66], .06, .03)), .05), [-.36, -.01, -.88], [.48, .74, .68], .029 * g, { pen: fray(.055 * g, (x, y, z) => { const k = noise(x * 3.1 + 2, y * 3, z * 2.6 + 6); fur(b, y > .46 && z > .2 ? (Math.abs(x) < .035 || z > .46 ? c[0] : y > .5 && Math.abs(x) > .1 ? c[2] : c[1]) : y < .1 || k < .5 ? c[0] : c[1], .26); }) }));
  eyes(b, .058, .625, .475, .015); b.s(0x14100e, .3); ball(b, [0, .578, .6], [.034, .024, .022], 9, 6); b.s(0xb8322a, .6); tube(b, Array.from({ length: 19 }, (_, i) => { const a = i / 18 * TAU; return [sin(a) * .165, .43 + cos(a) * .11, .25 - cos(a) * .125]; }), .02, 6, 0); P.brass(b); ball(b, [0, .29, .385], .032, 9, 6); return b;
}
export function fox(b, { g = 1 } = {}) {
  const f = beast([['o', 0, .36, -.05, .1, .115, .27], ['o', 0, .37, .16, .088, .115, .12], ['l', [0, .42, .2], [0, .52, .3], .078, .058], ['o', 0, .56, .33, .068, .058, .068], ['l', [0, .54, .38], [0, .515, .48], .036, .016], ['l', [.045, .6, .31], [.058, .69, .3], .026, .006], ['l', [.06, .32, .18], [.055, .16, .19], .042, .023], ['l', [.055, .16, .19], [.053, .02, .2], .021, .017], ['l', [.07, .34, -.22], [.07, .2, -.2], .062, .03], ['l', [.07, .2, -.2], [.065, .13, -.27], .026, .02], ['l', [.065, .13, -.27], [.06, .02, -.25], .019, .017]], .05);
  pelt(b, g, 3800, { len: .038, w: .15, lay: [0, -.4, -.9], bare: [[.034, .575, .39, .018], [0, .516, .49, .02]] }, () => blob(b, (x, y, z) => su(f(x, y, z), Math.min(limb(x, y, z, [0, .38, -.3], [.02, .24, -.5], .03, .062), limb(x, y, z, [.02, .24, -.5], [.05, .16, -.72], .062, .02)), .04), [-.14, -.005, -.78], [.16, .72, .52], .021 * g, { pen: fray(.03 * g, (x, y, z) => fur(b, z < -.62 || z > .3 && y < .53 || z > .24 && y < .42 && Math.abs(x) < .05 ? 0xf2e9da : y < .2 || y > .65 ? 0x2a211d : 0xc2602a)) })); return b, eyes(b, .037, .573, .385, .009), b.s(BLACK, .3), ball(b, [0, .517, .495], [.012, .01, .01], 7, 5), b;
}
export function hare(b, { g = 1 } = {}) {
  const f = beast([['o', 0, .13, -.04, .088, .125, .14], ['o', 0, .16, .08, .066, .11, .08], ['o', 0, .3, .1, .05, .048, .06], ['l', [0, .2, .09], [0, .27, .1], .058, .045], ['o', 0, .288, .148, .028, .024, .024], ['l', [.022, .33, .085], [.045, .5, .05], .018, .017], ['l', [.045, .5, .05], [.048, .54, .045], .017, .005], ['o', .07, .08, -.05, .045, .08, .1], ['l', [.065, .022, -.03], [.068, .018, .1], .024, .018], ['l', [.035, .16, .11], [.034, .02, .15], .026, .016], ['o', 0, .1, -.19, .034, .038, .034]], .03);
  pelt(b, g, 2500, { len: .021, lay: [0, -.6, -.7], bare: [[.042, .312, .132, .017], [0, .288, .17, .014]] }, () => blob(b, f, [-.13, -.005, -.24], [.13, .56, .19], .0135 * g, { pen: fray(.02 * g, (x, y, z) => fur(b, z < -.165 ? 0xf6f2ea : y > .49 ? 0x2a2420 : z > .1 && y < .22 && Math.abs(x) < .04 ? 0xe9dfcc : 0xa08a6c)) })); eyes(b, .042, .312, .13, .0098, 0x9a5a22, .2); b.s(0xc98a80, .5); ball(b, [0, .294, .172], [.007, .005, .004], 6, 4); return b;
}

// ---- otter. pose 0: floats on its back in the water (y = 0) and holds its toes together, 1: stands and dries itself
const ot = [0x5b4433, 0xb79a78, 0x3a2b22];
export function otter(b, { pose = 0, g = 1 } = {}) {
  const f = pose
    ? beast([['l', [0, .13, -.02], [0, .42, 0], .094, .07], ['l', [0, .42, 0], [0, .52, .02], .07, .055], ['o', 0, .545, .04, .066, .055, .078], ['o', 0, .522, .105, .043, .032, .038],
      ['o', .035, .527, .085, .03, .025, .03], ['o', .075, .05, .01, .05, .06, .075], ['l', [.07, .018, .04], [.08, .014, .13], .026, .02], ['l', [.065, .38, .02], [.1, .3, .07], .03, .023],
      ['l', [.1, .3, .07], [.06, .33, .12], .023, .02], ['l', [0, .06, -.09], [0, .025, -.32], .05, .035], ['l', [0, .025, -.32], [0, .03, -.52], .035, .014]], .03)
    : beast([['l', [0, .0, -.3], [0, .02, .12], .088, .1], ['l', [0, .02, .12], [0, .07, .3], .09, .066], ['o', 0, .1, .34, .066, .06, .068], ['o', 0, .147, .36, .042, .034, .036],
      ['o', .034, .14, .345, .03, .028, .028], ['l', [.06, .05, -.28], [.075, .12, -.4], .035, .024], ['o', .075, .145, -.43, .034, .016, .042], ['l', [.075, .06, .14], [.055, .13, .06], .03, .022],
      ['l', [.055, .13, .06], [.02, .14, .04], .022, .018], ['l', [0, -.01, -.32], [0, .02, -.55], .052, .034], ['l', [0, .02, -.55], [0, .05, -.76], .034, .013]], .03);
  const pale = pose ? (x, y, z) => z > .03 && y > .1 && y < .53 && Math.abs(x) < .06 : (x, y, z) => y > .05 && Math.abs(x) < .062 && z > -.24;
  const box = pose ? [[-.17, -.01, -.55], [.17, .62, .18]] : [[-.17, -.12, -.79], [.17, .2, .44]];
  pelt(b, g, 1700, { len: .014, lay: pose ? [0, -.9, -.4] : [0, .1, -.95], bare: [] }, () => blob(b, f, ...box, .0135 * g, { pen: fray(.02 * g, (x, y, z) => fur(b, pale(x, y, z) ? ot[1] : ot[0])) }));
  const N = pose ? [0, .53, .145] : [0, .176, .372], E = pose ? [.042, .562, .098, .01] : [.04, .15, .385, .01];
  b.s(BLACK, .25);
  ball(b, N, [.016, .011, .01], 8, 6);
  eyes(b, ...E);
  for (const s of [1, -1]) { b.s(ot[2], .9); ball(b, pose ? [s * .06, .578, .015] : [s * .058, .118, .29], [.013, .015, .01], 7, 5); }
  b.s(0xe9e2d6, .5);
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) b.bar([s * .025, N[1] - .012 - i * .005, N[2] - .012], [s * .095, N[1] - .01 - i * .014, N[2] - .03], .0012);
  return b;
}

// ---- a bear that takes a bath: it sits on y = 0 up to its chest in the water, leans against the rim behind it and has both arms on it; asleep, a folded towel on its head
const BEAR = [0x74492a, 0x9c7049, 0x3c281a, 0x4b301c];
export function bear(b, { g = 1, towel = 1 } = {}) {
  const f = beast([['o', 0, .5, .05, .46, .5, .42], ['o', 0, .95, -.05, .43, .42, .34], ['l', [0, 1.2, -.12], [.35, 1.16, -.16], .27, .21], ['l', [0, 1.3, -.08], [0, 1.55, .02], .25, .2],
    ['o', 0, 1.68, .04, .225, .2, .225], ['l', [0, 1.635, .2], [0, 1.605, .35], .112, .08], ['o', .105, 1.62, .1, .11, .11, .12], ['o', .165, 1.86, -.02, .062, .07, .034, .03],
    ['l', [.4, 1.15, -.17], [.76, 1.24, -.5], .165, .13], ['l', [.76, 1.24, -.5], [1.06, 1.28, -.56], .13, .105], ['o', 1.17, 1.27, -.56, .12, .085, .13, .05],
    ['l', [.2, .2, .2], [.3, .35, .62], .2, .15], ['l', [.3, .35, .62], [.3, .12, .95], .14, .11], ['o', .3, .12, 1.02, .12, .13, .09]], .09);
  const c = (x, y, z) => {
    const X = Math.abs(x), wet = y < 1.1 + .05 * noise(x * 6, 1, z * 6);
    if (z > .24 && y > 1.5 && X < .11) return BEAR[1];
    if (X > 1.06 || z > .92) return BEAR[2];
    if (y > 1.8 && X > .12 && z > -.03) return BEAR[3];
    return wet ? 0x46301f : y > 1.25 && noise(x * 5, y * 5, z * 5) > .6 ? 0x85572f : BEAR[0];
  };
  pelt(b, g, 7600, { len: .055, w: .13, lay: [0, -.85, -.35], bare: [[0, 1.66, .43, .06], [.075, 1.72, .22, .03]] },
    () => blob(b, f, [-1.36, -.02, -.78], [1.36, 2.0, 1.18], .045 * g, { pen: fray(.05 * g, (x, y, z) => fur(b, c(x, y, z))) }));
  b.s(BLACK, .22); ball(b, [0, 1.655, .425], [.05, .034, .03], 10, 7);
  b.s(0x241710, .7);
  for (const s of [1, -1]) {
    tube(b, Array.from({ length: 7 }, (_, i) => { const a = i / 6 * Math.PI; return [s * .078 + cos(a) * .032, 1.735 - sin(a) * .016, .232 + .012 * sin(a)]; }), .0062, 5);
    tube(b, Array.from({ length: 6 }, (_, i) => { const t = i / 5; return [s * t * .075, 1.578 - .02 * sin(t * Math.PI) + .014 * t, .395 - .1 * t * t]; }), .005, 4);
    for (let i = 0; i < 4; i++) { b.s(0x1c1512, .4); b.bar([s * (1.1 + i * .045), 1.24, -.45], [s * (1.11 + i * .047), 1.19, -.415], .011); }
  }
  if (!towel) return b;
  for (let i = 0; i < 3; i++) {
    const w = .17 - i * .006, y = 1.862 + i * .034, d = .115;
    for (let k = 0; k < 7; k++) { P.wool(b, k === 1 || k === 5 ? 0x2f6fa3 : 0xf2eee4); const x = -w + k / 7 * 2 * w, X = x + 2 * w / 7; bevel(b, x, y + .02 * cos(x * 8), X, -d, d, .034); }
  }
  return b;
}
// one strip of a folded towel, round at its front
const bevel = (b, x, y, X, z0, z1, h) => { const n = 7; for (let i = 0; i < n; i++) { const p = k => { const a = (k / n - .5) * Math.PI; return [y + h / 2 + sin(a) * h / 2, z1 + cos(a) * h / 2]; }, [y0, u] = p(i), [y1, w] = p(i + 1); b.quad([x, y0, u], [X, y0, u], [X, y1, w], [x, y1, w]); } b.quad([x, y + h, z1], [X, y + h, z1], [X, y + h, z0], [x, y + h, z0]); };
// a fire salamander, a hand long, black and yellow and shining; it sits up with its hands on the edge of something
export function salamander(b, { g = 1 } = {}) {
  const f = beast([['l', [0, .012, -.055], [0, .05, .04], .024, .021], ['l', [0, .05, .04], [0, .072, .062], .018, .018], ['o', 0, .078, .083, .025, .0165, .03], ['o', .017, .089, .078, .0085, .0085, .01, .006],
    ['l', [.018, .045, .038], [.034, .05, .062], .0075, .006], ['l', [.034, .05, .062], [.03, .056, .08], .006, .005], ['o', .03, .057, .086, .009, .004, .008, .004],
    ['l', [.018, .006, -.04], [.045, .0, -.025], .009, .007], ['l', [0, .01, -.06], [0, .0, -.13], .02, .012], ['l', [0, .0, -.13], [0, .012, -.2], .012, .003]], .012);
  blob(b, f, [-.07, -.03, -.215], [.07, .11, .125], .0062 * g, { pen: (x, y, z) => {
    const k = noise(Math.abs(x) * 55 + 3, y * 40, z * 42 + 9) + (Math.abs(Math.abs(x) - .015) < .006 && z > .06 ? .2 : 0);
    if (y < .03 + z * .3 && z > -.03) b.s(0x2a2622, .3); else b.s(k > .6 ? 0xf0b416 : 0x15130f, .16);
  } });
  for (const s of [1, -1]) { b.s(BLACK, .05); ball(b, [s * .0205, .0915, .084], .0058, 7, 5); b.s(0xf4e7b0, .2); ball(b, [s * .0238, .0935, .0868], .0014, 4, 3); }
  b.s(0x6a3a22, .5); tube(b, Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - .5) * 2.5; return [sin(a) * .0235, .0735 + .004 * a * a * .5, .083 + cos(a) * .0285]; }), .0009, 4); return b;
}
