// What stands on the squares and at the stops of Carillon: market stalls of four trades, the paper kiosk with its copper roof, the shelter of iron and glass where the bus comes sometime, a fountain whose bowl is a bell.
// They take the places and the solids of the stalls, kiosks, shelters and fountains that all lands share (lands/landstreet.js, prefabs.js). q: 2 for whoever stands before it, 1 from across the square, 0 from the end of the street.
import { M } from '../prefabs.js';
import { T, brass, clamp, curve, glass, hemp, iron, lerp, long, mellow, nrm, oak, plank, ring, skin, slab, street, text, tube, wash } from './carillon_kit.js';
import { cake, crate, dish, pot, put, stool, vary } from './carillon_bits.js';
import { balance, basket, bunch, cabbage, carrots, chalk, copper, cut, grow, loaf, pail, pie, sack, side, table, tag, tray, turn, volumes, wood } from './carillon_goods.js';
import { away, bell, lamp, round4 } from './carillon_wares.js';
import { noise } from './valdorne_fine.js';
import { rng } from '../../core/util.js';
const { sin, cos, PI, abs, max, min, sqrt } = Math, K = .16; // K: the kiosk and the shelter are set down at y = 0 and stand on the pavement

// ---- the stall: four posts, twelve strips of canvas that hang through between the rafters, a trestle table with a cloth down to the stones
const W = 1.5, ROOF = (u, v) => { const x = lerp(-W, W, u), o = max(0, abs(x) - 1.25), s = o ? 0 : abs(sin(x / 1.25 * PI)) * sin(v * PI); return [x, lerp(2.12, 2.52, v) - .06 * s - o * .22, lerp(1.14, -.94, v)]; };
// shadows are drawn with the middle version of a thing: there its cloth lies a hand further in, so that no fold of the fine one is in the shadow of the plain one
const IN = q => q > 1 ? 0 : .05;
function booth(b, R, q, skirt) {
  if (!q) {
    b.s(0xffffff, .88, 0, M.stripe, 1, 1); b.quad([-W, 2.09, 1.14], [W, 2.09, 1.14], [W, 2.49, -.94], [-W, 2.49, -.94]); b.quad([-W, 1.91, 1.15], [W, 1.91, 1.15], [W, 2.09, 1.14], [-W, 2.09, 1.14]);
    b.s(0x6a543c, .85); for (const x of [-1.25, 1.25]) { b.bar([x, 0, -.75], [x, 2.46, -.75], .06); b.bar([x, 0, .75], [x, 2.14, .75], .06); } b.s(skirt, .92); b.box(-1.22, .08, -.5, 1.22, .78, .74, 'kb'); return;
  }
  wood(b, R, 0x7d6347); for (const x of [-1.25, 1.25]) { b.box(x - .029, 0, -.779, x + .029, 2.42, -.721, 'b'); b.box(x - .029, 0, .721, x + .029, 2.1, .779, 'b'); plank(b, [x, 2.09, .98], [x, 2.44, -.86], .05, .045); }
  plank(b, [-1.4, 2.12, .75], [1.4, 2.12, .75], .05, .05); plank(b, [-1.4, 2.4, -.75], [1.4, 2.4, -.75], .05, .05); plank(b, [0, 2.11, .98], [0, 2.44, -.86], .045, .04);
  if (q > 1) for (const x of [-1, 1]) { wood(b, R, 0x6f573f); for (const [z, h] of [[.75, 2.1], [-.75, 2.38]]) plank(b, [x * 1.24, h - .42, z], [x * .9, h, z], .04, .035, [0, 0, 1]); plank(b, [x * 1.25, 1.7, -.72], [x * 1.25, 2.2, .3], .035, .035, [1, 0, 0]); }
  // the cloth of the roof, every second strip in the colour of the stall, a round end to each
  const n = 12, m = q > 1 ? 7 : 2; for (let i = 0; i < n; i++) {
    i % 2 ? b.s(0xe9e2d0, .9, 0, M.canvas) : b.s(0xffffff, .9, 0, M.canvas, 1); skin(b, 1, m, (u, v) => { const p = ROOF((i + u) / n, v); p[1] -= IN(q) * 1.4; return p; });
    skin(b, q > 1 ? 5 : 2, 1, (u, v) => { const [x, y, z] = ROOF((i + u) / n, 0), d = (.13 + .075 * sin(u * PI)) * (1 - v); return [x, y - d - IN(q), z + .02 * sin((i + u) * 1.9) * (1 - v) + .012 - IN(q)]; });
  }
  if (q > 1) {
    // a side cloth, rolled up and tied to the rail at the back; iron weights so that the wind leaves it here
    b.s(0x8d866a, .92, 0, M.canvas); b.cyl([-1.18, 2.31, -.82], [1.18, 2.31, -.82], .062, .066, 12, 3); hemp(b); for (const x of [-.95, -.32, .34, .98]) ring(b, [x, 2.33, -.81], [1, 0, 0], .082, .007, 12, 4);
    for (const x of [-1.25, 1.25]) { hemp(b); tube(b, [[x, 1.1, -.79], [x, .5, -.84]], .006, 4); iron(b, 0x33383a); turn(b, [[.055, 0], [.06, .01], [.06, .1], [.03, .125], [.02, .15], [0, .155]], 10, x, .34, -.84); }
  }
  put(b, 0, 0, 0, 0, 1, () => table(b, R, 2.44, -.5, .72, .78, q)); b.s(skirt, .94, 0, M.canvas);
  skin(b, q > 1 ? 54 : 12, 2, (u, v) => [lerp(-1.235, 1.235, u), lerp(.05, .772, v), .735 + (1 - v) * (.028 * sin(u * 61) + .014 * sin(u * 23 + 1)) + .004 - IN(q) * 1.3]);
  if (q > 1) for (const s of [-1, 1]) skin(b, 14, 2, (u, v) => { const z = s > 0 ? lerp(.735, -.48, u) : lerp(-.48, .735, u); return [s * (1.235 + (1 - v) * .02 * sin(u * 25)), lerp(.05, .772, v), z]; });
}
// what hangs at the front rail
const lit = (b, q, x = 0) => { iron(b); b.bar([x, 2.1, .72], [x, 1.98, .72], .008); lamp(b, x, 1.98, .72, .34, 0xffd29a, 0, q); };
const wreath = (b, R, x, y, z, r, C) => {
  hemp(b, 0x6a5a3c); ring(b, [x, y, z], [0, 0, 1], r, .016, 16, 5); for (let i = 0; i < 74; i++) { const a = i / 74 * T, k = (i % 3 - 1) * .8, d = nrm([cos(a + 1.1 + k * .5), sin(a + 1.1 + k * .5), .45]), p = [x + cos(a) * r, y + sin(a) * r, z], l = .055 + R() * .03, e = [-d[1] * .013, d[0] * .013, 0]; grow(b, vary(0x4f6b38, R, .16)); b.quad([p[0] - e[0], p[1] - e[1], p[2]], [p[0] + e[0], p[1] + e[1], p[2]], [p[0] + d[0] * l + e[0] * .3, p[1] + d[1] * l + e[1] * .3, p[2] + d[2] * l], [p[0] + d[0] * l - e[0] * .3, p[1] + d[1] * l - e[1] * .3, p[2] + d[2] * l]); }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, k = r * (1 + (R() - .5) * .22); b.s(R.pick(C), .5); turn(b, [[0, -.012], [.013, 0], [0, .012]], 6, x + cos(a) * k, y + sin(a) * k, z + .026); }
};
// onions or garlic in a plait
const plait = (b, R, x, y, z, n, C, r) => { hemp(b, 0xb8a26a); b.bar([x, y, z], [x, y - n * r * .8, z], .01); for (let i = 0; i < n; i++) { const a = i * 2.4, k = r * .62; b.s(vary(C, R, .12), .4); turn(b, [[0, 1.5], [.14, 1.15], [.72, .66], [1, .05], [.7, -.66], [0, -.9]].reverse(), 10, x + cos(a) * k, y - .07 - i * r * .78, z + sin(a) * k, r); } };

