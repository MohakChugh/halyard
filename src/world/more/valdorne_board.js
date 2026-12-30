// Inside Valdorne Central: the room of the operator with its three switchboards, the country in lamps on the ceiling, a stove, a cat, a cuckoo clock,
// and the second, much smaller exchange that works in one of the four stone feet. Axes and measures as in valdorne_central.js: x right, z front, y = 0 the pavement.
import * as F from './valdorne_fine.js';
import * as P from './valdorne_pens.js';
import * as Q from './valdorne_parts.js';
import { cuckoo, heart, letters, plate, round, set } from './valdorne_goods.js';
import { ball, disc, hoop, tube, turned } from './valdorne_shapes.js';
import { cat } from './valdorne_animals.js';
import { cushion } from './valdorne_yard.js';
import { BOARDS, DECK, EAVE, IN } from './valdorne_central.js';
import { AT } from './valdorne_at.js';
const { sin, cos, TAU, lerp, vary, bev, beam, boards, hypot } = F, { put } = Q, { M } = P, { PI, abs, max, min, floor } = Math, EIGHTH = PI / 4;
const WOOD = 0x7a4a2c, CORD = [0xb8322a, 0xe9dcc0, 0x2f5f8a, 0xd99a2c, 0x3f7a5a, 0x2a2622], CEIL = EAVE - DECK - .06;

