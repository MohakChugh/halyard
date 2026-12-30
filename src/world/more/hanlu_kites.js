// The large kites over Kite Hill: a carp of cloth, a swallow, a sun, a box with lights in it and a long centipede of drums. Shapes first, then how they stand in the wind.
import { lerp, smooth, packRGB, lin } from '../../core/util.js';
import { add, pen, glow, skin, tube, curve, plate, blend, sin, cos, hypot, min, max, PI, TAU } from './hanlu_kit.js';
import { REELS } from './hanlu_harbour.js';
import { FLYERS, WIND } from './hanlu_kiteyard.js';
const FAR = 2600, RED = 0xc8321f, GOLD = 0xe8b040, CREAM = 0xf0e6d0, INK = 0x1c1a24, TEAL = 0x2a8a86, BLUE = 0x2f5fa8;
// a piece of cloth over sticks, drawn in the plane of x and y: outline and colour, a little in front of what lies under it
const patch = (b, c, pts, z = 0) => { pen(b, 'cloth', c); plate(b, [0, 0, z], [1, 0, 0], [0, 1, 0], pts, .012); };
const both = f => { f(1); f(-1); };
const round8 = (x, y, r, n = 20, k = 1) => Array.from({ length: n }, (_, i) => [x + cos(i / n * TAU) * r, y + sin(i / n * TAU) * r * k]);
// ---- the carp: six pieces of a wind sock, head at +z, each two metres long
const CARP = [[1.0, .82, .9], [1.16, 1.12, 1.3], [1.1, 1.0, 1.15], [.86, .74, .84], [.56, .46, .52], [.32, .16, .2]];
const carp = (i, fine) => b => {
  const [r0, r1, k] = CARP[i], n = fine ? 26 : 8, m = fine ? 9 : 2, P = Array.from({ length: m + 1 }, (_, q) => Array.from({ length: n }, (_, j) => { const t = q / m, a = -j / n * TAU, r = lerp(r1, r0, t) * (i === 0 && t > .8 ? 1 - (t - .8) * .5 : 1); return [cos(a) * r * .72, sin(a) * r * (1 + (k - 1) * .4), lerp(-1.12, 1.12, t)]; }));
  pen(b, 'cloth', RED); skin(b, P, { wrap: 1, tint: (q, j) => { const a = j / n * TAU, up = sin(-a - TAU / n / 2), scale = (q + (j & 1)) % 2; return i === 0 && q > m * .55 ? blend(CREAM, RED, .12) : up < -.45 ? CREAM : blend(scale ? RED : 0xe8623a, up > .7 ? 0x7a1a14 : 0xe89a4a, up > .7 ? .5 : .18); } });
  if (i === 0) { both(s => { b.at(s * .66, .28, .62, s * PI / 2 * .92, PI / 2); pen(b, 'cloth', CREAM); b.lathe([[.34, 0], [.34, .05], [0, .08]], 18); pen(b, 'cloth', INK); b.lathe([[.2, .07], [.18, .1], [0, .11]], 16); pen(b, 'cloth', 0xffffff); b.lathe([[.05, .11], [0, .125]], 8, .06, .06); b.at(); pen(b, 'cloth', GOLD); tube(b, curve([[s * .3, -.5, 1.12], [s * .7, -.7, 1.5], [s * .9, -1.2, 1.7]], 5), i => .05 - i * .003, 5); }); pen(b, 'bamboo', 0xb09a58); tube(b, Array.from({ length: 19 }, (_, j) => { const a = j / 18 * TAU; return [cos(a) * .66, sin(a) * .92, 1.1]; }), .035, 6); }
  if (i === 1) both(s => { pen(b, 'cloth', GOLD); skin(b, Array.from({ length: 4 }, (_, q) => Array.from({ length: 6 }, (_, j) => { const u = q / 3, v = j / 5; return [s * (.75 + u * 1.5), -.3 - u * .55 + sin(v * 9) * .05, .7 - v * 1.1 - u * .8]; })), { tint: (q, j) => j & 1 ? GOLD : RED }); });
  if (i === 1 || i === 2) { pen(b, 'cloth', GOLD); const h = i === 1 ? [0, .9] : [.9, .1]; skin(b, [0, 1].map(q => Array.from({ length: 7 }, (_, j) => { const v = j / 6; return [0, 1.05 + q * lerp(h[1], h[0], v) + sin(v * 9) * .03, -1.1 + v * 2.2]; })), { tint: (_, j) => j & 1 ? GOLD : RED }); }
  if (i === 5) both(s => { pen(b, 'cloth', RED); skin(b, Array.from({ length: 5 }, (_, q) => Array.from({ length: 5 }, (_, j) => { const u = q / 4, v = j / 4; return [sin(u * 3 + j) * .06, s * (.1 + u * (1.4 - v * .5)) - .0, -.9 - u * 1.5 + v * .3 + (s > 0 ? 0 : .2)]; })), { tint: (q, j) => (q + j) & 1 ? RED : GOLD }); });
};
for (let i = 0; i < 6; i++) { add('kiCarp' + i, FAR, carp(i, 1)); add('kiCarpF' + i, FAR, carp(i, 0)); }
// ---- the swallow, seven metres from tip to tip, painted like porcelain
const swallow = b => {
  const wing = s => [[0, 1.1], [s * .8, 1.5], [s * 2.2, 1.55], [s * 3.6, 1.05], [s * 3.5, .7], [s * 2.0, .55], [s * .6, .1], [0, -.2]].map(p => p), body = [[0, 2.3], [.42, 2.0], [.5, 1.5], [.42, .4], [.2, -.9], [0, -1.2], [-.2, -.9], [-.42, .4], [-.5, 1.5], [-.42, 2.0]];
  both(s => { const W = wing(s); patch(b, INK, s > 0 ? W.slice().reverse() : W); patch(b, BLUE, (s > 0 ? W.slice().reverse() : W).map(([x, y]) => [s * 1.9 + (x - s * 1.9) * .86, .95 + (y - .95) * .72]), .02); for (let i = 0; i < 4; i++) { patch(b, i & 1 ? GOLD : CREAM, round8(s * (1.0 + i * .66), 1.12 - i * .03, .27 - i * .03), .04); patch(b, i & 1 ? RED : TEAL, round8(s * (1.0 + i * .66), 1.12 - i * .03, .15 - i * .02), .06); } const T = [[0, -.8], [s * .5, -1.0], [s * 1.5, -3.2], [s * 1.25, -3.3], [s * .3, -1.9]]; patch(b, INK, s > 0 ? T.slice().reverse() : T); patch(b, RED, (s > 0 ? T.slice().reverse() : T).map(([x, y]) => [s * .62 + (x - s * .62) * .66, -2 + (y + 2) * .8]), .02); });
  patch(b, INK, body, .05); patch(b, CREAM, body.map(([x, y]) => [x * .74, .5 + (y - .5) * .86]), .07); for (let i = 0; i < 4; i++) patch(b, [RED, GOLD, TEAL, RED][i], round8(0, 1.0 - i * .46, .24 - i * .035), .09); both(s => { patch(b, CREAM, round8(s * .2, 1.98, .15), .09); patch(b, INK, round8(s * .2, 1.98, .08), .11); }); patch(b, GOLD, [[0, 2.62], [-.13, 2.2], [.13, 2.2]], .09);
  pen(b, 'bamboo', 0xa88a50); b.bar([0, 2.2, -.05], [0, -1.2, -.05], .05); both(s => { b.bar([0, 1.2, -.05], [s * 3.5, 1.0, -.05], .045); b.bar([0, -.8, -.05], [s * 1.4, -3.2, -.05], .035); });
  for (const x of [-.18, 0, .18]) { pen(b, 'cloth', x ? RED : GOLD); skin(b, Array.from({ length: 13 }, (_, i) => [0, 1].map(j => [x + sin(i * .55 + x * 9) * .16 + (j - .5) * .16, -1.2 - i * .36, -.1 - i * .12 + cos(i * .7) * .1]))); }
};
// ---- the sun, five metres across, with a face
const sun = b => {
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, l = i & 1 ? 2.75 : 2.3, w = .19, q = (g, r) => [cos(g) * r, sin(g) * r]; patch(b, i & 1 ? RED : GOLD, [q(a, l), q(a + w, 1.5), q(a - w, 1.5)], -.01); }
  patch(b, RED, round8(0, 0, 1.68, 36)); patch(b, GOLD, round8(0, 0, 1.52, 36), .02); patch(b, 0xf4c860, round8(0, .02, 1.2, 32), .04); both(s => { patch(b, CREAM, round8(s * .5, .35, .3, 18, .62), .06); patch(b, INK, round8(s * .47, .34, .15), .08); patch(b, RED, [[s * .95, .82], [s * .5, .98], [s * .14, .78], [s * .5, .86]].slice()[s > 0 ? 'slice' : 'reverse'](), .06); patch(b, 0xe8784a, round8(s * .82, -.25, .24), .06); }); patch(b, 0xe89a3a, [[0, .3], [-.16, -.16], [.16, -.16]], .06); patch(b, RED, [[-.6, -.45], [-.3, -.72], [0, -.82], [.3, -.72], [.6, -.45], [0, -.6]], .06);
  pen(b, 'bamboo', 0xa88a50); for (let i = 0; i < 4; i++) { const a = i / 4 * PI; b.bar([cos(a) * 2.3, sin(a) * 2.3, -.05], [-cos(a) * 2.3, -sin(a) * 2.3, -.05], .045); } both(s => { pen(b, 'cloth', s > 0 ? GOLD : RED); skin(b, Array.from({ length: 15 }, (_, i) => [0, 1].map(j => [s * .9 + sin(i * .5 + s) * .2 + (j - .5) * .26, -1.5 - i * .4, -.1 - i * .14]))); });
};
// ---- a box of paper with a lamp in it
const box = b => { for (const y of [-1.3, .5]) for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4, c = a + PI / 2, r = 1.25; glow(b, k & 1 ? 0xf0b040 : 0xe0502a, .55); b.quad([cos(a) * r, y, sin(a) * r], [cos(c) * r, y, sin(c) * r], [cos(c) * r, y + .85, sin(c) * r], [cos(a) * r, y + .85, sin(a) * r]); } pen(b, 'bamboo', 0xa88a50); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4, c = a + PI / 2; b.bar([cos(a) * 1.27, -1.35, sin(a) * 1.27], [cos(a) * 1.27, 1.4, sin(a) * 1.27], .06); for (const y of [-1.3, -.45, .5, 1.35]) b.bar([cos(a) * 1.27, y, sin(a) * 1.27], [cos(c) * 1.27, y, sin(c) * 1.27], .04); b.bar([cos(a) * 1.27, 0, sin(a) * 1.27], [cos(a + PI) * 1.27, 0, sin(a + PI) * 1.27], .035); } pen(b, 'cloth', RED); skin(b, Array.from({ length: 11 }, (_, i) => [0, 1].map(j => [sin(i * .6) * .2 + (j - .5) * .24, -1.35 - i * .4, 0]))); };
// ---- the centipede: a head with horns and a row of drums, each with two feathers
const drum = b => { patch(b, GOLD, round8(0, 0, .82, 22)); patch(b, TEAL, round8(0, 0, .72, 22), .02); patch(b, CREAM, round8(0, 0, .42, 18), .04); patch(b, RED, round8(0, 0, .26, 14), .06); pen(b, 'bamboo', 0xa88a50); b.bar([-1.7, 0, -.04], [1.7, 0, -.04], .035); both(s => { pen(b, 'cloth', CREAM); plate(b, [s * 1.95, 0, 0], [s, 0, 0], [0, 1, 0], [[-.3, 0], [-.1, .16], [.4, 0], [-.1, -.16]], .012); }); };
const drake = b => { patch(b, RED, [[-1.05, -.5], [-.6, -1.0], [.6, -1.0], [1.05, -.5], [1.15, .4], [.7, 1.0], [-.7, 1.0], [-1.15, .4]]); patch(b, GOLD, round8(0, .05, .82, 22, .9), .03); both(s => { patch(b, CREAM, round8(s * .45, .34, .3), .06); patch(b, INK, round8(s * .42, .3, .15), .09); patch(b, TEAL, [[s * .1, .75], [s * .8, .95], [s * .9, .7], [s * .3, .62]][s > 0 ? 'slice' : 'reverse'](), .07); pen(b, 'cloth', GOLD); tube(b, curve([[s * .5, .95, 0], [s * .8, 1.6, -.1], [s * .6, 2.1, -.2]], 5), i => .1 - i * .008, 6); pen(b, 'cloth', TEAL); tube(b, curve([[s * .5, -.4, .1], [s * 1.3, -.9, .3], [s * 1.5, -1.9, .1], [s * 1.9, -2.5, 0]], 5), i => .05 - i * .002, 5); }); patch(b, RED, [[-.6, -.3], [-.3, -.62], [.3, -.62], [.6, -.3]], .06); patch(b, CREAM, [[-.42, -.32], [-.28, -.5], [.28, -.5], [.42, -.32]], .08); both(s => patch(b, INK, round8(s * .14, -.08, .07, 10), .07)); };
for (const [n, f] of [['kiSwallow', swallow], ['kiSun', sun], ['kiBox', box], ['kiDrum', drum], ['kiDrake', drake]]) add(n, FAR, f);

