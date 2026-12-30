// Ducks and cats of New Meridian, made to be looked at from an arm's length away: in Little Meridian they are the largest thing in town, below Midtown they take the metro.
// All of them stand on y = 0 at 0, 0 and look along +z, sizes in metres. g: how fine (1 close by, 2.2 from ten metres on). Draw them with b.t = null and put them somewhere with placed() (valdorne_animals.js).
import { blob, su, egg, limb } from './valdorne_blob.js';
import { noise, vary, blend } from './valdorne_fine.js';
import { sin, cos, atan2 } from '../../core/exact.js';
import { rng } from '../../core/util.js';
import { TAU, tube, ball, surf } from './craft.js';
import * as pen from './pens.js';
const { PI, min, max, abs, sqrt, round } = Math, len = (x, y, z) => sqrt(x * x + y * y + z * z), unit = v => { const l = len(...v) || 1; return v.map(a => a / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const grad = (f, [x, y, z], e = .002) => unit([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]);
// from a point inside along d to the skin of the shape f
const skinAt = (f, p, d, far = .3) => { let a = 0, c = far; for (let i = 0; i < 16; i++) { const m = (a + c) / 2; f(p[0] + d[0] * m, p[1] + d[1] * m, p[2] + d[2] * m) < 0 ? a = m : c = m; } return p.map((v, i) => v + d[i] * a); };
// one feather: from p along d, lying on a skin that looks along n; its tip stands off a little, so that the next row lies under it. edge: colour of the rim, heart: of its middle
function feather(b, p, n, d, l, w, edge, heart, lift = .05, shine = 0) {
  const k = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; d = unit(d.map((v, i) => v - n[i] * k)); const s = cross(n, d), at = (u, v, h) => p.map((q, i) => q + d[i] * u * l + s[i] * v * w + n[i] * h), N = unit(n.map((v, i) => v - d[i] * lift * 2));
  const leaf = (o, k, h) => { const q = [at(o, -.32 * k, h), at(o + (.55 - o) * k + .02, -.5 * k, h + lift * l * .55), at(o + (.86 - o) * k + .04, -.33 * k, h + lift * l * .86), at(o + (1 - o) * k, 0, h + lift * l), at(o + (.86 - o) * k + .04, .33 * k, h + lift * l * .86), at(o + (.55 - o) * k + .02, .5 * k, h + lift * l * .55), at(o, .32 * k, h)], m = b.n; for (const v of q) b.v(v, N); for (let i = 1; i < 6; i++) b.I.push(m, m + i + 1, m + i); };
  b.s(edge, .8); leaf(0, 1, .0006); if (heart === undefined) return; b.s(heart, shine ? .28 : .8, shine ? .35 : 0); leaf(.04, .78, .0014);
}

// ---- a duck that floats at y = 0. he: green head, grey sides, chestnut breast; she: brown, every feather with a light rim
export function duck(b, he = true, g = 1) {
  const f = (x, y, z) => { const X = abs(x); let d = egg(x, y - .078, z + .02, .124, .098, .235); d = su(d, egg(x, y - .086, z - .135, .098, .088, .1), .04); d = su(d, limb(x, y, z, [0, .1, -.17], [0, .128, -.285], .07, .024), .05); d = su(d, limb(x, y, z, [0, .13, .185], [0, .222, .224], .054, .034), .05); d = su(d, egg(x, y - .265, z - .24, .0365, .0375, .05), .03); return su(d, egg(X - .013, y - .254, z - .254, .022, .021, .03), .018); };
  const skin = he ? (x, y, z) => y > .15 && z > .15 ? (y < .172 + (z - .2) * .3 ? 0xf1eee6 : 0x17553a) : z > .13 ? 0x63402c : z < -.2 ? 0x1d1c1c : y > .15 ? 0x7d766b : 0xbdb8ac
    : (x, y, z) => { const n = noise(x * 60, y * 60, z * 26); if (y > .2 && z > .17) return y > .284 ? (n > .45 ? 0x55402c : 0x7a5f42) : abs(y - .268 - (z - .25) * .12) < .0065 ? 0x4a3826 : n > .55 ? 0xb99a72 : 0xc9ad85; return n > .5 ? 0xa8875f : 0x8e6f4c; };
  const top = (x, y, z) => z > .15 && y > .19, tint = (x, y, z) => b.s(vary(skin(x, y, z), () => noise(x * 90, y * 90, z * 90), .1), he && y > .172 && z > .16 ? .3 : .85, he && y > .172 && z > .16 ? .25 : 0);
  if (g > 1.6) blob(b, f, [-.14, -.03, -.33], [.14, .32, .31], .0118 * g, { L: 1.15, pen: tint }); else { blob(b, f, [-.14, -.03, -.33], [.14, .216, .31], .013, { L: 1.15, pen: tint, keep: (x, y, z) => !top(x, y - .012, z) }); const i0 = b.I.length; blob(b, f, [-.06, .186, .15], [.06, .312, .31], .0066, { L: 1.15, pen: tint }); hair(b, i0, he ? 500 : 900, (x, y, z) => [x * 3, y > .255 ? -.2 : -.9, -.7], { l: .011, w: .3, up: .03, wild: .2, tone: he ? .35 : .6 }); }
  // the bill: flat, a little wider in front, with a nail at the tip and two holes to breathe
  const bill = he ? 0xb9a53a : 0xb0713a, B = (u, v, up) => { const a = v * PI, w = (.0195 - .004 * u + .006 * max(0, u - .55)) * (u > .93 ? sqrt(max(0, 1 - ((u - .93) / .07) ** 2)) : 1), h = (.0155 * (1 - u) ** 1.6 + .0045) * (u > .93 ? .6 : 1); return [cos(a) * w, .25 - .018 * u + .006 * u * u + (up ? sin(a) * h : -sin(a) * .0042), .277 + u * .062]; };
  pen.gloss(b, bill); surf(b, (u, v) => B(u, v, 1), round(12 / g), round(10 / g), { flip: true }); pen.gloss(b, vary(bill, () => .1, .3)); surf(b, (u, v) => B(u, v, 0), round(8 / g), 4); if (g > 1.6) { pen.gloss(b, 0x0a0a0a); for (const s of [-1, 1]) ball(b, s * .036, .275, .258, .0075, 5); return b; }
  pen.gloss(b, 0x2a2018); ball(b, 0, .2395, .335, .0052, 6, .5); for (const s of [-1, 1]) { ball(b, s * .0075, .2545, .298, .0022, 5); b.s(he ? 0x17553a : 0xd6bf98, .7); ball(b, s * .0318, .2755, .2585, .0082, 8); pen.gloss(b, 0x080706); ball(b, s * .0345, .2757, .2592, .0066, 9); }
  // rows of feathers from the breast to the tail, small ones first
  const R = rng(he ? 21 : 9), back = [0, -.12, -1];
  for (let j = 0; j < 27; j++) { const t = j / 26, z = -.235 + .43 * (t), l = .052 - .03 * t, m = round((1.25 - .3 * t) * PI * .1 / (l * .52)); for (let i = 0; i <= m; i++) {
    const a = -.22 + (PI + .44) * (i + (j & 1) * .5 + (R() - .5) * .25) / m, y0 = .085 + max(0, z - .1) * .3, p = skinAt(f, [0, y0, z + (R() - .5) * .006], [cos(a), sin(a), 0], .22); if (p[2] > .165 && p[1] > .185) continue; const n = grad(f, p), d = [cos(a) * .12, back[1] * (1 - sin(a)), -1];
    if (he) { const c = skin(...p); if (c === 0x17553a || c === 0xf1eee6) continue; feather(b, p, n, d, l, l * .72, vary(c, R, .1), c === 0xbdb8ac ? vary(0xaaa598, R, .08) : vary(c, R, .16), .05); } else feather(b, p, n, d, l, l * .74, vary(z > .1 ? 0xb99a72 : 0xc4a67c, R, .12), vary(z > .1 ? 0x7a5a3d : 0x654a33, R, .16), .06);
  } }
  // the front of the breast
  for (let j = 0; j < 8; j++) for (let i = 0, m = 13 - j; i <= m; i++) { const e = .12 + j * .165, a = -.35 + (PI + .7) * (i + (j & 1) * .5) / m, d0 = [cos(a) * cos(e), sin(a) * cos(e), sin(e)], p = skinAt(f, [0, .1, .15], d0, .2); if (p[1] > .19 || p[1] < .005) continue; const n = grad(f, p), c = skin(...p); if (he && (c === 0x17553a || c === 0xf1eee6)) continue; const d = [n[0] * .6, -.35 - .5 * (1 - abs(n[1])), -.6]; feather(b, p, n, d, .027, .0215, vary(he ? 0x63402c : 0xb99a72, R, .1), vary(he ? 0x573624 : 0x80603f, R, .14), .05); }
  // wings folded over the back: short ones on the shoulder, the blue mirror between two white bars, long ones that cross over the tail
  for (const s of [-1, 1]) {
    const on = (a, z, h = .006) => { const p = skinAt(f, [0, .085, z], [s * cos(a), sin(a), 0], .22), n = grad(f, p); return [p.map((v, i) => v + n[i] * h), n]; }, main = he ? 0x8d857a : 0x705338, rim = he ? 0xa9a196 : 0xc4a67c;
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const [p, n] = on(.32 + i * .19 + r * .02, .085 - r * .037, .005 + r * .0012); feather(b, p, n, [-s * .1, -.05, -1], .056, .036, vary(rim, R, .1), vary(main, R, .14), .05); }
    for (let i = 0; i < 6; i++) { const [p, n] = on(.2 + i * .13, -.052 - i * .004, .0085); feather(b, p, n, [0, .02, -1], .062, .026, 0xefece4, 0x141414, .03); feather(b, p.map((v, k) => v + n[k] * .0016), n, [0, .02, -1], .05, .024, 0x20306e, 0x2c4fb4, .03, 1); }
    for (let i = 0; i < 5; i++) { const [p, n] = on(.86 + i * .13, -.015 - i * .006, .011 + i * .001); feather(b, p, n, [-s * .12, .02, -1], .15 - i * .008, .034, vary(rim, R, .08), vary(main, R, .1), .02); }
    for (let i = 0; i < 6; i++) { const [p, n] = on(1.0 + i * .07, -.14 - i * .008, .012 + i * .0013); feather(b, p, n, [-s * (.2 + i * .02), .05, -1], .15 - i * .009, .017, vary(0x5a4c40, R, .1), vary(0x3a3029, R, .1), .01); }
  }
  // the tail is a fan; his has two curls on top of it
  for (let i = 0; i < 10; i++) { const a = (i / 9 - .5) * 1.15; feather(b, [sin(a) * .02, .136 + abs(a) * -.006 + i % 2 * .001, -.262], [sin(a) * .2, 1, .1], [sin(a), .16, -cos(a)], .088, .024, he ? 0xe9e5da : 0xcbb088, he ? 0xd8d3c6 : 0x7a5d40, .02); }
  if (he) { b.s(0x161616, .4); for (const s of [-1, 1]) tube(b, Array.from({ length: 9 }, (_, i) => { const a = i / 8 * 4.2; return [s * .008, .15 + .017 - cos(a) * .017 * (1 - i * .05), -.285 - sin(a) * .017 * (1 - i * .05)]; }), Array.from({ length: 9 }, (_, i) => .0035 * (1 - i / 10)), 5); }
  return b;
}

// ---- cats
// Short hair: n fine blades grow out of everything drawn since corner number i0 of the list, lit like the skin below. lay(x, y, z): which way it lies there; tone: how much lighter and darker single hairs are
function hair(b, i0, n, lay, { l = .0105, w = .17, up = .15, wild = .3, tone = .3, bare = [], only, seed = 3 } = {}) {
  const { P, N, C, K, I } = b, m = (I.length - i0) / 3 | 0, R = rng(seed + n), c = b.c, k = b.k;
  for (let i = 0; i < n; i++) {
    const q = i0 + 3 * min(m - 1, R() * m | 0), a = I[q], e = I[q + 1], g = I[q + 2]; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const o = 1 - u - v, at = (L, s, j) => L[a * s + j] * o + L[e * s + j] * u + L[g * s + j] * v, p = [at(P, 3, 0), at(P, 3, 1), at(P, 3, 2)];
    if (K[a * 4 + 3] || p[1] < .013 || only && !only(...p) || bare.some(s => (abs(p[0] - s[0])) ** 2 + (p[1] - s[1]) ** 2 + (p[2] - s[2]) ** 2 < s[3] * s[3])) continue;
    const M = unit([N[a * 4], N[a * 4 + 1], N[a * 4 + 2]]), D = unit(lay(...p)), d = D[0] * M[0] + D[1] * M[1] + D[2] * M[2], t = unit([0, 1, 2].map(j => D[j] - M[j] * d + M[j] * up + (R() - .5) * wild)), s = unit(cross(t, M)), L = l * (.55 + R() * .8) * min(1, .35 + p[1] * 12), W = L * w * .5, h = 1 - tone * .5 + R() * tone, j = b.n;
    b.c = [min(255, at(C, 4, 0) * h), min(255, at(C, 4, 1) * h), min(255, at(C, 4, 2) * h), 245]; b.k = [0, 0, 0, 0]; const Q = (s0, f) => p.map((v, i) => v + s[i] * W * s0 + t[i] * L * f - M[i] * .0006 * (1 - f)); b.v(Q(-1, 0), M); b.v(Q(1, 0), M); b.v(Q(0, 1), M); I.push(j, j + 1, j + 2);
  }
  b.c = c; b.k = k; return b;
}
// a: the coat, d: its stripes, l: chin, chest and paws; patch: large spots of two colours on white; mask: ears, face, paws and tail are dark
export const COATS = {
  tabby: { a: 0x8d7c68, d: 0x4d4036, l: 0xd2c4ae }, ginger: { a: 0xbd8853, d: 0x9a6535, l: 0xeadcc6 }, grey: { a: 0x73787e, d: 0x676c72, l: 0x868b90 }, black: { a: 0x211f1e, d: 0x1b1918, l: 0x211f1e, sock: 0xe9e5dc }, white: { a: 0xe6e1d6, d: 0xdcd6c9, l: 0xf0ece3 }, patched: { a: 0xe8e3d8, d: 0xe8e3d8, l: 0xf0ece3, patch: [0xb97a42, 0x2a2624] }, cream: { a: 0xd9c8ac, d: 0xd2bf9f, l: 0xe6d9c2, mask: 0x4a382e },
};
const EYE = { tabby: 0xa3a83c, ginger: 0xb98a2c, grey: 0xc99a34, black: 0xc7b83a, white: 0x6f9fb4, patched: 0x9fa84a, cream: 0x6fa3c4 };
// what colour the coat has at a place. s: how far along the back (metres), pale: 0 to 1 on chin, chest, belly and paws, dark: 0 to 1 on ears, face, paws, tail
function coatOf(o, seed) { return (x, y, z, s, pale, dark) => {
  const n = noise(x * 9 + seed, y * 9, z * 9), k = noise(x * 34, y * 34 + seed, z * 34); let c = o.a; if (o.patch) { const p = noise(x * 7.5 + seed * 3.1, y * 7.5, z * 7.5), q = noise(x * 6 + 40 + seed, y * 6, z * 6); if (p > .56) c = o.patch[0]; if (q > .62) c = o.patch[1]; if (pale > .5) c = o.l; } else { const w = sin(s * 128 + n * 7) + (k - .5) * .9; c = blend(o.a, o.d, min(1, max(0, (w - .1) * 1.6))); if (pale > 0) c = blend(c, o.l, min(1, pale)); if (o.sock && pale > .72) c = o.sock; if (o.mask) c = blend(c, o.mask, min(1, dark * 1.15)); }
  return blend(c, k > .5 ? 0xffffff : 0, abs(k - .5) * .13);
}; }
// ears, eyes, nose and whiskers of a head at c that looks along yaw (0: +z) and nods by nod; open: eyes open (1), half (.4), closed (0)
function face(b, [cx, cy, cz], yaw, nod, o, kind, { open = 1, k = 1, g = 1, dark } = {}) {
  const ey = cos(yaw), es = sin(yaw), ny = cos(nod), ns = sin(nod), at = (x, y, z) => { x *= k; y *= k; z *= k; const v = y * ny - z * ns, w = y * ns + z * ny; return [cx + x * ey + w * es, cy + v, cz - x * es + w * ey]; }, back = o.mask ?? (o.patch ? o.patch[1] : o.d === o.a ? o.a : blend(o.a, o.d, .6));
  // an ear is a shell: outside coat, inside skin with a few light hairs
  for (const s of [-1, 1]) { const E = (u, v, r) => { const w = .0188 * (1 - v ** 1.6) + .0014, a = (u - .5) * 2.5; return at(s * (.0295 + v * .0095 + .004 * v * v) + sin(a) * w, .0285 + v * .039 - (1 - cos(a)) * .003, -.004 - .008 * v + (1 - cos(a)) * w * .8 - r); }; b.s(back, .95); surf(b, (u, v) => E(u, v, .0012), round(8 / g), round(6 / g), { flip: false }); b.s(kind === 'black' || o.mask ? 0x54433f : 0xa98478, .85); surf(b, (u, v) => E(u, v, 0), round(8 / g), round(6 / g), { flip: true });
    if (g < 1.6) { b.s(blend(o.l, 0xffffff, .2), .95); for (let i = 0; i < 11; i++) { const t = i / 10; b.tri(at(s * (.016 + t * .017), .0305 + sin(t * 5) * .002, .011), at(s * (.0176 + t * .017), .0305 + sin(t * 5) * .002, .011), at(s * (.0245 + t * .0145), .046 + t * .010 + sin(t * 9) * .003, .0085), unit([es, .2, ey])); } } }
  const eyeAt = s => at(s * .0212, .0085, .0395); for (const s of [-1, 1]) {
    if (open < .1) { b.s(0x1a1411, .7); tube(b, [-1, -.5, 0, .5, 1].map(t => at(s * .0212 + t * .0088, .0068 - .0026 * (1 - t * t) + s * t * .0012, .0432 - .0035 * t * t - (t * s > 0 ? .003 * t * s : 0))), .0011, 4); continue; }
    b.s(0x17110e, .5); ball(b, ...eyeAt(s), .0100 * k, 10, .86); b.s(EYE[kind], .06); ball(b, ...at(s * .0217, .0085, .0407), .0092 * k, 12, .8 * open); b.s(0x050505, .05); ball(b, ...at(s * .0224, .0085, .0462), .0043 * k, 8, 1.45 * open); if (g < 1.6) { b.s(0xffffff, .1); ball(b, ...at(s * .0224 + .0022, .0122, .0498), .0011 * k, 5); } }
  b.s(kind === 'black' || kind === 'grey' || o.mask ? 0x3a2c2a : 0xb9786c, .45); { const p = (x, y, z) => at(x, y, z), A = p(-.0062, -.0068, .0605), B = p(.0062, -.0068, .0605), C = p(0, -.0132, .0632), D = p(0, -.0052, .0592), n = unit([es, .1, ey]); b.tri(A, C, B, n); b.tri(A, B, D, unit([es, .8, ey])); }
  b.s(0x2a1d1a, .7); tube(b, [at(0, -.0125, .0625), at(0, -.0165, .0605)], .0007, 4); for (const s of [-1, 1]) tube(b, [at(0, -.0165, .0608), at(s * .005, -.0186, .0597), at(s * .0105, -.0172, .056)], .0007, 4);
  if (g < 1.6) { b.s(0xf3efe6, .4); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const t = i / 5; tube(b, [at(s * .012, -.0095 - t * .004, .0565), at(s * (.042 + t * .003), -.006 - t * .013, .053 - t * .006), at(s * .078, -.012 - t * .026, .038 - t * .01)], [.00045, .00035, .00012], 3); } for (const s of [-1, 1]) for (let i = 0; i < 2; i++) tube(b, [at(s * (.017 + i * .005), .0185, .037), at(s * (.022 + i * .008), .036, .036)], [.0004, .0001], 3); }
}
const HEAD = (x, y, z) => { const X = abs(x); let d = egg(x, y, z, .0465, .0435, .0465); d = su(d, egg(X - .021, y + .011, z - .022, .0245, .019, .023), .014); d = su(d, egg(x, y + .013, z - .045, .0205, .0135, .0185), .012); return su(d, egg(X - .0095, y + .0115, z - .0525, .0095, .0078, .0095), .006); };
const headAt = ([cx, cy, cz], yaw, nod = 0) => { const a = cos(yaw), e = sin(yaw), c = cos(nod), s = sin(nod); return (x, y, z) => { x -= cx; y -= cy; z -= cz; const u = x * a - z * e, w = x * e + z * a; return HEAD(u, y * c + w * s, -y * s + w * c); }; };
// a tail through a few points becomes a soft curve
const bend = p => { const o = []; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 2; k++) { const [a, b, c, d] = [p[max(0, i - 1)], p[i], p[i + 1], p[min(p.length - 1, i + 2)]], t = k / 2; o.push(b.map((v, j) => v + .5 * t * (c[j] - a[j] + t * (2 * a[j] - 5 * v + 4 * c[j] - d[j] + t * (3 * (v - c[j]) + d[j] - a[j]))))); } return [...o, p[p.length - 1]]; };
const chain = (x, y, z, p, r) => { let d = 9; for (let i = 0; i < p.length - 1; i++) d = min(d, limb(x, y, z, p[i], p[i + 1], r(i / (p.length - 1)), r((i + 1) / (p.length - 1)))); return d; };

