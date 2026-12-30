// The islands of isles.js for the eye and for the feet: their ground as triangles, a picture of the shallows round them for the water, and a collision world that knows their hills.
import * as THREE from 'three';
import { GB, GK } from './ground.js';
import { Collider } from './collide.js';
import { ISLES, SEA, WATERS, isleAt, cellarAt } from './isles.js';
import { clamp, smooth } from '../core/util.js';
const { min, max, abs, ceil } = Math, val = value => ({ value });

// every island is a mesh of its own, so that those behind the camera cost nothing, and there is a second one with far fewer triangles for when it is far away. Returns the geometries of the fine ones: the lawn grows out of them. ground.nets: what isleLook() switches
export function isleGround(P, ground) {
  const geos = []; ground.nets = [];
  for (const I of ISLES) {
    const g = new GB(), { H, W, nx, nz, c } = I, id = new Int32Array(nx * nz).fill(-1);
    const V = k => { if (id[k] >= 0) return id[k]; const i = k % nx, j = (k - i) / nx, a = i > 0 ? k - 1 : k, b = i < nx - 1 ? k + 1 : k, p = j > 0 ? k - nx : k, q = j < nz - 1 ? k + nx : k, dx = (H[b] - H[a]) / 2, dz = (H[q] - H[p]) / 2, l = Math.sqrt(dx * dx + c * c + dz * dz);
      return id[k] = g.v(I.x0 + i * c, H[k], I.z0 + j * c, -dx / l, c / l, -dz / l, W[k * 2], W[k * 2 + 1], I.rock, W[k * 2] > .3 ? 1 : 0, GK.isle, I.way); };
    const net = (n, i0 = 0, j0 = 0, i1 = nx - 1, j1 = nz - 1) => { for (let j = j0; j < j1; j += n) for (let i = i0; i < i1; i += n) { const e = min(i + n, nx - 1), f = min(j + n, nz - 1), k = [j * nx + i, f * nx + i, f * nx + e, j * nx + e]; if (max(...k.map(q => H[q])) > SEA - .9) g.quad(...k.map(V)); } };
    // seen from afar: along the water every point stays, or the shore would look like the teeth of a saw; elsewhere one point in sixteen is enough. Where the two meet, the large piece is a fan that touches every point of its neighbour
    const far4 = () => { const N = 4, bx = ceil((nx - 1) / N), bz = ceil((nz - 1) / N), kind = new Uint8Array(bx * bz), of = (a, b) => a < 0 || b < 0 || a >= bx || b >= bz ? 0 : kind[b * bx + a];
      for (let b = 0; b < bz; b++) for (let a = 0; a < bx; a++) { let lo = 99, hi = -99; for (let j = b * N; j <= b * N + N && j < nz; j++) for (let i = a * N; i <= a * N + N && i < nx; i++) { const h = H[j * nx + i]; lo = min(lo, h); hi = max(hi, h); } kind[b * bx + a] = hi <= SEA - .9 ? 0 : lo < SEA + .5 || a === bx - 1 || b === bz - 1 ? 2 : 1; }
      for (let b = 0; b < bz; b++) for (let a = 0; a < bx; a++) { const k = of(a, b), i = a * N, j = b * N, e = i + N, f = j + N; if (!k) continue;
        if (k === 2) { net(1, i, j, min(e, nx - 1), min(f, nz - 1)); continue; }
        const L = [], side = (fine, x0, z0, dx, dz) => { for (let q = 0; q < N; q += fine ? 1 : N) L.push((z0 + dz * q) * nx + x0 + dx * q); }; side(of(a - 1, b) === 2, i, j, 0, 1); side(of(a, b + 1) === 2, i, f, 1, 0); side(of(a + 1, b) === 2, e, f, 0, -1); side(of(a, b - 1) === 2, e, j, -1, 0);
        if (L.length === 4) g.quad(...L.map(V)); else { const m = V((j + 2) * nx + i + 2), v = L.map(V); v.forEach((p, q) => g.i.push(m, p, v[(q + 1) % v.length])); } } };
    net(1); const fine = g.i.length; far4(); const all = g.i, geo = (g.i = all.slice(0, fine), g.geo()), far = new THREE.BufferGeometry(); for (const k in geo.attributes) far.setAttribute(k, geo.attributes[k]); far.setIndex(all.slice(fine)); geo.computeBoundingSphere(); far.boundingSphere = geo.boundingSphere; geos.push(geo);
    const mesh = (s, m, q) => { const o = new THREE.Mesh(q, m); o.renderOrder = 5; s.add(o); return o; }, { main, env, shadow } = ground.mat; mesh(P.env, env, far); ground.nets.push({ I, r: geo.boundingSphere.radius, near: [mesh(P.scene, main, geo), mesh(P.shadow, shadow, geo)], far: [mesh(P.scene, main, far), mesh(P.shadow, shadow, far)] });
  }
  return geos;
}
// which of the two meshes of every island is shown
export function isleLook(ground, cam, lod = 1) { for (const { I, r, near, far } of ground.nets) { const n = Math.hypot(cam.x - I.x, cam.y, cam.z - I.z) - r < 380 * lod; for (const o of near) o.visible = n; for (const o of far) o.visible = !n; } }

