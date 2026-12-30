// The Nine Cooks: nine towers of limestone stand round a pool in the outer bay, as if round a pot. Between two of them one gets in, through a cave. Smaller ones stand about in the sea outside.
// This file says where everything is; hanlu_karst.js draws the stone.
import { Mould } from './ravipura_land.js';
import { U } from '../../render/glsl.js';
import { SEA, PI, sin, cos, min, max, abs, hypot, sqrt, atan2, floor } from './hanlu_kit.js';
import { rng, lerp, clamp, smooth } from '../../core/util.js';
import { Rock, show, gap } from './hanlu_karst.js';
import { LEN, BALCONY, LOOKOUT, NOOK } from './hanlu_rafts.js';
export const POT = [420, 4180]; // the middle of the pool
const at = (u, v) => [POT[0] + u, POT[1] + v], deg = PI / 180;
// the passage: along the line v = 0, its middle at u = GATE. How far each wall is from the middle line at the height y
export const GATE = -66, roof = u => 8.2 + 6 * smooth(13, 6, abs(u)) + 2 * smooth(15, 26, abs(u)), wide = u => 4.4 + 4.2 * smooth(13, 6, abs(u)) + 5 * smooth(15, 27, abs(u));
const cut = (u, y) => { const w = wide(u), t = (y - .5) / (roof(u) - .5); return t <= 0 ? w : t < 1 ? w * sqrt(1 - t * t) : -3 * smooth(0, 2, y - roof(u)); };
// [u, v, radius, height, how flat on top, the top's lean, ...]. The tall ones stand in the north, towards the city, the low ones where the sun has to get in
const RING = [[200, 58, 30, 3.2, [-3, -2], 1], [240, 102, 25, 2.4, [-2, 4], 0], [280, 74, 24, 3.6, [3, 2], 0], [320, 92, 26, 2.6, [-3, 3], 0], [0, 66, 25, 3.2, [2, 0], 0], [40, 83, 25, 2.5, [2, -3], 0], [80, 50, 24, 3.8, [0, 2], 0], [120, 61, 24, 2.6, [-2, 2], 0], [160, 45, 30, 3, [-2, 1], 1]];
const OUT = [[-118, -98, 9.5, 27, 3.4, [1, 0], .46], [-64, -170, 19, 78, 2.6, [3, 2]], [42, -156, 15, 45, 3, [2, 0]], [86, -140, 12.5, 37, 2.6, [-2, 0]], [170, -44, 21, 95, 2.4, [3, 3]], [180, 66, 16, 57, 3.2, [0, -2]], [96, 152, 21, 71, 2.6, [-2, 2]], [-54, 160, 17, 49, 3.4, [1, 1]], [-178, 122, 20, 82, 2.5, [2, -3]], [-268, -52, 13, 40, 3, [-1, 1]], [-240, -156, 23, 106, 2.5, [4, 2]], [214, -172, 12, 32, 3, [0, 1]], [12, 236, 14, 53, 2.6, [-1, 0]], [-336, 66, 10, 24, 3.4, [0, 0], .2], [207, 12, 5.2, 9.5, 2.2, [.4, 0], .12]];
// the ground of the pool: a beach in the east, shallow in front of it, deep under the southern wall. u, v: from the middle of the pool
export const shoreAt = a => 27 + 9 * (a / .75) ** 2; // how far the water's edge is from the middle, in the direction a (0: east)
const bed = (u, v) => { const r = hypot(u, v), a = atan2(v, u), s = r - shoreAt(clamp(a, -1.1, 1.1)), side = smooth(.8, 1.15, abs(a)); return lerp(SEA + (s > 0 ? min(1.9, s * .13) : max(-7.5, s * .20)), SEA - 6 - 7 * smooth(-10, 26, v), side); };

