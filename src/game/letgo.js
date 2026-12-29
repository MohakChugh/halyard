// What people let go of: lanterns, balloons, kites, doves, paper boats, petals. Each is held in the hands for a moment first, and then
// drifts away on the same light wind. What they look like is in render/airy.js; how they move is here.
import { B } from '../hero/rig.js';
import { damp, lerp, smooth, clamp, angDiff, lin, packRGB } from '../core/util.js';
import { turned } from '../render/airy.js';
const { sin, cos, atan2, hypot, min, max, abs, exp, sqrt, PI } = Math, TAU = PI * 2, FAR = 900;
const tints = l => l.map(h => packRGB(lin(h))), WHITE = 16777215;
const PAPER = tints([0xffa63d, 0xff8f2e, 0xffb84f, 0xf77436]), SHEET = tints([0xfff8e8, 0xf6d9c8, 0xd6e6ea, 0xf7e7a8]);
const CLOTH = tints([0xd23a24, 0x1f6fa8, 0xe29a1b, 0x1f8a78, 0xc8457a, 0x6d4aa0]), RUBBER = tints([0xe02f2a, 0xf5b81c, 0x2f8fd0, 0xef5f9a, 0x47a84a, 0x8a55c0]);
const BITS = { petal: tints([0xf4a7b8, 0xfbd3da, 0xe77f98, 0xfdeef0]), leaf: tints([0xb5561c, 0xc98a25, 0x6f7a24, 0x8c3a1a]), straw: tints([0xd9b45c, 0xc49a45, 0xe6cb82, 0xa98238]) }; BITS.tuft = BITS.straw;
const v0 = { x: 0, y: 0, z: 0 }, v1 = { x: 0, y: 0, z: 0 }, W = [0, 0];

