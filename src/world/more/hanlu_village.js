// The villages of Hanlu Bay as places where somebody lives: lanes of worn slabs from every door to the road, fences, doorsteps, vegetables, washing, hens, nets and boats on the beach, a big tree with a stone ring, strings of lanterns over the road.
// The houses themselves are those of lands/country.js; their walls are read back from the meshes.
import { rng, lerp } from '../../core/util.js';
import { sin, cos, atan2, hypot, min, max, abs, sqrt, floor, round, PI, TAU } from './hanlu_kit.js';
import { HUTS } from './hanlu_house.js';
import './hanlu_shops.js';
import './hanlu_yard.js';
const HOMES = [{ x: 3190, z: 4940, sea: 1 }, { x: -3341, z: -3598 }, { x: -5207, z: -2949 }, { x: 1293, z: 3412, sea: 1 }], COAT = [0x2a2622, 0xb8763a, 0xe4ddd0, 0x7a746c, 0x8a5a34];
// what one bumps into, half as deep and half as wide as here, so high
const HARD = { yFence0: [.07, 1.2, 1], yFence1: [.07, 1.2, 1], yJars: [.55, .8, .6], yWood: [.45, 1.1, 1.5], yFish: [.3, 1.6, 1.8], yNet: [.2, 1.9, 1.5], yWell: [.7, .7, .8], yBoat: [.8, 2.2, 1.0], yTraps: [.4, 1.2, .85], yCart: [1.0, .6, .95], yBench: [.17, .8, .45], hmPots: [.3, .7, .5], boxbeds: [.9, 1.9, .3], pavilion: 0, gameTable: [.5, .5, .78] };

