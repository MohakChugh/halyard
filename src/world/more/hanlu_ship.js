// The PATIENCE. Forty years ago she ran onto the beach with a hold full of oranges and her captain said it would take an hour, until the tide. She is still there, the oranges too:
// trees grow on her second hatch, marmalade is cooked under the bridge, the fruit rolls down a wooden chute to a landing on the beach.
// She is drawn level in her own frame (bow +z, x to port, y = 0 at her old waterline) and leaned as she lies. on(x, y, z) tells where a place on board is in the world.
import { Kit as Yard, V, curve, hang } from '../craft/tools.js';
import { shell, HULL, gallery, door, lifebuoy, list, lerp, soft } from '../craft/deck.js';
import { write, bulb } from './craft.js';
import { M } from '../prefabs.js';
import { rng } from '../../core/util.js';
import { pen, ball, globe, leaves, lantern, blend, chance, SEA, TAU, PI, sin, cos, atan2, min, max, abs, round } from './hanlu_kit.js';
const { nrm, sub, cross, mix } = V;
export const SHIP = [-5400, 4661], YAW = PI + .12;
const TRIM = .038, LEAN = .045, cT = cos(TRIM), sT = sin(TRIM), cL = cos(LEAN), sL = sin(LEAN), cy = cos(YAW), sy = sin(YAW);
const tilt = (x, y, z) => { const a = y * cT + z * sT, c = z * cT - y * sT; return [x * cL + a * sL, a * cL - x * sL, c]; };
export const on = (x, y, z) => { const [a, b, c] = tilt(x, y, z); return [SHIP[0] + a * cy + c * sy, SEA + b, SHIP[1] - a * sy + c * cy]; };
// how a level floor of hers slopes in the world, metres per metre
export const GX = -LEAN * cy + TRIM * sy, GZ = LEAN * sy + TRIM * cy;

export const DECK = 3.9, FORE = 6.2;
const RUST = 0x5c2c18, ORANGE = 0xc8642c, CREAM = 0xe0d4b4, GREEN = 0x2f5a4a, WOOD = 0x8a6a48;
const rail = z => 4.95 + 2.35 * soft(26.6, 28.4, z) + .5 * ((z - 1) / 39) ** 2, S = shell({ a: -38, b: 40, a0: -35.6, b0: 36.8, w: 6.5, w0: 6.25, fore: .30, aft: .24, nf: 2.1, na: 2.3, ef: .62, ea: .5, tr: 0, keel: -4.4, flare: .8, rail });
// the share of her length at which her side passes z at height y
const at = (z, y) => { let a = 0, b = 1; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; S.at(m, y)[2] < z ? a = m : b = m; } return (a + b) / 2; };
// half her width at z, at height y
export const half = (z, y) => S.at(at(z, y), y)[0], bulwark = rail;
const HOLE = [at(22.4, 1), at(26.8, 1)], DOOR = [at(12.8, DECK), at(15.2, DECK)], OR = .093; // where the rock went in, where the gangway comes on board, how thick an orange is
export const heap = (x, z) => lerp(4.55, 1.5, soft(7.0, 15.5, z)) + .22 * chance(x * .7 + 3, z * .7, 2) - .1 - .010 * x * x; // the oranges in the hold, highest where they are tipped in
const orange = (b, e = .8) => b.s(0xe07a16, .42, OR * 4, M.fruit, 0, e);

// ---- the hull
function hull(k) {
  const T = u => .5 - .5 * cos(PI * u) * (1 - .35 * sin(PI * u) ** 2), f = q => typeof q === 'function' ? q : () => q, top = t => S.top(t);
  const strip = (s, t0, t1, y0, y1, nu, nv, w = u => u) => k.surf(k.n(nu, 5), k.far ? 1 : nv, (u, v) => { const t = lerp(t0, t1, w(u)), p = S.at(t, lerp(f(y0)(t), f(y1)(t), v)); return [p[0] * s, p[1], p[2]]; }, (u, v, p) => [p[2], p[1]], { flip: s > 0 });
  const band = (y0, y1, nv, hole) => { strip(-1, 0, 1, y0, y1, 44, nv, T); if (!hole || k.far) return strip(1, 0, 1, y0, y1, 44, nv, T); strip(1, 0, HOLE[0], y0, y1, 34, nv, u => 1 - cos(u * PI / 2)); strip(1, HOLE[1], 1, y0, y1, 16, nv, u => sin(u * PI / 2)); };
  const low = -.5, high = 2.75, red = () => HULL(k, 0x7a3524, .6, .5, .95), fruit = () => HULL(k, ORANGE, .55, .5, .9);
  if (!k.far) { red(); band(-4.4, -1.4, 2, 0); }
  red(); band(-1.4, low, 1, 0); band(low, .5, 1, 1); HULL(k, 0xcdbf9c, .55, 0, .6); band(.5, .64, 1, 1); fruit(); band(.64, high, 2, 1); band(high, t => top(t) - .46, 3, 0); HULL(k, CREAM, .5, 0, .75); band(t => top(t) - .46, top, 1, 0);
  // the hole: plates torn in rags, bent inwards, brown at the edges
  if (!k.far) {
    const N = 24, tm = (HOLE[0] + HOLE[1]) / 2, dt = (HOLE[1] - HOLE[0]) / 2, ym = (low + high) / 2, dy = (high - low) / 2, R = rng(77), p = (t, y, d = 0) => { const q = S.at(t, y); return [q[0] - d, q[1], q[2]]; };
    const edge = list(N, i => { const a = i / N * TAU, c = cos(a), s = sin(a), m = max(abs(c), abs(s)); return [tm + c / m * dt, ym + s / m * dy]; }), rag = list(N, i => { const a = i / N * TAU, r = .80 + .17 * (i & 1) - .16 * R(); return [tm + cos(a) * dt * r, ym - .08 + sin(a) * dy * r * .96]; });
    for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = edge[i], b = edge[j], c = rag[j], d = rag[i]; (a[1] + b[1]) / 2 < .5 ? red() : fruit(); k.quad(p(...a), p(...b), p(...c), p(...d), [p(...a)[2], a[1], p(...b)[2], c[1]], nrm([1, 0, .1])); }
    k.scan('rust', RUST, { wear: .6 }); for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = rag[i], b = rag[j], t = [lerp(tm, (a[0] + b[0]) / 2, .84 - .12 * R()), lerp(ym, (a[1] + b[1]) / 2, .82 - .16 * R())], A = p(...a), B = p(...b), C = p(...t, .22 + .3 * R()); k.tri(A, B, C); k.tri(A, C, B); const A2 = p(...a, .05), B2 = p(...b, .05); k.quad(A, A2, B2, B); }
  }
  // what stands out of her side: the rubbing strake, freeing ports with their streaks, round windows
  k.scan('rust', 0x8a5030, { wear: .5 }); k.both(() => k.tube(S.line(DECK - .12, -.03, .02, .98, k.far ? 14 : 40), .085, 5));
  if (k.far) return;
  const side = (t, y) => { const p = S.at(t, y), a = S.at(min(.999, t + .004), y), b = S.at(max(.001, t - .004), y), e = nrm([a[0] - b[0], 0, a[2] - b[2]]); return [p, [e[2], 0, -e[0]]]; };
  k.both(s => { for (const z of [-34, -29, -24, -18, -12, -6, 0, 7, 19]) { const [p, n] = side(at(z, DECK), DECK), q = n.map(v => v * .012); k.black(0x120c08, .8).quad(...[[-.32, .02], [.32, .02], [.32, .2], [-.32, .2]].map(([a, h]) => [p[0] + q[0] + n[2] * -a * -1 * .02, DECK + h, p[2] + a])); }
    for (const [z, y] of [[-35, 2.7], [-32, 2.7], [-29, 2.7], [-26, 2.7], [-23, 2.7], [-20, 2.7], [30.4, 5.1], [32.6, 5.1], [34.6, 5.15], [18.6, 2.8]]) { if (s < 0 && z === 18.6) continue; const [p, n] = side(at(z, y), y); k.scan('rust', 0x9a6a48, { wear: .7 }).turn([[.155, .0], [.155, .035], [.215, .04], [.225, .0]], 14, p, n).port(z > 20 ? .5 : .9).turn([[.16, .012], [0, .013]], 14, p, n); } });
  // her name on both bows and across the stern, letters of welded bars
  const NAME = 'PATIENCE'; for (const s of [1, -1]) for (let i = 0; i < 8; i++) { const z = 29.2 + (s > 0 ? 7 - i : i) * .82, y = 6.2, t = at(z, y), [p, n] = side(t, y), u = S.at(t, y + .42), d = S.at(t, y - .42), o = [0, 2].reduce((q, e) => q + (u[e] - d[e]) * n[e], 0) / .84; k.s(0xf2ead2, .5); k.b.at((p[0] + n[0] * .045) * s, y, p[2] + n[2] * .045, atan2(n[0] * s, n[2]), atan2(o, 1)); write(k.b, NAME[i], 0, 0, 0, .84); k.b.at(); }
  for (let i = 0; i < 8; i++) { const a = (i - 3.5) * .155, t = .0008 + a * a * .034, y = 4.55, p = S.at(t, y); const x = p[0] * (a < 0 ? 1 : -1); k.s(0xf2ead2, .5); k.b.at(x, y, p[2] - .05, PI + a * 1.35, 0); write(k.b, NAME[i], 0, 0, 0, .5); k.b.at(); }
  // the anchor's chain out of the bow, and moss-green ropes that nobody has cast off
  const [h0, hn] = side(at(36.2, 5.2), 5.2); k.scan('rust', RUST, {}).turn([[.16, 0], [.30, .02], [.31, .10], [.20, .12]], 12, h0, hn);
}

