// What is awake at the Bathtub: the tap that nobody has turned off, rings and foam on the water, steam, a candle, soap bubbles from the ring, one of them large enough for a hero, wet footprints of somebody who went to answer the door.
import { sin, cos, hypot } from '../../core/exact.js';
import { smooth, lerp } from '../../core/util.js';
import { KIND } from '../../game/fx.js';
import { oval, TUB, TAP, TRAY } from './tub_parts.js';
import { WAND } from './meridian_tub.js';
import { pool, jet, film, puddle, Bubbles } from './wet.js';
import { Track } from './track.js';
const { PI, min } = Math, TAU = PI * 2;

// a wet foot, four metres long: the sole and five toes, as outlines round 0, 0, toes to +z. s: left -1 or right 1
const foot = s => [[[-.55, -1.9], [0, -2.1], [.55, -1.9], [.72, -1.4], [.62, -.7], [.5, 0], [.72, .6], [.95, 1.1], [.8, 1.5], [.2, 1.62], [-.45, 1.5], [-.86, 1.05], [-.62, .4], [-.12, -.1], [-.2, -.7], [-.62, -1.35]].map(([x, z]) => [x * s, z]), ...[[-.62, 1.95, .36], [-.12, 2.08, .24], [.26, 2.02, .21], [.6, 1.86, .19], [.9, 1.62, .17]].map(([x, z, r]) => puddle(x * s, z, r, x * 9, 9))];
// the way of the large bubble, in metres from the middle of the tub; where the seat is
const WAY = [[-26.5, .5, 0], [-29.5, 2.2, -1.5], [-31, 6.5, -9], [-25, 11.5, -20], [-10, 16, -27], [8, 19.5, -25], [22, 22.5, -15], [30, 24.5, 2], [27, 25, 18], [12, 23, 28], [-6, 20.5, 26], [-18, 18.5, 14], [-17, 17, 2], [-8, 16, -5], [2, 15.6, -1], [5.5, 14.6, 8], [4.5, 9.5, 14.4], [3.4, 4, 15.6], [3, .55, 15.4]];

