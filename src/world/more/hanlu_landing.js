// The wreck PATIENCE in the world: what of her is solid, the orchard on board, and on the beach a landing with a stall, from which a gangway runs out to her side and to which the oranges come down in a wooden chute.
// Her own shape is in hanlu_ship.js; on(x, y, z) turns a place on board into one in the world.
import { M } from '../prefabs.js';
import { rng, lerp, packRGB, lin } from '../../core/util.js';
import { bulb, hang, chain, wide, write } from './craft.js';
import { ship, on, half, bulwark, heap, sandy, SHIP, YAW, GX, GZ, DECK, FORE, FLOORS, STEPS, CRATES, TARP } from './hanlu_ship.js';
import { inside, STEAM } from './hanlu_galley.js';
import { Track, add, pen, glow, skin, tube, ball, globe, curve, boards, gangway, lantern, leaves, blend, sub, cross, nrm, SEA, TAU, PI, sin, cos, atan2, hypot, min, max, round } from './hanlu_kit.js';
const ORANGE = 0xe07a16, WOOD = 0x8f7350, fruit = (b, e = .8) => b.s(ORANGE, .42, .37, M.fruit, 0, e), stripe = i => i & 1 ? 0xf0e6cc : 0xd8702a;
// the platform on the beach [x0, z0, x1, z1, y], the gangway from there to her side, the pontoon in front of the hole, and the way down to it
const PLAT = [-5428, 4595.5, -5409, 4603.5, 1.15], WAY = [[-5426.4, 1.15, 4603.4], [-5408.7, 2.45, 4647.7]], PONT = [-5410.55, 4637.2, -1.14], DOWN = [[-5409.55, 2.24, 4643.5], [-5410.5, -1.14, 4639]];
// where the oranges roll: out of the forecastle over the rail, and down to the bin
export const CHUTE = [on(3.6, 7.86, 31.5), on(5.0, 7.79, 31.55), [-5412.6, 5.75, 4625.4], [-5415.1, 4.3, 4616.5], [-5415, 3.3, 4609.4], [-5414.1, 2.25, 4603.6]], BIN = [-5413.9, 4600.8];

// ---- small things
// an orange tree that has stood in a ship for forty years: a short crooked trunk, five limbs, fruit all over
add('orangeTree', 420, b => {
  const R = rng(61), T = curve([[0, -.3, 0], [.05, .45, .03], [-.05, 1.02, .02]], 5); pen(b, 'bark', 0x6a5a48); tube(b, T, i => .115 - i * .003, 11);
  const tips = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU + R() * .5, r = i % 2 ? .82 : .62, q = [cos(a) * r, 1.62 + R() * .5, sin(a) * r]; pen(b, 'bark', 0x6a5a48); tube(b, curve([[-.05, .96, .02], [cos(a) * r * .45, 1.3, sin(a) * r * .45], q], 3), j => .055 - .006 * j, 7); return q; });
  for (const [x, y, z] of [...tips, [0, 2.3, 0]]) leaves(b, x, y + .08, z, 1.0, .82, 1.0, 40, .17, R, [150, 188, 104]);
  b.s(ORANGE, .42); for (let i = 0; i < 30; i++) { const a = R() * TAU, v = R.range(-.5, .75), q = Math.sqrt(1 - v * v) * 1.22; ball(b, cos(a) * q, 1.86 + v * .78, sin(a) * q, .046, 8, 5); }
}, { near: 60, far: b => { const R = rng(61); pen(b, 'bark', 0x6a5a48); b.cyl([0, -.3, 0], [0, 1.4, 0], .11, .07, 5, 0); leaves(b, 0, 1.9, 0, 2.2, 1.2, 2.2, 46, .34, R, [150, 188, 104]); b.s(ORANGE, .42); for (let i = 0; i < 12; i++) { const a = R() * TAU, v = R.range(-.4, .7); b.cb(cos(a) * 1.18, 1.86 + v * .74, sin(a) * 1.18, .09, .09, .09); } } });
// a crate of slats, full to the brim
add('orCrate', 160, b => {
  const w = .31, d = .20, h = .32; pen(b, 'timber', 0xa88a5e); for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(x * (w - .012) - .014, 0, z * (d - .012) - .014, x * (w - .012) + .014, h, z * (d - .012) + .014);
  for (let i = 0; i < 3; i++) { const y = .02 + i * .105; pen(b, 'plank', blend(0xb09468, 0x8a7048, i * .4), { seed: i }); for (const z of [-1, 1]) b.bev(-w, y, z * d - .006, w, y + .08, z * d + .006, .003); for (const x of [-1, 1]) b.bev(x * w - .006, y, -d, x * w + .006, y + .08, d, .003); }
  fruit(b); b.quad([-w, .03, d - .012], [w, .03, d - .012], [w, h - .02, d - .012], [-w, h - .02, d - .012], [0, 0, w * 2, h]).quad([w, .03, -d + .012], [-w, .03, -d + .012], [-w, h - .02, -d + .012], [w, h - .02, -d + .012], [0, 0, w * 2, h]).quad([w - .012, .03, d], [w - .012, .03, -d], [w - .012, h - .02, -d], [w - .012, h - .02, d], [0, 0, d * 2, h]).quad([-w + .012, .03, -d], [-w + .012, .03, d], [-w + .012, h - .02, d], [-w + .012, h - .02, -d], [0, 0, d * 2, h]);
  const n = 5, m = 4, k = b.n, y = (u, v) => h - .03 + .09 * sin(PI * u) * sin(PI * v) + .02; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, v = j / m, x = (u * 2 - 1) * (w - .012), z = (v * 2 - 1) * (d - .012); b.v([x, y(u, v), z], nrm([-(y(u + .05, v) - y(u - .05, v)) / (.1 * w * 2), 1, -(y(u, v + .05) - y(u, v - .05)) / (.1 * d * 2)]), x, z); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = k + i * (m + 1) + j; b.I.push(a, a + 1, a + m + 2, a, a + m + 2, a + m + 1); }
}, { near: 26, far: b => { pen(b, 'plank', 0xa88a5e); b.box(-.31, 0, -.2, .31, .31, .2, 't'); fruit(b); b.quad([-.31, .33, .2], [.31, .33, .2], [.31, .33, -.2], [-.31, .33, -.2], [0, 0, .62, .4]); } });
// one orange, for those that roll and those that got away
add('orange1', 60, b => { b.s(ORANGE, .42); ball(b, 0, 0, 0, .046, 10, 6); b.s(0x5a7a30, .8); b.cyl([0, .044, 0], [0, .05, 0], .008, .006, 5, 2); });
// a hive in two storeys, painted by somebody with a small brush
add('orHive', 160, b => { for (const [y, c] of [[.18, 0xd8b45a], [.42, 0x6f9aa0]]) { pen(b, 'paint', c); b.bev(-.23, y, -.2, .23, y + .235, .2, .008); } pen(b, 'timber', 0x6a4c34); for (const x of [-.17, .17]) b.box(x - .03, -.05, -.16, x + .03, .18, .16); b.box(-.18, .17, .19, .18, .19, .30); pen(b, 'tin', 0xb8bcb8); b.bev(-.27, .655, -.24, .27, .69, .24, .006); b.s(0x14100c, .9); b.quad([-.13, .2, .202], [.13, .2, .202], [.13, .222, .202], [-.13, .222, .202]); });

