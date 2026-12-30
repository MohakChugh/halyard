// What fills the streets of Valdorne: beside the door of a shop stands what it sells and a guild sign hangs over it, between the front doors stand benches, box trees and geraniums,
// the courtyards have tables, washing, hen houses and lanterns of stone, the villas gardens one would like to sit in, the villages fences, hay and lamps.
// Everything finds its place from what the town already is: the walls are read back from the meshes, and whatever stands somewhere is left alone.
import * as G from '../poly.js';
import { rng, lin, packRGB } from '../../core/util.js';
import { sin, cos, atan2, hypot } from '../../core/exact.js';
import { survey, hash12 } from './hanlu_town.js';
import './valdorne_goods.js';
import './valdorne_crests.js';
import './valdorne_yard.js';
import './valdorne_garden.js';
import './valdorne_farm.js';
import './valdorne_market.js';
import { DEEP as ACROSS, FLOOR, LONG } from './valdorne_roofs.js';
import { AT, LONGLINE, at as place } from './valdorne_at.js';
const { PI, min, max, abs, floor, fround } = Math, TAU = PI * 2, Y = .16, WHITE = 16777215, hex = h => packRGB(lin(h));
const names = (p, l) => l.split(' ').map(n => p + n);

// for each of the 32 names in SHOPS.valdorne (landstreet.js), in their order: what such a shop puts out, and what hangs over it
const GOODS = names('vg', 'Bread Clocks Cheese Sweets Barrels Herbs Sport Cafe Trunks Books Ski Flowers Post Crates Barrels Carved '
  + 'Milk Glass Tub Sweets Cafe Wool Copper Glass Ice Shoes Cheese Music Cafe Toys Ice Honey');
const SIGN = names('vc', 'Pretzel Clock Cheese Cake Key Mortar Peak Cup Key Book Skis Flower Horn Pig Bell Ibex '
  + 'Churn Camera Duck Heart Train Sheep Kettle Specs Cone Boot Cow Fiddle Bear Horse Cone Hive');
const OTHER = names('vg', 'Crates Flowers Barrels Bread Honey Crates Flowers');
// how far each reaches from the wall
const DEEP = { vgBread: .85, vgCheese: .85, vgSweets: .75, vgHerbs: .9, vgSport: .8, vgBooks: 1.2, vgSki: 1.5, vgFlowers: 1.3, vgPost: .9, vgCarved: .9, vgWool: 1.05, vgCopper: .9,
  vgGlass: 1.1, vgIce: 1.05, vgShoes: 1.25, vgMusic: .8, vgToys: 1.1, vgHoney: 1.25, vgBarrels: 1.3, vgMilk: .85, vgCafe: 1.45, vgTrunks: .8, vgClocks: .5, vgTub: 1.3, vgCrates: 1.35 };
// shops with a small lamp of their own over the goods
const LIT = /Bread|Cheese|Sweets|Flowers|Books|Toys|Cafe|Honey|Clocks|Wool|Carved|Ice/;
const OPEN = { oldwall: .84, station: .8, southfield: .66 }, SIGNS = { oldwall: .8, station: .5, southfield: .5 };
// the colours of benches, doors of sheds and hen houses
const PAINT = ['#b8322a', '#2f6a55', '#3a6ea5', '#e2b44a', '#f0ebe0', '#7a3b2e', '#4a7a8a', '#a8503a'].map(hex);

// what stands somewhere: how much room it wants round its middle, and the solid parts [half depth, half width, height, forward, how high it begins]
const ROOM = { vyTable: 1.8, vyWash: 2.3, vySwing: 1.8, vyTrough: 1.15, vyDeck: 1.15, vyArch: 1.1, vyPond: 1.9, vyChess: 3.1, vyCoop: 1.6, vyHives: 1.6, vyShed: 2.0, vyBeds: 1.55, vyHutch: 1.3,
  vyStone: .55, vyRing: 1.3, vyCart: 2.7, vyTractor: 1.7, vyBarrow: 1.1, vyMilk: 1.1, vyDog: .9, vgCrates: 1.3, vgBarrels: 1.3, vyPots: 1.1, vyBox: .5, vyWood: 1.4, vyPost: 1.0, vySledge: 1.3, vyBench: 1.1 };
const FIRM = { vyTable: [[.4, 1.15, .74], [.85, 1.1, .45]], vySwing: [[.9, .1, 2.3]], vyTrough: [[.4, 1.0, .55]], vyDeck: [[.45, 1.0, .5]], vyArch: [[.3, .95, .46]], vyPond: [[1.4, 1.5, .3]],
  vyCoop: [[.5, .7, 1.7]], vyHives: [[.45, 1.15, 2.0]], vyShed: [[.95, 1.25, 2.4]], vyBeds: [[.57, 1.25, .5]], vyHutch: [[.32, .85, 1.2]], vyStone: [[.22, .22, .7]], vyRing: [[.85, .85, .46]],
  vyCart: [[1.8, .8, 1.7]], vyTractor: [[1.2, .75, 1.2]], vyBarrow: [[.7, .4, .6, .5]], vyMilk: [[.4, .8, .8, .5]], vgCrates: [[.6, 1.0, .8, .6]], vgBarrels: [[.5, 1.0, .85, .6]],
  vyPots: [[.33, .85, .9, .35]], vyBox: [[.24, .24, 1.2]], vyWood: [[.33, 1.25, 1.75, .33]], vyBench: [[.27, .76, .46, .27]] };

