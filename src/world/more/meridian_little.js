// Little Meridian: the whole city once more, twenty-five times smaller. It stands in a pond as flat as a puddle, on an island in the west, and everything in the pond is where it is in the sea.
// The small city itself is drawn by small.js and made solid by small_solid.js. Here is what people of the usual size have built round it: the rim to sit on, a walk with benches, the gate, a landing, the workshop,
// a hill to look down from, a garden railway for giants, the machine that makes night, and the place where one is three times.
import { sin, cos, atan2, hypot } from '../../core/exact.js';
import { isleY, rimAt, RIM } from '../isles.js';
import { AT, LINE, line } from './spots.js';
import { Site } from './site.js';
import { TAU, slab, post, beam, tube, ring, ball, hang, boards, ladder } from './craft.js';
import { bench, ironLamp, flowerBorder, flowerBed, picnic } from './fair_parts.js';
import { sign } from './meridian_fair.js';
import * as P from './little_parts.js';
import * as pen from './pens.js';
import { RED } from './pens.js';
const { PI, round, abs, floor } = Math, O = AT.little, gy = (x, z) => isleY(O[0] + x, O[2] + z), NIGHTBLUE = 0x24343d;

export function little(c) { garden(c); entrance(c); landing(c); works(c); hill(c); here(c); night(c); rails(c); closed(c); seamarks(c); }

// a board on two posts, w x h, its lower edge up metres above the ground at x, z; both sides carry the words. back: other words for the other side
function notice(s, x, y, z, yaw, w, h, up, lines, o = {}) {
  const { b, f } = s; for (const [l, a] of o.back ? [[lines, 0], [o.back, PI]] : [[lines, 0]]) { for (const q of [b, f]) q.at(x + sin(yaw + a) * (o.back ? .012 : 0), y + up + h / 2, z + cos(yaw + a) * (o.back ? .012 : 0), yaw + a); sign(b, f, w, h, l, { board: NIGHTBLUE, wall: !!o.back, ...o }); } b.t = f.t = null;
  pen.timber(b, 0x9a8468); for (const e of [-1, 1]) post(b, x + cos(yaw) * e * w * .36, y - .3, z - sin(yaw) * e * w * .36, .07, up + .3 - .03, .07, .01, 'b'); s.box(x, y, z, w + .1, up + h, .12, yaw);
}