// ---- the landing as one piece. Everything is drawn round O
const O = [-5415, 0, 4615], rel = p => [p[0] - O[0], p[1], p[2] - O[2]];
// a trough of boards along the line P (where a foot would be), w wide
function trough(b, P, w, far) {
  const T = P.map((p, i) => { const d = nrm(sub(P[min(P.length - 1, i + 1)], P[max(0, i - 1)])), s = nrm(cross([0, 1, 0], d)); return [p, s, cross(d, s)]; }), row = (x, y) => T.map(([p, s, u]) => p.map((v, k) => v + s[k] * x + u[k] * y)), strip = (a, c, o = 1) => { const A = row(...a), C = row(...c); skin(b, A.map((p, i) => [p, C[i]]), { side: o }); }, h = w / 2;
  pen(b, 'plank', 0xa08058, { wear: .8 }); strip([h, 0], [-h, 0]); pen(b, 'plank', WOOD); strip([h + .05, .34], [h, 0]); strip([-h, 0], [-h - .05, .34]); strip([h + .035, -.05], [h + .085, .34]); strip([-h - .085, .34], [-h - .035, -.05]); strip([-h - .035, -.05], [h + .035, -.05]); pen(b, 'timber', 0x7a5a3c); strip([h + .10, .35], [h + .035, .35]); strip([-h - .035, .35], [-h - .10, .35]); if (far) return;
  let run = 0; for (let i = 1; i < P.length; i++) { run += hypot(...sub(P[i], P[i - 1])); if (run < 1.15) continue; run = 0; const [p, s, u] = T[i], q = (x, y) => p.map((v, k) => v + s[k] * x + u[k] * y); pen(b, 'timber', 0x6a4c34); b.bar(q(-h - .12, -.09), q(h + .12, -.09), .07, .07); for (const e of [-1, 1]) b.bar(q(e * (h + .06), -.1), q(e * (h + .11), .36), .06, .05); }
}
const landing = (k, far) => b => {
  const R = rng(77), H = (x, z) => k.h(x + O[0], z + O[2]), [x0, z0, x1, z1, Y] = PLAT, bx = (x0 + x1) / 2 - O[0], w = x1 - x0, A = rel([x0, 0, z0]), B = rel([x1, 0, z1]), n = far ? 8 : 12;
  const pile = (x, z, top, r = .13) => { const g = H(x, z); pen(b, 'bark', 0x5c4c3a, { wear: .4 }); b.cyl([x, g - .6, z], [x, top, z], r * 1.1, r, n, 2); if (g < SEA + .5 && !far) { pen(b, 'earth', 0x2c3b20); b.lathe([[r * 1.12, SEA - .7], [r * 1.24, SEA - .1], [r * 1.12, SEA + .28]], n, x, z); } };
  // the platform: beams, four fields of boards, piles with braces
  if (far) { pen(b, 'plank', WOOD); b.box(A[0], Y - .3, A[2], B[0], Y, B[2]); } else for (let i = 0; i < 4; i++) { b.at(A[0] + w * (i + .5) / 4, 0, 0); boards(b, w / 4 - .012, A[2], B[2], Y, R, WOOD, .17, .05); b.at(); }
  pen(b, 'timber', 0x6a4c34); if (!far) { for (let i = 0; i <= 8; i++) { const x = lerp(A[0] + .12, B[0] - .12, i / 8); b.bev(x - .07, Y - .27, A[2] + .05, x + .07, Y - .055, B[2] - .05, .01); } for (const z of [A[2] + .3, (A[2] + B[2]) / 2, B[2] - .3]) b.bev(A[0], Y - .47, z - .08, B[0], Y - .27, z + .08, .012); }
  for (let i = 0; i <= (far ? 3 : 6); i++) for (const z of [A[2] + .3, (A[2] + B[2]) / 2, B[2] - .3]) { const x = lerp(A[0] + .3, B[0] - .3, i / (far ? 3 : 6)); if (H(x, z) < Y - .1) pile(x, z, Y - .27); }
  if (!far) for (let i = 0; i < 6; i++) { const u = lerp(A[0] + .3, B[0] - .3, i / 6), v = lerp(A[0] + .3, B[0] - .3, (i + 1) / 6), z = B[2] - .3; pen(b, 'timber', 0x5a4030); if (i % 2) b.bar([u, Y - .5, z + .16], [v, H(v, z) + .3, z + .16], .05, .12); else b.bar([v, Y - .5, z + .16], [u, H(u, z) + .3, z + .16], .05, .12); }
  // the gangway out to her side, on piles, a lantern at every second one, bulbs from post to post
  const P = WAY[0], Q = WAY[1], L = hypot(Q[0] - P[0], Q[2] - P[2]), ux = (Q[0] - P[0]) / L, uz = (Q[2] - P[2]) / L, at = (t, s, y = 0) => rel([lerp(P[0], Q[0], t) + uz * s, lerp(P[1], Q[1], t) + y, lerp(P[2], Q[2], t) - ux * s]);
  if (far) { pen(b, 'plank', WOOD); b.bar(at(0, 0, -.1), at(1, 0, -.1), 1.7, .16); } else gangway(b, at(0, 0), at(1, 0), 1.7, { rail: 1, dice: R, wood: WOOD, beam: 0x6a4c34, post: 2.0 });
  const post = []; for (let i = 1; i < 10; i++) { const t = i / 10; for (const s of [-.92, .92]) { const p = at(t, s); pile(p[0], p[2], p[1] - (s > 0 ? .05 : i % 2 ? -.9 : .05), .11); } pen(b, 'timber', 0x5a4030); const u = at(t, -1.05, -.28), v = at(t, 1.05, -.28); b.bar(u, v, .12, .16); if (i % 2) { const p = at(t, -1.0); b.bar([p[0], p[1] - .2, p[2]], [p[0], p[1] + 2.75, p[2]], .10, .10); const e = at(t, -.45, 2.62); b.bar([p[0], p[1] + 2.62, p[2]], e, .05, .06); post.push([p[0], p[1] + 2.75, p[2]]); if (!far) { b.s(0x2a2118, .9); b.bar([e[0], e[1] - .02, e[2]], [e[0], e[1] - .16, e[2]], .012); } lantern(b, e[0], e[1] - .36, e[2], .17, i % 4 === 1 ? 0xe88a2a : 0xf4d8a0, 1.12, far ? 7 : 18, .85); } }
  const line = [rel([-5427.6, Y + 3.0, 4602.9]), ...post, rel(on(6.25, 7.5, 16.6))]; pen(b, 'timber', 0x5a4030); b.bar([line[0][0], Y, line[0][2]], line[0], .11, .11); b.bar(rel(on(6.2, 4.6, 16.6)), line[line.length - 1], .07, .07); for (let i = 0; i < line.length - 1; i++) { const m = 9, S = hang(line[i], line[i + 1], .5, m); b.s(0x1c1a18, .8); if (!far) for (let e = 0; e < m; e++) b.bar(S[e], S[e + 1], .014); for (let e = 1; e < m; e++) { if (far && e % 2) continue; glow(b, [0xffd9a0, 0xffb060, 0xfff0d0][e % 3], 1); if (far) { bulb(b, [S[e][0], S[e][1] - .03, S[e][2]], .12, [0, -1, 0]); continue; } globe(b, S[e][0], S[e][1] - .11, S[e][2], .046); b.s(0x1a1816, .7); b.cb(S[e][0], S[e][1] - .075, S[e][2], .036, .08, .036); } }
  // down to the pontoon in front of the hole
  { const [p, q] = DOWN.map(rel), [c, d, y] = [PONT[0] - O[0], PONT[1] - O[2], PONT[2]]; pen(b, 'plank', WOOD); if (far) { b.bar(p, q, .95, .08); b.box(c - 1.3, y - .5, d - 1.9, c + 1.3, y, d + 1.9); } else { const m = 11, yaw = atan2(q[0] - p[0], q[2] - p[2]); for (let i = 1; i < m; i++) { const t = i / m; pen(b, 'plank', blend(WOOD, 0xb8a078, R() * .5), { seed: i % 5 }); b.at(lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t), yaw); b.bev(-.46, -.045, -.15, .46, 0, .15, .008); b.at(); } pen(b, 'timber', 0x5a4030); const s = [cos(yaw) * .49, 0, -sin(yaw) * .49]; for (const e of [1, -1]) { b.bar([p[0] + s[0] * e, p[1] - .06, p[2] + s[2] * e], [q[0] + s[0] * e, q[1] - .02, q[2] + s[2] * e], .05, .22); b.bar([p[0] + s[0] * e, p[1] + .92, p[2] + s[2] * e], [q[0] + s[0] * e, q[1] + .92, q[2] + s[2] * e], .06, .05); for (const t of [.02, .5, .98]) { const g = p.map((v, i) => lerp(v, q[i], t) + s[i] * e); b.bar(g, [g[0], g[1] + .92, g[2]], .06, .06); } }
    b.at(c, 0, 0); boards(b, 2.6, d - 1.9, d + 1.9, y, R, WOOD, .16, .05); b.at(); for (const [z, a] of [[-1.2, 0x2f6f86], [0, 0xc8642c], [1.2, 0x2f6f86]]) { pen(b, 'rust', blend(a, 0x5c3a28, .3), { wear: .6, own: true }); b.at(c, y - .34, d + z, PI / 2, PI / 2); b.lathe([[0, -1.24], [.27, -1.24], [.285, -1.2], [.285, -.44], [.30, -.41], [.285, -.38], [.285, .38], [.30, .41], [.285, .44], [.285, 1.2], [.27, 1.24], [0, 1.24]], 16); b.at(); }
    for (const [x, z] of [[c - 1.42, d - 1.4], [c - 1.42, d + 1.4]]) pile(x, z, y + 1.15, .1); } }
  // the chute on its trestles
  const C = curve(CHUTE.map(rel), 7).map(p => [p[0], p[1] - .02, p[2]]); trough(b, C, .86, far);
  let run = 3; for (let i = 6; i < C.length - 3; i++) { run += hypot(...sub(C[i + 1], C[i])); if (run < 4.3) continue; run = 0; const p = C[i], q = C[i + 1], d = nrm([q[0] - p[0], 0, q[2] - p[2]]), s = [d[2], 0, -d[0]], legs = [1, -1].map(e => { const f = [p[0] + s[0] * e * 1.15, 0, p[2] + s[2] * e * 1.15]; f[1] = max(H(f[0], f[2]) - .5, -9); return [[p[0] + s[0] * e * .42, p[1] - .16, p[2] + s[2] * e * .42], f]; }); pen(b, 'bark', 0x5c4c3a, { wear: .4 }); for (const [a, f] of legs) b.cyl(f, a, .10, .085, far ? 5 : 10, 0); pen(b, 'timber', 0x5a4030); b.bar([p[0] + s[0] * .75, p[1] - .16, p[2] + s[2] * .75], [p[0] - s[0] * .75, p[1] - .16, p[2] - s[2] * .75], .10, .13); if (far) continue; const m = (a, f, y) => { const t = (y - a[1]) / (f[1] - a[1]); return [lerp(a[0], f[0], t), y, lerp(a[2], f[2], t)]; }, lo = max(SEA + .35, legs[0][1][1] + .8), hi = p[1] - .7; if (hi - lo > .8) { b.bar(m(...legs[0], lo), m(...legs[1], hi), .05, .11); b.bar(m(...legs[1], lo), m(...legs[0], hi), .05, .11); } }
  // the bin it ends in: boards round a heap of straw and fruit
  { const x = BIN[0] - O[0], z = BIN[1] - O[2], a = 1.6, d = 1.5; for (let i = 0; i < (far ? 1 : 3); i++) { const h = far ? .56 : .17, y = Y + (far ? 0 : i * .19); for (const s of [1, -1]) { pen(b, 'plank', blend(0x9a7a52, 0x6a5a48, i * .3), { seed: i }); b.bev(x - a, y, z + s * d - .025, x + a, y + h, z + s * d + .025, .008); b.bev(x + s * a - .025, y, z - d, x + s * a + .025, y + h, z + d, .008); } } pen(b, 'timber', 0x5a4030); for (const s of [1, -1]) for (const e of [1, -1]) b.box(x + s * a - .05, Y, z + e * d - .05, x + s * a + .05, Y + .62, z + e * d + .05);
    const N = far ? 4 : 12, top = (u, v) => .40 + .34 * sin(PI * u) ** .7 * sin(PI * v) ** .7 + (far ? 0 : .05 * R()), G = Array.from({ length: N + 1 }, (_, i) => Array.from({ length: N + 1 }, (_, j) => [x + (j / N * 2 - 1) * (a - .03), Y + top(i / N, j / N), z + (1 - i / N * 2) * (d - .03)])); pen(b, 'straw', 0xd8b866); skin(b, G, { uv: 3 }); if (!far) { for (let i = 0; i < 90; i++) { const u = R(), v = R(), p = [x + (u * 2 - 1) * a * .92, Y + .42 + .34 * sin(PI * v) ** .7 * sin(PI * u) ** .7, z + (1 - v * 2) * d * .92], g = R() * TAU, l = .14 + R() * .16; b.s(blend(0xe0c274, 0xa8863e, R()), .9); b.bar([p[0] - cos(g) * l, p[1], p[2] - sin(g) * l], [p[0] + cos(g) * l, p[1] + .05 + R() * .07, p[2] + sin(g) * l], .012, .006); } b.s(ORANGE, .42); for (let i = 0; i < 34; i++) { const u = .5 + (R() - .5) * .8, v = .5 + (R() - .5) * .8; ball(b, x + (u * 2 - 1) * a, Y + .47 + .34 * sin(PI * v) ** .7 * sin(PI * u) ** .7, z + (1 - v * 2) * d, .046, 9, 5); } } }
  // the stall: four posts, a striped roof, jars that glow, crates in front
  { const x = -5418.4 - O[0], z = 4597.2 - O[2], a = 1.75, y = Y; b.at(x, y, z); pen(b, 'timber', 0x6a4c34); for (const s of [1, -1]) for (const [e, h] of [[-.9, 2.75], [.95, 2.35]]) b.bev(s * a - .05, 0, e - .05, s * a + .05, h, e + .05, .01); for (const [e, h] of [[-.9, 2.7], [.95, 2.3]]) b.bev(-a - .15, h, e - .04, a + .15, h + .08, e + .04, .01);
    const m = 10, V = (u, v) => [lerp(-a - .3, a + .3, u), lerp(2.86, 2.24, v) - .06 * sin(PI * v), lerp(-1.15, 1.55, v)]; for (let i = 0; i < m; i++) { b.s(stripe(i), .9, 0, M.canvas); const u0 = i / m, u1 = (i + 1) / m; for (let j = 0; j < (far ? 1 : 4); j++) { const v0 = j / (far ? 1 : 4), v1 = (j + 1) / (far ? 1 : 4); b.quad(V(u0, v1), V(u1, v1), V(u1, v0), V(u0, v0)); } const p = V(u0, 1), q = V(u1, 1), c = (p[0] + q[0]) / 2; b.quad([p[0], p[1] - .16, p[2]], [q[0], q[1] - .16, q[2]], q, p); if (!far) b.tri([p[0], p[1] - .16, p[2]], [c, p[1] - .27, p[2]], [q[0], q[1] - .16, q[2]]); }
    pen(b, 'plank', 0xa08058, { wear: .7 }); b.bev(-a - .05, .92, .35, a + .05, .98, 1.02, .012); pen(b, 'lacquer', 0x2f6a58, { wear: .7 }); b.bev(-a, 0, .42, a, .92, .5, .01); pen(b, 'plank', 0x8a6a48); for (const h of [1.1, 1.5, 1.9]) b.bev(-a, h, -.95, a, h + .03, -.7, .006); b.at();
    if (!far) { for (const h of [1.13, 1.53, 1.93]) for (let i = 0; i < 17; i++) { const u = x - a + .14 + i * .202 + R() * .03; b.s(blend(0xe88a1c, 0xb8481a, R()), .12, 0, M.lamp, 0, .2); b.lathe([[0, y + h], [.066, y + h], [.07, y + h + .02], [.07, y + h + .15], [.055, y + h + .18]], 10, u, z - .82); b.s(i % 3 ? 0xf0e8d0 : 0xb8402a, .8); b.lathe([[.066, y + h + .175], [.064, y + h + .205], [0, y + h + .21]], 10, u, z - .82); } for (let i = 0; i < 9; i++) { const u = x - a + .25 + i * .17, v = z + .52 + R() * .12; b.s(blend(0xe88a1c, 0xc8581a, R()), .12, 0, M.lamp, 0, .16); b.lathe([[0, y + .98], [.066, y + .98], [.07, y + 1.0], [.07, y + 1.13], [.055, y + 1.16]], 12, u, v); b.s(i & 1 ? 0xf0e8d0 : 0x3a6a8a, .8); b.lathe([[.066, y + 1.155], [.064, y + 1.185], [0, y + 1.19]], 12, u, v); }
      b.at(x + .95, y + .98, z + .7); pen(b, 'bamboo', 0xb8925a); b.lathe([[.24, 0], [.30, .02], [.34, .13], [.32, .13], [.28, .04]], 18); b.at(); b.s(ORANGE, .42); for (let i = 0; i < 15; i++) { const g = i * 2.4, r = .052 * Math.sqrt(i) * 1.3; ball(b, x + .95 + cos(g) * r, y + 1.07 + .1 * (1 - i / 15), z + .7 + sin(g) * r, .046, 10, 6); } }
    else { glow(b, 0xe8901c, .35); b.quad([x - a, y + 1.1, z - .75], [x + a, y + 1.1, z - .75], [x + a, y + 2.1, z - .75], [x - a, y + 2.1, z - .75]); }
    for (const u of [-1.1, 0, 1.1]) { if (!far) { b.s(0x1a1816, .8); b.bar([x + u, y + 2.32, z + .95], [x + u, y + 2.12, z + .95], .012); } glow(b, 0xffd898, 1); b.lathe([[0, y + 1.98], [.05, y + 2.03], [.045, y + 2.1], [.02, y + 2.13]], far ? 5 : 10, x + u, z + .95); }
    pen(b, 'plank', 0x7a4a2a, { wear: .4 }); const s = 'PATIENCE MARMALADE', g = wide(s, .22) / 2 + .16; b.bev(x - g, y + 2.52, z + 1.42, x + g, y + 2.92, z + 1.47, .012); if (!far) { b.s(0xf4e4b0, .5); write(b, s, x, y + 2.72, z + 1.478, .22); } }
  // the anchor that never held, and its chain up to her bow
  { const x = -5400.6 - O[0], z = 4603.4 - O[2], g = H(x, z); pen(b, 'rust', 0x6a3a24, { wear: .3 }); b.at(x, g + .12, z, .5, 1.12); b.lathe([[0, -.25], [.13, -.22], [.12, 0], [.10, 2.1], [.13, 2.14], [.1, 2.3], [0, 2.32]], far ? 6 : 12); for (const s of [1, -1]) { tube(b, curve([[0, -.05, 0], [s * .62, .12, 0], [s * 1.02, .62, 0]], 4), .10, far ? 5 : 9); b.box(s * 1.02 - .06, .45, -.24, s * 1.02 + .06, 1.0, .24); } b.cyl([-.75, 1.95, 0], [.75, 1.95, 0], .06, .06, far ? 5 : 9, 3); b.at(); const e = rel(on(-1.6, 5.3, 37.4)), S = [[x + .3, g + .22, z + .9], [x + .6, H(x + .6, z + 3) + .1, z + 3]], q = hang(S[1], e, 1.3, 14); if (far) { b.s(0x4a3428, .8); for (let i = 0; i < 14; i += 2) b.bar(q[i], q[i + 2], .07); } else { pen(b, 'rust', 0x5a3422, { wear: .3 }); chain(b, [S[0], ...q], .16, 5); } }
  return b;
};

