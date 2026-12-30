// Valdorne Central, the telephone exchange of the whole country: four legs of riveted iron on stone feet stand round the well on the market square.
// Twenty-seven metres up is the room of the operator with a gallery round it, above it the harp, an iron cage full of white insulators from which all the wires go out over the roofs,
// and on the very top a receiver of gold turns in the wind. A hoist goes up, a long wire goes down to the lake. x is right (east), z is front (south), y = 0 the pavement of the square.
import * as F from './valdorne_fine.js';
import * as P from './valdorne_pens.js';
import * as Q from './valdorne_parts.js';
import { letters, plate, round, set } from './valdorne_goods.js';
import { ball, hoop, tube, turned } from './valdorne_shapes.js';
const { sin, cos, TAU, lerp, vary, bev, beam, block, boards } = F, { put } = Q, { M } = P, { PI, abs, min, max, sqrt, floor } = Math;
const mix = F.mix, EIGHTH = PI / 4, T8 = Math.SQRT2 - 1; // tangent of half an eighth of a turn

// ---- measures
export const FOOT = 6.6, WAIST = 25.2, DECK = 27, OUT = 6.0, IN = 3.95, EAVE = DECK + 3.25, HARP = DECK + 6.0, CAP = DECK + 13.4, TOP = CAP + 8.6;
// how far from the middle the legs stand at a height, and how thick they are there (half)
export const leg = y => 3.5 + 3.5 * (1 - min(1, y / WAIST)) ** 1.9;
const half = y => lerp(.6, .34, min(1, y / WAIST));
const NODES = [2.3, 4.5, 6.7, 8.9, 11.1, 13.2, 15.3, 17.4, 19.4, 21.4, 23.3, 25.2], paint = 0x3d5a55, dark = 0x2c4340; // iron painted the green of old bridges
const iron = (b, R, t = paint) => P.iron(b, R ? vary(t, R, .05) : t, { wear: .35 });
// the eight sides of a figure round the middle: f(i) draws one of them in its own plane, z = 0 is that side, +z looks out
export const sides = (b, r, f, l = [0, 1, 2, 3, 4, 5, 6, 7]) => { for (const i of l) put(b, sin(i * EIGHTH) * r, 0, cos(i * EIGHTH) * r, i * EIGHTH, () => f(i)); };
// a point at one of the eight corners
const corner = (i, r, y) => { const a = (i + .5) * EIGHTH; return [sin(a) * r, y, cos(a) * r]; };