export function villages(k, st, c, { low, roof, each, walls, kept }) {
  const R = rng(60411), { land, ways } = c, mixed = a => a.map(v => [R(), v]).sort((p, q) => p[0] - q[0]).map(v => v[1]), h = (x, z) => land.h(x, z), dry = (x, z) => land.water(x, z) < -90;
  const free = (x, z, r) => dry(x, z) && !low.clash(x, z, r) && roof(x, z, r) < h(x, z) + .6 && !ways.at(x, z, 1e9, r + .3) && !kept(x, z), bent = (x, z, r) => max(h(x + r, z), h(x - r, z), h(x, z + r), h(x, z - r)) - min(h(x + r, z), h(x - r, z), h(x, z + r), h(x, z - r));
  const who = (x, y, z, yaw, clip) => st.spots.push([x, y, z, yaw, clip, /^sit/.test(clip) ? 'sit' : 'stand']), put = (t, x, z, yaw, r, o = {}) => { const y = o.y ?? h(x, z) - (o.in ?? .02), q = HARD[t]; k.put(t, x, y, z, yaw, { v: R(), ...o }); if (r) low.hold(x, z, r); if (q) st.solids.push([x, z, q[0], q[1], q[2], yaw, 'furn', y]); return 1; };
  // puts a thing where there is room for it and the ground is level enough
  const set = (t, x, z, yaw, r, o) => free(x, z, r) && bent(x, z, r) < (o?.flat ?? .7) ? put(t, x, z, yaw, r, o) : 0;
  for (const v of HOMES) {
    let road = null; for (const l of ways.list) if (l.kind === 'road') { const q = ways.near(l, v.x, v.z); if (!road || q.d < road.d) road = { l, ...q }; }
    const doors = []; each(walls.home, w => { const [mx, mz] = w.at(w.L / 2); if (hypot(mx - v.x, mz - v.z) > 175 || w.D) return; const t = w.n > 1 ? w.bw * 1.5 : w.L / 2, [x, z] = w.at(t, .8); doors.push({ w, t, x, z, y: w.y0 }); });
    lanes(k, v, road, doors, { h, dry, roof, ways, low });
    for (const { w, t } of doors) yard(w, t, v);
    k.fallow(v.x, v.z, v.sea ? 95 : 72); heart(v, road); if (road) street(v, road); if (v.sea) beach(v); else fields(v, road);
  }
  // round one house. w: its front wall, t: where along it the door is
  function yard(w, t, v) {
    const y = w.y0, at = w.at, a = w.yaw, L = w.L, wall = (n, u, r, o = {}) => { const [x, z] = at(u, .02), [p, q] = at(u, .35); if (u < r - .1 || u > L - r + .1 || abs(u - t) < r + .55 || low.clash(p, q, r * .8) || abs(h(p, q) - y) > .45) return 0; put(n, x, z, a, 0, { y: min(y, h(p, q)) - .01, ...o }); low.hold(p, q, r); return [x, z]; };
    for (const s of [-1, 1]) { const [x, z] = at(t + s * .98, .015); if (s < 0 || L > 6) { put('yDoorLamp', x, z, a, 0, { y: y + 2.45 }); if (s < 0) st.lamps.push([x + sin(a) * .5, y + 2.2, z + cos(a) * .5, .34, 8]); } }
    if (R() < .7) wall('hmShoes', t + (R() < .5 ? 1 : -1) * 1.35, .6); { const s = R() < .5 ? 1 : -1, b = wall('yBench', t + s * 2.3, .9) || wall('yBench', t - s * 2.3, .9); if (b && R() < .55) who(b[0] + sin(a) * .3 + cos(a) * .15, h(...b), b[1] + cos(a) * .3 - sin(a) * .15, a, R.pick(['sit', 'sitPhone', 'sit'])); } wall('hmPots', t + (R() < .5 ? 2.2 : -2.2), .75); wall('hmPots', R() < .5 ? 1 : L - 1, .75); if (R() < .6) wall('yJars', R() < .5 ? 1.1 : L - 1.1, .85);
    // how deep the front yard is, up to a road, a house or a slope; how far back the house goes
    let D = 1.5; for (; D < 9; D += .5) { const [x, z] = at(L / 2, D); if (ways.at(x, z, 1e9, .7) || roof(x, z, .3) > h(x, z) + .6 || !dry(x, z)) break; } let B = -5; for (; B > -15; B -= .5) { const [x, z] = at(L / 2, B); if (roof(x, z, .2) < h(x, z) + .6) break; }
    // the fence along the front, with a gap before the door
    const F = min(D - .55, 4.6); if (F > 1.7 && R() < .8) { const kind = R() < .5 ? 0 : 1; for (let u = -1.2; u < L + 1.3; u += 2.4) { const m = u + 1.2, [x, z] = at(m, F); if (abs(m - t) < 2.1 || !free(x, z, .4)) continue; const [p, q] = at(u, F), [e, f] = at(u + 2.4, F); if (abs(h(p, q) - h(e, f)) > .7) continue; put('yFence' + (R() < .7 ? kind : 1 - kind), x, z, a, 0, { in: .06 }); low.hold(x, z, .5); low.hold(p, q, .3); }
      for (const s of [-1, 1]) for (let o = F - 1.25; o > .6; o -= 2.4) { const [x, z] = at(s < 0 ? -1.2 : L + 1.2, o); if (free(x, z, .4)) { put('yFence0', x, z, a + PI / 2, 0, { in: .06 }); low.hold(x, z, .5); } } }
    // in the front yard, at the sides, behind the house
    if (F > 3) for (const g of mixed(['yHens', 'yGourds', 'washRoof', 'yCart', 'gameTable', 'boxbeds']).slice(0, 2)) for (let i = 0; i < 5; i++) { const [x, z] = at(R.range(.5, L - .5), R.range(1.7, F - .8)); if (set(g, x, z, a + (g === 'yHens' ? R() * TAU : R.range(-.12, .12)), { yHens: 1.2, yGourds: 1.7, washRoof: 1.9, yCart: 1.3, gameTable: 1.3, boxbeds: 1.8 }[g])) { if (g === 'gameTable') for (let j = 0; j < 4; j++) if (R() < .5) { const e = a + j * PI / 2; who(x + sin(e) * .98, h(x, z) + .02, z + cos(e) * .98, e + PI, 'sit'); } break; } }
    for (const s of [-1, 1]) { const g = R() < .6 ? 'yWood' : 'yJars', o = R.range(-4.5, -2), [x, z] = at(s < 0 ? -.62 : L + .62, o); if (R() < .75 && !low.clash(x, z, .9) && !ways.at(x, z, 1e9, .8) && dry(x, z) && roof(x, z) < h(x, z) + .5 && bent(x, z, .8) < .7) put(g, x, z, a + s * PI / 2, .95); if (R() < .6) { const [p, q] = at(s < 0 ? -2.4 : L + 2.4, R.range(-5, -1)); set(R.pick(['washRoof', 'yHens', 'yGourds', 'yCart']), p, q, a + PI / 2 * R.int(0, 1), 1.7); } }
    for (let i = 0; i < 3; i++) { const [x, z] = at(L / 2 + (i - 1) * 4.9, B - 2.1 - R() * .6); if (set('yVeg' + R.int(0, 2), x, z, a, 2.1, { in: .03, flat: .8 }) && R() < .22) { const [p, q] = at(L / 2 + (i - 1) * 4.9 + .6, B - 3.7); if (free(p, q, .3)) who(p, h(p, q), q, a + R.range(-.5, .5), R.pick(['hip', 'look', 'behind'])); } }
    { const [x, z] = at(t + R.range(-.5, .5), 1.9); if (R() < .4 && free(x, z, .4)) who(x, h(x, z), z, a + R.range(-.7, .7), R.pick(['folded', 'look', 'hip', 'wave', 'idle'])); } if (R() < .35) { const [x, z] = at(R.range(.6, L - .6), R.range(1.1, 2)); if (free(x, z, .5)) put(R() < .5 ? 'yDog' : R() < .5 ? 'catSit' : 'catSleep', x, z, R() * TAU, .5, { tint: R.pick(COAT) }); }
    for (let i = 0; i < 12; i++) { const s = R() < .5 ? 0 : L, [x, z] = R() < .5 ? at(R() * L, .25 + R() * .3) : at(s ? L + .3 : -.3, -R() * 6); if (abs(h(x, z) - y) < .5 && !low.clash(x, z, .2)) k.put(R() < .8 ? 'tuft' + R.int(0, 1) : 'bloom', x, h(x, z) - .04, z, R() * TAU, { s: .6 + R() * .5, tint: R() < .8 ? 0xd0dc98 : R.pick([0xf4f0e4, 0xf0c84a, 0xe89ab0]) }); }
  }
  // lanterns from pole to pole over the road, a cart at its edge, grain on mats beside it
  function street(v, { l, s }) {
    for (let i = -3; i <= 3; i++) { const p = ways.pos(l, s + i * 21 + 6, 0, {}); if (p.k || abs(i * 21 + 6) > 90) continue; const e = [1, -1].map(q => [p.x + p.nx * 6.3 * q, p.z + p.nz * 6.3 * q]); if (e.some(([x, z]) => low.clash(x, z, .25) || roof(x, z, .2) > h(x, z) + .6 || !dry(x, z)) || abs(h(...e[0]) - h(...e[1])) > 1.6) continue; k.put('yString', p.x, (h(...e[0]) + h(...e[1])) / 2, p.z, atan2(p.nz, -p.nx) + PI, { v: R() }); for (const [x, z] of e) { low.hold(x, z, .3); st.solids.push([x, z, .09, .09, 5.5, 0, 'furn', h(x, z)]); } st.lamps.push([p.x, p.y + 4.2, p.z, .8, 16]); }
    for (let i = 0; i < 14; i++) { const p = ways.pos(l, s + R.range(-110, 110), 0, {}), q = R() < .5 ? 1 : -1, o = l.h + 2.5 + R(), x = p.x + p.nx * o * q, z = p.z + p.nz * o * q, a = atan2(p.nx * q, p.nz * q); if (p.k) continue; if (i < 4 && !v.sea) set('yGrain', x, z, a, 2.2, { in: .01, flat: .45 }); else if (i < 8) set('yCart', x, z, a + PI / 2, 1.3); else if (i < 10) set('triCart' + R.int(0, 2), x, z, a + PI / 2, 1.2); else set('yHens', x, z, a, 1.2); }
  }
  // the middle: a big tree in a ring of stone, the old players at their table, lamps
  function heart(v) {
    for (let i = 0; i < 160; i++) { const a = R() * TAU, r = 6 + i * .22, x = v.x + cos(a) * r, z = v.z + sin(a) * r; if (!free(x, z, 3) || bent(x, z, 2) > .8) continue; const y = h(x, z); put('yRing', x, z, 0, 2.3, { in: .02 }); k.pave(x, z, 7.2); k.disc(x, z, 1.95, y - .5, y + .44, 12); k.tree(x, y + .3, z, 'umbrella', 1.25); k.bare(x, z, 5); for (let j = 0; j < 5; j++) if (R() < .6) { const e = j * 1.26 + R() * .5; who(x + sin(e) * 1.75, y, z + cos(e) * 1.75, e, R.pick(['sit', 'sitPhone', 'sitBack'])); } st.lamps.push([x + 1, y + 3.2, z + 1, .7, 14]);
      for (let j = 0, n = 0; j < 40 && n < 2; j++) { const e = R() * TAU, u = x + cos(e) * 4.4, w = z + sin(e) * 4.4; const turn = R() * TAU; if (set('gameTable', u, w, turn, 1.4)) { n++; for (let q = 0; q < 4; q++) if (R() < .75) { const f = turn + q * PI / 2; who(u + sin(f) * .98, h(u, w) + .02, w + cos(f) * .98, f + PI, 'sit'); } } } for (let j = 0, n = 0; j < 30 && n < 3; j++) { const e = R() * TAU, u = x + cos(e) * (5 + R() * 6), w = z + sin(e) * (5 + R() * 6); if (free(u, w, .5)) { put('duoLamp', u, w, e, .5); st.lamps.push([u, h(u, w) + 2.8, w, .5, 13]); n++; } } break; }
  }
  // where a fishing village meets the water: nets over rails, fish drying, boats that are being painted, crab pots
  function beach(v) {
    const l = c.lists.get('netrack') ?? []; for (let i = 0; i < l.length; i += 9) { const x0 = l[i], z0 = l[i + 2], a = l[i + 3]; if (hypot(x0 - v.x, z0 - v.z) > 190) continue; const t = [cos(a), -sin(a)], n = [sin(a), cos(a)];
      for (const [g, r] of mixed([['yNet', 1.9], ['yFish', 1.7], ['yBoat', 2.3], ['yTraps', 1.4], ['yFish', 1.7], ['yBoat', 2.3]]).slice(0, 5)) for (let j = 0; j < 12; j++) { const u = R.range(-10, 10), w = R.range(-7, 2.5), x = x0 + t[0] * u + n[0] * w, z = z0 + t[1] * u + n[1] * w; if (h(x, z) < -1.25 || !set(g, x, z, a + (g === 'yBoat' ? PI / 2 + R.range(-.4, .4) : R.range(-.2, .2)), r)) continue; if (R() < .5) { const s = R() < .5 ? 1 : -1, p = x + n[0] * 1.3 * s, q = z + n[1] * 1.3 * s; if (dry(p, q)) who(p, h(p, q), q, a + (s > 0 ? PI : 0), R.pick(['look', 'hip', 'idle', 'folded'])); } break; }
      for (let j = 0; j < 3; j++) { const u = R.range(-9, 9), w = R.range(-6, 1), x = x0 + t[0] * u + n[0] * w, z = z0 + t[1] * u + n[1] * w; if (free(x, z, .8) && h(x, z) > -1.3) put(j ? 'crateFruit' : 'yDucks', x, z, R() * TAU, .8); } }
  }
  // behind the last houses of a farming village: more beds, scarecrows, ducks
  function fields(v) { for (let i = 0; i < 90; i++) { const a = R() * TAU, r = R.range(40, 125), x = v.x + cos(a) * r, z = v.z + sin(a) * r; if (i % 3) { const e = round(a * 2) / 2; if (set('yVeg' + R.int(0, 2), x, z, e, 2.3, { in: .03 })) { const u = x + sin(e) * 3.1, w = z + cos(e) * 3.1; set('yVeg' + R.int(0, 2), u, w, e, 1.4, { in: .03 }); if (R() < .45) { const p = x - cos(e) * 2.7, q = z + sin(e) * 2.7; if (free(p, q, .3)) put('yScare', p, q, a + PI, .4); } } } else if (i % 6) set('yScare', x, z, a + PI, .5); else set('yDucks', x, z, a, 1); } }
}

