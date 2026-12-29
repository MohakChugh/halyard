// What the new places of Carillon are put together from: pens (what a thing is made of), shapes for the prefab builder, solid bodies, and large things in a fine and a plain version.
// Every maker takes b (the prefab builder) first. q: 1 = seen from close by, 0 = from far away.
import { clamp, lerp, rng } from '../../core/util.js';
import { M, PB } from '../prefabs.js';
PB.prototype.scan ??= function (n, c, o = {}) { const k = { planks: 1, bark: 18, rust: 0, brickRed: 10, stoneRough: 20, ashlar: 20, granite: 20, paintedMetal: 0 }[n] ?? 0; return this.s(c === 0xffffff ? 0x8a8478 : c, o.rough ?? .8, o.metal ?? 0, k, 0, 0); };
const { sin, cos, hypot, PI, abs, min, max, round, atan2 } = Math, T = PI * 2;
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

// ---- pens
export const oak = (b, c = 0xa39480, o) => b.scan('planks', c, { wear: .6, ...o });
export const dark = (b, c = 0x66574a, o) => b.scan('planks', c, { wear: .7, ...o });
export const paint = (b, c, o) => b.scan('planks', c, { wear: .8, rough: .55, ...o });
export const ashlar = (b, c = 0xc2bbab, o) => b.scan('ashlar', c, { wear: .7, moss: .25, ...o });
export const rubble = (b, c = 0xaba595, o) => b.scan('stoneRough', c, { wear: .5, moss: .45, ...o });
export const slab = (b, c = 0xa8a294, o) => b.scan('granite', c, { wear: .6, moss: .2, ...o });
export const iron = (b, c = 0x2b2f31, o) => b.scan('paintedMetal', c, { wear: .6, rough: .5, metal: .3, ...o });
export const rust = (b, c = 0x9a6a4c, o) => b.scan('rust', c, { wear: .5, own: true, ...o });
export const slate = (b, c = 0xffffff, o) => b.scan('slate', c, { wear: .4, moss: .35, ...o });
export const brick = (b, c = 0xffffff, o) => b.scan('brickRed', c, { wear: .6, moss: .2, ...o });
export const plaster = (b, c = 0xd8d0bd, o) => b.scan('stucco', c, { wear: .7, moss: .1, ...o });
export const bark = (b, c = 0xffffff, o) => b.scan('bark', c, { wear: .3, moss: .3, ...o });
export const soil = (b, c = 0x8a7a68, o) => b.scan('dirt', c, { wear: 0, ...o });
export const cloth = (b, c) => b.s(c, .95);
export const brass = (b, c = 0xb08a45, r = .3) => b.s(c, r, .9);
export const hemp = (b, c = 0x9c8a68) => b.s(c, .95, 0, M.cable);
export const glow = (b, c = 0xffd9a0, e = .5) => b.s(c, .35, 0, M.lamp, 0, e);
export const pane = (b, c = 0x31424a, e = .6) => b.s(c, .06, 0, M.window, 0, e);
export const water = (b, c = 0x16323a) => b.s(c, .05, 0, M.window, 0, 0);

// ---- shapes
// a block given by its middle and three half sides (y = the way it looks up)
export const block = (b, o, x, y, z, skip = '') => { const p = (i, j, k) => [0, 1, 2].map(n => o[n] + x[n] * i + y[n] * j + z[n] * k), f = (k, ...c) => { if (!skip.includes(k)) b.quad(...c, undefined, null, true); };
  f('f', p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1)); f('k', p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1)); f('r', p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1));
  f('l', p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1)); f('t', p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1)); f('b', p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1)); };
// a board or beam from p to q, w wide and h thick, closed at its ends; up: where its flat side looks
export const plank = (b, p, q, w, h, up = [0, 1, 0]) => { const d = sub(q, p), L = hypot(...d) || 1, z = [d[0] / L, d[1] / L, d[2] / L], x = nrm(cross(abs(z[0] * up[0] + z[1] * up[1] + z[2] * up[2]) > .98 ? [1, 0, 0] : up, z)), y = cross(z, x);
  block(b, mix(p, q, .5), x.map(v => v * w / 2), y.map(v => v * h / 2), z.map(v => v * L / 2)); };
