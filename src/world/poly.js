import { sin, cos, hypot } from '../core/exact.js';
// Convex polygon toolkit on the ground plane. A polygon is [[x, z, flag], ...]; `flag` belongs to the edge starting at that vertex.
export const area = p => { let a = 0; for (let i = 0, n = p.length; i < n; i++) { const b = p[(i + 1) % n]; a += p[i][0] * b[1] - b[0] * p[i][1]; } return a / 2; };
export const ccw = p => { if (area(p) >= 0) return p; const n = p.length; return p.map((_, i) => { const v = p[n - 1 - i], e = p[(2 * n - 2 - i) % n]; return [v[0], v[1], e[2]]; }); };
export const rect = (x0, z0, x1, z1, f = 1) => [[x0, z0, f], [x1, z0, f], [x1, z1, f], [x0, z1, f]];
export const centroid = p => { let x = 0, z = 0; for (const v of p) { x += v[0]; z += v[1]; } return [x / p.length, z / p.length]; };
export function clip(p, nx, nz, d, flag = 0) { // keep n.p <= d
  const o = [], n = p.length; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], da = nx * a[0] + nz * a[1] - d, db = nx * b[0] + nz * b[1] - d; if (da <= 0) o.push(a); if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, da <= 0 ? flag : a[2]]); } }
  const r = []; for (const v of o) { const q = r[r.length - 1]; if (!q || hypot(v[0] - q[0], v[1] - q[1]) > .05) r.push(v); else q[2] = v[2]; } if (r.length > 2 && hypot(r[0][0] - r[r.length - 1][0], r[0][1] - r[r.length - 1][1]) < .05) r.pop(); return r.length > 2 ? r : null; }
export const edge = (p, i) => { const a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1e-6; return { a, b, l, tx: dx / l, tz: dz / l, nx: dz / l, nz: -dx / l, f: a[2] }; }; // outward normal for ccw
export function inset(p, s) { let r = p; for (let i = 0; i < p.length && r; i++) { const e = edge(p, i), k = typeof s === 'function' ? s(e, i) : s; if (k > 0) r = clip(r, e.nx, e.nz, e.nx * e.a[0] + e.nz * e.a[1] - k, e.f); } return r && area(r) > 4 ? r : null; }
export function span(p, ux, uz) { let lo = 1e9, hi = -1e9; for (const v of p) { const d = v[0] * ux + v[1] * uz; if (d < lo) lo = d; if (d > hi) hi = d; } return [lo, hi]; }
export const inside = (p, x, z, m = 0) => { for (let i = 0; i < p.length; i++) { const e = edge(p, i); if ((x - e.a[0]) * e.nx + (z - e.a[1]) * e.nz > m) return false; } return true; };
export const bbox = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const v of p) { a = Math.min(a, v[0]); b = Math.min(b, v[1]); c = Math.max(c, v[0]); d = Math.max(d, v[1]); } return [a, b, c, d]; };
export const ngon = (x, z, r, n, rot = 0, sx = 1, sz = 1) => ccw(Array.from({ length: n }, (_, i) => { const a = rot + i / n * Math.PI * 2; return [x + cos(a) * r * sx, z + sin(a) * r * sz, 1]; }));
export const rrect = (x, z, w, d, rot = 0, cham = 0) => { const c = cos(rot), s = sin(rot), h = w / 2, k = d / 2; const v = cham > 0 ? [[-h + cham, -k], [h - cham, -k], [h, -k + cham], [h, k - cham], [h - cham, k], [-h + cham, k], [-h, k - cham], [-h, -k + cham]] : [[-h, -k], [h, -k], [h, k], [-h, k]]; return ccw(v.map(([a, b]) => [x + a * c - b * s, z + a * s + b * c, 1])); };
