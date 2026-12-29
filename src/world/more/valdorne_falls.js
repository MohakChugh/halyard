// Behind the Veil: a river rises between two stones high above the reservoir, runs over a brow of rock and jumps. Behind the falling water lies a gallery with benches;
// under its roof people hang up their umbrellas to dry. Stairs lead to a terrace beside the falls, on the brow the otters have their bathroom,
// and from a deck a wire runs straight through the water and across the lake to a raft.
import { KIND } from '../../game/fx.js';
import { rng } from '../../core/util.js';
import { Spot, steps } from './valdorne_kit.js';
import { AT, WIRE, at } from './valdorne_at.js';
import * as F from './valdorne_fine.js';
import * as P from './valdorne_pens.js';
import * as Q from './valdorne_parts.js';
import { ball, hoop, tube, turned } from './valdorne_shapes.js';
import { blob, boulder, brick, egg, parts, su } from './valdorne_blob.js';
import { lid, outline, thin, wall } from './valdorne_solid.js';
import { otter, placed } from './valdorne_animals.js';
import { bow, drop, mist, sheet } from './valdorne_water.js';
import { film } from './valdorne_calc.js';
const { TAU, bev, beam, boards, clamp, cos, lerp, noise, sin, skin, smooth } = F, { put } = Q;
const hyp = (x, z) => Math.sqrt(x * x + z * z), C = 9, FLOOR = 6.2, LIP = 12.4;
// lanterns under the roof of the gallery: they also shine into the water
const LIGHTS = [[-3.4, 9.7, -1.6], [2, 10.4, -6.4], [6.5, 10.7, -8.4], [11.5, 10.7, -8.4], [16, 10.3, -6.6], [20.4, 9.7, -3]];

// ---- the brow of rock. Below nought is inside: rock (all of it), cave (the gallery), bath (the pool of the otters)
const layer = y => {
  const q = y / 2.3, i = Math.floor(q), h = k => noise(k * 7.7, 1.5, 3.2);
  return lerp(h(i), h(i + 1), smooth(.72, 1, q - i)); // layers stick out differently
};
// deep joints that run up the rock: where, and how slanting
const CRACKS = [[-2.4, .1], [20.5, -.12], [27, .2], [34, -.1]];
function shapes() {
  const cave = (x, y, z) => {
    const u = smooth(-9, 2, x) * smooth(28, 17, x), w = lerp(3.4, 14.6, u), h = lerp(4.6, 8.6, u), c = lerp(-2.6, .4, u);
    const o = z > c ? (z - c) * lerp(1, .5, u) : z - c, d = (hyp((y - FLOOR - .4) / h, o / w) - 1) * Math.min(w, h) + (noise(x * .34, y * .34, z * .34) - .5) * 1.2 + (noise(x * .95 + 3, y * .95, z * .95) - .5) * .4;
    return Math.max(d, FLOOR - .12 + .08 * noise(x, 3.3, z) - y);
  };
  const bath = (x, y, z) => egg(x + 2.6, y - 24.9, z + 3, 2.2, .95, 2);
  const whole = (x, y, z) => {
    const foot = Math.max(0, FLOOR - 3 - y), px = (x - C) / (18.4 + foot * .12), pz = (z + 6.6) / (18.6 + foot * .13), pp = px * px * px * px + pz * pz * pz * pz;
    let d = Math.max((Math.sqrt(Math.sqrt(pp)) - 1) * 17, y - 24.6 - 1.6 * smooth(6, 14, x - C) + 9 * smooth(-6, -14, x) + (z + 6) * .02, -42 - y);
    d = su(d, brick(x - 28.5, y + 15, z + 7, 8, 25, 12.5, 5), 3); // a shoulder in the south, lower than the rest
    d += (layer(y + .16 * x + .08 * z) - .5) * 1.7 + (noise(x * .085, y * .1, z * .085) - .5) * 7 + (noise(x * .27 + 7, y * .36, z * .27) - .5) * 2.4 + (noise(x * .9, y * .9 + 3, z * .9) - .5) * .5;
    if (y > 22 && Math.abs(x + 2.6) < 5 && Math.abs(z + 3) < 5) d = su(d, hyp(hyp(x + 2.6, (z + 3) * 1.08) - 2.72, y - 24.25) - .52 + (noise(x * 1.3, 4, z * 1.3) - .5) * .5, .5); // the rim of the otters' pool
    for (const [c, k] of CRACKS) d += 1.5 * smooth(.75, 0, Math.abs(x - c - z * k - (noise(y * .16, c, z * .1) - .5) * 5));
    return d;
  };
  const river = (x, y) => (hyp((x - C) / 7.4, (y - 25.4) / 2.2) - 1) * 2.2;
  const rock = (x, y, z) => { const w = whole(x, y, z); return w > 3 ? w : Math.max(w, -cave(x, y, z), y > 20 ? -river(x, y) : -9, y > 20 ? -bath(x, y, z) : -9); };
  return { cave, whole, rock };
}
// how wet it is there, 0 to 1, and the stone that goes with it: dark and shining where water runs, green where it sprays
const wet = (x, y, z) => clamp(smooth(10.5, 6.5, Math.abs(x - C)) * Math.max(smooth(6, 11, z), smooth(22, 24, y)) + smooth(16, 8, Math.abs(x - C)) * smooth(2, 11, z) * .5);
const ROCK = Array.from({ length: 12 }, (_, i) => { const k = i / 11; return [F.blend(0xa19c92, 0x43433f, k ** .8), { moss: .12 + .4 * sin(k * 2.6), rough: lerp(.9, .34, smooth(.55, 1, k)) }]; });
const stone = (b, k) => P.granite(b, ...ROCK[clamp(Math.round(k * 11), 0, 11)]);
const pen = b => (x, y, z) => stone(b, wet(x, y, z) + (noise(x * .5, y * .16, z * .5) - .5) * .7 + (noise(x * 1.7, y * 1.1, z * 1.7) - .5) * .35 + .06);
const brow = (b, S, g, cell, part) => blob(b, S.rock, [-17, -40, -30], [41, 29, 18], cell, { pen: pen(b), L: 2.4, part, keep: (x, y, z) => y > g(x, z) - 1.6 });
// the roof of the gallery over a place on its floor
const roof = (S, x, z) => { let y = FLOOR + 1.4; while (S.cave(x, y, z) < 0 && y < 20) y += .15; return y; };

