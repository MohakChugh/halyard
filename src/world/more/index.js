// More to see in each city, one file per city. A city is asked at four moments, and each answer is optional:
// build(c)         buildings and solid things, before the walls are made. c: the Country of a land; { plan, city } in New Meridian
// pave(g, c)       New Meridian only: flat surfaces g of the ground, before it is made. c.trees, c.plants: [x, y, z, kind, size] to be planted
// street(st, c, ground)  what stands in the streets, before lamps are lit and props are drawn: st.lists, st.solids, st.lamps, st.spots
// dress(props, c, breath)  single things drawn on their own, once the props exist. May be async: await breath() after each of them
// live(G)          when everything runs: gives { update(dt) } for whatever moves
// Nothing here may take numbers from the random rows of the rest of the city: everything that was there before stays where it was.
import meridian from './meridian.js'; import hanlu from './hanlu.js'; import carillon from './carillon.js'; import valdorne from './valdorne.js'; import ravipura from './ravipura.js';
export const MORE = { meridian, hanlu, carillon, valdorne, ravipura };
