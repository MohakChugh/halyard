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
import { DUCK, CAT } from './meridian_little.js';
import { duck, cat } from './pets.js';
const { PI, min, max, abs, sign } = Math, WHITE = 0xffffff, [ox, , oz] = SMALL.o;

// who of the small city has come to look, in its own measure: round the cat at a distance that is thought to be safe, and at both barriers of the closed bridge, where a few cars have been waiting for days
const CLIPS = ['look', 'phone', 'folded', 'point', 'pockets', 'look', 'hip', 'call'], still = [], queue = [];
for (let i = 0; i < 22; i++) { const a = -.5 + i * .285 + sin(i * 2.4) * .08, r = 11.5 + (i * 37 % 10) * .42, x = CAT.x * 25 + cos(a) * r * 1.12, z = CAT.z * 25 + sin(a) * r; if (z < 1375 || z > 1425 || x > -181) continue; still.push([CLIPS[i % 8], x, .16, z, atan2(CAT.x * 25 - x, CAT.z * 25 - z), i * 5 % 12]); }
for (const [e, z, type] of [[-1, 5.6, 3], [-1, 1.2, 8], [-1, -1.4, 5], [-1, -4.2, 1], [-1, -7.6, 10], [-1, 9.4, 2], [1, -5.4, 6], [1, -.8, 9], [1, 2.2, 0], [1, 4.6, 4], [1, 8.2, 7]]) still.push([CLIPS[(type * 3 + 1) % 8], DUCK.e[e < 0 ? 0 : 1] * 25 + e * (1.5 + type % 3 * .4) * -1, 26.01, 1480 + z, -e * PI / 2, type]);
for (const [p, e, lane, d] of [['taxi', -1, 2.6, 0], ['sedan', -1, 2.6, 7], ['van', -1, 2.6, 14.4], ['bus', -1, 7.8, 3.4], ['hatch', -1, 7.8, 13.6], ['suv', 1, 2.6, 0], ['coupe', 1, 2.6, 6.8], ['truck', 1, 7.8, .6], ['sedan', 1, 7.8, 8.4]]) queue.push([p, DUCK.e[e < 0 ? 0 : 1] * 25 + e * (6.6 + d), 26.02, 1480 - e * lane, -e * PI / 2]);

