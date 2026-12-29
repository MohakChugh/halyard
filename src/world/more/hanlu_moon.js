// What moves at the Moon Gate and on the slope below it: the bronze hares that run round the ring when somebody turns the dial, the moon that comes up in it, and the tea rope with its baskets.
import { rng, lerp, clamp, smooth, packRGB, lin } from '../../core/util.js';
import { add, pen, glow, skin, tube, curve, ball, boards, blend, chance, sin, cos, hypot, min, max, abs, floor, PI, TAU } from './hanlu_kit.js';
import { GATE, YAW, C, DEEP, at } from './hanlu_hills.js';
const WHITE = packRGB(lin('#ffffff')), [GX, GY, GZ] = GATE;

// ---- a bronze hare, 2.9 long at scale 1.7, that runs along +x with its back towards +y. pose 0: at full stretch, 1: all four feet together, 2: at full stretch, looking behind itself
function hare(b, pose, n) {
  const s = 1.7, P = l => l.map(p => p.map(v => v * s)), limb = (l, r, q = n) => { const f = n > 6 ? 3 : 1, c = f > 1 ? curve(l, f) : l, m = (c.length - 1) / (l.length - 1); tube(b, P(c), i => { const t = i / m, a = min(l.length - 2, floor(t)); return lerp(r[a], r[a + 1], t - a) * s; }, q, [0, 0, 1]); }, e = pose === 1 ? .16 : 0;
  pen(b, 'brass', 0xb88a3c, { rough: .34 });
  limb(pose === 1 ? [[-.92, .40, 0], [-.80, .52, 0], [-.52, .72, 0], [-.10, .78, 0], [.32, .64, 0], [.60, .62, 0], [.74, .66, 0]] : [[-1.14, .44, 0], [-1.0, .47, 0], [-.66, .53, 0], [-.16, .47, 0], [.32, .40, 0], [.66, .50, 0], [.80, .56, 0]], [.02, .20, .30, .23, .235, .17, .12], n + 2);
  const H = pose === 2 ? [[.92, .56, 0], [.74, .64, 0], [.52, .66, 0], [.36, .60, 0], [.29, .58, 0]] : [[.64, .56 + e, 0], [.80, .62 + e, 0], [1.02, .60 + e, 0], [1.20, .53 + e, 0], [1.26, .51 + e, 0]]; limb(H, [.05, .165, .155, .085, .02]);
  for (const z of [.09, -.09]) {
    limb(pose === 2 ? [[.78, .74, z], [1.0, .96, z * 1.6], [1.3, 1.06, z * 1.8]] : [[.80, .72 + e, z], [.54, .92 + e, z * 1.6], [.22, 1.0 + e, z * 1.8]], [.045, .085, .015], max(4, n - 2));
    if (pose === 1) { limb([[-.60, .54, z * 1.5], [-.38, .22, z * 1.8], [.02, .02, z * 1.6], [.36, -.10 - z, z * 1.6]], [.22, .115, .055, .035], max(4, n - 1)); limb([[.42, .50, z * 1.4], [.30, .20, z * 1.5], [.02, .0 + z, z * 1.4], [-.26, -.10 + z, z * 1.4]], [.13, .075, .05, .035], max(4, n - 1)); }
    else { limb([[-.76, .42, z * 1.5], [-1.04, .12, z * 1.8], [-1.42, -.02, z * 1.6], [-1.78, -.13 - z, z * 1.6]], [.22, .115, .055, .035], max(4, n - 1)); limb([[.52, .32, z * 1.4], [.86, .06, z * 1.5], [1.22, -.08 + z, z * 1.4], [1.5, -.12 + z, z * 1.4]], [.13, .075, .05, .035], max(4, n - 1)); }
  }
  if (n > 6) { ball(b, ...P([[pose === 1 ? -.95 : -1.18, .53, 0]])[0], .1 * s, 9, 6); pen(b, 'dark', 0x17130e); for (const z of [1, -1]) { const p = pose === 2 ? [.60, .72, z * .125] : [.94, .67 + e, z * .125]; ball(b, ...P([p])[0], .032 * s, 8, 5); } }
}
for (const i of [0, 1, 2]) { add('gateHare' + i, 900, b => hare(b, i, 9)); add('gateHareF' + i, 900, b => hare(b, i, 4)); }
// the moon itself, one metre in radius: plains of dust, craters with bright rims
const moon = b => {
  const R = rng(1969), K = Array.from({ length: 58 }, () => { const v = R() * 2 - 1, a = R() * TAU, q = Math.sqrt(1 - v * v); return [cos(a) * q, v, sin(a) * q, .05 + R() ** 2.2 * .24]; }), n = 96, m = 56, D = (i, j) => { const v = -cos(i / m * PI), q = Math.sqrt(max(0, 1 - v * v)), a = -j / n * TAU; return [cos(a) * q, v, sin(a) * q]; };
  const S = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n }, (_, j) => { const p = D(i, j); let h = 0, c = .16 + .56 * smooth(.36, .60, chance(p[0] * 1.6 + 4, p[1] * 1.6, p[2] * 1.6) + .16 * (chance(p[0] * 5, p[1] * 5, p[2] * 5) - .5)) + .22 * chance(p[0] * 11, p[1] * 11, p[2] * 11); for (const k of K) { const d = hypot(p[0] - k[0], p[1] - k[1], p[2] - k[2]) / k[3]; if (d < 1.5) { h += (d < 1 ? -.24 * (1 - d * d) : 0) * k[3] + .09 * k[3] * Math.exp(-(((d - 1) / .16) ** 2)); c += .30 * Math.exp(-(((d - 1) / .22) ** 2)) - (d < .85 ? .14 : 0); } } return [p.map(e => e * (1 + h)), clamp(c, 0, 1)]; }));
  b.scan('rock', 0xe8dcc0, { own: true, size: 7, wear: 0, rough: .95 }); skin(b, S.map(r => r.map(q => q[0])), { wrap: 1, dye: (i, j) => blend(0xb4ab96, 0xfff4da, S[i][j][1]) });
};
add('moonOrb', 3000, moon);

