// Explore: no missions, only the world, its milestones, and a voice that asks now and then whether you have seen this yet.
// What there is, and when it counts, is written in milestones.js. Here it is watched (during a story too, without a word), ticked off, offered, and pointed out on the map.
import { here } from '../world/here.js'; import { VOICE } from './tales.js'; import { milesOf } from './milestones.js';
const { hypot, abs, min, max, round, atan2, PI } = Math, AFLOAT = ['boat', 'sail', 'longboat', 'matboat', 'dragonboat'], ROAD = ['car', 'bus', 'tuk'], LOOK = .2 /* seconds between two looks */, far = (a, b) => hypot(a.x - b.x, a.z - b.z);
const fresh = () => ({ t: 0, it: null, kind: '', way: 0, off: 0, air: 0, top: 0, n0: 0, swing: 0, row: 0, pit: 1e9, low0: null, wallT: 0, sun: 0, dawn: 0, tod: 0, had: null, steps: [], ...calm() });
// what is over in a moment: kept until the next look
const calm = () => ({ leap: 0, fast: 0, speed: 0, fall: 0, drop: 0, swung: 0, rowed: 0, horn: 0, launch: 0, ledge: 0, burst: 0, threw: 0, map: 0, cross: 0 });
// a part of this town has a signal mast; the villages around it (p0, p1 …) do not count
const town = (G, D) => !/^p\d/.test(D) && G.world.masts.some(o => o.D === D);
const count = (o, re) => Object.keys(o ?? {}).filter(k => re.test(k)).length, near3 = ({ x, y, z }, l, r) => l?.some(o => hypot(o.p.x - x, o.p.y - y, o.p.z - z) < r);
// the conditions of milestones.js. q: what has been noticed, n: the number that is asked for, d: what is saved
const WHEN = {
  roof: (q, n) => q.roof >= n, fast: (q, n) => q.fast * 3.6 >= n, leap: (q, n) => q.leap >= n, horn: q => q.horn, map: q => q.map, cross: q => q.cross,
  dawn: q => (q.dawn += q.sun) > .8, night: (q, n, { sky }) => sky.tod >= 20.5 || sky.tod < 4.5, noon: (q, n, { sky }) => sky.tod > 11.5 && sky.tod < 13 && !['rain', 'overcast', 'fog'].includes(sky.name),
  rain: (q, n, { sky, S, col }) => sky.name === 'rain' && sky.w.rain > .35 && !col.ray(S.p.x, S.p.y + 1.2, S.p.z, 0, 1, 0, 60, {}), fog: (q, n, { sky }) => sky.name === 'fog' && (sky.w.fog ?? 0) > .4 && q.up >= n,
  low: (q, n) => q.low >= n, drop: (q, n) => q.drop >= n, fall: (q, n) => q.fall >= n, speed: (q, n) => q.speed >= n,
  town: (q, n, G, d) => Object.keys({ ...d.been, ...d.seen }).filter(k => k[0] === 'd' && town(G, k.slice(1))).length >= n, photo: (q, n, G, d) => count(d.seen, /^v\d+$/) >= n, find: (q, n, G, d) => count(d.tok, /./) >= n, suit: (q, n, G) => G.save.suit > 0,
  swing: (q, n) => q.swung >= n, perfect: (q, n) => q.rowed >= n, launch: q => q.launch, ledge: q => q.ledge, wall: (q, n) => q.wall >= n, swoop: (q, n) => q.swoop >= n, trick: (q, n, G) => G.n.trick - q.n0 >= n,
  sail: (q, n) => q.sail >= n, fly: (q, n) => q.fly >= n, coat: (q, n) => q.coat >= n, shell: (q, n) => q.shell >= n, lift: (q, n) => q.lift >= n, still: (q, n) => q.still >= n, throw: q => q.threw, burst: q => q.burst, step: (q, n) => q.steps.length >= n,
  arc: (q, n, { pow }) => pow?.arc, flares: (q, n, { pow }) => pow?.shots.some(s => String(s.id)[0] === 'f'), stars: (q, n, { pow }) => pow?.wizard && pow.shots.length > 0, bell: (q, n, { pow }) => pow?.bells?.length > 0,
  smoke: (q, n, { pow, S }) => near3(S.p, pow?.fogs, 4.4), well: (q, n, { pow }) => pow?.well, hour: (q, n, { pow }) => pow?.hour > 0, spear: (q, n, { pow }) => pow?.beams?.length > 0, sun: (q, n, { pow }) => pow?.lit > .3 && pow.g > .98 };
