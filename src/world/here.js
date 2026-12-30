// Which place is loaded, for everything that asks where it is. New Meridian answers from plan.js; a land puts its own answers in their place (lands/index.js).
import { onLand, district, DNAMES, PARK, shoreW, shoreE, shore3 } from './plan.js'; import { EDGE, TUBE } from './atlas.js';
import { isleAt, onIsle, ISLES, SEA } from './isles.js';
const SUNDAY = ISLES.find(i => i.id === 'sunday'), near = (x, z) => { if (x > -1182 && x < -1158 && z > 3305 && z < 3420) return SUNDAY; /* its pier reaches far out */ const i = isleAt(x, z); return i && i.at(x, z) > SEA - 6.5 /* the landings count, too */ ? i : null; }, NAMES = { ...DNAMES, sea: 'The Open Sea', tube: TUBE.way }; for (const i of ISLES) NAMES[i.id] = i.n;
const park = (x, z) => x > PARK.x0 && x < PARK.x1 && z > PARK.z0 && z < PARK.z1;
export const here = {
  id: 'meridian', city: 'New Meridian', names: NAMES, start: [236.5, 74.7, 1788], yaw: Math.PI, test: [-160, .2, 500],
  onLand: (x, z, m = 0) => onLand(x, z, m) || !!onIsle(x, z, m), district: (x, z) => onIsle(x, z)?.id ?? district(x, z), park, gates: [TUBE], mouths: [TUBE], edge: EDGE.meridian, // as far as anything that drives, floats or flies gets: there the way into the next land begins (game/border.js)
  // the name shown for a place: what it is called, or null
  place: (x, z) => park(x, z) ? 'park' : Math.abs(z - TUBE.z) < 24 && x > 2539 && x < 2740 ? 'tube' : near(x, z)?.id ?? (onLand(x, z, -60) ? district(x, z) : x > -2000 && x < 1500 && Math.abs(z) < 3300 ? 'harbor' : 'sea'),
  // metres to the nearest shore for somebody on land, as far as anyone can hear it
  coast: (x, z) => { const i = onIsle(x, z); return i ? (i.at(x, z) - SEA) * 9 : onLand(x, z, 0) ? Math.min(x - shoreW(z), Math.abs(shoreE(z) - x), x > 1300 ? shore3(z) - x : 1e9) : -1; },
  // where the title screen lets the hero start: x, height, z, direction
  title: [17.05, -40, 210, 400, 300], // its hour, and the middle, height and width of the wide view
  spots: [[80, 60, 700, Math.PI], [230, 60, 1500, Math.PI], [-160, 70, 420, 0], [80, 80, 2050, Math.PI], [-400, 50, 900, Math.PI]],
};
// back to New Meridian's answers, before another place is loaded
const HOME = { ...here }; export const home = () => { for (const k in here) delete here[k]; Object.assign(here, HOME); };
