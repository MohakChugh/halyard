// Birds of Carillon that sit, stand or swim: gulls and jackdaws on the chimneys, pigeons on the pavement, a robin, ducks on the canal, storks on their nest.
// A bird is a skin over rings along its back, two folded wings and a beak; its colours melt into each other. Feet at y = 0, it looks along +z.
import { T, clamp, cross, lerp, mellow, nrm, oak, street, sub, tube, wash } from './carillon_kit.js';
import { put, vary } from './carillon_bits.js';
import { rng } from '../../core/util.js';
const { sin, cos, max, min, round, floor } = Math;

// a body from rings [x, y, z, half its width, half its height, colour of its back, colour of its belly], the last ring in front
export const loft = (b, n, R, rough = .75) => {
  const m = R.length - 1, i = b.n; b.scan('asphaltFine', 0xfefefe, { own: true, size: .12, wear: 0, rough }); // (pure white would leave the colour to the picture)
  const F = R.map((r, k) => { const d = nrm(sub(R[min(m, k + 1)], R[max(0, k - 1)])), y = nrm(cross(d, [1, 0, 0])); return [r, y]; });
  for (let j = 0; j <= m; j++) for (let k = 0; k <= n; k++) {
    const [r, y] = F[j], a = k / n * T, c = cos(a), s = sin(a), N = nrm([c / max(r[3], .001), y[1] * s / max(r[4], .001), y[2] * s / max(r[4], .001)]);
    b.v([r[0] + c * r[3], r[1] + y[1] * s * r[4], r[2] + y[2] * s * r[4]], N, 0, 0);
  }
  for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) { const a = i + j * (n + 1) + k; b.I.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); }
  wash(b, i, (x, y, z, up, k) => { const r = R[floor(k / (n + 1))]; return [up > -.15 || r[6] === undefined ? r[5] : r[6], 1]; }); mellow(b, i); return i;
};

