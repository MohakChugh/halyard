// The face of Hanlu Bay: a boardwalk, the floating market with the tea barge Red Kettle, the mosaic dragon that sleeps along the west cape, the bank with the paper boats, and Kite Hill.
import { M } from '../prefabs.js';
import { hull } from '../lands/landprefabs.js';
import { rng, lerp, smooth, clamp } from '../../core/util.js';
import { add, pen, sin, cos, atan2, hypot, max, min, abs, round, PI, TAU, SEA, tone, skin, rings, tube, ball, curve, plate, eaves, lantern, fence, leaves, blend, nrm, boards } from './hanlu_kit.js';
import { roof8 } from './hanlu_props.js';
import { barge, bargeFar } from './hanlu_barge.js';
import { kiteYard } from './hanlu_kiteyard.js';
const RED = 0xa62e20, GOLD = 0xd9a441, WOOD = 0x7a5a38, DECK = SEA + .62;
export const MARKET = [-455, 1657], BARGE = [-455, 1792.5], KITES = [712, 1880];
// where the paved town ends and the quay begins
export const quay = x => 1650 + (x + 500) * (x < -500 ? .1125 : .0125);

// ---- single large pieces
// six metres of boardwalk on piles; a gangway from the quay down to the rafts
add('boardwalkH', 420, b => { const R = rng(31); boards(b, 6, -3, 3, .16, R, 0x8f7350, .18); pen(b, 'timber', 0x4a3b2c); for (const x of [-2.7, -.9, .9, 2.7]) b.box(x - .1, -.2, -3, x + .1, .11, 3); for (const x of [-2.7, 2.7]) for (const z of [-2.4, 2.6]) { pen(b, 'bark', 0x4f4030); b.cyl([x, -7, z], [x, .1, z], .19, .16, 11, 0); pen(b, 'earth', 0x2c3b20); b.lathe([[.2, -2.2], [.215, -1.7], [.18, -1.35]], 11, x, z); } pen(b, 'timber', 0x3a3026); b.box(-3, -.3, 2.88, 3, .20, 3.02, ''); pen(b, 'timber', 0x6a5238); b.box(-3, .16, 2.72, 3, .27, 2.86); for (const x of [-2, 0, 2]) b.box(x - .07, .14, 2.74, x + .07, .17, 2.84); }, { near: 44, far: b => { pen(b, 'plank', 0x8f7350); b.box(-3, .02, -3, 3, .16, 3, 'b'); pen(b, 'timber', 0x3a3026); b.box(-3, -.3, 2.86, 3, .26, 3.04, ''); for (const x of [-2.7, 2.7]) b.cyl([x, -7, 2.6], [x, .02, 2.6], .17, .17, 5, 0); } });
add('gangwayH', 300, b => { const y = z => .16 - (z + 3) / 6 * 1.24; pen(b, 'timber', 0x9a7a52); b.quad([-1.5, y(3), 3], [1.5, y(3), 3], [1.5, y(-3), -3], [-1.5, y(-3), -3]); b.s(0x5a4630, .9); for (let i = 0; i < 12; i++) { const z = -2.7 + i * .5; b.box(-1.4, y(z), z - .03, 1.4, y(z) + .035, z + .03, 'b'); } for (const s of [-1.5, 1.5]) { b.bar([s, y(-3) - .1, -3], [s, y(3) - .1, 3], .1, .22); fence(b, [[s, y(-3), -3], [s, y(3), 3]], 1, .045, 1.5); } });
// two tall poles in the water and the ropes the umbrellas hang on, nine metres of it
add('umbFrame', 420, b => { pen(b, 'bamboo', 0xb8a35e); for (const s of [-3.4, 3.4]) { b.cyl([s, -8, 0], [s, 7.1, 0], .09, .06, 7, 2); b.s(0x2a2118, .9); b.bar([s, 7.02, 0], [s, 7.02, 9], .024); pen(b, 'bamboo', 0xb8a35e); } b.bar([-3.4, 6.95, 0], [3.4, 6.95, 0], .06); });
// from the last raft up to the deck of the tea house, five metres
add('plankway', 260, b => { const y = z => -.40 + (z + 2.5) / 5 * .41; pen(b, 'plank', 0x8a6a48); for (const s of [-1, 1]) b.bar([s * .45, y(-2.5), -2.5], [s * .45, y(2.5), 2.5], .88, .07); pen(b, 'timber', 0x5a4632); for (let i = 0; i < 11; i++) { const z = -2.3 + i * .46; b.box(-.88, y(z) + .03, z - .025, .88, y(z) + .065, z + .025, 'b'); } for (const s of [-.95, .95]) { for (const z of [-2.4, 0, 2.4]) b.lathe([[.04, y(z) - .1], [.04, y(z) + 1.0], [.06, y(z) + 1.04], [0, y(z) + 1.1]], 7, s, z); pen(b, 'rope', 0xb09a6a); for (const z of [-2.4, 0]) tube(b, Array.from({ length: 7 }, (_, i) => [s, y(z + i * .4) + .98 - sin(i / 6 * PI) * .14, z + i * .4]), .022, 5); pen(b, 'timber', 0x5a4632); } });
add('teaBench', 200, b => { pen(b, 'timber', 0x6a3a26); b.box(-.95, .4, -.2, .95, .46, .2); for (const s of [-.75, .75]) b.box(s - .05, 0, -.17, s + .05, .4, .17, 't'); });
add('teaTable', 200, b => { pen(b, 'timber', 0x6a3a26); b.box(-.7, .66, -.45, .7, .72, .45); b.box(-.08, 0, -.08, .08, .66, .08, 't'); b.s(0x8a3a24, .25); b.lathe([[.06, .72], [.13, .78], [.12, .86], [.05, .92], [0, .94]], 9, -.1); b.bar([.02, .82, 0], [.1, .88, 0], .03); b.s(0xe8e4d8, .25); for (const [x, z] of [[-.42, .2], [.34, .22], [.4, -.2], [-.36, -.24]]) b.lathe([[.03, .72], [.055, .79], [.045, .79], [.02, .74]], 8, x, z); });
// ---- the market itself
export function market(k) {
  const [x0, z0] = MARKET, R = k.R, pier = [z0 + 6, 1783], C = [1684, 1722, 1760], PAINT = ['#2f6f7a', '#a83a2a', '#3f7a4a', '#c98a2a', '#4a5f8a', '#7a3a4a', '#d8cfb8', '#2a4a4a'].map(tone), kinds = ['boFruit', 'boGreen', 'boFlower', 'boCook', 'boPots', 'boMat'];
  for (const [a, b] of [[-538, -362], [-326, -296]]) { const n = round((b - a) / 6), w = (b - a) / n; for (let i = 0; i < n; i++) { const x = a + w * (i + .5), z = quay(x) + 3.1, q = x < -500 ? -.112 : -.0125; k.put('boardwalkH', x, 0, z, q, { sx: w / 6 * 1.01 }); k.box(x, z, w * 1.02, 6, q, -.3, .16); if (i % 3 === 1) k.put('duoLamp', x, .16, z + 2.3, 0), k.lamp(x, 3.8, z + 2.3, .6, 15); else if (abs(x - x0) > 4) k.put(i % 3 ? 'flowerTub' : 'bench', x + 1.4, i % 3 ? .16 : 0, z + (i % 3 ? 2.4 : 1.4), 0, { tint: tone(R.pick(['#e0507a', '#f0c040', '#f4eee0', '#c0342c'])) }); } }
  k.put('gangwayH', x0, 0, quay(x0) + 9.1, 0, { sx: 1.45 }); k.ramp([x0, .16, quay(x0) + 6.1], [x0, DECK, quay(x0) + 12.1], 4.4, .5);
  for (let z = pier[0] + 3; z < pier[1]; z += 6) k.put('pontoon', x0, SEA, z, 0, { sx: 1.5 }); k.box(x0, (pier[0] + pier[1]) / 2, 4.5, pier[1] - pier[0], 0, SEA - .3, DECK);
  for (let i = 0; i < 6; i++) k.put('umbFrame', x0, SEA, z0 + 7 + i * 9, 0); for (let i = 0; i < 33; i++) k.put('brollies' + i % 3, x0, SEA + 1.6, z0 + 7.8 + i * 1.62, 0);
  let n = 0; C.forEach((z, c) => {
    for (const s of [1, -1]) {
      for (let i = 0; i < 9; i++) k.put('pontoon', x0 + s * (5.25 + i * 6), SEA, z, PI / 2); k.box(x0 + s * 29.2, z, 54.2, 3, 0, SEA - .3, DECK);
      for (let i = 0; i < 5; i++) { const x = x0 + s * (7 + i * 12); k.put('marketMast', x, DECK, z + (i & 1 ? 1.3 : -1.3), 0); k.lamp(x, DECK + 3.4, z, .5, 13); if (i < 4) k.put('lanterns', x + s * 6, DECK + 4.3, z, 0, { s: 1 }); }
      for (const t of [1, -1]) for (let x = 7.5 + R() * 2; x < 56;) { const gap = R() < .16; if (!gap) { const bx = x0 + s * x, bz = z + t * (1.5 + 3.75), kind = kinds[(n * 5 + c * 2 + (t > 0 ? 1 : 0)) % 6]; k.put(kind, bx, SEA, bz, (t > 0 ? PI : 0) + R.range(-.05, .05), { tint: PAINT[n % 8] }); k.box(bx, bz, 1.7, 6.6, 0, SEA - .3, SEA + .38); if (R() < .72) k.who(bx, SEA + (R() < .5 ? .1 : 0), bz + t * (.9 + R() * .9), t > 0 ? PI : 0, R.pick(['sit', 'sit', 'sit', 'hip', 'wave', 'point'])); n++; } x += gap ? 3.4 : R.range(2.5, 3.5); }
      for (let i = 0; i < 7; i++) { const x = x0 + s * R.range(6, 54); k.who(x, DECK, z + R.range(-1, 1), R() * TAU, R.pick(['look', 'idle', 'point', 'behind', 'folded', 'phone', 'wave'])); }
    } });
  for (let i = 0; i < 8; i++) k.who(x0 + (i & 1 ? 1.4 : -1.4), DECK, z0 + 14 + i * 14, R() * TAU);
  for (const [x, z, a] of [[-524, 1703, .3], [-388, 1704, -.2], [-520, 1742, 1.2], [-374, 1737, 1.4], [-486, 1741, .1]]) k.put('raftGarden', x, SEA, z, a), k.box(x, z, 4.6, 3.2, a, SEA - .3, SEA + .32);
  // the boat nobody rows: far out at the end of the last raft
  const q = [-517.5, 1774]; k.put('boMat', q[0], SEA, q[1], .5, { tint: PAINT[4] }); k.box(q[0], q[1], 1.7, 6.6, .5, SEA - .3, SEA + .38); k.put('marketMast', q[0] + 1.4, SEA, q[1] - 2.6, 1.2, { s: .8 }); k.lamp(q[0], SEA + 2.6, q[1], .5, 10); for (let i = 0; i < 9; i++) k.put(i % 4 ? 'catSleep' : 'catSit', q[0] + sin(i * 2.4) * .5 + sin(.5) * (i - 4) * .5, SEA + (i % 4 ? .56 : .4), q[1] + cos(i * 2.4) * .3 + cos(.5) * (i - 4) * .5, i * 1.9, { tint: tone(['#d98a3a', '#e8e0d0', '#3a3634', '#a89a88', '#c8763a'][i % 5]) });
  // the Red Kettle
  const [bx, bz] = BARGE; k.shape(barge, bx, SEA, bz, 46, [[95, bargeFar]]); k.bells.push(['gong', 'gongDisc', bx - 14.4, SEA + 3.55, bz, PI / 2]);
  k.put('plankway', x0, SEA + 1.02, 1784.9, 0); k.ramp([x0, DECK, 1782.4], [x0, SEA + 1.03, 1787.4], 1.9, .4);
  const D = SEA + 1, box = (a, c, w, d, y0, y1) => k.box(bx + a, bz + c, w, d, 0, SEA + y0, SEA + y1); box(0, 0, 31.6, 11, -.6, 1); for (const s of [1, -1]) { k.ramp([bx + s * 15.6, SEA + 1, bz], [bx + s * 17.5, SEA + 2.6, bz], 7, 1); }
  box(0, 0, 27, 12, 4.75, 5.3); box(0, 0, 22.4, 7, 5.3, 8.5); box(0, .95, 7, .9, 1, 2.08); box(0, 2.9, 2.6, 1.8, 1, 3.4); k.disc(bx, bz, 3.9, SEA + 12.4, SEA + 20, 12); k.disc(bx, bz, 1.9, SEA + 20, SEA + 20.5, 10); for (const s of [1, -1]) { k.ramp([bx - s * 0, SEA + 8.3, bz + s * 5], [bx, SEA + 11.1, bz], 21, .8); }
  for (const [a, c, r] of [[-8.6, -2.6, 0], [-8.6, 2.4, 0], [8.6, -2.6, 0], [8.6, 2.4, 0], [-5, -2.8, 0], [5, -2.8, 0]]) { k.put('teaTable', bx + a, D, bz + c, r); for (const s of [1, -1]) { k.put('teaBench', bx + a, D, bz + c + s * .85, 0); if (R() < .8) k.who(bx + a - .4 + R() * .8, D, bz + c + s * .85, s > 0 ? PI : 0, 'sit'); } }
  k.who(bx + .4, D, bz + 1.7, PI, 'idle'); k.who(bx - 2.4, D, bz + 1.8, PI, 'hip'); for (const [a, c] of [[-9, -3.6], [0, -3.4], [9, -3.6], [-9, 3.4], [0, 2.4], [9, 3.4]]) k.lamp(bx + a, SEA + 3.9, bz + c, .55, 12); k.lamp(bx, SEA + 16, bz - 6, 1, 42); k.lamp(bx, SEA + 16, bz + 6, 1, 42);
  k.noBoats(x0, 1725, 88); k.noBoats(bx, bz, 34);
}