// ---- the iron. fine: 2 every bar, 1 the bars that can be seen from eighty metres, 0 what is left of it far away
export function legs(b, R, fine) {
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const at = (y, i, j) => { const l = leg(y), h = half(y); return [sx * (l + i * h), y, sz * (l + j * h)]; };
    if (!fine) { b.s(paint, .6, .3); for (let k = 0; k < NODES.length - 1; k += 2) { const a = NODES[k], c = NODES[min(k + 2, NODES.length - 1)]; for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) b.bar(at(a, i, j), at(c, i, j), .2); b.bar(at(a, 1, 1), at(c, -1, 1), .12); b.bar(at(a, 1, -1), at(c, 1, 1), .12); } continue; }
    for (let k = 0; k < NODES.length - 1; k++) {
      const a = NODES[k], c = NODES[k + 1];
      for (const [i, j] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { iron(b, R); if (fine > 1) beam(b, at(a, i, j), at(c, i, j), .13, .13, .012, { skip: 'xX' }); else b.bar(at(a, i, j), at(c, i, j), .15); }
      // flat bars from corner to corner on all four faces, and a plate where they meet
      iron(b, R, 0x456560); for (const [p, q] of [[[1, 1], [-1, 1]], [[1, -1], [1, 1]], [[-1, 1], [-1, -1]], [[-1, -1], [1, -1]]]) { b.bar(at(a, ...p), at(c, ...q), .07, .016); b.bar(at(a, ...q), at(c, ...p), .07, .016); if (fine > 1) b.bar(at(a, ...p), at(a, ...q), .09, .03); }
      if (fine > 1) for (const [i, j, n] of [[1, 0, [sx, 0, 0]], [0, 1, [0, 0, sz]]]) { const m = (a + c) / 2, p = at(m, i, j); iron(b, R, dark); block(b, p, i ? [0, 0, .11] : [.11, 0, 0], [0, .11, 0], [n[0] * .014, 0, n[2] * .014], .004); if (k < 4) for (const [u, v] of [[.07, .07], [-.07, .07], [.07, -.07], [-.07, -.07]]) F.bolt(b, [p[0] + n[0] * .014 + (i ? 0 : u), p[1] + v, p[2] + n[2] * .014 + (i ? u : 0)], n, .017); }
    }
  }
}
// what goes from leg to leg: arches with rings in their corners, three girders, crosses between them
export function girders(b, R, fine) {
  for (let s = 0; s < 4; s++) put(b, 0, 0, 0, s * PI / 2, () => {
    const X = leg(6) - half(6) * .2, bow = (a, k) => { const y = 6 + sin(a) * (6.3 + k); return [cos(a) * (X + k * .3), y, leg(y)]; }, n = fine > 1 ? 22 : fine ? 12 : 8;
    for (let i = 0; i < n; i++) {
      const a = i / n * PI, c = (i + 1) / n * PI; iron(b, fine && R);
      for (const k of [0, .62]) b.bar(bow(a, k), bow(c, k), .3, fine > 1 ? .05 : .1);
      if (fine) { iron(b, R, 0x456560); b.bar(bow(a, 0), bow(c, .62), .07, .03); b.bar(bow(a, .62), bow(c, 0), .07, .03); }
    }
    // rings that grow smaller towards the legs
    if (fine) for (const s of [1, -1]) for (const [x, y, r] of [[3.95, 11.75, .72], [2.62, 12.55, .38], [4.6, 10.45, .3]]) { iron(b, R, 0x4d6e66); hoop(b, s * x, y, leg(y), r, fine > 1 ? .035 : .04, fine > 1 ? 24 : 12, 4, 0); if (fine > 1 && r > .5) { P.brass(b, 0xb8923a); hoop(b, s * x, y, leg(y), r * .56, .022, 16, 4, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.bar([s * x + cos(a) * r * .56, y + sin(a) * r * .56, leg(y)], [s * x + cos(a) * r, y + sin(a) * r, leg(y)], .03); } } }
    // a girder: two pairs of bars and a zigzag
    const girder = (y, h, n) => {
      const w = leg(y) - half(y), z = leg(y); iron(b, fine && R); for (const Y of [y, y + h]) if (fine > 1) beam(b, [-w, Y, z], [w, Y, z], .34, .07, .008, { skip: 'xX' }); else b.bar([-w, Y, z], [w, Y, z], .34, .12); if (!fine) { b.bar([-w, y, z], [w, y + h, z], .1); return; }
      for (let i = 0; i < n; i++) { const a = lerp(-w, w, i / n), c = lerp(-w, w, (i + 1) / n); iron(b, R, 0x456560); b.bar([a, y, z], [c, y + h, z], .07, .03); b.bar([a, y + h, z], [c, y, z], .07, .03); if (fine > 1) b.bar([a, y, z], [a, y + h, z], .08, .05); }
    };
    girder(13.0, 1.05, 10); girder(20.1, .8, 9); girder(24.5, .65, 9);
    // crosses with a rose in the middle
    for (const [y0, y1] of [[14.05, 20.1], [20.9, 24.5]]) {
      const w0 = leg(y0) - half(y0), w1 = leg(y1) - half(y1), m = (y0 * w1 + y1 * w0) / (w0 + w1), z = leg(m);
      for (const s of [1, -1]) { iron(b, fine && R); if (fine > 1) for (const e of [-.09, .09]) beam(b, [-s * w0, y0 + e, leg(y0)], [s * w1, y1 + e, leg(y1)], .06, .05, .006, { skip: 'xX' }); else b.bar([-s * w0, y0, leg(y0)], [s * w1, y1, leg(y1)], .16, .1); }
      if (fine > 1) { iron(b, R, dark); plateAt(b, 0, m, z + .05, .42); P.brass(b, 0xc99a3c); set(b, 0, m, z + .075, 0, 0, 0, 1, () => plate(b, Array.from({ length: 16 }, (_, i) => { const a = -i / 16 * TAU, r = i & 1 ? .13 : .3; return [sin(-a) * r, cos(a) * r]; }), .03, .006)); }
    }
  });
}
const plateAt = (b, x, y, z, r) => put(b, x, y, z, 0, () => plate(b, round(r, 20), .03, .006));
// the names: gold on dark blue enamel, on the girders of the front and the back the one, on the sides the other
export function names(b, fine) {
  for (let s = 0; s < 4; s++) put(b, 0, 0, 0, s * PI / 2, () => {
    const z = leg(13.5) + .2, w = 3.55; if (fine) { P.enamel(b, 0x1d3a6a); bev(b, -w, 13.03, z, w, 14.0, z + .05, .012); P.brass(b); for (const y of [13.03, 13.95]) bev(b, -w - .03, y, z + .03, w + .03, y + .05, z + .075, .008); for (const x of [-w - .03, w - .02]) bev(b, x, 13.03, z + .03, x + .05, 14.0, z + .075, .008); } else { b.s(0x1d3a6a, .4); b.box(-w, 13.03, z, w, 14, z + .06, 'b'); }
    P.brass(b, 0xe0b45a); put(b, 0, 13.22, z + .05, 0, () => letters(b, s & 1 ? 'VALDORNE' : 'TELEPHON', 0, 0, 0, .6, { t: .045, most: 6.2, w: .16 }));
  });
}
// two gongs under the floor, as in every telephone, only a little larger; between them hangs the hammer (that one moves: vdHammer)
export const GONG = [1.04, 22.7];
export function gongs(b, fine) {
  P.iron(b, dark); const [X, Y] = GONG; if (fine) for (const z of [-.3, .3]) beam(b, [-3.3, 24.35, z], [3.3, 24.35, z], .1, .16, .01); else b.bar([-3.3, 24.35, 0], [3.3, 24.35, 0], .6, .16);
  for (const s of [1, -1]) {
    P.iron(b, dark); b.cyl([s * X, Y + .3, 0], [s * X, 24.35, 0], .05, .05, 8); P.brass(b, 0xcf9a3c); const n = fine > 1 ? 40 : fine ? 20 : 10;
    turned(b, [[.001, Y + .3], [.46, Y + .18], [.72, Y], [.84, Y - .28], [.9, Y - .42], [.96, Y - .42], [.96, Y - .38], [.92, Y - .36], [.88, Y - .26], [.76, Y + .02], [.5, Y + .24], [.16, Y + .35], [.001, Y + .36]], n, s * X, 0);
    if (fine) { P.iron(b, dark); turned(b, [[.12, Y + .35], [.13, Y + .4], [.07, Y + .46], [.05, Y + .5]], 12, s * X, 0); }
  }
}

