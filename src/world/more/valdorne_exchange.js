// Valdorne Central as a place: where the tower stands on the square, what of it is solid, its hoist, its bells, the long line over the roofs to the lake,
// the wires from its harp to the first houses, the calls that come in, and the little lights that run along the wires at night.
import * as F from './valdorne_fine.js';
import * as P from './valdorne_pens.js';
import * as Q from './valdorne_parts.js';
import * as T from './valdorne_central.js';
import { PREFABS } from '../prefabs.js';
import { mice, room } from './valdorne_board.js';
import { AT, LAKE, LONG, LONGLINE } from './valdorne_at.js';
import { heart, letters, plate, round, set, telescope } from './valdorne_goods.js';
import { ball, hoop, tube, turned } from './valdorne_shapes.js';
import { Spot, steps } from './valdorne_kit.js';
import { atan2 } from '../../core/exact.js';
import { rng, smooth } from '../../core/util.js';
const { sin, cos, TAU, lerp, vary, bev, beam, boards, hypot } = F, { put } = Q, { M } = P, { DECK, OUT, IN, EAVE, HARP, CAP, TOP, FOOT, leg } = T, { PI, abs, min, max } = Math, EIGHTH = PI / 4;
const GREEN = 0x3d5a55, iron = (b, R, t = GREEN) => P.iron(b, R ? vary(t, R, .05) : t, { wear: .35 }), CORNERS = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
// the rope of the long line, 2.1 m over the feet; e: metres from the middle of the tower
const [U, V] = LONG.dir, rope = e => { const p = LONGLINE((e - LONG.d[0]) / (LONG.d[2] - LONG.d[0])); return [U * e, p[1] + 2.1, V * e]; }, { end: END, water: WATER } = LONG;

const GLASS = [3.86, -3.8]; // the telescope on the gallery

// ---- the hoist: a cage of four rails beside the tower, a wheel on top, a cabin that is drawn by itself because it moves
const SHAFT = { x: -6.97, r: .68, top: DECK + 3.2 };
export function shaft(b, R, fine) {
  const { x, r, top } = SHAFT, n = 12, h = top / n, at = (i, y, j) => [x + i * r, y, j * r]; iron(b, fine && R);
  for (const [i, j] of CORNERS) if (fine > 1) beam(b, at(i, 0, j), at(i, top, j), .075, .075, .008, { skip: 'xX' }); else b.bar(at(i, 0, j), at(i, top, j), .085);
  for (let k = 0; k < n; k++) {
    const a = k * h, c = a + h; for (const j of [1, -1]) { iron(b, fine && R, 0x456560); b.bar(at(-1, a, j), at(1, c, j), .032); if (fine) b.bar(at(1, a, j), at(-1, c, j), .032); b.bar(at(-1, c, j), at(1, c, j), .045); }
    if (!fine) continue; if (c < DECK - .3) b.bar(at(1, c, 1), at(1, c, -1), .045); if (a > 2) { b.bar(at(-1, c, 1), at(-1, c, -1), .045); b.bar(at(-1, a, k & 1 ? 1 : -1), at(-1, c, k & 1 ? -1 : 1), .032); }
  }
  // arms that hold it on the tower
  for (const y of [13.5, 20.5, 24.85]) for (const j of [1, -1]) { iron(b, fine && R); b.bar(at(1, y, j), [-leg(y), y, j * min(leg(y) - .5, 1.5)], .09, .11); if (fine) b.bar(at(1, y - 1.1, j), [-leg(y), y, j * min(leg(y) - .5, 1.5)], .05); }
  // the wheel, its two ropes, a roof of copper over it
  iron(b, fine && R, 0x2c4340); for (const j of [1, -1]) b.bar([x - r, top, j * .16], [x + r, top, j * .16], .1, .16); P.iron(b, 0x24282a); put(b, x, top + .5, 0, 0, () => { hoop(b, 0, 0, 0, .5, .045, fine > 1 ? 30 : 12, fine > 1 ? 7 : 4, 0); if (fine) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.bar([0, 0, 0], [cos(a) * .48, sin(a) * .48, 0], .035); } b.cyl([0, 0, -.2], [0, 0, .2], .05, .05, 8); });
  for (const j of [1, -1]) { iron(b, fine && R); b.bar([x - .25, top, j * .16], [x, top + .52, j * .16], .06); b.bar([x + .25, top, j * .16], [x, top + .52, j * .16], .06); b.s(0x24282a, .5, .5, M.cable); b.cyl([x + j * .5, .1, 0], [x + j * .5, top + .5, 0], .014, .014, 4, 0); }
  for (const [i, j] of CORNERS) { iron(b, fine && R); b.bar(at(i, top, j), at(i * .9, top + 1.25, j * .9), .06); } P.patina(b, 0xc4d2c2); put(b, x, top + 1.2, 0, PI / 4, () => turned(b, [[1.12, -.02], [1.14, .04], [.8, .16], [.42, .38], [.14, .72], [.05, .86], [.001, .9]], 4)); P.brass(b); ball(b, [x, top + 2.12, 0], .09, 9, 6);
  if (!fine) return;
  // its foot: a slab, a post with an arrow and a bell
  P.granite(b, 0xa8a398); bev(b, x - 1.05, -.1, -1.05, x + .95, .05, 1.05, .015, 'y'); iron(b, R, 0x2c4340); b.cyl([x - .95, 0, .98], [x - .95, 1.5, .98], .038, .032, 10); put(b, x - .95, 1.62, .98, -PI / 2, () => {
    P.enamel(b, 0x1d3a6a); put(b, 0, 0, -.012, 0, () => plate(b, round(.17, 26), .024, .005)); P.enamel(b, 0xf4efe2); put(b, 0, .0, .013, 0, () => plate(b, [[0, .12], [-.085, .02], [-.035, .02], [-.035, -.1], [.035, -.1], [.035, .02], [.085, .02]], .006, .001)); P.brass(b); hoop(b, 0, 0, .012, .165, .01, 26, 5, 0); });
  put(b, x - .95, 1.22, .945, -PI / 2, () => { P.brass(b); put(b, 0, 0, 0, 0, () => plate(b, round(.05, 14), .02, .004)); P.enamel(b, 0xb8322a); ball(b, [0, 0, .02], [.018, .018, .012], 8, 5); });
}
// the cabin, its floor in the middle at 0, its open sides at -z and +z. A lamp, a rail to hold on to, white diamonds
export function lift(b) {
  const R = rng(611), r = .56, H = 2.16; boards(b, [-r, .05, r], [2 * r, 0, 0], [0, 0, -2 * r], .14, .04, R, { pen: () => P.larch(b, vary(0xa58c68, R, .12)), ends: .004 }); P.iron(b, 0x2c4340); for (const s of [1, -1]) { bev(b, -r, -.07, s * r - .03, r, .012, s * r + .03, .006); bev(b, s * r - .03, -.07, -r, s * r + .03, .012, r, .006); }
  for (const [i, j] of CORNERS) { P.iron(b, 0x2c4340); beam(b, [i * r, 0, j * r], [i * r, H, j * r], .05, .05, .008, { skip: 'xX' }); P.brass(b); for (const y of [.14, 1.0, H - .06]) bev(b, i * r - .032, y - .02, j * r - .032, i * r + .032, y + .02, j * r + .032, .004); }
  for (const s of [1, -1]) {
    P.enamel(b, 0x9a2c26); bev(b, s * r - .012, .07, -r + .03, s * r + .012, .98, r - .03, .004); for (const e of [1, -1]) { P.enamel(b, 0xf0e8d8); put(b, s * r + e * .013, .53, 0, e * PI / 2, () => { for (const x of [-.27, .27]) put(b, x, 0, 0, 0, () => plate(b, [[0, -.34], [.2, 0], [0, .34], [-.2, 0]], .004, .001)); P.brass(b); for (const x of [-.27, .27]) ball(b, [x, 0, .004], [.022, .022, .008], 8, 4); }); }
    P.brass(b); b.cyl([s * (r - .05), 1.04, -r + .04], [s * (r - .05), 1.04, r - .04], .016, .016, 8); P.iron(b, 0x2c4340); for (let i = 1; i < 7; i++) { const z = lerp(-r, r, i / 7); b.bar([s * r, .98, z], [s * r, H, z], .014); } b.bar([s * r, H - .02, -r], [s * r, H - .02, r], .05); b.bar([-r, H - .02, s * r], [r, H - .02, s * r], .05);
  }
  P.patina(b, 0xc4d2c2); put(b, 0, H, 0, PI / 4, () => turned(b, [[.001, -.01], [.86, -.012], [.88, .03], [.6, .12], [.3, .24], [.1, .4], [.05, .5], [.001, .52]], 4)); P.brass(b); ball(b, [0, H + .56, 0], .06, 9, 6); b.cyl([0, H - .02, 0], [0, H - .14, 0], .012, .012, 6); P.glow(b, 0xffe0ac, 1); ball(b, [0, H - .19, 0], .055, 10, 7);
  P.brass(b); put(b, r - .06, 1.12, -.2, -PI / 2, () => { plate(b, round(.07, 16), .02, .004); P.iron(b, 0x1c1e20); beam(b, [0, 0, .03], [.05, .12, .05], .014); P.enamel(b, 0xb8322a); ball(b, [.052, .125, .052], .02, 8, 6); });
}
PREFABS.vdLift = lift;

