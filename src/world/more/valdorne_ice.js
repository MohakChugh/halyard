// The Blue Hall: a glacier with a gate at its foot. Behind it a passage, a hall as high as a church, a hole in its roof through which the daylight falls and the glacier breathes,
// a slide of ice that winds down from there, icicles one can play on, animals carved out of ice, and at the very back somebody who has never seen the sun.
import { KIND } from '../../game/fx.js';
import { Spot, steps } from './valdorne_kit.js';
import { AT, HOLE, SLIDE } from './valdorne_at.js';
import { atan2 } from '../../core/exact.js';
import * as F from './valdorne_fine.js';
import * as P from './valdorne_pens.js';
import * as Q from './valdorne_parts.js';
import { ball, disc, hoop, turned, tube } from './valdorne_shapes.js';
import { blob, boulder, brick, parts, su, sc, egg } from './valdorne_blob.js';
import { outline, thin, wall, lid } from './valdorne_solid.js';
import { icy, MAX } from './valdorne_icy.js';
import { marmot, goose, owl, placed } from './valdorne_animals.js';
import { guide, notice } from './valdorne_guide.js';
const { sin, cos, lerp, clamp, smooth, noise, TAU } = F, { put } = Q, hyp = (a, b) => Math.sqrt(a * a + b * b);

// ---- the shape. x to the right of the gate, z towards the valley, y from the ground in the middle of the hall; g(x, z): the measured ground
const HALL = [0, 2.2, -9], NOOK = [-12.5, -36];
// the passage: [x, z, half its breadth, its height]
const WAY = [[3.5, 47, 5.6, 6.8], [1.6, 33, 4.6, 5.8], [-1.5, 21, 3.1, 4.6], [-1, 10, 3.6, 5.4], [0, 2, 5, 7]], BACK = [[-8, -17, 2.4, 3.9], [-13.5, -24, 1.5, 2.9], [-14.5, -29, 1.4, 2.7], [-12.5, -35, 1.9, 3]];
const passage = (l, x, y, z, g) => {
  let d = 9; for (let i = 0; i < l.length - 1; i++) { const a = l[i], b = l[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1), w = a[2] + (b[2] - a[2]) * t, h = a[3] + (b[3] - a[3]) * t, u = hyp(x - a[0] - dx * t, z - a[1] - dz * t) / w, v = Math.max(0, y - g(a[0] + dx * t, a[1] + dz * t) - h * .22) / (h * .78); d = Math.min(d, (hyp(u, v) - 1) * Math.min(w, h)); }
  return d;
};
// where the slide goes through the ice between the hole and the hall: a round way, wide enough for whoever looks after them. bore: how far it is to its wall
const BORE = Array.from({ length: 18 }, (_, i) => { const p = SLIDE(.01 + i / 17 * .65); p[1] += 1.25; return p; });
const bore = (x, y, z) => {
  let m = 1e4; for (let i = 0; i < 17; i++) {
    const a = BORE[i], b = BORE[i + 1], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
    const t = clamp((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz), 0, 1), dx = px - ux * t, dy = py - uy * t, dz = pz - uz * t; m = Math.min(m, dx * dx + dy * dy + dz * dz);
  }
  return Math.sqrt(m) - 2.45;
};
const shapes = g => {
  // how thick the glacier lies on the ground, along its middle; it comes out of the snowfield, thin and broad, and ends in a cliff
  const thick = z => 17.5 * smooth(-104, -42, z) * (1 - .14 * smooth(10, 44, z)), breadth = z => 27 + 3 * sin(z * .055 + 1) + 16 * smooth(-12, -96, z), mid = z => 2.4 * sin(z * .032);
  const rise = (x, z) => { const u = (x - mid(z)) / breadth(z), c = g(mid(z), z); return c * .55 + g(x, z) * .45 + thick(z) * (1 - .40 * u * u - .54 * u ** 6) + (noise(x * .11, z * .13, 3) - .5) * 3.4 * smooth(-104, -70, z) + (noise(x * .4, z * .4, 9) - .5) * .6; };
  // the hall and the ways to it are air
  const cave = (x, y, z) => {
    let d = su(passage(WAY, x, y, z, g), egg(x - HALL[0], y - HALL[1], z - HALL[2], 14.5, 11.6, 13), 2.2); if (z < -10) d = su(d, passage(BACK, x, y, z, g), 1.2); if (z < -24) d = su(d, egg(x - NOOK[0], y - g(...NOOK) - .9, z - NOOK[1], 4.8, 4.2, 4.6), .8);
    d += (noise(x * .21, y * .27, z * .21) - .5) * 1.5 + (noise(x * .55 + 4, y * .6, z * .55) - .5) * .5;
    if (y > 7) d = su(d, hyp(x - HOLE[0] - .5 * sin(y * .5), z - HOLE[1] - .4 * cos(y * .6)) - 2.5 - .25 * sin(y * 1.1) - .9 * smooth(15, 21, y), 1.2);
    if (x < -3.5 && z > -9 && z < 3) d = sc(d, hyp(x + 7.4, z + 3.2) - .85 - .035 * (y - 5.2) ** 2, 1); // a pillar holds the roof
    const far = Math.max(hyp(x - .5, z + 9) - 13.2, Math.abs(y - 13.4) - 8.2); // it is at least that far to the way of the slide: nothing to work out there
    return far > 1 ? Math.min(d, far) : su(d, bore(x, y, z) + (noise(x * .7, y * .7, z * .7) - .5) * .6, .9);
  };
  const body = (x, y, z) => {
    const top = rise(x, z), f = smooth(20, 34, z), up = Math.max(0, y - g(x, z)), [h, gap] = f && (y > top - 8 || z > 37) ? towers(x, z) : [.5, 9];
    let d = Math.max(-60, su2(y - top - (h - .5) * 3.6 * f, Math.abs(x - mid(z)) - breadth(z) + up * .5 - (noise(z * .13, y * .1, x > 0 ? 3 : 8) - .5) * 4, 5)); d = su2(d, z - 42.5 + up * .14 - (noise(x * .16, y * .14, 5) - .5) * 4 - 2.5 * sin(x * .09) - (h - .5) * 2.6, 1.6);
    // cracks across its back, and between the towers of the front
    for (let i = 0; i < CR.length; i++) { const [cz, cx, l] = CR[i]; if (Math.abs(z - cz) < 5 && Math.abs(x - cx) < l) d = sc(d, Math.abs(z - cz - 1.6 * sin(x * .21 + i)) - .85 * (1 - ((x - cx) / l) ** 2) + Math.max(0, top - y - 3.2) * .34, .3); }
    if (f && gap < 2) d = sc(d, Math.max(gap - .42 * f, top - 3.6 * f - y), .3); return d;
  };
  return { rise, cave, body, ice: (x, y, z) => sc(body(x, y, z), cave(x, y, z), .35), mid, breadth };
};
// ice that has broken into towers: how high the one at this place is (0 to 1), and how far the next gap
const towers = (x, z) => {
  const X = x / 5.6, Z = z / 5, I = Math.floor(X), J = Math.floor(Z); let a = 9, b = 9, h = 0;
  for (let i = I - 1; i <= I + 1; i++) for (let j = J - 1; j <= J + 1; j++) { const u = noise(i * 7.3, j * 5.1, 1.5), w = noise(i * 3.7, j * 9.2, 8.5), d = hyp(X - i - u, Z - j - w); if (d < a) { b = a; a = d; h = noise(i * 5.9, j * 4.3, 4.5); } else if (d < b) b = d; }
  return [h, (b - a) * 2.6];
};
const su2 = (a, b, k) => -su(-a, -b, k), CR = [[36, -12, 11], [35, 15, 9], [29.5, 6, 15], [24, -13, 10], [17, 12, 13], [-24, 4, 16], [-31, -10, 14], [-40, 8, 17], [-52, -2, 15]];
const at = (s, g, x, z, h = 0) => [x, g(x, z) + h, z];

