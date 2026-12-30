// The things around the pond of Little Meridian, each drawn by one function into a prefab builder b, in metres from its own middle on the ground: the rim one sits on, model towers, the gate that is a small bridge,
// a ticket booth, the machine that makes night, ducks, the garden railway. f takes what only shows close by.
import { sin, cos, atan2 } from '../../core/exact.js';
import { TAU, slab, post, beam, surf, turn, tube, hang, ball, mix, write, ladder, boards } from './craft.js';
import { roof, chimney } from './house.js';
import { sign } from './meridian_fair.js';
import { cat } from './valdorne_animals.js';
import * as pen from './pens.js';
import { RED, CREAM, GREEN } from './pens.js';
const { PI, sqrt, max, min, abs, round, floor } = Math;

// a roof with four sides, each of them bent like a hat: pr: [half its width, height] from below
const hat = (b, pr) => { const was = b.t, [x, y, z, c, q] = was ?? [0, 0, 0, 1, 0], a = atan2(q, c), n = pr.length - 1, at = v => { const i = min(n - 1, floor(v * n)), t = v * n - i; return mix(pr[i], pr[i + 1], t); }; for (let k = 0; k < 4; k++) { b.at(x, y, z, a + k * PI / 2); surf(b, (u, v) => { const [w, h] = at(v); return [(u - .5) * 2 * w, h, w]; }, 1, n); } b.t = was; };

// ---- the rim of the pond: one stone of it, 1.5 m along x, the water is on the side of -z. In the water a step to climb out on, on top a clamp of lead to the next stone
export const STONE = 1.52;
export function coping(b) {
  const w = STONE / 2 - .006;
  pen.dressed(b, 0xc4bba8, { wear: .6, size: 1.4 }); slab(b, -w, -.5, -.05, w, .25, .4, .02, 'b'); slab(b, -w, .25, -.1, w, .325, .46, .032);
  pen.dressed(b, 0x8f8b7c, { wear: .9, moss: .7, size: 1.4 }); slab(b, -w, -.6, -.55, w, .03, -.05, .03, 'bk');
  pen.zinc(b, 0x7d7f80); slab(b, w - .06, .32, .12, w + .072, .3295, .165, .002, 'b'); slab(b, w - .06, .32, .195, w + .072, .3295, .24, .002, 'b');
}
coping.far = b => { pen.concrete(b, 0xb5ad9c); b.box(-STONE / 2, -.4, -.1, STONE / 2, .325, .46, 'b'); };
coping.near = 55; coping.max = 520;

// ---- a skyscraper for the living room. T: its tiers from below, [half its width, half its depth, foot, top]; p: how far apart the windows are, s: how high a storey is.
// skin: the pen of its stone; on: how many rooms have light (0 to 1). f gets the ledges between the storeys
export function tower(b, f, T, { p = .17, s = .14, skin = pen.plaster, tint = 0xd9cdb4, on = 1, spire = 1, ledge = .02 } = {}) {
  let k = 5; const R = () => (k = k * 16807 % 2147483647) / 2147483647;
  T.forEach(([w, d, y0, y1], i) => {
    const e = .016; pen.plain(b, 0x1a1d20, .5); b.box(-w + e, y0, -d + e, w - e, y1, d - e, 'bt');
    for (const [half, deep, ry] of [[w, d, 0], [d, w, PI / 2], [w, d, PI], [d, w, -PI / 2]]) {
      const turned = (g, fn) => { const t = g.t; if (!t) { g.at(0, 0, 0, ry); fn(); g.t = null; return; } const [x, y, z, c, q] = t, a = atan2(q, c); g.at(x, y, z, a + ry); fn(); g.t = t; };
      const n = max(1, round(half * 2 / p)), q = half * 2 / n, z = deep;
      turned(b, () => {
        // warm rooms, some of them dark: one long pane for every row of windows, broken where somebody sleeps
        for (let c = 0; c < n; c++) { const x = -half + (c + .5) * q; let a = y0 + .02; while (a < y1 - .05) { const l = min(y1 - .02 - a, s * (2 + floor(R() * 7))); pen.pane(b, R() < .5 ? 0xffd9a0 : 0xffe9c6, R() < on * .8 ? 1 : 0); b.quad([x - q * .32, a, z - e + .001], [x + q * .32, a, z - e + .001], [x + q * .32, a + l, z - e + .001], [x - q * .32, a + l, z - e + .001]); a += l; } }
        skin(b, tint); for (let c = 0; c <= n; c++) { const x = -half + c * q, wide = c === 0 || c === n ? .055 : .026; slab(b, max(-half, x - wide), y0, z - e, min(half, x + wide), y1, z + (c % 2 ? .006 : .014), .004, 'kb'); }
        slab(b, -half - .012, y1 - .045, z - e, half + .012, y1 + .02, z + .026, .008, 'k'); if (!i) slab(b, -half - .012, y0, z - e, half + .012, y0 + .16, z + .022, .008, 'kb');
      });
      turned(f, () => { skin(f, tint); for (let y = y0 + (i ? s : .22); y < y1 - .08; y += s) slab(f, -half + .02, y, z - e, half - .02, y + s * .34, z + .003, .003, 'klr'); });
    }
    skin(b, tint); slab(b, -w - .01, y1, -d - .01, w + .01, y1 + ledge, d + .01, .006, 'b');
    // what stands on roofs: a tank, a hut for the lift
    const up = T[i + 1]; if (!up || w - up[0] > .12) { const x = w - .09, z = d - .09; pen.timber(f, 0x8a6f55); f.cyl([x, y1 + .05, z], [x, y1 + .13, z], .034, .034, 9, 1); f.cyl([x, y1 + .13, z], [x, y1 + .165, z], .038, .002, 9, 1); pen.iron(f); for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) f.bar([x + i * .022, y1, z + j * .022], [x + i * .022, y1 + .05, z + j * .022], .005); pen.zinc(f); slab(f, -w + .05, y1, -d + .05, -w + .15, y1 + .06, -d + .13, .006, 'b'); }
  });
  const [w, d, , y] = T[T.length - 1]; if (!spire) return;
  pen.copper(b, 0x7fa394); hat(b, [[w * .86, y], [w * .8, y + w * .5], [w * .56, y + w * 1.3], [w * .24, y + w * 2.4], [w * .08, y + w * 3.6], [.003, y + w * 5.2]]); void d;
  pen.lit(b, 0xff6a50); ball(b, 0, y + w * 5.2, 0, .018, 6);
}
// what the city it is a picture of is known for: three setbacks, the last one slender
export const SPIRE = h => [[.115, .1, 0, .32], [.088, .078, .32, .58], [.062, .056, .58, .8], [.036, .034, .8, .92]].map(([w, d, a, c]) => [w * h, d * h, a * h, c * h]);

