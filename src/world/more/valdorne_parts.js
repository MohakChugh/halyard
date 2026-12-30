// Parts that many places of Valdorne share: windows, doors, chimneys, lanterns, firewood, furniture and tools, in real measures.
// Each one is drawn round its own origin, front to +z, standing on y = 0. put() sets one down inside the place the builder is at.
import { hypot } from '../../core/exact.js';
import * as F from './valdorne_fine.js';
import { ball, disc, hoop, tube, turned, under } from './valdorne_shapes.js';
import * as P from './valdorne_pens.js';
const { TAU, add, mul, nrm, cross, sin, cos, lerp, clamp, bev, beam, block, boards, log, skin, stone, rope, sag, bolt, icicle, snow, vary, noise } = F;
export const put = (b, x, y, z, turn, f) => under(b, b.t, x, y, z, turn, f);
const quad = (b, x0, y0, x1, y1, z) => b.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1, 1]);

// ---- walls and roofs
// a window in the plane z = 0: frame, bars, glass set back, sill, and if wished shutters (a colour), a box of flowers, snow on the sill
export function casement(b, w, h, R, { fr = 0xefe8d8, light = 0xffcf8f, emi = 1, bars = [1, 1], shut = 0, box = 0, white = 0, t = .075, deep = 0, open = 0 } = {}) {
  const X = w / 2; if (!open) { b.s(light, .1, 0, P.M.window, 0, emi); quad(b, -X, 0, X, h, .012 - deep); } P.painted(b, fr);
  if (deep) { for (const s of [1, -1]) { const q = [[s * X, 0, .02], [s * X, 0, -deep], [s * X, h, -deep], [s * X, h, .02]]; if (s < 0) q.reverse(); b.quad(...q); } b.quad([-X, 0, .02], [X, 0, .02], [X, 0, -deep], [-X, 0, -deep]); b.quad([-X, h, -deep], [X, h, -deep], [X, h, .02], [-X, h, .02]); }
  bev(b, -X - t, -t, -.02, -X, h + t, .07, .008, 'z'); bev(b, X, -t, -.02, X + t, h + t, .07, .008, 'z'); bev(b, -X, h, -.02, X, h + t, .07, .008, 'z'); bev(b, -X, -t, -.02, X, 0, .07, .008, 'z');
  for (let i = 1; i <= bars[0]; i++) { const x = -X + w * i / (bars[0] + 1), g = bars[0] === 1 ? .03 : .014; bev(b, x - g, 0, .01 - deep, x + g, h, .045 - deep, .006, 'z'); }
  for (let i = 1; i <= bars[1]; i++) { const y = h * (bars[1] === 1 ? .62 : i / (bars[1] + 1)); bev(b, -X, y - .014, .01 - deep, X, y + .014, .04 - deep, .005, 'z'); }
  P.larch(b); bev(b, -X - t * 1.8, -t - .05, -.02, X + t * 1.8, -t, .15, .01, 'z'); if (white) { P.snowy(b); snow(b, [-X - t, -t, .15], [w + 2 * t, 0, 0], [0, 0, -.14], .07, R, { n: 9, m: 5, over: .012 }); }
  if (shut) for (const s of [1, -1]) put(b, s * (X + t + w * .26), 0, 0, 0, () => shutter(b, w * .5, h, R, shut, s));
  if (box) put(b, 0, -t - .06, .13, 0, () => flowerbox(b, w + .1, R, box));
}
function shutter(b, w, h, R, col, s) {
  const n = 3, W = w / n; for (let i = 0; i < n; i++) { P.painted(b, vary(col, R, .06)); bev(b, -w / 2 + i * W + .003, -.03, .02, -w / 2 + (i + 1) * W - .003, h + .03, .045, .005, 'z'); }
  P.painted(b, vary(col, R, .05)); for (const y of [h * .16, h * .8]) bev(b, -w / 2 + .02, y - .045, .045, w / 2 - .02, y + .045, .066, .006, 'z'); beam(b, [-s * w * .36, h * .2, .055], [s * w * .36, h * .76, .055], .02, .075, .005, { up: [0, 1, 0] });
  // a heart cut out of the boards
  b.s(0x14100c, .95); const H = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU, k = w * .009; return [16 * sin(a) ** 3 * k, h * .9 + (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) * k * .8]; }), o = b.v([0, h * .9, .0475], [0, 0, 1]); for (let i = 0; i <= 14; i++) { const [x, y] = H[i % 14]; b.v([x, y, .0475], [0, 0, 1]); if (i) b.I.push(o, o + i + 1, o + i); }
  P.iron(b); for (const y of [h * .16, h * .8]) { bev(b, s > 0 ? -w / 2 - .05 : w / 2 - w * .55, y - .014, .066, s > 0 ? -w / 2 + w * .55 : w / 2 + .05, y + .014, .072, .003, 'z'); }
}
// leaves in clusters around points [x, y, z], with the picture of leaves the trees have. dark: 0..1
export function leaves(b, pts, R, { size = .2, light = 1, up = .5 } = {}) {
  b.s(0xffffff, .8, 0, P.M.leaf, 0);
  for (const p of pts) { const s = size * (.7 + R() * .6), l = clamp((.62 + R() * .38) * light), k = R() * 251 | 0, K = b.leafCard(p, [R() - .5, up + R() * .5, R() - .5 + .3], s, 0, R() * 6), o = b.n; b.c = [255 * l, 255 * l, 255 * l, k]; K.slice(0, 4).forEach((v, j) => b.v(v, nrm([v[0] - p[0], .8 * s, v[2] - p[2] + s * .5]), j === 1 || j === 2 ? .5 : 0, j > 1 ? 1 : 0)); b.I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
}
export function flowerbox(b, w, R, col = 0xd8342e) {
  P.larch(b, 0x8f7050); bev(b, -w / 2, -.22, 0, w / 2, 0, .24, .012, ''); P.soil(b); b.quad([-w / 2 + .02, .004, .22], [w / 2 - .02, .004, .22], [w / 2 - .02, .004, .02], [-w / 2 + .02, .004, .02]);
  const n = Math.round(w * 14), L = Array.from({ length: n }, () => [(R() - .5) * w * .95, .03 + R() * .16 - (R() < .4 ? .16 : 0), .12 + R() * .2]); leaves(b, L, R, { size: .13 });
  for (let i = 0; i < n * 1.6; i++) { const x = (R() - .5) * w, y = .1 + R() * .2 - (R() < .4 ? .2 : 0), z = .14 + R() * .22; b.s(vary(col, R, .16), .7); for (let k = 0; k < 3; k++) stone(b, [x + (R() - .5) * .05, y + (R() - .5) * .04, z + (R() - .5) * .05], [.022, .017, .022], R, { n: 5, m: 3, cuts: 2 }); }
}
// two curtains on a rod on the inner side of a window w wide, seen from +z; k: how far they are drawn
export function curtains(b, w, h, R, { col = 0xc8483a, k = .34 } = {}) {
  P.brass(b, 0xb98a3e); b.cyl([-w / 2 - .1, h + .06, .06], [w / 2 + .1, h + .06, .06], .009, .009, 7); for (const s of [1, -1]) ball(b, [s * (w / 2 + .11), h + .06, .06], .018, 8, 6);
  for (const s of [1, -1]) { const g = R() * 9; for (const e of [1, -1]) skin(b, 22, 4, (u, v) => { const x = e > 0 ? u : 1 - u, q = x * (w * k + .05), y = lerp(-.12, h + .05, v), n = lerp(1, .55, v); return [s * (w / 2 + .06 - q * lerp(.8 + .2 * sin(v * 3), 1, v)), y, .06 + .022 * sin(x * 30 + g) * n + .008 * sin(x * 71 + g)]; }, { pen: (u, v, i, j) => P.cloth(b, j === 0 ? 0xf3ead6 : (i + (s > 0 ? 1 : 0)) % 4 < 1 ? 0xf0e4cc : vary(col, R, .05)) }); }
}
// a door of planks in the plane z = 0, h high; it stands open by the angle open, hinges on the left. Frame of beams with a lintel
export function plankdoor(b, w, h, R, { col = 0x7c5a3c, open = 0, frame = true, t = .055 } = {}) {
  if (frame) { P.dark(b, 0x6a5240); bev(b, -w / 2 - .16, 0, -.06, -w / 2, h, .1, .014, 'y'); bev(b, w / 2, 0, -.06, w / 2 + .16, h, .1, .014, 'y'); bev(b, -w / 2 - .24, h, -.06, w / 2 + .24, h + .2, .12, .016); }
  put(b, -w / 2 + .01, 0, .02, -open, () => {
    boards(b, [0, h - .012, t], [0, -h + .03, 0], [w - .02, 0, 0], .19, t, R, { pen: () => P.larch(b, vary(col, R, .1)), back: true, ends: .004, wob: .002 }); P.iron(b);
    for (const y of [h * .14, h * .8]) { bev(b, 0, y - .025, t, w * .82, y + .025, t + .008, .003, 'z'); for (let i = 0; i < 4; i++) bolt(b, [.05 + i * w * .23, y, t + .008], [0, 0, 1], .012); b.cyl([0, y - .05, t + .012], [0, y + .05, t + .012], .014, .014, 7); }
    hoop(b, w - .12, h * .46, t + .035, .045, .007, 12, 5, 0); bolt(b, [w - .12, h * .46 + .05, t], [0, 0, 1], .022); bev(b, w - .19, h * .4, t, w - .05, h * .56, t + .006, .003, 'z');
  });
}
// a house of logs one can walk into: w along x, d along z, h up to the eaves. The corners are notched, the ends stand out.
// holes: [side f b l r, its middle along the wall seen from outside, height of its foot, width, height]
// k: how steep the roof is: the topmost logs stay below it
export function loghouse(b, w, d, h, R, { holes = [], col = 0x9f8261, r = .125, end = .26, k = .9 } = {}) {
  const n = Math.round(h / (r * 1.76)), g = h / n;
  for (const [side, L, off, turn] of [['f', w, d / 2 - r, 0], ['b', w, d / 2 - r, Math.PI], ['r', d, w / 2 - r, TAU / 4], ['l', d, w / 2 - r, -TAU / 4]]) put(b, 0, 0, 0, turn, () => {
    const lx = L === w && side !== 'r' && side !== 'l', H = holes.filter(q => q[0] === side);
    for (let j = 0; j <= n - (lx ? 1 : 0); j++) {
      const y = (j + (lx ? .5 : 0)) * g, E = lx ? 9 : Math.max(.02, (h - y - r) / k + .02); let seg = [[-L / 2 - Math.min(E, end * (.7 + R() * .5)), L / 2 + Math.min(E, end * (.7 + R() * .5))]];
      for (const [, m, y0, W, K] of H) if (y > y0 - r * .6 && y < y0 + K + r * .6) seg = seg.flatMap(([a, c]) => [[a, Math.min(c, m - W / 2)], [Math.max(a, m + W / 2), c]].filter(([p, q]) => q - p > .06));
      for (const [a, c] of seg) log(b, [a, y, off], [c, y, off], r * (.97 + R() * .08), R, { n: 8, m: c - a > 3 ? 3 : 1, pen: () => P.larch(b, vary(col, R, .13)), cut: () => P.endgrain(b, vary(0xc2a27a, R, .1)), wob: .02 });
    }
    // moss and wool stuffed between the logs, so that no light comes through: a flat core round the openings
    const M = [...H].sort((p, q) => p[1] - q[1]), core = (x0, x1, y0, y1) => { if (x1 - x0 > .02 && y1 - y0 > .02) { b.s(0x6b604a, .98); b.box(x0, y0, off - .057, x1, y1, off + .057, 'tb'); } }; let x = -L / 2 + (lx ? .1 : .2);
    for (const [, m, y0, W, K] of M) { core(x, m - W / 2, -.05, h - .1); core(m - W / 2, m + W / 2, -.05, y0); core(m - W / 2, m + W / 2, y0 + K, h - .1); x = m + W / 2; } core(x, L / 2 - (lx ? .1 : .2), -.05, h - .1);
    P.larch(b, 0x8a6f52); for (const [, m, y0, W, K] of H) { const a = off - r - .03, c = off + r + .015, t = .035; bev(b, m - W / 2, y0, a, m - W / 2 + t, y0 + K, c, .006); bev(b, m + W / 2 - t, y0, a, m + W / 2, y0 + K, c, .006); bev(b, m - W / 2, y0 + K - t, a, m + W / 2, y0 + K, c, .006); if (y0 > .1) bev(b, m - W / 2, y0, a, m + W / 2, y0 + t, c, .006);
      // boards round the opening on the inner side: they cover where the logs were cut
      const q = .1, z = a - .022; bev(b, m - W / 2 - q, y0 - (y0 > .1 ? q : 0), z, m - W / 2 + .01, y0 + K + q, a + .02, .006, 'Z'); bev(b, m + W / 2 - .01, y0 - (y0 > .1 ? q : 0), z, m + W / 2 + q, y0 + K + q, a + .02, .006, 'Z'); bev(b, m - W / 2, y0 + K - .01, z, m + W / 2, y0 + K + q, a + .02, .006, 'Z'); if (y0 > .1) bev(b, m - W / 2, y0 - q, z - .03, m + W / 2, y0 + .01, a + .02, .008, 'Z'); }
  });
}
// a saddle roof on walls w by d, eaves at h, the ridge rise higher and along x: rafters, a deck of boards, and on it shingles held down by poles and stones, or snow.
// top: [front, back], each 'shake' or 'snow'
export function roofing(b, w, d, h, rise, R, { over = .7, top = ['shake', 'shake'], col = 0x8a8378, gable = 0x8a6a4a, thick = .32, board = .2 } = {}) {
  const Z = d / 2, k = rise / Z, e = Z + over, L = w / 2 + over, lo = h - over * k, T = h + rise, sl = hypot(e, T - lo), up = nrm([0, e, T - lo]);
  // gables of upright boards, and a dark closed one right behind them
  for (const s of [1, -1]) put(b, s * w / 2, 0, 0, s * TAU / 4, () => { b.s(0x3a2c20, .95); b.tri([-Z, h, -.05], [Z, h, -.05], [0, T, -.05]); const n = Math.round(d / board), W = d / n; for (let i = 0; i < n; i++) { const x = -Z + i * W, y = Math.min(k * (Z - Math.abs(x)), k * (Z - Math.abs(x + W))) + .06; if (y > .1) { P.larch(b, vary(gable, R, .14)); bev(b, x + .004, h - .1 - R() * .03, -.03, x + W - .004, h + y, -.002, .006, 'z'); } } P.dark(b); bev(b, -Z - .05, h - .12, -.05, Z + .05, h + .02, .03, .012); });
  const nr = Math.max(3, Math.round(2 * L / .95)); P.dark(b, 0x6a5240); for (const s of [1, -1]) for (let i = 0; i <= nr; i++) { const x = lerp(-L + .1, L - .1, i / nr); beam(b, [x, lo - .12, s * (e - .06)], [x, T - .13, s * .04], .085, .14, .01, { up: [0, up[1], s * up[2]] }); }
  for (const s of [1, -1]) {
    const o = [-s * L, lo, s * e], U = [s * 2 * L, 0, 0], V = [0, T - lo, -s * e], kind = top[s > 0 ? 0 : 1]; P.larch(b, 0x9a8060);
    const q = [o, add(o, U), add(add(o, U), V), add(o, V)], N = [0, up[1], s * up[2]], dn = mul(N, -.045); b.quad(...q.map(p => add(p, dn)).reverse(), [0, 0, 2 * L, sl]); P.larch(b, 0xa58a68); b.quad(add(q[0], dn), add(q[1], dn), q[1], q[0], [0, 0, 2 * L, .05]);
    if (kind === 'shake') {
      F.shingles(b, o, U, V, R, { w: .42, pen: () => P.shake(b, vary(col, R, .16)) });
      for (const v of [.16, .5, .84]) { const c = add(add(o, mul(V, v)), mul(N, .1)); log(b, add(c, [s * .05, 0, 0]), add(add(c, U), [-s * .05, 0, 0]), .045, R, { n: 6, m: 5, pen: () => P.larch(b), cut: () => P.endgrain(b) }); for (let i = 0; i < L * 2.2; i++) { P.granite(b, vary(0x98938a, R, .14)); const t = (i + .2 + R() * .6) / (L * 2.2); stone(b, add(add(c, mul(U, t)), add(mul(N, .05), mul(V, .012))), [.13 + R() * .09, .07 + R() * .04, .1 + R() * .06], R, { n: 6, m: 4, cuts: 6 }); } }
    } else { P.snowy(b); snow(b, o, U, V, thick, R, { n: 26, m: 12, over: .1, rag: .7 }); icicles(b, add(o, [s * .2, -.03, s * .06]), add(add(o, U), [-s * .2, -.03, s * .06]), R, { n: Math.round(L * 5), l: .55, r: .028 }); }
  }
  // boards along the edges of the gables, and a cap on the ridge
  P.larch(b, 0x7a5f46); for (const x of [L, -L]) for (const s of [1, -1]) beam(b, [x, lo - .06, s * (e + .04)], [x, T - .02, 0], .035, .2, .01, { up: [0, up[1], s * up[2]] });
  if (top[0] === 'shake' && top[1] === 'shake') { P.larch(b, 0x7a6a58); for (const s of [1, -1]) beam(b, [-L - .03, T + .05, s * .09], [L + .03, T + .05, s * .09], .24, .03, .008, { up: [0, up[1], s * up[2]] }); } else { P.snowy(b); skin(b, 24, 8, (u, v) => { const a = lerp(-.25, Math.PI + .25, v), x = lerp(L + .1, -L - .1, u), q = Math.min(1, Math.min(u, 1 - u) * 14 + .3) * (.9 + noise(x * .9, 3, 1) * .35); return [x, T - .02 + sin(a) * thick * .95 * q, cos(a) * thick * 1.05 * q]; }); }
}
// a chimney of single stones, w wide and h high, with a slab on four short legs; white: snow on it
export function chimney(b, w, d, h, R, { white = 1 } = {}) {
  const c = .25, n = Math.round(h / c); for (let j = 0; j < n; j++) for (let s = 0; s < 4; s++) {
    const L = s & 1 ? d : w, D = s & 1 ? w : d, m = 2 + (j + s & 1); let x = -L / 2;
    put(b, 0, 0, 0, s * TAU / 4, () => { for (let i = 0; i < m; i++) { const l = L / m * (.8 + R() * .4), e = i === m - 1 ? L / 2 : Math.min(L / 2, x + l); if (e - x > .04) { P.granite(b, vary(0xa39c8e, R, .14)); block(b, [(x + e) / 2, (j + .5) * c, D / 2 - .1 + (R() - .5) * .025], [(e - x) / 2 - .006, 0, 0], [0, c / 2 - .006, 0], [0, 0, .11], .022, 'z' + (j ? '' : 'y')); } x = e; } });
  }
  b.s(0x2b2622, .98); b.quad([-w / 2, h - .08, d / 2], [w / 2, h - .08, d / 2], [w / 2, h - .08, -d / 2], [-w / 2, h - .08, -d / 2]); P.granite(b, 0x9a958a);
  for (const x of [1, -1]) for (const z of [1, -1]) bev(b, x * (w / 2 - .1) - .06, h, z * (d / 2 - .1) - .06, x * (w / 2 - .1) + .06, h + .22, z * (d / 2 - .1) + .06, .015, 'y'); bev(b, -w / 2 - .09, h + .22, -d / 2 - .09, w / 2 + .09, h + .3, d / 2 + .09, .02);
  if (white) { P.snowy(b); snow(b, [-w / 2 - .06, h + .3, d / 2 + .06], [w + .12, 0, 0], [0, 0, -d - .12], .16, R, { n: 8, m: 7, over: .02 }); }
}
// icicles along an edge from p to q
export function icicles(b, p, q, R, { n = 14, l = .5, r = .03, t = 0xdcecf4 } = {}) { b.s(t, .06, 0, 0); for (let i = 0; i < n; i++) { const k = (i + R() * .8) / n, c = F.mix(p, q, k); icicle(b, c, l * (.25 + R() ** 2 * .9), r * (.6 + R() * .6), R); } }

// ---- light
// a lantern of iron and glass, hung by its ring at (0, 0, 0): it reaches .46 below it
export function lantern(b, { t = 0xffdca8, k = 1 } = {}) {
  P.iron(b, 0x2c2f32); hoop(b, 0, -.03 * k, 0, .03 * k, .005 * k, 10, 5, 0); turned(b, [[.13 * k, -.17 * k], [.125 * k, -.155 * k], [.05 * k, -.085 * k], [.03 * k, -.06 * k], [.002, -.055 * k]], 4, 0, 0); turned(b, [[.002, -.46 * k], [.1 * k, -.46 * k], [.115 * k, -.445 * k], [.1 * k, -.43 * k]], 4, 0, 0);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU, c = cos(a), s = sin(a); b.bar([c * .118 * k, -.165 * k, s * .118 * k], [c * .098 * k, -.44 * k, s * .098 * k], .012 * k); b.bar([c * .108 * k, -.3 * k, s * .108 * k], [-s * .108 * k, -.3 * k, c * .108 * k], .006 * k); }
  b.s(0xf3e6c4, .5); turned(b, [[.03 * k, -.43 * k], [.03 * k, -.34 * k], [.022 * k, -.335 * k], [.001, -.335 * k]], 9, 0, 0); P.jar(b, t); turned(b, [[.001, -.335 * k], [.02 * k, -.315 * k], [.026 * k, -.29 * k], [.016 * k, -.25 * k], [.001, -.21 * k]], 9, 0, 0);
}
// a lamp for a table: brass foot, glass, a flame that is seen
export function lamp(b, k = 1) { P.brass(b); turned(b, [[.075 * k, 0], [.08 * k, .01 * k], [.03 * k, .03 * k], [.06 * k, .07 * k], [.07 * k, .1 * k], [.045 * k, .13 * k], [.035 * k, .145 * k]], 14); P.jar(b, 0xffe9c8); turned(b, [[.035 * k, .145 * k], [.06 * k, .2 * k], [.055 * k, .26 * k], [.03 * k, .34 * k], [.032 * k, .37 * k]], 12); }

