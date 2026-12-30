// Washing-Up, the village on rafts in front of the Nine Cooks: here the plates of the whole city are washed and dried. And everything that stands about in the pool of the cooks.
// The rocks, the walk and the stairs are in hanlu_cooks.js, the shapes in hanlu_rafts.js. All places here are metres from the middle of the pool, (u, v).
import { SEA, TAU, PI, sin, cos, min, max, abs, sqrt, hypot, atan2, floor } from './hanlu_kit.js';
import { rng, lerp, clamp, packRGB, lin } from '../../core/util.js';
import { POT, GATE, roof, wide, shoreAt } from './hanlu_cooks.js';
import { gap } from './hanlu_karst.js';
import { ARMS, SEAT, LINE } from './hanlu_rafts.js';
import { HUTS, settle } from './hanlu_house.js';
const [X, Z] = POT, deg = PI / 180, at = (u, v) => [X + u, Z + v], DECK = SEA + .62, face = (p, q) => atan2(q[0] - p[0], q[1] - p[1]);
// the village lies in a ring round a mast. One hut on its raft every 46 degrees, smaller rafts between them; in the south-east it is open for boats
const MAST = [-140, 8], RING = 20, HOMES = [[-28, 'cwHutA'], [-74, 'cwHutC'], [-120, 'cwHutB'], [-166, 'cwHutE'], [-212, 'cwHutD'], [-258, 'cwHutF']], BETWEEN = [-51, -97, -143, -189, -235];
export const HUB = at(...MAST);
// the ground plan of one thing: x across, z along. Its z looks at the mast
const ring = (a, d) => { const q = a * deg, x0 = HUB[0] + cos(q) * d, z0 = HUB[1] + sin(q) * d, yaw = -q - PI / 2, f = (x, z) => [x0 + cos(yaw) * x + sin(yaw) * z, z0 - sin(yaw) * x + cos(yaw) * z]; f.yaw = yaw; return f; };

// down the rope from the lookout to the beach: where the hands are
export const hang = (k, t) => { const { a, b } = k.marks.rope, s = hypot(b[0] - a[0], b[2] - a[2]); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - s * .16 * t * (1 - t), lerp(a[2], b[2], t)]; };

export function wash(k, rocks) { const R = rng(7203); pool(k, rocks.slice(0, 9), rng(7201)); village(k, R); k.put('cwSalt', 626.6, 9.66, 4192.5, .4); k.put('stoneSeat', 627.6, 9.62, 4193.1, PI + .3); }

