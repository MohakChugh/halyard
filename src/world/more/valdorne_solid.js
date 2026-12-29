// Solid pieces for shapes that nobody drew with a ruler: caves, rocks, ice. A shape is a function of a place that is below nought inside.
import { hypot } from '../../core/exact.js';
// The outlines of f(x, z) < 0 in a square, as closed rows of points with the inside on their left. step: how closely it looks
export function outline(f, x0, z0, x1, z1, step) {
  const n = Math.ceil((x1 - x0) / step), m = Math.ceil((z1 - z0) / step), v = new Float32Array((n + 1) * (m + 1)); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) v[j * (n + 1) + i] = i && j && i < n && j < m ? f(x0 + i * step, z0 + j * step) : 1;
  const at = (i, j) => v[j * (n + 1) + i], next = new Map(), P = new Map();
  // a point on the edge from corner a to corner b, known by a number of its own
  const on = (i, j, k, l) => { const a = at(i, j), b = at(k, l), t = a / (a - b), key = (Math.min(j, l) * (n + 1) + Math.min(i, k)) * 2 + (i === k ? 1 : 0); if (!P.has(key)) P.set(key, [x0 + (i + (k - i) * t) * step, z0 + (j + (l - j) * t) * step]); return key; };
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], w = c.map(q => at(...q) < 0); if (w.every(q => q === w[0])) continue; const into = [], out = [];
    for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4]; if (w[k] !== w[(k + 1) % 4]) (w[k] ? out : into).push(on(...a, ...b)); }
    // walking so that the inside stays on the left: from where one leaves it to where one comes back
    if (out.length === 2 && w[0]) into.reverse(); out.forEach((k, q) => next.set(k, into[q]));
  }
  const l = []; while (next.size) { const [k] = next.keys(), row = []; let q = k; while (next.has(q)) { row.push(P.get(q)); const t = next.get(q); next.delete(q); q = t; } if (row.length > 3) l.push(row); } return l;
}
// leaves out what lies less than e beside a straight line; ring: a closed row
export function thin(row, e, ring = true) {
  const go = (l) => { if (l.length < 3) return l; const a = l[0], b = l[l.length - 1], dx = b[0] - a[0], dz = b[1] - a[1], L = hypot(dx, dz) || 1; let m = 0, k = 0; for (let i = 1; i < l.length - 1; i++) { const d = L < 1e-6 ? hypot(l[i][0] - a[0], l[i][1] - a[1]) : Math.abs((l[i][0] - a[0]) * dz - (l[i][1] - a[1]) * dx) / L; if (d > m) { m = d; k = i; } } return m < e ? [a, b] : [...go(l.slice(0, k + 1)).slice(0, -1), ...go(l.slice(k))]; };
  if (!ring) return go(row); const h = row.length >> 1; return [...go(row.slice(0, h + 1)).slice(0, -1), ...go([...row.slice(h), row[0]]).slice(0, -1)];
}
// walls t thick along such a row. out: 1 on the side away from the inside, -1 within. y0, y1: from where to where, asked in the middle of each piece
export function wall(s, row, t, y0, y1, { out = 1, ring = true, o } = {}) {
  for (let i = 0; i < row.length - (ring ? 0 : 1); i++) {
    const p = row[i], q = row[(i + 1) % row.length], dx = q[0] - p[0], dz = q[1] - p[1], L = hypot(dx, dz); if (L < .05) continue; const ux = dx / L, uz = dz / L, nx = -uz * t * out, nz = ux * t * out, e = Math.min(.12, L * .2), x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2, a = y0(x, z), b = y1(x, z); if (!(b - a > .1)) continue;
    s.solid([[p[0] - ux * e, p[1] - uz * e], [q[0] + ux * e, q[1] + uz * e], [q[0] + ux * e + nx, q[1] + uz * e + nz], [p[0] - ux * e + nx, p[1] - uz * e + nz]], a, b, o);
  }
}
// A lid of square pieces over a shape one can walk on: top(x, z) its height (NaN: nothing there), low(x, z) its underside. Every piece leans the way the surface does
export function lid(s, x0, z0, x1, z1, step, top, low, most = 1.6) {
  for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) {
    const h = step / 2, c = [[x, z], [x + step, z], [x + step, z + step], [x, z + step]], t = c.map(q => top(...q)), m = top(x + h, z + h); if (m !== m) continue; const k = t.map(v => v === v ? v : m), gx = (k[1] + k[2] - k[0] - k[3]) / 2 / step, gz = (k[2] + k[3] - k[0] - k[1]) / 2 / step, g = hypot(gx, gz), a = low(x + h, z + h), y = (k[0] + k[1] + k[2] + k[3] + m * 2) / 6;
    const e = g > most ? Math.min(...k) : y; if (!(e - a > .1)) continue;
    if (g < .04 || g > most) { s.solid(c, a, e); continue; }
    s.lean(c, a, x + h, z + h, y, gx, gz);
  }
}
