// The garden round Longback. Clipped bushes stand in rows like waves, with blossom along their crests for foam: the dragon swims in them. A way of stone slabs leads from its tail, where people leave their shoes,
// to its pearl. At its side a mason sets in new plates, and whoever comes by may add one. Metres, y is up.
import { rng, lerp, clamp, damp, smooth, packRGB, lin } from '../../core/util.js';
import { M } from '../prefabs.js';
import { write } from './craft.js';
import { add, pen, glow, sin, cos, atan2, hypot, min, max, abs, sqrt, floor, round, PI, TAU, nrm, sub, cross, skin, tube, ball, curve, chance, blend, blossom, sprig, lantern } from './hanlu_kit.js';
import { quay } from './hanlu_harbour.js';
let seed = 7300;
const thing = (n, range, fn, o = {}) => { const s = seed++; add(n, range, b => fn(b, 1, rng(s)), { near: 34, far: b => fn(b, 0, rng(s)), ...o }); };
const granite = (b, c = 0xb8b2a4, moss = .35) => b.scan('granite', c, { wear: .5, moss, size: .8 }), CREAM = 0xe6d8ae, BLUE = 0x2a5aa8;

// ---- a bush clipped into a wave, 3.2 m along x: a steep front (+z), a gentle back, blossom along the crest. Its foot goes half a metre into the ground, for slopes
const L = 1.62, LOOK = [[92, 0xfbf8ee], [30, 0xfbf8ee], [84, 0xe06a96], [0, 0]], GREEN = [[0x22331a, 0x4a6428], [0x24361a, 0x52702a], [0x26371c, 0x4c6630], [0x203018, 0x486030]], crest = t => max(0, 1 - abs(t - .46) / .26);
const shell = (n, m, seed) => Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 3 }, (_, q) => {
  const j = clamp(q - 1, 0, m), u = i / n * 2 - 1, e = sqrt(max(0, 1 - abs(u) ** 2.6)), a = j / m * PI, k = n > 4 ? 1 + (chance(u * 2.4 + seed * 7, a * 1.7, seed) - .5) * .34 + (chance(u * 6 + seed, a * 4.5, 5) - .5) * .1 : 1;
  return [u * L, q === 0 || q === m + 2 ? -.55 : sin(a) ** .72 * e * k, (cos(a) * .95 + .24 * sin(a) ** 2) * (.35 + .65 * e) * k];
}));
// a place on it (u along, t from front to back, both 0 to 1) and which way it looks there
const onto = (P, u, t) => { const n = P.length - 1, m = P[0].length - 3, i = min(n - 1, floor(u * n)), j = 1 + min(m - 1, floor(t * m)), f = u * n - i, g = t * m - j + 1, A = P[i][j], B = P[i + 1][j], C = P[i][j + 1], D = P[i + 1][j + 1]; return [[0, 1, 2].map(q => lerp(lerp(A[q], B[q], f), lerp(C[q], D[q], f), g)), nrm(cross(sub(D, A), sub(C, B)))]; };
const bush = (v, f) => b => {
  const R = rng(640 + v), P = f > 1 ? shell(14, 10, v) : f ? shell(8, 6, v) : shell(4, 4, v), m = P[0].length - 3, [n, c] = LOOK[v], [lo, hi] = GREEN[v], out = g => (g[1] < 0 ? g.map(q => -q) : g);
  b.scan('grass', lo, { own: true, size: .5, rough: .95, wear: 0 });
  skin(b, P, { tint: (i, j) => { const y = max(0, P[i][j][1] + P[i + 1][j + 1][1]) / 2, q = blend(lo, hi, clamp(y * (f > 1 ? .8 : 1.1))); return n ? blend(q, c, crest((j - .5) / m) * n / 92 * [.40, .22, .08][f]) : q; } });
  for (let i = 0; i < (f > 1 ? 190 : f ? 26 : 0); i++) { const [p, g] = onto(P, .04 + R() * .92, .02 + R() * .96); sprig(b, p, out(g), f > 1 ? .088 : .23, R, p[1] > .55 ? [214, 246, 146] : [158, 194, 108]); }
  if (f) for (let i = 0; i < (f > 1 ? n : n * .3); i++) { const [p, g] = onto(P, .06 + R() * .88, clamp(.46 + (R() - R()) * .28)), e = f > 1 ? .036 * R.range(.75, 1.25) : .085, q = blend(c, R() < .5 ? 0xffffff : 0xe8c8b0, R() * .25); f > 1 ? blossom(b, p.map((s, k) => s + out(g)[k] * .025), out(g), e, q, R() * TAU) : b.s(q, .8).quad(...[0, 1, 2, 3].map(k => { const t = k * PI / 2 + i, h = out(g), a = nrm(cross(h, [0, .3, 1])), d = cross(h, a); return [0, 1, 2].map(s => p[s] + h[s] * .03 + (a[s] * cos(t) + d[s] * sin(t)) * e); })); }
};
for (const v of [0, 1, 2, 3]) add('gdWave' + v, 1100, bush(v, 2), { near: 20, upto: 95, mid: bush(v, 1), far: bush(v, 0) });

// ---- shoes. A shoe is a stack of outlines, its toe at +z; the pair stands at (x, y, z), turned by a
const sole = (l, y, w, z0, z1) => Array.from({ length: 14 }, (_, i) => { const t = i / 14 * TAU, z = lerp(z0, z1, .5 - .5 * cos(t)), k = .178 * w * (1 - .26 * smooth(.12, -.34, z)); return [-sin(t) * k * l, y * l, z * l]; });
const KINDS = [ // sneakers, boots, sandals
  [[.0, 1, -.5, .5], [.09, 1.03, -.51, .51], [.10, .95, -.48, .48], [.21, .88, -.48, .41], [.33, .68, -.47, .14], [.37, .56, -.43, .04], [.2, .5, -.4, .03]],
  [[.0, 1, -.5, .5], [.08, 1.02, -.51, .51], [.09, .94, -.48, .48], [.24, .86, -.48, .38], [.42, .72, -.48, .12], [.7, .66, -.47, .05], [1.02, .74, -.5, .08], [1.03, .66, -.47, .05], [.7, .6, -.44, .02]],
  [[.0, .96, -.5, .5], [.06, .98, -.5, .5], [.075, .94, -.49, .49], [.076, .02, -.02, .02]]];