// ---- the stone feet: a step one can sit on, a block with drafted edges, a shoe of iron with bolts as thick as an arm. door: this one has a small door on the side of the well
export function foot(b, R, fine, door = 0) {
  if (!fine) { P.masonry(b, 0xbdb4a2, { size: 1.3 }); b.box(-1.5, -.2, -1.5, 1.5, .42, 1.5, 'b'); b.box(-1.15, .42, -1.15, 1.15, 1.9, 1.15, 'b'); b.box(-1.28, 1.9, -1.28, 1.28, 2.06, 1.28); b.s(dark, .6, .3); b.box(-.85, 2.06, -.85, .85, 2.34, .85, 'b'); return; }
  // the step, of twelve stones
  for (const s of [0, 1, 2, 3]) put(b, 0, 0, 0, s * PI / 2, () => { for (const [x0, x1] of [[-1.5, -.52], [-.51, .5], [.51, 1.14]]) { P.granite(b, vary(0xb4afa4, R, .07)); bev(b, x0, -.25, 1.12, x1 - .008, .42 + (R() - .5) * .008, 1.5, .022, 'yz'); } });
  P.granite(b, 0xa8a398); b.box(-1.14, .1, -1.14, 1.14, .4, 1.14, 'b');
  // the block: four courses, the corner stones a little proud
  const H = [.42, .8, 1.17, 1.54, 1.9];
  for (const s of [0, 1, 2, 3]) put(b, 0, 0, 0, s * PI / 2, () => {
    for (let k = 0; k < 4; k++) {
      const c = k & 1 ? .34 : .5, l = [[-1.16, -1.16 + c, 1.165], [1.16 - c, 1.16, 1.165]], m = k & 1 ? [-.82, -.1, .82] : [-.66, .16, .66]; for (let i = 0; i < 2; i++) l.push([m[i], m[i + 1], 1.12]);
      for (const [x0, x1, z] of l) {
        if (door && s === door - 1 && k === 0 && x0 < .16 && x1 > -.16) { P.masonry(b, 0xc4baa6); for (const [u, v] of [[x0, -.16], [.16, x1]]) if (v - u > .03) bev(b, u + .004, H[k] + .004, .6, v - .004, H[k + 1] - .004, z, .014, 'z'); bev(b, max(x0, -.16), H[k] + .3, .6, min(x1, .16), H[k + 1] - .004, z, .01, 'z'); continue; }
        P.masonry(b, vary(z > 1.15 ? 0xd2c8b4 : 0xc0b6a2, R, .06)); bev(b, x0 + .004, H[k] + .004, .6, x1 - .004, H[k + 1] - .004, z, .018, 'z');
      }
    }
    P.granite(b, vary(0xc2bbac, R, .05)); bev(b, -1.29, 1.9, 1.0, 0, 2.05, 1.29, .03, 'z'); P.granite(b, vary(0xc2bbac, R, .05)); bev(b, .004, 1.9, 1.0, 1.0, 2.05, 1.29, .03, 'z');
  });
  P.granite(b, 0xb5ae9f); b.quad([-1.2, 2.05, 1.2], [1.2, 2.05, 1.2], [.92, 2.18, .92], [-.92, 2.18, .92]); b.quad([1.2, 2.05, 1.2], [1.2, 2.05, -1.2], [.92, 2.18, -.92], [.92, 2.18, .92]); b.quad([1.2, 2.05, -1.2], [-1.2, 2.05, -1.2], [-.92, 2.18, -.92], [.92, 2.18, -.92]); b.quad([-1.2, 2.05, -1.2], [-1.2, 2.05, 1.2], [-.92, 2.18, .92], [-.92, 2.18, -.92]); b.box(-.92, 2.1, -.92, .92, 2.18, .92, 'b');
}
// the shoe on it: where the leg stands is a little nearer to the middle than the stone
export function shoe(b, R, sx, sz) {
  const o = [sx * (leg(2.3) - FOOT), 0, sz * (leg(2.3) - FOOT)]; put(b, o[0], 0, o[2], 0, () => {
    iron(b, R, dark); bev(b, -.86, 2.17, -.86, .86, 2.25, .86, .012, 'y'); for (const s of [0, 1, 2, 3]) put(b, 0, 0, 0, s * PI / 2, () => {
      iron(b, R); for (const x of [-.6, .6]) { b.quad([x - .02, 2.25, .62], [x - .02, 2.25, .84], [x - .02, 2.34, .84], [x - .02, 2.75, .62]); b.quad([x + .02, 2.25, .84], [x + .02, 2.25, .62], [x + .02, 2.75, .62], [x + .02, 2.34, .84]); b.quad([x - .02, 2.34, .84], [x + .02, 2.34, .84], [x + .02, 2.75, .62], [x - .02, 2.75, .62]); }
      for (const x of [-.3, .3]) { P.steel(b, 0x8f9693); b.cyl([x, 2.2, .74], [x, 2.42, .74], .032, .032, 9); iron(b, R, 0x55706a); turned(b, [[.07, 2.25], [.075, 2.255], [.075, 2.31], [.06, 2.32], [.03, 2.32]], 6, x, .74); }
    });
  });
}

