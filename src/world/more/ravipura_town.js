// What fills the streets of Ravipura: goods that fit the name over the shop, garlands and flowers of powder at the doors, sun sails and wires over the lanes, hand carts on the squares,
// washing, pigeon lofts and tents on the roofs, parasols and drying cloth on the river steps, and in front of every mud house out in the plains what a farm needs in its yard.
// Everything finds its place from what the town already is: the walls are read back from the meshes, and whatever stands somewhere is left alone.
import * as G from '../poly.js';
import { rng, lin, packRGB } from '../../core/util.js';
import { sin, cos, atan2, hypot } from '../../core/exact.js';
import { survey, hash12 } from './hanlu_town.js';
import { STEPS } from '../lands/landground.js';
import './ravipura_goods.js';
import './ravipura_wares.js';
import './ravipura_lanes.js';
import './ravipura_carts.js';
import './ravipura_beasts.js';
import './ravipura_farm.js';
const { PI, min, max, abs, floor, fround } = Math, TAU = PI * 2, Y = .16, WHITE = 16777215, hex = h => packRGB(lin(h));
// for each of the 32 names in SHOPS.ravipura (landstreet.js), in their order: what such a shop puts out, and which picture hangs over it
const GOODS = ['rvChai', 'rvSweets', 'rvBrass', 'rvPots', 'rvLampShop', 'rvCloth', 'rvCycles', 'rvPots', 'rvBooks', 'rvTailor', 'rvSpice', 'rvUmb', 'rvShoes', 'rvSolar', 'rvFruit', 'rvBrass',
  'rvToys', 'rvBrass', 'rvPots', 'rvPots', 'rvDrums', 'rvDye', 'rvSacks', 'rvGarlands', 'rvLassi', 'rvPots', 'rvPots', 'rvSacks', 'rvClay', 'rvGarlands', 'rvSolar', 'rvDrums'];
const SIGN = { 0: 0, 24: 0, 27: 0, 16: 0, 12: 1, 9: 2, 5: 2, 11: 3 };
// how far they reach from the wall; what has a bulb over it at night
const DEEP = { rvChai: 1.3, rvBrass: 1.15, rvFruit: 1.17, rvDye: 1.23, rvUmb: 1.05, rvGarlands: 1.12, rvBooks: 1.05, rvSweets: .82, rvLampShop: .82, rvToys: .85, rvLassi: .85, rvCloth: .9, rvSpice: .9 };
const LIT = { rvSpice: 1, rvFruit: 1, rvSweets: 1, rvGarlands: 1, rvBooks: 1, rvLassi: 1, rvChai: 1, rvLampShop: 1.6, rvSacks: 1, rvTailor: 1, rvToys: 1, rvShoes: 1 };
const OTHER = ['rvBasket', 'rvFruit', 'rvSpice', 'rvClay', 'rvPots', 'rvGarlands', 'rvSacks', 'rvCloth'], OPEN = { dyers: .72, oldcity: .82, bazaar: .92, riverside: .7, glassworks: .6, sunfield: .55, cantonment: .6 };
// cloth over the lanes: dyed yellow, red and blue where the dyers live, sun-bleached in the old town
const SAILS = { dyers: ['#d79a1c', '#b3382c', '#2f4f9c', '#c2402f', '#1f7f7a', '#c8357a', '#e0b030'], oldcity: ['#e6d3ac', '#d9b07a', '#c9694a', '#e9dfc8', '#b9c2a8'], bazaar: ['#d8b06a', '#c65a3a', '#e9dcc0', '#3f7f86', '#b04a6a'] };
const TENTS = ['#e0a52a', '#c84a38', '#2f7f8a', '#e8dcc0', '#8a3f6a', '#4f7f4a'].map(hex), OLD = { dyers: 1, oldcity: 1, bazaar: 1 };

