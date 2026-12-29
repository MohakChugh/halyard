// Where the extra places of Valdorne stand: [x, y, z, yaw]. y is the height of their floor, yaw where their front looks (0 is +z, south).
// Shared by what draws them (world/more/valdorne*.js) and by what is told about them (game/extra/valdorne.js), so that both always agree.
import { sin, cos } from '../../core/exact.js';
export const AT = {
  globe: [-2350, -1.5, -450, .4], // on the plain west of the town
  breakfast: [-6050, 68.8, -3850, .6], // the flat mountain in the far west
  summit: [-3005, 2126.3, -7618, .376], // the highest point of the country
  isle: [5740, 34.2, -1470, -1.37], // an island in the eastern lake
  tree: [3900, 49.6, 300, Math.PI], // meadows between the lakes
  tower: [-560, 293, -6350, 0] // in the reservoir; 0 is the water
};
// a point given in the axes of a place (x to its right hand side seen from the front, z out of its front), as a point of the country; with turn also where one looks
export const at = (k, x, y, z, turn) => { const [X, Y, Z, w] = AT[k], s = sin(w), c = cos(w), r = v => Math.round(v * 100) / 100, p = [r(X + x * c + z * s), r(Y + y), r(Z - x * s + z * c)]; if (turn !== undefined) p.push(r(w + turn)); return p; };