// ---- a brook in a bed of rock that falls down a slope, along a path of [x, z], from ledge to ledge
export function course(g, path, half, lift = 1.4) {
  const p = F.curve(path.map(([x, z]) => [x, 0, z]), 8), L = [0];
  for (let i = 1; i < p.length; i++) L.push(L[i - 1] + hyp(p[i][0] - p[i - 1][0], p[i][2] - p[i - 1][2]));
  const len = L[L.length - 1];
  // a place on its middle line: [x, z, which way it flows]
  const on = d => {
    let i = 1; while (i < L.length - 1 && L[i] < d) i++;
    const t = clamp((d - L[i - 1]) / (L[i] - L[i - 1])), a = p[i - 1], c = p[i], l = L[i] - L[i - 1];
    return [lerp(a[0], c[0], t), lerp(a[2], c[2], t), (c[0] - a[0]) / l, (c[2] - a[2]) / l];
  };
  const land = d => { const [x, z, u, w] = on(d); return Math.max(g(x, z), g(x - w * 3, z + u * 3), g(x + w * 3, z - u * 3)); };
  const K = [0]; while (K[K.length - 1] < len) K.push(K[K.length - 1] + 5.5 + 7 * noise(K.length * 3.7, .5, path[0][0]));
  const Y = K.map(d => land(Math.min(d, len)) + lift);
  // the height of its bed: nearly level for one half of each step, then it drops
  const top = d => { let k = 0; while (k < K.length - 2 && K[k + 1] < d) k++; const f = clamp((d - K[k]) / (K[k + 1] - K[k])); return lerp(Y[k], Y[k + 1], f < .5 ? f * .3 : .15 + .85 * smooth(.5, .96, f)); };
  // seconds the water needs to get there, and how torn it is
  const M = 160, T = [0], W = []; for (let i = 0; i <= M; i++) { const s = (top(i / M * len) - top((i + 1) / M * len)) / len * M; W.push(clamp(.12 + s * .12, .1, .42)); T.push(T[i] + len / M * Math.sqrt(1 + s * s) / (4 + Math.max(0, s) * 3)); }
  const pick = (l, d) => { const q = clamp(d / len) * M, i = Math.min(M - 1, Math.floor(q)); return lerp(l[i], l[i + 1], q - i); };
  // its banks are never alike: how far they reach, how high they are, where the ledges break off
  const pos = (u, d) => {
    const [x, z, dx, dz] = on(d), a = Math.abs(u), s = u > 0 ? 1 : 5, reach = half * lerp(1, .55 + .9 * noise(d * .09, s, 4), smooth(.3, .9, a)), X = x - dz * u * reach, Z = z + dx * u * reach;
    const y = top(clamp(d + (noise(u * 1.9 + 3, d * .07, 5) - .5) * 7 * smooth(.1, .5, a), 0, len)), up = smooth(.3, .56, a) * (.5 + 4.2 * noise(d * .21, s * 3.1 + u * 2, 7) ** 1.5);
    return [X, lerp(y + up, g(X, Z) - 1.8, smooth(.55, 1, a)) + (noise(X * .45, d * .45, Z * .45) - .5) * 1.6 * smooth(.15, .5, a) + .9 * (noise(X * .8, d * .8, Z * .8) - .5) + .34 * (noise(X * 2.1, d * 2.1, Z * 2.1) - .5), Z];
  };
  return { len, half, on, top, pos, time: d => pick(T, d), torn: d => pick(W, d), steps: K };
}
const bed = (b, q, n, m) => skin(b, n, m, (u, v) => q.pos(u * 2 - 1, v * q.len), { pen: (u, v) => { const [c, o] = ROCK[clamp(Math.round((1.15 - Math.abs(u * 2 - 1) * 1.35 + (noise(u * 7, v * 60, 2) - .5) * .4) * 11), 0, 11)]; P.granite(b, c, { ...o, size: 2.6 }); } });
function banks(b, q, R, n) {
  for (let i = 0; i < n; i++) {
    const d = (i + R()) / n * q.len, s = R() < .5 ? 1 : -1, u = s * (.44 + R() * .5), [x, y, z] = q.pos(u, d), r = .5 + R() ** 2 * 1.9;
    boulder(b, [x, y + r * .3, z], [r, r * .8, r * (.8 + R() * .5)], 100 + i, { cell: Math.max(.2, r * .24), turn: R() * TAU, stone: () => stone(b, .55 - Math.abs(u) * .5) });
  }
}
// solid pieces along such a bed
function firm(s, q) {
  for (let d = 0; d < q.len; d += 3.2) {
    const e = Math.min(q.len, d + 3.2), [x, z, u, w] = q.on(d), [X, Z, U, W] = q.on(e), h = q.half * .66, a = q.top(d), c = q.top(e), k = (c - a) / (e - d);
    const poly = [[x - w * h, z + u * h], [x + w * h, z - u * h], [X + W * h, Z - U * h], [X - W * h, Z + U * h]], low = Math.min(s.ground(x, z), s.ground(X, Z)) - 4;
    if (Math.abs(k) > 1.5) s.solid(poly, low, Math.max(a, c) - .4); else s.lean(poly, low, x, z, a, u * k, w * k);
  }
}
const UP = [[10, -127], [9.4, -112], [8, -97], [9, -84], [8.4, -70], [9, -56], [9.6, -46], [9, -35], [9, -21.5]];
const DOWN = [[9, 27.5], [10.5, 36], [13, 48], [12, 58], [8, 70], [6.4, 80], [7.6, 92], [9.4, 104], [9.6, 115], [8.6, 126], [8.4, 139]];

