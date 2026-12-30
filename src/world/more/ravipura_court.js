// What stands on the pavement round the Upside-Down Palace: somebody sells tea, somebody dries her cloth over the edge, and everybody has left their shoes at the top of the stairs.
// x and z are metres from the middle of the pit, as in ravipura_well.js; y = 0 is the pavement
import { M, TAU, INK, TEAL, GOLD, stone, paint, brass, wood, bow, block, turn, ball, skin, tube, script, known, raise, Solid } from './ravipura_kit.js';
import { SITE } from './ravipura_land.js';
import { kiosk } from './ravipura_hours.js';
import { rng } from '../../core/util.js';
import { sin, cos, hypot } from '../../core/exact.js';

const { PI, abs, max } = Math;

// ---- a length of cloth, washed and laid over the kerb: from the pavement up, across, and down the wall. The pit is on the side of -z. Its own colour comes from the tint
const OVER = [[1.5, .018], [.62, .022], [.535, .07], [.525, .39], [.47, .438], [.05, .438], [-.028, .40], [-.045, .2], [-.05, -1.0], [-.055, -1.72]];
const STEP = OVER.map((p, i) => i ? hypot(p[0] - OVER[i - 1][0], p[1] - OVER[i - 1][1]) : 0), LONG = STEP.reduce((a, c) => a + c, 0);
const over = t => { let s = t * LONG, i = 1; while (i < OVER.length - 1 && s > STEP[i]) s -= STEP[i++]; const k = Math.min(1, s / STEP[i]), a = OVER[i - 1], c = OVER[i]; return [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k]; };
function sari(b) {
  const W = .55, piece = (u0, u1, v0, v1, nu, nv) => skin(b, nu, nv, (p, q) => {
    const u = u0 + (u1 - u0) * p, v = v0 + (v1 - v0) * q, [z, y] = over(v), hang = max(0, v - .62) / .38, f = .010 + .022 * hang;
    return [(u - .5) * 2 * W * (1 - .10 * hang) + .02 * sin(v * 9), y + (hang ? 0 : .008 * abs(sin(u * 9 + v * 14))), z - f * (1 + sin(u * 21 + v * 5)), hang * .25];
  }, { far: 3 });
  // the long part in its own colour, two pale bands near the end, a golden border down both sides
  for (const [v0, v1, n, pale] of [[0, .84, 24], [.84, .87, 1, 1], [.87, .93, 2], [.93, .95, 1, 1], [.95, 1, 2]]) {
    b.s(pale ? 0xf4e6cc : 0xffffff, .9, 0, M.cloth, pale ? 0 : 1); piece(.09, .91, v0, v1, 7, n);
    b.s(GOLD, .7, 0, M.cloth); piece(0, .09, v0, v1, 1, n); piece(.91, 1, v0, v1, 1, n);
  }
}
known('rvSari', sari, 40, 420);

// ---- seven pairs of shoes in a row. One pair stands on its head: whoever left it has understood the place
known('rvShoeRow', b => {
  const R = rng(5), C = [0x7a3f24, 0xb5312a, 0x2f6f80, 0xc99a3a, 0x5a3422, 0x8a2f5a, 0x3a3430];
  C.forEach((c, i) => { for (const s of [-1, 1]) {
    const x = (i - 3) * .29 + s * .058, z = .02 * (R() - .5), a = s * .06 + (R() - .5) * .2, up = i === 4;
    b.at(x, up ? .05 : 0, z, a, up ? PI : 0); b.s(0xc9a878, .8); ball(b, 0, .012, 0, .044, .012, .125, 12, 5);
    if (b.far) { b.t = null; continue; } b.s(c, .6); ball(b, 0, .02, .115, .030, .016, .030, 8, 5); for (const [q, h] of [[.035, .038], [-.075, .05]]) if (q > 0 || i & 1) tube(b, [[-.043, .012, q, .013, .003], [-.028, h, q, .013, .003], [.028, h, q, .013, .003], [.043, .012, q, .013, .003]], 5, { k: 2 });
    b.t = null; } });
}, 22, 60, { flat: 1 });