export function cooks(k) {
  const { c, land } = k, [X, Z] = POT, M = new Mould(land);
  const rocks = [...RING.map(([a, h, r, flat, lean, gate], i) => { const [x, z] = gate ? at(GATE, a > 180 ? -23 : 23) : at(cos(a * deg) * 66, sin(a * deg) * 66); return new Rock({ x, z, r, h, flat, lean, seed: 11 + i * 7, cut: gate ? cut : null, mx: X + GATE, mz: Z }); }), ...OUT.map(([u, v, r, h, flat, lean, nail = 0], i) => { const [x, z] = at(u, v); return new Rock({ x, z, r, h, flat, lean, nail, seed: 101 + i * 5 }); })];
  // the sea bed rises towards every rock, and inside of it to just above the water: maps, waves and ships see an island there. Boats go through the passage, so not beside it
  M.at([X, 0, Z], 420, (u, v, o) => { let y = o; for (const q of rocks) { const d = hypot(u + X - q.x, v + Z - q.z) - q.r * (1 - q.nail); y = max(y, d < -q.r * .35 && !(q.cut && abs(v) < 19) ? SEA + 1.2 : lerp(SEA - 3.2, o, smooth(-2, 34, d))); } const r = hypot(u, v); return r < 46 ? lerp(bed(u, v), y, smooth(40, 46, r) * smooth(.7, 1.1, abs(atan2(v, u)))) : y; }); M.done();
  k.bare(X, Z, 120); for (const q of rocks) k.bare(q.x, q.z, q.r + 14); k.noBoats(X, Z, 300);
  U.uPool.value.set(X, Z, 47, 1); U.uPoolC.value.set(.010, .125, .110, 0); // still, green and blue, over pale sand
  (c.paths ??= []).push({ p: Array.from({ length: 13 }, (_, i) => { const a = (i - 6) * .115, r = shoreAt(a) + 9.5; return at(cos(a) * r, sin(a) * r); }), w: 21, k: 2 }); // sand
  rocks.forEach((q, i) => { q.solids(k, i < 9 ? 3 : q.r > 11 ? 6 : 8); q.plant(k); });
  // how much sky a point sees: little at the foot of the walls round the pool, nothing in the passage. Kept for the chip
  const shade = ([x, y, z, , room], [nx, , nz]) => { const u = x - X, v = z - Z, r = hypot(u, v), g = abs(u - GATE), into = r < 92 ? max(0, -(nx * u + nz * v) / (r || 1)) : 0; return [lerp(1, lerp(.62, 1, smooth(0, 62, y)), into), room ? .84 * smooth(25, 12, g) : 0]; };
  k.late.push(P => show(P, land, rocks, shade)); wood(k, rocks.slice(0, 9));
  return rocks;
}

// how far one can go towards the stone. raw(i): what is free at the place i. The line may come nearer by g from one place to the next and no faster, so it goes round every nose in time; then it is smoothed over n places
const even = (raw, g, n) => { const m = new Map(), l = new Map(), r = i => m.get(i) ?? (m.set(i, raw(i)), m.get(i)), low = i => { let q = l.get(i); if (q === undefined) { q = 1e3; for (let b = -44; b <= 44; b++) q = min(q, r(i + b) + g * max(0, abs(b) - n)); l.set(i, q); } return q; }, f = i => { let s = 0; for (let a = -n; a <= n; a++) s += low(i + a); return s / (2 * n + 1); }; return t => { const i = floor(t); return lerp(f(i), f(i + 1), t - i); }; };

