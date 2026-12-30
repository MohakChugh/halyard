// The market of Valdorne: little houses of wood with a shingle roof, a row of bulbs under the eaves and a counter one can hardly look over when one is five.
// In them: hearts of gingerbread, candles, wooden toys, melted cheese, woollen caps, and one that is no house at all but a stove for chestnuts that looks like a steam engine.
// Every one stands round its middle, the counter looks to +z, y = 0 is the ground.
import { rng } from '../../core/util.js';
import * as F from './valdorne_fine.js';
import * as P from './valdorne_pens.js';
import * as Q from './valdorne_parts.js';
import { OUT, heart, jar, known, letters, plate, round, set, tag } from './valdorne_goods.js';
import { ball, hoop, tube, turned } from './valdorne_shapes.js';
const { sin, cos, TAU, lerp, vary, bev, beam, skin, boards } = F, { put } = Q, { PI, floor } = Math;
const wood = (b, R, t = 0xa87c50, k = .12) => P.planed(b, vary(t, R, k)), old = (b, R, t = 0x9a7c5c) => P.larch(b, vary(t, R, .13));

const W = 1.2, D = .78, EAVE = 2.22, RIDGE = 2.98, OVER = 1.18, HALF = 1.52;
// the little house: trim is the colour of its painted parts, name what is written over the counter, sign a figure sawn from wood
function hut(b, R, { trim = 0xb8322a, cloth = 0xf4eee0, name, sign, body = 0x9a7450 }) {
  // floor and posts
  boards(b, [-W, .1, D], [2 * W, 0, 0], [0, 0, -2 * D], .19, .035, R, { pen: () => old(b, R, 0x8a7258) });
  for (const x of [-W, W]) for (const z of [-D, D]) { wood(b, R, body); bev(b, x - .055, 0, z - .055, x + .055, EAVE + .03, z + .055, .012, 'y'); }
  // walls: boards upright at the back, boards one over the other at the sides, with a heart to look through
  boards(b, [-W + .03, .1, -D - .01], [0, EAVE - .12, 0], [2 * W - .06, 0, 0], .17, .026, R, { pen: () => wood(b, R, body), back: true });
  for (const s of [1, -1]) {
    const O = s > 0 ? [W + .012, .1, D - .04] : [-W - .012, .1, -D + .04], V = [0, 0, s > 0 ? -2 * D + .08 : 2 * D - .08];
    boards(b, O, V, [0, .92, 0], .155, .026, R, { pen: () => wood(b, R, body), back: true });
    set(b, s * (W + .004), 1.62, 0, s * PI / 2, 0, 0, 1, () => { wood(b, R, body); plate(b, [[-D + .05, -.58], [D - .05, -.58], [D - .05, .56], [-D + .05, .56]], .026, .004, [heart(.2, 22, 0, 0).slice().reverse()]); });
    P.painted(b, 0xf0ebe0); for (const z of [-D, D]) bev(b, s * (W + .03) - .012, .1, z - .06, s * (W + .03) + .012, EAVE, z + .06, .005);
  }
  // front: a wall as high as the counter with a painted frame, the counter, a beam above
  boards(b, [W - .05, .1, D + .012], [0, .82, 0], [-2 * W + .1, 0, 0], .15, .026, R, { pen: () => P.painted(b, vary(trim, R, .06)) });
  P.painted(b, 0xf0ebe0); for (const y of [.12, .86]) bev(b, -W, y, D + .022, W, y + .07, D + .046, .006); for (const x of [-W, -.4, .4, W]) bev(b, x - .035, .12, D + .022, x + .035, .9, D + .048, .006);
  wood(b, R, 0xb98a5a, .05); bev(b, -W - .1, .93, D - .3, W + .1, .975, D + .3, .012); for (const x of [-.8, 0, .8]) beam(b, [x, .7, D + .03], [x, .93, D + .24], .04, .05, .008);
  wood(b, R, body); bev(b, -W, 2.02, D - .05, W, EAVE, D + .05, .012);
  // the roof: rafters, boards, shingles, sawn boards at the gables
  for (const x of [-W, 0, W]) for (const s of [1, -1]) { wood(b, R, body); beam(b, [x, RIDGE - .09, 0], [x, EAVE - .1, s * OVER], .06, .09, .01); } wood(b, R, body); beam(b, [-HALF, RIDGE - .06, 0], [HALF, RIDGE - .06, 0], .09, .11, .012);
  for (const s of [1, -1]) {
    const up = RIDGE - EAVE; b.s(0x7a5c40, .9); b.quad([-s * HALF, RIDGE - .05, 0], [s * HALF, RIDGE - .05, 0], [s * HALF, EAVE - .05, s * OVER], [-s * HALF, EAVE - .05, s * OVER]);
    F.shingles(b, [-s * HALF, EAVE - .02, s * (OVER + .04)], [s * 2 * HALF, 0, 0], [0, up, -s * OVER], R, { row: .26, w: .24, t: .024, lift: .028, pen: () => P.shake(b, vary(0x8f8374, R, .16), { moss: .25 }) });
    // under the gable: upright boards, and before them a sawn edge
    for (const e of [1, -1]) { P.painted(b, vary(trim, R, .06)); const p = t => [e * (HALF + .015), lerp(EAVE - .06, RIDGE + .03, t), s * lerp(OVER + .04, 0, t)]; for (let i = 0; i < 6; i++) { const a = p(i / 6), c = p((i + 1) / 6); beam(b, a, c, .028, .13, .006); const m = F.mix(a, c, .5); b.cyl([m[0] - e * .014, m[1] - .085, m[2]], [m[0] + e * .014, m[1] - .085, m[2]], .05, .05, 9, 3); } }
  }
  for (const e of [1, -1]) for (let i = 0; i < 9; i++) { const z = lerp(-D + .08, D - .08, i / 8), h = (RIDGE - EAVE) * (1 - Math.abs(z) / OVER); wood(b, R, body); bev(b, e * W - .013, EAVE - .08, z - .082, e * W + .013, EAVE + h - .06, z + .082, .004); }
  // the shutter that shades the counter
  for (let i = 0; i < 9; i++) { P.canvas(b, i & 1 ? trim : cloth); const x0 = -W + i * 2 * W / 9, x1 = x0 + 2 * W / 9; skin(b, 1, 4, (u, v) => [lerp(x1, x0, u), 2.13 - v * .36 - .05 * sin(v * PI), D + .06 + v * .82]); skin(b, 3, 1, (u, v) => [lerp(x1, x0, u), 1.77 - v * (.07 + .06 * sin(u * PI)), D + .885]); }
  P.iron(b, 0x3a3e40); for (const s of [1, -1]) { b.bar([s * W, 1.5, D + .05], [s * W, 1.78, D + .87], .016); } b.cyl([-W, 1.775, D + .88], [W, 1.775, D + .88], .012, .012, 6);
  // bulbs and flowers under the eaves
  const y = x => EAVE - .1 - .05 * sin((x / HALF * 4 % 1 + 1) % 1 * PI); b.s(0x1f2a22, .9); for (let i = 0; i < 18; i++) { const a = -HALF + i * HALF / 9, c = a + HALF / 9; b.bar([a, y(a), OVER + .09], [c, y(c), OVER + .09], .009); }
  for (let i = 0; i < 13; i++) { const x = -HALF + .1 + i * (2 * HALF - .2) / 12; b.s(0x22282a, .7); b.cyl([x, y(x), OVER + .09], [x, y(x) - .035, OVER + .09], .014, .014, 6); P.jar(b, [0xffd9a0, 0xffd9a0, 0xffb060, 0xffe2b8][i % 4]); ball(b, [x, y(x) - .06, OVER + .09], [.026, .032, .026], 8, 6); }
  // the lantern inside, and what the house is called
  put(b, 0, RIDGE - .34, .1, 0, () => Q.lantern(b, { k: 1.2 })); wood(b, R, 0x6a4a30, .04); bev(b, -.62, 2.26, D + .42, .62, 2.52, D + .455, .008); P.iron(b); for (const s of [1, -1]) b.bar([s * .5, 2.5, D + .43], [s * .5, 2.72, D + .15], .012);
  b.s(0xf2dfae, .5); letters(b, name, 0, 2.33, D + .457, .12, { w: .17, t: .008 }); if (sign) put(b, 0, RIDGE + .02, 0, 0, () => { P.painted(b, trim); plate(b, sign.map(p => [p[0] * .5, p[1] * .5]), .035, .006); });
}
// the same from afar: walls, roof, the coloured cloth, light in the opening
const far = (trim, body = 0x8a6a4a) => b => {
  b.s(body, .85); b.box(-W, 0, -D, W, .95, D, 'b'); b.box(-W, .95, -D, W, 2.2, -D + .06, 'b'); for (const s of [1, -1]) b.box(s > 0 ? W - .05 : -W, .95, -D, s > 0 ? W : -W + .05, 2.2, D, 'b');
  b.s(0xb98a5a, .7); b.box(-1.3, .93, .48, 1.3, .98, 1.08); b.s(0x857a6c, .95); for (const s of [1, -1]) { b.quad([-s * HALF, EAVE - .04, s * 1.2], [s * HALF, EAVE - .04, s * 1.2], [s * HALF, RIDGE, 0], [-s * HALF, RIDGE, 0]); b.quad([-s * HALF, RIDGE - .08, 0], [s * HALF, RIDGE - .08, 0], [s * HALF, EAVE - .12, s * 1.2], [-s * HALF, EAVE - .12, s * 1.2]); }
  for (const s of [1, -1]) { b.s(trim, .7); const p = [[s * HALF, EAVE - .05, 1.2], [s * HALF, RIDGE, 0], [s * HALF, EAVE - .05, -1.2]]; s > 0 ? b.tri(p[0], p[2], p[1]) : b.tri(p[2], p[0], p[1]); }
  P.canvas(b, trim); b.quad([-W, 1.72, D + .88], [W, 1.72, D + .88], [W, 2.12, D + .06], [-W, 2.12, D + .06]); P.glow(b, 0xffc98a, .7); b.quad([-W + .06, 1.0, -D + .08], [W - .06, 1.0, -D + .08], [W - .06, 2.1, -D + .08], [-W + .06, 2.1, -D + .08]);
  P.glow(b, 0xffd9a0, 1); for (let i = 0; i < 7; i++) b.box(-1.4 + i * .467 - .03, 2.08, 1.24, -1.4 + i * .467 + .03, 2.14, 1.3); };