// ---- the green bank between the piers: stone steps for the paper boats
export function bank(k) {
  const x = -226, z = 1722, y = k.h(x, z - 8), R = k.R; k.bare(x, 1700, 34); for (let i = 0; i < 5; i++) { k.put('stepH', x, y - .1 - i * .36, z - 4 + i * 1.3, 0); k.box(x, z - 4 + i * 1.3 + .1, 15, 1.7, 0, y - 3, y - .1 - i * .36); } k.box(x, z - 9, 15, 9, 0, y - 2, y - .02); k.put('stepH', x, y - .02, z - 9, 0, { sz: 5.2 });
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const px = x + s * 8.4, pz = z - 12 + i * 5.4; k.put('stoneLamp', px, k.h(px, pz) - .1, pz, 0); k.lamp(px, k.h(px, pz) + 1.5, pz, .45, 11); }
  k.put('pavilion', x - 20, k.h(x - 20, 1696) - .05, 1696, .4); k.lamp(x - 20, k.h(x - 20, 1696) + 2.6, 1696, .6, 12); k.disc(x - 20, 1696, 3.2, k.h(x - 20, 1696) - 2, k.h(x - 20, 1696) + .27, 8); k.who(x - 21, k.h(x - 20, 1696) + .27, 1694, 2); k.who(x - 17.6, k.h(x - 20, 1696) + .3, 1696, -1.57, 'sit');
  for (let i = 0; i < 6; i++) k.put('stoneSeat', x + (i % 2 ? 5.2 : -5.2), y - .02, z - 12.4 + floor2(i) * 2.6, i % 2 ? -PI / 2 : PI / 2); for (let i = 0; i < 5; i++) k.who(x - 5 + i * 2.6, y - .02, z - 7.5 + R(), R.range(-.5, .5), R.pick(['look', 'idle', 'wave', 'point'])); k.put('kumquat', x - 6.6, y - .02, z - 13, 0, { s: 1.5 }); k.put('kumquat', x + 6.6, y - .02, z - 13, 2, { s: 1.5 });
  k.boats = [x, y - .1 - 4 * .36, z - 4 + 4 * 1.3];
}
const floor2 = i => i >> 1;
add('stepH', 420, b => { pen(b, 'stone', 0xa9a59a); b.box(-7.5, -.6, -.75, 7.5, 0, .75, 'b'); });
add('stoneLamp', 420, b => { pen(b, 'stone', 0xa39e92); b.lathe([[.42, 0], [.42, .16], [.2, .3], [.16, .95], [.4, 1.12], [.42, 1.22]], 6); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.bar([cos(a) * .3, 1.22, sin(a) * .3], [cos(a) * .3, 1.62, sin(a) * .3], .07); } b.s(0xffc070, .5, 0, M.lamp, 0, 1); b.cyl([0, 1.22, 0], [0, 1.6, 0], .2, .2, 6, 0); pen(b, 'stone', 0x8f8a7c); b.lathe([[.62, 1.6], [.5, 1.72], [.2, 1.94], [.12, 1.98], [.13, 2.1], [0, 2.22]], 6); }, { near: 150, far: b => { b.s(0xa39e92, .9); b.cyl([0, 0, 0], [0, 1.2, 0], .3, .2, 5, 0); b.cyl([0, 1.6, 0], [0, 2.1, 0], .6, .05, 5, 1); b.s(0xffc070, .5, 0, M.lamp, 0, 1); b.cyl([0, 1.2, 0], [0, 1.6, 0], .3, .3, 5, 0); } });

