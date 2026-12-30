// The gates of the tunnels: what stands round the mouth where a road or a railway goes into a hill. Each land builds them its own way, in every width it needs.
// The way comes out towards +z; y 0 is its surface, and at z 0 the lining of the tunnel begins (../tunnel.js). gate(): the name of the shape for a land and half the width of the way.
import { PREFABS as D, M } from '../prefabs.js'; import { LOD, RANGE, BIG } from '../props.js'; import { sin, cos, hypot } from '../../core/exact.js'; import { rng } from '../../core/util.js';
import { slab, tube, turn, ball } from '../more/craft.js'; import { WALL, SPRING, RISE, FOOT, DOOR, STAIR } from '../tunnel.js';
const { max, min, abs, round, sqrt, PI } = Math, SIDES = [-1, 1];
export const gate = (land, h, far = '') => `gate_${land}_${round(h * 10)}${far}`;

// ---- the pieces
// a place on the edge of the arch: t from 0 (right) over the crown to PI (left), d metres outside it; a: half its width. It is a hand's breadth narrower than the tunnel, so that nothing of the lining looks out below the stones
const UP = RISE - .1;
export const bow = (a, t, d = 0) => { const c = cos(t), s = sin(t), m = d / hypot(c / a, s / UP); return [c * (a + m / a), SPRING + s * (UP + m / UP)]; };
// n + 1 values of t that divide the arch into equal lengths
export function even(a, n) {
  const N = 240, L = [0]; let p = bow(a, 0, .4); for (let i = 1; i <= N; i++) { const q = bow(a, PI * i / N, .4); L.push(L[i - 1] + hypot(q[0] - p[0], q[1] - p[1])); p = q; }
  return Array.from({ length: n + 1 }, (_, k) => { const w = L[N] * k / n; let i = 0; while (i < N - 1 && L[i + 1] < w) i++; return PI * (i + (w - L[i]) / (L[i + 1] - L[i])) / N; });
}
// a stone of any outline, given from the front, that stands forward from z0 to z1; its front edges are cut by c. open: sides that nobody sees
export function stone(b, P, z0, z1, c = .025, open = []) {
  let A = 0; const n = P.length; P.forEach((p, i) => { const q = P[(i + 1) % n]; A += p[0] * q[1] - q[0] * p[1]; }); if (A < 0) { P = [...P].reverse(); open = open.map(i => (n * 2 - 2 - i) % n); }
  const E = P.map((p, i) => { const q = P[(i + 1) % n], x = q[0] - p[0], y = q[1] - p[1], l = hypot(x, y) || 1; return [y / l, -x / l]; });
  const I = P.map((p, i) => { const u = E[(i + n - 1) % n], v = E[i], k = c / (1 + u[0] * v[0] + u[1] * v[1]); return [p[0] - (u[0] + v[0]) * k, p[1] - (u[1] + v[1]) * k]; });
  if (n === 4) b.quad(...I.map(p => [...p, z1]), undefined, [0, 0, 1]); else for (let i = 1; i + 1 < n; i++) b.tri([...I[0], z1], [...I[i], z1], [...I[i + 1], z1], [0, 0, 1]);
  P.forEach((p, i) => { const q = P[(i + 1) % n], [x, y] = E[i]; b.quad([...p, z1 - c], [...q, z1 - c], [...I[(i + 1) % n], z1], [...I[i], z1], undefined, [x * .7, y * .7, .7]); if (!open.includes(i)) b.quad([...p, z0], [...q, z0], [...q, z1 - c], [...p, z1 - c], undefined, [x, y, 0]); });
}
// one stone of the arch, from t0 to t1, d0 to d1 metres outside its edge
export const wedge = (b, a, t0, t1, d0, d1, z0, z1, c) => { const m = (t0 + t1) / 2, g = .0012; t0 += g; t1 -= g; stone(b, [bow(a, t0, d0), bow(a, t0, d1), bow(a, m, d1), bow(a, t1, d1), bow(a, t1, d0), bow(a, m, d0)], z0, z1, c); };
// mortar, set back a little: what one sees from below in the joints between the stones of the arch
export function mortar(b, a, z0, z1) {
  b.scan('concrete', 0x5f5b54, { wear: .8 });
  for (let i = 0; i < 24; i++) { const p = bow(a, PI * i / 24, .03), q = bow(a, PI * (i + 1) / 24, .03), l = hypot(q[0] - p[0], q[1] - p[1]); b.quad([...p, z0], [...p, z1], [...q, z1], [...q, z0], undefined, [(p[1] - q[1]) / l, (q[0] - p[0]) / l, 0]); }
}
// a wall with the arch cut out of it: from x0 to x1 at both sides, y0 to y1, d metres of room round the opening. e: 1 its front, -1 its back
export function pierced(b, a, d, X, y0, y1, z, n = 18, e = 1) {
  const face = (x0, x1, l0, l1) => { const p = [[x0, l0, z], [x1, l1, z], [x1, y1, z], [x0, y1, z]]; b.quad(...e > 0 ? p : [p[1], p[0], p[3], p[2]], undefined, [0, 0, e]); };
  const T = Array.from({ length: n + 1 }, (_, i) => bow(a, PI * i / n, d)); for (let i = 0; i < n; i++) face(T[i + 1][0], T[i][0], T[i + 1][1], T[i][1]);
  for (const s of SIDES) face(...[s * (a + d), s * X].sort((p, q) => p - q), y0, y0);
}
// a row of stones side by side, each about l long
export const row = (b, x0, x1, l, y0, y1, z0, z1, c = .02, skip = 'k') => { const n = max(1, round((x1 - x0) / l)), w = (x1 - x0) / n; for (let i = 0; i < n; i++) slab(b, x0 + i * w + .003, y0, z0, x0 + (i + 1) * w - .003, y1, z1, c, skip); };
// the wall steps down beside the gate, where the cutting ends: [from, to, how high] for each step
const steps = h => { const X = h + WALL + 5.2, W = h + 16.9; return Array.from({ length: 4 }, (_, i) => [X + (W - X) * i / 4, X + (W - X) * (i + 1) / 4, 8.1 - .75 * i]); };
// an upright face at x that looks to the side s, from z0 at the back to z1
const cheek = (b, s, x, y0, y1, z0, z1) => { const [p, q] = s > 0 ? [z1, z0] : [z0, z1]; b.quad([x, y0, p], [x, y0, q], [x, y1, q], [x, y1, p], undefined, [s, 0, 0]); };
// Those lower walls. And what nobody sees but the sun: the back of everything in one plane, and the edge of the wall in the middle, which stands further forward (Z).
// Walls without a back let a line of light through along their feet, and two that stand one behind the other a ray between them
function wings(b, w, X, top, Z, S, n) {
  for (const s of SIDES) {
    cheek(b, s, s * X, FOOT, top, .3, Z);
    S.forEach(([x0, x1, y], i) => {
      const u = min(s * x0, s * x1), v = max(s * x0, s * x1); cheek(b, s, s * x1, S[i + 1] ? y - .75 : FOOT, y, -.5, .3);
      b.quad([u, FOOT, .3], [v, FOOT, .3], [v, y, .3], [u, y, .3], undefined, [0, 0, 1]); b.quad([v, FOOT, -.5], [u, FOOT, -.5], [u, y, -.5], [v, y, -.5], undefined, [0, 0, -1]);
    });
  }
  pierced(b, w, .03, X, FOOT, top, -.5, n, -1);
}
// courses of large stones from y down into the ground. put(from, to, which)
const below = (y, put) => [-1.1, -2.9, FOOT].reduce((t, u, i) => { put(u, t - (i && .006), i); return u; }, y);
// an iron pipe that lets the water out of the wall, and what has run down below it: the same stone, only wet. wet(b, how much): its pen
export const weep = (b, x, y, z, wet) => {
  b.s(0x2a2623, .8, .5, M.metal); tube(b, [[x, y + .01, z - .02], [x, y, z + .07], [x, y - .012, z + .13]], .042, 7, false, false);
  for (let i = 0; i < 6; i++) {
    const e = abs(sin(x * 7.3 + i * 2.1)), w = i ? .012 + .03 * abs(sin(x * 3.1 + i * 4.7)) : .11, l = i ? .4 + 1.3 * e : 1.1, X = x + (i ? (i - 3) * .034 : 0), Z = z + .008 + i * .001; let a = X, h = y - .02, r = w * .7; wet(b, i ? .35 + .5 * e : .28);
    for (let k = 1; k <= 4; k++) { const t = k / 4, c = X + (.035 * sin(x * 9 + i * 3 + k * 1.7) + (i ? (i - 3) * .02 : 0)) * t, g = y - .02 - l * t, q = w * (1 - .85 * t * t); b.quad([c - q, g, Z], [c + q, g, Z], [a + r, h, Z], [a - r, h, Z], undefined, [0, 0, 1]); a = c; h = g; r = q; }
  }
};