// ---- the receiver on the very top, all of gold; it turns with the wind. Origin: the end of its rod
export function receiver(b, fine = 1) {
  const gold = () => P.brass(b, 0xf2c14e); gold(); const n = fine ? 18 : 8, bow = Array.from({ length: 9 }, (_, i) => { const t = i / 8 * 2 - 1; return [0, .62 - .16 * t * t, t * .92]; }); tube(b, bow, t => .125 + .05 * abs(t * 2 - 1) ** 2, n);
  for (const s of [1, -1]) set(b, 0, .5, s * 1.02, 0, s * .16, 0, 1, () => { gold(); put(b, 0, 0, 0, 0, () => turned(b, [[.001, -.31], [.2, -.32], [.3, -.36], [.4, -.36], [.42, -.33], [.4, -.27], [.31, -.16], [.2, -.02], [.16, .08], [.1, .15], [.001, .17]], fine ? 28 : 10)); if (fine) { b.s(0x2a2320, .5); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = i % 2 ? .15 : .08; b.cyl([cos(a) * r, -.31, sin(a) * r], [cos(a) * r, -.326, sin(a) * r], .018, .018, 6); } } });
  P.iron(b, 0x2c4340); for (const s of [1, -1]) tube(b, F.curve([[0, -.05, 0], [0, .2, s * .22], [0, .52, s * .36]], 3), .035, fine ? 7 : 4); P.brass(b); ball(b, [0, 0, 0], .09, 10, 7);
}
PREFABS.vdHandset = b => receiver(b);
// the hammer between the gongs, hanging from its joint; the wheel with the handle at the foot by the street
PREFABS.vdHammer = b => { P.iron(b, 0x24282a); b.cyl([0, .06, 0], [0, -1.7, 0], .035, .022, 8); ball(b, [0, 0, 0], .075, 9, 7); P.steel(b); ball(b, [0, -1.76, 0], .068, 14, 10); };
PREFABS.vdCrank = b => { P.brass(b); hoop(b, 0, 0, .05, .2, .016, 28, 7, 0); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.bar([0, 0, .05], [cos(a) * .2, sin(a) * .2, .05], .018); } b.cyl([0, 0, -.02], [0, 0, .08], .03, .026, 10); b.cyl([.2, 0, .05], [.2, 0, .1], .01, .01, 7); P.planed(b, 0x8a4a2c); b.cyl([.2, 0, .09], [.2, 0, .21], .022, .026, 10); };
// the box behind that wheel: two small bells, a picture of a big one
function crankBox(b, R) {
  P.enamel(b, 0x9a2c26); bev(b, -.2, -.26, 0, .2, .3, .16, .02); P.brass(b); for (const x of [-.17, .17]) for (const y of [-.23, .27]) F.bolt(b, [x, y, .16], [0, 0, 1], .013); P.enamel(b, 0xf0e8d8); put(b, 0, .19, .162, 0, () => plate(b, [[-.055, -.05], [.055, -.05], [.045, -.03], [.038, .02], [.02, .05], [0, .058], [-.02, .05], [-.038, .02], [-.045, -.03]], .005, .001)); ball(b, [0, .128, .165], [.012, .01, .005], 7, 4);
  for (const s of [1, -1]) { P.brass(b, 0xcf9a3c); put(b, s * .085, .36, .09, 0, () => turned(b, [[.075, 0], [.078, .008], [.066, .04], [.035, .06], [.001, .064]], 18)); P.iron(b, 0x24282a); b.cyl([s * .085, .3, .09], [s * .085, .37, .09], .009, .009, 6); } ball(b, [0, .37, .09], .012, 6, 4); P.iron(b, 0x24282a); b.cyl([0, .29, .09], [0, .37, .09], .005, .005, 5);
  P.brass(b); tube(b, F.curve([[0, .28, .03], [.0, .5, .02], [-.1, .8, .02]], 4), .012, 6);
}

