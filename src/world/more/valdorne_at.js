// Where the extra places of Valdorne stand: [x, y, z, yaw]. y is the height of their floor, yaw where their front looks (0 is +z, south).
// Shared by what draws them (world/more/valdorne*.js) and by what is told about them (game/extra/valdorne.js), so that both always agree.
import { atan2, sin, cos } from '../../core/exact.js';
import { lerp, smooth } from '../../core/util.js';
export const AT = {
  globe: [-2350, -1.5, -450, .4], // on the plain west of the town
  breakfast: [-6050, 68.8, -3850, .6], // the flat mountain in the far west
  veil: [-243, 524, -4571, -Math.PI / 2], // a terrace in the cliff above the reservoir
  ice: [-3020, 1117, -6690, 0], summit: [-3005, 2126.3, -7618, .376], // the highest point of the country
  raft: [-520, 293, -4190, 2.527], // where the wire from the falls ends; 0 is the water of the reservoir
  meadow: [-1700, 14.6, 2900, 0], // where the balloons stand, south west of the town
  basins: [2396, 676, -6690, 0], // a slope in the north east where a warm spring comes out
  isle: [5740, 34.2, -1470, -1.37], // an island in the eastern lake
  tree: [3900, 49.6, 300, Math.PI], // meadows between the lakes
  tower: [-560, 293, -6350, 0], // in the reservoir; 0 is the water
  central: [60.9, .16, -347.6, -.09] // the market square of the old town, round its well
};
// a point given in the axes of a place (x to its right hand side seen from the front, z out of its front), as a point of the country; with turn also where one looks
export const at = (k, x, y, z, turn) => { const [X, Y, Z, w] = AT[k], s = sin(w), c = cos(w), r = v => Math.round(v * 100) / 100, p = [r(X + x * c + z * s), r(Y + y), r(Z - x * s + z * c)]; if (turn !== undefined) p.push(r(w + turn)); return p; };
// The slide in the Blue Hall, in the axes of the ice: from the edge of the hole in the roof once round the hall and out on its floor, t from 0 to 1
export const HOLE = [3.6, -12];
export const SLIDE = t => {
  const a = .3 - t * Math.PI * 2.12, r = lerp(3.1, 9.6, smooth(0, .34, t)) - 1.2 * smooth(.8, 1, t), c = smooth(0, .3, t);
  return [lerp(HOLE[0], 0, c) + cos(a) * r, lerp(17.9, 2, 1 - (1 - t) ** 1.15), lerp(HOLE[1], -8.6, c) + sin(a) * r * .94];
};
// The wire from the gallery behind the falls to the raft: where the feet of somebody are who hangs on it, in the axes of the falls. The rope is 2.1 m higher
export const WIRE = t => [lerp(.8, 381, t), lerp(6.8, -230.3, t) - 118 * t * (1 - t), lerp(14.35, 277, t)];
// The balloon that takes people up: where it is s seconds after it was let go, from its place on the meadow [x, y, z]; T: how long it is away
export const ROUND = { T: 152, at: s => { const a = smooth(12, 142, s) * Math.PI * 2, r = 128, h = smooth(2, 64, s) * (1 - smooth(98, 149, s)); return [sin(a) * r, 92 * h, (cos(a) - 1) * r]; } };
// a path of the axes of a place as points of the country
export const line = (k, f, n = 40) => Array.from({ length: n + 1 }, (_, i) => at(k, ...f(i / n)));
// The nine basins from top to bottom, in their own axes: x and z of the middle, half as wide and half as deep, height of the water
export const NINE = [[7, -109, 6.5, 5, 67.9], [6, -97.9, 7, 5.6, 59.1], [4, -85.8, 8.5, 6, 51.7], [1, -73.5, 8, 5.8, 45.9], [-3, -60.8, 9.5, 6.4, 38], [-6, -48.3, 8.5, 5.6, 26], [-7, -36.4, 9, 5.8, 16.9], [-7, -24.9, 8, 5.2, 10], [-4, -12.8, 10, 6.4, 4.4]];
// where the water leaves basin i and where it arrives in the next: [x, z, x, z]
export const SPILL = NINE.slice(0, 8).map(([x, z, a, b], i) => { const d = NINE[i + 1][0] - x, X = x + d * .5, Z = z + b * Math.sqrt(1 - (d * .5 / a) ** 2) + .15; return [X, Z, X + d * .2, Z + 3.1]; });
// The way down through all of them, sitting: a line of points from the rim of the first to the last. The stone of a spill begins .34 m outside of the rim
export const NINEDOWN = () => {
  const l = [[13.3, NINE[0][4] + .28, -108.6], [12.2, NINE[0][4] + .1, -108.4]], down = ([X, Z, u, w], t) => { const k = t + .37 / Math.sqrt((u - X) ** 2 + (w - Z) ** 2); return [lerp(X, u, k), lerp(Z, w, k)]; };
  NINE.forEach(([x, z, , , y], i) => {
    const [ex, ez] = i ? down(SPILL[i - 1], 1) : [9.4, -108]; for (let k = 0; k <= 5; k++) { const t = k / 5, [X, Z] = SPILL[i] ?? [-4, -10.5]; l.push([lerp(ex, X, t), y + .03 + (SPILL[i] ? .22 * smooth(.75, 1, t) : 0), lerp(ez, Z, t)]); }
    if (SPILL[i]) { const n = NINE[i + 1][4]; for (let k = 1; k < 9; k++) { const t = k / 9, [X, Z] = down(SPILL[i], t); l.push([X, lerp(y + .25, n + .05, smooth(0, 1, t)), Z]); } }
  });
  return l;
};
// The stairs beside them: [x, height, z] of its corners from the bathing deck up to the spring
export const STAIR = [[7.4, 1.5, -.4], [8.4, 4.7, -12.8], [3.6, 10.3, -24.9], [4.4, 18.3, -36.4], [5.2, 26.4, -48.3], [12.6, 33.2, -53],
  [9.2, 38.3, -60.8], [11.6, 46.2, -73.5], [15.2, 52, -85.8], [15.6, 60.4, -97.9], [15.6, 68.2, -108.6]];
