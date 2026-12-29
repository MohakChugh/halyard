// More to see and to do around Ravipura. Each place is described in one of the files beside this one.
import { shape, SITE } from './ravipura_land.js'; import * as well from './ravipura_well.js';
const PLACES = [well];
export default {
  build(c) { shape(c.land); c.plots.push([SITE.sand[0], SITE.sand[2], 312]); for (const p of PLACES) p.build(c); },
  street(st, c, ground) { for (const p of PLACES) p.street?.(st, c, ground); },
  dress(props, c) { for (const p of PLACES) p.dress?.(props, c); },
};
