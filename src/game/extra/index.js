// What there is to find and to do in each city beyond its missions. Plain data, no graphics and no page, so that the counts of a city are known while another one is loaded.
// PLACES   { id, n: name, at: [x, y, z], r: metres, to: [x, y, z, yaw] where a visitor is set down, call: what the voice on the radio says about it }
// SECRETS  the same, and hint: the riddle shown until it is found, say: what is said when it is. They are on no map until then
// DOINGS   { id, k: kind (game/doings.js), n: name, at, r, to, ask: text on the button, call, ...whatever that kind needs }
// id: up to 18 letters, digits or _, never changed once it is out, because saved games remember it
// test/miles.mjs checks every entry: call 20 to 230 characters (a hidden place without one never comes up on the radio), hint 10 to 160, `to` nearer to `at` than r,
// nothing about buttons, and what would be dangerous for anybody else, like a dive from more than 5 m, is told as something only the hero can do
import * as meridian from './meridian.js'; import * as hanlu from './hanlu.js'; import * as carillon from './carillon.js'; import * as valdorne from './valdorne.js'; import * as ravipura from './ravipura.js';
export const EXTRA = { meridian, hanlu, carillon, valdorne, ravipura };