// ---- what is solid of her. Heights are given as on board; foot: the lowest height on board that is still solid
function solid(k) {
  const D = SEA - 7, flat = (P, y, y0) => { P = P.filter(([x, z], i) => { const q = P[(i + 1) % P.length]; return hypot(x - q[0], z - q[1]) > .06; }); if (P.length > 2) k.slab(P.map(([x, z]) => on(x, y, z)), GX, GZ, y0); }, rect = (x0, z0, x1, z1, y, y0) => flat([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y, y0), low = (P, y) => min(...P.map(([x, z]) => on(x, y, z)[1])), block = (x0, z0, x1, z1, foot, y) => rect(x0, z0, x1, z1, y, low([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], foot));
  // a floor with room below: in pieces, for the ones below it stay level
  const deck = (x0, z0, x1, z1, y, t = .12) => { const n = max(1, round((x1 - x0) / 3)), m = max(1, round((z1 - z0) / 3)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) block(lerp(x0, x1, i / n), lerp(z0, z1, j / m), lerp(x0, x1, (i + 1) / n), lerp(z0, z1, (j + 1) / m), y - t, y); };
  // the hull in slices: narrower below, as wide as her deck above
  const Z = [-37.7, -36.7, -35, -32.5, -29, -24, -18.6, -13.4, -7, -1, 6, 12, 18, 20.1, 22.4, 24.6, 26.8, 28, 31, 34, 36.4, 38.2, 39.4], w = (z, y) => half(z, y) - .02;
  for (let i = 0; i < Z.length - 1; i++) {
    const a = Z[i], c = Z[i + 1], m = (a + c) / 2, fore = m > 28, y = fore ? FORE : DECK, hold = m > 6 && m < 18, cave = m > 20.1 && m < 28, ship = (x, u, v, y1, y0) => { const p = x < 0 ? -1 : 1; flat([[p * u[0], a], [p * v[0], a], [p * v[1], c], [p * u[1], c]], y1, y0); };
    const W0 = [w(a, .3), w(c, .3)], W1 = [w(a, y - .4), w(c, y - .4)], mid = on(0, 1, m)[1];
    for (const s of [1, -1]) {
      const hole = cave && s > 0 && m > 22.4 && m < 26.8, inner = hold ? [3.62, 3.62] : cave ? W0.map(v => v - .34) : [0, 0], up = cave ? W1.map(v => v - .34) : inner;
      if (hole) { ship(s, inner, W0, .0, D); ship(s, up, W1, DECK, on(0, 2.66, m)[1]); } else { ship(s, inner, W0, 1, D); ship(s, up, W1, y, mid - .3); }
      if (cave) ship(s, [0, 0], W1, DECK, on(s > 0 ? W1[0] : 0, DECK - .3, m)[1]);
      // the bulwark; a gap where the gangway comes on board
      const q = fore ? FORE : DECK, r = [w(a, q + .8), w(c, q + .8)]; if (s > 0 && a === 12) { for (const [e, f] of [[12, 12.8], [15.2, 18]]) flat([[w(e, 4.6) - .26, e], [w(e, 4.6), e], [w(f, 4.6), f], [w(f, 4.6) - .26, f]], bulwark(m), on(5, DECK - .1, m)[1]); } else ship(s, r.map(v => v - .26), r, bulwark(m), on(0, q - .3, m)[1]);
    }
  }
  block(-half(27.8, 5), 27.55, half(27.8, 5), 28.05, DECK - .3, FORE);
  // the hatches: walls round the oranges, earth in the other one
  for (const s of [1, -1]) block(s > 0 ? 3.55 : -3.78, 5.9, s > 0 ? 3.78 : -3.55, 18.1, 1, 4.86); for (const z of [5.9, 17.88]) block(-3.78, z, 3.78, z + .22, 1, 4.86); rect(-3.7, -13.5, 3.7, -.9, 4.85, D);
  const grid = (f, x0, z0, x1, z1, n, m) => Array.from({ length: m + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, j / m); return on(x, f(x, z), z); }));
  k.under(grid((x, z) => heap(x, z) - .05, -3.6, 6, 3.6, 18, 8, 14), D); /* the same corners as in the drawing: what falls on it lies on it, not in it */ k.under(grid((x, z) => sandy(x, z) - .02, -5.9, 20.1, 6.0, 28, 6, 5), D);
  // the mast, its platform, the winches, the net's drum
  block(-1.55, 1.45, 1.55, 4.05, DECK - .1, 6.36); { const [x, , z] = on(0, 8, 2.7); k.disc(x, z, .42, on(0, 6, 2.7)[1], on(0, 18, 2.7)[1], 8); } block(-1.3, 2.16, 1.3, 5.04, 12.7, 12.9); for (const s of [1, -1]) block(s * 2.6 - .5, 2.6, s * 2.6 + .5, 3.4, DECK - .1, DECK + .86);
  // the house: kitchen with stove, table and counter, the cabins with the captain's in front, the bridge, the funnel
  for (const s of [1, -1]) block(s > 0 ? 4.36 : -4.64, -25, s > 0 ? 4.64 : -4.36, -19, DECK - .1, 6.5); block(-4.64, -33.05, 4.64, -24.98, DECK - .1, 6.5); block(-4.6, -19.1, 4.6, -18.9, 6.12, 6.5); for (const x of [1.5, 4.52]) block(x - .1, -19.12, x + .1, -18.9, DECK - .1, 6.2);
  block(-4.55, -19.36, 1.42, -18.62, DECK - .1, DECK + 1); block(-3.72, -25, -.48, -23.2, DECK - .1, DECK + .9); block(.38, -22.92, 2.92, -21.88, DECK - .1, DECK + .84); block(-4.5, -22.94, -3.9, -21.68, DECK - .1, DECK + .88); block(3.1, -25, 4.36, -24.24, DECK - .1, DECK + .56); for (const [x0, z0, x1, z1, y] of FLOORS) deck(x0, z0, x1, z1, y);
  block(-4.32, -32.05, .2, -19.95, 6.5, 9.1); block(.2, -32.05, 4.32, -24.4, 6.5, 9.1); block(.2, -20.2, 4.32, -19.95, 6.5, 9.1); for (const [a, c] of [[-24.4, -21.78], [-20.88, -20]]) block(4.08, a, 4.32, c, 6.5, 9.1); block(4.08, -21.8, 4.32, -20.85, 8.58, 9.1); block(.2, -22.6, 1.05, -20.9, 6.5, 7.41); block(.2, -24.4, 2.25, -23.35, 6.5, 7.14);
  block(-3.65, -26.85, 3.65, -20.55, 9.1, 11.78); { const [x, , z] = on(0, 12, -29.4); k.disc(x, z, 1, on(0, 9, -29.4)[1], on(0, 15.8, -29.4)[1], 12, 1.32, 1.88, -YAW); }
  // stairs and steps
  for (const [z0, y0, z1, y1, x] of STEPS) k.ramp(on(x, y0, z0), on(x, y1, z1), 1.0, .3); for (const s of [1, -1]) k.ramp(on(s * 4.5, DECK, 23.3), on(s * 4.5, FORE, 27.6), 1.0, .3);
  for (const [x, z, y, a, d] of CRATES) block(x - a, z - d, x + a, z + d, (z > 27 ? FORE : DECK) - .1, y); block(TARP[0] - 1.05, TARP[1] - .85, TARP[0] + 1.05, TARP[1] + .85, TARP[2] - .1, TARP[2] - .04);
}