// a floor or wall of single boards between two lines: from a..a2 to c..c2, each about w wide, not quite straight
export const boards = (b, R, a, a2, c, c2, w, h, n, gap = .012) => { const L = hypot(...sub(a2, a)), m = max(1, round(L / w)); for (let i = 0; i < m; i++) { const t0 = i / m, t1 = (i + 1) / m, e = gap / L / 2, p = mix(a, a2, (t0 + t1) / 2), q = mix(c, c2, (t0 + t1) / 2), k = (R() - .5) * .012; plank(b, add(p, n, k), add(q, n, k + (R() - .5) * .008), (t1 - t0 - e * 2) * lerp(L, hypot(...sub(c2, c)), .5), h, n); } };
// a skin over nu x nv fields: f(u, v) gives the points, u to the right and v upwards as one looks at it from outside
export const skin = (b, nu, nv, f) => { const P = [], i0 = b.n, w = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv));
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = P[j * w + min(nu, i + 1)], c = P[j * w + max(0, i - 1)], d = P[min(nv, j + 1) * w + i], e = P[max(0, j - 1) * w + i]; b.v(P[j * w + i], nrm(cross(sub(a, c), sub(d, e))), i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = i0 + j * w + i; b.I.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); } };
// something round that is not a whole circle: profile [[r, y] ...] from angle a0 to a1 (0 = along x, towards z); inside: seen from the middle
export const round3 = (b, pr, n, a0 = 0, a1 = T, inside = false, x = 0, z = 0) => skin(b, n, pr.length - 1, (u, v) => { const [r, y] = pr[round(v * (pr.length - 1))], a = inside ? lerp(a0, a1, u) : lerp(a1, a0, u); return [x + cos(a) * r, y, z + sin(a) * r]; });
// a rope, pipe or handrail along points
export const pipe = (b, p, r, n = 6) => { for (let i = 1; i < p.length; i++) b.cyl(p[i - 1], p[i], r, r, n, (i === 1 ? 1 : 0) + (i === p.length - 1 ? 2 : 0)); };
// the points of something that hangs between a and c and sags by s
export const hang = (a, c, s, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, p = mix(a, c, t); p[1] -= s * 4 * t * (1 - t); return p; });
// a ring in the plane across d
export const ring = (b, o, d, r, w, n = 16, m = 6) => { const y = nrm(d), x = nrm(cross(abs(y[1]) > .9 ? [1, 0, 0] : [0, 1, 0], y)), z = cross(x, y); skin(b, n, m, (u, v) => { const a = u * T, e = -v * T, k = r + cos(e) * w, h = sin(e) * w; return [0, 1, 2].map(i => o[i] + (x[i] * cos(a) + z[i] * sin(a)) * k + y[i] * h); }); };
// links of a chain along points
export const chain = (b, p, s) => { for (let i = 1; i < p.length; i++) { const L = hypot(...sub(p[i], p[i - 1])), n = max(1, round(L / s)); for (let k = 0; k < n; k++) { const a = mix(p[i - 1], p[i], (k + .5) / n), d = nrm(sub(p[i], p[i - 1])), e = nrm(cross(d, (i + k) % 2 ? [.3, 1, .1] : [1, .2, .4])); const f = cross(d, e); for (const o of [-1, 1]) b.cyl(add(add(a, e, o * s * .28), d, -s * .42), add(add(a, e, o * s * .28), d, s * .42), s * .13, s * .13, 5, 0); for (const o of [-1, 1]) b.cyl(add(add(a, e, -s * .28), d, o * s * .42), add(add(a, e, s * .28), d, o * s * .42), s * .13, s * .13, 5, 0); void f; } } };
// letters in relief. f(x, y, h) puts a point of the writing (metres to the right, up, off the ground) on the thing; returns how long the line is
const FONT = { A: '002640|1232', B: '00063645443303|3342413000', C: '4536160501103041', D: '00062644422000', E: '40000646|0333', F: '000646|0333', G: '453616050110304143' + '23', H: '0006|4046|0343', I: '0006', J: '3631201001', K: '0006|460340', L: '060040', M: '0006234640', N: '00064046', O: '100105163645413010', P: '00063645443303', Q: '100105163645413010|2240', R: '00063645443303|2340', S: '453616050413334241301001', T: '0646|2620', U: '060110304146', V: '062046', W: '0610233046', X: '0046|0640', Y: '062346|2320', Z: '06460040', 1: '152620', 2: '05163645440040', 3: '05163645443342413010' + '01|1333', 4: '30360242', 5: '460603334241' + '3000', 6: '4536160501103041423303', 7: '064610', 8: '13040516364544331302011030414233', 9: '01103041453616050413' + '43', 0: '100105163645413010', '.': '0001', ',': '1100', '-': '1333', "'": '2624', '+': '1333|2224', ':': '0102|0405' };
export const long = (s, h) => [...s].reduce((a, c) => a + (c === ' ' ? 3 : 'I.1\''.includes(c) ? 2 : 6), -2) * h / 6;
export const text = (b, s, h, w, t, f) => { let x = -long(s, h) / 2; const k = h / 6; for (const c of s.toUpperCase()) { if (c === ' ') { x += 3 * k; continue; } for (const l of (FONT[c] || '').split('|')) for (let i = 2; i + 1 < l.length; i += 2) { const p = [+l[i - 2] * k + x, +l[i - 1] * k], q = [+l[i] * k + x, +l[i + 1] * k], L = hypot(q[0] - p[0], q[1] - p[1]) || 1, dx = (q[0] - p[0]) / L * w / 2, dy = (q[1] - p[1]) / L * w / 2;
      const e = [[p[0] - dx + dy, p[1] - dy - dx], [q[0] + dx + dy, q[1] + dy - dx], [q[0] + dx - dy, q[1] + dy + dx], [p[0] - dx - dy, p[1] - dy + dx]], o = e.map(v => f(v[0], v[1], t)), g = e.map(v => f(v[0], v[1], 0)); b.quad(...o); for (let j = 0; j < 4; j++) { const m = (j + 1) % 4; b.quad(g[j], g[m], o[m], o[j]); } } x += ('I.1\''.includes(c) ? 2 : 6) * k; } };

