// The balloon meadow: six balloons of the club stand in a half circle, one of them takes people up, another is still being filled and one can walk into it,
// a small organ plays with their flames, a wagon, picnics, lamps on ropes. Three more drift over the country all day.
import { lerp, smooth, clamp, lin, packRGB } from '../../core/util.js';
import { sin, cos, hypot, atan2 } from '../../core/exact.js';
import * as P from './valdorne_pens.js';
import { M } from '../prefabs.js';
import { Spot, steps } from './valdorne_kit.js';
import { AT, ROUND } from './valdorne_at.js';
import { TAU, skin, boards, bev, beam, rope, curve, vary, noise, tuft, flower } from './valdorne_fine.js';
import { hoop, tube, turned, disc, ball } from './valdorne_shapes.js';
import { put, table, bench, mug, sack, lantern, casement, plankdoor, signpost, bucket, leaves, churn } from './valdorne_parts.js';
import { numbers, silk, envelope, sew, shape, puff, sleeve, leaf, flames, PRINT } from './valdorne_silk.js';
import { fan, wheel, string, blanket, picnic } from './valdorne_basket.js';
import { cat, hare, dog, placed } from './valdorne_animals.js';
import { guide, notice } from './valdorne_guide.js';

// ---- the balloons: colour and print of every panel (strip g of 24, row r of 22 from below), what is sewn on to it, and what is solid besides its body
const dice = (g, r, k) => Math.floor(noise(g * 7.31 + .5, r * 5.17 + .5, k + .5) * 9973), QUILT = [0x1d6a70, 0xdb9f2e, 0xb23a28, 0xf0e2c0, 0x3d6a38, 0x6d3a60, 0x7fb0cc, 0xdf7454, 0x2b3a68, 0xd88a96, 0x8c8b3a, 0x9a84b8];
const BOW = [0xd4252a, 0xf07a1c, 0xf6c81e, 0x8fc42e, 0x1f9a57, 0x1fa3b4, 0x2a56b8, 0x7a35a0];
const DESIGN = {
  quilt: { col: (g, r) => r > 19 ? 0xb23a28 : r < 1 ? 0x2b3a68 : QUILT[dice(g, r, 1) % 12], id: (g, r) => r > 19 || r < 1 ? 0 : dice(g, r, 4) % 6 },
  moon: { col: () => 0xf3dc98, id: () => PRINT.moon, more: moonMore, sway: .3 },
  cow: { col: (g, r) => r === 4 || r === 5 ? 0xc0281c : 0xf3efe6, id: (g, r) => r === 4 || r === 5 ? 0 : PRINT.cow, more: cowMore },
  berry: { col: (g, r) => r > 18 ? 0xe04436 : r < 2 ? 0xa3141f : 0xcc1c26, id: (g, r) => (g + r) % 2 && r > 2 && r < 19 ? PRINT.seed : 0, more: berryMore },
  stripes: { col: (g, r) => { const z = Math.abs(g % 6 - 2.5) - .5; return r > 20 ? 0x24467e : r - 9 >= z && r - 12 <= z ? r - 10 >= z && r - 11 <= z ? 0xe8b02c : 0x24467e : (g >> 1) % 2 ? 0xc42a24 : 0xf5ead2; } },
  night: { col: (g, r) => r === 3 || r === 18 ? 0xe2ae3a : r > 18 ? 0x14204c : 0x1b2c66, id: (g, r) => (g + r * 3) % 4 === 1 && r > 3 && r < 18 ? PRINT.star : 0 },
  bow: { col: g => BOW[g / 3 | 0] },
  sun: { col: (g, r) => r > 20 ? 0xc8322a : [0xf6b81e, 0xf6b81e, 0xf4ead0, 0xe8641e, 0xe8641e, 0xf4ead0][(g + r) % 6] },
  clover: { col: (g, r) => r % 7 < 2 ? 0xf2ead2 : (g >> 1) % 2 ? 0x2f7a3e : 0x3f9450, id: (g, r) => r % 7 < 2 ? 0 : PRINT.dots },
  frost: { col: (g, r) => { const z = Math.abs((r + 40) % 8 - 4); return (g + z) % 8 < 4 ? 0x2f86c0 : 0xf3f0e6; } }
};
// a nightcap with a pompom, and a nose
function moonMore(b, far) {
  const cu = far ? 1 : 2, stripe = i => (i >> 1) % 2 ? 0xf2ead6 : 0x2c4f9e; if (!far) puff(b, 0, 14.4, 8.0, 1.05, .95, 1.15, 0xf0d488, 0, 6, 4);
  sleeve(b, [[0, 21.0, 0, 6.75], [.1, 23.1, 0, 5.9], [.8, 25.4, .1, 4.5], [2.6, 27.1, .3, 3.2], [5.3, 27.4, .7, 2.25], [7.8, 25.9, 1.2, 1.55], [9.1, 23.4, 1.6, 1.0], [9.5, 21.0, 1.8, .5]], far ? 10 : 16, { col: (g, i) => stripe(i), cu });
  sew(b, (u, v) => { const a = -u * TAU, q = v * TAU, k = 1 + .10 * (noise(u * 60, v * 9, 3) - .5); return [cos(a) * (7.02 + cos(q) * .74 * k), 21.15 + sin(q) * .92 * k, sin(a) * (7.02 + cos(q) * .74 * k)]; }, far ? 12 : 24, far ? 4 : 8, { cu, col: () => 0xf6f1e4 }); puff(b, 9.6, 19.9, 1.85, 1.05, 1.05, 1.05, 0xf6f1e4, 0, far ? 6 : 10, far ? 3 : 6);
}
// ears, horns, a pink muzzle and a bell of cloth
function cowMore(b, far) {
  const cu = far ? 1 : 2; puff(b, 0, 12.0, 7.7, 3.6, 2.35, 2.5, 0xeaa49a, PRINT.muzzle, far ? 8 : 14, far ? 5 : 8);
  for (const s of [1, -1]) {
    sleeve(b, [[s * 3.1, 21.9, 1.4, .95], [s * 4.7, 23.6, 1.9, .74], [s * 5.3, 25.7, 2.5, .48], [s * 4.7, 27.5, 3.1, .08]], 6, { col: (g, i) => i > 13 ? 0x6b5a48 : 0xeee0bd, cu });
    sleeve(b, [[s * 6.6, 20.4, 2.0, .7], [s * 8.6, 20.6, 2.5, 1.35], [s * 10.7, 19.4, 2.9, 1.15], [s * 12.0, 18.0, 3.1, .12]], 8, { col: g => g > 1 && g < 6 ? 0xe39c92 : 0x2a211e, cu, flat: .32 });
  }
  puff(b, 0, 23.6, 2.7, 2.6, 1.0, 1.9, 0xf3efe6, 0, far ? 6 : 10, far ? 3 : 5);
  const at = (l, v) => { const k = Math.min(5, v * 6 | 0); return lerp(l[k], l[k + 1], v * 6 - k); };
  sew(b, (u, v) => {
    const a = -u * TAU, r = at([1.42, 1.3, 1.06, .88, .76, .42, .03], v);
    return [cos(a) * r, at([5.2, 5.5, 6.3, 7.0, 7.5, 7.75, 7.82], v), 5.3 + sin(a) * r];
  }, 8, 6, { cu, col: (g, r) => r ? 0xe0a828 : 0xb47f1a });
  puff(b, 0, 5.15, 5.3, .36, .36, .36, 0x8a5f14, 0, 6, 4);
}
// a crown of leaves and a stalk
function berryMore(b, far) {
  for (let i = 0; i < 9; i++) leaf(b, 24.25 + (i % 2) * .18, .5, i / 9 * TAU + (i % 2) * .12, 6.7 + (i % 3) * .5, 3.5, 3.1, i % 2 ? 0x3c8a34 : 0x2f7230);
  sleeve(b, [[0, 23.7, 0, .75], [.2, 25.2, .1, .52], [.9, 26.6, .3, .42], [2.1, 27.2, .5, .46]], 6, { col: () => 0x4c8a36, cu: far ? 1 : 2 });
}
const dye = h => packRGB(lin(h)), FACE = [0, 40]; // where the organ stands; the balloons look there
const to = (x, z) => atan2(FACE[0] - x, FACE[1] - z);
// k: which one; x, z, up: how high over the grass it hangs on its ropes; tint: rim and sleeves of its basket, packed as the props want it
const STAND = [
  { k: 'cow', x: -44, z: 20, tint: dye(0xb8322a) }, { k: 'berry', x: -33, z: -13, tint: dye(0x3c7a34) }, { k: 'stripes', x: -19, z: -47, up: 10.5, tint: dye(0x24467e) },
  { k: 'quilt', x: 0, z: 0, tint: dye(0x6b3f24), fly: 'ride' }, { k: 'moon', x: 31, z: -13, tint: dye(0x2c4f9e) }, { k: 'night', x: 47, z: 20, tint: dye(0xd9a63a) }
];
// three that are always on their way: the middle of their round in the country, its radius, height over the sea, seconds for once round
const DRIFT = [{ k: 'sun', c: [150, 1750], r: 1450, y: 235, T: 1500, a: .4 }, { k: 'clover', c: [-2350, 1500], r: 1050, y: 190, T: 1250, a: 2.6 }, { k: 'frost', c: [3350, 1500], r: 1350, y: 265, T: 1600, a: 4.4 }];
const LYING = { x: 27, z: 74, turn: -2.05 }, WAGON = { x: -29, z: 60, turn: 2.3 };

