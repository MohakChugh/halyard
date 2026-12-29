// One coarse model of the whole world, 48 x 32 km, laid out like src/world/atlas.js:   node tools/build-world.mjs
// The five squares come from the lands' own files. What lies between and around them is filled so that coasts, rivers and hills run on.
// -> assets/world.webp   the chart for the giant map, in the colours of the lands' charts (LandMap)
import fs from 'node:fs';
import zlib from 'node:zlib';
import sharp from 'sharp';
import { PLACE, SIDE, W, H, toLand } from '../src/world/atlas.js';
import { GEO, NH, NC, NM, NW, SEA } from '../src/world/lands/geo.js';
import { makePlan, onLand, terrain, PARK, LAKE } from '../src/world/plan.js';

const R = 15.625, NX = W / R, NZ = H / R, N = NX * NZ; // metres per point, and how many points
const LANDS = ['carillon', 'valdorne', 'hanlu', 'ravipura'];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mod = (v, m) => ((v % m) + m) % m;

// ---- what is land and what is sea where nothing was measured. Kilometres in the world; a polygon may hang over the edge, the world is round
const COAST = {
  // Valdorne, Hanlu and Ravipura are one continent, New Meridian's west bank is its eastern end
  land: [
    [[22.9, -1], [24.6, -1.5], [27, -1.35], [30, -1.6], [31.3, -2.6], [31, -4], [36, -4], [46, -2.6], [47.6, -3.4], [47.2, -1.9], [45.7, -1.1], [44.2, -.7], [42.6, .2], [41.5, 1.6], [41.2, 3.4], [40.6, 5], [41.1, 6.6],
      [42.3, 7.8], [42.1, 9.4], [41, 10.6], [41.4, 12], [42.4, 13.2], [44, 13.9], [46, 14.5], [48.6, 14.9], [50.2, 15.6], [51.1, 16.9], [51.75, 18.6], [51.9, 21], [51.88, 24.2], [51.7, 27], [51.1, 28.6], [49.7, 29.7], [47.8, 30.2],
      [47.2, 31], [40, 31], [30, 28], [29.3, 22], [29.6, 17], [23, 17], [15.5, 17], [15.2, 15.9], [17, 15], [20.5, 15.15], [22.4, 14.6], [23.3, 13], [22.9, 11.2], [23.4, 9], [22.7, 7.4], [22.4, 4], [21, 2], [22, -.4]],
    // the moors around Carillon
    [[55.4, .4], [55, 2.4], [54.3, 4.2], [54.7, 6], [54.2, 7], [55.4, 7.7], [57, 8], [57, 10], [55, 10], [54.4, 11.4], [54.9, 13.2], [56.3, 14.5], [58.4, 15], [59.7, 14.6], [60, 13], [66, 9], [72, 6], [71, -.2], [68, -.9], [64, -.7], [60, -1.1], [57, -.5]],
    // New Meridian's east bank, as far as Hanlu
    [[9.9, 15.9], [8.9, 17.4], [8.35, 19.4], [8, 21], [7.96, 23], [8, 25], [8.2, 26.6], [8.9, 27.7], [10, 28.5], [11.4, 28.7], [12.6, 28], [13.3, 26.7], [13.6, 25], [13.7, 23.8], [14.8, 23.1], [17, 23], [17, 16], [14, 15.7], [12, 16.1]],
    // the north shore
    [[4.7, 19.35], [4.3, 18.4], [4.6, 17.2], [5.6, 16.6], [6.9, 16.75], [7.5, 17.6], [7.4, 18.7], [7.2, 19.4]]],
  // islands and skerries in the open sea: middle, how wide, how high
  isles: [[45.6, 4.2, 1.1, 170], [47.3, 6.1, .8, 90], [49.9, 3.3, 1.3, 130], [51.6, 9.2, .9, 60], [46.9, 10.8, 1, 210], [48.4, 12.3, .5, 40], [52.3, 5.9, .55, 45], [50.7, .3, .8, 80], [13.9, 30.9, .5, 35], [3.2, 31.3, .55, 50], [19.4, 31.1, .5, 60]],
};