export function town(st, c, ground) {
  const { C, plan, land, ways } = c, UP = /^(jharokha|balc|tank|planter|pot|vent|antenna|dish|pipes|hvac|fan|skylight|clothes|stair|chhatri)/, { low, roof, each, walls, kept } = survey(st, { ...c, C: { props: [...C.props].filter(([k]) => !UP.test(k)) /* those are up on the roofs */, prisms: C.prisms, recs: C.recs } }), R = rng(60913), wide = {}; for (const b of plan.blocks) wide[b.D] ??= b.sw;
  const put = (t, x, y, z, yaw, o = {}) => { let a = st.lists.get(t); if (!a) st.lists.set(t, a = []); const s = o.s ?? 1; a.push(x, y, z, yaw, o.sx ?? s, o.sy ?? s, o.sz ?? s, o.tint ?? WHITE, R()); };
  const solid = (x, z, hz, hx, h, yaw, y = Y) => st.solids.push([x, z, hz, hx, h, yaw, 'furn', y]), who = (x, y, z, yaw, clip) => st.spots.push([x, y, z, yaw, clip, /^sit/.test(clip) ? 'sit' : 'stand']), lamp = (x, y, z, k, r) => st.lamps.push([x, y, z, k, r]);
  // a point u to the right and v in front of something that looks along yaw
  const at = (x, z, a, u, v) => [x + cos(a) * u + sin(a) * v, z - sin(a) * u + cos(a) * v], free = (x, z, r) => !kept(x, z) && !low.clash(x, z, r) && roof(x, z, .1) < 1;
  const T = { put, solid, who, lamp, at, free, low, roof, each, walls, kept, R, wide, st, c, C, plan, land, ways, ground };
  shops(T); doors(T); lanes(T); squares(T); kerbs(T); roofs(T); steps(T); yards(T); c.walls = null;
}

// ---- shops: beside the door stands what they sell, somebody looks at it, over the awning hangs a picture for those who cannot read
function shops({ put, solid, who, lamp, free, low, each, walls, R }) {
  each(walls.shop, w => { const seed = w.r[3], n0 = w.r[31] + floor(seed * 40), open = OPEN[w.D] ?? .5; if (w.y0 > 1 || !w.D) return;
    for (let b = 0; b < w.n; b++) {
      const name = (n0 + b * 7) % 32, dz = w.bw * (.2 + .5 * hash12(b, fround(seed * 7))), t0 = b * w.bw, right = dz < w.bw / 2, room = (right ? w.bw - dz : dz) - .82, t = t0 + (right ? dz + .62 + room / 2 : dz - .62 - room / 2), down = hash12(b, fround(seed * 91)) >= .88;
      if (SIGN[name] !== undefined && R() < .8) { const [x, z] = w.at(t0 + .1, .03); put('rvSign' + SIGN[name], x, w.y1 + .95, z, w.yaw); }
      if (R() > (down ? .25 : open)) continue; const g = down ? 'rvBasket' : R() < .12 ? R.pick(OTHER) : GOODS[name], d = DEEP[g] ?? 1.05, s = min(1, room / 2.25), [x, z] = w.at(t, .03), [u, v] = w.at(t, d / 2); if (room < 1.3 || !free(u, v, 1.0 * s)) continue;
      put(g, x, Y, z, w.yaw, { sx: s, sy: 1, sz: 1 }); low.hold(u, v, 1.1 * s); solid(u, v, d / 2, 1.08 * s, .85, w.yaw); if (LIT[g] && R() < .42) { const [a, e] = w.at(t, .7); lamp(a, 1.9, e, .32 * LIT[g], 7.5); }
      const p = R(); if (g === 'rvTailor' && p < .7) { const [a, e] = w.at(t, .30); who(a, Y + .06, e, w.yaw, 'sit'); } else if (g === 'rvChai' && p < .8) { for (const q of p < .35 ? [-.7, -.2] : [-.45]) { const [a, e] = w.at(t + q * s, 1.14); who(a, Y + .04, e, w.yaw, R.pick(['sit', 'sitBack', 'sitPhone'])); } }
      else if (p < .24) { const [a, e] = w.at(t + R.range(-.5, .5), d + .62); if (!low.clash(a, e, .35)) who(a, (WIDTH(w) ?? 3) < d + .7 ? .02 : Y, e, w.yaw + PI + R.range(-.3, .3), R.pick(['look', 'idle', 'point', 'phone'])); }
      else if (p < .42) { const [a, e] = w.at(t0 + dz + (right ? .1 : -.1), .32); who(a, Y, e, w.yaw + R.range(-.4, .4), R.pick(['folded', 'behind', 'idle', 'hip'])); } } });
  function WIDTH(w) { return { dyers: 1.6, oldcity: 1.4, bazaar: 3 }[w.D] ?? 4; }
}

