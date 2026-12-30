// The two carpets: one waits at the House of Winds, the other at the Upside-Down Palace. Each knows one way, takes whoever sits down on it along, and flies home by itself afterwards
import { on } from './ravipura_spots.js';
import { sin, cos, hypot, atan2 } from '../../core/exact.js';
const { PI, min, max, abs, floor, round, ceil, sqrt } = Math, clamp = (v, a) => max(-a, min(a, v)), turned = (a, b) => ((b - a) % (2 * PI) + 3 * PI) % (2 * PI) - PI;
// where they wait, and where the other one comes down beside them; w: at the House of Winds, p: at the palace
const spot = (...p) => on(...p).slice(0, 3), W0 = spot('winds', -14.71, .3, 14.71), W1 = spot('winds', -14.5, .3, 10.61), P0 = spot('well', -5, .3, 41), P1 = spot('well', -8.6, .3, 41);
export const DOWN = [W0, [743, 632.6, -6851], [700, 622, -6805], [660, 590, -6700], [640, 540, -6600], [700, 480, -6460], [760, 430, -6330], [720, 368, -6160], [640, 305, -6020], [480, 272, -5900], [300, 240, -5820], [100, 202, -5765], [-80, 192, -5720], [-260, 172, -5640], [-430, 150, -5560], [-600, 138, -5450], [-760, 124, -5330], [-900, 110, -5190], [-1000, 98, -5104], [-1064, 87, -5046], [-1082, 78, -5000], [-1064, 72, -4964], [-1036, 68, -4960], [P1[0], 64.5, -4992], [P1[0], 61.9, -5024], P1];
export const UP = [P0, [P0[0], 62.2, -5064], [P0[0], 67, -5088], [-1006, 78, -5130], [-975, 92, -5185], [-890, 112, -5262], [-760, 130, -5350], [-600, 148, -5420], [-430, 174, -5480], [-250, 187, -5510], [-60, 188, -5530], [130, 206, -5560], [330, 241, -5590], [550, 258, -5650], [760, 276, -5740], [920, 340, -5870], [1060, 390, -6030], [1130, 425, -6200], [1145, 478, -6400], [1120, 562, -6560], [1060, 640, -6720], [985, 654, -6770], [900, 656, -6792], [830, 653, -6788], [760, 648, -6768], [702, 643.5, -6752], [664, 640, -6756], [650, 637.8, -6768], [664, 635.8, -6776], [702, 633.7, -6814], W1];
export const OFF = { carpetdown: [P1[0] + 1.7, P1[1] - .3, P1[2] - 1.2], carpetup: spot('winds', -13.2, .06, 12.2) }; // where one gets off

const FAST = 54, PUSH = 5, BRAKE = 4, SIDE = 7; // metres a second on the long stretches, how hard it speeds up, slows down and leans into a bend
// a smooth line through the points P, cut into pieces of about 3 m: where each begins, how fast the carpet is there and when it gets there
export function course(P) {
  const E = (a, b) => a.map((v, i) => 2 * v - b[i]), Q = [E(P[0], P[1]), ...P, E(P.at(-1), P.at(-2))], D = [], far = (p, q) => hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), mix = (p, q, s, e, t) => p.map((v, k) => ((e - t) * v + (t - s) * q[k]) / (e - s));
  for (let i = 1; i + 2 < Q.length; i++) { const [a, b, c, d] = Q.slice(i - 1, i + 3), t1 = sqrt(far(a, b)), t2 = t1 + sqrt(far(b, c)), t3 = t2 + sqrt(far(c, d)), n = ceil(far(b, c)); for (let k = 0; k < n; k++) { const t = t1 + (t2 - t1) * k / n, B = mix(b, c, t1, t2, t); D.push(mix(mix(mix(a, b, 0, t1, t), B, 0, t2, t), mix(B, mix(c, d, t2, t3, t), t1, t3, t), t1, t2, t)); } }
  D.push(P.at(-1)); let L = 0; for (let i = 1; i < D.length; i++) L += far(D[i - 1], D[i]); const n = round(L / 3) + 1, ds = L / (n - 1), X = new Float64Array(n * 3), V = new Float64Array(n).fill(FAST), T = new Float64Array(n);
  for (let i = 0, k = 0, l = 0; k < n; k++) { while (i < D.length - 2 && l + far(D[i], D[i + 1]) < k * ds) l += far(D[i], D[++i]); const f = min(1, (k * ds - l) / far(D[i], D[i + 1])); for (let m = 0; m < 3; m++) X[k * 3 + m] = D[i][m] + (D[i + 1][m] - D[i][m]) * f; }
  const C = { n, ds, L, X, V, T }; for (let k = 0; k < n; k++) V[k] = min(FAST, sqrt(SIDE / max(1e-4, abs(bend(C, k * ds)))), .7 + .6 * k * ds, .7 + .6 * (L - k * ds)); for (let k = 1; k < n; k++) V[k] = min(V[k], sqrt(V[k - 1] ** 2 + 2 * PUSH * ds)); for (let k = n - 2; k >= 0; k--) V[k] = min(V[k], sqrt(V[k + 1] ** 2 + 2 * BRAKE * ds));
  for (let k = 1; k < n; k++) T[k] = T[k - 1] + 2 * ds / (V[k - 1] + V[k]); return C;
}
// one of the three numbers of the point s metres along it; its direction there; how much it bends (radians a metre, to the left)
const see = (C, s, m) => { const f = max(0, min(C.n - 1.0001, s / C.ds)), i = floor(f), u = f - i, g = j => C.X[max(0, min(C.n - 1, j)) * 3 + m], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return b + .5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))); };
const goes = (C, s) => { const a = max(0, s - 4), b = min(C.L, s + 4); return atan2(see(C, b, 0) - see(C, a, 0), see(C, b, 2) - see(C, a, 2)); }, bend = (C, s) => turned(goes(C, max(0, s - 9)), goes(C, min(C.L, s + 9))) / 18;