// ---- the gate: a bridge like the ones over there, on two towers, with the name on its deck. It crosses the way along x
export const GATE = { x: 4.7, h: 6.5, y: 3.75, top: 5.0 };
export function gate(b, f) {
  const { x: X, h, y, top } = GATE, T = SPIRE(h).slice(0, 3), foot = 8.9;
  for (const e of [-1, 1]) {
    b.at(e * X, .5, 0); f.at(e * X, .5, 0); tower(b, f, T, { p: .2, s: .15, spire: 1 }); b.t = f.t = null;
    pen.dressed(b, 0xb3a996); slab(b, e * X - .98, -.4, -.88, e * X + .98, .34, .88, .05, 'b'); slab(b, e * X - .86, .34, -.77, e * X + .86, .52, .77, .04, 'b');
    // where the ropes are held in the ground
    pen.dressed(b, 0xa9a08e); slab(b, e * foot - .55, -.5, -.95, e * foot + .55, .62, .95, .06, 'b'); pen.iron(f); for (const z of [-.62, .62]) { f.at(e * (foot - .1), .62, z); turn(f, [[.13, 0], [.13, .03], [.13, .03], [.05, .06], [.05, .12]], 12); f.t = null; }
  }
  // the deck: two laced girders, the board between them stands on it
  pen.steel(b, 0x3f5f66); for (const z of [-.62, .62]) { for (const v of [y - .2, y]) beam(b, [-X + .5, v, z], [X - .5, v, z], .07, .06, .006); const n = 22; for (let i = 0; i < n; i++) { const a = -X + .5 + (X * 2 - 1) * i / n, c = a + (X * 2 - 1) / n; beam(f, [a, y - .2, z], [c, y, z], .025, .025, .003, 'kf'); beam(f, [c, y - .2, z], [c, y, z], .025, .025, .003, 'kf'); } }
  for (let i = 0; i <= 11; i++) { const a = -X + .5 + (X * 2 - 1) * i / 11; beam(b, [a, y - .06, -.62], [a, y - .06, .62], .05, .07, .005); } pen.deck(b); slab(b, -X + .5, y, -.6, X - .5, y + .03, .6, .005);
  // the two ropes, from the ground over the towers, and what the deck hangs on
  const cable = z => [...hang([-foot, .6, z], [-X, h - .35, z * .9], .12, 8), ...hang([-X, h - .35, z * .9], [X, h - .35, z * .9], h - .35 - top - .28, 22).slice(1), ...hang([X, h - .35, z * .9], [foot, .6, z], .12, 8).slice(1)];
  for (const z of [-.62, .62]) { pen.steel(b, 0xd8d2c2); const L = cable(z); tube(b, L, .034, 7); pen.zinc(f); for (const p of L.slice(10, -10)) if (abs(p[0]) < X - .6) { tube(f, [p, [p[0], y, z]], .008, 4, false, false); f.at(...p); f.box(-.03, -.045, -.045, .03, .045, .045); f.t = null; } }
  b.at(0, (y + top) / 2 + .06, 0); f.at(0, (y + top) / 2 + .06, 0); sign(b, f, X * 2 - 2.3, top - y - .1, [['LITTLE MERIDIAN', .62]], { board: 0x24343d, frame: 0xc9a24a, bulbs: true }); b.t = f.t = null;
  // street lamps no longer than a finger
  for (let i = 0; i < 12; i++) for (const z of [-.55, .55]) { const a = -X + .75 + (X * 2 - 1.5) * i / 11; pen.iron(f); tube(f, [[a, y + .03, z], [a, y + .26, z], [a, y + .29, z * .93]], .006, 4); pen.lit(f, 0xffe0a8); ball(f, a, y + .275, z * .92, .016, 6); }
}
export function gateFar(b) { const { x: X, h, y, top } = GATE; for (const e of [-1, 1]) { pen.plain(b, 0xb9ae98, .9); for (const [w, d, a, c] of SPIRE(h)) b.box(e * X - w, a + .5, -d, e * X + w, c + .5, d, 'b'); } pen.plain(b, 0x24343d); b.box(-X + 1.1, y, -.1, X - 1.1, top, .1); pen.lit(b); for (let i = 0; i < 26; i++) b.box(-3.3 + i * .26, y + .45, .1, -3.2 + i * .26, y + .85, .13); }

// ---- where one pays: a booth of boards with a counter, looks along +z
export function booth(b, f) {
  const W = .95, H = 2.35, col = 0x2f5d6c;
  pen.dressed(b, 0xa9a08e); slab(b, -W - .14, -.3, -W - .14, W + .14, .1, W + .14, .03, 'b');
  for (const [x, z] of [[-W, -W], [W, -W], [-W, W], [W, W]]) { pen.painted(b, CREAM); post(b, x, .1, z, .11, H, .11, .012, 'b'); }
  for (let i = 0; i < 4; i++) { b.at(0, 0, 0, i * PI / 2); f.at(0, 0, 0, i * PI / 2); const front = !i;
    pen.painted(b, col); slab(b, -W + .05, .1, W - .05, W - .05, 1.02, W, .006, 'bk'); pen.painted(f, 0x3a6c7b); for (const x of [-.44, .44]) { slab(f, x - .36, .2, W - .005, x + .36, .92, W + .018, .012, 'k'); slab(f, x - .29, .27, W + .01, x + .29, .85, W + .03, .014, 'k'); }
    pen.painted(b, CREAM); slab(b, -W + .05, 1.02, W - .06, W - .05, 1.1, W + .03, .01); slab(b, -W + .05, H - .32, W - .06, W - .05, H - .02, W + .02, .01);
    if (front) { pen.oldwood(b, 0xd8b98c); slab(b, -W - .02, 1.1, W - .3, W + .02, 1.145, W + .26, .014); for (const x of [-.7, .7]) beam(f, [x, 1.09, W + .2], [x, .8, W + .02], .035, .05, .006); }
    else { pen.pane(b, 0xffd9a0, 1); b.quad([-W + .05, 1.1, W - .02], [W - .05, 1.1, W - .02], [W - .05, H - .32, W - .02], [-W + .05, H - .32, W - .02]); pen.painted(f, CREAM); for (const x of [-.3, .3]) slab(f, x - .015, 1.1, W - .03, x + .015, H - .32, W, .004); slab(f, -W + .05, 1.55, W - .03, W - .05, 1.58, W, .004); } }
  b.t = f.t = null;
  // a roof like a hat, with a ball, and cloth over the counter
  pen.copper(b); hat(b, [[W * 1.15, H + .02], [W * 1.06, H + .1], [W * .76, H + .34], [W * .44, H + .72], [W * .14, H + 1.2], [.036, H + 1.5]]); pen.painted(b, CREAM); slab(b, -W - .16, H - .04, -W - .16, W + .16, H + .03, W + .16, .012); pen.brass(b); turn(b, [[.05, H + 1.48], [.09, H + 1.58], [.05, H + 1.68], [.012, H + 1.72], [.01, H + 2.05]], 12);
  for (let i = 0; i < 9; i++) { pen.canvas(b, i & 1 ? CREAM : RED); const x0 = -W + i * W * 2 / 9, x1 = x0 + W * 2 / 9; b.quad([x0, H - .33, W + .02], [x0, H - .62, W + .72], [x1, H - .62, W + .72], [x1, H - .33, W + .02]); b.quad([x1, H - .33, W + .018], [x1, H - .62, W + .718], [x0, H - .62, W + .718], [x0, H - .33, W + .018]); pen.flying(b, i & 1 ? CREAM : RED); surf(b, (u, v) => [x0 + (x1 - x0) * v, H - .62 - u * (.1 + .07 * sin(v * PI)), W + .72], 1, 5); }
  pen.iron(f); for (const x of [-W, W]) tube(f, [[x * .98, H - .9, W + .03], [x * .98, H - .62, W + .7]], .012, 5);
  // inside: a wall of tickets, a stool, a lamp, a cash box that is not needed
  pen.timber(f, 0xb08a60); slab(f, -.8, 1.12, -.86, .8, 2.0, -.8, .006); for (let i = 0; i < 24; i++) { pen.plain(f, [0xd9b04a, 0xc05a48, 0x5d8a78, 0xe8dcc0][i * 7 % 4]); slab(f, -.74 + i % 8 * .19, 1.2 + floor(i / 8) * .26, -.8, -.62 + i % 8 * .19, 1.38 + floor(i / 8) * .26, -.785, .003); }
  pen.brass(f); f.at(.52, 1.145, W - .05, .2); slab(f, -.14, 0, -.1, .14, .1, .1, .01); tube(f, [[-.06, .1, 0], [-.05, .15, 0], [.05, .15, 0], [.06, .1, 0]], .008, 5); f.t = null; pen.lit(f, 0xffdca0); ball(f, 0, H - .42, .1, .06, 8); pen.iron(f); tube(f, [[0, H - .36, .1], [0, H - .05, .1]], .006, 4);
  b.at(0, H - .17, W + .032); f.at(0, H - .17, W + .032); sign(b, f, 1.72, .26, [['ADMISSION: ONE SMILE', .12]], { board: 0x24343d, wall: true }); b.t = f.t = null;
}
export function boothFar(b) { pen.plain(b, 0x2f5d6c); b.box(-.95, 0, -.95, .95, 1.1, .95, 'b'); pen.pane(b, 0xffd9a0, 1); b.box(-.9, 1.1, -.9, .9, 2.05, .9, 'b'); pen.plain(b, CREAM); b.box(-1.1, 2.05, -1.1, 1.1, 2.38, 1.1); pen.plain(b, 0x6f9a88); hat(b, [[1.09, 2.38], [.42, 3.05], [.02, 3.85]]); }

