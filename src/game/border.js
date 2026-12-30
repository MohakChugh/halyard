// Where one land ends and the next one begins. A quiet line says what lies ahead, the air thickens to cloud or sea fog, and behind it is the next land:
// with the same speed and direction, in the same vehicle. Boats come in from the sea; roads and railways go through a tunnel (world/lands/mouths.js) and come out of
// one there. During a job of the story everybody turns back as before.
import { PLACES } from './cast.js';
import { Bank } from './bank.js';
import { here } from '../world/here.js';
import { PLACE, beyond, port, apart, toWorld } from '../world/atlas.js';
import { U } from '../render/glsl.js';
import { clamp, damp, lerp, smooth, angDiff } from '../core/util.js';

const { sin, cos, atan2, hypot, min, max, abs, round, sqrt, PI } = Math, KEY = 'halyard.cross', TOP = 1290 /* nobody flies higher than 1400 */;
const PLANE = { jet: 1, airliner: 1 }, AIR = { jet: 1, airliner: 1, heli: 1 };
const LAMP = { hanlu: [.86, 1, 1.04], carillon: [1, .6, .25], valdorne: [1, .8, .54], ravipura: [1, .74, .42], meridian: [1, .86, .62] }; // colour of the lamps in the tunnels: glow() in world/tunnel.js
export const km = m => m < 950 ? `${max(50, round(m / 50) * 50)} m` : `${m < 9950 ? (m / 1000).toFixed(1) : round(m / 1000)} km`;

export class Border {
  constructor(G) {
    this.G = G; this.k = 0; this.out = {}; this.going = false; this.at = null; this.vx = this.vz = 0; this.said = ''; this.t = this.shut = 0; // shut: seconds for which nobody gets over
    this.bank = new Bank(G); this.el = document.getElementById('ahead'); if (this.el) return;
    this.el = document.createElement('div'); this.el.id = 'ahead'; this.el.className = 'sh'; this.el.append(document.createElement('b'), document.createElement('span')); G.ui.hud.append(this.el);
  }