export function town(st, c, ground) {
  const { C, plan, land, ways } = c, R = rng(80217);
  // tubs, chimneys and the like that belong to the roofs do not count as standing in the street
  const UP = /^(balc|tank|pot|vent|antenna|dish|pipes|hvac|fan|skylight|clothes|dormer|stack)/, books = { props: [...C.props].filter(([k]) => !UP.test(k)), prisms: C.prisms, recs: C.recs };
  const { low, roof, each, walls, kept } = survey(st, { ...c, C: books });
  const put = (t, x, y, z, yaw, o = {}) => {
    let a = st.lists.get(t); if (!a) st.lists.set(t, a = []);
    const s = o.s ?? 1; a.push(x, y, z, yaw, o.sx ?? s, o.sy ?? s, o.sz ?? s, o.tint ?? WHITE, R());
  };
  const solid = (x, z, hz, hx, h, yaw, y = Y) => st.solids.push([x, z, hz, hx, h, yaw, 'furn', y]);
  const who = (x, y, z, yaw, clip) => st.spots.push([x, y, z, yaw, clip, /^sit/.test(clip) ? 'sit' : 'stand']), lamp = (x, y, z, k, r) => st.lamps.push([x, y, z, k, r]);
  // a point u to the right and v in front of something that looks along yaw
  const at = (x, z, a, u, v) => [x + cos(a) * u + sin(a) * v, z - sin(a) * u + cos(a) * v];
  // room for something at a wall, and for something that stands by itself
  const free = (x, z, r) => !kept(x, z) && !low.clash(x, z, r) && roof(x, z, .1) < 1, open = (x, z, r) => free(x, z, r) && roof(x, z, r * .85) < 1;
  // one of these things with all that belongs to it: its solid parts, its light, somebody who uses it
  const stand = (t, x, y, z, a, o = {}) => {
    put(t, x, y, z, a, /Bench|Pots|Coop|Hutch|Swing|Shed/.test(t) ? { tint: R.pick(PAINT), ...o } : o);
    for (const [hz, hx, h, v = 0] of FIRM[t] ?? []) solid(...at(x, z, a, 0, v), hz, hx, h, a, y);
    const sit = (u, v, yaw, h = .45) => { const [e, f] = at(x, z, a, u, v); who(e, y + h - .45, f, a + yaw, R.pick(['sit', 'sit', 'sitBack', 'sitPhone'])); };
    if (t === 'vyStone') lamp(x + sin(a) * .17, y + .62, z + cos(a) * .17, .5, 9);
    else if (t === 'vyShed') lamp(...at(x, z, a, .4, 1.5).flatMap((p, k) => k ? [y + 1.9, p] : [p]), .34, 8);
    else if (t === 'vyTable') { for (const [u, v, w] of [[-.5, -.7, 0], [.45, -.7, 0], [.1, .7, PI], [-.7, .7, PI]]) if (R() < .4) sit(u, v, w); if (R() < .5) lamp(x, y + 1.5, z, .34, 7); }
    else if (t === 'vyRing') { for (let k = 0; k < 8; k++) if (R() < .16) { const e = (k + .5) / 8 * TAU; sit(cos(e) * .95, sin(e) * .95, atan2(cos(e), sin(e))); } }
    else if (t === 'vyArch') { if (R() < .4) sit(R.range(-.3, .3), .02, 0, .46); }
    else if (t === 'vyBench') { if (R() < .3) sit(R.range(-.45, .45), .3, 0, .46); }
    else if (t === 'vyChess') { sit(2.6, .4 + R.range(-.4, .4), -PI / 2); const [e, f] = at(x, z, a, R.range(-1, 1), -2.7); who(e, y, f, a, R.pick(['folded', 'look', 'hip', 'point'])); }
    else if (t === 'vyWash') { if (R() < .3) { const [e, f] = at(x, z, a, R.range(-1.6, 1.6), 1.0); who(e, y, f, a + PI, 'look'); } }
    else if (/Trough|Beds|Hives|Coop|Hutch/.test(t) && R() < .22) { const [e, f] = at(x, z, a, R.range(-.4, .4), t === 'vyCoop' ? 1.9 : 1.15); who(e, y, f, a + PI, R.pick(['look', 'look', 'hip'])); }
  };
  const T = { put, solid, who, lamp, at, free, open, stand, low, roof, each, walls, kept, R, st, c, C, plan, land, ways, ground };
  market(T); shops(T); doors(T); yards(T); squares(T); villages(T); roofs(T); c.walls = null;
}

// ---- the market: where a stall stood stands a house of wood now, every one with something else. Behind the counter somebody waits, before it somebody makes up their mind
function market({ st, R, put, who, lamp, at }) {
  const l = st.lists.get('stall') ?? [], key = (x, z) => `${x.toFixed(2)},${z.toFixed(2)}`, firm = new Map(st.solids.map(s => [key(s[0], s[1]), s])), KINDS = ['vmHearts', 'vmCheese', 'vmToys', 'vmCandle', 'vmWool'];
  for (let i = 0, n = R.int(0, 4); i < l.length; i += 9, n += R() < .8 ? 1 : 2) {
    const [x, y, z, a] = l.slice(i, i + 4), t = KINDS[n % 5], s = firm.get(key(x, z)); put(t, x, y, z, a); if (s) { s[2] = .82; s[3] = 1.28; s[4] = 2.7; }
    const [u, v] = at(x, z, a, R.range(-.5, .5), -.4); who(u, y + .1, v, a, R.pick(['idle', 'look', 'point', 'hip', 'folded']));
    const [e, f] = at(x, z, a, 0, .85); lamp(e, y + 2.0, f, .5, 10);
    for (const o of [R.range(-.85, -.2), R.range(.25, .9)]) if (R() < .42) { const [e, f] = at(x, z, a, o, R.range(1.5, 1.8)); who(e, y, f, a + PI + R.range(-.35, .35), R.pick(['look', 'idle', 'point', 'phone', 'behind'])); }
  }
  st.lists.delete('stall');
}

