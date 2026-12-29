// A narrow railway: a smooth line through points, rails on sleepers, timber under them wherever the ground falls away, and how fast something rolls down it.
import { lerp, smooth } from '../../core/util.js';
import { sin, cos, hypot, atan2 } from '../../core/exact.js';
import { slab, beam } from './craft.js';
import { through } from './stones.js';
import * as pen from './pens.js';
const { max, min, round, ceil, sqrt, PI } = Math;

export class Track {
  // P: points [x, y, z], y the top of the rails
  constructor(P) {
    const n = P.length * 24, q = this.q = []; let s = 0; for (let i = 0; i <= n; i++) { const p = through(P, i / n), o = q[q.length - 1]; if (o) s += hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]); q.push([...p, s]); } this.len = s;
  }
  // place and direction s metres from the top: [x, y, z, yaw, pitch (up is negative), how it leans in a bend]
  at(s, o = []) {
    const { q } = this; let a = 0, b = q.length - 1; s = min(this.len, max(0, s)); while (b - a > 1) { const m = (a + b) >> 1; q[m][3] <= s ? a = m : b = m; }
    const p = q[a], r = q[b], t = (s - p[3]) / (r[3] - p[3] || 1), i = max(0, a - 1), j = min(q.length - 1, b + 1), d = [r[0] - p[0], r[1] - p[1], r[2] - p[2]], u = atan2(q[a][0] - q[i][0], q[a][2] - q[i][2]), w = atan2(q[j][0] - q[b][0], q[j][2] - q[b][2]);
    o[0] = lerp(p[0], r[0], t); o[1] = lerp(p[1], r[1], t); o[2] = lerp(p[2], r[2], t); o[3] = atan2(d[0], d[2]); o[4] = -atan2(d[1], hypot(d[0], d[2])); let k = i && j < q.length - 1 ? w - u : 0; k = atan2(sin(k), cos(k)); o[5] = max(-.12, min(.12, -k * .9)); return o;
  }
  // when it is where, if it starts with v0 and is let go: loss: how much the wheels eat, stop: metres of brake at the end
  roll({ v0 = 1.5, loss = .38, stop = 16, most = 16 } = {}) {
    const T = this.T = [0], ds = .5, y0 = this.at(0)[1], n = ceil(this.len / ds); let v = v0; for (let i = 1; i <= n; i++) { const s = i * ds, y = this.at(s)[1], free = sqrt(max(4, v0 * v0 + 2 * 9.81 * (y0 - y) * (1 - loss))), left = this.len - s; v = min(most, free, sqrt(1 + 2 * 5.5 * max(0, left) * smooth(0, stop, stop)) + .4); T.push(T[i - 1] + ds / v); } this.time = T[n]; this.ds = ds; return this;
  }
  // how far it has come after t seconds
  when(t) { const { T } = this; if (t >= this.time) return this.len; let a = 0, b = T.length - 1; while (b - a > 1) { const m = (a + b) >> 1; T[m] <= t ? a = m : b = m; } return (a + (t - T[a]) / (T[b] - T[a])) * this.ds; }
}

