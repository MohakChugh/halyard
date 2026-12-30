// Who is out and about in the small city. The rules of the large one run once more, round the giant who stands in it: cars that stop before a shoe and sound their little horns,
// people the size of a thumb who stay where they are, wave and take pictures of somebody that large, and trains, ferries and all else that is under way out there, each where it really is at this moment.
import { SPEC, carTint } from '../street.js';
import { PREFABS } from '../prefabs.js';
import { model } from '../fleet.js';
import { clamp, rng } from '../../core/util.js';
import { U } from '../../render/glsl.js';
const { hypot, abs, sin, cos, min, PI } = Math, WHITE = 0xffffff, NIL = [0, 0, 0, 0], HASTE = 1.5 /* small things look right a little faster */, SHOE = 5.5;

export class Tiny {
  // o, k: as in small.js. over(x, z, r): is that within r metres of the pond. shut: a road that is closed (one of BRIDGES)
  // still: who stays in one place, [clip, x, y, z, yaw, type], queue: cars that wait, [car, x, y, z, yaw], both in the measure of the large city
  constructor(G, small, { o, k, over, shut, still = [], queue = [] }) {
    const { props } = small, lean = G.P.lean, T = G.traffic, W = G.walkers; Object.assign(this, { G, small, props, o, k, over, shut });
    // streets, lanes and who lives in which quarter are those of the large city. Only who is on them is new
    const cars = this.cars = Object.create(T), folk = this.folk = Object.create(W); Object.assign(cars, { cars: [], lane: new Map(), dyn: {}, R: rng(905), max: lean ? 36 : 110, busy: 1, fresh: false, obst: [], near: 58 });
    for (const q in T.dyn) cars.dyn[q] = props.dynamic(q === 'bus' ? q : 'car_' + q, q === 'bus' ? 'busFar' : 'car_' + q + 'Far', 48);
    Object.assign(folk, { c: G.crowd.again(small.own, props.P), tr: cars, R: rng(906), max: lean ? 36 : 130, busy: 1, w: [], n: 0, fear: null, here: false });
    this.dyn = {}; this.was = new Map(); this.R = rng(907); this.toot = 0; this.eye = { x: 0, y: 0, z: 0, fx: 0, fz: 1 }; this.me = { x: 0, y: 0, z: 0, hs: 0 }; this.a = [0, 0, 0, 0]; this.on = false; this.still = still; this.stood = []; this.queue = queue.map(([p, ...a]) => ({ p, a, tint: carTint(p, this.R) }));
  }
  // the model of a train, a boat, a helicopter: made when the first one of its kind is there
  list(q, p) { const car = SPEC[p], m = car ? (p === 'bus' ? p : 'car_' + p) : model(q); return this.dyn[q] ??= this.props.dynamic(m, PREFABS[m + 'Far'] ? m + 'Far' : null, 72); }

