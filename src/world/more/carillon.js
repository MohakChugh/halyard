// More to see in Carillon and on the moors and cliffs round it. What the four moments mean: ./index.js. The places themselves are in carillon_*.js
import { rng } from '../../core/util.js'; import './carillon_prefabs.js'; import { boards } from './carillon_boards.js'; import { readWalls, town } from './carillon_town.js';
export default { boards,
  build(c) { const { C } = c, R0 = C.R, r0 = c.R; /* own dice: nothing of the old town may move */ C.R = c.R = rng(52977); c.cr = { walls: readWalls(C) }; C.R = R0; c.R = r0; },
  street(st, c, ground) { town(st, c, ground, c.cr.walls); c.cr.walls = null; } };