// the hour and the weather somebody finds who is taken there: [hour, weather, the hour it runs on to while they watch]
const HOUR = { dawn: [5.4, 'golden', 7.25], night: [21.5, 'clear'], noon: [12.2, 'clear'], fog: [7.2, 'fog'], rain: [null, 'rain'] };
const DIR = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], PAUSE = { often: [45, 75], some: [100, 160] };

// how many of the milestones of a hero in a city are ticked off, and how many there are. For the first page: no city has to be open for it
export const tally = (save, land, hero) => {
  const a = save.all, l = land === 'meridian' ? a : a.lands?.[land], h = hero === 'halyard' ? a : a.heroes?.[hero], L = milesOf(land, hero);
  return [L.filter(m => (m.g === 'power' ? h?.can : l?.did)?.[m.id]).length, L.length]; };

export class Explore {
  constructor(G) {
    this.G = G; this.list = milesOf(here.id, G.who); this.by = Object.fromEntries(this.list.map(m => [m.id, m])); this.q = fresh(); this.voice = VOICE[here.id].radio;
    this.aim = null; this.news = []; this.wait = 0; this.next = 1e9; this.shy = 0; this.slow = 1; this.hold = 0; this.told = {}; this.last = []; this.t = 0; this.sat = -99; this.card = this.run = null; this.cars = {}; }
  has(m) { const d = this.G.save.d; return !!(m.g === 'power' ? d.can : d.did)[m.id]; }
  get got() { return this.list.filter(m => this.has(m)).length; }

  // ---- what happens: events of the hero, and once a frame whatever may be over in a moment
  on(e) {
    const { q } = this, t = e.type;
    if (t === 'attach') q.swung = max(q.swung, ++q.swing); else if (t === 'release') { q.row = e.perfect ? q.row + 1 : 0; q.rowed = max(q.rowed, q.row); }
    else if (t === 'perch') q.ledge = 1; else if (t === 'blink') q.steps.push(this.t); else if (t in q && ['launch', 'burst', 'map', 'cross'].includes(t)) q[t] = 1; }
  update(dt) {
    const { G, q } = this, { S, wheel: w } = G; this.t += dt; if (G.roam) { G.combat.hp = G.combat.max; this.show(dt); this.clock(dt); }
    if (G.cineOn || G.over || G.talk || G.hop || G.doings.on) { q.top = S.p.y; q.drop = q.way = 0; return; }
    if (w.on) {
      const { v } = w, sp = S.speed; if (q.it !== v.it) { q.it = v.it; q.kind = G.rides.kind?.(v.it) ?? v.kind; q.way = q.off = q.air = 0; this.sat = this.t; }
      q.way += sp * dt; q.off = (v.kind === 'cabin' ? sp > .5 : v.air) ? q.off + dt : 0; if (ROAD.includes(q.kind)) { q.fast = max(q.fast, abs(v.f)); q.air = v.air ? q.air + dt : 0; q.leap = max(q.leap, q.air); }
      if (v.kind !== 'cabin' && G.input.pressed('attack')) q.horn = 1; q.top = S.p.y; q.swing = 0; q.n0 = G.n.trick;
    } else {
      q.it = null; if (S.grounded) { q.top = S.p.y; q.swing = 0; q.n0 = G.n.trick; } else q.top = max(q.top, S.p.y);
      if (!S.locked) { q.drop = max(q.drop, q.top - S.p.y); q.fall = max(q.fall, -S.v.y); q.speed = max(q.speed, S.speed); } }
    if (G.n.trick < q.n0) q.n0 = 0; if ((q.t += dt) > LOOK) { this.look(q.t); q.t = 0; } }