// ---- the ice: what is seen from inside and round the gate finely, the rest of the glacier in larger pieces
const pen = (b, S) => (x, y, z, nx, ny) => { const o = -S.body(x, y, z), i = clamp(-S.cave(x, y, z) * 2 + 1, 0, 1) * smooth(48, 38, z), k = o < .6 && i < .5; b.c = [clamp(o / MAX, 0, 1) * 255, k ? 255 * smooth(.35, .8, ny + (noise(x * .3, y * .3, z * .3) - .5) * .5) : 0, i * 255, k ? 255 * clamp(noise(x * .2, y * .25, z * .2) * 1.3 - .35 + smooth(.72, .98, Math.abs(x - S.mid(z)) / S.breadth(z)) * .8, 0, 1) : 0]; b.k = [0, 0, 0, 0]; };
const gateAt = (x, y, z) => z > 27 && Math.abs(x - 3) < 13 && y < 6, holeAt = (x, y, z) => y > 13 && hyp(x - HOLE[0], z - HOLE[1]) < 6.5, overWay = (x, y, z) => y > 13 ? bore(x, y, z) : 99;
const halls = (b, S, cell, part) => blob(b, S.ice, [-22, -13, -43], [20, 24, 50], cell, { part, pen: pen(b, S), keep: (x, y, z) => S.cave(x, y, z) < .5 || gateAt(x, y, z) || holeAt(x, y, z) || overWay(x, y, z) < 3.2 });
const back = (b, S, cell, part) => { const f = (x, y, z) => S.ice(x, y, z) + (gateAt(x, y - 1.5, z - 1.5) || holeAt(x, y - 1.5, z) ? .1 : .1 * smooth(4.6, 3.2, overWay(x, y, z))); return blob(b, f, [-48, -14, -108], [48, 34, 52], cell, { part, pen: pen(b, S), keep: (x, y, z) => S.cave(x, y, z) > .3 && !(gateAt(x, y + 1.5, z - 1.5) && Math.abs(x - 3) < 9.6) && !(holeAt(x, y - 1.5, z) && hyp(x - HOLE[0], z - HOLE[1]) < 3.4), L: 2.4 }); };
// the ground of the cave: ice again, trodden dull, with frozen puddles
function floor(b, S, g, cell) {
  const l = [-20, -42, 19, 50], n = Math.round((l[2] - l[0]) / cell), m = Math.round((l[3] - l[1]) / cell), id = new Int32Array((n + 1) * (m + 1)).fill(-1); const h = (x, z) => g(x, z) + .1 + .1 * smooth(.35, .75, noise(x * .5, z * .5, 2)) - .22 * smooth(44, 50, z) + .5 * smooth(4.2, .6, hyp(x - HOLE[0], z - HOLE[1]));
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const x = l[0] + i * cell, z = l[1] + j * cell; if (S.cave(x, g(x, z) + .3, z) > cell * 1.2 || z > 49) continue; const e = .3, nx = h(x - e, z) - h(x + e, z), nz = h(x, z - e) - h(x, z + e), q = Math.sqrt(nx * nx + nz * nz + 4 * e * e), o = Math.max(0, -S.body(x, g(x, z) + 1, z)); b.c = [clamp((o + 3) / MAX, 0, 1) * 255, 255 * Math.max(smooth(34, 47, z), smooth(4.6, 1.8, hyp(x - HOLE[0], z - HOLE[1])), .62 * smooth(.50, .72, noise(x * .23, z * .23, 7))), 255 * smooth(48, 40, z), 0]; b.k = [0, 0, 0, 0]; id[j * (n + 1) + i] = b.v([x, h(x, z), z], [nx / q, 2 * e / q, nz / q]); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = id[j * (n + 1) + i], c = id[j * (n + 1) + i + 1], d = id[(j + 1) * (n + 1) + i + 1], e = id[(j + 1) * (n + 1) + i]; if (a >= 0 && c >= 0 && d >= 0 && e >= 0) b.I.push(a, e, d, a, d, c); }
}
// how high the roof is above a point
const roof = (S, x, z, y0, y1 = 18) => { for (let y = y0; y < y1; y += .25) if (S.cave(x, y, z) > 0) return y; return y1; };
function icicles(b, S, g, R, n) {
  b.k = [0, 0, 0, 0]; for (let i = 0; i < n; i++) {
    const door = i < n * .45, a = R(), x = door ? 3.5 + lerp(-5.4, 5.4, a) : lerp(-10, 10, a), z = door ? 41 + R() * 2.6 : lerp(-18, 3, R()), y = roof(S, x, z, g(x, z) + 1.6); if (y > 17 || !door && hyp(x - HOLE[0], z - HOLE[1]) < 3.6 || hyp(x, z + 8) > 12 && !door) continue;
    const l = (door ? .5 + R() * R() * 2.6 : .3 + R() * R() * 2.2), r = .05 + l * .035; b.c = [20, 0, 255, 255]; turned(b, Array.from({ length: 7 }, (_, k) => { const t = k / 6; return [Math.max(.004, r * (1 - (1 - t)) * (1 + .12 * sin(t * 21 + i))) + (t > .9 ? r * .8 : 0), y - l + l * t + .12]; }), 7, x, z);
  }
}