// two shelves at the back wall
const shelves = (b, R, y0 = 1.2, y1 = 1.62) => { for (const y of [y0, y1]) { wood(b, R, 0xb08656, .05); bev(b, -W + .06, y - .03, -D + .03, W - .06, y, -D + .3, .005); for (const x of [-.9, 0, .9]) beam(b, [x, y - .17, -D + .04], [x, y - .03, -D + .24], .025, .03, .005); } };
const TOP = .976;

// ---- hearts of gingerbread with sugar on them, and jars full of sweets
known('vmHearts', b => { const R = rng(701), K = [[0xd8342e, 0xf4e6d4], [0xf0b832, 0xe88a2a], [0x7ab648, 0xd6e06a], [0xe87aa0, 0xf4c6d6], [0x5a3420, 0x7c4a2c], [0x58a0c8, 0xe9eef0]]; hut(b, R, { trim: 0xb8322a, name: 'LEBKUCHEN', sign: heart(.62, 24, 0, .62) }); shelves(b, R);
  const cake = (x, y, z, s, k, tilt = 0) => set(b, x, y, z, (R() - .5) * .3, 0, tilt, 1, () => { b.s(vary(0x8a4e26, R, .1), .8); plate(b, heart(s, 20), .028, .008); b.s([0xf7f1e6, 0xf2b8c8, 0xf0d060][k % 3], .7); const l = heart(s * .8, 18); tube(b, [...l, l[0]].map(p => [p[0], p[1], .018]), .0065, 4, 0); for (let i = 0; i < 5; i++) { b.s([0xd8342e, 0x5aa04a, 0xf0c030, 0x4a86c0, 0xe86a9a][(i + k) % 5], .5); ball(b, [(i - 2) * s * .27, s * (i & 1 ? .08 : -.12), .016], [.013, .013, .008], 6, 4); } });
  for (let i = 0; i < 9; i++) { const x = -1.02 + i * .255, s = i % 3 === 1 ? .125 : .095, y = 1.84 - (i % 2) * .03; b.s(0xb8322a, .8); b.bar([x - .04, 2.03, D - .02], [x, y - .01, D + .0], .005); b.bar([x + .04, 2.03, D - .02], [x, y - .01, D], .005); cake(x, y - s * .85, D + .01, s, i); }
  for (let i = 0; i < 10; i++) jar(b, -.98 + i * .22, 1.2, -D + .17, .078, .26, R, K[i % 6]); for (let i = 0; i < 8; i++) jar(b, -.92 + i * .262, 1.62, -D + .17, .085, .2, R, K[(i * 5 + 2) % 6], 0xb8322a);
  // on the counter: a tray of small ones, a house of gingerbread, a glass of sugar sticks
  P.planed(b, 0x9a6c40); bev(b, -1.05, TOP, D - .2, -.35, TOP + .02, D + .22, .005); for (let i = 0; i < 12; i++) set(b, -.98 + (i % 6) * .112, TOP + .034, D - .1 + floor(i / 6) * .2, (R() - .5) * .5, -PI / 2, 0, 1, () => { b.s(vary(0x8a4e26, R, .12), .8); plate(b, i % 3 ? heart(.05, 14) : round(.045, 12), .022, .005); b.s(0xf7f1e6, .7); ball(b, [0, .004, .012], [.013, .013, .006], 6, 4); });
  put(b, .1, TOP, D + .02, .3, () => { b.s(0x8a4e26, .8); bev(b, -.15, 0, -.11, .15, .17, .11, .008); b.s(0xf7f1e6, .7); for (const s of [1, -1]) { set(b, 0, .27, 0, 0, s * -.72, 0, 1, () => bev(b, -.18, -.005, s > 0 ? 0 : -.18, .18, .02, s > 0 ? .18 : 0, .006)); b.s(0xf7f1e6, .7); } for (let i = 0; i < 9; i++) { b.s([0xd8342e, 0x5aa04a, 0xf0c030][i % 3], .5); ball(b, [-.14 + i * .035, .172, .116], .012, 6, 4); } b.s(0x5a2f18, .8); bev(b, -.03, 0, .108, .03, .1, .116, .002); });
  b.s(0xe8f0f0, .05); turned(b, [[.05, TOP], [.055, TOP + .01], [.055, TOP + .13], [.05, TOP + .13]], 14, .55, D + .05); for (let i = 0; i < 9; i++) { const a = i * 2.4; b.s(i & 1 ? 0xd8342e : 0xf4eee0, .4); tube(b, [[.55 + cos(a) * .02, TOP + .01, D + .05 + sin(a) * .02], [.55 + cos(a) * .045, TOP + .22, D + .05 + sin(a) * .045], [.55 + cos(a) * .075, TOP + .25, D + .05 + sin(a) * .075], [.55 + cos(a) * .09, TOP + .22, D + .05 + sin(a) * .09]], .008, 5, 0); }
  jar(b, .8, TOP, D - .02, .075, .24, R, K[3]); jar(b, .98, TOP, D + .06, .07, .2, R, K[1], 0xb8322a); tag(b, -.7, TOP + .02, D + .2, .13);
}, far(0xb8322a), 420, .07);