export function littleLive(G, stage, gulls) {
  const by = id => stage.sites.find(s => s.id === id), M = by('little'), K = by('lsky'), D = (n, f, k = 1) => G.props.dynamic(n, f, k); if (!M) return {};
  const [x0, z0, x1, z1] = POND, small = G.small = new Small(G, { ...SMALL, pond: POND }), hard = solid(G.col, { ...SMALL, box: [ox + x0, oz + z0, ox + x1, oz + z1], over: (x, z, r = 0) => inPond(x - ox, z - oz) < r, top: 21 }), over = new Over(G, hard.over), tiny = small.tiny = new Tiny(G, small, { ...SMALL, over: hard.over, shut: BRIDGES.find(b => b.z > 0), still, queue }), ring = hoop(G, small); G.cam.col = hard.eye;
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
  const eye = G.P.camera.position, near = G.P.lean ? 3 : 9, drake = D(b => duck(b, true), b => duck(b, true, 2.2), 4), hen = D(b => duck(b, false), b => duck(b, false, 2.2), 4), young = D(L.duckling, null, 6), trail = (t, r, x, z, k) => { const a = t / r; return [ox + x + cos(a) * r + sin(a * 2.3) * k, oz + z + sin(a) * r * .8 + cos(a * 1.7) * k]; };
  const swim = (o, t, [r, x, z, k], bob = 0, sc = 1) => { const [a, c] = trail(t, r, x, z, k), [u, v] = trail(t + .4, r, x, z, k); q[0] = a; q[1] = SMALL.o[1] - 1.7 * SMALL.k + .008 * sin(t * 5 + bob); q[2] = c; q[3] = atan2(u - a, v - c); o.push(q, q, WHITE, .5, o !== young && hypot(eye.x - a, eye.y - 2, eye.z - c) > near, sc); };
  stage.at({ x: ox, y: 2, z: oz + 60 }, 260, (dt, t) => {
    const A = [11, 14, 158, 2.2], B = [7, -76, 60, 1.4], C = [16, 120, 20, 5]; swim(hen, t * .42, A); for (let i = 0; i < 5; i++) swim(young, t * .42 - .62 - i * .3 + .05 * sin(t * 1.7 + i * 2), [A[0] + .1 * sin(t * .6 + i), ...A.slice(1)], i, .9 + i % 2 * .15); swim(drake, t * .36, B); swim(hen, t * .36 - 1.4, B, 2); swim(drake, t * .3, C, 1); swim(hen, t * .3 + 1.7, C, 3);
  }, drake, hen, young);

  // ---- the duck on her nest in the middle of the bridge looks round for whoever comes, and says what she thinks. The cat breathes
  const broody = D(b => duck(b, false), b => duck(b, false, 2.2)), puss = D(b => cat(b, { pose: 'curl', coat: 'ginger', seed: 3 }), b => cat(b, { pose: 'curl', coat: 'ginger', seed: 3, g: 2.2 })), away = p => hypot(eye.x - p.x, eye.y - p.y, eye.z - p.z) > near, nest = { x: ox + DUCK.x, y: DUCK.y + .04, z: oz + DUCK.z }, bed = { x: ox + CAT.x, y: CAT.y, z: oz + CAT.z }; let look = PI / 2 - .4, quiet = 1, purr = 0;
  const quack = n => { for (let i = 0; i < n; i++) G.later(i * .24, () => G.audio.play('quack', { v: .8, r: .92 + G.R() * .16, at: nest, ref: 5 })); };
  stage.at(nest, 60, (dt, t) => {
    const h = G.S.p, d = hypot(h.x - nest.x, h.z - nest.z); let turn = 0; if (d < 6) { const a = atan2(h.x - nest.x, h.z - nest.z), e = atan2(sin(a - look), cos(a - look)); if (abs(e) > .3) { turn = sign(e) * min(abs(e), .9 * dt); look += turn; } }
    quiet -= dt; if (d < 2.6 && quiet < 0) { quiet = 5 + G.R() * 6; quack(1 + G.R() * 3 | 0); }
    q[0] = nest.x; q[1] = nest.y + .003 * sin(t * 2.1) + (turn ? .006 * abs(sin(t * 9)) : 0); q[2] = nest.z; q[3] = look; broody.push(q, q, WHITE, .5, away(nest), 1.05, 0, turn ? .05 * sin(t * 9) : 0);
  }, broody);
  stage.at(bed, 60, (dt, t) => {
    const h = G.S.p; q[0] = bed.x; q[1] = bed.y; q[2] = bed.z; q[3] = CAT.yaw; puss.push(q, q, WHITE, .5, away(bed), 1.2 * (1 + .011 * sin(t * 1.7)));
    if ((purr -= dt) < 0 && hypot(h.x - bed.x, h.z - bed.z) < 2.4) { purr = 2.35; G.audio.play('purr', { v: .7, at: bed, ref: 3 }); }
  }, puss);

  // ---- a boat for the way home, gulls on the landing
  G.rails.moor?.({ k: 'boat', x: AT.lpier[0] + 4.2, y: 0, z: AT.lpier[2] + 17, yaw: PI, tint: 0xb23b2a, ride: 'boat' });
  gulls.add({ x: AT.lpier[0], y: 6, z: AT.lpier[2] + 20, r: 26, h: 12, seats: [on('lpier', -1.88, 1.05, 4.05, .4), on('lpier', 1.88, 1.05, 10.95, 2.2), on('lpier', -1.88, 1.05, 17.85, -1.1), on('lgate', 0, 5.12, .1, .3), on('lrail', 1.2, 2.86, .8, 1)], air: 3 });
  return {
    paths: { gardenline(t) { if (t > dur + .4) return null; trip = -1; rest = 20; s = when(t); ride = .3; const [x, y, z, a] = line(s); return [x, y + .02, z, a]; } },
    on: { roadblock: () => quack(3), thirdsister: () => G.audio.play('meow', { v: .7, r: .8, at: bed, ref: 4 }), gardenline(n) { if (!n) return; const c = { x: home.x, y: home.y + 1, z: home.z }; for (const [k, f] of [[0, 880], [.02, 1109], [.5, 880], [.52, 1109]]) G.later(k, () => G.audio.note('pipe', f, .34, { v: .3, at: c })); } },
    run: { threecities: () => ring.run(), smallnight() { small.day.turn(); G.audio.note('gong', 196, 2.4, { v: .5, at: K }); } },
    update(dt) { small.day.update(dt); ring.update(dt); tiny.update(dt); over.update(dt); },
  };
}