// one carpet with its way. at: how far along it is; mode: 0 at home, 1 somebody sits on it, 2 waits a little at the other end, 3 flies home
class Carpet {
  constructor(id, P) { this.id = id; this.C = course(P); this.at = this.v = this.mode = this.wait = this.turn = this.i = 0; this.q = [0, 0, 0, 0]; this.q0 = [0, 0, 0, 0]; this.pitch = this.roll = 0; this.out = [0, 0, 0, 0, 0, 0]; }
  // t seconds after somebody has sat down: feet, direction, nose, lean. null: it is there
  path(t, G) {
    const { C } = this, { T, V, ds, n } = C; this.mode = 1; if (t >= T[n - 1] + .5) { this.at = C.L; const c = G.doings?.cur; if (c) c.spot = OFF[this.id]; return null; } if (T[this.i] > t) this.i = 0; while (this.i < n - 2 && T[this.i + 1] <= t) this.i++;
    const i = this.i, d = min(t, T[n - 1]) - T[i], a = (V[i + 1] ** 2 - V[i] ** 2) / 2 / ds; this.at = min(C.L, i * ds + V[i] * d + a * d * d / 2); this.v = V[i] + a * d; return this.pose(t);
  }
  // how it lies in the air. A little of it is the air itself
  pose(t) {
    const { C, at, out } = this, k = this.turn * this.turn * (3 - 2 * this.turn), back = this.turn > .5 ? -1 : 1, still = 1 - min(1, this.v / 12); out[0] = see(C, at, 0); out[1] = see(C, at, 1) + .05 * sin(t * 1.5 + this.C.L) * (.4 + .6 * still); out[2] = see(C, at, 2); out[3] = goes(C, at) + PI * k;
    out[4] = -clamp((see(C, min(C.L, at + 5), 1) - see(C, max(0, at - 5), 1)) / 10, .45) * .7 * back * (1 - still) + .018 * sin(t * 1.1); out[5] = -clamp(bend(C, at) * this.v * this.v / 9.81, .62) * back + .022 * sin(t * .83 + 1); return out;
  }
  update(dt, t, eye) {
    const { C, mode } = this, q = this.q; if (mode === 2 && (this.wait -= dt) < 0) { this.mode = 3; this.v = 0; } if (mode !== 1) {
      if (mode === 3) { this.v = min(this.v + 4 * dt, C.V[min(C.n - 1, floor(this.at / C.ds))]); this.at = max(0, this.at - max(.5, this.v) * dt); if (this.at === 0 || hypot(eye.x - q[0], eye.z - q[2]) > 320) { if (this.at) this.turn = 0; this.at = this.v = this.mode = 0; } }
      this.turn = clamp(this.turn + (this.mode === 3 ? .4 : -.4) * dt, 1); if (this.turn < 0) this.turn = 0; this.pose(t);
    } const o = this.out, p = this.q0; for (let i = 0; i < 4; i++) { p[i] = q[i]; q[i] = o[i]; } if (abs(p[0] - q[0]) + abs(p[2] - q[2]) > 9) for (let i = 0; i < 4; i++) p[i] = q[i];
  }
}
// the live part: both of them. Whoever leaps off lets it fly home at once
export function flight(G) {
  const L = [new Carpet('carpetdown', DOWN), new Carpet('carpetup', UP)], by = id => L.find(c => c.id === id), eye = G.P.camera.position; let t = 0, d = null;
  return { paths: { carpetdown: s => by('carpetdown').path(s, G), carpetup: s => by('carpetup').path(s, G) },
    on(id, n) { const c = by(id); if (!c) return; if (n) { c.turn = c.i = 0; G.audio?.play('whoosh', { v: .5, r: .7 }); } else { c.mode = c.at > c.C.L - 1 ? 2 : 3; c.wait = 7; c.v = 0; } },
    update(dt) { t += dt; let any = 0; for (const c of L) { c.update(dt, t, eye); const e = hypot(eye.x - c.q[0], eye.y - c.q[1], eye.z - c.q[2]); if (e > 1500) continue; any = 1; d ??= G.props.dynamic('rvFlyer', 'rvFlyerFar', 2); d.push(c.q, c.q0, 0xffffff, .5, e > 70, 1, c.out[4], c.out[5]); } if (any || d) d?.flush(); } };
}