// ---- Kite Hill: a reel for every giant kite, a pavilion, wind wheels in the grass
export const REELS = [[640, 1905], [690, 1938], [742, 1915], [780, 1860], [706, 1850]];
export function kiteHill(k) {
  const [x0, z0] = KITES, R = k.R; k.clear(x0, z0 + 20, 125); const y = (x, z) => k.h(x, z); /* the wild plants keep off the way of the carp and of whoever runs with a kite */ for (const [x, z, r] of [[700, 1915, 24], [722, 1896, 16], [706, 1850, 9]]) k.bare(x, z, r);
  k.put('pavilion', x0, y(x0, z0) + .1, z0, 0, { s: 1.35 }); k.disc(x0, z0, 4.4, y(x0, z0) - 2, y(x0, z0) + .1 + .43, 8); k.lamp(x0, y(x0, z0) + 3.6, z0, .7, 16);
  REELS.forEach(([x, z], i) => { k.put('reelH', x, y(x, z), z, i); k.box(x, z, 1.6, 1.2, i, y(x, z) - 1, y(x, z) + 1.3); k.who(x + sin(i) * 1.7, y(x + sin(i) * 1.7, z + cos(i) * 1.7), z + cos(i) * 1.7, i + PI, 'look'); });
  for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 12 + 9.4 * Math.sqrt(i), x = x0 + cos(a) * r, z = z0 + sin(a) * r * 1.15; if (k.land.water(x, z) > -90 || y(x, z) < 4) continue; k.put('pinwheel', x, y(x, z) - .05, z, -.9 + R.range(-.5, .5), { s: R.range(.8, 1.5), tint: tone(R.pick(['#e0483a', '#f0b63a', '#3f8f9a', '#e87a9a', '#6fae5a', '#f0e8d8'])) }); }
  for (const [x, z, a] of [[694, 1968, 0], [728, 1972, .1], [664, 1950, -.3], [764, 1950, .4]]) { k.put('stoneSeat', x, y(x, z) - .05, z, a); if (R() < .7) k.who(x, y(x, z), z, a, 'sit'); }
  for (let i = 0; i < 8; i++) { const a = R() * TAU, r = R.range(9, 40), x = x0 + cos(a) * r, z = z0 + sin(a) * r; k.who(x, y(x, z), z, R() * TAU, R.pick(['look', 'point', 'wave', 'idle', 'look'])); }
  for (const [x, z] of [[668, 1868], [752, 1890], [700, 1916], [726, 1836]]) { k.put('stoneLamp', x, y(x, z) - .1, z, 0); k.lamp(x, y(x, z) + 1.5, z, .5, 12); }
  { const dice = k.R; k.R = rng(8123); kiteYard(k, x0, z0); k.R = dice; } /* dice of its own: what is built after it keeps its place */
}
add('reelH', 300, b => { pen(b, 'timber', 0x7a5a38); for (const s of [-.7, .7]) { b.bar([s, 0, -.5], [s, 1.2, 0], .12); b.bar([s, 0, .5], [s, 1.2, 0], .12); } b.s(0xc0392b, .5); b.cyl([-.6, 1.1, 0], [.6, 1.1, 0], .42, .42, 14); b.s(0xe8dcc0, .8); b.cyl([-.45, 1.1, 0], [.45, 1.1, 0], .5, .5, 14, 0); b.s(0x3a3d3f, .5, .5); b.bar([.6, 1.1, 0], [.95, 1.1, 0], .05); b.bar([.95, 1.1, 0], [.95, 1.5, 0], .05); });
add('pinwheel', 260, b => { b.s(0xd8c088, .8); b.cyl([0, 0, 0], [0, 1.5, 0], .025, .02, 5, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = a + .75; b.s(0xffffff, .5, 0, M.plain, 1); b.tri([0, 1.5, .06], [sin(a) * .42, 1.5 + cos(a) * .42, .06], [sin(c) * .24, 1.5 + cos(c) * .24, .16]); b.s(0xffffff, .5, 0, M.plain, .5); b.tri([0, 1.5, .06], [sin(c) * .24, 1.5 + cos(c) * .24, .16], [sin(c) * .4, 1.5 + cos(c) * .4, .05]); } pen(b, 'gild', GOLD); b.cyl([0, 1.5, .05], [0, 1.5, .2], .05, .04, 8); }, { flat: 1 });
void clamp; void hypot; void atan2; void leaves; void roof8; void WOOD;