// worn slabs from every door to the road, each on the shortest way round the houses; where a lane lies already, the next one joins it
function lanes(k, v, road, doors, { h, dry, roof, ways, low }) {
  const S = 1.5, N = 240, x0 = v.x - N * S / 2, z0 = v.z - N * S / 2, cell = (x, z) => { const i = floor((x - x0) / S), j = floor((z - z0) / S); return i < 1 || j < 1 || i > N - 2 || j > N - 2 ? -1 : j * N + i; }, mid = q => [x0 + (q % N + .5) * S, z0 + (floor(q / N) + .5) * S], shut = new Int8Array(N * N).fill(-1), laid = new Uint8Array(N * N);
  const wall = q => { if (shut[q] < 0) { const [x, z] = mid(q); shut[q] = !dry(x, z) || roof(x, z, .75) > h(x, z) + .5 || low.clash(x, z, .5) ? 1 : 0; } return shut[q]; }, done = q => { const [x, z] = mid(q); return laid[q] || ways.at(x, z, 1e9, .4); };
  for (const d of [...doors].sort((a, b) => hypot(a.x - v.x, a.z - v.z) - hypot(b.x - v.x, b.z - v.z))) {
    const [sx, sz] = d.w.at(d.t, 1.5), from = cell(sx, sz); if (from < 0) continue; shut[from] = 0;
    // the nearest first
    const best = new Map([[from, 0]]), back = new Map(), open = [[0, from]]; let end = -1;
    while (open.length && best.size < 9000) { let b = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[b][0]) b = i; const [g, q] = open[b]; open[b] = open[open.length - 1]; open.pop(); if (g > best.get(q)) continue; if (g > 0 && done(q)) { end = q; break; } const [ax, az] = mid(q); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const n = q + i + j * N; if (wall(n)) continue; const [bx, bz] = mid(n), c = g + hypot(i, j) + abs(h(bx, bz) - h(ax, az)) * 3; if (c < (best.get(n) ?? 1e9)) { best.set(n, c); back.set(n, q); open.push([c, n]); } } }
    if (end < 0) continue; const P = []; for (let q = end; q !== undefined; q = back.get(q)) { P.push(mid(q)); } P.reverse(); for (const [x, z] of P) laid[cell(x, z)] = 1; const Q = [d.w.at(d.t, .9), ...P.filter((_, i) => i % 3 === 0 && i > 0 && i < P.length - 1), P[P.length - 1]]; if (Q.length < 2 || hypot(Q[0][0] - Q[Q.length - 1][0], Q[0][1] - Q[Q.length - 1][1]) < 1) continue;
    const out = k.trail(Q, 1.25, { smoothly: 5, lift: .03, step: .58 }); for (const [x, , z] of out) low.hold(x, z, .62);
  }
}