export function build(c) {
  const s = new Spot(c, ...AT.meadow), g = (x, z) => s.ground(x, z), list = c.more.balloons = []; s.free(0, 0, 66); s.free(0, 56, 50);
  for (const [i, q] of STAND.entries()) {
    const D = DESIGN[q.k], h = g(q.x, q.z), [X, Z] = s.at(q.x, q.z), t = new Spot(c, X, s.y + h + (q.up ?? 0), Z, s.yaw + to(q.x, q.z)), n = numbers(i + 1.3, { sway: D.sway ?? .4, foot: 2.6 });
    const piece = t.draw(steps(700 + i, [b => envelope(b, D), b => D.more?.(b, 0)]), b => { envelope(b, D, 1); D.more?.(b, 1); }, D.more ? 21 : 17, { split: 170, skin: silk(n) }), tint = q.tint;
    list.push({ n, piece, tint, fly: q.fly, home: [t.x, t.y, t.z], yaw: t.yaw }); if (!q.fly) { t.put('vdBasket', 0, 0, 0, 0, { tint }); bodies(t); }
    const dy = (x, z) => t.ground(x, z); t.draw(steps(720 + i, [(b, R) => gear(b, R, dy, q.up ?? 0)]), null, 12, { split: 120, gone: 1 });
  }
  for (const [i, q] of DRIFT.entries()) { const D = DESIGN[q.k], n = numbers(i * 3 + 9, { sway: .15, ripple: .5, foot: 2.6 }), [x, y, z] = drift(q, 0), t = new Spot(c, x, y, z, i * 2); list.push({ n, piece: t.draw(steps(740 + i, [b => envelope(b, D)]), b => envelope(b, D, 1), 17, { split: 190, skin: silk(n) }), tint: dye([0xb8322a, 0x2f5f3a, 0x2f5f8a][i]), fly: q, home: [x, y, z], yaw: t.yaw }); }
  // the moon's cap: a good place to sit, and to jump from
  const m = new Spot(c, ...s.pos(31, g(31, -13), -13), s.yaw + to(31, -13)); m.disc(0, 0, 5.6, 22.8, 24.9, 12); m.disc(.9, 0, 4.1, 24.9, 27.2, 11); m.disc(2.7, .3, 3.0, 27.2, 29.6, 10); m.disc(5.4, .7, 2.1, 25.4, 29.2, 8);
  organ(new Spot(c, ...s.pos(FACE[0], g(...FACE), FACE[1]), s.yaw + Math.PI)); lying(c, s, g); wagon(new Spot(c, ...s.pos(WAGON.x, g(WAGON.x, WAGON.z), WAGON.z), s.yaw + WAGON.turn)); green(s, g); small(new Spot(c, ...s.pos(BUNCH[0], g(...BUNCH), BUNCH[1]), .4));
  dogs(s, g);
}
// what one bumps into
const bodies = t => { const Y = [3.6, 5.6, 8.4, 11.4, 14.4, 18.6, 20.6, 22.2, 23.7], r = [2.6, 4.2, 6, 7.5, 8.2, 7.8, 6.5, 4.2]; r.forEach((k, i) => t.disc(0, 0, k, Y[i], Y[i + 1], 12)); t.box(0, 0, 1.6, 1.36, 0, 1.15); };
// ropes to pegs in the grass, sandbags, a step to climb in, something forgotten
function gear(b, R, g, up) {
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * TAU + .5, r = up ? 8.5 : 6.6, x = cos(a) * r, z = sin(a) * r, y = g(x, z), p = up ? [cos(a) * .8, .12, sin(a) * .7] : [Math.sign(cos(a)) * .46, 2.14, Math.sign(sin(a)) * .37];
    P.cloth(b, 0xd8c9a4); const q = [x, y + .12, z], l = Array.from({ length: 9 }, (_, j) => { const t = j / 8; return [lerp(p[0], q[0], t), lerp(p[1], q[1], t) - (up ? .7 : .25) * 4 * t * (1 - t), lerp(p[2], q[2], t)]; }); b.s(0xd8c9a4, .9, 0, M.cable); tube(b, l, .014, 6, 0);
    P.iron(b, 0x565c60); beam(b, [x - cos(a) * .06, y + .26, z - sin(a) * .06], [x + cos(a) * .06, y - .2, z + sin(a) * .06], .028, .028, .005); for (const t of up ? [.55, .7, .85] : [.5, .8]) { const c = [lerp(p[0], q[0], t), lerp(p[1], q[1], t) - (up ? .7 : .25) * 4 * t * (1 - t), lerp(p[2], q[2], t)], d = [-sin(a), 0, cos(a)], o = b.n; b.s(0xd2342a, .9, 0, M.cloth); b.v([c[0] - cos(a) * .1, c[1], c[2] - sin(a) * .1], d, 0, 0); b.v([c[0] + cos(a) * .1, c[1] - .02, c[2] + sin(a) * .1], d, 0, 0); b.v([c[0], c[1] - .3, c[2]], d, .5, .3); b.I.push(o, o + 1, o + 2); }
  }
  for (let i = 0; i < 5; i++) { const a = 1.2 + i * .42 + R() * .2, r = 1.75 + R() * .5, x = cos(a) * r, z = sin(a) * r; put(b, x, g(x, z), z, R() * 6, () => { P.cloth(b, vary(0xb9a27a, R, .2)); const k = .8 + R() * .3; skin(b, 9, 5, (u, v) => { const q = -u * TAU, w = [.13, .17, .165, .12, .045, .06][Math.round(v * 5)] * k; return [cos(q) * w * 1.25, [0, .05, .14, .22, .25, .30][Math.round(v * 5)] * k, sin(q) * w]; }); P.cloth(b, 0x7a5a30); hoop(b, 0, .25 * k, 0, .05 * k, .01, 8, 4); }); }
  if (!up) { const x = 1.35, z = .3; put(b, x, g(x, z), z, 1.5, () => { P.larch(b, 0xa98558); for (const [y, d] of [[.24, .34], [.46, .2]]) bev(b, -.3, y - .035, -d, .3, y, .02, .008); for (const e of [1, -1]) beam(b, [e * .26, 0, -.3], [e * .26, .43, -.02], .04, .09, .006); }); }
  for (const [x, z] of [[-1.9, -.9], [-1.6, -1.2]]) put(b, x, g(x, z), z, 0, () => { b.s(0xc4392c, .45, .3); turned(b, [[.12, 0], [.14, .03], [.14, .6], [.1, .72], [.04, .75], [.04, .8]], 12); P.brass(b); turned(b, [[.02, .8], [.02, .86], [.035, .87], [.035, .89], [.001, .89]], 8); });
}
// over the country without a sound, up and down a little
const drift = (q, t) => { const a = q.a + t / q.T * TAU; return [q.c[0] + cos(a) * q.r * (1 + .12 * sin(a * 3)), q.y + 28 * sin(a * 2 + q.a) + 9 * sin(a * 7), q.c[1] + sin(a) * q.r]; };

