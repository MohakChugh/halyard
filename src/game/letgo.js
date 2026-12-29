// What people let go of: lanterns, balloons, kites, doves, paper boats, petals. Each of them drifts away on the same light wind.
import { PREFABS, M } from '../world/prefabs.js';
import { RANGE } from '../world/props.js';
import { damp, lerp, smooth, angDiff, lin, packRGB } from '../core/util.js';
const { sin, cos, atan2, hypot, min, max, PI } = Math, TAU = PI * 2, FAR = 700;
const tint = l => l.map(h => packRGB(lin(h))), WHITE = 16777215, FLAME = packRGB([1, .50, .13]), CLOTH = tint([0xe5482d, 0xf0b429, 0x2f8f86, 0x3d6fb4, 0xd9628f, 0x8b5fb0]), ROSE = [[.95, .55, .62], [.98, .78, .80], [.93, .40, .48]];

const SHAPE = {
  // a diamond of cloth on two sticks, and a tail with bows
  kite: b => { const A = [0, .78, 0], B = [.56, .2, -.1], C = [0, -.78, 0], D = [-.56, .2, -.1], O = [0, .2, .05]; b.s(0xffffff, .8, 0, M.plain, 1); b.tri(A, D, O); b.tri(C, B, O); b.s(0xf4ecdc, .8); b.tri(A, O, B); b.tri(C, O, D); b.s(0x6a4c30, .7); b.bar(A, C, .018); b.bar(B, [0, .2, -.02], .016); b.bar(D, [0, .2, -.02], .016);
    for (let i = 0, y = -.78, x = 0; i < 9; i++) { const u = sin(i * 1.1) * .16, v = y - .2; b.s(0x4a4038, .8); b.bar([x, y, 0], [u, v, 0], .012); b.s(0xffffff, .8, 0, M.plain, 1); b.tri([u, v, 0], [u + .12, v + .06, .01], [u + .12, v - .06, .01]); b.tri([u, v, 0], [u - .12, v - .06, .01], [u - .12, v + .06, .01]); x = u; y = v; } },
  balloon: b => { b.s(0xffffff, .22, 0, M.plain, 1); b.lathe([[0, 0], [.05, .02], [.15, .14], [.195, .28], [.185, .4], [.12, .5], [0, .54]], 14); b.cyl([0, -.03, 0], [0, .01, 0], .03, .012, 6); b.s(0xe8e2d6, .8); b.bar([0, -.03, 0], [.03, -.5, .02], .006); b.bar([.03, -.5, .02], [0, -.95, 0], .006); },
  // folded from a sheet of paper, with a light in it
  boat: b => { b.s(0xf6f1e4, .85); const L = [0, .02, .34], K = [0, .02, -.34], l = [-.13, .13, 0], r = [.13, .13, 0], t = [0, .3, 0], bow = [0, .2, .42], st = [0, .2, -.42]; b.tri(L, r, bow); b.tri(L, bow, l); b.tri(K, st, r); b.tri(K, l, st); b.tri([0, 0, 0], r, L); b.tri([0, 0, 0], L, l); b.tri([0, 0, 0], K, r); b.tri([0, 0, 0], l, K); b.tri([0, .06, .17], [0, .06, -.17], t);
    b.s(0xffb765, .8, 0, M.neon, 0, .9); b.cyl([.045, .05, .05], [.045, .13, .05], .022, .018, 7); }
};
// a white bird with its wings up, and one with its wings down: seen in turns they beat
const dove = u => b => { b.s(0xf4f2ec, .8); b.at(0, 0, 0, 0, PI / 2); b.lathe([[0, .2], [.035, .17], [.04, .12], [.075, .02], [.07, -.08], [.03, -.17], [0, -.2]], 8); b.at(); b.tri([-.07, 0, -.34], [.07, 0, -.34], [0, .02, -.12]); b.s(0xd98a4a, .6); b.tri([-.012, 0, .19], [.012, 0, .19], [0, -.01, .235]); b.s(0xfbfaf6, .8);
  for (const s of [-1, 1]) { const e = [s * .26, u * .16, .03], g = [s * .52, u * .22 - .03, -.1]; b.quad([s * .05, .03, .09], e, [s * .24, u * .15, -.14], [s * .05, .03, -.08]); b.tri(e, g, [s * .24, u * .15, -.14]); } };
SHAPE.dove = dove(1.5); SHAPE.dove2 = dove(-.9);
for (const k in SHAPE) { PREFABS['do_' + k] = SHAPE[k]; RANGE['do_' + k] = FAR; }

