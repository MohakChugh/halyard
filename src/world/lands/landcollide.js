// The collision world of a land: the prisms of its towns standing in measured country. Streets are flat at 0, everything outside follows the ground.
import * as G from '../poly.js'; import { Collider } from '../collide.js'; import { SPAN } from './geo.js'; import { KERB, STEPS } from './landground.js'; import { clamp, smooth } from '../../core/util.js';
export class LandCollider extends Collider {
  constructor(prisms, ground, plan, land) { super(prisms, ground.slab, -SPAN / 2, -SPAN / 2, SPAN, SPAN); this.land = land; this.plan = plan; this.ghats = ground.ghats; this.flora = null; this.ways = null; }
  slabs(l) { return l.map(p => ({ poly: p, y0: p.y0 ?? -2, y1: p.y1 ?? KERB, roof: p.y1 ?? KERB, b: -3, bb: G.bbox(p) })); }
  // flat town ground here? The raster of distances answers for nearly every place
  town(x, z) { const c = this.land.clear(x, z); return c < 7.5 && (c < -7.5 && !this.plan.canals.length || this.plan.onLand(x, z)); }
  base(x, z) { return this.town(x, z) ? 0 : Math.max(this.land.h(x, z), this.steps(x, z)); }
  // the old town's stairs down into the river
  steps(x, z) { for (const e of this.ghats) { const d = (x - e.a[0]) * e.nx + (z - e.a[1]) * e.nz; if (d < 0 || d > STEPS.n * STEPS.d) continue; const s = (x - e.a[0]) * e.tx + (z - e.a[1]) * e.tz; if (s > -4 && s < e.l + 4) return KERB - Math.floor(d / STEPS.d) * STEPS.h - .02; } return -99; }
  water(x, z) { return this.town(x, z) ? -99 : this.land.water(x, z); }
  // roads, tracks and bridge decks lie on top of the ground; the floor of a tunnel lies below it
  floor(x, z, y, out = {}) { super.floor(x, z, y, out); const w = this.ways.at(x, z, y); if (w && (w.y > out.y || w.k === 2 && out.p === -1 && y < this.land.h(x, z) - 1)) { out.y = w.y; out.p = -1; } return out; }
  deep(p, feet) { if (feet > 900) return null; const w = this.water(p.x, p.z); return w > -90 && feet < w - 1.25 ? w : null; }
  under(ox, oy, oz, dx, dy, dz, max, open, out) { const L = this.land; if (this.ways.bore(ox, oy, oz)) return null; let t = null, s = dy < 0 ? -oy / dy : -1; if (s <= 0 || s >= max || !this.town(ox + dx * s, oz + dz * s)) s = max; if (L.clear(ox, oz) > -7.5 || L.clear(ox + dx * s, oz + dz * s) > -7.5) t = L.ray(ox, oy, oz, dx, dy, dz, s); out.p = -1; if (t !== null) { L.h(ox + dx * t, oz + dz * t, true); const n = 1 / Math.hypot(L.gx, 1, L.gz); out.t = t; out.nx = -L.gx * n; out.ny = n; out.nz = -L.gz * n; return out; } if (s === max) return null; out.t = s; out.nx = 0; out.ny = 1; out.nz = 0; return out; }
  // a body in the air glances off a hillside instead of flying into it; the slope is kept for whoever flies over it
  meet(S) { const p = S.p, v = S.v, L = this.land; if (this.town(p.x, p.z)) return; const w = this.ways.bore(p.x, S.feet, p.z); if (w) { const m = w.l.h + .2, d = Math.abs(w.side) - m; if (d > 0) { const k = Math.sign(w.side) * d; p.x -= w.nx * k; p.z -= w.nz * k; } if (p.y > w.y + 5.6) { p.y = w.y + 5.6; v.y = Math.min(v.y, 0); } return; } const g = L.h(p.x, p.z, true), d = g - S.feet; if (d <= 0) return; const n = 1 / Math.hypot(L.gx, 1, L.gz), nx = -L.gx * n, nz = -L.gz * n, u = Math.min(d * n, 3), k = v.x * nx + v.y * n + v.z * nz; p.x += nx * u; p.y += n * u; p.z += nz * u; if (d > 3) p.y = g + S.p.y - S.feet; if (k < 0) { v.x -= nx * k; v.y -= n * k; v.z -= nz * k; } }
  // on foot: the steeper the slower, and what is too steep to stand on slides away under the feet
  grip(S, dt) { const p = S.p, v = S.v, L = this.land; if (S.groundP !== -1 || this.town(p.x, p.z) || this.ways.at(p.x, p.z, S.feet + .5)?.y > S.feet - .6) return; L.h(p.x, p.z, true); const m = Math.hypot(L.gx, L.gz); if (m < .5) return; const ux = L.gx / m, uz = L.gz / m, up = v.x * ux + v.z * uz, top = m > 1.45 ? -(m - 1.45) * 14 : 15 * (1 - smooth(.5, 1.45, m)); if (up > top) { const k = Math.min(up - top, m > 1.45 && up <= 0 ? 24 * dt : 1e9); v.x -= ux * k; v.z -= uz * k; } }
}
void clamp;