const W = 0xf4f3ee, G = 0x9aa5ae, S = 0x23262b, Y = 0xe0aa34, P = 0x7f8a97, V = 0x3f6f5e, J = 0x24262c, B = 0x7d6248, O = 0xc8602a;
// rings of body, wing (the right one, its tip first) and beak; the hinge of the neck [y, z] and from which ring on the head turns; eye [x, y, z, radius]; legs [x, y, z, colour, webbed]
const KIND = {
  gull: { body: [[0, .262, -.285, .03, .005, W], [0, .268, -.2, .036, .014, W], [0, .262, -.13, .056, .042, W], [0, .25, -.04, .078, .07, W], [0, .252, .05, .084, .08, W], [0, .275, .12, .074, .078, W], [0, .318, .155, .052, .058, W], [0, .362, .17, .04, .044, W], [0, .4, .185, .041, .04, W], [0, .418, .205, .04, .036, W], [0, .412, .232, .03, .027, W], [0, .404, .252, .013, .014, W]],
    wing: [[.018, .272, -.345, .003, .006, S], [.036, .277, -.25, .008, .02, S], [.05, .28, -.18, .011, .032, 0x6f7a84], [.066, .28, -.1, .013, .046, G], [.08, .28, 0, .014, .057, G], [.076, .29, .075, .011, .044, G], [.058, .302, .125, .003, .012, W]],
    beak: [[0, .4, .25, .009, .012, Y], [0, .398, .276, .007, .011, Y], [0, .393, .294, .005, .008, 0xc84a2a], [0, .383, .3, .001, .002, Y]], neck: [.29, .12, 6], eye: [.029, .414, .222, .006, 0xe8c84a], legs: [.036, .19, .0, 0xd89a6a, 1] },
  pigeon: { body: [[0, .134, -.2, .022, .004, 0x3c444e], [0, .138, -.13, .026, .01, P], [0, .141, -.07, .04, .032, P], [0, .134, -.01, .053, .05, P], [0, .14, .045, .055, .057, P], [0, .166, .085, .045, .049, 0x6a5a7a], [0, .196, .1, .031, .035, V], [0, .222, .106, .024, .026, 0x4f6a72], [0, .24, .117, .025, .023, 0x5f6a78], [0, .237, .134, .017, .016, 0x5f6a78], [0, .233, .144, .007, .007, 0xd8d4cc]],
    wing: [[.014, .14, -.2, .002, .004, S], [.026, .143, -.14, .006, .016, 0x4a525c], [.036, .145, -.1, .008, .024, 0x9aa6b2], [.043, .146, -.075, .009, .028, S], [.048, .147, -.045, .009, .034, 0xa4b0bc], [.052, .148, -.02, .009, .037, S], [.055, .15, .02, .009, .038, 0xa4b0bc], [.05, .156, .062, .006, .026, 0x98a4b0], [.038, .162, .085, .002, .008, P]],
    beak: [[0, .232, .142, .005, .006, 0x4a4648], [0, .23, .155, .003, .004, 0x4a4648], [0, .226, .163, .001, .001, 0x4a4648]], neck: [.16, .07, 5], eye: [.0195, .242, .124, .0045, 0xd8682a], legs: [.024, .095, .01, 0xc06a5a, 0] },
  jackdaw: { body: [[0, .14, -.215, .02, .004, J], [0, .144, -.14, .024, .01, J], [0, .147, -.07, .042, .034, J], [0, .144, 0, .054, .052, J], [0, .155, .05, .053, .055, J], [0, .185, .08, .042, .044, 0x3a3e46], [0, .212, .092, .033, .035, 0x787f8a], [0, .236, .104, .031, .031, 0x5a606a], [0, .244, .126, .024, .023, J], [0, .238, .144, .012, .013, J]],
    wing: [[.014, .146, -.215, .002, .004, J], [.03, .15, -.14, .008, .02, 0x1c1e24], [.045, .152, -.06, .01, .034, 0x2c3038], [.053, .155, .01, .01, .038, 0x2c3038], [.045, .164, .055, .004, .018, J]],
    beak: [[0, .236, .142, .009, .011, 0x17181c], [0, .232, .162, .006, .008, 0x17181c], [0, .226, .182, .001, .002, 0x17181c]], neck: [.17, .065, 5], eye: [.0215, .243, .124, .005, 0xd8dee2], legs: [.024, .1, .0, 0x1a1b1f, 0] },
  robin: { body: [[0, .058, -.085, .01, .002, B], [0, .061, -.055, .011, .005, B], [0, .062, -.03, .022, .02, B, 0xd8cdb8], [0, .06, .002, .031, .031, B, 0xe4dccb], [0, .07, .026, .029, .031, B, O], [0, .09, .04, .024, .024, B, O], [0, .102, .048, .021, .02, B, O], [0, .101, .06, .013, .013, O], [0, .099, .066, .005, .005, O]],
    wing: [[.01, .062, -.07, .002, .003, 0x5a4634], [.02, .065, -.035, .005, .013, 0x6a523c], [.028, .067, 0, .006, .018, B], [.024, .072, .02, .003, .009, B]], beak: [[0, .099, .065, .003, .004, S], [0, .097, .078, .001, .001, S]], neck: [.075, .025, 5], eye: [.0165, .106, .055, .004, 0x101010], legs: [.011, .036, .004, 0x6a4a34, 0] },
};
// one of them at (x, y, z), turned by a, s times as large. turn: its head looks aside, dip: down (1 pecks, -1 calls), c: other colours for [its body, its wings]
export const bird = (b, kind, x, y, z, a, s, q, { turn = 0, dip = 0, c } = {}) => put(b, x, y, z, a, s, () => {
  const K = KIND[kind], n = q > 1 ? 12 : 5, thin = L => q > 1 ? L : L.filter((_, i) => i % 2 === 0 || i === L.length - 1), body = thin(K.body), h0 = q > 1 ? K.neck[2] : K.neck[2] / 2, [ny, nz] = K.neck;
  // the head goes round and down about the hinge of the neck, the rings between follow
  const head = (i, w) => { const e = turn * w, d = dip * w, ce = cos(e), se = sin(e), cd = cos(d), sd = sin(d); for (const [A, p, y0, z0] of [[b.P, i * 3, ny, nz], [b.N, i * 4, 0, 0]]) { const X = A[p], y1 = A[p + 1] - y0, z1 = A[p + 2] - z0, y2 = y1 * cd - z1 * sd, z2 = y1 * sd + z1 * cd; A[p] = X * ce + z2 * se; A[p + 1] = y0 + y2; A[p + 2] = z0 - X * se + z2 * ce; } };
  const dye = (L, k) => c?.[k] ? L.map(r => { r = r.slice(); r[5] = c[k]; return r; }) : L;
  let i = loft(b, n, dye(body, 0)); const dup = b.n; for (let k = i; k < dup; k++) { const w = clamp((b.P[k * 3 + 2] - nz + (b.P[k * 3 + 1] - ny) * 1.2) / (kind === 'gull' ? .14 : .07)); if (w > 0 && (turn || dip)) head(k, w); }
  for (const e of [1, -1]) loft(b, q > 1 ? 8 : 4, dye(thin(K.wing), 1).map(([X, ...r]) => [e * X, ...r]));
  if (!q) return; i = b.n; b.s(K.beak[0][5], .35); tube(b, K.beak.map(r => r.slice(0, 3)), t => { const f = t * (K.beak.length - 1), k = min(K.beak.length - 2, floor(f)); return lerp(K.beak[k][4], K.beak[k + 1][4], f - k); }, q > 1 ? 6 : 3);
  if (q > 1) for (const e of [1, -1]) for (const [r, d, C] of [[K.eye[3], 0, K.eye[4]], [K.eye[3] * .62, K.eye[3] * .62, 0x0a0a0c]]) { b.s(C, .1); const [X, Yy, Z] = K.eye; b.cb(e * (X + d), Yy, Z, r * .9, r * 1.7, r * 1.7); }
  for (; i < b.n; i++) head(i, 1);
  const [lx, ly, lz, lc, web] = K.legs; if (!ly) return; b.s(lc, .6); for (const e of [1, -1]) {
    const f = [e * lx * 1.1, .004, lz + .012]; q > 1 ? tube(b, [[e * lx, ly, lz], [e * lx * 1.05, ly * .5, lz - .012], f], ly * .035 + .001, 5) : b.bar([e * lx, ly, lz], f, .008);
    if (q > 1) for (const g of [-.45, 0, .45]) { const t = [f[0] + sin(g) * ly * .3, .002, f[2] + cos(g) * ly * .3]; b.bar(f, t, ly * .05, .003); if (web && g < .4) { const u = [f[0] + sin(g + .45) * ly * .3, .002, f[2] + cos(g + .45) * ly * .3]; b.tri(f, t, u, [0, 1, 0]); } }
  }
});

