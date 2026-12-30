// Small houses of Hanlu Bay's country people: timber frames, boards or plaster, lattice windows, roofs of tiles or straw, a veranda, stilts where the water is near.
// house() draws one, HUTS lists those that exist as props, settle() puts one into the land with walls and a roof one can stand on.
import { add, pen, glow, skin, tube, eaves, boards, blend, chance, sin, cos, max, round } from './hanlu_kit.js';
import { rng } from '../../core/util.js';
// one side of a house as a drawing board: u along it from left to right as one looks at it, y up, d out of the wall
const face = (b, s, W, D) => {
  const q = (u, y, d) => s === 0 ? [u, y, D / 2 + d] : s === 1 ? [W / 2 + d, y, -u] : s === 2 ? [-u, y, -D / 2 - d] : [-W / 2 - d, y, u];
  return {
    L: s & 1 ? D : W, q,
    flat: (u0, y0, u1, y1, d = 0) => b.quad(q(u0, y0, d), q(u1, y0, d), q(u1, y1, d), q(u0, y1, d), undefined, null, true),
    // a piece of timber that stands out from d0 to d1
    lath(u0, y0, u1, y1, d0, d1, all = 1) { this.flat(u0, y0, u1, y1, d1); const e = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]]; for (let i = 0; i < 4; i++) { if (!all && i % 2 === 0) continue; const [a, c] = e[i], [f, g] = e[(i + 1) % 4]; b.quad(q(f, g, d1), q(a, c, d1), q(a, c, d0), q(f, g, d0)); } }
  };
};
// w along x, d along z, h: height of the walls, y: the floor. wall: plank, plaster or mat, c: its colour, frame: that of the timber. holes: [side (0 front, 1 right, 2 back, 3 left), middle, width, y0, y1, kind: door, win, open]. roof: { over, h, straw, tiles, trim }. porch: how deep, stilts: how long, bare: no stone under it. roof.tin: somebody else puts the roof on (hanlu_rafts.js)
export function house(b, { w = 4.6, d = 3.6, h = 2.35, y = .3, wall = 'plank', c = 0x8a7458, frame = 0x4a3526, holes = [[0, -.7, 1.1, 0, 2, 'door'], [0, 1.2, 1.3, .8, 1.8, 'win']], roof = {}, porch = 0, stilts = 0, curtain = 0x35507a, pipe = null, bare = 0, seed = 5 }, fine = 1) {
  const R = rng(seed), T = y + h, { over = .75, rh = 1.35, straw = 0, tiles, trim = 0x7f8478, edge = frame, ridge } = roof;
  for (let s = 0; s < 4; s++) {
    const F = face(b, s, w, d), H = F.L / 2, list = holes.filter(o => o[0] === s).sort((a, e) => a[1] - e[1]), bits = []; let u = -H;
    for (const [, m, k, a, e] of list) { bits.push([u, y, m - k / 2, T]); if (a > 0) bits.push([m - k / 2, y, m + k / 2, y + a]); bits.push([m - k / 2, y + e, m + k / 2, T]); u = m + k / 2; } bits.push([u, y, H, T]);
    pen(b, wall === 'mat' ? 'mat' : wall, c, { tint: .7 }); for (const q of bits) if (q[2] - q[0] > .02) F.flat(...q);
    if (fine && wall === 'plank') { pen(b, 'timber', blend(c, 0x201810, .25), { tint: .5 }); for (const [a, y0, e, y1] of bits) for (let x = a + .21; x < e - .05; x += .3) F.lath(x - .02, y0, x + .02, y1, 0, .018, 0); }
    if (fine && wall === 'plaster') { pen(b, 'timber', frame); for (const [a, y0, e, y1] of bits) if (y1 - y0 > 1.5 && e - a > .5) { F.lath(a, y + h * .45, e, y + h * .45 + .1, 0, .03); if (e - a > 1.5) F.lath((a + e) / 2 - .05, y0, (a + e) / 2 + .05, y1, 0, .03, 0); } }
    if (fine && wall === 'mat') { pen(b, 'bamboo', 0x9a8450); for (const [a, y0, e, y1] of bits) if (e - a > .3) { for (let y2 = y0 + .3; y2 < y1; y2 += .5) F.lath(a, y2 - .02, e, y2 + .02, 0, .03, 0); for (let x = a + .4; x < e; x += .6) F.lath(x - .02, y0, x + .02, y1, 0, .02, 0); } }
    pen(b, 'timber', frame); F.lath(-H - .06, y - .1, H + .06, y + .08, -.02, .07); F.lath(-H - .06, T - .14, H + .06, T + .02, -.02, .07); for (const e of [-1, 1]) F.lath(e * H - .07, y, e * H + .07, T, -.02, .06, 0);
    for (const [, m, k, a, e, kind] of list) {
      const x0 = m - k / 2, x1 = m + k / 2, y0 = y + a, y1 = y + e; pen(b, 'timber', frame); F.lath(x0 - .08, y0 - (a ? .05 : 0), x0, y1 + .08, -.12, .06, 0); F.lath(x1, y0 - (a ? .05 : 0), x1 + .08, y1 + .08, -.12, .06, 0); F.lath(x0 - .14, y1, x1 + .14, y1 + .1, -.12, .09); if (a) F.lath(x0 - .16, y0 - .08, x1 + .16, y0, -.12, .14);
      if (kind === 'win') { glow(b, blend(0xf0c478, 0xe89a50, R()), .3); F.flat(x0, y0, x1, y1, -.09); pen(b, 'timber', 0x3a281c); const n = max(2, round(k / .26)), v = max(2, round((e - a) / .26)); if (fine) { for (let i = 1; i < n; i++) F.lath(x0 + k * i / n - .012, y0, x0 + k * i / n + .012, y1, -.09, -.05, 0); for (let i = 1; i < v; i++) F.lath(x0, y0 + (e - a) * i / v - .012, x1, y0 + (e - a) * i / v + .012, -.09, -.052); } F.lath(m - .025, y0, m + .025, y1, -.09, -.035, 0); }
      else if (kind === 'door') {
        glow(b, 0x7a4a22, .7); F.flat(x0, y0, x1, y1, -.6); pen(b, 'timber', 0x2a1e16); for (const [p, q2, g] of [[x0, x0, 1], [x1, x1, -1]]) { const L = [F.q(p, y0, -.6), F.q(p, y0, 0), F.q(p, y1, 0), F.q(p, y1, -.6)]; b.quad(...(g > 0 ? L : L.reverse())); }
        const lx = x0 + k * .46; pen(b, 'timber', 0x6a4a32); F.flat(x0, y0, lx, y1, -.05); if (fine) { pen(b, 'timber', 0x3a281c); for (let i = 0; i < 4; i++) F.lath(x0, y0 + .1 + i * (e - .2) / 3 - .03, lx, y0 + .1 + i * (e - .2) / 3 + .03, -.05, -.02); F.lath(lx - .06, y0, lx, y1, -.05, -.01, 0); pen(b, 'brass', 0x9a8450); F.lath(lx - .16, y0 + .95, lx - .1, y0 + 1.12, -.05, .0); }
        if (curtain && fine) { pen(b, 'cloth', curtain); const n = 3, cw = (k + .1) / n; for (let i = 0; i < n; i++) { const P = [0, .5, 1].map(t => [0, .5, 1].map(g => F.q(x0 - .05 + (i + g) * cw - (g - .5) * .03, y1 - .02 - t * .55, .1 + sin(i * 2 + g * 3) * .02 * t + t * .02))); skin(b, P); } pen(b, 'bamboo', 0x8a7440); F.lath(x0 - .16, y1 - .03, x1 + .16, y1 + .005, .06, .1); }
      } else { pen(b, 'dark', 0x17120e); F.flat(x0, y0, x1, y1, -.5); }
    }
  }
  if (stilts) { pen(b, 'bark', 0x5a4a38); for (const x of [-w / 2 + .15, 0, w / 2 - .15]) for (const z of [-d / 2 + .15, d / 2 - .15 + porch]) { if (!fine && x === 0) continue; b.cyl([x + (chance(x, z, 1) - .5) * .12, y - stilts, z], [x, y, z], .12, .1, fine ? 9 : 4, 0); } if (fine) for (const z of [-d / 2 + .15, d / 2 - .15 + porch]) { b.bar([-w / 2 + .15, y - 1.6, z], [0, y - .35, z], .07); b.bar([w / 2 - .15, y - 1.6, z], [0, y - .35, z], .07); } pen(b, 'timber', 0x4a3a2a); for (const x of [-w / 2 + .15, 0, w / 2 - .15]) b.box(x - .08, y - .24, -d / 2 - .15, x + .08, y - .06, d / 2 + .1 + porch); }
  else if (!bare) { pen(b, 'blocks', 0x8f897c); b.box(-w / 2 - .12, y - .7, -d / 2 - .12, w / 2 + .12, y - .08, d / 2 + .12, 'b'); }
  if (fine) boards(b, w + .3, -d / 2, d / 2 + porch, y - .02, R, 0x86694a, .19); else { pen(b, 'plank', 0x86694a); b.box(-w / 2 - .15, y - .1, -d / 2, w / 2 + .15, y - .02, d / 2 + porch, 'b'); }
  if (porch) {
    const z = d / 2 + porch - .1; pen(b, 'timber', frame); for (const x of [-w / 2 + .05, w / 2 - .05]) b.box(x - .06, y, z - .06, x + .06, T - .1, z + .06, 'tb'); b.box(-w / 2 - .1, T - .24, z - .07, w / 2 + .1, T - .1, z + .07); if (!stilts && !bare) { pen(b, 'blocks', 0x8f897c); for (const x of [-w / 2 + .1, 0, w / 2 - .1]) b.box(x - .16, y - .7, z - .16, x + .16, y - .1, z + .16, 'b'); }
    if (fine) { pen(b, 'timber', blend(frame, 0x8a7a60, .35)); const dx = holes.find(o => o[0] === 0 && o[5] === 'door')?.[1] ?? 0; for (const [a, e] of [[-w / 2 + .05, dx - .7], [dx + .7, w / 2 - .05]]) { if (e - a < .4) continue; b.bar([a, y + .82, z], [e, y + .82, z], .07, .06); b.bar([a, y + .42, z], [e, y + .42, z], .04); const n = max(1, round((e - a) / .5)); for (let i = 0; i <= n; i++) b.bar([a + (e - a) * i / n, y, z], [a + (e - a) * i / n, y + .82, z], .045); } }
  }
  const rw = w + over * 2, rd = d + over * 2 + porch, rz = porch / 2;
  if (straw) thatch(b, 0, T - .1, rz, rw, rd, rh, { fine, ridge: ridge ?? max(.6, rw - rd * .8), seed }); else if (!roof.tin) eaves(b, 0, T + .02, rz, rw, rd, rh, { fine, tiles, trim, edge, ridge: ridge ?? max(.8, rw - rd * .75), raft: fine ? over + .05 : 0, lift: .22, rows: fine ? 3 : 2, step: 1.1, c: .3 });
  if (pipe) { pen(b, 'iron', 0x4a4a48); const [x, z, t] = pipe; b.cyl([x, T, z], [x, T + t, z], .09, .09, fine ? 10 : 5, 0); b.lathe([[.17, T + t - .02], [.02, T + t + .16]], fine ? 10 : 5, x, z); if (fine) for (const g of [.4, .7]) b.lathe([[.09, T + t * g - .02], [.105, T + t * g], [.09, T + t * g + .02]], 10, x, z); }
}
// a thick roof of straw, combed downwards, its lower edge cut straight, its ridge tied with sticks
export function thatch(b, x, y, z, w, d, h, { fine = 1, ridge = 1, seed = 3, c = 0xa58a58 } = {}) {
  const th = .34, N = fine ? 34 : 5, M = fine ? 9 : 3;
  for (let k = 0; k < 4; k++) {
    const side = k & 1, g = k > 1 ? -1 : 1, H = (side ? d : w) / 2, E = side ? 0 : ridge / 2, D = (side ? w : d) / 2, D1 = side ? ridge / 2 : 0;
    const at = (s, t, up) => { const f = lerpT(H, E, t), a = lerpT(D, D1, t) * g, n = fine ? (chance(s * f * 2.6 + k * 9 + seed, t * 2.2, k) - .5) * .09 + (chance(s * f * 9 + k * 31, t * 1.6, seed) - .5) * .05 : 0, r = h * t ** 1.12 + up + n; return side ? [x + a, y + r, z + s * f] : [x + s * f, y + r, z + a]; };
    const P = Array.from({ length: M + 1 }, (_, i) => Array.from({ length: N + 1 }, (_, j) => at(j / N * 2 - 1, i / M, th * (1 - .35 * i / M)))), flip = (side ? 1 : -1) * -g > 0 ? 1 : -1;
    pen(b, 'straw', c); skin(b, P, { side: flip, dye: (i, j) => blend(blend(c, 0x5a4a30, chance(j * .8 + k * 7, i * .35, seed) * .75), 0x4a5030, max(0, chance(j * .3 + k * 3, i * .4, seed + 4) - .55) * 1.4) });
    const lo = P[0], un = lo.map((p, j) => at(j / N * 2 - 1, 0, -.02).map((v, q) => q === 1 ? v : p[q] - (q === (side ? 0 : 2) ? g * .1 : 0))); pen(b, 'straw', 0x6a5636); skin(b, [un, lo], { side: flip, dye: (i, j) => blend(0x7a6440, 0x3a2e1e, chance(j * 2.3, i, k) * .8) });
    pen(b, 'straw', 0x5a4830); skin(b, [un, Array.from({ length: N + 1 }, (_, j) => at(j / N * 2 - 1, .5, -.05))], { side: -flip });
  }
  const r = ridge / 2 + .1, ty = y + h + th * .65; pen(b, 'straw', 0x8a7244); tube(b, [[x - r - .1, ty - .06, z], ...Array.from({ length: 5 }, (_, i) => [x - r + r * 2 * i / 4, ty + .03, z]), [x + r + .1, ty - .06, z]], i => i === 0 || i === 6 ? .08 : .2, fine ? 9 : 5); pen(b, 'bamboo', 0x7a6438); if (fine) for (let i = 0; i <= max(2, round(r * 2 / .55)); i++) { const px = x - r + r * 2 * i / max(2, round(r * 2 / .55)); for (const s of [1, -1]) b.bar([px, ty + .42, z - s * .14], [px, ty - .3, z + s * .52], .05); }
}
const lerpT = (a, b, t) => a + (b - a) * t;
// the houses there are. solid: [w, d, h, y, over, rh, porch, stilts]
export const HUTS = {
  hutKeep: { w: 4.6, d: 3.5, h: 2.3, y: .25, wall: 'plank', c: 0x7f8f92, holes: [[0, -1.1, 1.05, 0, 1.95, 'door'], [0, .9, 1.5, .75, 1.75, 'win'], [1, 0, 1.2, .8, 1.75, 'win'], [2, .4, 1.2, .8, 1.75, 'win'], [3, 0, .9, .9, 1.7, 'win']], roof: { over: .7, rh: 1.35, tiles: [0x5d7f78, 0x45635e], trim: 0x9a8a5a }, porch: 1.3, curtain: 0xb8402c, pipe: [1.5, -.9, 1.9], seed: 8 },
  hutBoard: { w: 5.2, d: 4, h: 2.4, y: .35, wall: 'plank', c: 0xffffff, holes: [[0, 1.2, 1.1, 0, 1.95, 'door'], [0, -1.1, 1.7, .8, 1.8, 'win'], [1, 0, 1.3, .8, 1.8, 'win'], [2, 0, 1.4, .8, 1.8, 'win'], [3, .5, 1, .8, 1.8, 'win']], roof: { over: .8, rh: 1.5, tiles: [0x66706c, 0x4c5653] }, porch: 1.4, curtain: 0x2f5a7a, seed: 12 },
  hutPlaster: { w: 6, d: 4.4, h: 2.6, y: .3, wall: 'plaster', c: 0xffffff, frame: 0x5a3a28, holes: [[0, 0, 1.3, 0, 2.05, 'door'], [0, -1.9, 1.3, .8, 1.8, 'win'], [0, 1.9, 1.3, .8, 1.8, 'win'], [1, 0, 1.4, .8, 1.8, 'win'], [2, -1.5, 1.2, .8, 1.8, 'win'], [2, 1.5, 1.2, .8, 1.8, 'win'], [3, 0, 1.4, .8, 1.8, 'win']], roof: { over: .9, rh: 1.7, tiles: [0x57706a, 0x40544f] }, curtain: 0x7a3a2a, seed: 21 },
  hutStraw: { w: 5.6, d: 4.2, h: 2.2, y: .25, wall: 'plaster', c: 0xffffff, frame: 0x5f4630, holes: [[0, -1.3, 1.1, 0, 1.9, 'door'], [0, 1, 1.5, .7, 1.6, 'win'], [1, 0, 1.2, .7, 1.6, 'win'], [2, .8, 1.2, .7, 1.6, 'win'], [3, -.6, .9, .7, 1.6, 'win']], roof: { over: .75, rh: 2.1, straw: 1 }, curtain: 0x35507a, seed: 31 },
  hutStilt: { w: 4.8, d: 3.8, h: 2.25, y: 1.5, wall: 'mat', c: 0xc8b078, frame: 0x5a4632, holes: [[0, .9, 1.05, 0, 1.9, 'door'], [0, -1, 1.3, .7, 1.6, 'win'], [1, 0, 1.2, .7, 1.6, 'win'], [2, 0, 1.3, .7, 1.6, 'win'], [3, 0, 1.2, .7, 1.6, 'win']], roof: { over: .8, rh: 1.7, straw: 1 }, porch: 1.7, stilts: 6.5, curtain: 0xc8963a, seed: 44 },
  hutTin: { w: 5.4, d: 3.8, h: 2.3, y: 1.5, wall: 'plank', c: 0xffffff, frame: 0x4a4036, holes: [[0, -1.2, 1.05, 0, 1.9, 'door'], [0, 1, 1.5, .75, 1.7, 'win'], [1, .4, 1.2, .75, 1.7, 'win'], [2, 1, 1.2, .75, 1.7, 'win'], [3, 0, 1.2, .75, 1.7, 'win']], roof: { over: .7, rh: 1.2, tiles: [0x8a4a38, 0x6f3a2e], trim: 0x5a4a40 }, porch: 1.6, stilts: 6.5, curtain: 0x4a7a5a, seed: 52 },
};
for (const [n, o] of Object.entries(HUTS)) add(n, 1400, b => house(b, o, 1), { near: 75, far: b => house(b, o, 0), big: 1 });
// puts a house into the land: the thing itself, its walls, its floor and the four slopes of its roof
export function settle(k, n, x, y, z, yaw, o = {}) {
  const q = HUTS[n], { w, d, h, y: f, porch = 0, roof } = q, T = y + f + h, s = sin(yaw), c = cos(yaw), at = (a, e) => [x + a * c + e * s, z - a * s + e * c], W = w / 2 + roof.over, D0 = -d / 2 - roof.over, D1 = d / 2 + roof.over + porch, m = (D0 + D1) / 2, r = (roof.ridge ?? (roof.straw ? max(.6, W * 2 - (D1 - D0) * .8) : max(.8, W * 2 - (D1 - D0) * .75))) / 2, top = T + roof.rh + (roof.straw ? .25 : .05), low = T + (roof.straw ? .22 : .02);
  k.put(n, x, y, z, yaw, o); k.box(...at(0, porch / 2), w + .3, d + porch, yaw, y - .8, y + f - .02); k.box(x, z, w, d, yaw, y + f - .02, T);
  const C = [at(-W, D0), at(W, D0), at(W, D1), at(-W, D1)].map(p => [p[0], low, p[1]]), E = [at(-r, m), at(r, m)].map(p => [p[0], top, p[1]]); for (const t of [[C[0], C[1], E[1]], [C[0], E[1], E[0]], [C[1], C[2], E[1]], [C[2], C[3], E[0]], [C[2], E[0], E[1]], [C[3], C[0], E[0]]]) k.tri(...t, low - .25);
  k.lamp(...(([a, e]) => [a, y + f + 1.9, e])(at((q.holes.find(l => l[5] === 'door')?.[1] ?? 0) + .9, d / 2 + .5)), .4, 9);
  return at;
}