// ---- candles of every colour, lanterns, stars of folded paper with a light in them
known('vmCandle', b => { const R = rng(709), C = [0xb8322a, 0xf2e6c8, 0x2f6a55, 0xd99a2c, 0x3a5a8a, 0xe8c8b0, 0x7a2a4a]; hut(b, R, { trim: 0x2f5f4a, name: 'KERZEN', sign: OUT.fir }); shelves(b, R);
  const candle = (x, y, z, r, h, c, lit) => { b.s(vary(c, R, .07), .45); turned(b, [[r, y], [r * 1.01, y + h * .97], [r * .8, y + h], [.001, y + h - .004]], 11, x, z); if (lit) { P.jar(b, 0xffd090); turned(b, [[.001, y + h + .004], [.009, y + h + .02], [.007, y + h + .036], [.001, y + h + .058]], 7, x, z); } else { b.s(0x2a2420, .9); b.bar([x, y + h - .005, z], [x + .002, y + h + .018, z], .003); } };
  const star = (x, y, z, r, c) => { P.jar(b, c); for (let i = 0; i < 14; i++) { const v = 1 - (i + .5) / 7, a = i * 2.4, q = Math.sqrt(1 - v * v), n = [cos(a) * q, v, sin(a) * q]; b.cyl([x + n[0] * r * .3, y + n[1] * r * .3, z + n[2] * r * .3], [x + n[0] * r, y + n[1] * r, z + n[2] * r], r * .24, .002, 4, 0); } b.s(0x3a3a3a, .8); b.bar([x, y + r * .8, z], [x, 2.05, z], .004); };
  star(-.75, 1.72, D - .05, .19, 0xffc070); star(0, 1.78, D - .1, .15, 0xff9a70); star(.72, 1.7, D - .05, .2, 0xffe0a0);
  for (let i = 0; i < 13; i++) candle(-1.0 + i * .167, 1.2, -D + .15 + (i & 1) * .06, .035 + R() * .015, .14 + R() * .14, C[i % 7], i % 4 === 1); for (let i = 0; i < 11; i++) candle(-.98 + i * .196, 1.62, -D + .16, .045, .1 + R() * .12, C[(i * 3 + 1) % 7], i % 5 === 2);
  for (let i = 0; i < 16; i++) candle(-1.05 + (i % 8) * .1, TOP, D - .15 + floor(i / 8) * .16, .026, .1 + (i % 3) * .05, C[(i * 2) % 7], i % 5 === 0); for (const [x, z, k] of [[.05, .02, 1], [.32, .12, .85]]) put(b, x, TOP + .46 * k, D + z, .4, () => Q.lantern(b, { k }));
  // balls of beeswax, and a wreath with four of them
  for (let i = 0; i < 5; i++) { b.s(vary(0xe0a83a, R, .1), .5); ball(b, [.6 + (i % 3) * .09, TOP + .04 + (i > 2 ? .06 : 0), D - .1 + (i > 2 ? .04 : (i % 2) * .07)], .042, 10, 7); } b.s(0x2f4a2a, .9); hoop(b, .88, TOP + .04, D + .1, .13, .034, 16, 6); Q.leaves(b, Array.from({ length: 34 }, (_, i) => { const a = i * 2.4; return [.88 + cos(a) * (.13 + (R() - .5) * .06), TOP + .055 + R() * .02, D + .1 + sin(a) * (.13 + (R() - .5) * .06)]; }), R, { size: .05, light: .7 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; candle(.88 + cos(a) * .13, TOP + .06, D + .1 + sin(a) * .13, .024, .1, 0xb8322a, i < 3); }
}, far(0x2f5f4a), 420, .07);

// ---- toys cut from wood: cows, bears, horses on wheels, a train along the edge, puppets on a string
known('vmToys', b => { const R = rng(719), C = [0xd8342e, 0x2f6fa8, 0xf0c030, 0x3f8a4a, 0xe87a2a]; hut(b, R, { trim: 0x2f5f8a, name: 'SPIELZEUG', sign: OUT.horse }); shelves(b, R);
  const beastOf = (k, x, y, z, s, c, wheels) => put(b, x, y, z, (R() - .5) * .4, () => { P.planed(b, vary(c, R, .1)); const o = wheels ? .028 : 0; set(b, 0, o, 0, 0, 0, 0, 1, () => plate(b, OUT[k].map(p => [p[0] * s, p[1] * s]), .03, .005)); b.s(0x1c1410, .5); if (wheels) { P.planed(b, vary(0xc99a62, R, .08)); bev(b, -s * .45, .02, -.03, s * .45, .034, .03, .004); for (const e of [1, -1]) for (const q of [1, -1]) { b.s(C[floor(R() * 5)], .5); b.cyl([e * s * .33, .022, q * .036], [e * s * .33, .022, q * .052], .022, .022, 10, 3); } } });
  const L = ['cow', 'bear', 'horse', 'pig', 'ibex', 'marmot']; for (let i = 0; i < 8; i++) beastOf(L[i % 6], -.92 + i * .262, 1.2, -D + .16, .2, [0xd9b078, 0x8a5a34, 0xe6c48c, 0xe8b0a0, 0xb0885a, 0xa8784a][i % 6], i % 2); for (let i = 0; i < 7; i++) beastOf(L[(i * 5 + 1) % 6], -.86 + i * .29, 1.62, -D + .16, .22, [0xc8342a, 0x3a6ea5, 0xe0b03a, 0x4a8a5a][i % 4], 1);
  // the train on the counter
  for (let i = 0; i < 5; i++) put(b, -.95 + i * .2, TOP, D + .14, 0, () => { P.painted(b, C[i]); if (i) { bev(b, -.085, .03, -.045, .085, .1, .045, .006); if (i & 1) for (let k = 0; k < 4; k++) { b.s([0xf0c030, 0xd8342e, 0x3f8a4a, 0xe9e2d4][k], .5); ball(b, [-.055 + k * .036, .112, 0], .018, 7, 5); } } else { bev(b, .0, .03, -.045, .085, .15, .045, .006); b.cyl([-.09, .07, 0], [.01, .07, 0], .036, .036, 12, 1); b.cyl([-.065, .1, 0], [-.065, .15, 0], .013, .018, 8, 2); b.s(0xf0c030, .5); b.cyl([-.1, .07, 0], [-.09, .07, 0], .038, .038, 12, 3); } for (const e of [1, -1]) for (const q of [1, -1]) { b.s(0x2a2622, .6); b.cyl([e * .05, .024, q * .046], [e * .05, .024, q * .06], .024, .024, 10, 3); } });
  // spinning tops, building blocks, nine pins, a doll that nods
  for (let i = 0; i < 4; i++) set(b, .2 + i * .1, TOP + .002, D - .08 + (i & 1) * .08, 0, .3, .2, 1, () => { b.s(C[i], .4); turned(b, [[.001, 0], [.02, .03], [.04, .05], [.036, .062], [.008, .07], [.006, .1], [.001, .102]], 12); }); for (let i = 0; i < 9; i++) put(b, .66 + (i % 3) * .062 + (i > 5 ? .03 : 0), TOP + (i > 5 ? .056 : 0), D - .06 + (i < 6 ? floor(i / 3) * .064 : .03), (R() - .5) * .2, () => { P.painted(b, C[i % 5]); bev(b, -.027, 0, -.027, .027, .054, .027, .004); });
  for (let i = 0; i < 5; i++) { b.s([0xd8342e, 0xf4eee0, 0x3f8a4a, 0xf0c030, 0x2f6fa8][i], .5); const x = .95 + (i % 3) * .06, z = D - .1 + floor(i / 3) * .08; turned(b, [[.018, TOP], [.024, TOP + .02], [.02, TOP + .08], [.012, TOP + .1], [.001, TOP + .1]], 10, x, z); b.s(0xe8c49a, .6); ball(b, [x, TOP + .115, z], .017, 8, 6); }
  for (let i = 0; i < 5; i++) { const x = -.85 + i * .42, y = 1.7; b.s(0xe9e2d4, .8); b.bar([x, 2.03, D - .04], [x, y + .16, D - .04], .003); put(b, x, y, D - .04, (R() - .5) * .8, () => { P.painted(b, C[i]); turned(b, [[.001, -.07], [.045, -.065], [.03, .03], [.018, .05], [.001, .055]], 10); b.s(0xe8c49a, .6); ball(b, [0, .085, 0], .036, 10, 7); P.painted(b, C[(i + 2) % 5]); turned(b, [[.042, .1], [.04, .106], [.001, .17]], 10); P.planed(b, 0xc99a62); for (const s of [1, -1]) { b.bar([s * .03, .03, 0], [s * .09, .07 + (i & 1) * -.06, .01], .012); b.bar([s * .018, -.06, 0], [s * .03, -.15, .01 * i], .012); } }); }
}, far(0x2f5f8a), 420, .07);

// ---- cheese melted at a fire: half a wheel under a hot iron, bread, pickles, a pot of tea that steams
known('vmCheese', b => { const R = rng(727); hut(b, R, { trim: 0xc98a2a, name: 'RACLETTE', sign: OUT.cow }); shelves(b, R);
  const wheel = (x, y, z, r, h, c) => { P.dressed(b, vary(c, R, .08), { size: .5 }); turned(b, [[r * .97, y], [r, y + .012], [r, y + h - .012], [r * .97, y + h], [.001, y + h]], 22, x, z); }; for (let i = 0; i < 5; i++) wheel(-.88 + i * .44, 1.2, -D + .19, .16, .1, [0xd69a34, 0xc98a2c, 0xe8c25a, 0xb86a28, 0xe0a93a][i]); for (let i = 0; i < 4; i++) { wheel(-.8 + i * .5, 1.62, -D + .19, .17, .09, 0xd69a34); wheel(-.79 + i * .5, 1.71, -D + .19, .15, .09, 0xc98a2c); }
  // the stand: a bent arm holds the hot iron over the cut
  P.iron(b, 0x2a2c2e); bev(b, -.75, TOP, D - .14, -.2, TOP + .02, D + .16, .005); b.cyl([-.7, TOP, D - .1], [-.7, TOP + .42, D - .1], .013, .013, 8); tube(b, F.curve([[-.7, TOP + .4, D - .1], [-.62, TOP + .44, D - .06], [-.47, TOP + .4, D + .02]], 4), .012, 6); bev(b, -.62, TOP + .34, D - .06, -.32, TOP + .38, D + .1, .006); P.glow(b, 0xff6a20, .9); b.quad([-.6, TOP + .338, D + .09], [-.34, TOP + .338, D + .09], [-.34, TOP + .338, D - .05], [-.6, TOP + .338, D - .05].map((v, i) => v));
  P.dressed(b, 0xc98a2c, { size: .5 }); const N = 14, h0 = TOP + .05; for (let i = 0; i < N; i++) { const a = PI + i / N * PI, e = a + PI / N, p = (g, z) => [-.47 + cos(g) * .17, TOP + .24 + sin(g) * .17, z]; b.quad(p(a, D + .07), p(e, D + .07), p(e, D - .03), p(a, D - .03)); b.tri([-.47, TOP + .24, D + .07], p(a, D + .07), p(e, D + .07)); } void h0; b.s(0xf6d878, .25); skin(b, 8, 2, (u, v) => [-.64 + u * .34, TOP + .242 + .006 * sin(u * 9), D - .03 + v * .1]); b.s(0xf6d060, .2); tube(b, F.curve([[-.36, TOP + .24, D + .07], [-.33, TOP + .2, D + .1], [-.33, TOP + .1, D + .11], [-.32, TOP + .04, D + .12]], 4), t => .02 - .008 * t, 7);
  for (const [x, z] of [[-.28, .16], [.0, .12], [.2, .18]]) { P.glaze(b, 0xf6f2ea); turned(b, [[.07, TOP + .004], [.12, TOP + .014], [.122, TOP + .02], [.001, TOP + .012]], 20, x, D + z); b.s(0xf0c850, .3); ball(b, [x, TOP + .02, D + z], [.06, .016, .05], 10, 5); b.s(0xd9b478, .7); for (let i = 0; i < 3; i++) ball(b, [x + .05 - i * .035, TOP + .028, D + z - .05], [.022, .017, .017], 7, 5); b.s(0x5a7a3a, .5); ball(b, [x - .06, TOP + .024, D + z + .04], [.03, .01, .01], 6, 4); }
  // bread, a jar of pickles, the pot
  for (let i = 0; i < 4; i++) set(b, .45 + i * .035, TOP + .05 + i * .012, D - .12, .3, 0, .3, 1, () => { b.s(vary(0xb0733a, R, .1), .8); ball(b, [0, 0, 0], [.11, .055, .06], 11, 7); }); jar(b, .72, TOP, D - .08, .07, .22, R, [0x7a9a4a, 0x8aa85a]); P.copper(b, 0xb8623a); turned(b, [[.1, TOP], [.13, TOP + .02], [.14, TOP + .12], [.12, TOP + .2], [.125, TOP + .21], [.04, TOP + .235], [.02, TOP + .26], [.001, TOP + .262]], 20, .97, D - .02); tube(b, F.curve([[.85, TOP + .1, D + .02], [.78, TOP + .14, D + .05], [.75, TOP + .2, D + .06]], 3), .018, 7); hoop(b, .97, TOP + .22, D - .02, .1, .008, 14, 5, 0, 0, PI);
  for (let i = 0; i < 5; i++) { const x = .5 + i * .07; P.glaze(b, [0xb8322a, 0xf4eee0, 0x2f5f8a][i % 3]); turned(b, [[.03, TOP], [.033, TOP + .01], [.034, TOP + .075], [.03, TOP + .075], [.028, TOP + .03]], 11, x, D + .2); hoop(b, x + .036, TOP + .04, D + .2, .02, .005, 8, 4, 0); } b.s(0x8a6a4a, .9); for (let i = 0; i < 5; i++) { const x = -.9 + i * .28; tube(b, [[x, 2.03, D - .1], [x + .01, 1.86, D - .1], [x + .02, 1.7, D - .1]], .026, 7); }
}, far(0xc98a2a), 420, .07);

// ---- what grandmothers knit: caps with a bobble on pegs, socks on a line, mittens, balls of wool in a basket
known('vmWool', b => { const R = rng(733), C = [0xb8322a, 0x2f5f8a, 0xe9e2d4, 0x3f7a5a, 0xd99a2c, 0x7a3a5a, 0x8a8f94]; hut(b, R, { trim: 0x7a3a4a, name: 'WOLLE', sign: OUT.ibex }); shelves(b, R, 1.24, 1.66);
  const cap = (x, y, z, i, k = 1) => { const c = C[i % 7], c2 = C[(i + 2) % 7]; skin(b, 14, 6, (u, v) => { const a = -u * TAU, r = v < .01 ? .105 : v < .2 ? .112 : .108 * cos((v - .2) / .8 * PI / 2) ** .7; return [x + cos(a) * r * k, y + v * .19 * k, z + sin(a) * r * k]; }, { pen: (u, v, q, j) => P.wool(b, j < 1 ? c2 : j === 3 ? (q & 1 ? c2 : c) : c) }); P.wool(b, c2); ball(b, [x, y + .2 * k, z], .038 * k, 8, 6); };
  for (let i = 0; i < 8; i++) cap(-.95 + i * .27, 1.24, -D + .17, i); for (let i = 0; i < 7; i++) { P.wool(b, vary(C[(i * 3 + 1) % 7], R, .06)); const x = -.86 + i * .29; for (let k = 0; k < 3; k++) { P.wool(b, vary(C[(i * 3 + k) % 7], R, .06)); bev(b, x - .11, 1.66 + k * .06, -D + .06, x + .11, 1.715 + k * .06, -D + .28, .02); } }
  // socks and mittens on a line across the opening
  const y = x => 1.98 - .05 * cos(x / W * PI / 2); b.s(0xe9e2d4, .8); for (let i = 0; i < 10; i++) { const a = -W + .06 + i * .228; b.bar([a, y(a), D - .06], [a + .228, y(a + .228), D - .06], .005); }
  for (let i = 0; i < 9; i++) { const x = -1.0 + i * .25, Y0 = y(x) - .005, c = C[(i * 2) % 7], c2 = C[(i * 2 + 3) % 7]; P.planed(b, 0xd9b478); bev(b, x - .008, Y0 - .03, D - .075, x + .008, Y0 + .02, D - .045, .003); if (i % 3 === 2) { P.wool(b, c); set(b, x, Y0 - .19, D - .06, 0, 0, 0, 1, () => { plate(b, [[-.045, 0], [-.02, -.03], [.03, -.028], [.045, .01], [.045, .06], [.08, .04], [.092, .062], [.05, .11], [.045, .19], [-.045, .19]], .026, .009); P.wool(b, c2); bev(b, -.05, .15, -.018, .05, .185, .018, .008); }); } else { P.wool(b, c); set(b, x, Y0 - .26, D - .06, 0, 0, 0, 1, () => { plate(b, [[-.035, .04], [-.03, .005], [.02, -.01], [.1, -.005], [.12, .025], [.1, .06], [.045, .075], [.035, .12], [.035, .26], [-.035, .26]], .026, .01); P.wool(b, c2); bev(b, -.041, .2, -.019, .041, .225, .019, .008); bev(b, -.041, .15, -.018, .041, .165, .018, .007); }); } }
  // on the counter: jumpers folded, a basket full of wool with two needles, a sheep made of felt
  for (let i = 0; i < 5; i++) { P.wool(b, vary(C[i], R, .06)); bev(b, -1.02, TOP + i * .05, D - .16, -.68, TOP + .046 + i * .05, D + .14, .018); } cap(-.45, TOP, D + .06, 4); cap(-.2, TOP, D + .02, 0); cap(.04, TOP, D + .1, 3);
  b.s(0xb88a52, .9); turned(b, [[.15, TOP], [.18, TOP + .02], [.2, TOP + .14], [.215, TOP + .16], [.19, TOP + .16], [.17, TOP + .05]], 18, .42, D + .02); for (let i = 0; i < 7; i++) { const a = i * 2.4, q = i ? .1 : 0; P.wool(b, C[i]); const p = [.42 + cos(a) * q, TOP + .15 + (i ? 0 : .05), D + .02 + sin(a) * q]; ball(b, p, .062, 10, 7); P.wool(b, vary(C[i], R, .2)); for (let k = 0; k < 3; k++) hoop(b, p[0], p[1], p[2], .0615, .0045, 14, 3, k * 1.05); } b.s(0xd9dcdc, .3); for (const s of [1, -1]) b.bar([.42 + s * .02, TOP + .2, D], [.42 + s * .2, TOP + .42, D + .05], .006);
  put(b, .92, TOP, D + .04, -.5, () => { P.wool(b, 0xf2ece0); for (let i = 0; i < 16; i++) { const v = 1 - (i + .5) / 8, a = i * 2.4, q = Math.sqrt(1 - v * v); ball(b, [cos(a) * q * .085, .12 + v * .055, sin(a) * q * .06], .04, 7, 5); } P.wool(b, 0x2a2624); ball(b, [.11, .15, 0], [.04, .034, .03], 9, 6); for (const [x, z] of [[.05, .03], [.05, -.03], [-.05, .03], [-.05, -.03]]) b.cyl([x, 0, z], [x, .08, z], .012, .012, 6); });
}, far(0x7a3a4a), 420, .07);