// ---- on the chimneys
// (their feet on the rim of a pot, whose middle is at 0)
street('gull0', [18, 60, 150], (b, q) => bird(b, 'gull', 0, 0, .09, 0, 1.08, q, { turn: .7 }), 1); street('gull1', [18, 60, 150], (b, q) => bird(b, 'gull', 0, 0, .09, 0, 1.02, q, { dip: -.75 }), 1);
street('daws', [18, 60, 150], (b, q) => { bird(b, 'jackdaw', -.06, 0, .08, .15, 1.1, q, { turn: .8 }); bird(b, 'jackdaw', .06, 0, .08, -.1, 1.1, q, { turn: -.9 }); }, 1);
// ---- on the pavement. None of them looks the same way, half of them have found something
street('pigeons', [18, 55, 120], (b, q) => {
  const R = rng(3), C = [null, null, [0x8d6a5c, 0xa88474], null, [0xf0eee8, 0xf4f2ec], [0x4a525e, 0x5a636f]];
  for (let i = 0; i < 6; i++) { const a = i * 2.4, r = .3 + i * .15; bird(b, 'pigeon', cos(a) * r, 0, sin(a) * r, i * 1.9, 1 + R() * .12, q, { dip: i % 2 ? 1.5 : 0, turn: i % 2 ? 0 : R() - .5, c: C[i] ?? undefined }); }
  if (q > 1) { b.s(0xd8b26a, .9); for (let i = 0; i < 26; i++) { const a = R() * T, r = R() * .9, s = .004 + R() * .005; b.cb(cos(a) * r, .003, sin(a) * r, s, .005, s); } }
}, 1);

// ---- ducks: his head is green, she is brown all over. The water is at y = 0
const DUCK = [
  [[0, .085, -.2, .03, .006, W], [0, .07, -.16, .05, .03, 0x2a2a2c], [0, .045, -.08, .085, .062, 0xb4b2ac], [0, .035, .02, .095, .07, 0xb8b6b0], [0, .045, .1, .08, .066, 0x6a4028], [0, .08, .145, .05, .052, 0x6a4028], [0, .118, .155, .033, .034, W], [0, .15, .165, .034, .034, 0x1f5f48], [0, .182, .18, .035, .033, 0x23664e], [0, .18, .208, .024, .024, 0x1f5f48], [0, .17, .226, .012, .012, 0x1f5f48]],
  [[0, .085, -.2, .03, .006, 0x9a8468], [0, .07, -.16, .05, .03, 0x7a6248], [0, .045, -.08, .085, .062, 0x8a7052], [0, .035, .02, .095, .07, 0x7a6248], [0, .045, .1, .08, .066, 0x8a7052], [0, .08, .145, .05, .052, 0x7a6248], [0, .118, .155, .033, .034, 0xa89070], [0, .15, .165, .034, .034, 0x8a7458], [0, .182, .18, .035, .033, 0x6a563e], [0, .18, .208, .024, .024, 0x9a8468], [0, .17, .226, .012, .012, 0x9a8468]]];