// ---- the tea rope: one rope that runs round a wheel at both ends with a basket every so often, and a second one without, for whoever is in a hurry
const TOP = [...at(14, 15.4), GY + 2.95], BOTTOM = [-647.5, -4312], SAG = 21, HALF = 1.3, FAST = 2.5, PX = 3.35;
export const ropeY = (k, u) => lerp(TOP[2], k.h(...BOTTOM) + 3.0, u) - SAG * 4 * u * (1 - u), ropeAt = (k, u, x = 0, y = 0) => [lerp(TOP[0], BOTTOM[0], u) + x, ropeY(k, u) + y, lerp(TOP[1], BOTTOM[1], u)];
export const FLOOR = [TOP[0], GY, TOP[1]], SLIDE = k => Array.from({ length: 25 }, (_, i) => ropeAt(k, .003 + i / 24 * .991, FAST, -2.1));
// the frame at one end. down: how far below its floor the ground lies in front, dir: which way the ropes leave
function station(b, down, dir) {
  const R = rng(3 + down), z = v => v * dir, post = (x, zz, y0, y1, w = .2) => { pen(b, 'timber', blend(0x6f4a30, 0x8a6a48, R())); b.bar([x, y0, z(zz)], [x, y1, z(zz)], w, w); };
  for (const x of [-PX, PX]) { post(x, 0, -.4, 3.75, .26); pen(b, 'timber', 0x6a4830); b.bar([x, .1, z(-2.6)], [x, 3.4, z(-.1)], .18, .18); b.bar([x, 3.3, z(0)], [x, 3.3, z(1.9)], .15, .15); b.bar([x, 2.1, z(.05)], [x, 3.25, z(1.6)], .12, .12); pen(b, 'iron', 0x3a3a38); for (const y of [.5, 2.0, 3.2]) b.cyl([x - .17, y, 0], [x + .17, y, 0], .035, .035, 6, 3); }
  pen(b, 'timber', 0x7e2c20); b.bar([-3.85, 3.72, 0], [3.85, 3.72, 0], .28, .30); b.bar([-3.6, 3.36, z(1.7)], [3.6, 3.36, z(1.7)], .16, .18); for (const s of [1, -1]) b.bar([s * PX, 2.7, z(-.05)], [s * 2.3, 3.62, z(-.05)], .12, .12);
  // a small roof of boards against the rain, the axle of the wheel, the anchor of the fast rope with its thimble and shackle
  for (const s of [1, -1]) for (let i = 0; i < 12; i++) { pen(b, 'plank', blend(0x7a6248, 0x9a8468, R()), { moss: .3 }); const x0 = -4.0 + i * .667; b.quad([x0, 4.55 - .02 * R(), z(.0)], [x0 + .65, 4.55, z(.0)], [x0 + .65, 4.02, z(s * 1.15)], [x0, 4.02 - .02 * R(), z(s * 1.15)], null, s * dir > 0 ? [0, 1, .4 * s * dir] : [0, 1, .4 * s * dir]); b.quad([x0, 3.99, z(s * 1.15)], [x0 + .65, 3.99, z(s * 1.15)], [x0 + .65, 4.51, 0], [x0, 4.51, 0], null, [0, -1, 0]); }
  pen(b, 'timber', 0x6a4830); for (const x of [-PX, -1, 1, PX]) for (const s of [1, -1]) b.bar([x, 4.48, 0], [x, 3.94, z(s * 1.15)], .08, .08); for (const x of [-PX, PX]) b.bar([x, 3.8, 0], [x, 4.5, 0], .14, .14);
  pen(b, 'iron', 0x44423c); b.cyl([0, 2.5, z(-.0)], [0, 3.62, z(-.0)], .055, .055, 10, 2); b.box(-.22, 3.42, -.22, .22, 3.60, .22); b.cyl([FAST, 2.95, z(-.12)], [FAST, 2.95, z(.12)], .09, .09, 10, 3); b.bar([FAST, 2.95, 0], [FAST, 3.60, 0], .06, .06); pen(b, 'rope', 0x9a845a); for (let i = 0; i < 5; i++) tube(b, Array.from({ length: 9 }, (_, q) => [FAST + cos(q / 8 * TAU) * .055, 2.95 + sin(q / 8 * TAU) * .055, z(.22 + i * .05)]), .016, 5, [0, 0, 1]);
}
const wheel = b => { pen(b, 'timber', 0x6a4830); tube(b, Array.from({ length: 33 }, (_, i) => [cos(i / 32 * TAU) * (HALF - .05), 0, sin(i / 32 * TAU) * (HALF - .05)]), .075, 7); pen(b, 'plank', 0x8a6844); for (let i = 0; i < 4; i++) { const a = i / 4 * PI, x = cos(a) * (HALF - .1), y = sin(a) * (HALF - .1); b.bar([-x, 0, -y], [x, 0, y], .11, .07); } pen(b, 'iron', 0x3a3a38); b.cyl([0, -.12, 0], [0, .12, 0], .16, .16, 12, 3); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; b.bar([cos(a) * (HALF - .02), -.10, sin(a) * (HALF - .02)], [cos(a) * (HALF - .02), .10, sin(a) * (HALF - .02)], .03, .03); } };
add('teaWheel', 700, wheel); add('teaBasketF', 900, b => { pen(b, 'straw', 0xb89a62); b.lathe([[.2, 0], [.36, .48], [0, .52]], 6); b.bar([0, .5, 0], [0, 1.2, 0], .03); });
// one sits here among sacks of leaves at the end of a ride: a heap, a bench, a scale
const sacks = b => {
  const R = rng(12), pinch = u => 1 - .93 * abs(u) ** 5;
  for (let i = 0; i < 26; i++) {
    const a = R() * TAU, r = R() ** .7 * 2.3, x = cos(a) * r * 1.25, z = sin(a) * r, y = max(0, .85 - r * .4) + R() * .06, t = R() * PI, l = .52 + R() * .1, w = .30 + R() * .05, f = R() * 6; pen(b, 'cloth', blend(0x9a8152, 0x7c6a48, R()));
    skin(b, Array.from({ length: 10 }, (_, i) => Array.from({ length: 12 }, (_, j) => { const u = i / 4.5 - 1, g = -j / 11 * TAU, k = pinch(u), wide = 1 + .10 * u * u + .035 * sin(u * 17 + f), X = u * l, Y = .17 + sin(g) * .19 * k * (1 + .08 * sin(j * 2.1 + u * 9 + f)), Z = cos(g) * w * wide; return [x + X * cos(t) + Z * sin(t), y + Y, z - X * sin(t) + Z * cos(t)]; })));
  }
};
export function rope(k) {
  const hB = k.h(...BOTTOM), [tx, tz] = TOP; k.slide = SLIDE(k);
  k.shape(b => { station(b, 7, 1); const R = rng(8); pen(b, 'timber', 0x6a4830); for (const x of [-2.7, 0, 2.7]) b.bar([x, -.22, -.6], [x, -.22, 7.4], .16, .22); boards(b, 6.2, -.6, 7.4, .02, R, 0x9a7a52, .2, .05); for (const x of [-2.7, 2.7]) for (const z of [4.4, 7.1]) { const g = k.h(tx + x, tz + z) - GY - .3; pen(b, 'timber', 0x64503a, { moss: .4 }); b.bar([x, g, z], [x, -.3, z], .2, .2); pen(b, 'stone', 0x9a9484, { moss: .6 }); b.box(x - .35, g - .2, z - .35, x + .35, g + .35, z + .35, 'b'); } for (const z of [4.4, 7.1]) { const g = max(...[-2.7, 2.7].map(x => k.h(tx + x, tz + z) - GY)) + .4; pen(b, 'timber', 0x64503a); b.bar([-2.7, g, z], [2.7, -.5, z], .12, .12); b.bar([2.7, g, z], [-2.7, -.5, z], .12, .12); } pen(b, 'timber', 0x7a5636); for (const x of [-3.05, 3.05]) { for (const z of [2.6, 5, 7.3]) b.bar([x, 0, z], [x, 1.02, z], .09, .09); for (const y of [.55, 1.0]) b.bar([x, y, 2.6], [x, y, 7.3], .07, .07); } }, tx, GY, tz, 45, [[260, b => { station(b, 7, 1); pen(b, 'plank', 0x9a7a52); b.box(-3.1, -.25, -.6, 3.1, .02, 7.4); }]]);
  k.shape(b => { station(b, 7, -1); pen(b, 'plank', 0x8a6a48); for (let i = 0; i < 9; i++) b.box(-3.2, -.12, -1 + i * .5, 3.2, .05, -.54 + i * .5, 'b'); }, BOTTOM[0], hB, BOTTOM[1], 45, [[260, b => station(b, 7, -1)]]);
  k.shape(b => { b.s(0x5a5248, .8, .1, 21); for (const x of [-HALF, HALF, FAST]) { const n = 60; for (let i = 0; i < n; i++) { const p = ropeAt(k, i / n, x), q = ropeAt(k, (i + 1) / n, x); b.cyl([p[0] - tx, p[1] - 200, p[2] + 4700], [q[0] - tx, q[1] - 200, q[2] + 4700], x === FAST ? .028 : .022, x === FAST ? .028 : .022, 5, 0); } } }, tx, 200, -4700, 460);
  // solid: the platform, posts, the lower frame
  k.box(tx, tz + 3.4, 6.2, 8, 0, GY - .3, GY + .02); for (const x of [-PX, PX]) { k.box(tx + x, tz, .4, .4, 0, GY - .5, GY + 3.9); k.box(BOTTOM[0] + x, BOTTOM[1], .4, .4, 0, hB - .5, hB + 3.9); k.box(tx + x * .91, tz + 4.95, .16, 4.8, 0, GY, GY + 1.04); } k.box(tx, tz, 8, 2.4, 0, GY + 3.95, GY + 4.4); k.box(BOTTOM[0], BOTTOM[1], 8, 2.4, 0, hB + 3.95, hB + 4.4);
  k.shape(sacks, BOTTOM[0] + FAST, hB, BOTTOM[1] - 3.8, 40, [[140, null]]); k.disc(BOTTOM[0] + FAST, BOTTOM[1] - 3.8, 2.4, hB - 1, hB + .55, 9); k.lamp(tx, GY + 3.2, tz + .8, .5, 11); k.lamp(BOTTOM[0], hB + 3.2, BOTTOM[1] - .8, .5, 11); k.bare(BOTTOM[0], BOTTOM[1], 8); k.bare(tx, tz + 8, 9);
  k.who(tx - 2.2, GY + .02, tz - 1.2, .3, 'hip'); k.who(BOTTOM[0] - 2.4, hB + .05, BOTTOM[1] + 1.2, 3.4, 'look'); for (const [x, z] of [[-2.5, 2.2], [-1.9, 3], [2.5, 1.6]]) k.put('teaBasket', tx + x, GY + .02, tz + z, x); for (const [x, z] of [[-4.2, 1], [-3.9, 2.1], [4.1, 1.2], [4.4, 0]]) k.put('teaBasket', BOTTOM[0] + x, k.h(BOTTOM[0] + x, BOTTOM[1] + z), BOTTOM[1] + z, x);
}

