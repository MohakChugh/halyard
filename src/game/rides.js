// Everything in this city that can be driven: where it is, what it is called, and how to get right next to it. The map shows it, Explore sends people to it.
import { rng, clamp, kind } from '../core/util.js'; import { SPEC } from '../world/street.js'; import { SHAPE, model } from '../world/fleet.js';
import { PB, buildPrefab } from '../world/prefabs.js'; import { H } from '../hero/sim.js';
const { sin, cos, atan2, hypot, abs, min, max, floor, ceil, PI } = Math;
// what the legend of the map calls each kind
export const KINDS = {
  car: 'Cars', bus: 'Buses', tuk: 'Rickshaws', metro: 'Metros', rail: 'Trains', boat: 'Speedboats', sail: 'Sailing boats', ship: 'Ferries and ships',
  longboat: 'Longboats', matboat: 'Covered boats', dragonboat: 'Dragon boats', heli: 'Helicopters', jet: 'Jets', airliner: 'Airliners', cabin: 'Cable cars' };
const SHIP = { ferry: 'Ferry', tug: 'Tug', barge: 'Barge', cargo: 'Cargo ship' };
const NAME = {
  ...SHIP, boat: 'Speedboat', sail: 'Sailing boat', longboat: 'Longboat', matboat: 'Covered boat', dragonboat: 'Dragon boat', heli: 'Helicopter', jet: 'Jet', airliner: 'Airliner', gondola: 'Cable car',
  bus: 'City bus', tuk: 'Rickshaw', taxi: 'Taxi', sedan: 'Car', hatch: 'Small car', suv: 'Big car', coupe: 'Sports car', van: 'Van', truck: 'Truck' };