// ---- one switchboard, 2.6 m wide. Its back stands at z = 0, whoever works at it sits at z = 1.2 and looks towards -z
const W = 1.3, COLS = 26, ROWS = 9, jack = (i, k) => [lerp(-W + .11, W - .11, i / (COLS - 1)), .9 + k * .086];
export function switchboard(b, R, name) {
  // the cabinet: a dark foot, four fields with a frame, a rail of brass where the shoes go
  P.dark(b, 0x4a3424); bev(b, -W, 0, .02, W, .1, .4, .006, 'y'); P.planed(b, WOOD); bev(b, -W, .1, .02, W, .74, .36, .006, 'y');
  for (let i = 0; i < 4; i++) {
    const x0 = -W + .05 + i * (2 * W - .1) / 4, x1 = x0 + (2 * W - .1) / 4 - .05, frame = [[x0, .14, x0 + .07, .7], [x1 - .07, .14, x1, .7], [x0 + .07, .14, x1 - .07, .21], [x0 + .07, .63, x1 - .07, .7]];
    P.planed(b, vary(0x8a5634, R, .06)); for (const [a, y, c, h] of frame) bev(b, a, y, .36, c, h, .385, .006, 'z');
    P.planed(b, vary(0x9a6440, R, .06)); bev(b, x0 + .1, .24, .36, x1 - .1, .6, .372, .01, 'z');
  }
  P.brass(b); for (const x of [-1.05, 0, 1.05]) b.cyl([x, .12, .36], [x, .12, .47], .012, .012, 7); b.cyl([-W + .06, .12, .47], [W - .06, .12, .47], .017, .017, 9);
  // the shelf with the plugs: two rows of cords, each with its weight inside the cabinet, and a key and a lamp for every pair
  P.planed(b, 0x8a5634); bev(b, -W - .02, .74, .02, W + .02, .782, .64, .012); P.leather(b, 0x1f1c1a); bev(b, -W + .05, .782, .28, W - .05, .787, .6, .002, 'y');
  for (let i = 0; i < 15; i++) {
    const x = lerp(-W + .14, W - .14, i / 14), out = i % 4 === 1;
    for (const [z, c] of [[.33, CORD[0]], [.41, 0x24201e]]) {
      P.brass(b, 0xb8923a); b.cyl([x, .786, z], [x, .792, z], .016, .015, 8); if (out && z > .4) continue;
      b.s(c, .45); b.cyl([x, .79, z], [x, .828, z], .0095, .0085, 7); P.brass(b); b.cyl([x, .828, z], [x, .86, z], .0048, .0048, 6, 0); ball(b, [x, .862, z], .0062, 6, 4);
    }
    P.brass(b, 0xb8923a); b.cyl([x, .786, .495], [x, .794, .495], .013, .012, 7); b.s(0x201c1a, .4); const t = R() < .2 ? .02 : -.006; b.cyl([x, .794, .495], [x, .832, .495 + t], .0045, .0065, 6);
    b.s(i % 4 ? 0xf2e6c8 : 0xe0402c, .25, 0, i % 4 ? 0 : M.beacon, 0, i % 4 ? undefined : .8); ball(b, [x, .789, .555], [.009, .006, .009], 7, 3);
  }
  // the field of sockets: black rubber, rings of brass, a strip of ivory under every row
  P.planed(b, WOOD); for (const s of [1, -1]) bev(b, s > 0 ? W - .05 : -W, .782, .02, s > 0 ? W : -W + .05, 1.72, .27, .006, 'y'); bev(b, -W, 1.62, .02, W, 1.72, .27, .006, 'y');
  b.s(0x1d1b1a, .42); b.quad([-W + .05, .782, .22], [W - .05, .782, .22], [W - .05, 1.62, .22], [-W + .05, 1.62, .22]);
  for (let k = 0; k < ROWS; k++) {
    const y = jack(0, k)[1]; b.s(0xe9dfc4, .5); bev(b, -W + .07, y - .038, .22, W - .07, y - .028, .2225, .001, 'z');
    for (let i = 0; i < COLS; i++) {
      const x = jack(i, k)[0]; if (k === ROWS - 1) { b.s([0xf2e6c8, 0xf0c060, 0xe0402c][(i * 7) % 3], .25, 0, (i * 5) % 7 < 3 ? M.beacon : 0, 0, (i * 5) % 7 < 3 ? .9 : undefined); ball(b, [x, y, .222], [.011, .011, .007], 7, 4); continue; }
      P.brass(b, (i + k) % 9 ? 0xc99a3c : 0xe6c06a); const o = b.v([x, y, .2225], [0, 0, 1]); for (let j = 0; j <= 8; j++) { const a = j / 8 * TAU; b.v([x + cos(a) * .0165, y + sin(a) * .0165, .2215], [cos(a) * .5, sin(a) * .5, .7]); if (j) b.I.push(o, o + j, o + j + 1); }
      b.s(0x080707, .9); const e = b.v([x, y, .2232], [0, 0, 1]); for (let j = 0; j <= 6; j++) { const a = j / 6 * TAU; b.v([x + cos(a) * .0082, y + sin(a) * .0082, .2232], [0, 0, 1]); if (j) b.I.push(e, e + j, e + j + 1); }
    }
  }
  // who is talking with whom: cords from the shelf to the sockets
  for (let i = 0; i < 4; i++) {
    const x0 = lerp(-W + .14, W - .14, (i * 4 + 1) / 14);
    for (let e = 0; e < 2; e++) {
      const [x, y] = jack(floor(R() * COLS), 1 + floor(R() * (ROWS - 3))), s = x0 + (e ? .03 : -.03), c = CORD[(i * 2 + e) % 6];
      b.s(c, .7); tube(b, F.curve([[s, .785, .41 - e * .08], [s, .86, .45 - e * .06], [lerp(s, x, .4), lerp(.86, y, .3), .52 - e * .05], [x, y - .02, .36], [x, y, .27]], 5), .0058, 5, 0);
      b.s(e ? 0x24201e : CORD[0], .45); b.cyl([x, y, .223], [x, y, .275], .0085, .0095, 7);
    }
  }
  // the top: a moulding, a letter of brass, a bell for the night
  P.planed(b, 0x8a5634); bev(b, -W - .03, 1.72, .02, W + .03, 1.765, .31, .01, 'y'); bev(b, -W - .05, 1.765, .02, W + .05, 1.86, .35, .02); P.brass(b);
  put(b, 0, 1.655, .27, 0, () => { plate(b, round(.046, 18), .008, .002); }); P.enamel(b, 0x1d3a6a); put(b, 0, 1.655, .2785, 0, () => letters(b, name, 0, -.021, 0, .042, { t: .004, w: .16 }));
}

// ---- the ceiling is the country. Every lamp hangs in the direction in which the place lies, a golden wire leads to it from the middle
const TOWNS = [[-300, -3960, 'DAM'], [-3005, -7618, 'SUMMIT'], [-775, -6493, 'HOCHFIRN'], [2292, 3027, 'UNTERAU'], [-3318, 2729, 'FLUSSDORF'], [3972, -417, 'SEEBLICK'], [-414, -2950, 'DAMMBERG'], [1790, -1180], [-3850, 470], [-2350, -450], [-3020, -6690],
  [2396, -6690], [5740, -1470], [3900, 300], [-1700, 2900], [-243, -4571], [-6050, -3850], [-560, -6350], [-1267, -552], [302, -900], [900, 700], [-700, 900], [1500, 300], [4700, 3300], [-4900, -5600], [5200, -5600], [600, -5400], [-6100, 1200], [1100, 4000]];
