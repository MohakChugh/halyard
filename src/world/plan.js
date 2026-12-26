// City plan of New Meridian: shoreline, road network, blocks and lots. Pure data, no rendering.
import { rng, clamp, smooth, hash2, lerp } from '../core/util.js'; import * as G from './poly.js';
import { sin, cos, atan, hypot, pow } from '../core/exact.js';
export const WORLD = { x0: -1536, z0: -3072, w: 4096, h: 6144 };
const SH = [[-2800, -30, 40], [-2740, -260, 240], [-2560, -560, 480], [-2250, -830, 730], [-1850, -985, 915], [-1200, -1018, 962], [-400, -1030, 985], [400, -1040, 1002], [1000, -1022, 1010], [1500, -965, 1000], [1900, -820, 880], [2250, -620, 670], [2520, -420, 440], [2700, -230, 240], [2780, -40, 50]];
const E2 = [[-3400, 1640], [-2600, 1500], [-1800, 1430], [-900, 1465], [0, 1500], [800, 1470], [1500, 1440], [2100, 1500], [2700, 1600], [3400, 1700]];
const interp = (T, z, k) => { if (z <= T[0][0]) return T[0][k]; for (let i = 1; i < T.length; i++) if (z <= T[i][0]) { const a = T[i - 1], b = T[i], t = (z - a[0]) / (b[0] - a[0]), p = T[Math.max(0, i - 2)], n = T[Math.min(T.length - 1, i + 1)]; const m0 = (b[k] - p[k]) / (b[0] - p[0]) * (b[0] - a[0]), m1 = (n[k] - a[k]) / (n[0] - a[0]) * (b[0] - a[0]), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * m1; } return T[T.length - 1][k]; };
export const shoreW = z => interp(SH, z, 1), shoreE = z => interp(SH, z, 2), shore2 = z => interp(E2, z, 1);
export const ISLET = { x: -560, z: 2790, r: 74 };
export const onLand = (x, z, m = 0) => (z > -2790 && z < 2770 && x > shoreW(z) + m && x < shoreE(z) - m) || x > shore2(z) + m || hypot(x - ISLET.x, z - ISLET.z) < ISLET.r - m;
export const AVE = [[-880, 30], [-640, 28], [-400, 30], [-160, 28], [80, 30], [230, 20], [380, 24], [620, 28], [860, 28]];
export const PARK = { x0: -385, x1: 65, z0: -1666, z1: -414 };
const ST = z => ({ z, w: (Math.round(z / 80) % 8 === 0) ? 27 : 17 });
export const SLANT = { x: z => -640 + (z + 1480) * .22222, z0: -1480, z1: 1760, w: 26 }; // the diagonal avenue
export const SQUARE = { x: -160, z: 680 }; // Lumen Square
// ---- terrain: flat streets, rolling parkland, a lake
export const LAKE = [[-190, -1010, 118, 82], [-120, -940, 74, 60], [-250, -1090, 66, 48]];
export function lakeD(x, z) { let d = 9; for (const [a, b, r, s] of LAKE) d = Math.min(d, hypot((x - a) / r, (z - b) / s)); return d; }
const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v); };
export function terrain(x, z) { if (x <= PARK.x0 || x >= PARK.x1 || z <= PARK.z0 || z >= PARK.z1) return .16; const e = Math.min(x - PARK.x0, PARK.x1 - x, z - PARK.z0, PARK.z1 - z); let h = .16 + smooth(6, 60, e) * (pow(vn(x * .011 + 3, z * .011), 1.6) * 13 + vn(x * .035, z * .035) * 2.2); const l = lakeD(x, z); h = lerp(-1.9, h, smooth(.86, 1.42, l)); return h; }
export const LAKE_Y = -.55;
export function district(x, z) { if (x > 1300) return z > 900 && z < 2200 && x < 1900 ? 'ironworks' : 'brackwater'; if (z < -1800) return 'highgate'; if (z < -400) return x < -390 ? 'commonswest' : 'eastheights'; if (z < 950) return x < -650 ? 'yards' : x > 630 ? 'turtlebay' : 'midtown'; if (z < 1768) return x < -390 ? 'tannery' : 'foundry'; return 'exchange'; }
export const DNAMES = { highgate: 'Highgate', commonswest: 'Commons West', eastheights: 'East Heights', yards: 'Union Yards', turtlebay: 'Heron Bay', midtown: 'The Spires', tannery: 'Tannery Row', foundry: 'Foundry District', exchange: 'The Exchange', brackwater: 'Brackwater', ironworks: 'Ironworks', park: 'Meridian Commons', harbor: 'Meridian Harbor' };
// Lumen Square is car-free: three paved islands between the cross streets
function plazas(plan, zs) { const w = z => zs.find(s => Math.abs(s.z - z) < 1).w / 2, h = SLANT.w / 2 * 1.0244, e = .04; const add = p => { p = G.ccw(p); plan.push({ poly: p, tag: 'lumen', c: G.centroid(p), done: true, kind: 'plaza', lumen: true, sw: 4.6, site: G.inset(p, 4.6), D: 'midtown' }); }; const z = [560 + w(560), 640 - w(640), 640 + w(640), 720 - w(720), 720 + w(720), 800 - w(800)];
  add([[SLANT.x(z[0]) - h + e, z[0], 1], [-146 - e, z[0], 1], [-146 - e, z[1], 1], [SLANT.x(z[1]) - h + e, z[1], 1]]); add(G.rect(-174 + e, z[2], -146 - e, z[3])); add([[-174 + e, z[4], 1], [SLANT.x(z[4]) + h - e, z[4], 1], [SLANT.x(z[5]) + h - e, z[5], 1], [-174 + e, z[5], 1]]); }