// ---- shops: beside the door stands what they sell, somebody looks at it, over the pavement hangs a sign for those who cannot read
function shops({ put, solid, who, lamp, free, low, each, walls, R, C }) {
  // signs with writing hang here and there already; two in one place would touch
  const taken = new Set(), cell = (x, z) => floor(x / 3) * 8192 + floor(z / 3), l = C.props.get('blade') ?? [];
  for (let i = 0; i < l.length; i += 9) for (const e of [-1, 1]) for (const f of [-1, 1]) taken.add(cell(l[i] + e, l[i + 2] + f));
  each(walls.shop, w => {
    if (w.y0 > 1 || !w.D) return; const seed = w.r[3], n0 = w.r[31] + floor(seed * 40), open = OPEN[w.D] ?? .5;
    for (let b = 0; b < w.n; b++) {
      // the same sums as in the picture of the wall (facade.js): which name, where the door is, whether the shutter is down
      const name = (n0 + b * 7) % 32, dz = w.bw * (.2 + .5 * hash12(b, fround(seed * 7))), t0 = b * w.bw, right = dz < w.bw / 2, down = hash12(b, fround(seed * 91)) >= .88;
      const room = (right ? w.bw - dz : dz) - .82, t = t0 + (right ? dz + .62 + room / 2 : dz - .62 - room / 2);
      if (w.L > 3 && R() < (SIGNS[w.D] ?? .4)) {
        const [x, z] = w.at(max(.35, t0 + .1), .03), [u, v] = w.at(max(.35, t0 + .1), .8), k = cell(u, v); if (!taken.has(k)) { taken.add(k); put(SIGN[name], x, w.y1 + .95, z, w.yaw); }
      }
      // at the other side of the door a box tree in its tub
      { const u = t0 + dz + (right ? -.95 : .95), [x, z] = w.at(u, .42); if (u > .4 && u < w.L - .4 && R() < .12 && free(x, z, .32)) { put('vyBox', x, Y, z, R() * 6); low.hold(x, z, .4); solid(x, z, .24, .24, 1.2, 0); } }
      if (R() > (down ? .3 : open)) continue;
      const g = down ? 'vyBench' : R() < .1 ? R.pick(OTHER) : GOODS[name], d = DEEP[g] ?? .6, s = min(1, room / 2.35), [x, z] = w.at(t, .04), [u, v] = w.at(t, d / 2); if (room < 1.4 || !free(u, v, s)) continue;
      put(g, x, Y, z, w.yaw, { sx: s, sy: 1, sz: 1, tint: down ? R.pick(PAINT) : WHITE }); low.hold(u, v, 1.1 * s); solid(u, v, d / 2, 1.08 * s, down ? .46 : .85, w.yaw);
      if (LIT.test(g) && R() < .5) { const [a, e] = w.at(t, .75); lamp(a, 2.1, e, .34, 8); }
      if (g === 'vgCafe') { for (const [a, o, q] of [[-1.0, .56, PI / 2 + .1], [-.56, 1.16, PI + .15], [.14, .56, PI / 2 - .3], [1.05, .74, -PI / 2 + .1]]) if (R() < .42) { const [e, f] = w.at(t + a * s, o); who(e, Y, f, w.yaw + q, R.pick(['sit', 'sitBack', 'sitPhone'])); } continue; }
      const p = R(); if (down && p < .4) { const [a, e] = w.at(t + R.range(-.4, .4), .32); who(a, Y + .01, e, w.yaw, R.pick(['sit', 'sitPhone'])); }
      else if (p < .24) { const [a, e] = w.at(t + R.range(-.5, .5), d + .6); if (!low.clash(a, e, .35)) who(a, Y, e, w.yaw + PI + R.range(-.3, .3), R.pick(['look', 'idle', 'point', 'phone'])); }
      else if (p < .38) { const [a, e] = w.at(t0 + dz + (right ? .1 : -.1), .36); who(a, Y, e, w.yaw + R.range(-.4, .4), R.pick(['folded', 'behind', 'idle', 'hip'])); }
    }
  });
}