// ---- things. The slide that comes down from the hole
const GUTTER = [[-1.16, .70], [-1.02, .75], [-.88, .50], [-.62, .22], [-.30, .05], [0, 0], [.30, .05], [.62, .22], [.88, .50], [1.02, .75], [1.16, .70], [1.20, .28], [1.02, -.14], [.56, -.42], [0, -.54], [-.56, -.42], [-1.02, -.14], [-1.20, .28], [-1.16, .70]];
function chute(b, S, g, R) {
  b.k = [0, 0, 0, 0]; const n = 110, frame = v => { const p = SLIDE(v), q = SLIDE(Math.min(1, v + .004)), o = SLIDE(Math.max(0, v - .004)), dx = q[0] - o[0], dz = q[2] - o[2], l = hyp(dx, dz) || 1; return [p, dz / l, -dx / l]; };
  const at = (v, w, h) => { const [p, nx, nz] = frame(v); return [p[0] + nx * w, p[1] - .02 + h - .16 * w * smooth(.05, .3, v), p[2] + nz * w]; };
  F.skin(b, 18, n, (u, v) => { const q = GUTTER[Math.round(u * 18)], low = q[1] < -.1 ? .34 * noise(v * 46, q[0] * 2, 5) + .3 * noise(v * 17, 3, 1) : 0; return at(v, q[0] * (1 + .05 * (noise(v * 60, q[1] * 3, 9) - .5)), q[1] - low); }, { pen: (u, v) => { b.c = [34 + 26 * noise(v * 30, u * 4, 2), 0, 255, 255]; } });
  // a fringe of icicles, and feet of ice that have grown out of the floor to meet it
  for (let i = 0; i < 90; i++) { const v = .04 + .9 * R(), w = (R() - .5) * 2, a = at(v, w * .95, -.12 - .34 * (1 - w * w)), l = .12 + .8 * R() ** 2.4; b.c = [16, 0, 255, 255]; turned(b, [[.004, a[1] - l], [.02 + l * .012, a[1] - l * .6], [.034 + l * .03, a[1] - l * .15], [.05 + l * .05, a[1] + .1]], 6, a[0], a[2]); }
  for (let i = 6; i < 24; i += 3) { const t = i / 24, p = SLIDE(t), y = p[1], f = g(p[0], p[2]); if (y - f < .8 || y - f > 9) continue; b.c = [58, 0, 255, 255]; turned(b, Array.from({ length: 12 }, (_, k) => { const s = k / 11; return [.17 + .62 * Math.abs(2 * s - 1) ** 3.4 + .05 * sin(k * 2.4 + i) + .06 * noise(k * .9, i, 2), lerp(f - .2, y - .5, s)]; }), 12, p[0], p[2]); }
}
// ten icicles in a row, tuned by breaking off their tips
export const CHIMES = [262, 294, 330, 392, 440, 523, 587, 659];
const chimeAt = i => { const a = -.34 + i * .115; return [cos(a) * 10.4, sin(a) * 10.4 - 6.5]; };
function chimes(b, S, g) { b.k = [0, 0, 0, 0]; CHIMES.forEach((f, i) => { const [x, z] = chimeAt(i), y = g(x, z), top = roof(S, x, z, y + 1), l = 2.5 - i * .17, end = y + 1.35 + i * .05; b.c = [14, 0, 255, 255]; turned(b, [[.012, end], [.045, end + .12], [.075, end + l * .3], [.085, end + l * .7], [.1, end + l], [.16, end + l + .5], [.12, lerp(end + l, top, .5)], [.3, top + .3]].filter((p, k, q) => !k || p[1] > q[k - 1][1]), 11, x, z); }); }
// carved by somebody with much time: a marmot, a goose and an owl, each on a block. An ice pen that no other colour gets through to
const frozen = (b, f) => { const s = b.s, c = b.scan; b.s = b.scan = function () { this.c = [16, 0, 255, 255]; this.k = [0, 0, 0, 0]; return this; }; f(b); b.s = s; b.scan = c; };
const STATUES = [[9.6, 2.4, -2.2, 1.7], [6.7, 5.2, -2.6, 1.25], [10.9, -1.2, -1.9, 1.5]];
function statues(b, g) { frozen(b, () => STATUES.forEach(([x, z, a, k], i) => { const y = g(x, z); b.s(); put(b, x, y - .1, z, a, () => F.bev(b, -.42, 0, -.42, .42, .75, .42, .05, 'y')); placed(b, x, y + .64, z, a, k, q => [marmot, goose, owl][i](q, { g: 1.7 })); })); }
// a chair of ice with a sheepskin on it
const CHAIR = [-8.6, -11.5, 1.05];
function chair(b, g) { frozen(b, () => { b.s(); const y = g(CHAIR[0], CHAIR[1]); put(b, CHAIR[0], y - .1, CHAIR[1], CHAIR[2], () => { F.bev(b, -.62, 0, -.45, .62, .5, .45, .06, 'y'); for (const s of [1, -1]) F.bev(b, s * .5 - .14, .4, -.45, s * .5 + .14, .86, .42, .06, 'y'); F.skin(b, 14, 10, (u, v) => { const w = lerp(-.64, .64, u), h = 1.9 * v * (1 - .22 * (2 * u - 1) ** 2); return [w, .3 + h, -.36 - .1 * v]; }, { both: 1 }); F.bev(b, -.64, .3, -.62, .64, 1.5, -.4, .08, 'y'); for (let i = 0; i < 5; i++) { const a = (i - 2) * .3; F.beam(b, [sin(a) * .3, 1.5, -.48], [sin(a) * .95, 2.3 - Math.abs(i - 2) * .14, -.5], .13, .13, .04); } }); }); }