function pair(b, f, x, y, z, a, k, c, c2, l = .27) {
  for (const s of [1, -1]) {
    b.at(x + cos(a) * s * l * .22, y, z - sin(a) * s * l * .22, a + s * .06); const P = KINDS[k].map(([h, w, z0, z1]) => sole(l, h, w, z0, z1));
    if (!f) { b.s(c, .7); b.box(-l * .16, 0, -l * .5, l * .16, l * (k === 1 ? 1 : k ? .1 : .3), l * (k === 1 ? .1 : .45), 'b'); continue; }
    if (k < 2) { b.s(c2, .7); skin(b, P.slice(0, 3), { wrap: 1 }); b.s(c, k ? .35 : .8); skin(b, P.slice(2, -1), { wrap: 1 }); b.s(0x2a2420, .95); skin(b, P.slice(-2), { wrap: 1 }); b.tri(P.at(-1)[0], P.at(-1)[4], P.at(-1)[9]); }
    else { b.s(c2, .85); skin(b, P, { wrap: 1 }); b.s(c, .7); for (const e of [1, -1]) tube(b, curve([[e * l * .165, l * .06, -l * .04], [e * l * .12, l * .2, l * .1], [0, l * .1, l * .3]], 4), l * .03, 6); }
    if (!k) { b.s(0xf4f0e6, .8); for (let i = 0; i < 4; i++) b.bar([-l * .07, l * (.35 - i * .035), l * (.06 + i * .06)], [l * .07, l * (.35 - i * .035), l * (.06 + i * .06)], l * .022); }
  }
  b.at();
}
const SHOES = [[0, 0xf0ece4, 0xf8f8f4], [2, 0x7a4a2a, 0xc09a6a], [1, 0xe8b820, 0x3a3a38], [0, 0x2f4a78, 0xf4f4f0], [2, 0x2f6f9a, 0x2a2a2e], [0, 0xd85a48, 0xf4f0e8], [1, 0xc8382c, 0x2a2a2a], [2, 0x4a3a30, 0xb08a5a], [0, 0x3a3a3e, 0xe8e4dc], [1, 0x2f7a68, 0xe8e0c8], [0, 0x8a6ab0, 0xf4f4f4], [2, 0xb03a5a, 0xd8b888]];
thing('gdShoes', 220, (b, f, R) => {
  pen(b, 'timber', 0x7a5838); for (const x of [-1.18, 1.18]) for (const z of [-.2, .2]) b.box(x - .035, -.2, z - .035, x + .035, z < 0 ? 1.42 : 1.3, z + .035); for (const x of [-1.18, 1.18]) { f ? b.bev(x - .03, 1.3, -.34, x + .03, 1.37, .36, .01) : 0; }
  for (const y of [.14, .5, .86]) for (let i = 0; i < 3; i++) { pen(b, 'plank', blend(0xa07c50, 0x7a6248, R() * .6), { seed: i }); b.bev(-1.2, y, -.19 + i * .13, 1.2, y + .025, -.07 + i * .13, .006); }
  pen(b, 'timber', 0x5f4630); for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const z = s * (.1 + i * .15), y = 1.62 - i * .085; b.at(0, y, z, 0, s * .52); b.bev(-1.42, -.012, -.1, 1.42, .014, .1, .006); } b.at(); b.box(-1.42, 1.635, -.05, 1.42, 1.67, .05); // a small roof of boards
  let n = 0; for (const y of [.165, .525, .885]) for (let i = 0; i < 5; i++) { if (R() < .16) continue; const [k, c, c2] = SHOES[n++ % SHOES.length], small = R() < .3; pair(b, f, -.96 + i * .48 + (R() - .5) * .06, y, .02 + (R() - .5) * .05, (R() - .5) * .3 + (R() < .3 ? PI : 0), k, c, c2, small ? .19 : .26); }
  pair(b, f, -.5, 0, .72, .5, 1, 0xe8b820, 0x3a3a38, .18); pair(b, f, .42, 0, .62, -.3, 0, 0x5a7a4a, 0xf0ece0, .27); // somebody was in a hurry
});
// the board that asks for it: the sleeper itself, painted by a child
thing('gdSign', 260, (b, f) => {
  pen(b, 'timber', 0x6a4a30); for (const x of [-1.0, 1.0]) { b.bev(x - .055, -.4, -.055, x + .055, 2.2, .055, .012); granite(b); b.lathe([[.2, -.1], [.2, .1], [.12, .16], [0, .162]], f ? 14 : 6, x, 0); pen(b, 'timber', 0x6a4a30); }
  for (let i = 0; i < 5; i++) { pen(b, 'plank', i & 1 ? 0xd8c8a0 : 0xcdbb92, { seed: i }); b.bev(-.95, .98 + i * .2, -.022, .95, 1.175 + i * .2, .022, .006); }
  for (const s of [1, -1]) { pen(b, 'timber', 0x4a3526); b.at(0, 2.22, s * .17, 0, s * .5); b.bev(-1.3, -.015, -.2, 1.3, .02, .2, .008); } b.at(); if (!f) return;
  const line = curve([[-.8, 1.12, .035], [-.55, 1.3, .035], [-.3, 1.12, .035], [-.02, 1.34, .035], [.24, 1.13, .035], [.46, 1.36, .035], [.6, 1.5, .035]], 6); b.s(0x2a8a7c, .6); skin(b, line.map((p, i) => { const w = lerp(.012, .062, min(1, i / 20)); return [[p[0], p[1] - w, .026], [p[0], p[1] - w * .7, .036], [p[0], p[1] + w * .7, .036], [p[0], p[1] + w, .026]]; }), {});
  b.s(0xdd8a2a, .6); for (let i = 4; i < 34; i += 3) { const p = line[i], w = lerp(.012, .062, min(1, i / 20)); b.tri([p[0] - .03, p[1] + w, .032], [p[0] + .03, p[1] + w, .032], [p[0] - .02, p[1] + w + .06, .032], [0, 0, 1]); }
  b.s(0x2a8a7c, .6); b.at(.66, 1.53, .03, 0, PI / 2); b.lathe([[.105, 0], [.09, .008], [0, .01]], 16); b.at(); b.s(0x1a1a1a, .5); for (const x of [.63, .72]) b.bar([x - .022, 1.545, .044], [x + .022, 1.545, .044], .01); // two closed eyes
  b.s(0x8e2f22, .7); const T = 'HE IS ASLEEP', U = 'SHOES OFF PLEASE'; write(b, T, 0, 1.72, .026, .15); b.s(0x3a3026, .7); write(b, U, 0, 1.585, .026, .085);
});
// a millstone, to step on
thing('gdStep', 180, (b, f) => { granite(b, 0xaaa294, .5); b.lathe([[.66, -.5], [.67, .17], [.645, .225], [.6, .24], [0, .242]], f ? 34 : 10); if (!f) return; b.s(0x4a463e, .95); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, e = a + .22; b.quad([cos(a) * .13, .2445, sin(a) * .13], [cos(e) * .58, .2445, sin(e) * .58], [cos(e + .025) * .58, .2445, sin(e + .025) * .58], [cos(a + .1) * .13, .2445, sin(a + .1) * .13], [0, 0, 1, 1], [0, 1, 0]); } b.s(0x1c1a17, 1); b.quad([-.08, .246, -.08], [-.08, .246, .08], [.08, .246, .08], [.08, .246, -.08], [0, 0, 1, 1], [0, 1, 0]); });

