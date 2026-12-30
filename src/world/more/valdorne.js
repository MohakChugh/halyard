// More of Valdorne: places in the mountains, by the lakes and in the town that nobody has a mission for. One file for each group of places; this one calls them.
// build stands before the walls are made, street fills the streets, dress hangs the structures into the picture, live moves what moves.
import { rng } from '../../core/util.js';
import { hang, View } from './valdorne_kit.js';
import { Signs } from './valdorne_signs.js';
import { readWalls } from './carillon_town.js';
import { town } from './valdorne_town.js';
import './valdorne_things.js';
import * as globe from './valdorne_globe.js';
import * as summit from './valdorne_summit.js';
import * as ice from './valdorne_ice.js';
import * as falls from './valdorne_falls.js';
import * as balloons from './valdorne_balloons.js';
import * as basins from './valdorne_basins.js';
import * as isle from './valdorne_isle.js';
import * as tree from './valdorne_tree.js';
import * as exchange from './valdorne_exchange.js';
import * as breakfast from './valdorne_breakfast.js';
const PLACES = [globe, summit, ice, falls, balloons, basins, isle, tree, exchange, breakfast];
export default {
  build(c) {
    // own numbers: whatever the country draws from its random row stays as it was
    c.walls = readWalls(c.C); const a = c.R, b = c.C.R; c.more = c.C.more = { pieces: [], lamps: [], trees: [], shrubs: [], signs: [] }; c.R = rng(90210); c.C.R = rng(90211);
    try { for (const p of PLACES) p.build(c); } finally { c.R = a; c.C.R = b; }
  },
  street(st, c, ground) { st.lamps.push(...c.more.lamps); st.trees.push(...c.more.trees); st.shrubs.push(...c.more.shrubs); for (const p of PLACES) p.street?.(st, c, ground); town(st, c, ground); exchange.after(c); },
  async dress(props, c, breath) { for (const p of c.more.pieces) { hang(props, p); await breath(); } },
  live(G) {
    const signs = new Signs(G, G.city.more.signs, PLACES.flatMap(p => p.PICTURES ?? [])), l = PLACES.map(p => p.live?.(G, signs)).filter(Boolean), view = new View(G.city.more.pieces, G.props), paths = Object.assign({}, ...l.map(p => p.paths)), run = Object.assign({}, ...l.map(p => p.run)), on = Object.assign({}, ...l.map(p => p.on));
    return { signs, paths, update(dt) { view.update(G.P.camera); for (const p of l) p.update?.(dt); }, run: (id, g) => run[id]?.(g), on: (id, n) => on[id]?.(n), loud: p => l.reduce((m, q) => Math.max(m, q.loud?.(p) ?? 0), 0), dispose() { signs.dispose(); for (const p of l) p.dispose?.(); } };
  }
};
