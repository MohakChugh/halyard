// The small city under hands and feet: it is as solid as the city it is a picture of. No block is laid down twice: every question is asked once more in the measure of the large city, about the same houses.
import { clamp } from '../../core/util.js';
const { min, max, abs } = Math, NONE = [];

// col: the city's collider. o: where the large city's 0, 0, 0 lies, k: metres of ours for one of its, box: [x0, z0, x1, z1] in our world, over(x, z, r): is that within r metres of the water it stands in, top: the highest roof
export function solid(col, { o: [ox, oy, oz], k, box: [x0, z0, x1, z1], over, top }) {
  const big = { floor: col.floor.bind(col), ray: col.ray.bind(col), push: col.push.bind(col), clear: col.clear.bind(col), water: col.water.bind(col) }, a = {}, h = {}, SLIM = .27;
  let deep = 0;
  // the small city has a small city of its own, and so on for ever: two are enough for a foot
  col.floor = (x, z, y, out = {}) => {
    big.floor(x, z, y, out); if (deep > 1 || !over(x, z)) return out;
    const dyn = col.dyn, was = deep; col.dyn = NONE; deep++; const q = col.floor((x - ox) / k, (z - oz) / k, (y - oy) / k, was ? {} : a).y; deep = was; col.dyn = dyn;
    const v = oy + q * k; if (q > -2.4 && v > out.y && v <= y) { out.y = v; out.p = -1; } return out;
  };
  col.ray = (x, y, z, dx, dy, dz, most, out = {}) => {
    const g = big.ray(x, y, z, dx, dy, dz, most, out); let s = 0, e = g ? g.t : most;
    const cut = (p, d, lo, hi) => { if (abs(d) < 1e-9) { if (p < lo || p > hi) e = -1; return; } const u = (lo - p) / d, v = (hi - p) / d; s = max(s, min(u, v)); e = min(e, max(u, v)); };
    cut(x, dx, x0, x1); if (s >= e) return g; cut(z, dz, z0, z1); if (s >= e) return g; cut(y, dy, oy - .1, top); if (s >= e) return g;
    const X = (x + dx * s - ox) / k, Y = (y + dy * s - oy) / k, Z = (z + dz * s - oz) / k, q = big.ray(X, Y, Z, dx, dy, dz, (e - s) / k, h);
    if (!q || q.p < 0 && Y + dy * q.t < -2.4) return g; /* the bottom of the large sea is not the bottom of the pond */
    out.t = s + q.t * k; out.nx = q.nx; out.ny = q.ny; out.nz = q.nz; out.p = -1; return out;
  };
  // houses are pushed against with narrow shoulders, or nobody would get through the side streets
  col.push = (p, r, step, out) => {
    big.push(p, r, step, out); if (!over(p.x, p.z, 1) || p.y - r > top) return out;
    const R = min(r, SLIM) / k, walks = step - p.y + .9 > .25;
    for (let n = 0; n < 4; n++) {
      let any = false; const X = () => (p.x - ox) / k, Z = () => (p.z - oz) / k;
      col.near(X(), Z(), R, i => {
        const d = col.dist(i, X(), Z()), e = col.k; if (d >= R) return;
        const hi = oy + min(col.sl?.[i] ? col.top(i, X(), Z()) : 1e9, col.Y[i * 3 + 1]) * k, lo = oy + col.Y[i * 3] * k; if (hi <= step || p.y + r <= lo || !walks && p.y - r >= hi) return;
        const side = (R - d) * k, up = hi + r - p.y; any = true;
        if (d < 0 && !walks && up < side && up < 1.2) { p.y += up; out.top = true; return; }
        const nx = col.ed[e * 3], nz = col.ed[e * 3 + 1]; p.x += nx * side; p.z += nz * side; if (side > out.pen) { out.pen = side; out.nx = nx; out.nz = nz; out.p = -1; out.hit = true; out.y1 = hi; }
      });
      if (!any) break;
    }
    return out;
  };
  col.clear = (x, y, z, r = .4) => {
    if (!big.clear(x, y, z, r)) return false; if (!over(x, z)) return true; let ok = true; const X = (x - ox) / k, Z = (z - oz) / k, q = min(r, SLIM) / k;
    col.near(X, Z, q, i => { if (oy + col.Y[i * 3] * k < y + 1.7 && oy + col.Y[i * 3 + 2] * k > y + .4 && col.dist(i, X, Z) < q) ok = false; }); return ok;
  };
  // one wades through the small sea
  col.water = (x, z) => { if (!over(x, z)) return big.water(x, z); const w = big.water((x - ox) / k, (z - oz) / k); return w > -90 ? oy + w * k : w; };
  // the camera does not mind small houses: it looks over them (Over)
  return { over, eye: { ray: big.ray, floor: big.floor, rayDyn: col.rayDyn.bind(col), deep: col.deep.bind(col), water: big.water, clear: big.clear } };
}

// between houses as high as oneself the camera looks down more steeply, just so far that no roof is in the way
export class Over {
  constructor(G, over) { this.G = G; this.over = over; this.t = 0; this.h = {}; this.on = false; }
  update(dt) {
    const { G } = this, { cam, S, col } = G, p = S.p, here = this.over(p.x, p.z) && p.y < 24 && !S.cam && !G.doings?.cur;
    if (!here && !this.on) return; this.on = here || this.t < -.004; let want = 0;
    if (here) { const L = cam.dist + .4, y = p.y + .55; for (let i = 0; i < 12; i++, want -= .1) { const a = clamp(cam.pitch + want, -1.42, 1.2), c = Math.cos(a), q = col.ray(p.x, y, p.z, -Math.sin(cam.yaw) * c, -Math.sin(a), -Math.cos(cam.yaw) * c, L, this.h); if (!q || a <= -1.42) break; } }
    this.t += (want - this.t) * (1 - Math.exp(-(want < this.t ? 7 : 1.6) * dt)); cam.tilt = this.on ? this.t : 0;
  }
}