// ---- the gallery: eight arms carry a floor of larch, a railing with rings, bulbs under its edge. gaps: at the back (4) the wire to the lake leaves, at the left (6) the hoist stops
export const wide = r => r * T8; // half the width of a side
export function arms(b, R, fine) {
  for (let i = 0; i < 8; i++) {
    const c = corner(i, 1, 0), sq = 3.55 / max(abs(c[0]), abs(c[2])), A = [c[0] * sq, 24.6, c[2] * sq], A2 = [c[0] * sq, 26.55, c[2] * sq], B = corner(i, OUT / cos(PI / 8) - .12, 26.62); iron(b, fine && R);
    if (!fine) { b.bar(A, B, .16); continue; } if (fine > 1) beam(b, A2, B, .12, .16, .01); else b.bar(A2, B, .14);
    const n = fine > 1 ? 9 : 4, p = t => [lerp(A[0], B[0] * .96, t), lerp(24.6, 26.5, t * .35 + .65 * (1 - sqrt(max(0, 1 - t * t)))), lerp(A[2], B[2] * .96, t)]; for (let k = 0; k < n; k++) b.bar(p(k / n), p((k + 1) / n), .1, .07);
    if (fine > 1) { const q = mix(A2, B, .3), r = .42; iron(b, R, 0x4d6e66); const w = (i + .5) * EIGHTH; hoop(b, q[0], 26.02, q[2], r, .03, 22, 6, w - PI / 2); hoop(b, mix(A2, B, .58)[0], 26.2, mix(A2, B, .58)[2], .2, .025, 16, 5, w - PI / 2); }
  }
}
export function floor8(b, R, fine) {
  if (!fine) { b.s(0x9a8464, .9); sides(b, 0, () => { b.quad([-wide(OUT), DECK, OUT], [wide(OUT), DECK, OUT], [.01, DECK, 0], [-.01, DECK, 0]); b.quad([wide(OUT), DECK - .34, OUT], [-wide(OUT), DECK - .34, OUT], [-.01, DECK - .34, 0], [.01, DECK - .34, 0]); b.quad([-wide(OUT), DECK - .34, OUT], [wide(OUT), DECK - .34, OUT], [wide(OUT), DECK, OUT], [-wide(OUT), DECK, OUT]); }); return; }
  const w = fine > 1 ? .19 : .4; for (let x = -OUT + .02; x < OUT - .03; x += w) { const m = x + w / 2, e = min(OUT - .03, OUT * Math.SQRT2 - abs(m) - w / 2); let z = -e; while (z < e - .05) { const l = fine > 1 ? min(e, z + 2.2 + R() * 1.8) : e; P.larch(b, vary(0xa58c68, R, .13)); if (fine > 1) bev(b, x + .003, DECK - .045, z, x + w - .003, DECK + (R() - .5) * .004, l - .004, .006); else b.box(x, DECK - .045, z, x + w, DECK, l); z = l; } }
  iron(b, R, dark); for (const x of [-4.6, -3, -1.5, 0, 1.5, 3, 4.6]) { const e = min(OUT - .1, OUT * Math.SQRT2 - abs(x) - .1); b.bar([x, DECK - .12, -e], [x, DECK - .12, e], .08, .15); }
  sides(b, OUT, () => { const W = wide(OUT); iron(b, R); bev(b, -W, DECK - .36, -.05, W, DECK - .05, 0, .008); P.larch(b, vary(0x9a7f5a, R, .08)); bev(b, -W - .02, DECK - .06, -.12, W + .02, DECK + .012, .035, .01); });
}
const GAP = { 4: .62, 6: .68 };
export function railing(b, R, fine) {
  sides(b, OUT - .08, i => {
    const W = wide(OUT - .08), g = GAP[i], y = DECK, parts = g ? [[-W, -g], [g, W]] : [[-W, W]];
    for (const [x0, x1] of parts) {
      const l = x1 - x0, n = Math.round(l / .15); iron(b, R); for (const x of [x0, x1]) if (fine > 1) { bev(b, x - .03, y, -.03, x + .03, y + 1.1, .03, .006); P.brass(b); ball(b, [x, y + 1.15, 0], .045, 10, 7); iron(b, R); } else b.bar([x, y, 0], [x, y + 1.12, 0], .06);
      for (const Y of [.1, .84]) b.bar([x0, y + Y, 0], [x1, y + Y, 0], .03, .035); if (fine > 1) { P.planed(b, 0x9a6a3c); beam(b, [x0, y + 1.05, 0], [x1, y + 1.05, 0], .085, .05, .012); } else { b.s(0x8a5f38, .6); b.bar([x0, y + 1.05, 0], [x1, y + 1.05, 0], .085, .05); }
      iron(b, R); for (let k = 1; k < n; k++) { const x = lerp(x0, x1, k / n); if (fine > 1 || k % 2) b.bar([x, y + .1, 0], [x, y + .84, 0], fine > 1 ? .016 : .03); }
      if (fine > 1) for (let k = 0; k < n; k += 2) hoop(b, lerp(x0, x1, (k + .5) / n), y + .94, 0, .075, .01, 10, 4, 0);
    }
  });
}
// bulbs along the edge, and flowers outside on the railing
export function bulbs(b, fine) { sides(b, OUT + .03, () => { for (let k = 0; k < 5; k++) { const x = lerp(-wide(OUT), wide(OUT), (k + .5) / 5), y = DECK - .46; if (fine) { P.brass(b); b.cyl([x, y + .12, 0], [x, y + .05, 0], .03, .034, 8); P.glow(b, 0xffd9a0, 1); ball(b, [x, y, 0], .062, 7, 5); } else { P.glow(b, 0xffd9a0, 1); b.box(x - .07, y - .07, -.07, x + .07, y + .07, .07); } } }); }
export const flowers = (b, R) => sides(b, OUT, i => { for (const x of [-1.22, 1.22]) put(b, x, DECK + .9, 0, 0, () => Q.flowerbox(b, 1.5, R, i % 4 === 1 ? 0xe88aa8 : i % 4 === 3 ? 0xf2ece0 : 0xd8342e)); }, [0, 1, 2, 3, 5, 7]);