const greens = (b, q, R) => {
  booth(b, R, q, 0x5c6a4c); const L = [['potato', 'onion', 'turnip', 'egg'], ['apple', 'pear', 'orange', 'damson']];
  if (!q) return away(b, [[-1.15, .8, .28, -.6, .95, .7, 0xa8302a], [-.57, .8, .28, 0, .95, .7, 0x9aa83e], [0, .8, .28, .57, .95, .7, 0xe07a16], [.6, .8, .28, 1.15, .95, .7, 0x4a2c56], [-1.15, .95, -.2, 1.15, 1.12, .22, 0xa98a5c]]);
  wood(b, R, 0x80694a); b.box(-1.18, .78, -.28, 1.18, .9, .2, 'b'); L.forEach((l, j) => l.forEach((k, i) => { const x = -.87 + i * .58; tray(b, R, x, j ? .83 : .97, j ? .47 : -.02, .54, .42, .24, k, q, 9); if (q > 1) tag(b, x + .12, j ? .84 : .98, j ? .62 : .13); }));
  wood(b, R, 0x80694a); b.box(-1.18, .78, -.5, 1.18, 1.07, -.29, 'b'); [[-1.05, .95], [-.84, .85], [-.62, 1], [.64, .9], [.86, 1.05], [1.07, .85]].forEach(([x, s]) => cabbage(b, R, x, 1.07, -.39, .095 * s, q));
  if (q < 2) { sack(b, R, -.95, 0, -.72, .2, .5, q); return; }
  tray(b, R, .02, 1.1, -.36, .56, .3, .16, carrots, q); lit(b, q, -.34); iron(b); b.bar([.42, 2.1, .72], [.42, 2.06, .72], .01); balance(b, R, .42, 2.08, .72, q); plait(b, R, -1.06, 2.05, .74, 13, 0xb87c3c, .038); plait(b, R, -.88, 2.05, .74, 11, 0xe8e2d4, .03); plait(b, R, 1.04, 2.05, .74, 14, 0xa8342a, .024);
  sack(b, R, -.95, 0, -.74, .2, .5, q); sack(b, R, -.52, 0, -.8, .18, .4, q, 0x9a8258); put(b, .82, 0, -.76, .1, 1, () => { crate(b, R, .5, .36, .3, 0x94784f); put(b, .01, .3, 0, .12, 1, () => crate(b, R, .48, .34, .28, 0x8a6f4a)); }); basket(b, 1.0, 0, 1.0, .17, .24, q); b.s(0xa8241e, .32); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = .115 * sqrt(i / 12); turn(b, [[0, -.8], [.9, -.2], [.92, .4], [0, .85]], 8, 1 + cos(a) * r, .215 + (i < 4 ? .03 : 0), 1 + sin(a) * r, .037); }
  chalk(b, -.98, 0, .98, .44, .56, ['RIPE', 'AND LESS', 'SO'], q, .12, .2, 1);
};

const blossoms = (b, q, R) => {
  booth(b, R, q, 0x7a5a66); const S = [[.8, -.28], [.78, .12], [.79, .5]]; // three rows on the table, the last on a step
  const L = [[['spike', [0x5f5fb0, 0x7a6cc0, 0x8f86d0], 1.6, .5], ['sun', [0xeab62c], 1, .56], ['spike', [0xf0ece4, 0xe8c0d0, 0xd88aa8], 1.6, .5], ['rose', [0xf0dcd4, 0xf4ece4], 1.1, .44], ['spike', [0xc8566a, 0xd87a8a], 1.6, .46]],
    [['tulip', [0xc8322c, 0xd8543a], 1.15, .3], ['daisy', [0xf6f3ea], 1.1, .3], ['tulip', [0xf0c234, 0xf4d868], 1.15, .3], ['rose', [0xa81f34, 0xc02c40], 1, .31], ['tulip', [0x7a3a78, 0xb878b0], 1.15, .31], ['daisy', [0xe8b63a, 0xe8943a], 1.1, .28]],
    [['rose', [0xe8b8c4], .9, .2], ['tulip', [0xe87a2c], 1, .2], ['daisy', [0xf0d8e0, 0xe8a8c0], .9, .18], ['spike', [0x8f86d0], 1, .22], ['rose', [0xe87058], .9, .2], ['daisy', [0xf6f3ea], .9, .18], ['tulip', [0xf0e8e8], 1, .2]]];
  if (!q) return away(b, L.flatMap((l, j) => l.map(([, C, , h], i) => { const x = lerp(-1.02, 1.02, i / (l.length - 1)), y = j ? .8 : 1; return [x - .15, y + .12, S[j][1] - .13, x + .15, y + .16 + h, S[j][1] + .13, C[0]]; })));
  wood(b, R, 0x80694a); b.box(-1.18, .78, -.46, 1.18, .98, -.1, 'b');
  L.forEach((l, j) => l.forEach(([k, C, s, h], i) => { const x = lerp(-1.02, 1.02, i / (l.length - 1)) + (R() - .5) * .03, y = j ? .785 : .98, r = j > 1 ? .085 : .115, H = j > 1 ? .15 : .22; pail(b, x, y, S[j][1], r, H, q, j > 1 ? 0x6a8078 : undefined); bunch(b, R, x, y + H * .8, S[j][1], r * .95, h, k, C, q > 1 ? (j > 1 ? 6 : 9) : 6, s, q); }));
  if (q < 2) return;
  lit(b, q, .3); wreath(b, R, -.95, 1.76, .77, .15, [0xb8342c, 0xc84a3a]); wreath(b, R, -.52, 1.79, .77, .13, [0xe8e0c8, 0xd8b04a]); wreath(b, R, .98, 1.77, .77, .15, [0x6a5aa8, 0xe8e0c8]);
  for (const x of [-.95, -.52, .98]) { b.s(0xa83a44, .6); b.bar([x, 2.1, .765], [x, 1.93, .765], .012, .003); }
  // two pails on the stones, petals round them, a stool behind for quiet hours
  pail(b, 1.02, 0, 1.0, .15, .3, q); bunch(b, R, 1.02, .24, 1.0, .15, .52, 'sun', [0xeab62c], 8, 1.05, q); pail(b, .66, 0, 1.02, .13, .26, q); bunch(b, R, .66, .2, 1.02, .13, .42, 'spike', [0xe8c0d0, 0xf0ece4], 11, 1.5, q);
  for (let i = 0; i < 22; i++) { const x = (R() - .5) * 2.4, z = .95 + R() * .5, a = R() * 6, s = .014 + R() * .012; b.s(R.pick([0xd8543a, 0xf4d868, 0xe8a0a8, 0x5f7f3e]), .8); b.quad([x - cos(a) * s, .008, z - sin(a) * s], [x + sin(a) * s * .6, .01, z - cos(a) * s * .6], [x + cos(a) * s, .008, z + sin(a) * s], [x - sin(a) * s * .6, .013, z + cos(a) * s * .6]); }
  put(b, -.7, 0, -.95, .3, 1, () => stool(b, R)); chalk(b, -.98, 0, .98, .44, .52, ['FOR HER', 'FOR HIM', 'FOR YOU'], q, .12, .2, 1);
};