export function makePlan(seed = 7) { const R = rng(seed), roads = [], blocks = []; const zs = []; for (let k = -32; k <= 22; k++) zs.push(ST(k * 80));
  const road = (ax, az, bx, bz, w, kind) => { const l = hypot(bx - ax, bz - az); if (l > 30) roads.push({ ax, az, bx, bz, w, kind, l, ux: (bx - ax) / l, uz: (bz - az) / l }); };
  const inPark = (x, z) => x > PARK.x0 - 20 && x < PARK.x1 + 20 && z > PARK.z0 - 20 && z < PARK.z1 + 20;
  // avenues
  const zN = x => { for (let z = -2700; z < 0; z += 10) if (onLand(x, z, 60)) return z; return 0; }, zS = () => 1768;
  for (const [x, w] of AVE) { const a = zN(x), b = zS(); if (x === -160) { road(x, a, x, PARK.z0 - 8, w, 'ave'); road(x, PARK.z1 + 8, x, b, w, 'ave'); } else if (x === -640) { road(x, a, x, 1000, w, 'ave'); } else road(x, a, x, b, w, 'ave'); }
  for (const s of zs) { let a = shoreW(s.z) + 26, b = shoreE(s.z) - 26; if (b - a < 200) continue; if (s.z > PARK.z0 + 4 && s.z < PARK.z1 - 4) { road(a, s.z, PARK.x0 - 8, s.z, s.w, 'st'); road(PARK.x1 + 8, s.z, b, s.z, s.w, 'st'); } else if (s.z > 1004 && s.z < 1756) road(-394, s.z, b, s.z, s.w, 'st'); else road(a, s.z, b, s.z, s.w, 'st'); }
  road(SLANT.x(SLANT.z0), SLANT.z0, SLANT.x(PARK.z1 - 6), PARK.z1 - 6, SLANT.w, 'ave'); road(SLANT.x(PARK.z1 + 6), PARK.z1 + 6, SLANT.x(1768), 1768, SLANT.w, 'ave');
  const slope = atan(.22222), sn = [cos(slope), -sin(slope)], sd = sn[0] * SLANT.x(0) + sn[1] * 0; // half-planes either side of the diagonal
  const addBlock = (p, tag) => { p = p && G.ccw(p); if (p && G.area(p) > 260) blocks.push({ poly: p, tag, c: G.centroid(p) }); };
  const slantCut = (p, tag) => { const c = G.centroid(p); if (c[1] < SLANT.z0 - 60 || c[1] > 1790) return addBlock(p, tag); addBlock(G.clip(p, sn[0], sn[1], sd - SLANT.w / 2, 1), tag); addBlock(G.clip(p, -sn[0], -sn[1], -(sd + SLANT.w / 2), 1), tag); };
  const shoreClip = (p, m) => { const [, z0, , z1] = G.bbox(p); const lx0 = shoreW(z0) + m, lx1 = shoreW(z1) + m, rx0 = shoreE(z0) - m, rx1 = shoreE(z1) - m; const L = hypot(z1 - z0, lx1 - lx0), r = hypot(z1 - z0, rx1 - rx0); p = G.clip(p, -(z1 - z0) / L, (lx1 - lx0) / L, (-(z1 - z0) * lx0 + (lx1 - lx0) * z0) / L, 1); return p && G.clip(p, (z1 - z0) / r, -(rx1 - rx0) / r, ((z1 - z0) * rx0 - (rx1 - rx0) * z0) / r, 1); };
  for (let j = 0; j < zs.length - 1; j++) { const a = zs[j], b = zs[j + 1], z0 = a.z + a.w / 2, z1 = b.z - b.w / 2;
    for (let i = 0; i < AVE.length - 1; i++) { const x0 = AVE[i][0] + AVE[i][1] / 2, x1 = AVE[i + 1][0] - AVE[i + 1][1] / 2; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; if (inPark(cx, cz)) continue; if (cx < -400 && cz > 1000) continue; const p = shoreClip(G.rect(x0, z0, x1, z1), 40); if (p) slantCut(p, 'grid'); }
    if (j % 2 === 0 && j + 2 < zs.length) { const Z1 = zs[j + 2].z - zs[j + 2].w / 2; for (const s of [-1, 1]) { const e = s < 0 ? AVE[0] : AVE[8]; const p = s < 0 ? G.rect(-1200, z0, e[0] - e[1] / 2, Z1) : G.rect(e[0] + e[1] / 2, z0, 1200, Z1); const q = shoreClip(p, 24); if (q && G.area(q) > 1500 && !(s < 0 && z0 > 1000)) addBlock(q, 'shore'); } } }
  // rotated districts: a local grid clipped to a convex region
  const region = (reg, ang, ox, oz, du, dv, wu, wv, tag) => { const c = cos(ang), s = sin(ang); const [u0, u1] = G.span(reg, c, s), [v0, v1] = G.span(reg, -s, c); const U = [], V = []; for (let u = Math.floor((u0 - ox) / du) * du + ox; u < u1 + du; u += du) U.push(u); for (let v = Math.floor((v0 - oz) / dv) * dv + oz; v < v1 + dv; v += dv) V.push(v); const P = (u, v) => [u * c - v * s, u * s + v * c, 1];
    for (let i = 0; i < U.length - 1; i++) for (let k = 0; k < V.length - 1; k++) { let p = G.ccw([P(U[i] + wu / 2, V[k] + wv / 2), P(U[i + 1] - wu / 2, V[k] + wv / 2), P(U[i + 1] - wu / 2, V[k + 1] - wv / 2), P(U[i] + wu / 2, V[k + 1] - wv / 2)]); for (let e = 0; e < reg.length && p; e++) { const q = G.edge(reg, e); p = G.clip(p, q.nx, q.nz, q.nx * q.a[0] + q.nz * q.a[1], 1); } addBlock(p, tag); }
    const line = (px, pz, dx, dz, w, kind) => { let t0 = -1e5, t1 = 1e5; for (let e = 0; e < reg.length; e++) { const q = G.edge(reg, e), den = q.nx * dx + q.nz * dz, num = q.nx * (q.a[0] - px) + q.nz * (q.a[1] - pz) + 9; if (Math.abs(den) < 1e-6) { if (num < 0) return; } else if (den > 0) t1 = Math.min(t1, num / den); else t0 = Math.max(t0, num / den); } if (t1 - t0 > 60) road(px + dx * t0, pz + dz * t0, px + dx * t1, pz + dz * t1, w, kind); }; for (const u of U) line(u * c, u * s, -s, c, wu, 'st'); for (const v of V) line(-v * s, v * c, c, s, wv, 'st'); };
  const sW = z => shoreW(z) + 40, sE = z => shoreE(z) - 40;
  region(G.ccw([[sW(1776), 1776, 1], [sE(1776), 1776, 1], [sE(1900), 1900, 1], [sE(2250), 2250, 1], [sE(2520), 2520, 1], [60, 2665, 1], [-60, 2665, 1], [sW(2520), 2520, 1], [sW(2250), 2250, 1], [sW(1900), 1900, 1]]), .24, 20, 30, 112, 74, 15, 13, 'exchange');
  region(G.ccw([[sW(1012) - 12, 1012, 1], [-416, 1012, 1], [-416, 1758, 1], [sW(1758), 1758, 1], [sW(1500), 1500, 1]]), -.47, 0, 0, 128, 70, 15, 13, 'tannery');
  // the borough across the river
  for (let k = -36; k < 36; k++) { const z = k * 84, w = k % 6 === 0 ? 24 : 15; if (z > -2960 && z < 2960) road(shore2(z) + 44, z, 2520, z, w, 'st'); } const BX = [1640, 1790, 1940, 2090, 2240, 2390, 2530]; BX.forEach((x, i) => { const w = i % 3 === 1 ? 26 : 17; road(x, -2960, x, 2960, w, 'ave'); });
  for (let k = -35; k < 35; k++) { const w0 = k % 6 === 0 ? 24 : 15, w1 = (k + 1) % 6 === 0 ? 24 : 15, z0 = k * 84 + w0 / 2, z1 = (k + 1) * 84 - w1 / 2; const sx = Math.max(shore2(z0), shore2(z1)) + 42; for (let i = -1; i < BX.length - 1; i++) { const x0 = i < 0 ? sx : BX[i] + (i % 3 === 1 ? 13 : 8.5), x1 = BX[i + 1] - ((i + 1) % 3 === 1 ? 13 : 8.5); if (x1 - x0 > 26) addBlock(G.rect(x0, z0, x1, z1), i < 0 ? 'shore2' : 'grid2'); } }
  plazas(blocks, zs); void clamp; void R; return { roads, blocks, seed }; }
