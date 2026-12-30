// A building site: one place with its own middle and direction, where what is drawn and what is solid are made together, in metres from that middle.
// What is seen from afar goes into b, what only shows close by into f, and into g the few faces that are enough from more than mid metres away (b is taken away there, if g has anything). The Stage looks after all three, and after the people who have something to do there.
import { PB } from '../prefabs.js';
import * as G from '../poly.js';
import { rng, lerp, angDiff } from '../../core/util.js';
import { sin, cos, hypot, atan2 } from '../../core/exact.js';
import { slab, beam } from './craft.js';
import { Glow } from './glow.js';
const { max, min, round, ceil, abs, PI } = Math;

export class Site {
  // c: what the hooks of more/index.js get; id: seed of its own random row; y: the ground; near: how far f is seen, far: how far the rest. deep: it lies below the ground, where only layer 1 is drawn and the lamps are others (cellar.js); lid: it is a roof there, whose shadow nobody wants
  constructor(c, id, x, y, z, yaw = 0, { near = 170, mid = 460, far = 5000, deep = false, lid = false } = {}) {
    let seed = 7; for (const k of id) seed = seed * 31 + k.charCodeAt(0) | 0;
    Object.assign(this, { c, id, x, y, z, yaw, near, mid, far, deep, lid, co: cos(yaw), si: sin(yaw), R: rng(seed), b: new PB(), f: new PB(), g: new PB(), folk: [], lamps: [], soft: [] }); (c.city.plots ??= []).push(this);
  }
  // a row of random numbers of one's own
  static row(seed) { return rng(seed); }
  // a point of the site in the world
  w(x, z) { return [this.x + x * this.co + z * this.si, this.z - x * this.si + z * this.co]; }
  // the same with height and direction, the way the tables of extra/ want it
  spot(x, y, z, yaw = 0) { const [X, Z] = this.w(x, z); return [X, this.y + y, Z, yaw + this.yaw]; }
  // ---- solid things, nothing drawn
  solid(poly, y0, y1, o) { return this.c.city.prism(G.ccw(poly.map(([x, z]) => [...this.w(x, z), 1])), this.y + y0, this.y + y1, { b: -2, ...o }); }
  // a box turned by ry about its middle, a round one, a slope that rises from (x0, z0) to (x1, z1)
  box(x, y, z, w, h, d, ry = 0) { return this.solid(G.rrect(x, z, w, d, -ry), y, y + h); }
  round(x, z, r, y0, y1, n = 12) { return this.solid(G.ngon(x, z, r, n, PI / n), y0, y1); }
  ramp(x0, z0, x1, z1, w, y0, y1, low = 1) { const l = hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, p = this.solid(G.rrect((x0 + x1) / 2, (z0 + z1) / 2, l, w, atan2(uz, ux)), min(y0, y1) - low, max(y0, y1)), [ax, az] = this.w(x0, z0), [bx, bz] = this.w(x1, z1), nx = (ax - bx) / l, nz = (az - bz) / l; p.slope = { y: this.y + y0, k: (y1 - y0) / l, E: [[nx, nz, nx * ax + nz * az]] }; return p; }
  // a slab with a leaning top: P: its corners [x, y, z], all in one plane, t: how thick
  // (which way it leans is worked out from the whole outline: three corners of it can lie on one line)
  plane(P, t = .3, o) {
    let nx = 0, ny = 0, nz = 0; P.forEach(([x, y, z], i) => { const [u, v, w] = P[(i + 1) % P.length]; nx += (y - v) * (z + w); ny += (z - w) * (x + u); nz += (x - u) * (y + v); });
    const gx = -nx / ny, gz = -nz / ny, k = hypot(gx, gz), Y = P.map(p => p[1]), lo = min(...Y), p = this.solid(P.map(([x, , z]) => [x, z]), lo - t, max(...Y), o); if (k < .002) return p;
    const ex = -(gx * this.co + gz * this.si) / k, ez = -(-gx * this.si + gz * this.co) / k, q = P[Y.indexOf(lo)], [ax, az] = this.w(q[0], q[2]); p.slope = { y: this.y + lo, k, E: [[ex, ez, ex * ax + ez * az]] }; return p;
  }
  // steps from one point up to another: b draws them, the feet get a slope
  stairs(b, x0, z0, x1, z1, w, y0, y1, { low = .3, rise = .17, cut = .012 } = {}) {
    const l = hypot(x1 - x0, z1 - z0), n = max(1, round((y1 - y0) / rise)), h = (y1 - y0) / n, t = l / n, a = atan2(x1 - x0, z1 - z0);
    b.at(x0, 0, z0, a); for (let i = 0; i < n; i++) slab(b, -w / 2, y0 + i * h - (i ? .06 : low), i * t - .02, w / 2, y0 + (i + 1) * h, (i + 1) * t + (i < n - 1 ? .06 : 0), cut, 'b'); b.t = null; return this.ramp(x0, z0, x1, z1, w, y0 + h * .3, y1, low + 1);
  }
  // ---- things out of the city's own store, lamps, points a line can hold on to, places to stand on high, trees
  prop(name, x, y, z, yaw = 0, o) { this.c.city.prop(name, ...this.spot(x, y, z, yaw), { v: this.R(), ...o }); }
  lamp(x, y, z, k = .6, big) { const [X, Y, Z] = this.spot(x, y, z); this.lamps.push(big ? [X, Y, Z, k, big] : [X, Y, Z, k]); }
  hold(x, y, z) { this.soft.push(this.spot(x, y, z).slice(0, 3)); }
  perch(x, y, z) { this.c.city.perch.push(this.spot(x, y, z).slice(0, 3)); }
  tree(x, z, kind, s = 1, y = 0) { const [X, Y, Z] = this.spot(x, y, z); (this.c.trees ??= []).push([X, Y, Z, kind, s]); this.round(x, z, .32 * s, y - .5, y + 3, 6); this.hold(x, y + 7 * s, z); }
  // one of many alike: fn draws it. fn.far: the same with few triangles, fn.near: up to where fn itself is shown, fn.max: how far the other
  put(fn, x, y, z, yaw = 0, { s = 1, tint = 0xffffff, v = this.R() } = {}) { const L = this.c.city[this.deep ? 'alikeBelow' : 'alike'] ??= new Map(), [X, Y, Z, A] = this.spot(x, y, z, yaw); let a = L.get(fn); if (!a) L.set(fn, a = []); a.push(X, Y, Z, A, s, s, s, tint, v); }
  plant(x, z, kind, s = 1, y = 0) { const [X, Y, Z] = this.spot(x, y, z); (this.c.plants ??= []).push([X, Y, Z, kind, s]); }
  // somebody who is always there. clip: see crowd.js; look: { type, top, bot, sc } where it matters
  person(x, y, z, yaw, clip = 'idle', look) { const [X, Y, Z, A] = this.spot(x, y, z, yaw); this.folk.push({ x: X, y: Y, z: Z, yaw: A, clip, look, a: null, shy: 0, busy: 0 }); }
  // somebody who walks up and down a line of points, or round and round (loop), or backwards (back). Points: [x, z], on the ground
  stroll(p, { loop = false, v = 1.25, look, clip = 'stroll', back = false } = {}) { const q = p.map(([x, z]) => this.w(x, z)); this.folk.push({ x: q[0][0], y: 0, z: q[0][1], yaw: 0, clip, look, a: null, shy: 0, busy: 0, way: q, loop, v, i: 0, dir: 1, back }); }
  // a railing along points [x, y, z]: posts, a hand rail, thinner ones below; it holds people back but not a hero who wants to jump
  rail(b, p, { h = 1.05, step = 2, post: pw = .09, pen, thin, lines = [.36, .7], solid = true } = {}) {
    for (let i = 0; i < p.length - 1; i++) { const a = p[i], c = p[i + 1], l = hypot(c[0] - a[0], c[2] - a[2]), n = max(1, round(l / step)), at = (t, y) => [lerp(a[0], c[0], t), lerp(a[1], c[1], t) + y, lerp(a[2], c[2], t)], ry = atan2(c[0] - a[0], c[2] - a[2]);
      pen?.(b); for (let k = i ? 1 : 0; k <= n; k++) { const q = at(k / n, 0); b.at(...q, ry); slab(b, -pw / 2, 0, -pw / 2, pw / 2, h + .05, pw / 2, .012, 'b'); slab(b, -pw * .7, h + .05, -pw * .7, pw * .7, h + .09, pw * .7, .012); b.t = null; }
      beam(b, at(0, h), at(1, h), pw * 1.35, pw * .6, .012); thin?.(b); for (const y of lines) beam(b, at(0, y), at(1, y), pw * .42, pw * .42, .005);
      if (solid) this.rails(at(0, 0), at(1, 0), h); }
  }
  // only the solid part: thin walls in pieces of at most 6 m that go up with a slope, because Solids finds a box by its middle
  // and looks no farther than 8 m for it. The long side of a box points to (sin, cos) of its angle
  rails(a, c, h) {
    const A = this.spot(...a), B = this.spot(...c), n = max(1, ceil(hypot(B[0] - A[0], B[2] - A[2]) / 6), ceil(abs(B[1] - A[1]) * 2));
    const at = i => [0, 1, 2].map(k => lerp(A[k], B[k], i / n)), out = this.c.city.fences ??= [];
    for (let i = 0; i < n; i++) {
      const p = at(i), q = at(i + 1), x = q[0] - p[0], z = q[2] - p[2];
      out.push([p[0] + x / 2, p[2] + z / 2, hypot(x, z) / 2, .06, h + abs(q[1] - p[1]), atan2(x, z), 'rail', min(p[1], q[1])]);
    }
  }
  // what stands finished is packed into as much room as it needs: it waits here until every house of the city is up
  pack() { for (const k of ['b', 'f', 'g']) { const q = this[k]; if (!q.put) continue; const d = q.n && q.data(); this[k] = { n: q.n, data: () => d }; } }
  // ---- when the props exist
  draw(props) {
    const { b, f, g, x, y, z, yaw } = this, k = props.P.lod, fix = (q, near, far) => props.fixed(q, x, y, z, 0, 0, 0, { yaw, near, far }); this.near *= k; this.mid = g.n ? this.mid * k : this.far;
    if (b.n) this.B = fix(b, 0, this.mid); if (f.n) this.F = fix(f, 0, this.near); if (g.n) this.G = fix(g, this.mid, this.far); this.b = this.f = this.g = null;
    if (this.deep) for (const o of [this.B, this.F, this.G]) if (o) { o.layers.set(1); o.pane?.layers.set(1); o.twin.layers.mask = this.lid ? 0 : 2; }
  }
}