// a drain with an iron grating, right where the road goes under the arch: a gate stands level, so further out a sloping road would hide it or lie far below it
const drain = (b, h) => {
  b.s(0x24272a, .6, .7, M.metal); b.box(-h, -.05, -.09, h, .014, .09, 'b');
  b.s(0x050505, 1); for (let x = -h + .05; x < h - .08; x += .08) b.quad([x, .018, -.065], [x + .044, .018, -.065], [x + .044, .018, .065], [x, .018, .065], undefined, [0, 1, 0]);
};

// the stone that lies under the arch beside the way: it closes the ground between the lining, the first kerb and the jamb
const sill = (b, h, tint) => { b.scan('granite', tint, { wear: .9, moss: .3 }); for (const s of SIDES) { const x = [s * (h + .005), s * (h + WALL)].sort((p, q) => p - q); slab(b, x[0], -.4, -.3, x[1], .1, 1.1, .02, 'b'); } };

// ---- gates of cut stone. P: the pens (a function each), and how the pieces are shaped
function masonry(b, h, far, P) {
  const w = h + WALL, a = w - .12, k = h > 3 ? 1 : .82, X = w + 5.2, Z = .5, S = steps(h), R = rng(round(h * 10) + 7), top = 7.55, pier = w + 2.9 * k;
  // the wall, and lower ones at both sides that hold the ground
  P.wall(b); pierced(b, a, .5 * k, X, FOOT, top + .1, Z, far ? 8 : 18); b.quad([-X, top, Z], [X, top, Z], [X, 9.2, Z], [-X, 9.2, Z], undefined, [0, 0, 1]); P.side(b); wings(b, w, X, 8.06, Z, S, far ? 8 : 18);
  if (far) { P.trim(b, 1); b.box(-X - .2, top, -.4, X + .2, 8.1, Z + .4, 'k'); b.box(-X - .1, 9.15, -.4, X + .1, 9.35, Z + .12, 'k'); for (const s of SIDES) { b.box(s * pier - .6, FOOT, .2, s * pier + .6, 9.9, Z + .36, 'kb'); for (const [x0, x1, y] of S) b.box(min(s * x0, s * x1), y, -.5, max(s * x0, s * x1), y + .2, .4, 'k'); } P.ring(b, 1, 0); const T = even(a, 9); for (let i = 0; i < 9; i++) { const p = bow(a, T[i]), q = bow(a, T[i + 1]), u = bow(a, T[i], P.deep), v = bow(a, T[i + 1], P.deep); b.quad([...p, Z + .14], [...u, Z + .14], [...v, Z + .14], [...q, Z + .14], undefined, [0, 0, 1]); b.quad([...q, Z + .14], [...q, -.2], [...p, -.2], [...p, Z + .14]); } return; }
  // the arch, stone by stone; the one in its crown is larger. Below it the jambs, every other stone longer
  const n = h > 3 ? 21 : 15, T = even(a, n), mid = n >> 1;
  for (let i = 0; i < n; i++) { const key = i === mid, d = key ? P.deep + .42 : P.long(i, R); P.ring(b, i, R()); wedge(b, a, T[i], T[i + 1], 0, d, -.25, Z + (key ? .30 : P.proud), P.cut); if (P.inner) P.inner(b, a, T[i], T[i + 1], i, n); }
  mortar(b, a, -.24, Z + P.proud - .03);
  for (const s of SIDES) { const m = 7, y = SPRING / m; for (let i = 0; i < m; i++) { P.ring(b, i + 40, R()); const d = i ? P.long(i, R) : P.deep + .22; stone(b, [[s * a, i * y], [s * (a + d), i * y], [s * (a + d), (i + 1) * y], [s * a, (i + 1) * y]], -.25, Z + (i ? P.proud : .24), P.cut); } below(0, (y0, y1, i) => { P.ring(b, 60 + i, R()); stone(b, [[s * a, y0], [s * (a + P.deep + .22), y0], [s * (a + P.deep + .22), y1], [s * a, y1]], -.25, Z + .24, .02); }); }
  sill(b, h, 0xa8a69f);
  // piers that carry the cornice, on a plinth
  for (const s of SIDES) { const x = s * pier, f = Z + .36; P.trim(b, 2); below(.55, (y0, y1) => slab(b, x - .72, y0, .2, x + .72, y1, f + .14, .03, 'kb')); for (let i = 0, y = .55; y < top - .05; i++) { const e = min(top, y + (i & 1 ? .42 : .62)), g = i & 1 ? .03 : 0; slab(b, x - .56 + g, y + .004, .2, x + .56 - g, e - .004, f - g, P.cut, 'kbt'); y = e; } }
  for (const s of SIDES) for (const [x0, x1] of [[a + P.deep + .3, pier - .74], [pier + .74, X]]) below(.5, (y0, y1, i) => { P.trim(b, 3 + i * 4, .5 - .1 * i); row(b, min(s * x0, s * x1), max(s * x0, s * x1), i & 1 ? .85 : 1.3, y0, y1, .2, Z + .1, .03, 'kb'); });
  // the cornice in three courses, each further out, and what carries it
  P.trim(b, 4); row(b, -X, X, 1.7, top, 7.72, .2, Z + .16, .012, 'kt'); row(b, -X - .1, X + .1, 1.45, 7.72, 7.95, .1, Z + .40, .03, 'k'); row(b, -X - .16, X + .16, 1.45, 7.95, 8.1, .1, Z + .48, .02, 'kb'); for (const s of SIDES) { slab(b, s * pier - .7, top, .2, s * pier + .7, 7.95, Z + .66, .03, 'k'); slab(b, s * pier - .78, 7.95, .2, s * pier + .78, 8.1, Z + .76, .02, 'k'); }
  if (P.teeth) for (let x = -X + .25; x < X; x += .5) if (SIDES.every(s => abs(x - s * pier) > .8)) b.box(x - .11, 7.42, Z, x + .11, 7.72, Z + .30, 'kt');
  // the parapet, its coping, and a raised middle for the name
  P.trim(b, 5); for (const s of SIDES) { slab(b, s * pier - .5, 8.1, -.35, s * pier + .5, 9.62, Z + .3, .025, 'b'); slab(b, s * pier - .6, 9.62, -.45, s * pier + .6, 9.80, Z + .4, .03); } if (P.coping) P.coping(b, X, pier, Z); else row(b, -X - .06, X + .06, 1.35, 9.2, 9.38, -.42, Z + .12, .03, '');
  slab(b, -2.15, 8.1, -.3, 2.15, 9.95, Z + .14, .03, 'b'); slab(b, -2.32, 9.95, -.4, 2.32, 10.13, Z + .26, .03); slab(b, -1.85, 8.42, Z + .13, 1.85, 9.62, Z + .17, .015, 'k'); P.wall(b); b.quad([X, 8.05, -.4], [-X, 8.05, -.4], [-X, 9.2, -.4], [X, 9.2, -.4], undefined, [0, 0, -1]);
  // coping on the steps of the side walls; water comes out at the foot of all of them
  P.trim(b, 6); for (const s of SIDES) for (const [x0, x1, y] of S) row(b, min(s * x0, s * x1) - .05, max(s * x0, s * x1) + .05, 1.4, y, y + .19, -.6, .42, .03, 'b');
  for (const s of SIDES) { for (const x of [pier + 1.3, pier + 2.35]) weep(b, s * x, 1.05, Z, P.wall.wet); for (const x of [X + 1.6, X + 4.2, X + 6.8]) weep(b, s * x, 1.0, .3, P.side.wet); }
  // a drain across the road, a pipe down the wall, the cable of the lamps
  drain(b, h);
  P.pipe(b); for (const s of SIDES) { const x = s * (pier + .74); tube(b, [[x, 7.4, Z + .14], [x, 6.9, Z + .09], [x, .3, Z + .09], [x + s * .02, .12, Z + .2]], .055, 8, false, true); slab(b, x - .14, 7.36, Z - .02, x + .14, 7.66, Z + .24, .02, 'k'); for (let y = 1.2; y < 7; y += 1.9) slab(b, x - .09, y, Z - .02, x + .09, y + .06, Z + .16, .01, 'k'); }
  b.s(0x17191b, .7, .3); for (const s of SIDES) { const x = s * (w + 1.45 * k); tube(b, [[x, 5.0, Z + .03], [x, 5.62, Z + .03], [x - s * .25, 5.86, Z + .03], [s * (a * .80), 5.98 + .2 * (k - 1), Z + P.proud + .03], [s * (a * .72), 5.55, Z + P.proud - .1], [s * (a * .72), 5.35, -.3]], .018, 5, false, false); }
}
// a pen for one kind of stone. seed: another part of the picture, luck: lighter or darker than the next one. wet: the same with water on it
const pen = (name, tint, o = {}) => {
  const dye = f => [16, 8, 0].reduce((v, s, i) => v | min(255, round((tint >> s & 255) * f[i])) << s, 0), p = (b, seed = 0, luck = .5) => { const f = .92 + .16 * luck; b.scan(name, dye([f, f, f]), { wear: .8, moss: .15, seed, ...o }); };
  p.wet = (b, k) => b.scan(name, dye([1 - .62 * k, 1 - .56 * k, 1 - .64 * k]), { wear: 1, moss: .4, ...o, rough: .3 }); return p;
};
const STONE = {
  // sooty blocks, a keystone and balls on the piers
  carillon: { wall: pen('stoneRough', 0x857c70, { wear: .95, moss: .25 }), side: pen('stoneRough', 0x7c766b, { wear: 1, moss: .45, seed: 3 }), trim: pen('ashlar', 0x9d9484, { moss: .35, size: 2 }), ring: pen('ashlar', 0x978c7a, { wear: .9, size: 2 }), pipe: pen('verdigris', 0xffffff), deep: .82, proud: .14, cut: .035, long: i => i & 1 ? .98 : .82, teeth: true },
  // rough granite round the arch, walls of field stone, slate on everything that looks up
  valdorne: { wall: pen('stoneRough', 0x9b978f, { moss: .3 }), side: pen('stoneRough', 0x8d8a83, { wear: .9, moss: .6, seed: 2 }), trim: pen('granite', 0xa9a69e, { moss: .25, size: 2.4 }), ring: pen('granite', 0xb4b0a6, { wear: .7, size: 2.4 }), pipe: pen('copper', 0xffffff), deep: .92, proud: .12, cut: .05, long: (i, R) => .74 + .42 * R() },
  // red sandstone with a carved band round the arch and leaves along the top
  ravipura: { wall: pen('sandstone', 0xc08a62, { moss: 0 }), side: pen('sandstone', 0xb07c57, { wear: 1, moss: 0, seed: 2 }), trim: pen('cutstone', 0xc8956c, { moss: 0, wear: .6 }), ring: pen('cutstone', 0xcf9d74, { moss: 0, wear: .6 }), pipe: pen('paintedMetal', 0x4e5d58), deep: .72, proud: .12, cut: .02, long: () => .72,
    inner(b, a, t0, t1, i, n) { STONE.ravipura.band(b, i, .5); wedge(b, a, t0, t1, .74, 1.16, .2, .72, .02); /* a row of small bows hangs in the arch */ if (i & 1 || i === n - 1) { STONE.ravipura.trim(b, i, .6); const m = (t0 + t1) / 2, r = (t1 - t0) * .82; stone(b, [bow(a, m - r, .02), bow(a, m, -.30), bow(a, m + r, .02), bow(a, m, .06)], .1, .34, .012); } },
    band: pen('carved', 0xd9ab80, { moss: 0, wear: .5 }), coping(b, X, pier, Z) { row(b, -X - .06, X + .06, 1.35, 9.2, 9.32, -.35, Z + .08, .02, ''); for (let x = -X + .3; x < X - .1; x += .62) if (abs(x) > 2.5 && SIDES.every(s => abs(x - s * pier) > .85)) stone(b, [[x - .24, 9.32], [x + .24, 9.32], [x + .24, 9.72], [x + .13, 9.92], [x, 10.12], [x - .13, 9.92], [x - .24, 9.72]], -.02, .26, .03); } },
};
// what only one land has
const MORE = {
  carillon(b, h, w, pier) { STONE.carillon.trim(b, 9); for (const s of SIDES) { turn(b, [[.30, 9.8], [.30, 9.86], [.16, 9.94], [.16, 10.02], [.22, 10.05]], 14, s * pier, .1); ball(b, s * pier, 10.42, .1, .40, 16); } },
  valdorne(b, h, w, pier) { /* buttresses that lean against the wall, and slates on them */ for (const s of SIDES) { const x = s * pier, q = (u, y, z) => [x + u * .74, y, z], F = 2.67; /* so far forward is their foot */ STONE.valdorne.ring(b, 11); b.quad(q(-1, FOOT, F), q(1, FOOT, F), q(1, 5.9, 1.05), q(-1, 5.9, 1.05)); for (const e of SIDES) { const l = [q(e, FOOT, F), q(e, FOOT, .5), q(e, 5.9, .5), q(e, 5.9, 1.05)]; b.quad(...e > 0 ? l : [l[1], l[0], l[3], l[2]], undefined, [e, 0, 0]); }
      b.scan('slate', 0x6a6d70, { wear: .7, moss: .5 }); b.quad([x - .84, 5.84, 1.2], [x + .84, 5.84, 1.2], [x + .84, 6.75, .5], [x - .84, 6.75, .5]); b.box(x - .84, 5.74, .5, x + .84, 5.84, 1.2, 'kt'); b.tri([x - .66, 9.8, .84], [x + .66, 9.8, .84], [x, 10.75, .05]); for (const e of SIDES) b.tri([x + e * .66, 9.8, .84], [x + e * .66, 9.8, -.5], [x, 10.75, .05]); b.tri([x + .66, 9.8, -.5], [x - .66, 9.8, -.5], [x, 10.75, .05]); } },
  ravipura(b, h, w, pier) { /* a panel with a blind arch at both sides of the mouth */ for (const s of SIDES) { const x = s * (pier + 1.62), W = .62; STONE.ravipura.band(b, 5); slab(b, x - W, 2.0, .5, x + W, 5.2, .54, .01, 'k'); STONE.ravipura.trim(b, 6); for (const e of SIDES) slab(b, x + e * W - .09, 1.9, .5, x + e * W + .09, 5.4, .64, .02, 'k'); slab(b, x - W - .16, 1.72, .5, x + W + .16, 1.92, .70, .02, 'k'); slab(b, x - W - .16, 5.36, .5, x + W + .16, 5.6, .74, .03, 'k'); for (let i = 0; i < 2; i++) stone(b, [[x + SIDES[i] * W, 4.4], [x + SIDES[i] * W, 5.36], [x, 5.36], [x, 5.12], [x + SIDES[i] * W * .55, 4.86]], .5, .60, .012); } },
};