export function tubLive(G, stage, gulls) {
  const T = stage.sites.find(s => s.id === 'tub'); if (!T) return {}; const { fx, audio } = G, R = G.R, at = (x, y, z, yaw = 0) => { const [X, Y, Z, A] = T.spot(x, y, z, yaw); return { x: X, y: Y, z: Z, yaw: A }; }, near = (o, r) => hypot(G.S.p.x - o.x, G.S.p.z - o.z) < r;
  // ---- the water, the jet, the footprints: three meshes that wait until somebody comes
  const still = [pool(G, T.spot(0, TUB.water + .035, 0), (t, s) => oval(t, s * .938), 56, [TAP.out, 0, 1]), jet(G, T.spot(TAP.out, TAP.mouth + .12, 0), .74, .58, TAP.mouth - TUB.water + .16)];
  { const L = [], put = (p, x, z, a) => { const c = cos(a), s = sin(a); L.push(p.map(([u, v]) => T.w(x + u * c + v * s, z - u * s + v * c))); }; [[-2.5, 7.6, 2.0, -1], [-6.6, 11.2, 2.35, 1], [-11.6, 9.6, 2.2, -1], [-16.4, 14.2, 2.5, 1], [-22.2, 14.6, 2.3, -1], [-26.6, 20.4, 2.6, 1], [-32.4, 22.0, 2.45, -1], [-35.8, 27.4, 2.6, 1]].forEach(([x, z, a, s]) => { for (const o of foot(s)) put(o, x, z + 8, a); });
    for (const [x, z, r, k] of [[-18.9, 37.2, 1.6, 2], [15.2, 11.2, 1.1, 5], [13.4, 9.2, .7, 1], [-5, -8.2, .9, 3], [12.2, 10.4, .45, 9], [-20.6, 35.2, .5, 4], [1, -10, .6, 7], [20.4, -2, .8, 8], [-9.2, 12, .7, 6]]) L.push(puddle(...T.w(x, z), r, k)); still.push(film(G, L, T.y + .014)); }
  for (const m of still) m.visible = false; const soap = new Bubbles(G), ring = { ...at(WAND.x, WAND.y, WAND.z), r: WAND.r * .97, s: .37, k: .9, what: 1, w: T.yaw }, big = { x: 0, y: 0, z: 0, r: 0, s: .81, w: 1 }; soap.fix.push(ring, big);
  const tap = at(TAP.out, TUB.water, 0), cup = at(-7.2, TRAY.y + 1.9, 5.2), flame = at(-8.1, TRAY.y + 1.86, -4.2); let steam = 0, wash = 0, next = 1, foamy = 0, skin = 1, lit = 0;
  stage.at(T, 330, (dt, t, d) => {
    const w = d < 330, W = G.view.wind ?? { x: 1.4, z: -.8 }; for (const m of still) m.visible = w;
    // steam over the water and from the tea; drops and foam under the tap
    if ((steam -= dt) < 0) { steam = .16; const a = R() * TAU, k = R() ** .5 * .8, [x, z] = oval(a, k), o = at(x, TUB.water + .3, z), v = .35 + R() * .3; fx.add(KIND.DUST, o.x, o.y, o.z, W.x * .3, v, W.z * .3, .8, 3.6 + R() * 2, [.80, .84, .86], .055, { gr: .55, dr: .1 }); if (R() < .4) fx.add(KIND.DUST, cup.x, cup.y, cup.z, .05, .5, .04, .22, 2.6, [.85, .86, .86], .10, { gr: .3, dr: .1 }); }
    if (d < 120) { for (let i = 0; i < 2; i++) { const a = R() * TAU, v = 1.2 + R() * 1.8; fx.add(KIND.DROP, tap.x + cos(a) * .6, tap.y + .06, tap.z + sin(a) * .6, cos(a) * v, 1.6 + R() * 2.2, sin(a) * v, .02 + R() * .025, .7, [.82, .9, .92], .6, { g: 9.8 }); } if ((foamy -= dt) < 0) { foamy = .22; fx.add(KIND.FOAM, tap.x + (R() - .5), tap.y + .05, tap.z + (R() - .5), 0, 0, 0, .7, 1.6, [.86, .9, .9], .5, { gr: .9 }); } }
    if ((wash -= dt) < 0) { wash = .55 + R() * .3; if (near(tap, 60)) audio.play('splash', { v: .10, r: .62 + R() * .2, at: tap, ref: 9 }); }
    if (d < 90 && (lit -= dt) < 0) { lit = .07; fx.glow(flame, [1, .62, .24], .42 + .05 * sin(t * 13) + .04 * sin(t * 29), .12); }
    // the ring: every now and then the wind blows a bubble out of its skin; small ones come off the foam
    if ((next -= dt) < 0) { next = 1.1 + R() * 1.6; const c = cos(T.yaw), s = sin(T.yaw); if (R() < .45 && big.r < .1) { const n = 1 + (R() * 3 | 0); for (let i = 0; i < n; i++) soap.add(ring.x - c * .3, ring.y + (R() - .5) * 1.6, ring.z + s * .3, .22 + R() * .5, -c * (1.1 + R()), .5, s * (1.1 + R()), 9 + R() * 9); } else { const [x, z] = oval(R() * TAU, .8), o = at(x, TUB.water + .5, z); soap.add(o.x, o.y, o.z, .10 + R() * .3, 0, .8, 0, 7 + R() * 8); } }
    skin = min(1, skin + dt * .5); ring.k = .9 * skin; if (big.r > 0 && !G.doings?.cur) big.r = 0; soap.update(dt, [W.x * .45, W.z * .45]); if (!w) soap.rest();
  });
  // ---- the ride: up out of the ring, once round the bathroom, over the tea and down on the mat, where it bursts
  const way = new Track(WAY), V = 5.4, L = way.len, T0 = 1.5, o = [], end = at(3, .13, 15.4, .3), q = [0, 0, 0, 0, 0, 0]; let away = null;
  const along = t => { t -= T0; if (t <= 0) return 0; const a = 3.4, b = L - V * 1.6; let s = t < a ? V * t * t / (2 * a) : V * (t - a / 2); if (s > b) { const k = (s - b) / V; s = b + V * 1.6 * (1 - 1 / (1 + k / 1.6 * 1.0)); } return s; };
  const paths = { bubble(t) { const s = along(t); if (L - s < .9) return null; way.at(s, o); const p = T.spot(o[0], o[1] + .16 * sin(t * 1.7) * smooth(1.5, 4, t), o[2], 0); q[0] = p[0]; q[1] = p[1]; q[2] = p[2]; q[3] = o[3] + T.yaw; q[4] = 0; q[5] = .05 * sin(t * 1.3); big.r = 1.78 * smooth(-.2, 1.3, t); big.x = p[0]; big.y = p[1] + lerp(1.65, 1.32, smooth(0, 1.4, t)); big.z = p[2]; return q; } };
  const burst = n => { const d = G.doings.list.find(d => d.id === 'bubble'); if (n) { away ??= d?.to; if (d) d.to = [end.x, end.y, end.z, end.yaw]; skin = 0; audio.play('whoosh', { v: .25, r: 1.4, at: ring }); return; } if (d && away) { const to = away; G.later(.1, () => { d.to = to; }); } if (big.r > .2) { soap.pop(big, .8); audio.play('splash', { v: .2, r: 1.7, at: big }); } big.r = 0; };
  // ---- birds on the rim, on the bottle and on the taps; a boat at the jetty
  const seat = (x, y, z, a) => T.spot(x, y, z, a), rim = (t, a) => { const [x, z] = oval(t, 1.03); return seat(x, TUB.top + .12, z, a); }, seats = [rim(.35, 1), rim(1.9, .2), rim(2.6, 2), rim(5.1, -1), seat(24, 14.17, -23, .8), seat(25.4, 12.42, -23.4, 2), seat(TAP.x, TAP.body + 2.62, TAP.z, 1.4), seat(TAP.x + 1.3, TAP.body + 2.5, -TAP.z, -.6), seat(-1.6, 11.3, 30.2, .4), seat(8.6, 13.0, 29.7, 2.2), seat(1.72, .86, 53.4, .7), seat(-1.72, .86, 56.8, -1)];
  gulls.add({ x: T.x, y: T.y + 10, z: T.z, r: 34, h: 14, seats, air: 4 });
  { const b = at(4.4, 0, 53, .1); G.rails.moor?.({ k: 'boat', x: b.x, y: 0, z: b.z, yaw: b.yaw, tint: 0xe8e2d4, ride: 'boat' }); }
  return { paths, on: { bubble: burst, sponge() { const s = at(-29, 2.3, 13); audio.play('splash', { v: .3, r: .7, at: s }); for (let i = 0; i < 16; i++) { const a = R() * TAU, v = 1 + R() * 2.5; fx.add(KIND.DROP, s.x + cos(a) * 1.4, s.y, s.z + sin(a) * 1.4, cos(a) * v, 1 + R() * 2.4, sin(a) * v, .03 + R() * .03, .8, [.8, .88, .9], .6, { g: 9.8 }); } } } };
}