// a car at the kerb is known by its size only: there are no two alike
const typeOf = it => it.e ? Object.keys(SPEC).find(k => abs(hypot(SPEC[k].l, SPEC[k].w) - it.r) < .002) ?? 'sedan' : it.type ?? it.p;
const wheels = t => t === 'bus' || t === 'tuk' ? t : 'car';
// the kind of any vehicle in the game: a car of the traffic or at the kerb, a carriage, a boat, an aircraft, a cabin
export const kindOf = it => !it.ride || it.ride === 'car' ? wheels(typeOf(it)) : it.ride === 'train' ? it.p === 'metro' ? 'metro' : 'rail' : it.ride === 'boat' ? SHIP[it.p] ? 'ship' : it.p : it.ride;
// one vehicle, as the map and everybody else sees it. Where it is, is asked anew every time
class Ride {
  constructor(G, it, id) { this.G = G; this.it = it; this.id = id; this.kind = this.icon = kindOf(it); this.range = 0; this.ride = true; }
  get x() { return this.it.x; }
  get y() { return this.it.y ?? this.it.y0; }
  get z() { return this.it.z; }
  get name() { return this.it.t?.name ?? NAME[this.it.ride && this.it.ride !== 'car' ? this.it.p : typeOf(this.it)] ?? KINDS[this.kind]; }
  get moves() { const { it } = this; return !it.e && !it.still && !it.out && !(it.ext && !it.t); }
  // how high it is: the marker floats above it
  get up() { const { it } = this; return (it.e ? it.y1 - it.y0 : it.H ?? it.shape[0][4]) + 1.6; }
  // what it is and what it is doing, in one line
  get sub() {
    const { it, kind: k, G } = this, here = G.here, at = here.names[here.place(this.x, this.z)], out = this.moves;
    if (it.t) {
      const n = G.rides.next(it.t);
      return `${k === 'metro' ? 'A metro' : 'A train'}${n?.name ? `. Next stop: ${n.name}` : it.t.v < .1 ? ', waiting at its stop' : ', on its way'}. It waits for you there.`;
    }
    if (k === 'cabin') return 'Back and forth all day, high above everything.';
    if (k === 'bus') return out ? 'On its round. It stops when you come close.' : `Waiting at its stop with the doors open. ${at}.`;
    if (k === 'tuk') return out ? 'Always in a hurry. It stops when you come close.' : `Three wheels and no doors. Free to borrow. ${at}.`;
    if (k === 'car') return `Nobody needs it right now. Free to borrow. ${at}.`;
    if (it.ride === 'boat') return out ? 'Out on the water. It waits when you come close.' : `Tied up, with the key in it. ${at}.`;
    if (k === 'heli') return `${this.y > 15 && this.y - (here.land?.h(this.x, this.z) ?? 0) > 9 ? 'On a roof' : 'On its pad'}, ready to fly. ${at}.`;
    return `${k === 'jet' ? 'Small and very fast' : 'Very big and quite calm'}. ${at}.`;
  }
}
export class Rides {
  constructor(G) {
    this.G = G; this.KINDS = KINDS; this.kind = kindOf; this.known = new WeakMap(); this.n = 0; this.R = rng(7117);
    this.stops = null; this.extra = []; this.decks = {}; this.p = { x: 0, y: 0, z: 0 }; this.hit = {}; this.o = {};
  }
  // the same vehicle is always the same entry
  of(it) { let r = this.known.get(it); if (!r) this.known.set(it, r = new Ride(this.G, it, 'ride' + ++this.n)); return r; }
  // nobody else has it: it is on its own, or somebody left it standing
  free(it) { const { wheel } = this.G; return !it.hid && !it.keep && !it.dead && !wheel.own(it) && (it.t ? !it.t.ext : !it.ext || wheel.left.some(v => v.it === it && !v.gone && !v.sunk)); }
  // ---- everything there is: trains, boats, aircraft, cable cars, buses and rickshaws at their stops, what drives close by, and the cars at the kerb around the hero
  list() {
    const { G } = this, o = [], p = G.S.p;
    for (const t of G.rails.trains) { const it = t.cars[t.cars.length >> 1]; if (this.free(it)) o.push(this.of(it)); }
    for (const it of G.rails.items) if (it.ride && it.ride !== 'train' && it.ride !== 'car' && this.free(it)) o.push(this.of(it));
    for (const c of [...this.stands(), ...this.extra]) if (!c.keep && !c.dead) o.push(this.of(c));
    for (const c of G.traffic.cars) if (!c.stand && !c.rush && !c.load && (c.out ? this.free(c) : !c.keep && wheels(c.type) !== 'car')) o.push(this.of(c));
    for (const s of this.cars(p.x, p.z, 90, 6)) o.push(this.of(s));
    return o;
  }
  // what the maps show of it: all of it on the big one, the nearest few on the small one, unless a mission is on. Kinds that are switched off in the legend are on neither
  show(small, big, busy) {
    const { G } = this, p = G.S.p, off = this.off, l = this.list().filter(r => !off[r.kind]); big.push(...l); if (busy) return;
    const D = r => hypot(r.x - p.x, r.z - p.z); let n = 5, cars = 2;
    for (const r of l.filter(r => D(r) < 280).sort((a, b) => D(a) - D(b))) if (n && (r.kind !== 'car' || cars-- > 0)) { n--; small.push(r); }
  }
  // kinds nobody wants to see on the map
  get off() { return this.G.save.set.hide ?? {}; }
  // cars at the kerb in a piece of the map, one for each square of so many metres: always the same ones, wherever the piece begins
  squares(x0, z0, x1, z1, g) {
    const o = new Map(), c = (x, z) => hypot(x / g - floor(x / g) - .5, z / g - floor(z / g) - .5);
    for (const s of this.cars((x0 + x1) / 2, (z0 + z1) / 2, hypot(x1 - x0, z1 - z0) / 2, 1e9)) {
      const k = floor(s.x / g) * 4096 + floor(s.z / g), b = o.get(k); if (!b || c(s.x, s.z) < c(b.x, b.z)) o.set(k, s);
    }
    return [...o.values()].map(s => this.of(s));
  }
  // the marker that goes along with it. Null takes the marker away
  mark(r) { const { G } = this; G.way = r && { ride: r, get x() { return r.x; }, get y() { return r.y; }, get z() { return r.z; } }; G.world.dirty = true; }
  // the hero has got to the vehicle the marker is on: it waits a while, and the marker has done its work
  met(r) {
    const { G } = this, { it } = r, p = G.S.p, at = G.wheel.v; if (at && (at.it === it || it.t && at.tr === it.t)) return true; if (it.dead && !it.type) return true;
    if (hypot(r.x - p.x, r.z - p.z) > max(14, (it.L ?? it.r) + 5) || p.y < r.y - 6 || p.y > r.y + r.up + 12) return false;
    this.hold(r); return true;
  }
  // cars at the kerb around a place, the nearest first
  cars(x, z, r, most = 60, tuk) {
    const l = this.G.solids.near(x, z, r, []).filter(s => s.k === 'car' && hypot(s.x - x, s.z - z) < r && (tuk === undefined || (typeOf(s) === 'tuk') === tuk));
    return l.sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z)).slice(0, most);
  }
  // ---- where buses wait: at some of the bus shelters, far enough from each other. In the city with rickshaws some of those too
  stands() {
    if (this.stops) return this.stops;
    const { G } = this, l = this.stops = [], a = [...G.st.lists].flatMap(([k, v]) => kind(k) === 'shelter' ? v : []), [X, , Z] = G.here.start, at = [];
    for (let i = 0; i < a.length; i += 9) at.push([a[i], a[i + 2]]);
    at.sort((p, q) => hypot(p[0] - X, p[1] - Z) - hypot(q[0] - X, q[1] - Z));
    for (const [x, z] of at) if (l.length < 10 && !l.some(c => hypot(c.x - x, c.z - z) < 560)) { const c = this.kerb('bus', x, z, 26); if (c) l.push(c); }
    if (G.traffic.dyn.tuk) for (const [x, z] of at) if (l.length < 20 && !l.some(c => c.type === 'tuk' && hypot(c.x - x, c.z - z) < 480)) { const c = this.kerb('tuk', x, z, 60); if (c) l.push(c); }
    return l;
  }
  // a free place at the kerb of the nearest street that is wide enough, with a car for it. It joins the traffic when somebody comes near
  kerb(type, x, z, far = 260) {
    const { G } = this, T = G.traffic, { l: L, w: W, h } = SPEC[type]; let b = null, bd = far;
    for (const s of T.segs) {
      const r = s.r, m = clamp((x - r.ax) * r.ux + (z - r.az) * r.uz, s.a, s.b);
      if (s.deep || s.L < 30 || r.w < (type === 'bus' ? 12 : 9) || !s.lanes.length || hypot(r.ax + r.ux * m - x, r.az + r.uz * m - z) > bd + r.w) continue;
      for (const o of [1, -1]) {
        const e = o * (r.w / 2 - W - .12), f = s.two ? o : s.dir;
        for (let t = s.a + 10 + L; t < s.b - 10 - L; t += 2) {
          const [X, Z] = T.pos(s, t, e), d = hypot(X - x, Z - z); if (d >= bd || !this.room(X, Z, r.ux, r.uz, L, W)) continue;
          bd = d; b = { x: X, z: Z, yaw: atan2(r.ux * f, r.uz * f) };
        }
      }
    }
    return b && { type, ...b, y: .012, home: b, L, W, H: h, stand: 1, tint: T.tint(type, this.R), ext: 1, out: 1, v: 0, brake: 0, turn: null, nxt: null };
  }
  // the same for the open country: a car at the edge of the nearest road there. With a run-up it stands that many metres before the place, and looks at it. Less than 0: on the other side of it
  verge(x, z, run = 0, far = 2600) {
    const { G } = this, R = G.here.ways, { l: L, w: W } = SPEC.sedan, q = {}; let b = null, bd = far;
    for (const l of R?.list ?? []) if (l.kind === 'road') for (let s = 40; s < l.len - 40; s += 20) { R.pos(l, s, 0, q); const d = hypot(q.x - x, q.z - z); if (d < bd) { bd = d; b = [l, s]; } }
    if (b) for (const dir of run < 0 ? [-1, 1] : [1, -1]) for (let k = 0; k < 9; k++) {
      const [l] = b, s = b[1] - dir * (abs(run) + k * 12); if (s < 30 || s > l.len - 30) continue;
      const { x: X, y, z: Z, yaw, pitch, over } = R.pose(l, s, 1.4, (l.h - W - .15) * dir, dir, {}); if (over === 2 || !this.room(X, Z, sin(yaw), cos(yaw), L, W, y + .2)) continue;
      return this.parked(X, y, Z, yaw, pitch);
    }
    return null;
  }
  // and one that waits on open ground, looking that way
  field(x, z, yaw) { const { col } = this.G, n = sin(yaw), c = cos(yaw), a = SPEC.sedan.l * .7, h = d => col.floor(x + n * d, z + c * d, col.base(x, z) + 3, this.o).y, f = h(a), b = h(-a); return this.parked(x, (f + b) / 2, z, yaw, -atan2(f - b, a * 2)); }
  parked(x, y, z, yaw, pitch) { const { l: L, w: W, h: H } = SPEC.sedan, home = { x, y: y + .02, z, yaw, pitch }; return { type: 'sedan', ...home, home, L, W, H, stand: 1, tint: this.G.traffic.tint('sedan', this.R), ext: 1, out: 1, v: 0, brake: 0, turn: null, nxt: null }; }
  // it is there from now on, until somebody drives off with it. The oldest one goes when there are too many
  add(c) { this.extra.push(c); if (this.extra.length > 6) this.extra.shift().stand = 0; return this.of(c); }
  // nothing stands there yet: no other car, no pillar, no other bus
  room(x, z, ux, uz, L, W, y = .1) {
    const { G } = this, l = G.solids.near(x, z, L + 1, []);
    for (let a = -L - .5; a <= L + .5; a += 1) {
      const X = x + ux * a, Z = z + uz * a;
      for (const s of l) { let d = -9; for (const e of s.e) d = max(d, e[0] * X + e[1] * Z - e[2]); if (d < W + (s.k === 'car' ? .25 : -.1)) return false; }
      if (!G.col.clear(X, y, Z, W)) return false;
    }
    return ![...this.stops ?? [], ...this.extra].some(c => hypot(c.x - x, c.z - z) < c.L + L + 2);
  }
  // ---- once in a while: whoever waits near the hero is really there, and what the marker is on waits for the one who comes for it
  update() {
    const { G } = this, T = G.traffic, p = G.S.p, all = this.stops ? [...this.stops, ...this.extra] : this.stands();
    for (const c of all) {
      const d = hypot(c.x - p.x, c.z - p.z); if (d < 250) this.wake(c);
      // taken away: another one comes when nobody looks
      if (!c.dead && (hypot(c.home.x - c.x, c.home.z - c.z) < 40 || c.keep || hypot(c.home.x - p.x, c.home.z - p.z) < 160)) continue;
      const l = this.extra.includes(c) ? this.extra : this.stops, i = l.indexOf(c); c.stand = 0;
      if (l === this.extra) l.splice(i, 1); else l[i] = { ...c, ...c.home, tint: T.tint(c.type, this.R), y: .012, stand: 1, keep: 0, dead: false, pitch: 0, roll: 0, v: 0, hold: 0 };
    }
    const w = G.way?.ride; if (w && hypot(w.x - p.x, w.z - p.z) < (w.it.t ? 1e9 : 90)) this.hold(w, 3);
    // cars that stand on a country road: the others go round them (world/lands/movers.js)
    if (G.here.ways) G.rails.rest = T.cars.flatMap(c => { const o = c.ext && abs(c.v) < .5 && G.rails.on(c.x, c.y, c.z); return o ? { ...o, L: c.L, W: c.W, own: c === G.wheel.v?.it } : []; });
  }
  // a bus or rickshaw at its stop is part of the traffic only while somebody is near; one that has driven out of sight is there again
  wake(c) { const { cars } = this.G.traffic; if (!cars.includes(c)) { if (c.stand) c.ext = c.out = 1; c.dead = false; this.G.traffic.enter(c); } }
  // it stays where one can get in for so many seconds: a car stands, a boat lies still, a train that has stopped keeps its doors open
  hold(r, s = 20) {
    const { rails: R, traffic: T } = this.G, it = r.it;
    if (it.t) { if (it.t.wait > 0) it.t.wait = max(it.t.wait, s); } else if (it.e) return;
    else if (it.type) it.hold = T.time + s;
    else if (it.ride === 'cabin') { for (const o of R.items) if (o.ride === 'cabin' && o.li === it.li) o.hold = R.time + s; }
    else it.hold = R.time + s;
  }
  // ---- trains: where they stop next. n: how many stops further on
  halts(t) {
    const l = [...new Set([t.lo, ...t.stops, t.hi])], d = s => (s - t.s) * t.dir;
    return [...l.filter(s => d(s) > -3).sort((a, b) => d(a) - d(b)), ...l.filter(s => d(s) <= -3).sort((a, b) => d(b) - d(a))];
  }
  next(t) { const s = this.halts(t)[0]; return t.l?.stops.reduce((a, b) => abs(b.s - s) < abs(a.s - s) ? b : a); }
  // another train stands there, or is about to
  taken(t, s) { return this.G.rails.trains.some(o => o !== t && o.l && o.l === t.l && o.dir === t.dir && abs(o.s - s) < o.H + t.H + 25); }
  // ---- the best one to send somebody to: near, and rather one that stands still. Buses and rickshaws come to the nearest road when there is none around
  near(kind, x, z) {
    const T = this.G.traffic, D = r => hypot(r.x - x, r.z - z) + (r.moves && !r.it.t ? 250 : 0), road = kind === 'bus' || kind === 'tuk' || kind === 'car';
    const l = this.list().filter(r => r.kind === kind); if (kind === 'car' || kind === 'tuk') for (const s of this.cars(x, z, 260, 5, kind === 'tuk')) l.push(this.of(s));
    l.sort((a, b) => D(a) - D(b)); if (road && (!l[0] || D(l[0]) > 260) && (kind !== 'tuk' || T.dyn.tuk)) {
      const c = this.kerb(kind === 'car' ? 'sedan' : kind, x, z, 400) ?? (kind === 'car' ? this.verge(x, z) : null); if (c) return this.add(c);
    }
    for (const r of l.slice(0, 6)) if (road || r.it.t || r.it.ride === 'boat' || this.spot(r)) return r;
    return null;
  }
  // ---- everything solid around a place, also where the hero is not
  solid(x, z, r) {
    const { G } = this, o = G.solids.near(x, z, r, []), wood = []; G.here.ways?.curbs(x, z, r, o); G.traffic.boxes(x, z, r, o); G.rails.boxes(x, z, r, o);
    G.flora?.solids(x, z, r, wood);
    for (const [X, Z, w, top, foot] of wood) o.push({ e: [[1, 0, X + w * .8], [-1, 0, w * .8 - X], [0, 1, Z + w * .8], [0, -1, w * .8 - Z]], y0: foot, y1: top, tree: 1 });
    return o;
  }
  // how it lies: middle, direction, half length and width, height, middle of its body along its length
  pose(it) {
    if (it.e) {
      const [n, c, l] = it.e[0], w = it.e[2];
      return { x: it.x, y: it.y0, z: it.z, yaw: atan2(n, c), L: l - n * it.x - c * it.z, W: w[2] - w[0] * it.x - w[1] * it.z, H: it.y1 - it.y0, m: 0 };
    }
    const s = it.shape?.[0], S = SPEC[it.type]; return { x: it.x, y: it.y, z: it.z, yaw: it.yaw, L: s?.[1] ?? it.L, W: s?.[2] ?? it.W, H: s?.[4] ?? it.H, m: s?.[0] ?? S.m };
  }
  // where one can stand on it: its model, looked at from above, is level with the box one walks on there, and a step around is neither water nor anything tall.
  // (A bow is narrower than the box, and a load lies on top of it.) The best places first: roomy, free ahead and behind, rather in front, but not
  // far out, where a long ship goes up and down. Worked out once for each model: [along it, to its right]
  deck(p) {
    if (this.decks[p]) return this.decks[p];
    // built once more for this: phones keep no copy of a model that is on the graphics chip
    const f = model(p), pb = new PB(), { P: V, I } = f.call ? (f(pb), pb.data()) : buildPrefab(f), [m, L, W, , T] = SHAPE[p][0];
    // a grid of 40 cm: how much higher than the box the model is there
    const g = .4, w = ceil(W / g), l = ceil(L / g), n = 2 * l + 1, up = new Float32Array((2 * w + 1) * n).fill(-9);
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, X = V[c] / g, Z = (V[c + 2] - m) / g;
      const ax = V[a] / g - X, az = (V[a + 2] - m) / g - Z, bx = V[b] / g - X, bz = (V[b + 2] - m) / g - Z, D = ax * bz - az * bx; if (abs(D) < 1e-6) continue;
      const x0 = max(-w, ceil(X + min(ax, bx, 0))), x1 = min(w, floor(X + max(ax, bx, 0))), z0 = max(-l, ceil(Z + min(az, bz, 0))), z1 = min(l, floor(Z + max(az, bz, 0)));
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const u = ((x - X) * bz - (z - Z) * bx) / D, v = ((z - Z) * ax - (x - X) * az) / D, k = (x + w) * n + z + l;
        if (u >= -1e-6 && v >= -1e-6 && u + v < 1.00001) up[k] = max(up[k], u * V[a + 1] + v * V[b + 1] + (1 - u - v) * V[c + 1] - T);
      }
    }
    const at = (x, z) => abs(x) > w || abs(z) > l ? -9 : up[(x + w) * n + z + l], all = [], best = [];
    const room = (x, z, r, most) => { let q = 0; for (let a = x - r; a <= x + r; a++) for (let b = z - r; b <= z + r; b++) { const h = at(a, b); if (h > -.3 && h < most) q++; } return q; };
    for (let x = -w; x <= w; x++) for (let z = -l; z <= l; z++) if (room(x, z, 0, .22) && room(x, z, 1, .6) === 9) {
      let q = room(x, z, 3, .22) + 4 * z / l - 3 * abs(x) / w - 1.7 * min(1, 11 / L) * abs(z) * g; for (let s = 3; s < 14; s++) q += (at(x, z - s) < 1.2 ? 3 : 0) + (at(x, z + s) < 1.2 ? 2 : 0);
      all.push([q, m + z * g, -x * g]);
    }
    for (const [, a, b] of all.sort((p, q) => q[0] - p[0])) if (best.length < 6 && !best.some(q => hypot(q[0] - a, q[1] - b) < 1.2)) best.push([a, b]);
    return this.decks[p] = best;
  }
  // places beside it worth a try, the best first: [along it, to its right, how far below and above its own floor the ground may be, whether that is on top of it]
  places(kind, { L, W, H, m }, moves, p) {
    const o = [], both = (a, b, lo, hi) => o.push([a, b, lo, hi], [a, -b, lo, hi]);
    // on its own top, not on a quay or another boat that reaches over it; far from the middle it goes up and down
    const deck = () => { const d = this.deck(p); for (const [a, b] of d.length ? d : [0, .3, -.3, .55, -.55].map(a => [m + a * L, 0])) o.push([a, b, H - .35 - .06 * abs(a), H + .35 + .06 * abs(a), 1]); };
    if (kind === 'car' || kind === 'bus' || kind === 'tuk') {
      for (const b of [.7, 1, 1.35]) for (const a of [.1, .45, -.35, .75, -.7]) both(m + a * L, W + b, -.9, .9);
      for (const b of [.9, 1.3]) for (const g of [1, -1]) o.push([m + g * (L + b), 0, -.9, .9]);
      o.push([m, 0, .4, H + .3, 1]);
    } else if (kind === 'heli') { for (const a of [1, 0, 2.2, -1.5]) for (const b of [2.1, 2.6, 3.3]) both(a, b, -1, 1); o.push([m + L + 1.4, 0, -1, 1]); deck(); }
    else if (kind === 'jet' || kind === 'airliner') { for (const a of [.62, .8, .45, .3, -.7]) for (const b of [1.6, 2.4]) both(a * L, W + b, -1, 1); deck(); }
    else if (kind === 'metro' || kind === 'rail') {
      for (let b = .7; b < 2.8; b += .3) for (const a of [0, 3, -3, 6, -6]) both(a, W + b, .2, 1.6);
      for (let b = .7; b < 2.8; b += .4) for (const a of [0, 5, -5]) both(a, W + b, -2, .2);
    } else if (kind === 'cabin') { for (const b of [1, 1.6, 2.1]) for (const a of [0, 1.5, -1.5]) both(a, W + b, -1.6, 1.8); deck(); }
    else {
      if (!moves) for (let r = .6; r < 3.3; r += .45) for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; o.push([cos(a) * (L + r) * (abs(cos(a)) > .3 ? 1 : .6), sin(a) * (W + r), -.4, 3.3]); }
      deck();
    }
    return o;
  }
  // the first of these where one can stand and gets the offer to get in: firm ground (not the corner of a boat), dry feet, nothing in the way, and nothing else closer.
  // Next to a car rather on the pavement than in the road
  spot(r) {
    const { G } = this, { it, kind } = r, { col, S, wheel, world } = G, P = this.pose(it), n = sin(P.yaw), c = cos(P.yaw), road = kind === 'car' || kind === 'bus' || kind === 'tuk';
    const near = [], old = col.dyn, was = S.p.clone(); let best = null, rank = 9;
    const every = this.solid(P.x, P.z, P.L + 9), land = every.filter(b => !b.car); for (const a of world.acts) if (a !== wheel.door && hypot(a.x - P.x, a.z - P.z) < P.L + 14) near.push(a);
    for (const [a, b, lo, hi, top] of this.places(kind, P, r.moves, it.p)) {
      col.dyn = top ? every : land; const x = P.x + n * a - c * b, z = P.z + c * a + n * b, f = col.floor(x, z, P.y + hi, this.o).y; col.dyn = every;
      if (f < P.y + lo || col.water(x, z) > f + .05 || col.floor(x, z, f + 1.9, this.o).y > f + .05) continue;
      const p = this.p; p.x = x; p.y = f + H; p.z = z; col.push(p, .4, f + .5, this.hit);
      if (hypot(p.x - x, p.z - z) > .2 || near.some(q => hypot(q.x - x, q.z - z) < min(q.r, 3.1) + .2 && abs(f - q.y) < (q.h ?? 2.6) + 1)) continue;
      S.p.set(x, f + H, z); const q = wheel.find(); if (!q || q[1] !== it && !(it.t && q[1].t === it.t)) continue;
      const k = !road ? 0 : !b ? abs(a) > P.L ? 2 : 3 : f > P.y + .1 ? 0 : 1; if (k >= rank) continue;
      // looking at it, and a little ahead
      const dx = P.x - x, dz = P.z - z, d = hypot(dx, dz) || 1, on = f > P.y + .3 && abs(b) < P.W && abs(a - P.m) < P.L; rank = k;
      best = [x, f + .02, z, on ? P.yaw : atan2(dx / d * .75 + n * .5, dz / d * .75 + c * .5)]; if (!k) break;
    }
    S.p.copy(was); col.dyn = old; return best;
  }
  // ---- right beside it, so that one can get in at once: [x, y, z, direction]. A train is first held at its next stop, a boat under way lies still and one stands on its deck
  there(r) {
    const { G } = this, { it } = r, t = it.t; if (it.type) this.wake(it);
    if (t) {
      const was = [t.s, t.v, t.wait, t.last];
      for (const s of this.halts(t)) { if (this.taken(t, s)) continue; t.s = t.last = s; t.v = 0; t.wait = 25; G.rails.pull(t); const at = this.spot(r); if (at) return at; }
      [t.s, t.v, t.wait, t.last] = was; G.rails.pull(t); return null;
    }
    this.hold(r); if (it.type && !it.out) this.aside(it); else if (r.moves) it.w = 0;
    // under a low bridge there is no room on its deck, and another ship would run it down: then it sails on, in the dark, until it has the water to itself
    const free = () => !(r.moves && !it.type && G.rails.items.some(o => o !== it && o.ride === 'boat' && !o.still && hypot(o.x - it.x, o.z - it.z) < it.L + o.L + 8)) && this.spot(r), T = G.traffic; let at = free();
    if (!at && r.moves && !it.type) { it.hold = 0; for (let i = 0; i < 40 && !at; i++) { for (let k = 0; k < 10; k++) G.rails.update(.1, G.P.camera.position, null); at = free(); } at ||= this.spot(r); if (at) { this.hold(r); it.w = 0; } }
    if (at || !it.type) return at || null;
    // others stand in the way: they are gone before anybody looks
    T.cars = T.cars.filter(q => q === it || q.keep || q.out || hypot(q.x - it.x, q.z - it.z) > 14); return this.spot(r);
  }
  // a bus or rickshaw on its way draws up in the lane next to the kerb
  aside(c) {
    const T = this.G.traffic; if (c.turn) return;
    const l = c.s.lanes.map((q, i) => [q, i]).filter(([q]) => q.f === c.f).sort((a, b) => b[0].o * c.f - a[0].o * c.f)[0]; if (l[1] === c.l) return;
    c.l = l[1]; T.place(c); T.cars = T.cars.filter(q => q === c || q.keep || hypot(q.x - c.x, q.z - c.z) > 12);
  }
  // travel there. A story mission has to be finished or left first: then nothing happens, and whoever asked says so
  go(r) {
    const { G } = this, q = G.quests.cur; if (q && !q.def.free) { G.audio.play('back', { ui: 1 }); G.ui.toast('Finish or leave the job first'); return false; }
    const safe = G.safe; G.ui.tab = 0; G.setMode('play'); G.explore.on({ type: 'map' });
    const to = () => { const at = this.there(r); if (!at) G.ui.toast('No room beside it right now. Try the next one'); return at; };
    G.warp(to, () => { this.hold(r); if (r.moves && !r.it.t && !r.it.type) G.safe = safe; /* nobody is brought back onto a deck that has sailed on */ });
    return true;
  }
  // while somebody looks at the big map everything on it moves on: the traffic, trains, boats and cabins. Not while a job is on, or beside the hero. Whoever waits for the hero goes on waiting
  drift(dt) {
    const { G } = this, { S, rails: R, traffic: T, P: { camera: c } } = G, p = S.p; if (G.quests.cur || G.wheel.on || S.on || G.hop || G.over) return;
    const eye = this.eye ??= { d: S.f.clone() }, { d } = eye; c.getWorldDirection(d); eye.x = c.position.x; eye.y = c.position.y; eye.z = c.position.z; eye.fx = d.x; eye.fz = d.z;
    for (const o of T.cars) if (o.hold > T.time) o.hold += dt; T.update(dt, p, eye, S.state === 'ground' ? p : null);
    for (const o of R.items) if (o.ride && !o.still && abs(o.x - p.x) < o.L + 16 && abs(o.z - p.z) < o.L + 16) return;
    R.update(dt, c.position, null);
  }
}