// ---- the machine that makes night: a post with a beam on top that swings, the sun at one end of it, the moon at the other. y = 0 is the ground, it looks along +z
export const SKY = { h: 2.62, r: 1.32 };
export function skyPost(b, f) {
  const { h } = SKY; pen.dressed(b, 0xa9a08e); turn(b, [[.52, -.4], [.52, .1], [.52, .1], [.44, .17], [.4, .17], [.4, .17], [.38, .3], [.3, .34], [.17, .36]], 20);
  pen.iron(b, 0x24352f); turn(b, [[.17, .34], [.13, .5], [.09, .62], [.12, .72], [.08, .84], [.07, 1.0], [.066, h - .42], [.11, h - .36], [.11, h - .3], [.07, h - .24], [.07, h + .06]], 14); pen.brass(b); ball(b, 0, h + .12, 0, .1, 12);
  // a dial with DAY and NIGHT, and the slot the lever moves in
  b.at(0, 1.32, .1, 0); f.at(0, 1.32, .1, 0); sign(b, f, .86, .52, [], { board: 0x24343d, frame: 0xc9a24a, wall: true }); pen.plain(f, CREAM, .6); write(f, 'DAY', -.26, -.09, .036, .075); write(f, 'NIGHT', .25, -.09, .036, .075); write(f, 'ONLY HERE', 0, -.185, .036, .05); pen.brass(f); tube(f, Array.from({ length: 13 }, (_, i) => { const a = PI * (.16 + .68 * i / 12); return [cos(a) * .27, -.1 + sin(a) * .27, .05]; }), .009, 6); b.t = f.t = null;
}
// the beam with sun and moon, about its own middle
export function skyBeam(b) {
  const { r } = SKY; pen.iron(b, 0x24352f); beam(b, [-r - .08, 0, 0], [r + .39, 0, 0], .04, .08, .01); b.at(0, 0, 0, 0, PI / 2); turn(b, [[0, -.07], [.13, -.07], [.13, -.07], [.13, .07], [.13, .07], [0, .07]], 16); b.t = null;
  pen.brass(b); b.at(-r - .3, 0, 0, 0, PI / 2); turn(b, [[0, -.035], [.2, -.03], [.24, 0], [.2, .03], [0, .035]], 28); b.t = null; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, w = i & 1 ? .34 : .43, c = [-r - .3, 0, 0], p = (q, g) => [c[0] + cos(g) * q, sin(g) * q, 0]; for (const s of [-1, 1]) { const z = v => [v[0], v[1], v[2] + s * .012]; s > 0 ? b.tri(z(p(.25, a - .13)), z(p(.25, a + .13)), p(w, a)) : b.tri(z(p(.25, a + .13)), z(p(.25, a - .13)), p(w, a)); } }
  pen.zinc(b, 0xdfe3e6); const N = 22, C = (i, s) => { const a = -1.9 + 3.8 * i / N; return s ? [r + .22 + cos(a) * .3, sin(a) * .3] : [r + .08 + cos(a * .72) * .27 + .02, sin(a * .985) * .285]; }; for (let i = 0; i < N; i++) for (const z of [-1, 1]) { const q = [C(i, 0), C(i, 1), C(i + 1, 1), C(i + 1, 0)].map(([x, y]) => [x, y, z * .022]); z > 0 ? b.quad(...q) : b.quad(...q.reverse()); } for (const s of [0, 1]) for (let i = 0; i < N; i++) { const p = C(i, s), q = C(i + 1, s), A = [[...p, -.022], [...q, -.022], [...q, .022], [...p, .022]]; s ? b.quad(...A) : b.quad(...A.reverse()); }
}
export function skyLever(b) { pen.iron(b); tube(b, [[0, 0, 0], [0, .34, .03]], .014, 7); pen.gloss(b, RED); ball(b, 0, .38, .033, .042, 10); }

// ---- a duck of the usual size, which is a very large one here. It floats at y = 0, swims towards +z. he: with a green head
export function duck(b, he = true) {
  const body = he ? 0xb9b4a8 : 0xa98d68, breast = he ? 0x6a4632 : 0x9a7a55, back = he ? 0x8d877c : 0x7f6645;
  const hullAt = (t, a) => { const z = -.27 + .52 * t, w = .125 * sqrt(max(0, 1 - ((t - .52) / (t > .52 ? .48 : .56)) ** 2)) + .001, h = w * (t < .3 ? .8 : 1.0), up = sin(a), lift = .035 * (1 - t) ** 3 * 3; return [cos(a) * w, .045 + lift + up * h * (up > 0 ? .82 : .62), z]; };
  pen.plain(b, body, .85); surf(b, (u, v) => hullAt(u, v * TAU), 14, 18);
  pen.plain(b, breast, .85); surf(b, (u, v) => { const [x, y, z] = hullAt(.7 + u * .3, v * TAU); return [x * 1.02, y * 1.01 + .001, z + .002]; }, 5, 14);
  // wings folded over the back, their tips crossed, a blue mark on each
  for (const s of [-1, 1]) { pen.plain(b, back, .85); surf(b, (u, v) => { const [x, y, z] = hullAt(.12 + u * .66, PI / 2 - s * (.1 + v * 1.15)); return [x * 1.05 + s * .004, y + .008 - .01 * v, z - .03 * (1 - v)]; }, 8, 6, { flip: s < 0 }); pen.gloss(b, 0x3a5fae); surf(b, (u, v) => { const [x, y, z] = hullAt(.3 + u * .12, PI / 2 - s * (.72 + v * .3)); return [x * 1.07 + s * .005, y + .009, z]; }, 2, 2, { flip: s < 0 }); }
  pen.plain(b, he ? 0x1c1d1c : 0x8a6f4b, .8); surf(b, (u, v) => { const a = v * TAU, w = .045 * (1 - u * .75); return [cos(a) * w, .1 + u * .05 + sin(a) * w * .4, -.2 - u * .13]; }, 4, 8, { flip: true });
  // neck and head
  const N = [[0, .085, .185], [0, .15, .222], [0, .205, .222], [0, .245, .226]]; pen.gloss(b, he ? 0x1f5a3c : 0xa98d68); tube(b, N, [.056, .042, .04, .044], 10, false, false); ball(b, 0, .262, .238, .052, 14, .92); if (he) { pen.plain(b, 0xf2efe6); tube(b, [[0, .118, .206], [0, .132, .214]], .0475, 12, false, false); }
  pen.gloss(b, 0xd9b13a); surf(b, (u, v) => { const a = v * TAU, w = .026 * (1 - .15 * u), h = .017 * (1 - .72 * u); return [cos(a) * w, .25 - u * .012 + sin(a) * h, .28 + u * .062]; }, 5, 10, { flip: true }); ball(b, 0, .238, .341, .021, 8, .3);
  pen.gloss(b, 0x0a0a0a); for (const s of [-1, 1]) ball(b, s * .043, .275, .262, .0085, 6);
}
export const duckling = b => { pen.plain(b, 0xe3c64f, .95); surf(b, (u, v) => { const a = v * TAU, t = u, w = .05 * sqrt(max(0, 1 - ((t - .5) / .53) ** 2)) + .002; return [cos(a) * w, .028 + sin(a) * w * .8, -.07 + .15 * t]; }, 8, 12); ball(b, 0, .092, .065, .031, 10); pen.plain(b, 0x6b5a2e, .95); surf(b, (u, v) => { const a = PI * (.2 + .6 * v), t = .15 + u * .6, w = .0505 * sqrt(max(0, 1 - ((t - .5) / .53) ** 2)); return [cos(a) * w, .029 + sin(a) * w * .8, -.07 + .15 * t]; }, 5, 5); pen.gloss(b, 0xc98a3a); ball(b, 0, .085, .098, .012, 6, .6); pen.gloss(b, 0x0a0a0a); for (const s of [-1, 1]) ball(b, s * .024, .1, .082, .005, 5); };

