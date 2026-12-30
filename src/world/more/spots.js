// Where things stand in New Meridian's sea: the middle of every building site, [x, y of its ground, z, yaw]. Pure numbers: the builders (meridian_*.js) and the tables of places and doings (game/extra/meridian.js) both ask here.
import { sin, cos } from '../../core/exact.js';
const PI = Math.PI;
export const AT = {
  // Sunday Island, middle -1150, 3560
  pier: [-1170, 1.7, 3410, PI], arch: [-1170, 1.55, 3412, PI], band: [-1150, 2, 3566, 0], wheel: [-1216, 2, 3594, 0], derby: [-1100, 2.1, 3530, 0], cork: [-1062, 10.6, 3622, 0], pillow: [-1120, 2, 3654, 0], tent: [-1208, 2, 3524, 1.2], striker: [-1127, 2.05, 3526, .32], balloons: [-1160, 1.9, 3527, 1.35],
  // Gull Rock, middle -2450, 1350: the tower, the cottage, the horn house, the weather telegraph and its instruments, the hole that breathes, the quay, the railway (in metres from the middle), stone men, the arch, the plank
  light: [-2470, 18, 1342, 0], keeper: [-2428, 9.2, 1355.5, .1], horn: [-2492.5, 19.4, 1379.5, -1.26], orders: [-2486.5, 19.3, 1382, 2.12], airs: [-2469, 19.1, 1374, .4], breath: [-2446, 9.4, 1404, 0], quay: [-2368, .3, 1364, 0], rail: [-2450, 0, 1350, 0],
  // Fort Contrary, middle 560, 3440: the court; the cannon on the western walk that points at the giant's pillow on Sunday Island, its twin over there that points back at a heap of pillows in the court, the swing on the south-eastern walk, the jetty
  fort: [560, 2, 3440, 0], cannon: [506.4, 13, 3440, -1.44], cannon2: [-1140, 1.8, 3682, 1.729], heap: [533.5, 2, 3415, .4], swing: [560 + 57.6 * Math.SQRT1_2, 13, 3440 + 57.6 * Math.SQRT1_2, PI / 4], jetty: [560, 1.2, 3324, 0],
  // The Bathtub, middle 4700, 700: a round floor; its long side looks towards the city
  tub: [4700, 1.2, 700, -PI / 2 + .35],
  // The Perpetua, middle 2500, 4800: amidships, on the sand; x is towards the bow, which looks at the city
  ship: [2500, 1.4, 4800, PI / 2 - .16],
  // Little Meridian: the middle of the small city lies at -3100, 2, -900, its heights here are those of the world. The gate, the landing, the workshop, the hill, the board at the rim one lies down on (FIX), the machine that makes night,
  // the station of the garden railway and the board for ducks
  little: [-3100, 0, -900, 0], lgate: [-3108, 2, -677, 0], lpier: [-3108, 1.3, -662, 0], lworks: [-3219, 3.4, -681.5, 2.725], lhill: [-3228, 10.6, -1037, .752], lhere: [-3229.17, 2.0833, -937.5, PI / 2], lsky: [-3091, 1.96, -696.6, 0], lrail: [-3151.3, 4.15, -887.2, -PI / 2],
  men: [-2478, 21.6, 1298, 0], arch2: [-2392, -1.7, 1300, .35], plank: [-2497.2, 19.35, 1372.5, -PI / 2],
};
// Little Meridian: what stands at p in New Meridian stands at SMALL.o + p * SMALL.k in the small one, and so on for ever: FIX is the one point that stays where it is, however often one does that
export const SMALL = { o: [-3100, 2, -900], k: 1 / 25 }, FIX = SMALL.o.map(v => v * 25 / 24);
// the line of its garden railway, a loop above two of the wide cross streets (0 and 640 in the large city): the tops of the rails s metres from the station, the way the train goes: [x, y, z, yaw]
export const LINE = (() => { const r = 12.8, w = 41, e = 42; return { r, w, e, y: 4.15, len: 2 * (w + e) + 2 * PI * r }; })();
export const line = s => { const { r, w, e, y, len } = LINE, q = PI * r / 2, d = w + e; s = ((s + 0) % len + len) % len; const at = (x, z, a) => [-3100 + x, y, -900 + z, a];
  // from the station in the west up through the northern street, round over the river, back through the southern one
  if (s < q) { const a = s / r; return at(-w - r * cos(a), r - r * sin(a), PI - a); } s -= q; if (s < d) return at(-w + s, 0, PI / 2); s -= d; if (s < 2 * q) { const a = s / r; return at(e + r * sin(a), r - r * cos(a), PI / 2 - a); } s -= 2 * q; if (s < d) return at(e - s, 2 * r, -PI / 2); s -= d; const a = s / r; return at(-w - r * sin(a), r + r * cos(a), -PI / 2 - a); };
// a point of a site in the world, with a direction: x, y, z from its middle
export const on = (id, x = 0, y = 0, z = 0, yaw = 0) => { const [X, Y, Z, A] = AT[id], c = cos(A), s = sin(A), r = v => Math.round(v * 100) / 100; return [r(X + x * c + z * s), r(Y + y), r(Z - x * s + z * c), r(yaw + A)]; };
// the same point in the small city: what is at x, y, z of a site out here is there, twenty-five times smaller
export const wee = (id, x = 0, y = 0, z = 0, yaw = 0) => { const [X, Y, Z, A] = AT[id], c = cos(A), s = sin(A), { o, k } = SMALL, r = v => Math.round(v * 1000) / 1000; return [r(o[0] + (X + x * c + z * s) * k), r(o[1] + (Y + y) * k), r(o[2] + (Z - x * s + z * c) * k), r(yaw + A)]; };
// the bays round the court of the fort, 24 of them, 0 is the gate, then clockwise as seen from above: a point in front of (z above 0) or behind the arch of bay k
export const BAY = { r: 46.598, w: 6.135 };
export const bay = (k, x = 0, y = 0, z = 0, yaw = 0) => { const a = -PI / 2 + k * PI / 12, t = -PI / 2 - a, c = cos(t), s = sin(t); return on('fort', cos(a) * BAY.r + x * c + z * s, y, sin(a) * BAY.r - x * s + z * c, t + yaw); };
// the slide round the Corkscrew: t from 0 at its top to 1 at its foot, out: metres from the middle of the slide
export const CORK = { h: 16.2, y0: 15.72, y1: .62, turns: 3.25, a0: -PI / 2, r: y => 3.15 - 1.2 * y / 16.2 };
export const cork = (t, out = 0, y = 0) => { const a = CORK.a0 + t * CORK.turns * PI * 2, h = CORK.y0 + (CORK.y1 - CORK.y0) * (t * 1.08 - .08 * t * t), r = CORK.r(h) + .66 + out; return [cos(a) * r, h + y, sin(a) * r]; };
// the supply railway on Gull Rock, from the tower down to the quay: tops of the rails, in metres from the middle of the island
export const RAILS = [[-17.5, 18.2, 5.2], [-7, 17.7, 9.2], [4, 16, 17], [12, 13.9, 22.6], [21, 11.9, 27.4], [31, 10, 33], [41, 8.2, 41.5], [50, 6.4, 50.5], [61, 4.9, 54.5], [71.5, 3.4, 50], [77.5, 2.1, 41], [79.4, 1.05, 31.5], [79.5, .57, 24], [79.5, .57, 11.4]];