// ---- plates. One that looks along +z, 34 cm across times s; d: what is painted on it, paint: sets the pen for that
export function dish(b, d, paint, f = 1, s = 1) {
  const n = f ? 26 : 9, ring = (r, z) => Array.from({ length: n }, (_, i) => { const a = -i / n * TAU; return [cos(a) * r * s, sin(a) * r * s, z * s]; }), lie = r => .0155 + max(0, r - .118) * .468, P = (x, y) => [x * s, y * s, lie(hypot(x, y)) * s];
  b.scan('crackle', 0xf4f0e6, { rough: .13, wear: .15, size: .5 }); skin(b, [[.172, -.012], [.172, .03], [.165, .036], [.118, .014], [.1, .012], [.001, .012]].map(([r, z]) => ring(r, z)), { wrap: 1 }); paint(b);
  const leaf = (x, y, a, l, w) => { const o = P(x, y), q = Array.from({ length: 9 }, (_, i) => { const t = i / 8 * TAU, u = cos(t) * l, v = sin(t) * w; return P(x + cos(a) * u - sin(a) * v, y + sin(a) * u + cos(a) * v); }); for (let i = 0; i < 8; i++) b.tri(o, q[i], q[i + 1], [0, 0, 1]); };
  for (const [r0, r1] of f ? [[.159, .147], [.128, .124]] : [[.159, .14]]) skin(b, [r0, r1].map(r => ring(r, lie(r) + .0012)), { wrap: 1 }); if (!f && d < 9) { leaf(0, 0, 0, .06, .06); return; }
  if (d === 0) for (let i = 0; i < 6; i++) leaf(cos(i * PI / 3) * .05, sin(i * PI / 3) * .05, i * PI / 3, .038, .019);
  if (d === 1) for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) leaf(-.066 + i * .033, .04 - j * .036 + (i & 1 ? .009 : -.004), i & 1 ? -.5 : .5, .024, .007);
  if (d === 2) for (let i = 0; i < 10; i++) { const a = i * PI / 5; leaf(cos(a) * .058, sin(a) * .058, a, .028, .008); } if (d === 2) leaf(0, 0, 0, .026, .026);
  if (d === 3) for (let i = 0; i < 16; i++) { const a = i * .62, r = .012 + i * .0052; leaf(cos(a) * r, sin(a) * r, a, .009, .009); }
  if (d === 9) { // a fish. Its tail is chipped
    leaf(-.012, 0, .06, .066, .034); b.tri(P(.044, .004), P(.098, .042), P(.076, .002), [0, 0, 1]).tri(P(.044, .004), P(.076, .002), P(.092, -.034), [0, 0, 1]).tri(P(-.02, .03), P(.03, .026), P(.022, .056), [0, 0, 1]).tri(P(-.016, -.03), P(.02, -.026), P(.018, -.05), [0, 0, 1]);
    for (let i = 0; i < 7; i++) leaf(-.075 + i * .025, -.082 + (i & 1 ? .006 : 0), i & 1 ? -.4 : .4, .017, .005); for (let i = 0; i < 3; i++) leaf(-.088 - i * .004, .02 + i * .022, 0, .006 - i * .001, .006 - i * .001);
    b.s(0xf4f0e6, .2); const up = p => [p[0], p[1], p[2] + .001 * s], e = up(P(-.05, .008)); for (let i = 0; i < 8; i++) b.tri(e, [e[0] + cos(i * PI / 4) * .008 * s, e[1] + sin(i * PI / 4) * .008 * s, e[2]], [e[0] + cos((i + 1) * PI / 4) * .008 * s, e[1] + sin((i + 1) * PI / 4) * .008 * s, e[2]], [0, 0, 1]);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - (j >> 1); i++) { const c = up(P(-.02 + j * .019, -.012 + i * .012 + (j & 1) * .004)), q = a => [c[0] + cos(a) * .008 * s, c[1] + sin(a) * .008 * s, c[2]]; b.tri(q(1.9), q(3.14), q(4.4), [0, 0, 1]); }
  }
}
const own = b => b.s(0xffffff, .25, 0, M.plain, 1);
for (const d of [0, 1, 2, 3]) { add('gdDish' + d, 170, b => dish(b, d, own), { near: 30, far: b => dish(b, d, own, 0) }); }
// the mason's table with sorted plates, a basket full of pieces, a tub of mortar
thing('gdPlates', 220, (b, f, R) => {
  pen(b, 'timber', 0x7a5a3c); for (const x of [-.75, .75]) for (const s of [1, -1]) b.bar([x, -.05, s * .36], [x, .74, s * .14], .06, .05); for (const x of [-.75, .75]) b.box(x - .03, .69, -.3, x + .03, .74, .3); for (let i = 0; i < 4; i++) { pen(b, 'plank', blend(0xa8865a, 0x7c6448, R()), { seed: i }); b.bev(-1.02, .74, -.36 + i * .182, 1.02, .775, -.185 + i * .182, .006); }
  const C = [0xf0ece0, 0x3f6fa8, 0xe8e0c8, 0x3f8a76, 0xd8a03c, 0xc0503c, 0xf4f0e4, 0x7a9ab8, 0xe8d8b0];
  for (let i = 0; i < 9; i++) { const n = 2 + floor(R() * 5), x = -.84 + (i % 5) * .4 + (i > 4 ? .2 : 0), z = i > 4 ? .17 : -.17, r = .11 + R() * .05, P = []; for (let k = 0; k < n; k++) P.push([r * .56, .776 + k * .027], [r * R.range(.93, 1), .794 + k * .027], [r, .799 + k * .027]); P.push([r * .72, P.at(-1)[1] - .009], [0, P.at(-1)[1] - .0088]); b.scan('crackle', C[i], { rough: .16, wear: .3, size: .5 }); f ? b.lathe(P, 20, x, z) : b.cyl([x, .776, z], [x, .79 + n * .027, z], r * .8, r, 7, 2); }
  pen(b, 'straw', 0xb0905c); b.lathe([[.0, -.02], [.25, 0], [.33, .2], [.35, .36], [.32, .36], [.3, .2], [.2, .1]], f ? 20 : 8, -1.35, .15); for (let i = 0; i < (f ? 22 : 5); i++) { const a = R() * TAU, r = R() * .26, y = .3 + R() * .08; b.scan('crackle', C[floor(R() * 9)], { rough: .16, size: .5 }); b.at(-1.35 + cos(a) * r, y, .15 + sin(a) * r, R() * 6, R() - .5); b.tri([0, 0, .07], [.06, .012, -.04], [-.055, .02, -.03]); b.at(); }
  pen(b, 'rust', 0x8a8078); b.lathe([[.27, -.03], [.34, .3], [.36, .31], [.33, .31], [.28, .2]], f ? 20 : 8, 1.42, .05); pen(b, 'plaster', 0xb8b0a0); b.lathe([[.3, .21], [.2, .245], [0, .26]], f ? 16 : 6, 1.42, .05); if (!f) return;
  pen(b, 'iron', 0x9a9c98); b.tri([1.36, .27, .1], [1.5, .27, .06], [1.48, .29, .2]); pen(b, 'timber', 0x8a5a34); b.cyl([1.48, .29, .02], [1.62, .42, -.12], .016, .02, 8, 3); pen(b, 'cloth', 0x6a8aa0); b.bev(.62, .775, -.3, .95, .79, -.05, .006); b.scan('crackle', 0xd8c8a0, { rough: .3 }); b.lathe([[.035, .775], [.045, .86], [.04, .86], [.03, .8]], 14, .3, .3);
});
// the painter's easel, the picture on it nearly done. The painter sits at z = .95 and looks along -z
thing('gdEasel', 200, (b, f) => {
  pen(b, 'timber', 0xa07c50); for (const s of [1, -1]) b.bar([s * .42, -.05, .12], [s * .08, 1.75, -.12], .035, .03); b.bar([0, -.05, -.62], [0, 1.6, -.12], .035, .03); b.box(-.42, .72, .0, .42, .755, .09); b.box(-.04, .5, -.06, .04, 1.72, -.03);
  b.at(0, .755, .03, 0, -.13); b.s(0xf0ece2, .9); b.box(-.46, 0, -.012, .46, .66, .012); if (f) { const q = (x0, y0, x1, y1, c, z = .0135) => b.s(c, .85).quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]); q(-.44, .02, .44, .17, 0x5a7a34); q(-.44, .17, .44, .3, 0x4a86a4); q(-.44, .3, .44, .64, 0xb8d4e4); for (let i = 0; i < 6; i++) q(-.4 + i * .14, .3, -.32 + i * .14, .36 + (i * 5 % 4) * .035, 0x9ab0c0, .0142);
    const l = curve([[-.38, .12, .016], [-.24, .24, .016], [-.1, .12, .016], [.04, .27, .016], [.16, .14, .016], [.26, .36, .016], [.3, .5, .016]], 6); b.s(0x1f7a74, .7); skin(b, l.map((p, i) => { const w = lerp(.006, .03, min(1, i / 18)); return [[p[0] - w * .4, p[1] - w, .016], [p[0] + w * .4, p[1] + w, .016]]; }), {}); b.s(0xd8742a, .7); for (let i = 5; i < 33; i += 3) b.tri([l[i][0] - .015, l[i][1] + .02, .017], [l[i][0] + .015, l[i][1] + .02, .017], [l[i][0], l[i][1] + .055, .017], [0, 0, 1]); b.s(0x1f7a74, .7); b.at(.31, 1.29, .1, 0, PI / 2 - .13); b.lathe([[.05, 0], [.03, .006], [0, .007]], 14); b.at(0, .755, .03, 0, -.13); b.s(0xd8742a, .7); for (const e of [-1, 0, 1]) b.tri([.27, .53 + e * .02, .02], [.29, .55 + e * .02, .02], [.23, .57 + e * .03, .02], [0, 0, 1]); } b.at();
  pen(b, 'timber', 0x6a4a30); b.lathe([[.17, .43], [.18, .45], [.17, .47], [0, .472]], f ? 18 : 7, 0, .95); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .5; b.bar([cos(a) * .22, -.04, .95 + sin(a) * .22], [cos(a) * .1, .44, .95 + sin(a) * .1], .03); } if (!f) return;
  pen(b, 'timber', 0x8a6238); b.bev(.45, 0, .4, .85, .1, .68, .01); for (const [i, c] of [0xc8402c, 0xe8b020, 0x2a6ab0, 0x2a8a5a, 0xf4f4f0, 0x3a2a20].entries()) { b.s(c, .4); b.cyl([.5 + i * .058, .1, .46], [.5 + i * .058, .112, .46], .021, .021, 9, 2); } pen(b, 'glaze', 0xd8d8d0); b.lathe([[.04, 0], [.045, .11], [.04, .11], [.035, .05]], 14, .66, .82); pen(b, 'timber', 0xc09a60); for (let i = 0; i < 4; i++) b.bar([.66, .04, .82], [.62 + i * .03, .3, .79 + i * .02], .009);
});
// a low lamp in the shape of a bud, that shines up at the scales
thing('gdBud', 260, (b, f) => { granite(b, 0xa8a294, .5); b.lathe([[.2, -.15], [.2, .05], [.16, .08], [0, .082]], f ? 16 : 6); glow(b, 0xffd9a0, 1); b.lathe([[.05, .1], [.12, .16], [.13, .24], [.08, .32], [0, .35]], f ? 14 : 6); pen(b, 'brass', 0x7a6a3a); for (let i = 0; i < (f ? 9 : 4); i++) { const n = f ? 9 : 4, a = i / n * TAU, c = cos(a), s = sin(a), u = [-s, 0, c]; skin(b, [[.08, .07, .05], [.15, .14, .068], [.168, .22, .062], [.155, .29, .036], [.14, .34, .004]].map(([r, y, w]) => [-1, 0, 1].map(k => [c * (r + (k ? 0 : .015)) + u[0] * w * k, y, s * (r + (k ? 0 : .015)) + u[2] * w * k]))); } });
// one wing of a butterfly, along +x
add('gdWing', 60, b => { b.s(0xffffff, .8, 0, M.plain, 1); b.tri([0, 0, .012], [.034, 0, .034], [.044, 0, .004], [0, 1, 0]).tri([0, 0, .012], [.044, 0, .004], [.03, 0, -.006], [0, 1, 0]).tri([0, 0, .002], [.032, 0, -.01], [.024, 0, -.032], [0, 1, 0]).tri([0, 0, .002], [.024, 0, -.032], [.006, 0, -.026], [0, 1, 0]); b.s(0x2a2018, .9); b.tri([.034, 0, .034], [.044, 0, .004], [.038, .0005, .018], [0, 1, 0]).tri([0, .001, -.02], [.004, .001, 0], [0, .001, .02], [0, 1, 0]); });