// ---- things that come again and again
// a lantern of iron and glass, s high, its foot at p; c: colour of its light
export const lantern = (b, p, s, c = 0xffd9a0, n = 6, e = .55) => { const [x, y, z] = p, r = s * .26; iron(b); b.lathe([[r * .5, y], [r * .95, y + s * .03], [r * .95, y + s * .08], [r * .8, y + s * .1]], n, x, z); for (let i = 0; i < n; i++) { const a = i / n * T; b.bar([x + cos(a) * r * .82, y + s * .1, z + sin(a) * r * .82], [x + cos(a) * r * 1.05, y + s * .66, z + sin(a) * r * 1.05], s * .028); }
  b.lathe([[r * 1.2, y + s * .65], [r * 1.22, y + s * .69], [r * .75, y + s * .82], [r * .4, y + s * .86], [r * .42, y + s * .92], [r * .15, y + s * .97], [0, y + s]], n, x, z); glow(b, c, e); b.cyl([x, y + s * .1, z], [x, y + s * .66, z], r * .76, r * .99, n, 0); };
// a cart wheel, its middle at o, turning about d: tyre, rim, spokes, hub
export const wheel = (b, o, d, r, w, n = 12, seg = 28) => { const y = nrm(d), x = nrm(cross(abs(y[1]) > .9 ? [1, 0, 0] : [0, 1, 0], y)), z = cross(x, y), P = (a, k, h) => [0, 1, 2].map(i => o[i] + (x[i] * cos(a) + z[i] * sin(a)) * k + y[i] * h), hoop = (r0, r1, h) => { const pr = [[r0, -h], [r1, -h], [r1, h], [r0, h], [r0, -h]]; for (let i = 1; i < 5; i++) for (let k = 0; k < seg; k++) { const a = k / seg * T, c = (k + 1) / seg * T; b.quad(P(a, ...pr[i - 1]), P(a, ...pr[i]), P(c, ...pr[i]), P(c, ...pr[i - 1])); } };
  rust(b, 0x6a5040, { wear: .3 }); hoop(r * .965, r, w * .5); dark(b); hoop(r * .86, r * .965, w * .46); for (let i = 0; i < n; i++) { const a = i / n * T; b.cyl(P(a, r * .1, 0), P(a, r * .88, 0), r * .032, r * .026, 7, 0); } b.cyl(P(0, 0, -w * .8), P(0, 0, w * .8), r * .13, r * .13, 14, 3); rust(b, 0x6a5040); for (const h of [-.72, -.3, .3, .72]) b.cyl(P(0, 0, (h - .07) * w), P(0, 0, (h + .07) * w), r * .138, r * .138, 14, 3); };