const larder = (b, q, R) => {
  booth(b, R, q, 0xd9d0ba); const crumb = (c, w = .4) => () => b.scan('stucco', c, { own: true, size: .3, wear: w, rough: .7 }), wax = c => () => b.s(c, .3);
  if (!q) return away(b, [[-1.15, .98, -.3, 0, 1.1, .02, 0xb06a2c], [-1.15, 1.22, -.42, 0, 1.34, -.16, 0x9a5a28], [.1, .78, -.2, .56, .98, .2, 0xb08a48], [.62, .78, -.1, .96, .98, .2, 0xa82e26], [-1.1, .78, .3, .1, .86, .62, 0xc88a44], [.4, .78, .4, 1.12, .92, .64, 0xb8480f]]);
  // two shelves of loaves
  for (const x of [-1.18, .02]) { oak(b, 0x7d5c3c); cut(b, x, .03, [[-.46, .78], [.06, .78], [.06, .98], [-.14, 1.24], [-.46, 1.26]]); } for (const [y, z0, z1] of [[.97, -.32, .05], [1.23, -.45, -.14]]) { wood(b, R, 0x8f6d48); b.box(-1.17, y - .02, z0, .01, y, z1); }
  for (let i = 0; i < 4; i++) loaf(b, -1.0 + i * .28, .972, -.14, .1 * (i % 2 ? 1 : -1), .3, .15, .11, [0xb06a2c, 0xa05c24, 0xba7a3a, 0x8a4c1e][i], q); for (let i = 0; i < 5; i++) loaf(b, -1.04 + i * .225, 1.232, -.29, PI / 2 + .1 * (i % 2 ? 1 : -1), .25, .16, .1, [0xa8682e, 0x8f5424, 0xb4783a, 0xa05c24, 0xb06a2c][i], q, 3);
  [[-.98, .115], [-.68, .125], [-.38, .115], [-.09, .12]].forEach(([x, r]) => pie(b, R, x, .782, .42, r, q));
  // cheeses: two old ones on top of each other, red ones, a cut one that shows its holes
  round4(b, .33, .78, -.02, .2, .13, crumb(0xb08a48), 0xe8c878, q); round4(b, .33, .91, -.02, .19, .12, crumb(0xa87c3c), 0xe8c878, q, .5, T - .35, .3); round4(b, .8, .78, .02, .16, .1, wax(0xa82e26), 0xf0d070, q, .4, T - .5, -.2); round4(b, .8, .88, .02, .14, .1, wax(0xd8a02c), 0xf2e2a8, q); round4(b, .33, .78, .42, .13, .09, wax(0x2a2a2c), 0xf2e2a8, q, .3, T - .4, 1.1);
  if (q < 2) { b.s(0xb8480f, .12); b.box(.56, .78, .32, 1.14, .9, .62, 'b'); return; }
  // jam, honey, more jam, each in a hat of cloth
  const J = [0xb8280f, 0xd0820f, 0x5a1a3a, 0xe0a42a, 0xa81f24, 0x7a1f3f]; [[7, .6, 0], [6, .5, 0], [5, .55, .127]].forEach(([n, z, y], j) => { for (let i = 0; i < n; i++) { const X = .6 + i * .088 + j * .02; b.s(J[(i * 2 + j) % 6], .07); turn(b, [[.036, 0], [.041, .006], [.041, .09], [.034, .102]], 11, X, .782 + y, z); b.s(0xf0e8d2, .7); b.quad([X - .022, .81 + y, z + .0405], [X + .022, .81 + y, z + .0405], [X + .022, .85 + y, z + .0405], [X - .022, .85 + y, z + .0405]); b.s([0xa83a34, 0x3f5a72, 0x5f7a4a][(i + j) % 3], .9, 0, M.canvas); turn(b, [[.054, .092], [.043, .108], [.038, .116], [0, .119]], 11, X, .782 + y, z); } });
  put(b, -.62, .782, .13, .4, 1.1, () => cake(b, .12, 0x7a4526, 0xf0dcc8)); lit(b, q, -.1);
  // long loaves in a basket, a sack of flour, eggs in straw
  basket(b, 1.02, 0, .98, .18, .4, q, 0xb08a52, .8); for (let i = 0; i < 9; i++) { const a = i * 2.4, k = .11 * sqrt((i + .5) / 9), x = 1.02 + cos(a) * k, z = .98 + sin(a) * k, h = .72 + R() * .2, j = b.n; b.scan('dirt', vary(0xb87634, R, .1), { own: true, wear: 0, size: .16, rough: .8 }); tube(b, [0, .3, .6, .85, 1].map(t => [x + cos(a) * .09 * t, .15 + (h - .15) * t, z + sin(a) * .05 * t]), t => .029 * (t > .95 ? .35 : t > .8 ? .8 : 1), 9); wash(b, j, (u, v) => abs(((v * 8 + (u - x) * 9 + 9) % 1) - .5) < .13 ? [0xf0dcb0, .85] : null); mellow(b, j); }
  sack(b, R, .9, 0, -.76, .2, .48, q, 0xd8ccb0); sack(b, R, .48, 0, -.78, .18, .4, q, 0xcfc2a4); iron(b); b.bar([1.02, 2.1, .72], [1.02, 2.06, .72], .01); balance(b, R, 1.0, 2.08, .72, q);
  chalk(b, -.98, 0, .98, .44, .52, ['TASTE', 'FIRST', 'THEN SMILE'], q, .12, .2, 1);
};