// what is made of wood: a walk from the village through the passage and along the northern wall to the beach; from there stairs up the southern wall to a balcony and on to a lookout
function wood(k, ring) {
  const [X, Z] = POT, EDGE = .96, R = rng(6107), put = (n, p, y, a, o) => k.put(n, p[0], y, p[1], a, o), // along the wall of the pool, in degrees: the height there is y at a0 and grows by g from one degree to the next
    round = (a0, y, g, e) => { const f = even(i => { const h = y + (i - a0) * g; return gap(ring, X, Z, cos(i * deg), sin(i * deg), h - .3 - g * 1.5, h + 2.6 + g * 3, .5); }, .15, 3); return a => { const d = f(a) - e; return at(cos(a * deg) * d, sin(a * deg) * d); }; };
  // pieces of LEN metres along pos(t, y) from t0 on, until t1 or until there are n. Each one climbs by rise
  const lay = (kind, pos, t0, t1, y, rise = 0, n = 999, start) => { let t = t0, [x, z] = start ?? pos(t, y), a = 0; const out = []; for (let i = 0; i < n && t < t1; i++) { let u = t, v = t + 9; for (let q = 0; q < 18; q++) { const m = (u + v) / 2, p = pos(m, y); hypot(p[0] - x, p[1] - z) < LEN ? u = m : v = m; } const p = pos(v, y); a = atan2(p[0] - x, p[1] - z); const c = [(x + p[0]) / 2, (z + p[1]) / 2], far = gap(ring, c[0], c[1], cos(a), -sin(a), y - 2.2, y - .2, .3) > 2.5; put(far && kind === 'cwDeck' ? 'cwSpan' + i % 2 : far && kind === 'cwStep' ? 'cwHigh0' : kind + i % 3, c, y + rise / 2, a); k.ramp([x, y, z], [p[0], y + rise, p[1]], 1.7, .5); out.push([x, y, z, a]); [x, z] = p; y += rise; t = v; } out.end = [x, y, z, a, t]; return out; };
  const lampAt = ([x, y, z, a]) => { put('cwLamp', [x - cos(a) * .70, z + sin(a) * .70], y, a); k.lamp(x - cos(a) * .13, y + 1.95, z + sin(a) * .13, .5, 11); };
  // the level part
  const side = even(u => min(9.6, gap(ring, X + u, Z, 0, -1, -.7, 2.1, .5)), .22, 3), level = round(0, -.5, 0, EDGE), line = [...Array.from({ length: 53 }, (_, i) => at(i - 97, -(side(i - 97) - EDGE))), ...Array.from({ length: 138 }, (_, i) => level(i - 168))], along = t => { const i = clamp(floor(t), 0, line.length - 2), f = t - i; return [lerp(line[i][0], line[i + 1][0], f), lerp(line[i][1], line[i + 1][1], f)]; };
  const up = lay('cwUp', along, 0, 1e3, -1.08, .58, 1), flat = lay('cwDeck', along, up.end[4], line.length - 3, -.5, 0, 999, [up.end[0], up.end[2]]), down = lay('cwDown', along, flat.end[4], 1e3, -.5, -.5, 1, [flat.end[0], flat.end[2]]);
  flat.forEach((p, i) => { const u = p[0] - X; if (i === 1 || u > GATE + 24 && i % 7 === 3) lampAt(p); }); put('cwPost', [down.end[0] - cos(down.end[3]) * .77, down.end[2] + sin(down.end[3]) * .77], down.end[1], down.end[3]);
  // the stairs, and the two floors
  const foot = round(23, 0, .44, 1.15)(23), y0 = k.h(...foot) + .03, one = lay('cwStep', round(23, y0, .44, 1.15), 23, 1e3, y0, 1.44, 11), [bx, by, bz, , ba] = one.end, L = BALCONY[2] / 2, d1 = hypot(bx - X, bz - Z), B = ba * deg + Math.asin(L / d1), bd = d1 * cos(B - ba * deg) - .5, deck = (c, d, a, x, z) => [X + cos(c) * d + cos(a) * x + sin(a) * z, Z + sin(c) * d - sin(a) * x + cos(a) * z];
  const b = (x, z) => deck(B, bd, -B, x, z), floorAt = (p, x0, x1, l, y, a) => { const [x, z] = p((x0 + x1) / 2, 0); k.box(x, z, x1 - x0, l, a, y - .5, y); }; put('cwBalcony', b(0, 0), by, -B); floorAt(b, ...BALCONY, by, -B); put('cwSpoon', b(0, 0), by, -B); one.forEach((p, i) => { if (i % 4 === 1) lampAt(p); });
  { const [x, z] = b(-3.2, 0); k.box(x, z, 10.4, .86, -B, by, by + .30); const [u, v] = b(-8.7, 0); k.disc(u, v, 1.0, by - .3, by + .02, 10); for (const [x, z, a] of [[1.25, .16, 0], [1.9, -.42, 1], [1.95, .5, 2]]) { put('cwJar', b(x, z), by + (abs(z) < .3 ? .40 : 0), a); const p = b(x, z); k.disc(p[0], p[1], .42, by, by + 1.0, 8); } }
  const far = b(.4, L), a2 = atan2(far[1] - Z, far[0] - X) / deg, two = lay('cwStep', round(a2, by, .44, 1.15), a2, 1e3, by, 1.44, 8), [lx, ly, lz, , la] = two.end, W = LOOKOUT[1], d2 = hypot(lx - X, lz - Z), C = la * deg + Math.asin(W / d2), cd = d2 * cos(C - la * deg) + LOOKOUT[2] / 2 - 1, l = (x, z) => deck(C, cd, -C - PI / 2, x, z); put('cwLookout', l(0, 0), ly, -C - PI / 2); floorAt(l, ...LOOKOUT, ly, -C - PI / 2); two.forEach((p, i) => { if (i % 4 === 2) lampAt(p); });
  // the hollow behind the balcony
  const V = 59.4 * deg, nook = (x, z) => deck(V, 46.4, -V, x, z); put('cwNook', nook(0, 0), by - .03, -V); floorAt(nook, ...NOOK, by - .03, -V);
  k.marks = { start: up[0], beach: down.end, foot: [foot[0], y0, foot[1]], balcony: [...b(0, 0), by, B / deg, bd], lookout: [...l(0, 0), ly, C / deg, cd], tip: [...b(-8.7, 0), by + .02], flat, b, l, nook };
  // nothing grows through the boards
  const on = ([x, y, z], t = 0) => [[b, by, B, BALCONY[2] / 2, ...BALCONY], [nook, by, V, NOOK[2] / 2, ...NOOK], [l, ly, C + PI / 2, LOOKOUT[2] / 2, ...LOOKOUT]].some(([f, Y, a, w, x0, x1]) => { const [x0w, z0w] = f(0, 0), u = x - x0w, v = z - z0w, p = u * cos(a) + v * sin(a), q = -u * sin(a) + v * cos(a); return y > Y - 2.4 - t && y < Y + 1.2 && p > x0 - .5 - t && p < x1 + .4 + t && abs(q) < w + .5 + t; }) || [...flat, ...one, ...two].some(f => hypot(f[0] - x, f[2] - z) < 1.7 + t && y > f[1] - 1.5 - t && y < f[1] + 1.8);
  k.shrubs = k.shrubs.filter(s => !on(s)); k.trees = k.trees.filter(s => !on(s, 1.6));
}