// ---- Hanlu Bay casts its gates in concrete: a smooth collar round the mouth, a wall with the marks of its boards, a trough with plants along the top, light in the collar
const FORM = tint => pen('boardform', tint);
function cast(b, h, far) {
  const w = h + WALL, a = w - .12, X = w + 5.2, S = steps(h), Z = .4, n = far ? 10 : 36, C = (tint, o) => b.scan('concrete', tint, { wear: .7, moss: .1, ...o }), B = (tint, o) => b.scan('boardform', tint, { wear: .8, moss: .15, ...o });
  B(0x9c9d99); pierced(b, a, .3, X, FOOT, 8.1, Z, far ? 8 : 18); B(0x8f918c, { wear: .95, moss: .3 }); wings(b, w, X, 8.11, Z, S, far ? 8 : 18);
  // the collar: thick, rounded in front, longer at its foot than at its crown
  C(0xb9bbb7, { wear: .6 }); const lip = y => { const k = max(0, 1 - y / 6.5); return .95 + .95 * k * sqrt(k); }, R = [[0, 0], [0, .9], [.05, .97], [.16, 1], [.44, 1], [.55, .97], [.60, .9], [.60, 0]], foot = far ? [FOOT, SPRING * .5] : [FOOT, -1.2, ...Array.from({ length: 10 }, (_, i) => .1 + i * .26)], way = [...foot.map(y => [a, y]), ...Array.from({ length: n + 1 }, (_, i) => bow(a, PI * i / n)), ...foot.reverse().map(y => [-a, y])];
  const nor = i => { const p = way[max(0, i - 1)], q = way[min(way.length - 1, i + 1)], x = q[1] - p[1], y = p[0] - q[0], l = hypot(x, y); return [x / l, y / l]; }, at = (i, [d, z]) => { const [x, y] = way[i], [u, v] = nor(i); return [x + u * d, y + v * d, z > 0 ? Z + (lip(max(0, y + v * d * .5)) - Z) * z : -.25]; }, prof = far ? [R[0], R[3], R[4], R[7]] : R;
  for (let i = 0; i + 1 < way.length; i++) for (let j = 0; j + 1 < prof.length; j++) { const p = at(i, prof[j]), q = at(i, prof[j + 1]), r = at(i + 1, prof[j + 1]), t = at(i + 1, prof[j]); b.quad(p, q, r, t); }
  C(0xa7a9a5, { moss: .3 }); b.box(-X - .15, 8.1, -.4, X + .15, 8.32, Z + .5, 'k'); b.box(-X - .15, 8.32, Z + .30, X + .15, 8.95, Z + .5, ''); b.box(-X - .15, 8.32, -.4, X + .15, 8.95, -.2, ''); b.scan('dirt', 0x4a4036); b.quad([-X, 8.8, Z + .3], [X, 8.8, Z + .3], [X, 8.8, -.2], [-X, 8.8, -.2], undefined, [0, 1, 0]);
  C(0xa3a5a1, { moss: .35 }); for (const s of SIDES) for (const [x0, x1, y] of S) far ? b.box(min(s * x0, s * x1), y, -.5, max(s * x0, s * x1), y + .18, .42, 'k') : slab(b, min(s * x0, s * x1) - .04, y, -.55, max(s * x0, s * x1) + .04, y + .18, .42, .02, 'b'); if (far) return;
  // fins stiffen the side walls and the wall between them; grilles of the air shafts, a steel door, lights along the inside of the collar
  C(0xaeb0ac, { wear: .8, moss: .15 }); for (const s of SIDES) { for (const x of [w + 1.6, w + 4.9]) slab(b, s * x - .14, FOOT, .2, s * x + .14, 8.1, Z + .42, .03, 'kbt'); for (const [x0, , y] of S.slice(1)) slab(b, s * x0 - .13, FOOT, .1, s * x0 + .13, y, .62, .03, 'kbt'); }
  for (const s of SIDES) { const x = s * (w + 3.25); b.scan('paintedMetal', 0x5d666a, { wear: .7 }); for (const [y0, y1] of [[4.9, 6.9]]) { slab(b, x - 1.1, y0, Z - .02, x + 1.1, y0 + .09, Z + .12, .01, 'k'); slab(b, x - 1.1, y1 - .09, Z - .02, x + 1.1, y1, Z + .12, .01, 'k'); for (const e of SIDES) slab(b, x + e * 1.055 - .045, y0, Z - .02, x + e * 1.055 + .045, y1, Z + .12, .01, 'k'); for (let y = y0 + .16; y < y1 - .12; y += .13) b.quad([x - 1.02, y, Z + .1], [x + 1.02, y, Z + .1], [x + 1.02, y + .1, Z + .02], [x - 1.02, y + .1, Z + .02], undefined, [0, .6, .8]); b.s(0x07090a, 1); b.quad([x - 1.05, y0, Z + .008], [x + 1.05, y0, Z + .008], [x + 1.05, y1, Z + .008], [x - 1.05, y1, Z + .008], undefined, [0, 0, 1]); } }
  // it opens onto a landing with steps, for the ground lies lower there, and a rail along the outer edge
  { const { n, up, go, out } = STAIR, x = w + DOOR, x0 = x - .75, x1 = x + .75, z = out - .09, at = i => [x1 + go * i, -up * i]; C(0xa6a8a4, { wear: .9, moss: .3 }); b.box(x0, FOOT, .3, x1, -.05, out, 'kb'); slab(b, x0 - .02, -.06, .3, x1 + .02, 0, out + .02, .014, 'k');
    for (let i = 1; i <= n; i++) { const [q, y] = at(i); b.box(q - go, FOOT, .28, q, y - .05, out, 'kb'); slab(b, q - go - .01, y - .06, .28, q + .02, y, out + .02, .014, 'k'); }
    b.s(0xa9b0b2, .45, .7, M.metal); const foot = [[x0 + .07, 0], [x1 - .05, 0], at(3), at(6), at(9)].map(([q, y], i) => [i > 1 ? q - go / 2 : q, y]); for (const [q, y] of foot) { tube(b, [[q, y - .02, z], [q, y + .96, z]], .021, 7, false, true); slab(b, q - .055, y - .005, z - .055, q + .055, y + .012, z + .055, .004, 'b'); }
    for (const e of [.96, .52]) tube(b, [[x0 + .07, e, Z + .02], [x0 + .07, e, z], ...foot.slice(1).map(([q, y]) => [q, y + e, z])], .021, 7, false, true); }
  { const x = w + DOOR; b.scan('paintedMetal', 0x2f5a57, { wear: .8 }); slab(b, x - .52, .02, Z - .02, x + .52, 2.16, Z + .05, .012, 'k'); b.s(0x24282a, .5, .6, M.metal); for (const e of SIDES) slab(b, x + e * .57 - .05, 0, Z - .02, x + e * .57 + .05, 2.26, Z + .09, .01, 'k'); slab(b, x - .62, 2.16, Z - .02, x + .62, 2.27, Z + .09, .01, 'k'); tube(b, [[x - .36, 1.02, Z + .05], [x - .36, 1.02, Z + .13], [x - .22, 1.02, Z + .13]], .012, 6); for (const y of [.35, 1.08, 1.85]) slab(b, x + .46, y - .06, Z + .04, x + .53, y + .06, Z + .075, .006, 'k'); b.s(0xc9ccc8, .5); b.quad([x - .2, 1.42, Z + .056], [x + .2, 1.42, Z + .056], [x + .2, 1.7, Z + .056], [x - .2, 1.7, Z + .056], undefined, [0, 0, 1]); }
  b.s(0xe6fbff, .3, 0, M.neon); for (let i = foot.length; i < foot.length + n; i++) { const p = way[i], q = way[i + 1], [u, v] = nor(i), e = (o, c) => [o[0] + u * -.012, o[1] + v * -.012, (lip(o[1]) + .1) * .8 + c]; b.quad(e(p, -.05), e(p, .05), e(q, .05), e(q, -.05), undefined, [-u, -v, 0]); }
  sill(b, h, 0xa6a8a4);
  // yellow and black where a lorry would touch it
  for (const s of SIDES) for (let i = 0; i < 9; i++) { b.scan('paintedMetal', i & 1 ? 0xd9a21a : 0x1b1c1e, { wear: .9 }); const y = .1 + i * .26, p = (d, h) => [s * (a + d), h, lip(h) + .006]; b.quad(p(.17, y), p(.43, y), p(.43, y + .26), p(.17, y + .26), undefined, [0, 0, 1]); }
  // the panel that carries the name, on the front of the trough
  b.scan('paintedMetal', 0x23383a, { wear: .5 }); slab(b, -1.95, 8.98, Z + .42, 1.95, 10.3, Z + .5, .015); b.s(0xa9b0b2, .45, .7, M.metal); for (const x of [-1.5, -.5, .5, 1.5]) slab(b, x - .04, 8.5, Z + .36, x + .04, 10.2, Z + .43, .008);
  // rail on the trough, water at the foot
  b.s(0xa9b0b2, .45, .7, M.metal); for (const y of [9.35, 9.75]) tube(b, [[-X, y, Z + .4], [X, y, Z + .4]], .024, 6, false, true); for (let x = -X; x <= X + .01; x += X / 7) tube(b, [[x, 8.95, Z + .4], [x, 9.78, Z + .4]], .02, 6, false, true);
  drain(b, h);
  for (const s of SIDES) { for (const x of s < 0 ? [w + 2.4, w + 4.1] : [w + 1.9]) weep(b, s * x, .95, Z, FORM(0x9c9d99).wet); for (const x of [X + 1.5, X + 4.1, X + 6.7]) weep(b, s * x, .95, .3, FORM(0x8f918c).wet); }
}