// ---- wood and stores
// firewood against a wall: from x = 0 to w, h high, d deep, the cut ends look to +z
export function woodpile(b, w, h, R, { d = .5, r = .085 } = {}) {
  const n = Math.round(h / (r * 1.75)); for (let j = 0; j < n; j++) for (let x = r + (j & 1) * r; x < w - r * .5; x += r * 1.95) {
    const q = r * (.75 + R() * .35), y = r + j * r * 1.75, z = (R() - .5) * .06; if (j === n - 1 && R() < .3) continue;
    if (R() < .45) log(b, [x, y, -d / 2 + z], [x + (R() - .5) * .02, y, d / 2 + z], q, R, { n: 7, m: 1, pen: P.barked, cut: () => P.endgrain(b, vary(0xdcbd8c, R, .1)), caps: 2 });
    else { const a = R() * TAU, k = [0, 1, 2].map(i => { const e = a + i * 2.1 + (R() - .5) * .5; return [x + cos(e) * q * 1.15, y + sin(e) * q * 1.05]; }); for (let i = 0; i < 3; i++) { const [p, s] = [k[i], k[(i + 1) % 3]]; i ? P.fresh(b, vary(0xcaa876, R, .12)) : P.barked(b); b.quad([p[0], p[1], d / 2 + z], [p[0], p[1], -d / 2 + z], [s[0], s[1], -d / 2 + z], [s[0], s[1], d / 2 + z], [0, 0, d, .15]); } P.endgrain(b, vary(0xe0c290, R, .1)); b.tri(...k.map(p => [p[0], p[1], d / 2 + z]), [0, 0, 1]); }
  }
}
// a barrel of staves with iron hoops
export function barrel(b, r, h, R, { col = 0x9a7850, water = 0, lid = 1 } = {}) {
  const n = 14, belly = t => r * (.84 + .16 * sin(t * Math.PI)); for (let i = 0; i < n; i++) { P.larch(b, vary(col, R, .13)); const a = i / n * TAU, e = (i + 1) / n * TAU; skin(b, 1, 5, (u, v) => { const x = lerp(e, a, u), q = belly(v); return [cos(x) * q, v * h, sin(x) * q]; }); }
  P.iron(b); for (const t of [.06, .24, .76, .94]) { const q = belly(t) + .006, y = t * h; turned(b, [[q - .004, y - .022], [q, y - .02], [q, y + .02], [q - .004, y + .022]], n * 2); }
  if (water) { b.s(0x20383c, .04); disc(b, 0, h * .9, 0, belly(.9) - .02, n); P.larch(b, col); turned(b, [[belly(1), h], [belly(1) - .035, h], [belly(.9) - .03, h * .9]], n); } else if (lid) { P.larch(b, vary(col, R, .1)); turned(b, [[belly(1), h], [belly(1) - .03, h], [belly(1) - .03, h - .03]], n); disc(b, 0, h - .03, 0, belly(1) - .02, n); }
}
export function bucket(b, R) { for (let i = 0; i < 10; i++) { P.larch(b, vary(0xb08a5a, R, .12)); const a = i / 10 * TAU, e = (i + 1) / 10 * TAU; skin(b, 1, 1, (u, v) => { const x = lerp(e, a, u), q = lerp(.12, .15, v); return [cos(x) * q, v * .28, sin(x) * q]; }); } P.iron(b); for (const y of [.04, .22]) turned(b, [[lerp(.12, .15, y / .28) + .001, y - .012], [lerp(.12, .15, y / .28) + .005, y], [lerp(.12, .15, y / .28) + .002, y + .012]], 16); hoop(b, 0, .28, 0, .15, .005, 14, 4, 0, 0, Math.PI); b.s(0x2a2018, .9); disc(b, 0, .05, 0, .12, 10); }
// a milk can
export function churn(b) { P.steel(b, 0xc6cacc); turned(b, [[.15, 0], [.165, .015], [.165, .38], [.155, .43], [.1, .5], [.095, .55], [.112, .565]], 16); P.steel(b, 0xaeb3b6); turned(b, [[.12, .56], [.125, .575], [.12, .59], [.05, .605], [.045, .625], [.002, .63]], 14); for (const y of [.02, .36]) hoop(b, 0, y, 0, .167, .006, 18, 4); for (const s of [1, -1]) hoop(b, s * .16, .42, 0, .045, .008, 10, 5, 0, -1.6, 1.6); }
export function crate(b, w, d, h, R, { col = 0xb99768, full = 0 } = {}) {
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) { P.larch(b, vary(col, R, .1)); bev(b, -w / 2, .02 + i * h / 3, s * d / 2 - .009, w / 2, (i + 1) * h / 3 - .01, s * d / 2 + .009, .004); P.larch(b, vary(col, R, .1)); bev(b, s * w / 2 - .009, .02 + i * h / 3, -d / 2 + .01, s * w / 2 + .009, (i + 1) * h / 3 - .01, d / 2 - .01, .004); }
  P.larch(b, col); for (const x of [1, -1]) for (const z of [1, -1]) bev(b, x * (w / 2 - .03) - .02, 0, z * (d / 2 - .03) - .02, x * (w / 2 - .03) + .02, h - .01, z * (d / 2 - .03) + .02, .004); bev(b, -w / 2, .01, -d / 2, w / 2, .03, d / 2, .004); if (full) for (let i = 0; i < 26; i++) { b.s(vary(full, R, .18), .4); ball(b, [(R() - .5) * (w - .12), h - .06 + R() * .06, (R() - .5) * (d - .12)], .045, 8, 6); }
}
// a sack, tied at the top
export function sack(b, R, { col = 0xb49a6e, k = 1 } = {}) { P.cloth(b, col); const s = R() * 9; skin(b, 12, 8, (u, v) => { const a = -u * TAU, q = [.2, .27, .28, .27, .25, .2, .11, .05, .12][Math.round(v * 8)] * k * (1 + .1 * sin(a * 3 + s) + .06 * sin(a * 7 + v * 9)); return [cos(a) * q, [0, .03, .14, .27, .4, .5, .57, .61, .7][Math.round(v * 8)] * k, sin(a) * q]; }, { round: 1 }); P.cloth(b, 0x6b5230); hoop(b, 0, .61 * k, 0, .055 * k, .012 * k, 10, 5); }
// a small sledge with runners bent of one piece
export function sledge(b, R, { col = 0xd2a868, l = 1.05 } = {}) {
  for (const s of [1, -1]) { P.fresh(b, col); const p = [[s * .17, .02, -l / 2], [s * .17, .015, 0], [s * .17, .02, l * .3], [s * .17, .07, l * .42], [s * .17, .17, l * .5], [s * .17, .27, l * .47]]; for (let i = 0; i < 5; i++) beam(b, p[i], p[i + 1], .026, .036, .006); P.iron(b, 0x7a8084); for (let i = 0; i < 4; i++) beam(b, add(p[i], [0, -.02, 0]), add(p[i + 1], [0, -.02, 0]), .02, .006, .002); P.fresh(b, col); for (const z of [-l * .36, 0, l * .3]) beam(b, [s * .17, .02, z], [s * .14, .25, z], .024, .03, .005); beam(b, [s * .15, .25, -l * .45], [s * .15, .25, l * .44], .024, .03, .006); }
  for (let i = 0; i < 5; i++) { P.fresh(b, vary(col, R, .1)); const x = (i - 2) * .072; beam(b, [x, .275, -l * .46], [x, .275, l * .46], .056, .014, .005); } for (const z of [-l * .36, 0, l * .3]) beam(b, [-.17, .255, z], [.17, .255, z], .03, .02, .005); P.wool(b, 0xb8322a); rope(b, [[-.17, .26, l * .47], [-.1, .16, l * .56], [0, .12, l * .6], [.1, .16, l * .56], [.17, .26, l * .47]], .012, { step: .05 });
}
// a pair of old wooden skis with their sticks, leaning against a wall behind them
export function skis(b, R, { col = 0xb07a48, h = 1.9 } = {}) { for (const s of [1, -1]) { P.planed(b, vary(col, R, .1)); const x = s * .07, p = t => [x + s * .02 * t, t * h, .34 - t * .3 + (t > .9 ? (t - .9) * 1.6 : 0)], w = t => .038 + .012 * Math.abs(t - .45) * 2 - (t > .94 ? (t - .94) * .5 : 0); skin(b, 1, 10, (u, v) => { const c = p(v); return [c[0] + lerp(-1, 1, u) * w(v), c[1], c[2] + .012]; }, { both: 0 }); skin(b, 1, 10, (u, v) => { const c = p(v); return [c[0] + lerp(1, -1, u) * w(v), c[1], c[2] - .004]; }); P.leather(b); bev(b, x - .045, h * .44, .2, x + .045, h * .48, .245, .006); P.steel(b); beam(b, [x - .05, h * .41, .232], [x + .05, h * .41, .232], .02, .03, .004); P.fresh(b, 0xc9a878); b.cyl([x + s * .2, 0, .36], [x + s * .16, 1.2, .05], .011, .009, 7); P.leather(b); hoop(b, x + s * .2, .1, .34, .06, .005, 12, 4); } }
// a pair of boots (or one): a shaft with a rim and a dark inside, laces, a sole
const LAST = [[.262, -.036, .046, .058, 0], [.19, -.036, .043, .055, 0], [.135, -.03, .043, .06, .35], [.1, -.008, .045, .068, .8], [.074, .045, .046, .052, 1.25], [.056, .095, .049, .044, 1.5], [.045, .135, .045, .034, 1.57], [.034, .168, .029, .02, 1.57], [.031, .176, .001, .001, 1.57]];
export function boots(b, R, { col = 0x5a3a26, one = 0, lite = 0 } = {}) { for (const s of one ? [0] : [1, -1]) put(b, s * .08 + (R() - .5) * .03, 0, (R() - .5) * .06, (R() - .5) * .3, () => {
  P.leather(b, vary(col, R, .1)); skin(b, lite ? 8 : 12, LAST.length - 1, (u, v) => { const [y, z, w, l, t] = LAST[Math.round(v * (LAST.length - 1))], a = u * TAU, q = sin(a) * l; return [cos(a) * w, Math.max(.018, y + q * sin(t)), z + q * cos(t)]; }, { round: 1 });
  P.leather(b, vary(blendDark(col), R, .1)); hoop(b, 0, .262, -.036, .052, .009, lite ? 9 : 14, lite ? 3 : 5); b.s(0x0c0a09, .95); disc(b, 0, .25, -.036, .046, lite ? 8 : 12); b.s(0x1c1714, .9);
  const o = [[0, -.1], [.036, -.085], [.04, -.03], [.036, .03], [.05, .09], [.044, .15], [0, .186]], q = [...o, ...o.slice(1, -1).map(([x, z]) => [-x, z]).reverse()]; for (let i = 0; i < q.length; i++) { const p = q[i], e = q[(i + 1) % q.length]; b.quad([e[0], 0, e[1]], [p[0], 0, p[1]], [p[0], .024, p[1]], [e[0], .024, e[1]]); b.tri([0, .024, .04], [e[0], .024, e[1]], [p[0], .024, p[1]]); }
  b.s(0xd9c9a8, .9); for (let i = 0; i < 5; i += lite ? 2 : 1) { const y = .115 + i * .03, z = [.052, .037, .027, .022, .021][i]; b.bar([-.024, y, z], [.024, y + .01, z - .001], .006); } }); }