// boards to walk on, ropes and lanterns
const PATH = [[4, 50], [2.6, 40], [1, 31], [-1.4, 21], [-1, 11], [0, 3.5]], LAMPS = [[7.2, 37, .9], [-3.1, 28, .8], [1.6, 17, .8], [-4.9, 8, .9], [11.2, -10, 1.2], [-11, -4, 1.1], [-3, -20.6, 1], [-14.6, -33.4, .9]];
const walk = F.curve(PATH, 10);
function boards(b, R, g) {
  const n = walk.length - 1; let d = 0;
  for (let i = 0; i < n; i++) {
    const p = walk[i], q = walk[i + 1], L = hyp(q[0] - p[0], q[1] - p[1]), a = atan2(q[0] - p[0], q[1] - p[1]), up = -atan2(g(...q) - g(...p), L);
    for (let t = d; t < L; t += .235) { const x = lerp(p[0], q[0], t / L), z = lerp(p[1], q[1], t / L); b.at(x, lerp(g(...p), g(...q), t / L) + .3, z, a + (R() - .5) * .03, up); P.larch(b, F.vary(0x9a8a74, R, .16), { wear: .1 }); F.bev(b, -.8 - R() * .05, -.035, -.108, .8 + R() * .05, .008, .108, .008, 'y'); d = t + .235 - L; } b.t = null;
    for (const s of [.55, -.55]) { const x = cos(a) * s, z = -sin(a) * s; P.dark(b); F.beam(b, [p[0] + x, g(...p) + .2, p[1] + z], [q[0] + x, g(...q) + .2, q[1] + z], .09, .12, .01); }
  }
  // posts with a rope on both sides
  for (const s of [1, -1]) { let o = null; for (let i = 0; i <= 14; i++) { const k = Math.round(i / 14 * n), p = walk[k], q = walk[Math.min(n, k + 1)], r = walk[Math.max(0, k - 1)], a = atan2(q[0] - r[0], q[1] - r[1]), x = p[0] + cos(a) * s * .93, z = p[1] - sin(a) * s * .93, y = g(x, z), h = [x + (R() - .5) * .04, y + 1.12, z]; F.log(b, [x, y - .2, z], h, .045, R, { n: 7, m: 1, pen: () => P.larch(b, 0x9a8a74, { wear: .1 }), cut: () => P.endgrain(b) }); const e = [x, y + 1.0, z]; P.cloth(b, 0xc9b184); F.rope(b, Array.from({ length: 7 }, (_, j) => [x + cos(j) * .055, y + .97 + j * .012, z + sin(j) * .055]), .014); if (o) F.rope(b, F.sag(o, e, .16, 8), .016); o = e; } }
}
// lanterns on blocks of ice along the wall, and what people have left at the gate
function gear(b, R, g) {
  LAMPS.forEach(([x, z, h], i) => put(b, x, g(x, z) + h - .32, z, i, () => Q.lantern(b, { t: 0xffdca8 })));
  put(b, 9.4, g(9.4, 48) - .02, 48, -.5, () => Q.sledge(b, R)); put(b, 10.4, g(10.4, 47.2) + .02, 47.2, -.3, () => Q.sledge(b, R, { col: 0xb0683a })); put(b, -1.6, g(-1.6, 48.5) - .1, 48.5, .4, () => Q.crate(b, .8, .6, .5, R)); put(b, -2.5, g(-2.5, 48) - .05, 48, .9, () => Q.sack(b, R)); put(b, -1.5, g(-1.6, 48.5) + .4, 48.5, 1, () => Q.lantern(b));
  put(b, 8.6, g(8.6, 51), 51, .2, () => Q.signpost(b, 2.3, R, { white: 1 }));
  // poles with red cloths show the way through the snow
  for (let i = 0; i < 6; i++) for (const s of [1, -1]) { const z = 55 + i * 7.5, x = 4.5 + s * 2.6 + 1.5 * sin(i * .8), y = g(x, z); P.larch(b, 0xb09a72); b.cyl([x, y - .3, z], [x + .05 * s, y + 1.9, z], .022, .016, 7); put(b, x + .05 * s, y + 1.6, z, 1.1 + R() * .4, () => Q.flag(b, .34, .24, [0xc23a30], { wave: .05 })); }
}
// who lives at the very back: a snowman in a deck chair, ready for the summer
const AT_BACK = [-13, -37.6, -.2];
function sunny(b, R, g) {
  put(b, AT_BACK[0], g(AT_BACK[0], AT_BACK[1]) + .12, AT_BACK[1], AT_BACK[2], () => {
    P.fresh(b); for (const s of [1, -1]) { F.beam(b, [s * .36, 0, .52], [s * .36, 1.12, -.66], .035, .05, .008); F.beam(b, [s * .325, 0, -.5], [s * .325, .48, .62], .035, .05, .008); } for (const [y, z] of [[1.08, -.62], [.45, .57], [.06, .46], [.06, -.44]]) F.beam(b, [-.37, y, z], [.37, y, z], .03, .04, .008);
    F.skin(b, 12, 16, (u, v) => { const t = v, y = lerp(.45, 1.08, t) - .52 * t * (1 - t) * (1.7 - t), z = lerp(.57, -.62, t); return [lerp(-.3, .3, u), y - .02 * (1 - (2 * u - 1) ** 2), z]; }, { both: 1, pen: u => P.cloth(b, (u * 6 | 0) % 2 ? 0xf2ead8 : 0xe0a53a) });
    const cold = 0xeff4f9; b.s(cold, .9); const lump = (x, y, z) => (noise(x * 9, y * 9, z * 9) - .5) * .03; blob(b, (x, y, z) => su(su(egg(x, y - .56, z - .02, .33, .3, .32), egg(x, y - .93, z + .2, .25, .24, .24), .05), egg(x, y - 1.29, z + .33, .19, .185, .185), .03) + lump(x, y, z), [-.4, .2, -.7], [.4, 1.55, .4], .034, { pen: () => b.s(F.vary(cold, R, .03), .9) });
    b.s(0xe8742a, .6); tube(b, [[0, 1.3, -.16], [.01, 1.29, -.02], [.0, 1.275, .1]], t => .034 * (1 - t) + .004, 9); // carrot, dark glasses, a smile of coal
    b.s(0x0c0d10, .08); for (const s of [1, -1]) F.skin(b, 14, 5, (u, v) => { const a = u * TAU, r = v; return [s * .075 + cos(a) * .062 * r, 1.345 + sin(a) * .046 * r - .012 * s * cos(a) * r, -.158 + .012 * (1 - r * r) - .5 * (s * .075 + cos(a) * .062 * r) ** 2 * 3]; }, { round: 1 }); b.s(0xc23a30, .3); F.beam(b, [-.02, 1.365, -.148], [.02, 1.365, -.148], .012, .012, .003); for (const s of [1, -1]) F.beam(b, [s * .135, 1.36, -.18], [s * .185, 1.35, -.34], .01, .012, .003);
    b.s(0x1c1a1a, .8); for (let i = 0; i < 6; i++) { const a = (i - 2.5) * .3; ball(b, [sin(a) * .115, 1.215 + .03 * a * a - .02, -.166 - .06 * a * a], .013, 7, 5); } for (let i = 0; i < 3; i++) ball(b, [0, .86 + i * .11, .035 - i * .055], .02, 8, 6);
    P.barked(b, 0x6a4a34); const twig = l => tube(b, l, t => .014 * (1 - t * .5), 6); twig([[.2, 1.0, -.16], [.42, .92, .04], [.62, .82, .2]]); twig([[.62, .82, .2], [.7, .84, .24]]); twig([[-.2, 1.02, -.18], [-.44, 1.1, -.12], [-.58, 1.34, -.2]]); twig([[-.58, 1.34, -.2], [-.64, 1.42, -.16]]); twig([[-.58, 1.34, -.2], [-.55, 1.44, -.24]]);
    // a scarf, just in case
    F.skin(b, 26, 6, (u, v) => { const a = -u * TAU, q = v * TAU; return [cos(a) * (.165 + cos(q) * .03), 1.12 + sin(q) * .032 + .01 * sin(a * 3), -.27 + sin(a) * (.15 + cos(q) * .03)]; }, { round: 1, pen: u => P.wool(b, (u * 13 | 0) % 2 ? 0x2f62a3 : 0xf2ead8) }); put(b, .1, 1.1, -.1, .2, () => { P.wool(b, 0x2f62a3); F.bev(b, -.045, -.3, -.012, .045, 0, .012, .008); P.wool(b, 0xf2ead8); for (let i = 0; i < 5; i++) b.bar([-.036 + i * .018, -.36, 0], [-.036 + i * .018, -.3, 0], .007); });
  });
  // a stool with something cold to drink, a sunflower in a pot, a ball, a suitcase, and a picture of the sun as others have described it
  const p = (x, z, y, t, f) => { const a = AT_BACK[2], X = AT_BACK[0] + x * cos(a) + z * sin(a), Z = AT_BACK[1] - x * sin(a) + z * cos(a); put(b, X, g(X, Z) + .1 + y, Z, a + t, f); };
  p(.95, .35, 0, 0, () => { Q.stool(b, R, { h: .42 }); P.glaze(b, 0xf0c23a); turned(b, [[.028, .425], [.034, .43], [.042, .57], [.04, .57], [.036, .56], [.001, .56]], 14); P.glaze(b, 0xe04a3a); tube(b, [[.0, .5, 0], [.03, .62, .01], [.06, .64, .02]], .005, 6); });
  p(-1.05, .1, 0, .3, () => { P.rusty(b, 0xb8623a); turned(b, [[.13, 0], [.14, .01], [.18, .27], [.2, .28], [.2, .32], [.175, .32], [.165, .27], [.001, .26]], 18); P.wool(b, 0x4f7a34); tube(b, [[0, .25, 0], [.02, .7, .01], [0, 1.2, .03], [.0, 1.4, .09]], .014, 7); for (const [y, a] of [[.6, .4], [.78, 3.3], [.98, 1.6]]) F.skin(b, 4, 6, (u, v) => { const w = .1 * sin(v * Math.PI) ** .7 * (u - .5) * 2, l = v * .26; return [cos(a) * l - sin(a) * w, y + .1 * v - .16 * v * v + .02 * Math.abs(u - .5), sin(a) * l + cos(a) * w]; }, { both: 1 });
    for (let k = 0; k < 2; k++) for (let i = 0; i < 17; i++) { const a = (i + k * .5) / 17 * TAU, d = [cos(a), sin(a)], z = .1 + k * .012, r1 = .19 - k * .025, e = [-d[1] * .026, d[0] * .026]; b.s(F.vary(0xf0b41e, R, .1), .7); const m = .125, A = [d[0] * .07, 1.42 + d[1] * .07, z], T = [d[0] * r1, 1.42 + d[1] * r1, z + .03], L = [d[0] * m + e[0], 1.42 + d[1] * m + e[1], z + .012], Rr = [d[0] * m - e[0], 1.42 + d[1] * m - e[1], z + .012]; b.quad(A, Rr, T, L); b.quad(A, L, T, Rr); }
    b.s(0x4a2f1c, .95); ball(b, [0, 1.42, .1], [.082, .082, .03], 16, 8); });
  p(.75, 1.15, .16, .4, () => F.skin(b, 24, 12, (u, v) => { const a = -u * TAU, e = (v - .5) * Math.PI; return [cos(a) * cos(e) * .17, sin(e) * .17, sin(a) * cos(e) * .17]; }, { round: 1, pen: u => P.enamel(b, [0xd9362a, 0xf4efe2, 0x2f7ab8, 0xf4efe2, 0xf0b41e, 0xf4efe2][u * 6 | 0]) }));
  p(-.75, 1.0, 0, -.5, () => { P.leather(b, 0x8a5a34); F.bev(b, -.32, .01, -.1, .32, .42, .1, .03); P.leather(b, 0x5a3820); for (const x of [-.19, .19]) F.bev(b, x - .02, .005, -.106, x + .02, .426, .106, .004); P.brass(b); for (const x of [-.19, .19]) F.bev(b, x - .026, .3, .1, x + .026, .345, .112, .003); P.leather(b, 0x3a2416); tube(b, [[-.07, .42, 0], [-.06, .465, 0], [.06, .465, 0], [.07, .42, 0]], .011, 7); b.s(0xf0b41e, .6); disc3(b, .03, .2, .1025, .06); b.s(0x3f7f5a, .6); disc3(b, -.1, .12, .1025, .035); });
  p(1.55, -.35, 0, -.6, () => { P.fresh(b); for (const q of [[-.28, 0, .1], [.28, 0, .1], [0, 0, -.42]]) F.beam(b, q, [q[0] * .15, 1.35, -.1], .03, .03, .006); F.beam(b, [-.3, .62, .06], [.3, .62, .06], .03, .035, .006); b.at; put(b, 0, .64, .045, 0, () => { b.s(0xf4efe2, .9); F.bev(b, -.28, 0, -.008, .28, .44, .008, .003); b.s(0xf4c21e, .8); disc3(b, 0, .23, .0095, .085); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + .1, c = cos(a), s = sin(a); b.quad([c * .105 - s * .012, .23 + s * .105 + c * .012, .0095], [c * .105 + s * .012, .23 + s * .105 - c * .012, .0095], [c * (.16 + .02 * (i & 1)) + s * .008, .23 + s * (.16 + .02 * (i & 1)) - c * .008, .0095], [c * (.16 + .02 * (i & 1)) - s * .008, .23 + s * (.16 + .02 * (i & 1)) + c * .008, .0095]); } b.s(0x3a2a1e, .8); disc3(b, -.03, .25, .0105, .009); disc3(b, .03, .25, .0105, .009); for (let i = 0; i < 6; i++) { const a = Math.PI * (1.2 + i * .12); disc3(b, cos(a) * .045, .235 + sin(a) * .045, .0105, .006); } }); });
}
const disc3 = (b, x, y, z, r, n = 14) => { const o = b.v([x, y, z], [0, 0, 1]); for (let i = 0; i <= n; i++) b.v([x + cos(i / n * TAU) * r, y + sin(i / n * TAU) * r, z], [0, 0, 1]); for (let i = 0; i < n; i++) b.I.push(o, o + 1 + i, o + 2 + i); };
// what the lanterns stand on
const blocks = (b, g) => frozen(b, () => LAMPS.forEach(([x, z, h], i) => { b.s(); const y = g(x, z); put(b, x, y - .1, z, i * .7, () => F.bev(b, -.24, 0, -.24, .24, h - .22, .24, .05, 'y')); }));