// how each of them moves. i: { x, y, z, vx, vy, vz, yaw, pitch, roll, t: seconds since it was let go, a: its own number from 0 to 1 }, w: the wind
const air = (i, x, z, up, k, dt) => { i.vx = damp(i.vx, x, k, dt); i.vz = damp(i.vz, z, k, dt); i.vy = damp(i.vy, up, k, dt); };
export const LET = {
  // slowly at first, then faster as the air in it gets warmer; over the roofs first and with the wind later
  lantern: { ask: 'Let a lantern go', at: [0, .10, .04], s: 1.2, life: 95, lamp: [1.5, .74, .26], tint: PAPER,
    step(i, w, dt) {
      const k = smooth(30, 13, i.t) * (1.3 + i.a * .6), m = k ? .85 : 0;
      air(i, lerp(w[0], sin(i.dir) * k, m), lerp(w[1], cos(i.dir) * k, m), .25 + min(1.1, i.t * .16) + i.a * .4, .7, dt);
      i.roll = sin(i.t * .9 + i.a * 9) * .07; i.pitch = cos(i.t * .7 + i.a * 5) * .06; i.yaw += dt * (.12 + i.a * .1);
    } },
  balloon: { ask: 'Let a balloon go', at: [0, 1.02, .02], s: 1, life: 60, tint: RUBBER,
    step(i, w, dt) {
      const g = sin(i.t * 1.1 + i.a * 9) * .7; air(i, w[0] * 1.3 + g, w[1] * 1.3 + cos(i.t * .9 + i.a * 4) * .7, 2.2 + i.a * .5, 1.2, dt);
      i.roll = damp(i.roll, -i.vx * .10, 3, dt); i.pitch = damp(i.pitch, i.vz * .10, 3, dt); i.yaw += dt * .4;
    } },
  // stands in the wind on its string for a while, then the string gives
  kite: { ask: 'Fly a kite', at: [0, .10, .26], s: 1.5, life: 80, tint: CLOTH,
    step(i, w, dt, D) {
      const u = sin(i.dir), v = cos(i.dir), t = i.t, held = t < 64, f = smooth(0, 8, t), side = (sin(t * .55 + i.a * 9) * 6 + sin(t * .23 + i.a * 4) * 4) * f;
      const px = i.hx + u * (2 + 20 * f) + v * side, pz = i.hz + v * (2 + 20 * f) - u * side, py = i.hy + 1 + (19 + cos(t * .83 + i.a * 9) * 3.5) * f;
      if (held) { const k = 1.3 * smooth(0, 1.2, t); i.vx = (px - i.x) * k; i.vy = (py - i.y) * k; i.vz = (pz - i.z) * k; } else air(i, u * 3.4, v * 3.4, 2.2, .8, dt);
      const x = i.hx - i.x, y = i.hy - i.y, z = i.hz - i.z, d = hypot(x, z), near = smooth(1, 6, d), across = v * i.vx - u * i.vz;
      i.yaw += angDiff(i.yaw, held ? atan2(x, z) : i.yaw + .2) * (1 - exp(-5 * dt)); i.pitch = damp(i.pitch, held ? lerp(.1, clamp(atan2(-y, d) - .05, .2, 1.1), near) : .5 + sin(t * 1.7) * .4, 4, dt);
      i.roll = damp(i.roll, clamp(across * .16, -.7, .7) + sin(t * 2.9 + i.a * 7) * .04, 3, dt); if (held) thread(D, i, dt);
    } },
  dove: { ask: 'Let a dove go', at: [0, .05, .04], s: 1.25, life: 40, tint: null,
    step(i, w, dt) {
      const far = i.t > 13, r = far ? .05 : .9 - i.t * .05, side = i.a > .5 ? 1 : -1, v = 6 + i.a * 2.5; i.dir += r * dt * side * smooth(.5, 1.5, i.t);
      i.vx = damp(i.vx, sin(i.dir) * v, 1.8, dt); i.vz = damp(i.vz, cos(i.dir) * v, 1.8, dt); i.vy = damp(i.vy, i.t < 1.4 ? 4.2 : far ? .9 : 1.7 + sin(i.t * 1.4 + i.a * 9) * 1.3, 2.5, dt);
      i.yaw = atan2(i.vx, i.vz); i.roll = damp(i.roll, r * side * .55 * smooth(.5, 1.5, i.t), 3, dt); i.pitch = damp(i.pitch, -atan2(i.vy, v) * .75 - .06, 4, dt);
      // it works hard while it climbs and spreads its wings when it sinks
      const go = smooth(-.5, 1.6, i.vy) * (sin(i.t * .9 + i.a * 7) > -.55 || i.t < 3 ? 1 : 0); i.open = damp(i.open, max(.06, go), i.open < 0 ? 14 : 4, dt); i.step = dt * TAU * lerp(4.2, 7.4, go);
    } },
  // finds its own way on the water and keeps off the shore
  boat: { ask: 'Let a boat go', at: [0, -.02, .10], s: 1.1, life: 120, lamp: [1.0, .5, .18], tint: SHEET, low: 1,
    step(i, w, dt, D) {
      const c = D.G.col, y = c.water(i.x, i.z), t = i.t; if (y < -90 && i.y < i.floor + .04) { /* no water anywhere near: it stands where it was put down */ i.y = i.floor; i.vx = i.vy = i.vz = 0; return; } if (y < -90 || i.y > y + .03) { i.vy -= 5 * dt; i.y = max(i.y, y); return; }
      const k = (.42 + i.a * .3) * smooth(0, 3, t), u = sin(i.dir), v = cos(i.dir), dry = c.water(i.x + u, i.z + v) < -90; if (i.vy < -.3) D.G.fx.ring({ x: i.x, y: y + .02, z: i.z }, [.5, .5, .5], .1, .7, .8);
      i.vy = 0; i.y = y - .012 + sin(t * 1.9 + i.a * 9) * .012; if (dry) i.dir += dt * 1.2;
      i.vx = damp(i.vx, dry ? 0 : u * k + w[0] * .06, .8, dt); i.vz = damp(i.vz, dry ? 0 : v * k + w[1] * .06, .8, dt);
      i.yaw += angDiff(i.yaw, i.dir + sin(t * .3 + i.a * 9) * .5) * dt; i.roll = sin(t * 1.6 + i.a * 7) * .06; i.pitch = sin(t * 1.2 + i.a * 3) * .045;
      if ((i.wet = (i.wet ?? 0) - dt) < 0 && i.r < 40) { i.wet = .3; D.G.P.waves?.press(i.x, i.z, i.yaw, .34, .14, .012, 0); }
    } },
  petal: { ask: 'Throw petals', at: [0, .06, .06], life: 1 },

  // one frame for all of them
  update(D, dt) {
    const l = D.loose, { G } = D, c = G.P.camera.position, g = .35 + D.t * .013; W[0] = sin(g) * 1.3; W[1] = cos(g) * 1.3; let lamps = 0;
    for (let n = l.length - 1; n >= 0; n--) {
      const i = l[n], K = i.K, shy = i.t < 0; i.px = i.x; i.py = i.y; i.pz = i.z; i.t += dt; i.step = 0; if (i.hold) hold(D, i, dt); else if (i.t < 0) continue; if (i.t > K.life) { l.splice(n, 1); continue; }
      if (!i.hold) { if (i.k !== 'dove') i.open = min(1, i.open + dt * .8); K.step(i, W, dt, D); i.x += i.vx * dt; i.y += i.vy * dt; i.z += i.vz * dt; } if (shy || i.fresh) { i.px = i.x; i.py = i.y; i.pz = i.z; i.fresh = 0; }
      const r = i.r = hypot(i.x - c.x, i.y - c.y, i.z - c.z), s = i.s * smooth(0, .4, i.age += dt) * smooth(K.life, K.life - 5, i.t); if (r > FAR || s < .01) continue;
      i.beat = (i.beat + i.step) % TAU; turned(i.q, i.yaw, i.pitch, i.roll); D.air.put(i.k, i, s, i.open, i.k === 'dove' ? i.step : smooth(.1, .9, i.open), i.beat);
      if (K.lamp && r < 45 && lamps < 3) { lamps++; v0.x = i.x; v0.y = i.y + .15 * s; v0.z = i.z; G.fx.light(v0, K.lamp, 5.5 * smooth(.1, .9, i.open)); }
    }
    bits(D, dt); D.air.flush();
  }
};
// the sound of letting go: [which, how loud, how high, how many beats of a wing]
const HUSH = { lantern: ['whoosh', .3, .6], dove: ['swish', .7, 1.5, 9], kite: ['whoosh', .5, .8], boat: ['splash', .1, 1.8], balloon: ['swish', .5, .7], petal: ['swish', .6, .9] };
const sound = (G, k) => { const [n, v, r, m = 1] = HUSH[k]; for (let i = 0; i < m; i++) G.audio.play(n, { v: v * (1 - i / m * .7), r, delay: i * .12 }); };
// in the hands: it sits between them, a lantern fills with warm air, a dove looks round. Whoever walks off lets go at once
function hold(D, i, dt) {
  const { G } = D, S = G.S, m = G.view.m, [x, y, z] = i.K.at; m.point(B.handL, .47, 1.19, .15, D.pl); m.point(B.handR, -.47, 1.19, .15, D.pr); const a = D.pl, b = D.pr, u = S.f.x, v = S.f.z;
  i.x = (a.x + b.x) / 2 + u * z; i.y = (a.y + b.y) / 2 + y; i.z = (a.z + b.z) / 2 + v * z; i.yaw = atan2(u, v) + (i.k === 'kite' ? PI : 0); i.vx = u * .5; i.vy = .5; i.vz = v * .5; i.t = 0; i.hold -= dt; if (i.open >= 0) i.open = min(1, i.open + dt * 1.1);
  if (i.hold > 0 && S.act?.name === i.pose && hypot(G.input.mx, G.input.my) < .3) return; i.hold = 0; i.hx = a.x; i.hy = a.y; i.hz = a.z; i.floor = S.feet; const o = i.o; sound(G, i.k); if (i.to) land(i);
  if (S.act?.name === i.pose || !S.act && S.state === 'ground') S.play(i.to ? 'reach' : 'letgo', .75, { fade: .16, lock: false }); if (i.k === 'petal') { i.t = 1e3; toss(D, a, b, u, v, o.many ?? 1); }
}
// a boat goes from the hands onto the water beside them
const land = i => { const [x, y, z] = i.to, h = max(.05, i.y - y), t = sqrt(2 * h / 5) || .1; i.vx = (x - i.x) / t; i.vz = (z - i.z) / t; i.vy = 0; };
// both hands full of petals, and more from those who stand around
function toss(D, a, b, u, v, m) { const { G } = D, R = G.R; for (let i = 0, n = 34 + m * 8; i < n; i++) { const h = i & 1 ? a : b, w = (R() - .5) * 1.1, s = 1.2 + R() * 3.4; scatter(D, 'petal', h.x, h.y + .05, h.z, (u + v * w) * s, 2.2 + R() * 2.6, (v - u * w) * s, 11); } }
// the string: from the hand that holds it, or from a stick in the ground, up to the bridle. It hangs through a little
function thread(D, i, dt) {
  const { G } = D, S = G.S, n = 10, near = S.state === 'ground' && hypot(S.p.x - i.ox, S.p.z - i.oz) < 1.8 && !G.cineOn; let x = i.ox, y = i.floor + .36, z = i.oz;
  if (near && !i.peg) { const p = G.view.m.point(B.handR, -.47, 1.19, .15, D.pr); x = p.x; y = p.y; z = p.z; } else i.peg = 1; const k = 1 - exp(-12 * dt); i.hx += (x - i.hx) * k; i.hy += (y - i.hy) * k; i.hz += (z - i.hz) * k;
  const q = i.q, bx = .02, by = .15 * i.s, bz = .65 * i.s, tx = 2 * (q[1] * bz - q[2] * by), ty = 2 * (q[2] * bx - q[0] * bz), tz = 2 * (q[0] * by - q[1] * bx); // the bridle in the world
  const ex = i.x + bx + q[3] * tx + q[1] * tz - q[2] * ty, ey = i.y + by + q[3] * ty + q[2] * tx - q[0] * tz, ez = i.z + bz + q[3] * tz + q[0] * ty - q[1] * tx, sag = hypot(ex - i.hx, ey - i.hy, ez - i.hz) * .06;
  for (let j = 0; j <= n; j++) { const f = j / n; v1.x = lerp(i.hx, ex, f); v1.y = lerp(i.hy, ey, f) - sag * 4 * f * (1 - f); v1.z = lerp(i.hz, ez, f); if (j) G.fx.ray(v0, v1, .007, [.82, .80, .74], 3, -.8); v0.x = v1.x; v0.y = v1.y; v0.z = v1.z; }
  if (i.peg) { D.peg.x = D.peg.px = i.ox; D.peg.y = D.peg.py = i.floor; D.peg.z = D.peg.pz = i.oz; D.air.put('peg', D.peg, 1); }
}