// ---- front doors: every third bay of a dwelling has one, with a step before it. A garland over it, a flower of powder at its foot, and between the doors a bed, jars, a bicycle, a cow
function doors({ put, solid, who, free, low, each, walls, R, wide }) {
  each(walls.home, w => { if (!w.D || w.y0 > 1) return; const old = OLD[w.D], W = wide[w.D] ?? 3, top = min(w.y1 - w.y0 - .5, 2.95);
    for (let b = 1; b < w.n; b += 3) { const t = (b + .5) * w.bw, [x, z] = w.at(t, .02);
      if (R() < (old ? .5 : .3)) put('rvToran', x, Y + top - 2.32, z, w.yaw); if (R() < (old ? .42 : .22)) { const s = min(1, (W - .44) / 1.27), [u, v] = w.at(t, .43 + .63 * s); if (free(u, v, .4)) { put('rvFloor' + R.int(0, 2), u, Y, v, w.yaw + R() * .8, { s }); low.hold(u, v, .5); } }
      if (R() < .16) { const [u, v] = w.at(t + R.range(-.5, .5), .27); who(u, Y + .296 - .40 + .02, v, w.yaw + R.range(-.3, .3), R.pick(['sit', 'sitPhone'])); }
      const l = w.bw * 3 - 2.3, m = t + w.bw * 1.5; if (m + 1.2 > w.L || l < 2.2) continue; const q = R(), k = q < .16 ? 'rvCot' : q < .27 ? 'rvJars' : q < .43 ? 'rvBike' : q < .55 ? 'rvPots' : q < .61 ? 'rvCowLie' : q < .66 ? 'rvDog' : q < .70 ? 'rvHen' : q < .74 && !old ? 'rvSeat' : q < .80 ? 'rvBasket' : ''; if (!k) continue;
      const r = { rvCot: 1.0, rvJars: .6, rvBike: .95, rvPots: 1.1, rvCowLie: 1.1, rvSeat: 1.4, rvBasket: 1.1 }[k] ?? .5, o = { rvCot: .56, rvCowLie: .62, rvDog: .7, rvHen: .7, rvSeat: .9 }[k] ?? .04, [u, v] = w.at(m, max(o, .4)); if (!free(u, v, r) || k === 'rvSeat' && W < 3) continue; const [e, f] = w.at(m, o), turn = k === 'rvCowLie' ? PI / 2 : 0;
      put(k, e, Y, f, w.yaw + turn); low.hold(u, v, r); if (k === 'rvCot') { solid(e, f, .45, .95, .45, w.yaw); if (R() < .4) who(...(([a, d]) => [a, Y + .04, d])(w.at(m + .2, .62)), w.yaw, R.pick(['sit', 'sitBack'])); } else if (/Jars|Pots|Bike|Cow|Basket/.test(k)) solid(u, v, .4, r * .9, .7, w.yaw); if (k === 'rvSeat') { solid(e, f, .32, .8, .3, w.yaw, Y + .22); } } });
}

