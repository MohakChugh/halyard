// What fills the streets of Hanlu Bay: goods that fit the name over the shop, shrines at the doors, kitchens under their bulbs on the squares, carts at the kerb, gardens and pigeons on the roofs, games on the lawns between the towers.
// Everything finds its place from what the town already is: the walls are read back from the meshes, and whatever stands somewhere is left alone.
import * as G from '../poly.js';
import { rng } from '../../core/util.js';
import { sin, cos, atan2, hypot, min, max, abs, floor, ceil, PI, TAU } from './hanlu_kit.js';
import './hanlu_shops.js';
import './hanlu_yard.js';
import { lawns } from './hanlu_lawns.js';
const Y = .16, N = 13, fr = x => x - floor(x), { fround } = Math;
// the same dice as in the shader (render/glsl.js): where the door of a shop is, and whether its shutter is down
export const hash12 = (x, y) => { let a = fr(fround(x * .1031)), b = fr(fround(y * .1031)), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fr((a + b) * c); };
// for each of the 32 names in SHOPS.hanlu (landstreet.js), in their order: what such a shop puts out
const GOODS = ['spTea', 'spNoodle', 'spHard', 'spPlants', 'spDry', 'spFish', 'spDry', 'spNoodle', 'spNoodle', 'spToys', 'spBox', 'spPlants', 'spCloth', 'spPlants', 'spBook', 'spFlower', 'spFlower', 'lionHead', 'spNoodle', 'spHard', 'spBarber', 'spCages', 'spUmb', 'spToys', 'spFruit', 'spNoodle', 'spCloth', 'spTea', 'spCaps', 'spPlants', 'spFruit', 'spFish'];
const LIT = { spFruit: .55, spFish: .5, spTea: .5, spFlower: .5, spDry: .55 }, DEEP = { spNoodle: 1.45, spBarber: .74, spCaps: .5, lionHead: .5 }, OTHER = ['spFruit', 'spBox', 'spCages', 'spPlants', 'spFruit', 'spFlower'];

// what is there already: low, high: places taken on the ground and up on the roofs, in cells of four metres; roof(x, z): how high the houses stand there; each(walls, f): goes along the walls, which hanlu.js has read before their points were given to the graphics chip
export function survey(st, c) {
  const { C, plan } = c, keep = st.keep ?? [], kept = (x, z) => keep.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < (q[2] + .6) ** 2); // (hypot is ten times slower, and this is asked very often)
  const key = (i, j) => i * 8192 + j, books = () => { const m = new Map(); return { hold(x, z, r) { const q = key(floor(x / 4), floor(z / 4)), l = m.get(q); l ? l.push(x, z, r) : m.set(q, [x, z, r]); }, clash(x, z, r) { const i = floor(x / 4), j = floor(z / 4); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) { const l = m.get(key(a, b)); if (l) for (let n = 0; n < l.length; n += 3) if ((l[n] - x) ** 2 + (l[n + 1] - z) ** 2 < (l[n + 2] + r) ** 2) return true; } return false; } }; }, low = books(), high = books();
  const SIZE = { cafe: 1.5, kiosk: 1.9, shelter: 2.2, stall: 1.7, crates: 1.4, bench: 1.1, rack: 1.1, fountain: 5, clothesline: 2.2, stair: 2.7, hvacBig: 3, tankR: 1.7, roofDeck: 3, coop: 2, parasol: 1.4, crane: 5, skylight: 1.6, duct: 2, helipad: 9, billboard: 4, playset: 3.4 };
  for (const [t, a] of [...st.lists, ...C.props]) if (!/^(car_|balcony|awning|blade|fence|hoop)/.test(t)) for (let i = 0; i < a.length; i += 9) (a[i + 1] < 1 || !plan.district(a[i], a[i + 2]) ? low : high).hold(a[i], a[i + 2], (SIZE[t] ?? .6) * max(1, a[i + 4] * .8)); for (const t of st.trees) low.hold(t[0], t[2], .7);
  // how high the houses are at a place; m: with a rim of so many metres
  const CELL = 16, tops = new Map(); for (const p of C.prisms) { if (p.soft) continue; const [a, b, d, e] = p.bb; for (let i = floor(a / CELL); i <= floor(d / CELL); i++) for (let j = floor(b / CELL); j <= floor(e / CELL); j++) { const q = key(i, j), l = tops.get(q); l ? l.push(p) : tops.set(q, [p]); } }
  const roof = (x, z, m = 0) => { let h = 0; for (const p of tops.get(key(floor(x / CELL), floor(z / CELL))) ?? []) { const y = p.slope ? p.roof : p.y1; if (y > h && G.inside(p.poly, x, z, m)) h = y; } return h; };
  const each = (l, f) => { for (let i = 0; i < l.length; i += N) { const x0 = l[i], z0 = l[i + 1], L = hypot(l[i + 2] - x0, l[i + 3] - z0), tx = (l[i + 2] - x0) / L, tz = (l[i + 3] - z0) / L, nx = l[i + 6], nz = l[i + 7]; f({ L, y0: l[i + 4], y1: l[i + 5], nx, nz, n: l[i + 8], bw: l[i + 9], r: C.recs[l[i + 12]], yaw: atan2(nx, nz), D: plan.district((x0 + l[i + 2]) / 2, (z0 + l[i + 3]) / 2), at: (t, o = 0) => [x0 + tx * t + nx * o, z0 + tz * t + nz * o] }); } };
  return { low, high, roof, each, walls: c.walls, kept };
}