// ---- the garden railway: a line on single pillars, an engine as long as a sofa, cars one sits astride on
export const RIDE = { gauge: .184, deck: .8, seat: .47 };
// the engine, its wheels at y = 0, runs towards +z
export function engine(b) {
  const W = .215; pen.iron(b, 0x1f2326); slab(b, -.13, .13, -.78, .13, .19, .7, .012);
  const disc = (x, y, z, r, w, o) => { const s = x < 0 ? -1 : 1, P = (q, a, k) => [x + s * k, y + sin(a) * q, z + cos(a) * q], n = 20; for (const [q0, q1, k0, k1] of [[r * 1.1, r * 1.1, -w * .6, -w * .2], [r, r, -w * .2, w * .6], [r, r * .84, w * .6, w * .6], [r * .84, r * .8, w * .6, w * .3]]) for (let i = 0; i < n; i++) { const a = i / n * TAU, c = (i + 1) / n * TAU, A = P(q0, a, k0), B = P(q0, c, k0), C = P(q1, c, k1), D = P(q1, a, k1); s > 0 ? b.quad(A, B, C, D) : b.quad(D, C, B, A); } for (let i = 0; i < o; i++) { const a = i / o * TAU; beam(b, P(r * .16, a, w * .38), P(r * .82, a, w * .38), .014, .014, .002, 'kf'); } b.cyl(P(0, 0, -w * .4), P(0, 0, w * .75), r * .2, r * .2, 10, 1); };
  for (const s of [-1, 1]) { pen.gloss(b, RED); for (const z of [-.42, -.13, .16]) disc(s * .1, .115, z, .108, .03, 8); for (const z of [.42, .58]) disc(s * .1, .07, z, .064, .026, 6); pen.steel(b, 0xc8ccce, { rough: .3 }); beam(b, [s * .152, .1, -.44], [s * .152, .1, .18], .012, .024, .003); beam(b, [s * .165, .115, .16], [s * .165, .135, .55], .012, .02, .003); pen.gloss(b, GREEN); slab(b, s * .165 - .05, .1, .5, s * .165 + .05, .185, .68, .012); }
  // boiler with bands of brass, smoke box, chimney, dome, whistle
  pen.gloss(b, GREEN); b.at(0, .34, 0, 0, PI / 2); turn(b, [[0, -.3], [.14, -.3], [.14, -.3], [.14, .46]], 24); b.t = null; pen.iron(b, 0x1b1e20); b.at(0, .34, 0, 0, PI / 2); turn(b, [[.145, .46], [.145, .7], [.145, .7], [.13, .715], [0, .72]], 24); b.t = null; pen.brass(b); for (const z of [-.12, .1, .3, .46]) { b.at(0, .34, z, 0, PI / 2); turn(b, [[.141, -.008], [.1455, -.008], [.1455, .008], [.141, .008]], 24); b.t = null; }
  pen.brass(b); turn(b, [[.07, .46], [.066, .5], [.062, .56], [.04, .605], [0, .62]], 16, 0, .16); turn(b, [[.012, .47], [.012, .56], [.02, .57], [.02, .6], [0, .61]], 10, .05, -.12); pen.iron(b, 0x1b1e20); turn(b, [[.062, .46], [.05, .5], [.046, .66], [.05, .7], [.075, .745], [.075, .775], [.055, .78]], 18, 0, .58); turn(b, [[.055, .78], [.05, .6]], 14, 0, .58, 0, TAU, true);
  // the cab, tanks at the sides, buffers, a lamp
  pen.gloss(b, GREEN); for (const s of [-1, 1]) { slab(b, s * W - .02, .19, -.3, s * W + .02 + 0, .4, .3, .012); slab(b, min(s * .12, s * W), .38, -.3, max(s * .12, s * W), .402, .3, .006); slab(b, s * W - .015, .19, -.76, s * W + .015, .42, -.3, .01); post(b, s * W, .42, -.31, .03, .24, .03, .005); post(b, s * W, .42, -.75, .03, .24, .03, .005); } slab(b, -W, .19, -.77, W, .4, -.74, .008); slab(b, -W, .2, -.315, W, .6, -.29, .008); pen.pane(b, 0xfff0d0, .3); for (const s of [-1, 1]) { b.at(s * .11, .53, -.285); turn2(b, .045); b.t = null; }
  pen.gloss(b, 0x1b1e20); surf(b, (u, v) => { const a = PI * v; return [cos(a) * (W + .045), .655 + sin(a) * .075, -.82 + u * .58]; }, 1, 12); surf(b, (u, v) => { const a = PI * v; return [cos(a) * (W + .04), .648 + sin(a) * .07, -.82 + u * .58]; }, 1, 12, { flip: true });
  pen.gloss(b, RED); slab(b, -.2, .1, .69, .2, .2, .73, .008); slab(b, -.2, .1, -.8, .2, .2, -.76, .008); pen.zinc(b); for (const s of [-1, 1]) for (const z of [-1, 1]) { b.at(s * .13, .15, z > 0 ? .73 : -.8, z > 0 ? 0 : PI, PI / 2); turn(b, [[.018, 0], [.018, .06], [.018, .06], [.036, .062], [.036, .072], [0, .078]], 12); b.t = null; }
  pen.brass(b); b.at(0, .5, .72, 0, PI / 2); turn(b, [[0, -.05], [.034, -.05], [.034, .01], [.04, .015]], 14); b.t = null; pen.lit(b, 0xfff0c8); b.at(0, .5, .734); turn2(b, .034); b.t = null; pen.brass(b); for (const s of [-1, 1]) { b.at(s * (W + .024), .3, 0, s * PI / 2); write(b, 'NO 25', 0, 0, .001, .08); b.t = null; }
}
// a round pane that looks along +z
const turn2 = (b, r, n = 14) => { const c = b.v([0, 0, 0], [0, 0, 1]), o = b.n; for (let i = 0; i <= n; i++) b.v([cos(i / n * TAU) * r, sin(i / n * TAU) * r, 0], [0, 0, 1]); for (let i = 0; i < n; i++) b.I.push(c, o + i, o + i + 1); };
// a car to sit on, 1.5 m long: a padded bench on two trucks, boards for the feet on either side
export function car(b) {
  pen.iron(b, 0x1f2326); slab(b, -.1, .13, -.7, .1, .18, .7, .01); for (const z of [-.47, .47]) for (const s of [-1, 1]) for (const e of [-.13, .13]) { const x = s * .1; b.cyl([x - .013, .062, z + e], [x + .013, .062, z + e], .06, .06, 14, 1); b.cyl([x + s * .013, .062, z + e], [x + s * .022, .062, z + e], .025, .02, 8, 1); }
  for (const z of [-.47, .47]) for (const s of [-1, 1]) slab(b, s * .125 - .008, .05, z - .22, s * .125 + .008, .11, z + .22, .006);
  pen.timber(b, 0xc08a58); slab(b, -.125, .18, -.69, .125, .4, .69, .012); pen.gloss(b, RED, 1); surf(b, (u, v) => { const a = PI * v; return [cos(a) * .145, .4 + sin(a) ** .6 * .065, -.68 + u * 1.36]; }, 12, 12); for (const z of [-1, 1]) { const n = 12, c = b.v([0, .41, z * .68], [0, 0, z]), o = b.n; for (let i = 0; i <= n; i++) { const a = PI * i / n; b.v([cos(a) * .145, .4 + sin(a) ** .6 * .065, z * .68], [0, 0, z]); } for (let i = 0; i < n; i++) z > 0 ? b.I.push(c, o + i, o + i + 1) : b.I.push(c, o + i + 1, o + i); }
  pen.brass(b); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) ball(b, s * .143, .405, -.57 + i * .19, .008, 5);
  for (const s of [-1, 1]) { pen.oldwood(b, 0xb79a72); slab(b, s * .27 - .075, .115, -.62, s * .27 + .075, .14, .62, .006); pen.iron(b); for (const z of [-.45, 0, .45]) beam(b, [s * .1, .15, z], [s * .27, .108, z], .03, .014, .003); } pen.zinc(b); for (const z of [-1, 1]) tube(b, [[0, .155, z * .7], [0, .155, z * .8]], .012, 6);
}
// one pillar with its arms: the top of the rails is at y = 0, it stands on foot (below 0)
export const pillar = foot => {
  const fn = b => {
    pen.concrete(b, 0xb9b4a8, { wear: .7 }); slab(b, -.075, foot - .1, -.09, .075, foot + .12, .09, .014, 'b'); pen.steel(b, 0x54706a); slab(b, -.03, foot + .12, -.045, .03, -.12, .045, .008, 'b');
    for (const s of [-1, 1]) { slab(b, s * .03 - .008, foot + .12, -.058, s * .03 + .008, -.1, .058, .003, 'b'); beam(b, [s * .03, -.36, 0], [s * .15, -.12, 0], .028, .032, .004); }
    slab(b, -.17, -.125, -.05, .17, -.09, .05, .006); pen.zinc(b); slab(b, -.062, foot + .12, -.075, .062, foot + .132, .075, .003);
  };
  fn.far = b => { pen.steel(b, 0x54706a); b.box(-.035, foot, -.05, .035, -.09, .05, 'bt'); }; fn.near = 24; fn.max = 210; return fn;
};
// where the line goes through a street it stands with one leg on either pavement, and giants walk between them
export const portal = foot => {
  const w = .5, fn = b => {
    for (const s of [-1, 1]) { pen.concrete(b, 0xb9b4a8, { wear: .7 }); slab(b, s * w - .045, foot - .1, -.06, s * w + .045, foot + .07, .06, .008, 'b'); pen.steel(b, 0x54706a); slab(b, s * w - .022, foot + .07, -.035, s * w + .022, -.1, .035, .005, 'b'); beam(b, [s * (w - .02), -.42, 0], [s * (w - .24), -.17, 0], .03, .03, .004); pen.zinc(b); slab(b, s * w - .035, foot + .07, -.05, s * w + .035, foot + .08, .05, .002); }
    pen.steel(b, 0x54706a); slab(b, -w - .03, -.17, -.035, w + .03, -.155, .035, .003); slab(b, -w - .03, -.105, -.035, w + .03, -.09, .035, .003); slab(b, -w - .02, -.16, -.008, w + .02, -.1, .008, .002);
  };
  fn.far = b => { pen.steel(b, 0x54706a); for (const s of [-1, 1]) b.box(s * w - .025, foot, -.04, s * w + .025, -.1, .04, 'bt'); b.box(-w, -.17, -.035, w, -.09, .035); }; fn.near = 24; fn.max = 210; return fn;
};
// the line itself: at(s) gives [x, y, z, yaw] of the top of the rails, len: how long it is; b gets rails and beams, f the sleepers
export function track(b, f, at, len) {
  const N = round(len / .8), Q = Array.from({ length: N + 1 }, (_, i) => at(len * i / N)), P = (q, x, y) => [q[0] + cos(q[3]) * x, q[1] + y, q[2] - sin(q[3]) * x], h = RIDE.gauge / 2;
  const run = (pr, o) => { for (let i = 0; i < N; i++) for (let k = 0; k < pr.length - 1; k++) b.quad(P(Q[i], o + pr[k][0], pr[k][1]), P(Q[i], o + pr[k + 1][0], pr[k + 1][1]), P(Q[i + 1], o + pr[k + 1][0], pr[k + 1][1]), P(Q[i + 1], o + pr[k][0], pr[k][1])); };
  for (const s of [-1, 1]) { pen.steel(b, 0xb4b8ba, { rough: .3 }); run([[-.009, -.03], [-.009, 0], [.009, 0], [.009, -.03]], s * h); pen.steel(b, 0x54706a); run([[-.018, -.1], [-.018, -.052], [.018, -.052], [.018, -.1], [-.018, -.1]], s * h); }
  const n = round(len / .23); for (let i = 0; i < n; i++) { const q = at(len * i / n); pen.oldwood(f, [0x8f8371, 0xa0937d, 0x857867][i % 3]); f.at(q[0], q[1], q[2], q[3] + sin(i * 7.3) * .02); slab(f, -.16, -.052, -.036, .16, -.03, .036, .003, 'b'); } f.t = null;
}