// ---- the organ: a round floor with a rail; six levers, six horns, one for each balloon
export const KNOBS = [0xf3efe6, 0xc81e26, 0x24467e, 0xdb9f2e, 0xf3dc98, 0x7a4aa8];
function organ(s) {
  const g = (x, z) => s.ground(x, z), r = 2.45;
  s.draw(steps(760, [(b, R) => {
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, x = cos(a) * 2.2, z = sin(a) * 2.2; P.larch(b, vary(0x8f7656, R, .1)); beam(b, [x, g(x, z) - .4, z], [x, .37, z], .13, .13, .012); }
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, e = (i + 1) / 28 * TAU; P.painted(b, i % 2 ? 0xefe4cc : 0xb8322a); beam(b, [cos(a) * r, .29, sin(a) * r], [cos(e) * r, .29, sin(e) * r], .035, .22, .008); }
    const w = .152; for (let x = -r + .02; x < r - .02; x += w) { const m = Math.max(Math.abs(x), Math.abs(x + w)), q = Math.sqrt(Math.max(.05, r * r - m * m)) + .03, k = R() * .006; P.larch(b, vary(0xb39468, R, .1)); bev(b, x + .003, .385, -q, x + w - .003, .425 + k, q, .007); P.iron(b, 0x6b6f72); }
    // two steps at the back, posts with balls, a rope through them
    for (const [y, z] of [[.14, -2.95], [.28, -2.68]]) { const q = g(0, z); P.larch(b, vary(0xa98a60, R, .1)); bev(b, -.75, Math.max(q, 0) + y - .04, z - .16, .75, Math.max(q, 0) + y, z + .16, .01); for (const x of [-.6, .6]) bev(b, x - .05, q - .1, z - .1, x + .05, Math.max(q, 0) + y - .04, z + .1, .008); }
    const post = []; for (let i = 0; i <= 10; i++) { const a = lerp(.42 - TAU / 4, TAU * .75 - .42, i / 10), x = cos(a) * 2.33, z = sin(a) * 2.33; post.push([x, 1.18, z]); P.painted(b, 0xefe4cc); turned(b, [[.05, .42], [.05, .5], [.032, .54], [.038, .85], [.03, 1.16], [.05, 1.19], [.05, 1.22]], 10, x, z); P.painted(b, 0xb8322a); ball(b, [x, 1.27, z], .058, 10, 7); }
    for (let i = 0; i < 10; i++) { P.cloth(b, 0xc8322a); const p = post[i], q = post[i + 1]; rope(b, Array.from({ length: 7 }, (_, j) => { const t = j / 6; return [lerp(p[0], q[0], t), lerp(p[1], q[1], t) - .05 - .16 * 4 * t * (1 - t), lerp(p[2], q[2], t)]; }), .02, { step: .08 }); }
  }, (b, R) => {
    // the chest, its keyboard leans to whoever plays; carved edges, a painted front with a flame
    P.painted(b, 0x1f4a3c, { wear: .4 }); bev(b, -1.02, .43, 1.28, 1.02, 1.12, 1.82, .02); P.painted(b, 0xefe4cc); bev(b, -1.07, .43, 1.25, 1.07, .55, 1.86, .018); bev(b, -1.07, 1.1, 1.24, 1.07, 1.15, 1.87, .014);
    for (const x of [-.68, 0, .68]) { P.painted(b, 0x2c6350); bev(b, x - .29, .62, 1.262, x + .29, 1.04, 1.29, .012); P.brass(b); for (const k of [1, -1]) { ball(b, [x + k * .25, 1.0, 1.262], .012, 6, 4); ball(b, [x + k * .25, .66, 1.262], .012, 6, 4); } }
    for (const [k, col] of [[1, 0xd8481e], [.66, 0xf2a024], [.34, 0xf8e6a0]]) { b.s(col, .55); const o = b.v([0, .72, 1.258 - .001 * (3 - k * 3)], [0, 0, -1]); for (let i = 0; i <= 18; i++) { const a = i / 18 * TAU, y = .5 - .5 * cos(a), x = sin(a) * (1 - y * .62) * .13; b.v([x * k, .68 + y * .33 * k, 1.258 - .001 * (3 - k * 3)], [0, 0, -1]); if (i) b.I.push(o, o + i, o + i + 1); } }
    P.planed(b, 0x6b4226); const T = [[1.22, 1.16], [1.72, 1.46]]; for (const e of [1, -1]) beam(b, [e * 1.0, T[0][1] + .02, T[0][0]], [e * 1.0, T[1][1] + .02, T[1][0]], .05, .1, .01); boards(b, [1.0, T[0][1], T[0][0]], [-2.0, 0, 0], [0, .30, .5], .15, .03, R, { pen: () => P.planed(b, vary(0x7a4c2c, R, .08)) }); P.painted(b, 0x1f4a3c); bev(b, -1.02, 1.13, 1.7, 1.02, 1.5, 1.84, .015);
    KNOBS.forEach((col, i) => {
      const x = (2.5 - i) * .31, at = t => [T[0][0] + .5 * t, T[0][1] + .3 * t]; P.brass(b); beam(b, [x, at(.18)[1] + .035, at(.18)[0]], [x, at(.82)[1] + .035, at(.82)[0]], .05, .012, .004); b.s(0x120e0c, .9); beam(b, [x, at(.22)[1] + .042, at(.22)[0]], [x, at(.78)[1] + .042, at(.78)[0]], .014, .004, .001);
      P.steel(b); const [z0, y0] = at(.5); b.cyl([x, y0 + .03, z0], [x, y0 + .2, z0 - .1], .009, .008, 7); P.enamel(b, col); ball(b, [x, y0 + .225, z0 - .115], .038, 12, 9);
      // its horn: out of the top of the chest, up and outwards
      const d = (2.5 - i) * .17, l = 1.05 + (5 - i) * .13, p = curve([[x, 1.48, 1.76], [x + d * .1, 1.72, 1.8], [x + d * .55, 2.0 + l * .3, 1.95], [x + d * 1.3, 1.95 + l * .82, 2.12 + l * .22]], 6); P.brass(b, i % 2 ? 0xd9ab4c : 0xe3bd6a); tube(b, p, t => .026 + .03 * t + .16 * smooth(.62, 1, t) ** 2.2, 18, 0); const e = p[p.length - 1], f = p[p.length - 2], n = [e[0] - f[0], e[1] - f[1], e[2] - f[2]], L = hypot(...n);
      rim(b, e, n.map(v => v / L), .216, .011); b.s(0x2a1c0a, .6); rim(b, f.map((v, j) => v - n[j] / L * .1), n.map(v => v / L), .05, .05);
    });
    P.brass(b); for (const x of [-.86, .86]) { b.cyl([x, 1.5, 1.77], [x, 1.72, 1.77], .03, .024, 10); ball(b, [x, 1.75, 1.77], .045, 10, 7); }
  }]), b => { P.larch(b, 0xa98a60); b.cyl([0, -.2, 0], [0, .42, 0], 2.45, 2.45, 14); P.painted(b, 0x1f4a3c); b.box(-1.02, .43, 1.25, 1.02, 1.5, 1.84); P.brass(b); KNOBS.forEach((_, i) => { const x = (2.5 - i) * .31, d = (2.5 - i) * .17; b.cyl([x, 1.5, 1.78], [x + d * 1.3, 2.9, 2.3], .03, .2, 6); }); }, 4, { split: 110 });
  s.disc(0, 0, 2.45, -.5, .425, 14); s.box(0, 1.55, 2.04, .56, .4, 1.5); s.box(0, -2.95, 1.5, .34, -.4, .14 + Math.max(0, g(0, -2.95))); s.curve(0, 0, 2.28, 2.4, .42 - TAU / 4, TAU * .75 - .42, .4, 1.2, 12); s.lamp(0, 2.6, 0, .9, 9);
}
// a ring round p, open along n
const rim = (b, p, n, R, r) => { const s = Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0], x = [n[1] * s[2] - n[2] * s[1], n[2] * s[0] - n[0] * s[2], n[0] * s[1] - n[1] * s[0]], l = hypot(...x), u = x.map(v => v / l), w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]; tube(b, Array.from({ length: 23 }, (_, i) => { const a = i / 22 * TAU; return p.map((v, j) => v + (u[j] * cos(a) + w[j] * sin(a)) * R); }), r, 6, 0); };

