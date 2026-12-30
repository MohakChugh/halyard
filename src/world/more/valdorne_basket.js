// What hangs under a hot-air balloon and what stands around on its meadow: the wicker basket with its burner, a fan, a wheel, a picnic, strings of lamps.
import * as P from './valdorne_pens.js';
import { lerp, clamp } from '../../core/util.js';
import { sin, cos, hypot } from '../../core/exact.js';
import { TAU, skin, bev, beam, rope, sag, vary, noise } from './valdorne_fine.js';
import { hoop, tube, turned, ball } from './valdorne_shapes.js';
import { put } from './valdorne_parts.js';
const { M } = P;
// round the basket: a rectangle with round corners, hx and hz half its sides. From -x to +x along the front, then on round: [x, z]
function edge(hx, hz, r, k = 4, n = 5) {
  const o = [], C = [[1, 1, Math.PI / 2], [1, -1, 0], [-1, -1, -Math.PI / 2], [-1, 1, -Math.PI]];
  C.forEach(([sx, sz, a0], i) => {
    const X = sx * (hx - r), Z = sz * (hz - r), p = C[(i + 3) % 4], q = [p[0] * (hx - r) + cos(p[2] - Math.PI / 2) * r, p[1] * (hz - r) + sin(p[2] - Math.PI / 2) * r], e = [X + cos(a0) * r, Z + sin(a0) * r];
    for (let j = 1; j < n; j++) o.push([lerp(q[0], e[0], j / n), lerp(q[1], e[1], j / n)]);
    for (let j = 0; j <= k; j++) { const a = a0 - j / k * Math.PI / 2; o.push([X + cos(a) * r, Z + sin(a) * r]); }
  });
  return o;
}
const HX = .8, HZ = .68, H = 1.14, OUT = edge(HX, HZ, .2), IN = edge(HX - .055, HZ - .055, .15), BURNER = 2.16;
// the wall of the basket; in: seen from inside
function wicker(b, E, y0, y1, bulge, inside, hole) {
  const n = E.length, at = i => E[(i + n) % n], f = (u, v) => { const [x, z] = at(Math.round((inside ? 1 - u : u) * n)), k = 1 + bulge * sin(v * Math.PI); return [x * k, lerp(y0, y1, v), z * k]; };
  return skin(b, n, 9, f, { round: 1, hole });
}
export function basket(b) {
  // the way in: a hole for one's foot
  const step = (u, v) => { const i = Math.floor(u * OUT.length), p = OUT[i], q = OUT[(i + 1) % OUT.length]; return p[1] > HZ - .01 && q[1] > HZ - .01 && Math.abs(p[0] + q[0]) < .2 && v > .22 && v < .33; };
  b.s(0xb98c52, .82, 0, M.weave); wicker(b, OUT, .08, H, .035, 0, step); b.s(0xa37a48, .85, 0, M.weave); wicker(b, IN, .08, H, .035, 1, (u, v) => step(1 - u, v));
  P.leather(b, 0x5d3c26); for (const [y0, y1] of [[.05, .2]]) skin(b, OUT.length, 2, (u, v) => { const [x, z] = OUT[Math.round(u * OUT.length) % OUT.length], k = 1.012 + .012 * sin(v * Math.PI); return [x * k, lerp(y0, y1, v), z * k]; }, { round: 1 });
  for (const x of [-.135, .135]) bev(b, x - .02, .3, HZ - .03, x + .02, .45, HZ + .045, .008); for (const y of [.305, .44]) bev(b, -.155, y - .02, HZ - .03, .155, y + .02, HZ + .047, .008);
  // the padded rim everybody holds on to, laced to the wicker
  b.s(0xffffff, .62, 0, M.plain, 1); const L = OUT.concat([OUT[0]]).map(([x, z]) => [x * .965, H + .02, z * .965]); tube(b, L, .052, 9, 0); P.cloth(b, 0xe9dfc8); for (let i = 0; i < OUT.length; i += 3) { const [x, z] = OUT[i], l = hypot(x, z); hoop(b, x * .965, H + .02, z * .965, .055, .006, 8, 3, aim(x / l, z / l)); }
  // floor and runners
  P.planed(b, 0x9a7a52); bev(b, -HX + .06, .05, -HZ + .06, HX - .06, .09, HZ - .06, .01); P.larch(b, 0x7d6448); for (const x of [-.45, .45]) bev(b, x - .05, 0, -HZ - .02, x + .05, .06, HZ + .02, .012);
  // rope to lift it by
  P.cloth(b, 0xcdbd98); for (const s of [1, -1]) for (const z of [-.3, .3]) { const p = [s * (HX + .03), .78, z - .1], q = [s * (HX + .03), .78, z + .1]; rope(b, [p, [s * (HX + .075), .67, z - .06], [s * (HX + .075), .67, z + .06], q], .016, { step: .1 }); }
  // four uprights in padded sleeves carry the burner
  for (const x of [1, -1]) for (const z of [1, -1]) { const p = [x * .68, H - .05, z * .56], q = [x * .44, BURNER - .04, z * .36]; b.s(0xffffff, .8, 0, M.plain, 1); tube(b, [p, [lerp(p[0], q[0], .5) + x * .01, lerp(p[1], q[1], .5), lerp(p[2], q[2], .5)], q], .034, 8, 0); P.steel(b); ball(b, q, .035, 8, 5); P.leather(b, 0x4a3122); for (const t of [.25, .6]) ball(b, [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)], [.041, .02, .041], 8, 4); }
  P.steel(b, 0xa9afb3); for (const s of [1, -1]) { b.cyl([-.44, BURNER, s * .36], [.44, BURNER, s * .36], .02, .02, 8); b.cyl([s * .44, BURNER, -.36], [s * .44, BURNER, .36], .02, .02, 8); } b.cyl([-.44, BURNER, 0], [.44, BURNER, 0], .018, .018, 8);
  for (const x of [-.2, .2]) burner(b, x);
  // gas bottles in quilted coats, hoses, dials, a fire blanket
  for (const [x, z] of [[-.52, -.4], [.52, -.4]]) { b.s(0xffffff, .85, 0, M.plain, 1); turned(b, [[.15, .1], [.165, .14], [.168, .4], [.162, .43], [.168, .46], [.168, .72], [.162, .75], [.166, .78], [.15, .84]], 14, x, z); P.steel(b, 0xc9cdd0); turned(b, [[.15, .84], [.12, .92], [.05, .96], [.05, .98]], 14, x, z); P.brass(b); b.cyl([x, .96, z], [x, 1.06, z], .025, .018, 8); hoop(b, x, 1.07, z, .04, .008, 10, 4); b.s(0x15171a, .5); tube(b, [[x, 1.02, z], [x * .9, 1.2, z - .02], [x * .8, 1.6, -.42], [x * .55, 2.0, -.3], [x * .4, 2.17, -.06]], .012, 6, 0); }
  P.planed(b, 0x5a3c26); bev(b, .47, 1.28, .3, .53, 1.46, .52, .008); for (const y of [1.42, 1.33]) for (const z of [.36, .46]) { P.brass(b); b.cyl([.47, y - .005, z], [.455, y - .005, z], .036, .036, 12); b.s(0xf4efe2, .3); b.cyl([.456, y - .005, z], [.452, y - .005, z], .03, .03, 12); b.s(0x16181a, .5); b.bar([.4505, y - .005, z], [.4505, y + .015, z + .008], .004); }
  // steel wires up to the mouth
  b.s(0x9aa0a4, .4, .7, M.cable); for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU, x = cos(a), z = sin(a); b.cyl([Math.sign(x) * .44, BURNER + .02, Math.sign(z) * .36], [x * 1.7, 3.56, z * 1.7], .005, .005, 4, 0); }
  P.cloth(b, 0xcdbd98); for (let i = 0; i < 4; i++) hoop(b, -.3, .62 + i * .012, HZ + .06 + i * .012, .15 - i * .008, .012, 16, 5, 0);
}
const aim = (x, z) => { const l = Math.abs(x) > Math.abs(z); return l ? (x > 0 ? 0 : Math.PI) : z > 0 ? Math.PI / 2 : -Math.PI / 2; };
// one burner: a coil that warms the gas, a crown of jets, a small blue flame that never goes out, a red lever
function burner(b, x) {
  P.steel(b, 0x8d9296); turned(b, [[.02, BURNER - .1], [.09, BURNER - .09], [.1, BURNER - .02], [.13, BURNER + .02], [.125, BURNER + .05], [.04, BURNER + .05]], 14, x, 0); P.steel(b, 0xb58a5a); for (let i = 0; i < 4; i++) hoop(b, x, BURNER + .08 + i * .062, 0, .125 + .012 * i, .014, 16, 5);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; b.cyl([x + cos(a) * .14, BURNER + .03, sin(a) * .14], [x + cos(a) * .165, BURNER + .28, sin(a) * .165], .007, .007, 5); }
  P.brass(b); hoop(b, x, BURNER + .07, 0, .07, .012, 12, 5); b.s(0x5c8cff, .3, 0, M.lamp, 0, .8); b.cyl([x, BURNER + .06, 0], [x, BURNER + .17, 0], .018, .002, 7);
  P.enamel(b, 0xc4281c); b.cyl([x - .07, BURNER - .15, .03], [x + .07, BURNER - .15, .03], .014, .014, 8); P.steel(b); b.cyl([x, BURNER - .15, .03], [x, BURNER - .07, .01], .008, .008, 6);
}
// the same from far away
export function basketFar(b) {
  b.s(0xb08550, .85); const E = edge(HX, HZ, .2, 1, 1); skin(b, E.length, 1, (u, v) => { const [x, z] = E[Math.round(u * E.length) % E.length]; return [x, lerp(.04, H, v), z]; }, { round: 1 }); b.s(0xffffff, .7, 0, M.plain, 1); bev(b, -HX, H - .03, -HZ, HX, H + .06, HZ, .03); b.s(0x5b3f28, .8); b.quad([-.7, H + .064, .58], [.7, H + .064, .58], [.7, H + .064, -.58], [-.7, H + .064, -.58]);
  b.s(0xffffff, .8, 0, M.plain, 1); for (const x of [1, -1]) for (const z of [1, -1]) b.bar([x * .68, H, z * .56], [x * .44, BURNER, z * .36], .07); P.steel(b); b.box(-.46, BURNER - .05, -.38, .46, BURNER + .05, .38); b.box(-.34, BURNER, -.14, .34, BURNER + .3, .14);
  b.s(0x9aa0a4, .4, .7, M.cable); for (const x of [1, -1]) for (const z of [1, -1]) b.cyl([x * .44, BURNER, z * .36], [x * 1.2, 3.56, z * 1.2], .006, .006, 3, 0);
}