// ---- old things: clocks that disagree, bells, a globe, a cage nobody lives in
export const face = (b, x, y, z, r, h, m, q = 2) => { // the face of a clock in the plane z
  const n = q > 1 ? 26 : 10; brass(b, 0xa88444); b.cyl([x, y, z - r * .12], [x, y, z + r * .04], r * 1.12, r * 1.1, n, 2); b.s(0xf0ead8, .35); b.cyl([x, y, z + r * .04], [x, y, z + r * .06], r, r, n, 2); b.s(0x1c1a1a, .5); const Z = z + r * .075, hand = (a, l, w) => { const s = sin(a), c = cos(a), P = (u, v) => [x + s * v + c * u, y + c * v - s * u, Z]; b.quad(P(-w, -l * .2), P(w, -l * .2), P(w * .4, l), P(-w * .4, l)); };
  hand(h / 12 * T + m / 720 * T, r * .5, r * .05); hand(m / 60 * T, r * .8, r * .035); if (q > 1) for (let i = 0; i < 12; i++) { const a = i / 12 * T, w = i % 3 ? .02 : .045, P = (k, e) => [x + sin(a) * r * k + cos(a) * e * r, y + cos(a) * r * k - sin(a) * e * r, Z]; b.quad(P(.8, -w), P(.8, w), P(.93, w), P(.93, -w)); }
};
const mantel = (b, x, y, z, a, s, h, m, c, q) => put(b, x, y, z, a, s, () => {
  const o = [[-.1, .035], [.1, .035], [.1, .2]]; for (let i = 1; i < (q > 1 ? 9 : 4); i++) { const t = i / (q > 1 ? 9 : 4) * PI; o.push([cos(t) * .1, .2 + sin(t) * .1]); } o.push([-.1, .2]); b.scan('oldoak', c, { own: true, size: .5, wear: .3, rough: .28 }); b.box(-.14, 0, -.075, .14, .022, .075); b.box(-.122, .022, -.066, .122, .036, .066, 'b'); put(b, 0, 0, 0, -PI / 2, 1, () => cut(b, 0, .11, o)); face(b, 0, .195, .058, .068, h, m, q);
  if (q > 1) { brass(b); for (const e of [-1, 1]) { turn(b, [[.012, 0], [.009, .02], [.011, .05], [.007, .15], [.012, .17], [0, .185]], 8, e * .114, .036, .055); } bell(b, 0, .3, 0, .028, 1); }
});
const globe = (b, x, y, z, s, q) => put(b, x, y, z, .4, s, () => {
  oak(b, 0x5a3a28, { rough: .3 }); turn(b, [[.09, 0], [.095, .012], [.05, .03], [.018, .05], [.016, .09], [.03, .1], [0, .11]], side(q, 18)); brass(b); if (q > 1) { const P = []; for (let i = 0; i <= 14; i++) { const a = -.3 + i / 14 * PI; P.push([cos(a - PI / 2) * .138, .24 + sin(a - PI / 2) * .138, 0]); } tube(b, P, .006, 6); }
  const i = b.n; b.scan('stucco', 0x4f7f8a, { own: true, size: .3, wear: .1, rough: .35 }); skin(b, side(q, 26), q > 1 ? 16 : 6, (u, v) => { const a = -u * T, e = v * PI; return [cos(a) * sin(e) * .12, .24 - cos(e) * .12, sin(a) * sin(e) * .12]; }); wash(b, i, (X, Y, Z) => { const n = noise(X * 13 + 5, Y * 13, Z * 13); return Y > .345 || Y < .135 ? [0xe8e4d8, .9] : n > .53 ? [n > .62 ? 0xa8804a : 0x9a9a58, .95] : null; }); mellow(b, i);
});
const cage = (b, x, y, z) => { // hangs from (x, y, z), its door stands open
  brass(b, 0xa88444); const n = 18, r = .15, Y = y - .52, P = (a, h) => { const k = h < .3 ? 1 : cos(clamp((h - .3) / .17) * PI / 2); return [x + cos(a) * r * k, Y + h, z + sin(a) * r * k]; }; ring(b, [x, y - .02, z], [0, 0, 1], .025, .004, 10, 4); turn(b, [[.012, .46], [.016, .48], [0, .5]], 8, x, Y, z);
  for (let i = 0; i < n; i++) { const a = i / n * T; if (i > 2 && i < 6) { b.bar(P(a, .2), P(a, .3), .004); } else b.bar(P(a, .02), P(a, .3), .004); for (const [p, q] of [[.3, .37], [.37, .43], [.43, .465]]) b.bar(P(a, p), P(a, q), .004); } for (const h of [.02, .2, .3]) ring(b, [x, Y + h, z], [0, 1, 0], r, .005, 24, 4); turn(b, [[r * 1.02, 0], [r * 1.04, .012], [r * 1.0, .03]], 24, x, Y, z); oak(b, 0x7a5c3e); turn(b, [[0, .002], [r, .002]].reverse(), 18, x, Y, z); hemp(b); b.bar([x - .06, Y + .2, z], [x + .06, Y + .2, z], .008); for (const s of [-1, 1]) b.bar([x + s * .06, Y + .2, z], [x, Y + .46, z], .003);
  brass(b, 0xa88444); const D = (u, v) => [x + cos(1.05) * r + u * .1, Y + .02 + v * .18, z + sin(1.05) * r + u * .055]; for (const u of [0, .33, .66, 1]) b.bar(D(u, 0), D(u, 1), .004); for (const v of [0, 1]) b.bar(D(0, v), D(1, v), .005);
};
const curios = (b, q, R) => {
  booth(b, R, q, 0x3a4a56); if (!q) return away(b, [[-1.1, .78, -.3, -.7, 1.1, 0, 0x5a3824], [-.6, .78, -.34, -.2, 1.02, -.1, 0x6a4630], [0, .78, -.3, .3, 1.16, 0, 0x4f7f8a], [.5, .78, -.36, 1.1, 1.05, -.06, 0x7a4a36], [-1.1, .78, .3, .2, .86, .6, 0x6b2f2a], [.4, .78, .3, 1.1, .9, .6, 0xb08a44]]);
  b.s(0x24403a, .95, 0, M.canvas); b.quad([-1.2, .784, .71], [1.2, .784, .71], [1.2, .784, -.49], [-1.2, .784, -.49]); wood(b, R, 0x6f573f); b.box(-1.18, .785, -.48, 1.18, .93, -.16, 'b');
  // no two of them agree
  [[-1.0, .15, 1.15, 10, 10, 0x5a2f1e], [-.68, -.05, 1, 3, 41, 0x3a2a24], [-.4, .1, 1.3, 7, 22, 0x7a4a2a]].forEach(([x, a, s, h, m, c]) => mantel(b, x, .93, -.3, a, s, h, m, c, q)); globe(b, .02, .93, -.3, 1, q);
  put(b, .36, .93, -.3, -.4, 1.1, () => q > 1 ? pot(b, 0x34586a, 0xe8dcc0) : (b.s(0x34586a, .3), turn(b, [[.07, 0], [.1, .07], [.05, .15], [0, .2]], 7))); volumes(b, R, .56, .98, .93, -.3, q); if (q > 1) { oak(b, 0x5a4030); b.box(.985, .93, -.44, 1.0, 1.1, -.28, 'b'); }
  // hand bells on the green cloth, from large to small
  for (let i = 0; i < (q > 1 ? 7 : 4); i++) { const x = -1.02 + i * .145, r = .064 - i * .005; bell(b, x, .786, .5, r, q > 1 ? 1.4 : 1, i % 2 ? 0xb08a44 : 0xa87f3c); oak(b, i % 3 ? 0x6a3f2c : 0x2f2a28, { rough: .35 }); turn(b, [[.24, 1.25], [.2, 1.5], [.32, 1.9], [.3, 2.3], [0, 2.5]], q > 1 ? 9 : 4, x, .786, .5, r); }
  if (q < 2) { b.s(0x8a5a34, .5); b.box(.3, .785, .3, 1.05, .87, .6, 'b'); return; }
  // a spyglass, saucers, a tin of buttons, keys without doors, a frame with an old sign
  brass(b, 0xb8903f); b.cyl([.18, .81, .22], [.42, .815, .1], .022, .024, 14, 3); b.cyl([.42, .815, .1], [.62, .82, 0], .026, .03, 14, 3); b.scan('oldoak', 0x4a2a1c, { own: true, size: .5, rough: .3 }); b.cyl([.24, .811, .19], [.36, .814, .13], .0255, .0265, 14, 0);
  for (let i = 0; i < 5; i++) put(b, .28 + (i % 3) * .012, .786 + i * .011, .5, i, 1.15, () => dish(b, .07, [0xe8e2d2, 0xb8c8d0, 0xe8d0c8][i % 3], 0x4a6a8a)); b.scan('paintedMetal', 0x8a3a30, { own: true, wear: .5, size: .4, rough: .3 }); turn(b, [[.075, 0], [.076, .06], [.07, .062]], 18, .56, .786, .5); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .062 * sqrt((i + .5) / 26); b.s([0xd8cfb8, 0x2f4a5c, 0xb8342c, 0x3a3632, 0xc8a23a][i % 5], .3); b.cyl([.56 + cos(a) * r, .838 + R() * .006, .5 + sin(a) * r], [.56 + cos(a) * r + .001, .845 + R() * .006, .5 + sin(a) * r], .009, .009, 8, 2); }
  oak(b, 0x6a4a30); b.box(.72, .786, .34, 1.12, .8, .62); for (let i = 0; i < 7; i++) { const x = .765 + i * .052, l = .11 + (i * 3 % 4) * .02; [() => brass(b), () => iron(b, 0x5a5048), () => copper(b, 0x8a5a3a)][i % 3](); ring(b, [x, .806, .585 - .02], [0, 1, 0], .015, .0035, 10, 4); b.bar([x, .806, .55], [x, .806, .55 - l], .006); b.box(x, .803, .55 - l, x + .02, .809, .55 - l + .024); }
  oak(b, 0x8a6a3a); for (const [x0, y0, x1, y1] of [[-.32, .8, -.02, .825], [-.32, 1.0, -.02, 1.025], [-.32, .8, -.295, 1.025], [-.045, .8, -.02, 1.025]]) b.box(x0, y0, .1, x1, y1, .13); b.s(0xffffff, .3, 0, M.board, 5.5 / 16); b.quad([-.3, .82, .12], [-.04, .82, .12], [-.04, 1.005, .12], [-.3, 1.005, .12]);
  // over the counter: the cage, bells for doors, a lamp
  iron(b); b.bar([-.9, 2.1, .72], [-.9, 2.0, .72], .006); cage(b, -.9, 2.02, .72); lit(b, q, -.12); [[.42, .1], [.66, .085], [.88, .072], [1.08, .06]].forEach(([x, r], i) => { bell(b, x, 1.93 - r * 1.3, .74, r, q, i % 2 ? 0xb08a44 : 0xa87f3c, 14); hemp(b); b.bar([x, 1.93, .74], [x, 2.1, .74], .006); b.bar([x + r * .1, 1.93 - r * 1.3, .74], [x + r * .1, 1.93 - r * 1.3 - .16, .74], .004); });
  put(b, .85, 0, -.78, -.1, 1, () => { crate(b, R, .56, .4, .36, 0x7d6448); volumes(b, R, -.25, .25, .2, .1, q); }); put(b, -.75, 0, -.95, .3, 1, () => stool(b, R)); chalk(b, -.98, 0, .98, .44, .52, ['OLD', 'BUT', 'TICKING'], q, .12, .2, 1);
};
export const STALLS = [greens, blossoms, larder, curios]; STALLS.forEach((fn, i) => street('stall' + i, [23, 78, 240], (b, q) => fn(b, q, rng(120 + i))));

