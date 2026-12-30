// Those who came to the fair and what they brought: the long kitchen tent, tables, the board on which somebody counts the days, carts, camels and bicycles by the gate, bales to sit on, and the people themselves.
// Measured like the fair, from the middle of the merry-go-round
import { M, TAU, INK, glow, face, skin, tube, rope, turn, script, known, raise, Solid } from './ravipura_kit.js';
import { plank, metal, cloth, bowl, kettle, garland } from './ravipura_goods.js';
import { rng } from '../../core/util.js';
import { sin, cos } from '../../core/exact.js';
const { abs, max, min, PI, floor } = Math, CREAM = 0xf3e6cc, CRIM = 0xa8322c, MUST = 0xd99a2e, SEA = 0x2f8f86, NAVY = 0x27456e;

// ---- the kitchen tent: three fields of cloth on twelve poles of bamboo, 15 m long. Its back is a wall of cloth, the front is open
const BAY = 5, LONG = BAY * 1.5, DEEP = 4.6;
// how high the cloth hangs: up at the poles, highest in the middle row, slack between them
const roof = (x, z) => { const f = ((x + LONG) / BAY) % 1, s = sin(PI * f), t = z / DEEP * 2, a = t < 1 ? 2.45 + .95 * t ** 1.5 : 3.4 - .62 * (t - 1) ** .72; return a - .24 * s * s - .05 * abs(sin(PI * t)) * s; };
function mess(b) {
  const far = b.far; b.solid(-LONG, 0, -.06, LONG, 2.3, .06); for (let i = 0; i < 3; i++) b.solid(-LONG + i * BAY, 2.5, 0, -LONG + (i + 1) * BAY, 2.72, DEEP); if (!b.I) return;
  const lay = (x0, x1, z0, z1, e, nu, nv) => skin(b, nu, nv, (u, v) => { const x = x0 + (x1 - x0) * u, z = z1 + (z0 - z1) * v; return [x, roof(min(x, LONG - 1e-4), z) + e, z]; }, { two: 1, su: x1 - x0, sv: z1 - z0, far: 4 });
  for (let i = 0; i < 3; i++) {
    const x = -LONG + i * BAY, c = x + BAY / 2, [A, B] = [[CRIM, MUST], [SEA, CREAM], [CRIM, MUST]][i], pen = c => b.s(c, .92, 0, M.canvas);
    pen(A); lay(x, x + BAY, 0, DEEP, 0, 10, 12); if (far) continue;
    // sewn on, above and below: a band round the field, and a flower with sixteen leaves
    pen(B); for (const e of [-.014, .014]) { lay(x + .32, x + .54, .3, DEEP - .3, e, 1, 10); lay(x + BAY - .54, x + BAY - .32, .3, DEEP - .3, e, 1, 10); lay(x + .54, x + BAY - .54, .3, .5, e, 8, 1); lay(x + .54, x + BAY - .54, DEEP - .5, DEEP - .3, e, 8, 1);
      const o = e * 1.6, up = e > 0 ? 1 : -1, P = (a, r) => { const X = c + cos(a) * r, Z = DEEP / 2 + sin(a) * r * .98; return [X, roof(X, Z) + o, Z]; };
      for (let q = 0; q < 16; q++) { const a = q / 16 * TAU, d = .14, V = [P(a - d * .5, .62), P(a - d, .98), P(a, 1.34), P(a + d, .98), P(a + d * .5, .62)]; face(b, up < 0 ? V : V.reverse(), [0, up, 0], p => [p[0], p[2]]); }
      for (const [r0, r1, col] of [[.42, .56, B], [.002, .32, i === 1 ? CRIM : CREAM]]) { pen(col); skin(b, 24, 2, (u, v) => P(up * u * TAU, r0 + (r1 - r0) * v), {}); } }
  }
  // the edge hangs down in tongues and stirs in the wind
  const tongue = (P, Q, c) => { b.s(c, .92, 0, M.cloth); skin(b, far ? 1 : 4, far ? 1 : 2, (u, v) => { const d = v * (.24 + .17 * sin(u * PI)); return [P[0] + (Q[0] - P[0]) * u, P[1] + (Q[1] - P[1]) * u - d, P[2] + (Q[2] - P[2]) * u, d]; }, { two: 1, far: 1 }); }, at = (x, z) => [x, roof(min(max(x, -LONG), LONG - 1e-4), z), z], n = far ? 6 : 30;
  for (let i = 0; i < n; i++) tongue(at(-LONG + i * 15 / n, DEEP + .01), at(-LONG + (i + 1) * 15 / n, DEEP + .01), [CREAM, CRIM, MUST][i % 3]); if (!far) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const P = [s * LONG, roof(s * LONG - (s > 0 ? 1e-4 : 0), i / 9 * DEEP), i / 9 * DEEP], Q = [s * LONG, roof(s * LONG - (s > 0 ? 1e-4 : 0), (i + 1) / 9 * DEEP), (i + 1) / 9 * DEEP]; tongue(P, Q, [CREAM, CRIM, MUST][i % 3]); }
  // the wall at the back, in folds, and a short piece of it at each side
  const wall = (P, Q, h, m) => { for (let i = 0; i < m; i++) { b.s([CREAM, CRIM, CREAM, SEA][i % 4], .95, 0, M.weave); skin(b, 5, 1, (u, v) => { const t = (i + u) / m, o = far ? 0 : .045 * sin(t * m * 7.3) * (1.1 - v); return [P[0] + (Q[0] - P[0]) * t + (Q[1] - P[1]) / 5 * o, .02 + v * h, P[1] + (Q[1] - P[1]) * t + (Q[0] - P[0]) / 15 * o]; }, { two: 1, su: 1, sv: h, far: 5 }); } };
  wall([-LONG, 0], [LONG, 0], 2.46, far ? 3 : 16); if (far) return; wall([-LONG, 1.7], [-LONG, 0], 2.4, 3); wall([LONG, 0], [LONG, 1.7], 2.4, 3);
  // bamboo, its knots, ropes and pegs
  for (let i = 0; i < 4; i++) for (const z of [0, DEEP / 2, DEEP]) { const x = -LONG + i * BAY, h = roof(min(x, LONG - 1e-4), z) + .16, c = i * 7 + z; b.s(0xc09a58, .55); tube(b, [[x, -.25, z, .05], [x + .02 * sin(c), h * .5, z, .046], [x, h, z, .038]], 7, { k: 3, cap: 2 }); b.s(0x8a6a38, .7); for (let y = .35 + .1 * sin(c); y < h - .2; y += .43) turn(b, [[.049, -.012], [.054, 0], [.049, .012]], 7, x + .02 * sin(c) * sin(y / h * PI), z, y);
    if (z !== DEEP / 2) { const o = z ? 1.5 : -1.3; b.s(0xcbb68c, .9); rope(b, [x, h - .1, z], [x + (i - 1.5) * .2, .05, z + o], .05, .011, 4); plank(b, 0x7a5a3c, i); b.bar([x + (i - 1.5) * .2, -.1, z + o - .04 * Math.sign(o)], [x + (i - 1.5) * .2, .2, z + o + .05 * Math.sign(o)], .05, .05); } }
  // marigolds from pole to pole, and lamps under the cloth
  for (let i = 0; i < 3; i++) { const x = -LONG + i * BAY; garland(b, Array.from({ length: 7 }, (_, q) => { const t = q / 6; return [x + .05 + t * (BAY - .1), 2.62 - 1.25 * t * (1 - t), DEEP - .04]; }), i & 1 ? 0xf0b428 : 0xe07818, .05, 46); for (const t of [.25, .75]) garland(b, [[x + t * BAY, 2.40, DEEP - .04], [x + t * BAY + .02, 2.1, DEEP - .03], [x + t * BAY, 1.84, DEEP - .04]], i & 1 ? 0xe07818 : 0xf0b428, .045, 14);
    const c = x + BAY / 2, y = roof(c, 2.3); b.s(0x1c1a18, .8); b.cyl([c, y, 2.3], [c, y - .42, 2.3], .008, .008, 4, 0); b.s(0x2f6a5a, .5, .3); turn(b, [[.20, -.02], [.21, 0], [.10, .10], [.03, .14]], 16, c, 2.3, y - .56); glow(b, 0xffc070, 1); turn(b, [[0, -.10], [.05, -.08], [.06, -.03], [.03, .02]], 10, c, 2.3, y - .56); }
  // mats on the ground, woven in stripes
  const R = rng(5); for (const [x, z, a] of [[-5.4, 2.7, .04], [-1.9, 3.0, -.05], [1.6, 2.8, .03], [5.2, 2.9, -.03]]) { b.at(x, 0, z, a); const C = [CRIM, NAVY, SEA][floor(R() * 3)]; for (let i = 0; i < 13; i++) { b.s(i % 6 === 0 ? INK : i % 3 === 0 ? CREAM : i % 3 === 1 ? C : MUST, .95, 0, M.weave); const p = -1.5 + i * 3 / 13, q = p + 3 / 13; b.quad([p, .075, .95], [q, .075, .95], [q, .075, -.95], [p, .075, -.95]); } b.t = null; }
}
known('rvMess', mess, 60, 1100);