// ---- in the gallery
const inside = S => (x, z) => S.cave(x, FLOOR + .9, z) < -.45 && S.whole(x, FLOOR - .6, z) < -.35;
function gallery(b, R, S) {
  F.slabs(b, -8, -15, 38, 12, FLOOR, R, { size: 1.45, t: .12, inside: inside(S), pen: () => P.granite(b, F.vary(0x8b877d, R, .14), { rough: .32, moss: .1 }) });
  // puddles
  b.s(0x171d1f, .03);
  for (const [x, z, r] of [[3.4, 7.6, .7], [14.8, 7.2, .9], [18.6, 5, .5], [8.7, 8.6, .55]]) skin(b, 18, 1, (u, v) => { const a = u * TAU, q = r * v * (1 + .3 * sin(a * 2 + x) + .16 * sin(a * 5 + z)); return [x + cos(a) * q, FLOOR + .018, z + sin(a) * q * .7]; });
  for (const x of [5.4, 12.6]) put(b, x, FLOOR, 3.4, 0, () => Q.bench(b, 2.7, R));
  // a rail of steel rope along the edge, open where the deck is
  Q.cable(b, [[4.1, FLOOR, 9.2], [6.6, FLOOR, 9.6], [9.2, FLOOR, 9.7], [11.8, FLOOR, 9.6], [14.4, FLOOR, 9.4], [17, FLOOR, 9], [19.4, FLOOR, 8.2]], R, { h: 1.02 });
  for (const [x, y, z] of LIGHTS) {
    const h = roof(S, x, z);
    P.iron(b); b.cyl([x, y, z], [x, h + .3, z], .011, .011, 5);
    put(b, x, y, z, x, () => Q.lantern(b, { k: 1.15 }));
  }
  put(b, 9.1, FLOOR, -5.6, .06, () => {
    Q.table(b, 1.9, .8, R);
    P.leather(b, 0x7a2f24); bev(b, -.32, .75, -.16, .2, .775, .2, .006, 'b');
    b.s(0xf3ecd8, .8); bev(b, -.30, .775, -.145, -.065, .79, .185, .005, 'b'); bev(b, -.055, .775, -.145, .185, .787, .185, .005, 'b');
    P.painted(b, 0xd8a020); b.cyl([.3, .76, .1], [.42, .76, -.04], .005, .005, 6);
    Q.mug(b, .62, .75, -.1, 0x2f62a3);
  });
  for (const x of [8.4, 9.8]) put(b, x, FLOOR, -4.75, 3 + x * .02, () => Q.stool(b, R));
}
// the end of the passage in the south: a balcony in the wind, with a bench
const end = S => { let x = 27; while (S.whole(x, FLOOR - .5, -2.6) < 0 && x < 40) x += .2; return x; };
function balcony(b, R, S) {
  const x0 = end(S) - .8, x1 = x0 + 3.6, z0 = -4.9, z1 = -.3, y = FLOOR + .1;
  boards(b, [x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], .18, .05, R, { pen: () => P.larch(b, F.vary(0x8b7a64, R, .16)) });
  P.dark(b);
  for (const z of [z0 + .3, z1 - .3]) { beam(b, [x0 - 1, y - .17, z], [x1, y - .17, z], .16, .22, .012); beam(b, [x1 - .5, y - .28, z], [x0 - .4, y - 3.6, z], .14, .14, .012); }
  P.larch(b);
  const rail = [[x0 + .5, z0 + .06], [x1 - .06, z0 + .06], [x1 - .06, z1 - .06], [x0 + .5, z1 - .06]];
  rail.forEach(([x, z], i) => {
    beam(b, [x, y, z], [x, y + 1.06, z], .1, .1, .012);
    if (i === 3) return; const [X, Z] = rail[i + 1];
    beam(b, [x, y + 1.09, z], [X, y + 1.09, Z], .13, .05, .012);
    for (let k = 1; k < 9; k++) { const t = k / 9; bev(b, lerp(x, X, t) - .045, y + .1, lerp(z, Z, t) - .045, lerp(x, X, t) + .045, y + 1.06, lerp(z, Z, t) + .045, .008, 'y'); }
  });
  put(b, x0 + .9, y, (z0 + z1) / 2, TAU / 4, () => Q.bench(b, 2.2, R));
  P.iron(b); b.cyl([x0 + .4, y + 2.75, z0 + .5], [x0 + 1.3, y + 2.75, z0 + .5], .016, .016, 6); put(b, x0 + 1.2, y + 2.72, z0 + .5, .4, () => Q.lantern(b));
}
// umbrellas on two ropes under the roof, every one in other colours, some with a light in them
const COLS = [[0xc8322a], [0xe9b52e, 0xf3ead2], [0x2f6fa8], [0x3f8a58, 0xf0e8d4], [0xd8602a], [0x7a4a9a], [0xf0e6d0, 0xc8322a], [0x2f8f94], [0xd4487a], [0x35456a, 0xe9b52e], [0x8fb23a], [0xe07a9a, 0xf4ecdc]];
const LINES = [[-2.6, 6.4, 20.4, 5.2, 12.1], [-1, .9, 19.6, .2, 12.9]];
function umbrellas(b, R) {
  let n = 0;
  for (const [x0, z0, x1, z1, y] of LINES) {
    const l = F.sag([x0, y, z0], [x1, y, z1], .7, 24);
    P.cloth(b, 0x8a7a5c); tube(b, l, .014, 5, 0);
    for (let i = 1; i < 24; i += 2) {
      const p = l[i]; if (R() < .12) continue;
      P.iron(b); hoop(b, p[0], p[1] - .02, p[2], .025, .005, 8, 4, 0);
      put(b, p[0], p[1] - .11, p[2], R() * 6, () => { b.at(b.t[0], b.t[1], b.t[2], R() * 6, (R() - .5) * .18); Q.umbrella(b, COLS[n % 12], { r: .5 + R() * .14, lit: n % 2 }); });
      n++;
    }
  }
}
// the arch in the north: a barrel full of umbrellas for whoever comes without one, and a board with the picture of one
function door(b, R) {
  put(b, -4.6, FLOOR, 1.5, 0, () => {
    Q.barrel(b, .3, .62, R, { lid: 0 });
    for (let i = 0; i < 8; i++) { const a = i * 2.4, q = i ? .15 : 0; put(b, cos(a) * q, .06, sin(a) * q, i * 2, () => { b.at(b.t[0], b.t[1], b.t[2], a, .12 * (i > 0)); Q.furled(b, COLS[i * 5 % 12][0], R); }); }
  });
  put(b, -5.3, FLOOR, 1.7, .5, () => {
    P.larch(b, 0x8a7458); beam(b, [0, -.1, 0], [0, 1.5, 0], .07, .07, .01);
    P.painted(b, 0x2f5a6e); bev(b, -.32, .98, .035, .32, 1.5, .065, .008);
    b.s(0xf6efdc, .7);
    const n = 10, o = b.v([0, 1.2, .068], [0, 0, 1]); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; b.v([cos(a) * .19, 1.2 + sin(a) * .19, .068], [0, 0, 1]); if (i) b.I.push(o, o + i, o + i + 1); }
    b.box(-.01, 1.05, .066, .01, 1.2, .07, 'k'); b.box(.01, 1.05, .066, .06, 1.07, .07, 'k');
  });
}
// a deck of boards out in the spray, with a box to start from; over it the frame the wire comes out of
const DECK = { x0: -1.5, x1: 3.1, z0: 7.6, z1: 14.2 };
function deck(b, R) {
  const { x0, x1, z0, z1 } = DECK, y = FLOOR + .12;
  boards(b, [x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], .17, .05, R, { pen: () => P.larch(b, F.vary(0x8b7a64, R, .16), { rough: .5 }) });
  P.dark(b);
  for (const x of [x0 + .3, .8, x1 - .3]) { beam(b, [x, y - .17, z0 - 1.6], [x, y - .17, z1], .16, .22, .012); beam(b, [x, y - .3, z1 - .5], [x, -2.4, 9.9], .15, .15, .012); }
  beam(b, [x0 + .1, y - .38, z1 - .6], [x1 - .1, y - .38, z1 - .6], .16, .2, .012);
  // rails at both sides
  for (const x of [x0 + .06, x1 - .06]) {
    P.larch(b);
    for (const z of [z0 + .3, (z0 + z1) / 2, z1 - .1]) beam(b, [x, y, z], [x, y + 1.06, z], .09, .09, .01);
    beam(b, [x, y + 1.09, z0 + .2], [x, y + 1.09, z1], .13, .05, .012);
    for (const h of [.38, .72]) beam(b, [x, y + h, z0 + .3], [x, y + h, z1 - .1], .03, .09, .006);
  }
  // the box
  boards(b, [-.35, y + .48, z1], [2.3, 0, 0], [0, 0, -1.15], .16, .04, R, { pen: () => P.planed(b, F.vary(0xa87c50, R, .12)) });
  boards(b, [-.35, y + .24, z1 - 1.15], [2.3, 0, 0], [0, 0, -.42], .16, .04, R, { pen: () => P.planed(b, F.vary(0xa87c50, R, .12)) });
  P.larch(b); bev(b, -.33, y, z1 - 1.12, 1.93, y + .44, z1 - .03, .012); bev(b, -.33, y, z1 - 1.54, 1.93, y + .2, z1 - 1.13, .012);
  b.s(0xe9b52e, .6); bev(b, -.35, y + .482, z1 - .1, 1.95, y + .492, z1 - .03, .003, 'b');
  // two leaning posts, a beam, a wheel
  P.dark(b);
  for (const s of [1, -1]) { beam(b, [.8 + s * 1.5, y, 11.7], [.8 + s * .5, 9.35, 12.5], .16, .16, .014); beam(b, [.8 + s * 1.5, y, 9.2], [.8 + s * .55, 9.15, 12.3], .11, .11, .012); }
  beam(b, [-.1, 9.4, 12.5], [1.7, 9.4, 12.5], .2, .2, .014);
  P.iron(b);
  for (const s of [1, -1]) F.bolt(b, [.8 + s * .5, 9.38, 12.61], [0, 0, 1], .03);
  bev(b, .74, 8.86, 12.44, .86, 9.32, 12.56, .01);
}
// the wire, from the rock over the deck to the raft
function wire(b, n) {
  P.steel(b, 0x7d8286); b.k = [255, 0, 0, P.M.cable];
  const p = Array.from({ length: n + 1 }, (_, i) => { const q = WIRE(i / n); return [q[0], q[1] + 2.1, q[2]]; });
  tube(b, [[.75, 11.6, 5.4], [.8, 8.95, 12.6], ...p], .017, 5, 0);
}
// stairs of flat stones up the crest beside the falls and a terrace with a bench at their end
const STAIR = [[-6.6, FLOOR, -2.2], [-24, 21.2, -.6]], CREST = [-26.6, 21.2, -.4];
function stairs(b, R, g) {
  const [p, q] = STAIR, n = 74, dx = (q[0] - p[0]) / n, dz = (q[2] - p[2]) / n;
  for (let i = 0; i < n; i++) {
    const y = lerp(p[1], q[1], (i + 1) / n), x = p[0] + dx * i, z = p[2] + dz * i;
    P.granite(b, F.vary(0x96928a, R, .12), { moss: .25 });
    bev(b, x + dx * 1.35 + (R() - .5) * .03, y - .26, z - 1.1 + (R() - .5) * .12, x + (R() - .5) * .02, y, z + 1.1 + (R() - .5) * .12, .025, 'b');
  }
  // a wall of dry stones on the side of the drop, and a rope to hold on to
  const l = Array.from({ length: 13 }, (_, i) => { const t = i / 12, x = lerp(p[0], q[0], t), z = lerp(p[2], q[2], t) + 1.35; return [x, lerp(p[1], q[1], t), z]; });
  Q.cable(b, l.filter((_, i) => i % 2 === 0), R, { h: 1 });
  F.slabs(b, CREST[0] - 3.4, CREST[2] - 3.2, CREST[0] + 3.4, CREST[2] + 3.4, CREST[1], R, { size: 1, t: .5, inside: (x, z) => hyp(x - CREST[0], z - CREST[2]) < 3.3, pen: () => P.granite(b, F.vary(0x9a968c, R, .13), { moss: .35 }) });
  // the wall that holds it, down to the rock, and a low one to lean on towards the drop
  skin(b, 30, 6, (u, v) => { const a = -u * TAU, r = 3.38 + (1 - v) * 1.1 + (noise(u * 30, v * 5, 1) - .5) * .12; return [CREST[0] + cos(a) * r, lerp(11.5, CREST[1] - .02, v), CREST[2] + sin(a) * r]; }, { round: 1, pen: () => P.masonry(b, F.vary(0xa09a8e, R, .06), { moss: .35 }) });
  const e = Array.from({ length: 12 }, (_, i) => { const a = -1.2 - i / 11 * 4.1; return [CREST[0] + cos(a) * 3.2, CREST[1] - .02, CREST[2] + sin(a) * 3.2]; });
  F.drywall(b, e, .62, .4, R, { pen: () => P.granite(b, F.vary(0x9a958a, R, .16), { moss: .3 }) });
  put(b, CREST[0] + .2, CREST[1], CREST[2] + 1.3, TAU / 8, () => Q.bench(b, 2.2, R));
  put(b, CREST[0] - 2.1, CREST[1], CREST[2] - .5, 1.1, () => Q.signpost(b, 2.3, R));
  P.larch(b, 0x8a7458); beam(b, [CREST[0] + 2.4, CREST[1] - .2, CREST[2] - 1.9], [CREST[0] + 2.4, CREST[1] + 2.5, CREST[2] - 1.9], .1, .1, .014); beam(b, [CREST[0] + 2.4, CREST[1] + 2.42, CREST[2] - 1.9], [CREST[0] + 1.75, CREST[1] + 2.42, CREST[2] - 1.9], .07, .07, .01);
  put(b, CREST[0] + 1.85, CREST[1] + 2.38, CREST[2] - 1.9, 0, () => Q.lantern(b, { k: 1.1 }));
}
// the bathroom of the otters: a pool beside the river, a line with towels, soap, a duck
function bathroom(b, R) {
  b.s(0xf4f8f8, .35); for (let i = 0; i < 46; i++) { const a = R() * TAU, q = 1.1 + R() * .9, r = .03 + R() ** 2 * .1; ball(b, [-2.6 + cos(a) * q, 24.58 + r * .3, -3 + sin(a) * q * .92], [r, r * .8, r], 7, 5); }
  placed(b, -2.9, 24.6, -3.1, .7, 1.15, () => otter(b));
  placed(b, -.95, 25.05, -4.9, -.6, 1.15, () => otter(b, { pose: 1 }));
  put(b, -2.2, 24.6, -1.9, 2.4, () => { P.enamel(b, 0xf2c12e); ball(b, [0, .045, 0], [.07, .05, .095], 12, 8); ball(b, [0, .125, .045], .045, 11, 8); ball(b, [0, .065, -.09], [.03, .025, .04], 8, 6); P.enamel(b, 0xe0702a); ball(b, [0, .118, .095], [.02, .008, .022], 7, 5); b.s(0x14100c, .1); for (const s of [1, -1]) ball(b, [s * .024, .138, .078], .006, 6, 4); });
  // two poles, a line, towels in stripes
  P.barked(b); for (const x of [-5.1, -.2]) F.log(b, [x, 24.2, -6.2], [x + .06, 26.3, -6.15], .05, R, { n: 8, m: 3, pen: P.barked, cut: P.endgrain });
  const l = F.sag([-5.05, 26.2, -6.17], [-.15, 26.2, -6.17], .16, 16); P.cloth(b, 0xb9aa88); tube(b, l, .006, 4, 0);
  [[.7, 0x2f7fa8], [1.75, 0xd8523a], [2.9, 0x4f9a5a], [3.9, 0xe0a83a]].forEach(([x, c], i) => {
    const w = .55 + (i & 1) * .16, h = .8 - (i & 1) * .22, X = -5.05 + x, y = 26.2 - .16 * 4 * (x / 4.9) * (1 - x / 4.9);
    for (let k = 0; k < 7; k++) { P.canvas(b, k & 1 ? 0xf4ecdc : c); skin(b, 6, 1, (u, v) => { const t = (6 - k + v) / 7, f = .05 * (1 - t) * sin(u * 9 + i * 2); return [X + u * w, y - h * (1 - t), -6.17 + f + .008]; }, { both: 1 }); }
    P.fresh(b); for (const u of [.06, .94]) bev(b, X + u * w - .008, y - .05, -6.19, X + u * w + .008, y + .025, -6.14, .003);
  });
  // a flat stone with a brush and a piece of soap
  P.granite(b, 0x8b877d, { moss: .3 }); F.stone(b, [-4.4, 24.75, -2.2], [.42, .16, .34], R); P.glaze(b, 0xf0b8c4); bev(b, -4.5, 24.9, -2.3, -4.38, 24.94, -2.22, .014); P.planed(b, 0xc99a5e); bev(b, -4.32, 24.9, -2.16, -4.12, 24.925, -2.1, .008); P.wool(b, 0xf2e8d0); bev(b, -4.32, 24.925, -2.16, -4.2, 24.955, -2.1, .006);
}

