// What Carillon has besides its houses: life in the streets and yards (carillon_town.js) and the places worth a trip (one file each). Nothing here draws lots from the old rows, so that masts, finds and missions stay where they are.
import { rng } from '../../core/util.js';
import { area } from '../poly.js';
import './carillon_prefabs.js';
import './carillon_goods.js';
import './carillon_wares.js';
import './carillon_birds.js';
import './carillon_lanes.js';
import './carillon_yards.js';
import './carillon_roofs.js';
import { fit } from './carillon_fittings.js';
import market from './carillon_market.js';
import { boards } from './carillon_boards.js';
import { drawLarge } from './carillon_kit.js';
import { readWalls, town } from './carillon_town.js';
import grumble from './carillon_grumble.js';
import sky from './carillon_sky.js';
import drowned from './carillon_drowned.js';
import keel from './carillon_keel.js';
import orchard from './carillon_orchard.js';
import kettle from './carillon_kettle.js';
import abbey from './carillon_abbey.js';
import aunts from './carillon_aunts.js';
import organ from './carillon_organ.js';
import grotto from './carillon_grotto.js';
import carousel from './carillon_carousel.js';
import nooks from './carillon_nooks.js';
// a solid only holds somebody whose corners run the right way round: whatever a place has added from the n-th on is turned that way
const turned = (C, n) => { for (let i = n; i < C.prisms.length; i++) { const p = C.prisms[i]; if (area(p.poly) < 0) p.poly = [...p.poly].reverse(); } };
const SITES = [market, grumble, sky, drowned, keel, orchard, kettle, abbey, aunts, organ, grotto, carousel, nooks];
export default { boards,
  // one after the other while the land is made: solids and what may not grow or stand there; lamps and people; what is drawn
  build(c) { const { C } = c, R0 = C.R, r0 = c.R, n = C.prisms.length; C.R = c.R = rng(52977); c.cr = { walls: readWalls(C), sites: SITES.map(f => f()), more: [] }; for (const s of c.cr.sites) s.build(c); turned(C, n); C.R = R0; c.R = r0; },
  street(st, c, ground) { const n = c.C.prisms.length; town(st, c, ground, c.cr.walls); c.cr.walls = null; for (const s of c.cr.sites) s.street?.(st, c, ground); turned(c.C, n); c.cr.names = fit(st, rng(40961)); const P = c.C.props, l = P.get('clothesline'); /* on the flat roofs */ if (l) { P.delete('clothesline'); P.set('cr_line', l); } },
  async dress(props, c, breath) { c.cr.names(); for (const s of c.cr.sites) { s.dress?.(props, c, c.cr.more); await breath(); } },
  // while one plays: what moves there
  live(G) { const { sites, more } = G.country.cr, L = sites.map(s => s.live?.(G)).filter(Boolean), see = () => { const p = G.P.camera.position; drawLarge(more, p.x, p.y, p.z, t); }; let t = 0; see();
    return { paths: Object.assign({}, ...L.map(l => l.paths)), run: (id, g) => { for (const l of L) { const r = l.run?.(id, g); if (r) return r; } }, on: (id, n) => { for (const l of L) l.on?.(id, n); }, update: dt => { t += dt; see(); for (const l of L) l.update?.(dt); } }; } };