// a long table with its benches, laid for eight: steel plates with small bowls, a kettle, a lantern
function mensa(b) {
  b.solid(-1.4, 0, -.36, 1.4, .74, .36); for (const s of [-1, 1]) b.solid(-1.35, 0, s * .82 - .15, 1.35, .45, s * .82 + .15); if (!b.I) return;
  for (let i = 0; i < 4; i++) { plank(b, [0xa98458, 0x9a7650, 0xb48e62, 0xa07c54][i], i + 2, .8); b.box(-1.4 + i % 2 * .02, .70, -.36 + i * .182, 1.4 - i * 7 % 3 * .015, .74, -.36 + i * .182 + .176); } for (const s of [-1, 1]) { plank(b, 0x9a7650, s + 5, .9); b.box(-1.35, .41, s * .82 - .15, 1.35, .45, s * .82 + .15); }
  if (b.far) return; plank(b, 0x6b4c34, 1, .9);
  for (const x of [-1.05, 1.05]) { for (const s of [-1, 1]) { b.bar([x, 0, s * .34], [x, .70, s * .12], .06, .06); for (const e of [-.10, .10]) b.bar([x * 1.08, 0, s * (.82 + e * 1.2)], [x * 1.08, .41, s * (.82 + e)], .05, .05); } b.box(x - .03, .62, -.33, x + .03, .70, .33); } b.bar([-1.05, .33, 0], [1.05, .33, 0], .05, .07);
  b.s(CRIM, .95, 0, M.weave); b.quad([-1.2, .744, .11], [1.2, .744, .11], [1.2, .744, -.11], [-1.2, .744, -.11]); b.s(MUST, .95, 0, M.weave); for (const s of [-1, 1]) b.quad([-1.2, .7455, s * .10 + .012], [1.2, .7455, s * .10 + .012], [1.2, .7455, s * .10 - .012], [-1.2, .7455, s * .10 - .012]);
  for (let i = 0; i < 8; i++) { const x = -1.02 + (i >> 1) * .68 + .03 * sin(i * 3), z = (i & 1 ? 1 : -1) * .235, y = .745; metal(b, 0xc4c8ca, .3); turn(b, [[.135, .004], [.142, .018], [.137, .018], [.128, .007], [0, .006]], 20, x, z, y); for (const [a, c] of [[.5, 0xd8902a], [2.0, 0x8a3a1e], [3.4, 0xf4f0e2]]) { const p = x + cos(a + i) * .078, q = z + sin(a + i) * .078; metal(b, 0xc4c8ca, .3); turn(b, [[.022, 0], [.034, .022], [.031, .022], [.028, .014]], 9, p, q, y + .006); b.s(c, .5); turn(b, [[.029, 0], [0, .002]], 9, p, q, y + .022); } b.s(0xfaf4e4, .9); turn(b, [[.05, 0], [.04, .018], [.015, .032], [0, .034]], 9, x + cos(i + 5) * .03, z + sin(i + 5) * .03, y + .006); }
  kettle(b, .36, .745, 0, .8); bowl(b, -.36, .745, 0, .11); b.s(0x3a3630, .5, .7); turn(b, [[.07, 0], [.075, .03], [.05, .05]], 12, 0, 0, .745); b.s(0xffe2b0, .1, 0, M.lamp, 0, .9); turn(b, [[.035, .05], [.05, .09], [.05, .14], [.03, .18]], 12, 0, 0, .745); b.s(0x3a3630, .5, .7); turn(b, [[.045, .18], [.05, .2], [.02, .24], [0, .25]], 12, 0, 0, .745); tube(b, [[-.055, .80, 0, .004], [-.075, .92, 0, .004], [0, 1.06, 0, .004], [.075, .92, 0, .004], [.055, .80, 0, .004]], 4, { k: 3 });
}
known('rvMensa', mensa, 34, 260);