// ---- the rim, the walk, benches and lamps, flowers, trees, people
function garden(c) {
  const s = new Site(c, 'little', ...O), { R } = s, n = round(RIM.all / P.STONE), { w, h, q } = RIM;
  const gate = (x, z) => abs(x + 8) < 9 && z > 190, works = (x, z) => x < -99 && z > 180, climb = (x, z) => x < -80 && z < -118, free = (x, z) => !gate(x, z) && !works(x, z) && !climb(x, z);
  for (let i = 0; i < n; i++) { const [x, z, nx, nz] = rimAt(RIM.all * (i + .5) / n); s.put(P.coping, x, 1.96, z, atan2(nx, nz), { tint: [0xffffff, 0xf2ece0, 0xe6e2da, 0xfaf0e2][R() * 4 | 0] }); }
  // solid: the stone one sits on, and the step in the water that lets everybody climb out
  const cuts = [0]; for (const [l, k] of [[w, 4], [q, 10], [h, 4], [q, 10], [w, 4], [q, 10], [h, 4], [q, 10]]) for (let i = 0; i < k; i++) cuts.push(cuts[cuts.length - 1] + l / k);
  for (const [m0, m1, y1] of [[-.1, .46, 2.285], [-.55, -.1, 1.99]]) for (let i = 0; i < cuts.length - 1; i++) s.solid([[cuts[i], m0], [cuts[i + 1], m0], [cuts[i + 1], m1], [cuts[i], m1]].map(([a, m]) => rimAt(a - (a === RIM.all ? 1e-6 : 0), m).slice(0, 2)), 1.2, y1);
  // benches that look at the city, a lamp between two of them, flowers behind
  const slots = 48, border = flowerBorder(6, .9); for (let i = 0; i < slots; i++) {
    const S = RIM.all * (i + .5) / slots, [x, z, nx, nz] = rimAt(S, 6), yaw = atan2(-nx, -nz); if (free(x, z)) { s.put(bench, x, 1.96, z, yaw); s.box(x, 1.96, z, 1.85, .46, .5, yaw); if (R() < .45) s.person(x + (R() - .5) * .9, 1.97, z, yaw, R() < .5 ? 'sit' : 'sitBack'); }
    const [u, v, a, b] = rimAt(RIM.all * i / slots, 6.7); if (!gate(u, v) || abs(u + 8) > 6) { s.put(ironLamp, u, 1.96, v, atan2(a, b)); s.lamp(u, 5.55, v, .62); s.round(u, v, .16, 1.9, 5.6, 6); }
    if (i % 2) { const [e, g, k, m] = rimAt(RIM.all * (i + .27) / slots, 8.1); if (free(e, g)) s.put(border, e, 1.98, g, atan2(k, m) + PI / 2); }
  }
  // trees in loose groups, so that the sea shows between them
  for (let i = 0; i < 150; i++) { const S = RIM.all * R(), m = 10.5 + R() * R() * 14, [x, z] = rimAt(S, m), y = gy(x, z); if (y < 2 || abs(x + 8) < 17 && z > 0 || works(x, z) && hypot(x + 119, z - 218) < 13 || climb(x, z) && hypot(x + 128, z + 137) < 17 || sin(S * .061) + sin(S * .023 + 2) * .7 < -.15) continue; s.tree(x, z, ['maple', 'pear', 'oak', 'broad', 'pear', 'maple'][i % 6], .62 + R() * .5, y); }
  for (let i = 0; i < 1300; i++) { const [x, z] = rimAt(RIM.all * R(), 8.6 + R() * 36), y = gy(x, z); if (y < -3 || abs(x + 8) < 8 && z > 200) continue; if (y < 1.35) { if (R() < .5) s.plant(x, z, 'rock' + (1 + R() * 6 | 0), .3 + R() ** 3 * 2, y - .12); } else if (y > 2 && y < 9 && R() < .55) s.plant(x, z, ['bush', 'shrub', 'fern', 'heath'][R() * 4 | 0], .4 + R() * .7, y - .04); }
  // people: some look, some point, some take a turn round the world
  for (let i = 0; i < 26; i++) { const S = i < 12 ? w * .27 + (i - 6) * 3.1 : RIM.all * R(), [x, z, nx, nz] = rimAt(S, .95 + R() * .5); if (abs(x + 8) < 2.5 && z > 0) continue; s.person(x, 1.97, z, atan2(-nx, -nz) + (R() - .5) * .5, ['look', 'point', 'phone', 'idle', 'look', 'behind', 'talk'][i % 7], { type: R() * 12 | 0, ...i % 5 === 2 && { sc: .72 } }); }
  const walk = (k, m, dir, o) => { const p = Array.from({ length: 72 }, (_, i) => rimAt(RIM.all * ((i * dir + k) / 72), m + .5 * sin(i * 1.7)).slice(0, 2)); s.stroll(p, { loop: true, ...o }); };
  for (let i = 0; i < 9; i++) walk(i * 8, 2.4 + i % 3 * .9, i % 2 ? 1 : -1, { v: 1.05 + i % 4 * .15, clip: i % 3 ? 'stroll' : 'walk', look: { type: i * 5 % 12 } });
}

