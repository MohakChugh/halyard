// The eight animals of the carousel on the island, carved from lime wood and painted: ibex, cow, bear, hare, fox, goose, trout and snail, each with a saddle.
// The brass pole goes through the origin, y = 0 is where the feet would be, +z is forwards. g: how fine (1 beside it, 2.6 further away).
import { blob, su, egg, limb } from './valdorne_blob.js';
import { TAU, ball, tube, turned, hoop, sin, cos, hypot, lerp, smooth } from './valdorne_shapes.js';
import { rng } from '../../core/util.js';
import { noise, skin, beam, curve } from './valdorne_fine.js';
import { beast, bell } from './valdorne_animals.js';
import * as P from './valdorne_pens.js';
const { abs, max, min, round, PI } = Math, GOLD = 0xe0ab45;
// old lacquer: shines where it is whole; the chisel's strokes show through it
const lack = (b, c, r = .3) => b.s(c, r, 0, P.M.paint);
const dim = (c, k) => [16, 8, 0].reduce((s, i) => s | min(255, round((c >> i & 255) * k)) << i, 0);
// a carved and painted body: f its shape (from far away a little fatter, so that nothing thin gets lost), col(x, y, z) its colour. Hollows are darker, as if somebody had rubbed oil into them
function carve(b, f, lo, hi, cell, g, col) {
  const fat = g < 1.6 ? .004 : .017, F = (x, y, z) => f(x, y, z) - fat + (g < 1.6 ? .0035 * sin(z * 95 + 9 * noise(x * 6, y * 6, z * 6)) * sin(y * 71 + 6 * noise(z * 5, x * 5, y * 5)) : 0);
  blob(b, F, lo, hi, cell * g, { pen: (x, y, z, nx, ny, nz) => {
    const e = .035, in3 = f(x + nx * e, y + ny * e, z + nz * e) / e, c = col(x, y, z, nx, ny, nz);
    lack(b, dim(c, (.66 + .34 * min(1, max(0, in3))) * (.93 + .14 * noise(x * 9, y * 9, z * 9))), .26 + .2 * noise(x * 5, y * 5, z * 5));
  } });
}
// from outside to the skin of f, square to the axis through (0, y, z), at angle a (0 is up); from: how far out to begin, nearer than whatever else sticks out there
const reach = (f, y, z, a, from = .48) => { const s = sin(a), c = cos(a); let r = from; for (let i = 0; i < 70; i++) { const d = f(s * r, y + c * r, z); if (d < .0015) break; r -= max(d * .8, .003); } return r; };
// a ring round a neck: its middle (0, y, z), tilted back by t
const collar = (f, y, z, t, o, n) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * TAU, s = sin(a), c = cos(a), Y = c * cos(t), Z = -c * sin(t); let r = .4; for (let k = 0; k < 60; k++) { const d = f(s * r, y + Y * r, z + Z * r); if (d < .0015) break; r -= max(d * .8, .003); } r += o; return [s * r, y + Y * r, z + Z * r]; });
// a cloth with a border and tassels, a leather saddle on it with brass nails, straps and stirrups. y: the axis of the body, z: the middle of the saddle, l: half as long, A: how far down it hangs
function saddle(b, f, { y, z = -.12, l = .24, A = 1.35, cols = [0xb8322a, 0xf0d9a0], hide = 0x6b3a20, g = 1, straps = 1, from }) {
  const n = g < 1.6 ? 16 : 8, m = g < 1.6 ? 8 : 3, at = (a, w, o) => { const r = reach(f, y, w, a, from) + o + (g < 1.6 ? .004 : .024); return [sin(a) * r, y + cos(a) * r, w]; };
  skin(b, n, m, (u, v) => at(lerp(-A, A, u), z + lerp(l, -l, v), .010), { pen: (u, v, i, j) => {
    const edge = i < 2 || i > n - 3 || j < 1 || j > m - 2; if (g > 1.6 ? edge : i === 1 || i === n - 2 || (j === 1 || j === m - 2) && i > 0 && i < n - 1) b.s(GOLD, .4, .8); else b.s(!edge && (i + j) % 4 === 0 ? cols[1] : cols[0], .8);
  } });
  // the seat: high in front and behind, narrow in the middle
  const S = v => .035 + .085 * smooth(.35, 0, v) + .11 * smooth(.62, 1, v), W = v => .62 + .28 * v; const k = g < 1.6 ? 10 : 4;
  P.leather(b, hide); skin(b, k, k, (u, v) => { const a = (u * 2 - 1) * W(v), e = (1 - abs(u * 2 - 1) ** 3) * (1 - abs(v * 2 - 1) ** 7); return at(a, z + lerp(l * .82, -l * .86, v), .012 + S(v) * e); });
  if (g > 1.6) return;
  for (let i = 0; i < 16; i++) { const t = i / 16 * TAU, v = .5 + .47 * sin(t), u = cos(t); P.brass(b, GOLD); ball(b, at(u * W(v) * .97, z + lerp(l * .82, -l * .86, v), .017), .008, 5, 3); }
  // tassels along the lower edges
  for (const e of [1, -1]) for (let i = 0; i < 5; i++) { const p = at(e * A, z + lerp(l * .9, -l * .9, i / 4), .016); b.s(GOLD, .5, .6); turned(b, [[.004, -.076], [.019, -.075], [.011, -.018], [.004, 0]].map(([r, h]) => [r, p[1] + h]), 5, p[0], p[2]); }
  if (straps) for (const e of [1, -1]) {
    const p = at(e * .8, z + .05, .03), q = [p[0] + e * .03, p[1] - .40, p[2] + .02]; P.leather(b, dim(hide, .8)); beam(b, p, q, .028, .006, .002, { up: [e, 0, 0] });
    P.brass(b, GOLD); tube(b, Array.from({ length: 11 }, (_, i) => { const a = lerp(-2.45, 2.45, i / 10); return [q[0], q[1] - .055 + cos(a) * .06, q[2] + sin(a) * .06]; }), .008, 5); beam(b, [q[0], q[1] - .102, q[2] - .046], [q[0], q[1] - .102, q[2] + .046], .06, .010, .003);
  }
}
// reins from the mouth back to the saddle, a strap over the nose and one behind the ears
function reins(b, mouth, w, hand, col = 0x7a2a20) {
  for (const e of [1, -1]) { P.leather(b, col); tube(b, curve([[e * w, mouth[1], mouth[2]], [e * (w + .07), lerp(mouth[1], hand[1], .5) - .10, lerp(mouth[2], hand[2], .5)], [e * .10, hand[1] + .01, hand[2] + .06], [0, hand[1] + .03, hand[2]]], 6), .0085, 6); P.brass(b, GOLD); hoop(b, e * (w + .008), mouth[1], mouth[2], .024, .005, 12, 5, PI / 2); }
}
const hoof = (b, l) => { for (const [x, y, z, s] of l) for (const e of [1, -1]) { lack(b, 0x2a211c, .25); turned(b, [[.001, y - .058], [.050, y - .056], [.052, y - .04], [.040, y + .02], [.001, y + .025]].map(([r, h]) => [r * s, h]), 10, e * x, z); } };
const eye = (b, x, y, z, r, col = 0x5a3a1c) => { for (const e of [1, -1]) { b.s(col, .05); ball(b, [e * x, y, z], r, 10, 7); b.s(0x0c0a08, .04); ball(b, [e * (x + r * .42), y, z + r * .25], r * .7, 8, 6); b.s(0xffffff, .1); ball(b, [e * (x + r * .95), y + r * .38, z + r * .42], r * .16, 5, 4); } };
// roses painted on the wood, as farmers paint their cupboards: petals, a yellow eye, two leaves
function rose(b, f, y, z, a, r, col) {
  const at = (u, v, o) => { const w = z + v, q = reach(f, y, w, a + u) + o; return [sin(a + u) * q, y + cos(a + u) * q, w]; }, R0 = reach(f, y, z, a);
  const dot = (u, v, k, o) => skin(b, 7, 1, (s, t) => at((u + cos(s * TAU) * k * t) / R0, v + sin(s * TAU) * k * t, o));
  lack(b, 0x3f7a3a); for (const s of [1, -1]) dot(s * r * 1.05, -s * r * .55, r * .42, .003); lack(b, col); for (let i = 0; i < 6; i++) dot(cos(i / 6 * TAU) * r * .56, sin(i / 6 * TAU) * r * .56, r * .40, .0045); lack(b, dim(col, .6)); dot(0, 0, r * .36, .006); lack(b, 0xf2c94a); dot(0, 0, r * .2, .0075);
}