// ---- the one that is still lying: its mouth at 0 looks to +z, the rest lies behind it on the grass
const LONG = 21;
// its outline, v from the mouth to the crown: [half its breadth, metres behind the mouth, height of its middle, half its height]
export const lies = v => { const [r, y] = shape(v), w = Math.max(r, v < .5 ? lerp(2.15, 3, clamp(v * 6, 0, 1)) : 0), k = smooth(0, .34, v); return [w * 1.1, (y - 3.55) / 20.25 * LONG, lerp(1.72, w * .55, k), w * lerp(.94, .63, k)]; };
function lying(c, s, g) {
  const [X, Z] = s.at(LYING.x, LYING.z), y = g(LYING.x, LYING.z), q = new Spot(c, X, s.y + y, Z, s.yaw + LYING.turn), h = (x, z) => q.ground(x, z), n = numbers(21, { sway: 0, ripple: 1, lie: 1, foot: 1.2 }); n.uFire.value.z = -11.5;
  // round it: where cloth touches the grass it lies flat, above it hangs a little here and there
  const f = (u, v) => {
    const a = -u * TAU, [w, d, m, t] = lies(v), x = cos(a) * w, slack = (noise(x * .35 + 4, d * .3, 2) - .5) * (.3 + .9 * smooth(.05, .3, v)) * smooth(0, .6, sin(a));
    return [x, Math.max(m + sin(a) * t - slack, h(x, -d) + .05 + .05 * noise(x * 1.9, d * 1.9, 6)), -d];
  };
  const D = DESIGN.bow, apron = (b, R) => sew(b, (u, v) => { const p = f(u, 0), k = 1 + .06 * noise(u * 30, 1, 1); return [p[0] * lerp(1.12 * k, 1, v), Math.max(h(p[0], .9) + .04, lerp((p[1] - 1.7) * 1.1 + 1.72, p[1], v)), lerp(.85, 0, v)]; }, 12, 1, { cu: 4, cv: 2, col: () => 0x2a2c33 });
  q.draw(steps(770, [b => sew(b, f, 24, 18, { cu: 4, cv: 2, col: D.col, bulge: .04 }), apron]), b => sew(b, f, 24, 9, { cu: 1, col: D.col }), 15, { split: 150, skin: silk(n) });
  // who sits inside: five hares, each the colour of the light it sits in; a cushion, a lantern, a carrot for everybody
  const H = [[-1.6, -12.6, .7, 0xe88a86], [-.5, -13.4, .25, 0xf2c46a], [.8, -13.2, -.3, 0xa5d08a], [1.8, -12.3, -.8, 0x86bfe0], [.2, -11.2, 2.9, 0xc0a0dc]];
  q.draw(steps(771, [(b, R) => { P.wool(b, 0xb8322a); skin(b, 16, 8, (u, v) => { const a = -u * TAU, p = v * Math.PI - Math.PI / 2, k = 1 + .1 * Math.abs(cos(a * 2)); return [.2 + cos(a) * cos(p) * .52 * k, h(.2, -12.4) + .2 + sin(p) * .15, -12.4 + sin(a) * cos(p) * .52 * k]; }); put(b, -.9, h(-.9, -11.9) + .46, -11.9, .4, () => lantern(b)); P.larch(b); put(b, -.9, h(-.9, -11.9), -11.9, 0, () => { bev(b, -.02, 0, -.12, .02, .52, -.08, .005); bev(b, -.14, 0, -.2, .14, .04, .12, .01); bev(b, -.015, .47, -.12, .015, .5, .03, .004); }); for (let i = 0; i < 7; i++) { const x = -.4 + R() * 1.3, z = -11.9 + R() * .5; P.wool(b, 0xe07a24); put(b, x, h(x, z) + .1, z, R() * 6, () => { tube(b, [[0, 0, 0], [0, .005, .09], [0, -.005, .2]], t => .026 * (1 - t * .85), 7); P.wool(b, 0x5a8a34); for (let k = 0; k < 3; k++) b.bar([0, 0, -.005], [(k - 1) * .04, .03, -.09], .009); }); } }, ...H.map(([x, z, a, col]) => b => placed(b, x, h(x, z) + .07, z, a, 1.35, e => tinted(e, col, () => hare(e, { g: 1.9 }))))]), null, 5, { split: 45, gone: 1 });
  // two people hold the mouth open, the fan blows
  q.draw(steps(772, [b => put(b, .1, h(.1, 3.1), 3.1, Math.PI, () => fan(b))]), null, 3, { split: 90, gone: 1 }); q.body(-2.9, h(-2.9, .9), .9, 1.9, 'guard'); q.body(2.9, h(2.9, .9), .9, -1.9, 'guard'); q.body(1.5, h(1.5, 4.4), 4.4, 2.8, 'look'); q.lamp(0, 2.2, -11.5, 1.1, 15); q.box(.1, 3.2, 1.4, 1.1, -.2, 1.6);
  // walls and a roof one can land on
  const at = (v, Y) => { const [w, d, m, t] = lies(v), k = clamp((Y - m) / t, -.97, .97); return [w * Math.sqrt(1 - k * k), -d]; }, N = 12, V = i => i / N * .95;
  for (let i = 0; i < N; i++) for (const e of [1, -1]) for (const [lo, hi] of [[-.6, 2.4], [2.4, 4.7], [4.7, 6.6]]) {
    const a = V(i), b = V(i + 1), high = Math.min(lies(a)[2] + lies(a)[3], lies(b)[2] + lies(b)[3]) - .3; if (lo > high) continue; const p = at(a, Math.max(.5, lo)), o = at(b, Math.max(.5, lo));
    q.solid([[e * p[0], p[1]], [e * (p[0] + .4), p[1]], [e * (o[0] + .4), o[1]], [e * o[0], o[1]]], lo, Math.min(hi, high));
  }
  q.box(0, -LONG + .1, 8.4, .6, -.5, 4.6);
  for (let i = 0; i < N; i++) { const a = lies(V(i)), b = lies(V(i + 1)), y1 = Math.min(a[2] + a[3], b[2] + b[3]) - .12, w = Math.min(a[0], b[0]); for (const [u0, u1, k] of [[-.5, .5, 0], [.5, .82, .24], [-.82, -.5, .24]]) q.solid([[u0 * w, -a[1]], [u1 * w, -a[1]], [u1 * w, -b[1]], [u0 * w, -b[1]]], y1 - k * a[3] - .4, y1 - k * a[3]); }
}
// draws something with its colours turned towards one
const tinted = (b, col, f) => { const v = b.corner, c = [col >> 16 & 255, col >> 8 & 255, col & 255]; b.corner = function (...a) { const o = this.c, l = (o[0] + o[1] + o[2]) / 3 + 60; this.c = [Math.min(255, c[0] * l / 235), Math.min(255, c[1] * l / 235), Math.min(255, c[2] * l / 235), o[3]]; const i = v.apply(this, a); this.c = o; return i; }; try { f(); } finally { b.corner = v; } };