// noise that closes at the edges of the world; f: how many waves per kilometre (a whole number)
const hash = (i, j, s) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise1 = (x, z, f, s) => {
  const X = x * f, Z = z * f, i = Math.floor(X), j = Math.floor(Z), u = X - i, v = Z - j, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v), at = (a, b) => hash(mod(i + a, 48 * f), mod(j + b, 32 * f), s);
  return lerp(lerp(at(0, 0), at(1, 0), p), lerp(at(0, 1), at(1, 1), p), q);
};
const fbm = (x, z, f, s, n = 4) => { let o = 0, a = .5; for (let k = 0; k < n; k++, f *= 2, a /= 2) o += (noise1(x, z, f, s + k) - .5) * a; return o; };

// one land out of its files: heights, level of the water, woods and rock, roads and rails
async function readLand(id) {
  const b = zlib.inflateSync(fs.readFileSync(`assets/land_${id}.bin`)), n = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + n).toString()), hi = 4 + n, lo = hi + NH * NH, Q = new Int32Array(NH * NH), h = new Float32Array(NH * NH);
  for (let j = 0; j < NH; j++) for (let i = 0; i < NH; i++) {
    const k = j * NH + i, z = b[hi + k] << 8 | b[lo + k];
    Q[k] = (z >> 1 ^ -(z & 1)) + (i ? Q[k - 1] : 0) + (j ? Q[k - NH] : 0) - (i && j ? Q[k - NH - 1] : 0);
    h[k] = head.lo + Q[k] * head.step;
  }
  let o = lo + NH * NH; const w = new Float32Array(NW * NW);
  for (let k = 0; k < NW * NW; k++, o += 2) { const v = b.readInt16LE(o); w[k] = v === -32768 ? -1e4 : v / 10; }
  const ways = head.ways.map(q => { const p = []; for (let i = 0; i < q.n; i++, o += 16) p.push([b.readFloatLE(o), b.readFloatLE(o + 8), b.readFloatLE(o + 12)]); return { ...q, p }; });
  const m = await sharp(`assets/land_${id}_m.webp`).resize(NM, NM).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { id, h, w, ways, m: m.data, mc: m.info.channels };
}

// what a land has u, v metres from the north-west corner of its square; beyond the square it goes on mirrored
const fold = u => { u = Math.abs(u); return u > SIDE ? 2 * SIDE - u : u; };
function at(L, u, v) {
  u = fold(u); v = fold(v);
  const c = SIDE / NH, x = clamp(u / c - .5, 0, NH - 1.001), z = clamp(v / c - .5, 0, NH - 1.001), i = x | 0, j = z | 0, k = j * NH + i, h = lerp(lerp(L.h[k], L.h[k + 1], x - i), lerp(L.h[k + NH], L.h[k + NH + 1], x - i), z - j);
  const cell = (n, s) => Math.min(n - 1, v / s | 0) * n + Math.min(n - 1, u / s | 0), lv = L.w[cell(NW, SIDE / NW)], m = cell(NM, SIDE / NM) * L.mc;
  return { h, w: lv > h ? lv : -1e4, t: L.m[m] / 255, r: L.m[m + 1] / 255 };
}

// a picture of polygons as numbers 0..1, drawn round the edges of the world too; pad: points added on every side
async function raster(polys, pad = 0) {
  const w = NX + pad * 2, h = NZ + pad * 2, s = 1000 / R, d = [];
  for (const p of polys) for (const a of [-48, 0, 48]) for (const b of [-32, 0, 32]) d.push('M' + p.map(([x, z]) => `${((x + a) * s + pad).toFixed(1)} ${((z + b) * s + pad).toFixed(1)}`).join('L') + 'Z');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%"/><path fill="#fff" d="${d.join('')}"/></svg>`;
  const r = await sharp(Buffer.from(svg), { unlimited: true }).removeAlpha().raw().toBuffer({ resolveWithObject: true }), o = new Uint8Array(w * h);
  for (let k = 0; k < o.length; k++) o[k] = r.data[k * r.info.channels];
  return o;
}

// distance in points to the nearest marked point (exact, one pass each way)
function edt(m, w, h) {
  const I = 1e12, g = new Float64Array(w * h), n = Math.max(w, h), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let i = 0; i < g.length; i++) g[i] = m[i] ? 0 : I;
  const pass = (o, s, n) => {
    for (let q = 0; q < n; q++) f[q] = g[o + q * s];
    let k = 0; v[0] = 0; z[0] = -I; z[1] = I;
    for (let q = 1; q < n; q++) {
      let t = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * (q - v[k]));
      while (t <= z[k]) { k--; t = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * (q - v[k])); }
      k++; v[k] = q; z[k] = t; z[k + 1] = I;
    }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; g[o + q * s] = (q - v[k]) ** 2 + f[v[k]]; }
  };
  for (let i = 0; i < w; i++) pass(i, w, h);
  for (let j = 0; j < h; j++) pass(j * w, 1, w);
  return g.map(Math.sqrt);
}