// ---- the raft on the lake: logs and barrels, a frame for the wire with a cushion, a bench, a light
function raft(b, R) {
  const y = .62;
  boards(b, [-4.6, y, 3.8], [9.2, 0, 0], [0, 0, -7.6], .2, .06, R, { pen: () => P.larch(b, F.vary(0xa08a6c, R, .16)) });
  P.dark(b); for (const x of [-4.1, 0, 4.1]) beam(b, [x, y - .18, 3.85], [x, y - .18, -3.85], .18, .22, .014); for (const z of [3.86, -3.86]) beam(b, [-4.66, y - .1, z], [4.66, y - .1, z], .08, .24, .014);
  for (const x of [-3.2, 0, 3.2]) for (const z of [-2.6, 2.6]) { P.painted(b, x ? 0x2f5f86 : 0xb8322a, { wear: .8 }); b.cyl([x - .55, .12, z], [x + .55, .12, z], .33, .33, 16); P.iron(b); for (const s of [-.3, .3]) hoopX(b, x + s, .12, z, .335); }
  // ropes round the edge
  P.cloth(b, 0xb09a70); for (const s of [1, -1]) for (let i = 0; i < 5; i++) tube(b, F.sag([-4.6 + i * 1.84, y - .06, s * 3.95], [-2.76 + i * 1.84, y - .06, s * 3.95], .3, 8), .02, 6, 0);
  // the frame
  P.dark(b); for (const s of [1, -1]) { beam(b, [s * 1.5, y, -3.3], [s * .45, y + 2.95, -3.5], .16, .16, .014); beam(b, [s * 1.5, y, -1.6], [s * .5, y + 2.7, -3.35], .1, .1, .012); } beam(b, [-.9, y + 2.9, -3.5], [.9, y + 2.9, -3.5], .2, .2, .014);
  // the cushion: stripes, buttons, ropes at its corners
  for (let k = 0; k < 8; k++) { P.canvas(b, k & 1 ? 0xf1e7d0 : 0xc23a2c); skin(b, 3, 7, (u, v) => { const t = (k + u) / 8, X = lerp(-1.05, 1.05, t), a = v * Math.PI, q = .26 * (1 - .75 * Math.abs(t * 2 - 1) ** 6) + .03 * sin(u * Math.PI); return [X, y + .35 + v * 1.7, -3.02 + q * sin(a) ** .5]; }); }
  P.canvas(b, 0xc23a2c); b.quad([1.05, y + .35, -3.05], [-1.05, y + .35, -3.05], [-1.05, y + 2.05, -3.05], [1.05, y + 2.05, -3.05]);
  put(b, 3.5, y, -.4, -TAU / 4, () => Q.bench(b, 2.2, R));
  P.larch(b); beam(b, [-3.9, y, -3.2], [-3.9, y + 2.5, -3.2], .11, .11, .014); beam(b, [-3.9, y + 2.4, -3.2], [-3.3, y + 2.4, -3.2], .07, .07, .01); put(b, -3.4, y + 2.36, -3.2, .3, () => Q.lantern(b, { k: 1.2 }));
  // a lifebelt on the post, a ladder into the water, a coil of rope
  for (let k = 0; k < 8; k++) { P.canvas(b, k & 1 ? 0xf4eee0 : 0xc8322a); const a = k / 8 * TAU; tube(b, Array.from({ length: 5 }, (_, i) => { const e = a + i / 4 * TAU / 8; return [-3.9 + cos(e) * .29, y + 1.35 + sin(e) * .29, -3.09]; }), .065, 9, 0); }
  P.steel(b); for (const s of [.22, -.22]) tube(b, [[-2 + s, -.9, 4.06], [-2 + s, y + .1, 4.06], [-2 + s, y + .75, 4.0], [-2 + s, y + .85, 3.75], [-2 + s, y + .6, 3.6], [-2 + s, y, 3.6]], .02, 7); for (let i = 0; i < 4; i++) b.cyl([-2.22, y - .15 - i * .28, 4.06], [-1.78, y - .15 - i * .28, 4.06], .016, .016, 6);
  P.cloth(b, 0xb09a70); for (let i = 0; i < 5; i++) hoop(b, 2.6 + (i & 1) * .02, y + .03 + i * .045, 2.7, .3 - i * .012, .025, 22, 6, 0);
}
const hoopX = (b, x, y, z, r) => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, e = (i + 1) / 16 * TAU; b.bar([x, y + cos(a) * r, z + sin(a) * r], [x, y + cos(e) * r, z + sin(e) * r], .03, .012); } };