// ---- the kiosk: a small house of eight sides for newspapers, sweets and somebody who knows everything. Its roof is flat enough to stand on
const OCT = (d, h, X = 1.56, Z = .92, c = .42) => [[-X - d + c, h, Z + d], [X + d - c, h, Z + d], [X + d, h, Z + d - c], [X + d, h, -Z - d + c], [X + d - c, h, -Z - d], [-X - d + c, h, -Z - d], [-X - d, h, -Z - d + c], [-X - d, h, Z + d - c]];
const walls = (b, L, skip = []) => { for (let j = 1; j < L.length; j++) { const A = OCT(...L[j - 1]), B = OCT(...L[j]); for (let i = 0; i < 8; i++) if (!skip.includes(i)) { const k = (i + 1) % 8; b.quad(A[i], A[k], B[k], B[i]); } } };
const enamel = (b, c = 0x24473a) => b.scan('paintedMetal', c, { own: true, wear: .22, size: .6, rough: .28, metal: .15 });
street('kiosk', [24, 84, 260], (b, q) => {
  const R = rng(131), y = K, up = (l) => l.map(([d, h]) => [d, y + h]); if (!q) { b.s(0x24473a, .5); walls(b, up([[0, 0], [0, 1.05]])); b.s(0xffdca8, .5, 0, M.lamp, 0, .3); walls(b, up([[-.03, 1.05], [-.03, 2.2]])); b.s(0x24473a, .5); walls(b, up([[.02, 2.2], [.16, 2.5]])); b.s(0x6fa28e, .5, .4); walls(b, up([[.16, 2.5], [-.5, 2.68]])); b.quad(...OCT(-.5, y + 2.68).filter((_, i) => i % 2)); return; }
  slab(b, 0x9a958a, { size: .8 }); walls(b, up([[.07, 0], [.07, .1], [.03, .13]])); enamel(b); walls(b, up([[0, .13], [.02, .15], [.02, .2], [0, .22], [0, .98], [.04, 1.0], [.04, 1.05], [-.02, 1.06]]));
  // posts at the eight corners, the band with its name, the cornice
  OCT(-.02, y + 1.05).forEach((p, i) => { enamel(b, 0x1f3f34); q > 1 ? turn(b, [[.045, 0], [.045, .05], [.028, .09], [.026, 1.0], [.04, 1.05], [.05, 1.14]], 9, p[0], p[1], p[2]) : b.bar(p, [p[0], p[1] + 1.14, p[2]], .06); }); enamel(b); walls(b, up([[-.04, 2.18], [.02, 2.18], [.02, 2.2], [.02, 2.42], [.06, 2.44], [.1, 2.5], [.16, 2.52], [.16, 2.56]]));
  { const i = b.n; b.scan('verdigris', 0x7fae9a, { own: true, moss: 0, wear: .3, size: .6, metal: .5, rough: .42 }); walls(b, up(q > 1 ? [[.17, 2.555], [.12, 2.575], [-.1, 2.6], [-.34, 2.65], [-.5, 2.69], [-.55, 2.7]] : [[.17, 2.555], [-.2, 2.61], [-.55, 2.7]])); const O = OCT(-.55, y + 2.7); for (let k = 1; k < 7; k++) b.tri(O[0], O[k], O[k + 1]); mellow(b, i); }
  if (q > 1) { b.scan('verdigris', 0x5f9683, { own: true, moss: 0, wear: .4, size: .6, metal: .5, rough: .4 }); const L = [[.17, 2.56], [.12, 2.58], [-.1, 2.605], [-.34, 2.655], [-.55, 2.705]].map(([d, h]) => OCT(d, y + h)); for (let i = 0; i < 8; i++) for (let j = 1; j < L.length; j++) b.bar(L[j - 1][i], L[j][i], .022); brass(b); for (const p of OCT(.13, y + 2.56)) turn(b, [[.02, 0], [.03, .015], [.014, .03], [.022, .05], [0, .075]], 8, ...p); }
  copper(b, 0x7a5a34, .4); turn(b, [[.16, 0], [.15, .03], [.05, .06], [.03, .1]], side(q, 14), 0, y + 2.7, 0); iron(b); for (const s of [-1, 1]) for (const k of [0, 1]) { const P = curve([[.13, 2.72], [.23, 2.86], [.2, 3.1], [.09, 3.22], [0, 3.25]].map(([r, h]) => k ? [0, y + h, s * r] : [s * r, y + h, 0]), q > 1 ? 4 : 1); tube(b, P, .012, q > 1 ? 7 : 4); } brass(b); turn(b, [[.03, 0], [.045, .03], [.02, .06], [.03, .09], [0, .15]], side(q, 10), 0, y + 3.24, 0); bell(b, 0, y + 2.86, 0, .165, q);
  // behind the glass: shelves of papers, warm light; the front is open over a counter
  b.s(0x4a3a2c, .9); const I = OCT(-.12, y + 1.06); for (let k = 1; k < 7; k++) b.tri(I[0], I[k], I[k + 1]); b.s(0xf2d8ae, .8, 0, M.lamp, 0, .22); walls(b, up([[-.3, 1.06], [-.3, 2.2]]), [0, 1, 2, 6, 7]); const C = OCT(-.06, y + 2.19).reverse(); for (let k = 1; k < 7; k++) b.tri(C[0], C[k], C[k + 1]);
  const page = (o, r, w, h, k) => { const P = (u, v, e = 0) => [o[0] + r[0] * u * w + e * -r[2] * 0, o[1] + v * h, o[2] + r[2] * u * w]; k < 2 ? (b.s(0xffffff, .4, 0, M.board, (k * 7 + 3.5) / 16), b.quad(P(0, 0), P(1, 0), P(1, 1), P(0, 1))) : (b.s([0xe8e1cc, 0xe2d8c4, 0xead9c8, 0xc8d4d0][k % 4], .85), b.quad(P(0, 0), P(1, 0), P(1, 1), P(0, 1))); };
  for (let i = 0; i < (q > 1 ? 24 : 8); i++) { const n = q > 1 ? 8 : 4, x = -1.02 + (i % n) * 2.04 / n, h = 1.12 + (i / n | 0) * (q > 1 ? .33 : .5); page([x, y + h, -.6], [1, 0, 0], q > 1 ? .22 : .44, q > 1 ? .27 : .4, i * 5 % 7); if (q > 1 && i % 8 === 0) { oak(b, 0x6a4e34); b.box(-1.08, y + h - .025, -.62, 1.08, y + h - .005, -.52); } }
  glass(b, .16); const G0 = OCT(-.03, y + 1.06), G1 = OCT(-.03, y + 2.18); for (const i of [1, 2, 3, 4, 5, 6, 7]) { const k = (i + 1) % 8; b.quad(G0[i], G0[k], G1[k], G1[i]); }
  // papers pinned inside the side windows, seen from the street
  if (q > 1) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = -.4 + (i % 2) * .42, h = 1.16 + (i >> 1) * .48, x = s * 1.5; b.s(0xffffff, .4, 0, M.board, ((i * 5 + (s > 0 ? 2 : 0)) % 16 + .5) / 16); const P = [[x, y + h, z], [x, y + h, z + .34], [x, y + h + .4, z + .34], [x, y + h + .4, z]]; s > 0 ? b.quad(P[1], P[0], P[3], P[2]) : b.quad(...P); }
  // the counter with today's papers, sweets in jars, a bell to ring if they are asleep
  oak(b, 0x7a5a3c, { rough: .4 }); b.box(-1.2, y + 1.0, .8, 1.2, y + 1.035, 1.3); if (q > 1) for (const x of [-1, 0, 1]) { iron(b); tube(b, curve([[x, y + .62, .93], [x, y + .74, 1.06], [x, y + .94, 1.2], [x, y + 1.0, 1.24]], 3), .012, 6); }
  const n = q > 1 ? 5 : 3; for (let i = 0; i < n; i++) { const x = -.98 + i * (q > 1 ? .3 : .5), h = .03 + (i * 5 % 4) * .018; b.s(vary([0xe2dac4, 0xe8d8c0, 0xd8dccc][i % 3], R, .05), .9); b.box(x - .125, y + 1.036, .93, x + .125, y + 1.036 + h, 1.27, 'b'); if (q > 1) { b.s(0x26262a, .9); b.box(x - .105, y + 1.0362 + h, .955, x + .105, y + 1.037 + h, .985, 'b'); b.s(0x8a8880, .9); b.box(x - .105, y + 1.0362 + h, 1.0, x - .01, y + 1.037 + h, 1.1, 'b'); for (let k = 0; k < 5; k++) b.box(x + .005, y + 1.0362 + h, 1.0 + k * .022, x + .105 - (k % 3) * .02, y + 1.037 + h, 1.008 + k * .022, 'b'); } }
  if (q > 1) { [[.58, 0xc8342c], [.71, 0xe8b63a], [.84, 0x6a9a4a], [.97, 0xd87a9a], [1.1, 0x4a7a9a]].forEach(([x, c], i) => { const z = 1.06; b.s(c, .4, .16, M.fruit, 0, .5); const j = b.n; turn(b, [[.044, .004], [.046, .1], [.03, .115]], 14, x, y + 1.036, z); for (let k = j; k < b.n; k++) { b.U[k * 2] *= .28; b.U[k * 2 + 1] *= .12; } brass(b, 0x8f8a80, .3); turn(b, [[.036, .115], [.037, .14], [0, .145]], 14, x, y + 1.036, z); }); brass(b); turn(b, [[.04, 0], [.042, .008], [.03, .03], [.008, .04], [.006, .05], [0, .052]], 14, .46, y + 1.036, 1.2); }
  // an awning over it, its name in gold
  for (let i = 0; i < 8; i++) { i % 2 ? b.s(0xe9e2d0, .9, 0, M.canvas) : b.s(0x2f5a48, .9, 0, M.canvas); const A = (u, v) => [lerp(-1.24, 1.24, (i + u) / 8), lerp(y + 1.98, y + 2.2, v) - .03 * sin(v * PI), lerp(1.62, .96, v)]; skin(b, 1, q > 1 ? 4 : 1, A); skin(b, q > 1 ? 5 : 1, 1, (u, v) => { const p = A(u, 0); return [p[0], p[1] - (1 - v) * (.09 + .06 * sin(u * PI)), p[2] + .004]; }); } if (q > 1) { iron(b); for (const x of [-1.22, 1.22]) { b.bar([x, y + 1.97, 1.6], [x, y + 1.74, .96], .014); } b.bar([-1.24, y + 1.975, 1.61], [1.24, y + 1.975, 1.61], .014); }
  brass(b, 0xc8a04e); const sign = (s, h, f) => text(b, s, h, h * .15, 0, f); sign('THE MORNING FOG', min(.13, 2.2 / long('THE MORNING FOG', 1)), (u, v) => [u, y + 2.245 + v, .945]); if (q > 1) { sign('THE EVENING FOG', .13, (u, v) => [-u, y + 2.245 + v, -.945]); for (const s of [-1, 1]) sign('NEWS', .13, (u, v) => [s * 1.585, y + 2.245 + v, -s * u]); }
  if (q < 2) return;
  // panels with a bell in the middle, lanterns at the corners, yesterday's papers in a pile
  for (const [x, w] of [[-.78, .62], [0, .72], [.78, .62]]) for (const s of [-1, 1]) put(b, 0, 0, 0, s > 0 ? 0 : PI, 1, () => { enamel(b, 0x2b5445); b.bev(x - w / 2, y + .3, .915, x + w / 2, y + .9, .94, .012, 'k'); brass(b, 0xb8903f); turn(b, [[1, 0], [.94, .12], [.78, .5], [.62, .95], [.5, 1.12], [.2, 1.25], [0, 1.27]], 12, x, y + .54, .94, .055); }); for (const s of [-1, 1]) put(b, 0, 0, 0, s * PI / 2, 1, () => { enamel(b, 0x2b5445); b.bev(-.42, y + .3, 1.555, .42, y + .9, 1.58, .012, 'k'); });
  for (const s of [-1, 1]) { iron(b); tube(b, curve([[s * 1.36, y + 2.3, .86], [s * 1.5, y + 2.42, 1.04], [s * 1.58, y + 2.36, 1.14], [s * 1.58, y + 2.3, 1.14]], 3), .01, 6); lamp(b, s * 1.58, y + 2.31, 1.14, .3, 0xffd29a, 0, q); }
  put(b, -1.36, y, 1.18, .2, 1, () => { for (let i = 0; i < 9; i++) { b.s(vary(0xdcd4be, R, .06), .92); const k = (R() - .5) * .02; b.box(-.17 + k, i * .026, -.12, .17 + k, i * .026 + .024, .12, 'b'); } b.s(0x9a8458, .9); b.box(-.182, 0, -.006, .182, .238, .006, 'b'); }); chalk(b, 1.36, y, 1.2, .46, .56, ['FOG', 'LIFTS', 'A BIT'], q, -.12, .2, 1);
});