// how far inside the land a point of the open country is, in metres; below zero: how far out at sea
async function shore() {
  const pad = 192, w = NX + pad * 2, h = NZ + pad * 2, m = await raster(COAST.land, pad), a = edt(m.map(v => v > 127 ? 0 : 1), w, h), b = edt(m.map(v => v > 127 ? 1 : 0), w, h), o = new Float32Array(N);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = (i + .5) * R / 1000, z = (j + .5) * R / 1000, dx = fbm(x, z, 1, 1) * 900 + fbm(x, z, 4, 11, 3) * 260, dz = fbm(x, z, 1, 5) * 900 + fbm(x, z, 4, 15, 3) * 260;
    const p = Math.round(clamp(i + pad + dx / R, 0, w - 1)), q = Math.round(clamp(j + pad + dz / R, 0, h - 1)), k = q * w + p;
    let s = (a[k] - b[k]) * R;
    for (const [cx, cz, r] of COAST.isles) { const ex = Math.abs(mod(x - cx + 24, 48) - 24) * 1000, ez = Math.abs(mod(z - cz + 16, 32) - 16) * 1000; s = Math.max(s, r * 500 * (1 + fbm(x, z, 1, 21) * 1.6 + fbm(x, z, 4, 25) * .8) - Math.hypot(ex, ez)); }
    o[j * NX + i] = s;
  }
  return o;
}

// New Meridian's own ground, x, z in its own measure: the island and the bank across the river as the game plans them. null: open country or water
function meridian(x, z) {
  if (!(Math.abs(x) < 1300 && Math.abs(z) < 3000) && !(Math.abs(z) < 3200 && x >= 1300 && x < 2560)) return null;
  return onLand(x, z) ? terrain(x, z) : -12;
}

// ---- the whole world on one grid
async function build() {
  const land = await Promise.all(LANDS.map(readLand)), s = await shore(), h = new Float32Array(N), w = new Float32Array(N).fill(-1e4), t = new Float32Array(N), r = new Float32Array(N), who = new Uint8Array(N);
  const box = LANDS.map(id => PLACE[id].at), near = (v, a, m) => Math.max(0, Math.abs(mod(v - a - SIDE / 2 + m / 2, m) - m / 2) - SIDE / 2);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, x = (i + .5) * R, z = (j + .5) * R, d = box.map(([a, b]) => Math.hypot(near(x, a, W), near(z, b, H))), q = d.indexOf(0), uv = n => { const [a, b] = toLand(LANDS[n], x, z), { from } = PLACE[LANDS[n]]; return at(land[n], a - from[0], b - from[1]); };
    if (q >= 0) { const o = uv(q); h[k] = o.h; w[k] = o.w; t[k] = o.t; r[k] = o.r; who[k] = q + 1; continue; }
    if (x < SIDE && z > 16000 && z < 16000 + SIDE) { who[k] = 5; const y = meridian(x + PLACE.meridian.from[0], z - 16000 + PLACE.meridian.from[1]); if (y !== null) { h[k] = y; w[k] = y < SEA ? SEA : -1e4; continue; } }
    // open country: what the neighbours would go on with, the nearer one more; then the coast is given its place
    let sw = 0, bh = 0, bt = 0, br = 0, bw = -1e4, dm = 1e9;
    for (let n = 0; n < 4; n++) if (d[n] < 9000) { const o = uv(n), g = 1 / (d[n] + 40) ** 2 * (1 - smooth(6000, 9000, d[n])) + 1e-12; sw += g; bh += o.h * g; bt += o.t * g; br += o.r * g; if (d[n] < dm) { dm = d[n]; bw = o.w; } }
    if (sw) { bh /= sw; bt /= sw; br /= sw; }
    const e = s[k], X = x / 1000, Z = z / 1000, free = smooth(0, 700, dm), far = smooth(1500, 6000, dm), sea = -3 - smooth(0, 900, -e) * 40, roll = Math.max(0, fbm(X, Z, 1, 31, 5) + .1) * 200 * smooth(100, 1600, e);
    let v = lerp(bh, e > 0 ? Math.max(1, .6 + smooth(0, 500, e) * 6 + Math.max(0, bh) * smooth(-60, 1500, e) * (1 - far) + roll * far) : sea, free);
    for (const [cx, cz, c, up] of COAST.isles) { const ex = Math.abs(mod(X - cx + 24, 48) - 24), ez = Math.abs(mod(Z - cz + 16, 32) - 16), l = Math.hypot(ex, ez) / c * 2; if (l < 1.2 && e > 0) v = Math.max(v, up * (1 - smooth(0, 1.1, l)) * (1 + fbm(X, Z, 2, 51) * 1.4)); }
    h[k] = v; w[k] = e < 0 && v < SEA ? SEA : dm < 500 && bw > -9e3 && v < bw ? bw : -1e4; t[k] = clamp(bt * (1 - far) + (e > 0 ? (.3 * far + fbm(X, Z, 2, 41) * 1.2) * free : 0)); r[k] = br * (1 - far);
  }
  return { land, h, w, t, r, who };
}

