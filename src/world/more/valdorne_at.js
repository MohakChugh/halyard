// Where the extra places of Valdorne stand: [x, y, z, yaw]. y is the height of their floor, yaw where their front looks (0 is +z, south).
// Shared by what draws them (world/more/valdorne*.js) and by what is told about them (game/extra/valdorne.js), so that both always agree.
import { sin, cos } from '../../core/exact.js';
import { lerp, smooth } from '../../core/util.js';
export const AT = {
  globe: [-2350, -1.5, -450, .4], // on the plain west of the town
  breakfast: [-6050, 68.8, -3850, .6], // the flat mountain in the far west
  veil: [-243, 524, -4571, -Math.PI / 2], // a terrace in the cliff above the reservoir
  ice: [-3020, 1117, -6690, 0], summit: [-3005, 2126.3, -7618, .376], // the highest point of the country
  raft: [-520, 293, -4190, 2.527], // where the wire from the falls ends; 0 is the water of the reservoir
  isle: [5740, 34.2, -1470, -1.37], // an island in the eastern lake
  tree: [3900, 49.6, 300, Math.PI], // meadows between the lakes
  tower: [-560, 293, -6350, 0] // in the reservoir; 0 is the water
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
// a path of the axes of a place as points of the country
export const line = (k, f, n = 40) => Array.from({ length: n + 1 }, (_, i) => at(k, ...f(i / n)));