// ---- the shelter: iron with leaves, a roof of glass, a bench, a clock, and a board that says when the bus comes
street('shelter', [24, 84, 260], (b, q) => {
  const R = rng(141), y = K, green = c => b.scan('paintedMetal', c ?? 0x25433a, { own: true, wear: .28, size: .5, rough: .32, metal: .2 }), top = (x, v) => [x, y + 2.42 + .14 * sin(clamp(.12 + v * .76) * PI), lerp(-.78, .92, v)];
  if (!q) { green(); for (const x of [-2.1, 0, 2.1]) b.bar([x, y, -.6], [x, 2.6, -.6], .07); for (const x of [-2.1, 2.1]) b.bar([x, y, .5], [x, 2.6, .5], .07); b.s(0x9fb4b0, .1); b.quad(top(-2.3, 0), top(-2.3, .5), top(2.3, .5), top(2.3, 0)); b.quad(top(-2.3, .5), top(-2.3, 1), top(2.3, 1), top(2.3, .5)); green(); b.box(-2.3, y + 2.34, .88, 2.3, y + 2.5, .94, ''); b.box(-2.1, y + .1, -.62, 2.1, y + .9, -.58, 'b'); b.s(0x7a5c3e, .8); b.box(-1.6, y + .42, -.5, 1.2, y + .47, -.12, ''); return; }
  const post = (x, z, h) => { green(); q > 1 ? turn(b, [[.085, 0], [.085, .05], [.06, .08], [.055, .26], [.07, .29], [.07, .32], [.036, .38], [.032, h - .3], [.05, h - .27], [.05, h - .24], [.034, h - .2], [.034, h]], 12, x, y, z) : b.cyl([x, y, z], [x, y + h, z], .05, .04, 6, 0); };
  for (const x of [-2.1, 0, 2.1]) post(x, -.6, 2.42); for (const x of [-2.1, 2.1]) { post(x, .5, 2.44); if (q > 1) for (const s of [-1, 1]) { green(); tube(b, curve([[x, y + 1.9, .5], [x, y + 2.05, .5 + s * .08], [x, y + 2.3, .5 + s * .2], [x, y + 2.44, .5 + s * .36]], 4), .016, 7); tube(b, curve([[x, y + 2.12, .5 + s * .1], [x, y + 2.1, .5 + s * .2], [x, y + 2.18, .5 + s * .24], [x, y + 2.22, .5 + s * .18], [x, y + 2.18, .5 + s * .15]], 4), .01, 6); } }
  // the roof: ribs, panes, a fringe of iron leaves along the front and the back
  const N = q > 1 ? 8 : 4, m = q > 1 ? 6 : 3; for (let i = 0; i <= N; i++) { const x = lerp(-2.3, 2.3, i / N); green(); for (let j = 0; j < m; j++) b.bar(top(x, j / m), top(x, (j + 1) / m), .03, .04); } for (const v of [0, .5, 1]) { green(); b.bar(top(-2.32, v), top(2.32, v), .045, .045); }
  glass(b, .2, 0xa8bcb4); skin(b, 1, m, (u, v) => { const p = top(lerp(2.3, -2.3, u), v); p[1] += .012; return p; });
  if (q > 1) { green(); for (const v of [0, 1]) { const n = 42, z = top(0, v)[2], h = top(0, v)[1]; for (let i = 0; i < n; i++) { const x = lerp(-2.3, 2.3, (i + .5) / n), w = .05; b.quad([x - w, h - .02, z], [x + w, h - .02, z], [x + w * .9, h - .07, z], [x - w * .9, h - .07, z]); b.tri([x - w * .8, h - .07, z], [x + w * .8, h - .07, z], [x, h - .15, z]); } } }
  // the back: boards below, glass above, the timetable at one end
  for (let k = 0; k < 2; k++) { const x0 = k ? .05 : -2.06, x1 = k ? 2.06 : -.05; if (q > 1) { const n = 13; for (let i = 0; i < n; i++) { green(vary(0x2b4c41, R, .08)); b.box(lerp(x0, x1, i / n) + .004, y + .14, -.62, lerp(x0, x1, (i + 1) / n) - .004, y + .84, -.6); } } else { green(); b.box(x0, y + .14, -.62, x1, y + .84, -.6); } green(); for (const h of [.12, .86, 2.2]) b.box(x0, y + h, -.63, x1, y + h + .045, -.58); if (q > 1) for (const t of [.333, .667]) b.box(lerp(x0, x1, t) - .012, y + .9, -.615, lerp(x0, x1, t) + .012, y + 2.2, -.59, 'tb'); glass(b, .14); b.quad([x0, y + .9, -.605], [x1, y + .9, -.605], [x1, y + 2.2, -.605], [x0, y + 2.2, -.605]); }
  green(); for (const h of [.86, 2.2]) b.box(-2.12, y + h, -.56, -2.08, y + h + .04, .46); glass(b, .14); b.quad([-2.1, y + .9, -.56], [-2.1, y + .9, .46], [-2.1, y + 2.2, .46], [-2.1, y + 2.2, -.56]);
  green(0x1f3a32); b.bev(2.06, y + .7, -.52, 2.13, y + 1.95, .42, .01); if (q > 1) for (const s of [-1, 1]) { const X = 2.095 + s * .037, P = (u, v) => [X, y + v, -.05 - s * u]; b.s(0xf0ead8, .5); b.quad(P(-.42, .76), P(.42, .76), P(.42, 1.89), P(-.42, 1.89)); b.s(0x24443a, .7); const Q = (u, v) => { const p = P(u, v); p[0] += s * .002; return p; }; text(b, 'BUS', .2, .032, 0, (u, v) => Q(u, 1.62 + v)); text(b, 'NOW AND THEN', .064, .011, 0, (u, v) => Q(u, 1.49 + v)); for (let i = 0; i < 9; i++) { const v = .82 + i * .066; b.quad(Q(-.36, v), Q(-.16 - (i % 3) * .03, v), Q(-.16 - (i % 3) * .03, v + .014), Q(-.36, v + .014)); b.quad(Q(-.06, v), Q(.3 - (i * 5 % 4) * .06, v), Q(.3 - (i * 5 % 4) * .06, v + .014), Q(-.06, v + .014)); } }
  // the bench, and an umbrella somebody will miss
  for (let i = 0; i < 5; i++) { wood(b, R, 0x8a6a46); const z = -.5 + i * .088; b.box(-1.6, y + .43, z, 1.2, y + .455, z + .072); } for (let i = 0; i < 2; i++) { wood(b, R, 0x8a6a46); b.box(-1.6, y + .62 + i * .13, -.575, 1.2, y + .71 + i * .13, -.55); } for (const x of [-1.45, -.2, 1.05]) { green(); if (q > 1) { tube(b, curve([[x, y, -.12], [x, y + .2, -.16], [x, y + .42, -.12]], 3), .018, 6); tube(b, curve([[x, y, -.5], [x, y + .2, -.46], [x, y + .42, -.5], [x, y + .84, -.56]], 3), .018, 6); b.bar([x, y + .42, -.52], [x, y + .42, -.1], .03); } else { b.bar([x, y, -.14], [x, y + .43, -.14], .04); b.bar([x, y, -.5], [x, y + .84, -.55], .04); } }
  lamp(b, -.4, y + 2.42, .1, .34, 0xffd29a, 0, q); if (q < 2) return;
  iron(b); b.bar([-.4, y + 2.41, .1], [-.4, y + 2.53, .1], .008); b.s(0x7a2f34, .85, 0, M.canvas); b.cyl([1.0, y + .02, -.02], [1.12, y + .62, -.1], .008, .032, 9, 2); oak(b, 0x7a4a2c, { rough: .35 }); tube(b, curve([[1.12, y + .62, -.1], [1.155, y + .8, -.125], [1.19, y + .83, -.13], [1.21, y + .78, -.128]], 3), .011, 6);
  // a clock with two faces, a sign with a bell
  green(); tube(b, curve([[-2.1, y + 2.3, .52], [-2.1, y + 2.4, .7], [-2.1, y + 2.34, .98], [-2.1, y + 2.22, 1.02]], 4), .014, 7); put(b, -2.1, y + 2.03, 1.02, PI / 2, 1, () => { green(); b.cyl([0, 0, -.05], [0, 0, .05], .19, .19, 26, 0); face(b, 0, 0, .05, .165, 8, 4); }); put(b, -2.1, y + 2.03, 1.02, -PI / 2, 1, () => face(b, 0, 0, .05, .165, 8, 4));
  post(2.02, .86, 2.0); put(b, 2.02, y + 2.2, .86, 0, 1, () => { for (const s of [0, PI]) put(b, 0, 0, 0, s, 1, () => { b.scan('paintedMetal', 0x234a6e, { own: true, wear: .3, size: .5, rough: .25 }); b.cyl([0, 0, 0], [0, 0, .012], .23, .23, 28, 2); b.s(0xf0ead8, .35); ring(b, [0, 0, .012], [0, 0, 1], .208, .006, 28, 4); brass(b, 0xd0a64a); turn(b, [[1, 0], [.94, .12], [.78, .5], [.62, .95], [.5, 1.12], [.2, 1.25], [0, 1.27]].map(([r, h]) => [r, h]), 14, 0, -.02, .004, .075); b.s(0xf0ead8, .4); text(b, 'BUS', .085, .014, 0, (u, v) => [u, v - .15, .015]); }); });
});