// ---- decks, bulwarks, hatches
function decks(k) {
  const H = [6, 18], G = [-13.4, -1], hw = 3.6, plan = (z0, z1, x0 = 0) => { const n = k.n(max(2, round(abs(z1 - z0) / 2.2)), 1); for (const s of [1, -1]) k.surf(1, n, (u, v) => { const z = lerp(z0, z1, v), w = S.at(at(z, DECK), DECK)[0] - .09; return [lerp(x0, w, u) * s, DECK, z]; }, (u, v, p) => [p[0], p[2]], { flip: s > 0 }); };
  k.deck(0x94755a, .6); plan(-37.6, G[0]); plan(G[0], G[1], hw); plan(G[1], H[0]); plan(H[0], H[1], hw); plan(H[1], 27.7);
  { const n = k.n(8, 2); k.surf(2, n, (u, v) => { const z = lerp(27.6, 39.6, v), w = S.at(at(z, FORE), FORE)[0] - .09; return [lerp(-w, w, u), FORE, z]; }, (u, v, p) => [p[0], p[2]], {}); }
  // bulwark: its inner face with stays, and a rail of wood on top; open where the gangway comes on board
  const tf = at(27.6, 5.5), inner = (s, y, t0, t1, n) => { HULL(k, 0xb9b08e, .6, 0, .8); k.surf(k.n(n, 3), 1, (u, v) => { const t = lerp(t0, t1, u), p = S.at(t, v ? S.top(t) : y); return [(p[0] - .08) * s, p[1], p[2]]; }, (u, v, p) => [p[2], p[1]], { flip: s < 0 }); k.scan('planks', 0x7a5636, { wear: .6 }); for (let e = 0; e < 3; e++) k.surf(k.n(n, 3), 1, (u, v) => { const t = lerp(t0, t1, u), p = S.at(t, S.top(t)), q = [[.05, 0], [.05, .06], [-.15, .06], [-.15, 0]][e + v]; return [(p[0] + q[0]) * s, p[1] + q[1], p[2]]; }, (u, v, p) => [p[2], p[0] + p[1]], { flip: s > 0 }); };
  inner(-1, DECK, 0, tf, 34); inner(1, DECK, 0, DOOR[0], 26); inner(1, DECK, DOOR[1], tf, 8); for (const s of [1, -1]) inner(s, FORE, tf, 1, 14);
  if (!k.far) for (let z = -33; z < 27; z += 2.05) for (const s of [1, -1]) { if (s > 0 && z > 12.4 && z < 15.6) continue; const x = (S.at(at(z, 4.4), 4.4)[0] - .1) * s, y = rail(z); HULL(k, 0xb9b08e, .6, 0, .8).quad([x, DECK, z], [x - .34 * s, DECK, z], [x - .1 * s, y - .06, z], [x, y - .06, z]); }
  // the bulkhead under the forecastle, with a door and two round windows
  const wf = S.at(at(27.6, 5), 5)[0] - .1; HULL(k, CREAM, .55, .5, .8).quad([wf, DECK, 27.6], [-wf, DECK, 27.6], [-wf, FORE + .02, 27.6], [wf, FORE + .02, 27.6]); k.scan('planks', 0x7a5636, { wear: .6 }).box(-wf, FORE - .07, 27.45, wf, FORE + .03, 27.62, .02);
  k.frame([0, DECK, 27.59], [-1, 0, 0], [0, 1, 0], [0, 0, -1]); door(k, -1.6, .12, .85, 1.85, GREEN); for (const x of [.6, 2.4]) if (!k.far) k.steel(0xa8884a, .35).ring([x, 1.35, .03], [0, 0, 1], .19, .026, 14, 5).port(.8).turn([[.18, 0], [0, .001]], 14, [x, 1.35, .03], [0, 0, 1]); k.end();
  // steps up to the forecastle, one flight at either side
  if (!k.far) for (const s of [1, -1]) for (let i = 1; i < 9; i++) k.scan('planks', WOOD, { wear: .8, seed: i }).box(s * 4.5 - .5, DECK + i * .2556 - .05, 23.4 + (i - .5) * .467 - .2, s * 4.5 + .5, DECK + i * .2556, 23.4 + (i - .5) * .467 + .2, .012); for (const s of [1, -1]) for (const e of [-.54, .54]) k.scan('rust', 0x7a4a30, {}).bar([s * 4.5 + e, DECK, 23.3], [s * 4.5 + e, FORE + .02, 27.6], .05, .2); if (!k.far) for (const s of [1, -1]) k.steel(0x9a958a, .5).rail([[s * 3.94, DECK, 23.35], [s * 3.94, FORE, 27.5]], .95, { step: 1.45 });
  // hatch coamings
  for (const [z0, z1] of [H, G]) { HULL(k, 0xb9b08e, .55, .5, .85); for (const s of [1, -1]) { k.quad([hw * s + .06 * s, DECK, z0], [hw * s + .06 * s, DECK, z1], [hw * s + .06 * s, 4.8, z1], [hw * s + .06 * s, 4.8, z0], [z0, 0, z1, .9]); k.quad([-hw - .06, DECK, s > 0 ? z1 + .06 : z0 - .06], [hw + .06, DECK, s > 0 ? z1 + .06 : z0 - .06], [hw + .06, 4.8, s > 0 ? z1 + .06 : z0 - .06], [-hw - .06, 4.8, s > 0 ? z1 + .06 : z0 - .06], [0, 0, 7, .9]); }
    k.scan('rust', 0x8a5030, { wear: .6 }); for (const s of [1, -1]) { k.box(s * hw - .07, 4.74, z0 - .1, s * hw + .14, 4.86, z1 + .1, .02); k.box(-hw - .1, 4.74, (s > 0 ? z1 : z0) - .07, hw + .1, 4.86, (s > 0 ? z1 : z0) + .1, .02); } if (!k.far) for (let z = z0 + .75; z < z1; z += 1.5) for (const s of [1, -1]) k.quad([s * hw + .06 * s, DECK, z], [s * hw + .42 * s, DECK, z], [s * hw + .16 * s, 4.74, z], [s * hw + .06 * s, 4.74, z]); }
  // the open hold: rusty walls with ribs, and the oranges
  k.scan('rust', 0x8a4a2a, { wear: .4 }); for (const s of [1, -1]) k.quad([s * hw, .8, s > 0 ? H[0] : H[1]], [s * hw, .8, s > 0 ? H[1] : H[0]], [s * hw, 4.8, s > 0 ? H[1] : H[0]], [s * hw, 4.8, s > 0 ? H[0] : H[1]]).quad([s * hw, .8, s > 0 ? H[1] : H[0]], [-s * hw, .8, s > 0 ? H[1] : H[0]], [-s * hw, 4.8, s > 0 ? H[1] : H[0]], [s * hw, 4.8, s > 0 ? H[1] : H[0]]);
  if (!k.far) for (let z = 7; z < 18; z += 1.1) for (const s of [1, -1]) k.cb(s * (hw - .07), 1, z, .14, 3.7, .06, .01);
  orange(k.b); k.surf(k.far ? 2 : 8, k.far ? 4 : 14, (u, v) => { const x = lerp(-hw, hw, u), z = lerp(H[0], H[1], v); return [x, heap(x, z), z]; }, (u, v, p) => [p[0], p[2]], { flip: true });
  if (k.far) return; const R = rng(5); for (let i = 0; i < 46; i++) { const e = i < 30, x = e ? R.range(-3.4, 3.4) : R.range(-5.6, 5.6), z = e ? R.range(6.3, 17.6) : R.range(1.4, 5.6), y = e ? heap(x, z) : DECK; if (!e && abs(x) < 1.4) continue; k.s(blend(0xe07a16, 0xe8a030, R()), .42).turn(Array.from({ length: 9 }, (_, j) => [OR * .5 * sin(PI * j / 8), -OR * .5 * cos(PI * j / 8)]), 12, [x, y + OR * (e ? .22 : .48), z]); }
}