// ---- in the passage, on the beach, on the balcony, in the hollow behind it and up on the lookout
function pool(k, rock, R) {
  const m = k.marks, { b, l, nook } = m, by = m.balcony[2], B = m.balcony[3] * deg, ly = m.lookout[2], C = m.lookout[3] * deg, V = 59.4 * deg, put = (n, p, y, a = R() * TAU, o) => k.put(n, p[0], y, p[1], a, o), who = (p, y, q, clip) => k.who(p[0], y, p[1], face(p, q), clip);
  // stone that hangs from the roof, high enough for a boat with somebody standing in it
  for (let i = 0, n = 0; i < 90 && n < 15; i++) { const u = (R() - .5) * 25, w = (R() - .5) * 1.5, h = roof(GATE + u - GATE), y = .5 + sqrt(1 - w * w) * (h - .5); if (abs(w) > .72 || y < 6.4) continue; n++; put('cwDrip' + n % 3, at(GATE + u, w * wide(u)), y + .35, R() * TAU, { s: .8 + R() * .5 }); }
  // six of them ring. They hang beside the walk, where the passage is widest
  { const u = GATE + 1.5, w = gap(rock, X + u, Z, 0, -1, 1.9, 3.1, 1.2), p = at(u, -w + .12); put('cwPipes', p, 2.45, 0); const i = m.flat.reduce((q, f, i) => abs(f[0] - p[0]) < abs(m.flat[q][0] - p[0]) ? i : q, 0), f = m.flat[i]; m.pipes = [f[0], f[1], f[2], face([f[0], f[2]], p)]; m.ring = [p[0], 1.6, p[1]]; }
  // the beach: a fire under the soup, stones to sit on, a boat pulled up, towels, two palms that lean over the water
  { const H = at(38.4, -2.5), h = k.h(...H) - .06; put('cwHearth', H, h, 0); k.disc(H[0], H[1], .62, h - .3, h + .55, 9); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3, p = [H[0] + cos(a) * 1.9, H[1] + sin(a) * 1.9]; k.disc(p[0], p[1], .40, h - .3, h + .40, 7); if (i === 1 || i === 2) who(p, h - .02, H, 'sit'); if (i === 4) m.seat = [p[0], h + .40, p[1], face(p, H)]; } k.steam.push([H[0], h + .7, H[1], .3, 1.2]); k.lamp(H[0], h + .7, H[1], .7, 12); m.fire = [H[0], h, H[1]];
    { const p = [H[0] - 1.0, H[1] + 1.5]; who(p, k.h(...p), H, 'look'); } const S = at(29.8, 7.5); put('plainSkiff', S, k.h(...S) + .08, 1.35, { tint: 0xc8a070 }); k.box(S[0], S[1], 1.2, 3.8, 1.35, k.h(...S) - .4, k.h(...S) + .48);
    for (const [u, v, s, a] of [[40.4, 6.6, .92, 0], [37.4, -13.2, .78, 0]]) { const p = at(u, v); k.tree(p[0], k.h(...p) - .2, p[1], 'palm', s); k.disc(p[0], p[1], .3, k.h(...p) - .5, k.h(...p) + 4, 6); }
    for (const [u, v, a] of [[35.2, 5.6, .5], [36.6, 6.6, .9]]) put('towels', at(u, v), k.h(...at(u, v)), a); for (const [u, v] of [[36.4, 2.6], [33.4, 6.2], [40.2, -6.4]]) put('bucket', at(u, v), k.h(...at(u, v)));
    for (let i = 0; i < 26; i++) { const a = (R() - .5) * 1.5, d = lerp(shoreAt(a) + 3, gap(rock, X, Z, cos(a), sin(a), 0, .6, .2) - .3, sqrt(sqrt(R()))), p = at(cos(a) * d, sin(a) * d), s = .16 + R() * R() * .8; if (m.flat.some(f => hypot(f[0] - p[0], f[2] - p[1]) < s + 1.3) || hypot(p[0] - m.foot[0], p[1] - m.foot[2]) < 2.6 || hypot(p[0] - m.beach[0], p[1] - m.beach[2]) < 2.4 || hypot(p[0] - H[0], p[1] - H[1]) < 3.4 || hypot(p[0] - S[0], p[1] - S[1]) < 3) continue; const y = k.h(...p); put('boulder' + i % 3, p, y + s * .08, R() * TAU, { sx: s * 1.2, sy: s * .8, sz: s }); if (s > .45) k.disc(p[0], p[1], s * .9, y - .5, y + s * .7, 7); }
    for (const [u, v, q] of [[31.5, -3.5, [20, -4]], [29.6, 1.8, [10, 4]]]) who(at(u, v), k.h(...at(u, v)), at(...q), v > 0 ? 'point' : 'look'); }
  // the balcony: a round table under the mats, more jars where the stone begins, a cat, somebody who has been told to watch the spoon
  const back = (z, y = by) => -1 + gap(rock, ...b(-1, z), cos(B), sin(B), y + .1, y + 1, .4), T = b(-.25, 2.72); put('foldTable', T, by, -B); k.disc(T[0], T[1], .68, by, by + .74, 9);
  for (const i of [0, 2, 3]) { const a = i / 6 * TAU + .2, p = b(-.25 + cos(a) * 1.06, 2.72 + sin(a) * 1.06); who(p, by, T, i ? 'sit' : 'sitBack'); } for (const [z, d] of [[-3.7, .55], [-2.75, .5], [-1.8, .6], [-3.2, 1.45], [-2.2, 1.5]]) { const p = b(min(6.3, back(z) - d), z); put('cwJar', p, by, z, { s: .85 + R() * .25 }); k.disc(p[0], p[1], .40, by, by + .9, 8); }
  put('catSleep', b(-1.5, -3.6), by, 2, { tint: 0xe0a060 }); who(b(-1.9, -2.3), by, b(-8, -.5), 'folded'); put('hmPots', b(-2.1, 3.95), by, -B - PI / 2); k.lamp(...(p => [p[0], by + 2.1, p[1]])(b(-.2, 2.7)), .6, 10); put('yDoorLamp', b(1.5, 1.32), by + 2.62, -B - PI / 2);
  // the hollow behind the leaves: a bench at its end that looks out, a lamp, and on the left wall the swallows. Under their nests stands a pail
  const left = PI / 2 - V, W = gap(rock, ...nook(8.7, 0), sin(V), -cos(V), by + 1.9, by + 2.6, 1.0); put('cwVines', nook(5.6, 0), by + 3.2, -V); put('cwNests', nook(8.7, -W + .07), by + 2.3, left); m.nests = [8.7, W]; m.room = [...nook(8.4, -.35), by - .03];
  { const p = nook(10.7, -.85), q = nook(4, -.4), a = face(p, q); k.put('yBench', p[0], by - .03, p[1], a); k.box(p[0] + sin(a) * .22, p[1] + cos(a) * .22, 1.6, .4, a, by - .4, by + .42); } { const p = nook(8.7, -W + .34); put('cwSpoons', p, by - .03, -V + .12); k.box(p[0], p[1], .5, .4, -V, by - .03, by + .37); }
  { const p = nook(7.1, 1.25), q = nook(7.1, .7); put('cwLamp', p, by - .03, left); k.lamp(q[0], by + 1.9, q[1], .6, 11); } put('catSit', nook(9.9, -.05), by - .03, left + 2.4, { tint: 0x2a2622 });
  // the lookout: a telescope for the pool, a bench for the sea
  { const p = l(2.9, 3.1), q = l(-1.4, -1.5), a = face(q, l(-1.4, -9)); put('telescope', p, ly, face(p, at(0, 0))); k.box(p[0], p[1], .4, .4, 0, ly, ly + 1.1); m.glass = [...l(2.9, 2.35), ly, face(p, at(0, 0))]; k.put('yBench', q[0], ly, q[1], a); k.box(q[0] + sin(a) * .22, q[1] + cos(a) * .22, 1.6, .4, a, ly - .4, ly + .45); who([q[0] + sin(a) * .1 - cos(a) * .35, q[1] + cos(a) * .1 + sin(a) * .35], ly, l(-1.4, -9), 'sit'); put('hmPots', l(4.3, -3.4), ly, -C); put('cwLamp', l(4.55, 2.2), ly, -C - PI / 2 + PI); k.lamp(...(w => [w[0], ly + 2, w[1]])(l(4, 2.2)), .5, 11); }
  // a rope from there across the pool to the beach
  { const a = l(-1.6, 3.7), e = at(cos(8 * deg) * 34.5, sin(8 * deg) * 34.5), h = k.h(...e); m.rope = { a: [a[0], ly + 2.55, a[1]], b: [e[0], h + 1.9, e[1]] }; const [x, y, z] = m.rope.a, p = Array.from({ length: 41 }, (_, i) => hang(k, i / 40)).map(q => [q[0] - x, q[1] - y, q[2] - z]);
    k.shape(b => { b.s(0xb8a06a, .9, 0, 21); for (let i = 0; i < 40; i++) b.cyl(p[i], p[i + 1], .021, .021, 6, 0); }, x, y, z, 90); put('cwPost', [e[0] - .1, e[1]], h + .9, 0, { sy: 1.25 }); put('cwPost', [e[0] - .1, e[1]], h, 0); put('cwPost', a, ly, 0); put('cwPost', a, ly + 1.35, 0, { sy: 1.15 }); m.off = [...l(-1.6, 2.7), ly, face(l(-1.6, 2.7), e)]; }
}