const blendDark = c => F.blend(c, 0x000000, .3);

// ---- furniture
export function table(b, w, d, R, { h = .75, col = 0xa87c50 } = {}) { boards(b, [-w / 2, h, d / 2], [w, 0, 0], [0, 0, -d], .16, .035, R, { pen: () => P.planed(b, vary(col, R, .1)), ends: .008, gap: .003 }); P.planed(b, col); for (const x of [1, -1]) { for (const z of [1, -1]) beam(b, [x * (w / 2 - .14), 0, z * (d / 2 - .06)], [x * (w / 2 - .18), h - .035, z * (d / 2 - .1)], .06, .06, .008, { skip: 'z' }); bev(b, x * (w / 2 - .17) - .025, h - .12, -d / 2 + .06, x * (w / 2 - .17) + .025, h - .036, d / 2 - .06, .006); } bev(b, -w / 2 + .16, h - .11, -.03, w / 2 - .16, h - .036, .03, .006); }
export function stool(b, R, { h = .45, col = 0xa87c50 } = {}) { P.planed(b, vary(col, R, .1)); turned(b, [[.15, h - .035], [.165, h - .028], [.165, h - .006], [.15, h], [.001, h + .001]], 14); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .3; b.cyl([cos(a) * .17, 0, sin(a) * .17], [cos(a) * .09, h - .03, sin(a) * .09], .016, .02, 7); } }
// a bench out of one split trunk, with a back; l long
export function bench(b, l, R, { back = 1, white = 0 } = {}) {
  const n = 8, r = .19; P.larch(b, 0xc4a57a); skin(b, 4, 2, (u, v) => [lerp(-l / 2, l / 2, u), .46 + (noise(u * 5, v * 3, 2) - .5) * .012, lerp(r, -r, v)]); P.barked(b); skin(b, 6, n, (u, v) => { const a = -Math.PI * v; return [lerp(l / 2, -l / 2, u), .46 + sin(a) * r * .82, cos(a) * -r * -1 * (1 + .03 * sin(u * 23))]; }); P.endgrain(b); for (const s of [1, -1]) { const o = b.v([s * l / 2, .46, 0], [s, 0, 0]); for (let i = 0; i <= n; i++) { const a = -Math.PI * i / n; b.v([s * l / 2, .46 + sin(a) * r * .82, cos(a) * r], [s, 0, 0]); if (i) s > 0 ? b.I.push(o, o + i, o + i + 1) : b.I.push(o, o + i + 1, o + i); } }
  for (const s of [1, -1]) log(b, [s * l * .32, 0, -.2], [s * l * .32, .33, -.16], .11, R, { n: 9, m: 1, pen: P.barked, cut: P.endgrain }), log(b, [s * l * .32, 0, .13], [s * l * .32, .33, .1], .1, R, { n: 9, m: 1, pen: P.barked, cut: P.endgrain });
  if (back) { for (const s of [1, -1]) { P.larch(b); beam(b, [s * l * .36, .4, -.19], [s * l * .37, .95, -.29], .05, .07, .01); } P.larch(b, 0xb79a72); beam(b, [-l * .48, .8, -.24], [l * .48, .8, -.24], .035, .22, .014, { up: [0, 1, -.18] }); } if (white) { P.snowy(b); snow(b, [-l * .48, .46, .16], [l * .4, 0, 0], [0, 0, -.32], .09, R, { n: 9, m: 6, over: .01 }); }
}
// a bed with a blanket that hangs over its side; col: the blanket. l along z, head at -z
const F01 = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
export function bed(b, w, l, R, { col = 0xb8322a, wood = 0xa87c50, h = .34, head = .8, hump = 0 } = {}) {
  P.planed(b, wood); for (const [z, H] of [[-l / 2, head], [l / 2, h + .16]]) { for (const s of [1, -1]) bev(b, s * w / 2 - .035, 0, z - .035, s * w / 2 + .035, H, z + .035, .01, 'y'); for (let y = h * .4; y < H - .1; y += .15) { P.planed(b, vary(wood, R, .08)); bev(b, -w / 2 + .03, y, z - .014, w / 2 - .03, y + .14, z + .014, .005); } } for (const s of [1, -1]) bev(b, s * (w / 2 - .01) - .016, h * .35, -l / 2, s * (w / 2 - .01) + .016, h, l / 2, .006);
  b.s(0xf0e9da, .95); bev(b, -w / 2 + .03, h * .7, -l / 2 + .04, w / 2 - .03, h + .06, l / 2 - .04, .04, 'y');
  // a pillow with corners, pressed in where the head lies
  P.wool(b, 0xf6f1e6); const pq = (x, z) => .095 * (1 - x ** 4) ** .5 * (1 - z ** 4) ** .5 * (1 - .35 * hump * Math.max(0, 1 - (x * x * 3 + z * z)) + .12 * noise(x * 3, z * 3, 7));
  for (const s of [1, -1]) skin(b, 14, 8, (u, v) => { const x = (u * 2 - 1) * s, z = v * 2 - 1, c = 1 - .07 * (1 - Math.abs(x)) * Math.abs(z) - .07 * (1 - Math.abs(z)) * Math.abs(x); return [x * w * .38 * c, h + .105 + s * pq(x, z), -l / 2 + .22 - z * .15 * c]; });
  // the quilt: patches sewn together, each puffed up between its seams; it follows whoever lies below it (hump) and falls over the edges of the bed
  const s0 = R.int(0, 99), K = [col, 0xf0e6d2, vary(col, () => .9, .35), vary(col, () => .1, .3), 0xe3d3b4], a0 = w / 2 - .02, r = .055, side = .2, S = a0 + r * 1.5708 + side, z0 = -l / 2 + .4, z1 = l / 2 - .05, nx = 8, nz = 6, q = 4;
  const at = (u, v) => {
    const s = lerp(-S, S, u), t = Math.abs(s), g = Math.sign(s), a = (t - a0) / r, x = t < a0 ? t : a < 1.5708 ? a0 + r * sin(a) : a0 + r, y = t < a0 ? 0 : a < 1.5708 ? r * cos(a) - r : -r - (t - a0 - r * 1.5708), z = lerp(z1, z0, v);
    const fu = Math.abs(u * nx % 1 - .5) * 2, fv = Math.abs(v * nz % 1 - .5) * 2, puff = .016 * (1 - fu ** 6) * (1 - fv ** 6), f = noise(x * g * 5 + s0, z * 5, 1) - .5, fold = t > a0 ? .014 * sin(z * 23 + g + f * 5) * Math.min(1, (t - a0) / .12) : 0, flat = 1 - F01((t - a0 * .5) / (a0 * .5));
    return [g * (x + fold + (t > a0 ? puff : 0)), h + .078 + y + puff + f * .022 * flat + hump * .23 * Math.max(0, 1 - (s / .34) ** 2) ** 2 * F01((v + .1) * 1.5), z];
  };
  skin(b, nx * q, nz * q, at, { pen: (u, v) => { const i = u * nx | 0, j = v * nz | 0; P.wool(b, j === nz - 1 ? 0xf6f1e6 : K[(i * 7 + j * 3 + (i * j) % 3 + s0) % 5]); } });
}
// an iron stove on legs with a glowing door, its pipe goes up to top
export function stove(b, top, { fire = 1 } = {}) {
  P.iron(b, 0x2b2c2e); for (const x of [1, -1]) for (const z of [1, -1]) b.cyl([x * .24, 0, z * .2], [x * .22, .16, z * .18], .022, .034, 7); bev(b, -.29, .16, -.25, .29, .78, .25, .03); bev(b, -.33, .78, -.29, .33, .82, .29, .012); bev(b, -.3, .16, -.27, .3, .2, .27, .01); b.cyl([0, .82, -.12], [0, top, -.12], .062, .062, 12, 0); for (const y of [.95, 1.5]) hoop(b, 0, y, -.12, .064, .008, 14, 5);
  bev(b, -.16, .3, .25, .16, .58, .27, .01, 'z'); if (fire) { P.glow(b, 0xff7a24, .7); for (let i = 0; i < 4; i++) quad(b, -.12, .335 + i * .055, .12, .355 + i * .055, .2715); } P.brass(b); b.cyl([.13, .44, .272], [.13, .44, .31], .008, .014, 7); P.iron(b, 0x1d1e20); hoop(b, .12, .825, .06, .09, .006, 16, 4); P.enamel(b, 0x2f62a3); turned(b, [[.09, .826], [.11, .84], [.11, .9], [.07, .945], [.02, .955], [.018, .975], [.001, .98]], 14, .12, .06); tube(b, [[.21, .88, .06], [.26, .91, .06], [.275, .945, .06]], .016, 7, 0);
}
export const mug = (b, x, y, z, col = 0xb8322a) => { P.enamel(b, col); turned(b, [[.036, y], [.04, y + .008], [.04, y + .085], [.036, y + .085], [.035, y + .06]], 12, x, z); hoop(b, x + .045, y + .045, z, .024, .005, 10, 5, 0, -1.7, 1.7); b.s(0x2a1408, .1); disc(b, x, y + .066, z, .035, 10); };
// a shelf with jars, books and a loaf: w wide, against the wall behind it
export function shelf(b, w, R, { col = 0xa87c50 } = {}) { P.planed(b, col); bev(b, -w / 2, -.03, 0, w / 2, 0, .22, .006); for (const s of [1, -1]) { beam(b, [s * w * .38, -.03, .02], [s * w * .38, -.03, .18], .025, .03, .005); beam(b, [s * w * .38, -.2, .015], [s * w * .38, -.035, .17], .025, .025, .005); } for (let x = -w / 2 + .05; x < w / 2 - .06;) { const k = R(); if (k < .5) { const c = [0xb8322a, 0xd89a2a, 0x5c7a3a, 0x6a3050][R.int(0, 3)]; b.s(vary(c, R, .1), .12); turned(b, [[.035, 0], [.04, .01], [.04, .1], [.03, .12]], 10, x, .11); P.cloth(b, [0xf0e8d8, 0xc23a34][R.int(0, 1)]); turned(b, [[.045, .115], [.042, .13], [.001, .135]], 10, x, .11); x += .1; } else { const h = .15 + R() * .08, t = .025 + R() * .02; b.s(vary([0x7a2a22, 0x2f4a6a, 0x3f6a4a, 0xb08a3a][R.int(0, 3)], R, .15), .7); bev(b, x - t / 2, 0, .04, x + t / 2, h, .19, .004); b.s(0xeae0c8, .9); bev(b, x - t / 2 + .004, .004, .05, x + t / 2 - .004, h + .001, .185, .001); x += t + .004; } } }
// a round rug of plaited rings
export function rug(b, r, cols, R) {
  // two rows make one plait: they lean towards each other, and it is highest where they meet. One strand in three has the colour of the next band
  const m = Math.max(3, Math.round(r / .033 / cols.length / 2)) * cols.length * 2, n = Math.round(TAU * r / .075 / 3) * 3, band = v => Math.min(cols.length - 1, v * cols.length | 0);
  skin(b, n, m, (u, v) => { const j = Math.round(v * m), a = (u + (j & 1) * .5 / n) * TAU, q = r * Math.max(.004, v); return [cos(a) * q, j === m ? 0 : .008 + (j & 1) * .009, sin(a) * q]; },
    { round: 1, pen: (u, v, i) => P.wool(b, vary(F.blend(cols[band(v)], cols[Math.min(cols.length - 1, band(v) + 1)], i % 3 ? 0 : .3), R, .1)) });
}
// a small coat on a hook: its collar at y = 0, k: size
export function coat(b, R, col, k = 1) {
  const g = R() * 9, f = (y, a) => 1 + .16 * -y * sin(a * 3 + g) + .1 * -y * sin(a * 7 + 1); skin(b, 20, 9, (u, v) => { const a = -u * TAU, y = -.62 * (1 - v), w = lerp(.2, .06, v ** 1.6) + (v > .72 && v < .95 ? .035 : 0), q = f(y, a); return [cos(a) * w * q * k, y * k, (.05 + sin(a) * w * .42 * q) * k]; }, { round: 1, pen: (u, v, i, j) => P.wool(b, j === 0 ? vary(col, () => .1, .3) : vary(col, R, .05)) });
  for (const s of [1, -1]) { P.wool(b, vary(col, R, .05)); tube(b, [[s * .07 * k, -.08 * k, .05 * k], [s * .15 * k, -.17 * k, .06 * k], [s * .19 * k, -.32 * k, .07 * k], [s * .18 * k, -.42 * k, .075 * k]], t => lerp(.05, .042, t) * k, 8); P.wool(b, 0xf0e6d2); hoop(b, s * .18 * k, -.42 * k, .075 * k, .036 * k, .012 * k, 9, 5); } b.s(0xe9dcc0, .5); for (let i = 0; i < 3; i++) ball(b, [0, (-.2 - i * .1) * k, (.05 + .062 + i * .008) * k], .012 * k, 7, 5);
}