// ---- front doors: every third bay of a dwelling has one. Box trees or pots beside it, and between two doors a bench, wood for the stove, a bicycle, milk cans, a dog on its mat
function doors({ stand, free, low, each, walls, R }) {
  each(walls.home, w => {
    if (!w.D || w.y0 > 1) return; const villa = w.D === 'gardens';
    for (let b = 1; b < w.n; b += 3) {
      const t = (b + .5) * w.bw, q = R();
      if (q < (villa ? .24 : .08)) for (const s of [-1.02, 1.02]) { const [x, z] = w.at(t + s, .4); if (t + s > .3 && t + s < w.L - .3 && free(x, z, .34)) { stand('vyBox', x, Y, z, R() * 6); low.hold(x, z, .42); } }
      const l = w.bw * 3 - 2.3, m = t + w.bw * 1.5; if (m + 1.2 > w.L || l < 2.2) continue; const k = kind(R(), villa); if (!k) continue;
      const r = min(1.15, (ROOM[k] ?? 1)), d = /Pots|Bench|Dog|Milk/.test(k) ? .04 : k === 'vyBarrow' ? .5 : .05, [u, v] = w.at(m, .5), [x, z] = w.at(m, d); if (!free(u, v, r * .85)) continue;
      stand(k, x, Y, z, w.yaw); low.hold(u, v, r);
    }
  });
  function kind(q, villa) { return q < (villa ? .22 : .28) ? 'vyBench' : q < .44 ? 'vyPots' : q < .52 ? 'vyPost' : q < .58 ? 'vyBarrow' : q < .64 ? 'vyMilk' : q < .68 ? 'vyDog' : ''; }
}

// ---- behind the houses. Every yard is somebody's: a garden, a workshop, a playground, or a quiet place with a tree
const YARD = {
  garden: { mid: 'vyBeds vyBeds vyTable vyArch vyHives vyDeck vyCoop vyPond vyStone', side: 'vyPots vyBench vyBarrow vyBox vyHutch vyBeds' },
  work: { mid: 'vyShed vyTrough vgCrates vgBarrels vyStone vyTable', side: 'vyWood vyWood vyBarrow vyMilk vyPost vgBarrels vgCrates vySledge vyBench' },
  family: { mid: 'vyWash vySwing vyTable vyHutch vyStone vyWash vyDeck', side: 'vyBench vyDog vyPost vySledge vyHutch vyPots vyWood' },
  quiet: { mid: 'vyArch vyPond vyStone vyTable vyTrough vyStone', side: 'vyBench vyPots vyBox vyBench vyMilk vyBox' }
};
for (const k in YARD) for (const e in YARD[k]) YARD[k][e] = YARD[k][e].split(' ');
function yards(T) {
  const { st, C, plan, R, stand, free, open, low, roof } = T, trees = new Map(), key = (x, z) => floor(x / 16) * 8192 + floor(z / 16);
  for (const t of st.trees) { const k = key(t[0], t[2]), l = trees.get(k); l ? l.push(t) : trees.set(k, [t]); }
  for (const y of C.yards) {
    const [cx, cz] = G.centroid(y), D = plan.district(cx, cz), A = G.area(y), villa = D === 'gardens', K = YARD[R.pick(villa ? ['garden', 'garden', 'family', 'quiet'] : ['garden', 'work', 'family', 'quiet'])];
    if (!D || A < 30) continue; const [x0, z0, x1, z1] = G.bbox(y), E = y.map((_, i) => G.edge(y, i));
    // a bench round every second tree
    for (let i = floor(x0 / 16); i <= floor(x1 / 16); i++) for (let j = floor(z0 / 16); j <= floor(z1 / 16); j++) for (const t of trees.get(i * 8192 + j) ?? []) {
      if (t[3] === 'fir' || t[3] === 'pine' || R() > .45 || !G.inside(y, t[0], t[2], -1.5) || roof(t[0], t[2], 1.3) > 1) continue; stand('vyRing', t[0], villa ? Y : Y - .02, t[2], R() * TAU); low.hold(t[0], t[2], 1.35);
    }
    // along the walls, where a house stands behind
    if (!villa) for (const e of E) if (e.l > 4) for (let t = 1.5 + R() * 2; t < e.l - 1.3; t += R.range(2.6, 6.5)) {
      const P = d => [e.a[0] + e.tx * t - e.nx * d, e.a[1] + e.tz * t - e.nz * d], [u, v] = P(-1), k = R.pick(K.side), r = min(1.2, ROOM[k] ?? 1), [x, z] = P(k === 'vyBox' ? .5 : k === 'vyBarrow' ? .5 : k === 'vyBeds' ? .75 : k === 'vyHutch' ? .5 : .06), [g, h] = P(.65);
      if (roof(u, v) < 2.5 || !free(g, h, r * .8)) continue; stand(k, x, Y, z, atan2(-e.nx, -e.nz)); low.hold(g, h, r);
    }
    // in the middle; the larger it is, the more
    const n = min(villa ? 8 : 16, floor(A / (villa ? 85 : 62)) + 1); for (let i = 0, k = 0; i < n && k < n * 14; k++) {
      const g = i < K.mid.length ? K.mid[(i + (k >> 3)) % K.mid.length] : R.pick(K.mid), r = ROOM[g] ?? 1.2, x = R.range(x0, x1), z = R.range(z0, z1); if (!G.inside(y, x, z, -r - .2) || !open(x, z, r)) continue;
      // it looks to the middle of the yard, or away from the house
      const a = atan2(cx - x, cz - z) + (villa ? PI : 0) + R.range(-.35, .35); i++; stand(g, x, Y, z, a); low.hold(x, z, r + .15);
    }
  }
}