  // ---- five times a second: how long something has been going on, and which milestones that makes
  look(t) {
    const { G, q } = this, { S, wheel: w, pow: W, sky } = G, p = S.p, st = w.on ? 'drive' : S.state, L = G.loads.held, run = (k, on) => { q[k] = on ? (q[k] ?? 0) + t : 0; }, wet = G.col.water(p.x, p.z);
    run('roof', S.grounded && S.on?.k === 'train' && hypot(S.on.vx, S.on.vz) > 5); for (const k of ['fly', 'sail', 'coat']) run(k, st === k); run('shell', !!W?.shell && !w.on); run('lift', L && (L.mass ?? 1) >= .8);
    run('low', wet > -90 && (w.on ? w.v.air && w.v.y - wet < 8 : !S.grounded && st !== 'wall' && S.feet - wet < 8) && S.speed > 12); q.up = S.feet - (here.land?.h(p.x, p.z) ?? 0); run('still', !w.on && S.grounded && S.speed < .15 && q.up > 40);
    if (st === 'wall') { q.low0 = min(q.low0 ?? p.y, p.y); q.wall = p.y - q.low0; q.wallT = 0; } else if ((q.wallT += t) > .6) { q.low0 = null; q.wall = 0; }
    if (st === 'coat') { q.pit = min(q.pit, p.y); q.swoop = p.y - q.pit; } else if (S.grounded || st === 'wall' || w.on) { q.pit = 1e9; q.swoop = 0; }
    if (q.had && !L && q.had.on === 'air' && q.had.v.length() > 8) q.threw = 1; q.had = L; q.steps = q.steps.filter(a => this.t - a < 3); q.sun = sky.tod > 5.6 && sky.tod < 7.2 && sky.tod - q.tod < .3 ? max(0, sky.tod - q.tod) : 0; q.tod = sky.tod;
    for (const m of this.list) if (!this.has(m) && this.met(m)) this.mark(m.id);
    Object.assign(q, calm()); if (this.aim) this.steer(t); }
  within(m) { const [x, y, z, r] = m.at, p = this.G.S.p; return hypot(p.x - x, p.y - y, p.z - z) < r && this.G.S.speed <= (m.max ?? 45); }
  // hidden places and things to do are ticked off by doings.js, which knows them better
  met(m) {
    const { G, q } = this; if (m.hide || m.when === 'done' || m.at && !this.within(m)) return false;
    if (m.ride) return G.wheel.on && [].concat(m.ride).includes(q.kind) && (m.for ? q.way >= m.for : q.off >= m.air);
    return m.when ? !!WHEN[m.when]?.(q, m.of ?? 1, G, G.save.d) : true; }
  // ticked off for good. Harmless if it is already, or if this hero has nothing of that name here
  mark(id) {
    const { G } = this, m = this.by[id], d = G.save.d; if (!m || this.has(m)) return; (m.g === 'power' ? d.can : d.did)[id] = 1; G.save.put(); G.world.dirty = true;
    if (!G.roam) return; if (this.aim?.m === m) this.stop(true); /* a hidden place shows its own card */ if (m.hide) this.full(); else this.news.push(m); }

  // over the border into the next land: that counts for the one that is left, and its card comes in the new one
  over() { const m = this.list.find(o => o.when === 'cross'); if (!m || this.has(m)) return null; this.mark(m.id); return this.G.roam ? { ...m, tag: `${this.got} of ${this.list.length}` } : null; }

  // ---- cards for what has just been ticked off: one after the other, and one for all if there are many
  show(dt) {
    const { G, news: l } = this; if ((this.wait -= dt) > 0 || !l.length || this.hello || G.cineOn || G.over || G.talk || G.hop) return void (l.length || this.caller(dt));
    const n = this.got, tag = `${n} of ${this.list.length}`, some = l.length > 2 ? l.splice(0) : [l.shift()], one = some[0]; this.wait = 1.8; G.audio.play('gate', { ui: 1, v: .5, r: 1.12 }); G.input.rumble(.15, .3, 90);
    G.ui.note(some.length > 1 ? { icon: 'tick', who: `${some.length} at once`, tag, text: some.map(m => m.n).join('. ') + '.', ms: 6500 } : { icon: 'tick', who: one.n, tag: one.tag ?? tag, text: one.say, ms: one.say ? 7000 : 4600 }); if (!l.length) this.full(); }
  full() { const { G } = this; if (this.got < this.list.length || this.done) return; this.done = true; G.later(2.4, () => { G.ui.banner(here.city, 'Nothing here is left that you have not seen'); G.audio.sting('level'); G.fx.confetti(G.S.p, 90); }); }