// ---- the wagon of the club: long side to the front, its door at the right end; on its roof a very small balloon with a cat
function wagon(s) {
  const g = (x, z) => s.ground(x, z), F = .92, T = 2.86, X = 2.6, Z = 1.12, roofY = z => T + .56 * Math.sqrt(Math.max(0, 1 - (z / (Z + .32)) ** 2)) ** 1.2;
  s.draw(steps(780, [(b, R) => {
    const pen = () => P.painted(b, vary(0x2f7476, R, .07), { wear: .7 }); boards(b, [X, F, Z], [0, T - F, 0], [-2 * X, 0, 0], .16, .035, R, { pen }); boards(b, [-X, F, -Z], [0, T - F, 0], [2 * X, 0, 0], .16, .035, R, { pen }); boards(b, [X, F, -Z], [0, T - F, 0], [0, 0, 2 * Z], .16, .035, R, { pen }); boards(b, [-X, F, Z], [0, T - F, 0], [0, 0, -2 * Z], .16, .035, R, { pen });
    for (const e of [1, -1]) { pen(); skin(b, 12, 1, (u, v) => { const z = lerp(Z, -Z, u) * e, y = lerp(T - .02, roofY(z), v); return [e * (X + .02), y, z]; }); P.painted(b, 0xf0e4c8); for (const z of [1, -1]) bev(b, e * X - .055, F - .05, z * Z - .055, e * X + .055, T + .03, z * Z + .055, .012); bev(b, -X - .04, F - .1, e * Z - .035, X + .04, F + .03, e * Z + .05, .01); bev(b, -X - .04, T - .06, e * Z - .03, X + .04, T + .03, e * Z + .055, .01); bev(b, e * X - .03, F - .1, -Z, e * X + .05, F + .03, Z, .01); bev(b, e * X - .03, T - .05, -Z, e * X + .055, T + .03, Z, .01); }
    // the roof: a bent sheet with standing seams, boards under it
    P.painted(b, 0xf0e4c8); skin(b, 1, 14, (u, v) => { const z = lerp(-Z - .3, Z + .3, v); return [lerp(-X - .28, X + .62, u), roofY(z) - .035, z]; }, { both: 1 }); P.patina(b, 0x9fb8ae); skin(b, 14, 16, (u, v) => { const z = lerp(Z + .33, -Z - .33, v); return [lerp(-X - .32, X + .66, u), roofY(z) + .012, z]; }); for (let i = 0; i <= 8; i++) { const x = lerp(-X - .3, X + .64, i / 8); tube(b, Array.from({ length: 13 }, (_, j) => { const z = lerp(Z + .33, -Z - .33, j / 12); return [x, roofY(z) + .03, z]; }), .016, 5, 0); }
    for (const e of [1, -1]) { P.painted(b, 0xb8322a); for (let i = 0; i < 26; i++) { const x = lerp(-X - .28, X + .5, i / 26), w = (2 * X + .9) / 26, o = b.n, z = e * (Z + .33), y = roofY(Z + .33) + .01, N = [0, 0, e]; b.v([x, y, z], N, 0, .1); b.v([x + w, y, z], N, w, .1); b.v([x + w, y - .07, z], N, w, .03); b.v([x + w / 2, y - .16, z], N, w / 2, 0); b.v([x, y - .07, z], N, 0, .03); e > 0 ? b.I.push(o, o + 2, o + 1, o, o + 3, o + 2, o, o + 4, o + 3) : b.I.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 3, o + 4); } }
  }, (b, R) => {
    // windows with boxes of flowers, the door under its small roof, steps
    for (const x of [-1.35, .75]) put(b, x, 1.55, Z + .04, 0, () => casement(b, .86, .82, R, { shut: 0xf0e4c8, box: x < 0 ? 0xd8342e : 0xe88a24 })); put(b, -.3, 1.55, -Z - .04, Math.PI, () => casement(b, .86, .82, R, { shut: 0xf0e4c8 })); put(b, X + .04, F + .02, .1, Math.PI / 2, () => plankdoor(b, .82, 1.78, R, { col: 0xb8322a })); put(b, X + .07, F + 1.32, .1, Math.PI / 2, () => { b.s(0xffd9a0, .1, 0, M.window, 0, 1); b.quad([-.14, 0, .02], [.14, 0, .02], [.14, .24, .02], [-.14, .24, .02], [0, 0, 1, 1]); });
    for (let i = 0; i < 4; i++) { const y = F - .02 - i * .22, x = X + .3 + i * .26; P.larch(b, vary(0xa98a60, R, .1)); bev(b, x - .15, y - .035, -.36, x + .15, y, .56, .01); } for (const z of [-.33, .53]) { P.larch(b, 0x8f7050); beam(b, [X + .1, F - .02, z], [X + 1.25, g(X + 1.25, z) + .02, z], .045, .14, .008); P.iron(b); b.cyl([X + .2, F, z], [X + .2, F + .85, z], .016, .016, 7); b.cyl([X + 1.1, g(X + 1.1, z) + .1, z], [X + 1.1, g(X + 1.1, z) + 1.0, z], .016, .016, 7); b.cyl([X + .2, F + .85, z], [X + 1.1, g(X + 1.1, z) + 1.0, z], .016, .016, 7); }
    // wheels, axles, the shaft; a chest under the floor, a stove pipe, a ladder
    P.larch(b, 0x5f4a38); for (const x of [-1.75, 1.75]) { bev(b, x - .08, .42, -Z - .02, x + .08, .6, Z + .02, .012); for (const z of [.72, -.72]) bev(b, x - .3, .6, z - .05, x + .3, F - .08, z + .05, .012); } for (const z of [.72, -.72]) bev(b, -X, F - .2, z - .06, X, F - .05, z + .06, .012);
    for (const x of [-1.75, 1.75]) for (const e of [1, -1]) put(b, x, 0, e * (Z + .1), e > 0 ? 0 : Math.PI, () => wheel(b, 0, .52, 0, .5, R)); P.larch(b, 0x7d6448); beam(b, [-X, .62, .3], [-X - 1.7, .36, 0], .08, .08, .012); beam(b, [-X, .62, -.3], [-X - 1.7, .36, 0], .08, .08, .012); P.iron(b); hoop(b, -X - 1.8, .36, 0, .08, .018, 14, 6); b.cyl([-X - 1.4, .38, 0], [-X - 1.4, g(-X - 1.4, 0), 0], .03, .025, 8); P.painted(b, 0x8a5a2c); bev(b, -.8, .4, -.5, .8, .78, .5, .02);
    P.iron(b, 0x2b2c2e); b.cyl([-1.7, T + .3, -.4], [-1.7, T + 1.25, -.4], .075, .075, 14, 0); turned(b, [[.075, T + 1.25], [.17, T + 1.27], [.03, T + 1.42], [.001, T + 1.43]], 14, -1.7, -.4); for (const x of [-2.3, -1.95]) { P.larch(b, 0xb08d60); beam(b, [x, g(x, -Z - .9), -Z - .9], [x, T + .35, -Z - .26], .035, .06, .006); } for (let i = 0; i < 9; i++) { const t = (i + .6) / 9.4; b.cyl([-2.32, lerp(g(-2.1, -Z - .9), T + .35, t), lerp(-Z - .9, -Z - .26, t)], [-1.93, lerp(g(-2.1, -Z - .9), T + .35, t), lerp(-Z - .9, -Z - .26, t)], .016, .016, 7); }
    put(b, X + .45, F + 1.86, .85, 0, () => { P.iron(b); b.cyl([-.4, .06, 0], [.02, .06, 0], .012, .012, 6); lantern(b); });
    // the sign of the club: a wooden balloon on an iron arm
    P.iron(b); b.cyl([-X - .02, T - .3, Z], [-X - .02, T - .3, Z + .95], .016, .016, 7); b.cyl([-X - .02, T - .65, Z], [-X - .02, T - .3, Z + .6], .01, .01, 6); for (const z of [Z + .5, Z + .84]) b.cyl([-X - .02, T - .3, z], [-X - .02, T - .4, z], .005, .005, 5); for (let i = 0; i < 12; i++) { P.painted(b, i % 2 ? 0xf0e4c8 : 0xc42a24); skin(b, 1, 9, (u, v) => { const a = -(i + u) / 12 * TAU, [r, y] = shape(v); return [-X - .02 + cos(a) * r * .036, T - 1.27 + y * .036, Z + .67 + sin(a) * r * .036]; }); } P.larch(b); bev(b, -X - .055, T - 1.27, Z + .635, -X + .015, T - 1.22, Z + .705, .006);
  }, (b, R) => {
    // around it: a bench at the wall, a tub, a rolled envelope in its bag, coils of rope, grass at the wheels
    put(b, -.3, g(-.3, Z + .55), Z + .55, 0, () => bench(b, 1.7, R)); put(b, 2.15, g(2.15, Z + .5), Z + .5, 0, () => bucket(b, R)); leaves(b, Array.from({ length: 16 }, () => [2.15 + (R() - .5) * .3, g(2.15, Z + .5) + .32 + R() * .22, Z + .5 + (R() - .5) * .3]), R, { size: .15 });
    for (const [x, z, k] of [[-3.1, 1.6, 2.3], [-3.9, 1.3, 1.9]]) put(b, x, g(x, z), z, R() * 6, () => sack(b, R, { col: x < -3.5 ? 0x8a3b30 : 0xb9a27a, k })); for (let i = 0; i < 5; i++) { P.cloth(b, 0xcdbd98); hoop(b, 1.5, g(1.5, -1.9) + .03 + i * .035, -1.9, .3 - .012 * i, .022, 20, 6); }
    for (let i = 0; i < 46; i++) { const e = R() < .7, x = e ? lerp(-X, X, R()) : (R() < .5 ? -1.75 : 1.75) + (R() - .5) * .9, z = e ? (R() < .5 ? 1 : -1) * (Z - .1 + R() * .5) : (R() < .5 ? 1 : -1) * (Z + .2); tuft(b, x, g(x, z), z, R, { h: .28 + R() * .2, n: 9 }); }
  }]), b => { P.painted(b, 0x2f7476); b.box(-X, F, -Z, X, T, Z); P.patina(b, 0x9fb8ae); skin(b, 1, 6, (u, v) => { const z = lerp(Z + .33, -Z - .33, v); return [lerp(-X - .32, X + .66, u), roofY(z), z]; }); P.glow(b, 0xffd9a0, .7); for (const x of [-1.35, .75]) b.quad([x - .4, 1.6, Z + .06], [x + .4, 1.6, Z + .06], [x + .4, 2.3, Z + .06], [x - .4, 2.3, Z + .06]); P.painted(b, 0xb8322a); for (const x of [-1.75, 1.75]) for (const e of [1, -1]) b.cyl([x, .5, e * (Z + .06)], [x, .5, e * (Z + .14)], .5, .5, 10); }, 5, { split: 110 });
  s.box(0, 0, 2 * X, 2 * Z, .5, T + .1); s.box(.17, 0, 2 * X + .95, 2 * Z + .3, T + .05, T + .5); s.ramp(X + 1.45, .1, g(X + 1.45, .1), X, .1, F, 1, .8); for (const x of [-1.75, 1.75]) s.box(x, 0, .9, 2 * Z + .5, -.2, .6); s.box(-.3, Z + .55, 1.7, .42, -.2, g(-.3, Z + .55) + .46); s.lamp(X + .45, F + 1.6, .85, .8, 9); s.lamp(-.3, 2.6, Z + 1.2, .5, 7);
  // the smallest pilot of the club
  const k = .2, n = numbers(33, { sway: 1.1, ripple: .25, foot: .6 }), c = new Spot(s.c, ...s.pos(-.6, T + 1.55, .1), s.yaw + .5), D = { col: (g, r) => (g + r) % 4 < 2 ? 0xe8b02c : 0xc8433a }, small = (gu, gv, o) => b => sew(b, (u, v) => { const [r, y] = shape(v), a = -u * TAU; return [cos(a) * r * k, y * k, sin(a) * r * k]; }, gu, gv, { ...o, col: D.col }); c.draw(small(12, 14, { cu: 3, bulge: .015 }), small(12, 7, { cu: 1 }), 4, { split: 80, skin: silk(n) });
  c.draw(steps(781, [(b, R) => { b.s(0xb98c52, .82, 0, M.weave); turned(b, [[.001, .02], [.2, .0], [.26, .03], [.33, .26], [.32, .275], [.25, .06], [.001, .05]], 20); P.leather(b, 0x5d3c26); hoop(b, 0, .27, 0, .325, .018, 24, 6); b.s(0x8a7a5c, .7, 0, M.cable); for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU; b.cyl([cos(a) * .32, .27, sin(a) * .32], [cos(a) * .34, .71, sin(a) * .34], .004, .004, 4, 0); } b.cyl([0, .02, 0], [.1, -1.1, -.1], .005, .005, 5, 0); placed(b, 0, .05, .02, .3, .85, e => cat(e, { g: 1.7, c: [0xc98a4a, 0xa05f2a, 0xf2ead8] })); }]), null, 2, { split: 60, gone: 1 });
}