// ---- outside
// a post with a small roof for signs: the boards themselves carry writing (valdorne_signs.js)
export function signpost(b, h, R, { white = 0 } = {}) { P.larch(b, 0x9a8468); bev(b, -.055, -.3, -.055, .055, h, .055, .012, 'y'); P.shake(b); for (const s of [1, -1]) beam(b, [0, h + .1, 0], [s * .17, h - .02, 0], .3, .022, .006, { up: [s * .5, 1, 0] }); if (white) { P.snowy(b); snow(b, [-.17, h + .02, .15], [.34, 0, 0], [0, 0, -.3], .13, R, { n: 8, m: 6, over: .01 }); } }
// a post of rough stones heaped up by everybody who came by
export function cairn(b, h, r, R) { for (let y = 0, k = 0; y < h;) { const t = y / h, q = r * (1 - t) ** .8 + .06, s = Math.max(.07, .2 * (1 - t * .6)), n = Math.max(1, Math.round(q * 5 / s * .32)); for (let i = 0; i < n; i++) { const a = i / n * TAU + k; P.granite(b, vary(0x98948a, R, .15)); stone(b, [cos(a) * q * .62 * (n > 1), y + s * .45, sin(a) * q * .62 * (n > 1)], [s * (.8 + R() * .5), s * .5, s * (.8 + R() * .4)], R, { n: 7, m: 4, cuts: 7 }); } y += s * .78; k += 1.1; } }
// a post and rail with a steel rope through its eyes: pts [x, y, z] on the ground
export function cable(b, pts, R, { h = 1.05 } = {}) { pts.forEach(p => { P.iron(b, 0x4a4f54); b.cyl([p[0], p[1] - .2, p[2]], [p[0], p[1] + h, p[2]], .024, .022, 8); ball(b, [p[0], p[1] + h + .01, p[2]], .034, 8, 6); bev(b, p[0] - .07, p[1], p[2] - .07, p[0] + .07, p[1] + .014, p[2] + .07, .004, 'y'); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) bolt(b, [p[0] + x * .05, p[1] + .014, p[2] + z * .05], [0, 1, 0], .01); }); for (let i = 0; i < pts.length - 1; i++) for (const y of [h - .06, h * .52]) { P.steel(b, 0x9aa0a4); tube(b, sag(add(pts[i], [0, y, 0]), add(pts[i + 1], [0, y, 0]), .035, 5), .009, 5, 0); } }
// a flag on a line: w long, h high, in stripes of colours from top to bottom, blowing to +x from the mast at x = 0
// star: colour of a star in the middle of it
export function flag(b, w, h, cols, { wave = .16, star = 0 } = {}) {
  const n = 16, at = (u, y, z = 0) => [u * w * (1 - .04 * sin(u * 4)), y * h - u * u * h * .18, wave * u ** .7 * sin(u * 8.5 + y * .9) + z];
  cols.forEach((c, j) => { P.cloth(b, c); skin(b, n, 3, (u, v) => at(u, 1 - (j + 1 - v) / cols.length), { both: 1 }); });
  if (star) for (const s of [1, -1]) { P.cloth(b, star); const p = Array.from({ length: 10 }, (_, i) => { const a = TAU / 4 + i * TAU / 10, r = (i & 1 ? .13 : .31) * h; return at(.42 + cos(a) * r / w, .5 + sin(a) * r / h, s * .012); }), c = at(.42, .5, s * .012); for (let i = 0; i < 10; i++) { const q = p[i], e = p[(i + 1) % 10]; s > 0 ? b.tri(c, q, e) : b.tri(c, e, q); } }
}