// ---- the room of the operator from outside: posts, boards in dark red, windows on all sides, a frieze, and a roof of shingles like a hat
export const BOARDS = [3, 4, 5]; // the sides where the switchboards stand: their windows sit high
export function cabin(b, R, fine) {
  const w = wide(IN), y = DECK, H = EAVE - DECK;
  sides(b, IN, i => {
    const high = BOARDS.includes(i), y0 = high ? 1.98 : .92, y1 = 2.72, W = w - .14, col = 0x8f2f26;
    if (!fine) { b.s(col, .8); b.box(-w, y, -.1, w, y + H, 0, 'bk'); P.painted(b, 0xf0e8d8); b.box(-w, y + y1, 0, w, y + H, .04, 'bk'); b.s(0xffcf8f, .1, 0, M.window, 0, 1); if (i) b.quad([-W, y + y0, .02], [W, y + y0, .02], [W, y + y1, .02], [-W, y + y1, .02]); else { for (const s of [1, -1]) { const a = s > 0 ? .62 : -W, c = s > 0 ? W : -.62; b.quad([a, y + y0, .02], [c, y + y0, .02], [c, y + y1, .02], [a, y + y1, .02]); } b.s(0x3a2a20, .8); b.quad([-.5, y, .02], [.5, y, .02], [.5, y + 2.15, .02], [-.5, y + 2.15, .02]); } return; }
    const wall = (x0, x1, a, c) => { if (x1 - x0 < .02) return; if (fine > 1) { b.s(0x4a1c17, .9); b.box(x0, y + a, -.095, x1, y + c, -.028, ''); boards(b, [x1, y + a, 0], [0, c - a, 0], [x0 - x1, 0, 0], .15, .03, R, { pen: () => P.painted(b, vary(col, R, .07)), ends: .003, wob: .002 }); boards(b, [x0, y + a, -.13], [0, c - a, 0], [x1 - x0, 0, 0], .17, .03, R, { pen: () => P.planed(b, vary(0xb98f60, R, .08), { room: .5 }), ends: .003, wob: .002 }); } else { P.painted(b, col); b.box(x0, y + a, -.13, x1, y + c, 0, ''); } };
    // openings: [from, to, sill, head]
    const l = i ? [[-W, W, y0, y1]] : [[-W, -.72, y0, y1], [-.52, .52, 0, 2.16], [.72, W, y0, y1]]; let x = -w; for (const [a, c, s, h] of l) { wall(x, a, 0, H); wall(a, c, 0, s); wall(a, c, h, H); x = c; } wall(x, w, 0, H);
    for (const [a, c, s, h] of l) {
      const m = (a + c) / 2, W = c - a; if (s) put(b, m, y + s, 0, 0, () => frame(b, R, W, h - s, high ? [3, 0] : W > 2 ? [3, 1] : [0, 1], fine)); else { P.painted(b, 0xf0e8d8); for (const q of [1, -1]) bev(b, m + q * (W / 2 + .05) - .05, y, -.16, m + q * (W / 2 + .05) + .05, y + h + .1, .06, .01); bev(b, a, y + h, -.16, c, y + h + .1, .06, .01); }
    }
    // the frieze: a band with a row of hearts and dots, a moulding below and above
    P.painted(b, 0xf0e8d8); bev(b, -w, y + 2.84, 0, w, y + 3.2, .03, .006); bev(b, -w - .02, y + 2.8, 0, w + .02, y + 2.86, .06, .012); bev(b, -w - .02, y + .02, 0, w + .02, y + .14, .05, .012); if (fine > 1) for (let k = 0; k < 7; k++) { const u = lerp(-w + .22, w - .22, k / 6); b.s(k & 1 ? 0x2f6a55 : 0xb8322a, .7); put(b, u, y + 3.02, .03, 0, () => plate(b, k & 1 ? round(.045, 12) : HEART, .008, .002)); }
  });
  for (let i = 0; i < 8; i++) { const p = corner(i, IN / cos(PI / 8) + .02, 0); put(b, p[0], 0, p[2], (i + .5) * EIGHTH, () => { P.painted(b, 0xf0e8d8); if (fine > 1) { bev(b, -.11, y, -.13, .11, y + H, .08, .02); P.brass(b, 0xc99a3c); for (const Y of [.3, 1.9, 2.6]) bev(b, -.12, y + Y, -.02, .12, y + Y + .05, .09, .006); } else b.box(-.11, y, -.13, .11, y + H, .08, 'b'); }); }
}
const HEART = Array.from({ length: 18 }, (_, i) => { const t = -(i + .5) / 18 * TAU, q = sin(t), k = .0052; return [16 * q * q * q * k, (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) * k]; });
// a window without glass in it, the sashes open to the outside: frame, bars, a sill of zinc
function frame(b, R, w, h, [n, m], fine) {
  const X = w / 2; P.painted(b, 0xf0e8d8); for (const s of [1, -1]) bev(b, s * (X + .0) - .035, -.02, -.15, s * X + .035, h + .02, .05, .008); bev(b, -X, h - .03, -.15, X, h + .05, .05, .008); bev(b, -X, -.05, -.15, X, .03, .05, .008); b.s(0x8d9493, .58, .3); bev(b, -X - .06, -.075, .02, X + .06, -.045, .13, .006);
  P.painted(b, 0xf0e8d8); for (let i = 1; i <= n; i++) { const x = -X + w * i / (n + 1); bev(b, x - .022, 0, -.1, x + .022, h, -.05, .006, 'yY'); } for (let i = 1; i <= m; i++) { const y = h * (m === 1 ? .7 : i / (m + 1)); bev(b, -X, y - .018, -.095, X, y + .018, -.055, .005, 'xX'); }
}
// for whoever stands further away: windows with light behind them
export const panes = b => sides(b, IN - .06, i => { const high = BOARDS.includes(i), y0 = DECK + (high ? 1.98 : .92), y1 = DECK + 2.72, W = wide(IN) - .14; b.s(0xffcf8f, .1, 0, M.window, 0, 1); for (const [a, c] of i ? [[-W, W]] : [[-W, -.72], [.72, W]]) b.quad([a, y0, 0], [c, y0, 0], [c, y1, 0], [a, y1, 0]); if (!i) { P.glow(b, 0xffc98a, .5); b.quad([-.5, DECK, -.3], [.5, DECK, -.3], [.5, DECK + 2.15, -.3], [-.5, DECK + 2.15, -.3]); } });
// the roof: rows of shingles from the eaves up to the harp, a gutter, a small dormer in front with a clock that is a dial with ten holes
export function hat(b, R, fine) {
  const r0 = 4.95, r1 = 2.72, y0 = EAVE - .12, y1 = HARP - .1, w0 = wide(r0), w1 = wide(r1), rows = fine > 1 ? 12 : 6;
  sides(b, 0, () => {
    const p = (t, u, up = 0) => { const e = max(0, t) ** .8, r = lerp(r0, r1, e), W = lerp(w0, w1, e); return [u * W, lerp(y0, y1, t) + up, r + up * .6]; };
    if (!fine) { P.shake(b, 0x8a7f70); for (let k = 0; k < 3; k++) b.quad(p(k / 3, -1), p(k / 3, 1), p((k + 1) / 3, 1), p((k + 1) / 3, -1)); b.s(0x6a5a48, .9); b.quad([w0, y0, r0], [-w0, y0, r0], [-w1, y0 + .1, IN], [w1, y0 + .1, IN]); return; }
    for (let k = 0; k < rows; k++) {
      const t = k / rows, e = min(1, (k + 1.45) / rows), W = lerp(w0, w1, t ** .8), n = Math.round(2 * W / (fine > 1 ? .24 : .5));
      for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n + .004, c = -1 + 2 * (i + 1) / n - .004, h = .025 + R() * .02, d = (R() - .5) * .012, A = p(t + d, a, h + .02), B = p(t + d, c, h + .02), C = p(e, c, .008), D = p(e, a, .008); P.shake(b, vary(0x93887a, R, .16)); b.quad(A, B, C, D); b.quad([A[0], A[1] - .035, A[2] - .01], [B[0], B[1] - .035, B[2] - .01], B, A); if (fine > 1) { b.quad(B, [B[0], B[1] - .035, B[2] - .01], [C[0], C[1] - .02, C[2]], C); b.quad([A[0], A[1] - .035, A[2] - .01], A, D, [D[0], D[1] - .02, D[2]]); } }
    }
    // hips, soffit, gutter
    P.larch(b, 0x7a6a56); b.quad([w0 - .02, y0 - .02, r0 - .02], [-w0 + .02, y0 - .02, r0 - .02], [-wide(IN), y0 + .06, IN], [wide(IN), y0 + .06, IN]); P.patina(b, 0xb0c4b4); const g = [w0 + .03, y0 - .02, r0 + .06]; tube(b, [[-g[0], g[1], g[2]], [g[0], g[1], g[2]]], .055, 8, 0);
    if (fine > 1) for (let k = -2; k <= 2; k++) { P.planed(b, 0x8f2f26); beam(b, [k * .8, y0 - .07, IN + .02], [k * .8 * 1.1, y0 - .07, r0 - .06], .07, .09, .01); }
  });
  for (let i = 0; i < 8; i++) { P.patina(b, 0xb0c4b4); const n = 4, q = t => corner(i, lerp(r0, r1, t ** .8) / cos(PI / 8) + .03, lerp(y0, y1, t) + .05); for (let k = 0; k < n; k++) b.cyl(q(k / n), q((k + 1) / n), .05, .05, fine > 1 ? 7 : 4, 0); }
}
// the dial over the door: ten holes with a number behind each, and the little hook that stops the finger
export function dial(b, R, fine) {
  put(b, 0, EAVE + .98, 4.42, 0, () => set(b, 0, 0, 0, 0, .12, 0, 1, () => {
    P.painted(b, 0xf0e8d8); if (fine) { for (const s of [1, -1]) beam(b, [s * .86, -.62, -.5], [s * .86, .5, -.5], .1, .1, .012); for (const s of [1, -1]) beam(b, [s * 1.02, .38, -.3], [0, 1.12, -.3], 1.1, .06, .01, { up: [0, 1, 0] }); } P.dark(b); put(b, 0, .02, -.16, 0, () => plate(b, round(.8, 36), .12, .012)); P.brass(b); hoop(b, 0, .02, -.02, .78, .03, 40, 7, 0);
    b.s(0xf4efe2, .35); put(b, 0, .02, -.04, 0, () => plate(b, round(.74, 32), .02, .003)); if (!fine) return;
    P.enamel(b, 0x16181a); const a = i => 1.05 - i * .52, H = Array.from({ length: 10 }, (_, i) => [sin(a(i)) * .52, cos(a(i)) * .52]); put(b, 0, .02, -.015, 0, () => plate(b, round(.68, 40), .03, .004, H.map(([x, y]) => round(.105, 16, x, y).reverse())));
    b.s(0x1a1c1e, .5); H.forEach(([x, y], i) => letters(b, String((i + 1) % 10), x, y - .04 + .02, -.017, .09, { w: .16 })); P.brass(b, 0xd9ab4c); put(b, 0, .02, .02, 0, () => plate(b, round(.24, 24), .02, .004)); P.enamel(b, 0xb8322a); put(b, 0, .02, .04, 0, () => plate(b, HEART.map(([x, y]) => [x * 1.4, y * 1.4]), .012, .003)); P.steel(b); tube(b, [[.66, -.4, .03], [.6, -.36, .05], [.5, -.3, .055]], .022, 7);
  }));
}

