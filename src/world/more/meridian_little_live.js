// What is awake in Little Meridian: the small city itself (small.js, small_solid.js), the garden railway, the machine that makes night, ducks among the ferries, a boat at the landing.
import { AT, SMALL, LINE, line, on } from './spots.js';
import { POND, inPond } from '../isles.js';
import { sin, cos, hypot, atan2 } from '../../core/exact.js';
import { damp } from '../../core/util.js';
import { KIND } from '../../game/fx.js';
import { Small } from './small.js';
import { solid, Over } from './small_solid.js';
import { Tiny } from './small_life.js';
import { hoop } from './little_hoop.js';
import { BRIDGES } from '../landmarks.js';
import * as L from './little_parts.js';
const { PI, min, abs } = Math, WHITE = 0xffffff, [ox, , oz] = SMALL.o;

export function littleLive(G, stage, gulls) {
  const by = id => stage.sites.find(s => s.id === id), M = by('little'), K = by('lsky'), D = (n, f, k = 1) => G.props.dynamic(n, f, k); if (!M) return {};
  const [x0, z0, x1, z1] = POND, small = G.small = new Small(G, { ...SMALL, pond: POND }), hard = solid(G.col, { ...SMALL, box: [ox + x0, oz + z0, ox + x1, oz + z1], over: (x, z, r = 0) => inPond(x - ox, z - oz) < r, top: 21 }), over = new Over(G, hard.over), tiny = small.tiny = new Tiny(G, small, { ...SMALL, over: hard.over, shut: BRIDGES.find(b => b.z > 0) }), ring = hoop(G, small); G.cam.col = hard.eye;
  const q = [0, 0, 0, 0], p = [0, 0, 0, 0];

  // ---- the garden railway: it waits at its only stop, goes round once with whoever sits down on it, and by itself while nobody is near
  const loco = D(L.engine, null), cars = D(L.car, null, 2), V = 5.6, UP = 3.5, far = LINE.len, dur = far / V + UP, home = { x: AT.lrail[0], y: AT.lrail[1], z: AT.lrail[2] };
  const when = t => { const a = V / UP, e = min(t, dur - t); return t <= 0 ? 0 : t >= dur ? far : e < UP ? (t < dur / 2 ? a * e * e / 2 : far - a * e * e / 2) : V * (t - UP / 2); };
  let s = 0, old = 0, ride = 0, trip = -1, rest = 9, chuff = 0; const put = (o, d, was) => { const a = line(d), b = line(was); for (let i = 0; i < 4; i++) { q[i] = a[i]; p[i] = b[i]; } o.push(q, p, WHITE, .5, false); };
  stage.at({ x: ox, y: 4, z: oz + 12.8 }, 330, dt => {
    const h = G.S.p, near = hypot(h.x - home.x, h.z - home.z) < 13; if (ride > 0) ride -= dt; else if (trip >= 0) { trip += dt; s = when(trip); if (trip > dur) { trip = -1; s = 0; rest = 14; } } else if ((rest -= near ? 0 : dt) < 0) trip = 0;
    if (abs(s - old) > 9) old = s; put(loco, s + 1.72, old + 1.72); put(cars, s, old); put(cars, s - 1.55, old - 1.55); const v = dt > 0 ? (s - old) / dt : 0; old = s;
    // smoke, and a sound for every turn of the wheels
    chuff += abs(v) * dt / .68 + dt * .25; if (chuff < 1) return; chuff = 0; const [x, y, z, a] = line(s + 1.72), c = { x: x + sin(a) * .58, y: y + .8, z: z + cos(a) * .58 }; G.fx.add(KIND.DUST, c.x, c.y, c.z, sin(a) * v * .4, .9 + G.R() * .3, cos(a) * v * .4, .09, 1.7, [.62, .62, .62], .16, { gr: .5, dr: .8 }); if (abs(v) > .4 && hypot(h.x - x, h.z - z) < 70) G.audio.note('drum', 210 + G.R() * 20, .05, { v: .12, at: c });
  }, loco, cars);

  // ---- the machine that makes night: sun and moon change places
  const beam = D(L.skyBeam, null), lever = D(L.skyLever, null); let lean = 0;
  stage.at(K, 260, dt => { lean = damp(lean, small.day.goal % 24 ? -.2 : .2, 1.4, dt); q[0] = K.x; q[1] = K.y + L.SKY.h + .12; q[2] = K.z; q[3] = K.yaw; beam.push(q, q, WHITE, .5, false, 1, 0, lean); const [x, z] = K.w(0, .16); q[0] = x; q[1] = K.y + 1.22; q[2] = z; lever.push(q, q, WHITE, .5, false, 1, 0, lean * 3.4); }, beam, lever);

  // ---- ducks: a family that swims in rounds, a few who sleep on the water, one who is a road block
  const drake = D(b => L.duck(b, true), null, 4), hen = D(b => L.duck(b, false), null, 4), young = D(L.duckling, null, 6), trail = (t, r, x, z, k) => { const a = t / r; return [ox + x + cos(a) * r + sin(a * 2.3) * k, oz + z + sin(a) * r * .8 + cos(a * 1.7) * k]; };
  const swim = (o, t, [r, x, z, k], bob = 0, sc = 1) => { const [a, c] = trail(t, r, x, z, k), [u, v] = trail(t + .4, r, x, z, k); q[0] = a; q[1] = SMALL.o[1] - 1.7 * SMALL.k + .008 * sin(t * 5 + bob); q[2] = c; q[3] = atan2(u - a, v - c); o.push(q, q, WHITE, .5, false, sc); };
  stage.at({ x: ox, y: 2, z: oz + 60 }, 260, (dt, t) => {
    const A = [11, 14, 158, 2.2], B = [7, -76, 60, 1.4], C = [16, 120, 20, 5]; swim(hen, t * .42, A); for (let i = 0; i < 5; i++) swim(young, t * .42 - .62 - i * .3 + .05 * sin(t * 1.7 + i * 2), [A[0] + .1 * sin(t * .6 + i), ...A.slice(1)], i, .9 + i % 2 * .15); swim(drake, t * .36, B); swim(hen, t * .36 - 1.4, B, 2); swim(drake, t * .3, C, 1); swim(hen, t * .3 + 1.7, C, 3);
  }, drake, hen, young);

  // ---- a boat for the way home, gulls on the landing
  G.rails.moor?.({ k: 'boat', x: AT.lpier[0] + 4.2, y: 0, z: AT.lpier[2] + 17, yaw: PI, tint: 0xb23b2a, ride: 'boat' });
  gulls.add({ x: AT.lpier[0], y: 6, z: AT.lpier[2] + 20, r: 26, h: 12, seats: [on('lpier', -1.88, 1.05, 4.05, .4), on('lpier', 1.88, 1.05, 10.95, 2.2), on('lpier', -1.88, 1.05, 17.85, -1.1), on('lgate', 0, 5.12, .1, .3), on('lrail', 1.2, 2.86, .8, 1)], air: 3 });
  return {
    paths: { gardenline(t) { if (t > dur + .4) return null; trip = -1; rest = 20; s = when(t); ride = .3; const [x, y, z, a] = line(s); return [x, y + .02, z, a]; } },
    on: { gardenline(n) { if (!n) return; const c = { x: home.x, y: home.y + 1, z: home.z }; for (const [k, f] of [[0, 880], [.02, 1109], [.5, 880], [.52, 1109]]) G.later(k, () => G.audio.note('pipe', f, .34, { v: .3, at: c })); } },
    run: { threecities: () => ring.run(), smallnight() { small.day.turn(); G.audio.note('gong', 196, 2.4, { v: .5, at: K }); } },
    update(dt) { small.day.update(dt); ring.update(dt); tiny.update(dt); over.update(dt); },
  };
}