// The House Tree, in its own axes. Its chute: from the edge of the second floor once round the trunk and out over the grass; a: where on the edge it begins
const DOWN = 5.1, RUN = 4.6;
export const CHUTE = {
  a: 3.6,
  at: t => {
    const u = Math.min(1, t / .86), a = 3.6 + u * DOWN, r = lerp(6.75, 9.8, smooth(0, .3, u)) + .7 * smooth(.6, 1, u), y = lerp(15.24, .62, u - .09 * sin(u * Math.PI * 2) * (1 - u)), p = [cos(a) * r, y, sin(a) * r];
    if (t <= .86) return p; const v = (t - .86) / .14 * RUN; return [p[0] - sin(a) * v, lerp(.62, .34, v / RUN), p[2] + cos(a) * v]; // the last metres go straight on and end just above the grass
  }
};
// its nest: how high and how wide. The long swing: where its ropes are tied
export const NEST = { y: 30.6, r: 1.95 }, PIVOT = [.58, 20.36, 13.5];
// The long line of the telephone exchange, in its axes: from the gallery over the roofs down to the lake. Where the feet of somebody are who hangs on it; the rope is 2.1 m higher.
// It rests once, on a trestle that stands on a roof. d: how far from the middle it begins, rests and ends, y: how high, sag: how deep it hangs through in between
export const LONG = { dir: [.0618, -.99808], d: [6.9, 162.5, 524], y: [27.4, 24.9, 1.1], sag: [1, .9], end: 531, water: -2.36 };
export const LONGLINE = t => {
  const { dir: [u, w], d, y, sag } = LONG, e = lerp(d[0], d[2], t), k = e < d[1] ? 0 : 1, v = (e - d[k]) / (d[k + 1] - d[k]);
  return [u * e, lerp(y[k], y[k + 1], v) - 4 * sag[k] * v * (1 - v), w * e];
};
// a point beside the three piles in the lake where the long line ends: z on along the line, y over the water
export const LAKE = (x, y, z, turn) => { const { dir: [u, w], end, water } = LONG; return at('central', u * end + x * w + z * u, water + y, w * end - x * u + z * w, turn === undefined ? turn : atan2(u, w) + turn); };
// The Giant's Breakfast. Its table is 30 m high; where everything stands on it [x, z, which way it is turned]. The giant sits at -z and looks to +z: the knife is on the right hand side
export const ON = {
  plate: [0, -8.4], knife: [-8, -8.5], fork: [8, -8.4], bowl: [-14.2, -.5], spoon: [-7.4, 3.8, .5], egg: [6.6, .6], candle: [-1.6, 5, -.5], jug: [10.4, 9.4, .9], board: [18.4, -7.3, .1], bread: [17.6, -.1, .08],
  cheese: [-15.6, -9.4], honey: [-23.6, 5.4, .5], paper: [19.5, 7.4, -.1]
};
// the cushion that fell down, the ball of wool under the table, the rock at the other end of its thread, the two slippers, the floor of the balcony in the heart of the chair [y, z]
export const PILLOW = [40, -3], BALL = [-19.5, 1.2], ROCK = [-92, -38], SLIP = [[7.2, -9.5, .25], [14.2, -7.6, .62]], HEART = [32.91, -33.73];
// The folding rule: x, half its width, how thick, where it begins on the table, where the table ends, where it reaches the meadow, where it ends. RULER: its joints; MEASURE: whoever slides down it, t from 0 to 1
export const RULE = { x: 4.4, w: .66, t: .16, z0: 11.4, edge: 17.5, foot: 53.6, end: 62.6 };
export const RULER = (() => {
  const { x, z0, edge, foot, end } = RULE, l = [[z0, 30.2], [edge, 30.2]]; for (let i = 1; i <= 5; i++) l.push([lerp(edge, foot, i / 5), lerp(30.2, .5, i / 5) - sin(i / 5 * Math.PI)]);
  l.push([end, .34]); return l.map(([z, y]) => [x, y, z]);
})();
export const MEASURE = t => {
  const { x, edge, end } = RULE, z = lerp(edge - 1.4, end - 1, t); let i = 1; while (i < RULER.length - 1 && RULER[i][2] < z) i++;
  const a = RULER[i - 1], c = RULER[i], soft = [1, 6].reduce((m, k) => { const d = Math.abs(z - RULER[k][2]); return d < 1.6 ? m + (k === 1 ? -1 : 1) * .3 * (1 - d / 1.6) ** 2 : m; }, 0);
  return [x, lerp(a[1], c[1], (z - a[2]) / (c[2] - a[2])) + RULE.t + .02 + soft, z];
};