// ---- the village
function village(k, R) {
  const put = (n, p, y, a = R() * TAU, o) => k.put(n, p[0], y, p[1], a, o), who = (p, q, clip, y = DECK) => k.who(p[0], y, p[1], face(p, q), clip), WET = -PI / 2,
    raft = (n, w, d, p, a) => { put(n, p, SEA, a); k.box(p[0], p[1], w + .12, d + .14, a, SEA - .4, DECK); }, plank = (p, a) => { put('cwPlank', p, SEA, a); k.box(p[0], p[1], 1.1, 2.2, a, DECK - .1, DECK + .045); }, m = k.marks.wash = {};
  // where the walk begins: the raft with the board, the wharf with crates that have just come in
  { const A = at(-103.4, -6.4), W = at(-114.2, -5.4), a = -.15, w = (x, z) => [W[0] + cos(a) * x + sin(a) * z, W[1] - sin(a) * x + cos(a) * z]; raft('cwRaftB', 12.6, 5.2, A, 0); raft('cwRaftA', 8.4, 7.4, W, a); put('cwSign', [A[0] - .4, A[1] - 2.35], SEA + .6, 0); k.box(A[0] - .4, A[1] - 2.35, 3.1, .16, 0, DECK, DECK + 2.5); plank(at(-110, -5.2), PI / 2 + .05); plank(at(-119, -3.5), -62 * deg); m.land = [...at(-101, -5.4), DECK];
    for (const [x, z, t] of [[-2.7, -2.6, .1], [-.4, -2.7, -.05], [2.3, -2.5, .2]]) { put('cwCrates', w(x, z), DECK, a + t); const p = w(x + .3, z - .1); k.box(p[0], p[1], 1.8, 1.5, a + t, DECK, DECK + .62); } put('cwTubs', w(2.6, 1.6), DECK, a + PI / 2); { const p = w(2.6, 1.6); k.box(p[0], p[1], 1.1, 2.3, a, DECK, DECK + .46); } who(w(1.5, 1.7), w(2.6, 1.7), 'duck'); who(w(-1.2, -1.2), w(-1.2, -3), 'hip'); who(w(-3.1, 1.2), at(-103, -6), 'wave');
    put('cwLamp', [A[0] + 5.4, A[1] - 2.2], DECK, 0); k.lamp(A[0] + 6, DECK + 2, A[1] - 2.2, .6, 13); put('cwLamp', w(-3.7, 3.2), DECK, a); k.lamp(w(-3.1, 3.2)[0], DECK + 2, w(-3.1, 3.2)[1], .6, 13); put('boPots', w(.6, 5.5), SEA, a + PI / 2); put('plainSkiff', at(-104.5, -2.4), SEA, WET + .05, { tint: 0x9fc0c8 }); put('ropePost', [A[0] - 5.9, A[1] - 2.3], DECK, PI / 2); put('flowerTub', [A[0] + 2.6, A[1] - 1.9], DECK, 0); put('catSit', [A[0] + 1.6, A[1] - 2.0], DECK, .4, { tint: 0xe8e0d0 }); }
  // the raft in the middle with the mast. The wheel itself moves, see Wash
  const O = (x, z) => [HUB[0] + cos(7 * deg) * x + sin(7 * deg) * z, HUB[1] - sin(7 * deg) * x + cos(7 * deg) * z]; raft('cwRaftC', 10.4, 10.4, HUB, 7 * deg); put('cwMast', HUB, SEA, 0); k.disc(HUB[0], HUB[1], .34, SEA, SEA + 9, 9); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; k.disc(HUB[0] + cos(a) * 1.1, HUB[1] + sin(a) * 1.1, .3, DECK, DECK + .4, 6); }
  for (const [x, z, t] of [[-4.2, -3.9, .8], [4.1, -4.0, -.8], [3.9, 4.2, -2.3]]) { put('cwCrates', O(x, z), DECK, t); const p = O(x, z); k.box(p[0], p[1], 1.6, 1.5, t, DECK, DECK + .62); } for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .5; k.lamp(HUB[0] + cos(a) * 9, SEA + 4.2, HUB[1] + sin(a) * 9, .45, 15); } who(O(-3.9, 3.2), HUB, 'point'); who(O(-4.4, 2.2), HUB, 'look'); who(O(3.2, -3.0), O(4.1, -4), 'duck'); m.hub = [...O(0, 4.3), DECK];
  // the huts, and what everybody has at the door
  HOMES.forEach(([a, n], i) => {
    const f = ring(a, RING), q = HUTS[n], dx = q.holes[0][1], s = -Math.sign(dx), F = SEA + q.y; raft('cwRaftA', 8.4, 7.4, f(0, 0), f.yaw); settle(k, n, ...(p => [p[0], SEA, p[1]])(f(0, -.8)), f.yaw); put('yDoorLamp', f(dx + s * .80, 1.10), F + 2.0, f.yaw); if (i < 5) { plank(ring(a - 14.5, 18.6)(0, 0), -(a - 14.5) * deg); plank(ring(BETWEEN[i] - 8.6, 18.6)(0, 0), -(BETWEEN[i] - 8.6) * deg); }
    put('cwTubs', f(s * 2.75, 2.92), DECK, f.yaw + (R() - .5) * .1); { const p = f(s * 2.75, 2.92); k.box(p[0], p[1], 2.3, 1.1, f.yaw, DECK, DECK + .46); } if (i !== 3) who(f(s * 2.3, 3.62), f(s * 2.3, 2.5), 'duck'); put('cwTowels' + i % 2, f(-s * 3.72, -.7), DECK, f.yaw + PI / 2); put('hmShoes', f(dx - s * .1, 1.2), F, f.yaw); if (i & 1) put('catSleep', f(s * 1.5, 1.7), F, f.yaw + 1, { tint: [0x2a2622, 0xb8763a, 0xe8e0d0][i >> 1] });
    put(['flowerTub', 'kumquat', 'hmPots', 'spPlants', 'flowerTub', 'kumquat'][i], f(s * 2.35, 1.72), F, f.yaw); put(i % 3 ? 'cwCrates' : 'steamers', f(s * 3.45, -2.4), DECK, f.yaw + PI / 2); if (!(i % 3)) k.steam.push([...(p => [p[0], DECK + 1.3, p[1]])(f(s * 3.45, -2.4)), .3, 1]); if (i === 2 || i === 4) who(f(dx, 1.9), HUB, i === 2 ? 'folded' : 'phone', F);
    k.put('cwLine', HUB[0], SEA, HUB[1], PI / 2 - a * deg);
  });
  // rafts between them: racks full of plates, bowls and pots; from two of them a pier leads to the mast
  BETWEEN.forEach((a, i) => { const f = ring(a, RING), p = f(0, -.9); raft('cwRaftD', 4.2, 3.6, f(0, 0), f.yaw); put('cwRack' + [0, 0, 1, 2, 0][i], p, DECK, f.yaw); k.box(p[0], p[1], 3.2, 1.0, f.yaw, DECK, DECK + 1.6); });
  for (const [a, pier] of [[-97, 0], [-189, 1]]) [16, 11.7, 7.4].forEach((d, i) => { const f = ring(a, d), y = -a * deg; raft('cwRaftD', 4.2, 3.6, f(0, 0), y);
    if (!pier) { const p = f(1.35, 0); put('cwRack' + i % 2, p, DECK, y); k.box(p[0], p[1], 3.2, 1.0, y, DECK, DECK + 1.6); if (i === 1) who(f(-.3, .8), f(1.4, .8), 'point'); } else { put(['kumquat', 'flowerTub', 'spPlants'][i], f(1.3, .6), DECK, y); put(['cabbages', 'yVeg0', 'yGourds'][i], f(1.2, -.9), DECK, y + PI / 2); put(['flowerTub', 'kumquat', 'flowerTub'][i], f(-1.4, -1.1), DECK, y); if (i === 0) who(f(0, .6), f(1.3, -.9), 'duck'); } });
  // what does not fit into a tub lies on a raft of its own at the end of the ring
  { const f = ring(-281, RING), g = ring(-272.5, 18.6); raft('cwRaftA', 8.4, 7.4, f(0, 0), f.yaw); plank(g(0, 0), 272.5 * deg); put('cwPots', f(-.4, -.9), DECK, f.yaw); { const p = f(-.2, -.8); k.box(p[0], p[1], 4.6, 2.2, f.yaw, DECK, DECK + .85); } who(f(-1.2, 1.5), f(-.4, -.9), 'hip'); who(f(2.6, 1.2), f(-1.2, 1.5), 'look'); put('cwTubs', f(2.6, 2.6), DECK, f.yaw); const p = f(2.6, 2.6); k.box(p[0], p[1], 2.3, 1.1, f.yaw, DECK, DECK + .46); }
  // fish behind the huts, boats that are not needed just now, ducks
  for (const a of [-212, -166]) { const f = ring(a, 27.6); put('cwPen', f(0, 0), SEA, f.yaw); for (const [x, z, w, d] of [[0, 2.75, 6.2, .66], [0, -2.75, 6.2, .66], [2.75, 0, .66, 6.2], [-2.75, 0, .66, 6.2]]) { const p = f(x, z); k.box(p[0], p[1], w, d, f.yaw, SEA - .2, SEA + .6); } }
  for (const [n, a, d, t] of [['boNets', -50, 24.2, .1], ['plainSkiff', -142, 23.6, .05], ['boMat', -100, 25.0, 0], ['plainSkiff', -238, 24, -.1], ['plainSkiff', -20, 13.6, 1.4], ['yDucks', 30, 12, 0], ['yDucks', 12, 21, 0]]) { const f = ring(a, d); put(n, f(0, 0), SEA, n === 'yDucks' ? R() * TAU : f.yaw + PI / 2 + t, { tint: n === 'plainSkiff' ? [0x9fc0c8, 0xc8b070, 0xc89080][floor(R() * 3)] : 16777215 }); }
}