// ---- everything that moves here
const T = 38, NOTES = [262, 294, 330, 392, 440, 524, 440, 392, 330, 392, 440, 524, 588, 660, 588, 524, 440, 524, 588, 660, 784, 880, 784, 660, 588, 660, 784, 1048];
export class Hills {
  constructor(G, A) {
    this.G = G; this.k = A.k; const d = (n, f, c) => G.props.dynamic(n, f, c); this.h = [0, 1, 2].map(i => d('gateHare' + i, 'gateHareF' + i, 32)); this.m = d('moonOrb', null, 1); this.b = d('teaBasket', 'teaBasketF', 26); this.w = d('teaWheel', null, 2); this.a = 0; this.run = -1; this.s = 0; this.old = []; this.q = [0, 0, 0, 0]; this.p = [0, 0, 0, 0];
    this.L = hypot(TOP[1] - BOTTOM[1], ropeY(this.k, 0) - ropeY(this.k, 1)) * 1.002; A.acts.moondial = () => this.turn();
  }
  // somebody turns the dial: one face of the moon after the other lights up, the hares begin to run, and in the ring the moon comes up
  turn() { const { G } = this, me = this; let n = 0; this.run = 0; return { update(dt) { const t = me.run, u = t / .5; while (n < 28 && n < u) { const v = (n + 1) / 28; G.audio.note('chime', NOTES[n], 3.2, { at: { x: GX, y: GY + 20, z: GZ }, v: .5 + v * .3, ref: 30 }); for (const s of [1, -1]) { const g = PI / 2 - s * (n + .5) / 28 * TAU, y = C + sin(g) * 33.9; if (y < -1) continue; const [x, z] = at(cos(g) * 33.9, s * (DEEP + .5)); G.fx.add(4, x, GY + y, z, 0, 0, 0, 1.5, T - 4 - t, [2.6, 2.1, 1.35], .55); } n++; if (n === 28) { G.audio.note('gong', 98, 9, { at: { x: GX, y: GY + 30, z: GZ }, v: .8, ref: 60 }); G.fx.wave({ x: GX, y: GY + C, z: GZ }, 8, 27, 1.6, [.8, .7, .45], { x: sin(YAW), y: 0, z: cos(YAW) }); } } return t > T; }, stop() { me.run = max(me.run, T - 5); } }; }
  update(dt, t, c) {
    const { G, q, p, k } = this, far = hypot(c.x - GX, c.z - GZ); if (this.run >= 0 && (this.run += dt) > T) this.run = -1; const r = this.run, on = r >= 0;
    // hares: in one round they come back to where they were
    if (far < 900) {
      const turn = on ? TAU * smooth(2.5, T - 3, r) : 0, v = on ? min(1, smooth(2.5, 7, r) - smooth(T - 9, T - 3, r)) : 0, beat = on ? r * 5.2 : 0;
      for (const s of [1, -1]) for (let i = 0; i < 16; i++) {
        const g = (i + .5) / 16 * TAU + turn, hop = v > .05 && (beat + i * .37) % 1 > .5 ? 1 : 0, rr = 29.35 - (v > .05 ? abs(sin((beat + i * .37) * PI)) * .55 * v : 0), [x, z] = at(cos(g) * rr, s * (DEEP + .3)); q[0] = x; q[1] = GY + C + sin(g) * rr; q[2] = z; q[3] = YAW + (s < 0 ? PI : 0); if (q[1] < GY - 2) continue;
        const kind = hop ? 1 : s < 0 && i === 13 ? 2 : 0; this.h[kind].push(q, q, WHITE, .4, hypot(c.x - x, c.y - q[1], c.z - z) > 34, 1, 0, s * (g + PI / 2)); if (v > .3 && far < 260 && G.R() < dt * 2.2) G.fx.add(4, x, q[1], z, 0, 0, 0, .10 + G.R() * .1, .9, [2.4, 1.7, .7], .8);
      }
    }
    for (const h of this.h) h.flush();
    // the moon
    if (on && far < 3000) { const z = smooth(0, 14.5, r) * (1 - smooth(T - 6, T - .6, r)), e = max(.01, z) * 11.5; q[0] = GX; q[1] = GY + C + .5 * sin(r * .8) * z; q[2] = GZ; q[3] = r * .12; this.m.push(q, q, WHITE, .5, false, e, .2, .1); const P = { x: GX, y: q[1], z: GZ }; G.fx.orb(P, e * 1.5, [.5, .44, .30].map(v => v * z), 1, .35); for (const [a, y, b] of [[0, .4, 1.7], [0, .4, -1.7], [1.7, .2, 0], [-1.7, .2, 0]]) G.fx.light({ x: P.x + a * e, y: P.y + y * e, z: P.z + b * e }, [7 * z, 6 * z, 4 * z], 40, 1); }
    this.m.flush();
    // the baskets: full ones come down on one side, empty ones go up on the other
    this.s = (this.s + dt * 1.9) % (this.L * 2 + TAU * HALF); const mid = hypot(c.x - TOP[0], c.z + 4700); if (mid < 1500) {
      const L = this.L, W = PI * HALF, all = 2 * L + 2 * W, n = 24; for (let i = 0; i < n; i++) { let s = (this.s + i * all / n) % all, x, y, z, a; if (s < L) { const u = s / L; x = -HALF; y = ropeY(k, u); z = lerp(TOP[1], BOTTOM[1], u); a = 0; } else if ((s -= L) < W) { const g = s / HALF; x = -cos(g) * HALF; z = BOTTOM[1] + sin(g) * HALF; y = ropeY(k, 1); a = g; } else if ((s -= W) < L) { const u = 1 - s / L; x = HALF; y = ropeY(k, u); z = lerp(TOP[1], BOTTOM[1], u); a = PI; } else { const g = (s - L) / HALF; x = cos(g) * HALF; z = TOP[1] - sin(g) * HALF; y = ropeY(k, 0); a = PI + g; }
        q[0] = lerp(TOP[0], BOTTOM[0], clamp((z - TOP[1]) / (BOTTOM[1] - TOP[1]))) + x; q[1] = y - 1.3; q[2] = z; q[3] = a; this.b.push(q, q, WHITE, .4, hypot(c.x - q[0], c.y - y, c.z - z) > 90, 1, .10 * sin(t * 1.3 + i * 2), .06 * sin(t * .9 + i)); }
      for (const [x, z, y] of [[TOP[0], TOP[1], ropeY(k, 0)], [BOTTOM[0], BOTTOM[1], ropeY(k, 1)]]) { q[0] = x; q[1] = y; q[2] = z; q[3] = this.s / HALF; this.w.push(q, q, WHITE, .4, false); }
    }
    this.b.flush(); this.w.flush(); void p;
  }
}