// ---- over the lanes: sails of cloth from wall to wall, posts with too many wires, and in the bazaar rows of bulbs
function lanes({ put, solid, lamp, roof, low, R, plan, wide, ground, kept }) {
  for (const s of ground.segs) { const r = s.r, sail = SAILS[r.d]; if (!sail || r.over || r.g || s.L < 16) continue; const W = r.w + 2 * (wide[r.d] ?? 3), yaw = atan2(r.ux, r.uz), P = (t, o) => [r.ax + r.ux * t - r.uz * o, r.az + r.uz * t + r.ux * o], both = (t, h) => roof(...P(t, W / 2 + .8)) > h && roof(...P(t, -W / 2 - .8)) > h;
    if (r.w < 10 && R() < (r.d === 'dyers' ? .5 : .4)) { let t = s.a + R.range(5, 14), y = R.range(4.7, 5.6); for (let n = R.int(3, 7); n > 0 && t < s.b - 4; n--, t += 3.3) { const h = y + R.range(-.25, .25); if (R() < .86 && both(t, h + .8)) put('rvShade', ...(([x, z]) => [x, h, z])(P(t, 0)), yaw, { sx: W - .1, sy: 1, sz: .94, tint: hex(R.pick(sail)) }); } }
    if (r.d === 'bazaar' && r.w < 15 && R() < .4) for (let t = s.a + 6; t < s.b - 4; t += R.range(8, 11)) if (both(t, 7.6)) { const [x, z] = P(t, 0), h = R.range(6.9, 7.5); put('rvLampRow', x, h, z, yaw, { sx: W / 10, sy: 1, sz: 1 }); lamp(x, h - 1.9, z, .55, 15); } }
  for (const b of plan.blocks) { if (!b.site || !(b.D === 'dyers' || b.D === 'oldcity' || b.D === 'bazaar') || b.kind === 'garden') continue; for (let i = 0; i < b.poly.length; i++) { const e = G.edge(b.poly, i); if (e.f !== 1 || e.l < 34 || R() > (b.D === 'bazaar' ? .3 : .42)) continue; const n = max(2, Math.round((e.l - 8) / 21)), d = (e.l - 8) / (n - 1), a = atan2(e.tx, e.tz), l = []; for (let k = 0; k < n; k++) { const t = 4 + k * d, x = e.a[0] + e.tx * t - e.nx * .32, z = e.a[1] + e.tz * t - e.nz * .32; l.push(kept(x, z) || low.clash(x, z, .3) ? null : [x, z]); }
    l.forEach((p, k) => { if (!p) return; put('rvPost', p[0], Y, p[1], a); low.hold(p[0], p[1], .4); solid(p[0], p[1], .13, .13, 7, a); if (k & 1) lamp(p[0] + sin(a) * .81, Y + 5.6, p[1] + cos(a) * .81, .6, 14); const q = l[k + 1]; if (q) put('rvWires', p[0], Y, p[1], a, { sx: 1, sy: 1, sz: d / 10 }); }); } }
}

// ---- the squares: every third stall is a cart on bicycle wheels; round about a barber, a pump, a swing, pigeons, cows, an ox cart that has come in from the country
function squares({ put, solid, who, lamp, at, free, low, R, st, plan }) {
  const l = st.lists.get('stall') ?? []; let m = 0; for (let i = 0; i < l.length; i += 9) { const q = R(), [x, y, z, a] = l.slice(i, i + 4), g = q < .36 ? 'rvThela' + R.int(0, 2) : q < .41 ? 'rvBarber' : q < .47 ? 'rvFruit' : q < .52 ? 'rvSpice' : q < .56 ? 'rvClay' : q < .60 ? 'rvGarlands' : ''; if (!g || y > .3) { if (m !== i) for (let e = 0; e < 9; e++) l[m + e] = l[i + e]; m += 9; continue; }
    const back = /Thela|Barber/.test(g) ? 0 : -.55, [u, v] = at(x, z, a, 0, back); put(g, u, y, v, a); lamp(...at(x, z, a, 0, .9).flatMap((p, k) => k ? [y + 1.9, p] : [p]), .32, 8); if (g !== 'rvBarber') { const [e, f] = at(x, z, a, R.range(-.4, .4), g.startsWith('rvThela') ? -.95 : -.8); who(e, y, f, a, R.pick(['idle', 'look', 'behind', 'hip'])); if (R() < .6) { const [p, o] = at(x, z, a, R.range(-.6, .6), 1.3); who(p, y, o, a + PI + R.range(-.4, .4), R.pick(['look', 'idle', 'point', 'phone'])); } }
    else { const [e, f] = at(x, z, a, .35, .46); who(e, y + .06, f, a, 'sit'); const [p, o] = at(x, z, a, .42, -.32); who(p, y, o, a, 'look'); } } l.length = m;
  for (const b of plan.blocks) { if (b.kind !== 'plaza' || !b.site) continue; const s = b.site, [x0, z0, x1, z1] = G.bbox(s), A = G.area(s), want = ['rvPigeons', 'rvCow', 'rvPump', 'rvOxCart', 'rvPigeons', 'rvSeat', 'rvCowLie', 'rvJars', 'rvPigeons', 'rvBarber', 'rvDog', 'rvThela1', 'rvSeat', 'rvGoat', 'rvHen'], n = min(want.length, 4 + floor(A / 260)), big = { rvOxCart: 2.6, rvSeat: 1.6, rvThela1: 1.4, rvCow: 1.3, rvCowLie: 1.3, rvBarber: 1.5, rvPump: 1.4, rvPigeons: 1.2 };
    for (let k = 0, i = 0; i < n && k < 260; k++) { const g = want[i], r = big[g] ?? .8, x = R.range(x0, x1), z = R.range(z0, z1), a = R() * TAU; if (!G.inside(s, x, z, -r - .3) || !free(x, z, r)) continue; i++; put(g, x, Y, z, a); low.hold(x, z, r + .2);
      if (g === 'rvOxCart') solid(x, z, 1.3, .8, 1.4, a); else if (g === 'rvSeat') solid(x, z, .32, .8, .3, a, Y + .22); else if (g === 'rvThela1') solid(x, z, .55, .95, .95, a); else if (/Cow/.test(g)) solid(x, z, .95, .3, 1.2, a); else if (g === 'rvJars') solid(...at(x, z, a, 0, .3), .25, .5, .75, a); else if (g === 'rvPump') { const [e, f] = at(x, z, a, .1, 1.0); who(e, Y, f, a + PI, 'look'); } else if (g === 'rvBarber') { const [e, f] = at(x, z, a, .35, .46), [p, o] = at(x, z, a, .42, -.32); who(e, Y + .06, f, a, 'sit'); who(p, Y, o, a, 'look'); } } }
}