// ---- the orchard on the second hatch: earth, moss, stones to walk on
function garden(k) {
  k.scan('dirt', 0x6a4a34, { wear: 0 }); k.surf(k.far ? 1 : 7, k.far ? 1 : 12, (u, v) => { const x = lerp(-3.6, 3.6, u), z = lerp(-13.4, -1, v); return [x, 4.78 + .10 * chance(x, z, 5), z]; }, undefined, { flip: true });
  if (k.far) return; k.scan('mossStone', 0x9aa07a, { moss: .8, own: false, wear: .3 }); const R = rng(8); for (let i = 0; i < 9; i++) { const z = -12.6 + i * 1.36, x = sin(i * 1.3) * .5, a = R() * 3; k.at(x, 4.86, z, a, .03, .02).turn([[0, -.1], [.30, -.06], [.33 + .06 * R(), .01], [.31, .05], [.24, .065], [0, .07]], 15).end(); }
}

// ---- the mast between the hatches with its derricks, a net of oranges, and a platform high up
export const TOP = [0, 12.9, 4.0];
function mast(k) {
  HULL(k, CREAM, .5, .5, .7); k.box(-1.5, DECK, 1.5, 1.5, 6.3, 4.0, .05); k.scan('rust', 0x8a5030, {}).box(-1.6, 6.26, 1.4, 1.6, 6.36, 4.1, .03); k.frame([0, DECK, 1.5], [-1, 0, 0], [0, 1, 0], [0, 0, -1]); door(k, -.5, .1, .8, 1.8, GREEN); k.end();
  HULL(k, ORANGE, .5, .5, .75); k.turn([[.40, 6.3], [.38, 9], [.32, 12.5], [.24, 15.5], [.15, 18.2], [0, 18.3]], 14, [0, 0, 2.7]); k.iron(0x4a4440, .6); for (const y of [7.6, 10.4, 14.6]) k.turn([[.44, y], [.46, y + .03], [.46, y + .16], [.42, y + .19]], 14, [0, 0, 2.7]);
  // the platform: planks on two brackets, rails on three sides, open towards the oranges
  k.scan('planks', WOOD, { wear: .7 }); if (k.far) k.box(-1.3, 12.8, 2.2, 1.3, 12.9, 5.0, 0); else for (let i = 0; i < 12; i++) k.scan('planks', blend(WOOD, 0xb09a78, (i * 7 % 5) / 6), { wear: .8, seed: i }).box(-1.3 + (i % 3) * .02, 12.84, 2.16 + i * .24, 1.3 - (i % 2) * .03, 12.9, 2.16 + i * .24 + .225, .008);
  k.scan('rust', 0x7a4a30, {}); for (const s of [1, -1]) k.bar([s * .8, 11.6, 2.8], [s * .8, 12.8, 4.7], .08, .10).bar([s * .8, 12.78, 2.1], [s * .8, 12.78, 5.0], .08, .12); if (!k.far) { k.steel(0xa8a294, .5); for (const s of [1, -1]) k.rail([[s * 1.24, 12.9, 4.9], [s * 1.24, 12.9, 2.24], [0, 12.9, 2.24]], 1.0, { step: 1.3, mid: 1 }); }
  // derricks: one holds the net over the side, one the bunting over the orchard
  const A = [-4.6, 13.6, 13.4], B = [1.2, 14.2, -10.5]; HULL(k, 0xd0c4a0, .5, 0, .7); for (const [p, e] of [[A, .3], [B, -.3]]) { k.tube([[0, 6.9, 2.7 + e], mix([0, 6.9, 2.7 + e], p, .5), p], t => .10 + .07 * sin(PI * min(1, t + .06)), 9); k.iron(0x3a3430, .6).ring(p, nrm(sub(p, [0, 6.9, 2.7])), .13, .03, 10, 5); HULL(k, 0xd0c4a0, .5, 0, .7); }
  k.rope(0x3a3a38, .02); for (const [p, y] of [[A, 16.6], [B, 16.6]]) k.tube(hang([0, y, 2.7], p, .15, 4), .02, 4); if (!k.far) { k.tube([[-.5, 7.2, 3], mix([0, 6.9, 3], A, .5), [A[0], A[1] - .2, A[2]]], .014, 4); k.tube([[A[0], A[1] - .15, A[2]], [A[0], 8.35, A[2]]], .018, 5); }
  // shrouds with steps of rope at one side
  for (const s of [1, -1]) { const top = [s * .2, 15.6, 2.7], F = [-1.6, 1.2, 4.2].map(z => [s * (S.at(at(z, 4.9), 4.9)[0] - .12), 5.0, z]); k.rope(0x2f2f2e, .02); for (const f of F) k.tube([f, top], .018, 4); if (s > 0 && !k.far) for (let i = 1; i < 22; i++) { const t = i / 26; k.tube([mix(F[0], top, t), mix(F[1], top, t), mix(F[2], top, t)], .011, 3, { shut: false }); } if (!k.far) k.iron(0x55504a, .5); if (!k.far) for (const f of F) k.cyl([f[0], f[1] - .1, f[2]], mix(f, top, .06), .035, .03, 8); }
  k.rope(0x2f2f2e, .02).tube(hang([0, 16.6, 2.7], [0, 7.5, 38.6], .5, 6), .018, 4).tube(hang([0, 16.6, 2.7], [0, 12.4, -21], .4, 5), .018, 4);
  // winches at its foot
  if (!k.far) for (const s of [1, -1]) { k.at(s * 2.6, DECK, 3.0); k.scan('paintedMetal', GREEN, { wear: .8 }).box(-.5, 0, -.45, .5, .12, .45, .02); for (const e of [-.42, .42]) k.box(e - .05, .1, -.35, e + .05, .8, .35, .03); k.iron(0x4a4038, .6).turn([[.34, -.34], [.34, -.30], [.15, -.28], [.15, .28], [.34, .30], [.34, .34]], 16, [0, .5, 0], [1, 0, 0]); k.rope(0x8a7a5a, .03); for (let i = 0; i < 8; i++) k.ring([-.22 + i * .063, .5, 0], [1, 0, 0], .175, .03, 14, 5); k.end(); }
}