// ---- the signpost for a palace that hangs on its feet
function sign(b) {
  b.solid(-.12, 0, -.12, .12, 2.5, .12); if (!b.I) return;
  stone(b, 0xc98a5e); block(b, -.24, 0, -.24, .24, .30, .24, .03); paint(b, TEAL, .6); turn(b, [[.075, .3], [.10, .36], [.065, .46], [.06, 1.4], [.075, 1.46], [.06, 1.52], [.055, 2.55], [.10, 2.62], [.10, 2.68]], 14); brass(b); ball(b, 0, 2.77, 0, .085, .10, .085, 14, 9);
  for (const [y, word, w, up, t] of [[2.02, 'ROOF', .62, 0, -.03], [1.56, 'CELLAR', .80, 1, .025]]) {
    b.at(0, y, .07, 0, 0); const P = (x, h, z = .024) => [x, h + x * t, z]; b.scan('planks', 0xf0e2c4, { wear: .5, size: .9, seed: up + 3 });
    for (const [z, f] of [[.024, 1], [-.016, 0]]) f ? b.quad(P(-w, -.17, z), P(w, -.17, z), P(w, .17, z), P(-w, .17, z)) : b.quad(P(w, -.17, z), P(-w, -.17, z), P(-w, .17, z), P(w, .17, z));
    for (const h of [-.17, .17]) h > 0 ? b.quad(P(-w, h), P(w, h), P(w, h, -.016), P(-w, h, -.016)) : b.quad(P(-w, h, -.016), P(w, h, -.016), P(w, h), P(-w, h)); for (const s of [-1, 1]) s > 0 ? b.quad(P(w, -.17), P(w, -.17, -.016), P(w, .17, -.016), P(w, .17)) : b.quad(P(-w, -.17, -.016), P(-w, -.17), P(-w, .17), P(-w, .17, -.016));
    if (!b.far) { b.s(INK, .7); script(b, word, -w + .09, -.095, 0, .19, { w: .032, on: (x, h) => P(x, h, .031) }); b.s(0xb5312a, .7); const x = w - .16, k = up ? 1 : -1, T = [P(x - .085, 0, .031), P(x + .085, 0, .031), P(x, .12 * k, .031)]; b.tri(...(up ? T : [T[1], T[0], T[2]])); b.quad(P(x - .03, up ? -.12 : 0, .031), P(x + .03, up ? -.12 : 0, .031), P(x + .03, up ? 0 : .12, .031), P(x - .03, up ? 0 : .12, .031));
      b.s(0x4a4038, .5, .7); for (const s of [-1, 1]) for (const h of [-.10, .10]) ball(b, s * .05, h, .028, .012, .012, .006, 7, 4); }
    b.t = null; }
}
known('rvUpSign', sign, 45, 260);

// ---- a seat of stone with two cushions that somebody has carried here every morning for thirty years
function seat(b) {
  b.solid(-1.05, 0, -.27, 1.05, .45, .27); if (!b.I) return;
  stone(b, 0xd9a878); for (const s of [-1, 1]) block(b, s * .72 - .16, 0, -.21, s * .72 + .16, .34, .21, .03); block(b, -1.05, .34, -.27, 1.05, .45, .27, .025); if (b.far) return;
  for (const [x, c, t] of [[-.42, 0xb5312a, .08], [.18, 0x2f7f86, -.12]]) { b.at(x, .455, 0, t); b.s(c, .92, 0, M.cloth); skin(b, 10, 10, (u, v) => { const p = u * 2 - 1, q = 1 - v * 2, h = .085 * (1 - p ** 4) * (1 - q ** 4); return [p * .23, h + .01, q * .22, 0]; }, {}); b.s(GOLD, .8); for (const p of [-1, 1]) for (const q of [-1, 1]) ball(b, p * .235, .018, q * .225, .018, .016, .018, 6, 4); b.t = null; }
}
known('rvStoneSeat', seat, 40, 240);