// how shallow the water is all over the square: 0 where it is 8 metres deep or more, 255 where there is none; it fades out at the rim of an island's rectangle, which nobody shall see from above
export function shoals(ground, N = 2048) {
  const d = new Uint8Array(N * N), s = WATERS.w / N;
  for (const I of ISLES) for (let j = ceil((I.z0 - WATERS.z0) / s); j < (I.z1 - WATERS.z0) / s - 1; j++) for (let i = ceil((I.x0 - WATERS.x0) / s); i < (I.x1 - WATERS.x0) / s - 1; i++) { const x = WATERS.x0 + (i + .5) * s, z = WATERS.z0 + (j + .5) * s; if (x < I.x1 && z < I.z1) d[j * N + i] = clamp(1 - (SEA - I.at(x, z)) / 8, 0, 1) * 255 * smooth(4, 26, min(x - I.x0, I.x1 - x, z - I.z0, I.z1 - z)); }
  const t = new THREE.DataTexture(d, N, N, THREE.RedFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; ground.sea.tShoal.value = t; ground.sea.uShoal.value.set(WATERS.x0, WATERS.z0, WATERS.w);
}

export class SeaCollider extends Collider {
  constructor(prisms, blocks) { super(prisms, blocks, WATERS.x0, WATERS.z0, WATERS.w, WATERS.w); this.s = { x: 0, z: 0 }; }
  base(x, z) { if (this.low) return this.low; const b = super.base(x, z), I = isleAt(x, z); return I ? max(b, I.at(x, z)) : b; }
  // below the ground nothing holds but the floors of the rooms there
  floor(x, z, y, out) { const c = y < -3 && cellarAt(x, z); if (!c) return super.floor(x, z, y, out); this.low = c.y; const o = super.floor(x, z, y, out); this.low = 0; return o; }
  water(x, z) { const I = isleAt(x, z); return I && I.at(x, z) > SEA ? -99 : super.water(x, z); }
  // one can wade: only what reaches the chest is too deep
  deep(p, feet) { const w = super.deep(p, feet); return w !== null && isleAt(p.x, p.z) && feet > w - 1.05 ? null : w; }
  // is somebody on the open ground of an island? then its slope is in s
  isle(p, feet, up) { const I = isleAt(p.x, p.z); if (!I) return null; const y = I.at(p.x, p.z, this.s); return y > feet + up ? null : y > -2.6 ? y : null; }
  // where a ray meets the ground: the hills of the islands it passes over, then the flat rest
  under(ox, oy, oz, dx, dy, dz, most, open, out) {
    let hit = most, on = null;
    for (const I of ISLES) { let a = 0, b = hit; const cut = (o, d, lo, hi) => { if (abs(d) < 1e-9) { if (o < lo || o > hi) b = -1; return; } const u = (lo - o) / d, v = (hi - o) / d; a = max(a, min(u, v)); b = min(b, max(u, v)); };
      cut(ox, dx, I.x0, I.x1 - .01); if (a >= b) continue; cut(oz, dz, I.z0, I.z1 - .01); if (a >= b) continue; I.H; cut(oy, dy, -9, I.top + .1); if (a >= b) continue;
      const gap = t => oy + dy * t - max(I.at(clamp(ox + dx * t, I.x0, I.x1 - .01), clamp(oz + dz * t, I.z0, I.z1 - .01)), -2.6), k = 1 / max(.3, 1.4 * Math.sqrt(dx * dx + dz * dz) - dy); let t = a, y = gap(t); if (y < 0) continue; /* it starts below the ground */
      while (t < b) { const n = min(b, t + clamp(y * k, .4, 40)), q = gap(n); if (q < 0) { let l = t, r = n; for (let i = 0; i < 10; i++) { const m = (l + r) / 2; gap(m) < 0 ? r = m : l = m; } if (l < hit) { hit = l; on = I; } break; } if (n === b) break; t = n; y = q; } }
    if (on) { const s = this.s; on.at(clamp(ox + dx * hit, on.x0, on.x1 - .01), clamp(oz + dz * hit, on.z0, on.z1 - .01), s); const l = 1 / Math.sqrt(s.x * s.x + 1 + s.z * s.z); out.t = hit; out.p = -1; out.nx = -s.x * l; out.ny = l; out.nz = -s.z * l; return out; }
    if (!open || dy >= 0) return null; const k = min(most, -oy / dy); return isleAt(ox + dx * k, oz + dz * k) ? null : super.under(ox, oy, oz, dx, dy, dz, most, open, out); }
  // a body in the air glances off a hillside instead of flying into it
  meet(S) { const p = S.p, v = S.v, y = this.isle(p, S.feet, 1e9); if (y === null) return; const d = y - S.feet; if (d <= 0) return; const s = this.s, n = 1 / Math.sqrt(s.x * s.x + 1 + s.z * s.z), nx = -s.x * n, nz = -s.z * n, u = min(d * n, 3), k = v.x * nx + v.y * n + v.z * nz;
    p.x += nx * u; p.y += n * u; p.z += nz * u; if (d > 3) p.y = y + S.p.y - S.feet; if (k < 0) { v.x -= nx * k; v.y -= n * k; v.z -= nz * k; } }
  // on foot: the steeper the slower, and what is too steep to stand on slides away under the feet
  grip(S, dt) { if (S.groundP !== -1) return; const p = S.p, v = S.v; if (this.isle(p, S.feet, .6) === null) return; const s = this.s, m = Math.sqrt(s.x * s.x + s.z * s.z); if (m < .5) return; const ux = s.x / m, uz = s.z / m, up = v.x * ux + v.z * uz, top = m > 1.45 ? -(m - 1.45) * 14 : 15 * (1 - smooth(.5, 1.45, m)); if (up > top) { const k = min(up - top, m > 1.45 && up <= 0 ? 24 * dt : 1e9); v.x -= ux * k; v.z -= uz * k; } }
}

