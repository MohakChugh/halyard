// The alphabet of New Meridian's sign writers: capitals one stem wide, with round rounds, straight stems and corners cut level. Flat like paint, or sawn out of a board (t: how thick).
// Every letter is a list of strips: two rows of points, left and right of the stroke. Measures: the letter is 1 high, w is the width of a stroke.
import { sin, cos, hypot } from '../../core/exact.js';
const { PI, abs, ceil, max, min } = Math, DEG = PI / 180;

// strokes. V: upright, H: level, D: slanting from (x0, y0) to (x1, y1), cut level at both ends, A: part of an oval from angle a to c
const pen = (w, fine) => {
  const e = w / 2;
  const V = (x, a = 0, c = 1) => [[[x - e, a], [x - e, c]], [[x + e, a], [x + e, c]]];
  const H = (a, c, y) => [[[a, y + e], [c, y + e]], [[a, y - e], [c, y - e]]];
  const D = (x0, y0, x1, y1) => { const q = e * hypot(x1 - x0, y1 - y0) / abs(y1 - y0); return [[[x0 - q, y0], [x1 - q, y1]], [[x0 + q, y0], [x1 + q, y1]]]; };
  const A = (x, y, rx, ry, a, c) => { const n = max(2, ceil(abs(c - a) / fine)), row = q => Array.from({ length: n + 1 }, (_, i) => { const g = (a + (c - a) * i / n) * DEG; return [x + cos(g) * (rx + q), y + sin(g) * (ry + q)]; }); return [row(e), row(-e)]; };
  return { e, V, H, D, A, dot: (x, y = e) => H(x - e, x + e, y) };
};
// every letter gives [width, ...strips]
const SHAPES = {
  A: ({ e, D, H }) => [.84, D(e * 1.1, 0, .42, 1), D(.84 - e * 1.1, 0, .42, 1), H(.2, .64, .3)],
  B: ({ e, V, H, A }) => [.66, V(e), H(e, .34, 1 - e), H(e, .36, .53), H(e, .36, e), A(.34, .765 - e / 2, .28 - e, .235 - e / 2, 90, -90), A(.36, .265 + e / 2, .30 - e, .265 - e / 2, 90, -90)],
  C: ({ e, A }) => [.78, A(.44, .5, .44 - e, .5 - e, 47, 313)],
  D: ({ e, V, H, A }) => [.76, V(e), H(e, .30, 1 - e), H(e, .30, e), A(.30, .5, .46 - e, .5 - e, 90, -90)],
  E: ({ e, V, H }) => [.56, V(e), H(e, .56, 1 - e), H(e, .51, .51), H(e, .56, e)],
  F: ({ e, V, H }) => [.54, V(e), H(e, .54, 1 - e), H(e, .49, .49)],
  G: ({ e, V, H, A }) => [.84, A(.44, .5, .44 - e, .5 - e, 47, 322), V(.80 - e / 2, .17, .5), H(.48, .80 - e / 2, .5 - e)],
  H: ({ e, V, H }) => [.72, V(e), V(.72 - e), H(e, .72 - e, .52)],
  I: ({ e, V }) => [e * 2, V(e)],
  J: ({ e, V, A }) => [.5, V(.5 - e, .26, 1), A(.25, .26, .25 - e, .26 - e, 0, -165)],
  K: ({ e, V, D }) => [.70, V(e), D(e * 1.6, .33, .70 - e * 1.4, 1), D(.29, .56, .70 - e * 1.2, 0)],
  L: ({ e, V, H }) => [.53, V(e), H(e, .53, e)],
  M: ({ e, V, D }) => [.90, V(e), V(.90 - e), D(e * 1.15, 1, .45, .22), D(.90 - e * 1.15, 1, .45, .22)],
  N: ({ e, V, D }) => [.74, V(e), V(.74 - e), D(e * 1.25, 1, .74 - e * 1.25, 0)],
  O: ({ e, A }) => [.92, A(.46, .5, .46 - e, .5 - e, 0, 360)],
  P: ({ e, V, H, A }) => [.62, V(e), H(e, .33, 1 - e), H(e, .33, .45), A(.33, .725 - e / 2, .29 - e, .275 - e / 2, 90, -90)],
  Q: ({ e, A, D }) => [.92, A(.46, .5, .46 - e, .5 - e, 0, 360), D(.55, .30, .84, -.06)],
  R: ({ e, V, H, A, D }) => [.67, V(e), H(e, .34, 1 - e), H(e, .34, .47), A(.34, .735 - e / 2, .29 - e, .265 - e / 2, 90, -90), D(.35, .47, .67 - e * 1.15, 0)],
  S: ({ e, A }) => { const r = (1 - 2 * e) / 4, a = r * .95, c = r * 1.05; return [.62, A(.31, 1 - e - a, .29 - e, a, 28, 270), A(.31, e + c, .31 - e, c, 90, -154)]; },
  T: ({ e, V, H }) => [.68, H(0, .68, 1 - e), V(.34)],
  U: ({ e, V, A }) => [.72, V(e, .34), V(.72 - e, .34), A(.36, .34, .36 - e, .34 - e, 180, 360)],
  V: ({ e, D }) => [.82, D(e * 1.1, 1, .41, 0), D(.82 - e * 1.1, 1, .41, 0)],
  W: ({ e, D }) => [1.16, D(e * 1.05, 1, .33, 0), D(.58, 1, .33, 0), D(.58, 1, .83, 0), D(1.16 - e * 1.05, 1, .83, 0)],
  X: ({ e, D }) => [.76, D(e * 1.2, 0, .76 - e * 1.2, 1), D(e * 1.2, 1, .76 - e * 1.2, 0)],
  Y: ({ e, D, V }) => [.76, D(e * 1.2, 1, .38, .40), D(.76 - e * 1.2, 1, .38, .40), V(.38, 0, .46)],
  Z: ({ e, D, H }) => [.66, H(0, .66, 1 - e), H(0, .66, e), D(e * 1.3, e, .66 - e * 1.3, 1 - e)],
  0: ({ e, A }) => [.66, A(.33, .5, .33 - e, .5 - e, 0, 360)],
  1: ({ e, V, D }) => [.36, V(.36 - e), D(.08, .72, .36 - e, 1)],
  2: ({ e, A, D, H }) => [.62, A(.30, .715, .30 - e, .285 - e, 168, -22), D(e * 1.3, e, .30 + (.30 - e) * .927, .715 - (.285 - e) * .37), H(0, .62, e)],
  3: ({ e, A }) => { const r = (1 - 2 * e) / 4; return [.62, A(.29, 1 - e - r * .95, .28 - e, r * .95, 152, -90), A(.30, e + r * 1.05, .31 - e, r * 1.05, 90, -154)]; },
  4: ({ e, V, H, D }) => [.70, V(.52), H(0, .70, .27), D(e * 1.3, .27, .52, 1)],
  5: ({ e, V, H, A }) => [.62, H(.07, .58, 1 - e), V(.07 + e, .46, 1), A(.30, .315, .32 - e, .315 - e, 128, -154)],
  6: ({ e, A, D }) => [.64, A(.32, .31, .32 - e, .31 - e, 0, 360), D(.05 + e, .42, .46, 1)],
  7: ({ e, D, H }) => [.60, H(0, .60, 1 - e), D(.20, 0, .60 - e * 1.2, 1 - e)],
  8: ({ e, A }) => { const r = (1 - 2 * e) / 4; return [.64, A(.32, 1 - e - r * .93, .28 - e, r * .93, 0, 360), A(.32, e + r * 1.07, .32 - e, r * 1.07, 0, 360)]; },
  9: ({ e, A, D }) => [.64, A(.32, .69, .32 - e, .31 - e, 0, 360), D(.18, 0, .59 - e, .58)],
  '.': ({ e, dot }) => [e * 2, dot(e)],
  ',': ({ e, dot, D }) => [e * 2, dot(e), D(e * .5, -.13, e * 1.2, .04)],
  ':': ({ e, dot }) => [e * 2, dot(e), dot(e, .62)],
  '!': ({ e, dot, V }) => [e * 2, dot(e), V(e, .28)],
  '?': ({ e, A, V, dot }) => [.56, A(.27, .735, .27 - e, .265 - e, 165, -90), V(.27, .28, .47 + e), dot(.27)],
  "'": ({ e, D }) => [e * 1.8, D(e * .8, .70, e, 1)],
  '-': ({ H }) => [.36, H(0, .36, .43)],
  '/': ({ e, D }) => [.46, D(e, -.06, .46 - e, 1.06)],
  '&': ({ e, A, D }) => [.80, A(.33, .765, .22 - e, .235 - e, -40, 235), A(.31, .265, .31 - e, .265 - e, 105, 350), D(.22, .63, .70, 0), D(.60, .16, .72, .42)],
};
// letters whose sides are open move closer together
const OPEN = { A: .05, V: .05, W: .04, Y: .06, T: .05, L: .05, J: .03, F: .03, P: .02, 7: .04, 4: .02, O: .02, C: .02, G: .01, Q: .02, D: .01, S: .01, 0: .01 }, TIGHT = ['AV', 'VA', 'AT', 'TA', 'AY', 'YA', 'AW', 'WA', 'LT', 'LY', 'LV', 'TO', 'PA', 'FA'];
const MADE = new Map(), shape = (ch, w, fine) => { const k = ch + w + '|' + fine; return MADE.get(k) ?? MADE.set(k, SHAPES[ch]?.(pen(w, fine)) ?? null).get(k); };
const run = (str, w, gap, fine) => { const L = []; let x = 0, last = ''; for (const ch of str.toUpperCase()) { const g = shape(ch, w, fine); if (!g) { x += .34; last = ''; continue; } if (last) x += gap - (OPEN[last] ?? 0) - (OPEN[ch] ?? 0) - (TIGHT.includes(last + ch) ? .07 : 0); else if (L.length) x += gap; L.push([x, g]); x += g[0]; last = ch; } return [L, x]; };