export function town(k, st, c, { low, high, roof, each, walls, kept }) {
  const { C, plan } = c, R = rng(71523), wide = {}; for (const b of plan.blocks) wide[b.D] ??= b.sw;
  const put = (t, x, y, z, yaw, o) => k.put(t, x, y, z, yaw, { v: R(), ...o }), solid = (x, z, hz, hx, h, yaw, y = Y) => st.solids.push([x, z, hz, hx, h, yaw, 'furn', y]), who = (x, y, z, yaw, clip) => st.spots.push([x, y, z, yaw, clip, /^sit/.test(clip) ? 'sit' : 'stand']);
  // ---- shops: beside the door stands what they sell, at every third door a shrine
  each(walls.shop, w => {
    const roomy = wide[w.D] ?? 3, seed = w.r[3], n0 = w.r[31] + floor(seed * 40); if (w.y0 > 1 || !w.D) return;
    for (let b = 0; b < w.n; b++) {
      const dz = w.bw * (.2 + .5 * hash12(b, fround(seed * 7))), t0 = b * w.bw, right = dz < w.bw / 2, room = (right ? w.bw - dz : dz) - 1.0, t = t0 + (right ? dz + .68 + room / 2 : dz - .68 - room / 2), down = hash12(b, fround(seed * 91)) >= .88, q = R();
      if (q < .34) { const [x, z] = w.at(t0 + dz + (right ? -.86 : .86), .01), [u, v] = w.at(t0 + dz + (right ? -.86 : .86), .3); if (t0 + dz + (right ? -.86 : .86) > .35 && !low.clash(u, v, .3) && !kept(u, v)) { put('hmShrine', x, Y, z, w.yaw); low.hold(u, v, .3); } }
      if (down ? R() > .25 : R() > .8) continue;
      const g = down ? 'spBox' : R() < .14 ? R.pick(OTHER) : GOODS[(n0 + b * 7) % 32], d = DEEP[g] ?? .85, s = min(1, room / 2.3), [x, z] = w.at(t, .02), [u, v] = w.at(t, d / 2); if (room < 1.5 || kept(u, v) || low.clash(u, v, 1.05 * s) || roof(u, v, .1) > 1) continue; if (g === 'spNoodle' && roomy < 3.5 && s < 1) continue;
      const e = g === 'lionHead' ? .5 : 0, [X, Z] = e ? w.at(t - .3, e) : [x, z]; put(g, X, Y, Z, w.yaw, { sx: s, sy: 1, sz: 1 }); low.hold(u, v, 1.1 * s); solid(u, v, d / 2, 1.1 * s, .9, w.yaw); if (LIT[g] && R() < .3) { const [a, c2] = w.at(t, LIT[g]); st.lamps.push([a, 1.62, c2, .3, 7]); }
      const p = R(); if (p < .2) { const [a, c2] = w.at(t + R.range(-.5, .5), d + .75); if (!low.clash(a, c2, .4)) who(a, Y, c2, w.yaw + PI + R.range(-.3, .3), R.pick(['look', 'idle', 'point', 'phone'])); } else if (p < .34) { const [a, c2] = w.at(t0 + dz + (right ? .1 : -.1), .35); who(a, Y, c2, w.yaw + R.range(-.4, .4), R.pick(['folded', 'behind', 'idle', 'hip'])); }
      if (g === 'spNoodle' && p > .5) for (const [a, o, r] of [[.34, 1.32, PI], [-.36, .18, 0]]) { const [e1, e2] = w.at(t + (a > 0 ? -.4 : .36) * s, o); who(e1, Y + .05, e2, w.yaw + r, 'sit'); }
    }
  });
  // ---- front doors: every third bay has one. Shoes, letters, pots
  each(walls.home, w => { if (w.D) for (let b = 1; b < w.n; b += 3) for (const s of [-1, 1]) { const g = s < 0 ? R.pick(['hmShrine', 'hmShoes', 'hmShrine', 'hmMail']) : R.pick(['hmPots', 'hmMail', 'hmPots', 'hmShoes']), t = (b + .5) * w.bw + s * (g === 'hmShrine' ? .95 : 1.4), [x, z] = w.at(t, .02), [u, v] = w.at(t, .3); if (t < .7 || t > w.L - .7 || R() > .8 || kept(u, v) || low.clash(u, v, .7) || roof(u, v) > 1) continue; put(g, x, Y, z, w.yaw); low.hold(u, v, .7); if (g === 'hmPots') solid(u, v, .3, .7, .5, w.yaw); } });

  // ---- the squares: every third stall of the market is a kitchen, others sell fruit and fish; a table with stools before each kitchen
  { const l = st.lists.get('stall') ?? []; let m = 0; for (let i = 0; i < l.length; i += 9) {
    const q = R(), x = l[i], y = l[i + 1], z = l[i + 2], a = l[i + 3], g = q < .34 ? 'wokStall' : q < .52 ? 'spFruit' : q < .66 ? 'spFish' : q < .76 ? 'spDry' : q < .84 ? 'spFlower' : ''; if (!g) { if (m !== i) for (let e = 0; e < 9; e++) l[m + e] = l[i + e]; m += 9; continue; }
    const back = g === 'wokStall' ? 0 : -.42; put(g, x + sin(a) * back, y, z + cos(a) * back, a); if (g !== 'spDry') st.lamps.push([x + sin(a) * .9, y + 1.9, z + cos(a) * .9, g === 'wokStall' ? .5 : .34, g === 'wokStall' ? 11 : 8]); who(x - sin(a) * .95, y, z - cos(a) * .95, a, R.pick(['idle', 'look', 'behind']));
    if (g !== 'wokStall') continue; k.steam.push([x + cos(a) * -.7, y + 1.05, z - sin(a) * -.7, .2, .9], [x + cos(a) * .3, y + 1.5, z - sin(a) * .3, .2, .5]);
    for (const [s, d] of [[-.9, 2.9], [1.3, 3.2]]) { const u = x + sin(a) * d + cos(a) * s, v = z + cos(a) * d - sin(a) * s; if (low.clash(u, v, 1.15) || roof(u, v, 1) > 1 || kept(u, v)) continue; const e = R() * TAU; put('foldTable', u, y, v, e); low.hold(u, v, 1.25); solid(u, v, .62, .62, .74, e); for (let j = 0; j < 6; j++) if (R() < .5) { const h = j / 6 * TAU + .2; who(u + cos(h) * cos(e) * 1.05 + sin(h) * sin(e) * 1.05, y + .05, v - cos(h) * sin(e) * 1.05 + sin(h) * cos(e) * 1.05, atan2(-(cos(h) * cos(e) + sin(h) * sin(e)), -(-cos(h) * sin(e) + sin(h) * cos(e))), R.pick(['sit', 'sit', 'sitPhone'])); } }
  } l.length = m; }

  // ---- at the kerb: tricycles with their loads
  for (const b of plan.blocks) { if (!b.site || b.sw < 2.4 || b.kind === 'landmark') continue; for (let i = 0; i < b.poly.length; i++) { const e = G.edge(b.poly, i); if (e.f !== 1 || e.l < 22 || R() > (b.D === 'quays' ? .12 : .42)) continue; const t = R.range(6, e.l - 6), d = .72, x = e.a[0] + e.tx * t - e.nx * d, z = e.a[1] + e.tz * t - e.nz * d; if (kept(x, z) || low.clash(x, z, 1.3)) continue; const a = atan2(e.tx, e.tz) + (R() < .5 ? PI : 0); put('triCart' + R.int(0, 2), x, Y, z, a); low.hold(x, z, 1.3); solid(x, z, 1.15, .45, 1, a); } }

  // ---- the lawns between the towers: paths, a round place under a tree, a covered way, a court (hanlu_lawns.js); then, where there is room left, a pavilion, tables for games, a concrete elephant to slide from
  lawns(k, st, { plan, C, low, roof, kept, who, put, solid });
  for (const b of plan.blocks) {
    if (!b.green || !b.site) continue; const s = b.site, [x0, z0, x1, z1] = G.bbox(s), want = ['pavilion', 'gameTable', 'pingpong', 'elephant', 'gameTable', 'rockGarden', 'gameTable'], big = { pavilion: 4.4, gameTable: 1.9, pingpong: 2.6, elephant: 4, rockGarden: 2.6 }; let n = min(want.length, ceil(G.area(s) / 520));
    for (let q = 0; q < n; q++) for (let tries = 0; tries < 14; tries++) {
      const g = want[q], r = big[g], x = R.range(x0, x1), z = R.range(z0, z1), a = R() * TAU; if (!G.inside(s, x, z, -r - .4) || low.clash(x, z, r) || roof(x, z, r) > .5 || kept(x, z)) continue; put(g, x, Y, z, a); low.hold(x, z, r);
      if (g === 'pavilion') { k.disc(x, z, 3.3, 0, Y + .32, 8); st.lamps.push([x, 2.7, z, .5, 10]); if (R() < .7) who(x + sin(a + 1) * 2.4, Y + .37, z + cos(a + 1) * 2.4, a + 1 + PI, 'sit'); } else if (g === 'gameTable') { solid(x, z, .5, .5, .78, a); for (let j = 0; j < 4; j++) if (R() < .5) { const h = a + j * PI / 2; who(x + sin(h) * .98, Y + .02, z + cos(h) * .98, h + PI, 'sit'); } if (R() < .4) who(x + sin(a + .8) * 1.5, Y, z + cos(a + .8) * 1.5, a + .8 + PI, 'behind'); }
      else if (g === 'pingpong') { solid(x, z, 1.37, .76, .76, a); for (const e of [-1, 1]) if (R() < .7) who(x + sin(a) * e * 2.1, Y, z + cos(a) * e * 2.1, a + (e > 0 ? PI : 0), 'idle'); } else if (g === 'elephant') { solid(x - sin(a) * .3, z - cos(a) * .3, 1.0, .8, 1.5, a); } else solid(x, z, .9, 1.4, .9, a); break;
    }
  }

  // ---- the roofs of the lower houses: vegetables in fish boxes, pigeons, a tea table with a view, a wood of aerials, a cat in the sun
  for (const b of C.b) {
    if (b.h < 9 || b.h > 74 || !b.p || R() > .46) continue; const [x0, z0, x1, z1] = G.bbox(b.p), n = (x1 - x0) * (z1 - z0) > 420 ? 3 : 2, turn = atan2(...(e => [e.nx, e.nz])(G.edge(b.p, 0)));
    for (let q = 0; q < n; q++) for (let tries = 0; tries < 6; tries++) {
      const o = R(), g = o < .28 ? 'boxbeds' : o < .42 ? 'loft' : o < .62 ? 'roofTea' : o < .84 ? 'aerials' : 'washRoof', r = g === 'aerials' ? 1.1 : 2.1, x = R.range(x0, x1), z = R.range(z0, z1); if (!G.inside(b.p, x, z, -r - .5) || high.clash(x, z, r)) continue; const y = roof(x, z); if (y < 6 || abs(roof(x + r, z) - y) + abs(roof(x - r, z) - y) + abs(roof(x, z + r) - y) + abs(roof(x, z - r) - y) > .05) continue;
      const a = turn + R.int(0, 3) * PI / 2; put(g, x, y, z, a); high.hold(x, z, r); if (g === 'loft') k.box(x, z, 3, 1.6, a, y, y + 2.3); if (R() < .3) put(R() < .5 ? 'catSit' : 'catSleep', x + sin(a + 1) * (r + .3), y, z + cos(a + 1) * (r + .3), R() * TAU, { tint: R.pick([0x2a2622, 0xb8763a, 0xe4ddd0, 0x7a746c]) });
      if (g === 'roofTea' && R() < .5) who(x + sin(a + PI / 2) * .85, y + .02, z + cos(a + PI / 2) * .85, a - PI / 2, R.pick(['sit', 'sitBack', 'sitPhone'])); if (g === 'boxbeds' && R() < .2) who(x + sin(a) * 1.5, y, z + cos(a) * 1.5, a + PI, 'hip'); break;
    }
  }
}