// what the ice has carried down: rocks along both sides, and lumps of it that have fallen off the front
function moraine(b, R, S, g) { for (let i = 0; i < 30; i++) { const z = 47 - i * 4.4 + (R() - .5) * 3, k = i % 2 ? 1 : -1, x = S.mid(z) + k * S.breadth(Math.min(z, 44)) * (.99 + .16 * R()), r = .45 + 1.5 * R() ** 2.2; const l = [r * (.9 + R() * .5), r * (.55 + R() * .3), r * (.8 + R() * .4)], t = F.vary(0xa39d92, R, .16); boulder(b, [x, g(x, z) + l[1] * .25, z], l, i + 70, { cell: Math.max(.15, r * .25), turn: R() * 6, snow: .1 + .12 * R(), stone: () => P.granite(b, t), white: () => P.snowy(b) }); } }
function lumps(b, R, g) {
  for (let i = 0; i < 11; i++) {
    const x = [-21, -16, -12.5, -9, -6.2, 11.5, 14, 17.5, 21, 24, -4.6][i] + R(), z = 46.5 + R() * 6 - Math.abs(x) * .1, r = .4 + 1.1 * R() ** 1.6, w = r * (.7 + R() * .5), d = r * (.6 + R() * .5), a = R() * 6, t = (R() - .5) * .9, c = cos(a), q = sin(a), y0 = g(x, z) + r * .35, s = R() * 90;
    b.k = [0, 0, 0, 0]; blob(b, (X, Y, Z) => { const u = X - x, v = Y - y0, h = Z - z, m = u * c - h * q, n = u * q + h * c, o = m * cos(t) - v * sin(t), p = m * sin(t) + v * cos(t); return brick(o, p, n, w, r, d, .06) + (noise(o * 1.6 + s, p * 1.6, n * 1.6) - .5) * r * .55; }, [x - r * 2, y0 - r, z - r * 2], [x + r * 2, y0 + r * 1.9, z + r * 2], Math.max(.13, r * .2), { pen: (X, Y, Z, nx, ny) => { b.c = [26, 255 * smooth(.55, .95, ny), 0, 30]; b.k = [0, 0, 0, 0]; } });
  }
}

