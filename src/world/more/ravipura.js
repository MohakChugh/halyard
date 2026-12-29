// More to see and to do around Ravipura. Each place is described in one of the files beside this one.
import { shape, SITE } from './ravipura_land.js';
export default {
  build(c) { shape(c.land); c.plots.push([SITE.sand[0], SITE.sand[2], 312]); },
};