// ---- the long line: a gallows on the gallery, a gate of iron on a roof half way, three piles in the lake, and the rope
export function gallows(b, R, fine) {
  const z = -OUT + .16, y = DECK; for (const s of [1, -1]) { iron(b, fine && R); if (fine > 1) beam(b, [s * .78, y, z], [s * .7, y + 2.86, z], .09, .09, .01, { skip: 'x' }); else b.bar([s * .78, y, z], [s * .7, y + 2.86, z], .1); b.bar([s * .72, y + 2.5, z], [s * .3, y + 2.86, z], .05); if (fine > 1) { bev(b, s * .78 - .12, y, z - .1, s * .78 + .12, y + .02, z + .1, .004, 'y'); for (const e of [1, -1]) F.bolt(b, [s * .78 + e * .085, y + .02, z], [0, 1, 0], .014); } }
  iron(b, fine && R); b.bar([-.86, y + 2.88, z], [.86, y + 2.88, z], .1, .12); if (!fine) return; P.iron(b, 0x24282a); const p = rope(-z / -V); put(b, p[0], p[1] + .14, p[2], 0, () => { hoop(b, 0, 0, 0, .13, .025, 18, 6, PI / 2); for (let i = 0; i < 4; i++) { const a = i / 4 * PI; b.bar([0, sin(a) * .12, cos(a) * .12], [0, -sin(a) * .12, -cos(a) * .12], .018); } b.bar([0, 0, 0], [0, .3, 0], .03, .05); });
  // a sign in enamel for those who have never hung on a rope: a wave
  put(b, 0, y + 3.13, z, PI, () => { P.enamel(b, 0x1d3a6a); plate(b, [[-.42, -.14], [.42, -.14], [.46, -.1], [.46, .1], [.42, .14], [-.42, .14], [-.46, .1], [-.46, -.1]], .03, .006); P.enamel(b, 0xf4efe2); for (const e of [.05, -.04]) for (let i = 0; i < 12; i++) { const h = u => e + .028 * sin(u / 12 * TAU * 2.5), x = u => -.36 + u * .06; b.quad([x(i), h(i) - .012, .032], [x(i + 1), h(i + 1) - .012, .032], [x(i + 1), h(i + 1) + .012, .032], [x(i), h(i) + .012, .032]); } });
}
// the gate on the roof: origin where the rope runs through it, the ridge 5.3 m lower, z along the rope
export function gate(b, R, fine) {
  const foot = -7.05, top = .92; for (const s of [1, -1]) {
    for (const e of [1, -1]) { iron(b, fine && R); if (fine > 1) beam(b, [s * 1.6, foot, e * .8], [s * 1.0, top, e * .12], .1, .1, .01, { skip: 'xX' }); else b.bar([s * 1.6, foot, e * .8], [s * 1.0, top, e * .12], .1); }
    for (let k = 0; k < (fine ? 6 : 3); k++) { const n = fine ? 6 : 3, q = (t, e) => [s * lerp(1.6, 1.0, t), lerp(foot, top, t), e * lerp(.8, .12, t)], a = k / n, c = (k + 1) / n; iron(b, fine && R, 0x456560); b.bar(q(a, 1), q(c, -1), .04); if (fine) { b.bar(q(a, -1), q(c, 1), .04); b.bar(q(c, 1), q(c, -1), .045); } }
    if (fine > 1) for (const e of [1, -1]) { iron(b, R, 0x2c4340); put(b, s * 1.6, foot + .1, e * .8, 0, () => { const k = s * 1.1; b.quad([-.2, -.2 * -k + .03, .16], [.2, -.2 * k + .03, .16], [.2, -.2 * k + .03, -.16], [-.2, .2 * k + .03, -.16]); }); }
  }
  iron(b, fine && R); b.bar([-1.25, top, 0], [1.25, top, 0], .16, .2); if (fine) for (const s of [1, -1]) b.bar([s * 1.12, top - .7, 0], [s * .4, top, 0], .06); P.iron(b, 0x24282a); b.bar([0, .16, 0], [0, top, 0], .05, .08); hoop(b, 0, .16, 0, .15, .03, fine > 1 ? 20 : 8, fine > 1 ? 6 : 3, PI / 2);
  for (const s of [1, -1]) set(b, 0, top + .43, 0, s > 0 ? 0 : PI, -.74, 0, 1, () => {
    P.patina(b, 0xc4d2c2); if (!fine) return b.box(-1.42, -.03, 0, 1.42, .01, .5, ''); bev(b, -1.42, -.03, 0, 1.42, 0, .52, .008); if (fine > 1) for (let i = 0; i < 9; i++) { const x = -1.4 + i * .35; bev(b, x - .012, -.002, .01, x + .012, .028, .515, .004, 'y'); } P.larch(b, 0x8a7458); bev(b, -1.3, -.075, .08, 1.3, -.03, .15, .006); bev(b, -1.3, -.075, .38, 1.3, -.03, .45, .006); });
  P.patina(b, 0xb4c6b4); b.cyl([-1.44, top + .435, 0], [1.44, top + .435, 0], .045, .045, fine > 1 ? 10 : 5);
  if (fine > 1) { P.brass(b); for (const s of [1, -1]) ball(b, [s * 1.46, top + .435, 0], .06, 9, 7); for (let i = 0; i < 4; i++) { const a = i / 4 * PI + .3; P.iron(b, 0x24282a); b.bar([0, .16 + sin(a) * .13, cos(a) * .13], [0, .16 - sin(a) * .13, -cos(a) * .13], .02); } for (const e of [1, -1]) put(b, 0, top - .02, e * .115, e > 0 ? 0 : PI, () => { P.enamel(b, 0x1d3a6a); plate(b, [[-.32, -.09], [.32, -.09], [.35, 0], [.32, .09], [-.32, .09], [-.35, 0]], .02, .004); P.enamel(b, 0xf4efe2); letters(b, '1', 0, -.055, .021, .11, { w: .16 }); }); put(b, 1.0, top - .28, .16, 0, () => { iron(b, R); b.bar([0, .24, -.1], [0, .24, .22], .025); put(b, 0, .22, .2, 0, () => Q.lantern(b)); }); for (let k = 0; k < 17; k++) { const t = (k + .5) / 17, y = lerp(foot + .8, top - .2, t); iron(b, R, 0x456560); b.bar([-lerp(1.52, 1.02, t), y, -.17], [-lerp(1.52, 1.02, t), y, .17], .025); } }
}
// three piles that lean together, a hat of iron, a ladder, a raft one can climb on, a lantern. y = 0 is the water
export function piles(b, R, fine) {
  const n = fine > 1 ? 12 : fine ? 8 : 5, H = 5.75; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5, p = [cos(a) * 1.05, -4.8, sin(a) * 1.05], q = [cos(a) * .16, H, sin(a) * .16]; P.barked(b, vary(0x8a7660, R || rng(1), .1)); b.cyl(p, F.mix(p, q, .47), .19, .175, n, 0); P.larch(b, vary(0x9a8468, R || rng(1), .1)); b.cyl(F.mix(p, q, .47), q, .175, .15, n, 0); if (fine) { P.moss(b, 0x5a7a3e); b.cyl(F.mix(p, q, .44), F.mix(p, q, .475), .192, .186, n, 0); } }
  iron(b, fine && R, 0x2c4340); for (const y of [2.4, 4.9]) { const r = lerp(1.05, .16, (y + 4.8) / (H + 4.8)) + .17; hoop(b, 0, y, 0, r, .03, fine > 1 ? 24 : 8, 4); } turned(b, [[.44, H - .1], [.46, H - .02], [.44, H + .06], [.001, H + .09]], n);
  P.iron(b, 0x24282a); hoop(b, 0, 5.52, .3, .09, .025, 12, 5, PI / 2); iron(b, fine && R); b.cyl([0, H, 0], [0, H + 1.0, 0], .035, .03, 7); if (fine) put(b, 0, H + 1.08, 0, 0, () => { b.bar([0, -.08, 0], [0, -.02, .3], .025); put(b, 0, -.04, .3, 0, () => Q.lantern(b)); }); else { P.glow(b, 0xffdca8, 1); b.box(-.1, H + .7, .2, .1, H + .95, .4); }
  if (!fine) { P.larch(b); b.box(-1.3, .1, .9, 1.3, .36, 3.1); return; }
  // the raft: barrels under it, boards, a rail with a towel, two rings to hold on to
  put(b, 0, 0, 2.05, 0, () => {
    for (const x of [-.95, 0, .95]) { P.larch(b, vary(0x8a7456, R, .1)); b.cyl([x, .06, -1.0], [x, .06, 1.0], .23, .23, n); } boards(b, [-1.35, .36, 1.12], [2.7, 0, 0], [0, 0, -2.24], .2, .05, R, { pen: () => P.larch(b, vary(0xa89474, R, .12)), ends: .01, gap: .01 }); if (fine < 2) return;
    P.iron(b, 0x34383c); for (const s of [1, -1]) { tube(b, F.curve([[s * 1.2, .36, 1.0], [s * 1.2, .95, 1.0], [s * 1.2, 1.0, .9], [s * 1.2, 1.0, -.2], [s * 1.2, .95, -.3], [s * 1.2, .36, -.3]], 4), .019, 7); } P.cloth(b, 0xf0e4c8); F.skin(b, 6, 8, (u, v) => { const t = (v - .5) * 1.1, x = 1.2 + (abs(t) < .02 ? 0 : .03 * Math.sign(t)); return [x, 1.03 - abs(t) * .75, .25 + u * .5 + .01 * sin(v * 20)]; }, { both: .006 }); put(b, -.95, .36, .55, PI - .5, () => {
      P.larch(b, 0x8f7050); bev(b, -.05, 0, -.06, .05, 1.5, .04, .008); for (const e of [1, -1]) beam(b, [e * .02, .03, -.01], [e * .3, .03, -.01], .06, .05, .006); P.enamel(b, 0xb8322a); bev(b, -.17, .92, .04, .17, 1.36, .2, .015); P.enamel(b, 0xf4efe2); put(b, 0, 1.24, .202, 0, () => plate(b, heart(.075, 16), .004, .001));
      P.dark(b); put(b, 0, 1.06, .2, 0, () => plate(b, round(.085, 24), .02, .004)); P.brass(b); hoop(b, 0, 1.06, .222, .06, .008, 20, 6, 0); P.enamel(b, 0x16181a); set(b, .2, 1.14, .12, 0, 0, .06, 1, () => { tube(b, [[0, -.1, 0], [.03, -.05, 0], [.03, .05, 0], [0, .1, 0]], .018, 8); for (const y of [-.1, .1]) ball(b, [-.012, y, 0], [.028, .034, .034], 9, 7); });
      tube(b, F.curve([[.2, 1.03, .12], [.2, .8, .16], [.1, .74, .14], [.05, .93, .1]], 4), .008, 5); P.patina(b, 0xc4d2c2); for (const e of [1, -1]) set(b, 0, 1.62, .06, e * PI / 2, -.6, 0, 1, () => bev(b, -.24, -.015, -.01, .24, .005, .34, .004)); });
  });
  iron(b, R, 0x456560); for (const x of [-.22, .22]) b.bar([x, -.6, .72], [x, 3.4, .42], .035); for (let k = 0; k < 11; k++) { const y = -.4 + k * .34; b.bar([-.22, y, .72 - (y + .6) * .075], [.22, y, .72 - (y + .6) * .075], .028); }
  set(b, -.585, 1.75, .36, -1.02, .085, 0, 1, () => { P.iron(b, 0x24282a); b.cyl([0, .36, -.03], [0, .33, .1], .012, .012, 7); b.cyl([0, .33, .1], [0, .37, .12], .012, .012, 7); P.enamel(b, 0xf0ece2); hoop(b, 0, 0, .06, .3, .065, 44, 12, 0); P.enamel(b, 0xc8362a); for (let i = 0; i < 4; i++) hoop(b, 0, 0, .06, .3, .0675, 7, 12, 0, i * PI / 2 + .5, i * PI / 2 + 1.0); });
}
// the rope itself; a cable never gets thinner than the eye can see
const line = (b, step, r, n) => { b.s(0x4a5052, .5, 0, M.cable, 0, .43); const cuts = [4.05, 5.84]; for (let e = 5.84 + step; e < END; e += step) cuts.push(e); cuts.push(LONG.d[1], END); cuts.sort((a, c) => a - c); let p = [0, DECK + 2.98, -4.02]; for (const e of cuts) { if (e < 4.1) continue; const q = e > LONG.d[2] ? [U * e, rope(LONG.d[2])[1], V * e] : rope(e); b.cyl(p, q, r, r, n, 0); p = q; } };