// pose: 'sit', 'curl' (asleep, rolled in), 'loaf' (paws tucked in), 'walk' (step: 0 to 1, where in its stride); look: how far the head is turned, coat: one of COATS
export function cat(b, { pose = 'sit', coat = 'tabby', g = 1, look = 0, step = 0, open = 1, seed = 1, nod = 0, tail = 0 } = {}) {
  const o = COATS[coat], tint = coatOf(o, seed), i0 = b.I.length, fur = g < 1.6; let f, lo, hi, H, Y = look, N = nod, col, lay, bare = [];
  const headTone = (x, y, z) => { const u = x - H[0], v = y - H[1], w = z - H[2], a = cos(Y), e = sin(Y), X = u * a - w * e, Z = u * e + w * a; return len(u, v, w) > .064 ? null : [X, v, Z]; };
  const onHead = (x, y, z, h) => { const [X, V, Z] = h, muzzle = min(1, max(0, (Z - .03) * 60)) * min(1, max(0, (.003 - V) * 160)), ring = abs(len(X, V * .8, 0) - .034) < .006 ? .006 : 0; return tint(x, y, z, abs(X) < .02 && V > .012 ? abs(X) * 1.15 : V * .55 + abs(X) * .3 + ring, muzzle + (V < -.022 ? .8 : 0), min(1, max(0, (Z - .012) * 40))); };
  if (pose === 'sit') {
    H = [0, .368, .074]; const h = headAt(H, Y, N), T = bend(tail ? [[0, .05, -.15], [.02, .06, -.22], [.03, .2, -.25], [.02, .3, -.22]] : [[0, .03, -.145], [.09, .022, -.14], [.142, .02, -.05], [.132, .019, .05], [.06, .017, .118]]);
    f = (x, y, z) => { const X = abs(x); let d = egg(x, y - .088, z + .062, .083, .088, .104); d = su(d, limb(x, y, z, [0, .125, -.045], [0, .245, .028], .073, .05), .05); d = su(d, egg(x, y - .205, z - .046, .058, .085, .05), .04); d = su(d, limb(x, y, z, [0, .27, .036], [0, .34, .06], .045, .037), .03); d = su(d, limb(X, y, z, [.034, .19, .062], [.031, .028, .088], .0245, .0152), .018); d = su(d, egg(X - .031, y - .0125, z - .102, .0185, .0135, .026), .01); d = su(d, egg(X - .068, y - .07, z + .018, .036, .064, .074), .03); d = su(d, egg(X - .063, y - .0125, z - .05, .018, .013, .034), .012); d = su(d, chain(x, y, z, T, t => .0175 - .006 * t), .014); return su(d, h(x, y, z), .02); };
    lo = [-.13, -.004, -.28]; hi = [.17, .43, .15]; col = (x, y, z) => { const t = headTone(x, y, z); if (t) return onHead(x, y, z, t); const chest = z > .055 && abs(x) < .042 && y > .13, paw = y < .034 && z > .02 && abs(x) < .1, tl = chain(x, y, z, T, () => .02) < .004; return tint(x, y, z, tl ? (x + z) * .7 : y * .8 + (abs(x) > .05 ? z * .3 : 0), chest ? .85 : paw ? .95 : 0, tl ? 1 : paw ? 1 : max(0, .25 - y) * .5); };
    lay = (x, y, z) => y > .325 ? [x * 4, .4, -1] : z > .05 ? [x, -1, .15] : [x * .5, -1, -.35];
  } else if (pose === 'curl') {
    H = [.082, .083, .108]; Y = 2.55 - PI / 2 - .2 + look; N = .42; const h = headAt(H, Y, N), T = bend([[-.135, .04, -.07], [-.175, .034, .02], [-.135, .031, .108], [-.045, .028, .163], [.045, .026, .172]]);
    f = (x, y, z) => { let d = egg(x + .006, y - .068, z + .012, .172, .072, .128); d = su(d, egg(x + .092, y - .072, z - .012, .082, .069, .088), .03); d = su(d, egg(x - .088, y - .078, z + .032, .07, .062, .074), .03); d = su(d, egg(x + .02, y - .098, z + .062, .1, .046, .05), .04); d = max(d, .0 - 9); d = su(d, limb(x, y, z, [.12, .045, .05], [.035, .022, .135], .026, .0155), .02); d = su(d, limb(x, y, z, [-.07, .03, .075], [.01, .02, .128], .024, .015), .014); d = su(d, chain(x, y, z, T, t => .0205 - .007 * t), .01); return su(d, h(x, y, z), .015); };
    lo = [-.21, -.004, -.16]; hi = [.18, .19, .21]; col = (x, y, z) => { const t = headTone(x, y, z); if (t) return onHead(x, y, z, t); const tl = chain(x, y, z, T, () => .022) < .004, a = atan2(z - .03, x); return tint(x, y, z, tl ? (x - z * .4) * .75 : a * .1, y < .03 && !tl ? .7 : 0, tl ? 1 : 0); };
    lay = (x, y, z) => { const a = headTone(x, y, z); return a ? [x - H[0], .3, z - H[2]] : [z - .02, -.35, -x]; };
  } else if (pose === 'loaf') {
    H = [0, .178, .155]; const h = headAt(H, Y, N), T = bend([[0, .05, -.17], [.075, .026, -.15], [.105, .02, -.05], [.095, .018, .05]]);
    f = (x, y, z) => { const X = abs(x); let d = egg(x, y - .078, z + .02, .088, .08, .17); d = su(d, egg(x, y - .085, z - .075, .068, .076, .07), .04); d = su(d, limb(x, y, z, [0, .115, .1], [0, .16, .138], .046, .038), .03); d = su(d, egg(X - .068, y - .056, z + .075, .038, .055, .07), .03); d = su(d, limb(X, y, z, [.045, .03, .06], [.02, .0165, .135], .024, .0165), .015); d = su(d, chain(x, y, z, T, t => .019 - .006 * t), .012); return su(d, h(x, y, z), .02); };
    lo = [-.12, -.004, -.21]; hi = [.13, .25, .235]; col = (x, y, z) => { const t = headTone(x, y, z); if (t) return onHead(x, y, z, t); const tl = chain(x, y, z, T, () => .021) < .004, paw = z > .07 && y < .034; return tint(x, y, z, tl ? (x + z) * .7 : z * .78 + y * .12, paw ? .95 : z > .1 && y < .13 ? .7 : 0, tl || paw ? 1 : 0); };
    lay = (x, y, z) => y > .15 && z > .09 ? [x * 4, .4, -1] : [x * .6, -.55, -1];
  } else {
    // on the move: diagonal legs go together, the tail is up
    H = [0, .283, .212]; const h = headAt(H, Y, N), q = i => { const t = (step + [0, .5, .5, 0][i]) % 1, st = t < .6 ? 1 - t / .3 : (t - .6) / .2 - 1, up = t < .6 ? 0 : sin((t - .6) / .4 * PI); return [st * .062, up * .035]; }, L = [[1, .1], [-1, .1], [1, -.13], [-1, -.13]].map(([s, z], i) => { const [a, u] = q(i), k = i < 2; return [[s * .036, .19, z], [s * .034, .1 + u * .5, z + a * .45 + (k ? -.012 : -.03)], [s * .031, .026 + u, z + a + (k ? 0 : -.012)], [s * .031, .013 + u, z + a + .02]]; }), T = bend([[0, .235, -.185], [0, .265, -.25], [.004, .34, -.285], [.012, .42, -.272], [.02, .455, -.245]]);
    f = (x, y, z) => { let d = egg(x, y - .204, z - .06, .056, .073, .1); d = su(d, egg(x, y - .222, z + .03, .052, .054, .12), .05); d = su(d, egg(x, y - .212, z + .118, .056, .067, .085), .045); d = su(d, limb(x, y, z, [0, .222, .11], [0, .27, .186], .05, .037), .035); for (const [a, c, e, p] of L) { d = su(d, limb(x, y, z, a, c, .034, .0185), .026); d = su(d, limb(x, y, z, c, e, .0175, .0125), .01); d = su(d, egg(x - p[0], y - p[1], z - p[2], .0165, .0125, .0235), .008); } d = su(d, chain(x, y, z, T, t => .0155 - .005 * t), .014); return su(d, h(x, y, z), .018); };
    lo = [-.075, -.004, -.31]; hi = [.08, .48, .315]; col = (x, y, z) => { const t = headTone(x, y, z); if (t) return onHead(x, y, z, t); const tl = z < -.19 && y > .22, paw = y < .04; return tint(x, y, z, tl ? y * .8 : z * .8 + (y < .16 ? y * .7 : 0), paw ? .95 : y < .16 && abs(x) < .025 ? .6 : 0, tl || y < .1 ? 1 : 0); };
    lay = (x, y, z) => y > .25 && z > .18 ? [x * 4, .4, -1] : y < .17 ? [0, -1, -.1] : z < -.2 ? [0, 1, -.3] : [x * .6, -.45, -1];
  }
  blob(b, f, lo, hi, .0115 * g, { L: 1.15, pen: (x, y, z) => b.s(col(x, y, z), .97) }); if (fur) { const a = cos(Y), e = sin(Y); for (const s of [-1, 1]) bare.push([H[0] + s * .021 * a + .04 * e, H[1] + .008, H[2] - s * .021 * e + .04 * a, .0125]); bare.push([H[0] + .06 * e, H[1] - .012, H[2] + .06 * a, .011]); hair(b, i0, round(5200 / g), lay, { bare, seed }); }
  face(b, H, Y, N, o, coat, { open: pose === 'curl' ? 0 : open, g }); return b;
}