export function build(c) {
  const s = new Spot(c, ...AT.veil), g = s.table(-44, -140, 44, 156, 2.5), S = shapes(); s.free(9, -4, 44); s.free(9, -70, 30);
  // what lies far below or above gets a place of its own, so that its distance is the right one
  const part = (x, y, z) => new Spot(c, ...at('veil', x, y, z), AT.veil[3]), off = (x, y, z, f) => (b, ...a) => { b.at(-x, -y, -z); f(b, ...a); b.t = null; };
  s.draw(parts(14, (b, p) => brow(b, S, g, .74, p)), b => { brow(b, S, g, 2.3); wire(b, 24); }, 64, { split: 260, v: .4 });
  s.draw(steps(61, [(b, R) => { gallery(b, R, S); balcony(b, R, S); }, (b, R) => { door(b, R); deck(b, R); wire(b, 60); }, (b, R) => stairs(b, R, g)]), null, 40, { split: 170, gone: 1, v: .4 });
  s.draw(steps(62, [umbrellas]), null, 30, { split: 240, gone: 1, v: .4 }); s.draw(steps(63, [bathroom]), null, 34, { split: 90, gone: 1, v: .4 });
  const up = course(g, UP, 9.5), down = course(g, DOWN, 11);
  for (const [q, x, y, z, seed] of [[up, 9, 90, -72, 64], [down, 9, -172, 84, 65]]) {
    const p = part(x, y, z);
    p.draw(steps(seed, [off(x, y, z, b => bed(b, q, 16, 120)), off(x, y, z, (b, R) => banks(b, q, R, 16)), off(x, y, z, (b, R) => banks(b, q, R, 16))]), off(x, y, z, b => bed(b, q, 7, 48)), 90, { split: 230, v: .4 }); firm(s, q);
  }
  // solid: the floor, the walls round the gallery at two heights, the brow from below and its top
  s.solid([[-8.2, -17], [26.4, -17], [26.4, 9.8], [-8.2, 9.8]], -8, FLOOR);
  const e = end(S) - .8; s.solid([[26, -7], [e + .6, -7], [e + .6, 2], [26, 2]], -8, FLOOR); s.box(e + 1.8, -2.6, 3.6, 4.6, FLOOR - .2, FLOOR + .1); s.box(e + 3.54, -2.6, .12, 4.6, FLOOR, FLOOR + 1.2);
  for (const z of [-4.84, -.36]) s.box(e + 2.05, z, 3, .12, FLOOR, FLOOR + 1.2);
  s.box(e + .9, -2.6, .42, 2.2, FLOOR, FLOOR + .56); s.lamp(e + 1.2, FLOOR + 2.4, -4.4, .8, 12);
  const stop = y => (x, z) => S.whole(x, y, z) < .2 ? Math.max(FLOOR + 1.6, roof(S, x, z) + 2) : NaN;
  for (const y of [FLOOR + 1.2]) for (const r of outline((x, z) => S.cave(x, y, z), -14, -20, 34, 20, .7)) wall(s, thin(r, .22), 1.5, x => x < -7.4 ? NaN : FLOOR - 1, stop(y));
  for (const y of [-2, -14]) for (const r of outline((x, z) => S.whole(x, y, z), -18, -34, 42, 24, 1)) wall(s, thin(r, .3), 2, (x, z) => Math.max(y - 14, g(x, z) - 4), () => y < -8 ? -8 : FLOOR - .4, { out: -1 });
  const top = (x, z) => { let y = 28, k = 0; while (S.rock(x, y, z) > 0) { y -= .3; if (y < g(x, z) || k++ > 60) return NaN; } return y + .1; };
  lid(s, -12, -26, 40, 14, 2, top, (x, z) => S.cave(x, FLOOR + 1.2, z) < .5 ? roof(S, x, z) : top(x, z) - 3, 2.2);
  const { x0, x1, z0, z1 } = DECK, y = FLOOR + .12; s.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y - .4, y); for (const x of [x0 + .06, x1 - .06]) s.box(x, (z0 + z1) / 2 + .1, .14, z1 - z0 - .3, y, y + 1.1); s.box(.8, z1 - .58, 2.3, 1.15, y, y + .48); s.box(.8, z1 - 1.36, 2.3, .42, y, y + .24);
  for (const x of [5.4, 12.6]) { s.box(x, 3.4, 2.7, .4, FLOOR, FLOOR + .46); s.box(x, 3.12, 2.5, .1, FLOOR + .4, FLOOR + .92); } s.box(9.1, -5.6, 1.9, .8, FLOOR, FLOOR + .76); s.disc(-4.6, 1.5, .32, FLOOR, FLOOR + .8, 8);
  s.ramp(STAIR[0][0], STAIR[0][2], STAIR[0][1], STAIR[1][0], STAIR[1][2], STAIR[1][1], 2.3, 2); s.disc(CREST[0], CREST[2], 3.35, 8, CREST[1], 12); s.box(CREST[0] + .2, CREST[2] + 1.3, 2.2, .42, CREST[1], CREST[1] + .46, TAU / 8);
  s.curve(CREST[0], CREST[2], 3.05, 3.55, -5.3, -1.2, CREST[1] - 2, CREST[1] + .7, 9);
  LIGHTS.forEach(([x, h, z]) => s.lamp(x, h - .3, z, .8, 12)); s.lamp(CREST[0] + 1.85, CREST[1] + 2.1, CREST[2] - 1.9, .9, 14);
  s.body(9.4, FLOOR, 8.7, .1, 'look'); s.body(12.2, FLOOR + .02, 3.55, 0, 'sitBack', 'sit'); s.body(-2.6, FLOOR, 3.2, 1.2, 'point'); s.body(CREST[0] - .9, CREST[1], CREST[2] - 1.6, .9, 'look');
  const f = new Spot(c, ...AT.raft); f.draw(steps(66, [raft]), b => { P.larch(b, 0xa08a6c); b.box(-4.6, .3, -3.8, 4.6, .62, 3.8); P.dark(b); for (const s of [1, -1]) b.bar([s * 1.5, .6, -3.3], [s * .45, 3.6, -3.5], .16); P.cloth(b, 0xc23a2c); b.box(-1.05, .97, -3.05, 1.05, 2.67, -2.8); }, 8, { split: 130 });
  f.box(0, 0, 9.2, 7.7, .2, .62); f.box(0, -3.1, 2.1, .4, .62, 2.7); f.box(3.5, -.4, .42, 2.2, .62, 1.08); f.box(-3.9, -3.2, .14, .14, .6, 3.1); f.lamp(-3.4, 2.7, -3.2, 1, 16);
  c.berths.push([...f.pos(6.6, 0, .4), f.yaw + Math.PI]);
}

