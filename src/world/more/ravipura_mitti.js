// Mittipur, the village of the potters, out in the empty plain in the west. x and z are metres east and south of its middle; one comes in through the gate of pots in the south
import { raise, lane } from './ravipura_kit.js'; import { SITE, MITTI as V } from './ravipura_spots.js';
import { pot } from './ravipura_bigpot.js'; import { hut, kiln, shed, gate, tower, bowls } from './ravipura_huts.js'; import { live as wheel } from './ravipura_wheel.js';
import { ringSeat } from './ravipura_banyan.js'; import { rng } from '../../core/util.js'; import { sin, cos, atan2 } from '../../core/exact.js';
const { PI } = Math, [X, , Z] = SITE.mitti, HUT = [0, 1, 2].map(hut);
// how high the ground lies where something stands: everything is set on the ground right there
const lamps = [[-3.9, 21.5, 1.2], [3.9, 21.2, -1.4], [-5.8, -9.5, 2], [7.4, -5.2, 4], [-17.6, -3.2, .4], [18.6, 11.4, 2.7]];

export function build(c) {
  const g = (x, z) => c.land.h(X + x, Z + z), at = (n, x, z, a = 0, o = {}, up = 0) => c.prop(n, X + x, g(x, z) + up, Z + z, a, { v: .5, ...o }), up = (n, fn, x, z, a = 0, o) => raise(c, n, fn, X + x, g(x, z), Z + z, a, o), who = (x, z, a, clip, m = 'stand', y = 0) => c.spots.push([X + x, g(x, z) + y, Z + z, a, clip, m]);
  c.plots.push([X, Z - 3, 33]); up('rvBigPot', pot, ...V.pot); at('rvBigPotIn', ...V.pot); V.huts.forEach(([x, z, k, a], i) => up('rvRound' + k, HUT[k], x, z, a, { v: i === 4 ? .5 : [.37, .3, .62, .7, .9][i % 5] })); /* a lamp behind every window but one: there they are asleep already */ up('rvKiln', kiln, ...V.kiln); up('rvPotShed', shed, ...V.shed); at('rvWheelStand', ...V.wheel, 0); up('rvPotGate', gate, ...V.gate); up('rvDoveTower', tower, ...V.tower); up('rvBowls', bowls, ...V.bowls);
  // a wall of pots to both sides of the gate, one piece is missing: the goats know why
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { if (s > 0 && i === 3) continue; const a = s * (.182 + i * .124), x = sin(a) * 26.5, z = cos(a) * 26.5 - 1.6; raise(c, 'rvPotWall', wall, X + x, g(x, z) - .02, Z + z, a); }
  for (const [x, z, a] of [[-4.6, -5.2, .25], [-4.9, -4.1, .22], [-5.2, -3.0, .2], [-2.6, 8.8, -.5], [-3.2, 9.8, -.5]]) { at('rvPotRow', x, z, a); c.C.prism([[-1.6, -.24], [1.6, -.24], [1.6, .24], [-1.6, .24]].map(([u, v]) => [X + x + u * cos(a) + v * sin(a), Z + z - u * sin(a) + v * cos(a), 1]).reverse(), -.6, g(x, z) + .16, { soft: 1 }); }
  for (const [x, z, a] of [[7.0, -11.6, -.55], [-20.4, -4.6, 1.2], [15.2, -14.4, .9]]) at('rvPotHeap', x, z, a, {}, -.02); at('rvWoodPile', 13.6, -18.6, -.3); at('rvWoodPile', 12.7, -20.4, -.2, { v: .2 });
  // under the tree, at the doors, by the fire
  up('rvRingSeat', ringSeat, ...V.tree); for (const [x, z, a] of [[10.4, -3.6, 2.6], [-12.2, 12.2, .6]]) at('rvCot', x, z, a); at('rvChulha', 12.4, 12.4, -2.3); at('rvJars', 18.6, 14.8, -2.2); at('rvOxCart', 9.0, 17.2, -1.1); at('rvHay', -26.4, 8.6, .4); at('rvHay', 26.8, -3.4, 1.4, { s: .85 }); at('rvTrough', 22.4, -2.8, .3); at('rvPatch', -18.6, 9.6, 1.1); at('rvPatch', 25.4, 13.6, .5); at('rvSeat', -20.9, -16.4, .55);
  for (const [n, x, z, a] of [['rvCowLie', 23.6, .2, 2.2], ['rvGoat', 15.4, 22.6, 2.4], ['rvGoat2', 14.2, 24.4, -2.6], ['rvGoat', 17.2, 24.0, .6], ['rvHen', -8.4, 10.6, 1], ['rvHen', -7.6, 11.6, 3.4], ['rvHen', 3.2, -7.0, 5], ['rvHen', 4.2, -7.6, 2.2], ['rvPigeons', -19.4, -9.4, .4], ['rvPigeons', -1.2, 3.4, 2]]) at(n, x, z, a); at('cat', 1.02, -10.6, .8, {}, .50);
  for (const [x, z, a] of lamps) at('rvYardLamp', x, z, a); for (let i = 0; i < 9; i++) { const a = -2.15 + i * .13; at('rvWattle', sin(a) * 31, cos(a) * 31, a + PI, {}, -.04); }
  // the potter at his boards, his wife at the rows, one who paints, one who listens, two who only sit
  who(-12.6, 2.4, 2.4, 'look'); who(-3.4, -4.6, -1.5, 'point'); who(-6.6, -2.2, .4, 'behind'); who(-2.0, -7.6, 2.9, 'look'); who(.9, -7.4, -2.8, 'point'); who(6.4, 4.4, 3.6, 'idle'); who(17.4, -10.6, -1.2, 'folded'); who(8.2, -16.2, 1.9, 'look'); who(13.2, 11.2, .6, 'look'); who(-21.4, -8.6, -2.4, 'look'); who(-1.6, 17.6, .6, 'idle'); who(-.6, 18.2, -2.4, 'phone'); who(9.6, -3.4, 2.6, 'sit', 'sit', .05); { const [x, z] = V.tree; for (const a of [.6, 2.4]) who(x + cos(a) * 1.95, z + sin(a) * 1.95, atan2(cos(a), sin(a)), a < 1 ? 'sitBack' : 'sit', 'sit', .13); }
  // trodden earth, a cart track to Field Road, foot paths behind the huts
  (c.paths ??= []).push({ p: [[X - .5, Z + 1]], w: 40, k: 0 }); lane(c, [[0, 19], [0, 27], [-6, 40], [-30, 53], [-80, 58], [-140, 44], [-210, 6], [-270, -44], [-330, -78], [-353, -84]].map(([x, z]) => [X + x, Z + z]), 3.4, 3); lane(c, [[-19, -3], [-26, 0], [-31, 10], [-28, 21], [-17, 24]].map(([x, z]) => [X + x, Z + z]), 1.1, 0); lane(c, [[-16, -8], [-20, -11], [-22.4, -11.6]].map(([x, z]) => [X + x, Z + z]), 1.2, 0); lane(c, [[4, -21], [2, -29], [-9, -38], [-28, -46]].map(([x, z]) => [X + x, Z + z]), 1.0, 0);
}
const wall = b => b.solid(-1.65, -.6, -.2, 1.65, 1.12, .2);
export function street(st, c) {
  const g = (x, z) => c.land.h(X + x, Z + z), T = (x, z, k, s, col) => st.trees.push([X + x, g(x, z), Z + z, k, s, ...(col ? [col] : [])]), B = (x, z, k, s) => st.shrubs.push([X + x, g(x, z), Z + z, k, s]);
  T(...V.tree, 'oak', 1.0); for (const [x, z, k, s] of [[-29, -4, 'umbrella', .95], [11, 31, 'oak', .7], [-9, -29, 'palm', .95], [5.6, -30, 'palm', 1.05], [7.4, -31.4, 'palm', .8], [-34, 16, 'palm', .9], [33, 15, 'umbrella', .85], [31, -20, 'oak', .75], [-20, 28, 'oak', .65], [-32.4, 17.6, 'palm', .75]]) T(x, z, k, s); for (const [x, z, k, s] of [[-24.5, 14, 'shrub', .8], [-18.6, 20, 'bush', .8], [20.6, 21, 'shrub', .9], [27, 5, 'bush', .9], [-9.6, -20, 'shrub', .8], [5.2, -24, 'shrub', 1], [18, -23, 'bush', .9], [-28, -12, 'shrub', 1], [23.6, -14, 'shrub', .8], [-10.8, 25.6, 'bush', .7], [10.6, 26.8, 'bush', .8], [-13.6, 20.6, 'bush', .6]]) B(x, z, k, s);
  for (const [x, z, a] of lamps) st.lamps.push([X + x + .34 * cos(a) + .31 * sin(a), g(x, z) + 2.45, Z + z - .34 * sin(a) + .31 * cos(a), .7, 14]); { const [x, z, a] = V.kiln; st.lamps.push([X + x + sin(a) * 2.6, .7, Z + z + cos(a) * 2.6, .9, 9]); } { const [x, z, a] = V.shed; st.lamps.push([X + x + sin(a) * .8, 1.9, Z + z + cos(a) * .8, .7, 8]); } const [px, pz] = V.pot; st.lamps.push([X + px, 3.2, Z + pz + 6.6, .8, 9]);
}
// the lamp of the Big Pot burns by day as well
export const lit = [[X + V.pot[0], 5.1, Z + V.pot[1], 8, [2.3, 1.5, .8], 30]];

export function live(G) {
  const [sx, sz, sa] = V.shed, w = wheel(G, [X + sx, G.here?.land?.h(X + sx, Z + sz) ?? -.15, Z + sz, sa]), P = G.P.camera.position, R = rng(5), [px, pz] = V.pot, [kx, kz] = V.kiln, puffs = [{ x: X + px + 1, y: 11.7, z: Z + pz - 1.36, t: 0, s: .22, c: [.42, .41, .40] }, { x: X + kx, y: 2.9, z: Z + kz, t: .4, s: .42, c: [.30, .28, .26] }];
  return { run: w.run, update(dt) {
    w.update(dt); const d = (P.x - X) ** 2 + (P.z - Z) ** 2; if (d > 9e4 || !G.fx?.add) return;
    // smoke from the stove of the Big Pot and from the kiln
    for (const o of puffs) if ((o.t -= dt) < 0) { o.t = .34 + R() * .3; G.fx.puff(o, 1, .12, o.s, o.c, .15, .7, 3.6); }
  } };
}
