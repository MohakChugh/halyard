// Where things stand in New Meridian's sea: the middle of every building site, [x, y of its ground, z, yaw]. Pure numbers: the builders (meridian_*.js) and the tables of places and doings (game/extra/meridian.js) both ask here.
import { sin, cos } from '../../core/exact.js';
const PI = Math.PI;
export const AT = {
  // Sunday Island, middle -1150, 3560
  pier: [-1170, 1.7, 3410, PI], arch: [-1170, 1.55, 3412, PI], band: [-1150, 2, 3566, 0], wheel: [-1216, 2, 3594, 0], derby: [-1100, 2.1, 3530, 0], cork: [-1062, 10.6, 3622, 0], pillow: [-1120, 2, 3654, 0], tent: [-1208, 2, 3524, 1.2], striker: [-1127, 2.05, 3526, .32], balloons: [-1160, 1.9, 3527, 1.35],
};
// a point of a site in the world, with a direction: x, y, z from its middle
export const on = (id, x = 0, y = 0, z = 0, yaw = 0) => { const [X, Y, Z, A] = AT[id], c = cos(A), s = sin(A), r = v => Math.round(v * 100) / 100; return [r(X + x * c + z * s), r(Y + y), r(Z - x * s + z * c), r(yaw + A)]; };
// the slide round the Corkscrew: t from 0 at its top to 1 at its foot, out: metres from the middle of the slide
export const CORK = { h: 16.2, y0: 15.72, y1: .62, turns: 3.25, a0: -PI / 2, r: y => 3.15 - 1.2 * y / 16.2 };
export const cork = (t, out = 0, y = 0) => { const a = CORK.a0 + t * CORK.turns * PI * 2, h = CORK.y0 + (CORK.y1 - CORK.y0) * (t * 1.08 - .08 * t * t), r = CORK.r(h) + .66 + out; return [cos(a) * r, h + y, sin(a) * r]; };