// ---- everything together
export function patience(k) {
  const { R } = k, [X, Z] = SHIP, o = (x, y, z) => on(x, y, z), put = (t, x, y, z, a = 0, q) => k.put(t, ...on(x, y, z), YAW + a, q), who = (x, y, z, a, clip) => k.who(...on(x, y, z), YAW + a, clip);
  k.shape(ship(false), X, SEA, Z, 78, [[170, ship(true)]], YAW, 'v_patience'); k.shape(inside(false), X, SEA, Z, 78, [[56, inside(true)], [170, null]], YAW, 'v_patienceIn'); k.shape(landing(k, false), O[0], 0, O[2], 60, [[150, landing(k, true)]]); solid(k);
  for (const [x, z, r] of [[X, Z, 60], [X - 12, 4615, 40]]) k.noBoats(x, z, r);
  // on board: orange trees round the hammock and along the hatch, ferns, hives, crates where the work is, tables in front of the counter
  for (const [x, z, a, s] of [[-2.3, -9.6, 0, 1.05], [-2.3, -5.6, 2.1, 1], [2.45, -12.1, 4, .92], [2.3, -8.3, 1.2, 1.08], [2.55, -4.3, 3, .98], [-2.5, -12.6, 5, .9], [2.4, -1.9, .4, .8]]) put('orangeTree', x, 4.8, z, a, { s }), k.disc(...[on(x, 5, z)].flatMap(p => [p[0], p[2]]), .16, on(x, 4.7, z)[1], on(x, 6.1, z)[1], 6);
  for (const [x, z] of [[-3.2, -11], [-3.3, -7.8], [-3.1, -3.6], [3.3, -10.2], [3.2, -6.2], [3.3, -2.9], [1.2, -10.5], [-1.2, -3.2], [-1.4, -12.9]]) k.shrub(...on(x, 4.75, z), R.pick(['fern', 'fern2', 'shrub']), R.range(.35, .6)); for (const x of [-1.5, -.8, -2.2]) put('orHive', x, 4.86, -1.75, R.range(-.1, .1));
  const crate = (x, z, n = 1, y = DECK, a = 0) => { for (let i = 0; i < n; i++) put('orCrate', x + R.range(-.02, .02), y - .02 + i * .335, z, PI / 2 + a + R.range(-.05, .05)); const [u, , v] = on(x, y, z); k.box(u, v, .42, .64, YAW, on(x, y - .1, z)[1], on(x, y + n * .335, z)[1]); };
  for (const [x, z, n] of [[-4.3, .6, 2], [-4.3, 1.4, 1], [-4.85, .9, 1], [5.5, 10.2, 2], [5.45, 11.0, 1], [5.5, 17.2, 3], [5.45, 18.0, 1], [-5.5, 9, 1], [-5.5, 9.8, 2], [-5.45, 14.6, 1], [5.3, -16.4, 2], [5.25, -17.2, 3], [-5.35, -14.6, 2], [-5.3, -15.4, 1]]) crate(x, z, n); for (const [x, z, n] of [[3.1, 32.7, 2], [2.5, 32.6, 1], [3.2, 30.3, 1], [-3.6, 31, 2]]) crate(x, z, n, FORE);
  for (const [x, z, a] of [[-2.4, -15.9, .3], [2.5, -15.6, 1.2]]) { put('foldTable', x, DECK - .01, z, a); const [u, y, v] = on(x, DECK, z); k.box(u, v, .62, .62, YAW + a, y - .1, y + .74); for (let j = 0; j < 6; j += R() < .5 ? 1 : 2) { const h = YAW + a + PI / 2 - .2 - j / 6 * TAU; k.who(u + sin(h) * 1.05, y, v + cos(h) * 1.05, h + PI, R.pick(['sit', 'sit', 'sitPhone'])); } }
  // oranges that got away
  for (let i = 0; i < 90; i++) { const [x, z] = i < 40 ? [-5411 + R.range(-18, 14), 4600 + R.range(-3, 5)] : i < 60 ? [BIN[0] + R.range(-2.6, 2.6), BIN[1] + R.range(-2.4, 2.6)] : [0, 0], h = k.h(x, z), p = x > PLAT[0] && x < PLAT[2] && z > PLAT[1] && z < PLAT[3]; if (i < 60) { if (p || h > SEA) k.put('orange1', x, p ? PLAT[4] + .045 : h + .03, z, R() * 6); } else put('orange1', R.pick([-1, 1]) * R.range(3.9, 5.7), DECK + .045, R.range(4, 26), R() * 6); }
  // people: the cook, a helper, somebody who cannot decide, one on the bridge, one at the bow, one among the trees
  for (const q of [[-2.1, DECK, -22.6, PI, 'hip'], [1.5, DECK, -21.4, PI, 'point'], [-1.4, DECK, -17.7, PI, 'look'], [-.5, DECK, -17.5, PI, 'folded'], [5.5, 9.18, -22.9, PI / 2, 'look'], [-.6, FORE, 36.2, 0, 'behind'], [1.1, 4.86, -6.6, 1.4, 'look'], [2.4, FORE, 31.9, PI / 2, 'hip'], [4.9, DECK, 8, 1.5, 'wave']]) who(...q);
  // the landing: benches with the ship before them, a cart, boats, nets, a path up the dune to a place to sit
  const y = PLAT[4]; k.box((PLAT[0] + PLAT[2]) / 2, (PLAT[1] + PLAT[3]) / 2, PLAT[2] - PLAT[0], PLAT[3] - PLAT[1], 0, y - .5, y); for (let i = 0; i < 4; i++) { const a = [0, 1, 2].map(e => lerp(WAY[0][e], WAY[1][e], i / 4)), c = [0, 1, 2].map(e => lerp(WAY[0][e], WAY[1][e], (i + 1) / 4 + (i === 3 ? .012 : 0))); k.ramp(a, c, 1.7, .3); } k.ramp(DOWN[0], DOWN[1], .95, .3); k.box(PONT[0], PONT[1], 2.6, 3.8, 0, PONT[2] - .7, PONT[2]);
  k.box(BIN[0], BIN[1], 3.2, 3.0, 0, y - .1, y + .55); k.box(-5418.4, 4597.9, 3.6, .72, 0, y - .1, y + .98); k.box(-5418.4, 4596.35, 3.6, .3, 0, y - .1, y + 2.4);
  const C = curve(CHUTE, 4); for (let i = 2; i < C.length - 1; i += 2) k.ramp(C[i], C[min(C.length - 1, i + 2)], .86, .2);
  for (const [x, z, a] of [[-5424.6, 4602.3, 0], [-5419.6, 4602.3, 0]]) k.put('yBench', x, y, z, a), k.box(x, z + .2, 1.6, .5, 0, y - .1, y + .44); k.who(-5424.2, y, 4602.55, 0, 'sit'); k.who(-5418.9, y, 4596.95, 0, 'look'); k.who(-5418, y, 4599.4, PI, 'hip'); k.who(-5416.9, y, 4599.2, PI + .3, 'point'); k.who(-5412, y, 4599, .9, 'folded'); k.who(-5413.2, 2.13, 4636.6, PI / 2, 'look');
  for (const [x, z, n, a] of [[-5415.4, 4598.6, 2, .1], [-5415.3, 4597.9, 3, .1], [-5421.4, 4597.6, 2, -.1], [-5411.2, 4602.7, 2, .2], [-5410.4, 4602.6, 1, .1], [-5426.9, 4597, 2, 1.5]]) { for (let i = 0; i < n; i++) k.put('orCrate', x + R.range(-.02, .02), y + i * .335, z, a + R.range(-.05, .05)); k.box(x, z, .64, .42, a, y - .1, y + n * .335); }
  k.put('yCart', -5410.6, y, 4597.6, 2.2); k.put('yBoat', -5437.5, k.h(-5437.5, 4591) + .05, 4591, .5, { tint: 0xffffff }); k.put('yNet', -5434, k.h(-5434, 4587), 4587, 1.2); k.put('yTraps', -5431.2, k.h(-5431.2, 4591.5), 4591.5, .4);
  k.trail([[-5412.6, 4595.2], [-5412.4, 4590], [-5415.4, 4583], [-5420.4, 4575], [-5424.5, 4565.5]], 1.7, { rail: 1, lit: 9 }); { const x = -5426, z = 4564, h = k.h(x, z); k.put('yBench', x, h, z, .15); k.box(x + .05, z + .2, 1.6, .5, .15, h - .3, h + .44); k.bare(x, z, 3.5); }
  for (const [x, z, s] of [[-5405.6, 4594.4, .9], [-5429.6, 4594.6, .7], [-5433, 4583, 1.2], [-5404, 4588, 1.0], [-5418.6, 4586, .8], [-5399, 4595, .6]]) k.rocks(x, z, 0, 1.6, 3, s); for (let i = 0; i < 46; i++) { const x = -5415 + R.range(-34, 34), z = 4584 + R.range(-20, 9), h = k.h(x, z); if (h > 1.3 && hypot(x + 5414, z - 4586) > 3.2) k.shrub(x, h - .05, z, R.pick(['fern', 'shrub', 'shrub']), R.range(.4, .8)); }
  // light: under the awning, in the kitchen, the cabin, the cove, along the wire and the gangway
  for (const [x, h, z, s, r] of [[-2, 5.9, -21.8, .7, 8], [1.6, 5.9, -22.3, .7, 8], [-1.2, 5.8, -17.6, .6, 9], [1.2, 7.6, -21.2, .5, 5], [-.6, 2.6, 24.4, .8, 8], [0, 6.6, -7.5, .4, 11], [0, 6.4, 12, .45, 12], [0, 13.6, 3.4, .35, 8], [0, 8, 33, .4, 12], [4.7, 10.8, -22, .4, 7]]) k.lamp(...on(x, h, z), s, r);
  for (let i = 1; i < 10; i += 2) { const p = [0, 1, 2].map(e => lerp(WAY[0][e], WAY[1][e], i / 10)); k.lamp(p[0], p[1] + 2.1, p[2], .5, 11); } k.lamp(-5418.4, y + 2.0, 4598.4, .8, 9); k.lamp(-5413.9, y + 2.6, 4600.8, .35, 8); k.lamp(-5424, y + 2.6, 4600.5, .4, 9);
  // steam over the copper pots, a little smoke from the funnel
  k.steam.push(...STEAM.map((p, i) => [...o(...p), .3 - i * .08, .8 - i * .2]), [...o(0, 15.9, -29.4), .8, 1]);
}