// ---- the fountain: a basin of worn stone, a pillar with leaves, and for a bowl a bell of bronze that stands on its head. The water runs over its lip; three small bells hang where the drops fall
export const BOWL = { r: 1.3, y: 2.74, to: 1.72, low: .64 }; // where the water leaves the bell, and where it meets the basin
const PILLAR = [[.84, .72], [.74, .8], [.6, .86], [.46, .98], [.38, 1.14], [.35, 1.32], [.37, 1.46], [.45, 1.54]], STEM = y => { for (let i = 1; i < PILLAR.length; i++) if (y < PILLAR[i][1]) { const [r, h] = PILLAR[i - 1], [s, k] = PILLAR[i]; return lerp(r, s, (y - h) / (k - h)); } return .45; };
street('fountain', [46, 150, 520], (b, q) => {
  const n = q > 1 ? 56 : q ? 24 : 10, stoneOf = (c = 0xb4ab9a, moss = .1) => b.scan('granite', c, { own: true, size: .8, wear: .75, moss }), i0 = b.n; stoneOf();
  turn(b, q > 1 ? [[3.62, 0], [3.62, .07], [3.58, .1], [3.4, .11], [3.38, .14], [3.3, .2], [3.28, .5], [3.32, .56], [3.42, .61], [3.48, .67], [3.5, .75], [3.46, .82], [3.38, .85], [3.12, .85], [3.05, .82], [3.02, .76], [3.0, .3]] : [[3.6, 0], [3.6, .1], [3.36, .12], [3.28, .5], [3.48, .66], [3.46, .82], [3.1, .85], [3.0, .3]], n);
  if (q) { wash(b, i0, (x, y, z, up) => { const k = noise(x * 1.7 + 9, y * 5, z * 1.7), r = sqrt(x * x + z * z); return r < 3.06 && y < .72 ? [0x4a5a44, .75] : y < .16 ? [0x5f5f50, .35 + k * .3] : y < .56 && k > .55 ? [0x6a6a58, (k - .55) * 2.4] : up > .7 && k > .6 ? [0x8a8a78, .4] : null; }); mellow(b, i0); }
  // the floor of the basin with what has been wished for, under clear water
  if (q > 1) { const j = b.n; b.scan('cobble', 0x7f8f88, { own: false, size: .4 }); turn(b, [[3.02, .3], [0, .31]], 40); wash(b, j, () => [0x4a6a62, .3]); const R = rng(151); for (let i = 0; i < 46; i++) { const a = R() * T, r = 1.0 + R() * 1.8; copper(b, R.pick([0xb8693c, 0xc8a04e, 0xb8b8b4]), .3); b.cyl([cos(a) * r, .312, sin(a) * r], [cos(a) * r + .002, .318, sin(a) * r], .019, .019, 9, 2); } glass(b, .42, 0x6f9c92); turn(b, [[3.03, .64], [0, .641]], 40); } else { b.s(0x25423f, .05, 0, M.window, 0, 0); turn(b, [[3.03, .64], [0, .641]], n); }
  { const j = b.n; stoneOf(0xaaa290, .14); turn(b, q > 1 ? [[.86, .3], ...PILLAR, [.5, 1.58], [.5, 1.66], [.42, 1.7], [.3, 1.72]] : [[.86, .3], [.8, .78], [.42, 1.0], [.36, 1.4], [.5, 1.6], [.3, 1.72]], q > 1 ? 32 : 10); if (q) { wash(b, j, (x, y, z) => y < .9 ? [0x4f6048, clamp(1.5 - y * 1.6) * .8] : null); mellow(b, j); } }
  if (q > 1) for (let i = 0; i < 8; i++) { const a = i / 8 * T, j = b.n; stoneOf(0xb0a896, .06); /* leaves that turn over at the top */ skin(b, 8, 9, (u, v) => { const e = u * 2 - 1, c = max(0, v - .72) / .28, y = .86 + min(v, .86) * .56 - c * c * .05, r = STEM(y) + .012 + .035 * (1 - abs(e)) + .15 * c * c, w = .175 * sin(clamp(v * .86 + .14) * PI) ** .6 * (1 + .1 * cos(v * 22)), A = a + e * w / (STEM(y) + .04); return [cos(-A) * r, y, sin(-A) * r]; }); mellow(b, j); }
  // the bell that stands on its head: green outside, bright where the water runs
  { const j = b.n; b.scan('verdigris', 0x6fa28e, { own: true, moss: 0, wear: .35, size: .8, metal: .5, rough: .4 }); turn(b, q > 1 ? [[.24, 1.7], [.36, 1.73], [.47, 1.8], [.53, 1.92], [.575, 2.08], [.63, 2.26], [.71, 2.42], [.83, 2.55], [1.0, 2.645], [1.2, 2.7], [1.29, 2.735], [1.3, 2.77], [1.24, 2.785], [1.14, 2.765], [.95, 2.71], [.7, 2.6]] : [[.24, 1.7], [.5, 1.84], [.62, 2.26], [.95, 2.62], [1.3, 2.74], [1.24, 2.785], [.9, 2.7]], n); if (q) { wash(b, j, (x, y, z, up) => { const a = Math.atan2(z, x), s = noise(a * 9, y * 1.2, 3), r = sqrt(x * x + z * z); return r > 1.22 ? [0xb08a4a, .55] : s > .56 ? [0x9cc6b2, (s - .56) * 3] : s < .4 ? [0x5a4630, (.4 - s) * 2.2] : null; }); mellow(b, j); } b.s(0x25423f, .05, 0, M.window, 0, 0); turn(b, [[1.2, 2.742], [0, 2.745]], n); if (q > 1) { b.scan('verdigris', 0x8c6a3c, { own: true, moss: 0, wear: .3, size: .5, metal: .6, rough: .35 }); for (const [r, y] of [[.605, 2.17], [.655, 2.31]]) ring(b, [0, y, 0], [0, 1, 0], r, .014, 40, 6); } }
  // a crown of iron with three small bells
  if (!q) { b.s(0x3f5a50, .5, .4); b.bar([0, 2.7, 0], [0, 3.5, 0], .1); return; }
  b.scan('verdigris', 0x4f7a6a, { own: true, moss: 0, wear: .5, size: .5, metal: .5, rough: .4 }); turn(b, [[.1, 2.7], [.07, 2.76], [.04, 2.86], [.034, 3.3], [.06, 3.34], [.06, 3.4], [.03, 3.44], [.05, 3.52], [.05, 3.57], [.015, 3.62], [0, 3.74]], q > 1 ? 14 : 7);
  for (let i = 0; i < 3; i++) { const a = i / 3 * T + .3, c = cos(a), s = sin(a), P = l => l.map(([r, y]) => [c * r, y, s * r]); b.scan('verdigris', 0x4f7a6a, { own: true, moss: 0, wear: .5, size: .5, metal: .5, rough: .4 }); tube(b, curve(P([[.03, 3.1], [.16, 3.34], [.36, 3.42], [.5, 3.32], [.5, 3.24]]), q > 1 ? 4 : 1), .016, q > 1 ? 7 : 4); if (q > 1) tube(b, curve(P([[.05, 3.2], [.2, 3.16], [.26, 3.06], [.2, 3.0], [.15, 3.06]]), 4), .011, 6); bell(b, c * .5, 3.24 - .11 * 1.35, s * .5, .11 - i * .012, q); }
  // strands of water from its lip into the basin, and eight half bells round the wall
  glass(b, .5, 0xd4e4e4); const m = q > 1 ? 14 : 8; for (let i = 0; i < m; i++) { const a = i / m * T + .2 + .1 * sin(i * 5), w = .035 + .03 * (i * 7 % 5) / 5; skin(b, 1, q > 1 ? 7 : 3, (u, v) => { const t = 1 - v, r = lerp(BOWL.r, BOWL.to, sqrt(t)), A = a + (u - .5) * w * (1 + .5 * t); return [cos(-A) * r, lerp(BOWL.y, BOWL.low, t), sin(-A) * r]; }); }
  if (q > 1) for (let i = 0; i < 8; i++) { const a = i / 8 * T + .2; bell(b, cos(a) * 3.24, .22, sin(a) * 3.24, .15, 1.4, 0x9a7a44, 14); }
});