// a hut in the hills as somebody's home: a lane from the door to `way`, a fence with a gap in it, beds behind the house, wood and jars at its sides, hens, washing, a bench. hold: what is taken already, [x, z, r]
export function homestead(k, R, n, x, z, a, way, hold) {
  const q = HUTS[n], s = sin(a), c = cos(a), at = (u, v) => [x + c * u + s * v, z - s * u + c * v], h = (x, z) => k.h(x, z), W = q.w / 2, B = q.d / 2, F = B + (q.porch ?? .5), door = q.holes.find(l => l[5] === 'door')[1], side = door > 0 ? -1 : 1;
  const bent = (x, z, r) => { const l = [h(x, z), h(x + r, z), h(x - r, z), h(x, z + r), h(x, z - r)]; return max(...l) - min(...l); }, free = (x, z, r) => hold.every(t => hypot(t[0] - x, t[1] - z) > t[2] + r);
  const set = (t, u, v, turn, r, o = {}) => { const [px, pz] = at(u, v); if (!free(px, pz, r) || bent(px, pz, r) > (o.flat ?? .9)) return null; const y = h(px, pz) - (o.in ?? .04), g = HARD[t]; k.put(t, px, y, pz, a + turn, o); hold.push([px, pz, r]); if (g) k.box(px, pz, g[1] * 2, g[0] * 2, a + turn, y - .4, y + g[2]); return [px, y, pz]; };
  const lane = k.trail([at(door, F + .35), at(door, F + 2.4), [lerp(at(door, F + 2.4)[0], way[0], .6), lerp(at(door, F + 2.4)[1], way[1], .6)], way], 1.15, { smoothly: 8, lift: .03, step: .58 }); hold.push([x, z, max(W, B) + .7]); for (const [px, , pz] of lane) hold.push([px, pz, .75]);
  // the fence: along the front and back along both sides, not where the lane goes through
  const V = F + 3.1, kind = R() < .5 ? 0 : 1; for (let u = -W - 2.4; u < W + 2.4; u += 2.4) set('yFence' + kind, u + 1.2, V, 0, .55, { in: .08, flat: 1.1 }); for (const e of [-1, 1]) for (let v = V - 1.2; v > -B - 5; v -= 2.4) if (R() < .86) set('yFence' + (R() < .8 ? kind : 1 - kind), e * (W + 2.5), v, PI / 2, .55, { in: .08, flat: 1.2 });
  // what stands against the house, what lies behind it, who is at home
  for (const [t, u, v, r, e] of [['yWood', -W - .62, -.2, -PI / 2, .2], ['yJars', W + .7, -.5, PI / 2, .2], ['hmPots', door + side * 1.5, F + .3, 0, .1], ['yBench', door + side * 3.0, F + .35, 0, .3], ['flowerTub', door - side * 1.15, F + .4, 0, .1]]) { const [px, pz] = at(u, v), g = HARD[t], y = h(px, pz) - .03; if (bent(px, pz, .5) > .7) continue; k.put(t, px, y, pz, a + r); if (g) k.box(px, pz, g[1] * 2, g[0] * 2, a + r, y - .3, y + g[2]); hold.push([px, pz, e + .4]); if (t === 'yBench' && R() < .6) { const [e0, e1] = at(u + .3, v + .3); k.who(e0, h(e0, e1), e1, a, R() < .3 ? 'sitPhone' : 'sit'); } }
  for (const v of [-B - 2.5, -B - 5.0]) for (const u of [-2.4, 2.4]) if (set('yVeg' + R.int(0, 2), u, v, 0, 1.5, { in: .03, flat: 1.0 }) && R() < .35) { const [px, pz] = at(u + .4, v - 1.3); k.who(px, h(px, pz), pz, a + R.range(-.4, .4), R.pick(['hip', 'look', 'behind'])); }
  for (const [t, r, m] of [['yHens', 1.1, 8], ['washRoof', 1.8, 8], ['yGourds', 1.6, 6], ['yCart', 1.2, 4]]) if (R() < .8) for (let i = 0; i < m; i++) if (set(t, R.range(-W - 1.6, W + 1.6), R.range(F + 1.2, V - .9), t === 'yHens' ? R() * TAU : R.range(-.2, .2), r) || set(t, (R() < .5 ? -1 : 1) * (W + R.range(3.6, 6.5)), R.range(-B - 2, F + 1), R() * TAU, r)) break;
  if (R() < .6) set(R() < .5 ? 'yDog' : R() < .5 ? 'catSit' : 'catSleep', door + side * R.range(1.2, 2), F + R.range(1.1, 1.8), R() * TAU, .4, { tint: R.pick(COAT) }); if (R() < .5) set('yScare', R.range(-1, 1), -B - 7, 0, .4);
}
// what grows by itself round (x, z) between r0 and r1 away: ferns, low bushes, tufts, flowers in the grass. no(x, z): where it does not
export function green(k, R, x, z, r0, r1, n, no = () => 0) {
  for (let i = 0; i < n; i++) { const a = R() * TAU, r = lerp(r0, r1, sqrt(R())), px = x + cos(a) * r, pz = z + sin(a) * r; if (no(px, pz) || k.land.water(px, pz) > -90) continue; const y = k.h(px, pz), q = R(); if (q < .30) k.shrub(px, y, pz, R() < .5 ? 'fern' : 'fern2', R.range(.4, .95)); else if (q < .38) k.shrub(px, y, pz, R() < .5 ? 'bush' : 'shrub', R.range(.4, .8)); else k.put(q < .88 ? 'tuft' + R.int(0, 1) : 'bloom', px, y - .05, pz, R() * TAU, { s: .7 + R() * .8, tint: q < .88 ? R.pick([0xd0dc98, 0xb8d088, 0xc8c888]) : R.pick([0xf4f0e4, 0xf0c84a, 0xe89ab0, 0xb89ae0]) }); }
}
