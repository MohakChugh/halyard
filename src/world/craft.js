// Two shapes for whoever builds bodies: a skin drawn from cross-sections. The vehicles themselves are in craft/.
import { loft } from './landmarks.js';
const { cos, sin, sign, abs, min, max } = Math, T = 6.28318;
// a body drawn from cross-sections along z: [z, half width, half height, middle, squareness]; the ends close by themselves when they shrink to a point
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const at = (S, v) => { const m = S.length - 1, i = min(m - 1, Math.floor(v * m)), t = v * m - i, g = k => S[max(0, min(m, k))]; return [0, 1, 2, 3, 4].map(k => { const y = cr(g(i - 1)[k] ?? 2, g(i)[k] ?? 2, g(i + 1)[k] ?? 2, g(i + 2)[k] ?? 2, t); return k === 1 || k === 2 ? max(.001, y) : y; }); };
const pw = (c, n) => sign(c) * abs(c) ** (2 / n);
export const body = (b, S, nu = 28, nv = 40, a0 = 0, a1 = 1, v0 = 0, v1 = 1, out = 0) => loft(b, nu, nv, (u, v) => { const [z, w, h, y, n] = at(S, v0 + (v1 - v0) * v), a = (a0 + (a1 - a0) * u) * T; return [pw(cos(a), n) * (w + out), y - pw(sin(a), n) * (h + out), z]; });