// ---- where they stand; what one hears and sees of the water
export default () => {
  let wells = [];
  return { id: 'market',
    build() {},
    street(st) {
      const l = st.lists.get('fountain') ?? []; for (let i = 0; i < l.length; i += 9) wells.push([l[i], l[i + 1], l[i + 2], l[i + 4]]);
      for (const [k, z, h, p] of [['stall', .72, 1.8, .34], ['kiosk', 1.15, 1.9, .5], ['shelter', .1, 2.2, .42]]) { const a = st.lists.get(k) ?? []; for (let i = 0; i < a.length; i += 9) st.lamps.push([a[i] + sin(a[i + 3]) * z, a[i + 1] + h, a[i + 2] + cos(a[i + 3]) * z, p, 7]); }
    },
    live(G) {
      let t = 0, next = 2; const NOTES = [784, 880, 1047, 1175, 1319, 1568], R = rng(161), A = { x: 0, y: 0, z: 0 }, B = { x: 0, y: 0, z: 0 }, C = { x: 0, y: 0, z: 0 }, WET = [.75, .86, .88];
      return { update(dt) {
        t += dt; const p = G.S.p; let w = null, d = 38; for (const o of wells) { const q = Math.hypot(o[0] - p.x, o[2] - p.z) + abs(o[1] - p.y) * .5; if (q < d) { d = q; w = o; } } if (!w) return;
        const s = w[3], at = (o, a, r, h) => { o.x = w[0] + cos(a) * r * s; o.y = w[1] + h * s; o.z = w[2] + sin(a) * r * s; return o; };
        for (let i = 0; i < 9; i++) { const a = i / 9 * T + .05 * sin(t * 1.3 + i * 2), m = lerp(BOWL.r, BOWL.to, .72); at(A, a, BOWL.r, BOWL.y); at(B, a, m, 1.75); at(C, a, BOWL.to, BOWL.low); G.fx.ray(A, B, .07 * s, WET, 5, .5, i * .37 + .1); G.fx.ray(B, C, .09 * s, WET, 5, .42, i * .53 + .3); }
        if (d < 22 && R() < dt * 26) { at(A, R() * T, BOWL.to + (R() - .5) * .1, BOWL.low + .02); G.fx.add(R() < .5 ? 2 : 5, A.x, A.y, A.z, (R() - .5) * .5, R() * .9, (R() - .5) * .5, .05 + R() * .08, .5, [.8, .9, .92], .4, R() < .5 ? { g: 5 } : { gr: .4 }); }
        // a drop falls on one of the small bells now and then
        if (d < 17 && t > next) { next = t + 1.2 + R() * 3.4; at(A, (R() * 3 | 0) / 3 * T + .3, .5, 3.1); G.audio?.note('chime', R.pick(NOTES), 1.6, { at: A, v: .1, ref: 4 }); G.fx.add(1, A.x, A.y, A.z, 0, .2, 0, .03, .35, [1, .9, .6], .8, {}); }
      } };
    } };
};