// a window in a wall that looks along +z: frame, bars, glass with a warm room behind it, sill
export const windowZ = (b, x, y, z, w, h, nx = 2, ny = 3, c = 0xe4ddcc, light = 0xffc98a) => { pane(b, light, .5); b.quad([x - w / 2, y, z + .02], [x + w / 2, y, z + .02], [x + w / 2, y + h, z + .02], [x - w / 2, y + h, z + .02]); paint(b, c); const f = .07; b.box(x - w / 2 - f, y - f, z, x - w / 2, y + h + f, z + .09, 'k'); b.box(x + w / 2, y - f, z, x + w / 2 + f, y + h + f, z + .09, 'k'); b.box(x - w / 2, y + h, z, x + w / 2, y + h + f, z + .09, 'klr'); b.box(x - w / 2, y - f, z, x + w / 2, y, z + .09, 'klr');
  for (let i = 1; i < nx; i++) { const u = x - w / 2 + w * i / nx; b.box(u - .018, y, z + .02, u + .018, y + h, z + .055, 'ktb'); } for (let i = 1; i < ny; i++) { const v = y + h * i / ny; b.box(x - w / 2, v - .018, z + .02, x + w / 2, v + .018, z + .055, 'klr'); } slab(b); b.box(x - w / 2 - .16, y - f - .09, z - .05, x + w / 2 + .16, y - f, z + .2); };
// a door of boards that looks along +z: frame, boards, straps, handle
export const doorZ = (b, R, x, y, z, w, h, c = 0x3d5a55) => { dark(b); const f = .11; b.box(x - w / 2 - f, y, z - .02, x - w / 2, y + h + f, z + .1, 'kb'); b.box(x + w / 2, y, z - .02, x + w / 2 + f, y + h + f, z + .1, 'kb'); b.box(x - w / 2, y + h, z - .02, x + w / 2, y + h + f, z + .1, 'klr'); paint(b, c); boards(b, R, [x - w / 2, y + .01, z + .03], [x + w / 2, y + .01, z + .03], [x - w / 2, y + h - .01, z + .03], [x + w / 2, y + h - .01, z + .03], .15, .05, [0, 0, 1]);
  iron(b); for (const t of [.2, .78]) b.box(x - w / 2 + .02, y + h * t - .025, z + .055, x + w * .28, y + h * t + .025, z + .07, 'k'); b.cyl([x + w / 2 - .12, y + h * .46, z + .05], [x + w / 2 - .12, y + h * .46, z + .11], .02, .02, 6); ring(b, [x + w / 2 - .12, y + h * .42, z + .1], [0, 0, 1], .05, .009, 12, 5); };
// a wooden barrel
export const barrel = (b, x, y, z, h, r, n = 14) => { oak(b, 0x8d7455); b.lathe([[r * .8, y], [r * .92, y + h * .18], [r, y + h * .5], [r * .92, y + h * .82], [r * .8, y + h]], n, x, z); b.cyl([x, y + h - .05, z], [x, y + h - .04, z], r * .78, r * .78, n, 2); rust(b, 0x5a4a40); for (const t of [.06, .24, .76, .94]) { const k = r * (.8 + .2 * sin(PI * t)) + .012; b.cyl([x, y + h * t - .025, z], [x, y + h * t + .025, z], k, k, n, 0); } };

// ---- where a place stands and what is solid there. Local +z is its front; a: which way that looks (0 = south)
export const frame = (x, y, z, a = 0) => { const c = cos(a), s = sin(a), at = (u, w) => [x + u * c + w * s, z - u * s + w * c]; return { x, y, z, a, at, p: (u, v, w) => { const [i, k] = at(u, w); return [i, y + v, k]; }, box: (u0, w0, u1, w1) => [at(u0, w0), at(u0, w1), at(u1, w1), at(u1, w0)], yaw: r => a + r }; };
// one piece of a wall round (u, w): between two angles, from r0 to r1 (angles as in round3)
export const arc = (F, r0, r1, a0, a1, u = 0, w = 0) => [[r0, a0], [r1, a0], [r1, a1], [r0, a1]].map(([r, a]) => F.at(u + cos(a) * r, w + sin(a) * r));
export const disc = (F, r, n = 16, u = 0, w = 0) => Array.from({ length: n }, (_, i) => F.at(u + cos(i / n * T) * r, w + sin(i / n * T) * r));

// ---- large things: `list` of [x, y, z, yaw, tint?, v?, scale?]; fn(b, q) draws the fine version up to D metres and the plain one beyond. They hang in props.more; carillon_live.js keeps them going
export const large = (props, more, fn, list, D = 170) => { const o = { d: props.dynamic(b => fn(b, 1), b => fn(b, 0), list.length), list, D: D * D }; more.push(o); return o; };
export const drawLarge = (more, x, y, z) => { for (const o of more) { for (const e of o.list) o.d.push(e, e, e[4] ?? 0xffffff, e[5] ?? .3, (e[0] - x) ** 2 + (e[1] - y) ** 2 + (e[2] - z) ** 2 > o.D, e[6] ?? 1); o.d.flush(); } };
export { clamp, lerp, rng, M, T };