const DWING = [[.02, .1, -.19, .003, .005, 0x4a3a2c], [.045, .092, -.12, .008, .02, 0x6a5642], [.074, .085, -.05, .01, .034, 0x3a5a9a], [.086, .082, .01, .01, .04, 0x8a7a68], [.078, .085, .075, .005, .024, 0x9a8a78]];
for (const k of [0, 1]) street('duck' + k, [18, 60, 130], (b, q) => {
  const i0 = b.n, thin = L => q > 1 ? L : L.filter((_, i) => i % 2 === 0); loft(b, q > 1 ? 14 : 5, thin(DUCK[k]), .6); for (const e of [1, -1]) loft(b, q > 1 ? 8 : 4, thin(DWING).map(([x, ...r]) => [e * x, ...r]), .6); if (!q) return;
  b.s(k ? 0xb8803a : 0xd8b23a, .35); tube(b, [[0, .172, .22], [0, .162, .25], [0, .158, .278]], (t, a) => .009 + .009 * Math.abs(cos(a)) * (.6 + t * .5), q > 1 ? 8 : 4); if (q > 1) for (const e of [1, -1]) { b.s(0x101010, .1); b.cb(e * .031, .188, .195, .006, .009, .009); }
}, 1);

// ---- a nest as wide as a cart wheel on a chimney: one stands, one has only just hatched, one is not sure yet
const low = ([x, y, ...r]) => [x, y - .36, ...r]; /* (they were measured on longer legs) */
const STORK = [[0, .92, -.42, .03, .008, S], [0, .93, -.3, .05, .03, S], [0, .92, -.2, .09, .075, W], [0, .9, -.05, .125, .115, W], [0, .93, .1, .115, .12, W], [0, 1.0, .2, .075, .085, W], [0, 1.1, .245, .05, .055, W], [0, 1.22, .25, .038, .042, W], [0, 1.33, .265, .036, .038, W], [0, 1.4, .3, .042, .04, W], [0, 1.39, .345, .028, .027, W], [0, 1.38, .365, .014, .015, W]].map(low);
const SWING = [[.03, .93, -.5, .005, .012, S], [.06, .94, -.36, .014, .04, S], [.095, .94, -.22, .018, .07, S], [.118, .945, -.08, .02, .085, 0x2c2e33], [.125, .95, .04, .018, .08, W], [.1, .97, .14, .006, .03, W]].map(low);
const stork = (b, q, legs) => { const thin = L => q > 1 ? L : L.filter((_, i) => i % 2 === 0 || i === L.length - 1); loft(b, q > 1 ? 14 : 5, thin(STORK)); for (const e of [1, -1]) loft(b, q > 1 ? 8 : 4, thin(SWING).map(([x, ...r]) => [e * x, ...r]));
  b.s(0xc04a2a, .4); tube(b, [[0, 1.018, .35], [0, .995, .46], [0, .965, .6]], t => .017 * (1 - t) + .003, q > 1 ? 7 : 3); for (const e of [1, -1]) { if (legs) tube(b, [[e * .05, .48, -.02], [e * .055, .27, -.045], [e * .05, .02, .01]], u => .013 + .004 * max(0, 1 - Math.abs(u - .5) * 9), q > 1 ? 6 : 3); if (q > 1) { b.s(0x101010, .1); b.cb(e * .036, 1.05, .325, .008, .014, .014); b.s(0xc04a2a, .4); } } };
street('storks', [22, 90, 420], (b, q) => {
  const R = rng(29), n = [26, 60, 190][q], pen = () => oak(b, vary(0x7a6248, R, .2)); if (!q) { pen(); b.cyl([0, 0, 0], [0, .36, 0], .7, .86, 8, 2); } else { b.scan('dirt', 0x6a5a40, { own: true, wear: 0 }); b.cyl([0, 0, 0], [0, .24, 0], .5, .66, q > 1 ? 16 : 8, 2); }
  for (let i = 0; i < (q ? n : 0); i++) { const a = R() * T, r = .5 + R() * .34, y = R() ** .8 * .36, w = .5 + R() * .9; pen(); b.bar([cos(a) * r, y, sin(a) * r], [cos(a + w) * (r + R() * .1 - .02), y + R() * .1 - .02, sin(a + w) * (r + R() * .1 - .02)], q > 1 ? .014 + R() * .014 : .035); }
  put(b, .12, .2, .02, .5, 1, () => stork(b, q, 1)); for (const [x, z, a, s] of [[-.3, .1, 1.2, .34], [-.16, -.3, 2.4, .3]]) put(b, x, .2 - .36 * s, z, a, s, () => stork(b, q ? 1 : 0, 0));
}, 1);