// the line itself, in metres from the middle of site s. g(x, z): the ground there. from, to: metres along it with no timber (on a quay, on a platform)
export function railway(s, T, g, { gauge = 1, step = 4.4, from = 0, to = T.len } = {}) {
  const { b, f, R } = s, h = gauge / 2, o = [], P = (q, x, y) => { const c = cos(q[3]), e = sin(q[3]), r = sin(q[5] ?? 0) * x; return [q[0] + c * x, q[1] + y - r, q[2] - e * x]; }, m = round(T.len / 1.15), Q = Array.from({ length: m + 1 }, (_, i) => T.at(T.len * i / m).slice());
  // rails: foot, web and head
  pen.iron(b, 0x5d4a3e, { rough: .5 }); const prof = [[-.055, -.12], [-.055, -.105], [-.012, -.095], [-.012, -.04], [-.032, -.03], [-.032, 0], [.032, 0], [.032, -.03], [.012, -.04], [.012, -.095], [.055, -.105], [.055, -.12]];
  for (const side of [-h, h]) for (let i = 0; i < m; i++) for (let k = 0; k < prof.length - 1; k++) { const [x0, y0] = prof[k], [x1, y1] = prof[k + 1]; if (k === 5) pen.steel(b, 0xb9bdbf, { rough: .25 }); b.quad(P(Q[i], side + x0, y0), P(Q[i], side + x1, y1), P(Q[i + 1], side + x1, y1), P(Q[i + 1], side + x0, y0)); if (k === 5) pen.iron(b, 0x5d4a3e, { rough: .5 }); }
  // sleepers, none quite straight
  const n = round(T.len / .74); for (let i = 0; i <= n; i++) { T.at(T.len * i / n, o); pen.oldwood(b, [0x8f8371, 0x9c8f7a, 0x857867][i % 3]); const a = P(o, -.92 + (R() - .5) * .08, -.19), c = P(o, .92 + (R() - .5) * .08, -.19); beam(b, a, c, .22, .14, 0); if (i % 2) continue; pen.iron(f, 0x4a3a30); for (const k of [-h, h]) for (const e of [-.085, .085]) { const p = P(o, k + e, -.115); f.box(p[0] - .02, p[1], p[2] - .02, p[0] + .02, p[1] + .03, p[2] + .02, 'b'); } }
  // two long beams, and a frame of posts every few metres where there is air below; low down a bed of gravel
  const N = round((to - from) / step); let was = null; for (let i = 0; i <= N; i++) { T.at(from + (to - from) * i / N, o); const q = o.slice(), y = g(q[0], q[2]), high = q[1] - .26 - y;
    if (was) { const [p, low] = was, one = low < .7 && high < .7, mid = T.at(from + (to - from) * (i - .5) / N).slice(); if (!one) { pen.timber(b, 0xa08a70); for (const k of [-.56, .56]) for (const [u, v] of [[p, mid], [mid, q]]) beam(b, P(u, k, -.42), P(v, k, -.42), .2, .32, .015); }
      else for (const [u, v] of [[p, mid], [mid, q]]) { b.scan('gravel', 0xb0a898, { wear: .5 }); const L = [[-1.7, -.75], [-1.05, -.2], [1.05, -.2], [1.7, -.75]]; for (let k = 0; k < 3; k++) b.quad(P(u, ...L[k]), P(u, ...L[k + 1]), P(v, ...L[k + 1]), P(v, ...L[k])); }
      s.ramp(p[0], p[2], q[0], q[2], 2.1, p[1] - .1, q[1] - .1, .5); }
    if (high > .7) { const a = PI / 2 - q[3] + PI / 2; b.at(q[0], 0, q[2], q[3]); f.at(q[0], 0, q[2], q[3]); void a; const top = q[1] - .58, w = .62 + min(1.5, high * .16); pen.timber(b, 0x8f7d66); slab(b, -1.05, top - .28, -.15, 1.05, top, .15, .018);
      for (const k of [-1, 1]) beam(b, [k * .62, top - .26, 0], [k * w, y - .7, 0], .24, .24, .018); pen.timber(b, 0x9a886f); if (high > 1.8) { const rows = max(1, round(high / 3.4)), dy = (top - .4 - y - .2) / rows; for (let r = 0; r < rows; r++) { const y0 = y + .3 + r * dy, y1 = y0 + dy, e = t => lerp(w, .62, (t - y + .7) / (top - y + .44)); beam(b, [-e(y0) - .1, y0, .15], [e(y1) + .1, y1 - .1, .15], .06, .18, .01); beam(b, [e(y0) + .1, y0, -.15], [-e(y1) - .1, y1 - .1, -.15], .06, .18, .01); if (r) beam(b, [-e(y0) - .15, y0, .17], [e(y0) + .15, y0, .17], .1, .2, .012); } }
      pen.dressed(b, 0xa9a294); for (const k of [-1, 1]) if (y > -2.4) slab(b, k * w - .32, y - .6, -.32, k * w + .32, y + .14, .32, .04, 'b'); pen.iron(f); for (const k of [-.62, .62]) { slab(f, k - .05, top - .24, .15, k + .05, top - .04, .165, .004); } b.t = f.t = null; }
    was = [q, high]; }
}