// ---- the squares: chess in stone, a trough, rings of benches, lanterns
function squares({ R, plan, stand, open, low }) {
  for (const b of plan.blocks) {
    if (b.kind !== 'plaza' || !b.site) continue; const s = b.site, [x0, z0, x1, z1] = G.bbox(s), A = G.area(s);
    const want = ['vyChess', 'vyTrough', 'vyStone', 'vyBench', 'vgFlowers', 'vyStone', 'vyDog', 'vyArch', 'vyStone', 'vyPond', 'vyTrough', 'vyStone', 'vyMilk', 'vyTable', 'vyStone', 'vyArch'], n = min(want.length, 4 + floor(A / 160));
    for (let i = 0, k = 0; i < n && k < 400; k++) {
      const g = want[i], r = ROOM[g] ?? 1.3, x = R.range(x0, x1), z = R.range(z0, z1); if (k % 40 === 39) i++; if (!G.inside(s, x, z, -r - .3) || !open(x, z, r)) continue;
      i++; stand(g, x, Y, z, atan2(b.c[0] - x, b.c[1] - z)); low.hold(x, z, r + .3);
    }
  }
}

// ---- round the houses in the villages: a bench and firewood at the wall, a garden behind a fence of crossed stakes, a trough, hens, a lamp on its post; behind them the meadows
function villages({ C, c, land, ways, plan, R, stand, put, solid, who, lamp, at, st }) {
  const near = [], slope = (e, f, r) => hypot(land.h(e + r, f) - land.h(e - r, f), land.h(e, f + r) - land.h(e, f - r)) / (2 * r);
  // may something with radius r stand here? steep: how steep the ground may be. x, z: the house it belongs to
  const spare = (e, f, r, steep = .3, x = 1e9, z = 1e9, own = 0) => {
    if (land.water(e, f) > -90 || plan.onLand(e, f) || slope(e, f, max(r, 1)) > steep || ways.at(e, f, 1e9, r + 1.2)) return false;
    for (const [X, Z, r1] of c.close(e, f)) if (hypot(X - e, Z - f) < r1 * .8 + r && hypot(X - x, Z - z) > own) return false;
    for (const o of near) if (hypot(o[0] - e, o[1] - f) < o[2] + r) return false;
    return true;
  };
  const groups = [];
  for (const b of C.b) {
    if (b.D !== 'wild' || b.h > 16 || b.p.length !== 4) continue; const e = [0, 1, 2, 3].map(i => G.edge(b.p, i)).find(q => q.f === 1); if (!e || e.l < 5) continue;
    const x = e.a[0] + e.tx * e.l / 2, z = e.a[1] + e.tz * e.l / 2, g = groups.find(q => hypot(q.x - b.cx, q.z - b.cz) < 260); if (g) { g.n++; g.X += b.cx; g.Z += b.cz; } else groups.push({ x: b.cx, z: b.cz, X: b.cx, Z: b.cz, n: 1 });
    house(x, z, atan2(e.nx, e.nz), e.l / 2, land.h(x + e.nx * 1.5, z + e.nz * 1.5), hypot(b.cx - x, b.cz - z));
  }
  for (const g of groups) if (g.n > 5) meadows(g.X / g.n, g.Z / g.n, g.n);

  // the middle of the front wall (x, z), where it looks (a), half as wide as the house is (hw), the ground before it (y0), how deep it is (deep)
  function house(x, z, a, hw, y0, deep) {
    near.length = 0; const s = R() < .5 ? 1 : -1, own = deep + 2; { const [e, f] = at(x, z, a, 0, 4.6); if (!plan.onLand(e, f)) c.plots.push([e, f, 6.4]); }
    const spot = (u, v, r, steep) => { const [e, f] = at(x, z, a, u, v), h = land.h(e, f); if (abs(h - y0) > 2.2 || !spare(e, f, r, steep, x - sin(a) * deep, z - cos(a) * deep, own + r)) return null; near.push([e, f, r]); return [e, h - .02, f]; };
    const some = (t, u, v, r, yaw, steep) => { const p = spot(u, v, r, steep); if (p) stand(t, ...p, yaw); return p; };
    // at the wall, left and right of the door
    const wall = (t, u) => { if (abs(u) + (ROOM[t] ?? 1) > hw + .4) return; const p = spot(u, .5, .7, .5); if (p) { const [e, f] = at(x, z, a, u, .06); stand(t, e, max(p[1], y0 - .3), f, a); } };
    wall('vyBench', s * hw * .55); wall(R.pick(['vyWood', 'vyWood', 'vyPots', 'vyMilk', 'vySledge']), -s * hw * .58);
    // the garden: beds between fences, sometimes hives or hens
    { const u0 = s * (hw + 4.2), v0 = -2, n = R.int(2, 3); for (let i = 0; i < n; i++) some('vyBeds', u0 + (i - (n - 1) / 2) * 3.0 * .55, v0 + (i % 2) * 2.4, 1.2, a + PI / 2, .35);
      if (R() < .45) some(R.pick(['vyHives', 'vyCoop', 'vyHutch']), u0 + s * 1.2, v0 - 4.2, 1.3, a - s * .6, .35); }
    // before the door: where they sit, where the cows drink, the washing
    { const q = R(), g = q < .34 ? 'vyTable' : q < .52 ? 'vyTrough' : q < .7 ? 'vyWash' : q < .8 ? 'vySwing' : q < .9 ? 'vyCart' : ''; if (g) some(g, -s * R.range(2, hw + 2), R.range(5, 8), (ROOM[g] ?? 1.5) * .9, a + R.range(-.3, .3), g === 'vyTable' ? .16 : .24); }
    if (R() < .4) some(R.pick(['vyTrough', 'vyMilk', 'vyBarrow', 'vyDog', 'vyShed', 'vyTractor']), -s * (hw + 2.6), R.range(-5, 2), 1.7, a - s * PI / 2, .3);
    // a lamp by the way to the door
    if (R() < .7) { const p = spot(s * (1.7 + R() * .6), R.range(3, 4.4), .3, .5); if (p) { const w = a - s * PI / 2; stand('vyLamp', ...p, w); lamp(p[0] + sin(w) * .52, p[1] + 2.2, p[2] + cos(w) * .52, .7, 14); } }
    // the fence: both sides and the front, with a gap one walks through
    if (R() < .75) {
      const W = hw + 7, V = 9.5, rail = (u, v, t) => { const [e, f] = at(x, z, a, u, v); if (near.some(o => hypot(o[0] - e, o[1] - f) < o[2] + .5) || !spare(e, f, 1.2, .5, x - sin(a) * deep, z - cos(a) * deep, own)) return; const h = land.h(e, f), w = a + t; put('vyFence', e, h, f, w); solid(e, f, .14, 1.4, .95, w, h); };
      for (let v = -5; v < V - 1; v += 2.72) rail(s * W, v, PI / 2); for (let u = -W + 4; u < W - .5; u += 2.72) if (abs(u - s * 1.7) > 2.2) rail(u, V, 0);
    }
    // an old tree for the fruit
    for (let k = 0; k < 2; k++) if (R() < .6) { const p = spot(-s * (hw + R.range(3, 8)), R.range(-9, 7), 2, .5); if (p) st.trees.push([p[0], p[1], p[2], R.pick(['broad', 'young', 'broad']), R.range(.42, .66)]); }
    if (R() < .22) { const [e, f] = at(x, z, a, R.range(-2, 2), R.range(3, 6)); if (spare(e, f, .4, .3)) who(e, land.h(e, f), f, a + R() * TAU, R.pick(['idle', 'look', 'hip', 'behind'])); }
  }
  // out on the meadows: hay on its poles in rows, racks, a cart half full, cows with their bells and goats behind a fence
  function meadows(x, z, n) {
    near.length = 0; const find = (r, d0, d1, steep) => { for (let k = 0; k < 60; k++) { const w = R() * TAU, d = R.range(d0, d1), e = x + cos(w) * d, f = z + sin(w) * d; if (spare(e, f, r, steep)) return [e, f]; } return null; };
    const lay = (t, e, f, a, r, o) => { near.push([e, f, r]); c.plots.push([e, f, r + 1.5, .4]); stand(t, e, land.h(e, f) - .03, f, a, o); };
    for (let k = 0; k < 3; k++) { const p = find(6.5, 40, 150, .16); if (p) { const gx = land.h(p[0] + 3, p[1]) - land.h(p[0] - 3, p[1]), gz = land.h(p[0], p[1] + 3) - land.h(p[0], p[1] - 3), a = atan2(gx, gz); /* along the slope, so that it stands level */ lay('vyHarp', p[0], p[1], a, 6.2); solid(p[0], p[1], .3, 5, 4.6, a, land.h(...p)); } }
    for (let k = 0; k < 6; k++) { const p = find(8, 45, 190, .34); if (!p) continue; const w = R() * TAU, m = R.int(4, 7), row = R.int(1, 3); for (let j = 0; j < row; j++) for (let i = 0; i < m; i++) { const [e, f] = at(p[0], p[1], w, (i - (m - 1) / 2) * 3.4 + R.range(-.3, .3), (j - (row - 1) / 2) * 4.4 + R.range(-.3, .3)); if (!spare(e, f, .9, .45)) continue; const h = R() < .12 ? 'vyHayman2' : 'vyHayman'; lay(h, e, f, R() * TAU, 1, { s: R.range(.86, 1.08) }); solid(e, f, .45, .45, 1.8, 0, land.h(e, f)); } }
    for (const t of ['vyCart', 'vyTractor', 'vyCart']) { const p = find(3.2, 30, 120, .16); if (p) lay(t, p[0], p[1], R() * TAU, 2.8); }
    for (let k = 0; k < 2 + (n > 20); k++) { const p = find(9, 40, 170, .3); if (!p) continue; const m = R.int(4, 7), goats = R() < .3; for (let i = 0, j = 0; i < m && j < 60; j++) { const w = R() * TAU, d = R.range(0, 13), e = p[0] + cos(w) * d, f = p[1] + sin(w) * d; if (!spare(e, f, 1.4, .4)) continue; i++; const t = goats ? 'vyGoat' : R.pick(['vyCow', 'vyCow', 'vyCow2', 'vyCowLie']); lay(t, e, f, R() * TAU, 1.3); const h = land.h(e, f); solid(e, f, .8, .26, t === 'vyCowLie' ? .8 : goats ? .8 : 1.3, st.lists.get(t).at(-6), h); }
      const p2 = find(1.4, 30, 160, .2); if (p2) lay('vyTrough', p2[0], p2[1], R() * TAU, 1.2); }
  }
}