function ceiling(b, R) {
  const r1 = IN - .12, k = r1 * .4142;
  for (let i = 0; i < 8; i++) put(b, 0, DECK + CEIL, 0, i * EIGHTH, () => { P.painted(b, 0x26416e, { wear: .1 }); b.quad([k, 0, r1], [-k, 0, r1], [-.012, 0, .03], [.012, 0, .03]); P.painted(b, 0xf0e8d8); bev(b, -k, -.1, r1 - .07, k, .02, r1 + .02, .02, 'Y'); });
  const [X, , Z, yaw] = AT.central, c = cos(yaw), s = sin(yaw), y = DECK + CEIL;
  TOWNS.forEach(([tx, tz, name], i) => {
    const dx = tx - X, dz = tz - Z, x = dx * c - dz * s, z = dx * s + dz * c, l = hypot(x, z), r = .55 + 2.75 * Math.sqrt(min(1, l / 8600)), u = x / l, w = z / l;
    P.brass(b, 0xe0b45a); b.bar([u * .36, y - .006, w * .36], [u * r, y - .006, w * r], .008, .006); hoop(b, u * r, y - .012, w * r, .03, .007, 10, 4);
    b.s(i % 5 === 2 ? 0xffb060 : 0xffe6b0, .3, 0, i % 4 === 1 ? M.beacon : M.lamp, 0, 1); ball(b, [u * r, y - .016, w * r], [.021, .014, .021], 8, 4);
    if (name) { P.brass(b, 0xe0b45a); set(b, u * r, y - .008, w * r + .055, 0, -PI / 2, 0, 1, () => letters(b, name, 0, -.05, 0, .055, { t: .004, w: .15 })); }
  });
  // the rose in the middle, where all the wires of the roof come in, and three bundles that run over the ceiling to the boards
  P.dark(b, 0x4a3020); put(b, 0, y, 0, 0, () => turned(b, [[.001, -.16], [.12, -.15], [.16, -.1], [.3, -.07], [.36, -.02], [.37, 0]], 24)); P.brass(b); put(b, 0, y - .16, 0, 0, () => turned(b, [[.001, -.05], [.03, -.04], [.045, -.01], [.05, .005]], 12));
  BOARDS.forEach((side, n) => put(b, 0, 0, 0, side * EIGHTH, () => { for (let i = 0; i < 8; i++) { const x = (i - 3.5) * .034, e = IN - .3, h = y - .045 - (i % 2) * .012; b.s(CORD[(i + n * 2) % 6], .65); tube(b, F.curve([[x * .5, y - .12, .1], [x, h, .34], [x, h, e * .6], [x * 1.1, h, e - .12], [x * 1.1, h - .1, e + .02], [x * 1.1, DECK + 2.6, e + .05], [x * 1.3, DECK + 1.85, e + .02]], 4), .0135, 5, 0); } P.brass(b, 0xb8923a); for (const t of [.35, .62, .88]) bev(b, -.16, y - .07, (IN - .3) * t - .012, .16, y - .02, (IN - .3) * t + .012, .004); }));
}