// ---- the wires from the harp to the first house of every line: eighteen for each, one for every insulator there
const ARMS = [[2.05, .95, 8], [2.4, .75, 6], [2.75, .5, 4]];
const boxes = b => T.sides(b, OUT + .1, i => { for (const x of [-1.22, 1.22]) { P.larch(b, 0x8f7050); b.box(x - .75, DECK + .68, -.1, x + .75, DECK + .9, .14); b.s(i % 4 === 1 ? 0xe88aa8 : i % 4 === 3 ? 0xf2ece0 : 0xd8342e, .8); b.box(x - .72, DECK + .95, -.06, x + .72, DECK + 1.1, .2); b.s(0x5a7a3a, .9); b.box(x - .74, DECK + .85, -.08, x + .74, DECK + .97, .22); } }, [0, 1, 2, 3, 5, 7]);
const wiresOut = (list, fine) => b => {
  b.s(0x7f898c, .55, 0, M.cable, 0, .63); const n = fine ? 7 : 5; /* .63: 11 mm thick */
  list.forEach(({ x, y, z }, i) => {
    const l = hypot(x, z), u = x / l, w = z / l, side = Math.round(atan2(x, z) / EIGHTH), a = side * EIGHTH, s = sin(a), c = cos(a); let k = -1;
    ARMS.forEach(([up, half, pegs], r) => { const h = T.RINGS[(i & 1) * 3 + r], R = T.harpR(h) + .2, W = T.wide(R - .2) - .08; for (let j = 0; j < pegs; j++) { if (!fine && ++k % 3) continue; const e = (j / (pegs - 1) * 2 - 1), o = e * (half - .06), p = [s * R + c * e * W, h + .19, c * R - s * e * W], q = [x + w * o, y + up + .15, z - u * o], L = F.sag(p, q, l * .016 + r * .1, n); for (let m = 0; m < n; m++) b.cyl(L[m], L[m + 1], .011, .011, 3, 0); } });
  });
};