// ---- everything together
export function build(c) {
  const s = new Spot(c, ...AT.ice), g = s.table(-56, -114, 56, 100, 2.5), S = shapes(g), gate = [3.6, g(3.6, 44) + 3, 49]; s.free(0, -28, 90); s.free(4, 72, 28);
  const skin = icy(LAMPS.map(([x, z, h]) => [x, g(x, z) + h, z, 1]), gate, [HOLE[0], 19, HOLE[1]]);
  s.draw(parts(12, (b, p) => back(b, S, 1.5, p)), b => blob(b, S.ice, [-49, -14, -110], [49, 36, 52], 3.3, { pen: pen(b, S) }), 80, { split: 250, skin });
  s.draw(steps(31, [b => { b.k = [0, 0, 0, 0]; }, ...parts(36, (b, p) => halls(b, S, .52, p)), b => floor(b, S, g, .8), (b, R) => chute(b, S, g, R), (b, R) => { chimes(b, S, g); icicles(b, S, g, R, 90); }, b => statues(b, g), b => { chair(b, g); blocks(b, g); }]), null, 60, { split: 135, mid: b => { halls(b, S, 1.3); floor(b, S, g, 2); }, wide: 262, gone: 1, skin });
  s.draw(steps(32, [(b, R) => boards(b, R, g), (b, R) => { gear(b, R, g); sunny(b, R, g); }]), null, 60, { split: 95, gone: 1 });
  s.draw(steps(33, [(b, R) => moraine(b, R, S, g)]), null, 60, { split: 170, gone: 1 }); s.draw(steps(34, [(b, R) => lumps(b, R, g)]), null, 60, { split: 170, gone: 1, skin });
  LAMPS.forEach(([x, z, h]) => s.lamp(x, g(x, z) + h, z, .8, 11));
  notice(s, 'whisper', 6.5, g(6.5, 48.2), 48.2, -.25, .95, { h: 1.42, white: 1, seed: 31 }); guide(s, 8.6, g(8.6, 51), 51, 2.3, [['Hut', 'summit'], ['Veil', 'veil'], ['Basins', 'basins']], { white: 1, seed: 32 });
  // solid: walls along the edge of the ice at the height of a chest, so the gate stays open, and once more higher up round the hall
  const top = (x, z) => { let y = S.rise(x, z) + 1, k = 0; while (S.body(x, y, z) > 0) { y -= .4; if (y < g(x, z) + .3 || k++ > 70) return NaN; } return y + .15; };
  for (const r of outline((x, z) => S.ice(x, g(x, z) + 1.2, z), -50, -104, 50, 50, .7)) if (r.length > 6) wall(s, thin(r, .2), 1.5, (x, z) => g(x, z) - 1.5, (x, z) => { let t = 0; for (const [a, c] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) { const q = top(x + a, z + c); if (q > t) t = q; } return Math.min(g(x, z) + 5.4, t); }, { out: -1 });
  const upto = (x, z) => { const y1 = g(x, z) + 11; for (let y = y1 - 6; y < y1; y += .4) if (bore(x, y, z) < 2) return y; return y1; }; // the upper wall ends below the slide
  for (const r of outline((x, z) => z > 3 ? 1 : S.cave(x, g(x, z) + 6.6, z), -20, -26, 20, 6, .7)) if (r.length > 6) wall(s, thin(r, .2), 1.5, (x, z) => g(x, z) + 5.2, upto);
  // and a lid on everything one can walk on; round the hole and at the front in smaller pieces
  const low = (x, z) => { const y = g(x, z); let m = 9; for (const h of [1.2, 4, 8]) m = Math.min(m, S.cave(x, y + h, z)); return S.cave(x, y + 1.2, z) < 0 ? roof(S, x, z, y + 1.4) : m < 3.4 ? top(x, z) - 2 : y - 1; };
  lid(s, -48, -104, 48, 36, 4, (x, z) => x > -12 && x < 12 && z > -20 && z < 4 ? NaN : top(x, z), low, 2.4); lid(s, -32, 36, 32, 50, 2, top, low, 2.4);
  // where the slide runs there is ice over it and under it: [upper side, underside] of every layer over a point, from above
  const seen = new Map(), layers = (x, z) => {
    const k = x * 1e4 + z; let l = seen.get(k), t = null; if (l) return l; seen.set(k, l = []);
    for (let y = S.rise(x, z) + .5, y1 = g(x, z) + 1.4; y > y1; y -= .3) {
      const ice = S.ice(x, y, z) < 0; if (ice && t === null) t = y + .2; else if (!ice && t !== null) { l.push([t, y + .3]); t = null; }
    }
    if (t !== null) l.push([t, g(x, z) - 1]); return l;
  };
  const over = (x, z) => { const l = layers(x, z)[0]; return l && l[0] > S.rise(x, z) - 1.5 ? l : null; };
  const below = (x, z) => layers(x, z).find(l => l[0] < S.rise(x, z) - 1.5 && l[0] > g(x, z) + 4);
  lid(s, -12, -20, 12, 4, 2, (x, z) => over(x, z) ? top(x, z) : NaN, (x, z) => over(x, z)[1], 2.4);
  lid(s, -12, -20, 12, 4, 2, (x, z) => below(x, z)?.[0] ?? NaN, (x, z) => below(x, z)[1], 2.4);
}