// where the letters of a line stand: [letter, its middle as seen from the middle of the line]
export const places = (str, h, { w = .15, gap = .2 } = {}) => { let i = 0; const [L, all] = run(str, w, gap, 24), S = [...str].filter(c => c !== ' '); return L.map(([x, g]) => [S[i++], (x + g[0] / 2 - all / 2) * h]); };
// how wide a line h high gets
export const width = (str, h, { w = .15, gap = .2 } = {}) => run(str, w, gap, 24)[1] * h;
// one line h high, its middle at x, y, seen from +z. t: thickness of the letters (0: paint). most: a line that would be wider than this is made narrower.
// on(u, v, d): for writing on something bent, gives the place u to the right and v above the middle of the line, d in front of it
export function letters(b, str, x, y, z, h, { w = .15, gap = .2, t = 0, most = 1e9, on = null } = {}) {
  const [L, all] = run(str, w, gap, h > .7 ? 15 : h > .2 ? 22.5 : 30), k = min(1, most / (all * h)) * h, up = on ? null : [0, 0, 1], put = on ?? ((u, v, d) => [x + u, y + v, z + d]);
  for (const [at, [, ...strips]] of L) for (const [l, r] of strips) { const P = ([a, c], d) => put((at + a - all / 2) * k, (c - .5) * h, d); let o = 0;
    // whichever way a stroke was drawn, it looks forward
    { const [a, c, d] = [l[0], r[0], l[1]]; o = (c[0] - a[0]) * (d[1] - a[1]) - (c[1] - a[1]) * (d[0] - a[0]) > 0 ? 1 : 0; }
    const [p, q] = o ? [l, r] : [r, l], n = p.length - 1; for (let i = 0; i < n; i++) b.quad(P(p[i], t), P(q[i], t), P(q[i + 1], t), P(p[i + 1], t), undefined, up);
    if (!t) continue; for (let i = 0; i < n; i++) { b.quad(P(q[i], 0), P(q[i + 1], 0), P(q[i + 1], t), P(q[i], t)); b.quad(P(p[i + 1], 0), P(p[i], 0), P(p[i], t), P(p[i + 1], t)); }
    b.quad(P(p[0], 0), P(q[0], 0), P(q[0], t), P(p[0], t)); b.quad(P(q[n], 0), P(p[n], 0), P(p[n], t), P(q[n], t)); }
  return b;
}
// the same line set in light bulbs, one behind the other along the middle of every stroke; it covers a painted line of the same measures. z: what the bulbs sit on
export function lamps(b, str, x, y, z, h, { w = .15, gap = .2, most = 1e9, step = .118 } = {}) {
  const [L, all] = run(str, w, gap, 12), k = min(1, most / (all * h)) * h, e = w / 2, r = h * .048;
  for (const [at, [wide, ...strips]] of L) {
    const set = []; for (const [l, q] of strips) {
      const M = l.map((p, i) => [(p[0] + q[i][0]) / 2, (p[1] + q[i][1]) / 2]), D = [0]; for (let i = 1; i < M.length; i++) D.push(D[i - 1] + hypot(M[i][0] - M[i - 1][0], M[i][1] - M[i - 1][1]));
      // a stroke that ends in the open stops half its width earlier; one that meets another goes on to its middle
      const open = ([a, c]) => c < e || c > 1 - e || a < e * .5 || a > wide - e * .5 ? e : 0, all = D.at(-1), a = open(M[0]), len = max(0, all - a - open(M.at(-1))), n = max(1, Math.round(len / step));
      for (let i = 0, j = 1; i <= n; i++) { const d = a + len * i / n; while (j < D.length - 1 && D[j] < d) j++; const t = (d - D[j - 1]) / (D[j] - D[j - 1] || 1), p = [M[j - 1][0] + (M[j][0] - M[j - 1][0]) * t, M[j - 1][1] + (M[j][1] - M[j - 1][1]) * t]; if (!set.some(o => hypot(o[0] - p[0], o[1] - p[1]) < step * .72)) set.push(p); }
    }
    for (const [a, c] of set) { const X = x + (at + a - all / 2) * k, Y = y + (c - .5) * h, R = i => [X + cos(i * PI / 3) * r, Y + sin(i * PI / 3) * r, z]; for (let i = 0; i < 6; i++) b.tri(R(i), R(i + 1), [X, Y, z + r * 1.1]); }
  }
  return b;
}
