// Posts with arrows and boards with something to read, for people who walk through Valdorne. Every arrow points where it says.
import { atan2 } from '../../core/exact.js';
import { rng } from '../../core/util.js';
import { Spot } from './valdorne_kit.js';
import { ART } from './valdorne_signs.js';
import { AT } from './valdorne_at.js';
import * as F from './valdorne_fine.js';
import * as P from './valdorne_pens.js';
import * as Q from './valdorne_parts.js';
import * as T from './valdorne_shapes.js';
const L = 1.25, H = L * 104 / 512, TIP = L * 58 / 512, BACK = -.2; // the board: as long as its picture, its blunt end behind the post
// one board, pointing to +x, its middle at y = 0, nailed to the front of the post
function pointer(b, R) {
  const x1 = BACK + L, p = [[BACK, -H / 2], [x1 - TIP, -H / 2], [x1, 0], [x1 - TIP, H / 2], [BACK, H / 2]], z0 = .055, z1 = .085; P.larch(b, F.vary(0xa8875c, R, .1));
  for (const [z, s] of [[z1, 1], [z0, -1]]) { const o = b.v([p[0][0], p[0][1], z], [0, 0, s], p[0][0], p[0][1]); for (let i = 1; i < 5; i++) b.v([p[i][0], p[i][1], z], [0, 0, s], p[i][0], p[i][1]); for (let i = 1; i < 4; i++) s > 0 ? b.I.push(o, o + i, o + i + 1) : b.I.push(o, o + i + 1, o + i); }
  P.endgrain(b, 0xb0905e); p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % 5], n = F.nrm([v - y, x - u, 0]); b.quad([x, y, z0], [u, v, z0], [u, v, z1], [x, y, z1], undefined, n); }); P.iron(b); for (const y of [-.06, .06]) F.bolt(b, [0, y, z1 + .004], [0, 0, 1], .012);
}
// l: what stands on the arrows ('Hut' for toHut in valdorne_signs.js) and the place it means (a row of valdorne_at.js), the highest first. (x, y, z): the foot of the post in the axes of the spot, h: how high it is; post: there is none yet
export function guide(s, x, y, z, h, l, { white = 0, post = 0, turn = 0, seed = 5 } = {}) {
  const t = new Spot(s.c, ...s.pos(x, y, z), 0), R = rng(seed), B = l.map(([k, key], i) => { const [X, , Z] = AT[key], a = atan2(t.z - Z, X - t.x), w = h - .24 - i * .3, m = BACK + L / 2, put = (k, o, e) => t.sign(k, F.cos(a) * m + F.sin(a) * o, w, -F.sin(a) * m + F.cos(a) * o, a + e, L); put('to' + k, .089, 0); put('to' + k + 'L', .051, Math.PI); return [a, w]; });
  t.draw(b => { if (post) Q.put(b, 0, 0, 0, s.yaw + turn, () => Q.signpost(b, h, R, { white })); for (const [a, w] of B) Q.put(b, 0, w, 0, a, () => pointer(b, R)); }, null, 2.5, { split: 90, gone: 1 });
}
// A board with one of the pictures from valdorne_signs.js, w metres wide, its middle h metres above (x, y, z): planks in a frame, two posts, a small roof of shingles
// and under it a brass lamp for the night. on: it hangs on a wall (z = 0 is the wall), white: snow lies on the roof, roof: 0 for none
export function notice(s, key, x, y, z, turn, w, { h = 1.4, on = 0, roof = 1, white = 0, wood = 0x9a8262, seed = 3, glow = .5, room = 0 } = {}) {
  const [a, c] = ART[key], H = w * c / a / 2, W = w / 2, t = new Spot(s.c, ...s.pos(x, y, z), s.yaw + turn), foot = e => on ? 0 : t.ground(e * (W + .05), 0);
  t.sign(key, 0, h, .0655, 0, w, { glow, room, far: 80 });
  t.draw(b => {
    const R = rng(seed), top = h + H + .045;
    for (let i = 0; i < 4; i++) { P.larch(b, F.vary(wood, R, .14)); F.bev(b, -W - .03, h - H - .03 + i * (H + .03) / 2, .036, W + .03, h - H - .036 + (i + 1) * (H + .03) / 2, .062, .005); }
    P.larch(b, F.blend(wood, 0x5a4632, .35)); for (const e of [1, -1]) { F.bev(b, -W - .045, h + e * (H + .02) - .024, .03, W + .045, h + e * (H + .02) + .024, .084, .008); F.bev(b, e * (W + .02) - .024, h - H, .03, e * (W + .02) + .024, h + H, .084, .008); }
    P.iron(b); for (const e of [1, -1]) for (const q of [1, -1]) F.bolt(b, [e * (W + .02), h + q * (H + .02), .085], [0, 0, 1], .009);
    if (on) { P.larch(b, wood); for (const e of [1, -1]) F.bev(b, e * W * .6 - .03, h - H, 0, e * W * .6 + .03, h + H, .036, .006); }
    else for (const e of [1, -1]) {
      const X = e * (W + .055), g = foot(e); P.larch(b, F.vary(wood, R, .1)); F.bev(b, X - .042, g - .35, -.05, X + .042, top + (roof ? .1 : .16), .034, .01, 'y'); if (white) continue;
      F.tuft(b, X, g, .03, R, { h: .3, n: 12 }); F.stone(b, [X + e * .1, g + .01, -.02], [.09, .06, .08], R, { n: 7, m: 4 }); F.stone(b, [X - e * .02, g + .01, .12], [.07, .05, .06], R, { n: 7, m: 4 });
    }
    if (roof) {
      const y = top + .21, l = W + .2; P.larch(b, wood); for (const e of [1, -1]) for (const q of [1, -1]) F.beam(b, [e * (W + .055), y - .035, -.008], [e * (W + .055), y - .175, -.008 + q * .235], .05, .05, .008);
      for (const q of [1, -1]) F.shingles(b, [-q * l, y - .165, -.008 + q * .27], [q * 2 * l, 0, 0], [0, .175, -q * .27], R, { pen: () => P.shake(b, F.vary(0x9a917f, R, .16)), row: .11, w: .13, t: .014, lift: .014 });
      P.larch(b, F.blend(wood, 0x5a4632, .2)); for (const q of [1, -1]) F.block(b, [0, y - .095, -.008 + q * .13], [l - .01, 0, 0], [0, .008, q * .0052], [0, -.0838, q * .13], .003);
      P.shake(b, 0x8d8474); for (const q of [1, -1]) F.beam(b, [-l, y + .012, -.008 + q * .03], [l, y + .012, -.008 + q * .03], .075, .016, .004, { up: [0, 1, q * .65] });
      if (white) { P.snowy(b); F.snow(b, [-l, y - .11, .23], [2 * l, 0, 0], [0, 0, -.476], .22, R, { n: 14, m: 9, over: .02 }); }
    }
    // the lamp: an arm, a hood, a warm tube
    if (glow) { P.brass(b); T.tube(b, [[0, h + H + .03, .07], [0, h + H + .075, .1], [0, h + H + .08, .17], [0, h + H + .05, .2]], .007, 7); F.skin(b, 6, 1, (u, v) => { const r = (u - .1) * 2.6; return [(v - .5) * w * .5, h + H + .035 + F.cos(r) * .028, .2 - F.sin(r - .9) * .034]; }, { both: 1 }); P.glow(b, 0xffd9a0, 1); T.tube(b, [[-w * .23, h + H + .03, .2], [w * .23, h + H + .03, .2]], .009, 7); }
  }, null, 1.6, { split: 80, gone: 1 });
  if (!on) for (const e of [1, -1]) t.disc(e * (W + .05), 0, .06, foot(e) - .3, h + H, 5);
}
