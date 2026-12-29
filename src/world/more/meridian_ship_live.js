// What is awake on board the Perpetua: the wheel that turns when nobody holds it, the engine telegraph and what the engine room has to say, a whistle, leaves that come down, a pond, a hammock, a fire on the beach, a frog with something on its mind.
import { sin, cos, hypot } from '../../core/exact.js';
import { damp, lerp, smooth } from '../../core/util.js';
import { KIND } from '../../game/fx.js';
import { S, SHIP } from './ship_parts.js';
import { helm, orderLever, C, FUN, B } from './ship_house.js';
import { POND, WHEEL, ORDER, HAMMOCK, FROG, JETTY, MASTS, TREES, BED, hammock } from './meridian_ship.js';
import { isleY } from '../isles.js';
import { pool } from './wet.js';
const { PI, floor, abs } = Math, TAU = PI * 2, WHITE = 0xffffff, STEP = .66;

const LEAF = [[.56, .10, .03], [.70, .26, .05], [.78, .42, .08], [.40, .06, .03], [.62, .34, .10]];
// what comes back up the speaking tube: at once, and after a while
const SAYS = [['Engine room says we are growing as fast as we can.', 'Engine room says that was four millimetres. Upwards.'], ['Engine room asks which way the sea is.', 'Engine room says never mind, it has found a squirrel.'], ['Engine room says full ahead, and has anybody seen the coal.', 'Engine room says it was mushrooms. Full ahead all the same.'], ['Engine room says yes, captain. Which one of you is it?', 'Engine room would like its blanket back.']];