// ---- small things that tumble down and stay lying for a while. k: petal, leaf or straw
const FALL = { petal: [1.0, 2.6, 5], leaf: [1.15, 2.2, 4], straw: [4.2, 1.1, 7], tuft: [3.6, 1.3, 4] }; // how fast each sinks, how much the air holds it, how fast it turns
export function scatter(D, k, x, y, z, vx, vy, vz, stay = 9, s = 1) {
  const R = D.G.R, l = D.bits, a = R() * TAU, b = R() * TAU, c = BITS[k]; if (l.length >= D.most) l.shift();
  l.push({ k, x, y, z, px: x, py: y, pz: z, vx, vy, vz, q: [sin(a) * sin(b), cos(a) * sin(b), sin(a * 3) * cos(b), cos(a * 3) * cos(b)], ax: R() - .5, ay: R() - .5, az: R() - .5, w: 1 + R(), a: R(), tint: c[R() * c.length | 0], s: s * (.8 + R() * .5), t: 0, on: 0, f: -99, look: 0, stay: stay * (.7 + R() * .6), yaw: R() * TAU });
}
function bits(D, dt) {
  const l = D.bits, { G } = D, col = G.col, c = G.P.camera.position;
  for (let n = l.length - 1; n >= 0; n--) {
    const i = l[n], [sink, hold_, spin] = FALL[i.k], q = i.q; i.px = i.x; i.py = i.y; i.pz = i.z; i.t += dt;
    if (!i.on) {
      const e = exp(-hold_ * dt), g = i.t * spin * i.w + i.a * 9; if ((i.look -= dt) < 0) { i.look = .3; const y = col.floor(i.x, i.z, i.y + .4).y, w = col.water(i.x, i.z); i.f = max(y, w); i.wet = w > y; }
      i.vx = W[0] * .5 + (i.vx - W[0] * .5) * e; i.vz = W[1] * .5 + (i.vz - W[1] * .5) * e; i.vy = -sink + (i.vy + sink) * e; i.x += (i.vx + cos(g) * .35) * dt; i.y += (i.vy + sin(g * 2) * .25) * dt; i.z += (i.vz + sin(g) * .35) * dt;
      const h = spin * i.w * dt, x = i.ax * h, y = i.ay * h, z = i.az * h, [a, b, d, w] = q; q[0] = a + (x * w + y * d - z * b); q[1] = b + (y * w + z * a - x * d); q[2] = d + (z * w + x * b - y * a); q[3] = w - (x * a + y * b + z * d);
      if (i.y <= i.f + .006) { i.y = i.f + .006 + i.a * .004; i.on = i.t; i.vx = i.vz = 0; }
    } else { const k = 1 - exp(-14 * dt), y = sin(i.yaw / 2), w = cos(i.yaw / 2), s = q[1] * y + q[3] * w < 0 ? -1 : 1; q[0] += (.04 * s - q[0]) * k; q[1] += (y * s - q[1]) * k; q[2] += (.03 * s - q[2]) * k; q[3] += (w * s - q[3]) * k; if (i.wet) { i.x += W[0] * .05 * dt; i.z += W[1] * .05 * dt; } }
    const m = 1 / (hypot(q[0], q[1], q[2], q[3]) || 1); q[0] *= m; q[1] *= m; q[2] *= m; q[3] *= m; const u = i.on ? i.t - i.on - i.stay : 0; if (u > .8 || i.t > 60) { l.splice(n, 1); continue; } if (hypot(i.x - c.x, i.z - c.z) < 90) D.air.put(i.k, i, i.s * min(1, i.t * 8) * (1 - smooth(0, .8, u)));
  }
}