// ---- at the kerb of the wider streets: hand carts, their owner behind them
function kerbs({ put, solid, who, free, low, R, plan }) {
  for (const b of plan.blocks) { if (!b.site || b.sw < 2.8 || b.kind === 'belt' || b.kind === 'garden') continue; for (let i = 0; i < b.poly.length; i++) { const e = G.edge(b.poly, i); if (e.f !== 1 || e.l < 20 || R() > ({ bazaar: .75, riverside: .5, glassworks: .4, sunfield: .3 }[b.D] ?? .15)) continue;
    for (let t = R.range(7, 16); t < e.l - 7; t += R.range(24, 50)) { const P = (u, d) => [e.a[0] + e.tx * (t + u) - e.nx * d, e.a[1] + e.tz * (t + u) - e.nz * d], [x, z] = P(0, .95), a = atan2(-e.nx, -e.nz); if (!free(x, z, 1.3)) continue; put('rvThela' + R.int(0, 2), x, Y, z, a); low.hold(x, z, 1.35); solid(x, z, .55, .95, .95, a); who(...(([u, v]) => [u, Y, v])(P(R.range(-.4, .4), .22)), a, R.pick(['idle', 'look', 'behind'])); if (R() < .5) who(...(([u, v]) => [u, Y, v])(P(R.range(-.5, .5), 2.1)), a + PI, R.pick(['look', 'idle', 'point'])); } } }
}

// ---- up on the roofs: where a clothes line stood, now stands something of this city. Monkeys sit on the walls round the roofs
function roofs({ put, each, walls, R, C }) {
  const l = C.props.get('clothesline') ?? []; let m = 0; for (let i = 0; i < l.length; i += 9) { const q = R(), g = q < .36 ? 'rvWash' : q < .45 ? 'rvChilli' : q < .53 ? 'rvLoft' : q < .64 ? 'rvRoofTent' : q < .73 ? 'rvCot' : q < .80 ? 'rvTins' : ''; if (!g) { if (m !== i) for (let e = 0; e < 9; e++) l[m + e] = l[i + e]; m += 9; continue; }
    put(g, l[i], l[i + 1], l[i + 2], l[i + 3] + (R() < .5 ? PI : 0), { s: g === 'rvWash' ? .9 : 1, tint: g === 'rvRoofTent' ? R.pick(TENTS) : WHITE }); } l.length = m;
  each(walls.front, w => { if (!OLD[w.D] || w.y1 > 24 || w.y1 < 6 || R() > .05) return; const inward = R() < .5, [x, z] = w.at(R.range(1, max(1.1, w.L - 1)), -.14); put('rvMonkey', x, w.y1 + .02, z, w.yaw + (inward ? PI : 0) + R.range(-.3, .3)); });
}