  update(dt) {
    const { G, o: [ox, oy, oz], k, cars, folk, eye: E, me: M, a, R } = this, S = G.S, C = G.P.camera, c = C.position, here = this.over(S.p.x, S.p.z, 14) && S.p.y < 40;
    E.x = (c.x - ox) / k; E.y = (c.y - oy) / k; E.z = (c.z - oz) / k; const e = C.matrixWorld.elements, l = hypot(e[8], e[10]) || 1; E.fx = -e[8] / l; E.fz = -e[10] / l;
    if (here !== this.on) {
      this.on = here; if (!here) { cars.cars.length = 0; folk.clear(); for (const p of this.stood) folk.c.remove(p); this.stood.length = 0; } else for (const [clip, x, y, z, yaw, type] of this.still) this.stood.push(folk.c.add({ clip, x, y, z, yaw, type }));
    }
    for (const { p, a, tint } of this.queue) this.list(p, p).push(a, a, tint, .3, hypot(a[0] - E.x, a[2] - E.z) + abs(E.y) * .5 > 90, 1, 0, 0, NIL);
    // what is under way out there
    for (const it of G.rails.items) {
      if (it.hid || it.x === undefined || this.shut && it.o === this.shut) continue; const d = hypot(it.x - E.x, it.z - E.z) + abs(E.y) * .5; let w = this.was.get(it); if (!w) this.was.set(it, w = [it.x, it.y, it.z, it.yaw]);
      a[0] = it.x; a[1] = it.y; a[2] = it.z; a[3] = it.yaw; if (abs(w[0] - a[0]) + abs(w[2] - a[2]) > 40) for (let i = 0; i < 4; i++) w[i] = a[i];
      this.list(it.look ?? it.p, it.p).push(a, w, it.tint ?? WHITE, it.lamp ?? .3, d > it.near, 1, it.pitch || 0, it.roll || 0, it.rig ?? it.spring ?? NIL); for (let i = 0; i < 4; i++) w[i] = a[i];
      if (it.p === 'heli') { const r = it.rot; a[0] = r?.x ?? it.x - .2 * sin(it.yaw); a[1] = r?.y ?? it.y + 3.72; a[2] = r?.z ?? it.z - .2 * cos(it.yaw); a[3] = r?.a ?? .6; this.list('rotor', 'rotor').push(a, a, WHITE, .3, true, 1, 0, 0, it.spin ?? NIL); }
    }
    for (const q in this.dyn) this.dyn[q].flush();
    if (here) {
      const t = dt * HASTE, feet = (S.feet - oy) / k, down = S.state === 'ground' && feet < 9; M.x = (S.p.x - ox) / k; M.z = (S.p.z - oz) / k; M.y = feet; M.hs = S.hs * 1.6;
      // somebody as high as a tower: that has to be seen, and there has to be a picture of it
      folk.update(t, M, E, M); for (const f of folk.w) {
        const p = f.p, x = p.x - M.x, z = p.z - M.z, d = hypot(x, z) || 1; if (d < 75 && f.look <= 0 && (f.m === 'walk' || f.m === 'stand') && R() < t * .4) { f.m0 = f.m; f.look = 30; folk.go(f, 'stare', ['wave', 'point', 'phone', 'look', 'phone'][R() * 5 | 0], 4 + R() * 6, .3); }
        if (down && d < SHOE) { const q = (SHOE - d) / d * min(1, t * 9); p.x += x * q; p.z += z * q; }
      }
      if (down) cars.obst.push({ x: M.x, z: M.z, r: SHOE + 1 }); cars.time = G.traffic.time - t; this.toot -= dt;
      for (const q of cars.cars) {
        const x = M.x - q.x, z = M.z - q.z, d = hypot(x, z), f = x * sin(q.yaw) + z * cos(q.yaw), at = () => ({ x: ox + q.x * k, y: oy + .05, z: oz + q.z * k });
        // whoever stands in the way hears about it; whoever steps on a car finds that it hops
        if (down && this.toot < 0 && q.v < 1 && f > 0 && f < 17 && abs(x * cos(q.yaw) - z * sin(q.yaw)) < 5) { this.toot = 1.1 + R() * 2.4; G.audio.play('horn', { v: .22, r: 2.3 + R() * .7, at: at(), ref: 5 }); }
        if (down && d < 4 && !(q.hop > -1.6)) { q.hop = 1; G.audio.note('boing', 620 + R() * 160, .18, { v: .16, at: at() }); } if (q.hop > -1.6) { q.hop -= dt * 2; const u = clamp(q.hop, 0, 1); q.y = .012 + sin(u * PI) * 2.6; q.pitch = sin(u * PI * 2) * -.22; } else q.y = .012;
      }
      cars.update(t, M, E, null); this.draw(t);
    } else if (this.last) { for (const q in cars.dyn) cars.dyn[q].flush(); this.draw(dt); }
    this.last = here;
  }
  // people are left out behind the camera and between it and the hero: both are asked in the measure of the large city
  draw(dt) { const h = U.uHero.value, { x, y, z } = h, { me: M, small, G } = this; h.set(M.x, M.y + .9 / this.k, M.z); this.folk.c.update(dt, small.see(G.P.camera), M); h.set(x, y, z); }
}