// The water, the mist and the bow; the raft's bell of light is a lamp and stays where it is
export function live(G) {
  const S = shapes(), s = new Spot({ land: G.col.land }, ...AT.veil), g = s.table(-20, -134, 34, 150, 3), up = course(g, UP, 9.5), down = course(g, DOWN, 11), pos = (x, y, z) => s.pos(x, y, z);
  const glows = LIGHTS.map(([x, y, z]) => [...pos(x, y - .3, z), 1.5]), out = [s.s, s.k];
  const flow = (q, w, seed) => sheet(G, (u, v) => { const d = v * q.len, k = 1 + .25 * (noise(d * .13, seed, 2) - .5), p = q.pos(u * w * k / q.half, d), t = q.torn(d); return [...pos(p[0], q.top(d) + .32 + t * .5 * (1 - u * u), p[2]), q.time(d), w * k, t]; }, 6, 150, { seed, glows, k: 1.15 });
  // over the brow it runs in its bed, then it jumps
  const brim = sheet(G, (u, v) => { const z = lerp(-23, LIP, v), w = lerp(5.4, 6.7, smooth(-20, 6, z)); return [...pos(C + u * w, 24.25 - .55 * smooth(4, LIP, z) - .25 * u * u, z), v * 9, w, .12]; }, 6, 16, { seed: 3, glows, k: 1.1 });
  const fall = (seed, dz, wide, k, tear) => sheet(G, (u, v) => { const t = Math.sqrt(v) * 5.02 + 1e-3, y = 23.7 - 4.7 * t * t, z = LIP + 3 * t; return [...pos(C + u * (6.8 + 1.5 * t) * wide, y, z + dz * Math.min(1, t) - .9 * u * u * Math.min(1, t * .5)), t, (6.8 + 1.5 * t) * wide, clamp(tear + t * .17, 0, .95)]; }, 10, 44, { seed, glows, k, sway: out });
  const M = [], R = rng(9), puff = (n, x, y, z, r, size, up, away, life, dense) => { for (let i = 0; i < n; i++) { const p = pos(x + (R() - .5) * r * 2, y + R() * r * .3, z + (R() - .5) * r); M.push([...p, size * (.7 + R() * .7), out[0] * away, up * (.6 + R() * .8), out[1] * away, life * (.8 + R() * .5), dense]); } };
  puff(26, 9, -98, 30, 11, 13, 3.2, 2.2, 8, .5); puff(8, 9, 25, -19, 5, 4.5, 1.2, .5, 5, .34); puff(9, 8.4, -229, 138, 7, 7, 1.2, 1.4, 7, .4); puff(6, 9, 8.5, 13.5, 9, 3.4, -.2, -1, 5, .05);
  for (const k of [2, 4, 6, 8, 10]) { const d = down.steps[k]; if (d < down.len) { const p = down.pos(0, d); puff(3, p[0], p[1] + 1, p[2], 3, 4.5, 1, .8, 5, .3); } }
  const all = [flow(up, 3.6, 5), brim, fall(1, 0, 1, 1.05, .02), fall(2, -.8, .92, .8, .2), fall(4, .9, .8, .7, .34), flow(down, 4.2, 6), mist(G, M, { glows, far: 2200 }), bow(G, pos(9, -70, 46), 95), film(G, pos(-2.6, 24.5, -3), [{ at: pos(-2.6, 24.58, -3), edge: a => { const u = cos(a * TAU), w = sin(a * TAU); let r = .8; while (r < 3 && S.rock(-2.6 + u * r, 24.58, -3 + w * r) > 0) r += .05; return s.at(-2.6 + u * (r + .12), -3 + w * (r + .12)); } }])], c = pos(9, -30, 16);
  let t = 0;
  return {
    // how loud the water is where p stands
    loud: p => Math.max(smooth(170, 12, hyp(p.x - c[0], p.z - c[2]) + Math.max(0, Math.abs(p.y - c[1]) - 60)), 0),
    update(dt) {
      const p = G.P.camera.position, d = Math.sqrt((p.x - s.x) ** 2 + (p.y - s.y) ** 2 + (p.z - s.z) ** 2); if (d > 60 || (t -= dt) > 0) return; t = .09;
      // drops from the roof of the gallery
      const q = pos(-2 + G.R() * 22, 12 + G.R() * 2, 3 + G.R() * 7), L = .25 + G.fx.lum * .3; G.fx.add(KIND.GLOW, q[0], q[1], q[2], 0, -.5, 0, .014, .8, [L * .8, L * .9, L], .8, { g: 9.8 });
    },
    dispose() { drop(all); }
  };
}