// ---- the house aft: kitchen, cabins, bridge, funnel
// the floors of the galleries [x0, z0, x1, z1, y] and the stairs outside [z at the foot, y, z at the top, y, x]; the solid parts are made from the same numbers
export const FLOORS = [[-4.55, -33.2, 5.8, -18.4, 6.56], [-5.8, -24.9, -4.55, -18.4, 6.56], [-5.8, -33.2, -4.55, -29.6, 6.56], [-6.5, -24, 6.5, -20.4, 9.16], [-4.4, -33, 4.4, -24, 9.16], [4.4, -30.3, 5.8, -29, 9.16]];
export const STEPS = [[-29.5, DECK, -24.9, 6.56, -5.15], [-24.4, 6.56, -29.0, 9.16, 5.15]];
export const KITCHEN = [0, DECK, -21.6], CABIN = [2.3, 6.62, -22.4], BRIDGE = [4.9, 9.22, -22];
function house(k, l) {
  const out = q => HULL(q, CREAM, .5, .5, .8), pan = q => q.scan('planks', 0xb8a478, { wear: .3, own: true, room: 1 }), wall = (O, X, L, H, y0, y1, n, p, o = {}) => { k.frame(O, X, [0, 1, 0], cross(X, [0, 1, 0])); gallery(k, L, H, y0, y1, n, p, { out, in: pan, e: .9, dark: .16, ...o }); o.on?.(k); k.end(); };
  // the kitchen: open to the orchard, its counter under a striped awning
  wall([4.6, DECK, -19], [0, 0, -1], 14, 2.62, 1.0, 1.9, 7, 1.1); wall([-4.6, DECK, -33], [0, 0, 1], 14, 2.62, 1.0, 1.9, 7, 1.1); wall([4.6, DECK, -33], [-1, 0, 0], 9.2, 2.62, 1.0, 1.9, 4, 1.3, { on: q => door(q, 4.6, .1, .85, 1.85, GREEN) });
  HULL(k, CREAM, .5, .5, .8).box(-4.6, DECK + 2.25, -19.08, 4.6, DECK + 2.62, -18.94, .02); for (const x of [-4.52, 1.5, 4.52]) k.box(x - .09, DECK, -19.1, x + .09, DECK + 2.3, -18.92, .02);
  k.scan('planks', 0xa08058, { wear: .5, room: 1 }).box(-4.4, DECK + .92, -19.35, 1.4, DECK + 1.0, -18.62, .02); k.scan('lacquer', 0x2f6a58, { wear: .7 }).box(-4.4, DECK, -19.2, 1.4, DECK + .92, -18.8, .015);
  // the cabins above it, and a gallery all round them; the bridge on top with a wing at either side
  wall([4.3, 6.6, -20], [0, 0, -1], 12, 2.55, .95, 1.75, 6, 1.25, { on: q => { if (!q.far) { q.black(0x0c0a08).quad([.9, .06, .012], [1.75, .06, .012], [1.75, 1.95, .012], [.9, 1.95, .012]); } }, skip: i => i === 0 }); wall([-4.3, 6.6, -32], [0, 0, 1], 12, 2.55, .95, 1.75, 6, 1.25); wall([-4.3, 6.6, -20], [1, 0, 0], 8.6, 2.55, .95, 1.75, 5, .85); wall([4.3, 6.6, -32], [-1, 0, 0], 8.6, 2.55, .95, 1.75, 4, 1.3, { on: q => door(q, 4.3, .06, .85, 1.85, GREEN) });
  wall([3.6, 9.2, -20.6], [0, 0, -1], 6.2, 2.45, .95, 1.95, 4, .16, { on: q => door(q, .9, .05, .85, 1.9, 0x7a4a28) }); wall([-3.6, 9.2, -26.8], [0, 0, 1], 6.2, 2.45, .95, 1.95, 4, .16); wall([-3.6, 9.2, -20.6], [1, 0, 0], 7.2, 2.45, .95, 1.95, 6, .14); wall([3.6, 9.2, -26.8], [-1, 0, 0], 7.2, 2.45, 1.0, 1.9, 3, 1.2);
  k.deck(0x94755a, .6); for (const [x0, z0, x1, z1, y] of FLOORS) k.floor(x0, z0, x1, z1, y); HULL(k, CREAM, .5, 0, .8); for (const [x0, z0, x1, z1, y] of FLOORS) k.box(x0, y - .12, z0, x1, y - .006, z1, .0, 't'); k.box(-3.9, 11.62, -27.1, 3.9, 11.78, -20.2, .04); k.scan('rust', 0x8a5030, { wear: .5 }).box(-3.96, 11.60, -27.16, 3.96, 11.66, -20.14, .01);
  // railings, painted steel
  k.steel(0xd8d0bc, .5); const rl = (pts, y) => k.rail(pts.map(p => [p[0], y, p[1]]), 1.0, { step: k.far ? 3 : 1.5, mid: k.far ? 0 : 2, r: .018 });
  rl([[0, -18.46], [5.74, -18.46], [5.74, -33.1], [-5.74, -33.1], [-5.74, -18.46], [0, -18.46]], 6.56); rl([[-4.4, -29.66], [-5.7, -29.66]], 6.56); for (const s of [1, -1]) rl([[s * 3.7, -20.46], [s * 6.44, -20.46], [s * 6.44, -23.9], [s * 4.5, -23.9]], 9.16); rl([[4.36, -24.05], [4.36, -28.9]], 9.16); rl([[5.74, -28.95], [5.74, -30.24], [4.36, -30.24], [4.36, -32.9], [-4.36, -32.9], [-4.36, -24.05]], 9.16);
  for (const s of [1, -1]) { for (const z of [-18.5, -23.4, -28.2, -33]) k.cyl([s * 5.7, DECK, z], [s * 5.7, 6.45, z], .05, .05, 7, 0); k.bar([s * 4.3, 7.6, -22.2], [s * 6.2, 9.05, -22.2], .07, .10); } k.cyl([5.7, 6.56, -30.2], [5.7, 9.05, -30.2], .05, .05, 7, 0);
  // stairs outside: at starboard up to the cabins, at port on to the bridge
  for (const [z0, y0, z1, y1, x] of STEPS) { const n = 9, dz = (z1 - z0) / n, dy = (y1 - y0) / n; if (!k.far) for (let i = 1; i < n; i++) k.scan('planks', WOOD, { wear: .8, seed: i }).box(x - .5, y0 + dy * i - .05, z0 + dz * (i - .5) - .16, x + .5, y0 + dy * i, z0 + dz * (i - .5) + .16, .01); k.scan('rust', 0x8a5030, {}); for (const e of [-.54, .54]) k.bar([x + e, y0 + .05, z0], [x + e, y1 - .1, z1], .045, .2); if (!k.far) { k.steel(0xa8a294, .5); k.rail([[x - .54 * Math.sign(x), y0, z0], [x - .54 * Math.sign(x), y1, z1]], .95, { step: 1.8 }); if (x > 0) k.rail([[x + .54, y0, z0], [x + .54, y1, z1]], .95, { step: 1.8 }); } }
  // the funnel: an orange painted on both sides
  HULL(k, ORANGE, .45, .5, .7); k.at(0, 0, -29.4).pod([[9.1, 1.32, 1.9, 0, 0, 2.6], [12.4, 1.3, 1.86, 0, 0, 2.6]], 26, { cap: 0 }); HULL(k, CREAM, .45, 0, .6); k.pod([[12.4, 1.305, 1.865, 0, 0, 2.6], [14.6, 1.28, 1.82, 0, 0, 2.6]], 26, { cap: 0 }); k.black(0x1a1816, .7).pod([[14.6, 1.29, 1.83, 0, 0, 2.6], [15.7, 1.27, 1.80, 0, 0, 2.6]], 26, { cap: 0 }).pod([[15.68, 1.36, 1.89, 0, 0, 2.6], [15.8, 1.36, 1.89, 0, 0, 2.6]], 26).end();
  k.both(() => { k.s(0xe07a16, .45).turn([[.74, 0], [.70, .05], [.4, .09], [0, .10]], 22, [1.27, 13.42, -29.4], [1, 0, 0]); k.s(0x3f7a34, .5).tri([1.36, 14.1, -29.38], [1.36, 14.42, -29.0], [1.36, 14.15, -28.76]).tri([1.36, 14.1, -29.38], [1.36, 14.15, -28.76], [1.36, 13.98, -28.98]); });
  if (k.far) { k.glow(0xffc890, .9).quad([-4.4, DECK + 1.0, -19.6], [4.4, DECK + 1.0, -19.6], [4.4, DECK + 2.2, -19.6], [-4.4, DECK + 2.2, -19.6]); return; }
  // horn and mast light on the roof, a wheel behind the glass, ventilators, a boat's worth of lifebuoys
  k.steel(0xc8a050, .25); for (const [x, L] of [[.55, .9], [.85, .7]]) k.turn([[.05, 0], [.05, L * .5], [.09, L * .75], [.20, L], [.18, L]], 14, [x, 12.0, -21.4], [0, .05, 1]); k.iron(0x4a4440).box(.42, 11.76, -21.5, .98, 11.96, -21.3, .02); HULL(k, CREAM, .5, 0, .5).turn([[.09, 11.7], [.07, 14.8], [0, 14.85]], 9, [0, 0, -23.4]); k.bar([-1.1, 14.0, -23.4], [1.1, 14.0, -23.4], .06); k.glow(0xffe2ae, 1).turn([[.09, 0], [.10, .1], [.09, .22], [0, .24]], 9, [0, 14.85, -23.4]);
  k.wood(0x6a4022, .3).ring([0, 10.35, -21.5], [0, .2, 1], .42, .026, 20, 6); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.tube([[cos(a) * .06, 10.35 + sin(a) * .06, -21.5], [cos(a) * .56, 10.35 + sin(a) * .56, -21.5 - sin(a) * .11]], .016, 5); } k.box(-.18, 9.2, -21.75, .18, 10.4, -21.56, .02);
  for (const s of [1, -1]) k.at(s * 2.2, 9.16, -27.8).s(0xd8cba4, .45).tube([[0, 0, 0], [0, 1.0, 0], [0, 1.3, .06], [0, 1.42, .28]], t => .14 + .04 * t, 12, { shut: false }).turn([[.19, 0], [.30, .16], [.32, .2]], 14, [0, 1.42, .24], [0, .05, 1]).s(0xa8341c, .6).turn([[.29, .17], [.10, .02], [0, 0]], 14, [0, 1.42, .24], [0, .05, 1]).end();
  lifebuoy(k, [4.66, 5.3, -20.4], [1, 0, 0]); lifebuoy(k, [-4.66, 5.3, -20.4], [-1, 0, 0]); lifebuoy(k, [2.9, 9.75, -20.36], [0, 0, 1]);
  inside(k, l);
}
// bulbs on a wire from the bow over the mast and the bridge to the stern, a net of oranges on the hook, a hammock between two trees
export const WIRE = [[0, 9.4, 38.8], [0, 16.4, 2.9], [0, 14.6, -23.4], [0, 16.6, -29.4], [0, 8.6, -37.2]], HAMMOCK = [-2.3, -7.6];
function lights(k) {
  k.wood(0x8a6a48, .5).tube([[0, FORE, 39.0], [0, 9.6, 38.7]], .04, 6).tube([[0, DECK, -37.0], [0, 8.8, -37.3]], .04, 6).cyl([0, 15.6, -29.4], [0, 16.7, -29.4], .03, .03, 5); const f = k.far; for (let i = 0; i < 4; i++) { const n = [26, 18, 5, 8][i], P = hang(WIRE[i], WIRE[i + 1], [1.7, 1.5, .1, .5][i], n); k.rope(0x1c1a18, .01).tube(P, .009, 3); for (let e = 0; e < n; e++) { if (f && e % 2) continue; const p = mix(P[e], P[e + 1], .5); k.glow([0xffd9a0, 0xffb060, 0xfff0d0][e % 3], 1); f ? bulb(k.b, [p[0], p[1] - .02, p[2]], .13, [0, -1, 0]) : globe(k.b, p[0], p[1] - .10, p[2], .046); if (!f) k.black(0x1a1816).cb(p[0], p[1] - .065, p[2], .036, .08, .036, 0); } }
  const [x, y, z] = [-4.6, 7.55, 13.4]; orange(k.b); k.turn(list(9, i => { const a = -PI / 2 + i / 8 * PI; return [.82 * cos(a) * (1 - .18 * sin(a)), .78 * sin(a)]; }), 16, [x, y, z]); if (f) return; k.rope(0xc8b078, .016); for (let i = 0; i < 9; i++) for (const w of [.1, -.1]) { const a = i / 9 * TAU; k.tube(list(9, j => { const g = -1.5 + j / 8 * 3.0, r = .85 * cos(g) * (1 - .18 * sin(g)) + .012, h = a + (j - 4) * w; return [x + cos(h) * r, y + .81 * sin(g), z + sin(h) * r]; }), .014, 4, { shut: false }); }
  const A = [HAMMOCK[0], 6.05, HAMMOCK[1] - 1.9], B = [HAMMOCK[0], 6.05, HAMMOCK[1] + 1.9], sag = t => 6.05 - 1.0 * (1 - (2 * t - 1) ** 2) ** .8; k.s(0xd8a04a, .9, 0, M.canvas); k.surf(6, 12, (u, v) => { const t = .16 + v * .68, w = .52 * sin(PI * (.12 + .76 * v)), e = 2 * u - 1; return [A[0] + e * w, sag(t) + .20 * e * e, lerp(A[2], B[2], t)]; }, (u, v, p) => [p[0], p[2]], {}); k.rope(0xe0d4b0, .008); for (const [q, t] of [[A, .16], [B, .84]]) for (let i = -2; i < 3; i++) k.tube([q, [A[0] + i * .1, sag(t) + .012 * i * i, lerp(A[2], B[2], t)]], .007, 3);
}
// steps of boards up to the hatches and to the chute: [x, z, top, half as wide, half as deep]; and the tarpaulin beside the mast, laced so tightly that it throws
export const CRATES = [[0, 5.5, 4.54, .9, .38], [0, 4.76, 4.22, .9, .37], [0, -.5, 4.54, .9, .38], [0, .24, 4.22, .9, .37], [0, -13.9, 4.54, .9, .38], [0, -14.64, 4.22, .9, .37], [2.1, 31.5, 6.6, .28, .7], [2.66, 31.5, 6.99, .28, .7], [3.22, 31.5, 7.39, .28, .7], [3.98, 31.5, 7.78, .48, .75]], TARP = [3.05, 5.0, 4.42];
function steps(k) {
  for (const [x, z, y, w, d] of CRATES) { const side = z > 27, y0 = side ? FORE : DECK; if (k.far) { k.scan('planks', WOOD, { wear: .8 }).box(x - w, y0, z - d, x + w, y, z + d, 0); continue; } k.scan('planks', 0x7a5a3c, { wear: .8, run: 'up' }).box(x - w + .03, y0, z - d + .03, x + w - .03, y - .04, z + d - .03, .01, 't'); for (let i = 0; i < 3; i++) { k.scan('planks', blend(WOOD, 0xb09a78, i / 3), { wear: .8, seed: i }); const a = i / 3, c = a + .32; side ? k.box(x - w + 2 * w * a, y - .045, z - d, x - w + 2 * w * c, y, z + d, .008) : k.box(x - w, y - .045, z - d + 2 * d * a, x + w, y, z - d + 2 * d * c, .008); } }
  const [x, z, y] = TARP, w = 1.05, d = .85; k.iron(0x4a4038, .6); for (const a of [1, -1]) for (const c of [1, -1]) k.cyl([x + a * w, DECK, z + c * d], [x + a * w, y + .05, z + c * d], .045, .045, 8, 2); for (const a of [1, -1]) { k.cyl([x + a * w, y, z - d], [x + a * w, y, z + d], .032, .032, 8, 0); k.cyl([x - w, y, z + a * d], [x + w, y, z + a * d], .032, .032, 8, 0); }
  k.s(0x2f6f86, .8, 0, M.canvas); k.surf(8, 8, (u, v) => { const a = u * 2 - 1, c = v * 2 - 1; return [x + a * (w - .13), y - .02 - .07 * (1 - a * a) * (1 - c * c), z + c * (d - .13)]; }, (u, v, p) => [p[0], p[2]], { flip: true }); if (k.far) return;
  k.rope(0xe0d4b0, .008); for (let i = 0; i < 9; i++) for (const a of [1, -1]) { const u = (i / 8 * 2 - 1); k.tube([[x + u * (w - .14), y - .02, z + a * (d - .13)], [x + (u + .06) * (w - .05), y, z + a * d]], .008, 3); k.tube([[x + a * (w - .13), y - .02, z + u * (d - .14)], [x + a * w, y, z + (u + .06) * (d - .05)]], .008, 3); }
}
// what is in the kitchen and in the captain's cabin. Warm lamps hang there
function inside(k, l) {
  const y = DECK, R = rng(31); k.scan('planks', 0x9a7a54, { wear: .7, room: 1 }).quad([-4.5, y + .02, -25], [-4.5, y + .02, -19], [4.5, y + .02, -19], [4.5, y + .02, -25]); pen(k.b, 'plaster', 0xd8c090, { room: 1 }); k.quad([-4.5, y, -25], [4.5, y, -25], [4.5, y + 2.6, -25], [-4.5, y + 2.6, -25]); k.quad([-4.5, y + 2.5, -19], [-4.5, y + 2.5, -25], [4.5, y + 2.5, -25], [4.5, y + 2.5, -19]);
  // the stove and the copper pot, a table of cut fruit
  k.scan('brickRed', 0xffffff, { wear: .6, room: 1 }).box(-3.6, y, -24.9, -.6, y + .82, -23.3, .02); k.iron(0x2a2624, .5).box(-3.7, y + .82, -24.95, -.5, y + .9, -23.2, .015); k.s(0xff7a20, .5, 0, M.lamp, 0, 1).quad([-2.5, y + .2, -23.29], [-1.7, y + .2, -23.29], [-1.7, y + .55, -23.29], [-2.5, y + .55, -23.29]);
  for (const [x, r] of [[-2.7, .52], [-1.35, .36]]) { k.s(0xc8703a, .22, .95, 52).turn([[r * .7, 0], [r * .95, .08], [r, .22], [r * .98, r * .95], [r * 1.05, r]], 22, [x, y + .9, -24.1]); k.s(0xd8701a, .15).turn([[r * .97, r * .82], [0, r * .84]], 18, [x, y + .9, -24.1]); k.s(0xc8703a, .25, .95, 52); for (const s of [1, -1]) k.ring([x + s * r * 1.05, y + .9 + r * .7, -24.1], [0, 0, 1], .09, .016, 10, 5); }
  k.wood(0x8a6a44, .5).tube([[-2.6, y + 1.2, -24.1], [-2.2, y + 2.05, -23.7]], .022, 6); k.scan('planks', 0xb89a6c, { wear: .5, room: 1 }).box(.4, y + .78, -22.9, 2.9, y + .84, -21.9, .015); for (const [a, c] of [[.5, -22.8], [2.8, -22.8], [.5, -22], [2.8, -22]]) k.cb(a, y, c, .07, .78, .07);
  for (let i = 0; i < 9; i++) { const a = R.range(.6, 2.7), c = R.range(-22.75, -22.05); k.s(0xe07a16, .42).turn([[0, -.045], [.034, -.032], [.046, 0]], 9, [a, y + .885, c]).s(0xf4b04a, .3).turn([[.046, 0], [.042, .001], [0, .002]], 9, [a, y + .885, c]); }
  // shelves of marmalade against the back wall: the light shines through the jars
  for (const h of [1.25, 1.62, 1.99]) { k.scan('planks', 0x8a6a48, { wear: .5, room: 1 }).box(.1, y + h - .03, -24.98, 4.3, y + h, -24.72, .008); for (let i = 0; i < 21; i++) { const x = .22 + i * .2 + R() * .03; k.s(blend(0xe88a1c, 0xb8481a, R()), .12, 0, M.lamp, 0, .16).turn([[.066, .0], [.07, .02], [.07, .15], [.055, .18]], 8, [x, y + h, -24.85]).s(i % 3 ? 0xf0e8d0 : 0xb8402a, .8).turn([[.066, .175], [.064, .205], [0, .21]], 8, [x, y + h, -24.85]); } }
  for (let i = 0; i < 12; i++) { const x = -4.1 + i * .44 + R() * .1, z = -19.05 + R() * .2; k.s(blend(0xe88a1c, 0xc8581a, R()), .12, 0, M.lamp, 0, .12).turn([[.060, 0], [.067, .008], [.07, .025], [.07, .145], [.062, .165], [.055, .18]], 18, [x, y + 1.0, z]).s(i & 1 ? 0xf0e8d0 : 0x3a6a8a, .8).turn([[.064, .172], [.067, .178], [.066, .203], [.058, .21], [0, .211]], 18, [x, y + 1.0, z]).s(0xf4ecd8, .8).turn([[.0712, .05], [.0712, .12]], 18, [x, y + 1.0, z]); }
  // lamps: a cord, a shade, a bulb
  for (const [x, h, z] of [[-2, 2.2, -21.8], [1.6, 2.2, -22.3], [-2.6, 2.1, -19], [.4, 2.1, -19]]) { k.black(0x1a1816).tube([[x, y + 2.5, z], [x, y + h, z]], .008, 3); k.s(0xb03a22, .4).turn([[.20, h - .16], [.10, h - .02], [.03, h]], 14, [x, y, z]); k.glow(0xffd898, 1).turn([[0, h - .24], [.055, h - .19], [.05, h - .12]], 9, [x, y, z]); }
  // the striped awning over the counter
  for (let i = 0; i < 14; i++) { const a = -4.6 + i * .66, c = a + .66; k.s(i & 1 ? 0xf0e6cc : 0xd8702a, .9, 0, M.canvas); const p = [[a, y + 2.42, -18.9], [c, y + 2.42, -18.9], [c, y + 2.05, -17.5], [a, y + 2.05, -17.5]]; k.quad(...p); k.quad([a, y + 2.05, -17.5], [c, y + 2.05, -17.5], [c - .08, y + 1.84, -17.48], [a + .08, y + 1.84, -17.48]); }
  k.iron(0x4a4440, .5); for (const x of [-4.5, 0, 4.5]) k.tube([[x, y + 2.3, -18.9], [x, y + 2.04, -17.52]], .018, 5);
  k.scan('planks', 0x7a4a2a, { wear: .5 }).box(-2.9, 6.72, -18.42, 2.9, 7.26, -18.36, .015); k.s(0xf4e4b0, .5); write(k.b, 'HOUR LATE MARMALADE', 0, 6.99, -18.345, .27);
  // the captain's cabin: a bunk with a quilt, a desk with a chart and a lamp, a clock that is an hour late, a tree in a teapot
  const c = 6.62; k.scan('planks', 0x9a7a54, { wear: .6, room: 1 }).quad([.2, c, -24.4], [.2, c, -20.1], [4.2, c, -20.1], [4.2, c, -24.4]); pen(k.b, 'plank', 0x8a6238, { room: 1 }); k.quad([.2, c, -20.1], [.2, c, -24.4], [.2, c + 2.4, -24.4], [.2, c + 2.4, -20.1]).quad([.2, c, -24.4], [4.2, c, -24.4], [4.2, c + 2.4, -24.4], [.2, c + 2.4, -24.4]).quad([.2, c + 2.4, -24.4], [4.2, c + 2.4, -24.4], [4.2, c + 2.4, -20.1], [.2, c + 2.4, -20.1]);
  k.box(.25, c, -24.35, 2.2, c + .42, -23.35, .02).box(.25, c + .42, -24.35, .32, c + .9, -23.35, .02); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) k.s([0xc8503a, 0xe0c890, 0x3f6a7a, 0xd88a3a][(i * 3 + j * 5) % 4], .95).box(.62 + i * .255, c + .42, -24.33 + j * .24, .62 + i * .255 + .25, c + .56 + .02 * sin(i + j), -24.33 + j * .24 + .235, .03); k.s(0xf0ead8, .9).box(.34, c + .43, -24.2, .62, c + .58, -23.5, .06);
  k.scan('planks', 0x6a4426, { wear: .4, room: 1 }).box(.25, c + .74, -22.6, 1.05, c + .79, -20.9, .012); for (const z of [-22.5, -21]) k.cb(.95, c, z, .06, .74, .06); k.s(0xe8dcb8, .8).box(.32, c + .792, -22.2, .92, c + .796, -21.3, 0); k.s(0xb0502a, .7); for (const [a, z] of [[.42, -22.0], [.52, -21.9], [.6, -21.75], [.62, -21.6], [.74, -21.5]]) k.box(a, c + .797, z, a + .03, c + .799, z + .06, 0);
  k.steel(0xb8904a, .3).turn([[.09, 0], [.08, .02], [.012, .05], [.012, .34]], 12, [.4, c + .79, -21.0]).s(0x2f6a4a, .3).turn([[.14, .28], [.13, .36], [.05, .42]], 14, [.4, c + .79, -21.0]).glow(0xffd898, 1).turn([[0, .24], [.05, .28], [.04, .34]], 8, [.4, c + .79, -21.0]);
  k.steel(0xb8904a, .3).ring([.23, c + 1.75, -22.0], [1, 0, 0], .20, .028, 20, 6).s(0xf4eedc, .4).turn([[.19, .0], [0, .001]], 20, [.23, c + 1.75, -22.0], [1, 0, 0]).black(0x141210); for (const [a, L] of [[.6, .11], [-2.1, .15]]) k.bar([.245, c + 1.75, -22.0], [.245, c + 1.75 + cos(a) * L, -22.0 + sin(a) * L], .014, .008); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; k.cb(.24, c + 1.745 + cos(a) * .16, -22.0 + sin(a) * .16, .006, .012, .012, 0); }
  k.s(0xe8e0cc, .25).turn([[.07, 0], [.12, .05], [.13, .12], [.08, .19], [.085, .2]], 14, [3.8, c + .42, -20.7]).turn([[.02, 0], [.025, .16]], 6, [3.92, c + .5, -20.7], [.7, .7, 0]); k.scan('planks', 0x6a4426, { room: 1 }).box(3.5, c, -21, 4.1, c + .42, -20.4, .015); k.wood(0x5a4028, .8).tube([[3.8, c + .6, -20.7], [3.82, c + .95, -20.68]], .014, 5); leaves(k.b, 3.82, c + 1.12, -20.68, .34, .34, .34, 16, .13, R, [170, 210, 120]); k.s(0xe07a16, .42); for (let i = 0; i < 4; i++) ball(k.b, 3.82 + R.range(-.14, .14), c + 1.05 + R() * .2, -20.68 + R.range(-.14, .14), .034, 7, 4);
}

