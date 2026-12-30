// More to see in New Meridian: islands in the sea around it and places on the island itself, each in a file of its own (meridian_*.js). See more/index.js for the moments a city is asked.
import { toStreet, toProps, Stage } from './site.js';
import { fair, fairLive } from './meridian_fair.js';
import { light } from './meridian_light.js';
import { lightLive } from './meridian_light_live.js';
import { fort } from './meridian_fort.js';
import { fortLive } from './meridian_fort_live.js';
import { bath } from './meridian_tub.js';
import { tubLive } from './meridian_tub_live.js';
import { theTube, tubeWay, tubeLane, tubeSigns } from './meridian_tube.js';
import { ship } from './meridian_ship.js';
import { shipLive } from './meridian_ship_live.js';
import { little } from './meridian_little.js';
import { littleLive } from './meridian_little_live.js';
import { Gulls } from './gulls.js';
import { isleLook } from '../seaside.js';
import { PLACES } from '../../game/cast.js';
import { sweep } from '../../core/util.js';
export default {
  build(c) { for (const place of [fair, light, fort, bath, theTube, ship, little]) { sweep(); place(c); for (const s of c.city.plots) s.pack(); } },
  pave(g) { tubeWay(g); },
  street(st, c, ground) { toStreet(st, c.city); ground.segs.push(tubeLane()); },
  dress(props, c) { toProps(props, c.city); tubeSigns(props.P, k => PLACES[k].name); },
  live(G) {
    const stage = new Stage(G), gulls = new Gulls(G), parts = [fairLive(G, stage, gulls), lightLive(G, stage, gulls), fortLive(G, stage, gulls), tubLive(G, stage, gulls), shipLive(G, stage, gulls), littleLive(G, stage, gulls)], all = k => Object.assign({}, ...parts.map(p => p[k])), paths = all('paths'), on = all('on'), run = all('run');
    return { paths, on(id, n) { on[id]?.(n); }, run(id) { return run[id]?.(); }, update(dt) { isleLook(G.ground, G.P.camera.position, G.P.lod); stage.update(dt); gulls.update(dt); for (const p of parts) p.update?.(dt); } };
  },
};