// ---- the workshop of the people who build it: brick below, boards above, the front all glass. It looks along +z, its floor is y = 0
export const SHOP = { W: 4.2, D: 2.8, H: 3.05, rise: 1.75 };
// draws with fn and puts what came where m says: m(x, y, z) for points, the same without its shift for directions
const moved = (b, [dx, dy, dz], rot, fn) => { const p = b.P.length, was = b.t; b.t = null; fn(); for (let i = p; i < b.P.length; i += 3) { const v = rot(b.P[i], b.P[i + 1], b.P[i + 2]), n = rot(b.N[i], b.N[i + 1], b.N[i + 2]); for (let k = 0; k < 3; k++) { b.P[i + k] = v[k] + [dx, dy, dz][k]; b.N[i + k] = n[k]; } } b.t = was; };
// a house for the small city, still in one piece: w x d, h high, with rows of dark windows
function piece(b, x, y, z, w, h, d, tint, rows = round(h / .14)) {
  pen.plaster(b, tint, { wear: .1 }); slab(b, x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, .004, 'b'); slab(b, x - w / 2 - .01, y + h - .025, z - d / 2 - .01, x + w / 2 + .01, y + h + .008, z + d / 2 + .01, .004);
  const n = max(2, round(w / .1)); pen.glass(b); for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const a = x - w / 2 + w * (i + .5) / n, e = y + h * (r + .3) / (rows + .25); for (const s of [-1, 1]) { const q = [[a - .022, e, z + s * (d / 2 + .001)], [a + .022, e, z + s * (d / 2 + .001)], [a + .022, e + .075, z + s * (d / 2 + .001)], [a - .022, e + .075, z + s * (d / 2 + .001)]]; b.quad(...s > 0 ? q : q.reverse()); } }
}
const trestle = (b, x, z, l, h, w = .7) => { pen.oldwood(b, 0xb99a70, { room: .34 }); for (const e of [-1, 1]) { const u = x + e * l * .36; for (const s of [-1, 1]) for (const k of [-1, 1]) beam(b, [u + k * .22, 0, z + s * w * .46], [u + k * .03, h - .05, z + s * w * .3], .05, .05, .006); beam(b, [u, h - .07, z - w * .45], [u, h - .07, z + w * .45], .06, .08, .006); } };
export function workshop(b, f, R) {
  const { W, D, H, rise } = SHOP, IN = { room: .34 }, wood = 0x4e6f63;
  pen.brick(b, 0xf2d6c6); slab(b, -W, -.6, -D, W, .5, -D + .24, .012, 'b'); for (const s of [-1, 1]) slab(b, s > 0 ? W - .24 : -W, -.6, -D + .24, s > 0 ? W : -W + .24, .5, D, .012, 'b'); for (const s of [-1, 1]) slab(b, s > 0 ? 1.35 : -W + .24, -.6, D - .24, s > 0 ? W - .24 : -1.35, .5, D, .012, 'b'); pen.dressed(b); slab(b, -1.35, -.3, D - .5, 1.35, 0, D + .5, .03, 'b');
  // walls: boards outside, boards inside, posts between
  pen.siding(b, wood); slab(b, -W + .02, .5, -D + .02, W - .02, H, -D + .1, .004, 'btf'); for (const s of [-1, 1]) slab(b, s > 0 ? W - .1 : -W + .02, .5, -D + .1, s > 0 ? W - .02 : -W + .1, H, D - .08, .004, s > 0 ? 'btl' : 'btr');
  pen.timber(b, 0xe2c69c, IN); b.quad([-W + .1, .5, -D + .1], [W - .1, .5, -D + .1], [W - .1, H, -D + .1], [-W + .1, H, -D + .1]); b.quad([-W + .1, .5, D - .1], [-W + .1, .5, -D + .1], [-W + .1, H, -D + .1], [-W + .1, H, D - .1]); b.quad([W - .1, .5, -D + .1], [W - .1, .5, D - .1], [W - .1, H, D - .1], [W - .1, H, -D + .1]);
  for (const s of [-1, 1]) { pen.siding(b, wood); const g = [[-D - .02, H, 0], [D + .02, H, 0], [0, H + rise, 0]].map(([z, y]) => [s * (W - .02), y, z]); s > 0 ? b.tri(g[1], g[0], g[2]) : b.tri(g[0], g[1], g[2]); pen.timber(b, 0xe2c69c, IN); const i = g.map(([x, y, z]) => [x - s * .08, y, z]); s > 0 ? b.tri(i[0], i[1], i[2]) : b.tri(i[1], i[0], i[2]); }
  pen.deck(b, 0xffffff, IN); b.quad([-W + .1, .005, D - .1], [W - .1, .005, D - .1], [W - .1, .005, -D + .1], [-W + .1, .005, -D + .1]);
  // the front: posts, a beam, bars, glass, and in the middle two doors that stand open
  pen.painted(b, CREAM); for (const x of [-W + .07, -1.35, 1.35, W - .07]) post(b, x, x * x > 4 ? .5 : 0, D - .09, .14, H - (x * x > 4 ? .5 : 0), .16, .012, 'b'); slab(b, -W, H - .2, D - .18, W, H, D + .01, .012); for (const s of [-1, 1]) { const x0 = s > 0 ? 1.42 : -W + .14, x1 = s > 0 ? W - .14 : -1.42; slab(b, x0, .5, D - .2, x1, .58, D + .05, .01); for (let i = 1; i < 5; i++) { const x = x0 + (x1 - x0) * i / 5; slab(f, x - .014, .58, D - .11, x + .014, H - .2, D - .07, .004, 'tb'); } for (let i = 1; i < 4; i++) { const y = .58 + (H - .78) * i / 4; slab(f, x0, y - .014, D - .108, x1, y + .014, D - .072, .004, 'lr'); } pen.clear(b, .12); b.quad([x0, .58, D - .09], [x1, .58, D - .09], [x1, H - .2, D - .09], [x0, H - .2, D - .09]); pen.painted(b, CREAM); pen.painted(f, CREAM); }
  for (const s of [-1, 1]) for (const q of [b, f]) { q.at(s * 1.28, 0, D + .02, s * 1.75); const a = min(0, -s * 1.22), c = max(0, -s * 1.22); if (q === b) { pen.painted(b, wood); slab(b, a, .03, -.025, c, .86, .025, .008); for (const [u, v] of [[a, a + .1], [c - .1, c]]) slab(b, u, .86, -.025, v, 2.7, .025, .008); slab(b, a, 2.6, -.025, c, 2.72, .025, .008); pen.clear(b, .12); b.quad([a + .1, .86, 0], [c - .1, .86, 0], [c - .1, 2.6, 0], [a + .1, 2.6, 0]); } else { pen.painted(f, wood); for (const y of [1.44, 2.02]) slab(f, a + .1, y - .013, -.018, c - .1, y + .013, .018, .004, 'lr'); slab(f, (a + c) / 2 - .013, .86, -.018, (a + c) / 2 + .013, 2.6, .018, .004, 'tb'); pen.brass(f); ball(f, -s * 1.15, 1.0, .05, .028, 8); } q.t = null; }
  roof(b, f, W * 2, D * 2, H, rise, pen.slate, { over: .45, hood: .3 });
  // a window in the roof, and a board on it
  for (const x of [-2.1, 2.1]) { const k = rise / D, P = (u, v, t) => [x + (u - .5) * 1.5, H + rise - (.55 + v * 1.5) * k + .09 + t, .55 + v * 1.5]; pen.painted(b, CREAM); for (const [a, c] of [[[0, 0], [1, 0]], [[0, 1], [1, 1]], [[0, 0], [0, 1]], [[1, 0], [1, 1]], [[.5, 0], [.5, 1]]]) beam(b, P(...a, .03), P(...c, .03), .06, .05, .008); pen.pane(b, 0xffd9a0, .9); b.quad(P(0, 1, .02), P(1, 1, .02), P(1, 0, .02), P(0, 0, .02)); }
  for (const q of [b, f]) q.at(0, H + .26, D + .5); sign(b, f, 3.7, .74, [['WORKSHOP', .3], ['THE BIG ONE IS NEVER FINISHED EITHER', .1]], { board: 0x24343d }); b.t = f.t = null; pen.iron(b); for (const x of [-1.5, 1.5]) beam(b, [x, H - .06, D], [x, H - .1, D + .5], .04, .04, .005);
  chimney(b, f, -3.1, H + rise * .55, -1.5, .5, .5, 1.5, 1);
  // ---- inside. The spire of The Spires, half of it in its skin, half of it still wood
  trestle(b, -2.35, -.6, 1.7, .5, 1.5); pen.timber(b, 0xd8b27c, IN); slab(b, -3.3, .5, -1.4, -1.4, .54, .2, .006); const T = SPIRE(2.25); b.at(-2.35, .54, -.6); f.at(-2.35, .54, -.6); tower(b, f, T.slice(0, 2), { p: .1, s: .1, on: .7, spire: 0 }); pen.timber(b, 0xe6c894, IN); for (const [w, d, y0, y1] of T.slice(2)) { for (const [x, z] of [[-w, -d], [w, -d], [-w, d], [w, d]]) post(b, x * .92, y0, z * .92, .022, y1 - y0, .022, .002); for (let y = y0 + .06; y < y1; y += .09) slab(b, -w, y, -d, w, y + .012, d, .002); } b.t = f.t = null;
  pen.oldwood(f, 0xb99a70, IN); ladder(f, [-1.25, 0, -.75], [-1.75, 2.3, -.72], .3, [0, 0, 1]);
  // the long bench: a street in the making, paint, brushes, a vice, wood shavings
  trestle(b, 2.35, -.7, 2.9, .84, .95); pen.timber(b, 0xc79a62, IN); slab(b, .85, .84, -1.2, 3.85, .89, -.2, .008); let x = 1.0; const COL = [0xb56a52, 0xd9cdb4, 0x9c5a44, 0xc9b48a, 0x8f8a80, 0xb98868, 0xd8d2c2]; for (let i = 0; i < 9; i++) { const w = .2 + R() * .12, h = .22 + R() * .5; piece(b, x + w / 2, .89, -.92, w, h, .3, COL[i % 7]); x += w + .004; if (x > 3.6) break; }
  for (let i = 0; i < 9; i++) { const a = 1.0 + R() * 2.7, z = -.34 - R() * .16; pen.zinc(f); turn(f, [[0, .89], [.035, .89], [.035, .89], [.035, .955], [.035, .955], [.03, .955]], 10, a, z); pen.gloss(f, [RED, 0xd9b04a, 0x3b8783, 0xeee4cb, 0x2f5d7c, 0x6a8a4a][i % 6]); turn(f, [[.03, .948], [0, .95]], 10, a, z); if (i % 3 === 0) { pen.timber(f, 0xd8b27c, IN); f.bar([a, .93, z], [a + .06, 1.1, z + .02], .004); } }
  for (let i = 0; i < 22; i++) { const q = .4 + R() * 3.3, z = -1.6 + R() * 3.2, r = .02 + R() * .025; pen.plain(f, 0xe6c894, .8); f.at(q, .01 + r, z, R() * TAU); surf(f, (u, v) => { const g = u * TAU * 1.4, k = r * (1 - .35 * u); return [(v - .5) * .04, cos(g) * k, sin(g) * k]; }, 8, 1); f.t = null; }
  // the wall behind: shelves with a district on each, a plan in white on blue, a clock, tools that hang in rows
  for (const [y, n] of [[1.45, 9], [1.95, 11], [2.5, 8]]) { pen.timber(b, 0xc79a62, IN); slab(b, -1.0, y - .03, -D + .1, 2.2, y, -D + .42, .006); for (let i = 0; i < n; i++) piece(i % 2 ? b : f, -.85 + i * 2.9 / n, y, -D + .25, .16 + R() * .08, .12 + R() * .26, .16, COL[(i * 3 + n) % 7], 2); }
  f.at(3.05, 1.95, -D + .115); pen.plain(f, 0x23508a, .9); slab(f, -.62, -.5, 0, .62, .5, .006, .001); pen.plain(f, 0xe6eef6, .8); for (const [w, d, y0, y1] of SPIRE(.86)) for (const [p, q] of [[[-w, y0], [-w, y1]], [[w, y0], [w, y1]], [[-w, y1], [w, y1]], [[-w, y0], [w, y0]]]) f.bar([p[0] - .2, p[1] - .43, .008], [q[0] - .2, q[1] - .43, .008], .0025); write(f, 'NO 1', .3, .36, .008, .09); write(f, '1 : 25', .3, .22, .008, .07); for (let i = 0; i < 4; i++) f.bar([.12, .1 - i * .09, .008], [.5 - i % 2 * .1, .1 - i * .09, .008], .002); f.t = null;
  f.at(-1.6, 2.45, -D + .11, 0, PI / 2); pen.timber(f, 0x7a5a3c, IN); turn(f, [[.2, 0], [.2, .04], [.2, .04], [.17, .055]], 20); pen.plain(f, 0xf4efe2); turn(f, [[.17, .045], [0, .045]], 20); pen.plain(f, 0x17191a); f.t = null; f.bar([-1.6, 2.45, -D + .162], [-1.6, 2.57, -D + .162], .005); f.bar([-1.6, 2.45, -D + .162], [-1.52, 2.42, -D + .162], .007);
  for (let i = 0; i < 9; i++) { const z = -2.3 + i * .24, y = 1.95; pen.zinc(f); slab(f, W - .115, y - .22, z - .012, W - .108, y, z + .018, .002); pen.timber(f, 0xc89a66, IN); slab(f, W - .125, y, z - .018, W - .1, y + .13, z + .022, .005); } pen.timber(b, 0xa07850, IN); slab(b, W - .14, 1.72, -2.5, W - .1, 2.12, .1, .006);
  // two lamps with green hats over the benches
  for (const [a, z] of [[-1.0, .3], [2.3, -.5]]) { pen.iron(f); f.bar([a, H + .5, z], [a, 2.32, z], .007); pen.gloss(b, GREEN); turn(b, [[.26, 2.12], [.2, 2.22], [.06, 2.33], [.04, 2.38]], 18, a, z); turn(b, [[.255, 2.12], [.19, 2.21], [.05, 2.32]], 18, a, z, 0, TAU, true); pen.lit(b, 0xffdca0); ball(b, a, 2.17, z, .06, 8); }
}
export function workshopFar(b) { const { W, D, H, rise } = SHOP; pen.plain(b, 0x5d4a40); b.box(-W, 0, -D, W, .5, D, 'b'); pen.plain(b, 0x4e6f63); b.box(-W, .5, -D, W, H, D - .2, 'b'); pen.pane(b, 0xffd9a0, .9); b.quad([-W + .2, .5, D - .1], [W - .2, .5, D - .1], [W - .2, H - .1, D - .1], [-W + .2, H - .1, D - .1]); pen.plain(b, 0x4a4d50); for (const s of [-1, 1]) { const q = [[-W - .3, H - .28, s * (D + .45)], [W + .3, H - .28, s * (D + .45)], [W + .3, H + rise, 0], [-W - .3, H + rise, 0]]; b.quad(...s > 0 ? q : q.reverse()); const g = [[s * W, H, -D], [s * W, H, D], [s * W, H + rise, 0]]; pen.plain(b, 0x4e6f63); s > 0 ? b.tri(g[1], g[0], g[2]) : b.tri(g[0], g[1], g[2]); pen.plain(b, 0x4a4d50); } }
// a cart with a skyscraper on it that is about to be delivered
export function cart(b, f) {
  pen.oldwood(b, 0xb79a72); for (let i = 0; i < 5; i++) slab(b, -.36 + i * .145, .5, -.95, -.225 + i * .145, .535, .95, .006); for (const s of [-1, 1]) { beam(b, [s * .33, .47, -1.0], [s * .33, .47, 1.0], .06, .07, .008); beam(b, [s * .33, .47, 1.0], [s * .3, .62, 1.75], .045, .045, .01); } beam(b, [-.3, .62, 1.72], [.3, .62, 1.72], .035, .035, .012); beam(b, [0, .44, .8], [0, .02, .86], .06, .06, .008);
  for (const s of [-1, 1]) { const c = [s * .46, .36, -.12], P = (r, a, x = 0) => [c[0] + x, c[1] + sin(a) * r, c[2] + cos(a) * r]; pen.timber(b, 0x8a6a4a); tube(b, Array.from({ length: 28 }, (_, i) => P(.33, i / 28 * TAU)), .026, 6, true); for (let i = 0; i < 10; i++) beam(b, P(.05, i / 10 * TAU), P(.32, i / 10 * TAU), .03, .022, .004, 'kf'); pen.iron(b); b.cyl(P(0, 0, -.05), P(0, 0, .05), .055, .055, 10, 3); tube(b, Array.from({ length: 28 }, (_, i) => P(.357, i / 28 * TAU)), .009, 4, true); } pen.iron(b); b.cyl([-.46, .36, -.12], [.46, .36, -.12], .022, .022, 8, 0);
  const lie = (x, y, z) => [x, -z, y]; for (const q of [b, f]) moved(q, [0, .535 + .2, -1.02], lie, () => { const T = SPIRE(2.1); q === b ? tower(b, new b.constructor(), T, { p: .12, s: .11, on: 0 }) : tower(new f.constructor(), f, T, { p: .12, s: .11 }); });
  pen.rope(f); for (const z of [-.6, .1]) tube(f, [[-.36, .49, z], [-.26, .76, z], [-.2, .945 - (z > 0 ? .06 : 0), z], [.2, .945 - (z > 0 ? .06 : 0), z], [.26, .76, z], [.36, .49, z]], .009, 5, false, false);
}

