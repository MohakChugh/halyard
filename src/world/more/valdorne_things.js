// Small things made for Valdorne, in the way of prefabs.js: local +z is the front, y is up, the origin on the ground.
import { PREFABS as D, M } from '../prefabs.js';
import { LOD, RANGE, NOSH, BIG } from '../props.js';
import { TAU, ball, tube, turned, disc, hoop, loft, hut, pane, ring, sin, cos, lerp } from './valdorne_shapes.js';
// name, how far it is drawn, what it looks like; low: a simpler one from o.from metres on
const add = (n, range, fn, o = {}) => { D[n] = fn; RANGE[n] = range; if (o.flat) NOSH.add(n); if (o.big) BIG.add(n); if (o.low) { D[n + 'Far'] = o.low; LOD[n] = [[n, o.from ?? 60], [n + 'Far', range]]; } };
const BRASS = 0xd2a13c, IRON = 0x24272a, WOOD = 0x7a5534;
// one coach of the train in the snow globe
add('vdTrain', 300, b => { b.s(0xb8322a, .35); b.box(-.17, .06, -.38, .17, .3, .38); b.s(0xf4e8cc, .6); b.box(-.18, .3, -.4, .18, .34, .4); b.s(0xffdf9a, .3, 0, M.lamp, 0, .8); for (const s of [1, -1]) for (const z of [-.2, .02, .24]) b.quad([s * .172, .16, z - s * .07], [s * .172, .16, z + s * .07], [s * .172, .26, z + s * .07], [s * .172, .26, z - s * .07]); b.s(IRON, .5); b.box(-.14, 0, -.3, .14, .06, .3); }, { flat: 1 });
void LOD; void TAU; void ball; void tube; void turned; void disc; void hoop; void loft; void hut; void pane; void ring; void sin; void cos; void lerp; void BRASS; void WOOD;