  // ---- on the way there
  update(dt) {
    const { G } = this, { S, wheel, cam, quests } = G, v = wheel.v, o = v ? v.it : S.p, e = here.edge;
    this.dusk(G.P.camera.position); if (!e || this.going) return;
    // how fast whatever carries the hero really moves, whoever steers it
    if (this.at && dt > 0) { const x = (o.x - this.at[0]) / dt, z = (o.z - this.at[1]) / dt; if (hypot(x, z) < 400) { this.vx = damp(this.vx, x, 8, dt); this.vz = damp(this.vz, z, 8, dt); } }
    this.at = [o.x, o.z];
    const sp = hypot(this.vx, this.vz), look = cam.yaw, hx = sp > 2 ? this.vx / sp : sin(look), hz = sp > 2 ? this.vz / sp : cos(look);
    const job = !!quests.cur && !quests.cur.def.free, kind = v ? v.kind : S.grounded && !S.on ? 'foot' : 'air', d = this.ahead(o.x, o.z, hx, hz);
    if (this.shut > 0) this.shut -= dt; const no = this.shut > 0; here.open = !job && !no; if (!no) here.why = 'The next land can wait until this job is done'; // the old wall: moves.js and drive.js
    // a road or a railway that leads into the next land: no haze, no cloud, one is over before the tunnel gets dark
    const calm = !G.hop && !G.over && !G.talk, roof = !v && S.on?.k === 'train', g = calm && (!v || v.kind === 'car' || v.tr) ? this.tube(roof ? S.on : o, hx, hz, dt) : null, deep = g ? -this.left : 0;
    if (g && !here.open && deep > 100 && !v?.tr && !roof) { this.turn(); G.ui.toast(here.why, 'Turning back'); }
    if (g && here.open && deep > (roof ? 2 /* there is little room for a head up there */ : kind === 'foot' ? 30 : 60)) return this.go({ to: g.to, x: g.at[0], z: g.at[1], far: g.far, g, roof: roof ? S.on.t.cars.indexOf(S.on) : -1 }, 'tube', sp);
    const free = here.open && calm && !g && !v?.tr && !roof && v?.kind !== 'cabin', far = max(1500, sp * 16);
    const near = free && d < far, reach = clamp(sp * 7, 240, 1100), goal = free ? .999 * smooth(reach, 0, max(0, d)) : 0;
    const sure = this.next && this.k > .3 && hx * this.hx + hz * this.hz > .9; // in the clouds it stays the land that was named, as long as the course does
    if (near && (this.t -= dt) <= 0 && !sure) { this.t = .5; this.hx = hx; this.hz = hz; this.next = this.to(o.x + hx * max(0, d), o.z + hz * max(0, d), hx, hz, kind); }
    if (!near) this.t = 0; else if (!this.on) { G.veil.ready(); G.ahead?.(this.next.to); }
    if (g && here.open) { this.next = g; /* main.js makes ready what lies behind it */ this.tell(g.to, max(0, this.left) + g.far); } else this.tell(near && this.next ? this.next.to : null, near && this.next ? d + this.next.far : 0);
    this.fog(goal, dt, kind); this.bank.update(dt, near, o.y, kind === 'air' || !!AIR[kind]);
    if (free && this.next && d < sp * .35) this.go(this.next, kind, sp);
  }
  // metres to the border on this course; below nothing: already past it
  ahead(x, z, hx, hz) { const e = here.edge; let d = 1e9; for (const [q, c] of [[x - e[0], -hx], [e[2] - x, hx], [z - e[1], -hz], [e[3] - z, hz]]) if (c > .2) d = min(d, q / c); return d; }
  // people and vehicles in a tunnel: which one is nearest, for the light in there (bore() in render/glsl.js)
  dusk(c) {
    let b = null, bd = 260; for (const m of here.mouths ?? []) { const d = hypot(m.x - c.x, m.z - c.z); if (d < bd) { bd = d; b = m; } } U.uBoreB.value.y = b ? b.h + 1 : 0; if (!b) return;
    U.uBore.value.set(b.x, b.z, b.tx, b.tz); U.uBoreB.value.set(b.y, b.h + 1, b.long ?? 0, b.long || b.deep || 175); const k = lerp(1.7, 1, U.uNight.value), q = LAMP[here.id]; U.uBoreC.value.set(q[0] * k, q[1] * k, q[2] * k);
  }
  // the tunnel somebody is on the way to, on its road or its rails and in its direction; left: metres to its mouth, less than nothing inside
  tube(o, hx, hz, dt) {
    if ((this.tt = (this.tt ?? 0) - dt) <= 0) {
      this.tt = .25; this.g = null; for (const g of here.gates ?? []) {
        if (hypot(g.x - o.x, g.z - o.z) > 1500) continue; const W = here.ways, q = g.l ? W.near(g.l, o.x, o.z) : null, p = q ? W.pos(g.l, q.s, 0, this.q ??= {}) : g, tx = p.nz * g.d, tz = -p.nx * g.d, side = (o.x - p.x) * p.nx + (o.z - p.z) * p.nz, on = (o.x - p.x) * tx + (o.z - p.z) * tz;
        this.s = q ? (q.s - g.s) * g.d + on : on; if (abs(side) < g.h + 2.5 && abs(o.y - p.y) < 6.5 && this.s < (g.l ? 1500 : 260) && hx * tx + hz * tz < (this.s < 0 ? 0 : -.4)) { this.g = g; this.left = this.s; }
      }
    }
    const g = this.g; if (g && this.left < 120) this.left = (o.x - g.x) * g.tx + (o.z - g.z) * g.tz; return g;
  }
  // the land that lies there, where one comes out in it, and how far that is from the border
  to(x, z, hx, hz, kind) { const a = here.id, n = kind === 'boat' ? port(a, x, z, hx, hz) : beyond(a, x, z, hx, hz); n.far = apart(a, x, z, n.to, n.x, n.z); return n; }
  // name and distance, for as long as somebody is on the way there
  tell(id, far) {
    const s = id ? PLACES[id].name : '', t = id ? km(far) : ''; if (id && this.said !== s + t) { this.said = s + t; this.el.firstChild.textContent = s; this.el.lastChild.textContent = t; }
    if (!!id !== this.on) { this.on = !!id; this.el.classList.toggle('on', this.on); }
  }
  // clouds that rise around whoever flies, fog from the ground for everybody else
  fog(goal, dt, kind) {
    const { G } = this, k = this.k = damp(this.k, goal, goal > this.k ? 3 : .55, dt), c = G.cam.pos.y, B = G.sky.bank ??= { k: 0, y: 0 }; B.k = k < .004 ? 0 : k;
    B.y = kind === 'foot' || kind === 'car' || kind === 'boat' ? max(26, c + 14) : c + lerp(-190, 62, smooth(.05, .75, k));
  }