// The glacier breathes: flakes rise through the hole, mist lies in the gate, by day a pale beam stands in the hall; and the hall answers whoever plays on the icicles
export function live(G) {
  const s = new Spot({ land: G.col.land }, ...AT.ice), V = (x, y, z) => { const p = s.pos(x, y, z); return { x: p[0], y: p[1], z: p[2] }; };
  const low = V(HOLE[0] - .4, 2.2, HOLE[1] + .6), high = V(HOLE[0] + .6, 25, HOLE[1] - .5), far = V(-9, 5, -14); let t = 0, m = 0, q = [];
  return {
    on: { icicles(n) { q.push([.38, CHIMES[n % 8], .30], [.80, CHIMES[n % 8] * 2, .14]); } },
    update(dt) {
      if (q.length) { for (const e of q) if ((e[0] -= dt) <= 0) G.audio.note('chime', e[1], 2.6, { at: far, ref: 14, v: e[2] }); q = q.filter(e => e[0] > 0); }
      const c = G.P.camera.position, d = hyp(c.x - s.x, c.z - s.z), y = c.y - s.y; if (d > 120 || y > 50 || y < -40) return; const R = G.R;
      if (d < 26 && y < 14) { const k = G.fx.lum * .5; if (k > .1) G.fx.ray(high, low, 3.3, [.52 * k, .86 * k, k], 6, .30, 2); }
      if ((t -= dt) < 0) { t = .08; const a = R() * TAU, r = Math.sqrt(R()) * 2.1; G.fx.add(KIND.GLOW, low.x + cos(a) * r, low.y + R() * 8, low.z + sin(a) * r, (R() - .5) * .8, 3 + R() * 3, (R() - .5) * .8, .012 + R() * .016, 2.4, [.5 + G.fx.lum * .4, .6 + G.fx.lum * .5, .75 + G.fx.lum * .5], .7, { g: -1.2 }); }
      if ((m -= dt) < 0) { m = .55; const p = V(3.5 + (R() - .5) * 8, 0, 44 + R() * 6), L = .3 + G.fx.lum * .3; G.fx.add(KIND.DUST, p.x, s.y - 10 + R() * .8, p.z, (R() - .5) * .3, .04, .45, 1.1, 6, [.72 * L, .82 * L, .9 * L], .055, { gr: .55, dr: .05 }); }
    }
  };
}