// ---- the whole garden. D: what dragon() knows about the body
export function garden(k, D) {
  const { S, on, Q } = D, dice = k.R, R = k.R = rng(8117), hold = [], idx = x => clamp((x + 816) / 209 * 208, 0, 207.99), mid = x => { const i = idx(x), a = floor(i); return lerp(S[a].p[2], S[a + 1].p[2], i - a); }, keep = (l, r) => { for (const q of l) hold.push([q[0], q[2], r]); }, h = (x, z) => k.h(x, z);
  for (let x = -850; x < -560; x += 11) for (const d of [8, 24, 40]) k.c.plots.push([x, mid(x) - d, 11, 1]); // no wild trees or bushes between the rows
  // the ways: up from the quay, along the body, under its fourth hump to the sea, down again
  const T = [-828.5, 1689.2]; k.pave(...T, 4.3); hold.push([...T, 5.6]);
  keep(k.trail([[-846, quay(-846) + 1], [-842.5, 1634], [-836.5, 1657], [-830.5, 1677], [-829.3, 1685]], 1.8, { lit: 21 }), 1.7);
  keep(k.trail([[-825.4, 1686.4], ...Array.from({ length: 13 }, (_, i) => { const x = -812 + i * 18; return [x, mid(x) - 10.2 - 1.3 * sin(x / 11)]; }), [-583, 1693.5], [-576.6, 1699.5]], 1.7, { lit: 23 }), 1.7);
  keep(k.trail([[-706, quay(-706) + 1], [-703, 1645], [-708, 1664], [-704.5, mid(-704.5) - 11.6]], 1.7, { lit: 19 }), 1.6);
  keep(k.trail([[-571.5, 1697.6], [-575, 1680], [-581, 1661], [-584, quay(-584) + 1.2]], 1.7, { lit: 19 }), 1.6);
  keep(k.trail([[-656, mid(-656) - 8.8], [-657.4, 1693], [-657, 1698.6]], 1.5, { edge: .1 }), 1.6);
  k.pave(-657, 1701.6, 3.1); hold.push([-657, 1701.6, 4.2]); k.pave(Q[0], Q[2], 4.7); hold.push([Q[0], Q[2], 6]);
  // the tail: shoes, the board, a bench, a millstone to step up on
  const face = (n, x, z, to, o) => { const a = atan2(to[0] - x, to[1] - z); k.put(n, x, h(x, z), z, a, o); return a; };
  { const a = face('gdShoes', -831.4, 1686.0, [-828, 1691.5]); k.box(-831.4, 1686.0, 2.5, .5, a, h(-831.4, 1686) - .5, h(-831.4, 1686) + 1.5); } { const x = -823.2, z = 1686.4, a = face('gdSign', x, z, [-829.5, 1690.5]); k.box(x, z, 2.1, .16, a, h(x, z) - .5, h(x, z) + 2.2); }
  k.put('gdStep', -817.1, h(-817.1, 1692) + .02, 1692.0, .4); k.disc(-817.1, 1692, .66, h(-817, 1692) - .5, h(-817, 1692) + .26, 12);
  { const x = -831.6, z = 1691.8, a = face('yBench', x, z, [-826, 1689.5]); k.box(x + sin(a) * .29, z + cos(a) * .29, 1.6, .4, a, h(x, z) - .4, h(x, z) + .45); k.who(x + sin(a) * .1, h(x, z), z + cos(a) * .1, a, 'sit'); } k.who(-826.4, h(-826.4, 1691.6), 1691.6, 1.9, 'look'); k.who(-827.6, h(-827.6, 1687.5), 1687.5, 1.2, 'hip');
  // the mason: a scaffold of bamboo at the second hump, the table, and the place where a plate can be given
  const i0 = 69, bx = S[i0].p[0], bz = S[i0].p[2] - S[i0].r - .45, by = h(bx, bz - .6); k.shape(scaffold, bx, by, bz, 9, [[70, b => scaffold(b, 0)]]); for (const y of [2.05, 4.05]) k.box(bx, bz - .62, 6.5, 1.3, 0, by + y - .1, by + y + .02); hold.push([bx, bz - 1, 5.2]);
  k.who(bx + 1.2, by + 2.07, bz - .5, 0, 'point'); k.who(bx - 1.9, by + 4.07, bz - .7, .3, 'look');
  const C = on(78, 1.5), px = C.p[0], pz = C.p[2] - 1.3, py = h(px, pz); k.shape(b => patch(b, on, C.p), ...C.p, 6, [[60, null]]); k.pave(px, pz - .5, 1.9, { far: 90 }); hold.push([px, pz - 1, 4.6]);
  { const x = px + 3.0, z = pz - 1.3, a = face('gdPlates', x, z, [px - .4, pz - 2.4]); k.box(x, z, 2.1, .8, a, h(x, z) - .4, h(x, z) + .78); k.who(x + sin(a + .9) * 1.3, h(x, z), z + cos(a + .9) * 1.3, a + PI + .5, 'look'); hold.push([x, z, 2.4]); }
  const slots = []; for (const a of [1.53, 1.40, 1.27]) for (let j = 0; j < 4; j++) { const q = on(77.05 + j * .44 + (a === 1.40 ? .2 : 0), a, .035); slots.push([...q.p, atan2(q.n[0], q.n[2]), -Math.asin(clamp(q.n[1], -1, 1))]); }
  // the painter, and people who look
  { const x = -636.5, z = 1677.4, a = atan2(D.H[0] - x, D.H[2] - z) + PI; k.put('gdEasel', x, h(x, z), z, a); k.box(x, z, .9, .5, a, h(x, z) - .3, h(x, z) + 1.5); k.who(x + sin(a) * .85, h(x, z) + .02, z + cos(a) * .85, a + PI, 'sit'); k.who(x + sin(a + .5) * 1.9, h(x + sin(a + .5) * 1.9, z + cos(a + .5) * 1.9), z + cos(a + .5) * 1.9, a + PI + .4, 'behind'); hold.push([x, z, 2.6]); }
  for (const [x, z, a, c] of [[-575.6, 1699.4, .9, 'phone'], [-574.8, 1706.0, 2.1, 'point'], [-655.7, 1700.4, .2, 'pockets'], [-702.4, 1676.3, -.2, 'look'], [-764, 1683.6, .4, 'phone'], [-612, 1690.2, .5, 'call'], [-613.2, 1690.7, .7, 'idle'], [-795, 1684.6, .3, 'behind']]) k.who(x, h(x, z) + .05, z, a, c);
  for (const [x, z, a] of [[-658.6, 1702.6, .12], [-655.2, 1702.7, -.12]]) { k.put('yBench', x, h(x, z) + .05, z, a); k.box(x + sin(a) * .29, z + cos(a) * .29, 1.6, .4, a, h(x, z) - .4, h(x, z) + .5); } k.put('stoneLamp', -660, h(-660, 1702.4) - .05, 1702.4, 0); k.lamp(-660, h(-660, 1702.4) + 1.5, 1702.4, .5, 12); for (const s of [1, -1]) { const x = Q[0] - 3.4, z = Q[2] + s * 3.6, a = atan2(D.H[0] - x, D.H[2] - z); k.put('yBench', x, h(x, z) + .05, z, a); k.box(x + sin(a) * .29, z + cos(a) * .29, 1.6, .4, a, h(x, z) - .4, h(x, z) + .5); }
  k.who(Q[0] - 3.35, h(Q[0] - 3.4, Q[2] + 3.6) + .05, Q[2] + 3.6, atan2(D.H[0] - Q[0] + 3.4, D.H[2] - Q[2] - 3.6), 'sit');
  // light: lanterns round its neck, buds along both sides
  const neck = a => { const q = (1 - cos(a)) / 2, p = on(197 - q * 1.1, a, .13 + q * .55).p; return [p[0] + q * .25, p[1] - q * .85, p[2]]; }, N0 = neck(PI); k.shape(b => garland(b, neck, N0, 1), ...N0, 8, [[110, b => garland(b, neck, N0, 0)]]); k.lamp(N0[0] + 1.6, N0[1] - .7, N0[2], 1.0, 22); k.lamp(N0[0] - 2.5, N0[1] + 2.4, N0[2] - 4.4, .6, 14); k.lamp(N0[0] - 2.5, N0[1] + 2.4, N0[2] + 4.4, .6, 14);
  for (let i = 18, s = 1; i < 197; i += 9, s = -s) { const { p, r } = S[i], x = p[0], z = p[2] + s * (r + 1.0); if (hold.some(q => hypot(q[0] - x, q[1] - z) < q[2] - .8)) continue; k.put('gdBud', x, h(x, z), z, i); k.lamp(x, h(x, z) + .75, z, .62, 12); }
  // the sea of leaves: rows of waves, one crest after another, and lawn between them
  const crests = [], row = (d, w, kinds, sg, shift, x0 = -813, x1 = -596) => {
    const at = x => { const u = ((x + shift) % 21.5 + 21.5) % 21.5 / 21.5, e = u < .88 ? sin(u / .88 * PI) : -1; return [mid(x) + sg * (d + 1.9 * max(0, e)), e]; };
    for (let x = x0; x < x1;) { const [z, e] = at(x), s = w * lerp(.64, 1.22, max(0, e) ** .6), dz = (at(x + .6)[0] - at(x - .6)[0]) / 1.2; x += 2.5 * s; if (e < 0 || z < quay(x) + 9 || hold.some(q => hypot(q[0] - x + 2.5 * s, q[1] - z) < q[2] + 1.0 * s)) continue; const X = x - 2.5 * s, y = h(X, z); if (y < .6) continue; k.put('gdWave' + R.pick(kinds), X, y - .05, z, atan2(-dz * sg, sg) + (R() - .5) * .1, { sx: s * R.range(.94, 1.1), sy: s * R.range(.88, 1.12), sz: s }); crests.push([X, y + .9 * s, z]); }
  };
  row(5.1, .66, [3, 3, 1], -1, 0); row(15.0, .92, [0, 0, 1], -1, 9); row(20.4, .84, [3, 1, 3], -1, 1); row(25.9, .96, [0, 1, 0], -1, 12); row(31.4, .86, [2, 2, 1], -1, 4); row(36.9, .94, [3, 1, 0], -1, 15); row(42.2, .8, [2, 3, 2], -1, 7); row(5.4, .64, [3, 1, 3], 1, 5, -790); row(9.6, .74, [0, 0, 1], 1, 14, -780);
  // gravel under the body, ferns and stones where it comes down to the ground
  for (const [a, e] of [[14, 60], [60, 110], [110, 158], [158, 200]]) (k.c.paths ??= []).push({ p: Array.from({ length: 13 }, (_, i) => { const s = S[round(lerp(a, e, i / 12))].p; return [s[0], s[2]]; }), w: 7.4, k: 1 });
  for (let i = 6; i < 204; i += 2) for (const s of [1, -1]) { const { p, r } = S[i]; if (p[1] - 2 * r > h(p[0], p[2]) + .4 || R() < .35) continue; const z = p[2] + s * (r + R.range(-.1, .7)), x = p[0] + R.range(-.8, .8), q = R(); if (hold.some(q => hypot(q[0] - x, q[1] - z) < q[2] - 1)) continue; q < .5 ? k.shrub(x, h(x, z), z, q < .25 ? 'fern' : 'fern2', R.range(.4, .75)) : k.put('boulder' + R.int(0, 2), x, h(x, z) + .02, z, R() * TAU, { s: R.range(.16, .42) }); }
  for (const [x, z, s] of [[-861, 1671, .9], [-868, 1686, 1], [-853, 1699, .85], [-846, 1668, .7], [-556, 1683, .8], [-551, 1695, .7]]) k.tree(x, h(x, z) - .1, z, 'umbrella', s);
  // Auntie Bo's plate: under the third hump, where nobody looks
  const P = on(112, PI, .06), fx = P.p[0], fz = P.p[2], fy = h(fx, fz); k.shape(b => { b.at(0, 0, 0, PI, PI / 2); pen(b, 'plaster', 0xb8ae9a); b.at(0, .045, 0); b.lathe([[.34, -.03], [.36, 0], [.33, .06], [0, .07]], 20); b.at(0, 0, 0, PI, PI / 2); dish(b, 9, b => b.s(BLUE, .2), 1, 1.45); b.at(); }, ...P.p, 2, [[45, null]]); k.lamp(fx, fy + .7, fz, .35, 6); k.put('gdBud', fx + .9, h(fx + .9, fz + .5), fz + .5, 1);
  k.garden = { slots, crests, patch: [px, py, pz], fish: [fx, fy, fz] }; k.R = dice;
}
// bamboo poles and boards, 6.4 m along x; the body is at +z
function scaffold(b, f = 1) {
  const R = rng(31), Z = [0, -1.25], X = [-3.05, 0, 3.05], n = f ? 10 : 5, knot = (x, y, z) => { if (!f) return; pen(b, 'rope', 0x3a332a); for (const e of [-.05, 0, .05]) b.cyl([x, y + e - .02, z], [x, y + e + .02, z], .062, .062, 9, 0); };
  for (const x of X) for (const z of Z) { pen(b, 'bamboo', blend(0xc0a660, 0x9a8a50, R())); const q = R() * .1 - .05; b.cyl([x, -.7, z], [x + q, 5.3 + R() * .5, z + q], .048, .036, n, 2); }
  for (const y of [1.0, 1.98, 3.0, 3.98, 4.95]) { for (const z of Z) { if (y === 1.0 && !z) continue; pen(b, 'bamboo', blend(0xc0a660, 0x9a8a50, R())); b.cyl([-3.5 - R() * .3, y + R() * .04, z - .06], [3.5 + R() * .3, y + R() * .04, z - .06], .04, .032, n, 3); for (const x of X) knot(x, y, z - .02); } if (y === 1.98 || y === 3.98) for (const x of X) { pen(b, 'bamboo', 0xb09a58); b.cyl([x + .07, y + .05, .22], [x + .07, y + .05, -1.55], .036, .032, n, 3); } }
  pen(b, 'bamboo', 0xb8a05a); b.cyl([-3.1, 0, -1.36], [0, 3.9, -1.36], .036, .03, n, 3); b.cyl([3.1, 2, -1.36], [0, 5.1, -1.36], .036, .03, n, 3);
  for (const y of [2.05, 4.05]) for (let j = 0; j < 5; j++) { const c = blend(0xa08660, 0x6f6350, R()); for (const [x0, x1] of [[-3.25, -.02 + R() * .1], [-.1 + R() * .05, 3.25]]) { pen(b, 'plank', c, { seed: j }); f ? b.bev(x0, y - .035, -1.24 + j * .24, x1, y, -1.03 + j * .24, .006) : b.box(x0, y - .035, -1.24 + j * .24, x1, y, -1.02 + j * .24); } }
  pen(b, 'bamboo', 0xb09a58); for (const s of [1, -1]) b.cyl([-2.3 + s * .19, -.1, -2.15], [-2.3 + s * .19, 2.95, -1.42], .028, .024, n, 3); for (let i = 1; i < (f ? 9 : 5); i++) { const t = i / (f ? 9 : 5); b.cyl([-2.5, lerp(-.1, 2.95, t), lerp(-2.15, -1.42, t)], [-2.1, lerp(-.1, 2.95, t), lerp(-2.15, -1.42, t)], .017, .017, f ? 7 : 4, 0); } if (!f) return;
  // a basket of plates on its way up, a bucket, plates laid out ready on the boards
  pen(b, 'bamboo', 0xb09a58); b.cyl([2.2, 5.0, -1.2], [2.2, 5.0, -2.2], .035, .03, 9, 3); pen(b, 'rope', 0x9a845a); b.cyl([2.2, 5.0, -2.05], [2.2, 1.75, -2.05], .011, .011, 6, 0); tube(b, curve([[2.24, 5.0, -2.05], [2.5, 2.6, -2.02], [2.55, .3, -1.95], [2.62, .02, -1.7]], 5), .011, 6); pen(b, 'straw', 0xb0905c); b.lathe([[0, 1.22], [.2, 1.24], [.27, 1.42], [.28, 1.55], [.25, 1.55], [.22, 1.4], [.1, 1.34]], 18, 2.2, -2.05); tube(b, curve([[1.94, 1.54, -2.05], [2.05, 1.78, -2.05], [2.2, 1.86, -2.05], [2.35, 1.78, -2.05], [2.46, 1.54, -2.05]], 4), .012, 6);
  for (let i = 0; i < 5; i++) { b.scan('crackle', [0x3f6fa8, 0xf0ece0, 0xd8a03c, 0x3f8a76, 0xe8d8b0][i], { rough: .16, size: .5 }); b.at(2.2 + (R() - .5) * .2, 1.45 + i * .025, -2.05 + (R() - .5) * .16, 0, .3 + R() * .5); b.lathe([[.07, 0], [.13, .012], [.13, .018], [.08, .01], [0, .01]], 16); b.at(); }
  for (const [x, y, c] of [[-.7, 2.05, 0x8a9298], [1.9, 4.05, 0x6a7a8a]]) { pen(b, 'iron', c); b.lathe([[.1, y], [.135, y + .25], [.142, y + .255], [.13, y + .255], [.115, y + .15]], 16, x, -.9); tube(b, curve([[x - .13, y + .24, -.9], [x - .08, y + .36, -.84], [x + .08, y + .36, -.84], [x + .13, y + .24, -.9]], 4), .006, 5); pen(b, 'plaster', 0xb8b0a0); b.lathe([[.12, y + .16], [0, y + .18]], 12, x, -.9); }
  for (let i = 0; i < 7; i++) { b.at(-1.9 + i * .37, i & 1 ? 2.052 : 4.052, -.35 + R() * .1, R() * 6, -PI / 2); const c = [0x2a8a7c, 0x2a7896, 0xd2a03c, 0x1f6f6a][i % 4]; dish(b, i % 4, b => b.s(c, .25)); } b.at();
}
// where the scales are off: fresh mortar, chalk lines for the next ones, and what other people have given
function patch(b, on, o) {
  const at = p => sub(p, o), R = rng(12); pen(b, 'plaster', 0xb4aa96, { wear: .8 });
  for (let i = 0; i < 11; i++) for (let j = 0; j < 8; j++) { const s = 76.0 + i * .38, a = 1.0 + j * .098, rim = i < 1 || i > 9 || j < 1; if (rim && R() < .45) continue; const q = [[s, a + .098], [s, a], [s + .38, a], [s + .38, a + .098]].map(([u, w]) => { const e = on(u, w, .022 + .012 * chance(u * 3, w * 9, 1)); return [at(e.p), e.n]; }); pen(b, 'plaster', blend(0xb8ae9a, 0x9a917e, R() * .6), { wear: .8 }); const v = b.n; q.forEach(([p, n], e) => b.v(p, n, (e > 1 ? s + .38 : s), (e === 1 || e === 2 ? a : a + .098) * 3)); b.I.push(v, v + 1, v + 2, v, v + 2, v + 3); }
  b.s(0xf4f4ee, 1); for (const [s, a] of [[78.4, 1.10], [79.6, 1.12]]) { let p = null; for (let i = 0; i <= 12; i++) { const t = i / 12 * PI, q = at(on(s - .5 * sin(t) + .3, a + .13 * cos(t), .042).p); if (p) b.bar(p, q, .013, .013); p = q; } }
  const put = (s, a, d, c, k = 1) => { const q = on(s, a, .034), p = at(q.p); b.at(...p, atan2(q.n[0], q.n[2]), -Math.asin(clamp(q.n[1], -1, 1))); dish(b, d, b => b.s(c, .22), 1, k); b.at(); };
  for (const [s, a, d, c, k] of [[76.5, 1.5, 0, 0xc0503c, 1], [76.45, 1.36, 3, 0x3f6fa8, .8], [76.6, 1.24, 1, 0x2a8a7c, .9], [79.0, 1.52, 2, 0xd89a28, 1], [79.45, 1.44, 1, 0x3f6fa8, .85], [79.1, 1.33, 0, 0x7a4a9a, .8], [79.6, 1.29, 2, 0x2f7a5a, .7], [76.9, 1.13, 3, 0xd87a9a, .7], [77.6, 1.12, 2, 0x3f6fa8, .75]]) put(s, a, d, c, k);
}
// a rope of lanterns round the neck. neck(a): where it lies at angle a (0: on top)
function garland(b, neck, o, f) {
  const at = a => sub(neck(a), o); pen(b, 'rope', 0x8a2418); tube(b, Array.from({ length: f ? 41 : 13 }, (_, i) => at(i / (f ? 40 : 12) * TAU)), .05, f ? 8 : 4);
  for (let i = 0; i < 9; i++) { const a = PI + (i - 4) * .47, p = at(a), n = [0, 0, -sin(a) * .3], r = i === 4 ? .52 : .36, y = p[1] - .3 - r; pen(b, 'rope', 0x8a2418); b.bar([p[0] + n[0], p[1], p[2]], [p[0] + n[0], y + r, p[2] + n[2]], .02); lantern(b, p[0] + n[0], y, p[2] + n[2], r, i & 1 ? 0xe8a21c : 0xd8321f, 1.1, f ? 16 : 7, .9); }
}

