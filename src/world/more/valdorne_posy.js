// The flowers on the breakfast table: a jug of glazed clay with whatever grew on the way, forty times as large as at home.
// p: where a flower's head is, d: which way it looks. n: 2 every petal with its ribs, 1 plain petals, 0 a spot of colour.
import { sin, cos, hypot, atan2 } from '../../core/exact.js';
import { TAU, tube, ball } from './valdorne_shapes.js';
import { set } from './valdorne_goods.js';
import * as F from './valdorne_fine.js';
import * as M from './valdorne_macro.js';
import { pot, soft, lid } from './valdorne_dishes.js';
const { lerp, smooth, curve, skin } = F, { max, abs, PI } = Math;

// draws f with its upright pointing along d
const facing = (b, p, d, s, f) => set(b, p[0], p[1], p[2], atan2(-d[0], -d[2]), atan2(hypot(d[0], d[2]), d[1]), 0, s, f);
// a petal: from the middle outwards along +z at angle a, l long and w wide; lift: how it bends up (or down) at its tip, cup: how hollow it is
function petal(b, a, l, w, n, { lift = 0, cup = .12, r0 = .3, notch = 0, form = .5, y = 0, col = 0xffffff, k = 0 } = {}) {
  const c = cos(a), s = sin(a), i = n > 1 ? 4 : 2, j = n > 1 ? 7 : 3, wide = v => w * max(0, sin(PI * max(.0, v) ** form)) ** .62 + .02; M.petal(b, col, k);
  skin(b, i, j, (u, v) => { const x = lerp(-1, 1, u), t = lerp(.03, .985, v), r = r0 + t * l - notch * l * (1 - (abs(x) - .5) ** 2 * 4) * smooth(.8, 1, t) * .0, q = -x * wide(t), h = y + lift * t * t * l + cup * x * x * wide(t); return [c * q + s * r, h, -s * q + c * r]; }, { both: 1 });
}
const D = { // the kinds: how each head is drawn, its size in metres is in the numbers
  daisy(b, R, n) {
    const m = n > 1 ? 23 : 12; for (let i = 0; i < m; i++) petal(b, (i + R() * .35) / m * TAU, 1.32 + R() * .16, n > 1 ? .2 : .34, n, { lift: -.10 + R() * .16 - (i % 5 === 0 ? .12 : 0), cup: .25, r0: .36, form: 1.25, y: .06 * (i % 2), col: 0xf8f5ec });
    M.petal(b, 0xf2b01a, 3); pot(b, soft([[.56, .02], [.54, .2], [.38, .33], [.12, .3], [.01, .26]], n + 1), n > 1 ? 24 : 10); if (n > 1) for (let i = 0; i < 90; i++) { const q = Math.sqrt((i + .5) / 90) * .5, a = i * 2.39996; ball(b, [cos(a) * q, .2 + .13 * (1 - q * q * 3), sin(a) * q], .035, 5, 3); }
    M.petal(b, 0x5f8a34, 2); pot(b, soft([[.08, -.34], [.32, -.22], [.52, -.02]], 2), n > 1 ? 16 : 8);
  },
  poppy(b, R, n) {
    for (let i = 0; i < 6; i++) { const a = (i % 3 + (i > 2 ? .5 : 0)) / 3 * TAU + R() * .2, k = i > 2 ? 1 : .9, ph = R() * 9, N = n > 1 ? 9 : 4; M.petal(b, i > 2 ? 0xd8281a : 0xc41f14, 0); const c = cos(a), s = sin(a); skin(b, N, n > 1 ? 7 : 3, (u, v) => { const x = lerp(-1, 1, u), t = lerp(.05, 1, v), w = 1.12 * k * sin(PI * .5 * Math.sqrt(t)) , r = (.12 + 1.25 * t * (1 - .16 * x * x)) * k, h = (i > 2 ? .10 : 0) + 1.05 * t * t * k + .10 * sin(x * 7 + ph) * t * t - .12 * x * x * t, q = -x * w; return [c * q + s * r, h, -s * q + c * r]; }, { both: 1 }); }
    M.petal(b, 0x141018, 3); for (let i = 0; i < (n > 1 ? 34 : 10); i++) { const a = i * 2.39996, q = .22 + .012 * i; tube(b, [[cos(a) * .12, .1, sin(a) * .12], [cos(a) * q, .42 + .1 * R(), sin(a) * q]], .022, 4, 0); ball(b, [cos(a) * q, .47 + .1 * R(), sin(a) * q], [.055, .075, .055], 5, 4); }
    M.petal(b, 0x7d9a56, 2); pot(b, soft([[.1, .02], [.24, .2], [.25, .42], [.3, .5], [.02, .54]], n + 1), n > 1 ? 14 : 8);
  },
  corn(b, R, n) {
    for (let i = 0; i < 10; i++) { const a = (i + R() * .4) / 10 * TAU, c = cos(a), s = sin(a), l = .95 + R() * .14, up = .22 + R() * .3; for (let k = 0; k < 5; k++) { const e = (k - 2) * .26, L = l * (1 - .05 * abs(k - 2)); M.petal(b, i % 2 ? 0x2b49c8 : 0x3a5fdc, 0); const w = .12, f = (q, r, h) => [c * q + s * r, h, -s * q + c * r], x = sin(e) * L * .75; b.quad(f(.05 + x * .3, .24, .12), f(-.05 + x * .3, .24, .12), f(x - w, L * .72, .12 + up * .7), f(x + w, L * .72, .12 + up * .7)); b.tri(f(x + w, L * .72, .12 + up * .7), f(x - w, L * .72, .12 + up * .7), f(x * 1.25, L, .1 + up)); b.quad(f(-.05 + x * .3, .24, .11), f(.05 + x * .3, .24, .11), f(x + w, L * .72, .11 + up * .7), f(x - w, L * .72, .11 + up * .7)); b.tri(f(x - w, L * .72, .11 + up * .7), f(x + w, L * .72, .11 + up * .7), f(x * 1.25, L, .09 + up)); } }
    M.petal(b, 0x5a2f8a, 3); for (let i = 0; i < (n > 1 ? 40 : 12); i++) { const a = i * 2.39996, q = .02 + .008 * i; tube(b, [[cos(a) * q * .5, .05, sin(a) * q * .5], [cos(a) * q, .5 - q * .4, sin(a) * q]], t => .03 - .012 * t, 4, 2); }
    M.petal(b, 0x5b6f3a, 2); pot(b, soft([[.07, -.62], [.27, -.42], [.31, -.14], [.18, .12]], n + 1), n > 1 ? 14 : 8);
  },
  bell(b, R, n) { // hangs: its mouth looks along d
    const N = n > 1 ? 30 : 12, l = soft([[.1, 0], [.34, .1], [.46, .42], [.5, .8], [.66, 1.12], [.86, 1.3]], n > 1 ? 3 : 1), o = [1, -1]; for (const s of o) { M.petal(b, s > 0 ? 0x6a55c8 : 0x8a78dc, 0); skin(b, N, l.length - 1, (u, v) => { const j = Math.round(v * (l.length - 1)), a = -s * u * TAU, t = max(0, (l[j][1] - .85) / .45), lobe = 1 + t * .22 * cos(a * 5), r = l[j][0] * lobe * (s > 0 ? 1 : .95); return [cos(a) * r, l[j][1] + t * .22 * cos(a * 5), sin(a) * r]; }, { round: 1 }); }
    M.petal(b, 0xf0ead0, 3); tube(b, [[0, .1, 0], [0, 1.0, 0]], .05, 6, 2); ball(b, [0, 1.04, 0], .1, 7, 5); M.petal(b, 0x5f8a34, 2); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; tube(b, [[0, -.04, 0], [cos(a) * .36, .04, sin(a) * .36], [cos(a) * .6, .34, sin(a) * .6]], t => .06 * (1 - t) + .012, 4, 2); }
  }
};
// what stands in it: kind, head [x, y, z] over the table, which way it looks, how large
const POSY = [
  ['daisy', [.6, 15.9, 1.6], [.25, .8, .9], 1.12], ['daisy', [-3.4, 14.6, 1.2], [-.8, .6, .6], 1], ['daisy', [3.5, 14.9, -.6], [.9, .7, -.1], 1.04], ['daisy', [-1.2, 16.9, -1.5], [-.3, .9, -.5], .95], ['daisy', [2.2, 13.1, 3.0], [.6, .5, .9], .9], ['daisy', [-4.6, 12.2, -1.4], [-1, .5, -.4], .88],
  ['poppy', [-1.5, 14.9, 3.3], [-.2, .9, .6], 1.15], ['poppy', [4.7, 12.9, 1.7], [.7, .8, .3], 1.05], ['poppy', [1.7, 16.6, -2.6], [.3, 1, -.4], 1.1], ['poppy', [-3.2, 15.4, -3.0], [-.5, .9, -.5], .95],
  ['corn', [2.5, 17.3, .7], [.3, 1, .1], 1.05], ['corn', [-2.6, 17.4, .4], [-.4, 1, .2], 1], ['corn', [.2, 13.2, 4.1], [0, .7, 1], .95], ['corn', [4.4, 15.6, -2.9], [.6, .9, -.5], .95], ['corn', [-5.0, 13.4, 1.9], [-.8, .7, .5], .9],
  ['bell', [5.6, 11.6, -.9], [.5, -.85, -.1], 1], ['bell', [6.1, 10.4, -.4], [.4, -.9, .1], .9], ['bell', [-2.8, 11.2, 4.4], [-.2, -.9, .4], 1], ['bell', [-3.6, 10.1, 4.9], [-.3, -.9, .3], .85]
];
export const JUG = 7.4; // how high its mouth is
export function posy(b, R, n) {
  const N = [12, 30, 66][n], k = [1, 2, 4][n];
  // the jug: grey salt glaze with blue rings, a lip to pour from, a handle
  M.glaze(b, 0xb9b6a8, 3); pot(b, soft([[1.9, 0], [2.0, .05], [2.05, .3], [2.5, 1.6], [2.72, 3.0], [2.5, 4.5], [1.86, 5.8], [1.5, 6.6]], k), N, { v0: .4 }); M.glaze(b, 0xb9b6a8, 0); const l = soft([[1.5, 6.6], [1.5, 7.0], [1.68, 7.36], [1.72, 7.46], [1.6, 7.48], [1.38, 7.0], [1.34, 6.2]], k); skin(b, N, l.length - 1, (u, v) => { const j = Math.round(v * (l.length - 1)), a = -u * TAU, e = max(0, cos(a - .5)) ** 10 * smooth(6.6, 7.4, l[j][1]) * .75; return [cos(a) * (l[j][0] + e), l[j][1] + e * .18, sin(a) * (l[j][0] + e)]; }, { round: 1 });
  M.glaze(b, 0x33539a, 0); tube(b, curve([[-1.35, 6.8, .72], [-2.3, 7.1, 1.24], [-3.1, 6.1, 1.68], [-3.05, 4.6, 1.64], [-2.3, 3.7, 1.25]], n ? 6 : 2), t => .3 - .06 * sin(t * PI), n ? 10 : 5, 0); M.petal(b, 0x31481f, 2); lid(b, 6.7, 1.42, n ? 20 : 8, { rows: [0, 1] });
  for (const [what, p, d0, s] of POSY) {
    const d = F.nrm(d0), foot = [(R() - .5) * 1.5, 6.4, (R() - .5) * 1.5], low = d[1] < 0; if (!n) { M.petal(b, { daisy: 0xf4efdc, poppy: 0xcf2418, corn: 0x3454d0, bell: 0x6a55c8 }[what], 0); facing(b, p, d, s, () => { if (low) pot(b, [[.2, 0], [.6, .9], [.8, 1.2]], 6); else { lid(b, .15, 1.3, 9, { rows: [0, 1], dish: what === 'poppy' ? .7 : 0 }); lid(b, .1, 1.3, 9, { rows: [0, 1], dir: -1, dish: what === 'poppy' ? .7 : 0 }); if (what === 'daisy') { M.petal(b, 0xf2b01a, 3); lid(b, .3, .5, 6, { rows: [0, 1] }); } } }); M.petal(b, 0x55762f, 2); tube(b, [foot, p], .12, 3, 0); continue; }
    M.petal(b, F.vary(0x5f8034, R, .16), 2); const end = F.sub(p, F.mul(d, low ? -.05 : .3 * s)), over = low ? [end[0] - d[0] * .5, end[1] + 1.3, end[2] - d[2] * .5] : F.sub(p, F.mul(d, 2.2)), mid = [lerp(foot[0], over[0], .35), lerp(foot[1], over[1], .5), lerp(foot[2], over[2], .35)];
    tube(b, curve(low ? [foot, mid, [over[0] - d[0] * 1.4, over[1] - .4, over[2] - d[2] * 1.4], over, end] : [foot, mid, over, end], n > 1 ? 5 : 2), t => .15 - .05 * t, n > 1 ? 8 : 5, 0); facing(b, p, d, s, () => D[what](b, R, n));
  }
  // leaves on the stems, and grass that was picked with the rest
  if (n) for (let i = 0; i < 15; i++) { const a = i * 2.4, y = 7.6 + R() * 3.6, r = .7 + R() * .9 + (y - 7.6) * .16, l = 2.2 + R() * 1.6; facing(b, [cos(a) * r, y, sin(a) * r], F.nrm([cos(a) * .4, 1, sin(a) * .4]), 1, () => petal(b, R() * TAU, l, .42 + R() * .2, n, { lift: -.10 - R() * .16, cup: .45, r0: .05, form: .8, col: F.vary(0x4f7a2c, R, .2), k: 1 })); }
  if (n) for (let i = 0; i < 11; i++) { const a = R() * TAU, r = 2.2 + R() * 3.4, h = 14 + R() * 4.4, p = [[cos(a) * .6, 6.6, sin(a) * .6], [cos(a) * r * .5, h * .72, sin(a) * r * .5], [cos(a) * r, h, sin(a) * r], [cos(a) * (r + 1.1), h + .3, sin(a) * (r + 1.1)]]; M.petal(b, F.vary(0x8a9a4c, R, .2), 2); tube(b, curve(p, 5), t => .06 - .03 * t, 5, 0); for (let k = 0; k < 13; k++) { const t = .72 + k * .021, q = F.mix(p[2], p[3], max(0, (t - .72) / .28)), s = k % 2 ? 1 : -1; M.petal(b, F.vary(0xb8a868, R, .15), 3); ball(b, [q[0] - sin(a) * s * .12, q[1] + .02 + .1 * (k % 3), q[2] + cos(a) * s * .12], [.09, .19, .09], 6, 4); } }
}