// which way the air is free: where the hero looks, or else the nearest side without a wall
const HIT = {}, SIDES = [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, PI];
const clear = (G, S) => { const a = atan2(S.f.x, S.f.z); for (const d of SIDES) if (!G.col.ray(S.p.x, S.p.y + 1.5, S.p.z, sin(a + d) * .87, .5, cos(a + d) * .87, 60, HIT)) return a + d; return a; };
// the nearest water beside the hero, and somewhere within reach of the arms if there is some
const shore = (G, S) => { const a = atan2(S.f.x, S.f.z); for (let r = .7; r < 9; r += .4) for (const d of SIDES) { const x = S.p.x + sin(a + d) * r, z = S.p.z + cos(a + d) * r, y = G.col.water(x, z); if (y > -90 && abs(y - S.feet) < 6 && G.col.water(x + sin(a + d) * .4, z + cos(a + d) * .4) > -90) return [x, y, z, a + d]; } return null; };
// from the hands of the hero, and as many again from others who stand around
export function release(D, o) {
  const { G } = D, S = G.S, R = G.R, k = LET[o.what] ? o.what : 'lantern', K = LET[k], m = k === 'petal' ? 1 : o.many ?? 1, to = k === 'boat' ? shore(G, S) : null, dir = to ? to[3] : clear(G, S), pose = K.low ? 'work' : 'offer', c = K.tint;
  if (to) S.f.set(sin(dir), 0, cos(dir)); S.play(pose, 2, { fade: .2, lock: false });
  for (let i = 0; i < m; i++) {
    const a = dir + (R() - .5) * 2.6, r = 3 + R() * 8, x = o.x + sin(a) * r, z = o.z + cos(a) * r, w = k === 'boat' ? G.col.water(x, z) : -99, f = i ? G.col.floor(x, z, o.y + 2).y : 0; if (i && k === 'boat' && w < -90) continue;
    D.loose.push({ K, k, o, pose, to: i ? null : to, x: i ? x : S.p.x, y: i ? k === 'boat' ? w + .02 : (abs(f - o.y) < 3 ? f : o.y) + 1.35 : S.p.y, z: i ? z : S.p.z, px: 0, py: 0, pz: 0, vx: 0, vy: .3, vz: 0, yaw: dir, pitch: 0, roll: 0, q: [0, 0, 0, 1], dir: (o.yaw ?? dir) + (R() - .5) * (k === 'dove' ? 2.4 : .5),
      a: R(), s: K.s ?? 1, tint: c ? c[(R() * 3 + i * 1.7 | 0) % c.length] : WHITE, t: i ? -R() * min(5, m * .3) - .9 : 0, age: 0, fresh: 1, hold: i ? 0 : k === 'lantern' ? 1.15 : k === 'petal' ? .6 : 1, open: k === 'dove' ? -1 : k === 'lantern' ? .1 : 1, beat: 0, step: 0, hx: x, hy: f + 1, hz: z, ox: i ? x : S.p.x - S.f.z * .45, oz: i ? z : S.p.z + S.f.x * .45, floor: i ? f : S.feet, peg: i ? 1 : 0 });
  }
  const most = G.P.lean ? 40 : 80; if (D.loose.length > most) D.loose.splice(0, D.loose.length - most);
}
// birds that a loud bell startles: off the roofs around it, and away
export function flock(D, o, n = 7) {
  const { G } = D, R = G.R; for (let i = 0; i < n; i++) {
    const a = R() * TAU, r = 3 + R() * 7, x = o.x + sin(a) * r, z = o.z + cos(a) * r, f = G.col.floor(x, z, o.y + 3).y, y = (abs(f - o.y) < 6 ? f : o.y + 2 + R() * 3) + .1;
    D.loose.push({ K: LET.dove, k: 'dove', o, pose: '', to: null, x, y, z, px: x, py: y, pz: z, vx: 0, vy: 2, vz: 0, yaw: a, pitch: 0, roll: 0, q: [0, 0, 0, 1], dir: a + (R() - .5), a: R(), s: 1.2, tint: WHITE, t: -.1 - R() * .5, age: .3, fresh: 1, hold: 0, open: .4, beat: R() * TAU, step: 0, hx: x, hy: y, hz: z, ox: x, oz: z, floor: y, peg: 0 });
  }
  sound(G, 'dove');
}