// ---- the other things in the room
// a stool that turns, on a star of iron, with a cushion that somebody has sat on for thirty years
function chair(b, R) {
  P.iron(b, 0x2c3032); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; tube(b, F.curve([[cos(a) * .05, .13, sin(a) * .05], [cos(a) * .17, .1, sin(a) * .17], [cos(a) * .27, .035, sin(a) * .27]], 3), .02, 6); ball(b, [cos(a) * .28, .026, sin(a) * .28], .026, 7, 5); }
  b.cyl([0, .1, 0], [0, .42, 0], .03, .03, 10); P.steel(b); b.cyl([0, .2, 0], [0, .4, 0], .022, .022, 9); P.planed(b, 0x8a5634); turned(b, [[.2, .42], [.215, .43], [.215, .45], [.2, .455], [.001, .456]], 20);
  P.leather(b, 0x7a2a22); turned(b, [[.19, .455], [.205, .475], [.195, .5], [.13, .505], [.001, .492]], 20); for (const s of [1, -1]) { P.iron(b, 0x2c3032); tube(b, F.curve([[s * .13, .44, .15], [s * .14, .6, .22], [s * .13, .82, .2]], 4), .011, 6); }
  P.planed(b, 0x8a5634); F.skin(b, 6, 2, (u, v) => { const x = (u - .5) * .4; return [x, .72 + v * .18, .215 - abs(x) * abs(x) * 1.1]; }, { both: .018, round: 1 });
}
const phones = b => { b.s(0x1c1a19, .4); for (const s of [1, -1]) set(b, s * .085, 0, 0, s * PI / 2, 0, 0, 1, () => put(b, 0, 0, -.02, 0, () => { plate(b, round(.034, 14), .03, .006); P.brass(b); plate(b, round(.02, 10), .034, .003); b.s(0x1c1a19, .4); })); P.steel(b); tube(b, Array.from({ length: 9 }, (_, i) => { const a = i / 8 * PI; return [cos(a) * .088, .01 + sin(a) * .1, 0]; }), .004, 5); };
const book = (b, R) => { P.leather(b, 0x2f4a3a); bev(b, -.2, 0, -.14, .2, .012, .14, .003); b.s(0xf4eee0, .9); for (const s of [1, -1]) F.skin(b, 6, 1, (u, v) => { const x = s > 0 ? u : 1 - u; return [s * (.004 + x * .185), .014 + .022 * sin(x * PI) * (1 - x * .4), (.5 - v) * .26]; }, { round: 1 }); b.s(0x3a4a7a, .8); for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const l = .05 + R() * .09; b.quad([s * .1 - .07, .0415, -.1 + i * .024], [s * .1 - .07 + l, .0415, -.1 + i * .024], [s * .1 - .07 + l, .0415, -.104 + i * .024], [s * .1 - .07, .0415, -.104 + i * .024]); } P.painted(b, 0xe8b23a); b.cyl([.05, .05, .1], [.17, .046, .02], .0045, .0045, 6); };
const lampGreen = b => { P.brass(b); turned(b, [[.075, 0], [.08, .012], [.03, .025], [.011, .04], [.011, .3]], 14); tube(b, F.curve([[0, .29, 0], [0, .35, .02], [0, .36, .08]], 4), .008, 6); set(b, 0, .33, .1, 0, 0, 0, 1, () => { b.s(0x2f8a5a, .15, 0, M.lamp, 0, .55); F.skin(b, 12, 4, (u, v) => { const a = -u * TAU, r = .045 + .085 * v; return [cos(a) * r * 1.25, .045 - v * v * .07, sin(a) * r * .8]; }, { both: .004, round: 1 }); P.glow(b, 0xffe2b0, 1); ball(b, [0, -.005, 0], [.03, .028, .03], 8, 6); }); };
// the telephone on the wall, for calls to the exchange from inside the exchange
function wallPhone(b, R) {
  P.planed(b, 0x7a4a2c); bev(b, -.13, 0, 0, .13, .5, .02, .008); bev(b, -.11, .1, .02, .11, .42, .13, .01); bev(b, -.12, .09, .02, .12, .115, .2, .006); P.brass(b); for (const s of [1, -1]) put(b, s * .055, .46, .045, 0, () => ball(b, [0, 0, 0], [.036, .036, .022], 12, 6)); ball(b, [0, .455, .05], .01, 6, 4);
  P.iron(b, 0x1d1e20); tube(b, F.curve([[0, .33, .13], [0, .34, .18], [0, .33, .21]], 3), .012, 6); set(b, 0, .33, .215, 0, .1, 0, 1, () => F.skin(b, 14, 3, (u, v) => { const a = u * TAU, r = .014 + .026 * v * v; return [cos(a) * r, sin(a) * r, v * .05]; }, { both: .003, round: 1 }));
  P.brass(b, 0xb8923a); b.cyl([-.11, .3, .08], [-.155, .3, .08], .006, .006, 6); b.s(0x1c1a19, .4); b.cyl([-.16, .345, .08], [-.16, .2, .085], .016, .013, 9); b.cyl([-.16, .2, .085], [-.16, .165, .085], .013, .03, 10); tube(b, F.curve([[-.16, .345, .08], [-.17, .3, .1], [-.15, .05, .1], [-.06, .08, .09]], 5), .004, 5); P.brass(b); b.cyl([.11, .25, .08], [.15, .25, .08], .006, .006, 6); b.bar([.15, .25, .08], [.15, .19, .08], .008); b.cyl([.15, .19, .08], [.18, .19, .08], .009, .009, 7);
}
// something that stands at one of the eight corners
const atCorner = (b, i, r, y, f) => { const a = i * EIGHTH; put(b, sin(a) * r, y, cos(a) * r, a + PI, f); };
export function room(b, R) {
  P.larch(b, 0xa07a52); const w = .16; for (let x = -IN + .1; x < IN - .1; x += w) { const e = min(IN - .1, (IN - .1) * Math.SQRT2 - abs(x + w / 2) - w / 2); P.planed(b, vary(0xa8794c, R, .12)); bev(b, x + .002, DECK, -e, x + w - .002, DECK + .014, e, .003, 'y'); }
  ceiling(b, R);
  BOARDS.forEach((i, n) => atCorner(b, i, IN - .14, DECK + .014, () => switchboard(b, R, 'ABC'[n])));
  put(b, .25, DECK + .014, -1.7, .5, () => chair(b, R)); put(b, 0, DECK + .012, -.2, .2, () => Q.rug(b, 1.35, [0x8f2f26, 0xe9dcc0, 0x2f4f6a, 0xc99a3c], R));
  // on the middle board: the headphones, the book of calls, a mug, a green lamp; on the last one sleeps the cat
  atCorner(b, 4, IN - .14, DECK + .014, () => { put(b, -.86, .8, .5, .5, () => phones(b)); put(b, .5, .788, .5, -.1, () => book(b, R)); Q.mug(b, 1.02, .787, .52, 0x2f5f8a); put(b, -1.12, .787, .16, .3, () => lampGreen(b)); });
  atCorner(b, 5, IN - .14, DECK + .014, () => put(b, -.5, 1.86, .19, .1, () => cat(b, { pose: 1, c: [0x3a3634, 0x24211f, 0xefe6d8] }))); atCorner(b, 3, IN - .14, DECK + .014, () => { P.glaze(b, 0x4a7a5a); turned(b, [[.05, 1.86], [.065, 1.88], [.075, 1.97], [.08, 1.985], [.07, 1.99]], 12, .7, .18); P.soil(b); disc(b, .7, 1.975, .18, .068, 10); Q.leaves(b, Array.from({ length: 16 }, () => [.7 + (R() - .5) * .22, 2.03 + R() * .2, .18 + (R() - .5) * .16]), R, { size: .06 }); });
  // the stove with its kettle, wood beside it
  put(b, 2.3, DECK + .014, 2.0, -PI + .86, () => { P.slate(b, 0x8a8c8e); bev(b, -.5, 0, -.42, .5, .016, .62, .004, 'y'); Q.stove(b, CEIL - .01); }); put(b, 2.95, DECK + .014, 1.12, -1.4, () => { for (let k = 0; k < 9; k++) { const x = -.2 + (k % 4) * .1 + (k > 6 ? .1 : k > 3 ? .05 : 0), y = .05 + floor(k / 4) * .085; P.barked(b, vary(0x9a8570, R, .15)); b.cyl([x, y, -.16], [x + .01, y, .16], .046, .043, 8, 0); P.endgrain(b); for (const s of [1, -1]) { const o = b.v([x, y, s * .161], [0, 0, s]); for (let j = 0; j <= 8; j++) { const a = j / 8 * TAU * s; b.v([x + cos(a) * .045, y + sin(a) * .045, s * .161], [0, 0, s]); if (j) b.I.push(o, o + j, o + j + 1); } } } });
  // the seat in the window that looks to the lakes: a box with doors, cushions, a book somebody reads
  atCorner(b, 2, IN - .14, DECK + .014, () => {
    P.painted(b, 0x3f6a5c); bev(b, -1.34, 0, 0, 1.34, .4, .52, .008, 'y'); for (let i = 0; i < 4; i++) { P.painted(b, 0x4d7a6a); bev(b, -1.28 + i * .65, .05, .52, -.72 + i * .65, .36, .535, .01, 'z'); P.brass(b); ball(b, [-1.0 + i * .65, .28, .55], .015, 7, 5); }
    P.planed(b, 0xb08a5c); bev(b, -1.36, .4, 0, 1.36, .43, .56, .008); for (let i = 0; i < 3; i++) { const x = -.88 + i * .88, c = [0xc8483a, 0xe0b050, 0x4a7a9a][i]; cushion(b, x, .43, .28, .85, .5, .085, vary(c, R, .06), F.blend(c, 0xf0e8d8, .3), 0, 12); }
    set(b, .97, .52, .06, .12, 1.22, 0, 1, () => cushion(b, 0, 0, .19, .44, .36, .13, 0xf0e4c8, 0xd9c9a6, 0, 10)); set(b, .1, .505, .3, .4, .06, 0, .7, () => book(b, R));
  });
  // thick books with all the numbers under the south western window, a plant on top
  atCorner(b, 7, IN - .14, DECK + .014, () => {
    P.planed(b, 0x8a5634); for (const y of [0, .42, .8]) bev(b, -1.3, y, 0, 1.3, y + .03, .28, .005); for (const x of [-1.3, -.44, .42, 1.27]) bev(b, x, .03, 0, x + .03, .8, .27, .004, 'yY');
    for (const y of [.03, .45]) for (const [x0, x1] of [[-1.26, -.46], [-.4, .4], [.46, 1.25]]) { let x = x0; while (x < x1 - .09) { const t = .035 + R() * .05, h = .22 + R() * .1; if (R() < .1) { x += .1; continue; } P.leather(b, vary([0x7a2a22, 0x2f4a6a, 0x3f5a3a, 0xb08a3a, 0x4a3426][R() * 5 | 0], R, .15)); bev(b, x, y, .03, x + t - .003, y + h, .22, .004, 'yz'); if (R() < .6) { P.brass(b); bev(b, x + .004, y + h * .7, .22, x + t - .007, y + h * .76, .2215, .0004, 'z'); } x += t; } }
    put(b, .9, .83, .15, 0, () => { P.glaze(b, 0xb8603a); turned(b, [[.06, 0], [.085, .1], [.09, .115], [.075, .12]], 12); Q.leaves(b, Array.from({ length: 18 }, () => [(R() - .5) * .26, .16 + R() * .22, (R() - .5) * .16]), R, { size: .075 }); });
  });
  // at the posts between the sides: the cuckoo clock, the coat of the operator, the telephone, a hook with keys
  atCorner(b, 5.5, IN + .02, DECK + 1.62, () => put(b, 0, 0, .04, 0, () => cuckoo(b, R, 1.25))); atCorner(b, 6.5, IN + .0, DECK + 1.86, () => { P.brass(b); b.cyl([0, 0, .02], [0, .02, .1], .01, .01, 6); put(b, 0, -.02, .1, 0, () => Q.coat(b, R, 0x3a4a5a)); }); atCorner(b, 7.5, IN + .0, DECK + 1.2, () => wallPhone(b, R));
  atCorner(b, .5, IN + .02, DECK + 1.5, () => { P.planed(b, 0x8a5634); bev(b, -.12, 0, 0, .12, .1, .02, .004); for (let i = 0; i < 3; i++) { P.brass(b); b.cyl([-.07 + i * .07, .05, .02], [-.07 + i * .07, .045, .045], .004, .004, 5); hoop(b, -.07 + i * .07, .02, .045, .016, .003, 10, 4, 0); P.steel(b); b.bar([-.07 + i * .07, .004, .045], [-.07 + i * .07, -.06, .045], .006); b.bar([-.07 + i * .07, -.055, .045], [-.055 + i * .07, -.055, .045], .006, .012); } });
  // the lamp over the rug
  P.brass(b); b.cyl([.0, DECK + CEIL - .2, 0], [0, DECK + 2.52, 0], .008, .008, 6); put(b, 0, DECK + 2.3, 0, 0, () => { P.enamel(b, 0xe9dfc8); F.skin(b, 24, 5, (u, v) => { const a = -u * TAU, r = .05 + .25 * v ** 1.4; return [cos(a) * r, .22 - v * .17, sin(a) * r]; }, { both: .006, round: 1 }); P.glow(b, 0xffe2b0, 1); ball(b, [0, .06, 0], .06, 10, 8); });
}