// ---- the round place on the hill. The wall is open where the path comes up; the telescope stands the wrong way round
export function lookout(b, f) {
  pen.dressed(b, 0xb9b0a0); turn(b, [[2.95, -.6], [2.95, .06], [2.95, .06], [2.9, .12], [2.9, .12], [0, .125]], 40);
  const n = 20; for (let i = 0; i < n; i++) { const a = PI * 1.7 + TAU * .8 * (i + .5) / n; b.at(cos(a) * 2.75, .12, sin(a) * 2.75, PI / 2 - a); pen.ashlar(b, [0xb3a996, 0xa89f8c, 0xbdb3a0][i % 3]); slab(b, -.36, 0, -.16, .36, .4, .16, .03, 'b'); pen.dressed(b, 0xc4bba8); slab(b, -.385, .4, -.21, .385, .52, .21, .03); b.t = null; }
  // a rose of directions in the floor
  pen.plain(f, 0x5b554a, .9); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, l = i % 2 ? .8 : 1.35, w = .1, p = (r, g) => [cos(g) * r, .128, sin(g) * r]; f.tri(p(l, a), p(w * 1.6, a - .5), [0, .128, 0], [0, 1, 0]); if (i % 2) pen.plain(f, 0x5b554a, .9); else pen.plain(f, 0x8c3b2c, .9); } tube(f, Array.from({ length: 48 }, (_, i) => [cos(i / 48 * TAU) * 1.5, .127, sin(i / 48 * TAU) * 1.5]), .012, 4, true);
  // the telescope: its wide end is where the eye goes
  b.at(0, .12, 1.35); f.at(0, .12, 1.35); pen.iron(b, 0x24352f); turn(b, [[.2, 0], [.2, .04], [.2, .04], [.07, .1], [.045, .2], [.04, .95], [.07, 1.0], [.07, 1.06], [.03, 1.1]], 14); b.t = f.t = null; const lens = (x, y, z) => [x, y * cos(.1) - z * sin(.1), y * sin(.1) + z * cos(.1)]; moved(b, [0, 1.33, 1.35], (x, y, z) => { const [u, v, w] = [x, -z, y]; return lens(u, v, w); }, () => { pen.brass(b); turn(b, [[0, -.5], [.085, -.5], [.092, -.49], [.092, -.44], [.08, -.43], [.08, -.1], [.08, -.1], [.066, -.09], [.066, .22], [.066, .22], [.052, .23], [.052, .52], [.052, .52], [.04, .53], [.04, .6], [0, .6]], 20); });
  pen.brass(f); f.at(0, .86, 1.43); slab(f, -.17, -.05, -.01, .17, .05, .006, .004); pen.plain(f, 0x2a2118); write(f, 'WRONG WAY ROUND', 0, .017, .008, .022); write(f, 'ON PURPOSE', 0, -.022, .008, .022); f.t = null;
}
// a cushion, w x h x d, its middle on the floor
export const cushion = (b, w, h, d) => { for (const s of [1, -1]) surf(b, (u, v) => { const x = u * 2 - 1, z = v * 2 - 1, k = (1 - x ** 4) * (1 - z ** 4); return [x * w / 2 * (1 - .06 * z * z), h / 2 + s * h * .55 * sqrt(max(0, k)), z * d / 2 * (1 - .06 * x * x)]; }, 8, 6, { flip: s > 0 }); };