// ---- what stands along the way there
const add = (n, range, fn, near, farFn) => { D[n] = fn; RANGE[n] = range; if (farFn) { D[n + 'Far'] = farFn; LOD[n] = [[n, near], [n + 'Far', range]]; } };
// a kerb of one metre, a post with a reflector that shows the edge of the road, and the taller one that shows it above the snow
add('mouthkerb', 150, b => { b.scan('granite', 0xa8a69f, { wear: .8, moss: .2 }); slab(b, -.12, -.35, -.497, .12, .13, .497, .03, 'b'); });
add('edgepost', 220, b => { b.s(0xe9e8e2, .5); b.cyl([0, -.2, 0], [0, .98, 0], .062, .055, 8, 2); b.s(0x15171a, .6); b.cyl([0, .70, 0], [0, .88, 0], .064, .062, 8, 0); b.s(0xffe9c0, .15, .3); for (const s of SIDES) b.quad([-.03 * s, .73, .066 * s], [.03 * s, .73, .066 * s], [.03 * s, .85, .066 * s], [-.03 * s, .85, .066 * s]); });
add('snowpost', 260, b => { b.s(0xd6541c, .6); b.cyl([0, -.3, 0], [0, 2.5, 0], .035, .028, 7, 2); b.s(0x15171a, .6); for (const y of [.9, 1.7]) b.cyl([0, y, 0], [0, y + .4, 0], .037, .035, 7, 0); b.s(0xffe9c0, .15, .3); for (const s of SIDES) b.quad([-.028 * s, 2.2, .04 * s], [.028 * s, 2.2, .04 * s], [.028 * s, 2.36, .04 * s], [-.028 * s, 2.36, .04 * s]); });
// what carries the board with the name of the next land: two posts on concrete feet, a panel with its rails behind it, and a lamp that reaches over it. The picture itself comes from the sheet in mouths.js
add('mouthsign', 420, b => {
  for (const s of SIDES) { b.scan('concrete', 0xa9a79f, { wear: .8, moss: .3 }); slab(b, s * 1.45 - .2, -.5, -.2, s * 1.45 + .2, .09, .2, .03, 'b'); b.s(0x8f979b, .5, .7, M.metal); b.cyl([s * 1.45, .05, -.03], [s * 1.45, 3.98, -.03], .057, .057, 12, 2); slab(b, s * 1.45 - .12, .09, -.15, s * 1.45 + .12, .115, .09, .006, 'b'); for (const [x, z] of [[-.09, -.12], [.09, -.12], [-.09, .06], [.09, .06]]) b.cyl([s * 1.45 + x, .11, z], [s * 1.45 + x, .15, z], .014, .014, 6, 2);
    for (const y of [2.62, 3.5]) { slab(b, s * 1.45 - .085, y - .03, -.1, s * 1.45 + .085, y + .03, .045, .008); } }
  b.s(0x9aa2a5, .45, .75, M.metal); for (const y of [2.62, 3.5]) slab(b, -2.0, y - .03, .03, 2.0, y + .03, .055, .008); b.scan('paintedMetal', 0x8f9698, { wear: .7 }); slab(b, -2.11, 2.24, .052, 2.11, 3.86, .072, .006);
  b.s(0x2a2e30, .5, .6, M.metal); tube(b, [[0, 3.55, -.02], [0, 4.06, -.02], [0, 4.22, .2], [0, 4.24, .86]], .018, 7, false, true); b.lathe([[.03, 4.24], [.09, 4.22], [.17, 4.13], [.18, 4.10]], 12, 0, .92); b.s(0xffffff, .3, 0, M.lamp, 1, 1); b.lathe([[.0, 4.11], [.15, 4.115]], 12, 0, .92);
});
// a pole for wires, with its arm, stays and the white caps the wires are tied to
add('wirepole', 420, b => {
  b.scan('bark', 0x6d5a47, { wear: .8, run: 'up' }); b.cyl([0, -.8, 0], [0, 7.35, 0], .15, .095, 10, 2); b.scan('planks', 0x6a5a4a, { wear: .9 }); slab(b, -.8, 6.66, .07, .8, 6.80, .19, .012);
  b.s(0x3a3f41, .6, .6, M.metal); for (const s of SIDES) b.bar([s * .5, 6.68, .12], [0, 6.12, .1], .03, .006); b.cyl([0, 6.73, .02], [0, 6.73, .23], .018, .018, 6, 2); b.s(0xe9ece8, .2); for (const x of [-.62, 0, .62]) { const y = x ? 6.8 : 7.35, z = x ? .13 : 0; b.lathe([[.018, y - .02], [.02, y + .06], [.055, y + .07], [.06, y + .12], [.035, y + .14], [.045, y + .18], [.03, y + .22], [0, y + .225]].map(([a, h]) => [a, h]), 9, x, z); }
  b.s(0xd9c53a, .6); b.quad([-.07, 1.75, .149], [.07, 1.75, .149], [.07, 1.95, .147], [-.07, 1.95, .147], undefined, [0, 0, 1]);
});

// ---- every land in every width
const WIDE = { hanlu: [4.5, 2.6], carillon: [4.5, 4, 3.5, 2.6], valdorne: [4.5, 4, 2.6], ravipura: [4.5, 4, 2.6] };
for (const land in WIDE) for (const h of WIDE[land]) {
  const n = gate(land, h), f = gate(land, h, 'far'), draw = far => land === 'hanlu' ? b => cast(b, h, far) : b => { masonry(b, h, far, STONE[land]); if (!far) MORE[land](b, h, h + WALL, h + WALL + 2.9 * (h > 3 ? 1 : .82)); };
  D[n] = draw(false); D[f] = draw(true); LOD[n] = [[n, 130], [f, 2600]]; RANGE[n] = 2600; BIG.add(n);
}