// ---- the gate, the booth, the board with the rules
function entrance(c) {
  const s = new Site(c, 'lgate', ...AT.lgate, { near: 120, mid: 420, far: 3600 }), { b, f, g } = s, { x: X, h, y, top } = P.GATE;
  P.gate(b, f); P.gateFar(g);
  for (const e of [-1, 1]) { s.box(e * X, 0, 0, 1.96, .52, 1.76); for (const [w, d, a, t] of P.SPIRE(h)) s.box(e * X, a + .5, 0, w * 2, t - a, d * 2); s.box(e * 8.9, 0, 0, 1.1, .62, 1.9); s.hold(e * X, h + 1.4, 0); s.lamp(e * X, 2.6, -1.6, .4); }
  s.box(0, y - .22, 0, X * 2 - 1, .26, 1.3); s.box(0, y + .03, 0, X * 2 - 2.2, top - y + .05, .12); s.lamp(0, y - .4, 0, .5); s.perch(0, top + .1, 0);
  for (const q of [b, f, g]) q.at(6.1, 0, -6.6, -PI / 2); P.booth(b, f); P.boothFar(g); b.t = f.t = g.t = null; s.box(6.1, 0, -6.6, 2.1, 2.4, 2.1); s.box(4.95, 0, -6.6, .5, 1.14, 1.9); s.box(6.1, 2.4, -6.6, 1.2, .8, 1.2); s.lamp(4.9, 1.9, -6.6, .4); s.person(6.3, .1, -6.6, -PI / 2, 'idle', { type: 7, top: 0x2f5d6c, bot: 0x20262c });
  notice(s, -5.6, 0, -6.4, PI / 2, 3.1, 1.35, .75, [['THE WHOLE CITY', .22], ['TWENTY-FIVE TIMES SMALLER', .15], ['PLEASE DO NOT STEP ON THE BUSES', .12]]);
  for (const [x, z, a] of [[-12.5, -4.5, .3], [-14.2, -9.2, 1.2], [12.6, -4.4, -.4]]) { s.put(picnic, x, gy(-8 + x, 223 + z) - 2, z, a); s.box(x, 0, z, 1.9, .76, .8, a); s.box(x, 0, z, 1.9, .45, 1.8, a); }
  s.person(-12.4, .02, -5.2, .3, 'sit', { type: 5 }); s.person(2.2, 0, -7.4, 2.0, 'talk', { type: 9 }); s.person(3.4, 0, -6.9, PI / 2, 'idle', { type: 4, sc: .7 }); s.stroll([[-1.5, 12], [-1.2, 2], [-.8, -9], [-1, -13.5]], { v: 1.1 }); s.stroll([[1.4, -13], [1.6, -2], [1.2, 11]], { v: 1.25, look: { type: 7 } });
  s.put(flowerBed(1.5), -9.4, 0, 3.6); s.put(flowerBed(1.5), 9.6, 0, 3.6); for (const e of [-9.4, 9.6]) s.round(e, 3.6, 1.66, -.1, .24, 14);
}

// ---- where boats of the usual size come in
function landing(c) {
  const s = new Site(c, 'lpier', ...AT.lpier, { near: 100, mid: 420, far: 2400 }), { b, f, g, R } = s, L = 25, w = 1.8, bed = z => gy(-8, 238 + z) - s.y;
  pen.deck(b); pen.deck(f); boards(b, f, -w, -2.5, w, L, 0, R, .19, .06); pen.timber(b, 0x8f7a60); for (const x of [-w + .2, w - .2]) beam(b, [x, -.22, -2.4], [x, -.22, L], .16, .24, .012);
  for (let z = .6; z < L; z += 3.45) for (const x of [-w - .08, w + .08]) { const tall = round((z - .6) / 3.45) % 2, y0 = bed(z) - .5, y1 = tall ? 1.05 : .02; b.scan('oldplanks', 0x6f6455, { moss: .5, wear: .8 }); b.cyl([x, y0, z], [x, y1, z], .15, .13, 9, 3); s.round(x, z, .15, y0, y1, 6); if (tall) { pen.rope(f); for (let k = 0; k < 3; k++) tube(f, ring(.165, .55 + k * .045, 10, x, z), .022, 5, true); if (z < L - 7) tube(f, hang([x, .78, z], [x, .78, z + 6.9], .16, 8), .02, 5, false, false); } }
  s.solid([[-w, -2.5], [w, -2.5], [w, L], [-w, L]], -.4, 0); pen.rust(b, 0xb9a79c); ladder(b, [-w - .1, -3.6, L - 5], [-w - .1, .05, L - 5], .5, [0, 0, 1]); pen.plain(g, 0x8f8069, .95); g.box(-w, -.3, -2.5, w, 0, L); for (let z = 2; z < L; z += 5) for (const x of [-w, w]) g.box(x - .15, -4, z - .15, x + .15, .8, z + .15, 'b');
  for (const [x, z] of [[-w + .3, 1], [w - .3, 12.5], [-w + .3, L - .5]]) { s.put(ironLamp, x, 0, z, PI / 2); s.lamp(x, 3.6, z, .6); s.round(x, z, .15, 0, 3.6, 6); }
  notice(s, w + 1.6, bed(-1), -1, .5, 2.5, .8, 1.1, [['LANDING', .2], ['FOR BOATS OF THE USUAL SIZE', .12]]);
  s.put(bench, w - .45, 0, 6.6, -PI / 2); s.box(w - .45, 0, 6.6, 1.85, .46, .5, PI / 2); s.person(-w + .5, .02, L - 2.4, -PI / 2 + .3, 'look', { type: 9 }); s.person(.4, .02, 15, 2.8, 'phone', { type: 5 });
}