const RIDER = {
  // leaps, with golden horns
  ibex: g => {
    const f = beast([['o', 0, 1.02, -.05, .20, .23, .48], ['o', 0, 1.05, .3, .19, .24, .22], ['o', .07, 1.02, -.42, .15, .2, .2], ['l', [0, 1.12, .4], [0, 1.47, .62], .145, .10], ['o', 0, 1.55, .69, .088, .1, .13], ['l', [0, 1.52, .76], [0, 1.43, .95], .072, .052], ['l', [.07, 1.6, .6], [.2, 1.63, .53], .032, .012, .03],
      ['l', [.11, .92, .38], [.13, .7, .72], .09, .056], ['l', [.13, .7, .72], [.13, .47, .61], .052, .034], ['l', [.12, .96, -.42], [.15, .68, -.68], .14, .075], ['l', [.15, .68, -.68], [.15, .43, -.94], .058, .036], ['l', [0, 1.38, .88], [0, 1.24, .84], .032, .008], ['l', [0, 1.14, -.58], [0, 1.25, -.7], .045, .02]], .06);
    return [f, [-.3, .38, -1.02], [.3, 1.75, 1.05], b => {
      carve(b, f, [-.3, .38, -1.02], [.3, 1.75, 1.05], .031, g, (x, y, z) => y < .62 ? 0x5a3f2c : z > .78 && y > 1.3 ? 0xd9bb8e : y < .86 && abs(z) < .5 ? 0xe8d6b2 : y > 1.38 && z < .62 && abs(x) < .05 ? 0x6b4a30 : 0xa8794e);
      if (g < 1.6) { hoof(b, [[.13, .46, .6, 1], [.15, .41, -.96, 1]]); eye(b, .078, 1.575, .74, .02); lack(b, 0x2a1c14); ball(b, [0, 1.45, .985], [.034, .022, .02], 9, 6); }
      b.s(GOLD, .24, 1); for (const e of [1, -1]) tube(b, curve([[.05, 1.63, .65], [.09, 1.86, .62], [.135, 2.02, .44], [.17, 2.02, .22], [.19, 1.9, .06]].map(p => [p[0] * e, p[1], p[2]]), g < 1.6 ? 10 : 2), t => lerp(.047, .011, t) * (1 + (g < 1.6 ? .13 * sin(t * 88) : 0)), g < 1.6 ? 10 : 5);
      saddle(b, f, { y: 1.0, cols: [0x1f5f8a, 0xf0d9a0], g }); if (g < 1.6) { reins(b, [0, 1.46, .9], .055, [0, 1.36, .12]); for (const e of [1, -1]) { rose(b, f, 1.0, .34, e * 1.5, .06, 0xc8322a); rose(b, f, 1.0, -.48, e * 1.25, .05, 0xe8e2d0); } }
    }, 1.27];
  },
  // trots, with flowers on her head
  cow: g => {
    const f = beast([['o', 0, 1.0, -.06, .27, .29, .56], ['o', .1, 1.08, -.46, .16, .18, .2], ['o', 0, 1.02, .36, .22, .27, .24], ['l', [0, 1.14, .46], [0, 1.34, .76], .185, .135], ['o', 0, 1.42, .88, .125, .145, .16], ['l', [0, 1.38, .96], [0, 1.27, 1.13], .1, .092], ['l', [.1, 1.47, .82], [.29, 1.44, .77], .05, .028, .04],
      ['l', [.15, .84, .38], [.17, .52, .56], .1, .062], ['l', [.17, .52, .56], [.17, .26, .4], .055, .042], ['l', [.16, .92, -.46], [.18, .52, -.5], .15, .072], ['l', [.18, .52, -.5], [.18, .2, -.72], .058, .042], ['o', 0, .72, -.3, .13, .09, .14], ['l', [0, 1.2, -.6], [0, .86, -.76], .04, .018], ['o', 0, .8, -.77, .04, .07, .04]], .06);
    const spot = (x, y, z) => noise(x * 2.1 + 3, y * 2.3, z * 2.2 + 7) > .53;
    return [f, [-.36, .14, -.86], [.36, 1.62, 1.26], b => {
      carve(b, f, [-.36, .14, -.86], [.36, 1.62, 1.26], .035, g, (x, y, z) => z > 1.05 ? 0xe5b3a2 : z > .8 && abs(x) < .05 ? 0xf7f0e2 : y < .3 ? 0x4a372b : y < .76 && z < -.12 && z > -.48 && abs(x) < .15 ? 0xe8b8a8 : spot(x, y, z) || z > .84 && abs(x) > .05 ? 0x9a5a34 : 0xf7f0e2);
      if (g < 1.6) { hoof(b, [[.17, .24, .38, 1.15], [.18, .18, -.74, 1.15]]); eye(b, .115, 1.46, .95, .024); lack(b, 0x7a4438); for (const e of [1, -1]) ball(b, [e * .042, 1.29, 1.215], [.016, .02, .01], 7, 5); bell(b, 1.2, .62, .2, 1.1, 0x9a2a20); }
      b.s(0xece2c8, .3); for (const e of [1, -1]) tube(b, curve([[e * .09, 1.55, .84], [e * .19, 1.6, .84], [e * .24, 1.72, .88]], g < 1.6 ? 5 : 1), t => lerp(.03, .009, t), g < 1.6 ? 8 : 4);
      const R = rng(12); for (let i = 0; i < (g < 1.6 ? 15 : 5); i++) { const a = i / (g < 1.6 ? 15 : 5) * PI, r = .125, p = [cos(a) * r, 1.52 + sin(a) * .065, .84 - .03 * sin(a)]; lack(b, [0xd8402e, 0xf5c838, 0xf4efe6, 0x5a7ad0, 0xe67aa0][i % 5]); for (let k = 0; k < (g < 1.6 ? 5 : 1); k++) { const c = k / 5 * TAU + R(); ball(b, g < 1.6 ? [p[0] + cos(c) * .02, p[1] + .012, p[2] + sin(c) * .02] : p, g < 1.6 ? .0165 : .035, 6, 4); } if (g < 1.6) { lack(b, 0xf2c030); ball(b, [p[0], p[1] + .022, p[2]], .011, 5, 4); lack(b, 0x3d7a3a); ball(b, [p[0], p[1] - .012, p[2] + .02], [.03, .01, .016], 6, 4); } }
      saddle(b, f, { y: 1.0, A: 1.2, cols: [0xb8322a, 0xf5ead0], g }); if (g < 1.6) { reins(b, [0, 1.3, 1.1], .1, [0, 1.38, .13]); for (const e of [1, -1]) rose(b, f, 1.0, -.5, e * 1.35, .06, 0x2f6ea6); }
    }, 1.33];
  },
  // walks as if there were honey round the next corner
  bear: g => {
    const f = beast([['o', 0, .92, -.06, .31, .33, .54], ['o', 0, .98, .34, .27, .3, .26], ['o', .1, .9, -.42, .2, .26, .24], ['l', [0, 1.06, .5], [0, 1.22, .7], .22, .18], ['o', 0, 1.27, .8, .19, .185, .19], ['l', [0, 1.23, .92], [0, 1.18, 1.09], .1, .068], ['o', .14, 1.44, .74, .062, .07, .035, .03],
      ['l', [.19, .8, .4], [.2, .42, .62], .15, .1], ['l', [.2, .42, .62], [.2, .12, .56], .1, .085], ['o', .2, .08, .62, .09, .075, .13], ['l', [.19, .8, -.42], [.21, .4, -.36], .19, .11], ['l', [.21, .4, -.36], [.21, .12, -.58], .1, .085], ['o', .21, .08, -.52, .09, .075, .13], ['o', 0, .98, -.62, .06, .06, .06]], .08);
    return [f, [-.42, -.02, -.8], [.42, 1.56, 1.2], b => {
      carve(b, f, [-.42, -.02, -.8], [.42, 1.56, 1.2], .038, g, (x, y, z) => z > .96 ? 0xd9b482 : y < .2 ? 0x4b2c18 : z > .5 && y > .78 && y < 1.0 && abs(x) < .16 ? 0xe9c88e : y > 1.4 && z > .75 ? 0xcf9a68 : 0x8a5530);
      if (g < 1.6) { eye(b, .085, 1.33, .955, .02, 0x2a1a10); lack(b, 0x17110e, .15); ball(b, [0, 1.205, 1.155], [.045, .032, .03], 10, 7); for (const e of [1, -1]) for (const [Y, Z] of [[.05, .73], [.05, -.41]]) for (let i = -1; i < 3; i++) { lack(b, 0xe9dcc0); ball(b, [e * (.18 + i * .035), Y, Z], [.012, .012, .026], 6, 4); } }
      // a ribbon with a bow
      lack(b, 0x2f6ea6); const K = collar(f, 1.14, .6, .75, .006, g < 1.6 ? 26 : 8), k = K[g < 1.6 ? 13 : 4]; tube(b, K, g < 1.6 ? .022 : .03, g < 1.6 ? 6 : 4, 0); if (g < 1.6) { ball(b, [0, k[1], k[2] + .02], [.03, .028, .024], 8, 6); for (const e of [1, -1]) { ball(b, [e * .085, k[1] + .02, k[2] + .025], [.075, .046, .022], 10, 7); beam(b, [e * .02, k[1], k[2] + .02], [e * .085, k[1] - .17, k[2] + .01], .045, .008, .003, { up: [0, 0, 1] }); } }
      saddle(b, f, { y: .92, A: 1.15, cols: [0x2f7a55, 0xf2e2b8], g }); if (g < 1.6) for (const e of [1, -1]) rose(b, f, .92, -.5, e * 1.3, .065, 0xf0d9a0);
    }, 1.30];
  },
  // in the middle of the longest leap of its life
  hare: g => {
    const f = beast([['o', 0, 1.0, -.06, .2, .22, .44], ['o', 0, 1.02, .28, .16, .2, .2], ['o', .07, 1.0, -.38, .15, .22, .22], ['l', [0, 1.1, .36], [0, 1.27, .52], .13, .11], ['o', 0, 1.34, .62, .105, .115, .15], ['o', .05, 1.29, .72, .06, .055, .06], ['l', [.045, 1.42, .55], [.1, 1.72, .22], .038, .034, .02], ['l', [.1, 1.72, .22], [.12, 1.8, .02], .034, .012, .03],
      ['l', [.09, .92, .34], [.1, .84, .72], .07, .05], ['l', [.1, .84, .72], [.1, .8, .98], .046, .044], ['l', [.12, .94, -.42], [.15, .62, -.42], .13, .075], ['l', [.15, .62, -.42], [.15, .66, -.88], .056, .042], ['l', [.15, .66, -.86], [.15, .5, -1.06], .046, .036], ['o', 0, 1.13, -.66, .075, .08, .075]], .055);
    return [f, [-.3, .42, -1.12], [.3, 1.84, 1.06], b => {
      carve(b, f, [-.3, .42, -1.12], [.3, 1.84, 1.06], .03, g, (x, y, z) => z < -.6 && y > 1.03 && abs(x) < .08 ? 0xfbf6ea : y > 1.42 && z < .5 && x * x > .003 && noise(x * 3, y * 3, z * 3) > .62 ? 0xe9b9a4 : y < .92 && abs(z) < .3 || z > .72 && y > 1.2 && y < 1.32 ? 0xf5ead2 : y > 1.68 ? 0x4a3524 : 0xc79a62);
      if (g < 1.6) { eye(b, .092, 1.385, .67, .024); lack(b, 0xd98a80); ball(b, [0, 1.335, .775], [.018, .014, .012], 7, 5); lack(b, 0xf7f0e0); b.box(-.014, 1.235, .755, .014, 1.268, .765); }
      saddle(b, f, { y: 1.0, A: 1.3, cols: [0xe0a02c, 0x8a2f24], g }); if (g < 1.6) { reins(b, [0, 1.28, .72], .07, [0, 1.35, .12], 0x2f5a3a); for (const e of [1, -1]) rose(b, f, 1.0, -.42, e * 1.5, .055, 0xd8607a); }
    }, 1.24];
  },
  // runs, the tail straight out behind
  fox: g => {
    const f = beast([['o', 0, .98, -.04, .175, .2, .46], ['o', 0, 1.0, .3, .16, .2, .2], ['l', [0, 1.06, .4], [0, 1.24, .6], .125, .1], ['o', 0, 1.3, .7, .115, .105, .13], ['l', [0, 1.27, .78], [0, 1.22, .99], .062, .03], ['l', [.075, 1.36, .66], [.11, 1.53, .62], .045, .008, .025],
      ['l', [.09, .9, .34], [.11, .7, .66], .075, .046], ['l', [.11, .7, .66], [.11, .56, .88], .042, .036], ['l', [.1, .94, -.4], [.13, .66, -.6], .115, .06], ['l', [.13, .66, -.6], [.13, .54, -.9], .046, .036], ['l', [0, 1.06, -.48], [0, 1.14, -.72], .06, .1], ['l', [0, 1.14, -.72], [0, 1.2, -1.05], .105, .11], ['l', [0, 1.2, -1.05], [0, 1.28, -1.34], .1, .015]], .05);
    return [f, [-.26, .48, -1.4], [.26, 1.58, 1.05], b => {
      carve(b, f, [-.26, .48, -1.4], [.26, 1.58, 1.05], .03, g, (x, y, z) => z < -1.12 ? 0xf9f2e4 : y < .72 && abs(z) > .5 ? 0x2c211d : y > 1.42 ? 0x2c211d : z > .62 && y < 1.265 || z > .3 && z < .62 && y < 1.02 ? 0xf9f2e4 : 0xd0581f);
      if (g < 1.6) { eye(b, .078, 1.335, .785, .018, 0xc98a1c); lack(b, 0x14100e, .12); ball(b, [0, 1.235, 1.015], [.022, .018, .018], 8, 6); }
      saddle(b, f, { y: .98, A: 1.35, l: .22, cols: [0x4a3a7a, 0xf0d9a0], g }); if (g < 1.6) { reins(b, [0, 1.235, .9], .04, [0, 1.29, .1], 0x35284f); for (const e of [1, -1]) rose(b, f, .98, .3, e * 1.4, .05, 0xf4efe6); }
    }, 1.19];
  },
  // flies, with a scarf
  goose: g => {
    const f = beast([['o', 0, .98, -.04, .25, .23, .5], ['o', 0, 1.0, .28, .2, .22, .24], ['l', [0, 1.06, .4], [0, 1.3, .62], .125, .075], ['l', [0, 1.3, .62], [0, 1.5, .76], .075, .062], ['o', 0, 1.54, .82, .075, .075, .1], ['l', [0, 1.525, .9], [0, 1.5, 1.05], .042, .024], ['l', [0, 1.0, -.45], [0, 1.08, -.76], .15, .05],
      ['o', .42, 1.14, .02, .3, .045, .2], ['o', .82, 1.22, -.06, .26, .032, .15], ['l', [.09, .82, -.3], [.1, .74, -.62], .035, .026]], .06);
    return [f, [-1.12, .66, -.84], [1.12, 1.66, 1.1], b => {
      carve(b, f, [-1.12, .66, -.84], [1.12, 1.66, 1.1], .034, g, (x, y, z) => z > .9 && y > 1.4 || y < .82 && z < -.25 ? 0xea8a26 : abs(x) > .7 || z < -.6 ? 0x8a8f96 : 0xf8f5ec);
      if (g < 1.6) { eye(b, .062, 1.565, .865, .014, 0x1a1a22); // long feathers, one over the other
        for (const e of [1, -1]) for (let i = 0; i < 13; i++) { const t = i / 12, x = lerp(.3, 1.06, t), z = lerp(-.12, -.1, t), y = lerp(1.14, 1.24, t), l = lerp(.3, .36, sin(t * PI)), a = lerp(.05, .95, t ** 2); lack(b, i % 2 ? 0x767c84 : 0x9aa0a6); beam(b, [e * x, y + .004 * (i % 2), z], [e * (x + sin(a) * l), y + .02, z - cos(a) * l], .075, .012, .005); }
        for (const e of [1, -1]) { lack(b, 0xea8a26); for (let i = -1; i < 2; i++) beam(b, [e * .1, .74, -.6], [e * (.1 + i * .05), .72, -.74], .03, .012, .004); } }
      else { lack(b, 0x8a8f96); for (const e of [1, -1]) beam(b, [e * .2, 1.15, -.02], [e * 1.08, 1.24, -.14], .36, .05, .01); }
      // the scarf, its ends in the wind
      const kn = [0xc8322a, 0xf4ead0]; for (let i = 0; i < (g < 1.6 ? 12 : 4); i++) { const N = g < 1.6 ? 12 : 4; b.s(kn[i % 2], .92); tube(b, [i / N, (i + .5) / N, (i + 1) / N].map(t => { const a = t * TAU; return [sin(a) * .115, 1.25 + cos(a) * .045, .6 - cos(a) * .10]; }), .034, g < 1.6 ? 8 : 4, 0); }
      for (const [s, w] of g < 1.6 ? [[.03, .0], [-.03, .7]] : []) for (let i = 0; i < 9; i++) { b.s(kn[i % 2], .92); const p = t => [s + .05 * sin(t * 5 + w) + .1 * s * t, 1.3 + .12 * t + .05 * sin(t * 6 + w), .5 - .62 * t]; skin(b, 1, 2, (u, v) => { const q = p((i + v) / 9); return [q[0] + (u - .5) * .02, q[1] + (u - .5) * .1, q[2]]; }); }
      saddle(b, f, { y: .98, A: .95, cols: [0x2f6ea6, 0xf5ead0], g, straps: 0 });
    }, 1.22];
  },
  // jumps out of its brook
  trout: g => {
    const w = z => .16 * sin(z * 1.5 + .4), f = (x, y, z) => { y -= .98 + .34 * z * abs(z) * (z > 0 ? 1 : -.6); x -= w(z); const a = abs(x); let d = egg(a, y, z - .06, .15, .245, .74); d = su(d, limb(a, y, z, [0, .0, -.5], [0, .03, -.86], .11, .05), .08);
      d = su(d, egg(a, y, z + 1.0, .034, .25, .17), .05); d = su(d, egg(a, y - .25, z + .46, .032, .11, .15), .04); d = su(d, egg(a, y + .25, z + .34, .032, .1, .11), .03); return su(d, egg(a - .17, y + .12, z - .34, .1, .03, .07), .03); };
    return [f, [-.5, .5, -1.2], [.5, 1.62, .9], b => {
      carve(b, f, [-.5, .5, -1.2], [.5, 1.62, .9], .031, g, (x, y, z) => { const Y = y - .98 - .34 * z * abs(z) * (z > 0 ? 1 : -.6), k = noise(x * 13, Y * 13 + 4, z * 13); if (z < -.84 || abs(Y) > .235) return 0xc98a3a; if (z > .56) return Y > -.02 ? 0x5c6b34 : 0xe9d9a8; return Y > .02 ? (k > .66 ? 0x2f3a1e : 0x71823c) : Y > -.09 ? (k > .7 ? 0xc23a26 : 0xb9a44e) : 0xf0e3bd; });
      if (g < 1.6) {
        const at = (Y, z) => { const c = .98 + .34 * z * abs(z) * (z > 0 ? 1 : -.6), y = c + Y; let r = .4; for (let i = 0; i < 60; i++) { const d = f(w(z) + r, y, z); if (d < .002) break; r -= max(d * .7, .003); } return [r, y]; };
        // red dots in pale rings, gills, the eyes, a mouth that is surprised
        for (let i = 0; i < 9; i++) { const z = .38 - i * .11, Y = .02 + .05 * sin(i * 2.4); for (const e of [1, -1]) { const [r, y] = at(Y, z); lack(b, 0xf0dfae); ball(b, [w(z) + e * (r - .002), y, z], [.006, .03, .03], 9, 6); lack(b, 0xc8301e); ball(b, [w(z) + e * (r + .001), y, z], [.007, .018, .018], 8, 5); } }
        for (const e of [1, -1]) { const [r, y] = at(.06, .62); b.s(0xe8b437, .1, .6); ball(b, [w(.62) + e * (r - .006), y, .62], [.014, .036, .036], 11, 7); b.s(0x0c0a08, .05); ball(b, [w(.62) + e * (r + .004), y, .622], [.012, .021, .021], 9, 6); lack(b, 0x8a7a3a); tube(b, Array.from({ length: 9 }, (_, i) => { const a = lerp(-1.1, 1.2, i / 8), q = .5 - .07 * cos(a), h = .15 * sin(a), [R0, Y0] = at(h, q); return [w(q) + e * (R0 + .001), Y0, q]; }), .008, 5); }
        lack(b, 0xb06a4a); hoop(b, w(.8), .98 + .34 * .64 - .03, .80, .045, .014, 12, 6, 0);
      }
      const h = (x, y, z) => f(x, y, z); saddle(b, h, { y: .98, z: -.12, l: .2, A: 1.1, cols: [0xb8322a, 0xf0d9a0], g });
    }, 1.27];
  },
  // the slowest of them; it is never overtaken all the same
  snail: g => {
    const f = beast([['l', [0, .55, -.72], [0, .6, .42], .06, .15], ['l', [0, .6, .4], [0, 1.06, .74], .15, .1], ['o', 0, 1.14, .8, .1, .095, .12], ['o', .1, .5, -.1, .1, .05, .55]], .08);
    const C = [0, 1.02, -.12], house = (x, y, z) => { const Y = y - C[1], Z = z - C[2], r = hypot(Y, Z); return max(egg(x, Y, Z, .3 * (1 - .35 * min(1, r / .5)) + .06, .52, .52), -9); }, all = (x, y, z) => min(f(x, y, z), house(x, y, z));
    return [all, [-.36, .4, -.86], [.36, 1.6, 1.1], b => {
      carve(b, f, [-.3, .42, -.86], [.3, 1.52, 1.1], .032, g, (x, y, z) => y < .53 ? 0xe9cf9a : noise(x * 9, y * 9, z * 9) > .66 ? 0xb98a52 : 0xd0a468);
      // long eyes and short feelers
      for (const e of [1, -1]) {
        const k = g < 1.6 ? 7 : 4; lack(b, 0xdcb679); tube(b, curve([[e * .04, 1.17, .81], [e * .085, 1.33, .84], [e * .124, 1.47, .92]], k > 4 ? 4 : 1), t => lerp(.032, .017, t), k);
        tube(b, [[e * .045, 1.1, .88], [e * .08, 1.07, .96], [e * .11, 1.075, 1.03]], t => lerp(.022, .012, t), k, 1); b.s(0x1a120c, .06); ball(b, [e * .124, 1.482, .926], .027, k + 2, k - 1);
      }
      if (g < 1.6) { lack(b, 0x8a3a2c); tube(b, [[-.05, 1.09, .905], [-.02, 1.078, .918], [.02, 1.078, .918], [.05, 1.09, .905]], .006, 5); }
      // the house: a pipe that winds inwards, twice and a half round
      const T = 2.6, N = g < 1.6 ? 84 : 22, M = g < 1.6 ? 14 : 6, c0 = [0xc8452e, 0xf2e2b8, 0x2f6ea6, 0xf2e2b8];
      const mid = t => { const a = -1.9 + t * T * TAU, r = .33 * (1 - t) ** 1.15 + .015; return [cos(a) * r, sin(a) * r, .185 * (1 - t) ** .85 + .02]; };
      for (const e of [1, -1]) skin(b, M, N, (u, v) => { const [Z, Y, q] = mid(v), l = hypot(Z, Y) || 1, a = (e > 0 ? 1 - u : u) * PI, o = -cos(a), n = sin(a); return [e * n * (q * 1.25 + .05 * v), C[1] + Y + Y / l * o * q * (o > 0 ? 1 : .9), C[2] + Z + Z / l * o * q]; }, { pen: (u, v) => { const k = Math.floor(v * 40) % 4; lack(b, c0[k], .24); } });
      b.s(GOLD, .3, 1); for (const e of [1, -1]) ball(b, [e * .10, C[1], C[2]], [.07, .045, .045], 10, 7); 
      saddle(b, (x, y, z) => egg(x, y - C[1], z - C[2], .235, .535, .535), { y: 1.18, z: -.12, l: .2, A: .8, cols: [0x2f7a55, 0xf2e2b8], g, straps: 0, from: .8 });
    }, 1.60];
  }
};
export const RIDERS = Object.keys(RIDER);
// how high the seat of each of them is
export const SEAT = Object.fromEntries(RIDERS.map(k => [k, RIDER[k](1)[4]]));
export const rider = (b, k, g = 1) => RIDER[k](g)[3](b);
