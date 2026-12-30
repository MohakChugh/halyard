// More to see and to do around Ravipura. Each place is described in one of the files beside this one.
import { shape, SITE } from './ravipura_land.js'; import * as well from './ravipura_well.js'; import * as sand from './ravipura_sand.js'; import * as mirror from './ravipura_mirror.js'; import * as fair from './ravipura_fair.js'; import * as banyan from './ravipura_banyan.js'; import * as hours from './ravipura_hours.js'; import * as herd from './ravipura_herd.js'; import * as quarry from './ravipura_quarry.js'; import * as winds from './ravipura_winds.js'; import * as mitti from './ravipura_mitti.js'; import { town } from './ravipura_town.js'; import { readWalls } from './carillon_town.js';
import { U } from '../../render/glsl.js';
const PLACES = [well, sand, mirror, fair, banyan, hours, herd, quarry, winds, mitti], { hypot } = Math;
// rooms without a window: the lamp in there burns by day as well. [x, y, z, how far it reaches, its colour, from how near one can see it]
const rooms = G => { const e = G.P.camera.position, k = 1 - .6 * U.uNight.value; for (const { lit } of PLACES) for (const [x, y, z, r, c, near] of lit ?? []) if (hypot(e.x - x, e.y - y, e.z - z) < near) G.fx?.light({ x, y, z }, [c[0] * k, c[1] * k, c[2] * k], r); };
export default {
  build(c) { c.walls = readWalls(c.C); shape(c.land); c.plots.push([SITE.sand[0], SITE.sand[2], 312]); for (const p of PLACES) p.build(c); },
  street(st, c, ground) { for (const p of PLACES) p.street?.(st, c, ground); town(st, c, ground); },
  async dress(props, c, breath) { for (const p of PLACES) { p.dress?.(props, c); await breath(); } },
  // what moves, what one can ride on, and what has a bell of its own: every place says its part
  live(G) { const L = PLACES.map(p => p.live?.(G)).filter(Boolean); return { update(dt) { rooms(G); for (const l of L) l.update?.(dt); }, paths: Object.assign({}, ...L.map(l => l.paths)), run(id) { for (const l of L) { const r = l.run?.(id, G); if (r) return r; } }, on(id, n) { for (const l of L) l.on?.(id, n); } }; },
};