// ---- what moves here: the wheel that the wind turns, and bubbles of soap
const WHITE = packRGB(lin('#ffffff')), SKIN = ['#ffffff', '#f4d8ec', '#d4f0f0', '#f6f0cc'].map(c => packRGB(lin(c)));
export class Wash {
  constructor(G, A) {
    Object.assign(this, { G, A, m: G.country.more.marks, wheel: G.props.dynamic('cwWheel', 'cwWheelFar', 1), foam: G.props.dynamic('cwBubble', null, 40), a: 0, w: .3, q: [HUB[0], SEA, HUB[1], 0], p: [HUB[0], SEA, HUB[1], 0], o: [0, 0, 0, 0], res: [0, 0, 0, 0, 0, 0], seat: -1, on: -9, t: 0, puff: 0, tone: 2 });
    this.B = Array.from({ length: G.P.lean ? 14 : 36 }, () => ({ n: 0, x: 0, y: -99, z: 0, r: .1, s: 0, c: 0 })); A.paths.dryer = t => this.ride(t);
    this.tubs = HOMES.map(([a, n]) => { const s = -Math.sign(HUTS[n].holes[0][1]), p = ring(a, RING)(s * 2.75, 2.92); return [p[0], DECK + .6, p[1]]; });
  }
  // round the mast in one of the two seats, about three turns. The nearer one is taken
  ride(t) {
    if (t > 46) { this.seat = -1; return null; } const at = i => { const a = this.a - i * TAU / ARMS; return [HUB[0] + cos(a) * SEAT[0], HUB[1] - sin(a) * SEAT[0], a]; };
    if (this.seat < 0 || t < this.rt) { const p = this.G.S.p, d = [0, 4].map(i => { const q = at(i); return hypot(q[0] - p.x, q[1] - p.z); }); this.seat = d[0] < d[1] ? 0 : 4; } this.rt = t; this.on = this.t; const [x, z, a] = at(this.seat), r = this.res; r[0] = x; r[1] = SEA + SEAT[1] - .44; r[2] = z; r[3] = a + PI; r[4] = 0; r[5] = -this.w * .35; return r;
  }
  update(dt, t, c) {
    this.t = t; const { G, q, p, o, B } = this, far = hypot(c.x - HUB[0], c.z - HUB[1]); if (far > 1500) { if (this.shown) { this.wheel.flush(); this.foam.flush(); } this.shown = 0; return; } this.shown = 1; const R = G.R, wind = .30 + .10 * sin(t * .23) + .06 * sin(t * .61 + 2) + (t - this.on < .3 ? .16 : 0);
    this.w += (wind - this.w) * min(1, dt * .5); p[3] = q[3]; this.a += this.w * dt; q[3] = this.a; this.wheel.push(q, p, WHITE, .5, far > 70, 1, 0, 0);
    if (far < 90) { if ((this.puff -= dt) < 0) { this.puff = .35 + R() * .5; const b = B.find(b => b.n <= 0), s = this.tubs[floor(R() * 6)]; if (b) { b.x = s[0] + (R() - .5) * 1.6; b.y = s[1]; b.z = s[2] + (R() - .5) * 1.6; b.r = .035 + R() * R() * .11; b.n = 5 + R() * 5; b.s = R() * TAU; b.c = SKIN[floor(R() * 4)]; } }
      for (const b of B) { if (b.n <= 0) continue; b.n -= dt; if (b.n <= 0) { if (hypot(b.x - c.x, b.z - c.z) < 14) for (let i = 0; i < 4; i++) G.fx.add(2, b.x, b.y, b.z, (R() - .5) * .5, R() * .3, (R() - .5) * .5, .006, .4, [.9, .95, 1], .6, { g: 3 }); continue; } b.x += (.35 + .2 * sin(t * .7 + b.s)) * dt; b.z += .25 * sin(t * .5 + b.s * 2) * dt; b.y += (.28 - b.r * .8 + .1 * sin(t * 1.3 + b.s)) * dt; o[0] = b.x; o[1] = b.y; o[2] = b.z; o[3] = atan2(c.x - b.x, c.z - b.z); this.foam.push(o, o, b.c, .5, false, b.r, atan2(b.y - c.y, hypot(b.x - c.x, b.z - c.z)), 0); }
      if ((this.tone -= dt) < 0) { this.tone = 1.2 + R() * 3.2; const s = this.tubs[floor(R() * 6)]; G.audio.note('chime', [1568, 1760, 2093, 2349, 2637][floor(R() * 5)], .35, { at: { x: s[0], y: s[1], z: s[2] }, v: .12 + R() * .1, ref: 6 }); }
    } this.foam.flush(); this.wheel.flush();
  }
}