// ---- the room behind the hole. The sea has carried a beach into it, and somebody a deck chair
export const COVE = [0, .32, 24.4], sandy = (x, z) => .24 + .22 * chance(x * .8, z * .8, 4) + .34 * soft(-1, -4.6, x) - .22 * soft(3.2, 5.6, x);
function cave(k) {
  if (k.far) return; const z0 = 20.2, z1 = 27.9, W = (z, y) => S.at(at(z, max(.1, y)), max(.1, y))[0] - .3, side = (s, a, b, y0, y1, n) => k.surf(n, 2, (u, v) => { const z = lerp(a, b, u), y = lerp(y0, y1, v); return [s * W(z, y), y, z]; }, undefined, { flip: s < 0 });
  k.scan('rust', 0x9a5a38, { wear: .5, room: 2 }); side(-1, z0, z1, -.4, 3.8, 7); side(1, z0, 22.3, -.4, 3.8, 3); side(1, 26.9, z1, -.4, 3.8, 2); side(1, 22.3, 26.9, 2.72, 3.8, 5);
  for (const [z, q] of [[z0, 1], [z1, -1]]) k.quad([W(z, 1), -.4, z], [-W(z, 1), -.4, z], [-W(z, 1), 3.8, z], [W(z, 1), 3.8, z], undefined, [0, 0, q]); k.quad([-5.8, 3.72, z0], [5.8, 3.72, z0], [5.2, 3.72, z1], [-5.2, 3.72, z1], undefined, [0, -1, 0]);
  for (let z = z0 + .7; z < z1; z += .92) { for (const s of [1, -1]) if (s < 0 || z < 22.3 || z > 26.9) k.tube(list(5, i => { const y = lerp(-.3, 3.6, i / 4); return [s * (W(z, y) - .07), y, z]; }), .055, 4); k.bar([-W(z, 3.5), 3.62, z], [W(z, 3.5), 3.62, z], .09, .18); }
  k.s(0xd2bd90, .95, 0, M.dune, 0, .62); k.surf(12, 10, (u, v) => { const z = lerp(z0, z1, v), w = W(z, .3) + .05, x = lerp(-w, w, u); return [x, sandy(x, z), z]; }, (u, v, p) => [p[0], p[2]], { flip: true });
  // a deck chair, a castle, shells and a starfish, a lamp on a hook
  const c = (x, z, h = 0) => [x, sandy(x, z) + h, z]; k.at(-2.6, sandy(-2.6, 23.4), 23.4, 1.25).wood(0x9a7044, .5); for (const s of [.28, -.28]) k.bar([s, 0, .55], [s, .92, -.42], .035, .05).bar([s, 0, -.35], [s, .62, .38], .035, .05); k.bar([-.3, .92, -.42], [.3, .92, -.42], .035).bar([-.3, .36, .55], [.3, .36, .55], .035); for (const s of [.28, -.28]) k.bar([s, .36, .55], [s, .30, .1], .03, .04);
  for (let i = 0; i < 6; i++) { k.s(i & 1 ? 0xefe4cc : 0xd8702a, .9, 0, M.canvas); const x0 = -.27 + i * .09, x1 = x0 + .09, P = curve([[0, .36, .55], [0, .20, .15], [0, .34, -.16], [0, .92, -.42]], 3); for (let e = 0; e < P.length - 1; e++) k.quad([x0, P[e][1], P[e][2]], [x1, P[e][1], P[e][2]], [x1, P[e + 1][1], P[e + 1][2]], [x0, P[e + 1][1], P[e + 1][2]]); } k.end();
  k.s(0xc8ae7c, .95, 0, M.dune, 0, .5); { const [x, y, z] = c(1.1, 25.3); k.turn([[.62, -.1], [.52, .16], [.46, .18], [0, .19]], 14, [x, y, z]); for (const [a, b, h] of [[0, 0, .52], [.34, .1, .40], [-.32, .14, .38], [.1, -.34, .36], [-.14, .36, .34]]) k.turn([[.12, .12], [.10, h - .06], [.125, h - .04], [.125, h], [.03, h + .02], [0, h + .16]], 9, [x + a, y, z + b]); }
  const R = rng(12); for (let i = 0; i < 22; i++) { const [x, y, z] = c(R.range(-3.6, 3.8), R.range(20.8, 27.4)); k.s(R.pick([0xf0e4d4, 0xe8b8a0, 0xd8a878, 0xf4f0e8]), .4); k.at(x, y + .01, z, R() * 6, R.range(-.3, .3)).turn([[.055, 0], [.05, .015], [.025, .03], [0, .034]], 7).end(); }
  for (const [x, z, q] of [[.1, 22.2, 0xd8582a], [2.7, 23.3, 0xc84a3a]]) { const o = c(x, z, .02); k.s(q, .7); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, u = [cos(a), 0, sin(a)], v = [-sin(a), 0, cos(a)]; k.tri(o.map((e, n) => e + v[n] * .035 + (n === 1 ? .03 : 0)), o.map((e, n) => e + u[n] * .15), o.map((e, n) => e - v[n] * .035 + (n === 1 ? .03 : 0)), [0, 1, 0]); } }
  k.black(0x1a1614).tube([[-.6, 3.6, 24.6], [-.6, 2.95, 24.6]], .012, 4); lantern(k.b, -.6, 2.7, 24.6, .24, 0xf09a3a, 1.0, 12, .9);
}
export { hull as shipHull, decks as shipDecks, garden as shipGarden, mast as shipMast, house as shipHouse, cave as shipCave };

// all of her, leaned over. far: without anything one could only see from close by
export const ship = far => b => {
  const k = new Yard(b, far), i0 = b.P.length / 3; k.fine = .8; k.cut = 1.1; hull(k); decks(k); garden(k); mast(k); house(k); lights(k); steps(k); cave(k);
  for (let i = i0; i < b.P.length / 3; i++) { const p = tilt(b.P[i * 3], b.P[i * 3 + 1], b.P[i * 3 + 2]), q = tilt(b.N[i * 4], b.N[i * 4 + 1], b.N[i * 4 + 2]); for (let e = 0; e < 3; e++) { b.P[i * 3 + e] = p[e]; b.N[i * 4 + e] = q[e]; } }
  return b;
};
