// The same thing with a fifth of its triangles, for whoever stands twenty metres away: corners that lie within q metres of each other move together, and what has no size left falls away.
// Colours, pictures and normals stay as they were, so nobody sees when one takes the place of the other. While the thing is drawn for this, b.coarse is 1: what is too small anyway (single leaves) can stay away.
import { PB } from '../prefabs.js';
const { floor, max, min } = Math;
export const coarse = (fn, q = .05) => b => {
  const a = new PB(); a.coarse = 1; fn(a); const { P, N, I } = a, n = P.length / 3, cells = new Map(), of = new Int32Array(n), M = [], whole = i => a.whole?.some(w => i >= w[0] && i < w[1]);
  for (let i = 0; i < n; i++) {
    const k = (floor(P[i * 3] / q) + 512) * 1048576 + (floor(P[i * 3 + 1] / q) + 512) * 1024 + floor(P[i * 3 + 2] / q) + 512; let c = whole(i) ? undefined : cells.get(k);
    if (c === undefined) { c = M.length / 4; if (!whole(i)) cells.set(k, c); M.push(0, 0, 0, 0); } of[i] = c; for (let j = 0; j < 3; j++) M[c * 4 + j] += P[i * 3 + j]; M[c * 4 + 3]++;
  }
  // a triangle needs three different corners, and of two on the same corners (both sides of a thin board) one is enough
  const seen = new Set(), at = new Int32Array(n).fill(-1);
  for (let t = 0; t < I.length; t += 3) {
    const c = [of[I[t]], of[I[t + 1]], of[I[t + 2]]].sort((x, y) => x - y); if (c[0] === c[1] || c[1] === c[2]) continue;
    const k = (c[0] * 131072 + c[1]) * 131072 + c[2]; /* no thing has more than 131072 corners */ if (seen.has(k)) continue; seen.add(k);
    for (let j = 0; j < 3; j++) {
      const i = I[t + j]; if (at[i] < 0) {
        const m = of[i] * 4, l = [0, 1, 2].map(e => M[m + e] / M[m + 3]), nn = [0, 1, 2].map(e => N[i * 4 + e] / 127), d = nn.reduce((s, v, e) => s + v * (P[i * 3 + e] - l[e]), 0), o = max(-.006, min(.006, d * .4));
        // a label stays a little before the board it is glued to
        at[i] = b.n++; b.P.push(...l.map((v, e) => v + nn[e] * o)); for (const A of ['N', 'C', 'K', 'E']) b[A].push(...a[A].slice(i * 4, i * 4 + 4)); b.U.push(a.U[i * 2], a.U[i * 2 + 1]);
      }
      b.I.push(at[i]);
    }
  }
  b.scans ||= a.scans; return b;
};