// ---- the only stop of the garden railway: a floor on posts in the sea, the line runs along its side of +z. s: the site, its y = 0 is the top of the rails
export function stop(s) {
  const { b, f, R } = s, W = 2.3, z0 = -.2, z1 = 1.93, y = -.03, foot = 1.7 - 4.15 - .25;
  pen.deck(b); pen.deck(f); boards(b, f, -W, z0, W, z1, y, R, .13, .045); pen.timber(b, 0x8f7a60); for (const z of [z0 + .12, .86, z1 - .14]) beam(b, [-W + .04, y - .13, z], [W - .04, y - .13, z], .08, .14, .01);
  for (const x of [-W + .14, 0, W - .14]) for (const z of [z0 + .12, z1 - .14]) { b.scan('oldplanks', 0x7a6f5e, { moss: .4, wear: .8 }); b.cyl([x, foot, z], [x, y - .2, z], .075, .07, 9, 3); s.round(x, z, .08, foot, y - .1, 6); } pen.timber(b, 0x8f7a60); for (const z of [z0 + .12, z1 - .14]) for (const e of [-1, 1]) beam(b, [e * (W - .14), y - .3, z], [0, foot + .7, z], .035, .09, .006);
  s.solid([[-W, z0], [W, z0], [W, z1], [-W, z1]], y - .2, y);
  // steps down into the sea, in the middle of the far side
  pen.deck(b); s.stairs(b, 0, z0 - 3.85, 0, z0, 1.05, -2.3, y, { low: .12, rise: .175 }); pen.timber(b, 0x8f7a60); for (const e of [-1, 1]) beam(b, [e * .56, -2.5, z0 - 4.0], [e * .56, y - .12, z0 + .02], .05, .2, .008); pen.dressed(b, 0x9c968a, { moss: .6 }); slab(b, -.8, -2.6, z0 - 4.7, .8, -2.24, z0 - 3.8, .04, 'b'); s.solid([[-.8, z0 - 4.7], [.8, z0 - 4.7], [.8, z0 - 3.8], [-.8, z0 - 3.8]], -2.7, -2.24);
  const iron = { h: .92, step: 1.1, post: .05, pen: pen.iron, lines: [.3, .6] }; s.rail(b, [[-.56, y, z0 + .04], [-W + .04, y, z0 + .04], [-W + .04, y, z1 - .5]], iron); s.rail(b, [[.56, y, z0 + .04], [W - .04, y, z0 + .04], [W - .04, y, z1 - .5]], iron); s.rail(b, [[-.56, -2.2, z0 - 3.7], [-.56, y, z0 + .04]], iron); s.rail(b, [[.56, -2.2, z0 - 3.7], [.56, y, z0 + .04]], iron);
  // the roof, a clock with two faces, the name for whoever comes and goes
  pen.painted(b, CREAM); for (const x of [-1.5, 1.5]) for (const z of [.1, 1.45]) { post(b, x, y, z, .075, 2.45, .075, .01); s.round(x, z, .07, y, y + 2.4, 6); } const top = y + 2.45; for (const z of [.1, 1.45]) beam(b, [-1.95, top, z], [1.95, top, z], .07, .1, .01); for (const x of [-1.5, 1.5]) beam(b, [x, top, -.2], [x, top, 1.75], .06, .09, .01);
  pen.copper(b); for (const e of [-1, 1]) { const q = (u, v, t) => [-2.05 + u * 4.1, top + .06 + t + .42 * (1 - v) ** 1.2, .775 + e * v * 1.15]; surf(b, (u, v) => q(u, v, .02), 2, 6, { flip: e < 0 }); surf(b, (u, v) => q(u, v, 0), 2, 6, { flip: e > 0 }); for (let i = 0; i <= 10; i++) tube(b, Array.from({ length: 5 }, (_, k) => q(i / 10, k / 4, .03)), .011, 4, false, false); }
  s.box(0, top, .775, 4.1, .4, 1.7); for (const [z, a] of [[1.62, 0], [-.07, PI]]) { for (const q of [b, f]) q.at(0, top - .22, z, a); sign(b, f, 2.6, .34, [['SEA TERMINUS', .15], ['FIRST STOP. ALSO THE LAST.', .065]], { board: 0x24343d, wall: true }); } b.t = f.t = null;
  pen.oldwood(f, 0xd8c3a0); for (let i = 0; i < 4; i++) slab(f, -1.35, y + .4, .16 + i * .085, 1.35, y + .43, .235 + i * .085, .006); pen.iron(f); for (const x of [-1.2, 0, 1.2]) slab(f, x - .02, y, .2, x + .02, y + .4, .46, .006); s.box(0, y, .33, 2.75, .43, .36);
  s.lamp(0, top - .5, .8, .55); pen.gloss(b, GREEN); turn(b, [[.16, top - .52], [.12, top - .44], [.03, top - .36], [.02, top]], 14, 0, .8); pen.lit(b, 0xffdca0); ball(b, 0, top - .5, .8, .045, 8); s.hold(0, top + 1, .8); s.perch(-1.6, top + .3, .8);
}