// ---- where all of it stands
const SARI = [[-19.9, 0, 0xc8324a], [-18.4, 0, 0x2f8a7a], [18.3, 0, 0xe0962a], [19.8, 0, 0x7a3a8a], [-12.8, 1, 0xd9566a], [-11.4, 1, 0xf0c040], [7.5, 1, 0x2f5fa8], [8.9, 1, 0xc8324a], [-2.7, 2, 0x3f8a4a], [-1.3, 2, 0xe88aa6], [17.6, 2, 0xe0962a], [19.0, 2, 0x2f8a7a]];
export function court(c) {
  const [X, Y, Z] = SITE.well, R = rng(60), at = (n, x, z, a = 0, o) => c.prop(n, X + x, Y, Z + z, a, { v: R(), ...o }), up = (n, fn, x, z, a = 0) => raise(c, n, fn, X + x, Y, Z + z, a);
  const who = (x, z, a, clip, y = .012) => c.spots.push([X + x, Y + y, Z + z, a, clip, /^sit/.test(clip) ? 'sit' : 'stand']), solid = (x, z, w, d, h, a = 0) => new Solid(c.C, X + x, Y, Z + z, a).solid(-w, 0, -d, w, h, d);
  up('rvUpSign', sign, 2.9, 33.6, -.12); for (const [x, a] of [[-3.0, 0], [6.6, .03], [-12.5, -.02]]) at('rvShoeRow', x, 30.86, a);
  // [how far along, south west east, colour]
  for (const [t, s, tint] of SARI) s ? at('rvSari', s > 1 ? 30 : -30, t, s > 1 ? PI / 2 : -PI / 2, { tint }) : at('rvSari', t, 30, 0, { tint });
  // two roofs to sit under, one in each corner of the long side
  for (const x of [-25, 25]) { up('rvKiosk', kiosk, x, 39.5); who(x + .3, 40.75, PI, 'sitBack', .03); } who(23.75, 39.3, PI / 2, 'sit', .03);
  // tea in the east: the stall, two cots, a jar of water, and who drinks
  at('rvChai', 14.6, 44.9, PI); solid(14.6, 44.2, 1.1, .6, 1.0); who(14.4, 44.55, PI, 'idle'); at('rvJars', 17.0, 44.9, PI); solid(17, 44.5, .5, .35, .7); who(15.5, 42.7, .2, 'folded');
  for (const [x, z, a] of [[11.4, 41.4, 1.35], [17.9, 41.0, -1.4]]) { at('rvCot', x, z, a); solid(x, z, .95, .45, .45, a); for (const u of [-.45, .4]) if (u < 0 || x < 15) who(x + u * cos(a), z - u * sin(a), a, u < 0 ? 'sit' : 'sitPhone', .05); }
  // brass and flowers in the west, a carpet's length away from where the carpet lands
  at('rvBrass', -16.2, 45.1, PI); solid(-16.2, 44.4, 1.15, .6, 1.0); who(-16.6, 44.8, PI, 'idle'); at('rvGarlands', -20.4, 45.1, PI); solid(-20.4, 44.5, 1.15, .4, 1.0); who(-19.0, 43.1, .3, 'point'); at('rvSpin', -12.6, 44.4, PI - .3);
  // seats along the sides, those who look at the palace, feet over the edge
  for (const [x, z, a] of [[-33.6, 12, PI / 2], [-33.6, -7, PI / 2], [33.6, 4, -PI / 2], [33.6, 22, -PI / 2], [-31, 44.6, PI], [31, 44.6, PI]]) up('rvStoneSeat', seat, x, z, a);
  who(-33.55, 11.7, PI / 2, 'sit', .05); who(33.55, 4.3, -PI / 2, 'sitBack', .05); who(-9.9, 30.2, PI, 'sit', .025); who(-9.15, 30.2, PI, 'sit', .025); who(9.6, 30.2, PI, 'sitPhone', .025);
  who(1.2, 31.3, PI, 'point'); who(-6.9, 32.2, PI - .4, 'look'); who(27.5, 31.4, PI + .5, 'phone'); who(-34, 21.5, PI / 2, 'hip'); who(35, -13, -PI / 2, 'look');
  // animals; a cart that has brought the jars
  for (const [x, z] of [[4.6, 38.4], [-13.4, 36.2], [30.6, 34.2], [-35.4, 2.6], [36.2, 13]]) at('rvPigeons', x, z, R() * 6); at('rvDog', 20.2, 43.2, 2.2); at('rvPeacock', -36.5, 33.4, .8); at('rvCowLie', 36.5, 38, 3.9); solid(36.5, 38, .5, 1.1, 1.0, 3.9);
  const g = (n, x, z, a) => c.prop(n, X + x, c.land.h(X + x, Z + z), Z + z, a, { v: R() }); g('rvOxCart', 10.5, 53.6, 1.9); g('rvCow', 15.4, 55.2, 2.6); g('rvBike', 5.6, 49.4, .5); g('rvBike', 6.7, 49.6, .4);
}
// lamps: over the tea, over the brass, under the two roofs
export function lights(L) { L(14.6, 2.3, 43.6, 1.1, 8); L(-16.2, 2.3, 43.8, 1.0, 8); L(-20.4, 2.2, 43.8, .7, 6); for (const x of [-25, 25]) L(x, 2.1, 39.5, 1.0, 9); }