// ---- the river steps: cloth laid out to dry, seats under palm leaves, a row of canes with lanterns for the evening, boats full of flowers
function steps({ put, solid, who, lamp, free, low, R, st, c, land, ground }) {
  for (const [x, , z] of c.berths ?? []) low.hold(x, z, 7); for (const { at: p, kind } of c.craft ?? []) if (kind !== 'heli') low.hold(p[0], p[1], 7);
  for (const e of ground.ghats) { const yaw = atan2(e.nx, e.nz), P = (t, d) => [e.a[0] + e.tx * t + e.nx * d, e.a[1] + e.tz * t + e.nz * d], dry = (x, z, y) => max(land.h(x, z), land.water(x, z)) < y - .1;
    for (let t = 5; t < e.l - 5; t += R.range(6, 12)) { const q = R(); if (q < .34) { const k = R.int(2, 6), d = k * STEPS.d + .01, [x, z] = P(t, d), y = Y - k * STEPS.h - .02, [u, v] = P(t, d + .8); if (dry(u, v, y - .5) && !low.clash(u, v, 1.9)) { put('rvDry', x, y, z, yaw); low.hold(u, v, 1.9); st.keep.push([u, v, 1.7]); } }
      else if (q < .52) { const [x, z] = P(t, -1.7); if (free(x, z, 1.3)) { put('rvPalm', x, Y, z, yaw + R.range(-.2, .2)); low.hold(x, z, 1.4); solid(x, z, .75, .95, .36, yaw); const [u, v] = P(t - .3, -1.4); if (R() < .75) who(u, Y + .36 - .40, v, yaw + R.range(-.3, .3), 'sit'); } }
      else if (q < .60) { const [x, z] = P(t, -2.6); if (free(x, z, 1.3)) { put(R() < .5 ? 'rvCowLie' : 'rvCow', x, Y, z, yaw + R.range(-2, 2)); low.hold(x, z, 1.3); } } else if (q < .68) { const [x, z] = P(t, -1.5); if (free(x, z, .8)) { put('rvPigeons', x, Y, z, R() * TAU); low.hold(x, z, .8); } } else if (q < .76) { const [x, z] = P(t, -3.2); if (free(x, z, 1.3)) { put('rvThela' + R.int(0, 2), x, Y, z, yaw); low.hold(x, z, 1.4); solid(x, z, .55, .95, .95, yaw); who(...(([u, v]) => [u, Y, v])(P(t, -4.1)), yaw, 'idle'); } } }
    for (let t = 9, k = 0; t < e.l - 9; t += 7, k++) if ((k / 9 | 0) % 2 === 0) { const [x, z] = P(t, -.42); if (!low.clash(x, z, .25)) { put('rvSkyPole', x, Y, z, yaw + PI / 2 * (k & 1 ? 1 : -1) * .3); if (k % 3 === 1) lamp(x, 7.7, z, .4, 15); } }
    for (let t = 20; t < e.l - 12; t += R.range(34, 70)) { const [x, z] = P(t, STEPS.n * STEPS.d + R.range(1.6, 5)), y = land.water(x, z), a = yaw + PI / 2 * (R() < .5 ? 1 : -1) + R.range(-.3, .3); if (y < -90 || low.clash(x, z, 3)) continue; put('rvFlowerBoat', x, y, z, a); low.hold(x, z, 3); st.solids.push([x, z, 2, .8, .45, a, 'boat', y]); }
    for (let t = 12; t < e.l - 8; t += R.range(12, 30)) { const [x, z] = P(t, STEPS.n * STEPS.d + R.range(-2, 9)), y = land.water(x, z); if (y > -90 && !low.clash(x, z, 1.4)) put('rvAfloat', x, y + .03, z, R() * TAU); } }
  // in the east the steps end in a meadow: a parasol on a tread below it stands in the grass instead of lying on it
  const P = st.lists.get('parasol') ?? []; for (let i = 0; i < P.length; i += 9) P[i + 1] = max(P[i + 1], land.h(P[i], P[i + 2]) - .03);
}