// the swing that hangs under the carp: a board with a cushion on two ropes, bells on the corners. (0, 0, 0) is .45 under the seat
add('kiSeat', 500, b => { pen(b, 'lacquer', 0xa82a1c); b.box(-.62, .34, -.24, .62, .40, .24); pen(b, 'cloth', 0xe0b050); b.box(-.46, .40, -.2, .46, .45, .2); pen(b, 'rope', 0xcbb88a); both(s => { tube(b, curve([[s * .56, .37, 0], [s * .56, 1.6, 0], [s * .3, 2.6, .05], [s * .1, 3.3, .1]], 4), .022, 6); pen(b, 'brass', GOLD); for (const z of [-.18, .18]) b.lathe([[.045, .22], [.04, .27], [.018, .31], [0, .33]], 8, s * .56, z); pen(b, 'rope', 0xcbb88a); }); pen(b, 'cloth', RED); for (let i = -4; i < 5; i++) b.tri([i * .13 - .05, .345, .245], [i * .13 + .05, .345, .245], [i * .13, .2, .25]); });
const tone = h => packRGB(lin(h)), WHITE = tone('#ffffff'), DRUMS = 15;
export class Kites {
  constructor(G, A) {
    const { k } = A; this.G = G; const D = (a, c, n) => G.props.dynamic(a, c, n); this.d = { sw: D('kiSwallow', null, 1), sun: D('kiSun', null, 1), box: D('kiBox', null, 1), drum: D('kiDrum', null, DRUMS), drake: D('kiDrake', null, 1), seat: D('kiSeat', null, 1), carp: CARP.map((_, i) => D('kiCarp' + i, 'kiCarpF' + i, 1)) };
    this.reel = REELS.map(([x, z]) => [x, k.h(x, z) + 1.15, z]); this.L = [120, 5, 118, 104, 146]; this.ride = 0; this.rt = 0; this.q = [0, 0, 0, 0]; this.A = { x: 0, y: 0, z: 0 }; this.B = { x: 0, y: 0, z: 0 }; this.C = { x: 0, y: 0, z: 0 }; this.P = [0, 0, 0]; this.row = Array.from({ length: DRUMS }, () => [0, 0, 0]);
    // the small ones hang on the raised right hand of whoever flies them
    this.fly = [0, 1, 2, 3].map(v => D('kiFly' + v, null, 2)); this.d.fly = this.fly; this.d.tail = D('kiTail', null, FLYERS.length); this.hand = FLYERS.map(([x, z]) => [x - .33 * cos(WIND) + .13 * sin(WIND), k.h(x, z) + 1.72, z + .33 * sin(WIND) + .13 * cos(WIND)]);
    A.paths.carp = t => this.up(t); this.seat = [0, 0, 0, 0];
  }
  // where kite i stands at second t with that much line; the wind comes from the sea and turns a little
  at(i, t, L, o) { const [x, y, z] = this.reel[i], w = -2.5 + .16 * sin(t * .11 + i) + (i - 2) * .13 + .10 * sin(t * .37 + i * 2.1), e = .92 + .10 * sin(t * .29 + i * 1.7) + (i & 1) * .09, c = cos(e) * L; o[0] = x + sin(w) * c; o[1] = y + sin(e) * L + 2.2 * sin(t * .8 + i) * min(1, L / 90); o[2] = z + cos(w) * c; o[3] = w; return o; }
  // on the swing under the carp, which waits close over its reel: up on its line, over the harbour for a while, and down again
  up(t) { if (t > 78) return null; this.ride = 1; this.rt = t; this.hang(this.line(t)); const s = this.seat; return [s[0], s[1], s[2], s[3], this.sw * .5, .05 * sin(t * 1.1)]; }
  // where the swing is while the carp stands on L metres of line; it looks out over the town
  hang(L) { const o = this.at(1, this.t ?? 0, L, this.P), s = this.seat, w = this.sw = .16 * sin((this.t ?? 0) * 1.5) * min(1, L / 40); s[0] = o[0] - sin(o[3]) * w * 3; s[1] = max(o[1] - 3.55, this.reel[1][1] - .75); s[2] = o[2] - cos(o[3]) * w * 3; s[3] = o[3]; return s; }
  line(t) { return lerp(5, 132, smooth(0, 18, t) * (1 - smooth(62, 77, t))); }
  string(a, p, k = 1) { const { A, B, C } = this, F = this.G.fx, col = [.85, .82, .75]; A.x = a[0]; A.y = a[1]; A.z = a[2]; C.x = p[0]; C.y = p[1]; C.z = p[2]; const s = hypot(p[0] - a[0], p[1] - a[1], p[2] - a[2]) * .035 * k; B.x = (A.x + C.x) / 2; B.y = (A.y + C.y) / 2 - s; B.z = (A.z + C.z) / 2; F.ray(A, B, .014, col, 3, -.7); F.ray(B, C, .014, col, 3, -.7); }
  update(dt, t, c) {
    this.t = t; const { d, q, P } = this, far = hypot(c.x - 700, c.z - 1890) > 2400; if (far) { for (const k in d) (Array.isArray(d[k]) ? d[k] : [d[k]]).forEach(o => o.flush()); return; } const near = hypot(c.x - 700, c.z - 1890) < 420;
    const put = (o, x, y, z, yaw, s, pitch, roll, isFar) => { q[0] = x; q[1] = y; q[2] = z; q[3] = yaw; o.push(q, q, WHITE, .3, isFar, s, pitch, roll); };
    let p = this.at(0, t, this.L[0], P); if (near) this.string(this.reel[0], p); put(d.sw, p[0], p[1], p[2], p[3] + PI, 1.15, -.5 + .05 * sin(t * 1.3), .12 * sin(t * .8));
    p = this.at(2, t, this.L[2], P); if (near) this.string(this.reel[2], p); put(d.sun, p[0], p[1], p[2], p[3] + PI, 1.1, -.45, .16 * sin(t * .6 + 2));
    p = this.at(3, t, this.L[3], P); if (near) this.string(this.reel[3], p); put(d.box, p[0], p[1], p[2], p[3] + t * .1, 1, .1 * sin(t), .1 * cos(t * .9));
    // the centipede: every drum is where the one before it was a moment ago
    p = this.at(4, t, this.L[4], P); if (near) this.string(this.reel[4], p); put(d.drake, p[0], p[1], p[2], p[3] + PI, 1.25, -.3, .08 * sin(t * 1.1)); const w = p[3], hx = p[0], hy = p[1], hz = p[2];
    for (let i = 0; i < DRUMS; i++) { const s = (i + 1) * 1.75, u = sin(t * 1.5 - i * .5), x = hx + sin(w) * s + cos(w) * u * (.3 + i * .09), z = hz + cos(w) * s - sin(w) * u * (.3 + i * .09), y = hy - s * .18 + cos(t * 1.2 - i * .45) * (.2 + i * .07); put(d.drum, x, y, z, w + PI + u * .2, 1 - i * .022, -.3, u * .22); }
    if (near) for (let i = 0; i < FLYERS.length; i++) {
      const L = FLYERS[i][2] + 2 * sin(t * .5 + i * 2), a = this.hand[i], w = WIND + .42 * sin(t * .23 + i * 1.9) + .12 * sin(t * .9 + i), e = .70 + .17 * sin(t * .31 + i * 2.3) + .04 * sin(t * 1.9 + i), c = cos(e) * L, r = .35 * sin(t * .9 + i + .8) + .10 * sin(t * 3.1 + i);
      P[0] = a[0] + sin(w) * c; P[1] = a[1] + sin(e) * L; P[2] = a[2] + cos(w) * c; this.string(a, P, .8); put(this.fly[FLYERS[i][3]], P[0], P[1], P[2], w + PI, 1.25, -.55 + .06 * sin(t * 2.3 + i), r); put(d.tail, P[0] - sin(w) * .3 + cos(w) * .6 * sin(r), P[1] - .56, P[2] - cos(w) * .3 - sin(w) * .6 * sin(r), w + PI + .3 * sin(t * 1.4 + i), 1, .12 * sin(t * 2.6 + i), .25 * sin(t * 1.8 + i * 2));
    }
    // the carp swims
    if (this.ride && t - this.seen > .3) this.ride = 0; this.seen = this.ride && this.rt !== this.last ? t : this.seen ?? 0; this.last = this.rt; this.now = lerp(this.now ?? this.L[1], this.ride ? this.line(this.rt) : this.L[1], this.ride ? 1 : min(1, dt * .3)); p = this.at(1, t, this.now, P); if (near) this.string(this.reel[1], [p[0], p[1] - .9, p[2]], this.now / 140); const W = p[3], ry = W + PI, st = this.hang(this.now); if (hypot(st[0] - c.x, st[1] - c.y, st[2] - c.z) < 500) put(d.seat, st[0], st[1], st[2], st[3], 1, this.sw * .5, 0);
    for (let i = 0; i < 6; i++) { const s = i * 2.0, u = sin(t * 2.3 - i * .75), a = .10 + i * .11, x = p[0] + sin(W) * s + cos(W) * u * a, z = p[2] + cos(W) * s - sin(W) * u * a, y = p[1] + .06 * s * sin(t * .7); put(d.carp[i], x, y, z, ry + cos(t * 2.3 - i * .75) * a * .42, 1.12, 0, 0, hypot(x - c.x, y - c.y, z - c.z) > 160); }
    for (const k in d) (Array.isArray(d[k]) ? d[k] : [d[k]]).forEach(o => o.flush());
  }
}