// ---- the chart, in the colours of the lands' charts: hills lit from the north-west, darker under trees, grey where it is bare, quiet water
async function chart(M) {
  const D = Buffer.alloc(N * 3), K = (i, j) => mod(j, NZ) * NX + mod(i, NX);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, o = k * 3;
    if (M.w[k] > -9e3) { D[o] = 14; D[o + 1] = 25; D[o + 2] = 33; continue; }
    const s = clamp(.92 + (M.h[K(i - 1, j - 1)] - M.h[K(i + 1, j + 1)]) / R * -.34, .38, 1.75), t = M.t[k], r = M.r[k], up = clamp(M.h[k] / 1400) * 26;
    D[o] = (35 + r * 26 - t * 9 + up) * s; D[o + 1] = (44 + r * 20 + t * 5 + up) * s; D[o + 2] = (45 + r * 27 - t * 9 + up * 1.15) * s;
  }
  // towns, roads and rails on top
  const S = [], P = (id, p) => { const { at, from } = PLACE[id]; return p.map(([x, z]) => `${((x - from[0] + at[0]) / R).toFixed(2)} ${((z - from[1] + at[1]) / R).toFixed(2)}`).join('L'); };
  const area = (id, l, c) => S.push(`<path fill="${c}" d="${l.map(p => 'M' + P(id, p) + 'Z').join('')}"/>`), line = (id, p, c, w, dash = '') => S.push(`<path fill="none" stroke="${c}" stroke-width="${(w / R).toFixed(2)}" stroke-linejoin="round" ${dash && `stroke-dasharray="${dash}"`} d="M${P(id, p)}"/>`);
  for (const L of M.land) {
    const G = GEO[L.id]; area(L.id, G.site, '#212b33');
    for (const v of G.villages) for (let i = 0; i < v.n; i++) { const a = i * 2.4, q = Math.sqrt((i + .5) / v.n) * 150, x = v.x + Math.cos(a) * q, z = v.z + Math.sin(a) * q; area(L.id, [[[x - 9, z - 9], [x + 9, z - 9], [x + 9, z + 9], [x - 9, z + 9]]], '#33414c'); }
    for (const y of L.ways) line(L.id, y.p, y.kind === 'road' ? '#77858d' : '#c9b48a', y.kind === 'road' ? 24 : 18, y.kind === 'road' ? '' : '3 1.8');
  }
  const plan = makePlan(7), lump = (a, b, c, d) => Array.from({ length: 24 }, (_, i) => [a + Math.cos(i * .2618) * c, b + Math.sin(i * .2618) * d]);
  area('meridian', plan.blocks.map(b => b.poly), '#26313a');
  area('meridian', [[[PARK.x0, PARK.z0], [PARK.x1, PARK.z0], [PARK.x1, PARK.z1], [PARK.x0, PARK.z1]]], '#20352b');
  area('meridian', LAKE.map(([a, b, c, d]) => lump(a, b, c, d)), '#0d161b');
  await sharp(D, { raw: { width: NX, height: NZ, channels: 3 } }).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${NX}" height="${NZ}">${S.join('')}</svg>`) }]).webp({ quality: 84, effort: 6 }).toFile('assets/world.webp');
  console.log('assets/world.webp', NX, 'x', NZ, (fs.statSync('assets/world.webp').size / 1024 | 0) + ' KB');
}

const M = await build();
await chart(M);
void NC;