// ---- the place
export function build(c) {
  const s = new Spot(c, ...AT.central); c.more.central = s;
  // the four feet and what stands on them, the legs, girders, gongs
  for (const [i, j] of CORNERS) { const x = i * FOOT, z = j * FOOT; s.box(x, z, 3, 3, -.3, .42); s.box(x, z, 2.36, 2.36, .4, 2.12); s.box(x - i * .12, z - j * .12, 1.7, 1.7, 2.1, 2.3); for (let y = 2.3; y < 25; y += 2.27) { const m = min(25.2, y + 2.27), q = leg((y + m) / 2), h = lerp(.6, .34, (y + m) / 50.4) * 2 + .3; s.box(i * q, j * q, h, h, y, m); } }
  for (const [y, h] of [[13, 1.12], [20.05, .9], [24.45, .75]]) { const q = leg(y), w = q * 2; for (const e of [1, -1]) { s.box(0, e * q, w, .36, y, y + h); s.box(e * q, 0, .36, w, y, y + h); } } for (const e of [1, -1]) s.disc(e * T.GONG[0], 0, .9, T.GONG[1] - .4, T.GONG[1] + .36, 8);
  // the gallery with its railing, the room, its roof, the harp, the cap
  const eight = (r, y0, y1) => s.disc(0, 0, r / cos(PI / 8), y0, y1, 8); eight(OUT, DECK - .36, DECK);
  const wall = (i, r, x0, x1, t, y0, y1) => { const a = i * EIGHTH, m = (x0 + x1) / 2; if (x1 - x0 > .02) s.box(sin(a) * r + cos(a) * m, cos(a) * r - sin(a) * m, x1 - x0, t, y0, y1, a); };
  for (let i = 0; i < 8; i++) {
    const W = T.wide(OUT), g = i === 4 ? .62 : i === 6 ? .68 : 0; if (g) { wall(i, OUT - .08, -W, -g, .1, DECK, DECK + 1.12); wall(i, OUT - .08, g, W, .1, DECK, DECK + 1.12); } else wall(i, OUT - .08, -W, W, .1, DECK, DECK + 1.12);
    const w = T.wide(IN), r = IN - .07, high = T.BOARDS.includes(i), y = DECK; if (i) { wall(i, r, -w, w, .16, y, y + (high ? 1.98 : .92)); wall(i, r, -w, w, .16, y + 2.72, EAVE); for (const e of [1, -1]) wall(i, r, e * w - .14, e * w + .14, .2, y, EAVE); } else { for (const e of [1, -1]) { const a = e > 0 ? .72 : -w, q = e > 0 ? w : -.72; wall(i, r, a, q, .16, y, y + .92); wall(i, r, a, q, .16, y + 2.72, EAVE); wall(i, r, e * .62 - .1, e * .62 + .1, .2, y, EAVE); wall(i, r, e * w - .14, e * w + .14, .2, y, EAVE); } wall(i, r, -.6, .6, .16, y + 2.16, EAVE); }
    if (high) wall(i, IN - .36, -1.3, 1.3, .44, y, y + 1.86); else if (i === 2) wall(i, IN - .4, -1.34, 1.34, .5, y, y + .47); else if (i === 7) wall(i, IN - .28, -1.3, 1.3, .28, y, y + .83);
  }
  s.box(2.3, 2.0, .62, .55, DECK, DECK + .84, .86); s.disc(.25, -1.7, .2, DECK, DECK + .5, 7); eight(IN, EAVE - .08, EAVE + .1);
  { const p = eight(4.95, EAVE, HARP - .02), k = 1.24, o = s.at(0, 0); p.slope = { y: s.y + EAVE - .1, k, E: Array.from({ length: 8 }, (_, i) => { const a = i * EIGHTH + s.yaw, n = [sin(a), cos(a)]; return [n[0], n[1], n[0] * o[0] + n[1] * o[1] + 4.95]; }) }; }
  eight(3.3, HARP - .02, CAP); for (const [r, a, e] of [[3.7, 0, .25], [3.2, .25, .9], [2.75, .9, 1.7], [2.25, 1.7, 2.5], [1.85, 2.5, 3.98], [1.05, 3.98, 4.6], [.6, 4.6, 5.4], [.3, 5.4, 6.9], [.08, 6.9, 8.5]]) s.disc(0, 0, r, CAP + a, CAP + e, 8);
  // the hoist: four rails, a sill, the head
  for (const [i, j] of CORNERS) s.box(SHAFT.x + i * SHAFT.r, j * SHAFT.r, .1, .1, 0, SHAFT.top); s.box(-6.13, 0, .3, 1.24, DECK - .3, DECK); s.box(SHAFT.x, 0, 1.5, 1.5, SHAFT.top, SHAFT.top + 1.3); for (const e of [1, -1]) wall(6, -SHAFT.x, e * .68 - .03, e * .68 + .03, 1.3, DECK + .9, DECK + 1.1);
  s.box(...GLASS, .45, .45, DECK, DECK + 1.2, PI / 4);
  // the gallows, the gate on the roof, the piles
  for (const e of [1, -1]) s.box(e * .76, -OUT + .16, .12, .12, DECK, DECK + 2.9); const g = c.more.gate = new Spot(c, ...s.pos(...rope(LONG.d[1])), s.yaw + atan2(U, V)), w = c.more.piles = new Spot(c, ...s.pos(U * END, WATER, V * END), s.yaw + atan2(U, V));
  for (const e of [1, -1]) { g.box(e * 1.45, 0, .3, 1.3, -7.2, -3.4); g.box(e * 1.14, 0, .26, .6, -3.4, .9); } g.box(0, 0, 2.6, .4, .8, 1.3); w.disc(0, 0, .62, -5, 2.2, 7); w.disc(0, 0, .4, 2.2, 5.84, 7); w.box(0, 2.05, 2.7, 2.24, -.2, .36);

  // ---- drawn. Every part has its own middle, so that only what is near is there in full
  const part = (x, y, z) => new Spot(c, ...s.pos(x, y, z), s.yaw), home = (o, f) => (b, R) => { b.at(-o[0], -o[1], -o[2]); f(b, R); b.t = null; };
  // o: its middle, r: how far it reaches, l: near by, mid: from split to 130 m, far: from there on
  const piece = (o, r, seed, l, mid, far, split) => part(...o).draw(steps(seed, l.map(f => home(o, f))), home(o, far), r, { mid: home(o, b => mid(b, rng(seed + 1))), split, wide: 130 });
  const each = (b, f) => { for (const [i, j] of CORNERS) put(b, i * FOOT, 0, j * FOOT, 0, () => f(i, j, i < 0 && j > 0 ? 2 : 0)); };
  piece([0, 3, 0], 13, 1601, [(b, R) => each(b, (i, j, door) => { T.foot(b, R, 2, door); T.shoe(b, R, i, j); }), (b, R) => put(b, FOOT + .55, 1.22, FOOT + 1.17, 0, () => crankBox(b, R))], (b, R) => each(b, (i, j, door) => T.foot(b, R, 1, door)), b => each(b, () => T.foot(b, 0, 0)), 26);
  piece([SHAFT.x, 15, 0], 24, 1603, [(b, R) => shaft(b, R, 2)], (b, R) => shaft(b, R, 1), b => shaft(b, 0, 0), 32);
  piece([0, 15, 0], 26, 1605, [(b, R) => T.legs(b, R, 2), (b, R) => T.girders(b, R, 2), b => { T.names(b, 2); T.gongs(b, 2); }], (b, R) => { T.legs(b, R, 1); T.girders(b, R, 1); T.names(b, 1); T.gongs(b, 1); }, b => { T.legs(b, 0, 0); T.girders(b, 0, 0); T.names(b, 0); T.gongs(b, 0); }, 36);
  piece([0, 28.5, 0], 11, 1607, [(b, R) => { T.arms(b, R, 2); T.floor8(b, R, 2); }, (b, R) => { T.railing(b, R, 2); T.bulbs(b, 2); }, (b, R) => T.flowers(b, R), (b, R) => T.cabin(b, R, 2), (b, R) => { put(b, -.52, DECK, IN + .02, 0, () => Q.plankdoor(b, 1.0, 2.1, R, { col: 0xf0e8d8, open: 2.2, frame: false })); }, (b, R) => { T.hat(b, R, 2); T.dial(b, R, 2); gallows(b, R, 2); put(b, 0, DECK, 0, 0, () => telescope(b, ...GLASS, 2.02, .06, R, 1.12)); }],
    (b, R) => { T.arms(b, R, 1); T.floor8(b, R, 1); T.railing(b, R, 1); T.bulbs(b, 1); T.cabin(b, R, 1); T.hat(b, R, 1); T.dial(b, R, 1); gallows(b, R, 1); boxes(b); P.brass(b); b.bar([GLASS[0] - .5, DECK + 1.3, GLASS[1] + .24], [GLASS[0] + .5, DECK + 1.4, GLASS[1] - .24], .09); P.planed(b, 0x7a4e2c); for (const e of [-.4, .4]) b.bar([GLASS[0] + e, DECK, GLASS[1] - e], [GLASS[0], DECK + 1.3, GLASS[1]], .05); }, b => { T.arms(b, 0, 0); T.floor8(b, 0, 0); T.bulbs(b, 0); T.cabin(b, 0, 0); T.hat(b, 0, 0); T.dial(b, 0, 0); boxes(b); }, 22);
  c.more.harp = piece([0, 37, 0], 12, 1609, [(b, R) => T.harp(b, R, 2), (b, R) => T.cap(b, R, 2)], (b, R) => { T.harp(b, R, 1); T.cap(b, R, 1); }, b => { T.harp(b, 0, 0); T.cap(b, 0, 0); put(b, 0, TOP, 0, .6, () => receiver(b, 0)); }, 26);
  { const o = [0, 28.4, 0]; part(...o).draw(steps(1611, [home(o, (b, R) => P.inside(b, .5, () => room(b, R)))]), home(o, T.panes), 6, { split: 11.5, v: .62 }); }
  new Spot(c, ...s.pos(-FOOT + 1.165, .43, FOOT), s.yaw + PI / 2).draw(steps(1613, [(b, R) => P.inside(b, .6, () => mice(b, R))]), null, .9, { split: 11, gone: 1 });
  g.draw(steps(1615, [(b, R) => gate(b, R, 2)]), b => gate(b, 0, 0), 13, { split: 40, mid: b => gate(b, rng(1), 1), wide: 150 }); w.draw(steps(1617, [(b, R) => piles(b, R, 2)]), b => piles(b, 0, 0), 9, { split: 40, mid: b => piles(b, rng(1), 1), wide: 150 });
  { const o = [U * 262, 14, V * 262], t = part(...o); t.draw(home(o, b => line(b, 11, .017, 5)), null, 275); }

  // ---- light, people
  for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) s.lamp(i * 4.4, 11.6, j * 4.4, 1, 20); s.lamp(0, DECK + 2.75, OUT - 1.0, .7, 13); s.lamp(0, DECK + 2.75, -OUT + 1.0, .7, 13); s.lamp(0, HARP + 3.1, 0, .8, 13); s.lamp(FOOT + .5, 2.9, FOOT + 2.2, .6, 10); s.lamp(SHAFT.x - 1.1, 3.1, .4, .6, 9);
  g.lamp(1.1, -.4, .5, .6, 12); w.lamp(0, 3.4, 1.6, .8, 14);
  s.body(-3.2, DECK, 4.1, .5, 'point'); s.body(4.7, DECK, .4, PI / 2, 'look'); s.body(2.9, DECK + .47 - .45, -.55, -PI / 2, 'sit', 'sit'); s.body(3.6, 0, 9.6, PI + .3, 'look'); s.body(-3.4, 0, 10.4, PI - .3, 'phone'); s.body(1.3, 0, -8.8, .2, 'look');
}
// the square makes room for the feet before the market is set up: stalls, benches and trees that stand there go
export function street(st, c) {
  const s = c.more.central, spots = [...CORNERS.map(([i, j]) => [i * FOOT, j * FOOT, 2.5]), [SHAFT.x - .5, 0, 2.1]].map(([x, z, r]) => [...s.at(x, z), r]), off = (x, z, m = 0) => spots.some(([a, b, r]) => hypot(a - x, b - z) < r + m);
  for (const [k, l] of st.lists) { let n = 0; for (let i = 0; i < l.length; i += 9) { if (l[i + 1] < 3 && off(l[i], l[i + 2], k === 'stall' || k === 'cafe' ? .7 : 0)) continue; if (n !== i) for (let j = 0; j < 9; j++) l[n + j] = l[i + j]; n += 9; } l.length = n; }
  for (const k of ['solids', 'trees', 'shrubs', 'spots', 'lamps']) if (st[k]) { const at = k === 'solids' ? q => [q[0], q[1]] : q => [q[0], q[2]], y = k === 'solids' ? 7 : 1; st[k] = st[k].filter(q => { const [x, z] = at(q); return (q[y] ?? 0) > 3 || q.own || !off(x, z, k === 'solids' ? .3 : 0); }); }
  (st.keep ??= []).push(...spots.map(([x, z, r]) => [x, z, r + .3]), [...s.at(FOOT + .55, FOOT + 2.2), 1.3], [...s.at(-FOOT + 2.6, FOOT), 1.4], [...s.at(SHAFT.x - 2.6, 0), 1.3]); for (let e = 7; e < 460; e += 3) st.keep.push([...s.at(U * e, V * e), 1.5]);
}
// once all houses have their wires: those from the harp to the first of every line, seen from close by and from far away
export function after(c) {
  const s = c.more.central, { s: S, k: K } = s, own = c.racks.map(r => { const x = r.x - s.x, z = r.z - s.z; return { x: x * K - z * S, y: r.y - s.y, z: x * S + z * K, line: r.line, first: r.first }; }), first = own.filter(r => r.first);
  c.more.racks = own; s.draw(wiresOut(first, 1), null, 75, { split: 100, mid: wiresOut(first, 0), wide: 260, gone: 1 });
}