// a fan on a stand that blows cold air into a balloon; it blows to +z
export function fan(b) {
  P.enamel(b, 0xd8a420); for (const z of [-.2, .2]) hoop(b, 0, .92, z, .66, .026, 32, 7, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.cyl([cos(a) * .66, .92 + sin(a) * .66, -.2], [cos(a) * .66, .92 + sin(a) * .66, .2], .012, .012, 6); }
  P.steel(b, 0xb4b9bc); for (const z of [-.2, .2]) { for (const r of [.12, .26, .4, .53]) hoop(b, 0, .92, z * 1.05, r, .005, 24, 4, 0); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; b.bar([cos(a) * .08, .92 + sin(a) * .08, z * 1.05], [cos(a) * .66, .92 + sin(a) * .66, z * 1.02], .007); } }
  b.s(0x6d7276, .5, 0, M.grate); b.cyl([0, .92, -.02], [0, .92, .02], .6, .6, 28); P.iron(b, 0x30353a); b.cyl([0, .92, -.1], [0, .92, .1], .09, .07, 12); bev(b, -.2, .62, -.72, .2, 1.02, -.28, .04); P.enamel(b, 0xc4281c); bev(b, -.16, 1.02, -.66, .16, 1.14, -.36, .03); P.steel(b); b.cyl([.2, .8, -.5], [.34, .8, -.5], .03, .03, 8);
  P.iron(b, 0x2c3034); for (const s of [1, -1]) { beam(b, [s * .3, .34, .1], [s * .42, .02, .42], .04, .04, .006); beam(b, [s * .3, .34, -.2], [s * .42, .16, -.62], .04, .04, .006); b.cyl([s * .4, .17, -.66], [s * .46, .17, -.66], .17, .17, 16); beam(b, [s * .24, .62, -.7], [s * .22, .98, -1.18], .032, .032, .006); } beam(b, [-.32, .34, -.3], [.32, .34, -.3], .05, .05, .006); beam(b, [-.24, .98, -1.18], [.24, .98, -1.18], .034, .034, .006);
}
// a wooden wheel with an iron tyre, upright in the plane x y, r high at its hub
export function wheel(b, x, y, z, r, R, col = 0xb8322a) {
  P.painted(b, col); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .1; beam(b, [x + cos(a) * r * .12, y + sin(a) * r * .12, z], [x + cos(a) * r * .88, y + sin(a) * r * .88, z], .03, .045, .008, { up: [0, 0, 1] }); }
  const seg = (q, w, d, n) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, e = (i + 1.02) / n * TAU; beam(b, [x + cos(a) * q, y + sin(a) * q, z], [x + cos(e) * q, y + sin(e) * q, z], w, d, .008, { up: [0, 0, 1] }); } };
  seg(r * .92, .07, .06, 18); P.iron(b, 0x4b4f52); seg(r * .985, .062, .016, 24); P.painted(b, vary(col, R, .1)); b.cyl([x, y, z - .1], [x, y, z + .12], .075, .06, 12); P.brass(b); b.cyl([x, y, z + .12], [x, y, z + .15], .04, .03, 10);
}
// posts with a rope of lamps and small flags between p and q, deep below them in the middle
export function string(b, p, q, R, { deep = .5, flags = [0xd2342a, 0xf0e4c4, 0x2f6f9f, 0xe0a62c], bulbs = 1, gap = .62 } = {}) {
  const l = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), n = Math.max(6, Math.round(l / .8)), S = sag(p, q, deep, n), at = t => { const k = clamp(t, 0, 1) * n, i = Math.min(n - 1, k | 0); return S[i].map((v, j) => lerp(v, S[i + 1][j], k - i)); };
  b.s(0x2a2622, .8, 0, M.cable); tube(b, S, .008, 4, 0); const d = [(q[0] - p[0]) / l, 0, (q[2] - p[2]) / l], m = Math.round(l / gap);
  for (let i = 1; i < m; i++) {
    const c = at(i / m); if (bulbs && i % 2) { P.iron(b, 0x26282a); b.cyl([c[0], c[1], c[2]], [c[0], c[1] - .06, c[2]], .016, .02, 6); b.s(0xffd79a, .3, 0, M.lamp, 0, 1); ball(b, [c[0], c[1] - .1, c[2]], .046, 8, 6); continue; }
    if (!flags.length) continue; b.s(vary(flags[i % flags.length], R, .1), .9, 0, M.cloth); const w = .13, h = .3, o = b.n, N = [-d[2], 0, d[0]]; b.v([c[0] - d[0] * w, c[1] - .012, c[2] - d[2] * w], N, 0, 0); b.v([c[0] + d[0] * w, c[1] - .012, c[2] + d[2] * w], N, 0, 0); b.v([c[0], c[1] - h, c[2]], N, .5, h); b.I.push(o, o + 2, o + 1);
  }
}
// a cloth on the grass with a woven pattern, ground(x, z) is the height below it
export function blanket(b, x, z, turn, w, d, cols, R, ground) {
  const n = 14, m = 11, s = R() * 9, c = cos(turn), k = sin(turn); skin(b, n, m, (u, v) => { const X = (u - .5) * w, Z = (.5 - v) * d, e = Math.max(Math.abs(u - .5), Math.abs(v - .5)) * 2, a = x + X * c + Z * k, q = z - X * k + Z * c, f = noise(X * 2.3 + s, Z * 2.3, 1); return [a + (f - .5) * .06 * e, ground(a, q) + .035 + f * .05 * (e > .9 ? 1.5 : .6), q]; }, { pen: (u, v, i, j) => { P.wool(b, vary(cols[(i % 4 < 2 ? 1 : 0) + (j % 4 < 2 ? 1 : 0)], R, .04)); } });
}
// something good to eat on it: a cake with a piece missing, apples, a basket, a bottle of lemonade
export function picnic(b, x, y, z, turn, R) {
  put(b, x, y, z, turn, () => {
    P.glaze(b, 0xf4efe4); turned(b, [[.001, .012], [.1, .012], [.15, .03], [.152, .036], [.1, .02], [.001, .018]], 22, 0, 0); P.wool(b, 0x8a5530); skin(b, 16, 3, (u, v) => { const a = -u * TAU * .84 - .5; return [cos(a) * .11, .02 + v * .075, sin(a) * .11]; });
    b.s(0xf6e3d3, .6); const o = b.v([0, .097, 0], [0, 1, 0]); for (let i = 0; i <= 16; i++) { const a = -.5 - i / 16 * TAU * .84; b.v([cos(a) * .113, .095, sin(a) * .113], [0, 1, 0]); if (i) b.I.push(o, o + i, o + i + 1); } for (let i = 0; i < 7; i++) { const a = -.7 - i / 7 * TAU * .8; b.s(0xc21f2a, .25); ball(b, [cos(a) * .085, .108, sin(a) * .085], .014, 7, 5); }
    b.s(0xe9c98a, .9); for (const a of [-.5, -.5 - TAU * .84]) b.quad([0, .02, 0], [cos(a) * .11, .02, sin(a) * .11], [cos(a) * .11, .095, sin(a) * .11], [0, .097, 0]);
    for (let i = 0; i < 5; i++) { b.s(vary(0xb8261e, R, .3), .3); const a = i * 1.9, r = .26 + .05 * R(); ball(b, [cos(a) * r, .035, sin(a) * r + .1], [.036, .033, .036], 9, 7); }
    P.larch(b, 0xb08a50); turned(b, [[.13, 0], [.16, .02], [.19, .15], [.185, .16], [.16, .03], [.001, .02]], 18, -.42, -.1); hoop(b, -.42, .15, -.1, .17, .008, 16, 5, .4, 0, Math.PI); b.s(0xefb02e, .12); turned(b, [[.036, 0], [.042, .02], [.042, .13], [.018, .19], [.015, .222]], 12, .4, .2); b.s(0xb8261e, .4); turned(b, [[.018, .222], [.018, .232], [.001, .233]], 12, .4, .2);
  });
}