// ---- the harp: eight posts, six rings with arms, on every arm insulators
export const RINGS = [0, 1, 2, 3, 4, 5].map(k => HARP + .75 + k * 1.05), harpR = y => lerp(2.75, 3.35, (y - HARP) / (CAP - HARP));
export const PEGS = 6;
export function harp(b, R, fine) {
  for (let i = 0; i < 8; i++) { iron(b, fine && R); const a = corner(i, harpR(HARP) / cos(PI / 8), HARP - .3), c = corner(i, harpR(CAP) / cos(PI / 8), CAP + .1); if (fine > 1) beam(b, a, c, .14, .14, .012, { skip: 'xX' }); else b.bar(a, c, .15); }
  RINGS.forEach((y, k) => sides(b, harpR(y), i => {
    const w = wide(harpR(y)); iron(b, fine && R); if (fine > 1) { beam(b, [-w - .1, y, .2], [w + .1, y, .2], .07, .09, .008); for (const s of [1, -1]) b.bar([s * w * .8, y - .02, .2], [s * w * .8, y - .02, -.02], .05); } else b.bar([-w - .1, y, .2], [w + .1, y, .2], .08, .1); b.bar([-w, y, 0], [w, y, 0], .06);
    for (let n = 0; n < PEGS; n++) { const x = lerp(-w + .08, w - .08, n / (PEGS - 1)), green = (n + k + i) % 7 === 3, c = (n * 3 + k) % 11 === 5 ? 0x9a5a34 : 0xf2efe6; if (green) P.glow(b, 0x5fae88, .55); else P.glaze(b, c); if (!fine && green) b.box(x - .08, y + .04, .12, x + .08, y + .26, .28, 'b'); if (fine > 1) turned(b, [[.03, y + .05], [.066, y + .08], [.046, y + .125], [.054, y + .17], [.026, y + .21], [.001, y + .245]], 7, x, .2); else if (fine) b.box(x - .055, y + .05, .145, x + .055, y + .24, .255, 'b'); }
    if (!fine) { b.s(0xe9e6dc, .3); b.box(-w, y + .06, .16, w, y + .2, .24, 'b'); }
    if (fine && k < 5) { iron(b, R, 0x4d6e66); const v = wide(harpR(y + 1.05)); b.bar([-w, y, 0], [v, y + 1.05, 0], .028); b.bar([w, y, 0], [-v, y + 1.05, 0], .028); }
  }));
  // a lid of copper over the roof, the pole in the middle with all the cables that go down into the room
  P.patina(b, 0xc4d2c2); turned(b, [[2.98, HARP - .2], [3.0, HARP - .06], [2.86, HARP - .02], [.001, HARP + .06]], fine > 1 ? 24 : 8);
  iron(b, fine && R, dark); b.cyl([0, HARP - .4, 0], [0, CAP + .4, 0], .16, .14, fine > 1 ? 14 : 6); if (fine > 1) for (let i = 0; i < 18; i++) { b.s([0xb8322a, 0xe9dcc0, 0x2f5f8a, 0xd99a2c, 0x3f7a5a, 0x2a2622][i % 6], .7); const e = i / 18 * TAU; tube(b, Array.from({ length: 9 }, (_, k) => { const t = k / 8, r = .2 + .05 * sin(t * 9 + i); return [cos(e + t * 1.6) * r, lerp(HARP - .3, CAP - .4 - (i % 5) * 1.1, t), sin(e + t * 1.6) * r]; }), .024, 5, 0); }
}
// the cap of copper with ribs and eight round windows, a ball, the rod of the receiver
export function cap(b, R, fine) {
  const n = fine > 1 ? 40 : fine ? 24 : 12, y = CAP, pr = [[3.5, y - .06], [3.72, y], [3.74, y + .12], [3.5, y + .22], [3.3, y + .3], [3.02, y + .9], [2.5, y + 1.7], [2.02, y + 2.5], [1.72, y + 3.2], [1.6, y + 3.75], [1.68, y + 3.86], [1.68, y + 3.98], [1.2, y + 4.14], [.78, y + 4.6], [.46, y + 5.3], [.24, y + 6.0], [.14, y + 6.5]];
  P.patina(b, 0xffffff, { size: 1.4 }); turned(b, pr, n); iron(b, fine && R, dark); turned(b, [[.001, y - .05], [3.5, y - .06]], n); if (fine) for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * TAU; P.patina(b, 0xc8d8c8); tube(b, pr.slice(4, 10).map(([r, h]) => [sin(a) * (r + .015), h, cos(a) * (r + .015)]), fine > 1 ? .035 : .045, fine > 1 ? 6 : 4, 0); }
  P.brass(b, 0xe0b45a); ball(b, [0, y + 6.65, 0], .26, fine > 1 ? 20 : 8, fine > 1 ? 14 : 5); b.cyl([0, y + 6.8, 0], [0, TOP - .1, 0], .06, .045, fine ? 10 : 5);
  // round windows in the ribs' fields
  for (let i = 0; i < 8; i++) { const a = i * EIGHTH; put(b, sin(a) * 2.62, y + 1.42, cos(a) * 2.62, a, () => set(b, 0, 0, .1, 0, .5, 0, 1, () => { P.brass(b, 0xd9ab4c); if (fine) hoop(b, 0, 0, .06, .3, .05, fine > 1 ? 22 : 12, 6, 0); P.glow(b, 0xffd08a, .9); const o = b.v([0, 0, .05], [0, 0, 1]); for (let k = 0; k <= 12; k++) { const e = k / 12 * TAU; b.v([cos(e) * .28, sin(e) * .28, .05], [0, 0, 1]); if (k) b.I.push(o, o + k, o + k + 1); } })); }
}
