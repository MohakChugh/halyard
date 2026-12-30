// Where the new places of Carillon stand, as plain numbers: what the city's data (game/extra/carillon.js) and the places themselves both go by. No graphics in here.
// name: [x, y, z, which way its +z looks]. The heights are those of the ground there; test/... says so if the ground ever changes
const { sin, cos } = Math;
export const SPOT = {
  grumble: [-940, 69.558, -2580, -1.95], sky: [-779, 110, -2650, 0], belfry: [1880, 81, -2720, .28859],
  keel: [-1622, .5, 2682, 0], hall: [-1655, .592, 2668, 1.15], mast: [-1635.5, .584, 2695.5, .5],
  orchard: [1310, 18.794, 2994, 0], lamphouse: [1376, 18.966, 3028, Math.PI], lampgate: [1310, 12.204, 2938, 0],
  kettle: [4070, 464.182, -5472, 0], abbey: [-3895, 48.39, -3295, .75], cloister: [-3878.907, 48.39, -3305.892, .75], starroom: [-3912.256, 48.49, -3291.224, .75],
  hesper: [4900, 33, 545, -.35], prue: [4867, 30, 592, .35], ottoline: [4905, 36, 641, -.2], organ: [3672, 23.364, 1458, -2.356], whale: [4000, 0, 1262, 0],
  carousel: [183.8, .16, 340.2, 0], cart: [197.2, .16, 349.2, 2.2],
  den: [35, 26.75, -36, 0], troll: [-689.5, -1.35, 211.2, 0], seed: [1376.4, 19.18, 3032.6, 0], tongue: [-966, 68.88, -2480, .333], ridge: [1847.83, 82.6, -2722.97, -.21], frogs: [-5261, 9.9, -6619, 1.713],
};
// a point u to the side, v up and w in front of a place, and which way one looks there, measured from its own +z
export const on = (n, u = 0, v = 0, w = 0, turn = 0) => { const [x, y, z, a] = SPOT[n], c = cos(a), s = sin(a), r = k => Math.round(k * 1000) / 1000; return [r(x + u * c + w * s), r(y + v), r(z - u * s + w * c), r(a + turn)]; };