// how each of them moves. i: { x, y, z, vx, vy, vz, yaw, pitch, roll, t, a: its own number from 0 to 1 }, w: the wind
const W = [0, 0], air = (i, w, up, k, dt) => { i.vx = damp(i.vx, w[0], k, dt); i.vz = damp(i.vz, w[1], k, dt); i.vy = damp(i.vy, up, k, dt); };
export const LET = {
  lantern: { ask: 'Let a lantern go', pf: 'wishlamp', s: 1.35, life: 90, lamp: 1, step(i, w, dt) { const k = smooth(28, 12, i.t) * (1.3 + i.a * .6); W[0] = lerp(w[0], sin(i.dir) * k, k ? .85 : 0); W[1] = lerp(w[1], cos(i.dir) * k, k ? .85 : 0); air(i, W, .75 + i.a * .35 + min(.7, i.t * .03), .5, dt); i.roll = sin(i.t * .9 + i.a * 9) * .09; i.yaw += dt * .15; } },
  balloon: { ask: 'Let a balloon go', pf: 'do_balloon', s: 1.5, life: 55, col: 1, step(i, w, dt) { air(i, w, 2.6 + i.a * .5, .9, dt); i.roll = sin(i.t * 1.7 + i.a * 9) * .16; i.pitch = cos(i.t * 1.3 + i.a * 5) * .1; } },
  // stands in the wind on its string for a while, then the string gives
  kite: { ask: 'Fly a kite', pf: 'do_kite', s: 2.3, life: 75, col: 1, step(i, w, dt, D) { const u = sin(i.dir), v = cos(i.dir), t = i.t, held = t < 58, f = smooth(0, 7, t), px = i.hx + (u * 21 + v * sin(t * .55 + i.a * 9) * 7) * f, pz = i.hz + (v * 21 - u * sin(t * .55 + i.a * 9) * 7) * f, py = i.hy + (19 + cos(t * .83 + i.a * 9) * 4) * f;
    if (held) { i.vx = (px - i.x) * 1.4; i.vy = (py - i.y) * 1.4; i.vz = (pz - i.z) * 1.4; } else air(i, [u * 3, v * 3], 2.2, .8, dt); i.yaw = atan2(-u, -v) + sin(t * .7) * .3; i.pitch = -.55; i.roll = damp(i.roll, -((v * i.vx - u * i.vz)) * .12 + sin(t * 3.1) * .05, 3, dt); if (held) D.G.fx.ray({ x: i.hx, y: i.hy, z: i.hz }, { x: i.x, y: i.y, z: i.z }, .012, [.8, .78, .72], 3, -.7); } },
  dove: { ask: 'Let a dove go', pf: 'do_dove', pf2: 'do_dove2', s: 1.6, life: 34, step(i, w, dt) { const far = i.t > 12, r = far ? .05 : .9 - i.t * .05; i.dir += r * dt * (i.a > .5 ? 1 : -1); const v = 6.5 + i.a * 2.5; i.vx = damp(i.vx, sin(i.dir) * v, 1.8, dt); i.vz = damp(i.vz, cos(i.dir) * v, 1.8, dt); i.vy = damp(i.vy, i.t < 1.2 ? 5 : far ? .9 : 1.9 + sin(i.t * 1.4 + i.a * 9) * 1.2, 2.5, dt); i.yaw = atan2(i.vx, i.vz); i.roll = r * (i.a > .5 ? -.5 : .5); i.pitch = -i.vy * .05; } },
  boat: { ask: 'Let a boat go', pf: 'do_boat', s: 1.7, life: 110, lamp: 1, step(i, w, dt, D) { const c = D.G.col, y = c.water(i.x, i.z), t = i.t; if (y < -90) { i.vy -= 9 * dt; return; } if (i.y > y + .02) { i.vy -= 9 * dt; i.y = max(i.y, y); } else { i.vy = 0; i.y = y + sin(t * 1.9 + i.a * 9) * .015; const k = .5 + i.a * .3, u = sin(i.dir), v = cos(i.dir), dry = c.water(i.x + u, i.z + v) < -90; if (dry) i.dir += dt * 1.2; i.vx = damp(i.vx, dry ? 0 : u * k + w[0] * .06, .8, dt); i.vz = damp(i.vz, dry ? 0 : v * k + w[1] * .06, .8, dt); } i.yaw += angDiff(i.yaw, i.dir + sin(t * .3 + i.a * 9) * .5) * dt; i.roll = sin(t * 1.6 + i.a * 7) * .07; i.pitch = sin(t * 1.2 + i.a * 3) * .05; } },
  petal: { ask: 'Throw petals' },
  // one frame for all of them
  update(D, dt) { const l = D.loose, { G } = D, d = D.dyn; if (!l.length && !D.was) return; D.was = l.length; const g = .35 + D.t * .013, w = [sin(g) * 1.3, cos(g) * 1.3], c = G.P.camera.position; let lamps = 0;
    for (let n = l.length - 1; n >= 0; n--) { const i = l[n], K = i.K; i.t += dt; if (i.t < 0) continue; if (i.t > K.life) { l.splice(n, 1); continue; } K.step(i, w, dt, D); i.x += i.vx * dt; i.y += i.vy * dt; i.z += i.vz * dt;
      const { q, p } = i, r = hypot(i.x - c.x, i.y - c.y, i.z - c.z), s = K.s * smooth(-.02, .5, i.t) * smooth(K.life, K.life - 5, i.t); for (let k = 0; k < 4; k++) p[k] = q[k]; q[0] = i.x; q[1] = i.y; q[2] = i.z; q[3] = i.yaw; if (!i.was) { i.was = 1; for (let k = 0; k < 4; k++) p[k] = q[k]; } if (r > FAR || s < .01) continue;
      const pf = K.pf2 && sin(i.t * (i.vy > 1 ? 30 : 17) + i.a * 9) < 0 ? K.pf2 : K.pf; (d[pf] ??= G.props.dynamic(pf, null, 90)).push(q, p, i.tint, .5, false, s, i.pitch, i.roll); if (K.lamp && r < 45 && lamps < 3) { lamps++; G.fx.light(i, [1.5, .8, .3], 5); } }
    for (const k in d) d[k].flush(); }
};
// the sound of letting go: [which, how loud, how high, how many beats of a wing]
const HUSH = { lantern: ['whoosh', .3, .6], dove: ['swish', .7, 1.5, 7], kite: ['whoosh', .5, .8], boat: ['splash', .1, 1.8], balloon: ['swish', .5, .7], petal: ['swish', .6, .9] };
// which way the air is free: where the hero looks, or else the nearest side without a wall
const clear = (G, S) => { const a = atan2(S.f.x, S.f.z), h = {}; for (const d of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, PI]) if (!G.col.ray(S.p.x, S.p.y + 1.5, S.p.z, sin(a + d) * .87, .5, cos(a + d) * .87, 60, h)) return a + d; return a; };
// from the hands of the hero, and as many again from others who stand around
export function release(D, o) { const { G } = D, S = G.S, K = LET[o.what] ?? LET.lantern, R = G.R, open = clear(G, S), m = o.many ?? 1, hx = S.p.x + S.f.x * .5, hy = S.p.y + .55, hz = S.p.z + S.f.z * .5; const [snd, v, r, n = 1] = HUSH[o.what] ?? HUSH.lantern; for (let i = 0; i < n; i++) G.audio.play(snd, { v: v * (1 - i / n * .6), r, delay: i * .08 });
  if (K === LET.petal) { for (let i = 0; i < 26 + m * 6; i++) { const a = atan2(S.f.x, S.f.z) + (R() - .5) * 1.4, v = 1.5 + R() * 3.5; G.fx.add(3, hx, hy, hz, sin(a) * v, 1.5 + R() * 2.5, cos(a) * v, .035 + R() * .03, 4 + R() * 3, ROSE[R() * 3 | 0], 1, { g: 1.1, dr: 1.3, sp: 3 }); } return; }
  for (let i = 0; i < m; i++) { const a = open + (R() - .5) * 2.6, r = i ? 3 + R() * 8 : 0, x = i ? o.x + sin(a) * r : hx, z = i ? o.z + cos(a) * r : hz, f = i ? G.col.floor(x, z, o.y + 2).y : 0, y = i ? (Math.abs(f - o.y) < 3 ? f : o.y) + 1.5 : hy, yaw = open;
    D.loose.push({ K, x, y, z, hx: x, hy: y - .3, hz: z, vx: S.f.x * .6, vy: .4, vz: S.f.z * .6, yaw, dir: (o.yaw ?? yaw) + (R() - .5) * (o.what === 'dove' ? 2.4 : .5), pitch: 0, roll: 0, a: R(), t: i ? -R() * min(4, m * .3) : 0, tint: K.col ? CLOTH[(R() * 2 + i * 1.7 | 0) % CLOTH.length] : K === LET.lantern ? FLAME : WHITE, q: [0, 0, 0, 0], p: [0, 0, 0, 0] }); }
  while (D.loose.length > (G.P.lean ? 40 : 80)) D.loose.shift(); }