// ---- the workshop on its rise, and what stands in the yard
function works(c) {
  const s = new Site(c, 'lworks', ...AT.lworks, { near: 75, mid: 300, far: 2200 }), { b, f, g, R } = s, { W, D, H, rise } = P.SHOP; P.workshop(b, f, R); P.workshopFar(g);
  s.box(0, -.6, -D + .12, W * 2, H + .6, .24); for (const e of [-1, 1]) { s.box(e * (W - .12), -.6, 0, .24, H + .6, D * 2); s.box(e * 2.78, -.6, D - .12, 2.86, H + .6, .24); s.plane([[-W - .3, H - .28, e * (D + .45)], [W + .3, H - .28, e * (D + .45)], [W + .3, H + rise, 0], [-W - .3, H + rise, 0]], .12); } s.box(0, H - .2, D - .1, 2.8, .25, .2); s.solid([[-W, -D], [W, -D], [W, D], [-W, D]], -.6, .01);
  s.box(-2.35, 0, -.6, 1.9, 1.2, 1.6); s.box(2.35, 0, -.7, 3, .9, 1); s.box(-3.1, H + .9, -1.5, .6, 1.6, .6); s.hold(0, H + rise + 1, 0); s.lamp(-1, 2.05, .3, .5); s.lamp(2.3, 2.05, -.5, .5); s.person(1.7, .01, .15, PI, 'point', { type: 9, top: 0x5a6f84, bot: 0x2f2a26 }); s.person(-1.0, .01, -1.6, -1.9, 'fold', { type: 5 });
  // the cart with a delivery, planks to dry, a heap of sand from the beach for the next beach
  for (const q of [b, f]) q.t = null; const t = new Site(c, 'lcart', ...s.spot(4.6, 0, 5.2, -.7), { near: 55, mid: 260, far: 260 }); P.cart(t.b, t.f); t.box(0, .1, 0, .9, .85, 2.1); t.box(0, .5, 1.6, .7, .2, .5);
  pen.timber(b, 0xd8b27c); for (let i = 0; i < 9; i++) slab(b, -5.9 + (i % 3) * .24 + R() * .03, .1 + floor(i / 3) * .09, 3.2 + R() * .2, -5.72 + (i % 3) * .24 + R() * .03, .15 + floor(i / 3) * .09, 6.2 + R() * .3, .005); pen.oldwood(b); for (const z of [3.6, 5.8]) slab(b, -6.0, -.1, z - .06, -5.1, .1, z + .06, .01, 'b'); s.box(-5.55, 0, 4.7, .8, .36, 3.1);
}

// ---- the hill in the north-west: a round place with a low wall and a telescope the wrong way round
function hill(c) {
  const s = new Site(c, 'lhill', ...AT.lhill, { near: 90, mid: 420, far: 1600 }), { b, f } = s; P.lookout(b, f);
  s.round(0, 0, 2.95, -.5, .12, 20); for (let i = 0; i < 20; i++) { const a = PI * 1.7 + TAU * .8 * (i + .5) / 20; s.box(cos(a) * 2.75, .1, sin(a) * 2.75, .76, .56, .4, -a + PI / 2); } s.round(0, 1.35, .16, .1, 1.3, 8); s.lamp(-1.9, 1.05, 1.6, .4); s.person(1.5, .12, .9, .1, 'point', { type: 6 }); s.person(2.0, .12, .1, .5, 'look', { type: 4, sc: .74 });
}

