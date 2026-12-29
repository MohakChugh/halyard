// More to see in New Meridian: islands in the sea around it and places on the island itself, each in a file of its own (meridian_*.js). See more/index.js for the moments a city is asked.
import { toStreet, toProps, Stage } from './site.js';
import { fair, fairLive } from './meridian_fair.js';
export default {
  build(c) { fair(c); },
  street(st, c) { toStreet(st, c.city); },
  dress(props, c) { toProps(props, c.city); },
  live(G) {
    const stage = new Stage(G), parts = [fairLive(G, stage)], all = k => Object.assign({}, ...parts.map(p => p[k])), paths = all('paths'), on = all('on'), run = all('run');
    return { paths, on(id, n) { on[id]?.(n); }, run(id) { return run[id]?.(); }, update(dt) { stage.update(dt); for (const p of parts) p.update?.(dt); } };
  },
};