// small balloons for everybody, tied to a churn full of stones: whoever wants to may let one go
const BUNCH = [-28.3, 56.85], RUBBER = [0xe02f2a, 0xf5b81c, 0x2f8fd0, 0xef5f9a, 0x47a84a, 0x8a55c0].map(h => packRGB(lin(h)));
function small(s) {
  s.draw(steps(782, [(b, R) => {
    churn(b); P.cloth(b, 0xf6efe0); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = .05 + .004 * i; rope(b, curve([[0, .64, 0], [cos(a) * r, .665, sin(a) * r], [cos(a) * r * 2.2, .60, sin(a) * r * 2.2], [cos(a) * r * 2.6, .5 - .1 * R(), sin(a) * r * 2.6]], 4), .0035, { step: .05 }); }
    b.s(0x8d8a84, .9); for (let i = 0; i < 9; i++) { const a = R() * TAU, r = .24 + .22 * R(); ball(b, [cos(a) * r, s.ground(cos(a) * r, sin(a) * r) + .02, sin(a) * r], .03 + .03 * R(), 7, 5); }
  }]), null, 2, { split: 60, gone: 1 });
  s.disc(0, 0, .18, -.2, .6, 6);
}
// where they stand, seen from the knot: one in the middle, five round it, eight round those; [way, how large]
const CLUSTER = [[0, 0, 1.3], ...Array.from({ length: 5 }, (_, i) => [.3, i / 5 * TAU, 1.16]), ...Array.from({ length: 8 }, (_, i) => [.56, (i + .4) / 8 * TAU, .98 + (i % 3) * .05])];