// ---- the one point that is the same in all the cities: a board to lie on, a ring to look through
function here(c) {
  const s = new Site(c, 'lhere', ...AT.lhere, { near: 45, mid: 160, far: 160 }), { b, f, R } = s, y = -.108, z0 = -4.95, z1 = -.52, w = .42;
  pen.deck(b); pen.deck(f); boards(b, f, -w, z0, w, z1, y, R, .11, .03); pen.timber(b, 0x8f7a60); for (const x of [-w + .06, w - .06]) beam(b, [x, y - .065, z0], [x, y - .065, z1], .05, .06, .008); for (const z of [-4.3, -2.9, -1.6, -.62]) for (const x of [-w + .06, w - .06]) post(b, x, -.42, z, .06, .26, .06, .008, 'b'); s.solid([[-w, z0], [w, z0], [w, z1], [-w, z1]], y - .1, y);
  pen.canvas(f, RED); f.at(0, y + .022, -.72); P.cushion(f, .34, .05, .22); f.t = null;
  pen.brass(b); tube(b, Array.from({ length: 24 }, (_, i) => [cos(i / 24 * TAU) * .085, sin(i / 24 * TAU) * .085, 0]), .007, 6, true); tube(b, [[0, -.085, 0], [0, -.4, 0]], .008, 6);
  notice(s, 1.15, 1.96 - s.y, z0 - 1.1, PI, 1.35, .52, .62, [['LIE DOWN', .13], ['AND LOOK THROUGH THE RING', .075]]); notice(s, -1.35, -.4, -1.5, .5, 1.1, .3, .5, [['YOU ARE HERE. AND HERE. AND HERE.', .055]]);
  // the same rim twenty-five times larger, for somebody twenty-five times larger (small.js): nobody of the usual size ever sees it
  const u = new Site(c, 'lgiant', ...AT.lhere, { near: 0, mid: 0, far: 0 }); for (let i = -7; i <= 7; i++) { u.b.at(i * P.STONE, 1.96 - u.y, -4.83, PI); P.coping(u.b); } u.b.t = null;
}

// ---- the machine that makes night over the small city, at the rim beside the gate
function night(c) { const s = new Site(c, 'lsky', ...AT.lsky, { near: 60, mid: 260, far: 700 }), { b, f } = s; P.skyPost(b, f); s.round(0, 0, .5, -.1, .17, 14); s.round(0, 0, .14, .1, P.SKY.h, 8); s.box(0, 1.04, .1, .9, .56, .1); }

// ---- the garden railway: pillars where no avenue and no ship's way is, the line, and its only stop, on posts in the sea
const AVENUES = [[-880, 30], [-640, 28], [-400, 30], [-160, 28], [80, 30], [230, 20], [380, 24], [620, 28], [860, 28]].map(([x, w]) => [x / 25, w / 50 + .1]), SHIPS = [-54.6, -57.2, 48.7, 50.4, 52.5];
const clear = (x, z) => abs(z - 12.8) > 12.7 ? AVENUES.every(([a, w]) => abs(x - a) > w) && abs(x - (-25.6 + (z + 59.2) * .22222)) > .75 && abs(abs(x) - 41.2) > .5 : SHIPS.every(a => abs(x - a) > .5);
function rails(c) {
  const s = new Site(c, 'lrails', O[0], 0, O[2] + 12.8, 0, { near: 95, mid: 520 }), { b, f } = s, at = d => { const [x, y, z, a] = line(d); return [x - O[0], y, z - O[2] - 12.8, a]; }; P.track(b, f, at, LINE.len);
  const land = P.portal(2 - LINE.y), sea = P.pillar(1.7 - LINE.y), n = round(LINE.len / 2.4); for (let i = 0; i < n; i++) for (const e of [0, .25, -.25, .5, -.5, .75, -.75, 1, -1]) { const [x, y, z, a] = at(LINE.len * i / n + e), Z = z + 12.8; if (!clear(x, Z)) continue; const dry = abs(z) > 12.7; s.put(dry ? land : sea, x, y, z, a, { tint: 0xffffff }); if (!dry) s.round(x, z, .07, 1.6, y - .1, 6); break; }
  // one can walk on it, one by one
  const m = 74; for (let i = 0; i < m; i++) { const p = at(LINE.len * i / m), q = at(LINE.len * (i + 1) / m), side = ([x, , z, a], k) => [x + cos(a) * k, z - sin(a) * k]; s.solid([side(p, -.17), side(p, .17), side(q, .17), side(q, -.17)], LINE.y - .12, LINE.y - .01); }
  // the stop: a floor on posts, steps down into the sea, a roof, a clock
  const t = new Site(c, 'lstop', ...AT.lrail, { near: 80, mid: 420, far: 900 }); P.stop(t);
}