// ---- the board by the gate. It says three days. Below, somebody has kept count: strokes in fives, and when the board was full another one was nailed to it, and another
known('rvDays', b => {
  const far = b.far, up = [[-1.55, -.4], [1.55, -.4]]; plank(b, 0x6b4c34, 2, .9); for (const [x, y] of up) b.box(x - .06, y, -.07, x + .06, 3.35, .05);
  // each board: how far right, how high its lower edge, its size, how crooked it hangs
  const B = [[0, 2.35, 3.5, .95, .01, CREAM], [-.05, 1.42, 3.4, .86, -.012, 0x35403c], [.10, .62, 3.0, .74, .03, 0x3a3a36], [1.95, 1.75, .95, 1.15, -.07, 0x35403c], [-2.02, 1.35, .8, .9, .09, 0x3d3a34]], R = rng(11);
  B.forEach(([x, y, w, h, a, c], k) => {
    const P = (u, v, z) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a), z]; const z = .07 + k * .006, W = w / 2, m = far ? 1 : max(2, Math.round(h / .24));
    for (let i = 0; i < m; i++) { plank(b, c, k * 5 + i, k ? .5 : .7); const v = i / m * h + .003, q = (i + 1) / m * h - .003, e = far ? 0 : (i * 5 + k) % 3 * .02; b.quad(P(-W - e, v, z), P(W - e, v, z), P(W - e, q, z), P(-W - e, q, z)); b.quad(P(W - e, v, z - .025), P(-W - e, v, z - .025), P(-W - e, q, z - .025), P(W - e, q, z - .025)); b.quad(P(-W - e, q, z), P(W - e, q, z), P(W - e, q, z - .025), P(-W - e, q, z - .025)); b.quad(P(W - e, v, z), P(W - e, v, z - .025), P(W - e, q, z - .025), P(W - e, q, z)); b.quad(P(-W - e, v, z - .025), P(-W - e, v, z), P(-W - e, q, z), P(-W - e, q, z - .025)); }
    if (far) return; b.s(0x2a2622, .5, .7); for (const s of [-1, 1]) for (const v of [.1, h - .1]) { const p = P(s * (W - .12), v, z); turn(b.at(p[0], p[1], z, 0, PI / 2), [[.014, 0], [.012, .006], [0, .008]], 6); b.t = null; }
    if (!k) { b.s(CRIM, .8); const f = (X, Y) => P(X, Y, z + .006); script(b, 'THE FAIR', -1.56, .50, 0, .34, { w: .065, on: f }); script(b, 'ONLY 3 DAYS', -1.56, .10, 0, .26, { w: .045, on: f }); return; }
    // strokes in chalk, five to a bundle; the hand was not always in the same mood
    b.s(0xf0ece0, .95); const line = (p, q, r) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.sqrt(dx * dx + dy * dy), nx = -dy / l * r, ny = dx / l * r; b.quad(P(p[0] - nx, p[1] - ny, z + .004), P(q[0] - nx, q[1] - ny, z + .004), P(q[0] + nx, q[1] + ny, z + .004), P(p[0] + nx, p[1] + ny, z + .004)); };
    const row = .15, cols = floor((w - .16) / .175); for (let v = h - .17; v > .03; v -= row) for (let i = 0; i < cols; i++) { const last = k === 4 && v - row <= .03 && i > 1; if (last) break; const X = -W + .10 + i * .175, j = () => (R() - .5) * .012; for (let q = 0; q < 4; q++) line([X + q * .028 + j(), v + j()], [X + q * .028 + j(), v + .105 + j()], .0042); line([X + .112 + j(), v + .012 + j()], [X - .022 + j(), v + .088 + j()], .0045); }
  });
}, 60, 700);