  // ---- over the border
  async go(n, kind, sp) {
    const { G } = this; this.going = true; this.tell(null); const how = { from: here.id, veil: n.g ? 'tunnel' : kind === 'boat' || kind === 'foot' || kind === 'car' ? 'fog' : 'cloud', ...this.pack(n) /* as of now: what somebody runs into behind the veil does not count any more */ };
    // the picture on the screen can only be read right after it was drawn
    how.files = G.fetch(n.to); await new Promise(r => requestAnimationFrame(() => r(G.veil.show(how.veil, n.to, sp, { rail: !!n.g?.l && n.g.l.kind !== 'road', from: here.id }))));
    if (G.mode !== 'play' || G.busy) { this.going = false; G.veil.hide(); return; }
    if (await G.cross(n.to, how) === false) this.back(n);
  }
  // that land cannot be had now (no connection, and it is not on this device): out of the cloud again on the side where somebody went in
  back(n) {
    if (!(n.roof >= 0)) this.turn(); this.going = false; this.shut = 30; here.why = `${PLACES[n.to].name} is not on this device yet`; this.G.ui.toast(here.why, 'Turning back');
  }
  // round, on the spot
  turn() {
    const { G } = this, { S, cam, wheel } = G, v = wheel.v, t = v?.tr; if (t) { t.dir *= -1; if (t.loop) t.off *= -1; v.it = wheel.head(t); } else if (v) { v.vx *= -1; v.vz *= -1; v.it.yaw += PI; } else { S.v.x *= -1; S.v.z *= -1; S.f.x *= -1; S.f.z *= -1; }
    cam.yaw += PI; cam.fresh = true; G.P.flags.cut = 1; this.vx *= -1; this.vz *= -1; this.at = this.g = null;
  }
  // everything that goes along
  pack(n) {
    const { G } = this, { S, cam, wheel } = G, v = wheel.v, it = v?.it, sp = hypot(this.vx, this.vz), yaw = v && !PLANE[v.kind] && v.kind !== 'heli' ? atan2(v.vx, v.vz) : sp > 3 ? atan2(this.vx, this.vz) : cam.yaw, y = it?.y ?? S.feet;
    return { hero: G.who, at: [n.x, y, n.z], up: y - this.top(it?.x ?? S.p.x, it?.z ?? S.p.z, y + 1), yaw, turn: angDiff(yaw, cam.yaw), pitch: cam.pitch, v: v ? [v.vx, v.vy, v.vz] : n.roof >= 0 ? [this.vx, 0, this.vz] /* the train's */ : S.v.toArray(), state: v ? 'drive' : S.state,
      ride: v ? { kind: v.kind, p: it.p ?? it.k, type: it.type, tint: it.tint, f: v.f, cl: v.cl, thr: v.thr } : n.roof >= 0 ? { kind: 'train', roof: n.roof } : null, mouth: n.g?.on, tod: G.sky.tod, way: this.way(), seen: { ...wheel.seen, ...v && { [v.kind]: 9 } } };
  }
  // the marker somebody has set on the map goes along, and keeps its place in the world
  way() { const w = this.G.way; return w && !w.ride ? [...toWorld(here.id, w.x, w.z), w.y] : null; }
  // the way out if G.cross fails: the page is loaded anew and finds what it needs here. There may be no land at this moment, so nothing of one is used
  reload(to, how) {
    try { sessionStorage.setItem(KEY, JSON.stringify({ to, how, t: Date.now() })); } catch { /* then the hero starts at the first roof */ }
    const { save } = this.G, u = new URL(location.href), q = u.searchParams; save.all.where = to; save.put();
    if (['land', 'hero', 'test'].some(k => q.has(k))) { q.delete('land'); if (to !== 'meridian') q.set('land', to); if (how.hero && how.hero !== 'halyard') q.set('hero', how.hero); }
    location.replace(u); return new Promise(() => { });
  }
  // what an earlier page left there, once
  static came() { try { const s = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); return s && Date.now() - s.t < 180000 && PLACES[s.to] ? s : null; } catch { return null; } }

  // ---- in the new land. put() sets the hero down, before the light of the place is worked out. arrive() is called when it runs, before anybody sees it
  put(how) {
    const { G } = this; how.put = this.going = true; this.door = []; if (how.seen) G.wheel.seen = how.seen; // nobody is told again how to drive what they have been driving
    if (how.way) { const { at: a, from: b } = PLACE[here.id], [x, z, y] = how.way; G.way = { x: x - a[0] + b[0], z: z - a[1] + b[1], y }; } // where it lies on the chart
    const m = how.mast && G.world.masts.find(m => m.D === how.mast); if (m) how.spot = [...m.at, this.look(m.at)];
    if (how.spot) G.place(how.spot.slice(0, 3), how.spot[3]); else if (!how.at) G.place(here.start, here.yaw); else { const g = here.gates?.find(g => g.way === how.mouth); g ? this.emerge(how, g) : this.set(how); this.k = how.mouth ? 0 : 1; }
  }
  async arrive(how) {
    const { G } = this, { P, S, cam, veil } = G, done = how.put, t0 = performance.now(), pause = ms => new Promise(r => setTimeout(r, ms)); if (!done) { this.put(how); P.flags.reset = 2; }
    // meanwhile the hero waits: until people and cars are there, and the light, if it was worked out for another place
    const v = S.v.clone(), at = S.p.clone(), w = G.wheel.v, was = G.scale; G.scale = 0; P.hid = true;
    for (let n = 0; n < (done ? 2 : 4) || !done && P.rush && performance.now() - t0 < 2500; n++) await pause(90);
    if (how.at && this.k) { await Promise.race([this.bank.ready(), pause(3000)]); this.bank.k = 1; } // out of the same clouds
    G.scale = was; S.v.copy(v); if (!w) S.p.copy(at); P.hid = false; cam.fresh = true; P.flags.cut = 1; await pause(60);
    veil.hide(...this.door); this.going = false; this.at = null; this.vx = v.x; this.vz = v.z;
  }
  // which way to look at a place: where the view is wide, and rather towards the city
  look([x, y, z]) {
    const { col } = this.G, c = atan2(here.start[0] - x, here.start[2] - z); let b = c, bd = -1e9;
    for (let k = 0; k < 16; k++) { const a = k / 8 * PI, d = (col.ray(x, y + 1.2, z, sin(a), 0, cos(a), 300)?.t ?? 300) + 90 * cos(a - c); if (d > bd) { bd = d; b = a; } }
    return b;
  }
  // what is the highest thing here: ground, roof or water
  top(x, z, y = 3000) { const { col, horizon } = this.G, w = col.water(x, z); return max(col.floor(x, z, y, this.out).y, w > -90 ? w : -99, horizon?.height?.(x, z) ?? -99); }
  // the highest point on the next stretch of the way
  ridge(x, z, hx, hz, l = 1500) { let m = -99; for (let s = -80; s <= l; s += 40) m = max(m, this.top(x + hx * s, z + hz * s)); return m; }
  // at least m metres inside the borders
  within(x, z, m) { const e = here.edge; return x > e[0] + m && x < e[2] - m && z > e[1] + m && z < e[3] - m; }
  // dry and level ground with room for somebody, inside the borders, or the way back would open at once. Otherwise nothing
  dry(x, z) {
    const { col, land } = this.G; if (!this.within(x, z, 30) || col.water(x, z) > -90 || !land && !here.onLand(x, z, 3)) return null;
    const y = col.floor(x, z, 3000, this.out).y; if (this.out.p > 0 && y > col.base(x, z) + 3) return null; for (const [a, b] of [[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]]) if (abs(col.floor(x + a, z + b, y + 3, this.out).y - y) > 1.4) return null; return col.clear(x, y, z, 1) ? [x, y, z] : null;
  }
  // the nearest such place
  firm(x, z, r1 = 7000) {
    for (let r = 0; r <= r1; r += 40) { const n = r ? min(48, 8 + r / 40) : 1; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, p = this.dry(x + cos(a) * r, z + sin(a) * r); if (p) return p; } }
    return here.start;
  }
  // one close by where somebody on foot has something to look at: a free view ahead, and not the thick of a wood
  glade(x, z, hx, hz) {
    const { col, land } = this.G; let b = null, bs = -9; if (land) for (let i = 0; i < 70 && bs < .95; i++) {
      const r = 60 * sqrt(i), p = this.dry(x + cos(i * 2.4) * r, z + sin(i * 2.4) * r); if (!p) continue; let wood = 0; for (let s = 0; s < 120; s += 20) wood += land.mask(p[0] + hx * s, p[2] + hz * s, 0) / 6;
      const q = (col.ray(p[0], p[1] + 1.7, p[2], hx, 0, hz, 150, {})?.t ?? 150) / 150 - 1.5 * wood - r / 3000; if (q > bs) { bs = q; b = p; }
    }
    return b ?? this.firm(x, z);
  }
  // inside the borders with some room. The direction stays, but whoever would pass by the land or leave it again is turned until it lies ahead: seen from a corner the borders are 45 degrees off, and the picture shows as much to each side
  inward(how) { const e = here.edge, x = clamp(how.at[0], e[0] + 60, e[2] - 60), z = clamp(how.at[2], e[1] + 60, e[3] - 60), c = atan2((e[0] + e[2]) / 2 - x, (e[1] + e[3]) / 2 - z); return [x, z, c - clamp(angDiff(how.yaw, c), -.6, .6)]; }
  // the same for boats: the course nearest to theirs with a good stretch of deep water ahead
  fairway(x, z, yaw) {
    const { col } = this.G, wet = (x, z) => this.within(x, z, 50) && col.water(x, z) > -90, free = a => { let s = 0; while (s < 1500 && wet(x + sin(a) * (s + 30), z + cos(a) * (s + 30))) s += 30; return s; }; let b = yaw, bs = 0;
    for (let k = 0; k <= 30 && bs < 1500; k++) { const a = yaw + (k & 1 ? -1 : 1) * (k + 1 >> 1) * .1, s = free(a); if (s > bs) { bs = s; b = a; } } return b;
  }
  // hero and vehicle, set down so that nothing stands in their way
  set(how) {
    const { G } = this, { S, cam, wheel, col } = G, R = how.ride; let [x, z, yaw] = this.inward(how); const [vx, vy, vz] = how.v, sp = hypot(vx, vz); let hx = sin(yaw), hz = cos(yaw); const air = R ? AIR[R.kind] : !['ground', 'perch', 'wall', 'drive'].includes(how.state) && how.up > 6, ground = R || air ? this.firm(x, z) : this.glade(x, z, hx, hz);
    let y = ground[1]; if (R?.kind === 'boat') { yaw = this.fairway(x, z, yaw); hx = sin(yaw); hz = cos(yaw); }
    if (air) { // slide along the border to where the hills leave room
      const low = R ? 130 : how.state === 'fly' ? 70 : 150; let best = 1e9, X = x, Z = z; for (let s = 0; s <= 6000 && best > TOP - low; s += 250) for (const q of s ? [1, -1] : [1]) { const a = clamp(x + hz * s * q, here.edge[0] + 60, here.edge[2] - 60), b = clamp(z - hx * s * q, here.edge[1] + 60, here.edge[3] - 60), t = this.ridge(a, b, hx, hz); if (t < best) { best = t; X = a; Z = b; } }
      x = X; z = Z; y = clamp(max(how.at[1], best + low), 0, max(TOP, best + 40));
    }
    G.place(ground, yaw);
    if (!R) { if (air) { S.reset(x, y, z); S.v.set(hx * sp, clamp(vy, -12, 0), hz * sp); if (how.state === 'fly' && S.kit?.fly) S.set('fly'); else if (how.state === 'coat' && S.kit?.coat) S.spread(); else if (how.state === 'sail' && !S.kit) S.set('sail'); } else { S.reset(...ground); S.set('ground'); S.v.set(hx * sp, 0, hz * sp); } }
    else this.board(how, x, y, z, yaw, sp, ground);
    // whoever flies goes where the camera looks: level and straight on, where there is room, and not into the hill below with the dive they went into the cloud with
    cam.yaw = yaw + (air ? 0 : clamp(how.turn ?? 0, -1.2, 1.2)); cam.pitch = max(how.pitch ?? -.12, air ? -.12 : -9); cam.fresh = true; G.safe = ground; S.f.set(hx, 0, hz); S.prev.copy(S.p);
  }
  // out of a tunnel: on the right-hand side of its road, some way before the daylight, so that one sees it come. A train is the one that runs on that line
  emerge(how, g) {
    const { G } = this, { S, cam, wheel, rails } = G, R = how.ride, sp = min(34, hypot(how.v[0], how.v[2])), D = R ? 30 + .7 * sp : 28 /* two metres further in the way back begins, see update() */, W = here.ways, off = g.h * .5, yaw = atan2(g.tx, g.tz);
    const o = g.l ? W.pose(g.l, g.s - g.d * D, 1.4, g.d * off, g.d, {}) : { x: g.x - g.tx * D - g.tz * off, y: g.y, z: g.z - g.tz * D + g.tx * off, yaw }, go = (o, v) => S.v.set(sin(o.yaw) * v, 0, cos(o.yaw) * v);
    G.place([o.x, o.y, o.z], o.yaw); if (g.l) this.room(g.l, g.s - g.d * D, g.d); const t = R?.kind === 'train' && rails.trains.filter(t => t.l === g.l).sort((a, b) => abs(a.s - g.s) - abs(b.s - g.s))[0];
    if (t) {
      t.dir = g.d; if (t.loop) t.off = abs(t.off) * g.d; t.s = clamp(g.s - g.d * (D + t.H), t.lo, t.hi); t.v = min(sp, t.vmax); t.wait = 0; t.last = null; rails.pull(t);
      if (R.roof >= 0) { const c = t.cars[min(R.roof, t.cars.length - 1)]; t.s += g.d * ((g.x - c.x) * g.tx + (g.z - c.z) * g.tz - 8); rails.pull(t); S.reset(c.x, c.y + c.shape[0][4] + .02, c.z); S.set('ground'); go({ yaw }, t.v); }
      else { const h = wheel.head(t); S.reset(h.x, h.y + 1, h.z); wheel.enter(['train', h]); wheel.v.f = t.v; wheel.v.far = true; }
    } else if (R?.kind === 'car') {
      const it = wheel.park({ type: R.type, x: o.x, y: o.y + .02, z: o.z, yaw: o.yaw, tint: R.tint }); S.reset(o.x, o.y, o.z); wheel.enter(['car', it]); const v = wheel.v; v.vx = sin(o.yaw) * sp; v.vz = cos(o.yaw) * sp; v.f = sp; go(o, sp);
    } else { S.reset(o.x, o.y, o.z); S.set('ground'); go(o, min(sp, 30)); }
    cam.yaw = o.yaw + clamp(how.turn ?? 0, -1.2, 1.2); cam.pitch = how.pitch ?? -.12; cam.fresh = true; S.f.set(sin(o.yaw), 0, cos(o.yaw)); S.prev.copy(S.p); this.door = [g, t ? t.v : sp];
  }
  // a free lane for whoever comes out at metre s of the road l in direction f: cars close behind could not stop in time, and those ahead are slower than somebody who was on the way for a while
  room(l, s, f) { let m = 200; for (const c of this.G.rails.lanes?.find(q => q.l === l && q.dir === f)?.cars.sort((a, b) => (a.s - b.s) * f) ?? []) { const u = (c.s - s) * f; if (u > -60 && u < m) { c.s = clamp(s + f * m, 20, l.len - 20); m += 30; } } }
  // the same vehicle, at the same speed
  board(how, x, y, z, yaw, sp, ground) {
    const { G } = this, { wheel, rails, S } = G, R = how.ride, hx = sin(yaw), hz = cos(yaw); let it;
    if (R.kind === 'car') { const w = this.road(ground[0], ground[2], hx, hz) ?? [...ground, yaw]; it = wheel.park({ type: R.type, x: w[0], y: w[1] + .02, z: w[2], yaw: w[3], tint: R.tint }); S.reset(w[0], w[1], w[2]); wheel.enter(['car', it]); const v = wheel.v, s = min(sp, 34); v.vx = sin(it.yaw) * s; v.vz = cos(it.yaw) * s; v.f = s; return; }
    if (R.kind === 'boat') y = wheel.sea(x, z);
    it = rails.moor({ k: R.p, x, y, z, yaw, tint: R.tint, ride: R.kind, v: 0, ...R.kind === 'boat' && { level: y } }); S.reset(x, y, z); wheel.enter([R.kind, it]); const v = wheel.v; v.vx = hx * sp; v.vz = hz * sp; v.f = R.f ?? sp;
    if (R.kind === 'heli') { it.rev = 1; it.up = v.air = true; } else if (PLANE[R.kind]) { v.air = true; v.t1 = 9; v.cl = 0; v.thr = R.thr ?? .6; v.f = max(sp, R.kind === 'jet' ? 60 : 68); }
  }
  // a road in the open country close by: where on it, and which way along it. It should lead on in the same direction, and straight for a while, or somebody comes out of the fog into a bend
  road(x, z, hx, hz) {
    const W = here.ways, q = {}, w = {}; let b = null, bd = 2600; for (const l of W?.list ?? []) if (l.kind === 'road') for (let s = 30; s < l.len - 30; s += 40) {
      W.pos(l, s, 0, q); let d = hypot(q.x - x, q.z - z); if (d > bd || q.k) continue; const c = q.nz * hx - q.nx * hz, f = c < 0 ? -1 : 1; if (s + f * 160 < 30 || s + f * 160 > l.len - 30) continue;
      d += 800 * (1 - abs(c)); for (const u of [80, 160]) { W.pos(l, s + f * u, 0, w); d += 3000 * (1 - w.nx * q.nx - w.nz * q.nz); } if (d < bd) { bd = d; b = [l, s, f]; }
    }
    if (b) { const [l, s, f] = b, p = (this.room(l, s, f), W).pose(l, s, 1.4, l.h * .5 * f, f, {}); return [p.x, p.y, p.z, p.yaw]; }
    // New Meridian has none: there it is a lane of the nearest street that suits
    if (!W) for (const s of this.G.traffic.segs) if (!s.deep) for (const { o, f } of s.lanes) {
      const { ax, az, ux, uz } = s.r, t = f > 0 ? s.a + 8 : s.b - 8, X = ax + ux * t - uz * o, Z = az + uz * t + ux * o, d = hypot(X - x, Z - z) + 800 * (1 - (ux * hx + uz * hz) * f); if (d < bd) { bd = d; b = [X, .02, Z, atan2(ux * f, uz * f)]; }
    }
    return b;
  }
}