// ---- alive
// what people say to each other through this room. Each is a little scene: who, what
const CALLS = [
  [['The minster', 'Your clock on the dam is three minutes late.'], ['The dam', 'No. Your bells are three minutes early.'], ['Emil', 'I have connected them every day since the spring of the year before last.']],
  [['The hut on the summit', 'Twelve rolls, please.'], ['The baker', 'You had twelve this morning.'], ['The hut on the summit', 'The wind had them.']],
  [['The observatory', 'Could somebody switch off the town? Ten minutes will do. It is a very old light.'], ['The power station', 'How old?'], ['The observatory', 'Eleven million years.'], ['The power station', 'Then it can wait until after supper.']],
  [['Hochfirn', 'Is it snowing down there?'], ['Unterau', 'No.'], ['Hochfirn', 'It will be in an hour. I have just seen it go past.']],
  [['Emil', 'Line forty is only the echo. It always wants to know who is speaking.'], ['Line forty', 'Who is speaking?']],
  [['The alp', 'Moo.'], ['Emil', 'One moment. I will put you through to the dairy.']],
  [['Emil', 'Line seventeen belongs to the marmot. It never says anything. It pays every month.']],
  [['Mother Aldine', 'The soup is ready.'], ['The ferry', 'I am in the middle of the lake.'], ['Mother Aldine', 'I did not say it is hot. I said it is ready.']],
  [['The balloon club', 'Which way is the wind going?'], ['The weather office', 'Away.']],
  [['A voice', 'Is the bear in?'], ['The bath house', 'Until four.'], ['A voice', 'Then we will come at five.']],
  [['A child', 'The time, please.'], ['Emil', 'Which one? I have eleven clocks here and they are all right.']],
  [['The fire brigade', 'Do you have cheese?'], ['The dairy', 'Yes.'], ['The fire brigade', 'Then we are on our way.']]
];
// what is said on the raft, to whoever has just arrived
const ARRIVED = [
  [['Emil', 'You have arrived. I can hear it dripping.'], ['Emil', 'Then the line is in order. The towel is yours.']],
  [['Emil', 'Half a kilometre in twenty-four seconds. By post it takes two days.'], ['Emil', 'But the post arrives dry.']],
  [['Emil', 'Was it a good connection? I will write down wet.']]
];
export function live(G) {
  const s = new Spot({ land: G.col.land }, ...AT.central), W = G.world, col = v => { const [x, y, z] = s.pos(...v); return { x, y, z }; }, racks = (G.city.more.racks ?? []).map(r => ({ ...r, ...col([r.x, r.y + 2.6, r.z]), d: hypot(r.x, r.z) })), lines = [];
  for (const r of racks) (lines[r.line] ??= []).push(r); const ways = lines.filter(Boolean).map(l => [col([0, HARP + 3.4, 0]), ...l]);
  const harp = Object.assign(col([0, 37, 0]), { l: G.city.more.harp?.l }), cab = W.thing('vdLift', ...s.pos(SHAFT.x, .05, 0), s.yaw + PI / 2), vane = W.thing('vdHandset', ...s.pos(0, TOP, 0), s.yaw), hammer = W.thing('vdHammer', ...s.pos(0, 24.12, 0), s.yaw), crank = W.thing('vdCrank', ...s.pos(FOOT + .55, 1.2, FOOT + 1.33), s.yaw), top = [vane.x, vane.y, vane.z], bells = col([0, T.GONG[1], 0]), lampAt = col([0, DECK + 2.36, 0]), mouse = col([-FOOT + .95, .62, FOOT]), box = col([FOOT + .55, 1.4, FOOT + 1.5]);
  for (const o of [cab, vane, hammer, crank]) o.keep = 1;
  let t = 0, wind = .6, up = 0, goal = 0, stay = 0, ring = 0, beat = 0, swing = 0, spin = 0, call = 0, arrived = 0, rings = 0, bell = 0, onLine = false; const raft = (([x, y, z]) => ({ x, y: y + 1.1, z }))(LAKE(-.95, .36, 2.6)), sparks = Array.from({ length: G.P.lean ? 6 : 16 }, (_, i) => ({ l: i % max(1, ways.length), k: 0, u: i / 16, back: i & 1, hue: i % 3 })), ease = u => smooth(0, 1, u);
  const strike = () => { swing = -Math.sign(swing || 1); G.audio.note('bell', swing > 0 ? 392 : 466, .7, { at: bells, ref: 40, v: .3 }); };
  // one says a sentence, then the other. tone: the bell before it
  const talk = (l, at, tone) => { let u = 0, i = 0, next = .9; G.audio.note('chime', tone, .5, { at, ref: 6, v: .5 }); return { update(dt) { u += dt; if (i < l.length && u > next) { const [who, text] = l[i++], ms = 1900 + text.length * 48; G.audio.play('tick', { at, ref: 4, v: .7 }); G.doings.say(who, text, '', ms + 400); next = u + ms / 1000; } return i >= l.length && u > next - .4; } }; };
  return {
    // up with the hoist, and out onto the gallery
    paths: { exchangelift: u => { if (u > 13.6) { stay = 7; return null; } const y = lerp(.06, DECK + .01, ease((u - .7) / 11)), x = SHAFT.x + 1.9 * ease((u - 12.1) / 1.4); goal = up = y; stay = 1; return [...s.pos(x, y, 0), s.yaw + PI / 2, 0, 0]; } },
    on: { exchangelift: n => { if (!n) stay = max(stay, 5); } },
    run: {
      // somebody wants to speak to somebody
putthrough: () => talk(CALLS[call++ % CALLS.length], lampAt, 1320),
      lakephone: () => { rings = 0; return talk(ARRIVED[arrived++ % ARRIVED.length], raft, 880); },
      // the handle at the foot: the large bells, then every telephone in the old town, one after the other, and at the end one that is no telephone
      allring: () => { const l = racks.map(r => ({ r, t: 3.4 + r.d / 62 + G.R() * .5, n: 0 })).sort((a, b) => a.t - b.t); let u = 0, i = 0, end = 0, live = []; ring = 0; return { update(dt) { u += dt; if (u < 1.5) spin += dt * 11 * ease(u * 2); if (u > 1.2 && !end) { ring = 1.7; end = 1; } while (i < l.length && l[i].t < u) live.push(l[i++]); live = live.filter(e => { const k = (u - e.t) / .11; if (e.n < k && e.n < 9) { e.n++; const c = G.P.camera.position; if (hypot(c.x - e.r.x, c.y - e.r.y, c.z - e.r.z) < 260 && e.n % 2) G.audio.note('bell', 900 + (e.r.d * 7 % 5) * 140, .16, { at: e.r, ref: 16, v: .16 }); G.fx.glow({ x: e.r.x, y: e.r.y - .2, z: e.r.z }, [2.2, 1.5, .6], 1.1, .8); } return e.n < 9; });
        if (i >= l.length && !live.length && u > 13) { if (end === 1) { end = 2; G.audio.note('horn', 146, 1.3, { v: .5 }); next(); } else if (u > l[l.length - 1].t + 3.4) return true; } return u > 30; }, stop() { ring = 0; } }; function next() { G.doings.say('Emil', `${racks.length} telephones and one cow. All lines are in order.`, '', 5200); } }
    },
    update(dt) {
      t += dt; const c = G.P.camera.position, d = hypot(c.x - s.x, c.z - s.z), night = G.U.uNight.value, R = G.R;
      // the receiver looks for the wind; from far away the one of the tower itself is seen
      wind += dt * .11 * sin(t * .21) + dt * .05 * sin(t * .77 + 2); vane.yaw = s.yaw + wind; const far = hypot(c.x - harp.x, c.y - harp.y, c.z - harp.z) > (harp.l?.[1].far ?? 130) - 1; vane.y = far ? -500 : top[1]; hammer.y = far ? -500 : s.y + 24.12;
      // the cabin waits above for a while, then it goes down for the next
      if (stay > 0) stay -= dt; else if (up > .06) { goal = .06; up = max(.06, up - dt * min(3.2, .3 + (DECK - up + .1) * 1.5, .25 + (up - .05) * 1.2)); } cab.y = s.y + up - .055; cab.py ??= cab.y;
      if (ring > 0) { ring -= dt; beat -= dt; if (beat < 0) { beat = .075; strike(); } } else swing *= max(0, 1 - dt * 5); hammer.roll = swing * .042; crank.roll = -spin; if (d > 900) return;
      // whoever has come down the long line hears the telephone on the raft ring for a while
      const on = G.doings.cur?.o.id === 'longcall'; if (onLine && !on) { rings = 9; bell = 1.6; } onLine = on; if (rings > 0) { bell -= dt; if (bell < 0) { rings--; bell = 2.6; for (let i = 0; i < 3; i++) G.audio.note('bell', 880 + i % 2 * 110, .22, { at: raft, ref: 9, v: .3 - i * .05 }); } }
      if (d < 40 && abs(c.y - lampAt.y) < 9) { const k = .75 + night * .6; G.fx.light(lampAt, [6.5 * k, 4.6 * k, 2.7 * k], 7.5); } if (hypot(c.x - mouse.x, c.y - mouse.y, c.z - mouse.z) < 9) G.fx.light(mouse, [.5, .34, .16], 1.3);
      // at night the calls themselves can be seen: small lights that run along the wires, house by house
      if (night > .25 && ways.length) for (const e of sparks) {
        const l = ways[e.l]; e.u += dt * 26 / max(12, hypot(l[e.k + 1].x - l[e.k].x, l[e.k + 1].z - l[e.k].z)); if (e.u > 1) { e.u = 0; if (++e.k >= l.length - 1) { e.k = 0; e.l = R() * ways.length | 0; e.back = R() < .5; e.u = -R() * 2; } } if (e.u < 0) continue; const n = l.length - 1, k = e.back ? n - 1 - e.k : e.k, u = e.back ? 1 - e.u : e.u, a = l[k], b = l[k + 1], q = hypot(a.x - b.x, a.z - b.z);
        G.fx.glow({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) - q * .016 * 4 * u * (1 - u), z: lerp(a.z, b.z, u) }, [[1.8, 1.25, .5], [.5, 1.3, 1.7], [1.7, .6, .7]][e.hue], .42 + d * .0009, .8 * night);
      }
    },
    dispose() { for (const o of [cab, vane, hammer, crank]) W.unthing(o); }
  };
}