// An open umbrella that hangs by its tip (0, 0, 0) or, with up, stands above the hand that holds it at (0, 0, 0). cols: colours of its eight gores in turn, lit: a small light under it
export function umbrella(b, cols, { r = .56, lit = 0, up = 0 } = {}) {
  const y0 = up ? .86 : 0, dome = v => y0 - .06 - r * .66 * v ** 1.9;
  const at = (k, f, v) => {
    const a = (k + f) / 8 * TAU, q = r * v * (1 - .085 * sin(f * Math.PI) * v);
    return [cos(a) * q, dome(v) - .018 * sin(f * Math.PI) * v, sin(a) * q];
  };
  for (let k = 0; k < 8; k++) {
    P.canvas(b, cols[k % cols.length]);
    skin(b, 3, 4, (u, v) => at(k, u, 1 - v));
    P.steel(b, 0x9a9ea2);
    b.bar(at(k, 0, .04), at(k, 0, 1.02), .007);
    b.bar([0, y0 - .42, 0], at(k, 0, .5), .006);
  }
  P.planed(b, 0x6a4428);
  b.cyl([0, y0 - .8, 0], [0, y0 + .05, 0], .011, .011, 6);
  tube(b, Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return [.055 - cos(a) * .055, y0 - .8 - sin(a) * .055, 0]; }), .013, 6);
  P.brass(b);
  b.cyl([0, y0 - .02, 0], [0, y0 + .07, 0], .014, .006, 7);
  if (lit) { P.jar(b, 0xfff0d0); ball(b, [.03, y0 - .3, 0], .045, 9, 7); }
}
// the same put away: the cloth wound round the shaft, standing on its tip
export function furled(b, col, R) {
  P.canvas(b, col);
  skin(b, 16, 5, (u, v) => { const a = -u * TAU, q = [.008, .03, .036, .036, .03, .014][Math.round(v * 5)] * (1 + .22 * cos(a * 8 + v * 5)); return [cos(a) * q, .08 + v * .56, sin(a) * q]; }, { round: 1 });
  P.planed(b, vary(0x6a4428, R, .2));
  b.cyl([0, 0, 0], [0, .82, 0], .011, .011, 6);
  tube(b, Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI; return [.05 - cos(a) * .05, .82 + sin(a) * .05, 0]; }), .013, 6);
}