// ---- everything else on the green: the ring to start from, lamps on ropes, picnics, a sock for the wind, a signpost
export const POSTS = Array.from({ length: 9 }, (_, i) => { const a = lerp(-.25, Math.PI + .25, i / 8); return [cos(a) * 15.5, 42 + sin(a) * 13]; });
function green(s, g) {
  const c = new Spot(s.c, ...s.pos(0, g(0, 48), 48), s.yaw), h = (x, z) => c.ground(x, z), at = i => { const [x, z] = POSTS[i]; return [x, z - 48]; };
  c.draw(steps(790, [(b, R) => {
    POSTS.forEach((_, i) => { const [x, z] = at(i), y = h(x, z); P.larch(b, vary(0xa98a60, R, .1)); b.cyl([x, y - .3, z], [x + .02, y + 4.1, z], .065, .05, 10); P.painted(b, 0xb8322a); ball(b, [x + .02, y + 4.15, z], .085, 10, 7); P.iron(b); hoop(b, x + .02, y + 3.95, z, .06, .012, 12, 5); if (i % 2) put(b, x + .2, y + 3.45, z, 0, () => lantern(b)), P.iron(b), b.cyl([x, y + 3.62, z], [x + .24, y + 3.5, z], .012, .012, 6); tuft(b, x + .1, y, z + .05, R, { h: .3 }); });
    for (let i = 0; i < POSTS.length - 1; i++) { const [x, z] = at(i), [X, Z] = at(i + 1); string(b, [x + .02, h(x, z) + 3.98, z], [X + .02, h(X, Z) + 3.98, Z], R, { deep: .55 }); }
  }, (b, R) => {
    for (const [x, z, t] of [[-7.5, 7, .4], [-1.5, 9.2, -.1], [6.2, 7.6, -.5]]) put(b, x, h(x, z), z, t, () => { table(b, 1.7, .78, R, { col: 0xb08d60 }); blanket(b, 0, 0, 0, 1.76, .84, [0xf4efe2, 0xd98a80, 0xb8322a], R, () => .742); for (const e of [1, -1]) put(b, 0, 0, e * .8, e > 0 ? Math.PI : 0, () => bench(b, 1.6, R, { back: 0 })); mug(b, -.4, .8, .1, 0x2f62a0); mug(b, .35, .8, -.12, 0xb8322a); mug(b, .55, .8, .16, 0xe8b02c); if (t > 0) picnic(b, 0, .8, 0, .3, R); else { P.glaze(b, 0xf0e8da); turned(b, [[.05, .8], [.07, .83], [.085, .93], [.06, 1.0], [.064, 1.03]], 14, .02, .02); for (let i = 0; i < 9; i++) flower(b, .02 + (R() - .5) * .06, 1.0, .02 + (R() - .5) * .06, R, { h: .16 + R() * .1, r: .035, col: [0xf2f0ea, 0xe87a9a, 0xf0c03a, 0x7a8ad8][i % 4] }); } });
  }, (b, R) => {
    for (const [x, z, t, k] of [[-13, -9, .5, 0], [12.5, -7.5, -.7, 1], [15.5, 3, .2, 2]]) { blanket(b, x, z, t, 2.3, 1.8, [[0xf4efe2, 0xd98a80, 0xb8322a], [0xf2ecd8, 0x86a8c8, 0x2f5f9a], [0xf4efe2, 0xc9b36a, 0x6f7a34]][k], R, h); picnic(b, x, h(x, z) + .07, z, t, R); }
  }]), b => { P.larch(b, 0xa98a60); POSTS.forEach((_, i) => { const [x, z] = at(i), y = h(x, z); b.bar([x, y, z], [x, y + 4.1, z], .1); }); P.glow(b, 0xffd79a, .9); for (let i = 0; i < POSTS.length - 1; i++) { const [x, z] = at(i), [X, Z] = at(i + 1); for (let k = 0; k < 4; k++) { const t = (k + .5) / 4; b.cb(lerp(x, X, t), h(lerp(x, X, t), lerp(z, Z, t)) + 3.9 - .55 * 4 * t * (1 - t), lerp(z, Z, t), .09, .09, .09); } } }, 20, { split: 130 });
  POSTS.forEach((_, i) => { const [x, z] = at(i); c.disc(x, z, .12, h(x, z) - .3, h(x, z) + 4.2, 6); c.lamp(x + .2, h(x, z) + 3.3, z, i % 2 ? .85 : .45, 12); }); for (const [x, z, t] of [[-7.5, 7, .4], [-1.5, 9.2, -.1], [6.2, 7.6, -.5]]) { c.box(x, z, 1.75, .8, h(x, z) - .2, h(x, z) + .79, t); for (const e of [1, -1]) c.box(x + sin(t) * e * .8, z + cos(t) * e * .8, 1.6, .38, h(x, z) - .2, h(x, z) + .46, t); }
  // the ring of chalk, trodden by many feet
  s.draw(steps(791, [(b, R) => { P.gravel(b, 0xf6f3ea); for (let i = 0; i < 96; i++) { if (i % 24 > 21) continue; const a = i / 96 * TAU, e = (i + 1) / 96 * TAU, q = [.13, .16, .11, .15][i % 4], p = (x, k) => [cos(x) * k, g(cos(x) * k, sin(x) * k) + .045 + .012 * noise(x * 40, k, 1), sin(x) * k]; const r = 9.2 + .05 * (noise(i * .7, 2, 2) - .5); b.quad(p(e, r - q), p(a, r - q), p(a, r + q), p(e, r + q)); } for (let i = 0; i < 40; i++) { const a = R() * TAU, r = 9.2 + (R() - .5) * 1.6; tuft(b, cos(a) * r, g(cos(a) * r, sin(a) * r), sin(a) * r, R, { h: .2 + R() * .15, n: 8 }); } }]), null, 10, { split: 120, gone: 1 });
  const w = new Spot(s.c, ...s.pos(-56, g(-56, 4), 4), s.yaw); w.draw(steps(792, [(b, R) => {
    P.painted(b, 0xf0e4c8); b.cyl([0, -.5, 0], [0, 6.6, 0], .06, .045, 12); for (const y of [1.2, 2.6, 4.0]) { P.painted(b, 0xb8322a); b.cyl([0, y, 0], [0, y + .6, 0], .062, .058, 12, 0); } P.steel(b); ball(b, [0, 6.68, 0], .07, 10, 7); hoop(b, .32, 6.35, 0, .28, .014, 20, 6, Math.PI / 2); b.cyl([0, 6.35, 0], [.06, 6.35, 0], .014, .014, 6);
    for (let i = 0; i < 6; i++) { b.s(i % 2 ? 0xf4ead4 : 0xd2482a, .9, 0, M.cloth); skin(b, 5, 14, (u, v) => { const t = (i + u) / 6, a = -v * TAU, r = lerp(.28, .13, t), y = 6.35 - .55 * t * t; return [.34 + t * 2.3, y + cos(a) * r, sin(a) * r]; }, { both: 1 }); }
    tuft(b, .1, 0, .1, R, { h: .4 }); tuft(b, -.12, 0, .05, R, { h: .35 });
  }]), b => { P.painted(b, 0xf0e4c8); b.bar([0, 0, 0], [0, 6.6, 0], .1); b.s(0xd2482a, .9, 0, M.cloth); b.cyl([.34, 6.35, 0], [2.5, 5.9, 0], .28, .13, 7); }, 7, { split: 100 }); w.disc(0, 0, .12, -.5, 6.6, 6);
  notice(s, 'club', 3.6, g(3.6, 55.6), 55.6, -.18, 1.12, { h: 1.5, seed: 21, wood: 0xa88a60 }); guide(s, -6, g(-6, 66), 66, 2.3, [['Isle', 'isle'], ['Veil', 'veil'], ['Basins', 'basins']], { seed: 22 });
  const e = new Spot(s.c, ...s.pos(-6, g(-6, 66), 66), s.yaw); e.draw(steps(793, [(b, R) => { signpost(b, 2.3, R); tuft(b, .1, 0, 0, R, { h: .35 }); for (let i = 0; i < 9; i++) flower(b, (R() - .5) * .7, 0, (R() - .5) * .7, R, { h: .2 + R() * .15, col: [0xf2f0ea, 0xe8c23a, 0x8a6ac8][i % 3] }); }]), null, 3, { split: 90, gone: 1 });
  for (const [x, z, t, k] of [[2.6, 34.6, Math.PI, 'look'], [-3.4, 35.2, 2.7, 'point'], [-5, 24, 2.9, 'look'], [6.5, 21, 3.3, 'phone'], [-30, 6, .4, 'idle'], [24, 2, 3.0, 'look'], [-46, 26, 2.2, 'look'], [40, 27, 1.2, 'point'], [8, 58, 3.0, 'idle']]) s.body(x, g(x, z), z, t, k); for (const [x, z, t] of [[-7.5 - sin(.4) * .8, 55 - cos(.4) * .8, .4], [6.2 - sin(-.5) * .8, 55.6 - cos(-.5) * .8, -.5]]) s.body(x + .35 * cos(t), g(x, z) + .02, z - .35 * sin(t), t, 'sit', 'sit');
}
const dogs = (s, g) => { const d = new Spot(s.c, ...s.pos(9.5, g(9.5, 36), 36), s.yaw + 2.6); d.draw(steps(795, [b => dog(b, { g: 1.6 })]), null, 2, { split: 60, gone: 1 }); };

