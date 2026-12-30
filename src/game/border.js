// Where one land ends and the next one begins. A quiet line says what lies ahead, the air thickens to cloud or sea fog, and behind it is the next land:
// with the same speed and direction, in the same vehicle. Boats come in from the sea. During a job of the story everybody turns back as before.
import { PLACES } from './cast.js';
import { Bank } from './bank.js';
import { here } from '../world/here.js';
import { PLACE, beyond, port, apart, toWorld } from '../world/atlas.js';
import { H } from '../hero/sim.js';
import { clamp, damp, lerp, smooth, angDiff } from '../core/util.js';

const { sin, cos, atan2, hypot, min, max, abs, round, PI } = Math, KEY = 'halyard.cross', TOP = 1290 /* nobody flies higher than 1400 */;
const PLANE = { jet: 1, airliner: 1 }, AIR = { jet: 1, airliner: 1, heli: 1 };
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
    if (!e || this.going) return;
    // how fast whatever carries the hero really moves, whoever steers it
    if (this.at && dt > 0) { const x = (o.x - this.at[0]) / dt, z = (o.z - this.at[1]) / dt; if (hypot(x, z) < 400) { this.vx = damp(this.vx, x, 8, dt); this.vz = damp(this.vz, z, 8, dt); } }
    this.at = [o.x, o.z];
    const sp = hypot(this.vx, this.vz), look = cam.yaw, hx = sp > 2 ? this.vx / sp : sin(look), hz = sp > 2 ? this.vz / sp : cos(look);
    const job = !!quests.cur && !quests.cur.def.free, kind = v ? v.kind : S.grounded && !S.on ? 'foot' : 'air', d = this.ahead(o.x, o.z, hx, hz);
    if (this.shut > 0) this.shut -= dt; const no = this.shut > 0; here.open = !job && !no; if (!no) here.why = 'The next land can wait until this job is done'; // the old wall: moves.js and drive.js
    const free = here.open && !G.hop && !G.over && !G.talk && v?.kind !== 'train' && v?.kind !== 'cabin', far = max(1500, sp * 16);
    const near = free && d < far, reach = clamp(sp * 7, 240, 1100), goal = free ? .999 * smooth(reach, 0, max(0, d)) : 0;
    if (near && (this.t -= dt) <= 0) { this.t = .5; this.next = this.to(o.x + hx * max(0, d), o.z + hz * max(0, d), hx, hz, kind); }
    if (!near) this.t = 0; else if (!this.on) { G.veil.ready(); G.ahead?.(this.next.to); }
    this.tell(near && this.next ? this.next.to : null, near && this.next ? d + this.next.far : 0);
    this.fog(goal, dt, kind); this.bank.update(dt, near, o.y, kind === 'air' || !!AIR[kind]);
    if (free && this.next && d < sp * .35) this.go(this.next, kind, sp);
  }
  // metres to the border on this course; below nothing: already past it
  ahead(x, z, hx, hz) { const e = here.edge; let d = 1e9; for (const [q, c] of [[x - e[0], -hx], [e[2] - x, hx], [z - e[1], -hz], [e[3] - z, hz]]) if (c > .2) d = min(d, q / c); return d; }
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
    const { G } = this; this.going = true; this.tell(null); const how = { from: here.id, veil: kind === 'boat' || kind === 'foot' || kind === 'car' ? 'fog' : 'cloud' };
    // the picture on the screen can only be read right after it was drawn
    await new Promise(r => requestAnimationFrame(() => r(G.veil.show(how.veil, n.to, sp))));
    if (G.mode !== 'play' || G.busy) { this.going = false; G.veil.hide(); return; }
    Object.assign(how, this.pack(n)); if (await G.cross(n.to, how) === false) this.back(n);
  }
  // that land cannot be had now (no connection, and it is not on this device): out of the cloud again on the side where somebody went in
  back(n) {
    const { G } = this, { S, cam, wheel: { v } } = G; if (v) { v.vx *= -1; v.vz *= -1; v.it.yaw += PI; } else { S.v.x *= -1; S.v.z *= -1; S.f.x *= -1; S.f.z *= -1; }
    cam.yaw += PI; cam.fresh = true; G.P.flags.cut = 1; this.vx *= -1; this.vz *= -1; this.at = null; this.going = false; this.shut = 30; here.why = `${PLACES[n.to].name} is not on this device yet`; G.ui.toast(here.why, 'Turning back');
  }
  // everything that goes along
  pack(n) {
    const { G } = this, { S, cam, wheel } = G, v = wheel.v, it = v?.it, sp = hypot(this.vx, this.vz), yaw = v && !PLANE[v.kind] && v.kind !== 'heli' ? atan2(v.vx, v.vz) : sp > 3 ? atan2(this.vx, this.vz) : cam.yaw, y = it?.y ?? S.feet;
    return { hero: G.who, at: [n.x, y, n.z], up: y - this.top(it?.x ?? S.p.x, it?.z ?? S.p.z, y + 1), yaw, turn: angDiff(yaw, cam.yaw), pitch: cam.pitch, v: v ? [v.vx, v.vy, v.vz] : S.v.toArray(), state: v ? 'drive' : S.state,
      ride: v ? { kind: v.kind, p: it.p ?? it.k, type: it.type, tint: it.tint, f: v.f, cl: v.cl, thr: v.thr } : null, tod: G.sky.tod, way: this.way() };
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
    const { G } = this; how.put = this.going = true;
    if (how.way) { const { at: a, from: b } = PLACE[here.id], [x, z, y] = how.way; G.way = { x: x - a[0] + b[0], z: z - a[1] + b[1], y }; } // where it lies on the chart
    const m = how.mast && G.world.masts.find(m => m.D === how.mast); if (m) how.spot = [...m.at, this.look(m.at)];
    if (how.spot) G.place(how.spot.slice(0, 3), how.spot[3]); else if (!how.at) G.place(here.start, here.yaw); else { this.set(how); this.k = how.ride?.kind === 'train' ? 0 : 1; }
  }
  async arrive(how) {
    const { G } = this, { P, S, cam, veil } = G, done = how.put, t0 = performance.now(), pause = ms => new Promise(r => setTimeout(r, ms)); if (!done) { this.put(how); P.flags.reset = 2; }
    // meanwhile the hero waits: until people and cars are there, and the light, if it was worked out for another place
    const v = S.v.clone(), at = S.p.clone(), w = G.wheel.v, was = G.scale; G.scale = 0; P.hid = true;
    for (let n = 0; n < (done ? 2 : 4) || !done && P.rush && performance.now() - t0 < 2500; n++) await pause(90);
    if (how.at && this.k) { await Promise.race([this.bank.ready(), pause(3000)]); this.bank.k = 1; } // out of the same clouds
    G.scale = was; S.v.copy(v); if (!w) S.p.copy(at); P.hid = false; cam.fresh = true; P.flags.cut = 1; await pause(60);
    veil.hide(); this.going = false; this.at = null; this.vx = v.x; this.vz = v.z;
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
  // the nearest dry and level ground inside the borders, or the way back would open at once
  firm(x, z, r1 = 7000) {
    const { col, land } = this.G, e = here.edge, dry = (X, Z) => { if (X < e[0] + 30 || X > e[2] - 30 || Z < e[1] + 30 || Z > e[3] - 30 || col.water(X, Z) > -90 || !land && !here.onLand(X, Z, 3)) return null; const y = col.floor(X, Z, 3000, this.out).y; if (this.out.p > 0 && y > col.base(X, Z) + 3) return null; for (const [a, b] of [[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]]) if (abs(col.floor(X + a, Z + b, y + 3, this.out).y - y) > 1.4) return null; return col.clear(X, y, Z, 1) ? [X, y, Z] : null; };
    for (let r = 0; r <= r1; r += 40) { const n = r ? min(48, 8 + r / 40) : 1; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, p = dry(x + cos(a) * r, z + sin(a) * r); if (p) return p; } }
    return here.start;
  }
  // inside the borders with some room. The direction stays, but whoever would pass by the land or leave it again is turned until it lies ahead
  inward(how) { const e = here.edge, x = clamp(how.at[0], e[0] + 60, e[2] - 60), z = clamp(how.at[2], e[1] + 60, e[3] - 60), c = atan2((e[0] + e[2]) / 2 - x, (e[1] + e[3]) / 2 - z); return [x, z, c - clamp(angDiff(how.yaw, c), -.9, .9)]; }
  // the same for boats: the course nearest to theirs with a good stretch of deep water ahead
  fairway(x, z, yaw) {
    const { col } = this.G, free = a => { let s = 0; while (s < 1500 && col.water(x + sin(a) * (s + 30), z + cos(a) * (s + 30)) > -90) s += 30; return s; }; let b = yaw, bs = 0;
    for (let k = 0; k <= 30 && bs < 1500; k++) { const a = yaw + (k & 1 ? -1 : 1) * (k + 1 >> 1) * .1, s = free(a); if (s > bs) { bs = s; b = a; } } return b;
  }
  // hero and vehicle, set down so that nothing stands in their way
  set(how) {
    const { G } = this, { S, cam, wheel, col } = G, R = how.ride; let [x, z, yaw] = this.inward(how); const [vx, vy, vz] = how.v, sp = hypot(vx, vz); let hx = sin(yaw), hz = cos(yaw); const air = R ? AIR[R.kind] : !['ground', 'perch', 'wall', 'drive'].includes(how.state) && how.up > 6, ground = this.firm(x, z);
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
  // the same vehicle, at the same speed
  board(how, x, y, z, yaw, sp, ground) {
    const { G } = this, { wheel, rails, S } = G, R = how.ride, hx = sin(yaw), hz = cos(yaw); let it;
    if (R.kind === 'car') { const w = this.road(ground[0], ground[2], hx, hz) ?? [...ground, yaw]; it = wheel.park({ type: R.type, x: w[0], y: w[1] + .02, z: w[2], yaw: w[3], tint: R.tint }); S.reset(w[0], w[1], w[2]); wheel.enter(['car', it]); const v = wheel.v, s = min(sp, 34); v.vx = sin(it.yaw) * s; v.vz = cos(it.yaw) * s; v.f = s; return; }
    if (R.kind === 'boat') y = wheel.sea(x, z);
    it = rails.moor({ k: R.p, x, y, z, yaw, tint: R.tint, ride: R.kind, v: 0, ...R.kind === 'boat' && { level: y } }); S.reset(x, y, z); wheel.enter([R.kind, it]); const v = wheel.v; v.vx = hx * sp; v.vz = hz * sp; v.f = R.f ?? sp;
    if (R.kind === 'heli') { it.rev = 1; it.up = v.air = true; } else if (PLANE[R.kind]) { v.air = true; v.t1 = 9; v.cl = 0; v.thr = R.thr ?? .6; v.f = max(sp, R.kind === 'jet' ? 60 : 68); }
  }
  // the nearest road in the open country: where on it, and which way along it fits the direction best
  road(x, z, hx, hz) {
    let b = null, bd = 2600; for (const l of here.ways?.list ?? []) if (l.kind === 'road') for (let s = 30; s < l.len - 30; s += 40) { const q = here.ways.pos(l, s, 0, this.q ??= {}), d = hypot(q.x - x, q.z - z); if (d < bd && !q.k) { bd = d; b = [l, s]; } }
    if (!b) return null; const [l, s] = b, o = here.ways.pose(l, s, 1.4, 0, 1, {}), f = sin(o.yaw) * hx + cos(o.yaw) * hz >= 0 ? 1 : -1, p = here.ways.pose(l, s, 1.4, l.h * .5 * f, f, {}); return [p.x, p.y, p.z, p.yaw];
  }
}