// ---- the exchange of the mice. The hole in the stone is .32 wide, .3 high and .5 deep; z = 0 is the face of the stone, y = 0 its floor, one looks in from +z
export function mice(b, R) {
  const x = .155, d = -.5, h = .29; for (let i = 0; i < 6; i++) { P.planed(b, vary(0xb08a5c, R, .14)); bev(b, -x + i * .0517, -.004, d, -x + (i + 1) * .0517 - .001, .004, .0, .001, 'y'); }
  P.plaster(b, 0xf0dcb0); b.quad([-x, 0, d + .012], [x, 0, d + .012], [x, h, d + .012], [-x, h, d + .012]); b.quad([-x + .001, 0, -.03], [-x + .001, 0, d], [-x + .001, h, d], [-x + .001, h, -.03]); b.quad([x - .001, 0, d], [x - .001, 0, -.03], [x - .001, h, -.03], [x - .001, h, d]);
  b.s(0xb8624a, .9); for (let i = 0; i < 9; i++) { const u = -x + .02 + i * .034; b.quad([u, .05, d + .0125], [u + .006, .05, d + .0125], [u + .006, h, d + .0125], [u, h, d + .0125]); } P.planed(b, 0x6a4a30); bev(b, -x, 0, d + .01, x, .05, d + .018, .002); bev(b, -x, h - .03, d, x, h, -.02, .002, 'Y');
  // the board is a matchbox. The sockets are holes pricked with a pin, the cords are sewing thread
  put(b, -.03, .004, d + .02, 0, () => {
    b.s(0xc9a878, .9); bev(b, -.085, .06, 0, .085, .17, .034, .002); b.s(0x2f5f9a, .7); bev(b, -.078, .067, .034, .078, .163, .0348, .0003, 'z'); b.s(0xf4ead0, .8); bev(b, -.07, .073, .0348, .07, .142, .0354, .0002, 'z'); b.s(0xf2d8a0, .6); put(b, 0, .147, .0354, 0, () => letters(b, 'LOCAL', 0, 0, 0, .012, { t: .0006, w: .2 }));
    for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) { b.s(0x2a1a10, .9); const u = -.056 + i * .014, v = .082 + k * .015; b.quad([u - .0022, v - .0022, .0357], [u + .0022, v - .0022, .0357], [u + .0022, v + .0022, .0357], [u - .0022, v + .0022, .0357]); }
    P.planed(b, 0xc89a60); bev(b, -.09, .05, 0, .09, .06, .07, .002); for (const s of [1, -1]) { b.s(0xc0392b, .5); b.cyl([s * .075, 0, .055], [s * .075, .05, .055], .009, .009, 10); b.s(0xf0e4c8, .7); for (const y of [.004, .046]) b.cyl([s * .075, y - .004, .055], [s * .075, y + .004, .055], .014, .014, 10); }
    for (let i = 0; i < 4; i++) { const u = -.05 + i * .033, s = -.056 + ((i * 5 + 2) % 9) * .014, v = .082 + (i % 4) * .015; b.s([0xd8342e, 0x2f8a5a, 0xe0a030, 0x3a5aa0][i], .8); tube(b, F.curve([[u, .061, .055], [u, .085, .07], [lerp(u, s, .6), v - .008, .058], [s, v, .037]], 4), .0013, 4, 0); P.steel(b); b.cyl([s, v, .0355], [s, v, .046], .0012, .0012, 5); }
  });
  // the stool is the cup of an acorn, on it sits the mouse with half a nut over each ear
  put(b, -.02, .004, -.24, PI - .75, () => {
    P.barked(b, 0x8a6a48); turned(b, [[.012, .03], [.03, .042], [.036, .056], [.034, .062], [.001, .058]], 12); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; b.cyl([cos(a) * .024, 0, sin(a) * .024], [cos(a) * .012, .036, sin(a) * .012], .0035, .003, 5); }
    b.s(0x9a8f86, .97); ball(b, [0, .086, 0], [.024, .03, .022], 14, 10); ball(b, [0, .112, .004], [.016, .017, .016], 12, 8); ball(b, [0, .131, .012], [.0165, .0155, .019], 14, 10); ball(b, [0, .127, .028], [.008, .007, .011], 9, 6); b.s(0xe8a8a0, .6); ball(b, [0, .1285, .039], .0026, 6, 4);
    for (const s of [1, -1]) { b.s(0x9a8f86, .97); set(b, s * .0135, .1475, .006, s * .5, 0, s * .3, 1, () => plate(b, round(.0105, 12), .003, .001)); b.s(0xe8b8b0, .8); set(b, s * .0137, .1475, .0078, s * .5, 0, s * .3, 1, () => plate(b, round(.0072, 10), .002, .0005)); b.s(0x0c0a0a, .08); ball(b, [s * .0088, .134, .026], .0027, 7, 5); b.s(0x9a8f86, .97); tube(b, [[s * .019, .106, .008], [s * .026, .09, .022], [s * .018, .088, .036]], .0045, 6); ball(b, [s * .012, .066, .02], [.009, .008, .017], 8, 6); b.s(0xe8b8b0, .7); ball(b, [s * .012, .062, .038], [.005, .003, .008], 7, 4); }
    b.s(0xe8b8b0, .8); tube(b, F.curve([[0, .068, -.02], [.012, .05, -.045], [.03, .02, -.05], [.05, .004, -.035]], 5), t => .0032 - t * .002, 5); P.wool(b, 0xc8362a); put(b, 0, .1125, .006, 0, () => hoop(b, 0, 0, 0, .0155, .0042, 16, 6)); b.quad([.008, .112, .021], [.016, .111, .02], [.015, .09, .027], [.008, .09, .028]);
    P.barked(b, 0xb88a58); for (const s of [1, -1]) ball(b, [s * .0165, .131, .008], [.006, .0095, .0095], 9, 6); P.brass(b); tube(b, Array.from({ length: 9 }, (_, i) => { const a = i / 8 * PI; return [cos(a) * .0175, .134 + sin(a) * .0165, .007]; }), .0012, 4, 0); tube(b, [[.0165, .125, .013], [.014, .119, .026], [.006, .118, .036]], .0009, 4, 0); ball(b, [.005, .118, .0365], .0022, 5, 4);
  });
  // a thimble for a lamp, a stamp for a calendar, a crumb of cheese for later, a bed for the night shift
  P.steel(b, 0xc8ccd0); put(b, .03, h - .085, -.3, 0, () => { turned(b, [[.014, 0], [.0125, .022], [.009, .03], [.001, .032]], 12); b.cyl([0, .032, 0], [0, .06, 0], .0008, .0008, 4, 0); P.glow(b, 0xffd890, 1); ball(b, [0, .001, 0], [.009, .011, .009], 8, 6); });
  b.s(0xf2ead8, .8); bev(b, .095, .15, d + .0125, .14, .205, d + .0135, .0002, 'z'); b.s(0xb8482e, .8); bev(b, .1, .165, d + .0135, .135, .2, d + .014, .0002, 'z'); b.s(0xf2ead8, .8); put(b, .1175, .176, d + .014, 0, () => plate(b, heart(.02, 10), .0004, 0));
  b.s(0xe8b83a, .6); put(b, .1, .004, -.32, .4, () => { b.tri([-.018, .02, .012], [.018, .02, .0], [-.018, .02, -.012]); b.quad([-.018, 0, .012], [.018, 0, 0], [.018, .02, 0], [-.018, .02, .012]); b.quad([.018, 0, 0], [-.018, 0, -.012], [-.018, .02, -.012], [.018, .02, 0]); b.quad([-.018, 0, -.012], [-.018, 0, .012], [-.018, .02, .012], [-.018, .02, -.012]); });
  put(b, .105, .004, -.42, 0, () => { b.s(0xc9a878, .9); bev(b, -.035, 0, -.055, .035, .018, .055, .002, 'y'); b.s(0xf4efe4, .95); ball(b, [0, .022, -.038], [.022, .008, .012], 9, 5); P.cloth(b, 0x7aa0c8); F.skin(b, 6, 5, (u, v) => [(u - .5) * .068, .021 + .008 * sin(u * PI) + .002 * sin(v * 9 + u * 5), .054 - v * .072], { round: 1 }); });
  // the door of the mice with its number, a mat, a lantern as big as a berry
  put(b, x + .012, 0, .004, 1.95, () => { P.painted(b, 0x2f6a4a); plate(b, [[0, .004], [0, .205], ...Array.from({ length: 13 }, (_, i) => { const a = (i + 1) / 14 * PI; return [-.075 + cos(a) * .075, .205 + sin(a) * .075]; }), [-.15, .205], [-.15, .004]], .01, .002); P.brass(b); ball(b, [-.13, .12, .012], .006, 7, 5); for (const y of [.05, .21]) b.bar([-.002, y, .006], [-.07, y, .006], .006, .002); b.s(0xf4efe2, .4); put(b, -.075, .17, .0055, 0, () => { plate(b, round(.018, 14), .002, .0005); b.s(0x1d3a6a, .5); put(b, 0, 0, .002, 0, () => letters(b, '0', 0, -.009, 0, .018, { t: .001, w: .2 })); }); });
  P.wool(b, 0xa8763a); bev(b, -.09, .0, .03, .09, .006, .11, .002, 'y'); P.wool(b, 0x6a2f26); bev(b, -.075, .006, .042, .075, .0068, .098, .0003, 'y'); P.iron(b, 0x2c3032); b.bar([-x - .03, .2, .0], [-x - .03, .2, .035], .003); P.glow(b, 0xffd080, 1); ball(b, [-x - .03, .178, .035], [.008, .011, .008], 8, 6); P.brass(b); for (const y of [.166, .191]) b.cyl([-x - .03, y - .002, .035], [-x - .03, y + .002, .035], .009, .009, 8);
}