export function shipLive(G, stage, gulls) {
  const T = stage.sites.find(s => s.id === 'ship'); if (!T) return {}; const { fx, audio } = G, R = G.R, on = (x, y, z, yaw = 0) => { const [X, Y, Z, A] = T.spot(...S(x, y, z), yaw); return { x: X, y: Y, z: Z, yaw: A }; }, level = (x, y, z, yaw = 0) => { const [X, Y, Z, A] = T.spot(x, y, z, yaw); return { x: X, y: Y, z: Z, yaw: A }; }, near = (o, r) => hypot(G.S.p.x - o.x, G.S.p.z - o.z) < r && abs(G.S.p.y - o.y) < r;
  // ---- the pond: rings run over it from where the frog sits
  const mid = S((POND.x0 + POND.x1) / 2, POND.y, 0), a = (POND.x1 - POND.x0) / 2 - .1, w = POND.w - .1, corner = [[a, -w], [a, w], [-a, w], [-a, -w]], frog = S(FROG[0], POND.y, FROG[1]);
  const water = pool(G, T.spot(mid[0], POND.y + .03, mid[2]), (t, s) => { const u = t / TAU * 4, k = floor(u) % 4, v = u - floor(u), p = corner[k], q = corner[(k + 1) % 4]; return [lerp(p[0], q[0], v) * s, lerp(p[1], q[1], v) * s]; }, 48, [frog[0] - mid[0], frog[2] - mid[2], .16]); water.visible = false;
  // ---- what turns: the wheel, the handle of the telegraph, the hammock
  const D = f => G.props.dynamic(f, null, 1), W = D(helm), V = D(orderLever), H = D(hammock), hub = on(...WHEEL), post = on(ORDER[0], ORDER[1] + 1.16, ORDER[2], -PI / 2), line = on(HAMMOCK.x, HAMMOCK.y, HAMMOCK.z, PI / 2), pipe = on(FUN.x + 2.25, FUN.y1 - .05, .9), engine = on(-34, 3, 0), tube = on(ORDER[0], ORDER[1] + 1, ORDER[2]), q = [0, 0, 0, 0], p = [0, 0, 0, 0];
  let turn = 0, order = 1, lever = (order - 2) * STEP, busy = 0, beat = 0, after = '', th = .05, om = 0, ride = 0, fall = 0, burst = 0, smoke = 0, croak = 3, n = 0;
  const put = (d, o, was, pitch = 0, roll = 0) => { q[0] = o.x; q[1] = o.y; q[2] = o.z; q[3] = o.yaw; d.push(q, was ?? q, WHITE, .5, false, 1, pitch, roll); };
  stage.at(T, 170, (dt, t, d) => {
    turn += dt * (.35 * sin(t * .21) + .12 * sin(t * .83)) * (busy > 0 ? 9 : 1); put(W, hub, null, turn); lever = damp(lever, (order - 2) * STEP, 7, dt); put(V, post, null, 0, -lever + SHIP.roll);
    // the hammock is a pendulum; the wind keeps it going, whoever lies in it a little more
    om += (-sin(th) * 9.81 / 1.9 - om * .06 + (ride > 0 ? .55 : .16) * sin(t * 2.2) * smooth(.34, .1, abs(th))) * dt; th += om * dt; ride -= dt; put(H, line, null, 0, th);
  }, W, V, H);
  // ---- leaves come down one by one, and many at once when the whistle or the engine shakes the trees
  const leaf = v => { const [x, z, , k] = TREES[R() * TREES.length | 0], a = R() * TAU, e = R() ** .5 * 2.6 * k, o = on(x + cos(a) * e, BED + (3.4 + R() * 3.6) * k, z + sin(a) * e), W = G.view.wind ?? { x: 1.4, z: -.8 }; fx.add(KIND.PAPER, o.x, o.y, o.z, W.x * .4 + (R() - .5) * v, -.2, W.z * .4 + (R() - .5) * v, .045 + R() * .05, 4 + R() * 2.5, LEAF[R() * 5 | 0], 1, { g: .55, dr: .45, sp: 3.4 }); };
  const steam = (n, v = 5) => { for (let i = 0; i < n; i++) fx.add(KIND.DUST, pipe.x, pipe.y + .2, pipe.z, (R() - .5) * 1.2, v * (.6 + R() * .6), (R() - .5) * 1.2, .3 + R() * .2, 2 + R() * 1.4, [.84, .85, .85], .30, { gr: 1.1, dr: .9 }); }, fire = level(-30, isleY(T.w(-30, -22)[0], T.w(-30, -22)[1]) - T.y + .15, -22);
  stage.at(T, 210, (dt, t, d) => {
    water.visible = d < 210; if (d > 205) return; if ((fall -= dt) < 0) { fall = burst > 0 ? .03 : .3 + R() * .5; leaf(burst > 0 ? 3 : 1); } burst -= dt;
    if ((smoke -= dt) < 0) { smoke = .2; fx.add(KIND.DUST, fire.x, fire.y + .3, fire.z, .4 + R() * .3, .9 + R() * .4, (R() - .5) * .3, .2, 4, [.26, .26, .27], .12, { gr: .4, dr: .1 }); fx.glow(fire, [1, .46, .14], .55 + R() * .2, .24); if (R() < .3) fx.add(KIND.SPARK, fire.x, fire.y + .2, fire.z, (R() - .5) * .6, 1.4 + R(), (R() - .5) * .6, .012, 1.1, [5, 2, .5], 1, { g: -.4 }); if (busy <= 0 && R() < .16) steam(1, 1.2); }
    // full ahead: the engine turns over, everything trembles, nothing moves
    if (busy > 0) { busy -= dt; if ((beat -= dt) < 0 && busy > 1.2) { beat = busy > 9 ? .62 : .40; audio.note('drum', 40, .34, { v: .8, at: engine }); audio.note('drum', 58, .12, { v: .3, at: engine }); steam(3, 6); if (near(tube, 60)) G.cam.shake?.(.16); } if (busy <= 1.2 && order === 4) { order = 1; audio.note('bell', 1320, .5, { at: tube }); G.ui.toast?.(after); } }
  });
  // ---- the frog: two words, now and then
  { const o = level(frog[0], POND.y + .3, frog[2]); stage.at(T, 60, dt => { if ((croak -= dt) > 0) return; croak = 5 + R() * 6; if (!near(o, 14)) return; for (const [k, f] of [[0, 128], [.16, 104]]) G.later(k, () => audio.note('string', f, .11, { v: .5, at: o })); }); }
  // ---- gulls on masts, booms and rails; a boat at the jetty
  const seat = (x, y, z, yaw) => { const o = on(x, y, z, yaw); return [o.x, o.y, o.z, o.yaw]; }, [m0, m1] = MASTS, y2 = B.y1 + .13, seats = [seat(m0, SHIP.D + 19.75, 0, 1), seat(m1, SHIP.D + 20.55, 0, 2.2), seat(m0 - 5, SHIP.D + 10.1, -1.9, .4), seat(50.6, SHIP.D + 2.7, 0, 1.6), seat(C.x0 + 1, C.y1 + .32, 3, -.6), seat(C.x1 - .6, C.y1 + .32, -3.4, 1.9), seat(-43.9, y2 + 1.02, 1.2, -1.4), seat(-43.9, y2 + 1.02, -2, -1.9), seat(24.5, SHIP.D + 1.32, 5, .3)];
  for (const [e, z] of [[-1.05, JETTY.z1 + .3], [1.05, JETTY.z1 + 7.1]]) { const o = level(JETTY.x + e, JETTY.y + 1.07, z, e * 2); seats.push([o.x, o.y, o.z, o.yaw]); }
  gulls.add({ x: T.x, y: T.y + 14, z: T.z, r: 46, h: 17, seats, air: 6 }); { const o = level(JETTY.x + 2.5, 0, JETTY.z1 + 3.5, .04); G.rails.moor?.({ k: 'boat', x: o.x, y: 0, z: o.z, yaw: o.yaw, tint: 0xd8c9a4, ride: 'boat' }); }
  return {
    // the feet of whoever sits in the hammock and looks out over the port rail
    paths: { hammock() { ride = .4; const l = HAMMOCK.sag + .40, e = sin(th) * l, o = on(HAMMOCK.x, HAMMOCK.y, HAMMOCK.z); const [X, Z] = [T.w(0, -1)[0] - T.w(0, 0)[0], T.w(0, -1)[1] - T.w(0, 0)[1]]; return [o.x + X * e, o.y - cos(th) * l, o.z + Z * e, T.yaw + PI, -th, 0]; } },
    on: { hammock(k) { if (k && abs(om) < .4) om = .5; }, shiphorn() { burst = 2.2; steam(26, 9); gulls.scare(T.x, T.z, 90); }, ponddive() { G.later(1.9, () => gulls.scare(T.x, T.z, 24)); } },
    run: { fullahead() { if (busy > 0) return; const [now, later] = SAYS[n++ % SAYS.length]; order = 4; busy = 10.5; beat = 1.5; burst = 7; after = later; for (const k of [0, .28]) G.later(k, () => audio.note('bell', 1180, .7, { at: tube })); G.later(1.1, () => { audio.note('bell', 1560, .5, { v: .6, at: tube }); G.ui.toast?.(now); }); G.later(1.6, () => gulls.scare(T.x, T.z, 60)); } },
  };
}