// ---- she has found the only place in the small city where the sun lies on a warm floor: a cat, asleep, 0.5 m long, which is twelve metres over there. Their ball lies under her chin
export const sleeper = b => cat(b, { pose: 1, c: [0xc67432, 0x8a4a20, 0xf0e6d4] });

// ---- a road over a bridge one metre wide that is closed: two rails in red and white, feet, amber lamps, cones in front (+z)
export function barrier(b, f, R) {
  const W = .84, n = 12; for (const y of [.036, .08]) for (let i = 0; i < n; i++) { pen.gloss(b, i & 1 ? 0xf2efe6 : RED); slab(b, -W / 2 + i * W / n, y, -.004, -W / 2 + (i + 1) * W / n, y + .024, .004, .0012); }
  for (let i = 0; i < 5; i++) { const x = (i / 4 - .5) * (W - .06); pen.iron(b, 0x3a3f42); post(b, x, .004, -.007, .008, .104, .006, .0012); slab(b, x - .009, 0, -.05, x + .009, .008, .042, .002); pen.iron(b, 0x24282a); post(b, x, .106, -.007, .014, .008, .014, .002); pen.lit(b, 0xffa030); turn(b, [[.007, .114], [.0095, .12], [.0085, .128], [0, .131]], 9, x, -.007); }
  for (let i = 0; i < 7; i++) { const x = (i / 6 - .5) * (W - .04) + (R() - .5) * .02, z = .1 + (R() - .5) * .03; pen.plain(f, 0x25282a, .9); slab(f, x - .017, 0, z - .017, x + .017, .004, z + .017, .002); for (const [y0, y1, c] of [[.004, .018, 0xe2622a], [.018, .029, 0xf4f1e8], [.029, .046, 0xe2622a]]) { const r = y => .0135 - (y - .004) * .225; pen.gloss(f, c); turn(f, [[r(y0), y0], [r(y1), y1]], 9, x, z); } }
}
// ---- the nest in the middle of that bridge: twigs and reed in a ring, soft inside, two of the eggs one can see
export function nest(b, f, R) {
  const N = 340; for (let i = 0; i < N; i++) {
    const a = R() * TAU, g = R() * TAU, q = sqrt(R()) * .055, r = .205 + cos(g) * q * 1.25, y = .046 + sin(g) * q * .82, l = .05 + R() * .085, t = a + PI / 2 + (R() - .5) * .75, up = (R() - .5) * .4, w = .0016 + R() * .0022, c = [cos(a) * r, max(w, y), sin(a) * r];
    pen.plain(b, [0xa98a55, 0x8a6b42, 0xc2a56b, 0x6f5638, 0x9d8f66, 0xd2bb82][R() * 6 | 0], .95); b.bar([c[0] - cos(t) * l / 2, max(w, c[1] - up * l / 2), c[2] - sin(t) * l / 2], [c[0] + cos(t) * l / 2, max(w, c[1] + up * l / 2), c[2] + sin(t) * l / 2], w);
  }
  pen.plain(b, 0xb79c66, .95); turn(b, [[0, .02], [.09, .024], [.17, .05]], 20); pen.plain(b, 0xe9e3d6, .95); for (let i = 0; i < 26; i++) { const a = R() * TAU, r = .1 + R() * .11, y = .05 + (r - .1) * .45, t = R() * TAU, l = .02 + R() * .02; b.tri([cos(a) * r, y, sin(a) * r], [cos(a) * r + cos(t) * l, y + .012, sin(a) * r + sin(t) * l], [cos(a) * r + cos(t + .5) * l, y + .004, sin(a) * r + sin(t + .5) * l], [0, 1, 0]); }
  for (const [x, z, a] of [[.112, .082, .4], [.134, .022, 1.3]]) { pen.gloss(f, 0xcfd8c4); f.at(x, .058, z, a, PI / 2 - .2); turn(f, Array.from({ length: 9 }, (_, i) => { const t = -PI / 2 + PI * i / 8; return [.0205 * cos(t) * (1 - .12 * sin(t)), .029 * sin(t)]; }), 14); f.t = null; }
}
// ---- folded from one sheet, as long as two hands: at the rim it is a paper boat, in the bay it is the largest ship
export function paperBoat(b, c = 0xfff8e8, k = 1) {
  const bow = [0, .092, .165], rear = [0, .092, -.165], k0 = [0, 0, -.085], k1 = [0, 0, .085], side = s => [s * .056, .058, 0], foot = s => [s * .03, .002, 0], both = (...p) => { const [q, r, t] = p.map(v => v.map(e => e * k)); b.tri(q, r, t); b.tri(q, t, r); };
  pen.plain(b, c, .9); for (const s of [-1, 1]) { both(bow, side(s), foot(s)); both(bow, foot(s), k1); both(rear, side(s), foot(s)); both(rear, foot(s), k0); const e = [0, .15, 0]; both(e, [s * .03, .05, 0], [0, .06, .085]); both(e, [s * .03, .05, 0], [0, .06, -.085]); } both(k0, k1, foot(1)); both(k0, k1, foot(-1));
}
// the stand they are given away at, 1.25 m long, its board towards +z
export function boatStand(b, f, R) {
  const W = .62, D = .19, H = .74, C = [0xfff8e8, 0xf6d9c8, 0xd6e6ea, 0xf7e7a8, 0xfff8e8]; pen.painted(b, 0x35647a); for (const x of [-W + .05, W - .05]) for (const z of [-D + .03, D - .03]) post(b, x, -.05, z, .05, H + .03, .05, .008); for (const z of [-D + .03, D - .03]) beam(b, [-W + .05, .2, z], [W - .05, .2, z], .03, .05, .006); for (const x of [-W + .05, W - .05]) beam(b, [x, .2, -D + .03], [x, .2, D - .03], .03, .05, .006);
  pen.deck(b); pen.deck(f); boards(b, f, -W - .03, -D - .02, W + .03, D + .02, H, R, .105, .024); pen.painted(b, 0x35647a); for (const z of [-D - .02, D + .02]) beam(b, [-W - .04, H + .012, z], [W + .04, H + .012, z], .016, .05, .004); for (const x of [-W - .04, W + .04]) beam(b, [x, H + .012, -D - .02], [x, H + .012, D + .02], .016, .05, .004);
  for (let i = 0; i < 5; i++) { f.at(-.47 + i * .19, H + .003, -.02 + (R() - .5) * .05, (R() - .5) * .5); paperBoat(f, C[i]); } f.at(.49, H, 0, .12); pen.plain(f, 0xf4efe2, .9); for (let i = 0; i < 6; i++) slab(f, -.075 + R() * .006, i * .0045, -.105 + R() * .006, .075 + R() * .006, .004 + i * .0045, .105 + R() * .006, .0005); f.t = null;
  // a stone keeps the wind off the paper
  pen.dressed(f, 0x8f8b80); ball(f, .49, H + .045, .01, .034, 9, .6);
  // a boat on a stick, so that one sees from afar what this is about
  pen.timber(b, 0x9a8468); post(b, -W + .05, H, -D + .03, .026, .95, .026, .004); f.at(-W + .05, H + .945, -D + .03, .6); paperBoat(f, RED, 2.2); f.t = null;
}