// ---- what moves here: plates that have been given, butterflies by day, glow-worms by night, leaves when somebody runs through a bush
const TINT = ['#c0503c', '#2f64a8', '#2a8a7c', '#d89a28', '#7a4a9a', '#c84a7a'].map(c => packRGB(lin(c))), WINGS = ['#fdfcf4', '#f4d84a', '#6a9ae0', '#f0903a', '#fdfcf4'].map(c => packRGB(lin(c)));
export class Garden {
  constructor(G, A) {
    Object.assign(this, { G, A, o: G.country.more.garden, fly: null, t: 0, wait: 0, dish: [0, 1, 2, 3].map(i => G.props.dynamic('gdDish' + i, 'gdDish' + i + 'Far', 8)), wing: G.props.dynamic('gdWing', null, 28), q: [0, 0, 0, 0], q2: [0, 0, 0, 0] });
    this.n = max(0, (G.save.d.seen.d_giveplate ?? 0) - 1); this.bugs = Array.from({ length: 12 }, (_, i) => ({ x: 0, y: -99, z: 0, a: i * 2.4, w: 1 + (i % 5) * .13, c: WINGS[i % 5] })); A.acts.giveplate = () => this.give();
  }
  // a plate goes from the hands of whoever stands here to the next free place in the mortar. The thirteenth takes the place of the first
  give() {
    const { G, o } = this, p = G.S.p, i = this.n % 12, s = o.slots[i], from = [p.x, p.y + .25, p.z + .35], at = { x: s[0], y: s[1], z: s[2] }; let t = 0, hit = 0; this.fly = { i, k: this.n, q: [...from, s[3], s[4]] };
    const end = () => { if (this.fly) { this.fly = null; this.n++; G.save.d.seen.d_giveplate = this.n + 1; G.save.put(); } };
    return { update: dt => {
      t += dt; const u = clamp((t - .5) / .8), e = u * u * (3 - 2 * u); if (this.fly) { const q = this.fly.q; for (let j = 0; j < 3; j++) q[j] = lerp(from[j], s[j], e) + (j === 1 ? sin(e * PI) * .18 : 0); q[3] = s[3] + (1 - e) * sin(t * 5) * .5; q[4] = s[4] - (1 - e) * .9; }
      if (u >= 1 && !hit) { hit = 1; end(); G.audio.note('chime', [784, 880, 988, 1175][i % 4], 1.4, { at, v: .8, ref: 9 }); const R = G.R; for (let j = 0; j < 14; j++) G.fx.add(0, at.x + (R() - .5) * .3, at.y + (R() - .5) * .3, at.z - .08, (R() - .5) * .7, R() * .5, -R() * .6, .03 + R() * .04, .8, [.78, .74, .66], .5, { g: 1.5, gr: .5, dr: 2 }); for (let j = 0; j < 10; j++) G.fx.add(4, at.x + (R() - .5) * .5, at.y + (R() - .5) * .5, at.z - .1, (R() - .5) * .5, .2 + R() * .5, -R() * .4, .02 + R() * .02, 1.1, [1, .86, .5], .8, { g: .4, dr: 1 }); }
      return t > 2.4;
    }, stop: end };
  }
  update(dt, t, c) {
    const { G, o, q, q2, dish, wing } = this, far = hypot(c.x - o.patch[0], c.z - o.patch[2]); if (far > 420) { if (this.on) { for (const d of dish) d.flush(); wing.flush(); } this.on = 0; return; } this.on = 1;
    if (far < 170) { const n = min(12, this.n), put = (s, k) => { q[0] = s[0]; q[1] = s[1]; q[2] = s[2]; q[3] = s[3]; dish[k % 4].push(q, q, TINT[k * 5 % 6], .5, far > 30, 1, s[4], 0); }; for (let i = 0; i < n; i++) if (this.fly?.i !== i) put(o.slots[i], this.n - 1 - (this.n - 1 - i) % 12); if (this.fly) put(this.fly.q, this.fly.k); } for (const d of dish) d.flush();
    // butterflies keep to the crests near whoever looks
    const day = G.sky.tod > 6.5 && G.sky.tod < 19, R = G.R; for (const b of this.bugs) {
      if (hypot(b.x - c.x, b.z - c.z) > 34 && this.wait <= 0) { const p = o.crests[floor(R() * o.crests.length)]; if (hypot(p[0] - c.x, p[2] - c.z) < 30) { b.x = p[0]; b.y = p[1]; b.z = p[2]; } } if (!day || hypot(b.x - c.x, b.z - c.z) > 40) continue;
      const s = t * b.w, x = b.x + sin(s * .9 + b.a) * 1.3 + sin(s * 2.7) * .25, z = b.z + cos(s * .7 + b.a * 2) * 1.1 + cos(s * 3.1) * .2, y = b.y + .28 + .22 * sin(s * 1.9 + b.a) + .05 * sin(t * 13 + b.a), a = atan2(cos(s * .9 + b.a) * 1.17, -sin(s * .7 + b.a * 2) * .77), f = .25 + 1.05 * abs(sin(t * 8.5 + b.a)); q[0] = q2[0] = x; q[1] = q2[1] = y; q[2] = q2[2] = z; q[3] = a; q2[3] = a + PI; wing.push(q, q, b.c, .5, false, 1.25, 0, f); wing.push(q2, q2, b.c, .5, false, 1.25, 0, f);
    } wing.flush(); this.wait = this.wait <= 0 ? .4 : this.wait - dt; this.t -= dt; if (this.t > 0) return; this.t = .12; const S = G.S, v = S.v ? hypot(S.v.x, S.v.z) : 0;
    if (!day && R() < .8) { const p = o.crests[floor(R() * o.crests.length)]; if (hypot(p[0] - c.x, p[2] - c.z) < 45) G.fx.add(4, p[0] + (R() - .5) * 3, p[1] + R() * .8, p[2] + (R() - .5) * 3, (R() - .5) * .3, R() * .12, (R() - .5) * .3, .025, 3.5, [.75, 1, .35], .9, { dr: .2 }); }
    if (v > 1.5) for (const p of o.crests) if (abs(p[0] - S.p.x) < 1.5 && abs(p[2] - S.p.z) < 1.1 && S.feet < p[1] + .1 && S.feet > p[1] - 1.6) { for (let i = 0; i < 3; i++) G.fx.add(3, S.p.x + (R() - .5) * .6, S.feet + .3 + R() * .5, S.p.z + (R() - .5) * .6, S.v.x * .2 + (R() - .5), .8 + R(), S.v.z * .2 + (R() - .5), .02 + R() * .02, .9, R() < .4 ? [.95, .93, .86] : [.22, .34, .12], .9, { g: 2.4, dr: 1.4, sp: 4 }); break; }
  }
}