// ---- alive: the flames, the one that flies, the three on their way
const TUNE = [3, 4, 5, 5, -1, 4, 3, -1, 2, 1, -1, -1, 2, 3, 4, 4, -1, 3, 2, -1, 1, 0, -1, -1, 5, 5, 4, 3, -1, 4, 2, 3, 2, 1, -1, -1, 2, 1, 2, 3, -1, 5, 4, 2, 1, 0, -1, -1], HZ = [196, 220, 246.94, 293.66, 329.63, 392], BEAT = .36;
export function live(G) {
  const B = G.city.more.balloons, f = flames(G, B.length), pool = G.props.dynamic('vdBasket', 'vdBasketFar', 6, 60), Q = B.map((q, i) => ({ q, fire: 0, hold: 0, wait: 3 + i * 1.9, p: [...q.home], o: [...q.home, q.yaw], c: [...q.home, q.yaw] })), sounds = (i, v) => { const p = Q[i].p, c = G.P.camera.position; if (hypot(p[0] - c.x, p[1] - c.y, p[2] - c.z) < 220) G.audio.play('steam', { at: [p[0], p[1] + 3, p[2]], ref: 16, v, r: .62 }); };
  const blow = (i, s, v = .5) => { const e = Q[i]; e.hold = Math.max(e.hold, s); e.wait = Math.max(e.wait, 6); sounds(i, v); }, move = (e, x, y, z) => { const p = e.q.piece, o = p.spot; o.x = x; o.y = y; o.z = z; for (const l of p.l ?? []) if (l.o) { l.o.material.uniforms.uAt.value.set(x, y, z); l.o.geometry.boundingSphere.center.set(x, y + p.r * .3, z); } };
  const R = STAND.findIndex(q => q.fly === 'ride'), ride = Q[R]; let t = 0, up = 0, playing = 0, tl = 0;
  // the small ones at the wagon pull at their strings
  const o = new Spot({ land: G.col.land }, ...AT.meadow), knot = o.pos(BUNCH[0], o.ground(...BUNCH) + .64, BUNCH[1]), tied = CLUSTER.map((_, i) => ({ x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, q: [0, 0, 0, 1], a: (i * .37) % 1, tint: RUBBER[i % 6] }));
  const pull = () => tied.forEach((i, k) => {
    const [lean, way, s] = CLUSTER[k], X = sin(lean) * cos(way) + .10 * sin(t * .9 + k * .5) + .05 * sin(t * 2.3 + k), Z = sin(lean) * sin(way) + .10 * cos(t * .7 + k * .4) + .05 * sin(t * 1.9 + k * 2), Y = cos(lean), l = hypot(X, Y, Z), x = X / l, y = Y / l, z = Z / l;
    const c = Math.sqrt((1 + y) / 2), e = 1.27 * s; i.q[0] = z / (2 * c); i.q[1] = 0; i.q[2] = -x / (2 * c); i.q[3] = c; i.px = i.x || knot[0] + x * e; i.py = i.y || knot[1] + y * e; i.pz = i.z || knot[2] + z * e; i.x = knot[0] + x * e; i.y = knot[1] + y * e; i.z = knot[2] + z * e; G.doings.air.put('balloon', i, s);
  });
  return {
    paths: { balloon: s => { if (s > ROUND.T) return null; const p = ROUND.at(s); ride.p = [ride.q.home[0] + p[0], ride.q.home[1] + p[1], ride.q.home[2] + p[2]]; if (s < 62 ? s % 5.5 < tl % 5.5 : s % 13 < tl % 13) blow(R, s < 62 ? 2.6 : 1.2, .8); tl = s; return [ride.p[0], ride.p[1] + .1, ride.p[2]]; } },
    on: { balloon: n => { up = n; tl = 5.4; if (!n) ride.p = [...ride.q.home]; } },
    // the organ: every lever lights one of them and sounds its horn; it plays a small tune of its own
    run: { fireorgan: () => { let s = 0, k = -1; playing = 1; const over = () => { playing = 0; }; return { update(dt) { s += dt; const n = Math.floor(s / BEAT); if (n > k) { k = n; const i = TUNE[n]; if (i >= 0) { const e = Q[i], p = e.p; blow(i, .34, .22); G.audio.note('pipe', HZ[i], BEAT * (TUNE[n + 1] < 0 ? 2.6 : 1.25), { at: [p[0], p[1] + 6, p[2]], ref: 40, v: .9 }); G.audio.note('horn', HZ[i] / 2, .5, { ref: 40, v: .25 }); } if (n === TUNE.length + 1) for (let j = 0; j < 6; j++) { blow(j, 1.6, .4); if (j % 2 < 1) G.audio.note('pipe', HZ[j], 2.4, { at: [Q[j].p[0], Q[j].p[1] + 6, Q[j].p[2]], ref: 40, v: .8 }); } } if (n > TUNE.length + 7) { over(); return true; } return false; }, stop: over }; } },
    update(dt) {
      t += dt; const night = G.U.uNight.value, cam = G.P.camera.position;
      Q.forEach((e, i) => {
        const { q } = e, n = q.n; if (q.fly && q.fly !== 'ride') { const p = drift(q.fly, t); e.p[0] = p[0]; e.p[1] = p[1]; e.p[2] = p[2]; }
        if (!playing && !(up && i === R) && (e.wait -= dt) < 0) { e.wait = night > .5 ? 5 + G.R() * 6 : 11 + G.R() * 16; e.hold = .7 + G.R() * (night > .5 ? 2.2 : 1.1); sounds(i, .35); }
        e.hold -= dt; const goal = e.hold > 0 ? 1 : 0; e.fire += (goal - e.fire) * Math.min(1, dt * (goal ? 13 : 4)); const w = e.fire * (.86 + .14 * sin(t * 37 + i) * sin(t * 23)); n.uFire.value.x = w;
        if (q.fly) { const a = n.uWas.value; a.set(e.c[0], e.c[1], e.c[2]); move(e, e.p[0], e.p[1], e.p[2]); e.o[0] = e.c[0]; e.o[1] = e.c[1]; e.o[2] = e.c[2]; e.c[0] = e.p[0]; e.c[1] = e.p[1]; e.c[2] = e.p[2]; const d = hypot(cam.x - e.p[0], cam.y - e.p[1], cam.z - e.p[2]); if (d < 2600) pool.push(e.c, e.o, q.tint, .5, d > 60); }
        f.u[i].set(e.p[0], e.p[1] + 2.42, e.p[2], w > .02 ? w : 0);
      }); pool.flush(); if (G.doings && hypot(cam.x - knot[0], cam.z - knot[2]) < 110) pull();
    },
    dispose() { f.o.parent?.remove(f.o); f.o.geometry.dispose(); f.o.material.dispose(); }
  };
}