// ---- where all of it stands. c: the country, X Y Z: the middle of the fair
export function guests(c, [X, Y, Z], BAR) {
  const R = rng(4711), at = (n, x, z, a = 0, o) => c.prop(n, X + x, Y, Z + z, a, { v: R(), ...o }), who = (x, y, z, a, clip) => c.spots.push([X + x, Y + y, Z + z, a, clip, /^sit/.test(clip) ? 'sit' : 'stand']), TX = -2, TZ = -27, round = (x, z, r, h) => new Solid(c.C, X + x, Y, Z + z, 0).drum(0, 0, r, 0, h, 8);
  // the tent, what is cooked in it, and who eats
  raise(c, 'rvMess', mess, X + TX, Y, Z + TZ); for (const [n, x] of [['rvChai', -5.6], ['rvSweets', -2.0], ['rvLassi', 1.7], ['rvSacks', 5.4]]) at(n, TX + x, TZ + .15); at('rvChulha', TX + 7.9, TZ + 3.1, -1.2); at('rvJars', TX + 6.6, TZ - 1.3, PI);
  for (const x of [-5.6, -2.0, 1.7]) who(TX + x + .2, .05, TZ + .45, 0, 'idle');
  for (const [x, z, a] of [[-6.6, 8.2, .06], [-1.2, 8.6, -.08], [4.4, 8.1, .04], [1.6, 12.2, .12]]) { raise(c, 'rvMensa', mensa, X + TX + x, Y, Z + TZ + z, a); for (let i = 0; i < 6; i++) if (R() < .72) { const u = -.85 + i % 3 * .85 + (R() - .5) * .2, s = i < 3 ? 1 : -1; who(TX + x + u * cos(a) + s * .82 * sin(a), .05, TZ + z - u * sin(a) + s * .82 * cos(a), a + (s > 0 ? PI : 0), R() < .25 ? 'sitPhone' : 'sit'); } }
  who(TX - 4.0, .05, TZ + 5.8, 3.3, 'look'); who(TX - .3, .05, TZ + 5.5, 2.9, 'phone'); who(TX + 1.6, .05, TZ + 5.7, 3.2, 'point');
  // bales round the merry-go-round, some with somebody on them
  for (const [a, s] of [[1.9, 1], [2.55, 0], [3.5, 1], [4.05, 1], [5.2, 0]]) { const x = sin(a) * 8.8, z = cos(a) * 8.8; at('rvBale', x, z, a + PI); round(x, z, .6, .46); if (s) { who(x + .2 * cos(a), .06, z - .2 * sin(a), a + PI, 'sit'); if (R() < .5) who(x - .3 * cos(a), .06, z + .3 * sin(a), a + PI + .2, 'sitBack'); } }
  // between the stalls: carts, somebody with a drum, places to sit; and those who stroll
  for (const [n, x, s, a] of [['rvThela0', 78, -1, 0], ['rvThela1', 54, -1, .1], ['rvThela2', 61, 1, PI], ['rvDrums', 41.8, -1, 0], ['rvPots', 37, 1, PI], ['rvBasket', 49, 1, PI], ['rvThela2', 90, -1, .2]]) at(n, x, s * 8.2, a);
  for (const [x, z] of [[66, -8.4], [73, 8.4], [28.6, -8.2]]) { const a = z < 0 ? 0 : PI; at('rvBale', x, z, a); round(x, z, .6, .46); who(x + .25, .06, z, a, 'sit'); if (R() < .6) who(x - .3, .06, z, a, 'sitPhone'); }
  for (const [x, z, a] of [[86, 1.6, 1.4], [74.5, -1.8, 2.8], [63, 2.4, -.6], [52, -1.6, 1.0], [44.6, 1.9, 3.0], [33, -.8, -1.2], [21, 3.4, 2.2], [97.5, -2.1, -1.6]]) { who(x, .05, z, a, R.pick(['idle', 'look', 'point', 'folded'])); if (R() < .75) who(x + sin(a) * 1.0, .05, z + cos(a) * 1.0, a + PI + (R() - .5) * .5, R.pick(['idle', 'phone', 'hip', 'wave'])); }
  // horns on poles
  at('rvTannoy', 24, -11.5, .4); at('rvTannoy', -30, 5, 1.8); at('rvTannoy', 93, 12.6, 2.2);
  // behind the stalls: what is still in its boxes
  for (const [x, z] of [[82, -11], [58, -11.2], [46, -11], [65, 11.2], [41, 11]]) at(R() < .5 ? 'rvJars' : 'rvSacks', x, z, z < 0 ? PI : 0);
  // before the gate: the board, carts, bicycles along a fence, camels that take people to the river and back
  at('rvDays', 101, 10.6, PI / 2 + .12); at('rvOxCart', 109, -14, 1.9); at('rvCow', 114.6, -15.6, 2.3); at('rvCowLie', 113, -18.4, 1.1); at('rvOxCart', 116, -23, 2.4); at('rvOxCart', 110, 17.5, 1.2); at('rvCowLie', 106.4, 21, 2.6);
  for (let i = 0; i < 3; i++) at('rvWattle', 100.9, -9.4 - i * 3.35, PI / 2 + .02 * (i - 1)); for (let i = 0; i < 5; i++) at('rvBike', 101.15, -8.7 - i * 1.95, PI / 2);
  for (const [x, z, a, n] of [[113.5, 12.6, 1.4, 'rvCamelStand'], [116.8, 14.6, 1.7, 'rvCamelStand'], [113.2, 16.2, 1.3, 'rvCamelSit'], [117, 18.6, 2.0, 'rvCamelSit']]) { at(n, x, z, a); round(x, z, .8, 1.5); } at('rvHay', 119.5, 23, .4); who(111.6, .05, 14.2, 1.4, 'folded'); who(105.6, .05, -12.2, 1.2, 'wave'); who(102.8, .05, 9.4, -1.5, 'look'); who(103.1, .05, 11.4, -1.7, 'point');
  for (const z of [-27, -13, 13, 27]) at('rvSkyPole', 121.5, z, .3);
  // the wagons: their washing, a cot in the shade, a goat that belongs to nobody
  at('rvWash', -64.4, 31, .5); at('rvCot', -59.2, 20.6, .3); at('rvChulha', -56.6, 25.4, 2.4); at('rvGoat', -65.4, 19.6, 2.2); at('rvDog', -57.8, 22.2, 1.1); at('rvHen', -60.6, 34, .6); at('rvHen', -52.6, 26.6, 4); at('rvTins', -51.6, 36.4, .2); at('rvBike', -58.4, 36.8, .2); who(-59, .05, 20.75, .3, 'sitBack'); who(-55.4, .05, 27.4, 3.6, 'hip');
  // up on the gallery of the Barrel: those with the flags, at the same eight places
  const S = ['wave', 'point', 'look', 'folded', 'point', 'phone', 'wave', 'look']; for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU + BAR.yaw; who(BAR.x + sin(a) * 5.3, 4.74, BAR.z + cos(a) * 5.3, a + PI, S[i]); }
  who(BAR.x + sin(BAR.yaw) * 6.0 + cos(BAR.yaw) * 2.7, .74, BAR.z + cos(BAR.yaw) * 6.0 - sin(BAR.yaw) * 2.7, BAR.yaw, 'wave');
}
// lamps: under the cloth, on the tables, at the board and with the camels
export function lights(L) { for (const x of [-7, -2, 3]) L(x, 2.45, -24.7, 1.25, 9); for (const [x, z] of [[-8.6, -18.8], [-3.2, -18.4], [2.4, -18.9], [-.4, -14.8]]) L(x, 1.05, z, .55, 5); L(101.8, 2.9, 10.7, .6, 6); L(112, 2.4, 14, .7, 9); }