// ---- what moves there: oranges roll down the chute one after the other and jump into the straw; the horn lets off steam when somebody pulls its cord
const WHITE = packRGB(lin('#ffffff'));
export class Rolling {
  constructor(G, A) {
    this.G = G; this.w = new Track(CHUTE.map(p => [p[0], p[1] + .035, p[2]]), 8); this.d = G.props.dynamic('orange1', null, 18); this.toot = 0; this.n = 0;
    this.l = Array.from({ length: 18 }, (_, i) => ({ s: i * this.w.L / 18, v: 3, x: ((i * 7) % 5 - 2) * .14, q: [0, 0, 0, 0], p: [0, 0, 0, 0], y: 0, u: 0 })); A.calls.latehorn = () => { this.toot = 4.2; };
  }
  update(dt, t, c) {
    const { G, w } = this, d = hypot(c.x - O[0], c.z - O[2]); if (d > 260) { if (this.on) this.d.flush(); this.on = 0; return; } this.on = 1; const R = G.R;
    if (d < 130) for (const o of this.l) {
      const { q, p } = o; for (let k = 0; k < 4; k++) p[k] = q[k]; const s0 = o.s; o.v += (2.2 - o.v * .42) * dt; o.s += o.v * dt;
      if (o.s < w.L) { w.at(o.s, q); q[0] += cos(q[3]) * (o.x + .05 * sin(o.s * 1.7 + o.x * 40)); q[2] -= sin(q[3]) * o.x; o.y = 0; o.u = 0; } else { o.u += dt; o.y += dt * 9; q[0] += sin(q[3]) * o.v * .55 * dt; q[2] += cos(q[3]) * o.v * .55 * dt; q[1] -= (o.y - 1.2) * dt; if (o.u > .42) { o.s = 0; o.v = .4 + R() * .6; o.x = (R() - .5) * .62; w.at(0, q); if (d < 60 && R() < .5) G.fx.add(0, BIN[0] + (R() - .5), PLAT[4] + .7, BIN[1] + 1, 0, .6, 0, .12, .8, [.9, .78, .45], .3, { gr: .6 }); } }
      if (o.s < s0 || !this.was) for (let k = 0; k < 4; k++) p[k] = q[k]; this.d.push(q, p, WHITE, .5, false, 1, (o.s / .046) % TAU, 0);
    }
    this.was = 1; this.d.flush();
    if ((this.toot -= dt) > 0) { const [x, y, z] = HORN, a = YAW; for (let i = 0; i < 2; i++) G.fx.add(0, x + sin(a) * .9, y, z + cos(a) * .9, sin(a) * (5 + R() * 3) + (R() - .5), .8 + R(), cos(a) * (5 + R() * 3) + (R() - .5), .25 + R() * .2, 1.6, [.93, .95, .96], .3, { gr: 1.8, dr: 1.4 }); }
  }
}
const HORN = on(.7, 12.05, -20.7);