// ---- guests of the usual size who live in the small city: a duck on Kestrel Bridge, a cat on a ball court. What the small city has done about it
export const DUCK = { x: 48.88, y: 3.04, z: 59.2, e: [40.4, 57.6] }, CAT = { x: -8.6, y: 2.0064, z: 56.0, yaw: .5 };
function closed(c) {
  const s = new Site(c, 'lduck', O[0] + DUCK.x, DUCK.y, O[2] + DUCK.z, 0, { near: 34, mid: 34, far: 34 }), { b, f, R } = s; P.nest(b, f, R);
  for (const [x, a] of [[DUCK.e[0], -PI / 2], [DUCK.e[1], PI / 2]]) { for (const q of [b, f]) q.at(x - DUCK.x, 0, 0, a); P.barrier(b, f, R); s.box(x - DUCK.x, 0, 0, .05, .12, .84); } b.t = f.t = null;
  // whoever steps over the barriers goes round her
  s.box(0, 0, 0, .56, 1.5, .62);
  notice(s, 43.4 - DUCK.x, 1.7 - DUCK.y, 61.0 - DUCK.z, 0, 1.5, .5, 1.12, [['BRIDGE CLOSED: DUCK', .13], ['PLEASE USE HALLORAN BRIDGE', .075]]);
  const t = new Site(c, 'lcat', O[0] + CAT.x, CAT.y, O[2] + CAT.z, 0, { near: 40, mid: 40, far: 40 }); pen.gloss(t.f, 0xe08a3a); ball(t.f, .27, .0125, .09, .0125, 12); t.round(0, 0, .3, 0, 1.4, 10); notice(t, 1.2, 0, .62, PI / 2, .62, .2, .16, [['GAME POSTPONED: CAT', .052]]);
}
// ---- boards in the small sea for people of the usual size, and the stand with paper boats
function seamarks(c) {
  const s = new Site(c, 'lboards', ...O, { near: 330, mid: 330, far: 330 }), bed = 1.86, t = new Site(c, 'lboats', O[0] - 20.8, 1.96, O[2] + 202.95, 0, { near: 70, mid: 160, far: 160 });
  notice(s, 4.75, bed, 111.7, 0, 1.9, .62, .75, [['GIANTS: PLEASE KEEP', .13], ['TO THE AVENUES', .13]], { back: [['THANK YOU FOR NOT', .13], ['STEPPING ON ANYONE', .13]] });
  notice(s, -3.2, bed, 160, .1, 1.7, .56, .5, [['DEEPEST POINT OF THE SEA: 4 CM', .095], ['NO DIVING', .13]]);
  notice(s, 20, bed, -131.0, 0, 1.9, .6, .62, [['THE SEA ENDS HERE', .13], ['FOR MORE SEA, TURN ROUND', .085]], { back: [['THE SEA BEGINS HERE', .13], ['PLEASE WIPE YOUR FEET', .085]] });
  notice(s, 191.6, bed, 25.4, PI / 2, 1.5, .5, .6, [['THE ONLY THING HERE', .095], ['IN ITS NATURAL SIZE', .095]]);
  P.boatStand(t.b, t.f, t.R); t.box(0, 0, 0, 1.32, .76, .46); for (const q of [t.b, t.f]) q.at(0, .5, .2, 0); sign(t.b, t.f, 1.12, .3, [['TAKE A SHIP', .1], ['THE FERRIES WILL MAKE WAY', .055]], { board: NIGHTBLUE }); t.b.t = t.f.t = null;
}