// ---- the roofs: terraces of wood that ride on the ridge, the wires of the telephone exchange from house to house, weather vanes, dovecotes, storks, cats
// The middle of the exchange, from where all wires come, and where its long line goes
const CENTRAL = [AT.central[0], AT.central[2]], SLOPE = (([x, , z], [u, , w]) => { const l = hypot(u - x, w - z); return [(u - x) / l, (w - z) / l]; })(place('central', 0, 0, 0), place('central', ...LONGLINE(1)));
function roofs({ C, c, R, put, solid, who, lamp, at, plan, st }) {
  // the ridge of every house: a point of it (x, z), its direction, from t0 to t1, its height, how steep it falls, what stands on it already (used)
  const ridges = new Map(), CELL = 12, key = (x, z) => floor(x / CELL) * 8192 + floor(z / CELL), tops = new Map();
  for (const p of C.prisms) {
    if (p.soft) continue; const s = p.slope, [a0, b0, a1, b1] = p.bb;
    for (let i = floor(a0 / CELL); i <= floor(a1 / CELL); i++) for (let j = floor(b0 / CELL); j <= floor(b1 / CELL); j++) { const k = i * 8192 + j, l = tops.get(k); l ? l.push(p) : tops.set(k, [p]); }
    if (!s || s.E.length !== 2 || !plan.district(p.poly[0][0], p.poly[0][1])) continue;
    const [a, b] = s.E, half = (a[2] + b[2]) / 2, m = (a[2] - b[2]) / 2, ux = -a[1], uz = a[0]; if (a[0] * b[0] + a[1] * b[1] > -.99 || half < 3 || half > 12 || s.k < .55 || s.k > 1.5) continue;
    let t0 = 1e9, t1 = -1e9; for (const [x, z] of p.poly) { const t = x * ux + z * uz; t0 = min(t0, t); t1 = max(t1, t); }
    const o = ridges.get(p.b); if (!o || t1 - t0 > o.t1 - o.t0) ridges.set(p.b, { x: a[0] * m, z: a[1] * m, ux, uz, t0, t1, y: s.y + s.k * half, k: s.k, yaw: atan2(-uz, ux), poly: p.poly, D: plan.district(p.poly[0][0], p.poly[0][1]), used: [] });
  }
  const list = [...ridges.values()], cells = new Map(); for (const q of list) { q.mx = q.x + q.ux * (q.t0 + q.t1) / 2; q.mz = q.z + q.uz * (q.t0 + q.t1) / 2; const k = key(q.mx, q.mz), l = cells.get(k); l ? l.push(q) : cells.set(k, [q]); }
  const round = function* (x, z, r) { const n = Math.ceil(r / CELL), i = floor(x / CELL), j = floor(z / CELL); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) yield* cells.get((i + a) * 8192 + j + b) ?? []; };
  // how high the houses reach at a point, their slopes measured as they are
  const height = (x, z) => { let h = 0; for (const p of tops.get(key(x, z)) ?? []) { if (!G.inside(p.poly, x, z)) continue; const s = p.slope; let y = p.y1; if (s) { let d = 1e9; for (const [a, b, e] of s.E) d = min(d, e - a * x - b * z); y = s.y + s.k * d; } h = max(h, y); } return h; };
  // chimneys, and the places where a hero may sit on a ridge, stay free
  const mark = (x, z, r, y) => { for (const q of round(x, z, 14)) { const e = abs((x - q.x) * q.uz - (z - q.z) * q.ux), t = x * q.ux + z * q.uz - (q.x * q.ux + q.z * q.uz); if (e < 1.9 && t > q.t0 - 1 && t < q.t1 + 1 && y > q.y - 1.2) q.used.push([t, r]); } };
  const stacks = C.props.get('stack') ?? [], tall = []; for (let i = 0; i < stacks.length; i += 9) { const [x, y, z, a, sx, sy] = stacks.slice(i, i + 6), top = y + 2.86 * sy; mark(x, z, .75 * sx, top); if (top > 15 && plan.district(x, z)) tall.push([x, top, z, a, sx]); }
  for (const [x, y, z] of C.perch) mark(x, z, .7, y); for (const [x, z, r] of st.keep ?? []) mark(x, z, r, 99);
  // a free stretch of the ridge, r metres to both sides of its middle
  const gap = (q, r, tries = 5) => { for (let k = 0; k < tries; k++) { const a = q.t0 + r + .35, b = q.t1 - r - .35; if (b < a) return null; const t = R.range(a, b); if (q.used.every(([u, s]) => abs(u - t) > r + s)) { q.used.push([t, r]); return [q.x + q.ux * t, q.y, q.z + q.uz * t]; } } return null; };
  c.racks = wires(); let deck = R.int(0, 2);
  for (const q of list) {
    const old = q.D === 'oldwall', p = R();
    if (p < (old ? .05 : q.D === 'station' ? .06 : .03) && q.k > .7 && q.k < 1.4) {
      const o = gap(q, LONG + .1); if (!o) continue; const [x, y, z] = o, a = q.yaw + (R() < .5 ? PI : 0), n = deck++ % 3, f = y + FLOOR, on = (u, v, h, hz, hx, w = 0, b = f) => solid(...at(x, z, a, u, v), hz, hx, h, a + w, b);
      put('vrTerrace' + 'ABC'[n], x, y, z, a); on(0, 0, .16, ACROSS, LONG, 0, f - .16); for (const s of [1, -1]) on(0, s * (ACROSS - .05), 1.05, .05, LONG); on(LONG - .05, 0, 1.05, ACROSS, .05); on(-LONG + .53, -.35, 2.1, .5, .46);
      const [e, g] = at(x, z, a, LONG - .29, ACROSS - .14); lamp(e, f + 1.7, g, .62, 12);
      const sit = (u, v, w, clip, h = 0) => { const [e, g] = at(x, z, a, u, v); who(e, f + h, g, a + w, clip); };
      if (n === 0) { if (R() < .7) sit(-.15, .3, PI / 2 + .3, 'sit'); if (R() < .6) sit(1.22, -.1, -PI / 2 - .2, 'sitPhone'); } else if (n === 1) { if (R() < .75) sit(.5, -.4, .7, 'look'); } else if (R() < .7) sit(R.range(-.4, 1.2), -.6, PI + R.range(-.3, .3), 'look');
      continue;
    }
    if (p > .925) { const s = R() < .5 ? q.t0 + .3 : q.t1 - .3; if (q.used.every(([u, r]) => abs(u - s) > r + .3)) { q.used.push([s, .3]); put('vrVane' + R.int(0, 2), q.x + q.ux * s, q.y - .04, q.z + q.uz * s, R() * TAU, { s: R.range(.85, 1.15) }); } }
    else if (p > .905) { const o = gap(q, .8); if (o) put('vrDoves', ...o, R() * TAU); }
    else if (p > .865) { const o = gap(q, .5); if (o) put(R() < .5 ? 'vrCat0' : 'vrCat1', o[0], o[1] + .04, o[2], q.yaw + (R() < .5 ? 0 : PI) + R.range(-.3, .3)); }
  }
  // a stork on the tallest chimneys, never two within two hundred metres
  tall.sort((a, b) => b[1] - a[1]); const nests = []; for (const [x, y, z, , s] of tall) { if (nests.length > 42) break; if (s > 1.7 || nests.some(n => hypot(n[0] - x, n[1] - z) < 170)) continue; nests.push([x, z]); put('vrStork', x, y - .03, z, R() * TAU); }

  // the wires: from the exchange outwards, from rack to rack. All racks of a line stand equally high, so the next house has to be about as high as the last, and nothing may be in between
  function wires() {
    const racks = [], [X, Z] = CENTRAL, taken = new Set();
    const free = q => { const t = (q.t0 + q.t1) / 2; for (const s of [0, .22, -.22, .36, -.36]) { const e = t + s * (q.t1 - q.t0); if (q.used.every(([u, r]) => abs(u - e) > r + .5)) return e; } return null; };
    const open = (a, b) => { for (let k = 1; k < 14; k++) if (height(a.x + (b.x - a.x) * k / 14, a.z + (b.z - a.z) * k / 14) > a.y + 1.35) return false; return true; };
    // the next house for a rack: about r metres from (x, z) in the direction (ux, uz), with its ridge between y0 and y1
    const next = (x, z, ux, uz, r, y0, y1, turn, from) => {
      let best = null, bs = 1e9;
      for (const q of round(x + ux * r, z + uz * r, r * .8)) {
        if (taken.has(q) || q.y < y0 || q.y > y1) continue; const t = free(q); if (t === null) continue; const e = q.x + q.ux * t, f = q.z + q.uz * t, d = hypot(e - x, f - z), a = ((e - x) * ux + (f - z) * uz) / d; if (d < r * .5 || d > r * 1.5 || a < turn) continue;
        const s = (1 - a) * 50 + abs(d - r) * .4; if (s < bs && (!from || open(from, { x: e, z: f }))) { best = { q, t, x: e, z: f, d, ux: (e - x) / d, uz: (f - z) / d }; bs = s; }
      }
      return best;
    };
    // several beginnings for every direction; the longest line is built
    const LINES = 16; for (let line = 0; line < LINES; line++) {
      const w = line / LINES * TAU + .1; let way = [], y = 0; if (cos(w) * SLOPE[0] + sin(w) * SLOPE[1] > .99) continue; /* there goes the long line to the lake */
      for (const r of [48, 58, 70]) for (const up of [.5, 1.2, -.1]) {
        let ux = cos(w), uz = sin(w), n = next(X, Z, ux, uz, r, 12, 24, .93); if (!n) continue; const h = n.q.y + up, l = [], mine = [];
        for (; n && l.length < 24;) {
          n.y = h; l.push(n); taken.add(n.q); mine.push(n.q); ux = ux * .72 + n.ux * .28; uz = uz * .72 + n.uz * .28; const d = hypot(ux, uz); ux /= d; uz /= d; n = next(n.x, n.z, ux, uz, 34, h - 2.4, h + .5, .8, n);
        }
        for (const q of mine) taken.delete(q); if (l.length > way.length) { way = l; y = h; }
      }
      for (const n of way) { taken.add(n.q); n.q.used.push([n.t, .6]); }
      // every rack turns its arms across the way the wires go
      way.forEach((a, k) => {
        const b = way[k + 1], e = a.ux + (b?.ux ?? a.ux), f = a.uz + (b?.uz ?? a.uz); put('vrPhone', a.x, y, a.z, atan2(-f, e)); put('vrPole', a.x, a.q.y - .05, a.z, atan2(-f, e), { sy: (y + 1.22 - a.q.y + .05) / 1.22, sx: 1, sz: 1 }); racks.push({ x: a.x, y, z: a.z, line, first: k === 0 });
        if (b) put('vrWires', a.x, y, a.z, atan2(b.ux, b.uz), { sx: .97, sy: 1, sz: b.d / 10 });
      });
    }
    return racks;
  }
}
