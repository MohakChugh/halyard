// Small things made for Valdorne, in the way of prefabs.js: local +z is the front, y is up, the origin on the ground.
import { PREFABS as D, M } from '../prefabs.js';
import { LOD, RANGE, NOSH, BIG } from '../props.js';
import { basket, basketFar } from './valdorne_basket.js';
import { duck } from './valdorne_duck.js';
import { inside } from './valdorne_pens.js';
import { runner } from './valdorne_animals.js';
import { RIDERS } from './valdorne_riders.js';
import { carousel, carouselFar, carouselTiny, mount, organ, shaft, wheel } from './valdorne_isle.js';
// name, how far it is drawn, what it looks like; low: a simpler one from o.from metres on
const add = (n, range, fn, o = {}) => { D[n] = fn; RANGE[n] = range; if (o.flat) NOSH.add(n); if (o.big) BIG.add(n); if (o.low) { D[n + 'Far'] = o.low; LOD[n] = [[n, o.from ?? 60], [n + 'Far', range]]; } };
const IRON = 0x24272a;
// one coach of the train in the snow globe
add('vdTrain', 300, b => { b.s(0xb8322a, .35); b.box(-.17, .06, -.38, .17, .3, .38); b.s(0xf4e8cc, .6); b.box(-.18, .3, -.4, .18, .34, .4); b.s(0xffdf9a, .3, 0, M.lamp, 0, .8); for (const s of [1, -1]) for (const z of [-.2, .02, .24]) b.quad([s * .172, .16, z - s * .07], [s * .172, .16, z + s * .07], [s * .172, .26, z + s * .07], [s * .172, .26, z - s * .07]); b.s(IRON, .5); b.box(-.14, 0, -.3, .14, .06, .3); }, { flat: 1 });
// the basket of a balloon, its burner and the wires up to the mouth
add('vdBasket', 460, basket, { low: basketFar, from: 60 });
// a duck of rubber for the basins
add('vdDuck', 90, duck, { low: b => { b.s(0xf3c21f, .3); b.box(-.08, 0, -.12, .08, .12, .1); b.box(-.045, .12, 0, .045, .2, .1); }, from: 40 });
// the carousel on the island: what turns, its animals on their poles (vdRm: further than ten metres away), and what turns it
Object.assign(D, { vdCarousel: b => carousel(b), vdCarouselFar: carouselFar, vdCarouselTiny: carouselTiny, ...Object.fromEntries(Object.entries({ vdShaft: shaft, vdWheel: wheel, vdOrgan: organ, vdRun0: b => runner(b, { pose: 0 }), vdRun1: b => runner(b, { pose: 1 }) }).map(([k, f]) => [k, b => inside(b, .9, () => f(b))])) });
for (const k of RIDERS) { D['vdR' + k] = mount(k, 1.55); D['vdRm' + k] = mount(k, 2.5); }