// ---- out in the plains: every mud house has a yard. Left of the door what one works with, right of it where one sits, in front the animals and the cart
function yards({ put, solid, who, lamp, at, R, st, C, c, land, ways, plan }) {
  const near = [], worn = [], flat = (e, f, r) => abs(land.h(e + r, f) - land.h(e - r, f)) < r * .3 && abs(land.h(e, f + r) - land.h(e, f - r)) < r * .3;
  // a yard: the middle of the front wall (x, z), where it looks (a), half as wide as the house is (hw), the floor (y0), how many people are about (k)
  const yard = (x, z, a, hw, y0, k, mud) => {
    near.length = 0; const seat = (o, w, u, v, y) => { const [e, f] = at(o[0], o[2], w, u, v); who(e, o[1] + y, f, w, R.pick(['sit', 'sitBack'])); };
    // a free and level place u to the right and v in front of the wall, or null
    const spot = (u, v, r) => { const [e, f] = at(x, z, a, u, v), h = land.h(e, f); if (abs(h - y0) > 1.3 || !flat(e, f, r) || land.water(e, f) > -90 || ways.at(e, f, 1e9, r + 1.2) || plan.onLand(e, f)) return null; for (const [X, Z, r1] of c.close(e, f)) if (hypot(X - e, Z - f) < r1 * .8 + r && hypot(X - x, Z - z) > r1 + 1) return null; for (const o of near) if (hypot(o[0] - e, o[1] - f) < o[2] + r) return null; near.push([e, f, r]); return [e, h - .02, f]; };
    const some = (t, u, v, r, yaw, o) => { const p = spot(u, v, r); if (p) put(t, ...p, yaw, o); return p; };
    const s = R() < .5 ? 1 : -1; let q = R();
    { const [e, f] = at(x, z, a, 0, 4.6); if (!plan.onLand(e, f)) { c.plots.push([e, f, 6.4]); const h = land.h(e, f), even = [[4, 0], [0, 4], [3, 3], [3, -3]].every(([u, v]) => abs(land.h(e + u, f + v) + land.h(e - u, f - v) - 2 * h) < .07); if (even && !ways.at(e, f, 1e9, 1) && land.water(e, f) < -90) worn.push([e, f, min(13, hw * 2 + 2.4)]); } } // nothing grows where people live, and the earth is trodden hard
    if (mud) { const [e, f] = at(x, z, a, 0, -.05), y = mud, w = hw / 4.5; if (R() < .68) put('rvMural' + R.int(0, 2), e, y, f, a, { sx: w, sy: 1, sz: 1 }); if (R() < .4) put('rvToran', ...(([g, h]) => [g, y - .16, h])(at(x, z, a, 0, .03)), a, { sx: .86, sy: 1, sz: 1 }); }
    const porch = mud && R() < .5 ? spot(s * hw * .6, 1.3, .9) : null; if (porch) { const [e, f] = at(x, z, a, s * hw * .6, -.04); put('rvPorch', e, porch[1], f, a); near.pop(); }
    // where they cook, or fetch water, or spin
    { const g = q < .3 ? 'rvChulha' : q < .52 ? 'rvJars' : q < .64 ? 'rvSpin' : q < .8 ? 'rvPots' : ''; if (g) { const p = some(g, -s * hw * .62, g === 'rvChulha' ? 1.6 : .75, 1, a); if (p && g === 'rvChulha' && R() < k) { const [e, f] = at(p[0], p[2], a, -.1, 1.0); who(e, land.h(e, f), f, a + PI, 'look'); } } }
    // where they rest
    q = R(); { const g = q < (porch ? .75 : .5) ? 'rvCot' : q < (porch ? 0 : .62) ? 'rvSeat' : ''; if (g) { const w = a + R.range(-.12, .12), p = some(g, s * hw * .6, g === 'rvSeat' ? 2.2 : 1.1, 1.1, w); if (p && R() < .5 * k) seat(p, w, R.range(-.3, .3), .08, g === 'rvSeat' ? .14 : .05); } }
    // the animals and what they eat
    q = R(); { const g = q < .16 ? 'rvOxCart' : q < .30 ? 'rvCow' : q < .42 ? 'rvCowLie' : q < .54 ? 'rvGoat' : q < .74 ? 'rvHen' : q < .8 ? 'rvPump' : ''; if (g) { const p = some(g, R.range(-hw, hw), R.range(5, 8), g === 'rvOxCart' ? 2.4 : 1.2, R() * TAU); if (p) { if (g === 'rvGoat' && R() < .6) some('rvGoat2', R.range(-hw, hw), R.range(4, 8), .8, R() * TAU); if (g === 'rvPump' && R() < k) who(p[0] + .1, p[1] + .02, p[2] + 1.0, PI, 'look'); } } if (q > .16 && q < .5 && R() < .6 || R() < .1) { const p = some('rvTrough', -s * (hw * .5 + R() * 2), R.range(3.6, 5.4), 1.2, a + PI / 2 * R.int(0, 1)); if (p) solid(p[0], p[2], .34, .95, .52, a, p[1]); } }
    if (R() < .34) { const p = some('rvHay', -s * (hw + 2.4), R.range(-3, 1), 1.7, R() * TAU, { s: R.range(.85, 1.15) }); if (p) solid(p[0], p[2], 1.0, 1.0, 1.9, a, p[1]); }
    if (R() < .26) some('rvPatch', s * (hw + 2.6), R.range(-1, 3), 1.9, a + PI / 2);
    // sticks round the yard, with a gap to walk through
    if (R() < .22) { const W = hw + 1.6 + R(), rail = (u, v, t) => { const [e, f] = at(x, z, a, u, v); if (near.some(o => hypot(o[0] - e, o[1] - f) < o[2] + .9) || !flat(e, f, 1.5) || ways.at(e, f, 1e9, 1.5) || land.water(e, f) > -90 || plan.onLand(e, f)) return; put('rvWattle', e, land.h(e, f) - .04, f, a + t); return 1; };
      for (const m of [-1, 1]) { let n = 0; for (let v = 1.5; v < 9; v += 3) n += rail(m * W, v, PI / 2) ?? 0; if (n === 3) { const [e, f] = at(x, z, a, m * W, 4.5); solid(e, f, 4.5, .07, 1.0, a, land.h(e, f)); } } for (let u = -W + 1.5; u < W - .5; u += 3) if (abs(u - s * 1.5) > 1.6) rail(u, 9.1, 0); }
    if (R() < .36) { const p = some('rvYardLamp', s * (1.4 + R() * .5), R.range(2.6, 3.4), .3, 0); if (p) { lamp(p[0] + .34, p[1] + 2.45, p[2] + .31, .6, 13); } }
    if (R() < .42) { const p = spot(-s * (hw + R.range(1.5, 4)), -R.range(5, 10), 2); if (p) st.trees.push([p[0], p[1], p[2], R.pick(['umbrella', 'oak', 'oak']), R.range(.5, .8)]); }
    if (mud && R() < .13) some('rvScare', R.range(-12, 12), R.range(12, 18), .8, R() * TAU);
  };
  for (const [t, hw] of [['homeMud', 4.5], ['homeMud2', 4]]) { const l = st.lists.get(t) ?? []; for (let i = 0; i < l.length; i += 9) { const [x, z] = at(l[i], l[i + 2], l[i + 3], 0, 3.75); yard(x, z, l[i + 3], hw, l[i + 1] - .12, .6, l[i + 1]); } }
  for (const b of C.b) { if (b.D !== 'wild' || b.h > 16 || b.p.length !== 4) continue; for (let i = 0; i < 4; i++) { const e = G.edge(b.p, i); if (e.f === 1 && e.l > 5) { const x = e.a[0] + e.tx * e.l / 2, z = e.a[1] + e.tz * e.l / 2; yard(x, z, atan2(e.nx, e.nz), e.l / 2, land.h(x + e.nx * 2, z + e.nz * 2), 1); break; } } }
  // the yards of one region are one mesh
  const cell = ([x, z]) => floor(z / 420) * 1000 + floor(x / 420); worn.sort((a, b) => cell(a) - cell(b)); worn.forEach((q, i) => (c.paths ??= []).push({ p: [[q[0], q[1]]], w: q[2], k: 0, on: i + 1 < worn.length && cell(worn[i + 1]) === cell(q) ? 1 : 0 }));
}