  // ---- going for one of them. how: 'go' takes the hero there at once, 'way' puts a marker on it. Answers false if there is nothing to be done about it now
  goal(id, how = 'way') {
    const { G } = this, m = this.by[id], { ui } = G; if (!m) return false; this.stop(true); if (G.mode === 'pause') { ui.tab = 0; G.setMode('play'); }
    if (m.when === 'map' || m.when === 'suit') { ui.tab = m.when === 'map' ? 0 : 3; ui.seen = false; G.setMode('pause'); return true; }
    const w = this.where(m); this.aim = { m, ...w, left: w ? 1e9 : 60 }; if (m.when === 'rain') this.weather(m); if (w) { this.pin(); if (how === 'go') this.go(); } this.track(); return true; }
  // what there is to go to: a vehicle, or a place { x, y, z }. Null for what can be done anywhere
  where(m) {
    const { G } = this, { world: W } = G, p = G.S.p, d = G.save.d, kinds = m.ride ?? m.near ?? (m.when === 'low' && !m.to ? AFLOAT : null), at = m.at ?? m.to, least = (l, o = p) => l.length ? l.reduce((a, b) => far(a, o) < far(b, o) ? a : b) : null;
    /* one that is needed at a certain place (then) comes from there */
    if (kinds) { const then = m.near && m.at ? { x: at[0], y: at[1], z: at[2] } : null, o = then ?? p, ride = then && this.start(m) || least([].concat(kinds).map(k => G.rides.near(k, o.x, o.z)).filter(Boolean), o); return ride && { ride, then }; }
    if (at) return { p: { x: at[0], y: at[1], z: at[2] }, r: m.at?.[3] ?? 0, to: m.to };
    if (m.when === 'town') { const q = least(W.masts.filter(o => town(G, o.D) && !d.been['d' + o.D] && !d.seen['d' + o.D])); return q && { p: { x: q.x, y: q.y, z: q.z }, D: q.D, r: 0 }; }
    if (m.when === 'photo') { const q = W.nearest('view'); return q && { p: { x: q.x, y: q.y, z: q.z }, view: W.views[q.i], r: 0, /* most of them are places with a good spot to look at them from */ to: this.list.find(o => o.to && o.at && !HOUR[o.when] && far({ x: o.at[0], z: o.at[2] }, q) < 160)?.to }; }
    if (m.when === 'find') { const q = least(W.tokens.map(([x, y, z], i) => ({ x, y, z, i })).filter(o => !d.tok[o.i])); return q && { p: { x: q.x, y: q.y, z: q.z }, r: 0, tok: q.i }; }
    if (m.when !== 'cross' || !here.edge) return null; /* the nearest side of this land */ const [a, b, c, e] = here.edge, l = [[p.x - a, a, p.z], [c - p.x, c, p.z], [p.z - b, p.x, b], [e - p.z, p.x, e]].reduce((q, r) => r[0] < q[0] ? r : q); return { p: { x: l[1], y: max(p.y, 40), z: l[2] }, r: 0, out: true }; }
  // the car for an empty road waits at its edge, a run-up before the place. It is the same one until somebody has driven off with it
  start(m) { const { rides: R } = this.G; if (m.near !== 'car') return null; if (R.extra.includes(this.cars[m.id])) return R.of(this.cars[m.id]); const c = this.cars[m.id] = m.from ? R.field(...m.from) : R.verge(m.at[0], m.at[2], m.run ?? 240); return c && R.add(c); }
  // where the marker of a goal is: on the vehicle, and once somebody sits in it at the place it is needed for
  spot(a) { return a.on && a.then ? a.then : a.ride ?? a.p; }
  // the marker: where it is comes from the vehicle as long as that moves. A hidden place is only marked roughly
  pin() {
    const { G, aim: a } = this, { m } = a, W = G.world, k = [...m.id].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 7) >>> 0, w = k % 628 / 100, off = m.hide && !this.has(m) ? 60 + k % 40 : 0;
    if (off) a.p = { x: a.p.x + Math.cos(w) * off, y: a.p.y, z: a.p.z + Math.sin(w) * off };
    const at = () => this.spot(a); a.pin = { id: 'aim', icon: 'mile', pin: true, up: a.ride ? 2.2 : 3, name: this.name(m), sub: '', get x() { return at().x; }, get y() { return at().y; }, get z() { return at().z; } }; W.pins.push(a.pin); W.dirty = true; }
  // once in a while: is it still there, is the hero on it, is the time up?
  steer(t) {
    const { G, aim: a } = this, { m } = a, d = G.save.d, on = G.wheel.on, close = !a.then || far(a.then, G.S.p) <= m.at[3]; if ((a.left -= t) < 0 || a.p && m.hide && far(a.p, G.S.p) < 45 || this.has(m) && (a.ride ? on && close : a.p && m.at && this.within(m))) return this.stop(true); if (a.p && !a.set && HOUR[m.when] && m.at && this.within(m)) this.weather(m);
    /* one more part of the town, one more find: on to the next. Out of the car again: the nearest one. But if it has to get somewhere it is needed again, as long as it is any good */
    const out = a.ride && !on && (a.then ? a.mine && (a.ride.it.dead || far(a.ride, G.S.p) > 300) : a.on); if (a.D && (d.been['d' + a.D] || d.seen['d' + a.D]) || a.tok !== undefined && d.tok[a.tok] || out) return void this.goal(m.id);
    if (a.then && on && !a.on) { a.ride = G.rides.of(G.wheel.v.it); a.mine = true; }
    if (a.pin && !a.ride && !m.at && a.to && !a.view && far(a.p, G.S.p) < 25) { this.unpin(); a.left = 120; }
    if (a.ride) { G.rides.hold(a.ride, 3); if (on !== !!a.on) { a.on = on; this.track(); } const see = !on || !close; if (a.pin.pin !== see) { a.pin.pin = see; a.pin.range = 0; G.world.dirty = true; } } }
  unpin() { const { G, aim: a } = this, l = G.world.pins, i = l.indexOf(a.pin); if (i >= 0) l.splice(i, 1); a.pin = null; G.world.dirty = true; }
  // away with the goal, its marker and its line on the screen
  stop(quiet) {
    const { G, aim: a } = this; if (!a) return; this.unpin(); this.aim = null; if (G.roam) G.ui.track('', ''); this.next = max(this.next, this.gap(.5));
    if (!quiet) { G.audio.play('back', { ui: 1 }); this.run = null; } }
  // straight there: beside the vehicle, or where the place shows itself best
  go() {
    const { G, aim: a } = this; if (!a) return; this.on({ type: 'map' }); if (a.ride) return G.rides.go(a.ride); const to = a.D ? [...G.world.masts.find(o => o.D === a.D).at] : a.to ?? this.stand(a.view ?? [, a.p.x, a.p.y, a.p.z, 0, 0]); if (!to) return;
    G.warp(to.slice(0, 3), () => { this.weather(a.m); if (to[4] !== undefined) G.cam.pitch = to[4]; }, to[3]); }
  // a dry spot in a place or from which it can be seen, for those that do not say where to stand. Null if there is none
  stand([, x, y, z, a, b]) {
    const { col } = this.G, o = {}; /* first on its own level: many hidden places are under a roof or high up, and whoever wants to go back wants to stand in them, not below */ if (!b) for (const r of [0, 1.5, 3, 5]) for (let i = 0; i < 12; i++) {
      const w = i * PI / 6, X = x + Math.sin(w) * r, Z = z + Math.cos(w) * r, f = col.floor(X, Z, y + 1.4, o).y; if (abs(f - y) < 1.8 && col.water(X, Z) <= f && col.clear(X, f, Z, .5) && abs(col.floor(X + .5, Z, f + 1, o).y - f) < .5) return [X, f + .02, Z, r ? atan2(x - X, z - Z) : undefined]; }
    for (const r of b ? [a + (b - a) * .35, a + (b - a) * .15, a + (b - a) * .7] : [0, 4, 9, 16]) for (let i = 0; i < 24; i++) {
      const w = i * PI / 12, X = x + Math.sin(w) * r, Z = z + Math.cos(w) * r, f = col.floor(X, Z, r ? max(col.floor(X, Z, 3).y, 0) + 3 : y + 3, o).y; if (col.water(X, Z) > f || !col.clear(X, f, Z, .6) || abs(col.floor(X + .6, Z, f + 1, o).y - f) > .5) continue;
      const dx = x - X, dy = y - f - 1.6, dz = z - Z, l = hypot(dx, dy, dz) || 1, h = b && col.ray(X, f + 1.6, Z, dx / l, dy / l, dz / l, l, o); if (h && h.t < l * .8) continue; return [X, f + .02, Z, r ? atan2(dx, dz) : undefined, r ? min(.5, atan2(dy, hypot(dx, dz)) * .5) : undefined]; }
    return null; }
  // sunrise, night, noon, fog or rain for the one who came for it. The clock waits a while, then goes on as set
  weather(m) {
    const { G } = this, h = HOUR[m.when]; if (!h) return; const { sky } = G; if (this.aim) this.aim.set = 1; if (m.when === 'night' && WHEN.night(0, 0, G)) return; if (h[0] !== null) { G.setTod(h[0]); G.P.flags.reset = 2; } sky.setWeather(h[1], h[0] !== null); sky.hold = 1; this.hold = 90; this.q.tod = sky.tod; this.run = h[2] ?? null; }
  // a sunrise in a few seconds. And when enough has been seen the day goes on the way it is set
  clock(dt) {
    const { G } = this, { sky } = G; if (this.run) { if (sky.tod < this.run) sky.tod += dt * .15; else this.run = null; } if (this.hold <= 0 || (this.hold -= dt) > 0) return; sky.hold = 0; if (G.set.sky !== 'change') sky.setWeather(G.set.sky); }

  // ---- the line in the corner while there is a goal: what, and where. Nothing about how
  name(m) { return m.hide && !this.has(m) ? 'A hidden place' : m.n; }
  track() { const a = this.aim, { ui } = this.G; if (a) ui.track(this.name(a.m), a.p || a.ride ? this.place(this.spot(a)) : ''); }
  place(o) { return here.names[here.place(o.x, o.z)] ?? ''; }
  // 240 m north-east, Lantern Rows
  line(o) {
    const p = this.G.S.p, d = far(o, p), up = o.y - p.y, at = this.place(o); if (d < 25) return abs(up) > 12 ? `${up > 0 ? 'Right above' : 'Right below'} you` : 'Very close';
    return `${d < 950 ? round(d / (d < 100 ? 5 : 10)) * (d < 100 ? 5 : 10) + ' m' : (d / 1000).toFixed(1) + ' km'} ${DIR[round(atan2(o.x - p.x, p.z - o.z) / PI * 4) + 8 & 7]}${at ? ', ' + at : ''}`; }

  // ---- the voice of the city. It only says what there is, and three cards put away in a row are an answer too
  // the settings have a new word on how often
  again() { this.next = min(this.next, 12); this.shy = 0; this.slow = 1; }
  gap(k = 1) { const [a, b] = PAUSE[this.G.set.calls] ?? PAUSE.some; return (a + this.G.R() * (b - a)) * k; }
  caller(dt) {
    const { G } = this, { ui } = G; if (G.set.calls === 'off' || this.aim || this.card || G.doings.on || G.mode !== 'play') return; if ((this.next -= dt) > 0) return;
    if (ui.notes.l.length || G.wheel.on && this.t - this.sat < 20) { this.next = 3; return; } const m = this.topic(); if (!m) { this.next = 60; return; } this.call(m); }
  // something that is still open: rather near than far, rather something else than last time, and nothing that was turned down a moment ago
  topic() {
    const p = this.G.S.p, l = this.list.filter(m => !this.has(m) && m.call && !(this.told[m.id] > this.t)).map(m => {
      const at = m.at, d = at ? far({ x: at[0], z: at[2] }, p) : 0, w = (at ? 1 / (1 + d / 700) : m.ride ? .8 : m.g === 'power' ? .45 : .3) * (this.last.includes(m.g) ? .3 : 1) * (this.told[m.id] ? .5 : 1) * (this.t < 200 && m.g === 'drive' ? 1.6 : 1); return [m, w]; });
    let r = this.G.R() * l.reduce((s, o) => s + o[1], 0); return l.find(o => (r -= o[1]) <= 0)?.[0] ?? l[0]?.[0]; }
  // what can be done about one of them, as [words, how] for goal(). w: where it is. Nothing at all if it is over and done with, or if there is none around
  offer(m, w = this.where(m)) {
    const at = w && (w.ride ?? w.p), sky = HOUR[m.when], was = this.has(m), tour = [['Take me there', 'go'], ['Show me the way', 'way']]; if (m.hide && !was) return [['Show me roughly', 'way']];
    if (m.when === 'map' || m.when === 'suit') return [[m.when === 'map' ? 'Open the map' : 'Show me', 'way']]; if (at) return sky ? [tour[0]] : w.tok === undefined && !w.out ? tour : [tour[1]];
    return m.when === 'rain' ? [['Let it rain', 'go']] : was || m.ride || m.near || ['town', 'photo', 'find'].includes(m.when) ? [] : [['I will try it', 'way']]; }
  call(m) {
    const { G } = this, w = this.where(m), at = w && (w.ride ?? w.p), o = this.offer(m, w); this.told[m.id] = this.t + 600; this.last = [m.g, this.last[0]]; if (!o.length) { this.next = 4; return; }
    /* just around the corner nobody has to be carried */ if (o[1] && far(at, G.S.p) < 150 && abs(at.y - G.S.p.y) < 80) o.splice(0, 2, ['Show me', 'way']); const [yes, no = null] = o.map(([t, how]) => [t, () => this.goal(m.id, how)]);
    G.audio.play('ring', { ui: 1, v: .8 }); G.input.rumble(.1, .3, 160);
    this.card = G.ui.note({ icon: 'call', who: m.who ?? this.voice, text: m.hide && m.call === undefined ? m.hide : m.call, sub: at ? (m.hide ? 'Somewhere around here' : this.line(at)) : '', yes, no, ms: 14000, end: h => this.answer(h) }); }
  answer(how) {
    const { G } = this; this.card = null; if (how === 'yes' || how === 'no') { this.shy = 0; this.slow = 1; } else if (how === 'x') this.shy++; else this.slow = min(2.5, this.slow * 1.35); this.next = this.gap(how === 'x' ? 1.4 * this.slow : this.slow);
    if (this.shy < 3) return; this.shy = 0; G.set.calls = 'off'; G.save.opt(); G.later(.6, () => G.ui.note({ icon: 'call', who: this.voice, text: 'All right, I will leave you in peace. Should you miss me: I am in the settings, under Calls.', ms: 7000 })); }

  // ---- play begins, in a story or here. What the story has already seen of the city is ticked off without much ado
  begin(left) {
    const { G } = this; this.q = fresh(); this.q.tod = G.sky.tod; this.news = left ? [left] : []; this.aim = this.card = null; this.hello = false; this.wait = 2.5; this.next = 25; this.shy = 0; this.slow = 1; this.done = this.got === this.list.length; if (!G.roam) return;
    for (const m of this.list) if (['town', 'photo', 'find'].includes(m.when) && !this.has(m) && this.met(m)) this.mark(m.id);
    if (G.set.met || G.set.calls === 'off') return; G.set.met = this.hello = true; G.save.opt();
    /* the cards for what has been ticked off wait until this one is gone */ G.later(2.2, () => { this.hello = G.roam; if (G.roam) G.ui.note({ icon: 'call', who: this.voice, text: 'Hello! No work today, the whole city is yours. Now and then I will call when something comes to my mind that is worth a look.', sub: 'Put three calls away in a row and I will keep quiet.', ms: 9000, end: () => { this.hello = false; } }); }); }
  // "Go there" for a sign on the map that is one of them (things to do and hidden places have ids of their own there)
  jump(id) { const m = this.by[id.replace(/^mile_/, '').replace(/^do_/, 'd_').replace(/^se_/, 's_')]; return m && (() => this.goal(m.id, 'go')); }
  // places for the big map: those of the list that are no secret
  mapinfo() { return this.list.filter((m, i, l) => m.at && !m.hide && m.when !== 'done' && !(HOUR[m.when] && l.some(o => o !== m && o.at && !HOUR[o.when] && hypot(o.at[0] - m.at[0], o.at[2] - m.at[2]) < 80))).map(m => ({ id: 'mile_' + m.id, icon: 'mile', x: m.at[0], y: m.at[1], z: m.at[2], up: 3, name: m.n, sub: m.call, range: 0, dim: this.has(m), jump: this.jump(m.id) })); }
}