// everything the sites have collected: lamps and railings go to the streets, single meshes and rows of alike things to the props
export const toStreet = (st, city) => { for (const s of city.plots ?? []) if (!s.deep) { st.lamps.push(...s.lamps); st.soft.push(...s.soft); } st.solids.push(...city.fences ?? []); };
export const toProps = (props, city) => { const rows = L => [...L ?? []].map(([fn, a]) => props.add(fn, a, fn.far ? [[fn, fn.near ?? 70], [fn.far, fn.max ?? 600]] : [[fn, fn.near ?? 150]])); for (const s of city.plots ?? []) s.draw(props); rows(city.alike);
  for (const T of rows(city.alikeBelow)) { for (const { mesh, pane } of T.L) { mesh.layers.set(1); pane?.layers.set(1); } if (T.S) T.S.mesh.layers.mask = T.name.lid ? 0 : 2; } };

// Everything that is awake at the sites while somebody is near: fine meshes, machines, people
export class Stage {
  constructor(G) { this.G = G; this.sites = G.city.plots ?? []; this.o = {}; this.folk = this.sites.flatMap(s => s.folk); this.max = G.touch ? 8 : 18; this.here = this.i = this.t = this.beat = 0; this.moving = []; this.R = rng(77);
    // every lamp of every site is a point of light for whoever is far away
    this.far = new Glow(G, { x: 0, y: 0, z: 0 }, this.sites.filter(s => !s.deep).flatMap(s => s.lamps.map(([x, y, z, k]) => [x, y, z, 0xffc98a, .14 + k * .22])), { from: 170 }); }
  // fn(dt, t, d) runs while the camera is within r of the site; dyn: the streams of props it fills
  at(site, r, fn, ...dyn) { this.moving.push({ site, r, fn, dyn, on: false }); }
  update(dt) {
    const { G } = this, c = G.P.camera.position; this.t += dt; this.far.update();
    if (this.beat-- <= 0) { this.beat = 6; for (const s of this.sites) { const d = hypot(s.x - c.x, s.y - c.y, s.z - c.z); if (s.F) { s.F.visible = s.F.twin.visible = d < s.near; if (s.F.pane) s.F.pane.visible = d < s.near; } if (s.B) { s.B.visible = d < s.mid; s.B.twin.visible = d < min(s.mid, 700); if (s.B.pane) s.B.pane.visible = d < min(s.mid, 260); } if (s.G) { s.G.visible = d > s.mid * .85 && d < s.far; s.G.twin.visible = false; } } }
    for (const m of this.moving) { const d = hypot(m.site.x - c.x, m.site.y - c.y, m.site.z - c.z); if (d < m.r) { m.fn(dt, this.t, d); m.on = true; } else if (!m.on) continue; else m.on = false; for (const p of m.dyn) p.flush(); }
    this.people(dt, G.S.p);
  }
  // one more step on somebody's way; whoever stands in it is walked round by waiting
  walk(q, a, dt) { const n = q.way.length, [x, z] = q.way[q.i], dx = x - q.x, dz = z - q.z, d = hypot(dx, dz); if (d < .4) { if (q.loop) q.i = (q.i + 1) % n; else { if (!q.way[q.i + q.dir]) q.dir = -q.dir; q.i += q.dir; } return; }
    const p = this.G.S.p, ox = p.x - q.x, oz = p.z - q.z; if (hypot(ox, oz) < 1.3 && ox * dx + oz * dz > 0) return; q.yaw = atan2(dx, dz) + (q.back ? PI : 0); q.x += dx / d * q.v * dt; q.z += dz / d * q.v * dt; q.y = a.y = this.G.col.floor(q.x, q.z, (q.y || 40) + 1.2, this.o).y; }
  // a few looks at the list every frame: who is near appears, who is far goes. Now and then somebody waves at the hero
  people(dt, p) {
    const L = this.folk, C = this.G.crowd, n = L.length; for (let k = min(4, n); k--;) { const q = L[this.i = (this.i + 1) % n], d = hypot(q.x - p.x, q.z - p.z) + abs(q.y - p.y) * .5;
      if (!q.a && d < 130 && this.here < this.max) { q.a = C.habit(C.add({ r: .4, sc: .95 + this.R() * .1, ...q.look, x: q.x, y: q.y, z: q.z, yaw: q.yaw })); C.play(q.a, q.clip, .01, .85 + this.R() * .25); q.a.t = this.R() * 5; q.shy = 4 + this.R() * 20; this.here++; }
      else if (q.a && d > 165) { C.remove(q.a); q.a = null; this.here--; } }
    for (const q of L) { const a = q.a; if (!a) continue; if (q.way && q.busy <= 0) this.walk(q, a, dt); const dx = p.x - a.x, dz = p.z - a.z, d = hypot(dx, dz); q.shy -= dt; if (q.clip.startsWith('sit')) continue;
      if (q.busy > 0) { q.busy -= dt; a.yaw += angDiff(a.yaw, atan2(dx, dz)) * min(1, dt * 5); if (q.busy <= 0) C.play(a, q.clip, .35); } else { a.yaw += angDiff(a.yaw, q.yaw) * min(1, dt * 3); if (q.way && d < 1.6) continue; if (d < 7 && q.shy < 0 && abs(p.y - a.y) < 4) { q.shy = 30 + this.R() * 30; q.busy = 2.6; C.play(a, 'wave', .25); } }
      const e = d < .7 && abs(p.y - .9 - a.y) < 1.5 ? (.7 - d) / (d || 1) * min(1, dt * 14) : 0; a.x += -dx * e + (q.x - a.x) * min(1, dt * 2) * (e ? 0 : 1); a.z += -dz * e + (q.z - a.z) * min(1, dt * 2) * (e ? 0 : 1); if (q.way) { a.x = q.x; a.z = q.z; } }
  }
}
